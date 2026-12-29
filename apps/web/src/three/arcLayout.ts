/** Pure layout maths. No Three.js import, so it can be tested and tuned on its own. */
export interface ArcConfig {
  /** Total sweep in radians. */
  span: number;
  /** Inner row radius, then how far each further row steps back and up. */
  radius: number;
  rows: number;
  rowDepth: number;
  rowRise: number;
  /** Height of the first shelf above the table. */
  baseHeight: number;
  /** Backward lean in radians. */
  tilt: number;
  /** Card size relative to a card on the table. */
  scale: number;
  /** Natural irregularity: roll in radians and height in units. */
  jitterRoll: number;
  jitterHeight: number;
}

export interface ArcSlot { x: number; y: number; z: number; yaw: number; tilt: number; roll: number; row: number; angle: number }
export interface TableLayout {
  arc: ArcConfig;
  /** Below this width/height ratio the view widens so the arc stays in frame. */
  minAspect: number;
  slotScale: number;
  slots: { x: number; z: number; yaw: number }[];
  deck: { x: number; z: number };
  camera: { position: [number, number, number]; target: [number, number, number]; fov: number };
  /** Closer view of the finished spread. */
  focus: { position: [number, number, number]; target: [number, number, number] };
  candles: [number, number][];
}

export const CARD = { width: 0.82, height: 1.42, depth: 0.006 } as const;

export const wideLayout: TableLayout = {
  arc: { span: 2.85, radius: 4.5, rows: 3, rowDepth: 0.92, rowRise: 0.62, baseHeight: 0.1, tilt: 0.36, scale: 0.74, jitterRoll: 0.022, jitterHeight: 0.02 },
  minAspect: 1.62,
  slotScale: 1.12,
  slots: [-2, -1, 0, 1, 2].map((i) => ({ x: i * 1.2, z: 1.75 - Math.abs(i) ** 1.7 * 0.09, yaw: -i * 0.045 })),
  deck: { x: 0, z: -1.15 },
  camera: { position: [0, 7.6, 9.4], target: [0, 0.8, -1], fov: 40 },
  focus: { position: [0, 5.5, 4.5], target: [0, 0, 1.5] },
  candles: [[-5.2, 2.7], [5.2, 2.7], [-5.75, 1.75], [5.75, 1.75]],
};

export const tallLayout: TableLayout = {
  arc: { span: 2.5, radius: 1.95, rows: 6, rowDepth: 0.3, rowRise: 0.6, baseHeight: 0.08, tilt: 0.3, scale: 0.56, jitterRoll: 0.015, jitterHeight: 0.012 },
  minAspect: 0.66,
  slotScale: 0.98,
  slots: [{ x: -0.98, z: 1.95, yaw: 0.03 }, { x: 0, z: 1.95, yaw: 0 }, { x: 0.98, z: 1.95, yaw: -0.03 }, { x: -0.52, z: 3.6, yaw: 0.02 }, { x: 0.52, z: 3.6, yaw: -0.02 }],
  deck: { x: 0, z: 0.35 },
  camera: { position: [0, 9, 12.4], target: [0, 1.1, 0.5], fov: 42 },
  focus: { position: [0, 8.2, 6], target: [0, 0, 2.55] },
  candles: [[-2.5, 1.2], [2.5, 1.2]],
};

/** A small deck gets fewer rows and larger cards instead of wide gaps. */
export const wideSmallLayout: TableLayout = { ...wideLayout, arc: { ...wideLayout.arc, rows: 2, scale: 0.92, rowRise: 0.8, rowDepth: 1.05 } };
export const tallSmallLayout: TableLayout = { ...tallLayout, arc: { ...tallLayout.arc, rows: 3, scale: 0.72, rowRise: 0.8, rowDepth: 0.45 } };
/** Returns shared objects, so callers can compare layouts by identity. */
export function layoutFor(aspect: number, count = 78): TableLayout {
  const small = count <= 40;
  return aspect < 0.9 ? (small ? tallSmallLayout : tallLayout) : small ? wideSmallLayout : wideLayout;
}

export const shelfHeight = (arc: ArcConfig, row: number) => arc.baseHeight + row * arc.rowRise;
export const rowRadius = (arc: ArcConfig, row: number) => arc.radius + row * arc.rowDepth;

/** Splits cards over rows in proportion to arc length (largest remainder), so spacing is even. */
export function rowCounts(count: number, arc: ArcConfig): number[] {
  const radii = Array.from({ length: arc.rows }, (_, r) => rowRadius(arc, r));
  const total = radii.reduce((a, b) => a + b, 0);
  const exact = radii.map((r) => (count * r) / total);
  const counts = exact.map(Math.floor);
  const order = exact.map((e, i) => [e - Math.floor(e), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0, left = count - counts.reduce((a, b) => a + b, 0); k < left; k++) counts[order[k]![1]]!++;
  return counts;
}

const wobble = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};

export function computeArc(count: number, arc: ArcConfig): ArcSlot[] {
  const slots: ArcSlot[] = [];
  rowCounts(count, arc).forEach((n, row) => {
    const r = rowRadius(arc, row);
    for (let k = 0; k < n; k++) {
      const i = slots.length;
      const angle = n === 1 ? 0 : -arc.span / 2 + (arc.span * k) / (n - 1);
      slots.push({
        x: Math.sin(angle) * r,
        y: shelfHeight(arc, row) + (CARD.height * arc.scale * Math.cos(arc.tilt)) / 2 + (1 + wobble(i, 1)) * arc.jitterHeight,
        z: -Math.cos(angle) * r,
        // Rotating +Z by -angle points the card at the centre of the table
        yaw: -angle, tilt: arc.tilt, roll: wobble(i, 2) * arc.jitterRoll, row, angle,
      });
    }
  });
  return slots;
}
