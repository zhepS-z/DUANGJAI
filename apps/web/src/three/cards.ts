import { ExtrudeGeometry, Mesh, MeshStandardMaterial, Quaternion, Shape, ShapeGeometry, Vector3, type BufferGeometry, type Texture } from 'three';
import { CARD } from './arcLayout.ts';
import { ATLAS } from './textures.ts';

const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const HALF_TURN = new Quaternion().setFromAxisAngle(Z, Math.PI);
const scratch = new Quaternion();

function outline() {
  const { width: w, height: h } = CARD;
  const r = 0.045;
  const s = new Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** Maps card-space x/y to a UV rectangle. */
function planarUv(geometry: BufferGeometry, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
  const pos = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, u0 + (pos.getX(i) / CARD.width + 0.5) * (u1 - u0), v0 + (pos.getY(i) / CARD.height + 0.5) * (v1 - v0));
  return geometry;
}

/** Geometry shared by every card. */
export class CardGeometry {
  readonly body = planarUv(new ExtrudeGeometry(outline(), { depth: CARD.depth, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -CARD.depth / 2));
  readonly face = planarUv(new ShapeGeometry(outline(), 4).translate(0, 0, CARD.depth / 2 + 0.0012));
  atlasFace(index: number) {
    const col = index % ATLAS.columns;
    const row = Math.floor(index / ATLAS.columns);
    return planarUv(this.face.clone(), col / ATLAS.columns, 1 - (row + 1) / ATLAS.rows, (col + 1) / ATLAS.columns, 1 - row / ATLAS.rows);
  }
  dispose() { this.body.dispose(); this.face.dispose(); }
}

export interface Pose { position: Vector3; base: Quaternion; flip: number; scale: number }
export const FACE_DOWN = Math.PI;
export const FACE_UP = 0;

/**
 * One physical card. Its rotation is kept as three parts (resting orientation, upside-down
 * half turn, flip about the long axis) so a flip always turns the way a hand would.
 */
export class CardObject {
  readonly body: Mesh;
  readonly face: Mesh;
  readonly pose: Pose = { position: new Vector3(), base: new Quaternion(), flip: FACE_DOWN, scale: 1 };
  home!: Pose;
  reversed = false;
  /** Index into the face list. Changes when the deck is shuffled, while the object stays put. */
  faceIndex: number;
  slot: number | null = null;
  private ownMaterial: MeshStandardMaterial | null = null;
  private ownGeometry: BufferGeometry | null = null;

  constructor(readonly index: number, geometry: CardGeometry, material: MeshStandardMaterial) {
    this.faceIndex = index;
    this.body = new Mesh(geometry.body, material);
    this.body.castShadow = this.body.receiveShadow = true;
    this.body.userData.card = index;
    this.face = new Mesh(geometry.face);
    this.face.visible = false;
    this.face.receiveShadow = true;
    this.body.add(this.face);
  }

  apply() {
    const { position, base, flip, scale } = this.pose;
    this.body.position.copy(position);
    this.body.quaternion.copy(base);
    if (this.reversed) this.body.quaternion.multiply(HALF_TURN);
    this.body.quaternion.multiply(scratch.setFromAxisAngle(Y, flip));
    this.body.scale.setScalar(scale);
    // Hidden fronts are skipped entirely, which halves the draw calls of a face-down deck
    this.face.visible = this.ready && Math.abs(flip) < FACE_DOWN - 0.01;
  }

  private get ready() { return this.ownMaterial !== null || this.ownGeometry !== null; }

  showAtlas(geometry: CardGeometry, material: MeshStandardMaterial) {
    this.clearFace();
    this.ownGeometry = geometry.atlasFace(this.faceIndex);
    this.face.geometry = this.ownGeometry;
    this.face.material = material;
  }

  showTexture(geometry: CardGeometry, texture: Texture, glow = 0.12) {
    this.clearFace();
    this.ownMaterial = new MeshStandardMaterial({ map: texture, roughness: 0.52, metalness: 0.08, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: glow });
    this.face.geometry = geometry.face;
    this.face.material = this.ownMaterial;
  }

  clearFace() {
    this.ownMaterial?.map?.dispose();
    this.ownMaterial?.dispose();
    this.ownGeometry?.dispose();
    this.ownMaterial = null;
    this.ownGeometry = null;
    this.face.visible = false;
  }
}

export const clonePose = (p: Pose): Pose => ({ position: p.position.clone(), base: p.base.clone(), flip: p.flip, scale: p.scale });
