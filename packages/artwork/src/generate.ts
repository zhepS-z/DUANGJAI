import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { majors } from './majors.ts';
import { minor, suitPalette } from './minors.ts';
import { DEEP, GOLD, IVORY, circle, crescent, group, path, rays, rect, star, type Suit } from './primitives.ts';

/** 300 x 520. The plate at y 448-500 stays blank: the renderer sets the title with a loaded font. */
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 520" width="300" height="520">${body}</svg>`;

function front(art: string, bg: string) {
  const corner = path('M0 0H22M0 0V22M6 6H16M6 6V16', 'none', GOLD, 1.6);
  return svg(
    `<defs><clipPath id="a"><path d="M22 440V56Q22 22 56 22H244Q278 22 278 56V440Z"/></clipPath><radialGradient id="g" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${DEEP}"/></radialGradient></defs>` +
      rect(0, 0, 300, 520, '#17122a') + rect(7, 7, 286, 506, 'none', GOLD, 12) + rect(12, 12, 276, 496, 'none', '#7d6436', 9) +
      group(rect(22, 22, 256, 418, 'url(#g)') + art, '', 'clip-path="url(#a)"') + path('M22 440V56Q22 22 56 22H244Q278 22 278 56V440Z', 'none', GOLD, 2) +
      rect(22, 450, 256, 48, '#0f0c1c', GOLD, 4) + group(corner, 'translate(16 16)') + group(corner, 'translate(284 16) scale(-1 1)') + group(corner, 'translate(16 504) scale(1 -1)') + group(corner, 'translate(284 504) scale(-1 -1)'),
  );
}

/** Point-symmetric on purpose: a reversed card must not be recognisable from its back. */
function back() {
  const half = crescent(150, 118, 24, GOLD) + rays(150, 260, 62, 116, 20, GOLD, 1.4, 180, 180) + star(150, 66, 9, 8, IVORY, 0.35) + star(70, 90, 7, 4, GOLD, 0.3) + star(230, 90, 7, 4, GOLD, 0.3) +
    path('M40 40Q96 52 110 100Q76 84 40 130ZM260 40Q204 52 190 100Q224 84 260 130Z', 'none', GOLD, 1.5) + path('M40 170Q84 190 78 260M260 170Q216 190 222 260', 'none', '#8b6f3d', 1.4) + circle(62, 214, 3, GOLD) + circle(238, 214, 3, GOLD);
  return svg(rect(0, 0, 300, 520, '#1c1338') + rect(8, 8, 284, 504, 'none', GOLD, 12) + rect(16, 16, 268, 488, '#22174a', '#8b6f3d', 8) + rect(28, 28, 244, 464, 'none', GOLD, 4) + half + group(half, 'rotate(180 150 260)') +
    circle(150, 260, 56, '#150e2e', GOLD, 2.4) + circle(150, 260, 48, 'none', '#8b6f3d', 1.2) + path('M104 260Q150 218 196 260Q150 302 104 260Z', '#2f2060', GOLD, 2.2) + circle(150, 260, 17, GOLD) + star(150, 260, 13, 8, '#150e2e', 0.45));
}

const out = fileURLToPath(new URL('../../../apps/web/public/cards/', import.meta.url));
await mkdir(out, { recursive: true });
const files: Promise<void>[] = [writeFile(`${out}back.svg`, back())];
majors.forEach((draw, i) => files.push(writeFile(`${out}major-${String(i).padStart(2, '0')}.svg`, front(draw(), '#352a66'))));
for (const suit of Object.keys(suitPalette) as Suit[])
  for (let rank = 1; rank <= 14; rank++) files.push(writeFile(`${out}${suit}-${String(rank).padStart(2, '0')}.svg`, front(minor(suit, rank), suitPalette[suit].bg)));
await Promise.all(files);
console.log(`Wrote ${files.length} card images`);
