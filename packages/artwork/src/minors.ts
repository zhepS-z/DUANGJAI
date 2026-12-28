import { DEEP, GOLD, IVORY, circle, crescent, figure, group, hill, path, peaks, place, rays, rect, star, starfield, sun, water, type Suit } from './primitives.ts';

export const suitPalette: Record<Suit, { bg: string; low: string; mid: string; robe: string }> = {
  wands: { bg: '#3a1a20', low: '#5a2a22', mid: '#6d3526', robe: '#a84f33' },
  cups: { bg: '#0f2c3a', low: '#17485a', mid: '#1d5a68', robe: '#2f7f8c' },
  swords: { bg: '#20274a', low: '#343d68', mid: '#465080', robe: '#5a6a9c' },
  pentacles: { bg: '#1b2f26', low: '#2c4a36', mid: '#3b6146', robe: '#5d7d48' },
};

/** Traditional pip arrangements: x, y, scale. */
const layouts: Record<number, [number, number, number][]> = {
  2: [[98, 236, 1.25], [202, 236, 1.25]],
  3: [[150, 134, 1.05], [92, 280, 1.05], [208, 280, 1.05]],
  4: [[94, 142, 1], [206, 142, 1], [94, 294, 1], [206, 294, 1]],
  5: [[88, 128, 0.9], [212, 128, 0.9], [150, 220, 0.9], [88, 312, 0.9], [212, 312, 0.9]],
  6: [[98, 122, 0.85], [202, 122, 0.85], [98, 220, 0.85], [202, 220, 0.85], [98, 318, 0.85], [202, 318, 0.85]],
  7: [[88, 116, 0.8], [212, 116, 0.8], [150, 166, 0.8], [88, 220, 0.8], [212, 220, 0.8], [88, 322, 0.8], [212, 322, 0.8]],
  8: [[88, 110, 0.74], [212, 110, 0.74], [150, 152, 0.74], [88, 198, 0.74], [212, 198, 0.74], [150, 288, 0.74], [88, 334, 0.74], [212, 334, 0.74]],
  9: [[78, 116, 0.74], [150, 116, 0.74], [222, 116, 0.74], [78, 220, 0.74], [150, 220, 0.74], [222, 220, 0.74], [78, 324, 0.74], [150, 324, 0.74], [222, 324, 0.74]],
  10: [[84, 94, 0.66], [216, 94, 0.66], [150, 136, 0.66], [84, 180, 0.66], [216, 180, 0.66], [84, 262, 0.66], [216, 262, 0.66], [150, 306, 0.66], [84, 350, 0.66], [216, 350, 0.66]],
};

/** Backdrop changes with rank, colour with suit, so every pip card is its own scene. */
function backdrop(suit: Suit, rank: number) {
  const { low, mid } = suitPalette[suit];
  const ground = hill(384, 22, low);
  switch (rank) {
    case 2: return starfield(2, 20) + crescent(150, 84, 26) + ground + water(398, 3);
    case 3: return group(sun(150, 226, 26, 20), '', 'opacity=".75"') + ground + water(396, 3);
    case 4: return path('M60 440V150Q60 60 150 60T240 150V440Z', mid, GOLD, 1.2) + ground + [60, 100, 200, 240].map((x) => star(x, 408, 6, 6)).join('');
    case 5: return path('M28 90Q60 50 96 74Q130 38 168 70Q214 40 270 92Q210 106 150 98T28 90Z', mid, IVORY, 1) + path('M146 100L130 140H146L134 176', 'none', GOLD, 2) + ground;
    case 6: return ground + path('M130 440Q196 400 150 372Q120 350 150 326', 'none', GOLD, 2.4) + path('M178 440Q226 398 168 370Q140 350 158 326', 'none', GOLD, 2.4) + rays(150, 66, 6, 24, 12);
    case 7: return peaks(384, [90, 150, 80], mid) + ground + star(150, 62, 9, 4, IVORY, 0.3);
    case 8: return starfield(8, 22) + path('M150 60Q90 150 150 236T150 440', 'none', mid, 30) + ground;
    case 9: return starfield(9 + suit.length, 44, 400) + crescent(150, 62, 14, GOLD) + ground;
    default: return rays(150, 392, 50, 330, 26, mid, 3, 180, 180) + circle(150, 392, 42, GOLD) + hill(396, 8, low);
  }
}

