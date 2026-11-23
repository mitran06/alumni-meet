/** The maker credit, as a little paper sticker. */
export function Credit({ variant = "sticker" }: { variant?: "sticker" | "plain" }) {
  return (
    <p className={`credit credit--${variant}`}>
      <span>
        Made for Amrita Alumni by{" "}
        <a href="https://mitran.dev" target="_blank" rel="noopener">Mitran</a> and{" "}
        <a href="https://www.linkedin.com/in/rochit-madamanchi-6063731b1/" target="_blank" rel="noopener">Rochit</a>{" "}
        <span role="img" aria-label="love">❤️</span>
      </span>
    </p>
  );
}
