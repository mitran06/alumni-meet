/** The maker credit, as a little paper sticker. */
export function Credit({ variant = "sticker" }: { variant?: "sticker" | "plain" }) {
  return (
    <p className={`credit credit--${variant}`}>
      {variant === "sticker" && (
        <svg className="credit__mark" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 21s-7.5-4.6-9.3-9.2C1.4 8.4 3.5 5 6.9 5c2.1 0 3.6 1.1 5.1 3 1.5-1.9 3-3 5.1-3 3.4 0 5.5 3.4 4.2 6.8C19.5 16.4 12 21 12 21Z" fill="currentColor" />
        </svg>
      )}
      <span>
        Made for Amrita Alumni by{" "}
        <a href="https://mitran.dev" target="_blank" rel="noopener">Mitran</a> and{" "}
        <a href="https://www.linkedin.com/in/rochit-madamanchi-6063731b1/" target="_blank" rel="noopener">Rochit</a>
      </span>
    </p>
  );
}
