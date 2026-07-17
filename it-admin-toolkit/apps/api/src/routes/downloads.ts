import { Router } from 'express';
import { z } from 'zod';
import { db, newId, nowIso } from '../db.js';
import { SEED_LINKS } from '../seed-links.js';

export const downloadsRouter = Router();

const NET_TIMEOUT = Number(process.env.NET_TIMEOUT_MS ?? 5000);

interface LinkRow {
  id: string;
  name: string;
  category: string;
  vendor: string;
  url: string;
  version: string | null;
  description: string | null;
  icon: string | null;
  os: string;
  last_verified: string | null;
  link_ok: number | null;
  notes: string | null;
}

function rowToLink(r: LinkRow) {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    vendor: r.vendor,
    url: r.url,
    version: r.version ?? undefined,
    description: r.description ?? undefined,
    icon: r.icon ?? undefined,
    os: JSON.parse(r.os) as string[],
    lastVerified: r.last_verified ?? undefined,
    linkOk: r.link_ok === null ? undefined : r.link_ok === 1,
    notes: r.notes ?? undefined,
  };
}

const LinkInput = z.object({
  name: z.string().min(1).max(200),
  category: z.string().min(1).max(100),
  vendor: z.string().max(100).default(''),
  url: z.string().url().max(2000),
  version: z.string().max(100).optional(),
  description: z.string().max(1000).optional(),
  icon: z.string().max(500).optional(),
  os: z.array(z.enum(['windows', 'macos', 'linux'])).default([]),
  notes: z.string().max(1000).optional(),
});

const insertStmt = db.prepare(`
  INSERT INTO download_links (id, name, category, vendor, url, version, description, icon, os, last_verified, link_ok, notes)
  VALUES (@id, @name, @category, @vendor, @url, @version, @description, @icon, @os, NULL, NULL, @notes)
`);

export function seedLinksIfEmpty() {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM download_links').get() as { c: number }).c;
  if (count > 0) return;
  const tx = db.transaction(() => {
    for (const l of SEED_LINKS) {
      insertStmt.run({
        id: newId(),
        name: l.name,
        category: l.category,
        vendor: l.vendor,
        url: l.url,
        version: l.version ?? null,
        description: l.description ?? null,
        icon: null,
        os: JSON.stringify(l.os),
        notes: l.notes ?? null,
      });
    }
  });
  tx();
  console.log(`[db] seeded ${SEED_LINKS.length} download links`);
}

/** ยิง HEAD (fallback GET) เช็คว่า url ยังมีอยู่ไหม */
async function checkUrl(url: string): Promise<boolean> {
  const attempt = async (method: 'HEAD' | 'GET') => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), NET_TIMEOUT);
    try {
      const res = await fetch(url, {
        method,
        signal: ctrl.signal,
        redirect: 'follow',
        headers: { 'User-Agent': 'IT-Admin-Toolkit-LinkCheck/1.0' },
      });
      return res.status < 400;
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    return await attempt('HEAD');
  } catch {
    try {
      return await attempt('GET'); // บาง server บล็อก HEAD
    } catch {
      return false;
    }
  }
}

// GET /api/downloads
downloadsRouter.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM download_links ORDER BY category, name').all() as LinkRow[];
  res.json(rows.map(rowToLink));
});

// POST /api/downloads
downloadsRouter.post('/', (req, res) => {
  const parsed = LinkInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง', detail: parsed.error.flatten() });
  const id = newId();
  insertStmt.run({
    id,
    name: parsed.data.name,
    category: parsed.data.category,
    vendor: parsed.data.vendor,
    url: parsed.data.url,
    version: parsed.data.version ?? null,
    description: parsed.data.description ?? null,
    icon: parsed.data.icon ?? null,
    os: JSON.stringify(parsed.data.os),
    notes: parsed.data.notes ?? null,
  });
  const row = db.prepare('SELECT * FROM download_links WHERE id = ?').get(id) as LinkRow;
  res.status(201).json(rowToLink(row));
});

// PUT /api/downloads/:id
downloadsRouter.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM download_links WHERE id = ?').get(req.params.id) as LinkRow | undefined;
  if (!existing) return res.status(404).json({ error: 'ไม่พบลิงก์' });
  const parsed = LinkInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง', detail: parsed.error.flatten() });
  db.prepare(`
    UPDATE download_links SET name=@name, category=@category, vendor=@vendor, url=@url,
      version=@version, description=@description, icon=@icon, os=@os, notes=@notes WHERE id=@id
  `).run({
    id: req.params.id,
    name: parsed.data.name,
    category: parsed.data.category,
    vendor: parsed.data.vendor,
    url: parsed.data.url,
    version: parsed.data.version ?? null,
    description: parsed.data.description ?? null,
    icon: parsed.data.icon ?? null,
    os: JSON.stringify(parsed.data.os),
    notes: parsed.data.notes ?? null,
  });
  const row = db.prepare('SELECT * FROM download_links WHERE id = ?').get(req.params.id) as LinkRow;
  res.json(rowToLink(row));
});

// DELETE /api/downloads/:id
downloadsRouter.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM download_links WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'ไม่พบลิงก์' });
  res.json({ ok: true });
});

// POST /api/downloads/:id/check — เช็คลิงก์เดียว
downloadsRouter.post('/:id/check', async (req, res) => {
  const row = db.prepare('SELECT * FROM download_links WHERE id = ?').get(req.params.id) as LinkRow | undefined;
  if (!row) return res.status(404).json({ error: 'ไม่พบลิงก์' });
  const ok = await checkUrl(row.url);
  const now = nowIso();
  db.prepare('UPDATE download_links SET link_ok = ?, last_verified = ? WHERE id = ?').run(ok ? 1 : 0, now, row.id);
  res.json({ id: row.id, linkOk: ok, lastVerified: now });
});

// POST /api/downloads/check-all — เช็คทุกลิงก์ (parallel, จำกัด concurrency)
downloadsRouter.post('/check-all', async (_req, res) => {
  const rows = db.prepare('SELECT id, url FROM download_links').all() as { id: string; url: string }[];
  const now = nowIso();
  const update = db.prepare('UPDATE download_links SET link_ok = ?, last_verified = ? WHERE id = ?');

  const CONCURRENCY = 8;
  const results: { id: string; linkOk: boolean }[] = [];
  let index = 0;
  async function worker() {
    while (index < rows.length) {
      const item = rows[index++];
      const ok = await checkUrl(item.url);
      update.run(ok ? 1 : 0, now, item.id);
      results.push({ id: item.id, linkOk: ok });
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, rows.length) }, worker));

  const broken = results.filter((r) => !r.linkOk).length;
  res.json({ checked: results.length, broken, ok: results.length - broken, lastVerified: now, results });
});
