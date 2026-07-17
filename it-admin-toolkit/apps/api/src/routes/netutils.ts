import { Router } from 'express';
import { z } from 'zod';
import { db, newId } from '../db.js';
import { rateLimit } from '../net/ratelimit.js';
import {
  ping, dnsLookup, tcpCheck, wakeOnLan, httpCheck, isValidHost, run, IS_WINDOWS, pool,
} from '../net/helpers.js';
import { traceroute } from '../net/traceroute.js';
import { lookupVendor } from '../net/oui.js';

export const netutilsRouter = Router();
const portScanLimit = rateLimit(Number(process.env.SCAN_RATE_LIMIT ?? 10), 15 * 60 * 1000);

// ===== Ping (single shot, สำหรับ continuous ฝั่ง client จะเรียกซ้ำ) =====
// ===== MAC vendor lookup (offline OUI) =====
netutilsRouter.get('/oui', (req, res) => {
  const mac = String(req.query.mac ?? '').trim();
  const hex = mac.replace(/[:-]/g, '');
  if (hex.length < 6 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return res.status(400).json({ error: 'MAC/OUI ไม่ถูกต้อง (ต้องมีอย่างน้อย 3 octets เช่น FC:EC:DA)' });
  }
  res.json({ mac, vendor: lookupVendor(mac) });
});

netutilsRouter.get('/ping', async (req, res) => {
  const host = String(req.query.host ?? '');
  if (!isValidHost(host)) return res.status(400).json({ error: 'host ไม่ถูกต้อง' });
  res.json(await ping(host));
});

// ===== Traceroute (SSE) =====
netutilsRouter.get('/traceroute', async (req, res) => {
  const host = String(req.query.host ?? '');
  if (!isValidHost(host)) return res.status(400).json({ error: 'host ไม่ถูกต้อง' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.flushHeaders?.();
  const send = (event: string, data: unknown) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  send('start', { host });
  try {
    await traceroute(host, (hop) => send('hop', hop));
    send('done', {});
  } catch (e) {
    send('error', { message: (e as Error).message });
  }
  res.end();
});

// ===== DNS Lookup =====
netutilsRouter.get('/dns', async (req, res) => {
  const host = String(req.query.host ?? '');
  const type = String(req.query.type ?? 'A').toUpperCase();
  if (!['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS', 'PTR'].includes(type)) {
    return res.status(400).json({ error: 'record type ไม่รองรับ' });
  }
  try {
    const records = await dnsLookup(host, type);
    res.json({ host, type, records });
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

// ===== Port Scanner (single host) =====
const PortScanBody = z.object({
  host: z.string(),
  ports: z.array(z.number().int().min(1).max(65535)).max(1024).optional(),
  startPort: z.number().int().min(1).max(65535).optional(),
  endPort: z.number().int().min(1).max(65535).optional(),
});

netutilsRouter.post('/portscan', portScanLimit, async (req, res) => {
  const parsed = PortScanBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง' });
  const { host } = parsed.data;
  if (!isValidHost(host)) return res.status(400).json({ error: 'host ไม่ถูกต้อง' });

  let ports: number[] = [];
  if (parsed.data.ports?.length) {
    ports = parsed.data.ports;
  } else if (parsed.data.startPort && parsed.data.endPort) {
    const { startPort, endPort } = parsed.data;
    if (endPort < startPort) return res.status(400).json({ error: 'endPort ต้องไม่น้อยกว่า startPort' });
    if (endPort - startPort > 1024) return res.status(400).json({ error: 'ช่วง port ใหญ่เกินไป (จำกัด 1024)' });
    for (let p = startPort; p <= endPort; p++) ports.push(p);
  } else {
    return res.status(400).json({ error: 'ระบุ ports หรือ startPort-endPort' });
  }

  const open = await pool(ports, 100, async (port) => ((await tcpCheck(host, port, 1500)) ? port : -1));
  res.json({ host, open: open.filter((p) => p >= 0).sort((a, b) => a - b), scanned: ports.length });
});

// ===== WHOIS =====
netutilsRouter.get('/whois', async (req, res) => {
  const domain = String(req.query.domain ?? '').trim().toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) return res.status(400).json({ error: 'domain ไม่ถูกต้อง' });
  const { stdout, code } = await run('whois', [domain], 8000);
  if (code !== 0 && !stdout.trim()) {
    return res.status(502).json({ error: 'ไม่พบคำสั่ง whois บน server หรือ query ล้มเหลว' });
  }
  res.json({ domain, raw: stdout.slice(0, 20000) });
});

// ===== HTTP Check =====
netutilsRouter.get('/httpcheck', async (req, res) => {
  const url = String(req.query.url ?? '');
  res.json(await httpCheck(url));
});

// ===== Wake-on-LAN =====
netutilsRouter.post('/wol', async (req, res) => {
  const body = z.object({ mac: z.string(), broadcast: z.string().optional() }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง' });
  try {
    await wakeOnLan(body.data.mac, body.data.broadcast ?? '255.255.255.255');
    res.json({ ok: true, mac: body.data.mac });
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

// ===== WoL device list (CRUD) =====
netutilsRouter.get('/wol/devices', (_req, res) => {
  res.json(db.prepare('SELECT id, name, mac, notes FROM wol_devices ORDER BY name').all());
});

netutilsRouter.post('/wol/devices', (req, res) => {
  const body = z.object({
    name: z.string().min(1).max(100),
    mac: z.string().regex(/^([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}$/, 'MAC ไม่ถูกต้อง'),
    notes: z.string().max(500).optional(),
  }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });
  const id = newId();
  db.prepare('INSERT INTO wol_devices (id, name, mac, notes) VALUES (?,?,?,?)')
    .run(id, body.data.name, body.data.mac.replace(/-/g, ':').toLowerCase(), body.data.notes ?? null);
  res.status(201).json({ id, ...body.data });
});

netutilsRouter.delete('/wol/devices/:id', (req, res) => {
  const info = db.prepare('DELETE FROM wol_devices WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'ไม่พบ device' });
  res.json({ ok: true });
});
