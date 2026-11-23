import { currentAlum, json } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await currentAlum();
  if (!a) return json({ error: "Signed out" }, 401);
  return json({ name: a.name, enteredAt: a.enteredAt });
}
