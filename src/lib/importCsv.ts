import Papa from "papaparse";
import { normEmail } from "./qr";

export type Attending = "yes" | "maybe" | "declined";

export type ParsedRow = {
  email: string;
  name: string;
  phone: string;
  branchRaw: string;
  branches: string[];
  batchRaw: string;
  batches: string[];
  attending: Attending;
  companions: string;
  message: string;
  submittedAt: string | null;
};

export class ImportError extends Error {}

const ACRONYMS = new Set(["ece", "eee", "eac", "cse", "mee", "ise", "aie", "me", "ee", "ce", "it", "ec", "cs", "ai", "ds"]);
const SIMPLE: Record<string, string> = {
  mba: "MBA", "e-mba": "E-MBA", "e mba": "E-MBA", emba: "E-MBA",
  phd: "PhD", "ph.d": "PhD", "ph.d.": "PhD",
  mtech: "Mtech", "m tech": "Mtech", "m.tech": "Mtech", "m-tech": "Mtech",
  mca: "MCA", bca: "BCA",
};

export function normalizeBranch(s: string): string {
  const t = s.trim().replace(/\s+/g, " ");
  if (!t) return "";
  const k = t.toLowerCase();
  if (/^(b\s*\.?\s*-?\s*tech[\s.-]*)?cse\s*-?\s*\(?\s*ai\s*\)?$/.test(k)) return "Btech CSE (AI)";
  if (SIMPLE[k]) return SIMPLE[k];
  const m = k.match(/^b\s*\.?\s*-?\s*tech[\s.-]*(.*)$/);
  if (m) {
    const rest = m[1].trim();
    if (!rest) return "Btech";
    const pretty = rest
      .split(" ")
      .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(" ");
    return `Btech ${pretty}`;
  }
  return t;
}

function splitMulti(s: string): string[] {
  return s.split(";").map((x) => x.trim()).filter(Boolean);
}

function uniq(xs: string[]): string[] {
  return [...new Set(xs.filter(Boolean))];
}

export function parseBranches(s: string): string[] {
  return uniq(splitMulti(s).map(normalizeBranch));
}

/** Degree order used on the desk board. */
export const DEPARTMENTS = ["B.Tech", "M.Tech", "PhD", "MBA", "MCA", "BCA", "Other"] as const;

// bare engineering branch names people type without "Btech" in front
const UG_BRANCH = /^(b\.?\s*e\b|cse|ece|eee|eac|mee|ise|aie|ee|ec|cs|it|me|ce|ai|ds|aero|mech|civil|computer|electrical|electronics)/;

/** Degree(s) from the free-text branch answer, e.g. "Btech EEE, Phd, Mtech" -> B.Tech, PhD, M.Tech. */
export function parseDepartments(branchRaw: string): string[] {
  const parts = branchRaw.split(/[;,/]/).map((p) => p.trim().toLowerCase()).filter(Boolean);
  if (!parts.length) return [];
  const found = new Set<string>();
  let unknown = false;
  for (const p of parts) {
    if (/\bph\.?\s*d\b/.test(p)) found.add("PhD");
    else if (/\bm\.?\s*-?\s*tech\b/.test(p)) found.add("M.Tech");
    else if (/\b(e\s*-?\s*)?mba\b/.test(p)) found.add("MBA");
    else if (/\bmca\b/.test(p)) found.add("MCA");
    else if (/\bbca\b/.test(p)) found.add("BCA");
    else if (/\bb\.?\s*-?\s*tech\b/.test(p) || UG_BRANCH.test(p)) found.add("B.Tech");
    else unknown = true; // e.g. a specialisation like "VLSI" next to "Mtech"
  }
  if (!found.size && unknown) found.add("Other");
  return DEPARTMENTS.filter((d) => found.has(d));
}

export function parseBatches(s: string): string[] {
  return uniq(
    splitMulti(s).map((p) => {
      const y = p.match(/\b(19|20)\d{2}\b/);
      if (y) return y[0];
      if (/staff/i.test(p)) return "Staff";
      return p;
    }),
  );
}

