// Generates the seamless "swirl paper" tiles used as page/panel texture (poster-style topographic squiggles).
import fs from "node:fs";

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function spiral(cx, cy, R, turns, rot, dir) {
  const pts = [];
  const steps = Math.round(turns * 28);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = rot + dir * t * turns * Math.PI * 2;
    const r = 1.5 + t * R;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  // tail that sweeps out of the spiral like the poster's paisley curls
  const last = pts[pts.length - 1];
  const a = rot + dir * turns * Math.PI * 2;
  const tx = last[0] + Math.cos(a + dir * 1.4) * R * 1.3;
  const ty = last[1] + Math.sin(a + dir * 1.4) * R * 1.3;
  const ex = tx + Math.cos(a + dir * 0.4) * R * 1.6;
  const ey = ty + Math.sin(a + dir * 0.4) * R * 1.6;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) d += `L${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
  d += `Q${tx.toFixed(1)} ${ty.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  return d;
}

function wave(x, y, len, amp, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const p = (u, v) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`;
  return `M${p(0, 0)}C${p(len * 0.25, -amp)} ${p(len * 0.25, amp)} ${p(len * 0.5, 0)}S${p(len * 0.75, -amp)} ${p(len, 0)}`;
}

function tile(size, seed, stroke, opacity, width) {
  const r = rng(seed);
  const paths = [];
  const shapes = [];
  for (let i = 0; i < 11; i++) {
    const R = 7 + r() * 16;
    shapes.push({ k: "s", x: r() * size, y: r() * size, R, turns: 2 + r() * 1.5, rot: r() * 6.28, dir: r() > 0.5 ? 1 : -1 });
  }
  for (let i = 0; i < 9; i++) shapes.push({ k: "w", x: r() * size, y: r() * size, len: 30 + r() * 50, amp: 5 + r() * 8, rot: r() * 6.28 });
  for (const sh of shapes) {
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      const x = sh.x + ox, y = sh.y + oy;
      if (x < -80 || y < -80 || x > size + 80 || y > size + 80) continue;
      paths.push(sh.k === "s" ? spiral(x, y, sh.R, sh.turns, sh.rot, sh.dir) : wave(x, y, sh.len, sh.amp, sh.rot));
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`;
}

fs.writeFileSync("public/art/swirl-paper.svg", tile(320, 7, "#B98A3E", 0.22, 1.3));
fs.writeFileSync("public/art/swirl-rust.svg", tile(300, 19, "#F2A06B", 0.28, 1.4));
fs.writeFileSync("public/art/swirl-dusk.svg", tile(300, 31, "#F3C27A", 0.08, 1.2));
console.log("ok");
