import {
  AdditiveBlending, Euler, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Quaternion, Raycaster,
  Scene, Vector2, Vector3, WebGLRenderer, type Material, type Object3D, type Texture,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SoundName } from '../audio/SoundEngine.ts';
import { Animator, easeInOut, easeOut } from './animator.ts';
import { CARD, computeArc, layoutFor, type TableLayout } from './arcLayout.ts';
import { CardGeometry, CardObject, clonePose, FACE_DOWN, FACE_UP, type Pose } from './cards.ts';
import { Effects } from './effects.ts';
import { Environment, type Quality } from './environment.ts';
import { PointerControl } from './pointer.ts';
import { deckPose, flatBase, shuffleAnimation } from './shuffle.ts';
import { atlasTexture, backTexture, faceTexture, glowTexture, haloTexture, slotTexture, type CardFace } from './textures.ts';

export type SceneMode = 'draw' | 'gallery';
export interface HoverInfo { x: number; y: number; faceIndex: number | null; order: number }
export interface SceneEvents {
  ready(): void;
  hover(info: HoverInfo | null): void;
  /** The card has left the arc. */
  placed(faceIndex: number, slot: number): void;
  revealed(faceIndex: number, slot: number): void;
  focused(faceIndex: number | null): void;
  sound(name: SoundName): void;
  /** WebGL failed or the context was lost. */
  failed(): void;
}
export interface SceneOptions { faces: readonly CardFace[]; back: string; mode: SceneMode; slotLabels: readonly string[]; events: SceneEvents }

const SLOT_IDLE = 0.9;
const detectQuality = (): Quality => ((navigator.hardwareConcurrency ?? 8) <= 4 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3 ? 'low' : 'high');

function disposeTree(root: Object3D) {
  root.traverse((o) => {
    const mesh = o as Mesh;
    mesh.geometry?.dispose();
    for (const m of mesh.material ? [mesh.material].flat() : []) {
      for (const key of ['map', 'emissiveMap'] as const) (m as Material & Record<string, Texture | null>)[key]?.dispose();
      m.dispose();
    }
  });
}

/**
 * The whole 3D table behind a small imperative API. It handles faces by index and never
 * learns what a card means, so rendering and tarot data can change separately.
 */
