import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseFormCsv, normalizeBranch, parseBatches, parseTimestamp, ImportError } from "@/lib/importCsv";

const fixture = fs.readFileSync(path.join(__dirname, "fixtures/form.csv"), "utf8");

describe("parseFormCsv", () => {
  const { rows } = parseFormCsv(fixture);
  const by = (e: string) => rows.find((r) => r.email === e)!;

  it("dedupes by normalized email keeping the latest timestamp", () => {
    expect(rows).toHaveLength(5);
    expect(by("asha.rao@example.com").name).toBe("Asha R (updated)");
    expect(by("asha.rao@example.com").companions).toBe("Spouse/Kid");
  });
  it("maps attending answers", () => {
    expect(by("asha.rao@example.com").attending).toBe("yes");
    expect(by("bharat@example.com").attending).toBe("maybe");
    expect(by("chitra@example.com").attending).toBe("declined");
  });
  it("splits multi-value batch and branch", () => {
    expect(by("bharat@example.com").batches).toEqual(["2020", "2022"]);
    expect(by("bharat@example.com").batchRaw).toBe("2020 Passout batch;2022 Passout batch");
    expect(by("dev@example.com").branches).toEqual(["Btech CSE", "Btech CSE (AI)"]);
    expect(by("dev@example.com").batches).toEqual(["Staff"]);
  });
  it("trims names and keeps phone/companions as typed", () => {
    expect(by("bharat@example.com").name).toBe("Bharat K");
    expect(by("bharat@example.com").phone).toBe("+91 99000 11111");
    expect(by("dev@example.com").companions).toBe("Wife and two kids");
  });
  it("handles BOM + CRLF", () => {
    const r = parseFormCsv("﻿" + fixture.replace(/\n/g, "\r\n")).rows;
    expect(r).toHaveLength(5);
  });
  it("handles reordered columns", () => {
    const r = parseFormCsv("Email Address,Name\nx@y.com,X\n").rows;
    expect(r).toEqual([expect.objectContaining({ email: "x@y.com", name: "X", attending: "yes", batches: [], branches: [] })]);
  });
  it("throws ImportError when email or name column is missing", () => {
    expect(() => parseFormCsv("Timestamp,Name\n1,2\n")).toThrow(ImportError);
    expect(() => parseFormCsv("Email Address,Phone\na@b.com,1\n")).toThrow(ImportError);
  });
  it("skips rows without a valid email and reports a warning", () => {
    const r = parseFormCsv("Name,Email Address\nA,\nB,notanemail\nC,c@d.com\n");
    expect(r.rows.map((x) => x.email)).toEqual(["c@d.com"]);
    expect(r.warnings).toHaveLength(2);
  });
});

describe("normalizers", () => {
  it("normalizes branch spellings", () => {
    expect(normalizeBranch("BTech EAC")).toBe("Btech EAC");
    expect(normalizeBranch(" btech  ece ")).toBe("Btech ECE");
    expect(normalizeBranch("B tech Aero")).toBe("Btech Aero");
    expect(normalizeBranch("CSE AI")).toBe("Btech CSE (AI)");
    expect(normalizeBranch("Btech-CSE(AI)")).toBe("Btech CSE (AI)");
    expect(normalizeBranch("MBA")).toBe("MBA");
    expect(normalizeBranch("Phd")).toBe("PhD");
    expect(normalizeBranch("CIR, Manager Placements")).toBe("CIR, Manager Placements");
  });
  it("extracts batch years", () => {
    expect(parseBatches("2013 Passout batch;2026 Passout batch")).toEqual(["2013", "2026"]);
    expect(parseBatches("Staff")).toEqual(["Staff"]);
    expect(parseBatches("")).toEqual([]);
  });
  it("parses form timestamps", () => {
    expect(parseTimestamp("2026/11/18 10:43:13 am GMT+5:30")).toBe("2026-11-18T05:13:13.000Z");
    expect(parseTimestamp("2026/11/18 12:15:00 am GMT+5:30")).toBe("2026-11-17T18:45:00.000Z");
    expect(parseTimestamp("11/18/2026 22:43:13")).toBe("2026-11-18T17:13:13.000Z");
    expect(parseTimestamp("garbage")).toBeNull();
  });
});

describe("parseDepartments", () => {
  it("maps branch answers seen in the real form to degrees", async () => {
    const { parseDepartments } = await import("@/lib/importCsv");
    expect(parseDepartments("Btech ECE")).toEqual(["B.Tech"]);
    expect(parseDepartments("B. Tech EAC")).toEqual(["B.Tech"]);
    expect(parseDepartments("Btech- CSE-AI")).toEqual(["B.Tech"]);
    expect(parseDepartments("CSE AI")).toEqual(["B.Tech"]);
    expect(parseDepartments("AIE")).toEqual(["B.Tech"]);
    expect(parseDepartments("B tech Aero")).toEqual(["B.Tech"]);
    expect(parseDepartments("Btech ECE, Ece")).toEqual(["B.Tech"]);
    expect(parseDepartments("Mtech")).toEqual(["M.Tech"]);
    expect(parseDepartments("Mtech, VLSI")).toEqual(["M.Tech"]);
    expect(parseDepartments("Phd, Mtech")).toEqual(["M.Tech", "PhD"]);
    expect(parseDepartments("Btech EEE, Phd, Mtech")).toEqual(["B.Tech", "M.Tech", "PhD"]);
    expect(parseDepartments("MBA")).toEqual(["MBA"]);
    expect(parseDepartments("E-MBA")).toEqual(["MBA"]);
    expect(parseDepartments("MCA")).toEqual(["MCA"]);
    expect(parseDepartments("Btech CSE;Btech CSE (AI)")).toEqual(["B.Tech"]);
    expect(parseDepartments("Architecture")).toEqual(["Other"]);
    expect(parseDepartments("")).toEqual([]);
  });
});
