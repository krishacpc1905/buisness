import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, type MeshStandardMaterial } from 'three';
import { finialShape, turned } from './masonry.ts';
import type { Kit } from './materials.ts';
import { ease, mix } from './math.ts';

const RIBS = 12;
const AROUND = RIBS * 4;
const RINGS = 10;
const TASSEL = turned([[0.006, 0], [0.013, -0.012], [0.008, -0.024], [0.015, -0.04], [0.017, -0.13], [0.001, -0.135]], 7, true);

/** A muthukuda, the silk umbrella that is raised over temple elephants. It opens, sags between its ribs, and spins. */
export class Umbrella {
  readonly group = new Group();
  readonly top = new Group();
  readonly silk: MeshStandardMaterial;
  #parts: { geometry: BufferGeometry; rows: number[][] }[] = [];
  #tassels: InstancedMesh;
  #drawn = -1;
  #radius: number;
  #height: number;
  open = 0;
  speed = 0;

  constructor(kit: Kit, color: string, radius: number, pole: number) {
    this.#radius = radius;
    this.#height = radius * 0.62;
    this.silk = kit.silk(color);
    this.silk.emissive = new Color(color);
    const gold = kit.silk('#dda640');
    gold.metalness = 0.55;
    gold.roughness = 0.85;
    const trim = gold.clone();
    trim.onBeforeCompile = gold.onBeforeCompile;
    trim.customProgramCacheKey = gold.customProgramCacheKey;
    // Rows of points from the top down: [distance along the rib, how far the hem hangs].
    const rows = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => [(from + i) / RINGS, 0]);
    this.#add(rows(0, 5), this.silk);
    this.#add(rows(5, 6), gold);
    this.#add(rows(6, 9), this.silk);
    this.#add(rows(9, 10), gold);
    this.#add([[1, 0], [1, 0.5], [1, 1]], trim);
    this.#tassels = new InstancedMesh(TASSEL, kit.polished, AROUND / 2);
    this.#tassels.frustumCulled = false;
    this.top.add(this.#tassels);
    const crown = new Mesh(finialShape, kit.polished);
    crown.scale.setScalar(radius * 0.32);
    crown.position.y = this.#height - 0.02;
    this.top.add(crown);
    this.top.position.y = pole;
    const stick = new Mesh(new CylinderGeometry(0.022, 0.03, pole + this.#height, 10).translate(0, (pole + this.#height) / 2, 0), kit.polished);
    stick.castShadow = true;
    this.group.add(this.top, stick);
    this.#shape();
  }

  #add(rows: number[][], material: MeshStandardMaterial) {
    const geometry = new BufferGeometry();
    const count = rows.length * (AROUND + 1);
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    const uv = new Float32Array(count * 2);
    const index: number[] = [];
    rows.forEach(([along, hem], j) => {
      for (let i = 0; i <= AROUND; i++) {
        uv.set([(i / AROUND) * this.#radius * 6.28 * Math.max(0.3, along), (along + hem * 0.15) * this.#radius * 1.3], (j * (AROUND + 1) + i) * 2);
        if (i < AROUND && j < rows.length - 1) {
          const n = j * (AROUND + 1) + i;
          index.push(n, n + AROUND + 1, n + 1, n + 1, n + AROUND + 1, n + AROUND + 2);
        }
      }
    });
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.top.add(mesh);
    this.#parts.push({ geometry, rows });
  }

  #point(along: number, hem: number, a: number, open: number): [number, number, number] {
    const fold = Math.abs(Math.sin((a * RIBS) / 2));
    const arc = along * 1.42;
    const wide = (this.#radius * Math.sin(arc)) / Math.sin(1.42) * (1 - 0.05 * fold * along);
    const high = (this.#height * (Math.cos(arc) - Math.cos(1.42))) / (1 - Math.cos(1.42)) - 0.05 * this.#radius * fold * along ** 2;
    const shut = 0.035 + 0.1 * Math.sin(along * 2.6) * (0.55 + 0.45 * Math.cos(a * RIBS)) * this.#radius;
    const down = this.#height - along * this.#radius * 1.2;
    const r = mix(shut, wide, open);
    const drop = hem * this.#radius * 0.15 * (1 - 0.35 * fold);
    return [Math.cos(a) * r * (1 + hem * 0.012), mix(down, high, open) - drop, Math.sin(a) * r * (1 + hem * 0.012)];
  }

  #shape() {
    const open = this.open * this.open * (3 - 2 * this.open);
    for (const { geometry, rows } of this.#parts) {
      const position = geometry.getAttribute('position');
      rows.forEach(([along, hem], j) => {
        for (let i = 0; i <= AROUND; i++) position.setXYZ(j * (AROUND + 1) + i, ...this.#point(along, hem, (i / AROUND) * Math.PI * 2, open));
      });
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      // The first and last points are the same place, so they share a normal.
      const normal = geometry.getAttribute('normal');
      for (let j = 0; j < rows.length; j++) {
        const [a, b] = [j * (AROUND + 1), j * (AROUND + 1) + AROUND];
        const [x, y, z] = [normal.getX(a) + normal.getX(b), normal.getY(a) + normal.getY(b), normal.getZ(a) + normal.getZ(b)];
        const long = Math.hypot(x, y, z) || 1;
        for (const k of [a, b]) normal.setXYZ(k, x / long, y / long, z / long);
      }
    }
    const m = new Matrix4();
    for (let i = 0; i < AROUND / 2; i++) this.#tassels.setMatrixAt(i, m.identity().setPosition(...this.#point(1, 1, (i / (AROUND / 2)) * Math.PI * 2, open)));
    this.#tassels.instanceMatrix.needsUpdate = true;
    this.#drawn = this.open;
  }

  /** `sun` is how much light shines through the silk. */
  step(to: number, sun: number, dt: number) {
    this.open = ease(this.open, to, 2.1, dt);
    if (Math.abs(this.open - to) < 0.002) this.open = to;
    if (Math.abs(this.open - this.#drawn) > 0.004 || (this.open === to && this.#drawn !== to)) this.#shape();
    this.top.rotation.y += this.speed * dt;
    this.speed *= Math.exp(-dt * 0.9);
    this.silk.emissiveIntensity = sun;
  }
}