/** Google Forms exports: "2026/11/18 10:43:13 am GMT+5:30" or Sheets "11/18/2026 22:43:13" (assumed IST). */
export function parseTimestamp(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?\s*(?:GMT([+-]\d{1,2})(?::?(\d{2}))?)?$/i);
  let y: number, mo: number, d: number, h: number, mi: number, sec: number, offMin = 330;
  if (m) {
    [y, mo, d, h, mi] = [+m[1], +m[2], +m[3], +m[4], +m[5]];
    sec = m[6] ? +m[6] : 0;
    if (m[7]) {
      const pm = m[7].toLowerCase() === "pm";
      if (h === 12) h = pm ? 12 : 0;
      else if (pm) h += 12;
    }
    if (m[8]) {
      const sign = m[8].startsWith("-") ? -1 : 1;
      offMin = sign * (Math.abs(+m[8]) * 60 + (m[9] ? +m[9] : 0));
    }
  } else {
    m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return null;
    [mo, d, y, h, mi] = [+m[1], +m[2], +m[3], +m[4], +m[5]];
    sec = m[6] ? +m[6] : 0;
  }
  const ms = Date.UTC(y, mo - 1, d, h, mi, sec) - offMin * 60_000;
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

function mapAttending(s: string): Attending {
  const k = s.trim().toLowerCase();
  if (!k) return "yes";
  if (/sorry|can't|cant|cannot|can’t|^no\b/.test(k)) return "declined";
  if (/try|maybe|not sure/.test(k)) return "maybe";
  return "yes";
}

type Cols = Partial<Record<"timestamp" | "name" | "attending" | "companions" | "branch" | "batch" | "phone" | "email" | "message", number>>;

function findColumns(header: string[]): Cols {
  const h = header.map((x) => x.replace(/^﻿/, "").trim().toLowerCase());
  const find = (pred: (x: string) => boolean) => {
    const i = h.findIndex(pred);
    return i === -1 ? undefined : i;
  };
  return {
    timestamp: find((x) => x.includes("timestamp")),
    name: find((x) => x === "name") ?? find((x) => x.includes("name") && !x.includes("email")),
    attending: find((x) => x.includes("attending")),
    companions: find((x) => x.includes("accompany")),
    branch: find((x) => x.includes("branch")),
    batch: find((x) => x.includes("batch")),
    phone: find((x) => x.includes("contact") || x.includes("phone") || x.includes("mobile")),
    email: find((x) => x.includes("email")),
    message: find((x) => x.includes("message")),
  };
}

export function parseFormCsv(text: string): { rows: ParsedRow[]; warnings: string[] } {
  const parsed = Papa.parse<string[]>(text.replace(/^﻿/, ""), { skipEmptyLines: "greedy" });
  const data = parsed.data;
  if (!data.length) throw new ImportError("The file is empty.");
  const cols = findColumns(data[0]);
  if (cols.email === undefined) throw new ImportError("Couldn't find an email column. Upload the CSV exported from the registration form.");
  if (cols.name === undefined) throw new ImportError("Couldn't find a name column. Upload the CSV exported from the registration form.");

  const warnings: string[] = [];
  const byEmail = new Map<string, ParsedRow>();
  data.slice(1).forEach((r, i) => {
    const get = (k: keyof Cols) => (cols[k] === undefined ? "" : (r[cols[k]!] ?? "").trim());
    const email = normEmail(get("email"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      warnings.push(`Row ${i + 2}: skipped, no valid email (${get("name") || "no name"})`);
      return;
    }
    const row: ParsedRow = {
      email,
      name: get("name").replace(/\s+/g, " ") || email,
      phone: get("phone"),
      branchRaw: get("branch"),
      branches: parseBranches(get("branch")),
      batchRaw: get("batch"),
      batches: parseBatches(get("batch")),
      attending: mapAttending(get("attending")),
      companions: get("companions"),
      message: get("message"),
      submittedAt: parseTimestamp(get("timestamp")),
    };
    const prev = byEmail.get(email);
    if (!prev || !prev.submittedAt || !row.submittedAt || row.submittedAt >= prev.submittedAt) {
      byEmail.set(email, row);
    }
  });
  return { rows: [...byEmail.values()], warnings };
}
