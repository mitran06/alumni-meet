import { rng } from "@/lib/rng";

export type Window = { id: number | string; lit: boolean; title?: string };

type Props = {
  windows: Window[];
  /** "day": cream building on rust (alumni pages). "dusk": evening silhouette with glowing windows (desk board). */
  mood?: "day" | "dusk";
  className?: string;
  title?: string;
  trees?: boolean;
};

const CELL_W = 24;
const FLOOR_H = 34;
const BAY = 3;
const BAY_GAP = 12;
const PAD = 22;

/**
 * The Bengaluru campus building, drawn parametrically: one arched window per person.
 * Windows light up as people arrive.
 */
export function Building({ windows, mood = "day", className, title, trees = true }: Props) {
  const glowId = `glow-${mood}`;
  const n = Math.max(windows.length, 12);
  const cols = Math.min(18, Math.max(6, Math.round(Math.sqrt(n * 1.7) / BAY) * BAY || BAY));
  const rows = Math.ceil(n / cols);
  const bays = Math.ceil(cols / BAY);
  const towerW = PAD * 2 + cols * CELL_W + (bays - 1) * BAY_GAP;
  const cornice = 26;
  const towerH = cornice + rows * FLOOR_H + 10;
  const groundH = 78;
  const sideW = 60;
  const W = towerW + sideW * 2;
  const H = towerH + groundH + 26;
  const tx = sideW; // tower x
  const ty = 22; // tower y (room for roof ornaments)
  const groundY = ty + towerH;

  const palette =
    mood === "day"
      ? { wall: "var(--cream)", wallShade: "#EBD9AE", line: "var(--rust-deep)", win: "#8E3618", lit: "#FFC14D", roof: "#B8441F", arch: "#6E2A12", tree: "#3E7A2C", tree2: "#5E9B3A" }
      : { wall: "#F1DDB0", wallShade: "#D9BE86", line: "#5A2310", win: "#5A2A18", lit: "#FFD36B", roof: "#8E3618", arch: "#3B1A0C", tree: "#24461A", tree2: "#33602A" };

  const winEls = windows.map((w, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const bay = Math.floor(c / BAY);
    const x = tx + PAD + c * CELL_W + bay * BAY_GAP + 4;
    const y = ty + cornice + (rows - 1 - r) * FLOOR_H + 6; // fill from the ground floor up
    const ww = 14;
    const wh = 21;
    return (
      <g key={w.id} className={`bw ${w.lit ? "bw--lit" : ""}`}>
        {w.title && <title>{w.title}</title>}
        {w.lit && <rect x={x - 4} y={y - 3} width={ww + 8} height={wh + 7} rx="8" fill={palette.lit} className="bw__glow" filter={`url(#${glowId})`} />}
        <path d={`M${x} ${y + wh}V${y + 7}a7 7 0 0 1 ${ww} 0V${y + wh}Z`} fill={w.lit ? palette.lit : palette.win} className="bw__pane" />
        <path d={`M${x - 2} ${y + wh + 2}h${ww + 4}`} stroke={palette.line} strokeWidth="1.6" />
      </g>
    );
  });

  // pilasters between bays
  const pilasters = Array.from({ length: bays + 1 }, (_, b) => {
    const x = b === 0 ? tx + 6 : b === bays ? tx + towerW - 14 : tx + PAD + b * BAY * CELL_W + (b - 1) * BAY_GAP + 1;
    return <rect key={b} x={x} y={ty + cornice - 4} width="8" height={towerH - cornice + 4} fill={palette.wallShade} />;
  });

  // balustrade on the roof line
  const balusters = Array.from({ length: Math.floor(towerW / 9) }, (_, i) => (
    <rect key={i} x={tx + 4 + i * 9} y={ty + 2} width="3.2" height="9" rx="1.5" fill={palette.wallShade} />
  ));

  // portico with three arches and a Kerala-style tiled gable
  const pw = Math.min(towerW * 0.56, 300);
  const px = tx + towerW / 2 - pw / 2;
  const archW = (pw - 40) / 3;
  const arches = [0, 1, 2].map((i) => {
    const ax = px + 14 + i * (archW + 6);
    const ay = groundY + 26;
    return <path key={i} d={`M${ax} ${groundY + groundH}V${ay + archW / 2}a${archW / 2} ${archW / 2} 0 0 1 ${archW} 0V${groundY + groundH}Z`} fill={palette.arch} />;
  });

  const r = rng(windows.length + 7);
  const treeBlobs = (cx: number, base: number, s: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI;
      return (
        <circle key={i} cx={cx + Math.cos(a) * 22 * s * (0.8 + r() * 0.4)} cy={base - 26 * s - Math.sin(a) * 20 * s} r={(16 + r() * 7) * s} fill={i % 2 ? palette.tree : palette.tree2} />
      );
    });

  return (
    <svg className={`building building--${mood} ${className ?? ""}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title ?? "The Bengaluru campus building"}>
      <defs>
        <filter id={glowId} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation={mood === "dusk" ? 4 : 2.5} />
        </filter>
      </defs>
      {/* side wings */}
      <rect x={6} y={groundY - 120} width={sideW} height={120 + groundH} fill={palette.wallShade} />
      <rect x={W - sideW - 6} y={groundY - 120} width={sideW} height={120 + groundH} fill={palette.wallShade} />
      {[0, 1, 2].map((k) => (
        <g key={k} fill={palette.win} opacity=".55">
          <rect x={18} y={groundY - 108 + k * 34} width="12" height="18" rx="5" />
          <rect x={40} y={groundY - 108 + k * 34} width="12" height="18" rx="5" />
          <rect x={W - sideW + 6} y={groundY - 108 + k * 34} width="12" height="18" rx="5" />
          <rect x={W - sideW + 28} y={groundY - 108 + k * 34} width="12" height="18" rx="5" />
        </g>
      ))}
      {/* tower */}
      <rect x={tx} y={ty} width={towerW} height={towerH} fill={palette.wall} />
      {pilasters}
      <rect x={tx - 4} y={ty + 12} width={towerW + 8} height="8" fill={palette.line} opacity=".85" />
      {balusters}
      <rect x={tx - 2} y={ty + cornice - 6} width={towerW + 4} height="3" fill={palette.line} opacity=".5" />
      {winEls}
      {/* ground floor */}
      <rect x={tx - 10} y={groundY} width={towerW + 20} height={groundH} fill={palette.wallShade} />
      <rect x={tx - 14} y={groundY - 4} width={towerW + 28} height="7" fill={palette.line} opacity=".8" />
      {/* portico */}
      <rect x={px} y={groundY + 14} width={pw} height={groundH - 14} fill={palette.wall} />
      {arches}
      <path d={`M${px - 16} ${groundY + 16}L${px + pw / 2} ${groundY - 30}L${px + pw + 16} ${groundY + 16}Z`} fill={palette.roof} />
      <path d={`M${px - 16} ${groundY + 16}L${px + pw / 2} ${groundY - 30}L${px + pw + 16} ${groundY + 16}`} fill="none" stroke={palette.line} strokeWidth="3" strokeLinejoin="round" />
      <path d={`M${px + pw / 2 - 26} ${groundY + 6}L${px + pw / 2} ${groundY - 12}L${px + pw / 2 + 26} ${groundY + 6}Z`} fill={palette.wall} opacity=".85" />
      {/* steps */}
      <rect x={px + 10} y={H - 26} width={pw - 20} height="5" fill={palette.wallShade} />
      <rect x={px} y={H - 21} width={pw} height="5" fill={palette.wall} />
      {trees && (
        <g className="building__trees">
          {treeBlobs(30, H - 10, 1.25)}
          {treeBlobs(W - 34, H - 10, 1.35)}
          {treeBlobs(px - 34, H - 12, 0.9)}
          {treeBlobs(px + pw + 34, H - 12, 0.95)}
          <rect x={26} y={H - 34} width="6" height="26" fill={palette.arch} />
          <rect x={W - 38} y={H - 34} width="6" height="26" fill={palette.arch} />
        </g>
      )}
      <rect x={0} y={H - 10} width={W} height="10" fill={mood === "day" ? palette.tree : "#1C3314"} />
    </svg>
  );
}
