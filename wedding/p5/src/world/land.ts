import {
  BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, Quaternion, Vector3, type Material, type Scene,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Masonry } from '../kit/masonry.ts';
import type { Kit } from '../kit/materials.ts';
import { clamp, mix, ramp, random } from '../kit/math.ts';
import { surface } from '../kit/surface.ts';
import type { Day } from './day.ts';
import { NOT_IN_MIRROR } from './water.ts';

/** Height of the yard above the water. */
export const GROUND = 1.5;
/** Height of the canal's banks. */
export const BANK = 0.85;
/** Half the width of the canal. */
export const CANAL = 8.5;

const merge = (parts: BufferGeometry[]) => mergeGeometries(parts);

/** Leaves catch the sky, so their normals lean upward: flat facets would glitter. */
function leafy(points: number[], up = 0.7) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal');
  const v = new Vector3();
  for (let i = 0; i < normal.count; i++) {
    v.fromBufferAttribute(normal, i);
    if (v.y < 0) v.negate();
    v.multiplyScalar(1 - up).add(new Vector3(0, up, 0)).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  return geometry;
}

const PALM = 10;
/** A coconut palm 10 metres tall that leans toward +x, as they do over water. */
function palm(seed: number, fronds: number, leaflets: number, lean: number) {
  const r = random(seed);
  const trunk = new CylinderGeometry(0.115, 0.17, PALM, leaflets > 16 ? 9 : 5, leaflets > 16 ? 20 : 6);
  const position = trunk.getAttribute('position');
  const uv = trunk.getAttribute('uv');
  const curve = (t: number) => lean * t ** 1.7 - lean * 0.18 * Math.sin(t * Math.PI);
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) / PALM + 0.5;
    const ring = 1 + 0.07 * (Math.round(t * 20) % 2) + 0.75 * (1 - t) ** 9;
    position.setXYZ(i, position.getX(i) * ring + curve(t), t * PALM, position.getZ(i) * ring);
    uv.setXY(i, uv.getX(i), t * PALM);
  }
  trunk.computeVertexNormals();
  const crown: number[] = [];
  const top = curve(1);
  for (let k = 0; k < fronds; k++) {
    const turn = k * 2.399 + r() * 0.3;
    const age = k / fronds;
    const rise = mix(1.25, -0.62, age ** 0.8) + r() * 0.14;
    const length = mix(3.1, 4.3, Math.sin(age * Math.PI)) * (0.92 + r() * 0.16);
    const droop = mix(0.42, 0.75, age) * length;
    const spine = (t: number) => {
      const out = Math.cos(rise) * length * t;
      return [top + Math.cos(turn) * out, PALM - 0.05 + Math.sin(rise) * length * t - droop * t * t * 0.75, Math.sin(turn) * out];
    };
    const [sx, sz] = [-Math.sin(turn), Math.cos(turn)];
    for (let i = 0; i < 6; i++) {
      // The rib.
      const a = spine(i / 6), b = spine((i + 1) / 6), w = 0.045 * (1 - i / 7);
      crown.push(a[0] - sx * w, a[1], a[2] - sz * w, b[0], b[1], b[2], a[0] + sx * w, a[1], a[2] + sz * w);
    }
    for (let i = 0; i < leaflets; i++) {
      const t = 0.1 + (0.9 * i) / leaflets;
      const a = spine(t), b = spine(Math.min(1, t + 0.72 / leaflets)), tip = spine(Math.min(1.06, t + 0.13));
      const reach = 0.86 * Math.sin(Math.PI * clamp(0.12 + t * 0.84)) ** 0.6;
      for (const s of [-1, 1]) {
        const hang = 0.34 + r() * 0.3 + age * 0.3;
        crown.push(...a, ...b, tip[0] + sx * reach * s, tip[1] - reach * hang, tip[2] + sz * reach * s);
      }
    }
  }
  const nuts = leaflets > 16
    ? merge(Array.from({ length: 7 }, (_, i) => new IcosahedronGeometry(0.15 + r() * 0.03, 1).scale(1, 1.2, 1).translate(top + Math.cos(i * 2.4) * 0.27, PALM - 0.35 - (i % 3) * 0.14, Math.sin(i * 2.4) * 0.27)))
    : undefined;
  return { trunk, crown: leafy(crown), nuts };
}

