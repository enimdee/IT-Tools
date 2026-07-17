import { Router } from 'express';
import { z } from 'zod';
import { db, newId, nowIso } from '../db.js';
import { SEED_SCRIPTS } from '../seed-scripts.js';

export const scriptsRouter = Router();

// ===== helpers =====
interface ScriptRow {
  id: string;
  title: string;
  description: string;
  language: string;
  category: string;
  tags: string;
  code: string;
  variables: string | null;
  created_at: string;
  updated_at: string;
  usage_count: number;
}

function rowToScript(r: ScriptRow) {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    language: r.language,
    category: r.category,
    tags: JSON.parse(r.tags) as string[],
    code: r.code,
    variables: r.variables ? JSON.parse(r.variables) : undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    usageCount: r.usage_count,
  };
}

const ScriptInput = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).default(''),
  language: z.enum(['powershell', 'bash', 'batch', 'python', 'sql', 'other']),
  category: z.string().min(1).max(100),
  tags: z.array(z.string().max(50)).max(20).default([]),
  code: z.string().max(200_000),
  variables: z
    .array(z.object({
      name: z.string().min(1).max(64),
      description: z.string().max(500).default(''),
      defaultValue: z.string().max(1000).default(''),
    }))
    .optional(),
});

const insertStmt = db.prepare(`
  INSERT INTO scripts (id, title, description, language, category, tags, code, variables, created_at, updated_at, usage_count)
  VALUES (@id, @title, @description, @language, @category, @tags, @code, @variables, @created_at, @updated_at, @usage_count)
`);

// ===== seed ถ้าตารางว่าง =====
export function seedScriptsIfEmpty() {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM scripts').get() as { c: number }).c;
  if (count > 0) return;
  const now = nowIso();
  const tx = db.transaction(() => {
    for (const s of SEED_SCRIPTS) {
      insertStmt.run({
        id: newId(),
        title: s.title,
        description: s.description,
        language: s.language,
        category: s.category,
        tags: JSON.stringify(s.tags),
        code: s.code,
        variables: s.variables ? JSON.stringify(s.variables) : null,
        created_at: now,
        updated_at: now,
        usage_count: 0,
      });
    }
  });
  tx();
  console.log(`[db] seeded ${SEED_SCRIPTS.length} scripts`);
}

// ===== routes =====

// GET /api/scripts?q=&language=&category=
scriptsRouter.get('/', (req, res) => {
  const q = String(req.query.q ?? '').trim();
  const language = String(req.query.language ?? '').trim();
  const category = String(req.query.category ?? '').trim();

  let sql = 'SELECT * FROM scripts WHERE 1=1';
  const params: Record<string, string> = {};
  if (q) {
    sql += ' AND (title LIKE @q OR description LIKE @q OR tags LIKE @q OR code LIKE @q)';
    params.q = `%${q}%`;
  }
  if (language) {
    sql += ' AND language = @language';
    params.language = language;
  }
  if (category) {
    sql += ' AND category = @category';
    params.category = category;
  }
  sql += ' ORDER BY category, title';
  const rows = db.prepare(sql).all(params) as ScriptRow[];
  res.json(rows.map(rowToScript));
});

// GET /api/scripts/export — ทั้ง library เป็น JSON
scriptsRouter.get('/export', (_req, res) => {
  const rows = db.prepare('SELECT * FROM scripts ORDER BY category, title').all() as ScriptRow[];
  res.setHeader('Content-Disposition', 'attachment; filename="script-library.json"');
  res.json({ exportedAt: nowIso(), scripts: rows.map(rowToScript) });
});

// POST /api/scripts/import — เพิ่มจาก JSON (ข้าม title ที่ซ้ำ)
scriptsRouter.post('/import', (req, res) => {
  const body = z.object({ scripts: z.array(ScriptInput.passthrough()) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'ไฟล์ import ไม่ถูกต้อง', detail: body.error.flatten() });

  const existing = new Set(
    (db.prepare('SELECT title FROM scripts').all() as { title: string }[]).map((r) => r.title)
  );
  const now = nowIso();
  let added = 0, skipped = 0;
  const tx = db.transaction(() => {
    for (const s of body.data.scripts) {
      if (existing.has(s.title)) { skipped++; continue; }
      insertStmt.run({
        id: newId(),
        title: s.title,
        description: s.description ?? '',
        language: s.language,
        category: s.category,
        tags: JSON.stringify(s.tags ?? []),
        code: s.code,
        variables: s.variables ? JSON.stringify(s.variables) : null,
        created_at: now,
        updated_at: now,
        usage_count: 0,
      });
      added++;
    }
  });
  tx();
  res.json({ added, skipped });
});

// GET /api/scripts/:id
scriptsRouter.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM scripts WHERE id = ?').get(req.params.id) as ScriptRow | undefined;
  if (!row) return res.status(404).json({ error: 'ไม่พบ script' });
  res.json(rowToScript(row));
});

// POST /api/scripts
scriptsRouter.post('/', (req, res) => {
  const parsed = ScriptInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง', detail: parsed.error.flatten() });
  const now = nowIso();
  const id = newId();
  insertStmt.run({
    id,
    title: parsed.data.title,
    description: parsed.data.description,
    language: parsed.data.language,
    category: parsed.data.category,
    tags: JSON.stringify(parsed.data.tags),
    code: parsed.data.code,
    variables: parsed.data.variables ? JSON.stringify(parsed.data.variables) : null,
    created_at: now,
    updated_at: now,
    usage_count: 0,
  });
  const row = db.prepare('SELECT * FROM scripts WHERE id = ?').get(id) as ScriptRow;
  res.status(201).json(rowToScript(row));
});

// PUT /api/scripts/:id
scriptsRouter.put('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM scripts WHERE id = ?').get(req.params.id) as ScriptRow | undefined;
  if (!existing) return res.status(404).json({ error: 'ไม่พบ script' });
  const parsed = ScriptInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง', detail: parsed.error.flatten() });
  db.prepare(`
    UPDATE scripts SET title=@title, description=@description, language=@language, category=@category,
      tags=@tags, code=@code, variables=@variables, updated_at=@updated_at WHERE id=@id
  `).run({
    id: req.params.id,
    title: parsed.data.title,
    description: parsed.data.description,
    language: parsed.data.language,
    category: parsed.data.category,
    tags: JSON.stringify(parsed.data.tags),
    code: parsed.data.code,
    variables: parsed.data.variables ? JSON.stringify(parsed.data.variables) : null,
    updated_at: nowIso(),
  });
  const row = db.prepare('SELECT * FROM scripts WHERE id = ?').get(req.params.id) as ScriptRow;
  res.json(rowToScript(row));
});

// DELETE /api/scripts/:id
scriptsRouter.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM scripts WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'ไม่พบ script' });
  res.json({ ok: true });
});

// POST /api/scripts/:id/use — นับจำนวนครั้งที่ใช้
scriptsRouter.post('/:id/use', (req, res) => {
  const info = db.prepare('UPDATE scripts SET usage_count = usage_count + 1 WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'ไม่พบ script' });
  res.json({ ok: true });
});
