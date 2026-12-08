import type Database from "better-sqlite3";
import { normEmail } from "./qr";
import { DEPARTMENTS, parseBatches, parseBranches, parseDepartments, type ParsedRow } from "./importCsv";

export type AttendingAll = "yes" | "maybe" | "declined" | "spot";

export type Attendee = {
  id: number;
  email: string;
  name: string;
  phone: string;
  branchRaw: string;
  branches: string[];
  batchRaw: string;
  batches: string[];
  attending: AttendingAll;
  companions: string;
  message: string;
  source: "form" | "spot";
  submittedAt: string | null;
  enteredAt: string | null;
  notInLatest: boolean;
};

type Row = {
  id: number; email: string; name: string; phone: string; branch_raw: string; branches: string;
  batch_raw: string; batches: string; attending: AttendingAll; companions: string; message: string;
  source: "form" | "spot"; submitted_at: string | null; entered_at: string | null; not_in_latest: number;
};

function toAttendee(r: Row): Attendee {
  return {
    id: r.id, email: r.email, name: r.name, phone: r.phone,
    branchRaw: r.branch_raw, branches: JSON.parse(r.branches), batchRaw: r.batch_raw, batches: JSON.parse(r.batches),
    attending: r.attending, companions: r.companions, message: r.message, source: r.source,
    submittedAt: r.submitted_at, enteredAt: r.entered_at, notInLatest: !!r.not_in_latest,
  };
}

const now = () => new Date().toISOString();

export class DuplicateError extends Error {
  constructor(public attendee: Attendee) {
    super("Someone with this email is already registered.");
  }
}

export function findByEmail(db: Database.Database, email: string): Attendee | null {
  const r = db.prepare("SELECT * FROM attendees WHERE email = ?").get(normEmail(email)) as Row | undefined;
  return r ? toAttendee(r) : null;
}

export function findById(db: Database.Database, id: number): Attendee | null {
  const r = db.prepare("SELECT * FROM attendees WHERE id = ?").get(id) as Row | undefined;
  return r ? toAttendee(r) : null;
}

export function listAll(db: Database.Database): Attendee[] {
  return (db.prepare("SELECT * FROM attendees ORDER BY name COLLATE NOCASE").all() as Row[]).map(toAttendee);
}

export function setEntered(db: Database.Database, email: string, entered: boolean): Attendee | null {
  const e = normEmail(email);
  if (entered) {
    db.prepare("UPDATE attendees SET entered_at = COALESCE(entered_at, ?), updated_at = ? WHERE email = ?").run(now(), now(), e);
  } else {
    db.prepare("UPDATE attendees SET entered_at = NULL, updated_at = ? WHERE email = ?").run(now(), e);
  }
  return findByEmail(db, e);
}

export function searchAttendees(db: Database.Database, q: string, limit = 25): Attendee[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const digits = t.replace(/\D/g, "");
  const like = `%${t.replace(/[%_]/g, "")}%`;
  const rows = db
    .prepare(
      `SELECT * FROM attendees
       WHERE lower(name) LIKE @like OR email LIKE @like
          OR (@digits != '' AND length(@digits) >= 4 AND replace(replace(replace(replace(phone,' ',''),'+',''),'-',''),'(','') LIKE '%' || @digits || '%')
       ORDER BY (lower(name) LIKE @prefix) DESC, name COLLATE NOCASE LIMIT @limit`,
    )
    .all({ like, digits, prefix: `${t}%`, limit }) as Row[];
  return rows.map(toAttendee);
}

export type SpotInput = { name: string; email: string; phone: string; branch: string; batch: string; companions: string };

export function createSpot(db: Database.Database, input: SpotInput, markEntered: boolean): Attendee {
  const email = normEmail(input.email);
  const existing = findByEmail(db, email);
  if (existing) throw new DuplicateError(existing);
  const t = now();
  db.prepare(
    `INSERT INTO attendees (email, name, phone, branch_raw, branches, batch_raw, batches, attending, companions, message, source, submitted_at, entered_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'spot', ?, '', 'spot', ?, ?, ?, ?)`,
  ).run(
    email, input.name.trim(), input.phone.trim(), input.branch.trim(), JSON.stringify(parseBranches(input.branch)),
    input.batch.trim(), JSON.stringify(parseBatches(input.batch)), input.companions.trim(), t, markEntered ? t : null, t, t,
  );
  return findByEmail(db, email)!;
}

export type ReplaceSummary = { total: number; added: number; updated: number; removed: number; keptEntered: number; spotKept: number };

function planReplace(db: Database.Database, rows: ParsedRow[]) {
  const existing = db.prepare("SELECT email, source, entered_at FROM attendees").all() as { email: string; source: string; entered_at: string | null }[];
  const incoming = new Set(rows.map((r) => r.email));
  const known = new Map(existing.map((e) => [e.email, e]));
  const toDelete: string[] = [];
  const toFlag: string[] = [];
  let spotKept = 0;
  for (const e of existing) {
    if (incoming.has(e.email)) continue;
    if (e.source === "spot") spotKept++;
    else if (e.entered_at) toFlag.push(e.email);
    else toDelete.push(e.email);
  }
  const added = rows.filter((r) => !known.has(r.email)).length;
  const summary: ReplaceSummary = {
    total: rows.length, added, updated: rows.length - added, removed: toDelete.length,
    keptEntered: toFlag.length, spotKept,
  };
  return { summary, toDelete, toFlag, known };
}

export function previewReplace(db: Database.Database, rows: ParsedRow[]): ReplaceSummary {
  return planReplace(db, rows).summary;
}

