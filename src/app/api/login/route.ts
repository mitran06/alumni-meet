import { getDb } from "@/lib/db";
import { findByEmail } from "@/lib/attendees";
import { json, setAlumCookie } from "@/lib/auth";
import { allow, clientIp } from "@/lib/throttle";

export async function POST(req: Request) {
  if (!allow(`login:${clientIp(req)}`, 300, 60_000)) return json({ error: "Too many tries. Wait a minute and try again." }, 429);
  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = (body.email ?? "").trim();
  if (!email.includes("@")) return json({ error: "Enter the email you used to register." }, 400);
  const a = findByEmail(getDb(), email);
  if (!a) return json({ error: "We couldn't find that email on the guest list. Check for typos, or ask at the registration desk." }, 404);
  const res = json({ ok: true, name: a.name });
  setAlumCookie(res, a.email);
  return res;
}
