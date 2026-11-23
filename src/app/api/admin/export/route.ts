import Papa from "papaparse";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listAll } from "@/lib/attendees";

export const dynamic = "force-dynamic";

const ist = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "");

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const csv = Papa.unparse(
    listAll(getDb()).map((a) => ({
      Name: a.name, Email: a.email, Phone: a.phone, Branch: a.branchRaw, Batch: a.batchRaw,
      Attending: a.attending, "Coming with": a.companions, Message: a.message, Source: a.source,
      Entered: a.enteredAt ? "yes" : "no", "Entered at": ist(a.enteredAt), "Not in latest upload": a.notInLatest ? "yes" : "",
    })),
  );
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="alumni-meet-2026-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
