import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Shape,
  SplineCurve,
  Vector2,
  Vector3,
  type Group,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const UP = new Vector3(0, 1, 0);

/** Collects pieces of a building and merges them into one mesh for each material. */
export class Masonry {
  #parts = new Map<Material, BufferGeometry[]>();
  #place = new Matrix4();

  /** Everything added inside `build` is placed relative to this point and turn. */
  at(x: number, y: number, z: number, turn: number, build: () => void) {
    const outer = this.#place;
    this.#place = outer.clone().multiply(
      new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, turn), new Vector3(1, 1, 1)),
    );
    build();
    this.#place = outer;
  }

  add(material: Material, geometry: BufferGeometry, x = 0, y = 0, z = 0, turn = 0, scale: number | [number, number, number] = 1) {
    const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale);
    const matrix = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, turn), size);
    const part = new BufferGeometry();
    part.setAttribute('position', geometry.getAttribute('position').clone());
    part.setAttribute('normal', geometry.getAttribute('normal').clone());
    const index = geometry.getIndex();
    part.setIndex(index ? index.clone() : Array.from({ length: part.getAttribute('position').count }, (_, i) => i));
    part.applyMatrix4(matrix.premultiply(this.#place));
    const list = this.#parts.get(material);
    if (list) list.push(part);
    else this.#parts.set(material, [part]);
  }

  /** A box given by its centre on the floor plan and the height of its base. */
  box(material: Material, width: number, height: number, depth: number, x: number, base: number, z: number, turn = 0) {
    this.add(material, new BoxGeometry(width, height, depth), x, base + height / 2, z, turn);
  }

  /** With `cell`, pieces are merged by neighbourhood, so what is off screen is not drawn. */
  finish(group: Group, shadow = true, cell = Infinity) {
    for (const [material, parts] of this.#parts) {
      const blocks = new Map<string, BufferGeometry[]>();
      for (const part of parts) {
        part.computeBoundingBox();
        const { min, max } = part.boundingBox!;
        const key = cell === Infinity ? '' : `${Math.round((min.x + max.x) / 2 / cell)},${Math.round((min.z + max.z) / 2 / cell)}`;
        const block = blocks.get(key);
        if (block) block.push(part);
        else blocks.set(key, [part]);
      }
      for (const block of blocks.values()) {
        const geometry = mergeGeometries(block);
        projectTexture(geometry);
        const mesh = new Mesh(geometry, material);
        mesh.castShadow = shadow;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    this.#parts.clear();
  }
}

/** Texture coordinates in metres from the side each face looks to, so stone has one scale everywhere. */
function projectTexture(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    const flat = ny > nx && ny > nz;
    uv[i * 2] = nx > nz && !flat ? position.getZ(i) : position.getX(i);
    uv[i * 2 + 1] = flat ? position.getZ(i) : position.getY(i);
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

export interface Opening {
  x: number;
  width: number;
  height: number;
  /** Height where the arch begins to curve. Leave out for a square opening. */
  spring?: number;
  /** Height of the sill. 0 is a doorway. */
  sill?: number;
}

/** The outline of a cusped Mughal arch from its left spring to its right, one scallop for each lobe. */
export function archPoints(width: number, height: number, spring: number, lobes = 7, x = 0, y = 0) {
  const rise = height - spring;
  const node = (i: number) => {
    const angle = (Math.PI * i) / lobes;
    return new Vector2(
      (-Math.cos(angle) * width) / 2,
      spring + rise * (0.8 * Math.sin(angle) + 0.14 * (1 - Math.abs(Math.cos(angle)))),
    );
  };
  const points: Vector2[] = [];
  for (let i = 0; i < lobes; i++) {
    const a = node(i);
    const b = node(i + 1);
    const crown = i === (lobes - 1) / 2;
    const steps = 5;
    for (let k = 0; k < steps; k++) {
      const s = k / steps;
      const bulge = (crown ? 0.3 * (1 - Math.abs(2 * s - 1)) ** 0.8 : 0.2 * Math.sin(Math.PI * s)) * a.distanceTo(b);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      points.push(new Vector2(x + a.x + dx * s - (dy / length) * bulge, y + a.y + dy * s + (dx / length) * bulge));
    }
  }
  points.push(node(lobes).add(new Vector2(x, y)));
  return points;
}

const outline = (o: Opening) => {
  const sill = o.sill ?? 0;
  const half = o.width / 2;
  if (o.spring === undefined) return [new Vector2(o.x - half, sill + o.height), new Vector2(o.x + half, sill + o.height)];
  return archPoints(o.width, o.height, o.spring, o.width > 3 ? 9 : 7, o.x, sill);
};

/** A wall standing on y = 0, centred on x = 0, its face at z = 0 and its thickness behind it. */
export function wallWithOpenings(width: number, height: number, depth: number, openings: Opening[]) {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  for (const o of [...openings].sort((a, b) => a.x - b.x)) {
    if (o.sill) {
      const hole = new Shape();
      hole.moveTo(o.x - o.width / 2, o.sill);
      for (const p of outline(o)) hole.lineTo(p.x, p.y);
      hole.lineTo(o.x + o.width / 2, o.sill);
      hole.closePath();
      shape.holes.push(hole);
    } else {
      shape.lineTo(o.x - o.width / 2, 0);
      for (const p of outline(o)) shape.lineTo(p.x, p.y);
      shape.lineTo(o.x + o.width / 2, 0);
    }
  }
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth);
}

/** The filled shape of an arch, for photos, panels and glass. */
export function archShape(width: number, height: number, spring: number, lobes = 7) {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  for (const p of archPoints(width, height, spring, lobes)) shape.lineTo(p.x, p.y);
  shape.lineTo(width / 2, 0);
  shape.closePath();
  return shape;
}

/** A raised band around an arched opening. */
export function archFrame(width: number, height: number, spring: number, band: number, depth: number, square = false) {
  const outer = new Shape();
  outer.moveTo(-width / 2 - band, 0);
  if (square) {
    outer.lineTo(-width / 2 - band, height + band);
    outer.lineTo(width / 2 + band, height + band);
  } else {
    for (const p of archPoints(width + band * 2, height + band, spring, 9)) outer.lineTo(p.x, p.y);
  }
  outer.lineTo(width / 2 + band, 0);
  outer.lineTo(width / 2, 0);
  for (const p of archPoints(width, height, spring, width > 3 ? 9 : 7).reverse()) outer.lineTo(p.x, p.y);
  outer.lineTo(-width / 2, 0);
  outer.closePath();
  return new ExtrudeGeometry(outer, { depth, bevelEnabled: false });
}

/** A turned shape from [radius, height] pairs, smoothed unless `sharp`. */
export function turned(profile: [radius: number, height: number][], sides = 20, sharp = false, detail = 3) {
  const points = profile.map(([r, y]) => new Vector2(r, y));
  return new LatheGeometry(sharp ? points : new SplineCurve(points).getPoints(Math.round(profile.length * detail)), sides);
}

export const domeShape = turned([[1, 0], [1.07, 0.16], [1.06, 0.4], [0.9, 0.7], [0.6, 0.95], [0.28, 1.12], [0.07, 1.26], [0.001, 1.3]], 24, false, 2);
export const finialShape = turned([[0.1, 0], [0.13, 0.03], [0.05, 0.08], [0.11, 0.16], [0.12, 0.2], [0.04, 0.27], [0.07, 0.33], [0.03, 0.39], [0.012, 0.5], [0.001, 0.62]], 8, false, 1.6);
export const columnShape = turned([[0.2, 0], [0.2, 0.06], [0.15, 0.09], [0.17, 0.16], [0.13, 0.22], [0.125, 0.5], [0.105, 0.78], [0.12, 0.82], [0.105, 0.85], [0.16, 0.94], [0.2, 0.97], [0.2, 1]], 10, false, 1.7);
export const balusterShape = turned([[0.3, 0], [0.3, 0.06], [0.14, 0.12], [0.24, 0.3], [0.26, 0.4], [0.1, 0.72], [0.14, 0.8], [0.1, 0.86], [0.28, 0.94], [0.28, 1]], 6, false, 1.2);
