import { json, requireAdmin } from "@/lib/auth";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { findByEmail } from "@/lib/attendees";
import { decodePass } from "@/lib/qr";

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { payload = "" } = (await req.json().catch(() => ({}))) as { payload?: string };
  const d = decodePass(payload, config.qrSecret);
  if (!d.ok) return json({ error: "Not a valid Alumni Meet pass.", reason: d.reason }, 422);
  const a = findByEmail(getDb(), d.email);
  if (!a) return json({ error: "This pass is valid, but the person isn't on the current list.", email: d.email, reason: "missing" }, 404);
  return json({ attendee: a });
}
