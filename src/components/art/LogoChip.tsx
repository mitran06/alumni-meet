/* Official Amrita white logo on its maroon block (unaltered), with the campus name in Open Sans — as on the poster. */
export function LogoChip({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`logochip ${compact ? "logochip--compact" : ""}`}>
      <span className="logochip__block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/amrita-white.svg" alt="Amrita Vishwa Vidyapeetham" width={245} height={63} />
      </span>
      <span className="logochip__campus">
        Bengaluru
        <br />
        Campus
      </span>
    </div>
  );
}
