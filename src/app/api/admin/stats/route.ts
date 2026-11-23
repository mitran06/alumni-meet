import { json, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { stats } from "@/lib/attendees";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  return json(stats(getDb()));
}
