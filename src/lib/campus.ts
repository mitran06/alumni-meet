import "server-only";
import { getDb } from "./db";
import { hashStr } from "./rng";
import type { Window } from "@/components/art/Building";

/** Anonymous window grid for alumni pages: one window per expected guest, lit for each arrival. */
export function anonymousWindows(): { windows: Window[]; here: number; expected: number } {
  const rows = getDb()
    .prepare("SELECT id, entered_at FROM attendees WHERE attending != 'declined' OR entered_at IS NOT NULL")
    .all() as { id: number; entered_at: string | null }[];
  const windows = rows
    .map((r) => ({ id: r.id, lit: !!r.entered_at, k: hashStr(String(r.id * 2654435761)) }))
    .sort((a, b) => a.k - b.k)
    .map(({ id, lit }) => ({ id, lit }));
  return { windows, here: windows.filter((w) => w.lit).length, expected: windows.length };
}
