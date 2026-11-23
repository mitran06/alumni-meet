import { getDb } from "@/lib/db";
import { json } from "@/lib/auth";

export const dynamic = "force-dynamic";

export function GET() {
  getDb().prepare("SELECT 1").get();
  return json({ ok: true });
}
