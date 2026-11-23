// Dev-only: fills ./data/dev.db with fake alumni so the UI can be previewed. Never run against production.
import { openDb } from "../src/lib/db";
import { applyReplace, setEntered, createSpot } from "../src/lib/attendees";
import type { ParsedRow } from "../src/lib/importCsv";

const first = ["Aarav", "Diya", "Rohan", "Meera", "Kiran", "Ananya", "Vikram", "Lakshmi", "Arjun", "Sneha", "Rahul", "Priya", "Nikhil", "Kavya", "Sanjay", "Divya", "Harish", "Pooja", "Varun", "Nandini", "Suresh", "Aditi", "Manoj", "Shruti", "Gautam", "Ishita", "Abhinav", "Revathi", "Karthik", "Bhavana"];
const last = ["Iyer", "Reddy", "Nair", "Sharma", "Rao", "Menon", "Pillai", "Kumar", "Hegde", "Shetty", "Krishnan", "Varma", "Joshi", "Bhat", "Gowda"];
const branches = ["Btech CSE", "Btech ECE", "Btech EEE", "Btech MEE", "MBA", "Btech EAC", "Mtech", "Btech CSE (AI)"];
const batches = ["2006", "2007", "2008", "2013", "2018", "2020", "2022", "2024", "2025", "2026"];
const comp = ["NA", "Spouse", "None", "Friend", "Spouse/Kid", "Mother", "Wife and two kids", "-"];

let s = 42;
const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];

const db = openDb(process.env.DB_PATH || "data/dev.db");
const rows: ParsedRow[] = Array.from({ length: 104 }, (_, i) => {
  const name = `${pick(first)} ${pick(last)}`;
  const b = pick(batches);
  const br = pick(branches);
  return {
    email: `${name.toLowerCase().replace(/\s+/g, ".")}${i}@example.com`, name, phone: `+91 9${String(100000000 + Math.floor(r() * 899999999))}`,
    branchRaw: br, branches: [br], batchRaw: `${b} Passout batch`, batches: [b],
    attending: i % 21 === 0 ? "declined" : i % 4 === 0 ? "maybe" : "yes", companions: pick(comp), message: i % 7 === 0 ? "Can't wait to see everyone!" : "", submittedAt: new Date(Date.UTC(2026, 10, 18 + (i % 5), 5, i)).toISOString(),
  };
});
rows.push({ email: "demo@example.com", name: "Asha Ramachandran", phone: "+91 98450 12345", branchRaw: "Btech ECE", branches: ["Btech ECE"], batchRaw: "2008 Passout batch", batches: ["2008"], attending: "yes", companions: "Spouse", message: "", submittedAt: null });
applyReplace(db, rows);
const enter = Number(process.env.ENTER ?? 38);
rows.slice(0, enter).forEach((x, i) => { if (i % 3 !== 2) setEntered(db, x.email, true); });
try { createSpot(db, { name: "Walk-in Guest", email: "walkin@example.com", phone: "9000000000", branch: "MBA", batch: "2010", companions: "" }, true); } catch {}
console.log("seeded", rows.length);
