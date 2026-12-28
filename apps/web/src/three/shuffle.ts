import { Quaternion, Vector3 } from 'three';
import { easeInOut, type Animator } from './animator.ts';
import { FACE_DOWN, type CardObject, type Pose } from './cards.ts';
import type { SoundName } from '../audio/SoundEngine.ts';

const X = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
const STEP = 0.0064;
export const flatBase = (yaw = 0) => new Quaternion().setFromAxisAngle(UP, yaw).multiply(new Quaternion().setFromAxisAngle(X, -Math.PI / 2));

export function deckPose(level: number, deck: { x: number; z: number }, scale: number): Pose {
  // A hair of deterministic misalignment reads as a real stack
  const n = Math.sin(level * 12.9898) * 0.012;
  return { position: new Vector3(deck.x + n, 0.02 + level * STEP, deck.z - n), base: flatBase(n * 1.6), flip: FACE_DOWN, scale };
}

interface Stage {
  cards: readonly CardObject[];
  deck: { x: number; z: number };
  scale: number;
  animator: Animator;
  move(card: CardObject, to: Pose, duration: number, options?: { delay?: number; lift?: number }): Promise<void>;
  sound(name: SoundName): void;
  reduced: boolean;
  stopped(): boolean;
}

/** Gather, cut and riffle, wash in a ring, cut and riffle again. Purely visual: order is decided by the draw engine. */
export async function shuffleAnimation(s: Stage) {
  let stack = [...s.cards];
  const settle = (duration: number, stagger: number, lift: number) =>
    Promise.all(stack.map((c, i) => s.move(c, deckPose(i, s.deck, s.scale), duration, { delay: i * stagger, lift })));

  s.sound('slide');
  await settle(0.6, 0.004, 0.5);

  const riffle = async () => {
    if (s.stopped()) return;
    const cut = 36 + Math.floor(Math.random() * 7);
    const halves = [stack.slice(0, cut), stack.slice(cut)];
    s.sound('slide');
    await Promise.all(halves.flatMap((half, side) => half.map((c, i) => {
      const pose = deckPose(i, { x: s.deck.x + (side ? 0.62 : -0.62) * s.scale * 1.25, z: s.deck.z }, s.scale);
      pose.position.y += 0.22 + i * 0.002;
      pose.base = flatBase(side ? -0.22 : 0.22);
      return s.move(c, pose, 0.34, { delay: i * 0.002, lift: 0.25 });
    })));
    if (s.stopped()) return;
    const merged: CardObject[] = [];
    const [a, b] = [halves[0]!.slice(), halves[1]!.slice()];
    while (a.length || b.length) {
      const from = !b.length || (a.length && Math.random() < a.length / (a.length + b.length)) ? a : b;
      merged.push(...from.splice(0, 1 + Math.floor(Math.random() * 2)));
    }
    stack = merged;
    s.sound('shuffle');
    await settle(0.24, 0.0095, 0.22);
  };

  await riffle();
  if (!s.reduced && !s.stopped()) {
    s.sound('slide');
    const n = stack.length;
    const ring = (i: number, turn: number): Pose => {
      const angle = (i / n) * Math.PI * 2 * 3 + turn;
      const radius = (0.75 + (i / n) * 1.15) * s.scale * 1.2;
      return { position: new Vector3(s.deck.x + Math.cos(angle) * radius, 0.35 + Math.sin(angle * 2 + turn) * 0.12 + i * 0.004, s.deck.z + Math.sin(angle) * radius * 0.8), base: flatBase(-angle), flip: FACE_DOWN, scale: s.scale };
    };
    await Promise.all(stack.map((c, i) => s.move(c, ring(i, 0), 0.5, { delay: i * 0.003, lift: 0.2 })));
    await s.animator.run('wash', 1.15, (t) => stack.forEach((c, i) => {
      const p = ring(i, t * Math.PI * 2.2);
      c.pose.position.copy(p.position);
      c.pose.base.copy(p.base);
      c.apply();
    }), { ease: easeInOut });
    // Regather in a new order so cards visibly trade places
    stack = stack.map((c) => [Math.random(), c] as const).sort((x, y) => x[0] - y[0]).map(([, c]) => c);
    s.sound('shuffle');
    await settle(0.4, 0.004, 0.25);
    await riffle();
  }
  return stack;
}
