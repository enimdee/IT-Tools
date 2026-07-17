import { Router } from 'express';
import { z } from 'zod';
import { db, newId, nowIso } from '../db.js';
import { rateLimit } from '../net/ratelimit.js';
import {
  expandRange, ping, getArpTable, reverseDns, tcpCheck, pool,
} from '../net/helpers.js';
import { lookupVendor } from '../net/oui.js';

export const scannerRouter = Router();

const COMMON_PORTS = [22, 80, 135, 443, 445, 3389, 9100, 8080];

const ScanBody = z.object({
  cidr: z.string().optional(),
  startIp: z.string().optional(),
  endIp: z.string().optional(),
  checkPorts: z.boolean().default(false),
}).refine((v) => v.cidr || (v.startIp && v.endIp), { message: 'ต้องระบุ CIDR หรือ start-end IP' });

const scanLimit = rateLimit(Number(process.env.SCAN_RATE_LIMIT ?? 10), 15 * 60 * 1000);

// POST /api/scan → SSE stream
scannerRouter.post('/', scanLimit, async (req, res) => {
  const parsed = ScanBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'ข้อมูลไม่ถูกต้อง' });

  let ips: string[];
  try {
    ips = expandRange(parsed.data, 4096);
  } catch (e) {
    return res.status(400).json({ error: (e as Error).message });
  }

  // ===== SSE setup =====
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  let cancelled = false;
  req.on('close', () => { cancelled = true; });

  send('start', { total: ips.length, range: parsed.data.cidr ?? `${parsed.data.startIp}-${parsed.data.endIp}` });

  const arp = await getArpTable().catch(() => new Map<string, string>());
  const labels = new Map(
    (db.prepare('SELECT mac, label FROM device_labels').all() as { mac: string; label: string }[])
      .map((r) => [r.mac, r.label])
  );

  let done = 0;
  const alive: unknown[] = [];

  await pool(ips, 50, async (ip) => {
    if (cancelled) return null;
    const p = await ping(ip);
    done++;
    if (!p.alive) {
      send('progress', { done, total: ips.length });
      return null;
    }
    let mac = arp.get(ip) ?? null;
    if (!mac) {
      // ping อาจทำให้ ARP entry เกิดขึ้น — ลองอ่านซ้ำแบบเบา ๆ ไม่ได้ที่นี่ ปล่อยตาม arp snapshot
    }
    const [hostname, openPorts] = await Promise.all([
      reverseDns(ip),
      parsed.data.checkPorts
        ? pool(COMMON_PORTS, 8, async (port) => ((await tcpCheck(ip, port, 1500)) ? port : -1))
            .then((r) => r.filter((x) => x >= 0))
        : Promise.resolve([] as number[]),
    ]);
    const vendor = lookupVendor(mac);
    const result = {
      ip, alive: true, hostname, mac, vendor,
      rttMs: p.rttMs, openPorts,
      label: mac ? labels.get(mac) ?? null : null,
    };
    alive.push(result);
    send('host', result);
    send('progress', { done, total: ips.length });
    return result;
  });

  if (!cancelled) {
    // บันทึกลง history
    const id = newId();
    db.prepare('INSERT INTO scan_history (id, range, started_at, finished_at, results) VALUES (?,?,?,?,?)')
      .run(id, parsed.data.cidr ?? `${parsed.data.startIp}-${parsed.data.endIp}`, nowIso(), nowIso(), JSON.stringify(alive));
    send('done', { scanId: id, aliveCount: alive.length, total: ips.length });
  }
  res.end();
});

// ===== Scan history =====
scannerRouter.get('/history', (_req, res) => {
  const rows = db.prepare('SELECT id, range, started_at, finished_at, results FROM scan_history ORDER BY started_at DESC LIMIT 50').all() as
    { id: string; range: string; started_at: string; finished_at: string; results: string }[];
  res.json(rows.map((r) => ({
    id: r.id, range: r.range, startedAt: r.started_at, finishedAt: r.finished_at,
    aliveCount: (JSON.parse(r.results) as unknown[]).length,
  })));
});

scannerRouter.get('/history/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM scan_history WHERE id = ?').get(req.params.id) as
    { id: string; range: string; started_at: string; results: string } | undefined;
  if (!row) return res.status(404).json({ error: 'ไม่พบ scan' });
  res.json({ id: row.id, range: row.range, startedAt: row.started_at, results: JSON.parse(row.results) });
});

// เปรียบเทียบ 2 scan → device ใหม่ / หายไป
scannerRouter.get('/compare/:oldId/:newId', (req, res) => {
  const get = (id: string) => {
    const row = db.prepare('SELECT results FROM scan_history WHERE id = ?').get(id) as { results: string } | undefined;
    return row ? (JSON.parse(row.results) as { ip: string; mac: string | null; hostname: string | null }[]) : null;
  };
  const oldScan = get(req.params.oldId);
  const newScan = get(req.params.newId);
  if (!oldScan || !newScan) return res.status(404).json({ error: 'ไม่พบ scan' });

  const key = (d: { ip: string; mac: string | null }) => d.mac ?? d.ip;
  const oldKeys = new Set(oldScan.map(key));
  const newKeys = new Set(newScan.map(key));
  res.json({
    appeared: newScan.filter((d) => !oldKeys.has(key(d))),
    disappeared: oldScan.filter((d) => !newKeys.has(key(d))),
  });
});

// ===== Device labels (MAC → label ถาวร) =====
scannerRouter.get('/labels', (_req, res) => {
  res.json(db.prepare('SELECT mac, label, updated_at as updatedAt FROM device_labels').all());
});

scannerRouter.put('/labels/:mac', (req, res) => {
  const mac = req.params.mac.toLowerCase();
  if (!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(mac)) return res.status(400).json({ error: 'MAC ไม่ถูกต้อง' });
  const label = z.string().max(100).safeParse(req.body?.label);
  if (!label.success) return res.status(400).json({ error: 'label ไม่ถูกต้อง' });
  if (!label.data.trim()) {
    db.prepare('DELETE FROM device_labels WHERE mac = ?').run(mac);
    return res.json({ ok: true, deleted: true });
  }
  db.prepare('INSERT INTO device_labels (mac, label, updated_at) VALUES (?,?,?) ON CONFLICT(mac) DO UPDATE SET label=excluded.label, updated_at=excluded.updated_at')
    .run(mac, label.data.trim(), nowIso());
  res.json({ ok: true, mac, label: label.data.trim() });
});
