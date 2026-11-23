"use client";
import { useRef, useState } from "react";
import type { ReplaceSummary } from "@/lib/attendees";
import { ApiError } from "./api";
import { useToast } from "./Toast";

type Result = { mode: "preview" | "apply"; summary: ReplaceSummary; warnings: string[] };

async function send(file: File, mode: "preview" | "apply"): Promise<Result> {
  const body = new FormData();
  body.append("file", file);
  let r: Response;
  try {
    r = await fetch(`/api/admin/upload?mode=${mode}`, { method: "POST", body });
  } catch {
    throw new ApiError("Can't reach the server. Check the internet connection.", 0, {});
  }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) window.location.href = "/admin/login";
  if (!r.ok) throw new ApiError(d.error ?? "Upload failed.", r.status, d);
  return d;
}

export function Uploader() {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const toast = useToast();

  async function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setRes(null);
    setError(null);
    setBusy(true);
    try {
      setRes(await send(f, "preview"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that file.");
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!file) return;
    setBusy(true);
    try {
      const r = await send(file, "apply");
      setRes(r);
      toast({ text: `Guest list replaced: ${r.summary.total} people from the file.` });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  const s = res?.summary;
  return (
    <div className="upload">
      <button
        type="button"
        className={`drop ${drag ? "drop--over" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
      >
        <svg viewBox="0 0 64 52" aria-hidden className="drop__art">
          <path d="M4 14h56v34H4z" fill="var(--cream)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M4 14l28 20 28-20" fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M14 10V3h36v7" fill="none" stroke="var(--rust)" strokeWidth="2.5" />
          <path d="M20 8h24M20 4h18" stroke="var(--rust)" strokeWidth="1.6" />
        </svg>
        <span className="drop__title">{file ? file.name : "Choose the CSV file"}</span>
        <span className="drop__hint">{file ? "Choose a different file" : "or drop it here"}</span>
      </button>
      <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => pick(e.target.files?.[0])} />

      {busy && <p className="muted">Reading the file…</p>}
      {error && <p className="login__error" role="alert">{error}</p>}

      {s && res && (
        <section className={`summary ${res.mode === "apply" ? "summary--done" : ""}`}>
          <h2 className="summary__title">{res.mode === "apply" ? "Done. The guest list is updated." : `${s.total} people in this file`}</h2>
          <ul className="summary__list">
            <li><strong>{s.added}</strong> new</li>
            <li><strong>{s.updated}</strong> already on the list, details refreshed</li>
            <li><strong>{s.removed}</strong> {res.mode === "apply" ? "removed" : "will be removed"} (not in this file, not entered)</li>
            {s.keptEntered > 0 && <li><strong>{s.keptEntered}</strong> not in this file but already entered, so kept</li>}
            {s.spotKept > 0 && <li><strong>{s.spotKept}</strong> walk-in {s.spotKept === 1 ? "registration" : "registrations"} kept</li>}
          </ul>
          {res.warnings.length > 0 && (
            <details className="summary__warn">
              <summary>{res.warnings.length} {res.warnings.length === 1 ? "row was" : "rows were"} skipped</summary>
              <ul>{res.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </details>
          )}
          {res.mode === "preview" && (
            <button className="btn btn--gold btn--big btn--block" onClick={apply} disabled={busy}>
              Replace the guest list
            </button>
          )}
        </section>
      )}
    </div>
  );
}
