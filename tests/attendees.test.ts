import { describe, it, expect, beforeEach } from "vitest";
import type Database from "better-sqlite3";
import { openDb } from "@/lib/db";
import * as A from "@/lib/attendees";
import type { ParsedRow } from "@/lib/importCsv";

const row = (email: string, over: Partial<ParsedRow> = {}): ParsedRow => ({
  email, name: email.split("@")[0], phone: "900", branchRaw: "Btech ECE", branches: ["Btech ECE"],
  batchRaw: "2008 Passout batch", batches: ["2008"], attending: "yes", companions: "", message: "",
  submittedAt: "2026-11-18T05:00:00.000Z", ...over,
});

let db: Database.Database;
beforeEach(() => {
  db = openDb(":memory:");
  A.applyReplace(db, [row("a@x.com"), row("b@x.com", { attending: "maybe" }), row("c@x.com", { attending: "declined" }), row("d@x.com")]);
});

describe("replace from form", () => {
  it("keeps entry status for emails still in the file and updates details", () => {
    A.setEntered(db, "a@x.com", true);
    A.applyReplace(db, [row("a@x.com", { name: "Alpha" }), row("b@x.com")]);
    const a = A.findByEmail(db, "a@x.com")!;
    expect(a.name).toBe("Alpha");
    expect(a.enteredAt).not.toBeNull();
  });
  it("deletes missing un-entered form rows, keeps missing entered rows flagged", () => {
    A.setEntered(db, "d@x.com", true);
    const res = A.applyReplace(db, [row("a@x.com")]);
    expect(A.findByEmail(db, "b@x.com")).toBeNull();
    expect(A.findByEmail(db, "d@x.com")!.notInLatest).toBe(true);
    expect(res).toMatchObject({ added: 0, updated: 1, removed: 2, keptEntered: 1 });
  });
  it("never deletes spot registrations; file data updates a spot row but keeps it spot and entered", () => {
    A.createSpot(db, { name: "Walk In", email: "W@x.com", phone: "1", branch: "MBA", batch: "2010", companions: "" }, true);
    A.createSpot(db, { name: "Other", email: "o@x.com", phone: "2", branch: "MBA", batch: "2011", companions: "" }, false);
    A.applyReplace(db, [row("w@x.com", { name: "Walk In Fixed" })]);
    const w = A.findByEmail(db, "w@x.com")!;
    expect(w).toMatchObject({ name: "Walk In Fixed", source: "spot", attending: "spot" });
    expect(w.enteredAt).not.toBeNull();
    expect(A.findByEmail(db, "o@x.com")).not.toBeNull();
  });
  it("re-entering a returning email clears the not-in-latest flag", () => {
    A.setEntered(db, "d@x.com", true);
    A.applyReplace(db, [row("a@x.com")]);
    A.applyReplace(db, [row("a@x.com"), row("d@x.com")]);
    expect(A.findByEmail(db, "d@x.com")!.notInLatest).toBe(false);
  });
  it("preview reports the same numbers without changing anything", () => {
    A.setEntered(db, "d@x.com", true);
    const p = A.previewReplace(db, [row("a@x.com"), row("new@x.com")]);
    expect(p).toMatchObject({ added: 1, updated: 1, removed: 2, keptEntered: 1, total: 2 });
    expect(A.findByEmail(db, "b@x.com")).not.toBeNull();
  });
});

describe("entry + stats", () => {
  it("setEntered is idempotent and keeps the first entry time", () => {
    const t1 = A.setEntered(db, "a@x.com", true)!.enteredAt;
    const t2 = A.setEntered(db, "A@X.com ", true)!.enteredAt;
    expect(t2).toBe(t1);
    expect(A.setEntered(db, "a@x.com", false)!.enteredAt).toBeNull();
    expect(A.setEntered(db, "nobody@x.com", true)).toBeNull();
  });
  it("stats exclude declined from registered; declined can still enter", () => {
    A.createSpot(db, { name: "S", email: "s@x.com", phone: "", branch: "", batch: "", companions: "" }, true);
    A.setEntered(db, "c@x.com", true);
    const s = A.stats(db);
    expect(s).toMatchObject({ registered: 4, entered: 2, yes: 2, maybe: 1, declined: 1, spot: 1 });
  });
  it("createSpot rejects duplicates", () => {
    expect(() => A.createSpot(db, { name: "x", email: "A@x.com", phone: "", branch: "", batch: "", companions: "" }, false)).toThrow(A.DuplicateError);
  });
  it("directory lists only entered people without contact info", () => {
    A.setEntered(db, "b@x.com", true);
    const d = A.enteredDirectory(db);
    expect(d).toHaveLength(1);
    expect(Object.keys(d[0]).sort()).toEqual(["batchRaw", "batches", "branchRaw", "branches", "enteredAt", "id", "name"]);
  });
  it("search matches name, email and phone digits", () => {
    A.applyReplace(db, [row("zed@x.com", { name: "Zed Kumar", phone: "+91 98450 12345" })]);
    expect(A.searchAttendees(db, "kumar")[0].email).toBe("zed@x.com");
    expect(A.searchAttendees(db, "9845012345")[0].email).toBe("zed@x.com");
    expect(A.searchAttendees(db, "ZED@")[0].email).toBe("zed@x.com");
    expect(A.searchAttendees(db, " ")).toEqual([]);
  });
});
