import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, Vector3, type Material,
} from 'three';
import { Carver, mirrored, moved, rect, stepped, type Point, type Ring } from '../kit/carving.ts';
import { finialShape, turned } from '../kit/masonry.ts';
import { mix } from '../kit/math.ts';
import { air, type Kit } from '../kit/stone.ts';
import { EXIT, FLOOR as F, HALL, STAIR, TERRACE as T } from './plan.ts';

export const WALL: Point[] = mirrored([
  [5, 30], [5, 27], [7, 27], [7, 18], [10, 18], [10, 5], [19, 5], [19, EXIT.z + EXIT.half], [19, EXIT.z - EXIT.half], [19, -7], [10, -7],
  [10, -9.5], [9.2, -9.5], [9.2, -12], [10, -12], [10, -22], [9.2, -22], [9.2, -24.5], [7, -24.5], [7, -26], [4, -26], [4, -27],
]);
/** Edges of the outline by what stands on them. */
const middle = (i: number) => { const [a, b] = [WALL[i], WALL[(i + 1) % WALL.length]]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }; };
const solid = (i: number) => middle(i).z < -7.01;
const door = (i: number) => { const { x, z } = middle(i); return z > 29.9 || (Math.abs(x) > 18.9 && Math.abs(z - EXIT.z) < 0.1); };
/** The underside of the beams, and the ceiling. */
const BEAM = F + 4.6, CEILING = F + 5.2, ROOF = F + 6.1;

/** The gold pot on a small spire, which is never seen from close by. */
const smallFinial = turned([[0.1, 0], [0.16, 0.03], [0.06, 0.08], [0.18, 0.22], [0.12, 0.38], [0.05, 0.42], [0.1, 0.48], [0.02, 0.72], [0.001, 0.86]], 7, true);

interface Mini { x: number; y: number; z: number; size: number }
const LATHE = (points: [r: number, y: number][], size = 1, base = 0): (Ring & { r: number })[] => points.map(([r, y]) => ({ r: r * size, y: base + y * size, out: 0 }));

/** A ribbed stone disc like a lotus fruit, which crowns every spire. */
const amalaka = (c: Carver, at: Point, y: number, r: number, ribs = 24, sides = 72) =>
  c.turn(LATHE([[0.62, 0], [0.86, 0.07], [1, 0.2], [1, 0.3], [0.86, 0.43], [0.55, 0.5], [0.42, 0.56], [0, 0.62]], r, y), at, sides, { ribs, deep: 0.13 * r });

/** A curving Nagara spire: courses of carved stone that lean in ever faster towards the top. Returns where its kalash stands. */
function spire(c: Carver, plan: Point[], [x, z]: Point, base: number, half: number, tall: number, courses: number, ribs = 24, sides = 72): Mini {
  const footprint = moved(plan, half, x, z), lean = (t: number) => 1 - 0.76 * t ** 1.85, body = tall * 0.84, rings: Ring[] = [];
  for (let i = 0; i < courses; i++) {
    const a = i / courses, b = (i + 1) / courses, joint = mix(a, b, 0.8), y = (t: number) => base + t * body, lip = 0.012 * half;
    rings.push({ y: y(a), out: 0, scale: lean(a), band: 'net', shade: 0.5 }, { y: y(joint), out: 0, scale: lean(joint), shade: 0.95 });
    rings.push({ y: y(joint), out: lip, scale: lean(joint), shade: 1 }, { y: y(b), out: lip, scale: lean(b), shade: 0.95 });
  }
  const top = base + body, r = half * 0.24;
  rings.push({ y: top, out: -r * 0.55, scale: lean(1), shade: 0.8 }, { y: top + 0.02 * tall, out: -r * 0.62, scale: lean(1), shade: 0.4 });
  c.loft(footprint, rings, { centre: [x, z] });
  c.turn(LATHE([[0.78, -0.2], [0.78, 0.34], [0, 0.34]], r, top), [x, z], Math.min(24, sides));
  amalaka(c, [x, z], top + r * 0.3, r * 1.55, ribs, sides);
  return { x, y: top + r * 1.2, z, size: r * 1.9 };
}

