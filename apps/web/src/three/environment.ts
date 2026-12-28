import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, FogExp2, Group,
  HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Points, PointsMaterial, RepeatWrapping, Scene, Shape,
  SpotLight, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector2, Vector3, type Texture,
} from 'three';
import { rowRadius, shelfHeight, type TableLayout } from './arcLayout.ts';
import { glowTexture, makeCanvas, toTexture } from './textures.ts';

export type Quality = 'high' | 'low';

function clothTexture() {
  const s = 1536;
  const c = s / 2;
  const [canvas, ctx] = makeCanvas(s, s);
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, '#41275f');
  g.addColorStop(0.55, '#2c1a49');
  g.addColorStop(1, '#170e2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  // Velvet grain
  for (let i = 0; i < 26000; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,225,255,.022)' : 'rgba(0,0,0,.06)';
    ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  ctx.translate(c, c);
  ctx.strokeStyle = '#c99f55';
  const ring = (r: number, w: number) => { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); };
  ring(c * 0.965, 7); ring(c * 0.94, 2); ring(c * 0.545, 3); ring(c * 0.5, 1.5);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const long = i % 6 === 0;
    ctx.lineWidth = long ? 3 : 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * c * 0.5, Math.sin(a) * c * 0.5);
    ctx.lineTo(Math.cos(a) * c * (long ? 0.545 : 0.518), Math.sin(a) * c * (long ? 0.545 : 0.518));
    ctx.stroke();
  }
  // Twelve-point star drawn as three squares
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.22;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) { const a = (k * Math.PI) / 6 + (i * Math.PI) / 2; ctx.lineTo(Math.cos(a) * c * 0.5, Math.sin(a) * c * 0.5); }
    ctx.stroke();
  }
  return toTexture(canvas);
}