export class TarotScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(40, 1, 0.1, 60);
  private controls: OrbitControls;
  private pointer: PointerControl;
  private animator = new Animator();
  private raycaster = new Raycaster();
  private geometry = new CardGeometry();
  private cards: CardObject[] = [];
  private cardMaterial = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.12 });
  private atlasMaterial: MeshStandardMaterial | null = null;
  private environment!: Environment;
  private effects: Effects;
  private glow = glowTexture();
  private halo: Mesh;
  private slotGroup = new Group();
  private slots: { mesh: Mesh; card: CardObject | null }[] = [];
  private ghosts = new Group();
  private layout: TableLayout;
  private quality = detectQuality();
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private hovered: number | null = null;
  private dragging: { card: CardObject; target: Vector3 } | null = null;
  private focusedCard: CardObject | null = null;
  private spread = false;
  private locked = true;
  private disposed = false;
  private observer: ResizeObserver;
  private last = performance.now();
  private frames = { count: 0, time: 0 };
  private dpr: number;
  private shadowFrames = 4;

  constructor(private host: HTMLElement, private options: SceneOptions) {
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.dpr = Math.min(devicePixelRatio, this.quality === 'low' ? 1.25 : 2);
    this.renderer.shadowMap.enabled = this.quality === 'high';
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    const canvas = this.renderer.domElement;
    canvas.style.touchAction = 'none';
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    canvas.addEventListener('webglcontextlost', this.onLost);
    if (this.reduced) this.animator.timeScale = 0.3;

    this.layout = layoutFor(host.clientWidth / Math.max(host.clientHeight, 1));
    this.environment = new Environment(this.scene, this.layout, this.quality, this.reduced);
    this.effects = new Effects(this.glow, this.animator);
    this.halo = new Mesh(new PlaneGeometry(CARD.width * 1.5, CARD.height * 1.28), new MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2 }));
    this.halo.raycast = () => {};
    this.scene.add(this.effects.group, this.slotGroup, this.ghosts);

    for (let i = 0; i < options.faces.length; i++) {
      const card = new CardObject(i, this.geometry, this.cardMaterial);
      this.cards.push(card);
      this.scene.add(card.body);
    }

    // Registered before OrbitControls so it can decide who owns each press
    this.pointer = new PointerControl(canvas, {
      pick: (x, y) => this.pick(x, y),
      canDrag: (i) => this.canTake(this.cards[i]!),
      setCameraRotation: (on) => { this.controls.enableRotate = on; },
      hover: (i) => this.setHover(i),
      click: (i) => this.activate(i),
      dragStart: (i) => this.startDrag(i),
      drag: (x, y) => this.moveDrag(x, y),
      dragEnd: (x, y, cancelled) => this.endDrag(x, y, cancelled),
    });
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enablePan: false, enableDamping: true, dampingFactor: 0.07, minPolarAngle: 0.25, maxPolarAngle: 1.36, minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, minDistance: 4, maxDistance: 19, zoomToCursor: true, rotateSpeed: 0.6 });

    this.applyLayout();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    void this.load();
  }

  // ---- lifecycle -------------------------------------------------------------------------

  private async load() {
    try {
      const back = await backTexture(this.options.back);
      if (this.disposed) return back.dispose();
      Object.assign(this.cardMaterial, { map: back, emissive: this.cardMaterial.emissive.set('#ffffff'), emissiveMap: back, emissiveIntensity: 0.1, needsUpdate: true });
      await this.buildSlots();
      if (this.disposed) return;
      this.renderer.setAnimationLoop(this.tick);
      this.options.events.ready();
    } catch (error) {
      console.error(error);
      if (!this.disposed) this.options.events.failed();
    }
  }

  private onLost = (e: Event) => { e.preventDefault(); this.options.events.failed(); };

  private tick = () => {
    const now = performance.now();
    const raw = (now - this.last) / 1000;
    const dt = Math.min(raw, 0.05);
    this.last = now;
    if (this.animator.active || this.dragging) this.shadowFrames = 2;
    this.animator.update(dt);
    if (this.dragging) {
      const { card, target } = this.dragging;
      card.pose.position.lerp(target, 1 - Math.exp(-dt * 16));
      card.apply();
    }
    this.environment.update(now / 1000, dt);
    if (this.controls.enabled) {
      this.controls.update();
      const t = this.controls.target;
      t.set(Math.max(-3.5, Math.min(3.5, t.x)), Math.max(0, Math.min(2.6, t.y)), Math.max(-4.5, Math.min(3.8, t.z)));
    }
    if (this.shadowFrames > 0) { this.shadowFrames--; this.renderer.shadowMap.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
    this.adapt(raw);
  };

  /** Lowers resolution when frames run long. Background-tab gaps are ignored. */
  private adapt(dt: number) {
    if (dt > 0.25) return;
    this.frames.time += dt;
    if (++this.frames.count < 90) return;
    const average = this.frames.time / this.frames.count;
    this.frames = { count: 0, time: 0 };
    if (average > 1 / 42 && this.dpr > 0.8) {
      this.dpr = Math.max(0.8, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.resize();
    }
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h || this.disposed) return;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    const next = layoutFor(w / h);
    if (next !== this.layout) {
      this.layout = next;
      this.scene.remove(this.environment.group);
      disposeTree(this.environment.group);
      this.environment = new Environment(this.scene, next, this.quality, this.reduced);
      this.applyLayout();
      void this.buildSlots();
    }
    this.fitFov();
    this.shadowFrames = 3;
  }

  /** Widens the view on aspect ratios between the two layouts so the arc never leaves the frame. */
  private fitFov() {
    const wide = this.layout.arc.rows === 3;
    const needed = wide ? 1.62 : 0.5;
    const base = (this.layout.camera.fov * Math.PI) / 360;
    const fit = Math.atan(Math.tan(base) * Math.max(1, needed / this.camera.aspect));
    this.camera.fov = Math.min((fit * 360) / Math.PI, 68);
    this.camera.updateProjectionMatrix();
  }

  private applyLayout() {
    this.animator.clear();
    const { arc, camera, deck } = this.layout;
    computeArc(this.cards.length, arc).forEach((s, i) => {
      const card = this.cards[i]!;
      card.home = {
        position: new Vector3(s.x, s.y, s.z),
        base: new Quaternion().setFromEuler(new Euler(-s.tilt, s.yaw, s.roll, 'YXZ')),
        flip: this.options.mode === 'gallery' ? FACE_UP : FACE_DOWN,
        scale: arc.scale,
      };
      const pose = card.slot !== null ? { ...this.slotPose(card.slot), flip: FACE_UP } : this.spread ? card.home : deckPose(i, deck, arc.scale * 1.15);
      Object.assign(card.pose, clonePose(pose));
      card.apply();
    });
    this.camera.position.set(...camera.position);
    this.controls.target.set(...camera.target);
    this.controls.update();
  }

  private async buildSlots() {
    await document.fonts.load('400 32px Trirong').catch(() => []);
    if (this.disposed) return;
    const held = this.slots.map((s) => s.card);
    disposeTree(this.slotGroup);
    this.slotGroup.clear();
    this.slots = [];
    if (this.options.mode === 'gallery') return;
    const s = this.layout.slotScale;
    this.options.slotLabels.forEach((label, i) => {
      const { x, z, yaw } = this.layout.slots[i]!;
      const mesh = new Mesh(new PlaneGeometry(CARD.width * s * 1.08, CARD.width * s * 1.08 * (640 / 300)), new MeshBasicMaterial({ map: slotTexture(label, i + 1), transparent: true, opacity: SLOT_IDLE, depthWrite: false }));
      mesh.rotation.set(-Math.PI / 2, 0, yaw);
      // The frame fills the top 520 of 640 px, so shift the plane until frame and card share a centre
      mesh.position.set(x, 0.012, z + CARD.width * s * 1.08 * (60 / 300));
      mesh.raycast = () => {};
      this.slotGroup.add(mesh);
      this.slots.push({ mesh, card: held[i] ?? null });
      if (held[i]) (mesh.material as MeshBasicMaterial).opacity = 0.95;
    });
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.observer.disconnect();
    this.pointer.dispose();
    this.controls.dispose();
    this.animator.clear();
    this.cards.forEach((c) => { c.clearFace(); c.body.removeFromParent(); });
    this.halo.removeFromParent();
    disposeTree(this.halo);
    disposeTree(this.scene);
    this.cardMaterial.map?.dispose();
    this.cardMaterial.dispose();
    this.atlasMaterial?.map?.dispose();
    this.atlasMaterial?.dispose();
    this.geometry.dispose();
    this.glow.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onLost);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  // ---- movement --------------------------------------------------------------------------

  private move = (card: CardObject, to: Pose, duration: number, { delay = 0, lift = 0, ease = easeInOut }: { delay?: number; lift?: number; ease?: (t: number) => number } = {}) => {
    let from: Pose | null = null;
    return this.animator.run(card, duration, (t) => {
      from ??= clonePose(card.pose);
      card.pose.position.lerpVectors(from.position, to.position, t);
      card.pose.position.y += Math.sin(t * Math.PI) * lift;
      card.pose.base.slerpQuaternions(from.base, to.base, t);
      card.pose.flip = from.flip + (to.flip - from.flip) * t;
      card.pose.scale = from.scale + (to.scale - from.scale) * t;
      card.apply();
    }, { delay, ease });
  };

  private slotPose(slot: number, height = 0.03): Pose {
    const s = this.layout.slots[slot]!;
    return { position: new Vector3(s.x, height, s.z), base: flatBase(s.yaw), flip: FACE_DOWN, scale: this.layout.slotScale };
  }

  private flyTo(position: readonly [number, number, number], target: readonly [number, number, number], duration = 1.3) {
    const p0 = this.camera.position.clone();
    const t0 = this.controls.target.clone();
    const p1 = new Vector3(...position);
    const t1 = new Vector3(...target);
    this.controls.enabled = false;
    return this.animator.run('camera', duration, (t) => {
      this.camera.position.lerpVectors(p0, p1, t);
      this.controls.target.lerpVectors(t0, t1, t);
      this.camera.lookAt(this.controls.target);
    }).then(() => { if (!this.disposed) this.controls.enabled = true; });
  }

  resetCamera = () => this.flyTo(this.layout.camera.position, this.layout.camera.target);
  focusSpread = () => this.flyTo(this.layout.focus.position, this.layout.focus.target, 1.6);
  zoom(factor: number) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    offset.setLength(Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, offset.length() * factor))).add(this.controls.target);
    return this.flyTo(offset.toArray(), this.controls.target.toArray(), 0.4);
  }

  // ---- deck ------------------------------------------------------------------------------

  /** Shuffles, then deals the given order into the arc. Entry i belongs to arc position i. */
  async shuffleAndSpread(order: readonly { face: number; reversed: boolean }[]) {
    this.locked = true;
    this.setHover(null);
    this.ghosts.clear();
    this.slots.forEach((s) => { s.card = null; (s.mesh.material as MeshBasicMaterial).opacity = SLOT_IDLE; });
    // Turn revealed cards face down before their identity changes
    await Promise.all(this.cards.filter((c) => c.slot !== null).map((c) => this.move(c, { ...clonePose(c.pose), flip: FACE_DOWN }, 0.4, { lift: 0.5 })));
    if (this.disposed) return;
    for (const c of this.cards) { c.slot = null; c.clearFace(); }
    await shuffleAnimation({
      cards: this.cards, deck: this.layout.deck, scale: this.layout.arc.scale * 1.15, animator: this.animator, move: this.move,
      sound: this.options.events.sound, reduced: this.reduced, stopped: () => this.disposed,
    });
    if (this.disposed) return;
    order.forEach(({ face, reversed }, i) => { this.cards[i]!.faceIndex = face; this.cards[i]!.reversed = reversed; });
    await this.deal();
    this.locked = false;
  }

  private async deal() {
    this.spread = true;
    this.options.events.sound('shuffle');
    await Promise.all(this.cards.map((c, i) => this.move(c, c.home, 0.62, { delay: i * 0.013, lift: 0.7 })));
  }

  /** Opens the deck face up in traditional order. */
  async openGallery() {
    const atlas = await atlasTexture(this.options.faces);
    if (this.disposed) return atlas.dispose();
    this.atlasMaterial = new MeshStandardMaterial({ map: atlas, roughness: 0.55, metalness: 0.08, emissive: '#ffffff', emissiveMap: atlas, emissiveIntensity: 0.34 });
    this.cards.forEach((c) => c.showAtlas(this.geometry, this.atlasMaterial!));
    await this.deal();
    this.locked = false;
  }

  // ---- interaction -----------------------------------------------------------------------

  private ray(x: number, y: number) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(new Vector2(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1), this.camera);
    return this.raycaster.ray;
  }

  private pick(x: number, y: number): number | null {
    if (this.locked) return null;
    this.ray(x, y);
    const hit = this.raycaster.intersectObjects(this.cards.map((c) => c.body), false)[0];
    return hit ? (hit.object.userData.card as number) : null;
  }

  private get freeSlot() { return this.slots.findIndex((s) => !s.card); }
  private canTake(card: CardObject) { return !this.locked && this.options.mode === 'draw' && card.slot === null && this.freeSlot >= 0; }

  private setHover(index: number | null) {
    if (index === this.hovered) return;
    const previous = this.hovered === null ? null : this.cards[this.hovered]!;
    if (previous && previous.slot === null && previous !== this.dragging?.card && previous !== this.focusedCard && this.spread && !this.locked) void this.move(previous, previous.home, 0.22, { ease: easeOut });
    this.halo.removeFromParent();
    this.hovered = index;
    const card = index === null ? null : this.cards[index]!;
    this.renderer.domElement.style.cursor = card ? (this.canTake(card) ? 'grab' : 'pointer') : '';
    if (!card || card === this.focusedCard) return this.options.events.hover(null);
    if (card.slot === null) {
      const lifted = clonePose(card.home);
      lifted.position.add(new Vector3(0, 0, 0.2).applyQuaternion(card.home.base)).y += 0.09;
      lifted.scale *= 1.1;
      void this.move(card, lifted, 0.18, { ease: easeOut });
    }
    card.body.add(this.halo);
    const top = card.body.position.clone().add(new Vector3(0, CARD.height * card.pose.scale * 0.62, 0)).project(this.camera);
    const { clientWidth: w, clientHeight: h } = this.host;
    this.options.events.hover({ x: ((top.x + 1) / 2) * w, y: ((1 - top.y) / 2) * h, faceIndex: card.face.visible ? card.faceIndex : null, order: card.index + 1 });
  }

  private activate(index: number) {
    const card = this.cards[index]!;
    if (this.locked) return;
    if (this.options.mode === 'gallery') return void (card === this.focusedCard ? this.closeFocus() : this.focusFace(card.faceIndex));
    if (this.canTake(card)) return void this.place(index);
    if (card.slot !== null && card.pose.flip === FACE_UP) {
      this.options.events.sound('place');
      void this.move(card, { ...this.slotPose(card.slot), flip: FACE_UP }, 0.45, { lift: 0.45 });
      this.effects.burst(card.pose.position.clone().setY(0.3));
    }
  }

  /** Keyboard access: walk through the cards still in the arc. */
  stepHover(delta: number) {
    if (this.locked) return;
    const n = this.cards.length;
    let i = this.hovered ?? (delta > 0 ? -1 : n);
    for (let k = 0; k < n; k++) {
      i = (i + delta + n) % n;
      if (this.cards[i]!.slot === null) return this.setHover(i);
    }
  }
  activateHovered() { if (this.hovered !== null) this.activate(this.hovered); }

  private startDrag(index: number) {
    const card = this.cards[index]!;
    this.setHover(null);
    this.options.events.sound('slide');
    this.dragging = { card, target: card.pose.position.clone() };
    const base = card.pose.base.clone();
    const tilted = new Quaternion().setFromEuler(new Euler(-0.95, 0, 0));
    void this.animator.run(card, 0.3, (t) => { card.pose.base.slerpQuaternions(base, tilted, t); card.pose.scale = this.layout.arc.scale + (this.layout.slotScale - this.layout.arc.scale) * t; });
    this.renderer.domElement.style.cursor = 'grabbing';
  }

  private moveDrag(x: number, y: number) {
    if (!this.dragging) return;
    const point = this.ray(x, y).intersectPlane(new Plane(new Vector3(0, 1, 0), -0.9), new Vector3());
    if (point) this.dragging.target.copy(point.clamp(new Vector3(-7, 0.9, -7), new Vector3(7, 0.9, 7)));
    const target = this.dropSlot(x, y);
    this.slots.forEach((s, i) => { if (!s.card) (s.mesh.material as MeshBasicMaterial).opacity = i === target ? 1 : SLOT_IDLE; });
  }

  private dropSlot(x: number, y: number): number | null {
    const p = this.ray(x, y).intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3());
    if (!p) return null;
    let best: number | null = null;
    let distance = 1.35;
    this.layout.slots.forEach((s, i) => {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < distance && this.slots[i] && !this.slots[i]!.card) { best = i; distance = d; }
    });
    return best;
  }

  private endDrag(x: number, y: number, cancelled: boolean) {
    const card = this.dragging?.card;
    this.dragging = null;
    this.renderer.domElement.style.cursor = '';
    if (!card) return;
    const slot = cancelled ? null : this.dropSlot(x, y);
    this.slots.forEach((s) => { if (!s.card) (s.mesh.material as MeshBasicMaterial).opacity = SLOT_IDLE; });
    if (slot !== null) return void this.place(card.index, slot);
    this.options.events.sound('slide');
    void this.move(card, card.home, 0.5, { lift: 0.3 });
  }

  /** Moves a card from the arc to a position, turns it over and reveals it. */
  async place(index: number, slot = this.freeSlot): Promise<void> {
    const card = this.cards[index]!;
    if (slot < 0 || !this.canTake(card) || this.slots[slot]!.card) return;
    if (this.hovered === index) this.setHover(null);
    this.animator.cancel(card);
    this.slots[slot]!.card = card;
    card.slot = slot;
    this.options.events.placed(card.faceIndex, slot);
    this.options.events.sound('slide');
    this.addGhost(card);
    const texture = faceTexture(this.options.faces[card.faceIndex]!).catch(() => null);
    await this.move(card, this.slotPose(slot, 0.75), 0.75, { lift: 0.9 });
    await this.move(card, this.slotPose(slot), 0.2);
    if (this.disposed) return;
    this.options.events.sound('place');
    const map = await texture;
    if (this.disposed) return void map?.dispose();
    if (map) card.showTexture(this.geometry, map);
    this.options.events.sound('flip');
    const flip = this.move(card, { ...this.slotPose(slot), flip: FACE_UP }, 0.85, { lift: 0.8 });
    await this.animator.run(`pause-${slot}`, 0.42, () => {});
    if (this.disposed) return;
    this.effects.burst(this.slotPose(slot, 0.45).position);
    (this.slots[slot]!.mesh.material as MeshBasicMaterial).opacity = 0.95;
    this.options.events.sound('reveal');
    await flip;
    if (!this.disposed) this.options.events.revealed(card.faceIndex, slot);
  }

  /** Faint frame that keeps a drawn card's place in the arc. */
  private addGhost(card: CardObject) {
    const ghost = new Mesh(this.geometry.face, new MeshBasicMaterial({ color: '#d3ab5f', transparent: true, opacity: 0.1, side: 2, depthWrite: false }));
    ghost.position.copy(card.home.position);
    ghost.quaternion.copy(card.home.base);
    ghost.scale.setScalar(card.home.scale);
    ghost.raycast = () => {};
    this.ghosts.add(ghost);
  }

  async focusFace(faceIndex: number) {
    const card = this.cards.find((c) => c.faceIndex === faceIndex);
    if (!card || this.locked) return;
    if (this.focusedCard) await this.closeFocus(false);
    this.setHover(null);
    this.focusedCard = card;
    this.options.events.focused(faceIndex);
    this.options.events.sound('slide');
    this.controls.enabled = false;
    const wide = this.camera.aspect > 0.9;
    const distance = wide ? 3.5 : 4.4;
    const offset = new Vector3(wide ? -0.62 : 0, wide ? 0 : 0.85, -distance).applyQuaternion(this.camera.quaternion);
    const texture = faceTexture(this.options.faces[faceIndex]!).catch(() => null);
    await this.move(card, { position: this.camera.position.clone().add(offset), base: this.camera.quaternion.clone(), flip: FACE_UP, scale: 1 }, 0.8, { lift: 0.2 });
    const map = await texture;
    if (this.disposed || this.focusedCard !== card) return void map?.dispose();
    // Held up to the camera, away from the table light, the card needs more light of its own
    if (map) card.showTexture(this.geometry, map, 0.62);
    card.apply();
    this.options.events.sound('reveal');
  }

  async closeFocus(notify = true) {
    const card = this.focusedCard;
    if (!card) return;
    this.focusedCard = null;
    this.controls.enabled = true;
    if (notify) this.options.events.focused(null);
    if (this.atlasMaterial) card.showAtlas(this.geometry, this.atlasMaterial);
    this.options.events.sound('slide');
    await this.move(card, card.home, 0.6, { lift: 0.3 });
  }

  /** For performance checks. */
  get stats() { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, textures: this.renderer.info.memory.textures, geometries: this.renderer.info.memory.geometries, dpr: this.dpr, quality: this.quality }; }

  /** Screen position of a card, for tests. */
  screenPosition(index: number) { return this.toScreen(this.cards[index]!.body.position); }
  slotScreenPosition(slot: number) { return this.toScreen(this.slotPose(slot, 0).position); }
  private toScreen(point: Vector3) {
    const p = point.clone().project(this.camera);
    const box = this.renderer.domElement.getBoundingClientRect();
    return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height };
  }
}
