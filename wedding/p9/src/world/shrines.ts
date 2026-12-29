import {
  AdditiveBlending, BufferGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, PlaneGeometry,
  Shape, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { Carver, rect, type Ring } from '../kit/carving.ts';
import type { Flames } from '../kit/fire.ts';
import { Garlands } from '../kit/garland.ts';
import { lampShape, Masonry, pillarShape, tallLampShape, turned } from '../kit/masonry.ts';
import { air, type Kit } from '../kit/stone.ts';
import { at } from './mandir.ts';

/** The outline of an arch from its left foot over the top to its right foot. `flame` cuts tongues of fire into it. */
function archLine(wide: number, foot: number, high: number, flame = 0, tips = 21): [number, number][] {
  const points: [number, number][] = [[-wide, 0], [-wide, foot]], steps = tips * 6;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI * (1 - i / steps), t = (i / 6) % 1, tongue = flame * Math.max(0, 1 - Math.abs(t - 0.5) * 2) ** 0.8;
    points.push([Math.cos(a) * (wide + tongue), foot + Math.sin(a) * (high + tongue)]);
  }
  return [...points, [wide, foot], [wide, 0]];
}
/** The golden frame of light that stands behind a murti. */
export function prabhavali(wide: number, foot: number, high: number, band: number, flame: number) {
  const outer = archLine(wide, foot, high, flame), inner = archLine(wide - band, foot, high - band).reverse();
  const shape = new Shape();
  outer.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  inner.forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 4 });
}

/** Velvet in folds, hanging from y = 0 down. */
function drape(wide: number, tall: number, folds: number, deep: number) {
  const cloth = new PlaneGeometry(wide, tall, folds * 8, 6).translate(0, -tall / 2, 0), p = cloth.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / wide + 0.5, y = -p.getY(i) / tall; p.setZ(i, Math.sin(x * folds * Math.PI * 2) * deep * (0.55 + 0.45 * y) + Math.sin(x * folds * 4.4 + 1) * deep * 0.25); }
  cloth.computeVertexNormals();
  return cloth;
}

const bellShape = turned([[0.02, 1], [0.05, 0.98], [0.05, 0.9], [0.16, 0.86], [0.27, 0.74], [0.31, 0.5], [0.36, 0.26], [0.47, 0.08], [0.5, 0], [0.46, 0.01], [0.33, 0.2], [0.02, 0.6]], 28, false, 3);
/** A brass bell on a chain. It hangs from its own origin, so turning it makes it swing. */
export function hangingBell(kit: Kit, chain: number, size: number) {
  const pivot = new Group(), body = new Mesh(bellShape, kit.goldIn), clapper = new Mesh(new SphereGeometry(0.09 * size, 12, 8), kit.goldIn), links = new InstancedMesh(new TorusGeometry(0.028, 0.008, 5, 10), kit.goldIn, Math.round(chain / 0.05));
  body.scale.setScalar(size);
  body.position.y = -chain - size;
  clapper.position.y = -chain - size * 0.98;
  for (let i = 0; i < links.count; i++) links.setMatrixAt(i, at(0, -i * 0.05 - 0.02, 0, [1, 1.25, 1], i % 2 ? 0 : Math.PI / 2));
  pivot.add(body, clapper, links);
  return { pivot, body };
}

