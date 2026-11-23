export function Sparkle({ x, y, s = 1, fill = "currentColor" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={fill}
      d="M0-12C1.2-3 3-1.2 12 0C3 1.2 1.2 3 0 12C-1.2 3-3 1.2-12 0C-3-1.2-1.2-3 0-12Z"
    />
  );
}
