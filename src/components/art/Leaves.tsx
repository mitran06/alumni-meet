/** Out-of-focus foliage drifting at the page edges, like the poster's blurred leaves. */
function Leaf({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 100 160" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8BC34A" />
          <stop offset="1" stopColor="#2E6B23" />
        </linearGradient>
      </defs>
      <path d="M50 4C88 34 96 96 52 156C10 98 12 36 50 4Z" fill={`url(#${id})`} />
      <path d="M51 14C52 60 52 110 52 150" stroke="#C9E7A5" strokeOpacity=".45" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function Leaves() {
  return (
    <div className="leaves" aria-hidden>
      <span className="leaf leaf-a"><Leaf id="lg-a" /></span>
      <span className="leaf leaf-b"><Leaf id="lg-b" /></span>
      <span className="leaf leaf-c"><Leaf id="lg-c" /></span>
    </div>
  );
}
