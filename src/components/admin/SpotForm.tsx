"use client";
import { useState } from "react";
import type { Attendee } from "@/lib/attendees";
import { api, ApiError } from "./api";
import { AttendeeCard } from "./AttendeeCard";

const BRANCHES = ["Btech CSE", "Btech CSE (AI)", "Btech AIE", "Btech ECE", "Btech EEE", "Btech EAC", "Btech MEE", "Btech ISE", "Btech Aero", "Mtech", "MBA", "E-MBA", "PhD"];
const YEARS = Array.from({ length: 2026 - 2000 + 1 }, (_, i) => String(2026 - i));

const empty = { name: "", email: "", phone: "", branch: "", branchOther: "", batch: "", companions: "" };

export function SpotForm({ initialEmail }: { initialEmail: string }) {
  const [f, setF] = useState({ ...empty, email: initialEmail });
  const [markEntered, setMarkEntered] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ a: Attendee; existing: boolean } | null>(null);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const branch = f.branch === "Other" ? f.branchOther : f.branch;
      const batch = f.batch && f.batch !== "Staff" ? `${f.batch} Passout batch` : f.batch;
      const d = await api<{ attendee: Attendee }>("/api/admin/spot", { json: { ...f, branch, batch, markEntered } });
      setDone({ a: d.attendee, existing: false });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.data.attendee) {
        setDone({ a: err.data.attendee as Attendee, existing: true });
      } else setError(err instanceof Error ? err.message : "Couldn't register them.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="spotdone">
        <p className={`spotdone__msg ${done.existing ? "spotdone__msg--warn" : ""}`}>
          {done.existing ? "This email is already registered. Here's their entry." : `${done.a.name} is registered${done.a.enteredAt ? " and marked as entered" : ""}.`}
        </p>
        <AttendeeCard attendee={done.a} onChange={(a) => setDone((d) => (d ? { ...d, a } : d))} autoFocus={false} />
        <button className="btn btn--cream btn--block" onClick={() => { setDone(null); setF(empty); setMarkEntered(true); }}>Register another walk-in</button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span className="field__label">Name</span>
        <input className="input" value={f.name} onChange={set("name")} required autoComplete="off" />
      </label>
      <label className="field">
        <span className="field__label">Email</span>
        <input className="input" type="email" inputMode="email" autoCapitalize="none" value={f.email} onChange={set("email")} required autoComplete="off" />
        <span className="field__hint">Their pass is tied to this email.</span>
      </label>
      <label className="field">
        <span className="field__label">Contact number</span>
        <input className="input" type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="off" />
      </label>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Branch</span>
          <select className="input" value={f.branch} onChange={set("branch")}>
            <option value="">Choose</option>
            {BRANCHES.map((b) => <option key={b}>{b}</option>)}
            <option>Other</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">Batch</span>
          <select className="input" value={f.batch} onChange={set("batch")}>
            <option value="">Passout year</option>
            {YEARS.map((y) => <option key={y}>{y}</option>)}
            <option>Staff</option>
          </select>
        </label>
      </div>
      {f.branch === "Other" && (
        <label className="field">
          <span className="field__label">Which branch?</span>
          <input className="input" value={f.branchOther} onChange={set("branchOther")} />
        </label>
      )}
      <label className="field">
        <span className="field__label">Who&apos;s coming with them?</span>
        <input className="input" value={f.companions} onChange={set("companions")} placeholder="Spouse, kids, a friend…" />
      </label>
      <label className="check">
        <input type="checkbox" checked={markEntered} onChange={(e) => setMarkEntered(e.target.checked)} />
        <span>Mark as entered now</span>
      </label>
      {error && <p className="login__error" role="alert">{error}</p>}
      <button className="btn btn--gold btn--big btn--block" disabled={busy || !f.name.trim() || !f.email.includes("@")}>{busy ? "Registering…" : "Register walk-in"}</button>
    </form>
  );
}
