/** Small SVG vocabulary shared by all 79 images, so the deck reads as one hand. */
export const IVORY = '#f1e6cb';
export const GOLD = '#d3ab5f';
export const DEEP = '#0d0b18';

const n = (v: number) => Number(v.toFixed(2));

export function seeded(seed: number) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

export const group = (body: string, transform = '', extra = '') =>
  `<g${transform ? ` transform="${transform}"` : ''}${extra ? ` ${extra}` : ''}>${body}</g>`;

export const path = (d: string, fill = 'none', stroke = 'none', width = 1.6) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const circle = (x: number, y: number, r: number, fill = 'none', stroke = 'none', width = 1.6) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;

export const rect = (x: number, y: number, w: number, h: number, fill = 'none', stroke = 'none', rx = 0) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>`;

export function star(x: number, y: number, r: number, points = 5, fill = GOLD, inner = 0.42, turn = -90) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((turn + (i * 180) / points) * Math.PI) / 180;
    const d = i % 2 ? r * inner : r;
    pts.push(`${n(x + Math.cos(a) * d)},${n(y + Math.sin(a) * d)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

export function rays(x: number, y: number, from: number, to: number, count: number, color = GOLD, width = 1.6, start = 0, sweep = 360) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = ((start + (sweep * i) / count) * Math.PI) / 180;
    const end = i % 2 ? to * 0.82 : to;
    d += `M${n(x + Math.cos(a) * from)} ${n(y + Math.sin(a) * from)}L${n(x + Math.cos(a) * end)} ${n(y + Math.sin(a) * end)}`;
  }
  return path(d, 'none', color, width);
}

export const sun = (x: number, y: number, r: number, count = 24) =>
  rays(x, y, r * 1.2, r * 1.9, count) + circle(x, y, r, GOLD) + circle(x, y, r * 0.8, 'none', DEEP, 1);

export const crescent = (x: number, y: number, r: number, fill = IVORY) =>
  path(`M${x + r * 0.45} ${y - r * 0.9}A${r} ${r} 0 1 0 ${x + r * 0.45} ${y + r * 0.9}A${r * 0.78} ${r * 0.78} 0 1 1 ${x + r * 0.45} ${y - r * 0.9}Z`, fill);

export function starfield(seed: number, count: number, yMax = 260) {
  const rnd = seeded(seed);
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = 36 + rnd() * 228;
    const y = 40 + rnd() * (yMax - 40);
    out += i % 6 === 0 ? star(x, y, 4, 4, IVORY, 0.25) : circle(x, y, 0.6 + rnd(), IVORY);
  }
  return group(out, '', 'opacity=".6"');
}

export function peaks(base: number, heights: number[], fill: string, line = IVORY) {
  const step = 256 / heights.length;
  let out = '';
  heights.forEach((h, i) => {
    const x = 22 + step * i;
    const mid = x + step / 2;
    out += path(`M${n(x - step * 0.45)} ${base}L${n(mid)} ${base - h}L${n(x + step * 1.45)} ${base}Z`, fill, line, 1);
    out += path(`M${n(mid)} ${base - h}l${n(-step * 0.22)} ${n(h * 0.28)}l${n(step * 0.14)} -5l${n(step * 0.1)} 9l${n(step * 0.17)} -6Z`, line);
  });
  return out;
}

export const hill = (y: number, bend: number, fill: string) =>
  path(`M22 ${y}Q150 ${y - bend} 278 ${y}V440H22Z`, fill);

export function water(y: number, rows: number, color = IVORY, x0 = 30, x1 = 270) {
  let d = '';
  for (let r = 0; r < rows; r++) {
    const yy = y + r * 13;
    d += `M${x0} ${yy}`;
    for (let x = x0; x < x1 - 1; x += 20) d += `q5 -6 10 0t10 0`;
  }
  return group(path(d, 'none', color, 1.3), '', 'opacity=".65"');
}

export const pillar = (x: number, y: number, h: number, fill: string) =>
  rect(x - 15, y, 30, h, fill, GOLD) + rect(x - 21, y - 12, 42, 12, fill, GOLD) + rect(x - 21, y + h - 4, 42, 12, fill, GOLD) +
  path(`M${x - 6} ${y + 8}V${y + h - 10}M${x + 6} ${y + 8}V${y + h - 10}`, 'none', GOLD, 0.8);

