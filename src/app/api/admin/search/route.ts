import { json, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { searchAttendees } from "@/lib/attendees";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return json({ results: searchAttendees(getDb(), q) });
}
