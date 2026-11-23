"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type QrScannerType from "qr-scanner";
import type { Attendee } from "@/lib/attendees";
import { api, ApiError } from "./api";
import { AttendeeCard } from "./AttendeeCard";
import { Search } from "./Search";
import { useToast } from "./Toast";

type View =
  | { k: "scanning" }
  | { k: "loading" }
  | { k: "card"; a: Attendee }
  | { k: "missing"; email: string };

export function Scanner() {
  const video = useRef<HTMLVideoElement>(null);
  const scanner = useRef<QrScannerType | null>(null);
  const busy = useRef(false);
  const last = useRef<{ payload: string; at: number }>({ payload: "", at: 0 });
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [view, setView] = useState<View>({ k: "scanning" });
  const [camError, setCamError] = useState<string | null>(null);
  const [cams, setCams] = useState<{ id: string; label: string }[]>([]);
  const [camIdx, setCamIdx] = useState(0);
  const toast = useToast();

  const resume = useCallback(() => {
    clearTimeout(resumeTimer.current);
    busy.current = false;
    setView({ k: "scanning" });
  }, []);

  const onPayload = useCallback(
    async (payload: string) => {
      const now = Date.now();
      if (busy.current) return;
      if (payload === last.current.payload && now - last.current.at < 4000) return; // same pass still in frame
      last.current = { payload, at: now };
      busy.current = true;
      setView({ k: "loading" });
      try {
        const d = await api<{ attendee: Attendee }>("/api/admin/scan", { json: { payload } });
        navigator.vibrate?.(20);
        setView({ k: "card", a: d.attendee });
      } catch (e) {
        if (e instanceof ApiError && e.data.reason === "missing") {
          setView({ k: "missing", email: String(e.data.email) });
        } else {
          toast({ text: e instanceof Error ? e.message : "Couldn't read that code.", tone: "error" });
          busy.current = false;
          setView({ k: "scanning" });
        }
      }
    },
    [toast],
  );

  useEffect(() => {
    let disposed = false;
    (async () => {
      if (!window.isSecureContext) {
        setCamError("The camera only works over a secure (https) link. Open this page using the https address.");
        return;
      }
      const QrScanner = (await import("qr-scanner")).default;
      if (disposed || !video.current) return;
      const s = new QrScanner(video.current, (r) => onPayload(r.data), {
        preferredCamera: "environment",
        maxScansPerSecond: 10,
        highlightScanRegion: false,
        returnDetailedScanResult: true,
      });
      scanner.current = s;
      try {
        await s.start();
        const list = await QrScanner.listCameras(true);
        if (!disposed) setCams(list);
      } catch (e) {
        setCamError(
          String(e).toLowerCase().includes("not found")
            ? "No camera found on this device. Use the search below instead."
            : "Camera access was blocked. Allow camera access for this site in the browser settings, then reload.",
        );
      }
    })();
    return () => {
      disposed = true;
      clearTimeout(resumeTimer.current);
      scanner.current?.destroy();
      scanner.current = null;
    };
  }, [onPayload]);

  async function switchCam() {
    if (!scanner.current || cams.length < 2) return;
    const next = (camIdx + 1) % cams.length;
    setCamIdx(next);
    await scanner.current.setCamera(cams[next].id).catch(() => {});
  }

  const sheetOpen = view.k === "card" || view.k === "missing";

  return (
    <div className="scan">
      <div className={`scan__viewport ${sheetOpen ? "scan__viewport--dim" : ""}`}>
        <video ref={video} className="scan__video" playsInline muted />
        <div className="scan__frame" aria-hidden>
          <span /><span /><span /><span />
          {view.k === "scanning" && !camError && <i className="scan__laser" />}
        </div>
        <p className="scan__hint" aria-live="polite">
          {camError ?? (view.k === "loading" ? "Looking them up…" : "Point the camera at the guest's pass")}
        </p>
        {cams.length > 1 && (
          <button className="scan__flip" onClick={switchCam} aria-label="Switch camera">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 7h13l-3-3M21 17H8l3 3" /></svg>
          </button>
        )}
      </div>

      {sheetOpen && (
        <div className="scan__sheet">
          {view.k === "card" && (
            <AttendeeCard
              key={view.a.id}
              attendee={view.a}
              onChange={(a) => setView({ k: "card", a })}
              onEntered={() => {
                resumeTimer.current = setTimeout(resume, 1600);
              }}
            />
          )}
          {view.k === "missing" && (
            <article className="card card--missing">
              <header className="card__status"><span>Not on the list</span></header>
              <h2 className="card__name card__name--sm">This pass is genuine, but {view.email} isn&apos;t on the current guest list.</h2>
              <p className="muted">They may have been removed in the last upload. Register them as a walk-in to let them in.</p>
              <div className="card__actions">
                <Link className="btn btn--gold btn--block" href={`/admin/register?email=${encodeURIComponent(view.email)}`}>Register as walk-in</Link>
              </div>
            </article>
          )}
          <button className="btn btn--cream btn--block scan__next" onClick={resume}>Scan next guest</button>
        </div>
      )}

      <section className="scan__search">
        <h2 className="panel__title">No pass? Find them</h2>
        <Search />
      </section>
    </div>
  );
}
