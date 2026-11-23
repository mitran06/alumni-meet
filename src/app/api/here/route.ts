import { currentAlum, json } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { enteredDirectory } from "@/lib/attendees";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await currentAlum();
  if (!me) return json({ error: "Signed out" }, 401);
  return json({ me: { id: me.id, batches: me.batches, branches: me.branches }, people: enteredDirectory(getDb()) });
}
