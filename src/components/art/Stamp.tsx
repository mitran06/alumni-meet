import { formatTime } from "@/lib/format";

/** Rubber "entered" stamp with uneven ink, for passes and the desk card. */
export function Stamp({ at, className }: { at: string; className?: string }) {
  return (
    <svg className={`stamp ${className ?? ""}`} viewBox="0 0 220 220" role="img" aria-label={`Entered at ${formatTime(at)}`}>
      <defs>
        <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.55" result="m" />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
        <path id="stamp-arc-top" d="M40 110a70 70 0 0 1 140 0" />
        <path id="stamp-arc-bot" d="M34 110a76 76 0 0 0 152 0" />
      </defs>
      <g filter="url(#ink)" fill="none" stroke="currentColor">
        <circle cx="110" cy="110" r="100" strokeWidth="8" />
        <circle cx="110" cy="110" r="88" strokeWidth="3" />
        <g fill="currentColor" stroke="none" fontFamily="var(--font-body)" fontWeight="800">
          <text fontSize="17" letterSpacing="3"><textPath href="#stamp-arc-top" startOffset="50%" textAnchor="middle">ALUMNI MEET 2026</textPath></text>
          <text fontSize="15" letterSpacing="2"><textPath href="#stamp-arc-bot" startOffset="50%" textAnchor="middle">BENGALURU CAMPUS</textPath></text>
          <text x="110" y="112" fontSize="44" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="400">Entered</text>
          <text x="110" y="146" fontSize="21" textAnchor="middle">{formatTime(at)}</text>
        </g>
        <path d="M44 124h132M44 82h132" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
