"use client";
import { useEffect, useRef, useState } from "react";
import type { Attendee } from "@/lib/attendees";
import { formatTime } from "@/lib/format";
import { api } from "./api";
import { AttendeeCard } from "./AttendeeCard";
import { Sheet } from "./Sheet";

/** Manual lookup: for dead phones, no QR, or "is X here yet?". */
export function Search({ placeholder = "Find by name, email or phone", onChanged }: { placeholder?: string; onChanged?: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Attendee[] | null>(null);
  const [open, setOpen] = useState<Attendee | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const term = q.trim();
    if (!term) { setResults(null); return; }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const d = await api<{ results: Attendee[] }>(`/api/admin/search?q=${encodeURIComponent(term)}`);
        if (n === seq.current) setResults(d.results);
      } catch { /* keep previous results */ }
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  const update = (a: Attendee) => {
    setOpen(a);
    setResults((rs) => rs?.map((r) => (r.id === a.id ? a : r)) ?? null);
    onChanged?.();
  };

  return (
    <div className="search">
      <label className="search__box">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        <span className="sr-only">{placeholder}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" />
      </label>
      {results && (
        <ul className="results">
          {results.length === 0 && <li className="results__empty">No one matches “{q.trim()}”. Check the spelling, or register them as a walk-in.</li>}
          {results.map((r) => (
            <li key={r.id}>
              <button className="result" onClick={() => setOpen(r)}>
                <span className="result__name">{r.name}</span>
                <span className="result__meta">{[r.batchRaw, r.branchRaw].filter(Boolean).join(" · ") || r.email}</span>
                <span className={`pill ${r.enteredAt ? "pill--in" : ""}`}>{r.enteredAt ? `In ${formatTime(r.enteredAt)}` : "Not in"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} label="Attendee">
        {open && <AttendeeCard attendee={open} onChange={update} />}
      </Sheet>
    </div>
  );
}
