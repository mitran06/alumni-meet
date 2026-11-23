// Online SQLite backup (safe while the app is writing). Runs once, or every INTERVAL_MIN with --loop.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DB = process.env.DB_PATH || "/data/alumni.db";
const DIR = process.env.BACKUP_DIR || "/backups";
const KEEP = Number(process.env.KEEP || 48);
const EVERY = Number(process.env.INTERVAL_MIN || 60) * 60_000;

async function once() {
  if (!fs.existsSync(DB)) return console.log("no db yet, skipping");
  fs.mkdirSync(DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const out = path.join(DIR, `alumni-${stamp}.db`);
  const db = new Database(DB, { readonly: true, fileMustExist: true });
  try {
    await db.backup(out);
  } finally {
    db.close();
  }
  const old = fs.readdirSync(DIR).filter((f) => /^alumni-.*\.db$/.test(f)).sort().reverse().slice(KEEP);
  old.forEach((f) => fs.rmSync(path.join(DIR, f)));
  console.log(`backup ${out} (pruned ${old.length})`);
}

if (process.argv.includes("--loop")) {
  for (;;) {
    await once().catch((e) => console.error("backup failed", e));
    await new Promise((r) => setTimeout(r, EVERY));
  }
} else {
  await once();
}