/** The carved bands of a basement or a wall, from the ground up. */
const PLINTH: Ring[] = [
  { y: T, out: 0.8, band: 'lines', shade: 0.75 }, { y: T + 0.3, out: 0.8, shade: 1 }, { y: T + 0.3, out: 0.66, band: 'elephants', shade: 0.8 }, { y: T + 0.9, out: 0.66, shade: 0.9 },
  { y: T + 0.9, out: 0.76, band: 'beads', shade: 1 }, { y: T + 1.05, out: 0.76, band: 'lotus', shade: 1 }, { y: T + 1.35, out: 0.5, shade: 0.75 }, { y: T + 1.35, out: 0.46, band: 'niches', shade: 0.72 },
  { y: T + 2.55, out: 0.46, shade: 0.88 }, { y: T + 2.55, out: 0.58, band: 'beads', shade: 1 }, { y: T + 2.7, out: 0.58, shade: 1 }, { y: T + 2.7, out: 0.52, band: 'creeper', shade: 0.85 },
  { y: T + 3.15, out: 0.52, shade: 0.85 }, { y: T + 3.15, out: 0.62, band: 'lines', shade: 0.95 }, { y: T + 3.45, out: 0.62, band: 'lotus', shade: 0.85 }, { y: T + 3.75, out: 0.86, shade: 1 },
  { y: T + 4, out: 0.86, shade: 1 }, { y: T + 4, out: -0.4, shade: 0.7 },
];
const LOW_WALL: Ring[] = [
  { y: F, out: 0, band: 'lines', shade: 0.6 }, { y: F + 0.3, out: 0, shade: 0.9 }, { y: F + 0.3, out: -0.04, band: 'net', shade: 0.9 }, { y: F + 0.9, out: 0.05, shade: 1 },
  { y: F + 0.9, out: 0.13, shade: 1 }, { y: F + 1.02, out: 0.13, shade: 1 }, { y: F + 1.02, out: -0.36, shade: 1 }, { y: F + 0.55, out: -0.36, shade: 0.8 }, { y: F + 0.55, out: -0.8, shade: 0.9 }, { y: F + 0.42, out: -0.8, shade: 0.8 }, { y: F, out: -0.74, shade: 0.45 },
];
const STOREY: Ring[] = [
  { y: F, out: 0.3, band: 'lotus', shade: 0.7 }, { y: F + 0.3, out: 0.16, shade: 0.9 }, { y: F + 0.3, out: 0.12, band: 'elephants', shade: 0.8 }, { y: F + 0.9, out: 0.12, shade: 0.9 },
  { y: F + 0.9, out: 0.2, band: 'beads', shade: 1 }, { y: F + 1.05, out: 0.2, shade: 1 }, { y: F + 1.05, out: 0, band: 'niches', shade: 0.7 }, { y: F + 2.25, out: 0, shade: 0.9 },
  { y: F + 2.25, out: 0.12, band: 'lines', shade: 0.95 }, { y: F + 2.55, out: 0.12, shade: 1 }, { y: F + 2.55, out: 0, band: 'niches', shade: 0.7 }, { y: F + 3.75, out: 0, shade: 0.75 },
  { y: F + 3.75, out: 0.05, band: 'creeper', shade: 0.72 }, { y: F + 4.2, out: 0.05, shade: 0.6 }, { y: F + 4.2, out: 0.1, shade: 0.6 }, { y: BEAM, out: 0, shade: 0.5 },
];
/** Beam, sloping eave and parapet, from a height up. */
const eaves = (y: number, reach = 1.25, back = -1.1): Ring[] => [
  { y, out: back, shade: 0.45 }, { y, out: 0, shade: 0.55 }, { y, out: 0, band: 'creeper', shade: 0.62 }, { y: y + 0.45, out: 0, shade: 0.55 }, { y: y + 0.45, out: 0.07, band: 'beads', shade: 0.6 }, { y: y + 0.6, out: 0.07, band: 'lotus', shade: 0.55 },
  { y: y + 0.9, out: 0.24, shade: 0.4 }, { y: y + 0.66, out: reach, shade: 0.75 }, { y: y + 0.8, out: reach + 0.02, shade: 1 }, { y: y + 1.35, out: 0.2, shade: 0.85 },
  { y: y + 1.35, out: 0.16, band: 'net', shade: 0.8 }, { y: y + 1.95, out: 0.16, shade: 0.95 }, { y: y + 1.95, out: 0.27, band: 'beads', shade: 1 }, { y: y + 2.1, out: 0.27, shade: 1 },
  { y: y + 2.1, out: -0.16, shade: 1 }, { y: y + 1.5, out: -0.16, shade: 0.7 },
];
/** An upper storey: a wall of figures under a lighter eave. */
const attic = (y: number, rows: number): Ring[] => {
  const rings: Ring[] = [{ y: y - 0.1, out: 0.1, band: 'lotus', shade: 0.7 }, { y: y + 0.2, out: 0, shade: 0.9 }];
  let at = y + 0.2;
  for (let k = 0; k < rows; k++) {
    rings.push({ y: at, out: 0, band: 'niches', shade: 0.72 }, { y: at + 1.2, out: 0, shade: 0.9 }, { y: at + 1.2, out: 0.1, band: 'beads', shade: 1 }, { y: at + 1.35, out: 0.1, shade: 1 });
    at += 1.35;
  }
  return [...rings, { y: at, out: 0.02, band: 'creeper', shade: 0.7 }, { y: at + 0.45, out: 0.02, shade: 0.55 }, { y: at + 0.45, out: 0.1, shade: 0.45 }, { y: at + 0.34, out: 0.72, shade: 0.8 }, { y: at + 0.44, out: 0.74, shade: 1 }, { y: at + 0.8, out: 0.16, shade: 0.9 },
    { y: at + 0.8, out: 0.12, band: 'net', shade: 0.85 }, { y: at + 1.4, out: 0.12, shade: 1 }, { y: at + 1.4, out: 0.2, shade: 1 }, { y: at + 1.5, out: 0.2, shade: 1 }, { y: at + 1.5, out: -0.15, shade: 1 }, { y: at + 1, out: -0.15, shade: 0.7 }];
};
const atticTall = (rows: number) => 0.2 + rows * 1.35 + 0.8;

