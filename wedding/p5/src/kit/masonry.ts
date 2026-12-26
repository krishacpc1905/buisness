import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Matrix3, Matrix4, Mesh, Quaternion,
  Shape, SplineCurve, Vector2, Vector3, type Group, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const UP = new Vector3(0, 1, 0);
type Point = [x: number, y: number, z: number];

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

  put(material: Material, geometry: BufferGeometry, matrix: Matrix4) {
    const part = new BufferGeometry();
    part.setAttribute('position', geometry.getAttribute('position').clone());
    part.setAttribute('normal', geometry.getAttribute('normal').clone());
    const index = geometry.getIndex();
    part.setIndex(index ? index.clone() : Array.from({ length: part.getAttribute('position').count }, (_, i) => i));
    if (geometry.userData.mapped) {
      // Turned pieces bring their own coordinates, in metres before scaling.
      const uv = geometry.getAttribute('uv').clone() as BufferAttribute;
      const size = new Vector3().setFromMatrixScale(matrix);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size.x, uv.getY(i) * size.y);
      part.setAttribute('uv', uv);
    } else {
      // Boxes are mapped before they are turned, so the grain always runs along a beam.
      projectTexture(part, matrix);
    }
    part.applyMatrix4(matrix.clone().premultiply(this.#place));
    const list = this.#parts.get(material);
    if (list) list.push(part);
    else this.#parts.set(material, [part]);
  }

  add(material: Material, geometry: BufferGeometry, x = 0, y = 0, z = 0, turn = 0, scale: number | Point = 1) {
    const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale);
    this.put(material, geometry, new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, turn), size));
  }

  /** A box given by its centre on the floor plan and the height of its base. */
  box(material: Material, width: number, height: number, depth: number, x: number, base: number, z: number, turn = 0) {
    this.add(material, new BoxGeometry(width, height, depth), x, base + height / 2, z, turn);
  }

  /** A squared timber from one point to another. */
  beam(material: Material, a: Point, b: Point, width: number, height = width) {
    const from = new Vector3(...a), along = new Vector3(...b).sub(from), length = along.length();
    along.normalize();
    const side = Math.abs(along.y) > 0.99 ? new Vector3(1, 0, 0) : new Vector3().crossVectors(UP, along).normalize();
    const matrix = new Matrix4().makeBasis(side, along, new Vector3().crossVectors(side, along)).setPosition(from.addScaledVector(along, length / 2));
    this.put(material, new BoxGeometry(width, length, height), matrix);
  }

  rod(material: Material, a: Point, b: Point, radius: number, sides = 8, thin = radius) {
    const from = new Vector3(...a), along = new Vector3(...b).sub(from), length = along.length();
    const matrix = new Matrix4().compose(from.addScaledVector(along, 0.5), new Quaternion().setFromUnitVectors(UP, along.clone().normalize()), new Vector3(1, 1, 1));
    const pole = new CylinderGeometry(thin, radius, length, sides, 1);
    const uv = pole.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * radius * 6.28, uv.getY(i) * length);
    pole.userData.mapped = true;
    this.put(material, pole, matrix);
  }

  /** A flat panel with its corners given in order: along the eave from left to right as seen from outside, then back along the top. */
  slope(material: Material, corners: Point[]) {
    const p = corners.map((c) => new Vector3(...c));
    const along = p[1].clone().sub(p[0]).normalize();
    const out = new Vector3().crossVectors(along, p.at(-1)!.clone().sub(p[0])).normalize();
    const up = new Vector3().crossVectors(out, along);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(p.flatMap((v) => v.toArray())), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(p.flatMap(() => out.toArray())), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(p.flatMap((v) => [v.clone().sub(p[0]).dot(along), v.clone().sub(p[0]).dot(up)])), 2));
    geometry.setIndex(p.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
    geometry.userData.mapped = true;
    this.put(material, geometry, new Matrix4());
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
        const mesh = new Mesh(mergeGeometries(block), material);
        mesh.castShadow = shadow;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    this.#parts.clear();
  }
}

