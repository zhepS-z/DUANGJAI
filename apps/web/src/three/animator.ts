export type Ease = (t: number) => number;
export const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut: Ease = (t) => 1 - (1 - t) ** 3;
export const linear: Ease = (t) => t;

interface Tween { key: unknown; time: number; delay: number; duration: number; ease: Ease; step: (t: number) => void; done: () => void }

/** Minimal tween runner driven by the render loop, so nothing runs while the scene is paused. */
export class Animator {
  private tweens = new Set<Tween>();
  /** Below 1 shortens every tween. Used for reduced motion. */
  timeScale = 1;

  get active() { return this.tweens.size > 0; }

  /** Resolves when finished or replaced. A key allows one tween per target at a time. */
  run(key: unknown, duration: number, step: (t: number) => void, { delay = 0, ease = easeInOut }: { delay?: number; ease?: Ease } = {}): Promise<void> {
    this.cancel(key);
    return new Promise((done) => {
      this.tweens.add({ key, time: 0, delay: delay * this.timeScale, duration: Math.max(duration * this.timeScale, 0.001), ease, step, done });
    });
  }

  cancel(key: unknown) {
    for (const t of this.tweens) if (t.key === key) { this.tweens.delete(t); t.done(); }
  }

  update(dt: number) {
    for (const t of this.tweens) {
      t.time += dt;
      const p = (t.time - t.delay) / t.duration;
      if (p < 0) continue;
      t.step(t.ease(Math.min(p, 1)));
      if (p >= 1) { this.tweens.delete(t); t.done(); }
    }
  }

  clear() {
    for (const t of this.tweens) t.done();
    this.tweens.clear();
  }
}
