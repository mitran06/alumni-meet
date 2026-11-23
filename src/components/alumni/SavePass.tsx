"use client";
import { useState } from "react";
import QRCode from "qrcode";

const C = { paper: "#F3E2B8", rust: "#C5552A", deep: "#9E3E1C", ink: "#3A1E10", cream: "#FDF0D3", soft: "#6B4430" };

function cssFont(v: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "serif";
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the pass into a PNG so it can live in the photo gallery for when the network is bad. */
export function SavePass({ payload, name, meta }: { payload: string; name: string; meta: string }) {
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await document.fonts.ready;
      const W = 1080, H = 1680;
      const cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const ctx = cv.getContext("2d")!;
      const display = cssFont("--font-display");
      const body = cssFont("--font-body");

      ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
      // card
      ctx.fillStyle = C.cream;
      ctx.beginPath(); ctx.roundRect(70, 70, W - 140, H - 140, 36); ctx.fill();
      // rust header with ragged edge
      ctx.fillStyle = C.rust;
      ctx.beginPath(); ctx.moveTo(70, 106); ctx.arcTo(70, 70, 106, 70, 36); ctx.lineTo(W - 106, 70); ctx.arcTo(W - 70, 70, W - 70, 106, 36);
      let y = 420;
      ctx.lineTo(W - 70, y);
      for (let x = W - 70; x > 70; x -= 18) { y = 410 + Math.sin(x * 0.37) * 8 + Math.cos(x * 0.11) * 6; ctx.lineTo(x, y); }
      ctx.lineTo(70, 420); ctx.closePath(); ctx.fill();

      ctx.textAlign = "center";
      ctx.font = `110px ${display}`;
      ctx.fillStyle = C.deep; ctx.fillText("Alumni Meet", W / 2 + 5, 236);
      ctx.fillStyle = C.cream; ctx.fillText("Alumni Meet", W / 2, 230);
      ctx.font = `80px ${display}`;
      ctx.fillStyle = C.deep; ctx.fillText("2026", W / 2 + 4, 330);
      ctx.fillStyle = C.cream; ctx.fillText("2026", W / 2, 326);
      ctx.font = `600 34px ${body}`; ctx.fillStyle = C.cream;
      ctx.fillText("Sat, 19 Dec 2026 · 4 PM · Bengaluru campus", W / 2, 388);

      ctx.fillStyle = C.ink; ctx.font = `800 72px ${body}`;
      const lines = wrap(ctx, name, W - 240).slice(0, 2);
      lines.forEach((l, i) => ctx.fillText(l, W / 2, 530 + i * 80));
      let yy = 530 + (lines.length - 1) * 80;
      if (meta) { ctx.font = `500 36px ${body}`; ctx.fillStyle = C.soft; ctx.fillText(meta, W / 2, yy + 64, W - 220); yy += 64; }

      // perforation
      const py = yy + 70;
      ctx.strokeStyle = C.ink; ctx.setLineDash([14, 14]); ctx.lineWidth = 4; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(130, py); ctx.lineTo(W - 130, py); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = C.paper;
      ctx.beginPath(); ctx.arc(70, py, 34, 0, Math.PI * 2); ctx.arc(W - 70, py, 34, 0, Math.PI * 2); ctx.fill();

      const qr = document.createElement("canvas");
      await QRCode.toCanvas(qr, payload, { width: 640, margin: 2, errorCorrectionLevel: "M", color: { dark: C.ink, light: C.cream } });
      ctx.drawImage(qr, (W - 640) / 2, py + 60, 640, 640);
      ctx.font = `600 36px ${body}`; ctx.fillStyle = C.soft;
      ctx.fillText("Show this at the registration desk", W / 2, py + 760);

      const blob: Blob | null = await new Promise((r) => cv.toBlob(r, "image/png"));
      if (!blob) throw new Error("no blob");
      const file = new File([blob], "alumni-meet-2026-pass.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Alumni Meet 2026 pass" }).catch(() => {});
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className="btn btn--rust btn--block" onClick={save} disabled={busy}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 19h16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {busy ? "Saving…" : "Save pass to photos"}
    </button>
  );
}