function threeOfSwords() {
  return path('M28 90Q60 50 96 74Q130 38 168 70Q214 40 270 92Q210 106 150 98T28 90Z', '#465080', IVORY, 1) + path('M50 120l-8 22M90 116l-8 22M214 116l-8 22M250 120l-8 22M60 330l-8 22M240 330l-8 22', 'none', IVORY, 1.6) +
    path('M150 330Q60 262 74 196Q92 148 150 190Q208 148 226 196Q240 262 150 330Z', '#9c3347', GOLD, 2) + place('swords', 150, 236, 2.2, 180) + place('swords', 150, 236, 2.2, 142) + place('swords', 150, 236, 2.2, 218);
}

function ace(suit: Suit) {
  const { low, mid } = suitPalette[suit];
  return rays(150, 196, 70, 138, 40, GOLD, 1.6) + circle(150, 196, 82, mid, GOLD, 1.6) + peaks(400, [40, 60, 40], low) + water(410, 2) +
    path('M96 356Q84 332 112 326Q122 300 150 312Q178 298 190 324Q218 330 204 356Q150 372 96 356Z', IVORY, GOLD) + path('M136 322Q134 300 144 296H158Q168 300 164 322Z', '#d9bfa0', GOLD) + place(suit, 150, 204, 2.05);
}

function court(suit: Suit, rank: number) {
  const { low, mid, robe } = suitPalette[suit];
  const ground = hill(376, 16, low);
  if (rank === 11) return starfield(suit.length, 18) + peaks(376, [40, 0, 60], mid) + ground + figure({ x: 134, y: 142, h: 262, robe, head: 'cap', left: [-34, 100], right: [58, 40], width: 0.32 }) + place(suit, 198, 150, 1.1) + [60, 84, 236].map((x) => path(`M${x} 420v-26`, 'none', GOLD, 2) + star(x, 390, 7, 5, IVORY)).join('');
  if (rank === 12) {
    // Knight: mounted, banner flying
    return path('M22 120Q90 92 150 116T278 104V22H22Z', mid) + ground +
      path('M62 420L78 340Q70 300 96 290Q140 276 178 288Q196 262 214 238L222 218L232 236Q254 252 252 272L232 278Q220 300 214 324L226 420H208L194 350Q150 364 112 350L82 420Z', IVORY, GOLD, 2) + circle(230, 254, 2.6, DEEP) + path('M214 240Q190 262 184 292M96 292Q56 300 52 352', 'none', GOLD, 6) + path('M104 292Q140 340 184 296L180 340Q140 356 108 338Z', robe, GOLD) +
      figure({ x: 140, y: 146, h: 176, robe, head: 'helm', left: [-26, 78], right: [46, 34], width: 0.4 }) + place(suit, 190, 152, 1.15);
  }
  const king = rank === 14;
  const w = king ? 164 : 138;
  return (king ? peaks(376, [120, 60, 120], mid) : sun(150, 82, 26, 28)) + ground +
    path(`M${150 - w / 2} 416V160Q${150 - w / 2} 104 150 ${king ? 78 : 96}Q${150 + w / 2} 104 ${150 + w / 2} 160V416Z`, low, GOLD, 2) + [-1, 1].map((s) => circle(150 + s * (w / 2 - 4), 150, 10, GOLD)).join('') + (king ? rect(150 - w / 2 - 12, 402, w + 24, 16, mid, GOLD) : [46, 72, 230, 256].map((x) => star(x, 398, 9, 5, IVORY)).join('')) +
    figure({ x: 150, y: 156, h: 252, robe, head: 'crown', left: king ? [-54, 96] : [-30, 104], right: [54, 60], width: king ? 0.54 : 0.44 }) + (king ? path('M137 172Q150 218 163 172Z', IVORY) : '') + place(suit, 206, 178, 1.05);
}

export function minor(suit: Suit, rank: number) {
  if (rank === 1) return ace(suit);
  if (rank > 10) return court(suit, rank);
  if (suit === 'swords' && rank === 3) return threeOfSwords();
  return backdrop(suit, rank) + layouts[rank]!.map(([x, y, s], i) => place(suit, x, y, s, suit === 'pentacles' ? 0 : (i % 2 ? 1 : -1) * (suit === 'cups' ? 0 : 7))).join('');
}
