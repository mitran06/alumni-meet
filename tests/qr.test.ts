import { describe, it, expect } from "vitest";
import { encodePass, decodePass, normEmail } from "@/lib/qr";

const S = "test-secret";

describe("qr pass codec", () => {
  it("normalizes email", () => {
    expect(normEmail("  Foo.Bar@Gmail.COM ")).toBe("foo.bar@gmail.com");
  });
  it("roundtrips and normalizes", () => {
    const p = encodePass(" A@B.com ", S);
    expect(p.startsWith("AM26.")).toBe(true);
    expect(decodePass(p, S)).toEqual({ ok: true, email: "a@b.com" });
  });
  it("middle segment is readable base64url of the email", () => {
    const p = encodePass("a@b.com", S);
    expect(Buffer.from(p.split(".")[1], "base64url").toString()).toBe("a@b.com");
    expect(p.split(".")[2]).toHaveLength(10);
  });
  it("rejects a tampered signature", () => {
    const p = encodePass("a@b.com", S);
    const forged = "AM26." + Buffer.from("c@d.com").toString("base64url") + "." + p.split(".")[2];
    expect(decodePass(forged, S)).toEqual({ ok: false, reason: "signature" });
    expect(decodePass(p, "other")).toEqual({ ok: false, reason: "signature" });
  });
  it("rejects non-pass payloads", () => {
    for (const x of ["https://example.com", "WIFI:S:x;;", "", "AM26.only", "AM26.!!!.abc"]) {
      expect(decodePass(x, S).ok).toBe(false);
    }
    expect(decodePass("https://x", S)).toEqual({ ok: false, reason: "format" });
  });
  it("tolerates whitespace around scanned payload", () => {
    expect(decodePass("  " + encodePass("a@b.com", S) + "\n", S).ok).toBe(true);
  });
});
