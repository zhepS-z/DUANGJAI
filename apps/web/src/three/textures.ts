import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace, type Texture } from 'three';

/** What the scene knows about a card: enough to draw it, nothing about its meaning. */
export interface CardFace { id: string; label: string; front: string }

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(url: string) {
  let pending = images.get(url);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { images.delete(url); reject(new Error(`Could not load ${url}`)); };
      img.src = url;
    });
    images.set(url, pending);
  }
  return pending;
}

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')!] as const;
}

export function toTexture(canvas: HTMLCanvasElement, anisotropy = 8): Texture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = anisotropy;
  return texture;
}

const fontReady = () => document.fonts.load('400 32px Trirong').catch(() => []);

async function paintFace(ctx: CanvasRenderingContext2D, face: CardFace, x: number, y: number, w: number, h: number) {
  const img = await loadImage(face.front);
  ctx.drawImage(img, x, y, w, h);
  ctx.fillStyle = '#f1e6cb';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${w * 0.068}px Trirong, serif`;
  ctx.fillText(face.label, x + w / 2, y + h * 0.913, w * 0.8);
}

export async function faceTexture(face: CardFace, width = 600) {
  await fontReady();
  const height = Math.round((width * 520) / 300);
  const [canvas, ctx] = makeCanvas(width, height);
  await paintFace(ctx, face, 0, 0, width, height);
  return toTexture(canvas);
}

export async function backTexture(url: string, width = 384) {
  const height = Math.round((width * 520) / 300);
  const [canvas, ctx] = makeCanvas(width, height);
  ctx.fillStyle = '#1c1338';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(await loadImage(url), 0, 0, width, height);
  return toTexture(canvas);
}

export const ATLAS = { columns: 13, rows: 6 };

/** All fronts in one texture: the open deck costs a single upload instead of 78. */
export async function atlasTexture(faces: readonly CardFace[], cellWidth = 156) {
  await fontReady();
  const cellHeight = Math.round((cellWidth * 520) / 300);
  const [canvas, ctx] = makeCanvas(cellWidth * ATLAS.columns, cellHeight * ATLAS.rows);
  await Promise.all(faces.map((f, i) => paintFace(ctx, f, (i % ATLAS.columns) * cellWidth, Math.floor(i / ATLAS.columns) * cellHeight, cellWidth, cellHeight)));
  return toTexture(canvas, 4);
}

export function glowTexture() {
  const [canvas, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,240,205,1)');
  g.addColorStop(0.25, 'rgba(236,190,110,.55)');
  g.addColorStop(1, 'rgba(236,190,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(canvas, 1);
}

/** Soft gold frame shown behind a hovered card. */
export function haloTexture() {
  const [canvas, ctx] = makeCanvas(256, 400);
  ctx.shadowColor = '#ecc070';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#ecc070';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.roundRect(42, 42, 172, 316, 16); ctx.fill(); }
  return toTexture(canvas, 1);
}

export function slotTexture(label: string, order: number) {
  const [canvas, ctx] = makeCanvas(300, 640);
  ctx.strokeStyle = '#d3ab5f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(8, 8, 284, 504, 14); ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(20, 20, 260, 480, 8); ctx.stroke();
  ctx.fillStyle = '#d3ab5f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '300 92px Trirong, serif';
  ctx.fillText(String(order), 150, 262);
  ctx.fillStyle = '#f1e6cb';
  const words = label.length > 12 && label.includes('และ') ? [label.slice(0, label.indexOf('และ')), label.slice(label.indexOf('และ'))] : [label];
  ctx.font = `400 ${words.length > 1 ? 36 : 40}px Trirong, serif`;
  words.forEach((w, i) => ctx.fillText(w, 150, 558 + i * 46, 296));
  return toTexture(canvas);
}