export const lemniscate = (x: number, y: number, s = 1) =>
  group(path('M0 0C10 -14 28 -12 28 0S10 14 0 0S-28 -12 -28 0S-10 14 0 0Z', 'none', GOLD, 3), `translate(${x} ${y}) scale(${s})`);

export interface FigureOptions {
  x: number; y: number; h: number; robe: string; trim?: string;
  left?: [number, number]; right?: [number, number];
  head?: 'crown' | 'hood' | 'hair' | 'cap' | 'helm' | 'triple' | 'halo'; width?: number;
}

/** Robed figure. (x, y) is the centre of the head; hands are offsets from it. */
export function figure({ x, y, h, robe, trim = GOLD, left = [-34, 62], right = [34, 62], head = 'hair', width = 0.36 }: FigureOptions) {
  const w = h * width;
  const hr = h * 0.075;
  const sh = hr * 1.7;
  const arm = (side: 1 | -1, [ax, ay]: [number, number]) => {
    const sx = side * hr * 1.25;
    const mx = (sx + ax) / 2 + side * 7;
    const my = (sh + 8 + ay) / 2 + 5;
    return `<path d="M${n(sx)} ${n(sh + 6)}Q${n(mx)} ${n(my)} ${n(ax)} ${n(ay)}" fill="none" stroke="${trim}" stroke-width="${n(hr * 1.25 + 2.4)}" stroke-linecap="round"/>` +
      `<path d="M${n(sx)} ${n(sh + 6)}Q${n(mx)} ${n(my)} ${n(ax)} ${n(ay)}" fill="none" stroke="${robe}" stroke-width="${n(hr * 1.25)}" stroke-linecap="round"/>` +
      circle(ax, ay, hr * 0.5, IVORY);
  };
  const base = h - hr;
  let b = path(`M${n(-hr * 0.9)} ${n(sh - 3)}Q${n(-hr * 2.1)} ${n(sh + 2)} ${n(-hr * 1.9)} ${n(h * 0.36)}Q${n(-w * 0.46)} ${n(h * 0.7)} ${n(-w / 2)} ${n(base)}Q0 ${n(base + 9)} ${n(w / 2)} ${n(base)}Q${n(w * 0.46)} ${n(h * 0.7)} ${n(hr * 1.9)} ${n(h * 0.36)}Q${n(hr * 2.1)} ${n(sh + 2)} ${n(hr * 0.9)} ${n(sh - 3)}Z`, robe, trim, 1.4);
  b += path(`M0 ${n(sh + 4)}V${n(base)}M${n(-hr * 0.9)} ${n(h * 0.42)}Q${n(-w * 0.2)} ${n(h * 0.7)} ${n(-w * 0.26)} ${n(base + 2)}M${n(hr * 0.9)} ${n(h * 0.42)}Q${n(w * 0.2)} ${n(h * 0.7)} ${n(w * 0.26)} ${n(base + 2)}`, 'none', trim, 0.8);
  b += path(`M${n(-hr * 1.75)} ${n(h * 0.36)}Q0 ${n(h * 0.4)} ${n(hr * 1.75)} ${n(h * 0.36)}`, 'none', trim, 2.4);
  b += arm(-1, left) + arm(1, right);
  if (head === 'hair') b += path(`M${n(-hr * 1.15)} ${n(hr * 1.5)}Q${n(-hr * 1.7)} ${n(-hr * 1.4)} 0 ${n(-hr * 1.35)}Q${n(hr * 1.7)} ${n(-hr * 1.4)} ${n(hr * 1.15)} ${n(hr * 1.5)}Z`, trim);
  if (head === 'halo') b += circle(0, 0, hr * 1.9, 'none', GOLD, 2) + rays(0, 0, hr * 2.1, hr * 2.7, 20, GOLD, 1);
  b += circle(0, 0, hr, IVORY);
  if (head === 'hood') b += path(`M${n(-hr * 1.5)} ${n(hr * 1.9)}Q${n(-hr * 1.9)} ${n(-hr * 1.7)} 0 ${n(-hr * 1.9)}Q${n(hr * 1.9)} ${n(-hr * 1.7)} ${n(hr * 1.5)} ${n(hr * 1.9)}Q${n(hr * 0.7)} ${n(hr * 1.2)} ${n(hr * 0.8)} 0Q0 ${n(-hr * 1.4)} ${n(-hr * 0.8)} 0Q${n(-hr * 0.7)} ${n(hr * 1.2)} ${n(-hr * 1.5)} ${n(hr * 1.9)}Z`, robe, trim, 1.2);
  if (head === 'crown') b += path(`M${n(-hr)} ${n(-hr * 0.55)}L${n(-hr * 1.25)} ${n(-hr * 1.9)}L${n(-hr * 0.5)} ${n(-hr * 1.25)}L0 ${n(-hr * 2.2)}L${n(hr * 0.5)} ${n(-hr * 1.25)}L${n(hr * 1.25)} ${n(-hr * 1.9)}L${n(hr)} ${n(-hr * 0.55)}Z`, GOLD);
  if (head === 'cap') b += path(`M${n(-hr * 1.2)} ${n(-hr * 0.3)}Q${n(-hr)} ${n(-hr * 1.8)} ${n(hr * 0.4)} ${n(-hr * 1.6)}Q${n(hr * 1.6)} ${n(-hr * 1.3)} ${n(hr * 1.2)} ${n(-hr * 0.3)}Z`, robe, trim, 1.4) + path(`M${n(hr * 0.6)} ${n(-hr * 1.3)}q${n(hr * 1.4)} ${n(-hr * 1.6)} ${n(hr * 2)} ${n(-hr * 0.4)}`, 'none', IVORY, 2.4);
  if (head === 'helm') b += path(`M${n(-hr * 1.15)} ${n(hr * 0.7)}V${n(-hr * 0.2)}Q0 ${n(-hr * 2)} ${n(hr * 1.15)} ${n(-hr * 0.2)}V${n(hr * 0.7)}H${n(hr * 0.35)}V${n(-hr * 0.1)}H${n(-hr * 0.35)}V${n(hr * 0.7)}Z`, '#b8b4c4', DEEP, 1) + path(`M0 ${n(-hr * 1.1)}Q${n(-hr * 0.4)} ${n(-hr * 2.8)} ${n(-hr * 2.6)} ${n(-hr * 2)}`, 'none', GOLD, 5);
  if (head === 'triple') b += [0, 1, 2].map((i) => rect(-hr * (1.05 - i * 0.22), -hr * (1.15 + i * 0.62), hr * (2.1 - i * 0.44), hr * 0.5, GOLD, DEEP, 1)).join('') + path(`M0 ${n(-hr * 2.5)}v-9m-4 4h8`, 'none', GOLD, 2);
  return group(b, `translate(${x} ${y})`);
}

