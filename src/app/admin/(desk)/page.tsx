import { getDb } from "@/lib/db";
import { stats } from "@/lib/attendees";
import { Board } from "@/components/admin/Board";

export const dynamic = "force-dynamic";

export default function Overview() {
  return <Board initial={stats(getDb())} />;
}
