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
  glow(ctx, 880, 120, 1000, first, 0.42);
  glow(ctx, 40, 1050, 950, second, 0.38);
  glow(ctx, 760, 1900, 800, first, 0.24);
  glow(ctx, CX, lightY, 620, '#e8c98f', 0.15);
  for (let i = 0; i < 90; i++) {
    const [x, y] = [next() * WIDTH, next() * HEIGHT];
    // A dot over a Thai letter reads as a tone mark, so none are drawn where text goes
    if (x > 50 && x < 1030 && ((y > 200 && y < 440) || (y > 1080 && y < 1760))) continue;
    ctx.globalAlpha = 0.18 + next() * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 0.7 + next() * 1.4, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.5 + next() * 0.4; ctx.fillStyle = GOLD; star(ctx, next() < 0.5 ? 40 + next() * 130 : WIDTH - 40 - next() * 130, 280 + next() * 1250, 6 + next() * 8); }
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
    ctx.globalAlpha = Math.min(1, side) * (i % 2 ? 0.2 : 0.4);
    ctx.lineWidth = i % 2 ? 1 : 1.5;
    ctx.beginPath(); ctx.moveTo(0, -inner); ctx.lineTo(0, -(i % 2 ? inner + (outer - inner) * 0.5 : outer)); ctx.stroke();
  }
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 1.5;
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

const INVITE = 'สแกนเปิดไพ่ฟรี';
/** The lowest point for text above the code. */
const FLOOR = 1500;

function brand(ctx: Ctx, address: string, link: string) {
  // Instagram lays its own controls over the top and bottom, so the outer edges stay empty
  ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = display(32);
  ctx.fillText('DUANGJAI', CX, 262);
  const half = ctx.measureText('DUANGJAI').width / 2;
  star(ctx, CX - half - 28, 251, 9); star(ctx, CX + half + 28, 251, 9);

  // Gold straight on the night sky, with no tile. The sky around it is the empty margin scanners need
  const { size, data } = encode(link, { ecc: 'M', border: 0 });
  // Whole pixels keep the squares sharp
  const dot = Math.max(4, Math.floor(150 / size));
  const [x, y] = [WIDTH - 84 - dot * size, 1566];
  ctx.fillStyle = GOLD;
  data.forEach((row, j) => row.forEach((on, i) => { if (on) ctx.fillRect(x + i * dot, y + j * dot, dot, dot); }));

  ctx.textAlign = 'right';
  const [right, middle] = [x - 30, y + (dot * size) / 2];
  ctx.font = display(36); ctx.fillText(INVITE, right, middle - 4);
  ctx.font = body(26, 600);
  const pill = Math.min(ctx.measureText(address).width + 44, right - 84);
  ctx.beginPath(); ctx.roundRect(right - pill, middle + 14, pill, 46, 23); ctx.fill();
  ctx.fillStyle = '#1b1240'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(address, right - pill / 2, middle + 38, pill - 44);
}

const nameOf = (c: StoryCard) => `${c.name} (${c.nameTh.replace(' ', '\u00a0')})${c.reversed ? ' กลับหัว' : ''}`;
const quote = (ctx: Ctx, text: string, y: number, lines = 3) => write(ctx, text, { y, width: 800, lines, max: 42, min: 34, font: (s) => display(s, 300), leading: 1.65, bottom: FLOOR });
const note = (ctx: Ctx, text: string, y: number) => write(ctx, text, { y, max: 28, color: TEXT, font: body });

