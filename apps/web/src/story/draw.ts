import { asset } from '../services/hosting.ts';
import type { StoryCard, StoryContent, StoryTemplate } from './content.ts';
import { encode } from 'uqr';
import { fit } from './text.ts';

export const WIDTH = 1080;
export const HEIGHT = 1920;
const CX = WIDTH / 2;
const CARD = 520 / 300;
const IVORY = '#f6f2ff';
const TEXT = '#d8d0ec';
const GOLD = '#e2bd74';
/** Light for the room: two glows and the base. "Regenerate" moves to the next one. */
const moods = [
  ['#7a4fe0', '#2c49b8', '#0b081c'], ['#a1417f', '#4a35b5', '#0f0719'], ['#2f7f9c', '#5a3cc0', '#060d1c'], ['#a8672f', '#5b2f92', '#100818'],
] as const;

type Ctx = CanvasRenderingContext2D;
const display = (size: number, weight = 400) => `${weight} ${size}px Trirong, "Noto Serif Thai", serif`;
const body = (size: number, weight = 400) => `${weight} ${size}px Anuphan, "Noto Sans Thai", sans-serif`;

function random(seed: number) {
  let s = seed * 7919 + 17;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Safari draws an SVG at its own small size and then enlarges it, so the file is given a larger size first. */
async function loadCard(path: string): Promise<HTMLImageElement> {
  const response = await fetch(asset(path));
  if (!response.ok) throw new Error(`Could not load ${path}`);
  const svg = (await response.text()).replace('width="300" height="520"', 'width="900" height="1560"');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image();
  try {
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error(`Could not draw ${path}`)); img.src = url; });
    return img;
  } finally { URL.revokeObjectURL(url); }
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const part = (a: number) => color + Math.round(a * 255).toString(16).padStart(2, '0');
  g.addColorStop(0, part(strength));
  g.addColorStop(0.5, part(strength * 0.32));
  g.addColorStop(1, part(0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function star(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; const d = i % 2 ? r * 0.2 : r; ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d); }
  ctx.closePath();
  ctx.fill();
}

function room(ctx: Ctx, seed: number, lightY: number) {
  const [first, second, base] = moods[seed % moods.length]!;
  const next = random(seed + 1);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  glow(ctx, 880, 120, 1000, first, 0.55);
  glow(ctx, 40, 1050, 950, second, 0.5);
  glow(ctx, 760, 1900, 800, first, 0.36);
  glow(ctx, CX, lightY, 620, '#e8c98f', 0.2);
  for (let i = 0; i < 110; i++) {
    const [x, y] = [next() * WIDTH, next() * HEIGHT];
    // A dot over a Thai letter reads as a tone mark, so none are drawn where text goes
    if (x > 50 && x < 1030 && ((y > 200 && y < 440) || (y > 1080 && y < 1760))) continue;
    ctx.globalAlpha = 0.18 + next() * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 0.8 + next() * 1.8, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 7; i++) { ctx.globalAlpha = 0.5 + next() * 0.4; ctx.fillStyle = GOLD; star(ctx, next() < 0.5 ? 40 + next() * 130 : WIDTH - 40 - next() * 130, 280 + next() * 1250, 9 + next() * 12); }
  ctx.globalAlpha = 1;
}

/** The sun on the back of every card, opened wide behind the main one. It fades towards the text above and below. */
function halo(ctx: Ctx, x: number, y: number, inner: number, outer: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = GOLD;
  for (let i = 0; i < 72; i++) {
    ctx.rotate(Math.PI / 36);
    const side = Math.max(0, Math.abs(Math.sin(((i + 1) * Math.PI) / 36)) * 1.6 - 0.75);
    ctx.globalAlpha = Math.min(1, side) * (i % 2 ? 0.24 : 0.5);
    ctx.lineWidth = i % 2 ? 1.5 : 2.5;
    ctx.beginPath(); ctx.moveTo(0, -inner); ctx.lineTo(0, -(i % 2 ? inner + (outer - inner) * 0.5 : outer)); ctx.stroke();
  }
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, inner - 14, 0, 7); ctx.stroke();
  ctx.restore();
}

function drawCard(ctx: Ctx, image: HTMLImageElement, card: StoryCard, x: number, y: number, width: number, angle = 0) {
  const height = width * CARD;
  const shape = () => { ctx.beginPath(); ctx.roundRect(-width / 2, -height / 2, width, height, width * 0.05); };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.save();
  ctx.shadowColor = 'rgba(3,2,16,.75)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 26;
  ctx.fillStyle = '#17122a'; shape(); ctx.fill();
  ctx.restore();
  if (card.reversed) ctx.rotate(Math.PI);
  shape(); ctx.clip();
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  ctx.fillStyle = '#f1e6cb'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = display(width * 0.068);
  ctx.fillText(card.name, 0, height * 0.413, width * 0.8);
  ctx.restore();
}

