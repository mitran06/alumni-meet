import { createHmac, timingSafeEqual } from "node:crypto";

/** Pass payload: AM26.<base64url(email)>.<10-char base64url HMAC>. Readable, not encrypted. */
const PREFIX = "AM26";
const SIG_LEN = 10;

export function normEmail(s: string): string {
  return s.trim().toLowerCase();
}

function sign(email: string, secret: string): string {
  return createHmac("sha256", secret).update(email).digest("base64url").slice(0, SIG_LEN);
}

export function encodePass(email: string, secret: string): string {
  const e = normEmail(email);
  return `${PREFIX}.${Buffer.from(e).toString("base64url")}.${sign(e, secret)}`;
}

export type DecodeResult = { ok: true; email: string } | { ok: false; reason: "format" | "signature" };

export function decodePass(payload: string, secret: string): DecodeResult {
  const parts = payload.trim().split(".");
  if (parts.length !== 3 || parts[0] !== PREFIX || !/^[A-Za-z0-9_-]+$/.test(parts[1]) || parts[2].length !== SIG_LEN) {
    return { ok: false, reason: "format" };
  }
  const email = normEmail(Buffer.from(parts[1], "base64url").toString("utf8"));
  if (!email.includes("@")) return { ok: false, reason: "format" };
  const want = Buffer.from(sign(email, secret));
  const got = Buffer.from(parts[2]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return { ok: false, reason: "signature" };
  return { ok: true, email };
}
