import { json, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { setEntered } from "@/lib/attendees";

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { email, entered } = (await req.json().catch(() => ({}))) as { email?: string; entered?: boolean };
  if (!email || typeof entered !== "boolean") return json({ error: "Bad request" }, 400);
  const a = setEntered(getDb(), email, entered);
  if (!a) return json({ error: "This person is no longer on the list." }, 404);
  return json({ attendee: a });
}
