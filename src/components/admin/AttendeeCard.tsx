"use client";
import { useState } from "react";
import type { Attendee } from "@/lib/attendees";
import { formatTime } from "@/lib/format";
import { Stamp } from "@/components/art/Stamp";
import { setEnteredApi } from "./api";
import { useToast } from "./Toast";

const ATTENDING: Record<Attendee["attending"], string> = {
  yes: "Said yes",
  maybe: "Said they'd try",
  declined: "Said they couldn't make it",
  spot: "Walk-in registration",
};

/** The desk's view of one person. Big name for checking against their ID, then one button. */
export function AttendeeCard({
  attendee, onChange, onEntered, autoFocus = true,
}: {
  attendee: Attendee;
  onChange: (a: Attendee) => void;
  /** Called after a successful "Mark as entered" (e.g. so the scanner can resume). */
  onEntered?: (a: Attendee) => void;
  autoFocus?: boolean;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [justStamped, setJustStamped] = useState(false);
  const a = attendee;

  async function set(entered: boolean) {
    setBusy(true);
    try {
      const updated = await setEnteredApi(a.email, entered);
      onChange(updated);
      if (entered) {
        setJustStamped(true);
        navigator.vibrate?.(40);
        onEntered?.(updated);
        toast({
          text: `${updated.name} marked as entered`,
          action: { label: "Undo", run: () => setEnteredApi(a.email, false).then(onChange).catch((e) => toast({ text: e.message, tone: "error" })) },
        });
      } else {
        setJustStamped(false);
        toast({ text: `${updated.name} marked as not entered` });
      }
    } catch (e) {
      toast({ text: e instanceof Error ? e.message : "Couldn't save that.", tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  const facts: [string, React.ReactNode][] = [
    ["Phone", a.phone ? <a href={`tel:${a.phone.replace(/[^\d+]/g, "")}`}>{a.phone}</a> : "Not given"],
    ["Batch", a.batchRaw || "Not given"],
    ["Branch", a.branchRaw || "Not given"],
    ["Coming with", a.companions || "Not given"],
    ["Registration", ATTENDING[a.attending]],
  ];
  if (a.message) facts.push(["Their note", a.message]);

  return (
    <article className={`card ${a.enteredAt ? "card--in" : ""}`} aria-label={`Entry for ${a.name}`}>
      <header className="card__status">
        {a.enteredAt ? <span>Entered at {formatTime(a.enteredAt)}</span> : <span>Not entered yet</span>}
        <span className="card__email">{a.email}</span>
      </header>
      <h2 className="card__name">{a.name}</h2>
      {(a.attending === "declined" || a.notInLatest) && (
        <div className="card__flags">
          {a.attending === "declined" && <span className="flag flag--warn">Said they couldn&apos;t make it</span>}
          {a.notInLatest && <span className="flag">Not in the latest uploaded list</span>}
        </div>
      )}
      <dl className="card__facts">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {a.enteredAt && (
        <div className="card__stamp">
          <Stamp at={a.enteredAt} className={justStamped ? "stamp--thunk" : "stamp--still"} />
        </div>
      )}
      <div className="card__actions">
        {a.enteredAt ? (
          <button className="btn btn--ghost btn--block" onClick={() => set(false)} disabled={busy}>
            Mark as not entered
          </button>
        ) : (
          <button className="btn btn--gold btn--big btn--block" onClick={() => set(true)} disabled={busy} autoFocus={autoFocus}>
            {busy ? "Saving…" : "Mark as entered"}
          </button>
        )}
      </div>
    </article>
  );
}
