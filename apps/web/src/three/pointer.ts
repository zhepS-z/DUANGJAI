export interface PointerHandlers {
  /** Card under the pointer, or null. */
  pick(x: number, y: number): number | null;
  canDrag(card: number): boolean;
  setCameraRotation(enabled: boolean): void;
  hover(card: number | null): void;
  click(card: number): void;
  dragStart(card: number): void;
  drag(x: number, y: number): void;
  /** `cancelled` when a second finger lands or the browser takes the pointer. */
  dragEnd(x: number, y: number, cancelled: boolean): void;
}

const THRESHOLD = { mouse: 6, touch: 12, pen: 8 } as Record<string, number>;

/**
 * Decides what a press means before OrbitControls sees it.
 * Press on a draggable card: camera rotation is held off; small movement is a click, more is a drag.
 * Press elsewhere: camera. A second finger always hands control back to the camera.
 */
export class PointerControl {
  private pointers = new Set<number>();
  private press: { id: number; card: number | null; x: number; y: number; limit: number; moved: boolean; dragging: boolean } | null = null;
  private frame = 0;
  private abort = new AbortController();

  constructor(canvas: HTMLElement, private on: PointerHandlers) {
    const o = { signal: this.abort.signal, capture: true };
    canvas.addEventListener('pointerdown', this.down, o);
    canvas.addEventListener('pointermove', this.move, o);
    canvas.addEventListener('pointerup', this.up, o);
    canvas.addEventListener('pointercancel', this.cancel, o);
    canvas.addEventListener('pointerleave', () => { if (!this.press) this.on.hover(null); }, o);
  }

  private down = (e: PointerEvent) => {
    this.pointers.add(e.pointerId);
    if (this.pointers.size > 1) {
      if (this.press?.dragging) this.on.dragEnd(e.clientX, e.clientY, true);
      this.press = null;
      this.on.setCameraRotation(true);
      return;
    }
    if (e.button !== 0) return;
    const card = this.on.pick(e.clientX, e.clientY);
    this.press = { id: e.pointerId, card, x: e.clientX, y: e.clientY, limit: THRESHOLD[e.pointerType] ?? 8, moved: false, dragging: false };
    if (card !== null) this.on.hover(card);
    this.on.setCameraRotation(card === null || !this.on.canDrag(card));
  };

  private move = (e: PointerEvent) => {
    const p = this.press;
    if (!p) {
      if (e.pointerType === 'touch' || this.frame) return;
      const { clientX, clientY } = e;
      this.frame = requestAnimationFrame(() => { this.frame = 0; if (!this.press) this.on.hover(this.on.pick(clientX, clientY)); });
      return;
    }
    if (e.pointerId !== p.id) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > p.limit) {
      p.moved = true;
      if (p.card !== null && this.on.canDrag(p.card)) { p.dragging = true; this.on.dragStart(p.card); }
      else this.on.hover(null);
    }
    if (p.dragging) this.on.drag(e.clientX, e.clientY);
  };

  private up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    const p = this.press;
    if (!p || p.id !== e.pointerId) return;
    this.press = null;
    this.on.setCameraRotation(true);
    if (p.dragging) this.on.dragEnd(e.clientX, e.clientY, false);
    else if (!p.moved && p.card !== null) this.on.click(p.card);
  };

  private cancel = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    if (this.press?.dragging) this.on.dragEnd(e.clientX, e.clientY, true);
    this.press = null;
    this.on.setCameraRotation(true);
  };

  dispose() { this.abort.abort(); cancelAnimationFrame(this.frame); }
}