/** Broad paddles on a green stem, torn between their veins by the wind. */
function banana(seed: number) {
  const r = random(seed);
  const points: number[] = [], shades: number[] = [];
  const RIB = [1.7, 1.6, 1.25], BLADE = [0.98, 1, 0.95], EDGE = [0.72, 0.78, 0.7];
  const STEPS = 16;
  for (let k = 0; k < 9; k++) {
    const turn = k * 2.399 + r(), length = 1.6 + r() * 0.8, rise = 1.38 - k * 0.12, width = 0.25 + r() * 0.07;
    const spine = (t: number) => {
      const out = Math.cos(rise) * length * t + 0.42 * length * t * t;
      return new Vector3(Math.cos(turn) * out, 1.25 + k * 0.04 + Math.sin(rise) * length * t - 0.8 * length * t ** 2.5, Math.sin(turn) * out);
    };
    const side = new Vector3(-Math.sin(turn), 0, Math.cos(turn));
    const half = (t: number) => (t < 0.14 ? 0.022 : width * Math.min(1, (t - 0.12) * 9) ** 0.6 * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.6) ** 4)));
    for (const s of [-1, 1]) {
      const reach = Array.from({ length: STEPS + 1 }, (_, i) => half(i / STEPS) * (i % 2 && r() < 0.18 + k * 0.05 ? 0.35 + r() * 0.3 : 1));
      // Each half of the blade rises from the rib and then bends over.
      const at = (i: number, across: number) => spine(i / STEPS).addScaledVector(side, s * reach[i] * across).add(new Vector3(0, reach[i] * (across * 0.62 - across * across * 0.5), 0));
      for (let i = 0; i < STEPS; i++) for (const [near, far, inner, outer] of [[0, 0.09, RIB, RIB], [0.09, 0.6, BLADE, BLADE], [0.6, 1, BLADE, EDGE]] as [number, number, number[], number[]][]) {
        const [a, b, c, d] = [at(i, near), at(i + 1, near), at(i, far), at(i + 1, far)];
        points.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...b.toArray(), ...d.toArray(), ...c.toArray());
        shades.push(...inner, ...inner, ...outer, ...inner, ...outer, ...outer);
      }
    }
  }
  const stem = new CylinderGeometry(0.055, 0.12, 1.4, 9, 1).toNonIndexed();
  const plain = new BufferGeometry();
  plain.setAttribute('position', stem.getAttribute('position'));
  plain.setAttribute('normal', stem.getAttribute('normal'));
  const paint = (geometry: BufferGeometry, values: number[]) => geometry.setAttribute('color', new BufferAttribute(new Float32Array(values), 3));
  paint(plain, Array.from({ length: stem.getAttribute('position').count }, () => [1.15, 1.02, 0.95]).flat());
  return merge([paint(leafy(points, 0.45), shades), plain.translate(0, 0.7, 0)]);
}

/** Copies one shape to many places in a single draw. */
export function scatter(group: Group, geometry: BufferGeometry, material: Material, places: Matrix4[], options: { shadow?: boolean; mirror?: boolean; tint?: (i: number) => Color } = {}) {
  const mesh = new InstancedMesh(geometry, material, places.length);
  places.forEach((place, i) => mesh.setMatrixAt(i, place));
  if (options.tint) places.forEach((_, i) => mesh.setColorAt(i, options.tint!(i)));
  mesh.castShadow = options.shadow ?? true;
  mesh.receiveShadow = true;
  if (options.mirror === false) mesh.layers.set(NOT_IN_MIRROR);
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
}
export const placed = (x: number, y: number, z: number, turn = 0, size = 1, tilt = 0) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(tilt, turn, 0)), new Vector3(size, size, size));

/** Where palms stand around the house: x, z, height as a share of 10 metres, and the way they lean. */
const BY_THE_HOUSE: [number, number, number, number][] = [
  [-13, 5.5, 1.0, -1.2], [15, 4.5, 1.12, 1.1], [-24, -8, 1.15, 0.4], [24, -8, 1.05, 2.6], [-28, -22, 1.0, 0.2], [35, -20, 1.1, 2.9], [36.5, -33, 0.95, 3.3],
  [35, -46, 1.15, 2.8], [33, -58, 1.0, 3.4], [28, -69, 1.12, 1.9], [17.5, -73.5, 1.02, 1.5], [10.5, -75, 0.92, 1.7], [-5.5, -74, 1.08, 1.6], [-13, -72, 0.95, 1.3], [-21, -69, 1.15, 1.8],
  [-28, -60, 1.0, 1.4], [-32, -44, 1.1, 0.4], [-9, -52, 1.02, 2.2], [-19, -53, 1.12, 0.8],
];