type Images = HTMLImageElement[];
const layouts: { [K in StoryContent['kind']]: Record<StoryTemplate, (ctx: Ctx, c: Extract<StoryContent, { kind: K }>, images: Images) => void> } = {
  tarot: {
    spread(ctx, c, images) {
      write(ctx, c.title, { y: 330, max: 58 });
      halo(ctx, CX, 760, 320, 460);
      // The outer cards first, so the middle one lies on top
      for (const i of [0, 4, 1, 3, 2]) { const d = i - 2; drawCard(ctx, images[i]!, c.cards[i]!, CX + d * 150, 742 + d * d * 17, 256, d * 7); }
      // Names in reading order, as many to a line as fit at one size
      let y = 1090;
      const names = c.cards.map((k) => k.name + (k.reversed ? ' กลับหัว' : ''));
      const rows: string[] = [];
      ctx.font = body(30);
      for (const name of names) {
        const joined = `${rows.at(-1)}  ·  ${name}`;
        if (rows.length && ctx.measureText(joined).width <= 860) rows[rows.length - 1] = joined; else rows.push(name);
      }
      for (const row of rows) y = write(ctx, row, { y, width: 880, max: 30, color: GOLD, font: body, leading: 1.65 });
      quote(ctx, c.lines.spread, note(ctx, 'คำแนะนำจากไพ่', y + 28) + 4);
    },
    focus(ctx, c, images) {
      const card = c.cards[c.focus]!;
      write(ctx, c.title, { y: 322, max: 42, color: TEXT });
      halo(ctx, CX, 750, 370, 500);
      drawCard(ctx, images[c.focus]!, card, CX, 750, 356);
      const y = write(ctx, card.name, { y: 1112, max: 58 });
      quote(ctx, c.lines.focus, write(ctx, `${card.nameTh}${card.reversed ? ' กลับหัว' : ''}`, { y: y - 4, max: 32, color: GOLD, font: body }) + 22);
    },
  },
  relationship: {
    spread(ctx, c, images) {
      write(ctx, c.title, { y: 330, max: 58 });
      const [mine, theirs] = c.cards as [StoryCard, StoryCard];
      ctx.save();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.shadowColor = GOLD; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.moveTo(320, 540); ctx.bezierCurveTo(430, 425, 650, 425, 760, 540); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(320, 980); ctx.bezierCurveTo(430, 1095, 650, 1095, 760, 980); ctx.stroke();
      ctx.restore();
      drawCard(ctx, images[0]!, mine, 318, 760, 306, -5);
      drawCard(ctx, images[1]!, theirs, 762, 760, 306, 5);
      ctx.fillStyle = GOLD; star(ctx, CX, 760, 30);
      const y = write(ctx, nameOf(mine), { y: 1106, max: 32, color: GOLD, font: body });
      const end = write(ctx, nameOf(theirs), { y, max: 32, color: GOLD, font: body });
      quote(ctx, c.lines.spread, note(ctx, 'ทางไปต่อของเรา', end + 28) + 4);
    },
    focus(ctx, c, images) {
      const card = c.cards[c.focus]!;
      write(ctx, 'สิ่งที่เชื่อมเราไว้', { y: 322, max: 50 });
      halo(ctx, CX, 750, 360, 490);
      drawCard(ctx, images[0]!, c.cards[0]!, 290, 775, 224, -10);
      drawCard(ctx, images[1]!, c.cards[1]!, 790, 775, 224, 10);
      drawCard(ctx, images[c.focus]!, card, CX, 750, 330);
      const y = write(ctx, card.name, { y: 1100, max: 58 });
      quote(ctx, c.lines.focus, write(ctx, `${card.nameTh}${card.reversed ? ' กลับหัว' : ''}`, { y: y - 4, max: 32, color: GOLD, font: body }) + 22);
    },
  },
  mbti: {
    spread(ctx, c) {
      write(ctx, 'ฉันคือ', { y: 440, max: 40, color: TEXT });
      halo(ctx, CX, 700, 350, 480);
      const g = ctx.createLinearGradient(0, 480, 0, 780);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bda8ff');
      ctx.fillStyle = g; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = display(210);
      ctx.fillText(c.type, CX, 680, 560);
      write(ctx, c.title, { y: 812, width: 500, max: 58, color: GOLD });
      const end = quote(ctx, c.phrases.spread, 1120, 2);
      write(ctx, c.summary, { y: end + 28, width: 780, lines: 4, max: 34, min: 30, color: TEXT, font: body, leading: 1.6, bottom: FLOOR });
    },
    focus(ctx, c, images) {
      write(ctx, `${c.type} ${c.title}`, { y: 322, max: 56 });
      halo(ctx, CX, 760, 360, 490);
      drawCard(ctx, images[0]!, c.card, CX, 760, 340);
      const y = write(ctx, nameOf(c.card), { y: 1096, max: 34, color: GOLD, font: body });
      const end = quote(ctx, c.phrases.focus, y + 14, 2);
      write(ctx, c.summary, { y: end + 22, width: 780, lines: 3, max: 32, min: 28, color: TEXT, font: body, bottom: FLOOR });
    },
  },
};

/** Draws a story in the browser. Nothing leaves the device. */
export async function drawStory(content: StoryContent, template: StoryTemplate, seed: number, address: string, link: string): Promise<Blob> {
  const cards = content.kind === 'mbti' ? [content.card] : content.cards;
  const sample = JSON.stringify(content) + INVITE;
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
