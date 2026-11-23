"use client";
import { useEffect, useRef, useState } from "react";
import { Stamp } from "@/components/art/Stamp";

/** Shows the "Entered" stamp on the pass, and slams it on live when the desk checks you in. */
export function LiveStamp({ initial }: { initial: string | null }) {
  const [at, setAt] = useState(initial);
  const [fresh, setFresh] = useState(false);
  const prev = useRef(initial);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/me", { cache: "no-store" });
        if (!r.ok) return;
        const d = (await r.json()) as { enteredAt: string | null };
        if (!alive) return;
        if (d.enteredAt && !prev.current) {
          setFresh(true);
          navigator.vibrate?.([30, 40, 60]);
        }
        prev.current = d.enteredAt;
        setAt(d.enteredAt);
      } catch {
        /* offline: keep showing what we have */
      }
    };
    const id = setInterval(tick, 5000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  if (!at) return null;
  return (
    <div className="ticket__stamp" aria-live="polite">
      <Stamp at={at} className={fresh ? "stamp--thunk" : "stamp--still"} />
    </div>
  );
}
