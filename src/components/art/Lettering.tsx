import { Sparkle } from "./Sparkle";

/** A spiral curl ending in a sweep, mirrored for the right side. */
function Curl({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <path d="M0 0c-6-1-9 4-6 8s10 3 11-4c1-8-8-14-17-11C-28 -3-30 14-18 22c9 6 22 4 34-6" />
      <path d="M16 16c8-6 16-9 26-8" />
      <circle cx="-6" cy="34" r="2.6" fill="currentColor" stroke="none" />
    </g>
  );
}

/**
 * The poster's hero lockup — "Join us for the / Alumni / Meet / 2026" in groovy display type inside an
 * arched cartouche with curls and sparkles. Everything is SVG so it scales as one piece.
 */
export function HeroLettering({ className }: { className?: string }) {
  const shadow = "var(--rust-deep)";
  const text = (dx = 0, dy = 0, fill = "var(--cream)") => (
    <g fill={fill} transform={`translate(${dx} ${dy})`} fontFamily="var(--font-display)" textAnchor="middle">
      <text x="230" y="96" fontSize="34">Join us for the</text>
      <text x="230" y="176" fontSize="80" letterSpacing="-1">Alumni</text>
      <text x="230" y="252" fontSize="80" letterSpacing="-1">Meet</text>
      <text x="230" y="312" fontSize="50" letterSpacing="2">2026</text>
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 460 350" role="img" aria-label="Join us for the Alumni Meet 2026">
      <g color="var(--cream)">
        {/* arched cartouche */}
        <path
          d="M70 300V128C70 66 144 30 230 30s160 36 160 98v172"
          fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"
        />
        <path d="M82 300V132c0-54 66-88 148-88s148 34 148 88v168" fill="none" stroke="currentColor" strokeWidth="1.4" opacity=".7" />
        <path d="M120 326h220" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
        <Curl x={62} y={196} />
        <Curl x={398} y={196} flip />
        <path d="M206 30c8-14 40-14 48 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="230" cy="14" r="5" fill="currentColor" />
        <Sparkle x={34} y={110} s={1.1} />
        <Sparkle x={428} y={110} s={1.1} />
        <Sparkle x={100} y={334} s={0.8} />
        <Sparkle x={360} y={334} s={0.8} />
      </g>
      {text(3, 4, shadow)}
      {text()}
    </svg>
  );
}

/** One-line wordmark for page headers and the pass. */
export function MiniLettering({ className, color = "var(--cream)", shadow = "var(--rust-deep)" }: { className?: string; color?: string; shadow?: string }) {
  return (
    <svg className={className} viewBox="0 0 372 54" role="img" aria-label="Alumni Meet 2026">
      {[
        [2.5, 3, shadow],
        [0, 0, color],
      ].map(([dx, dy, c], i) => (
        <g key={i} transform={`translate(${dx} ${dy})`} fill={c as string} fontFamily="var(--font-display)">
          <text x="4" y="40" fontSize="38">Alumni Meet</text>
          <text x="272" y="40" fontSize="30">2026</text>
        </g>
      ))}
      <g color={color}>
        <Sparkle x={364} y={12} s={0.55} />
      </g>
    </svg>
  );
}