export function applyReplace(db: Database.Database, rows: ParsedRow[]): ReplaceSummary {
  return db.transaction(() => {
    const { summary, toDelete, toFlag, known } = planReplace(db, rows);
    const t = now();
    const del = db.prepare("DELETE FROM attendees WHERE email = ?");
    const flag = db.prepare("UPDATE attendees SET not_in_latest = 1, updated_at = ? WHERE email = ?");
    toDelete.forEach((e) => del.run(e));
    toFlag.forEach((e) => flag.run(t, e));
    const insert = db.prepare(
      `INSERT INTO attendees (email, name, phone, branch_raw, branches, batch_raw, batches, attending, companions, message, source, submitted_at, created_at, updated_at)
       VALUES (@email, @name, @phone, @branchRaw, @branches, @batchRaw, @batches, @attending, @companions, @message, 'form', @submittedAt, @t, @t)`,
    );
    const update = db.prepare(
      `UPDATE attendees SET name=@name, phone=@phone, branch_raw=@branchRaw, branches=@branches, batch_raw=@batchRaw, batches=@batches,
         attending = CASE WHEN source = 'spot' THEN 'spot' ELSE @attending END,
         companions=@companions, message=@message, submitted_at=@submittedAt, not_in_latest=0, updated_at=@t
       WHERE email=@email`,
    );
    for (const r of rows) {
      const p = { ...r, branches: JSON.stringify(r.branches), batches: JSON.stringify(r.batches), t };
      (known.has(r.email) ? update : insert).run(p);
    }
    db.prepare("INSERT INTO meta (key, value) VALUES ('last_import', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(t);
    return summary;
  })();
}

export function getMeta(db: Database.Database, key: string): string | null {
  const r = db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as { value: string } | undefined;
  return r?.value ?? null;
}

export type DirectoryEntry = { id: number; name: string; batches: string[]; branches: string[]; batchRaw: string; branchRaw: string; enteredAt: string };

export function enteredDirectory(db: Database.Database): DirectoryEntry[] {
  const rows = db
    .prepare("SELECT id, name, batches, branches, batch_raw, branch_raw, entered_at FROM attendees WHERE entered_at IS NOT NULL ORDER BY name COLLATE NOCASE")
    .all() as { id: number; name: string; batches: string; branches: string; batch_raw: string; branch_raw: string; entered_at: string }[];
  return rows.map((r) => ({
    id: r.id, name: r.name, batches: JSON.parse(r.batches), branches: JSON.parse(r.branches),
    batchRaw: r.batch_raw, branchRaw: r.branch_raw, enteredAt: r.entered_at,
  }));
}

export type Stats = {
  registered: number; entered: number; yes: number; maybe: number; declined: number; spot: number;
  windows: { id: number; name: string; batch: string; entered: boolean; attending: AttendingAll }[];
  byBatch: { key: string; total: number; entered: number }[];
  byBranch: { key: string; total: number; entered: number }[];
  byDepartment: { key: string; total: number; entered: number }[];
  /** one entry per counted guest, so the board can total any range of batch years without double counting */
  years: { years: number[]; entered: boolean }[];
  recent: { id: number; name: string; batchRaw: string; branchRaw: string; enteredAt: string }[];
  timeline: string[];
  lastImport: string | null;
};

const deptRank = (k: string) => {
  const i = (DEPARTMENTS as readonly string[]).indexOf(k);
  return i === -1 ? DEPARTMENTS.length : i;
};

export function stats(db: Database.Database): Stats {
  const all = listAll(db);
  const count = (f: (a: Attendee) => boolean) => all.filter(f).length;
  const counted = all.filter((a) => a.attending !== "declined" || a.enteredAt);
  const group = (pick: (a: Attendee) => string[]) => {
    const m = new Map<string, { total: number; entered: number }>();
    for (const a of counted) {
      for (const k of pick(a).length ? pick(a) : ["Unspecified"]) {
        const v = m.get(k) ?? { total: 0, entered: 0 };
        v.total++;
        if (a.enteredAt) v.entered++;
        m.set(k, v);
      }
    }
    return [...m.entries()].map(([key, v]) => ({ key, ...v }));
  };
  const entered = all.filter((a) => a.enteredAt).sort((a, b) => (b.enteredAt! < a.enteredAt! ? -1 : 1));
  return {
    registered: count((a) => a.attending !== "declined"),
    entered: entered.length,
    yes: count((a) => a.attending === "yes"),
    maybe: count((a) => a.attending === "maybe"),
    declined: count((a) => a.attending === "declined"),
    spot: count((a) => a.attending === "spot"),
    windows: counted
      .slice()
      .sort((a, b) => a.id - b.id)
      .map((a) => ({ id: a.id, name: a.name, batch: a.batches[0] ?? "", entered: !!a.enteredAt, attending: a.attending })),
    byBatch: group((a) => a.batches).sort((a, b) => (a.key === "Staff" ? 1 : b.key === "Staff" ? -1 : a.key.localeCompare(b.key))),
    byBranch: group((a) => a.branches).sort((a, b) => b.total - a.total),
    byDepartment: group((a) => parseDepartments(a.branchRaw)).sort((a, b) => deptRank(a.key) - deptRank(b.key)),
    years: counted.map((a) => ({ years: a.batches.filter((b) => /^\d{4}$/.test(b)).map(Number), entered: !!a.enteredAt })),
    recent: entered.slice(0, 8).map((a) => ({ id: a.id, name: a.name, batchRaw: a.batchRaw, branchRaw: a.branchRaw, enteredAt: a.enteredAt! })),
    timeline: entered.map((a) => a.enteredAt!).reverse(),
    lastImport: getMeta(db, "last_import"),
  };
}
