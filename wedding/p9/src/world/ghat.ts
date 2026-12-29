import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Points, ShaderMaterial, SRGBColorSpace, Vector3, type Scene,
} from 'three';
import { Carver, rect, type Point, type Ring } from '../kit/carving.ts';
import { finialShape } from '../kit/masonry.ts';
import { mix, ramp, random } from '../kit/math.ts';
import { air, stone, type Kit } from '../kit/stone.ts';
import type { Day } from './day.ts';
import { at, pennants, repeat } from './mandir.ts';
import { EDGE, GHAT, TERRACE as T, TOWERS, towerAt } from './plan.ts';

/** The terrace, seen from above. Its corner is cut off, and the ghat follows it all the way round. */
export const SHORE: Point[] = [[EDGE.side, EDGE.z], [EDGE.x - EDGE.corner, EDGE.z], [EDGE.x, EDGE.z - EDGE.corner], [EDGE.x, EDGE.back], [EDGE.side, EDGE.back]];
/** A point on the shore, `out` metres beyond the terrace edge. `along` runs from the back (0) round the corner to the far left (1). */
export function shorePoint(along: number, out: number): Point {
  const k = Math.SQRT2 - 1, c = EDGE.corner + out * k, corner = c * Math.SQRT2, x = EDGE.x + out, z = EDGE.z + out;
  const a = z - c - EDGE.back, b = x - c - EDGE.side, whole = a + corner + b;
  let s = along * whole;
  if (s < a) return [x, EDGE.back + s];
  s -= a;
  if (s < corner) return [x - s * Math.SQRT1_2, z - c + s * Math.SQRT1_2];
  s -= corner;
  return [x - c - s, z];
}
/** Height of the ghat at a distance from the terrace edge. */
export function shoreHeight(out: number) {
  const step = (from: number, to: number, top: number, low: number) => top - Math.ceil(((out - from) / (to - from)) * 12 + 1e-6) * ((top - low) / 12);
  if (out <= 0) return T;
  if (out < GHAT.upper.from) return Math.max(GHAT.upper.y, step(0, GHAT.upper.from, T, GHAT.upper.y));
  if (out < GHAT.upper.to) return GHAT.upper.y;
  if (out < GHAT.lower.from) return Math.max(GHAT.lower.y, step(GHAT.upper.to, GHAT.lower.from, GHAT.upper.y, GHAT.lower.y));
  if (out < GHAT.lower.to) return GHAT.lower.y;
  return step(GHAT.lower.to, GHAT.end - 1, GHAT.lower.y, 0);
}

/** A round-topped pavilion on four pillars, as they stand along the river. Its floor is y = 0. */
function chhatri() {
  const c = new Carver();
  c.loft(rect(-1.7, 1.7, -1.7, 1.7), [{ y: -2.2, out: 0, band: 'blocks', shade: 0.8 }, { y: -1, out: 0, band: 'niches', shade: 0.8 }, { y: 0.2, out: 0, shade: 0.9 }, { y: 0.2, out: 0.12, band: 'lotus' }, { y: 0.45, out: 0.12 }, { y: 0.45, out: -1.6 }]);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) c.turn([[0.24, 0.45], [0.24, 0.8], [0.15, 0.9], [0.14, 2.3], [0.22, 2.45], [0.27, 2.65]].map(([r, y]) => ({ r, y, out: 0 })), [x * 1.25, z * 1.25], 10);
  c.loft(rect(-1.5, 1.5, -1.5, 1.5), [{ y: 2.65, out: -0.5, shade: 0.4 }, { y: 2.65, out: 0, band: 'beads', shade: 0.6 }, { y: 2.85, out: 0, shade: 0.5 }, { y: 2.74, out: 0.7, shade: 0.8 }, { y: 2.84, out: 0.72 }, { y: 3.15, out: 0, shade: 0.8 }, { y: 3.15, out: -1.4, shade: 0.8 }]);
  c.turn([[1.36, 3.1], [1.4, 3.35], [1.34, 3.75], [1.12, 4.2], [0.78, 4.58], [0.4, 4.82], [0.2, 4.95], [0.32, 5.05], [0.32, 5.12], [0, 5.2]].map(([r, y]) => ({ r, y, out: 0 })), [0, 0], 48, { ribs: 12, deep: 0.06 });
  return c.geometries();
}