export function createLand(kit: Kit, phone: boolean) {
  const group = new Group();
  const r = random(17);
  const m = new Masonry();

  // The yard, held by laterite walls against the water. The steps and the jetty leave gaps.
  m.box(kit.earth, 92, 3, 87, 0, GROUND - 3, -34.5);
  for (const s of [-1, 1]) m.box(kit.laterite, 42.2, 2.6, 0.7, s * 24.9, -1.02, 8.9);
  for (const [x0, x1] of [[-46, 0.6], [3.4, 46]]) m.box(kit.laterite, x1 - x0, 2.6, 0.7, (x0 + x1) / 2, -1.02, -77.9);
  for (const s of [-1, 1]) m.box(kit.laterite, 0.7, 2.6, 87, s * 45.9, -1.02, -34.5);
  // The canal between its banks, with paddy and palms behind them.
  for (const s of [-1, 1]) {
    m.box(kit.grass, 180, 2.4, 230, s * (CANAL + 90.3), BANK - 2.4, 124);
    m.box(kit.laterite, 0.55, 2.2, 230, s * (CANAL + 0.1), BANK - 2.12, 124.3);
  }
  m.finish(group, false, 60);

  // Grass grows over the red earth in patches with torn edges.
  const patch = (x: number, z: number, rx: number, rz: number) => {
    const n = 46, seed = r() * 9;
    const position = [x, GROUND + 0.02, z], uv = [x, z], index: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const torn = 1 + 0.16 * Math.sin(a * 5 + seed) + 0.09 * Math.sin(a * 13 + seed * 3) + (r() - 0.5) * 0.09;
      const px = x + Math.cos(a) * rx * torn, pz = z + Math.sin(a) * rz * torn;
      position.push(px, GROUND + 0.012, pz);
      uv.push(px, pz);
      index.push(0, 1 + ((i + 1) % n), 1 + i);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  };
  const lawn = new Mesh(merge([
    patch(-24, 5, 17, 3.2), patch(24, 5, 17, 3.2), patch(-20, -11, 11, 7), patch(17, -11, 9, 6), patch(34, -34, 6, 26), patch(21, -40, 2.6, 17),
    patch(-29, -46, 12, 28), patch(-10, -58, 12, 9), patch(20, -71, 14, 4.6), patch(-12, -72, 13, 4.6), patch(34, -66, 9, 8),
  ]), kit.grass);
  lawn.receiveShadow = true;
  group.add(lawn);

  // Palms: tall ones in detail near the guest's way, simple ones in the fields.
  const kinds = [palm(3, 22, 24, 2.7), palm(8, 20, 24, 1.5)];
  const near: Matrix4[][] = [[], []];
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
    const z = 21 + i * 8.7 + r() * 4, x = s * (CANAL + 1.3 + r() ** 1.6 * 5);
    // They lean out over the canal and meet above it.
    near[i % 3 ? 0 : 1].push(placed(x, BANK - 0.05, z, (s > 0 ? Math.PI : 0) + (r() - 0.5) * 0.9, 0.86 + r() * 0.36));
  }
  const house: Matrix4[][] = [[], []];
  BY_THE_HOUSE.forEach(([x, z, size, turn], i) => house[i % 2].push(placed(x, GROUND - 0.05, z, turn, size)));
  const nutMaterial = surface({ color: '#8a8b3a', roughness: 0.6, sway: 0.55, soak: 0.1 });
  const green = (seed: number) => { const q = random(seed); return () => new Color().setHSL(0.255 + q() * 0.05, 0.3 + q() * 0.15, 0.62 + q() * 0.24); };
  for (const places of [near, house]) kinds.forEach((kind, k) => {
    if (!places[k].length) return;
    scatter(group, kind.trunk, kit.bark, places[k]);
    scatter(group, kind.crown, kit.leaf, places[k], { tint: green(k + 5) });
    scatter(group, kind.nuts!, nutMaterial, places[k], { shadow: false });
  });
  const plain = palm(12, 15, 11, 1.6);
  const fields: Matrix4[] = [];
  for (let i = 0; i < (phone ? 80 : 130); i++) {
    const s = i % 2 ? 1 : -1;
    const x = s * (CANAL + 9 + r() ** 1.5 * 100), z = 16 + r() * 165;
    fields.push(placed(x, BANK - 0.05, z, r() * 7, 0.8 + r() * 0.45));
  }
  scatter(group, plain.trunk, kit.bark, fields, { shadow: false });
  scatter(group, plain.crown, kit.leaf, fields, { shadow: false, tint: green(9) });

  // Bananas by the gate, along the walls and beside the umbrellas.
  const clumps: Matrix4[] = [];
  const clump = (x: number, z: number, n: number, y = GROUND) => {
    for (let i = 0; i < n; i++) clumps.push(placed(x + (r() - 0.5) * 1.9, y, z + (r() - 0.5) * 1.9, r() * 7, 0.85 + r() * 0.65));
  };
  for (const [x, z] of [[-7.6, 3.6], [7.9, 3.4], [-19, 4], [21, 3], [-20, -17], [20.8, -15], [20.6, -31.5], [21, -38], [20.6, -45.5], [21.2, -52], [32.4, -29], [33, -37.5], [32.2, -44], [33, -51.5], [17.5, -50], [-4, -66], [-16, -47], [1.5, -52.5]]) clump(x, z, 4);
  for (let i = 0; i < 11; i++) clump((i % 2 ? 1 : -1) * (CANAL + 3.4 + r() * 2.5), 20 + i * 11 + r() * 5, 3, BANK);
  kit.broadLeaf.vertexColors = true;
  scatter(group, banana(4), kit.broadLeaf, clumps, { tint: green(21) });

  // Grass along the water's edge and the paths.
  const blades: number[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.399, out = 0.05 + (i % 3) * 0.07, h = 0.2 + (i % 4) * 0.07, x = Math.cos(a) * out, z = Math.sin(a) * out;
    blades.push(x - 0.014, 0, z, x + 0.014, 0, z + 0.01, x + Math.cos(a) * 0.12, h, z + Math.sin(a) * 0.12);
  }
  const tufts: Matrix4[] = [];
  const count = phone ? 520 : 1000;
  for (let i = 0; i < count; i++) {
    const s = i % 2 ? 1 : -1;
    if (i < count * 0.55) tufts.push(placed(s * (CANAL + 0.42 + r() ** 2 * 2.6), BANK, 12 + r() * 140, r() * 7, 0.8 + r() * 1.5));
    else {
      const [x, z] = i % 3 === 0 ? [s * (4.6 + r() * 26), 1.6 + r() * 6.6] : i % 3 === 1 ? [22.4 + (r() > 0.5 ? 7.4 + r() * 3 : r() * 1.6), -24 - r() * 36] : [-14 + r() * 40, -70 - r() * 7];
      tufts.push(placed(x, GROUND, z, r() * 7, 0.7 + r() * 1.3));
    }
  }
  scatter(group, leafy(blades, 0.8), kit.leaf, tufts, { shadow: false, mirror: false, tint: green(33) });

  // Lily pads and pink lotus in the quiet water by the banks.
  const pad = new CircleGeometry(0.34, 14, 0.2, Math.PI * 2 - 0.4).rotateX(-Math.PI / 2);
  const pads: Matrix4[] = [];
  const lotus: Matrix4[] = [];
  const bed = (x: number, z: number, n: number, spread: number) => {
    for (let i = 0; i < n; i++) {
      const a = r() * 7, d = Math.sqrt(r()) * spread;
      const [px, pz] = [x + Math.cos(a) * d * 0.6, z + Math.sin(a) * d * 1.5];
      pads.push(placed(px, 0.015 + r() * 0.012, pz, r() * 7, 0.6 + r() * 0.9));
      if (r() < 0.13) lotus.push(placed(px + 0.2, 0.06, pz, r() * 7, 0.8 + r() * 0.5));
    }
  };
  for (let i = 0; i < 9; i++) bed((i % 2 ? 1 : -1) * (CANAL - 1.5), 24 + i * 12.5 + r() * 6, 17, 1.9);
  bed(-6.5, 12.6, 16, 1.6); bed(7.2, 13, 14, 1.4); bed(-3.6, -81.5, 26, 2.6); bed(8.6, -82, 30, 3); bed(16, -80.5, 18, 2);
  scatter(group, pad, surface({ color: '#48753a', roughness: 0.42, soak: 0.1, age: 0.8, double: true }), pads, { shadow: false, mirror: false, tint: green(41) });
  const petals: number[] = [];
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 7; i++) {
    const a = ((i + ring * 0.5) / 7) * Math.PI * 2, lift = [0.1, 0.17, 0.22][ring], out = [0.2, 0.13, 0.06][ring], w = 0.42;
    petals.push(0, 0.02, 0, Math.cos(a - w) * out * 0.72, lift * 0.6, Math.sin(a - w) * out * 0.72, Math.cos(a) * out, lift, Math.sin(a) * out);
    petals.push(0, 0.02, 0, Math.cos(a) * out, lift, Math.sin(a) * out, Math.cos(a + w) * out * 0.72, lift * 0.6, Math.sin(a + w) * out * 0.72);
  }
  scatter(group, leafy(petals, 0.5), surface({ color: '#e98fa8', roughness: 0.55, soak: 0.05, age: 0.2, double: true }), lotus, { shadow: false });
  return group;
}

