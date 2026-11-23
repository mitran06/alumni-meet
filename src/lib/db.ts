import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS attendees (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  branch_raw TEXT NOT NULL DEFAULT '',
  branches TEXT NOT NULL DEFAULT '[]',
  batch_raw TEXT NOT NULL DEFAULT '',
  batches TEXT NOT NULL DEFAULT '[]',
  attending TEXT NOT NULL CHECK (attending IN ('yes','maybe','declined','spot')),
  companions TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL CHECK (source IN ('form','spot')),
  submitted_at TEXT,
  entered_at TEXT,
  not_in_latest INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS attendees_entered ON attendees(entered_at);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

export function openDb(file: string): Database.Database {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}

const g = globalThis as unknown as { __alumniDb?: Database.Database };

export function getDb(): Database.Database {
  if (!g.__alumniDb) g.__alumniDb = openDb(process.env.DB_PATH || path.join(process.cwd(), "data", "alumni.db"));
  return g.__alumniDb;
}