/** A stone tower that carries oil lamps on every ring. Returns the lamps of one tower as [x, y, z]. */
export const TOWER = { tall: 7.4, tiers: 8, each: 10 };
export const towerLamps = () => Array.from({ length: TOWER.tiers }, (_, k) => Array.from({ length: TOWER.each }, (_, i) => {
  const a = ((i + (k % 2) / 2) / TOWER.each) * Math.PI * 2, r = mix(0.82, 0.42, k / (TOWER.tiers - 1));
  return new Vector3(Math.sin(a) * r, 1.78 + k * 0.66, Math.cos(a) * r);
})).flat();
function tower() {
  const c = new Carver(), ring = (r: number, y: number, band?: Ring['band'], shade = 0.9) => ({ r, y, out: 0, band, shade });
  c.loft(rect(-1, 1, -1, 1), [{ y: 0, out: 0.1, band: 'lines', shade: 0.6 }, { y: 0.3, out: 0.1 }, { y: 0.3, out: 0, band: 'elephants', shade: 0.8 }, { y: 0.9, out: 0 }, { y: 0.9, out: 0.1, band: 'lotus', shade: 0.8 }, { y: 1.15, out: 0.02 }, { y: 1.15, out: -0.95 }]);
  const rings = [ring(0.62, 1.15, 'lotus', 0.7), ring(0.5, 1.45)];
  for (let k = 0; k < TOWER.tiers; k++) { const y = 1.45 + k * 0.66, r = mix(0.5, 0.2, k / (TOWER.tiers - 1)), out = r + 0.38 - k * 0.02; rings.push(ring(r, y, k % 2 ? 'net' : undefined, 0.7), ring(r, y + 0.18, undefined, 0.5), ring(out, y + 0.27, undefined, 0.8), ring(out, y + 0.33), ring(r, y + 0.36, undefined, 0.6)); }
  rings.push(ring(0.2, 6.9), ring(0.3, 6.98), ring(0.24, 7.12), ring(0, 7.2));
  c.turn(rings, [0, 0], 20);
  return c.geometries();
}