export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles';

/** Suit emblems, centred on the origin, roughly 80 units tall. */
export const emblem: Record<Suit, string> = {
  wands:
    path('M-5 42L-4 -36Q0 -44 4 -36L5 42Z', '#8a5a34', GOLD, 1.4) +
    path('M4 -22Q20 -26 22 -40Q6 -38 4 -22ZM-4 -4Q-20 -8 -22 -22Q-6 -20 -4 -4ZM4 14Q18 10 20 -2Q6 0 4 14Z', '#c56b3d', GOLD, 1.1),
  cups:
    path('M-24 -34H24Q24 4 4 10V26Q16 30 18 38H-18Q-16 30 -4 26V10Q-24 4 -24 -34Z', '#2f7f8c', GOLD, 1.8) +
    `<ellipse cx="0" cy="-34" rx="24" ry="6" fill="#0f3540" stroke="${GOLD}" stroke-width="1.8"/>` +
    path('M-19 -16Q0 -8 19 -16', 'none', GOLD, 1.4) + star(0, -1, 5, 4, IVORY, 0.35),
  swords:
    path('M0 -44L6 -34V18H-6V-34Z', '#c9cfdd', IVORY, 1) + path('M0 -38V16', 'none', '#6f7a94', 1.2) +
    path('M-18 18Q0 12 18 18L17 23Q0 18 -17 23Z', GOLD) + rect(-3, 21, 6, 15, '#4a3b6b', GOLD) + circle(0, 40, 4.5, GOLD),
  pentacles:
    circle(0, 0, 30, '#b98c3e', IVORY, 1.6) + circle(0, 0, 24, 'none', DEEP, 1.2) + star(0, 0, 22, 5, DEEP, 0.4) + circle(0, 0, 5, GOLD),
};
export const place = (suit: Suit, x: number, y: number, s = 1, rot = 0) =>
  group(emblem[suit], `translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(s)})`);