interface TextBox { y: number; width?: number; lines?: number; max: number; min?: number; color?: string; font?: (size: number) => string; leading?: number; /** Text shrinks until it ends above this. */ bottom?: number }
/** Centred text from `y` down. Returns where it ends. Thai stacks marks above and below, so lines are kept well apart. */
function write(ctx: Ctx, text: string, { y, width = 880, lines = 1, max, min = max * 0.6, color = IVORY, font = display, leading = 1.55, bottom = HEIGHT }: TextBox) {
  const measure = (s: string, at: number) => { ctx.font = font(at); return ctx.measureText(s).width; };
  let { lines: rows, size } = fit(text, { width, lines, max, min }, measure);
  while (y + size * leading * rows.length > bottom && size > min) ({ lines: rows, size } = fit(text, { width, lines, max: size - 2, min }, measure));
  ctx.font = font(size); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  rows.forEach((row, i) => ctx.fillText(row, CX, y + size * (1.12 + i * leading)));
  return y + size * (leading * rows.length);
}

const INVITE = ['อยากเปิดไพ่ สแกนตรงนี้', 'ฟรี ไม่ต้องสมัครสมาชิก'] as const;
/** The lowest point for text above the code. */
const FLOOR = 1464;

function brand(ctx: Ctx, address: string, link: string) {
  // Instagram lays its own controls over the top and bottom, so the outer edges stay empty
  ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = display(40, 500);
  ctx.fillText('DUANGJAI', CX, 262);
  const half = ctx.measureText('DUANGJAI').width / 2;
  star(ctx, CX - half - 34, 248, 13); star(ctx, CX + half + 34, 248, 13);

  const { size, data } = encode(link, { ecc: 'M', border: 0 });
  // Whole pixels keep the squares sharp, and scanners need four empty squares on every side
  const dot = Math.floor(264 / (size + 8));
  const box = dot * (size + 8);
  const [x, y] = [WIDTH - 56 - box, 1488];
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x, y, box, box, 22); ctx.fill();
  ctx.fillStyle = '#140d30';
  data.forEach((row, j) => row.forEach((on, i) => { if (on) ctx.fillRect(x + (i + 4) * dot, y + (j + 4) * dot, dot, dot); }));

  ctx.textAlign = 'right';
  const right = x - 34;
  ctx.fillStyle = IVORY; ctx.font = display(56, 500); ctx.fillText(INVITE[0], right, y + 84, right - 56);
  ctx.fillStyle = GOLD; ctx.font = body(42, 600); ctx.fillText(INVITE[1], right, y + 158, right - 56);
  ctx.fillStyle = TEXT; ctx.font = body(34, 500); ctx.fillText(address, right, y + 226, right - 56);
}

const nameOf = (c: StoryCard) => `${c.name} (${c.nameTh.replace(' ', '\u00a0')})${c.reversed ? ' กลับหัว' : ''}`;
const quote = (ctx: Ctx, text: string, y: number, lines = 3) => write(ctx, text, { y, width: 880, lines, max: 50, min: 36, font: (s) => display(s, 300), leading: 1.55, bottom: FLOOR });
const note = (ctx: Ctx, text: string, y: number) => write(ctx, text, { y, max: 34, color: TEXT, font: body });