function curtainTexture() {
  const [canvas, ctx] = makeCanvas(1024, 512);
  for (let x = 0; x < 1024; x++) {
    const fold = Math.sin((x / 1024) * Math.PI * 2 * 22) * 0.5 + Math.sin((x / 1024) * Math.PI * 2 * 9 + 1) * 0.3;
    const v = 0.5 + fold * 0.5;
    ctx.fillStyle = `rgb(${18 + v * 26},${10 + v * 11},${32 + v * 34})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(8,6,18,.96)');
  g.addColorStop(0.5, 'rgba(8,6,18,.25)');
  g.addColorStop(1, 'rgba(8,6,18,.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const t = toTexture(canvas);
  t.wrapS = RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

/** Room, table, tiered stand, candles, light and dust. Owns everything it creates. */
export class Environment {
  readonly group = new Group();
  readonly tableRadius: number;
  private flames: { sprite: Sprite; light: PointLight | null; phase: number }[] = [];
  private dust: Points;
  private glow: Texture;

  constructor(scene: Scene, layout: TableLayout, quality: Quality, private still: boolean) {
    scene.background = new Color('#0a0815');
    scene.fog = new FogExp2('#0a0815', 0.022);
    this.glow = glowTexture();
    this.tableRadius = 7.5;
    this.buildRoom();
    this.buildTable();
    this.buildStand(layout);
    this.buildLights(quality);
    layout.candles.forEach(([x, z], i) => this.addCandle(x, z, 0.55 + (i % 2) * 0.32, i < 2));
    this.dust = this.buildDust(quality === 'low' ? 70 : 240);
    scene.add(this.group);
  }

  private add<T extends Mesh>(mesh: T, cast = false, receive = false) {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    this.group.add(mesh);
    return mesh;
  }

  private buildRoom() {
    const wall = this.add(new Mesh(new CylinderGeometry(19, 19, 22, 48, 1, true), new MeshBasicMaterial({ map: curtainTexture(), side: BackSide, fog: false })));
    wall.position.y = 3;
    const floor = this.add(new Mesh(new CircleGeometry(19, 40), new MeshStandardMaterial({ color: '#0d0919', roughness: 0.95 })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -5;
  }

  private buildTable() {
    const r = this.tableRadius;
    const wood = new MeshStandardMaterial({ color: '#38202a', roughness: 0.42, metalness: 0.1 });
    const gold = new MeshStandardMaterial({ color: '#c0924a', roughness: 0.34, metalness: 0.85 });
    const top = this.add(new Mesh(new CircleGeometry(r, 96), new MeshStandardMaterial({ map: clothTexture(), roughness: 0.93 })), false, true);
    top.rotation.x = -Math.PI / 2;
    const profile = [[r - 0.02, 0.0], [r + 0.16, 0.05], [r + 0.3, -0.02], [r + 0.32, -0.16], [r + 0.16, -0.3], [r + 0.2, -0.42], [r - 0.3, -0.56], [1.9, -0.8], [1.2, -1.5], [0.85, -2.7], [1.15, -3.5], [2.1, -4.3], [2.9, -4.75], [2.9, -5]];
    this.add(new Mesh(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 80), wood), false, true);
    for (const [radius, y, tube] of [[r + 0.02, 0.035, 0.035], [r + 0.2, -0.36, 0.04]] as const) {
      const ring = this.add(new Mesh(new TorusGeometry(radius, tube, 8, 120), gold));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
    }
  }

  private buildStand({ arc }: TableLayout) {
    const wood = new MeshStandardMaterial({ color: '#2a1828', roughness: 0.55, metalness: 0.08, side: DoubleSide });
    const gold = new MeshStandardMaterial({ color: '#c0924a', roughness: 0.34, metalness: 0.85 });
    const half = arc.span / 2 + 0.55 / arc.radius;
    for (let row = 0; row < arc.rows; row++) {
      const height = shelfHeight(arc, row);
      const inner = rowRadius(arc, row) - 0.2;
      const outer = row === arc.rows - 1 ? inner + 0.5 : rowRadius(arc, row + 1) - 0.19;
      const shape = new Shape();
      shape.absarc(0, 0, outer, Math.PI / 2 - half, Math.PI / 2 + half, false);
      shape.absarc(0, 0, inner, Math.PI / 2 + half, Math.PI / 2 - half, true);
      const step = this.add(new Mesh(new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 48 }), wood), false, true);
      step.rotation.x = -Math.PI / 2;
      const edge = Array.from({ length: 33 }, (_, i) => {
        const a = -half + (2 * half * i) / 32;
        return new Vector3(Math.sin(a) * inner, height, -Math.cos(a) * inner);
      });
      this.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(edge), 72, 0.016, 6), gold));
    }
  }

  private buildLights(quality: Quality) {
    this.group.add(new HemisphereLight('#a594e0', '#2a1720', 1.45));
    const key = new SpotLight('#ffe3b5', 520, 34, 0.66, 0.75, 1.8);
    key.position.set(2.6, 13, 6.5);
    key.target.position.set(0, 0, -0.9);
    if (quality === 'high') {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 5;
      key.shadow.camera.far = 24;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.012;
      key.shadow.radius = 5;
    }
    const rim = new SpotLight('#7a5cff', 160, 30, 0.8, 1, 1.8);
    rim.position.set(-8, 7, -7);
    rim.target.position.set(0, 0.5, 0);
    this.group.add(key, key.target, rim, rim.target);
  }

  private addCandle(x: number, z: number, height: number, lit: boolean) {
    const wax = this.add(new Mesh(new CylinderGeometry(0.13, 0.145, height, 20), new MeshStandardMaterial({ color: '#efe0c0', roughness: 0.6, emissive: '#7a3d12', emissiveIntensity: 0.25 })), true, true);
    wax.position.set(x, height / 2 + 0.05, z);
    const dish = this.add(new Mesh(new CylinderGeometry(0.28, 0.2, 0.06, 24), new MeshStandardMaterial({ color: '#c0924a', roughness: 0.35, metalness: 0.85 })), true, true);
    dish.position.set(x, 0.03, z);
    const sprite = new Sprite(new SpriteMaterial({ map: this.glow, color: '#ffc877', blending: AdditiveBlending, depthWrite: false, transparent: true }));
    sprite.position.set(x, height + 0.2, z);
    sprite.scale.set(0.42, 0.72, 1);
    this.group.add(sprite);
    let light: PointLight | null = null;
    if (lit) {
      light = new PointLight('#ffab57', 9, 7, 1.9);
      light.position.set(x, height + 0.4, z);
      this.group.add(light);
    }
    this.flames.push({ sprite, light, phase: x * 3 + z });
  }

  private buildDust(count: number) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 17;
      positions[i * 3 + 1] = Math.random() * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    const dust = new Points(geometry, new PointsMaterial({ map: this.glow, color: '#e8c88e', size: 0.075, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending }));
    this.group.add(dust);
    return dust;
  }

  update(time: number, dt: number) {
    if (this.still) return;
    for (const f of this.flames) {
      const flicker = 0.9 + Math.sin(time * 9 + f.phase) * 0.05 + Math.sin(time * 23 + f.phase * 2) * 0.05;
      f.sprite.scale.set(0.42 * flicker, 0.72 * (2 - flicker), 1);
      if (f.light) f.light.intensity = 9 * flicker;
    }
    const attr = this.dust.geometry.getAttribute('position') as BufferAttribute;
    const p = attr.array as Float32Array;
    for (let i = 0; i < p.length; i += 3) {
      p[i]! += Math.sin(time * 0.3 + i) * dt * 0.05;
      p[i + 1]! += dt * (0.05 + (i % 7) * 0.012);
      if (p[i + 1]! > 7) p[i + 1] = 0;
    }
    attr.needsUpdate = true;
  }
}