/** Texture coordinates in metres from the side each face looks to, so stone has one scale everywhere. */
function projectTexture(geometry: BufferGeometry, matrix: Matrix4) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const size = new Vector3().setFromMatrixScale(matrix);
  const spot = new Vector3().setFromMatrixPosition(matrix);
  const turned = new Matrix3().setFromMatrix4(matrix);
  // An upright piece keeps the courses of its neighbours; a leaning one is mapped by itself.
  const upright = Math.abs(turned.elements[4]) > size.y * 0.99;
  const [ox, oy, oz] = upright ? [spot.x, spot.y, spot.z] : [spot.x + spot.z, 0, spot.z];
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i));
    const x = position.getX(i) * size.x + ox, y = position.getY(i) * size.y + oy, z = position.getZ(i) * size.z + oz;
    const flat = ny > nx && ny > nz;
    uv[i * 2] = nx > nz && !flat ? z : x;
    uv[i * 2 + 1] = flat ? z : y;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
}

export interface Opening { x: number; width: number; height: number; /** Height of the sill. 0 is a doorway. */ sill?: number }

/** A wall standing on y = 0, centred on x = 0, its face at z = 0 and its thickness behind it. */
export function wallWithOpenings(width: number, height: number, depth: number, openings: Opening[]) {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  for (const { x, width: w, height: h, sill = 0 } of [...openings].sort((a, b) => a.x - b.x)) {
    if (sill) {
      const hole = new Shape();
      hole.moveTo(x - w / 2, sill).lineTo(x - w / 2, sill + h).lineTo(x + w / 2, sill + h).lineTo(x + w / 2, sill).closePath();
      shape.holes.push(hole);
    } else shape.lineTo(x - w / 2, 0).lineTo(x - w / 2, h).lineTo(x + w / 2, h).lineTo(x + w / 2, 0);
  }
  shape.lineTo(width / 2, 0).lineTo(width / 2, height).lineTo(-width / 2, height).closePath();
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth);
}

/** A turned shape from [radius, height] pairs, smoothed unless `sharp`. */
export function turned(profile: [radius: number, height: number][], sides = 20, sharp = false, detail = 3) {
  const points = profile.map(([r, y]) => new Vector2(r, y));
  const geometry = new LatheGeometry(sharp ? points : new SplineCurve(points).getPoints(Math.round(profile.length * detail)), sides);
  const round = Math.max(...profile.map(([r]) => r)) * Math.PI * 2;
  const uv = geometry.getAttribute('uv');
  const position = geometry.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * round, position.getY(i));
  geometry.userData.mapped = true;
  return geometry;
}

/** A turned teak pillar, 1 metre tall and about 0.2 wide: scale it to fit. */
export const pillarShape = turned([[0.17, 0], [0.17, 0.05], [0.12, 0.07], [0.15, 0.11], [0.11, 0.15], [0.125, 0.22], [0.115, 0.5], [0.105, 0.72], [0.13, 0.75], [0.1, 0.78], [0.14, 0.83], [0.1, 0.87], [0.15, 0.93], [0.19, 0.97], [0.19, 1]], 14, false, 2.2);
/** A brass pot finial. */
export const finialShape = turned([[0.1, 0], [0.16, 0.03], [0.06, 0.08], [0.17, 0.2], [0.19, 0.28], [0.12, 0.38], [0.05, 0.42], [0.1, 0.48], [0.04, 0.54], [0.02, 0.72], [0.001, 0.86]], 14, false, 2);
/** A small brass oil lamp with a dish and a foot. */
export const lampShape = turned([[0.001, 0], [0.5, 0], [0.55, 0.1], [0.2, 0.2], [0.14, 0.5], [0.2, 0.72], [0.7, 0.86], [0.92, 1.1], [0.86, 1.1], [0.6, 0.94], [0.001, 0.9]], 14, false, 1.6);
/** The tall temple lamp, a nilavilakku: 1 metre high, its dish at 0.74. */
export const tallLampShape = turned([[0.001, 0], [0.2, 0], [0.21, 0.025], [0.15, 0.06], [0.06, 0.1], [0.035, 0.14], [0.06, 0.18], [0.03, 0.23], [0.03, 0.42], [0.06, 0.46], [0.03, 0.5], [0.03, 0.66], [0.07, 0.7], [0.19, 0.73], [0.215, 0.765], [0.2, 0.765], [0.16, 0.745], [0.045, 0.75], [0.03, 0.8], [0.055, 0.84], [0.025, 0.88], [0.04, 0.92], [0.001, 1]], 24, false, 3);
