import "server-only";
import { getDb } from "./db";
import { enteredDirectory, type Attendee } from "./attendees";

export function arrivedCount(): number {
  return (getDb().prepare("SELECT count(*) AS c FROM attendees WHERE entered_at IS NOT NULL").get() as { c: number }).c;
}

/** Who's-here teaser for the signed-in alumnus: everyone else who has checked in, newest first. */
export function hereSummary(me: Attendee) {
  const others = enteredDirectory(getDb())
    .filter((p) => p.id !== me.id)
    .sort((a, b) => (a.enteredAt < b.enteredAt ? 1 : -1));
  const sameBatch = others.filter((p) => p.batches.some((b) => me.batches.includes(b))).length;
  const sameBranch = others.filter((p) => p.branches.some((b) => me.branches.includes(b))).length;
  return {
    count: others.length,
    sameBatch,
    sameBranch,
    faces: others.slice(0, 5).map((p) => ({ id: p.id, name: p.name })),
  };
}