/** A ribbed dome on a drum of carved bands. */
function dome(c: Carver, at: Point, y: number, r: number, tall: number): Mini {
  c.turn([
    { r, y, out: 0.35, band: 'lotus', shade: 0.75 }, { r, y: y + 0.3, out: 0.15, shade: 0.9 }, { r, y: y + 0.3, out: 0.1, band: 'creeper', shade: 0.8 }, { r, y: y + 0.75, out: 0.1, shade: 0.85 },
    { r, y: y + 0.75, out: 0.3, band: 'beads', shade: 1 }, { r, y: y + 0.9, out: 0.3, shade: 1 }, { r, y: y + 0.98, out: 0.02, shade: 0.75 },
  ], at, 48);
  const base = y + 0.95, ribs = Math.round(r * 5);
  c.turn([[1, 0], [1.012, 0.14], [0.985, 0.3], [0.91, 0.47], [0.79, 0.63], [0.63, 0.77], [0.44, 0.88], [0.27, 0.95], [0.2, 0.99]].map(([k, h], i) => ({ r: r * k, y: base + tall * h, out: 0, shade: i ? 1 : 0.7 })), at, ribs * 4, { ribs, deep: 0.03 * r });
  c.turn([{ r: 0.27 * r, y: base + tall * 0.94, out: 0, band: 'lotus', shade: 0.8 }, { r: 0.33 * r, y: base + tall * 1.0, out: 0, shade: 1 }, { r: 0.2 * r, y: base + tall * 1.02, out: 0, shade: 0.8 }], at, 32);
  amalaka(c, at, base + tall * 1.01, r * 0.23, 18, 54);
  return { x: at[0], y: base + tall * 1.01 + r * 0.13, z: at[1], size: r * 0.36 };
}

/** A pillar carved from the ground up: figures below, flutes above, and brackets that carry the beam. 4.6 metres tall. */
function pillar() {
  const c = new Carver(), square = rect(-1, 1, -1, 1), at = (half: number, y: number, band?: Ring['band'], shade = 1): Ring => ({ y, out: half - 1, band, shade });
  c.loft(square, [at(0.42, 0, 'lines', 0.6), at(0.42, 0.24), at(0.36, 0.24, 'lotus', 0.8), at(0.33, 0.46), at(0.31, 0.46, 'net', 0.75), at(0.31, 1.02), at(0.345, 1.02, 'beads', 0.9), at(0.345, 1.14), at(0.31, 1.14, 'creeper', 0.75), at(0.31, 1.62), at(0.36, 1.62, 'beads'), at(0.36, 1.74), at(0.27, 1.74)]);
  const round = (r: number, y: number, band?: Ring['band'], shade = 1) => ({ r, y, out: 0, band, shade });
  c.turn([round(0.33, 1.74, 'lotus', 0.8), round(0.29, 1.96), round(0.27, 1.96, 'net', 0.8), round(0.27, 2.5), round(0.31, 2.5, 'beads'), round(0.31, 2.6), round(0.265, 2.6, 'creeper', 0.8), round(0.26, 2.98), round(0.3, 2.98, 'beads'), round(0.3, 3.08), round(0.24, 3.1, 'lotus', 0.7), round(0.35, 3.32)], [0, 0], 12);
  c.turn([[0.35, 3.32], [0.4, 3.4], [0.4, 3.5], [0.33, 3.58], [0.26, 3.6]].map(([r, y]) => round(r, y)), [0, 0], 24, { ribs: 12, deep: 0.04 });
  c.loft(square, [at(0.27, 3.6, undefined, 0.6), at(0.42, 3.72, 'beads', 0.8), at(0.42, 3.84), at(0.36, 3.84, undefined, 0.6), at(0.36, 3.95, undefined, 0.6)]);
  // Four brackets, each a curl of stone reaching out under the beam.
  const arm: Point[] = [[0.24, 0.84], [0.24, 0.24], [0.84, 0.24], [0.84, -0.24], [0.24, -0.24], [0.24, -0.84], [-0.24, -0.84], [-0.24, -0.24], [-0.84, -0.24], [-0.84, 0.24], [-0.24, 0.24], [-0.24, 0.84]];
  c.loft(moved(arm, 0.5), [{ y: 3.95, out: 0, shade: 0.5 }, { y: 4.12, out: 0.02, shade: 0.7 }, { y: 4.3, out: 0.22, shade: 0.75 }, { y: 4.3, out: 0.28, band: 'lines', shade: 0.75 }, { y: 4.6, out: 0.28, shade: 0.5 }]);
  return c.geometries();
}

