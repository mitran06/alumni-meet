"use client";
import { useEffect, useMemo, useState } from "react";
import type { DirectoryEntry } from "@/lib/attendees";
import { shortYear } from "@/lib/format";

type Data = { me: { id: number; batches: string[]; branches: string[] }; people: DirectoryEntry[] };

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

const TINTS = ["#C5552A", "#4E8F35", "#A4123F", "#D98B2B", "#6B4430", "#2F6E73"];

export function WhosHere({ hasBatch, hasBranch }: { hasBatch: boolean; hasBranch: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [batchOnly, setBatchOnly] = useState(false);
  const [branchOnly, setBranchOnly] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch("/api/here", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const d = await r.json();
        if (alive) { setData(d); setFailed(false); }
      } catch {
        if (alive) setFailed(true);
      }
    };
    load();
    const id = setInterval(() => document.visibilityState === "visible" && load(), 20000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const groups = useMemo(() => {
    if (!data) return [];
    const mine = (xs: string[], ys: string[]) => xs.some((x) => ys.includes(x));
    const term = q.trim().toLowerCase();
    const people = data.people.filter(
      (p) =>
        (!batchOnly || mine(p.batches, data.me.batches)) &&
        (!branchOnly || mine(p.branches, data.me.branches)) &&
        (!term || p.name.toLowerCase().includes(term)),
    );
    const m = new Map<string, DirectoryEntry[]>();
    for (const p of people) {
      const keys = batchOnly ? p.batches.filter((b) => data.me.batches.includes(b)) : p.batches;
      for (const k of keys.length ? keys : ["Other"]) m.set(k, [...(m.get(k) ?? []), p]);
    }
    const rank = (k: string) => (/^\d{4}$/.test(k) ? +k : k === "Staff" ? 1 : 0);
    const minePri = (k: string) => (data.me.batches.includes(k) ? 0 : 1);
    return [...m.entries()].sort((a, b) => minePri(a[0]) - minePri(b[0]) || rank(a[0]) - rank(b[0]));
  }, [data, batchOnly, branchOnly, q]);

  const total = data?.people.length ?? 0;
  const shown = new Set(groups.flatMap(([, ps]) => ps.map((p) => p.id))).size;
  const filtered = batchOnly || branchOnly || q.trim() !== "";

  return (
    <div className="whos">
      <p className="whos__count" aria-live="polite">
        {data ? (
          <>
            <strong>{total}</strong> {total === 1 ? "alumnus has" : "alumni have"} checked in
            {filtered && total > 0 && <>, {shown} shown</>}
          </>
        ) : failed ? "Couldn't load the list. Check your connection." : "Looking around…"}
      </p>

      <div className="whos__controls">
        <div className="toggles" role="group" aria-label="Filter">
          <button className="toggle" aria-pressed={batchOnly} disabled={!hasBatch} onClick={() => setBatchOnly((v) => !v)}>
            <span className="toggle__knob" aria-hidden />My batch
          </button>
          <button className="toggle" aria-pressed={branchOnly} disabled={!hasBranch} onClick={() => setBranchOnly((v) => !v)}>
            <span className="toggle__knob" aria-hidden />My branch
          </button>
        </div>
        <input className="input whos__search" type="search" placeholder="Find a name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a name" />
      </div>

      {data && groups.length === 0 && (
        <div className="whos__empty">
          <p>
            {total === 0
              ? "No one has checked in yet. Doors open at 4 PM."
              : batchOnly && branchOnly
                ? "No one from your batch and branch is here yet."
                : batchOnly
                  ? "No one from your batch is here yet."
                  : branchOnly
                    ? "No one from your branch is here yet."
                    : "No one by that name has checked in."}
          </p>
        </div>
      )}

      {groups.map(([batch, people]) => (
        <section key={batch} className="batch">
          <h2 className="batch__year">
            <span className="batch__class">{/^\d{4}$/.test(batch) ? "Class of" : ""}</span>
            <span className="batch__num">{batch === "Staff" ? "Staff" : batch === "Other" ? "Others" : shortYear(batch)}</span>
            <span className="batch__n">{people.length}</span>
          </h2>
          <ul className="names">
            {people.map((p) => (
              <li key={p.id} className={`nametag ${p.id === data?.me.id ? "nametag--me" : ""}`}>
                <span className="nametag__dot" style={{ background: TINTS[p.id % TINTS.length] }} aria-hidden>{initials(p.name)}</span>
                <span className="nametag__text">
                  <span className="nametag__name">{p.name}{p.id === data?.me.id && <em> (you)</em>}</span>
                  {p.branches.length > 0 && <span className="nametag__branch">{p.branches.join(", ")}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
