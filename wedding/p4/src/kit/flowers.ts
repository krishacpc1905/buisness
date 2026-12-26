import { Color, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Euler, Vector3, type Group } from 'three';
import { random } from './math.ts';

const marigoldShape = (() => {
  const shape = new IcosahedronGeometry(1, 1);
  const position = shape.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const ruffle = 1 + 0.2 * Math.sin(v.x * 9 + v.y * 5) * Math.cos(v.z * 9 - v.y * 4);
    position.setXYZ(i, v.x * ruffle, v.y * 0.72 * ruffle, v.z * ruffle);
  }
  // Rounded, not faceted: the petals themselves are drawn in the material.
  const normal = shape.getAttribute('normal');
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  return shape;
})();
const marigoldMaterial = new MeshStandardMaterial({ roughness: 0.8, emissive: '#ff3c00', emissiveIntensity: 0.1 });
marigoldMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead = position;');
  // Rings of small petals, dark between them.
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHead;').replace('#include <color_fragment>', `#include <color_fragment>
    vec3 head = normalize(vHead);
    float ring = acos(clamp(head.y, -1.0, 1.0)) * 3.6;
    float petal = abs(sin(atan(head.x, head.z) * 6.0 + floor(ring) * 1.9));
    diffuseColor.rgb *= mix(0.5, 1.2, petal * smoothstep(0.0, 0.55, fract(ring)));`);
};
export const MARIGOLD = ['#ff7a10', '#f7520c', '#e2300c', '#ff9d0a'];

/** Collects marigold heads and draws them all at once. */
export class Marigolds {
  #matrices: Matrix4[] = [];
  #colors: Color[] = [];
  #r = random(11);

  add(x: number, y: number, z: number, size: number, color?: string) {
    const turn = new Quaternion().setFromEuler(new Euler(this.#r() * 3, this.#r() * 3, this.#r() * 3));
    this.#matrices.push(new Matrix4().compose(new Vector3(x, y, z), turn, new Vector3(size, size, size)));
    this.#colors.push(new Color(color ?? MARIGOLD[Math.floor(this.#r() * MARIGOLD.length)]).multiplyScalar(0.8 + this.#r() * 0.35));
    return this.#matrices.length - 1;
  }

  /** A string of flowers hanging between two points. */
  garland(a: Vector3, b: Vector3, sag: number, size: number, color?: string) {
    const length = a.distanceTo(b) + (sag * sag * 2.6) / Math.max(0.5, a.distanceTo(b));
    const n = Math.max(2, Math.round(length / (size * 1.5)));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      this.add(p.x, p.y - sag * 4 * t * (1 - t), p.z, size, color);
    }
  }

  finish(group: Group) {
    const mesh = new InstancedMesh(marigoldShape, marigoldMaterial, this.#matrices.length);
    this.#matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    this.#colors.forEach((c, i) => mesh.setColorAt(i, c));
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  }
}
