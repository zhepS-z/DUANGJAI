import { DEEP, GOLD, IVORY, circle, crescent, figure, group, hill, lemniscate, path, peaks, pillar, place, rays, rect, star, starfield, sun, water } from './primitives.ts';

const PLUM = '#4b2c63';
const WINE = '#7a2f45';
const NIGHT = '#241c46';
const TEAL = '#256070';
const MOSS = '#38563f';
const STONE = '#4d4964';

const wings = (x: number, y: number, s: number, fill: string) =>
  [1, -1].map((side) => group(path('M0 0Q30 -46 82 -40Q78 -26 68 -20Q72 -12 60 -4Q60 6 48 10Q44 22 26 22Q10 20 0 0Z', fill, GOLD, 1.4) + path('M10 0Q36 -26 70 -30M14 8Q36 -8 60 -12', 'none', GOLD, 0.9), `translate(${x} ${y}) scale(${side * s} ${s})`)).join('');
const flower = (x: number, y: number, r: number, fill: string) =>
  [0, 72, 144, 216, 288].map((a) => group(`<ellipse cx="0" cy="${-r * 0.7}" rx="${r * 0.45}" ry="${r * 0.65}" fill="${fill}"/>`, `translate(${x} ${y}) rotate(${a})`)).join('') + circle(x, y, r * 0.35, GOLD);
const throne = (x: number, y: number, w: number, h: number, fill: string) =>
  path(`M${x - w / 2} ${y + h}V${y + 26}Q${x - w / 2} ${y} ${x} ${y - 14}Q${x + w / 2} ${y} ${x + w / 2} ${y + 26}V${y + h}Z`, fill, GOLD, 1.8) +
  path(`M${x - w / 2 + 9} ${y + h}V${y + 32}Q${x - w / 2 + 9} ${y + 10} ${x} ${y - 2}Q${x + w / 2 - 9} ${y + 10} ${x + w / 2 - 9} ${y + 32}V${y + h}`, 'none', GOLD, 0.9);
const beast = (x: number, y: number, fill: string, line: string, flip = 1) =>
  group(path('M-34 40V8Q-34 -8 -20 -12Q-22 -34 -4 -36Q16 -36 16 -16Q30 -8 34 14V40H20V22H8V40H-6V24H-18V40Z', fill, line, 1.5) + circle(4, -20, 2, line) + path('M-20 -12Q-6 0 14 -10', 'none', line, 1.2), `translate(${x} ${y}) scale(${flip} 1)`);

