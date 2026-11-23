import { describe, it, expect } from "vitest";
import { signToken, verifyToken } from "@/lib/session";

describe("session tokens", () => {
  it("roundtrips", () => {
    const t = signToken({ k: "alum", e: "a@b.com" }, 60, "s");
    expect(verifyToken(t, "s")).toMatchObject({ k: "alum", e: "a@b.com" });
  });
  it("rejects tampering, wrong secret, expiry, junk", () => {
    const t = signToken({ k: "admin" }, 60, "s");
    const [body, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ k: "admin", exp: 9e12 })).toString("base64url") + "." + sig;
    expect(verifyToken(forged, "s")).toBeNull();
    expect(verifyToken(t, "x")).toBeNull();
    expect(verifyToken(signToken({ k: "admin" }, -1, "s"), "s")).toBeNull();
    expect(verifyToken("junk", "s")).toBeNull();
    expect(verifyToken(undefined, "s")).toBeNull();
    expect(body.length).toBeGreaterThan(0);
  });
});
