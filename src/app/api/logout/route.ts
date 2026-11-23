import { json, clearCookie, ALUM_COOKIE } from "@/lib/auth";

export function POST() {
  const res = json({ ok: true });
  clearCookie(res, ALUM_COOKIE);
  return res;
}
