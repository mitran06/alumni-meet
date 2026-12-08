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

const EARLY_KEY = "am26.earlyRange";
const EARLY_DEFAULT: [number, number] = [2006, 2010];

function EarlyBatches({ people }: { people: Stats["years"] }) {
  const [lo, hi] = useMemo(() => {
    const ys = people.flatMap((p) => p.years);
    if (!ys.length) return [EARLY_DEFAULT[0], new Date().getFullYear()];
    return [Math.min(...ys, EARLY_DEFAULT[0]), Math.max(...ys, EARLY_DEFAULT[1])];
  }, [people]);
  const [range, setRange] = useState<[number, number]>(EARLY_DEFAULT);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(EARLY_KEY) ?? "null");
      if (Array.isArray(v) && v.length === 2 && v.every(Number.isInteger) && v[0] <= v[1]) setRange([v[0], v[1]]);
    } catch {}
  }, []);
  const set = (r: [number, number]) => {
    setRange(r);
    try { localStorage.setItem(EARLY_KEY, JSON.stringify(r)); } catch {}
  };
  const from = Math.max(lo, Math.min(range[0], hi));
  const to = Math.max(from, Math.min(range[1], hi));

  const inRange = people.filter((p) => p.years.some((y) => y >= from && y <= to));
  const total = inRange.length;
  const entered = inRange.filter((p) => p.entered).length;
  const pct = total ? (entered / total) * 100 : 0;
  const span = Math.max(hi - lo, 1);
  const at = (y: number) => `${((y - lo) / span) * 100}%`;
  const label = from === to ? `Class of ${shortYear(String(from))}` : `Classes of ${shortYear(String(from))} to ${shortYear(String(to))}`;

  return (
    <section className="panel panel--wide early">
      <div className="early__head">
        <h2 className="panel__title">Early batches</h2>
        <p className="muted">{label}</p>
      </div>
      <div className="early__meter">
        <p className="early__num">
          {entered}<span>/{total}</span>
        </p>
        <div className="early__track" role="meter" aria-valuenow={entered} aria-valuemin={0} aria-valuemax={total} aria-label={`${label}: ${entered} of ${total} here`}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="muted early__note">{total ? `${entered} here, of ${total} expected` : "No one registered from these years."}</p>
      </div>
      <fieldset className="early__range">
        <legend className="early__legend">Early range</legend>
        <div className="yrange">
          <span className="yrange__rail" aria-hidden />
          <span className="yrange__sel" aria-hidden style={{ left: at(from), right: `calc(100% - ${at(to)})` }} />
          <input type="range" min={lo} max={hi} step={1} value={from} aria-label="From batch year" aria-valuetext={String(from)}
            style={from === hi ? { zIndex: 1 } : undefined}
            onChange={(e) => set([Math.min(Number(e.target.value), to), to])} />
          <input type="range" min={lo} max={hi} step={1} value={to} aria-label="To batch year" aria-valuetext={String(to)}
            onChange={(e) => set([from, Math.max(Number(e.target.value), from)])} />
        </div>
        <div className="yrange__ends" aria-hidden>
          <span>{lo}</span>
          <span className="yrange__pick">{from === to ? from : `${from} – ${to}`}</span>
          <span>{hi}</span>
        </div>
      </fieldset>
    </section>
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

        <EarlyBatches people={s.years} />

        <section className="panel">
          <h2 className="panel__title">By batch</h2>
          <Bars rows={s.byBatch} format={(k) => (/^\d{4}$/.test(k) ? `Class of ${shortYear(k)}` : k)} />
        </section>

        <section className="panel">
          <h2 className="panel__title">By branch</h2>
          <Bars rows={s.byBranch} />
        </section>

        <section className="panel">
          <h2 className="panel__title">By department</h2>
          <Bars rows={s.byDepartment} />
        </section>
      </div>
    </div>
  );
}
