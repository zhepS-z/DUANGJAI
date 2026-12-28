import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, PointLight, Points, PointsMaterial, Sprite, SpriteMaterial, type Texture, type Vector3 } from 'three';
import { easeOut, linear, type Animator } from './animator.ts';

const COUNT = 42;

class Burst {
  readonly group = new Group();
  private sprite: Sprite;
  private points: Points;
  private velocity = new Float32Array(COUNT * 3);

  constructor(glow: Texture) {
    this.sprite = new Sprite(new SpriteMaterial({ map: glow, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.points = new Points(geometry, new PointsMaterial({ map: glow, color: '#ffdf9e', size: 0.13, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    this.points.frustumCulled = false;
    this.group.add(this.sprite, this.points);
    this.group.visible = false;
  }

  play(at: Vector3, animator: Animator) {
    this.group.position.copy(at);
    this.group.visible = true;
    for (let i = 0; i < COUNT; i++) {
      const a = (i / COUNT) * Math.PI * 2;
      const r = 0.5 + Math.random() * 1.1;
      this.velocity.set([Math.cos(a) * r, 0.4 + Math.random() * 1.3, Math.sin(a) * r], i * 3);
    }
    const attr = this.points.geometry.getAttribute('position') as BufferAttribute;
    const glow = this.sprite.material as SpriteMaterial;
    const dots = this.points.material as PointsMaterial;
    void animator.run(this, 1.1, (t) => {
      const out = easeOut(t);
      for (let i = 0; i < COUNT; i++) attr.setXYZ(i, this.velocity[i * 3]! * out, this.velocity[i * 3 + 1]! * out - t * t * 0.7, this.velocity[i * 3 + 2]! * out);
      attr.needsUpdate = true;
      dots.opacity = 1 - t;
      glow.opacity = Math.sin(Math.min(t * 1.6, 1) * Math.PI) * 0.75;
      this.sprite.scale.setScalar(1.2 + out * 2.6);
    }, { ease: linear }).then(() => { this.group.visible = false; });
  }
}

/** Pooled light bursts. One shared light keeps the shader light count constant. */
export class Effects {
  readonly group = new Group();
  private pool: Burst[];
  private next = 0;
  private light = new PointLight('#ffd27a', 0, 5, 1.8);

  constructor(glow: Texture, private animator: Animator) {
    this.pool = [new Burst(glow), new Burst(glow), new Burst(glow)];
    this.group.add(this.light, ...this.pool.map((b) => b.group));
  }

  burst(at: Vector3) {
    this.pool[this.next++ % this.pool.length]!.play(at, this.animator);
    this.light.position.copy(at).y += 0.9;
    void this.animator.run(this.light, 0.9, (t) => { this.light.intensity = Math.sin(t * Math.PI) * 14; }, { ease: easeOut });
  }
}