/** A standing brass lamp with five flames. */
function samai(m: Masonry, kit: Kit, fire: Flames, origin: Vector3, facing: number, x: number, z: number, tall: number) {
  m.add(kit.goldIn, tallLampShape, x, 0, z, 0, tall);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2, r = 0.205 * tall, p = new Vector3(x + Math.sin(a) * r, 0.765 * tall, z + Math.cos(a) * r).applyAxisAngle(new Vector3(0, 1, 0), facing).add(origin);
    fire.light(p.x, p.y, p.z, 0.075);
  }
}
/** A row of small oil lamps. */
function diyas(m: Masonry, kit: Kit, fire: Flames, origin: Vector3, facing: number, places: [number, number, number][], size = 0.06) {
  for (const [x, y, z] of places) {
    m.add(kit.goldIn, lampShape, x, y, z, 0, size);
    const p = new Vector3(x, y + size * 1.05, z).applyAxisAngle(new Vector3(0, 1, 0), facing).add(origin);
    fire.light(p.x, p.y, p.z, 0.058);
  }
}
const across = (n: number, half: number, y: number, z: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [((i / (n - 1)) * 2 - 1) * half, y, z]);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The shrine of Ganesha, facing the middle of the hall. Its own +z is the way he looks. */
export function createGaneshShrine(kit: Kit, fire: Flames, origin: Vector3, facing: number) {
  const group = new Group(), m = new Masonry(), c = new Carver();
  group.position.copy(origin);
  group.rotation.y = facing;
  m.box(kit.marbleIn, 3.7, 0.2, 2.9, 0, 0, 0.1); m.box(kit.goldIn, 3.74, 0.035, 2.94, 0, 0.2, 0.1); m.box(kit.marbleIn, 3.1, 0.56, 2.3, 0, 0.235, 0); m.box(kit.goldIn, 3.24, 0.05, 2.44, 0, 0.795, 0); m.box(kit.velvetIn, 3.14, 0.075, 2.34, 0, 0.845, 0);
  m.box(kit.goldIn, 3.12, 0.05, 2.32, 0, 0.5, 0);
  // The wall behind him, the velvet, and the frame of light.
  c.loft(rect(-2.15, 2.15, -1.9, -1.42), [{ y: 0, out: 0.1, band: 'lines', shade: 0.6 }, { y: 0.3, out: 0.06, band: 'elephants', shade: 0.8 }, { y: 0.9, out: 0.02, band: 'lotus' }, { y: 1.2, out: 0, band: 'net', shade: 0.85 }, { y: 1.8, out: 0, band: 'net', shade: 0.85 }, { y: 2.4, out: 0, band: 'net', shade: 0.85 }, { y: 3, out: 0, band: 'creeper' }, { y: 3.5, out: 0 }]);
  m.add(kit.velvetIn, drape(2.7, 2.55, 11, 0.035), 0, 3.46, -1.32);
  m.add(kit.goldIn, prabhavali(1.22, 0.95, 1.28, 0.2, 0.13), 0, 0.92, -1.12);
  m.add(kit.goldIn, new TorusGeometry(0.62, 0.02, 8, 48), 0, 2.42, -1.06);
  for (const s of [-1, 1]) for (const z of [-1.28, 1.02]) m.add(kit.goldIn, pillarShape, s * 1.72, 0.2, z, 0, [0.85, 3.3, 0.85]);
  // A stone canopy, with a little spire at each corner.
  const roof: Ring[] = [{ y: 3.5, out: -1, shade: 0.7 }, { y: 3.5, out: 0, band: 'creeper', shade: 0.8 }, { y: 3.95, out: 0, shade: 0.8 }, { y: 3.95, out: 0.06, band: 'beads' }, { y: 4.1, out: 0.06, shade: 0.7 }, { y: 4.02, out: 0.36, shade: 0.9 }, { y: 4.1, out: 0.38 }, { y: 4.34, out: 0.05, band: 'lotus' }, { y: 4.62, out: 0.1 }, { y: 4.62, out: -1, shade: 0.7 }];
  c.loft(rect(-2, 2, -1.7, 1.3), roof);
  m.box(kit.velvetIn, 3.86, 0.03, 2.86, 0, 3.465, -0.2); m.box(kit.goldIn, 3.98, 0.05, 2.98, 0, 3.47, -0.2);
  for (const s of [-1, 1]) { samai(m, kit, fire, origin, facing, s * 1.62, 1.72, 1.5); }
  diyas(m, kit, fire, origin, facing, across(9, 1.42, 0.92, 1.04));
  // Modaks on a gold plate.
  m.add(kit.goldIn, turned([[0.001, 0.02], [0.2, 0.02], [0.24, 0.05], [0.25, 0.05], [0.21, 0], [0.001, 0]], 28), 0.98, 0.92, 0.66);
  const modak = turned([[0.001, 0], [0.04, 0.004], [0.052, 0.03], [0.036, 0.062], [0.008, 0.088], [0.001, 0.095]], 12);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 8 ? 0.13 : 0; m.add(kit.marbleIn, modak, 0.98 + Math.sin(a) * r, 0.945 + (i === 8 ? 0.05 : 0), 0.66 + Math.cos(a) * r); }
  m.finish(group, false);
  c.finish(group, kit.carvedIn, kit.blockIn, false);
  const g = new Garlands(1);
  for (let i = 0; i < 4; i++) g.swag(V(-1.9 + i * 0.95, 3.52, 1.36), V(-0.95 + i * 0.95, 3.52, 1.36), 0.3, 0.05, ['marigold', 'yellow']);
  for (let i = 0; i <= 4; i++) g.drop(V(-1.9 + i * 0.95, 3.52, 1.38), i % 4 ? 0.42 : 1.5, 0.05, ['marigold', 'rose', 'marigold', 'jasmine']);
  for (let i = 0; i < 5; i++) g.swag(V(-1.6 + i * 0.64, 0.8, 1.24), V(-0.96 + i * 0.64, 0.8, 1.24), 0.16, 0.036, ['rose', 'jasmine', 'marigold'], 4);
  g.finish(group, kit.indoor);
  const bells = [-1, 1].map((s) => { const bell = hangingBell(kit, 0.36, 0.42); bell.pivot.position.set(s * 1.24, 3.5, 1.1); group.add(bell.pivot); return bell; });
  return { group, bells };
}

