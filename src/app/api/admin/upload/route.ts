import { json, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { applyReplace, previewReplace } from "@/lib/attendees";
import { ImportError, parseFormCsv } from "@/lib/importCsv";

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const mode = new URL(req.url).searchParams.get("mode") === "apply" ? "apply" : "preview";
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Choose the CSV file exported from the form." }, 400);
  if (file.size > 5 * 1024 * 1024) return json({ error: "That file is over 5 MB. Is it the right export?" }, 400);
  try {
    const { rows, warnings } = parseFormCsv(await file.text());
    if (!rows.length) return json({ error: "No registrations with an email were found in that file." }, 400);
    const summary = mode === "apply" ? applyReplace(getDb(), rows) : previewReplace(getDb(), rows);
    return json({ mode, summary, warnings });
  } catch (e) {
    if (e instanceof ImportError) return json({ error: e.message }, 400);
    throw e;
  }
}
