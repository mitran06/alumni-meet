"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Stats } from "@/lib/attendees";
import { formatTime, shortYear } from "@/lib/format";
import { Building } from "@/components/art/Building";
import { Sparkle } from "@/components/art/Sparkle";
import { api } from "./api";
import { Search } from "./Search";

function Timeline({ times }: { times: string[] }) {
  const buckets = useMemo(() => {
    if (!times.length) return [];
    const Q = 15 * 60_000;
    const start = Math.floor(Date.parse(times[0]) / Q) * Q;
    const end = Math.max(Date.parse(times[times.length - 1]), Math.min(Date.now(), start + 40 * Q));
    const n = Math.min(40, Math.floor((end - start) / Q) + 1);
    const b = Array.from({ length: n }, (_, i) => ({ t: start + i * Q, c: 0 }));
    for (const t of times) {
      const i = Math.min(n - 1, Math.floor((Date.parse(t) - start) / Q));
      if (i >= 0) b[i].c++;
    }
    return b;
  }, [times]);
  if (!buckets.length) return <p className="muted">Arrivals will chart here once people start checking in.</p>;
  const max = Math.max(...buckets.map((b) => b.c), 1);
  const W = 320, H = 110, bw = W / buckets.length;
  const label = (t: number) => formatTime(new Date(t).toISOString());
  return (
    <figure className="timeline">
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label="Arrivals per 15 minutes">
        {buckets.map((b, i) => {
          const h = (b.c / max) * H;
          return (
            <g key={b.t}>
              <title>{`${label(b.t)}: ${b.c}`}</title>
              <rect x={i * bw + 1.5} y={H - h} width={Math.max(bw - 3, 2)} height={Math.max(h, b.c ? 2 : 0)} rx="2" fill="var(--rust)" />
            </g>
          );
        })}
        <line x1="0" x2={W} y1={H + 0.5} y2={H + 0.5} stroke="var(--ink)" strokeWidth="1.5" />
        <text x="0" y={H + 15} fontSize="10" fill="var(--ink-soft)">{label(buckets[0].t)}</text>
        <text x={W} y={H + 15} fontSize="10" fill="var(--ink-soft)" textAnchor="end">{label(buckets[buckets.length - 1].t)}</text>
      </svg>
      <figcaption className="muted">Arrivals per 15 minutes. Busiest slot: {max}.</figcaption>
    </figure>
  );
}

function Bars({ rows, format = (k: string) => k }: { rows: Stats["byBatch"]; format?: (k: string) => string }) {
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.key}>
          <span className="bars__label">{format(r.key)}</span>
          <span className="bars__track" aria-hidden>
            <span className="bars__fill" style={{ width: `${(r.entered / Math.max(r.total, 1)) * 100}%` }} />
          </span>
          <span className="bars__num">
            {r.entered}<span>/{r.total}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Board({ initial }: { initial: Stats }) {
  const [s, setS] = useState(initial);
  const refresh = useCallback(() => api<Stats>("/api/admin/stats").then(setS).catch(() => {}), []);
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && refresh(), 8000);
    return () => clearInterval(id);
  }, [refresh]);

  const pct = s.registered ? Math.round((s.entered / s.registered) * 100) : 0;
  const windows = s.windows.map((w) => ({ id: w.id, lit: w.entered, title: `${w.name}${w.batch ? ` (${w.batch})` : ""}: ${w.entered ? "here" : "not yet"}` }));

  return (
    <div className="board">
      <section className="dusk">
        <div className="dusk__sky" aria-hidden>
          <svg viewBox="0 0 200 100" preserveAspectRatio="none">
            <Sparkle x={20} y={18} s={0.35} fill="#FFE3A3" />
            <Sparkle x={150} y={12} s={0.25} fill="#FFE3A3" />
            <Sparkle x={182} y={34} s={0.3} fill="#FFE3A3" />
          </svg>
        </div>
        <div className="dusk__count">
          <p className="dusk__big"><span>{s.entered}</span></p>
          <p className="dusk__of">here, of <strong>{s.registered}</strong> expected</p>
          <div className="dusk__meter" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Share of expected guests who have arrived">
            <span style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          <dl className="tally">
            <div><dt>Said yes</dt><dd>{s.yes}</dd></div>
            <div><dt>Will try</dt><dd>{s.maybe}</dd></div>
            <div><dt>Walk-ins</dt><dd>{s.spot}</dd></div>
            <div><dt>Declined</dt><dd>{s.declined}</dd></div>
          </dl>
        </div>
        <div className="dusk__building">
          <Building windows={windows} mood="dusk" title={`${s.entered} of ${s.windows.length} windows lit. Each window is one guest; hover for names.`} />
        </div>
      </section>

      <div className="board__grid">
        <section className="panel">
          <h2 className="panel__title">Find someone</h2>
          <Search onChanged={refresh} />
        </section>

        <section className="panel">
          <h2 className="panel__title">Just arrived</h2>
          {s.recent.length === 0 ? (
            <p className="muted">No one yet. Start scanning passes from the <Link href="/admin/scan">Scan</Link> tab.</p>
          ) : (
            <ol className="arrivals">
              {s.recent.map((r) => (
                <li key={r.id}>
                  <span className="arrivals__time">{formatTime(r.enteredAt)}</span>
                  <span className="arrivals__name">{r.name}</span>
                  <span className="arrivals__meta">{[r.batchRaw.replace(/ Passout batch/gi, ""), r.branchRaw].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="panel">
          <h2 className="panel__title">Arrivals</h2>
          <Timeline times={s.timeline} />
        </section>

        <section className="panel">
          <h2 className="panel__title">By batch</h2>
          <Bars rows={s.byBatch} format={(k) => (/^\d{4}$/.test(k) ? `Class of ${shortYear(k)}` : k)} />
        </section>

        <section className="panel">
          <h2 className="panel__title">By branch</h2>
          <Bars rows={s.byBranch} />
        </section>

        <section className="panel panel--quiet">
          <h2 className="panel__title">Data</h2>
          <p className="muted">
            {s.lastImport ? `Guest list last uploaded at ${formatTime(s.lastImport)}, ${new Date(s.lastImport).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" })}.` : "No guest list uploaded yet."}
          </p>
          <div className="panel__row">
            <a className="btn btn--cream" href="/api/admin/export">Export CSV</a>
            <Link className="btn btn--ghost" href="/admin/upload">Upload new list</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