/** One composition per Major Arcana card, indexed by its traditional number. */
export const majors: (() => string)[] = [
  // 0 Fool
  () => sun(222, 92, 26) + peaks(330, [70, 110, 60], '#2d2752') + path('M22 440V322L150 306L196 322L186 360L200 440Z', STONE, GOLD) +
    path('M176 128L98 214', 'none', '#a87443', 5) + path('M166 116q24 -10 28 12q-6 22 -26 14q-12 -10 -2 -26Z', WINE, GOLD) +
    figure({ x: 126, y: 178, h: 148, robe: WINE, head: 'cap', left: [-32, 32], right: [26, -16], width: 0.42 }) +
    flower(90, 206, 10, IVORY) + group(path('M0 0q-4 -14 8 -14l4 -10l6 8q12 2 8 8l-8 2q2 14 -2 22h-4v-10h-8v10h-4Z', IVORY), 'translate(44 306)'),
  // 1 Magician
  () => lemniscate(150, 66) + path('M22 60Q80 104 150 88Q220 104 278 60V22H22Z', '#5c2741') + [50, 92, 208, 250].map((x, i) => flower(x, 78 + (i % 3) * 7, 11, '#b8475a')).join('') +
    figure({ x: 150, y: 124, h: 236, robe: '#8c3045', left: [-46, 116], right: [54, -30], head: 'hair' }) + path('M204 104V62', 'none', IVORY, 5) + star(204, 56, 8, 8) +
    rect(46, 316, 208, 16, '#6a4528', GOLD, 2) + rect(60, 332, 12, 96, '#6a4528', GOLD) + rect(228, 332, 12, 96, '#6a4528', GOLD) +
    place('cups', 78, 288, 0.66) + place('swords', 122, 286, 0.68) + place('pentacles', 178, 294, 0.6) + place('wands', 222, 286, 0.66),
  // 2 High Priestess
  () => path('M64 90H236V360H64Z', '#2a2354') + [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => flower(100 + c * 50, 120 + r * 56, 12, '#7f3b52'))).join('') +
    pillar(58, 84, 300, DEEP) + pillar(242, 84, 300, '#cbbfa6') + circle(150, 126, 18, IVORY) + crescent(126, 126, 16, GOLD) + group(crescent(0, 0, 16, GOLD), 'translate(174 126) scale(-1 1)') +
    figure({ x: 150, y: 164, h: 238, robe: '#31508a', left: [-22, 96], right: [22, 96], head: 'hood', width: 0.44 }) + rect(122, 250, 56, 28, IVORY, GOLD, 3) + path('M130 259H170M130 267H162', 'none', NIGHT, 1.4) +
    path('M96 402Q150 452 204 402Q150 428 96 402Z', GOLD),
  // 3 Empress
  () => sun(150, 100, 40, 32) + hill(300, 40, MOSS) + [40, 66, 236, 262].map((x) => path(`M${x} 330V200q-10 -14 0 -36q10 22 0 36`, GOLD, '#6d8a4b', 2)).join('') + throne(150, 146, 132, 230, '#6b2f4c') +
    figure({ x: 150, y: 154, h: 244, robe: '#a34a5e', left: [-44, 98], right: [48, 56], head: 'crown', width: 0.52 }) + [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI * (1.1 + i * 0.133); return star(150 + Math.cos(a) * 46, 154 + Math.sin(a) * 46, 5, 6); }).join('') +
    path('M198 210V160', 'none', GOLD, 4) + circle(198, 152, 9, GOLD) + path('M76 300q30 -14 60 0q0 42 -30 56q-30 -14 -30 -56Z', IVORY, GOLD) + circle(106, 318, 9, 'none', WINE, 3) + path('M106 327v18m-7 -8h14', 'none', WINE, 3),
  // 4 Emperor
  () => peaks(300, [150, 190, 130], '#5a2c32') + hill(330, 10, '#3a1c26') + throne(150, 112, 158, 290, STONE) + [84, 216].map((x) => circle(x, 134, 15, STONE, GOLD) + path(`M${x - 6} 130q-16 -16 -18 6q2 12 10 8M${x + 6} 130q16 -16 18 6q-2 12 -10 8`, 'none', GOLD, 3)).join('') +
    figure({ x: 150, y: 150, h: 256, robe: '#9a3434', left: [-54, 92], right: [54, 92], head: 'crown', width: 0.48 }) + path('M138 166Q150 208 162 166Z', IVORY) + path('M96 262V178m-10 12h20', 'none', GOLD, 4) + circle(96, 170, 8, 'none', GOLD, 4) + circle(206, 234, 14, GOLD) + path('M206 220v-14m-6 6h12', 'none', GOLD, 3),
  // 5 Hierophant
  () => pillar(50, 70, 330, STONE) + pillar(250, 70, 330, STONE) + path('M71 90Q150 30 229 90V130Q150 74 71 130Z', PLUM, GOLD) +
    figure({ x: 150, y: 144, h: 206, robe: '#9b3b3f', left: [-46, 60], right: [40, 8], head: 'triple', width: 0.46 }) + path('M104 336V176m-12 10h24m-20 12h16m-22 -24h28', 'none', GOLD, 3.4) +
    figure({ x: 88, y: 330, h: 104, robe: IVORY, head: 'hair', left: [-6, 36], right: [10, 34] }) + figure({ x: 212, y: 330, h: 104, robe: '#5d5fa0', head: 'hair', left: [-10, 34], right: [6, 36] }) +
    [45, -45].map((r) => group(circle(0, -22, 8, 'none', GOLD, 3.4) + path('M0 -14V24h9m-9 -9h7', 'none', GOLD, 3.4), `translate(150 392) rotate(${r})`)).join(''),
  // 6 Lovers
  () => sun(150, 84, 34, 36) + wings(150, 132, 1.15, PLUM) + figure({ x: 150, y: 110, h: 122, robe: '#7a5aa5', head: 'hair', left: [-40, 34], right: [40, 34] }) + peaks(330, [0, 104, 0], '#533466') + hill(336, 18, MOSS) +
    path('M54 350V240', 'none', '#7a5533', 9) + circle(54, 224, 30, '#3f6a48', GOLD) + [40, 60, 66, 48].map((x, i) => circle(x, 210 + i * 9, 4, '#c0504d')).join('') + path('M246 350V240', 'none', '#7a5533', 9) + [0, 1, 2, 3, 4].map((i) => path(`M246 ${200 + i * 16}q-22 0 -20 -20q18 0 20 20q2 -20 20 -20q2 20 -20 20Z`, '#c56b3d', GOLD, 0.8)).join('') +
    figure({ x: 108, y: 262, h: 150, robe: '#c9a6a0', left: [-14, 54], right: [40, 42] }) + figure({ x: 192, y: 262, h: 150, robe: '#8d5a52', left: [-40, 42], right: [14, 54] }),
  // 7 Chariot
  () => rect(66, 60, 168, 34, '#2c3f78', GOLD, 8) + [84, 117, 150, 183, 216].map((x) => star(x, 77, 9, 6, IVORY)).join('') + path('M74 94V290M226 94V290', 'none', GOLD, 5) + figure({ x: 150, y: 142, h: 210, robe: '#3b5a94', left: [-38, 74], right: [44, 58], head: 'crown' }) + path('M194 204V130', 'none', IVORY, 4) + star(194, 124, 9, 8) +
    path('M60 262H240L226 356H74Z', STONE, GOLD, 2) + circle(150, 306, 24, WINE, GOLD, 2) + wings(150, 306, 0.6, GOLD) + [54, 246].map((x) => circle(x, 350, 34, DEEP, GOLD, 3) + rays(x, 350, 5, 32, 10)).join('') + beast(108, 384, DEEP, IVORY, -1) + beast(192, 384, IVORY, DEEP),
  // 8 Strength
  () => lemniscate(128, 60) + peaks(320, [80, 120, 70], '#4a3260') + hill(330, 26, MOSS) + figure({ x: 128, y: 112, h: 290, robe: IVORY, trim: '#b98c5a', left: [20, 146], right: [66, 128], head: 'hair', width: 0.4 }) + [0, 1, 2, 3, 4].map((i) => flower(110 + i * 9, 98 - Math.sin((i / 4) * Math.PI) * 7, 7, '#b8475a')).join('') +
    group(rays(0, 0, 34, 62, 28, '#d98a3d', 7) + circle(0, 0, 40, '#c97a34', GOLD) + path('M-18 -6q6 -6 12 0M6 -6q6 -6 12 0M-7 8h14l-7 8ZM0 16v6m0 0q-10 8 -16 0m16 0q10 8 16 0', DEEP, DEEP, 2), 'translate(200 296)') + path('M160 440Q168 350 240 344Q272 380 262 440Z', '#c97a34', GOLD),
  // 9 Hermit
  () => starfield(9, 40, 300) + path('M22 440L92 360L150 344L214 366L278 440Z', '#c8cbe0', IVORY) + path('M22 440L60 398L100 412L150 380L200 410L240 396L278 440Z', '#8d90b8') +
    path('M214 372V140', 'none', '#a87443', 5) + figure({ x: 156, y: 144, h: 250, robe: '#4a4c74', head: 'hood', left: [-58, 26], right: [56, 88], width: 0.46 }) + path('M144 156Q156 206 168 156Z', IVORY) + rays(98, 200, 20, 58, 24, GOLD, 1.4) + path('M86 184H110L114 214H82ZM90 184Q98 168 106 184', DEEP, GOLD, 2) + star(98, 200, 13, 6),
  // 10 Wheel of Fortune
  () => starfield(10, 24, 430) + circle(150, 236, 108, NIGHT, GOLD, 4) + circle(150, 236, 88, 'none', GOLD, 1.4) + circle(150, 236, 50, PLUM, GOLD, 2.4) + rays(150, 236, 14, 106, 8, GOLD, 3) + circle(150, 236, 14, GOLD) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * 45 + 22.5) * Math.PI / 180; return star(150 + Math.cos(a) * 70, 236 + Math.sin(a) * 70, 9, i % 2 ? 4 : 6, IVORY); }).join('') +
    beast(150, 96, '#31508a', GOLD) + path('M42 150q-14 40 4 84q16 36 -2 84q-4 14 8 16', 'none', '#7f9a4e', 7) + figure({ x: 254, y: 262, h: 100, robe: WINE, head: 'hair', left: [-24, 20], right: [4, 44] }) + place('wands', 52, 74, 0.6) + place('cups', 248, 74, 0.6) + place('swords', 52, 402, 0.6) + place('pentacles', 248, 402, 0.6),
  // 11 Justice
  () => pillar(46, 70, 330, STONE) + pillar(254, 70, 330, STONE) + rect(66, 90, 168, 260, '#59304d', GOLD) + figure({ x: 150, y: 134, h: 268, robe: '#a03a3a', left: [-52, 66], right: [56, 62], head: 'crown', width: 0.42 }) + place('swords', 206, 156, 1.35) +
    path('M98 200V218M66 222H130M66 222l-12 34h24ZM130 222l-12 34h24Z', 'none', GOLD, 2.2) + path('M52 256q14 16 28 0ZM116 256q14 16 28 0Z', GOLD),
  // 12 Hanged Man
  () => starfield(12, 26, 420) + path('M58 74H242M150 74V120', 'none', '#7a5533', 13) + path('M76 74V430M224 74V430', 'none', '#7a5533', 10) + [60, 92, 210, 240].map((x, i) => path(`M${x} ${66 + (i % 2) * 22}q-14 -4 -12 -20q14 2 12 20Z`, '#6d8a4b')).join('') +
    group(figure({ x: 0, y: 0, h: 216, robe: '#3c6592', left: [-26, 40], right: [26, 40], head: 'halo', width: 0.2 }) + path('M10 196L30 150L-4 140', 'none', '#9a3434', 12), 'translate(150 326) rotate(180)'),
  // 13 Death
  () => sun(222, 238, 24) + path('M190 268V206h14v-10h10v10h16v-10h10v10h14V268Z', STONE, GOLD) + hill(270, 6, '#2b2440') + water(296, 3) + path('M92 330V84', 'none', '#a87443', 5) + path('M94 86H196Q184 112 196 140H94Z', DEEP, IVORY) + flower(142, 113, 18, IVORY) +
    figure({ x: 128, y: 172, h: 230, robe: '#17142a', trim: IVORY, head: 'hood', left: [-34, 50], right: [50, 72], width: 0.5 }) + circle(122, 172, 4, DEEP) + circle(134, 172, 4, DEEP) + path('M122 183h12m-9 -2v4m3 -4v4m3 -4v4', 'none', DEEP, 1.2) + hill(400, 14, MOSS) + [212, 240].map((x, i) => path(`M${x} 402V${372 - i * 10}`, 'none', '#7f9a4e', 3) + flower(x, 366 - i * 10, 12, IVORY)).join(''),
  // 14 Temperance
  () => sun(150, 78, 20) + wings(150, 160, 1.3, '#8d3f50') + peaks(320, [70, 0, 60], '#3d3568') + hill(330, 12, MOSS) + figure({ x: 150, y: 130, h: 258, robe: IVORY, trim: '#b98c5a', head: 'halo', left: [-46, 92], right: [46, 128], width: 0.38 }) + path('M108 226Q150 218 188 258', 'none', '#7cc0cc', 7) + place('cups', 100, 222, 0.62, 40) + place('cups', 200, 272, 0.62, -12) +
    path('M22 440V396Q90 380 150 398Q220 414 278 392V440Z', TEAL) + water(410, 2) + path('M244 398V330', 'none', '#7f9a4e', 3) + flower(244, 326, 12, '#8a7bd0'),
  // 15 Devil
  () => path('M22 22H278V440H22Z', '#1c0f1b') + wings(150, 150, 1.5, '#3f1c30') + figure({ x: 150, y: 138, h: 180, robe: '#6b2636', head: 'hair', left: [-46, 90], right: [48, -6], width: 0.52 }) + path('M138 124Q110 112 108 78Q128 96 146 116M162 124Q190 112 192 78Q172 96 154 116', GOLD, DEEP, 1) + star(150, 86, 16, 5, GOLD, 0.4, 90) +
    rect(94, 306, 112, 40, DEEP, GOLD) + circle(150, 326, 8, 'none', GOLD, 3) + path('M142 328Q104 344 84 362M158 328Q196 344 216 362', 'none', GOLD, 3.4) + figure({ x: 76, y: 340, h: 96, robe: '#8d5a52', left: [-10, 32], right: [10, 32] }) + figure({ x: 224, y: 340, h: 96, robe: '#c9a6a0', left: [-10, 32], right: [10, 32] }),
  // 16 Tower
  () => starfield(16, 16, 200) + path('M22 440L90 386L150 372L214 388L278 440Z', STONE, GOLD) + path('M108 384L118 150H190L200 384Z', '#6a6580', GOLD, 2) + path('M108 152V132h14v10h14v-10h14v10h14v-10h14v10h12v20Z', '#6a6580', GOLD) + group(path('M-30 0L-36 -30L-14 -14L0 -38L14 -14L36 -30L30 0Z', GOLD), 'translate(206 92) rotate(28)') +
    path('M270 40L206 104L226 112L160 176L186 112L170 104L226 40Z', IVORY, GOLD) + [[142, 206], [166, 206], [154, 272]].map(([x, y]) => path(`M${x! - 8} ${y! + 30}V${y}q8 -12 16 0v30Z`, '#e08a3c', GOLD) + path(`M${x! - 5} ${y! + 28}q-8 -20 5 -40q12 20 5 40Z`, '#f3c56a')).join('') +
    group(figure({ x: 0, y: 0, h: 86, robe: '#31508a', left: [-26, -8], right: [26, -8] }), 'translate(70 270) rotate(152)') + group(figure({ x: 0, y: 0, h: 86, robe: WINE, left: [-26, -8], right: [26, -8] }), 'translate(236 296) rotate(204)') + [60, 84, 222, 250, 240, 66].map((x, i) => star(x, 170 + i * 26, 4, 4, '#e08a3c')).join(''),
  // 17 Star
  () => rays(150, 122, 40, 74, 16, GOLD, 1.4) + star(150, 122, 46, 8, GOLD, 0.45) + star(150, 122, 24, 8, IVORY, 0.45) + [[62, 72], [238, 72], [50, 142], [250, 142], [84, 196], [216, 196], [150, 212]].map(([x, y]) => star(x!, y!, 12, 8, IVORY, 0.4)).join('') + hill(320, 24, MOSS) + path('M22 440V384Q120 346 210 372Q250 384 278 380V440Z', TEAL) + water(396, 3) +
    figure({ x: 150, y: 246, h: 136, robe: '#c9a6a0', left: [-48, 54], right: [48, 54], width: 0.6 }) + path('M98 310Q84 340 90 372M202 310Q216 336 208 360', 'none', '#9fd4dc', 6) + place('cups', 100, 302, 0.42, -60) + place('cups', 200, 302, 0.42, 60),
  // 18 Moon
  () => circle(150, 122, 48, IVORY) + rays(150, 122, 54, 84, 32, GOLD, 1.8) + path('M168 78A48 48 0 0 0 168 166A58 58 0 0 1 168 78Z', GOLD) + path('M150 112q-10 14 -2 20M136 108h10M140 142q8 5 14 0', 'none', NIGHT, 2) + [48, 252].map((x) => path(`M${x - 18} 320V212h8v-10h8v10h8v-10h8v10h6V320Z`, STONE, GOLD) + rect(x - 4, 236, 8, 14, GOLD)).join('') + hill(316, 18, MOSS) + path('M144 440Q190 390 150 352Q128 330 150 300', 'none', '#c9a96a', 11) +
    beast(92, 330, '#8a7c6a', IVORY) + beast(208, 330, IVORY, DEEP, -1) + path('M22 440V410Q150 384 278 410V440Z', TEAL) + water(418, 1) + path('M150 432q-9 -14 0 -26q9 12 0 26M143 414l-13 -11m27 11l13 -11', '#b04a3c', '#b04a3c', 3),
  // 19 Sun
  () => rays(150, 138, 66, 118, 36, GOLD, 3) + circle(150, 138, 58, GOLD) + circle(150, 138, 50, '#e7c579') + path('M130 128q7 -6 14 0M156 128q7 -6 14 0M150 132v14M134 156q16 14 32 0', 'none', '#7a4a1c', 2.6) + rect(22, 316, 256, 34, '#8a6a4a', GOLD) + path('M60 316v34M110 316v34M160 316v34M210 316v34M256 316v34M22 333h256', 'none', GOLD, 0.8) + [44, 84, 216, 256].map((x, i) => path(`M${x} 330V${286 - (i % 2) * 10}`, 'none', '#7f9a4e', 4) + rays(x, 278 - (i % 2) * 10, 8, 20, 14, '#e0a93c', 4) + circle(x, 278 - (i % 2) * 10, 9, '#5b3a20')).join('') + hill(362, 14, MOSS) +
    path('M192 392V222', 'none', '#a87443', 4) + path('M192 224Q236 212 262 240Q236 262 256 290Q222 274 192 284Z', '#c0504d', GOLD) + figure({ x: 150, y: 256, h: 158, robe: IVORY, trim: GOLD, left: [-44, 24], right: [42, 28] }),
  // 20 Judgement
  () => path('M22 150Q60 118 98 140Q150 108 202 140Q240 118 278 150V190Q150 214 22 190Z', '#8d8bb5', IVORY) + wings(150, 104, 1.2, '#8d3f50') + figure({ x: 150, y: 76, h: 122, robe: '#7a5aa5', head: 'halo', left: [-8, 34], right: [20, 34] }) + path('M156 116L206 196L228 184Z', GOLD, DEEP) + path('M150 118H184V152H150Z', IVORY, GOLD) + path('M167 118v34M150 135h34', 'none', '#b04a3c', 5) + peaks(330, [50, 74, 56], '#3d3568') +
    path('M22 440V326H278V440Z', TEAL) + water(340, 7) + [[78, 286, '#c9a6a0'], [150, 270, '#8d5a52'], [222, 286, '#b99db0']].map(([x, y, c]) => figure({ x: x as number, y: y as number, h: 120, robe: c as string, left: [-26, -14], right: [26, -14] }) + rect((x as number) - 32, (y as number) + 78, 64, 40, STONE, GOLD, 2)).join(''),
  // 21 World
  () => starfield(21, 30, 430) + `<ellipse cx="150" cy="232" rx="86" ry="136" fill="${NIGHT}" stroke="#4f7a50" stroke-width="16"/>` + Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return group(path('M0 0Q10 -8 18 0Q10 8 0 0Z', '#7fa35f', GOLD, 0.6), `translate(${(150 + Math.cos(a) * 86).toFixed(1)} ${(232 + Math.sin(a) * 136).toFixed(1)}) rotate(${((a * 180) / Math.PI + 60).toFixed(1)})`); }).join('') +
    [96, 368].map((y) => path(`M136 ${y - 6}L164 ${y + 8}M164 ${y - 6}L136 ${y + 8}`, 'none', '#c0504d', 6)).join('') + figure({ x: 150, y: 162, h: 172, robe: '#a08ad0', left: [-46, 34], right: [46, 34], width: 0.34 }) + path('M104 214V170M196 214V170', 'none', IVORY, 5) + path('M118 190Q90 260 150 268Q206 274 184 330', 'none', '#c0504d', 6) +
    place('wands', 50, 76, 0.7) + place('cups', 250, 76, 0.7) + place('swords', 50, 392, 0.7) + place('pentacles', 250, 392, 0.7),
];