/** The throne of the Ram Darbar, and the red curtain before it. Its origin is the floor under Ram. */
export function createDarbarShrine(kit: Kit, fire: Flames, origin: Vector3) {
  const group = new Group(), m = new Masonry();
  group.position.copy(origin);
  // Marble in three steps, edged with gold.
  const tier = (w: number, d: number, z: number, y0: number, y1: number) => { m.box(kit.marbleIn, w, y1 - y0 - 0.05, d, 0, y0, z); m.box(kit.goldIn, w + 0.06, 0.05, d + 0.06, 0, y1 - 0.05, z); };
  tier(8.2, 4.7, 0.55, 0, 0.24); tier(7.2, 3.7, 0.4, 0.24, 0.56); tier(6.6, 1.9, -0.35, 0.56, 1.18);
  m.box(kit.velvetIn, 6.3, 0.012, 1.7, 0, 1.18, -0.35);
  for (let i = 0; i < 9; i++) m.box(kit.goldIn, 0.05, 0.5, 0.04, -3 + i * 0.75, 0.6, 0.62);
  // The carpet that leads up to it.
  m.box(kit.velvetIn, 2.3, 0.012, 6.6, 0, 0, 6.1); for (const s of [-1, 1]) m.box(kit.goldIn, 0.07, 0.016, 6.6, s * 1.08, 0, 6.1);
  // Velvet, three arches of gold, and the sun of Ram's house behind his head.
  m.add(kit.velvetIn, drape(7.4, 5.2, 26, 0.045), 0, 6, -1.55);
  m.add(kit.goldIn, prabhavali(1.18, 2.1, 1.32, 0.17, 0.16), 0, 1.18, -1.26);
  for (const s of [-1, 1]) m.add(kit.goldIn, prabhavali(0.86, 1.86, 0.92, 0.13, 0.11), s * 1.86, 1.18, -1.3);
  const sun = new Shape(), rays = 32;
  for (let i = 0; i < rays * 2; i++) { const a = (i / (rays * 2)) * Math.PI * 2, r = i % 2 ? 0.56 : i % 4 ? 0.78 : 0.88; if (i) sun.lineTo(Math.sin(a) * r, Math.cos(a) * r); else sun.moveTo(0, r); }
  m.add(kit.goldIn, new ExtrudeGeometry(sun, { depth: 0.02, bevelSize: 0.01, bevelThickness: 0.02, bevelSegments: 1 }), 0, 3.42, -1.2);
  m.add(kit.goldIn, new TorusGeometry(0.52, 0.035, 8, 56), 0, 3.42, -1.13);
  for (const s of [-1, 1]) { m.add(kit.goldIn, pillarShape, s * 3.15, 1.18, 0.3, 0, [1.25, 3.7, 1.25]); m.add(kit.goldIn, pillarShape, s * 3.15, 1.18, -1.2, 0, [1.25, 3.7, 1.25]); }
  // The royal umbrella over Ram.
  m.add(kit.goldIn, turned([[0.001, 0.52], [0.03, 0.5], [0.05, 0.42], [0.03, 0.36], [0.2, 0.3], [0.5, 0.16], [0.72, 0], [0.7, -0.01], [0.46, 0.12], [0.001, 0.2]], 40), 0, 4.62, -0.35);
  const canopy = new Carver();
  canopy.loft(rect(-3.5, 3.5, -1.5, 0.55), [{ y: 4.88, out: -0.6, shade: 0.8 }, { y: 4.88, out: 0, band: 'creeper' }, { y: 5.33, out: 0 }, { y: 5.33, out: 0.08, band: 'beads' }, { y: 5.48, out: 0.08 }, { y: 5.4, out: 0.3 }, { y: 5.5, out: 0.3 }, { y: 5.72, out: 0.05, band: 'lotus' }, { y: 6.02, out: 0.12 }, { y: 6.02, out: -1 }]);
  canopy.finish(group, kit.goldCarved, kit.goldIn, false);
  m.box(kit.velvetIn, 6.86, 0.03, 1.94, 0, 4.845, -0.475); m.box(kit.goldIn, 6.96, 0.04, 2.03, 0, 4.855, -0.475);
  for (const s of [-1, 1]) { samai(m, kit, fire, origin, 0, s * 2.75, 2.65, 1.75); samai(m, kit, fire, origin, 0, s * 3.62, 1.5, 1.35); }
  diyas(m, kit, fire, origin, 0, across(17, 3.1, 1.18, 0.5)); diyas(m, kit, fire, origin, 0, [...across(7, 1, 0.56, 2.1).map(([x, y, z]): [number, number, number] => [x - 2.2, y, z]), ...across(3, 0.35, 0.56, 2.1).map(([x, y, z]): [number, number, number] => [x + 3, y, z])]);
  m.finish(group, false);
  const g = new Garlands(1);
  for (let i = 0; i < 7; i++) g.swag(V(-3.5 + i, 4.92, 0.64), V(-2.5 + i, 4.92, 0.64), 0.34, 0.055, ['marigold', 'yellow', 'rose']);
  for (let i = 0; i <= 7; i++) g.drop(V(-3.5 + i, 4.92, 0.66), i % 7 ? 0.5 : 2.2, 0.055, ['marigold', 'rose', 'marigold', 'jasmine']);
  for (let i = 0; i < 9; i++) g.swag(V(-3.3 + i * 0.7333, 1.12, 0.66), V(-2.5667 + i * 0.7333, 1.12, 0.66), 0.2, 0.042, ['rose', 'jasmine', 'marigold'], 4);
  g.finish(group, kit.indoor);

  // The curtain in the doorway: two halves that gather to the sides.
  const parda = new Group(), silk = drape(2.52, 4.3, 9, 0.07), hem = new MeshStandardMaterial({ color: '#ffbd4d', metalness: 0.9, roughness: 0.4, envMap: kit.indoor, envMapIntensity: 1.3, side: DoubleSide });
  const halves = [-1, 1].map((s) => {
    const half = new Group(), cloth = new Mesh(silk, kit.velvetIn);
    cloth.position.x = -s * 1.24;
    half.add(cloth);
    for (const y of [-4.18, -3.98]) { const edge = drape(2.52, y < -4 ? 0.14 : 0.04, 9, 0.07); const strip = new Mesh(edge, hem); strip.position.set(-s * 1.24, y, 0.006); half.add(strip); }
    half.position.x = s * 2.5;
    parda.add(half);
    return half;
  });
  /** 0 is closed, 1 is open. */
  const setCurtain = (open: number) => halves.forEach((half) => half.scale.set(1 - 0.84 * open, 1, 1 + 0.9 * open));
  setCurtain(0);
  return { group, parda, setCurtain };
}

