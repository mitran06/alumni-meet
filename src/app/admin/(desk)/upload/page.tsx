import { getDb } from "@/lib/db";
import { getMeta } from "@/lib/attendees";
import { formatTime } from "@/lib/format";
import { Uploader } from "@/components/admin/Uploader";

export const dynamic = "force-dynamic";

export default function UploadPage() {
  const last = getMeta(getDb(), "last_import");
  return (
    <div className="narrow">
      <h1 className="page__title">Upload the guest list</h1>
      <p className="page__lede">
        In Google Forms, open Responses, then the Sheets link, then File › Download › CSV. Uploading replaces the list, but anyone
        already marked entered and every walk-in registration is kept.
      </p>
      <Uploader />
      <section className="panel panel--quiet export">
        <h2 className="panel__title">Export</h2>
        <p className="muted">
          {last
            ? `Guest list last uploaded at ${formatTime(last)}, ${new Date(last).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" })}.`
            : "No guest list uploaded yet."}{" "}
          The export has everyone, walk-ins included, with their entry times.
        </p>
        <div className="panel__row">
          <a className="btn btn--cream" href="/api/admin/export">Export CSV</a>
        </div>
      </section>
    </div>
  );
}