/** A small spire, repeated on every roof. Half width 1, and about 4.4 tall. */
function mini() {
  const c = new Carver(), plan = stepped([[0, 1], [0.46, 0.84]]);
  c.loft(plan, [{ y: 0, out: 0.12, band: 'lotus', shade: 0.6 }, { y: 0.3, out: 0.04, shade: 0.8 }, { y: 0.3, out: 0, band: 'niches', shade: 0.7 }, { y: 1.1, out: 0, shade: 0.8 }, { y: 1.1, out: 0.14, shade: 0.9 }, { y: 1.22, out: 0.14, shade: 1 }, { y: 1.4, out: 0, shade: 0.7 }]);
  const top = spire(c, plan, [0, 0], 1.3, 0.96, 3, 4, 7, 14);
  return { geometries: c.geometries(), top };
}

/** Places many copies of a carved shape in one draw for each of its two materials. */
export function repeat(group: Group, shapes: (BufferGeometry | undefined)[], materials: Material[], places: Matrix4[], shadow = true) {
  return shapes.flatMap((shape, i) => {
    if (!shape || !places.length) return [];
    const mesh = new InstancedMesh(shape, materials[i], places.length);
    places.forEach((place, k) => mesh.setMatrixAt(k, place));
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    return [mesh];
  });
}
export const at = (x: number, y: number, z: number, size: number | [number, number, number] = 1, turn = 0) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn), typeof size === 'number' ? new Vector3(size, size, size) : new Vector3(...size));

