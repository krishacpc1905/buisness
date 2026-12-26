import { BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type Group } from 'three';
import { random } from './math.ts';
import { surface } from './surface.ts';

const head = (detail: number) => {
  const shape = new IcosahedronGeometry(1, detail);
  const position = shape.getAttribute('position'), normal = shape.getAttribute('normal');
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    // Rounded, not faceted: the petals themselves are drawn in the material.
    normal.setXYZ(i, v.x, v.y, v.z);
    position.setY(i, v.y * 0.74);
  }
  return shape;
};
const material = new MeshStandardMaterial({ roughness: 0.78 });
material.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead = position;');
  // Rings of small petals, dark between them.
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHead;').replace('#include <color_fragment>', `#include <color_fragment>
    vec3 head = normalize(vHead);
    float ring = acos(clamp(head.y, -1.0, 1.0)) * 3.6;
    float petal = abs(sin(atan(head.x, head.z) * 6.0 + floor(ring) * 1.9));
    diffuseColor.rgb *= mix(0.48, 1.18, petal * smoothstep(0.0, 0.55, fract(ring)));`);
};
export const ORANGE = ['#ff8a12', '#f7620c', '#ff9d0a', '#ee4a0c'];
export const JASMINE = ['#fbf6e6', '#f4eeda', '#fffaf0'];
export const RED = ['#c3161d', '#d8261f', '#a90f1a'];

/** Flower heads for garlands, all drawn at once. */
export class Blooms {
  #matrices: Matrix4[] = [];
  #colors: Color[] = [];
  #r = random(11);

  add(x: number, y: number, z: number, size: number, colors: string[]) {
    const turn = new Quaternion().setFromEuler(new Euler(this.#r() * 3, this.#r() * 3, this.#r() * 3));
    this.#matrices.push(new Matrix4().compose(new Vector3(x, y, z), turn, new Vector3(size, size, size)));
    this.#colors.push(new Color(colors[Math.floor(this.#r() * colors.length)]).multiplyScalar(0.82 + this.#r() * 0.3));
  }

  /** A string of flowers hanging between two points. */
  garland(a: Vector3, b: Vector3, sag: number, size: number, colors: string[]) {
    const span = a.distanceTo(b);
    const n = Math.max(2, Math.round((span + (sag * sag * 2.6) / Math.max(0.5, span)) / (size * 1.6)));
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = a.clone().lerp(b, t);
      this.add(p.x, p.y - sag * 4 * t * (1 - t), p.z, size, colors);
    }
  }

  /** A string that hangs straight down, ending in one bigger flower. */
  strand(x: number, y: number, z: number, length: number, size: number, colors: string[], end: string[] = RED) {
    const n = Math.round(length / (size * 1.7));
    for (let i = 0; i < n; i++) this.add(x, y - i * size * 1.7, z, size, colors);
    this.add(x, y - n * size * 1.7 - size * 0.6, z, size * 1.6, end);
  }

  finish(group: Group, detail = 0) {
    const mesh = new InstancedMesh(head(detail), material, this.#matrices.length);
    this.#matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    this.#colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  }
}

/** Kuruthola: strips of tender coconut leaf, cut and hung in a fringe that turns in the wind. */
export function leafFringe(group: Group, from: Vector3, to: Vector3, length: number, gap = 0.085) {
  const points: number[] = [];
  const STEPS = 7;
  for (let i = 0; i < STEPS; i++) {
    const at = (t: number) => [Math.sin(t * 5) * 0.028, -t, Math.cos(t * 5) * 0.028] as const;
    const [a, b] = [at(i / STEPS), at((i + 1) / STEPS)];
    points.push(a[0], a[1], a[2], -a[0], a[1], -a[2], b[0], b[1], b[2], -a[0], a[1], -a[2], -b[0], b[1], -b[2], b[0], b[1], b[2]);
  }
  const strip = new BufferGeometry();
  strip.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  strip.computeVertexNormals();
  const cloth = surface({ color: '#dcc65a', roughness: 0.58, soak: 0.1, age: 0.4, double: true });
  cloth.side = DoubleSide;
  const weathered = cloth.onBeforeCompile;
  cloth.onBeforeCompile = (shader, renderer) => {
    weathered.call(cloth, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hung = -position.y;
      float swing = sin(airTime * 1.4 + instanceMatrix[3].x * 1.3 + instanceMatrix[3].z) + 0.4 * sin(airTime * 3.3 + instanceMatrix[3].x * 5.0);
      transformed.x += swing * 0.05 * hung * hung * wind;
      transformed.z += swing * 0.09 * hung * hung * wind;`);
  };
  cloth.customProgramCacheKey = () => 'fringe';
  const n = Math.round(from.distanceTo(to) / gap);
  const mesh = new InstancedMesh(strip, cloth, n);
  const r = random(Math.round(from.x * 10 + from.z * 7 + 500));
  const m = new Matrix4();
  for (let i = 0; i < n; i++) {
    const p = from.clone().lerp(to, (i + 0.5) / n);
    // The lengths rise and fall in points, as they are cut for a feast.
    const long = length * (0.55 + 0.45 * Math.abs(((i / 9) % 2) - 1)) * (0.92 + r() * 0.16);
    mesh.setMatrixAt(i, m.compose(p, new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), r() * 3), new Vector3(1, long, 1)));
    mesh.setColorAt(i, new Color().setHSL(0.14 + r() * 0.025, 0.62, 0.62 + r() * 0.2));
  }
  mesh.computeBoundingSphere();
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}