type Images = HTMLImageElement[];
const layouts: { [K in StoryContent['kind']]: Record<StoryTemplate, (ctx: Ctx, c: Extract<StoryContent, { kind: K }>, images: Images) => void> } = {
  tarot: {
    spread(ctx, c, images) {
      write(ctx, c.title, { y: 310, max: 78 });
      halo(ctx, CX, 780, 330, 480);
      // The outer cards first, so the middle one lies on top
      for (const i of [0, 4, 1, 3, 2]) { const d = i - 2; drawCard(ctx, images[i]!, c.cards[i]!, CX + d * 172, 760 + d * d * 20, 292, d * 7); }
      // Names in reading order, as many to a line as fit at one size
      let y = 1106;
      const names = c.cards.map((k) => k.name + (k.reversed ? ' กลับหัว' : ''));
      const rows: string[] = [];
      ctx.font = body(34, 500);
      for (const name of names) {
        const joined = `${rows.at(-1)}  ·  ${name}`;
        if (rows.length && ctx.measureText(joined).width <= 940) rows[rows.length - 1] = joined; else rows.push(name);
      }
      for (const row of rows) y = write(ctx, row, { y, width: 960, max: 34, color: GOLD, font: (s) => body(s, 500) });
      quote(ctx, c.lines.spread, note(ctx, 'คำแนะนำจากไพ่', y + 16) + 2);
    },
    focus(ctx, c, images) {
      const card = c.cards[c.focus]!;
      write(ctx, c.title, { y: 300, max: 50, color: TEXT });
      halo(ctx, CX, 745, 400, 540);
      drawCard(ctx, images[c.focus]!, card, CX, 745, 400);
      const y = write(ctx, card.name, { y: 1108, max: 76 });
      quote(ctx, c.lines.focus, write(ctx, `${card.nameTh}${card.reversed ? ' กลับหัว' : ''}`, { y: y - 14, max: 40, color: GOLD, font: (s) => body(s, 500) }) + 16);
    },
  },
  relationship: {
    spread(ctx, c, images) {
      write(ctx, c.title, { y: 310, max: 74 });
      const [mine, theirs] = c.cards as [StoryCard, StoryCard];
      ctx.save();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.shadowColor = GOLD; ctx.shadowBlur = 26;
      ctx.beginPath(); ctx.moveTo(270, 520); ctx.bezierCurveTo(400, 380, 680, 380, 810, 520); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(270, 1010); ctx.bezierCurveTo(400, 1130, 680, 1130, 810, 1010); ctx.stroke();
      ctx.restore();
      drawCard(ctx, images[0]!, mine, 290, 765, 356, -5);
      drawCard(ctx, images[1]!, theirs, 790, 765, 356, 5);
      ctx.fillStyle = GOLD; star(ctx, CX, 765, 54);
      const y = write(ctx, nameOf(mine), { y: 1120, max: 38, color: GOLD, font: (s) => body(s, 500) });
      const end = write(ctx, nameOf(theirs), { y: y - 4, max: 38, color: GOLD, font: (s) => body(s, 500) });
      quote(ctx, c.lines.spread, note(ctx, 'ทางไปต่อของเรา', end + 18) + 2);
    },
    focus(ctx, c, images) {
      const card = c.cards[c.focus]!;
      write(ctx, 'สิ่งที่เชื่อมเราไว้', { y: 300, max: 62 });
      halo(ctx, CX, 745, 390, 530);
      drawCard(ctx, images[0]!, c.cards[0]!, 250, 775, 260, -11);
      drawCard(ctx, images[1]!, c.cards[1]!, 830, 775, 260, 11);
      drawCard(ctx, images[c.focus]!, card, CX, 755, 376);
      const y = write(ctx, card.name, { y: 1108, max: 70 });
      quote(ctx, c.lines.focus, write(ctx, `${card.nameTh}${card.reversed ? ' กลับหัว' : ''}`, { y: y - 14, max: 40, color: GOLD, font: (s) => body(s, 500) }) + 16);
    },
  },
  mbti: {
    spread(ctx, c) {
      write(ctx, 'ฉันคือ', { y: 376, max: 52, color: TEXT });
      halo(ctx, CX, 680, 384, 520);
      const g = ctx.createLinearGradient(0, 480, 0, 780);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bda8ff');
      ctx.fillStyle = g; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = display(300, 500);
      ctx.fillText(c.type, CX, 660, 660);
      write(ctx, c.title, { y: 830, width: 600, max: 84, color: GOLD });
      const end = quote(ctx, c.phrases.spread, 1110, 2);
      write(ctx, c.summary, { y: end + 26, width: 860, lines: 4, max: 40, min: 32, color: TEXT, font: body, leading: 1.6, bottom: FLOOR });
    },
    focus(ctx, c, images) {
      write(ctx, `${c.type} ${c.title}`, { y: 300, max: 76 });
      halo(ctx, CX, 760, 380, 510);
      drawCard(ctx, images[0]!, c.card, CX, 755, 376);
      const y = write(ctx, nameOf(c.card), { y: 1096, max: 44, color: GOLD, font: (s) => body(s, 500) });
      const end = quote(ctx, c.phrases.focus, y + 8, 2);
      write(ctx, c.summary, { y: end + 20, width: 880, lines: 3, max: 36, min: 30, color: TEXT, font: body, bottom: FLOOR });
    },
  },
};

/** Draws a story in the browser. Nothing leaves the device. */
export async function drawStory(content: StoryContent, template: StoryTemplate, seed: number, address: string, link: string): Promise<Blob> {
  const cards = content.kind === 'mbti' ? [content.card] : content.cards;
  const sample = JSON.stringify(content) + INVITE.join('');
  const [images] = await Promise.all([
    Promise.all(cards.map((c) => loadCard(c.front))),
    // Canvas does not wait for web fonts. The sample makes both the Thai and the Latin file load
    ...[display(40, 300), display(40), display(40, 500), body(40), body(40, 500), body(40, 600)].map((f) => document.fonts.load(f, `DUANGJAI ${sample}`).catch(() => [])),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  room(ctx, seed, 760);
  const layout = layouts[content.kind][template] as (ctx: Ctx, c: StoryContent, images: Images) => void;
  layout(ctx, content, images);
  brand(ctx, address, link);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  // Safari counts canvas memory until it is collected
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('The browser could not write the image');
  return blob;
}
