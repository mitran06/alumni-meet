import { json, clearCookie, ADMIN_COOKIE } from "@/lib/auth";

export function POST() {
  const res = json({ ok: true });
  clearCookie(res, ADMIN_COOKIE);
  return res;
}
