import { timingSafeEqual, createHash } from "node:crypto";
import { json, setAdminCookie } from "@/lib/auth";
import { config } from "@/lib/config";
import { allow, clientIp } from "@/lib/throttle";

const h = (s: string) => createHash("sha256").update(s).digest();

export async function POST(req: Request) {
  if (!allow(`admin:${clientIp(req)}`, 10, 10 * 60_000)) return json({ error: "Too many attempts. Wait 10 minutes." }, 429);
  const { password = "" } = (await req.json().catch(() => ({}))) as { password?: string };
  if (!timingSafeEqual(h(password), h(config.adminPassword))) return json({ error: "That password isn't right." }, 401);
  const res = json({ ok: true });
  setAdminCookie(res);
  return res;
}