/** A shaft of sunlight. It runs along its own -y, from the light down to y = 0. */
export function sunbeam(long: number, top: number, foot: number) {
  const mesh = new Mesh(new CylinderGeometry(top, foot, long, 28, 1, true).translate(0, long / 2, 0), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { power: { value: 0 }, time: air.time },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vE; void main() { vUv = uv; vec4 e = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform float power, time; varying vec2 vUv; varying vec3 vN, vE; void main() { float edge = pow(abs(dot(vN, vE)), 1.6); float dust = 0.85 + 0.15 * sin(vUv.x * 40.0 + time * 0.7) * sin(vUv.y * 9.0 - time * 0.4); gl_FragColor = vec4(vec3(1.0, 0.84, 0.52) * power * edge * dust * mix(1.0, 0.35, vUv.y) * 0.5, 1.0); }',
  }));
  mesh.renderOrder = 7;
  return { mesh, setPower(k: number) { mesh.material.uniforms.power.value = k; mesh.visible = k > 0.002; } };
}
/** A soft round glow that always faces the guest. */
export function glow(size: number, color: string) {
  const mesh = new Mesh<BufferGeometry, ShaderMaterial>(new PlaneGeometry(1, 1), new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, uniforms: { power: { value: 0 }, size: { value: size }, color: { value: new Color(color) } },
    vertexShader: 'uniform float size; varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; vec4 e = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); e.xy += vUv * size; gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform float power; uniform vec3 color; varying vec2 vUv; void main() { float r = length(vUv), ray = pow(max(0.0, 1.0 - abs(vUv.x)), 24.0) + pow(max(0.0, 1.0 - abs(vUv.y)), 24.0); gl_FragColor = vec4(color * power * (pow(max(0.0, 1.0 - r), 3.0) * 1.2 + ray * 0.16 * max(0.0, 1.0 - r)), 1.0); }',
  }));
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return { mesh, setPower(k: number) { mesh.material.uniforms.power.value = k; mesh.visible = k > 0.002; } };
}
