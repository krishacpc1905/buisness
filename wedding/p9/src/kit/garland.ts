import { Color, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Matrix4, Quaternion, Vector3, type Group, type Texture } from 'three';
import { random } from './math.ts';
import { flowerMaterial } from './murti.ts';

const KINDS = { marigold: ['#ff8a12', '#f7700c', '#ff9d0a'], yellow: ['#ffb70f', '#ffc62e', '#ffae08'], rose: ['#c3161d', '#d8261f'], jasmine: ['#fff6e4', '#fdf0d6'], leaf: ['#4e8a2c', '#3f7a28'] } as const;
export type Flower = keyof typeof KINDS;

/** Strings of flower heads: swags between two points and strings that hang straight, all in one draw. */
export class Garlands {
  #spots: { at: Vector3; size: number; kind: Flower }[] = [];
  #detail: number;
  constructor(detail = 0) { this.#detail = detail; }

  head(at: Vector3, size: number, kind: Flower) { this.#spots.push({ at, size, kind }); return this; }

  /** Hangs between two points, `sag` metres deep in the middle. */
  swag(a: Vector3, b: Vector3, sag: number, size: number, kinds: Flower[] = ['marigold'], run = 6) {
    const long = Math.hypot(a.distanceTo(b), sag * 1.9), n = Math.max(2, Math.round(long / (size * 1.55)));
    for (let i = 0; i <= n; i++) { const t = i / n; this.head(a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t)), size, kinds[Math.floor(i / run) % kinds.length]); }
    return this;
  }

  /** Hangs straight down, with a larger flower at its end. */
  drop(top: Vector3, long: number, size: number, kinds: Flower[] = ['marigold'], run = 5) {
    const n = Math.max(1, Math.round(long / (size * 1.55)));
    for (let i = 0; i <= n; i++) this.head(top.clone().setY(top.y - (i / n) * long), i === n ? size * 1.45 : size, i === n ? 'rose' : kinds[Math.floor(i / run) % kinds.length]);
    return this;
  }

  /** `room` is the light the flowers stand in, when they hang indoors. */
  finish(group: Group, room?: Texture) {
    const material = room ? (flowerMaterial.clone() as MeshStandardMaterial) : flowerMaterial.clone();
    material.onBeforeCompile = flowerMaterial.onBeforeCompile;
    if (room) { material.envMap = room; material.envMapIntensity = 0.95; } else material.envMap = null;
    const mesh = new InstancedMesh(new IcosahedronGeometry(1, this.#detail), material, this.#spots.length), r = random(23), m = new Matrix4(), turn = new Quaternion(), tint = new Color();
    this.#spots.forEach(({ at, size, kind }, i) => {
      const s = size * (0.9 + r() * 0.22), set = KINDS[kind];
      mesh.setMatrixAt(i, m.compose(at, turn.set(r() - 0.5, r() - 0.5, r() - 0.5, r()).normalize(), new Vector3(s, s * 0.82, s)));
      mesh.setColorAt(i, tint.set(set[Math.floor(r() * set.length)]));
    });
    mesh.computeBoundingSphere();
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
}
