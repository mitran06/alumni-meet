import { json, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createSpot, DuplicateError, type SpotInput } from "@/lib/attendees";

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = (await req.json().catch(() => ({}))) as Partial<SpotInput> & { markEntered?: boolean };
  const input: SpotInput = {
    name: (b.name ?? "").trim(), email: (b.email ?? "").trim(), phone: (b.phone ?? "").trim(),
    branch: (b.branch ?? "").trim(), batch: (b.batch ?? "").trim(), companions: (b.companions ?? "").trim(),
  };
  if (!input.name) return json({ error: "Add their name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return json({ error: "Add a valid email. Their pass is tied to it." }, 400);
  try {
    return json({ attendee: createSpot(getDb(), input, b.markEntered !== false) });
  } catch (e) {
    if (e instanceof DuplicateError) return json({ error: e.message, attendee: e.attendee }, 409);
    throw e;
  }
}
