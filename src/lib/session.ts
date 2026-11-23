import { createHmac, timingSafeEqual } from "node:crypto";

export type SessionPayload = { k: "alum"; e: string } | { k: "admin" };

export function signToken(p: SessionPayload, ttlSeconds: number, secret: string): string {
  const body = Buffer.from(JSON.stringify({ ...p, exp: Date.now() + ttlSeconds * 1000 })).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyToken(token: string | undefined, secret: string): (SessionPayload & { exp: number }) | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(createHmac("sha256", secret).update(body).digest("base64url"));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof p.exp !== "number" || p.exp < Date.now()) return null;
    if (p.k === "alum" && typeof p.e === "string") return p;
    if (p.k === "admin") return p;
    return null;
  } catch {
    return null;
  }
}