/** Far trees and the hills behind them, tinted by the air in front. */
export function createFar(scene: Scene) {
  const rings = [
    { radius: 640, height: 74, haze: 0.74, seed: 1.7, trees: false, color: '#5b6f6c' },
    { radius: 240, height: 13, haze: 0.42, seed: 8.2, trees: true, color: '#2c4434' },
  ].map(({ radius, height, haze, seed, trees, color }) => {
    const steps = trees ? 1100 : 220;
    const position: number[] = [];
    const index: number[] = [];
    const r = random(seed * 100);
    // The lake lies open behind the house.
    const away = (a: number) => radius * (trees ? 1 + 0.55 * ramp(0.1, 0.9, -Math.sin(a)) : 1);
    const wide = (a: number) => 0.5 + 0.28 * Math.sin(a * 3 + seed) + 0.15 * Math.sin(a * 7 + seed * 2.3) + 0.07 * Math.sin(a * 17 + seed);
    // Round crowns of mango and jackfruit, big ones and small ones together.
    const crowns = (a: number) => 0.3 + 0.22 * wide(a) + 0.13 * Math.abs(Math.sin(a * 47 + Math.sin(a * 13) * 2)) + 0.07 * Math.abs(Math.sin(a * 131 + 1)) + 0.03 * Math.sin(a * 311);
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const far = away(a), x = Math.cos(a) * far, z = Math.sin(a) * far;
      position.push(x, -1, z, x, Math.max(2, (trees ? crowns(a) : wide(a)) * height), z);
      if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    // Coconut palms stand out above them.
    for (let i = 0; trees && i < 210; i++) {
      const a = r() * Math.PI * 2, far = away(a) - 2, top = crowns(a) * height + 1 + r() * 4.5, lean = (r() - 0.5) * 2.4;
      const put = (u: number, y: number) => {
        position.push(Math.cos(a) * far - Math.sin(a) * u, y, Math.sin(a) * far + Math.cos(a) * u);
        return position.length / 3 - 1;
      };
      index.push(put(-0.3, 0), put(0.3, 0), put(lean + 0.14, top), put(-0.3, 0), put(lean + 0.14, top), put(lean - 0.14, top));
      for (let k = 0; k < 9; k++) {
        const turn = -0.35 + (k / 8) * (Math.PI + 0.7), long = 2.6 + r() * 0.8;
        const [u, y] = [Math.cos(turn) * long, Math.sin(turn) * long * 0.8];
        const root = put(lean, top), under = put(lean + u * 0.55, top + y * 0.72 - 0.2), over = put(lean + u * 0.55, top + y * 0.72 + 0.25), tip = put(lean + u, top + y - 1.1);
        index.push(root, under, over, under, tip, over);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    geometry.setIndex(index);
    const material = new MeshBasicMaterial({ side: DoubleSide, fog: false, toneMapped: false });
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = -5;
    scene.add(mesh);
    return { material, haze, color: new Color(color) };
  });
  const tint = new Color();
  return (day: Day['now'], storm: number) => {
    for (const { material, haze, color } of rings) {
      tint.copy(color).lerp(day.top, 0.25).multiplyScalar(1 - day.night * 0.9);
      material.color.copy(tint).lerp(day.horizon, haze + (1 - haze) * storm * 0.75);
    }
  };
}