/** A spray of leaves on a clear ground, drawn once and used on every crown. */
function leafCard() {
  const canvas = document.createElement('canvas'), size = 256, r = random(17);
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  for (let i = 0; i < 88; i++) {
    const a = r() * Math.PI * 2, far = Math.sqrt(r()) * size * 0.4, long = 17 + r() * 13, light = 62 + r() * 38;
    g.save();
    g.translate(size / 2 + Math.cos(a) * far, size / 2 + Math.sin(a) * far);
    g.rotate(a + (r() - 0.5) * 1.6);
    g.fillStyle = `hsl(${74 + r() * 18} 10% ${light}%)`;
    g.beginPath(); g.moveTo(-long * 0.5, 0); g.quadraticCurveTo(0, -long * 0.46, long, 0); g.quadraticCurveTo(0, long * 0.46, -long * 0.5, 0); g.fill();
    g.strokeStyle = `rgb(0 0 0 / 0.22)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-long * 0.4, 0); g.lineTo(long * 0.8, 0); g.stroke();
    g.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Crowns of leaves on forked trunks: enough for a tree that is never closer than thirty metres. */
function tree(seed: number, wide: number, tall: number) {
  const r = random(seed), wood = new Carver(), points: number[] = [], normals: number[] = [], shade: number[] = [];
  wood.turn([[0.5, 0], [0.34, 0.5], [0.28, tall * 0.3], [0.2, tall * 0.55], [0.05, tall * 0.8]].map(([a, y]) => ({ r: a, y, out: 0, shade: 0.6 })), [0, 0], 8);
  const crowns = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + r(), far = i ? wide * (0.35 + r() * 0.3) : 0; return { c: new Vector3(Math.cos(a) * far, tall * (0.55 + r() * 0.27) + (i ? 0 : tall * 0.12), Math.sin(a) * far), r: wide * (0.36 + r() * 0.16) }; });
  const out = new Vector3(), a = new Vector3(), b = new Vector3(), spot = new Vector3();
  const uv: number[] = [];
  for (let i = 0; i < 330; i++) {
    const { c, r: size } = crowns[i % crowns.length];
    out.set(r() - 0.5, r() * 0.8 - 0.3, r() - 0.5).normalize();
    spot.copy(c).addScaledVector(out, size * (0.6 + r() * 0.4)).setY(c.y + out.y * size * 0.8);
    a.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize().addScaledVector(out, -0.5).normalize();
    b.crossVectors(a, out).normalize();
    const s = wide * (0.19 + r() * 0.08), dark = 0.42 + 0.58 * ramp(tall * 0.42, tall * 0.92, spot.y) - r() * 0.14;
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => spot.clone().addScaledVector(a, x * s).addScaledVector(b, y * s).addScaledVector(out, -0.16 * s * (x * x + y * y)));
    for (const j of [0, 1, 2, 0, 2, 3]) { points.push(...p[j].toArray()); uv.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); const n = p[j].clone().sub(c).normalize().lerp(out, 0.4).normalize(); normals.push(n.x, n.y, n.z); shade.push(dark); }
  }
  const leaves = new BufferGeometry();
  leaves.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  leaves.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  leaves.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  leaves.setAttribute('shade', new BufferAttribute(Uint8Array.from(shade, (v) => Math.min(1, v) * 255), 1, true));
  return [wood.geometries()[1], leaves] as const;
}

/** The whole site but the mandir itself: terrace, gardens, ghat, pavilions, lamp towers and trees. */
export function createGhat(kit: Kit, events: number) {
  const group = new Group(), c = new Carver();
  // The steps are the outline of the terrace, let out again and again.
  const flight = (from: number, to: number, top: number, low: number): Ring[] => Array.from({ length: 12 }, (_, i): Ring[] => {
    const y = top - (i * (top - low)) / 12, out = mix(from, to, i / 12), next = mix(from, to, (i + 1) / 12);
    return [{ y, out, shade: 0.55 }, { y, out: next - 0.03, shade: 1 }, { y: y - 0.03, out: next, shade: 1 }, { y: y - (top - low) / 12, out: next, shade: 0.55 }];
  }).flat();
  c.loft(SHORE, [
    { y: T, out: -0.6 }, ...flight(0, GHAT.upper.from, T, GHAT.upper.y), { y: GHAT.upper.y, out: GHAT.upper.to },
    ...flight(GHAT.upper.to, GHAT.lower.from, GHAT.upper.y, GHAT.lower.y), { y: GHAT.lower.y, out: GHAT.lower.to },
    ...flight(GHAT.lower.to, GHAT.end - 1, GHAT.lower.y, 0), { y: 0, out: GHAT.end }, { y: -1.6, out: GHAT.end + 0.2, shade: 0.5 },
  ].reverse(), { skip: (i) => i > 2 });
  c.finish(group, kit.ghat, kit.ghat, false);

  // Paths of stone, with lawns between them.
  const paving = new Carver(), lawn = new Carver();
  paving.slab(EDGE.side, EDGE.x, 31, EDGE.z, T); paving.slab(-22, EDGE.x, EDGE.back, 31, T);
  paving.slab(-400, -22, 26, 31, T);
  lawn.slab(-400, -22.4, -400, 25.6, T - 0.02); lawn.slab(-22.4, 400, -400, EDGE.back, T - 0.02); lawn.slab(-400, EDGE.side, 31.4, EDGE.z + GHAT.end, T - 0.02);
  const beds: Point[][] = [rect(-20, -13, -24, 24), rect(13, 20, 12, 27), rect(13, 20, -40, -14), rect(-24, -9.5, 34, 45), rect(9.5, 24, 34, 45), rect(-20, 20, -52, -33)];
  for (const bed of beds) {
    paving.loft(bed, [{ y: T, out: 0.35, shade: 0.6 }, { y: T + 0.22, out: 0.35 }, { y: T + 0.22, out: 0 }, { y: T + 0.12, out: 0, shade: 0.7 }]);
    lawn.slab(bed[0][0], bed[1][0], bed[0][1], bed[2][1], T + 0.13);
  }
  paving.finish(group, kit.paving, kit.paving, false);
  lawn.finish(group, kit.grass, kit.grass, false);
  for (const part of group.children) part.receiveShadow = true;

  // Pavilions at the corners of the upper landing, and lamp towers along the terrace.
  const golds: Matrix4[] = [], homes: [number, number, number][] = [];
  for (const [x, z] of [[-22, EDGE.z + 6.6], [22, EDGE.z + 6.6], [EDGE.x + 6.6, -30], [EDGE.x + 6.6, -56]]) homes.push([x, GHAT.upper.y + 1.6, z]);
  repeat(group, chhatri(), [kit.carved, kit.block], homes.map(([x, y, z]) => at(x, y, z)));
  for (const [x, y, z] of homes) golds.push(at(x, y + 5.16, z, 0.9));
  const towers: [number, number][] = [...Array.from({ length: events }, (_, i): [number, number] => [TOWERS.x, towerAt(i, events)]), [-7.8, 47], [7.8, 47]];
  repeat(group, tower(), [kit.carved, kit.block], towers.map(([x, z]) => at(x, T, z)));
  for (const [x, z] of towers) golds.push(at(x, T + 7.18, z, 0.55));
  repeat(group, [finialShape], [kit.gold], golds, false);

  // Flag poles line the way to the stairs.
  const poles: [number, number, number, number][] = [], shaft = new Carver();
  for (const [x, z] of [[-8.6, 43], [8.6, 43], [-26, 47], [26, 45], [32.6, -12], [32.6, -24], [32.6, -36], [32.6, -48]]) {
    shaft.turn([[0.22, 0], [0.22, 0.2], [0.07, 0.3], [0.045, 7.6], [0.09, 7.66], [0, 7.8]].map(([r, y]) => ({ r, y: T + y, out: 0 })), [x, z], 8);
    poles.push([x, T + 7.05, z, 1.9]);
  }
  shaft.finish(group, kit.gold, kit.gold);
  const flags = pennants(poles);
  group.add(flags.mesh);

  // Trees behind and beside the mandir. None stands between it and the river.
  const r = random(11), wood = stone({ color: '#6d5240', shaded: true, flood: 0.3 }), kinds = [tree(3, 5.2, 11), tree(8, 4.2, 13.5), tree(21, 6.2, 10)];
  const places: Matrix4[][] = [[], [], []];
  const plant = (x: number, z: number, y = T) => places[Math.floor(r() * 3)].push(at(x, y - 0.1, z, [0.85 + r() * 0.4, 0.8 + r() * 0.45, 0.85 + r() * 0.4], r() * 6));
  for (let i = 0; i < 46; i++) plant(-34 - r() * 90 - (i % 3) * 6, -120 + (i / 46) * 180 + r() * 8);
  for (let i = 0; i < 34; i++) plant(-60 + (i / 34) * 150 + r() * 5, -70 - r() * 60);
  for (let i = 0; i < 9; i++) plant(-27.5 - r() * 3, -40 + i * 7.4 + r() * 2);
  for (const [x, z] of [[-21, 39], [-14, 40]]) plant(x, z);
  const card = leafCard(), leaf = [0, 1, 2].map((i) => { const material = stone({ map: card, color: ['#7fa14a', '#648f4a', '#9aac50'][i], shaded: true, double: true, flood: 0.4 }); material.alphaTest = 0.42; return material; });
  kinds.forEach((shapes, i) => repeat(group, [...shapes], [wood, leaf[i]], places[i]));

  // Low hedges of marigold along the beds.
  const heads: Matrix4[] = [], tints: Color[] = [], colours = ['#ff8a12', '#ffab14', '#e8430f', '#ffc21f'].map((v) => new Color(v));
  for (const bed of beds) {
    const [[x0, z0], [x1], [, z1]] = bed;
    for (let i = 0; i < ((x1 - x0) + (z1 - z0)) * 5; i++) {
      const s = r() * 2 * (x1 - x0 + z1 - z0), deep = 0.15 + r() * 0.55;
      const [x, z] = s < x1 - x0 ? [x0 + s, z0 + deep] : s < 2 * (x1 - x0) ? [x0 + s - (x1 - x0), z1 - deep] : s < 2 * (x1 - x0) + z1 - z0 ? [x0 + deep, z0 + s - 2 * (x1 - x0)] : [x1 - deep, z0 + s - 2 * (x1 - x0) - (z1 - z0)];
      heads.push(at(x, T + 0.28 + r() * 0.16, z, 0.13 + r() * 0.08, r() * 6)); tints.push(colours[Math.floor(r() * 4)]);
    }
  }
  const blooms = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshStandardMaterial({ roughness: 0.9 }), heads.length);
  heads.forEach((m, i) => { blooms.setMatrixAt(i, m); blooms.setColorAt(i, tints[i]); });
  blooms.computeBoundingSphere();
  blooms.receiveShadow = true;
  group.add(blooms);
  return { group, flags, towers };
}

/** The far bank, with its trees and the spires of the old city, tinted by the air in front. */
export function createFar(scene: Scene) {
  const rings = [
    { radius: 560, height: 9, haze: 0.72, seed: 4.4, spires: 34, color: '#4c5a60' },
    { radius: 380, height: 8, haze: 0.5, seed: 8.2, spires: 26, color: '#3a4a3a' },
  ].map(({ radius, height, haze, seed, spires, color }) => {
    const steps = 1300, position: number[] = [], index: number[] = [], r = random(seed * 100);
    const crowns = (a: number) => 0.3 + 0.16 * Math.sin(a * 3 + seed) + 0.09 * Math.sin(a * 7 + seed * 2.3) + 0.16 * Math.abs(Math.sin(a * 61 + Math.sin(a * 13) * 2)) + 0.08 * Math.abs(Math.sin(a * 171 + 1)) + 0.04 * Math.sin(a * 411);
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2, x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      position.push(x, -1, z, x, 1.6 + Math.max(0.15, crowns(a)) * height, z);
      if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    // Curved spires and round domes above the trees.
    for (let i = 0; i < spires; i++) {
      const a = r() * Math.PI * 2, tall = height * (0.9 + r() * 1.5), wide = tall * (0.16 + r() * 0.08), round = r() > 0.62, foot = height * 0.45, start = position.length / 3, n = 9;
      for (let k = 0; k <= n; k++) {
        const t = k / n, w = round ? wide * 1.7 * Math.sqrt(Math.max(0, 1 - t * t)) : wide * (1 - 0.88 * t ** 1.8), y = foot + t * (round ? wide * 1.7 : tall);
        for (const s of [-1, 1]) position.push(Math.cos(a) * (radius - 3) - Math.sin(a) * w * s, y, Math.sin(a) * (radius - 3) + Math.cos(a) * w * s);
        if (k < n) index.push(start + k * 2, start + k * 2 + 1, start + k * 2 + 2, start + k * 2 + 1, start + k * 2 + 3, start + k * 2 + 2);
      }
      const y = foot + (round ? wide * 1.7 : tall), tip = position.length / 3;
      for (const [u, v] of [[-0.12, y - 0.2], [0.12, y - 0.2], [0, y + 2.4]]) position.push(Math.cos(a) * (radius - 3) - Math.sin(a) * u, v, Math.sin(a) * (radius - 3) + Math.cos(a) * u);
      index.push(tip, tip + 1, tip + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    geometry.setIndex(index);
    const material = new MeshBasicMaterial({ side: DoubleSide, fog: false, toneMapped: false }), mesh = new Mesh(geometry, material);
    mesh.renderOrder = -5;
    scene.add(mesh);
    return { material, haze, color: new Color(color) };
  });
  const tint = new Color();
  return (day: Day['now']) => {
    for (const { material, haze, color } of rings) {
      tint.copy(color).lerp(day.top, 0.25).multiplyScalar(1 - day.night * 0.9);
      material.color.copy(tint).lerp(day.horizon, haze);
    }
  };
}

/** Thousands of oil lamps, each a point of light. They catch fire outward from wherever the first one was lit. */
export class Deepmala extends Points<BufferGeometry, ShaderMaterial> {
  constructor(places: Vector3[], start: Vector3, size = 0.16) {
    const geometry = new BufferGeometry(), r = random(5), far = Math.max(...places.map((p) => p.distanceTo(start)));
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(places.flatMap((p) => p.toArray())), 3));
    geometry.setAttribute('turn', new BufferAttribute(new Float32Array(places.map((p) => (p.distanceTo(start) / far) * 0.93 + r() * 0.07)), 1));
    geometry.setAttribute('seed', new BufferAttribute(new Float32Array(places.map(() => r())), 1));
    super(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { time: air.time, lit: { value: 0 }, size: { value: size }, view: { value: 800 }, power: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float turn, seed;
        uniform float time, lit, size, view, power;
        varying float vLit, vSeed;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position + vec3(0.0, size * 0.5, 0.0), 1.0);
          gl_Position = projectionMatrix * eye;
          float on = smoothstep(turn, turn + 0.02, lit * 1.02), flare = 1.0 + 1.6 * on * (1.0 - smoothstep(turn + 0.02, turn + 0.09, lit * 1.02));
          float wide = size * 7.0 * view / -eye.z;
          // A lamp smaller than two pixels keeps its size and grows dim instead.
          gl_PointSize = clamp(wide * mix(1.0, flare, 0.4), 2.5, 90.0);
          vLit = on * flare * power * min(1.0, wide / 2.5) * (0.86 + 0.14 * sin(time * (5.0 + seed * 6.0) + seed * 50.0));
          vSeed = seed;
          if (on < 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vLit, vSeed;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p), core = smoothstep(0.3, 0.05, length(p * vec2(1.5, 1.0) + vec2(0.0, 0.05)));
          vec3 color = core * vec3(1.0, 0.86, 0.56) * 1.4 + pow(max(0.0, 1.0 - r), 2.4) * mix(vec3(1.0, 0.5, 0.13), vec3(1.0, 0.62, 0.22), vSeed) * 0.62;
          gl_FragColor = vec4(color * vLit, 1.0);
        }`,
    }));
    this.frustumCulled = false;
    this.renderOrder = 6;
  }
  /** 0 is dark, 1 is every lamp burning. */
  set lit(share: number) { this.material.uniforms.lit.value = share; this.visible = share > 0; }
  set power(k: number) { this.material.uniforms.power.value = k; }
  /** Pixels that one metre covers at a distance of one metre. */
  setView(pixels: number) { this.material.uniforms.view.value = pixels; }
}
