import type { CSSProperties, ReactNode } from "react";
import { rng } from "@/lib/rng";

type Side = "top" | "bottom" | "left" | "right";
const D = 28; // strip depth in viewBox units
const L = 1000; // strip length in viewBox units

/** Ragged edge points: [along, depthFromOuter] where 0 = outermost. */
function ragged(seed: number, teeth: number): [number, number][] {
  const r = rng(seed);
  const pts: [number, number][] = [];
  let y = 13;
  for (let i = 0; i <= teeth; i++) {
    y = Math.min(D - 2, Math.max(1, y + (r() - 0.5) * 9));
    const bite = r() > 0.93 ? 9 * r() : 0;
    pts.push([(i / teeth) * L, Math.min(D - 1, y + bite)]);
  }
  return pts;
}

function edgePath(side: Side, seed: number, teeth: number): string {
  const pts = ragged(seed, teeth);
  const map = (a: number, d: number): [number, number] => {
    switch (side) {
      case "top": return [a, d];
      case "bottom": return [a, D - d];
      case "left": return [d, a];
      case "right": return [D - d, a];
    }
  };
  const flat: [number, number][] =
    side === "top" ? [[L, D], [0, D]] : side === "bottom" ? [[L, 0], [0, 0]] : side === "left" ? [[D, L], [D, 0]] : [[0, L], [0, 0]];
  const all = [...pts.map(([a, d]) => map(a, d)), ...flat];
  return "M" + all.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
}

function Edge({ side, seed, color, depth }: { side: Side; seed: number; color: string; depth: number }) {
  const vertical = side === "left" || side === "right";
  const style: CSSProperties = vertical
    ? { position: "absolute", top: 0, height: "100%", width: depth, maxWidth: "none", [side]: -depth + 1 }
    : { position: "absolute", left: 0, width: "100%", height: depth, maxWidth: "none", [side]: -depth + 1 };
  return (
    <svg aria-hidden style={style} viewBox={vertical ? `0 0 ${D} ${L}` : `0 0 ${L} ${D}`} preserveAspectRatio="none" className="torn__edge">
      <path d={edgePath(side, seed, vertical ? 60 : 90)} fill={color} />
    </svg>
  );
}

/**
 * Torn-paper panel like the poster's orange sheet: ragged edges with a paler fibrous rim
 * peeking out underneath.
 */
export function TornPanel({
  children, seed = 3, color = "var(--rust)", rim = "var(--rust-rim)", className, style,
  sides = ["top", "bottom", "left", "right"], depth = 18, as: Tag = "div",
}: {
  children: ReactNode; seed?: number; color?: string; rim?: string; className?: string; style?: CSSProperties;
  sides?: Side[]; depth?: number; as?: "div" | "section" | "header" | "article";
}) {
  return (
    <Tag className={`torn ${className ?? ""}`} style={{ position: "relative", background: color, ...style }}>
      {sides.map((s, i) => <Edge key={`rim-${s}`} side={s} seed={seed * 31 + i * 7 + 1} color={rim} depth={depth + 7} />)}
      {sides.map((s, i) => <Edge key={s} side={s} seed={seed * 17 + i * 13} color={color} depth={depth} />)}
      {children}
    </Tag>
  );
}
