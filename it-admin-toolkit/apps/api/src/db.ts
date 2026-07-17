import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DATABASE_PATH ?? './data/toolkit.db';

fs.mkdirSync(path.dirname(path.resolve(DB_PATH)), { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ===== Migrations (แบบง่าย: run ทุกครั้ง, IF NOT EXISTS) =====
db.exec(`
CREATE TABLE IF NOT EXISTS scripts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL CHECK (language IN ('powershell','bash','batch','python','sql','other')),
  category TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',          -- JSON array
  code TEXT NOT NULL,
  variables TEXT,                            -- JSON array | NULL
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  usage_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS download_links (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  vendor TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  version TEXT,
  description TEXT,
  icon TEXT,
  os TEXT NOT NULL DEFAULT '[]',            -- JSON array
  last_verified TEXT,
  link_ok INTEGER,                           -- NULL = ยังไม่เช็ค, 1/0
  notes TEXT
);

CREATE TABLE IF NOT EXISTS scan_history (
  id TEXT PRIMARY KEY,
  range TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  results TEXT NOT NULL DEFAULT '[]'         -- JSON array ของ ScanResult
);

CREATE TABLE IF NOT EXISTS device_labels (
  mac TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wol_devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mac TEXT NOT NULL,
  notes TEXT
);
`);

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}