/** Saffron pennants, all moved by the same wind. Each place is [x, y, z, length]. */
export function pennants(places: [number, number, number, number][]) {
  const cloth = new PlaneGeometry(1, 1, 14, 4).translate(0.5, 0, 0);
  const material = new ShaderMaterial({
    side: DoubleSide, uniforms: { time: air.time, wind: air.wind, light: { value: new Color(1, 1, 1) }, glow: air.flood },
    vertexShader: /* glsl */ `
      uniform float time, wind;
      varying vec2 vUv;
      varying float vFold;
      void main() {
        vUv = uv;
        float seed = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z, t = time * (2.2 + wind * 1.6);
        vec3 p = position;
        // Two points at the fly, as a temple flag is cut.
        p.y *= 1.0 - 0.72 * p.x;
        p.y = p.y * 0.62 - p.x * 0.08 * (1.6 - wind);
        float wave = sin(p.x * 7.0 - t * 2.1 + seed) * 0.6 + sin(p.x * 12.0 - t * 3.3 + seed * 2.0 + p.y * 3.0) * 0.4;
        p.z += wave * 0.16 * p.x;
        p.y += sin(p.x * 5.0 - t * 1.7 + seed) * 0.07 * p.x;
        vFold = 0.86 + 0.3 * cos(p.x * 7.0 - t * 2.1 + seed);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 light;
      uniform float glow;
      varying vec2 vUv;
      varying float vFold;
      void main() {
        float edge = min(vUv.y, 1.0 - vUv.y);
        vec3 color = mix(vec3(0.95, 0.24, 0.02), vec3(1.0, 0.62, 0.05), 1.0 - smoothstep(0.03, 0.06, edge));
        gl_FragColor = vec4(color * vFold * (light + glow * vec3(0.34, 0.2, 0.1)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(cloth, material, places.length);
  places.forEach(([x, y, z, long], i) => mesh.setMatrixAt(i, at(x, y, z, long, -0.5)));
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  return { mesh, setLight(color: Color) { (material.uniforms.light.value as Color).copy(color); } };
}

/** Steps between two heights. They go down along +z, or along +x when `side` is given. */
function stairs(c: Carver, top: number, foot: number, from: number, to: number, steps: number, half: number, centre = 0, side = false) {
  const p = (along: number, across: number, y: number) => (side ? new Vector3(along, y, centre + across) : new Vector3(across + centre, y, along));
  const tread = (foot - top) / steps, rise = (from - to) / steps, front = side ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1), up = new Vector3(0, 1, 0);
  for (let i = 0; i < steps; i++) {
    const a = top + i * tread, y = from - i * rise, n = 0.03;
    // A rounded edge on every step catches the light.
    c.quad([p(a, -half, y), p(a, half, y), p(a + tread - n, half, y), p(a + tread - n, -half, y)], [up, up, up, up], [[-half, a], [half, a], [half, a + tread], [-half, a + tread]], [0.55, 0.55, 1, 1], false);
    const lean = up.clone().add(front).normalize();
    c.quad([p(a + tread - n, -half, y), p(a + tread - n, half, y), p(a + tread, half, y - n), p(a + tread, -half, y - n)], [lean, lean, lean, lean], [[-half, 0], [half, 0], [half, n], [-half, n]], [1, 1, 1, 1], false);
    c.quad([p(a + tread, -half, y - rise), p(a + tread, half, y - rise), p(a + tread, half, y - n), p(a + tread, -half, y - n)], [front, front, front, front], [[-half, y - rise], [half, y - rise], [half, y], [-half, y]], [0.55, 0.55, 0.95, 0.95], false);
  }
}

/** The mandir: three storeys of carved sandstone, five domes and a great spire, open inside. */
export function createMandir(kit: Kit) {
  const outside = new Group(), inside = new Group(), minis: Matrix4[] = [], golds: Mini[] = [], flags: [number, number, number, number][] = [];
  const c = new Carver();

  // The basement, the low walls between the pillars, the walls of the sanctum, and one eave round everything.
  c.loft(WALL, PLINTH);
  c.loft(WALL, LOW_WALL, { skip: (i) => solid(i) || door(i) });
  c.loft(WALL, STOREY, { skip: (i) => !solid(i) });
  c.loft(WALL, eaves(BEAM));
  for (const [x0, x1, z0, z1] of [[-5, 5, 27, 30], [-7, 7, 18, 27], [-10, 10, 5, 18], [-19, 19, -7, 5], [-10, 10, -27, -7]]) c.slab(x0, x1, z0, z1, ROOF);

  // The roofs step up towards the spire.
  const put = (x: number, y: number, z: number, size: number) => { minis.push(at(x, y, z, size)); };
  golds.push(dome(c, [0, HALL.nritya], ROOF, 5.3, 4.3));
  for (const s of [-1, 1]) { put(s * 4.2, ROOF, 29, 0.62); put(s * 6.1, ROOF, 26.1, 0.72); put(s * 6.1, ROOF, 19, 0.72); }
  put(0, ROOF, 29.1, 0.82);
  c.loft(rect(-8.1, 8.1, 5, 17.6), attic(ROOF, 1));
  let y = ROOF + atticTall(1);
  c.slab(-8.1, 8.1, 5, 17.6, y);
  golds.push(dome(c, [0, HALL.rang], y, 6.2, 5));
  for (const s of [-1, 1]) { put(s * 7.3, y, 16.8, 0.72); put(s * 7.3, y, 6.4, 0.72); for (const z of [17.1, 11.7, 6.2]) put(s * 9.2, ROOF, z, 0.68); }
  c.loft(rect(-9.4, 9.4, -7.4, 5), attic(ROOF, 2));
  y = ROOF + atticTall(2);
  c.slab(-9.4, 9.4, -7.4, 5, y);
  golds.push(dome(c, [0, HALL.sabha - 0.2], y, 7, 5.6));
  for (const s of [-1, 1]) {
    for (const z of [4.1, -6.4]) put(s * 8.5, y, z, 0.85);
    golds.push(dome(c, [s * HALL.side, HALL.sabha], ROOF, 4.5, 3.7));
    for (const z of [4.2, -6.2]) for (const x of [18.2, 10.9]) put(s * x, ROOF, z, 0.7);
  }

  // The sanctum and its spire, with half spires leaning against each side.
  const sanctum = WALL.filter(([x, z]) => z <= -7 && Math.abs(x) <= 10);
  c.loft(sanctum, attic(ROOF, 2));
  y = ROOF + atticTall(2);
  c.slab(-10, 10, -27, -7, y);
  const middleZ = -17, half = 8.3, tall = 23.5, plan = stepped([[0, 1], [0.3, 0.93], [0.52, 0.85], [0.74, 0.77]]), small = stepped([[0, 1], [0.4, 0.88], [0.68, 0.76]]);
  c.loft(moved(plan, half, 0, middleZ), [{ y, out: 0.9, band: 'lotus', shade: 0.6 }, { y: y + 0.3, out: 0.7, shade: 0.8 }, { y: y + 0.3, out: 0.62, band: 'niches', shade: 0.7 }, { y: y + 1.5, out: 0.62, shade: 0.9 }, { y: y + 1.5, out: 0.8, band: 'beads', shade: 1 }, { y: y + 1.65, out: 0.8, shade: 1 }, { y: y + 1.9, out: 0, shade: 0.7 }]);
  const base = y + 1.7, top = spire(c, plan, [0, middleZ], base, half, tall, 25, 28, 112);
  golds.push(top);
  for (let q = 0; q < 4; q++) {
    const dx = Math.round(Math.sin((q * Math.PI) / 2)), dz = Math.round(Math.cos((q * Math.PI) / 2)), out = (k: number, across = 0): Point => [dx * half * k + dz * half * across, middleZ + dz * half * k - dx * half * across];
    golds.push(spire(c, small, out(0.62), base, half * 0.5, tall * 0.74, 17, 18, 54));
    golds.push(spire(c, small, out(0.9), base, half * 0.36, tall * 0.5, 12, 14, 42));
    golds.push(spire(c, small, out(1.08), base, half * 0.24, tall * 0.31, 8, 12, 36));
    for (const s of [-1, 1]) {
      const [a, b] = out(0.98, s * 0.44), [d, e] = out(0.78, s * 0.42);
      put(a, base - 0.3, b, 0.98); put(d, base + 3.4, e, 0.98);
      const [f, g] = out(0.9, s * 0.72);
      put(f, base - 0.3, g, 0.82);
    }
    // Up each corner, one small spire over another.
    for (let k = 0; k < 5; k++) { const t = k * 0.145, lean = 0.83 * (1 - 0.76 * t ** 1.85), [a, b] = out(lean, lean); put(a, base - 0.2 + t * tall * 0.84, b, 1.12 - k * 0.09); }
  }
  c.finish(outside, kit.carved, kit.block);
  const crown = mini();
  repeat(outside, crown.geometries, [kit.carved, kit.block], minis);
  for (const m of minis) { const p = new Vector3(crown.top.x, crown.top.y, crown.top.z).applyMatrix4(m); golds.push({ x: p.x, y: p.y, z: p.z, size: crown.top.size * m.elements[0] * 1.25 }); }
  const large = golds.filter((g) => g.size > 1), little = golds.filter((g) => g.size <= 1);
  repeat(outside, [finialShape], [kit.gold], large.map((g) => at(g.x, g.y, g.z, g.size * 1.9)));
  repeat(outside, [smallFinial], [kit.gold], little.map((g) => at(g.x, g.y, g.z, g.size * 1.9)), false);
  for (const g of golds.slice(0, 6)) flags.push([g.x, g.y + g.size * 2.2, g.z, g === top ? 4.4 : 1.7]);
  const poles = new Carver();
  for (const [x, h, z, long] of flags) poles.turn([{ r: 0.012 * long + 0.02, y: h - long * 0.7, out: 0 }, { r: 0.008 * long + 0.015, y: h + long * 0.4, out: 0 }], [x, z], 6);
  poles.finish(outside, kit.gold, kit.gold, false);

  // Stairs, front and side, with stepped blocks beside them for the elephants to stand on.
  const s = new Carver();
  stairs(s, STAIR.top, STAIR.foot, F, T, STAIR.steps, STAIR.half);
  stairs(s, EXIT.top, EXIT.foot, F, T, EXIT.steps, EXIT.half, EXIT.z, true);
  const cheek = (x0: number, x1: number, z0: number, z1: number, high: number) => {
    const p = rect(x0, x1, z0, z1);
    s.loft(p, [{ y: T, out: 0.1, band: 'lines', shade: 0.6 }, { y: T + 0.3, out: 0.1, shade: 0.9 }, { y: T + 0.3, out: 0, band: high > T + 2 ? 'niches' : 'elephants', shade: 0.75 }, { y: high - 0.45, out: 0, shade: 0.95 }, { y: high - 0.45, out: 0.08, band: 'lotus', shade: 0.8 }, { y: high - 0.15, out: 0.16, shade: 1 }, { y: high, out: 0.16, shade: 1 }]);
    s.slab(x0 - 0.16, x1 + 0.16, z0 - 0.16, z1 + 0.16, high);
  };
  for (const k of [-1, 1]) {
    const x = (a: number, b: number): Point => (k > 0 ? [a, b] : [-b, -a]);
    for (const [z0, z1, high] of [[30.7, 33.4, F + 0.7], [33.6, 36.7, F - 0.7], [36.9, 40.6, F - 2.1]]) cheek(...x(5.05, 6.5), z0, z1, high);
    const [a, b] = k > 0 ? [EXIT.z + EXIT.half + 0.05, EXIT.z + EXIT.half + 1.2] : [EXIT.z - EXIT.half - 1.2, EXIT.z - EXIT.half - 0.05];
    for (const [x0, x1, high] of [[19.7, 23.2, F - 0.2], [23.4, 27.6, F - 2.2]]) cheek(x0, x1, a, b, high);
  }
  s.finish(outside, kit.carved, kit.paving);

  // Pillars: along the outline, and an eightfold ring under each dome.
  const pillars: Matrix4[] = [], inner: Matrix4[] = [], seen = new Set<string>();
  const stand = (x: number, z: number, turn = 0, list = pillars) => { const id = `${x.toFixed(1)},${z.toFixed(1)}`; if (!seen.has(id)) { seen.add(id); list.push(at(x, F, z, 1, turn)); } };
  WALL.forEach(([ax, az], i) => {
    if (solid(i) || (Math.abs(ax) === 10 && az === -7)) return;
    const [bx, bz] = WALL[(i + 1) % WALL.length], long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 3.1));
    for (let k = 0; k <= n; k++) {
      const x = mix(ax, bx, k / n), z = mix(az, bz, k / n);
      if (door(i) && k > 0 && k < n) continue;
      const inX = Math.sign(x) * Math.max(0, Math.abs(x) - 0.55), inZ = z >= 27 ? (z > 29 ? z - 0.55 : 26.45) : z >= 18 ? (z > 18 ? z : 17.45) : z >= 5 ? (z > 5 ? z : 4.45) : z <= -7 ? -6.45 : z;
      stand(inX, inZ);
    }
  });
  const ringOf = (x: number, z: number, r: number) => { for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2; stand(x + Math.sin(a) * r, z + Math.cos(a) * r, a, inner); } };
  const domes: [Point, number, Point][] = [[[0, HALL.nritya], 4.7, [7, 4.8]], [[0, HALL.rang], 5.6, [10, 6.3]], [[0, HALL.sabha], 5.7, [10, 6]], [[HALL.side, HALL.sabha], 4.1, [4.5, 6]], [[-HALL.side, HALL.sabha], 4.1, [4.5, 6]]];
  for (const [[x, z], r] of domes) ringOf(x, z, r);
  const shaft = pillar();
  repeat(outside, shaft, [kit.carved, kit.block], pillars);
  repeat(inside, shaft, [kit.carvedIn, kit.blockIn], inner);

  // Inside: floor, beams, ceilings, and a corbelled lotus dome over every hall.
  const n = new Carver(), marble = new Carver();
  for (const [x0, x1, z0, z1] of [[-5.4, 5.4, 27, 30.4], [-7.4, 7.4, 18, 27], [-10.4, 10.4, 5, 18], [-19.4, 19.4, -7, 5], [-9, 9, -20, -7]]) marble.slab(x0, x1, z0, z1, F + 0.006);
  n.loft(WALL, [{ y: BEAM, out: -1.1, band: 'creeper', shade: 0.8 }, { y: BEAM + 0.45, out: -1.1, shade: 0.8 }, { y: BEAM + 0.45, out: -1.16, band: 'beads', shade: 0.8 }, { y: CEILING, out: -1.16, shade: 0.7 }], { inward: true, skip: solid });
  n.slab(-5, 5, 27.6, 30, CEILING, true, 0.7);
  n.slab(-10, 10, 5, 5.4, CEILING, true, 0.7);
  for (const [[x, z], r, size] of domes) {
    n.collar([x, z], size, r + 0.25, CEILING, true, 0.75);
    const start = Math.PI / 8, ring = (a: number, h: number, band?: Ring['band'], shade = 0.85) => ({ r: a, y: h, out: 0, band, shade });
    n.turn([ring(r - 0.32, BEAM, undefined, 0.6), ring(r + 0.32, BEAM, undefined, 0.6), ring(r + 0.32, BEAM, 'creeper'), ring(r + 0.32, BEAM + 0.45, 'beads'), ring(r + 0.32, CEILING, undefined, 0.7)], [x, z], 8, { start, sharp: true });
    n.turn([ring(r - 0.32, BEAM, 'creeper'), ring(r - 0.32, BEAM + 0.45), ring(r - 0.36, BEAM + 0.45, 'beads'), ring(r - 0.36, CEILING), ring(r - 0.1, CEILING)], [x, z], 8, { start, sharp: true, inward: true });
    // Each course steps in over the last, as real corbelled domes do, up to a hanging lotus.
    const rings = [ring(r + 0.25, CEILING, 'lines', 0.7)], bands: [Ring['band'], number][] = [['lotus', 0.34], ['creeper', 0.45], ['beads', 0.16], ['niches', 0.95], ['lotus', 0.3], ['net', 0.42], ['lotus', 0.28], ['beads', 0.14]];
    let h = CEILING + 0.3, k = 1;
    rings.push(ring(r + 0.25, h));
    bands.forEach(([band, high], i) => { k = Math.cos(((i + 1) / 10.5) * (Math.PI / 2)) ** 0.8; rings.push(ring((r + 0.1) * k, h, band, 0.7), ring((r + 0.1) * k, h + high, undefined, 0.92)); h += high; });
    rings.push(ring(0.01, h, undefined, 0.9));
    n.turn(rings, [x, z], 40, { inward: true });
    n.turn([ring(0.001, h - 1.05), ring(0.12, h - 0.98), ring(0.1, h - 0.86), ring(0.28, h - 0.7, 'lotus'), ring(0.44, h - 0.42), ring(0.36, h - 0.34), ring(0.62, h - 0.16, 'lotus'), ring(0.8, h)], [x, z], 24, {});
  }
  const chamber = new Group();
  createSanctum(chamber, kit, n, marble);
  n.finish(inside, kit.carvedIn, kit.blockIn);
  marble.finish(inside, kit.carvedIn, kit.floorIn);
  inside.add(chamber);
  for (const part of inside.children) if (part instanceof Mesh && !(part instanceof InstancedMesh)) part.castShadow = part.material !== kit.floorIn;

  const pennant = pennants(flags);
  outside.add(pennant.mesh);
  return { outside, inside, pennant };
}

/** The room of the Ram Darbar: a gold doorway, carved walls and a high ceiling. */
function createSanctum(group: Group, kit: Kit, c: Carver, floor: Carver) {
  const z = -7.35, deep = -20, wide = 6.6, high = F + 7, doorWide = 2.5, doorHigh = F + 4.35;
  const panel = (x0: number, x1: number, y0: number, y1: number, at: number, front: number, band: Ring['band'], shade = 0.8) => c.loft([[x0, at], [x1, at], [x1, at - 0.01 * front], [x0, at - 0.01 * front]], [{ y: y0, out: 0, band, shade }, { y: y1, out: 0, shade }], { skip: (i) => i !== 0 });
  // The wall that faces the hall, on both sides of the doorway and over it.
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [doorWide + 0.9, 10] : [-10, -doorWide - 0.9];
    panel(a, b, F, F + 0.3, z + 0.12, 1, 'lines', 0.6); panel(a, b, F + 0.3, F + 0.9, z + 0.06, 1, 'elephants'); panel(a, b, F + 0.9, F + 2.1, z, 1, 'niches'); panel(a, b, F + 2.1, F + 2.25, z + 0.06, 1, 'beads');
    panel(a, b, F + 2.25, F + 3.45, z, 1, 'niches'); panel(a, b, F + 3.45, F + 3.9, z + 0.04, 1, 'creeper'); panel(a, b, F + 3.9, F + 4.5, z, 1, 'net', 0.7); panel(a, b, F + 4.5, CEILING, z + 0.08, 1, 'niches', 0.6);
  }
  panel(-doorWide - 0.9, doorWide + 0.9, doorHigh, CEILING, z, 1, 'net', 0.75);
  // Bands of gold round the opening, each set a little deeper than the last.
  const gold = new Carver();
  for (let k = 0; k < 4; k++) {
    const half = doorWide + 0.9 - k * 0.225, top = doorHigh + 0.62 - k * 0.15, at = z + 0.26 - k * 0.1, w = 0.225, band = (['creeper', 'beads', 'lotus', 'beads'] as const)[k];
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [half - w, half] : [-half, -half + w];
      const courses = Math.round((top - F) / 0.45), rise = (top - F) / courses;
      gold.loft(rect(a, b, at - 0.5, at), Array.from({ length: courses }, (_, i): Ring[] => [{ y: F + i * rise, out: 0, band: k % 2 ? 'beads' : 'creeper', shade: 0.8 }, { y: F + (i + 1) * rise, out: 0, shade: 1 }]).flat());
    }
    gold.loft(rect(-half, half, at - 0.5, at), [{ y: top - w * 0.9, out: 0, shade: 0.8 }, { y: top - w * 0.9, out: 0.001, band, shade: 1 }, { y: top, out: 0, shade: 1 }, { y: top, out: -0.2, shade: 1 }]);
  }
  gold.finish(group, kit.goldCarved, kit.goldIn);
  // The room itself.
  const room = rect(-wide, wide, deep, z - 0.2);
  const rows: Ring[] = [{ y: F, out: 0, band: 'lines', shade: 0.6 }, { y: F + 0.3, out: 0, band: 'elephants', shade: 0.8 }, { y: F + 0.9, out: 0, band: 'lotus', shade: 0.85 }, { y: F + 1.2, out: 0, band: 'niches', shade: 0.8 }, { y: F + 2.7, out: 0, band: 'beads', shade: 0.9 }, { y: F + 2.85, out: 0, band: 'niches', shade: 0.8 }, { y: F + 4.35, out: 0, band: 'creeper', shade: 0.85 }, { y: F + 4.9, out: 0, band: 'net', shade: 0.75 }, { y: F + 6.3, out: 0, band: 'lotus', shade: 0.7 }, { y: high, out: 0, shade: 0.55 }];
  c.loft(room, rows, { inward: true, skip: (i) => i === 2 });
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? [doorWide, wide] : [-wide, -doorWide]; c.loft([[a, z - 0.2], [b, z - 0.2], [b, z - 0.1], [a, z - 0.1]], rows, { skip: (i) => i !== 0 }); }
  c.loft([[-doorWide, z - 0.2], [doorWide, z - 0.2], [doorWide, z - 0.1], [-doorWide, z - 0.1]], [{ y: doorHigh, out: 0, band: 'net', shade: 0.7 }, { y: high, out: 0, shade: 0.6 }], { skip: (i) => i !== 0 });
  const mid: Point = [0, (z - 0.2 + deep) / 2 - 1], ring = (r: number, y: number, band?: Ring['band'], shade = 0.85) => ({ r, y, out: 0, band, shade });
  c.collar(mid, [wide, mid[1] - deep], 4.4, high, true, 0.6);
  c.slab(-wide, wide, mid[1] + (mid[1] - deep), z - 0.2, high, true, 0.6);
  c.turn([ring(4.4, high, 'lotus', 0.6), ring(4.4, high + 0.4), ring(4, high + 0.4, 'creeper'), ring(3.9, high + 0.9), ring(3.3, high + 0.9, 'lotus'), ring(3.2, high + 1.25), ring(2.4, high + 1.25, 'net'), ring(2.2, high + 1.8), ring(1.2, high + 1.8, 'lotus'), ring(1.1, high + 2.1), ring(0.01, high + 2.1)], mid, 36, { inward: true });
  void floor;
}
