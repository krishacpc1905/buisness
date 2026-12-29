import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  MeshBasicMaterial, PlaneGeometry, Points, Quaternion, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, SpotLight, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Place } from '../actors/actor.ts';
import { clamp, random, ramp } from '../engine/math.ts';
import { createSurface } from '../engine/surface.ts';

const [BACK, FRONT, BAY] = [-34, 30, 6.4];
/** Half of the hall's cross-section, from the foot of the wall to the ridge. */
const SIDE: [number, number][] = [[19.5, 0], [19.5, 4], [19.5, 8], [19.2, 10.4], [17.9, 12.5], [15.4, 14.3], [12, 15.8], [8, 16.9], [4, 17.5], [0, 17.7]];
const HALL: [number, number][] = [...SIDE, ...SIDE.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
const UP = new Vector3(0, 1, 0);

/** Collects simple solids that share a material, so each material is drawn once. */
function createYard() {
  const piles = new Map<Material, BufferGeometry[]>();
  const add = (material: Material, geometry: BufferGeometry, color = '#ffffff') => {
    const solid = geometry.index ? geometry.toNonIndexed() : geometry, tint = new Color(color), n = solid.attributes.position.count, paint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) tint.toArray(paint, i * 3);
    solid.setAttribute('color', new Float32BufferAttribute(paint, 3));
    for (const name of Object.keys(solid.attributes)) if (!['position', 'normal', 'color'].includes(name)) solid.deleteAttribute(name);
    (piles.get(material) ?? piles.set(material, []).get(material)!).push(solid);
  };
  return {
    add,
    box(material: Material, size: [number, number, number], at: [number, number, number], color?: string, turn = 0) { add(material, new BoxGeometry(...size).rotateY(turn).translate(...at), color); },
    rod(material: Material, from: Vector3, to: Vector3, r: number, color?: string, sides = 8) {
      const way = to.clone().sub(from), g = new CylinderGeometry(r, r, way.length(), sides).applyQuaternion(new Quaternion().setFromUnitVectors(UP, way.clone().normalize()));
      add(material, g.translate(...from.clone().add(to).multiplyScalar(0.5).toArray()), color);
    },
    build(into: Group) {
      for (const [material, parts] of piles) { const mesh = new Mesh(mergeGeometries(parts), material); mesh.castShadow = mesh.receiveShadow = !(material as ShaderMaterial).isShaderMaterial && !(material as MeshBasicMaterial).isMeshBasicMaterial; into.add(mesh); }
    },
  };
}

const sky = (reduced: boolean) => new ShaderMaterial({
  side: BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: reduced ? 40 : 0 } },
  vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * viewMatrix * vec4(position * 1.0 + vec3(0.0, 0.0, 0.0), 1.0); }',
  fragmentShader: `varying vec3 vWay; uniform float uTime;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float cloud(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.07 + 7.1; a *= 0.5; } return s; }
    void main() {
      vec3 way = normalize(vWay); float h = max(way.y, 0.0);
      vec2 p = way.xz / (h + 0.16) * 0.85 + vec2(uTime * 0.012, 0.0);
      float c = cloud(p + cloud(p * 1.7) * 0.7);
      vec3 low = vec3(1.75, 1.46, 1.08), high = vec3(0.24, 0.40, 0.56);
      vec3 clear = mix(low, high, smoothstep(0.0, 0.34, h));
      vec3 col = mix(clear, mix(vec3(0.13, 0.19, 0.25), vec3(1.15, 1.05, 0.92), smoothstep(0.46, 0.70, c)), smoothstep(0.34, 0.55, c) * smoothstep(0.02, 0.16, h) * 0.92);
      gl_FragColor = vec4(col * 0.72, 1.0);
    }`,
});

export function createHangar(scene: Scene, reduced: boolean) {
  const group = new Group(), yard = createYard(), rnd = random(7);
  scene.add(group);
  const steel = createSurface({ vertexColors: true, metalness: 0.55, roughness: 0.52, scale: 0.4, dirt: 0.75 });
  const paint = createSurface({ vertexColors: true, metalness: 0.05, roughness: 0.5, scale: 0.55, dirt: 0.8 });
  const sheet = createSurface({ color: '#66737a', metalness: 0.35, roughness: 0.56, scale: 0.16, dirt: 0.8, waves: 2.6, along: new Vector3(0, 0, 1), side: DoubleSide });
  const boxed = createSurface({ vertexColors: true, metalness: 0.25, roughness: 0.55, scale: 0.35, dirt: 0.85, waves: 3.4, along: new Vector3(0, 0, 1) });
  const wall = createSurface({ color: '#5b676d', metalness: 0.35, roughness: 0.58, scale: 0.16, dirt: 0.8, waves: 2.2, along: new Vector3(1, 0, 0), side: DoubleSide });
  const glass = new MeshBasicMaterial({ side: DoubleSide, color: new Color(1.9, 2.25, 2.4) });
  const lamp = new MeshBasicMaterial({ color: new Color(16, 11.4, 6.4) });
  const tube = new MeshBasicMaterial({ color: new Color(3.4, 3.1, 2.4) });

  // ---------------------------------------------------------------- the shell and its ribs
  const skin: number[] = [], roofGlass: number[] = [];
  const quad = (into: number[], a: Vector3, b: Vector3, c: Vector3, d: Vector3) => into.push(...[a, b, c, a, c, d].flatMap((v) => v.toArray()));
  const lit = (bay: number, k: number) => bay % 2 === 1 && (k === 6 || k === 11);
  for (let bay = 0; bay < 10; bay++) for (let k = 0; k < HALL.length - 1; k++) {
    const [z0, z1] = [BACK + bay * BAY, BACK + (bay + 1) * BAY], [[x0, y0], [x1, y1]] = [HALL[k], HALL[k + 1]];
    if (lit(bay, k)) quad(roofGlass, new Vector3(x0, y0, z0 + 0.6), new Vector3(x0, y0, z1 - 0.6), new Vector3(x1, y1, z1 - 0.6), new Vector3(x1, y1, z0 + 0.6));
    quad(skin, new Vector3(x0 * 1.006, y0 + 0.04, z0), new Vector3(x0 * 1.006, y0 + 0.04, z1), new Vector3(x1 * 1.006, y1 + 0.04, z1), new Vector3(x1 * 1.006, y1 + 0.04, z0));
  }
  const flat = (points: number[], material: Material) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(points, 3)); g.computeVertexNormals(); const mesh = new Mesh(g, material); group.add(mesh); return mesh; };
  // What stands in front is drawn first, so hidden parts of the shell and the sky cost nothing.
  const shell = flat(skin, sheet); shell.receiveShadow = true; shell.renderOrder = 2;
  flat(roofGlass, glass).renderOrder = 2;

  const beams: Matrix4[] = [], one = new Vector3(), turn = new Quaternion();
  const beam = (from: Vector3, to: Vector3, w: number, d = w) => { const way = to.clone().sub(from); beams.push(new Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), turn.clone().setFromUnitVectors(UP, way.clone().normalize()), one.clone().set(w, way.length() + w * 0.5, d))); };
  const inner = HALL.map(([x, y], i) => { const [px, py] = HALL[Math.max(0, i - 1)], [nx, ny] = HALL[Math.min(HALL.length - 1, i + 1)], long = Math.hypot(nx - px, ny - py); return [x - (ny - py) / long * 0.95, y + (nx - px) / long * 0.95]; });
  for (let i = 0; i <= 10; i++) {
    const z = BACK + i * BAY + (i === 0 ? 0.35 : i === 10 ? -0.35 : 0);
    const [out, inn] = [HALL.map(([x, y]) => new Vector3(x * 0.992, y, z)), inner.map(([x, y]) => new Vector3(x, Math.max(0, y), z))];
    for (let k = 0; k < HALL.length - 1; k++) {
      beam(out[k], out[k + 1], 0.2, 0.34); beam(inn[k], inn[k + 1], 0.17, 0.3);
      beam(k % 2 ? out[k] : inn[k], k % 2 ? inn[k + 1] : out[k + 1], 0.09); beam(out[k + 1], inn[k + 1], 0.09);
    }
    for (const s of [-1, 1]) yard.box(paint, [1.7, 0.55, 0.9], [19 * s, 0.27, z], '#8b8d88');
  }
  for (let k = 1; k < HALL.length - 1; k++) beam(new Vector3(HALL[k][0] * 0.985, HALL[k][1] - 0.12, BACK), new Vector3(HALL[k][0] * 0.985, HALL[k][1] - 0.12, FRONT), 0.13, 0.13);
  const ribs = new InstancedMesh(new BoxGeometry(1, 1, 1), createSurface({ color: '#3f4a50', metalness: 0.6, roughness: 0.5, scale: 0.35, dirt: 0.75 }), beams.length);
  beams.forEach((m, i) => ribs.setMatrixAt(i, m));
  ribs.receiveShadow = true;
  group.add(ribs);

  // ---------------------------------------------------------------- the end walls and the open door
  const outline = new Shape(HALL.map(([x, y]) => new Vector2(x, y))), hole = new Shape([[-13, 0], [-13, 12], [13, 12], [13, 0]].map(([x, y]) => new Vector2(x, y)));
  const closed = new Mesh(new ShapeGeometry(outline), wall); closed.position.z = FRONT; closed.renderOrder = 2; group.add(closed);
  const open = outline.clone(); open.holes.push(hole);
  const gate = new Mesh(new ShapeGeometry(open), wall); gate.position.z = BACK; gate.renderOrder = 2; group.add(gate);
  yard.box(steel, [27, 0.8, 0.9], [0, 12.4, BACK + 0.4], '#39434a');
  for (const [x, z] of [[-10.6, 0.55], [-12.2, 1.05], [11.2, 0.55], [12.6, 1.05]]) {
    yard.box(boxed, [6.2, 11.9, 0.18], [x, 6, BACK + z], '#6d7a7f');
    for (const y of [0.4, 3.2, 6, 8.8, 11.6]) yard.box(steel, [6.2, 0.22, 0.34], [x, y, BACK + z], '#4a565d');
    for (const dx of [-3, 0, 3]) yard.box(steel, [0.2, 11.9, 0.34], [x + dx, 6, BACK + z], '#4a565d');
  }
  // The bay number, painted across the door leaves long ago.
  const board = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), pen = board.getContext('2d')!;
  const number = new CanvasTexture(board), face = '700 560px "Instrument Sans Variable"';
  document.fonts.load(face, '6').catch(() => []).then(() => { Object.assign(pen, { fillStyle: '#fff', font: `${face}, sans-serif`, textAlign: 'center', textBaseline: 'middle' }); pen.fillText('6', 256, 292); number.needsUpdate = true; });
  const painted = createSurface({ color: '#d9d2c0', map: number, transparent: true, metalness: 0, roughness: 0.6, scale: 0.35, dirt: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const x of [-12.2, 12.6]) { const plate = new Mesh(new PlaneGeometry(4.6, 5.6), painted); plate.position.set(x, 5.9, BACK + 1.24); group.add(plate); }
  const dome = new Mesh(new SphereGeometry(180, 32, 20), sky(reduced));
  dome.frustumCulled = false; dome.renderOrder = 3;
  group.add(dome);
  // The airfield beyond: low sheds, masts and two rows of runway lights.
  const far = new MeshBasicMaterial({ color: new Color(0.60, 0.65, 0.67), fog: false });
  for (const [x, z, w, h] of [[-46, -230, 50, 6], [-8, -240, 22, 4], [34, -236, 46, 7], [80, -200, 16, 10]]) yard.box(far, [w, h, 18], [x, h / 2, z]);
  for (const [x, z, h] of [[-26, -92, 24], [30, -104, 28]]) yard.rod(far, new Vector3(x, 0, z), new Vector3(x, h, z), 0.28);
  const beads: Matrix4[] = [];
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) beads.push(new Matrix4().setPosition(s * 8.5, 0.18, BACK - 6 - i * 5.5));
  const runway = new InstancedMesh(new SphereGeometry(0.13, 8, 6), new MeshBasicMaterial({ color: new Color(9, 7.4, 4.6) }), beads.length);
  beads.forEach((m, i) => runway.setMatrixAt(i, m)); group.add(runway);

  // ---------------------------------------------------------------- walkways
  const rails: Matrix4[] = [];
  const rail = (from: Vector3, to: Vector3, w: number) => { const way = to.clone().sub(from); rails.push(new Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), turn.clone().setFromUnitVectors(UP, way.clone().normalize()), new Vector3(w, way.length(), w))); };
  for (const s of [-1, 1]) {
    yard.box(steel, [2, 0.14, FRONT - BACK - 1], [17.3 * s, 5.3, (FRONT + BACK) / 2], '#525d62');
    yard.box(paint, [0.06, 0.2, FRONT - BACK - 1], [16.28 * s, 5.45, (FRONT + BACK) / 2], '#b0822a');
    for (const h of [0.55, 1.1]) rail(new Vector3(16.3 * s, 5.37 + h, BACK + 0.5), new Vector3(16.3 * s, 5.37 + h, FRONT - 0.5), 0.05);
    for (let z = BACK + 1; z < FRONT; z += 1.6) rail(new Vector3(16.3 * s, 5.3, z), new Vector3(16.3 * s, 6.47, z), 0.05);
    for (let i = 1; i < 10; i++) { const z = BACK + i * BAY; rail(new Vector3(16.4 * s, 5.2, z), new Vector3(18.5 * s, 3.4, z), 0.12); yard.box(tube, [0.09, 0.07, 2.4], [16.5 * s, 5.16, z + 3.2]); }
    for (const [y, r] of [[8.6, 0.16], [9.1, 0.1], [3.1, 0.12]]) yard.rod(steel, new Vector3(18.3 * s, y, BACK + 1), new Vector3(18.3 * s, y, FRONT - 1), r, r > 0.15 ? '#8c5b3a' : '#59656b');
  }
  const railing = new InstancedMesh(new BoxGeometry(1, 1, 1), createSurface({ color: '#59646a', metalness: 0.6, roughness: 0.45, dirt: 0.6 }), rails.length);
  rails.forEach((m, i) => railing.setMatrixAt(i, m)); group.add(railing);

  // ---------------------------------------------------------------- things on the floor
  const container = (x: number, y: number, z: number, color: string, turned = 0) => {
    yard.box(boxed, [2.44, 2.5, 6.06], [x, y + 1.27, z], color, turned);
    for (const [dx, dz] of [[-1.2, -3], [1.2, -3], [-1.2, 3], [1.2, 3]]) { const p = new Vector3(dx, 0, dz).applyAxisAngle(UP, turned); yard.box(steel, [0.16, 2.6, 0.16], [x + p.x, y + 1.3, z + p.z], '#3d464b', turned); }
  };
  container(-14, 0, -17, '#71433a'); container(-14, 2.62, -16.4, '#5d6d72'); container(-14.4, 0, -9.6, '#8a7338'); container(-14, 0, -25, '#4d6066', 0.06); container(14.6, 0, -24.4, '#5b6b70'); container(14.4, 2.62, -24.6, '#7c4636', 0.05);
  // An engine on its cradle.
  const nacelle = new LatheGeometry([[0.95, -2.1], [1.42, -2], [1.62, -1.5], [1.6, 0.2], [1.36, 1.5], [0.98, 2.2], [0.9, 2.1], [1.2, 1.4], [1.42, 0], [1.4, -1.5], [1.24, -1.9], [0.95, -2.1]].map(([r, y]) => new Vector2(r, y)), 40);
  const engine = (g: BufferGeometry, material: Material, color: string) => yard.add(material, g.rotateX(Math.PI / 2).rotateY(-0.5).translate(11.6, 2.35, -9.4), color);
  engine(nacelle, paint, '#9b9d97');
  engine(new LatheGeometry([[0, 1.1], [0.34, 1], [0.46, 0.4], [0.46, -1.2], [0, -1.9]].map(([r, y]) => new Vector2(r, y)).reverse(), 24), steel, '#70777a');
  engine(new CylinderGeometry(1.645, 1.645, 0.22, 40, 1, true).translate(0, -0.9, 0), paint, '#b14f22');
  for (let i = 0; i < 22; i++) engine(new BoxGeometry(0.95, 0.05, 0.26).rotateX(0.6).translate(0.9, -1.35, 0).rotateY((i / 22) * Math.PI * 2), steel, '#9aa2a5');
  for (const dz of [-1.1, 1.1]) for (const s of [-1, 1]) { const p = new Vector3(s * 1.15, 0, dz).applyAxisAngle(UP, -0.5); yard.rod(steel, new Vector3(11.6 + p.x * 1.25, 0.12, -9.4 + p.z), new Vector3(11.6 + p.x * 0.75, 1.35, -9.4 + p.z), 0.08, '#b0822a'); }
  yard.box(steel, [3.1, 0.16, 0.2], [11.6, 0.12, -8.4], '#b0822a', -0.5); yard.box(steel, [3.1, 0.16, 0.2], [11.6, 0.12, -10.4], '#b0822a', -0.5);
  // Tool chests, drums, crates and a trolley.
  const chest = (x: number, z: number, color: string, a: number) => { yard.box(paint, [1.5, 0.95, 0.62], [x, 0.62, z], color, a); for (let i = 0; i < 4; i++) { const p = new Vector3(0, 0, 0.32).applyAxisAngle(UP, a); yard.box(steel, [1.36, 0.02, 0.03], [x + p.x, 0.32 + i * 0.21, z + p.z], '#22282b', a); } yard.box(steel, [1.56, 0.05, 0.68], [x, 1.12, z], '#3b4449', a); };
  chest(-8.6, -4.4, '#7b3a2b', 0.7); chest(9.2, 2.2, '#3f5a63', -1.2); chest(-9.4, 6.4, '#8a7338', 1.3);
  for (const [x, z, c] of [[-10.3, -6.1, '#3f5a63'], [-11, -5.4, '#7b3a2b'], [-10.9, -6.6, '#5b6468'], [9.6, -14.6, '#8a7338'], [10.4, -15, '#5b6468']] as const) { yard.add(paint, new CylinderGeometry(0.3, 0.3, 0.88, 20).translate(x, 0.44, z), c); for (const y of [0.3, 0.6]) yard.add(steel, new TorusGeometry(0.303, 0.014, 6, 20).rotateX(Math.PI / 2).translate(x, y, z), '#4a5357'); }
  for (let i = 0; i < 9; i++) { const s = 0.6 + rnd() * 0.6; yard.box(paint, [s * 1.3, s, s], [-12.6 + rnd() * 2.2, s / 2, -1.5 + i * 1.5 + rnd()], ['#6b6452', '#565f63', '#7a6a45'][i % 3], rnd() * 0.6 - 0.3); }
  // A travelling crane with its hook.
  yard.box(paint, [31, 1, 0.7], [0, 12.6, -13], '#a87a24'); yard.box(steel, [2, 0.8, 1.5], [-5.2, 11.8, -13], '#3b4449');
  for (const dx of [-0.16, 0.16]) yard.rod(steel, new Vector3(-5.2 + dx, 7.6, -13), new Vector3(-5.2 + dx, 11.6, -13), 0.02, '#2a3033');
  yard.box(paint, [0.5, 0.6, 0.34], [-5.2, 7.4, -13], '#a87a24'); yard.add(steel, new TorusGeometry(0.24, 0.06, 8, 20, 4.6).translate(-5.2, 6.86, -13), '#3b4449');
  // Floodlights on stands. The big warm one lights the pad.
  const heads: Vector3[] = [];
  for (const [x, y, z] of [[7.6, 4.7, 5.4], [-8.4, 4.1, 2.6]]) {
    const head = new Vector3(x, y, z), way = new Vector3(0, 1.2, 0).sub(head).normalize(), a = Math.atan2(way.x, way.z);
    heads.push(head);
    yard.rod(steel, new Vector3(x, 0.4, z), new Vector3(x, y, z), 0.05, '#4a5357');
    for (let i = 0; i < 3; i++) { const b = (i / 3) * Math.PI * 2; yard.rod(steel, new Vector3(x, 0.9, z), new Vector3(x + Math.sin(b) * 0.85, 0.03, z + Math.cos(b) * 0.85), 0.035, '#4a5357'); }
    for (const s of [-0.34, 0.34]) for (const h of [0, 0.42]) {
      const p = head.clone().add(new Vector3(s, h, 0).applyAxisAngle(UP, a)), tip = Math.asin(-way.y);
      yard.add(steel, new BoxGeometry(0.6, 0.36, 0.2).rotateX(tip).rotateY(a).translate(...p.toArray()), '#2b3235');
      yard.add(lamp, new PlaneGeometry(0.5, 0.27).translate(0, 0, 0.105).rotateX(tip).rotateY(a).translate(...p.toArray()));
    }
  }

  // The earthing mast that takes the discharge, with its cable and two cable ramps to step over.
  const mark = new Vector3(5.6, 2.96, -4.6), copper = createSurface({ color: '#b4683a', metalness: 1, roughness: 0.3, dirt: 0.5, bump: 0.5 });
  yard.box(steel, [1.3, 0.3, 1.3], [mark.x, 0.15, mark.z], '#3b4449', 0.3); yard.box(paint, [0.8, 0.75, 0.8], [mark.x, 0.65, mark.z], '#a87a24', 0.3);
  yard.rod(steel, new Vector3(mark.x, 1, mark.z), new Vector3(mark.x, 2.7, mark.z), 0.07, '#8d979a', 14);
  for (let i = 0; i < 8; i++) yard.add(paint, new CylinderGeometry(0.2 - i * 0.008, 0.25 - i * 0.008, 0.07, 26).translate(mark.x, 1.16 + i * 0.175, mark.z), '#6d3f2b');
  const ball = new Mesh(new SphereGeometry(0.25, 32, 20), copper); ball.position.copy(mark); ball.castShadow = true; group.add(ball);
  const ramps = [{ x0: 3.1, x1: 10.8, z0: 0.35, z1: 1.45 }, { x0: -2.05, x1: -0.95, z0: -11, z1: -3 }];
  const ridge = (d: number) => 0.085 * ramp(0, 0.34, d);
  const ground = (x: number, z: number) => ramps.reduce((h, r) => (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 ? Math.max(h, ridge(r.x1 - r.x0 > r.z1 - r.z0 ? Math.min(z - r.z0, r.z1 - z) : Math.min(x - r.x0, r.x1 - x))) : h), 0);
  for (const r of ramps) {
    const flatwise = r.x1 - r.x0 > r.z1 - r.z0, long = flatwise ? r.x1 - r.x0 : r.z1 - r.z0, wide = flatwise ? r.z1 - r.z0 : r.x1 - r.x0, n = Math.round(long);
    for (let i = 0; i < n; i++) {
      const slab = new BoxGeometry(wide, 0.085, long / n - 0.02, 14, 1, 1), p = slab.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setY(k, ridge(wide / 2 - Math.abs(p.getX(k))) - 0.0425);
      slab.computeVertexNormals(); slab.translate(0, 0.0425, -long / 2 + (i + 0.5) * (long / n));
      const lid = new BoxGeometry(wide * 0.34, 0.012, long / n - 0.05).translate(0, 0.088, -long / 2 + (i + 0.5) * (long / n));
      for (const [g, c] of [[slab, '#24282a'], [lid, '#a87a24']] as const) yard.add(paint, (flatwise ? g.rotateY(Math.PI / 2) : g).translate((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2), c);
    }
  }
  const cable = (points: [number, number, number][], r: number, color: string) => yard.add(paint, new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), points.length * 14, r, 7), color);
  cable([[mark.x + 0.4, 0.35, mark.z], [7.6, 0.05, -4], [8.2, 0.05, -1], [10.8, 0.05, 0.9], [13, 0.05, 1.8], [16, 0.05, 0.6], [18.4, 0.6, 0]], 0.045, '#1c2022');
  cable([[mark.x - 0.4, 0.3, mark.z], [3, 0.04, -7.4], [-1.5, 0.04, -11], [-1.7, 0.04, -12.6], [-6, 0.04, -13], [-10.6, 0.04, -11.2], [-13.2, 0.4, -12.8]], 0.045, '#1c2022');
  cable([[7.6, 0.3, 5.4], [9.5, 0.04, 6.6], [12, 0.04, 5.6], [16, 0.04, 6.4], [18.4, 0.6, 6]], 0.03, '#8c4a26');
  for (let i = 0; i < 4; i++) cable([[-19 + i * 3, 13.2, -20 + i * 9], [-6 + i * 2, 11.2 - i * 0.4, -18 + i * 9], [8, 12.6, -20 + i * 9], [18.5, 11, -18 + i * 9]], 0.035, '#1c2022');
  yard.build(group);

  // ---------------------------------------------------------------- air
  const shaft = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime: { value: 0 }, uTint: { value: new Color('#a9c6d2') } },
    vertexShader: 'attribute vec2 uv2; varying vec2 vAt; varying vec3 vSpot, vN; void main() { vAt = uv2; vSpot = position; vN = normalize(normalMatrix * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; }',
    fragmentShader: `varying vec2 vAt; varying vec3 vSpot, vN; uniform float uTime; uniform vec3 uTint;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float edge = smoothstep(0.0, 0.42, vAt.x) * smoothstep(1.0, 0.58, vAt.x), fall = pow(clamp(1.0 - vAt.y, 0.0, 1.0), 1.35) * smoothstep(0.0, 0.03, vAt.y);
        float drift = 0.55 + 0.45 * noise(vec2(vAt.x * 5.0 + vSpot.z * 0.3, vSpot.y * 0.28 - uTime * 0.07)) + 0.3 * noise(vSpot.zy * 1.1 + uTime * 0.05);
        gl_FragColor = vec4(uTint * edge * fall * drift * 0.13, 1.0);
      }`,
  });
  const rays: number[] = [], rayUv: number[] = [];
  for (let bay = 1; bay < 10; bay += 2) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    // Four thin sheets of light make one soft shaft.
    const z = BACK + bay * BAY + 0.9 + i * 1.5, [x0, x1] = [8 * s, 12 * s], slip = 5.4;
    const at = [[x0, 16.8, z], [x1, 15.7, z], [x1 + slip, 0.2, z + 5.5], [x0 + slip, 0.2, z + 5.5]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { rays.push(...at[k]); rayUv.push(...uv[k]); }
  }
  const beamsOfLight = new BufferGeometry();
  beamsOfLight.setAttribute('position', new Float32BufferAttribute(rays, 3)); beamsOfLight.setAttribute('uv2', new Float32BufferAttribute(rayUv, 2)); beamsOfLight.computeVertexNormals();
  const shafts = new Mesh(beamsOfLight, shaft); shafts.frustumCulled = false; shafts.renderOrder = 5; group.add(shafts);
  // Haze that catches the light of the door, in layers so that the body stands inside it.
  const haze = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: shaft.uniforms.uTime },
    vertexShader: 'varying vec3 vSpot; varying vec2 vAt; void main() { vAt = uv; vSpot = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vSpot, 1.0); }',
    fragmentShader: `varying vec3 vSpot; varying vec2 vAt; uniform float uTime;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 p = vSpot.xy * vec2(0.16, 0.24) + vec2(uTime * 0.03, vSpot.z);
        float n = noise(p) * 0.6 + noise(p * 2.3 - uTime * 0.02) * 0.4;
        float shape = exp(-pow(vSpot.x / 13.0, 2.0)) * exp(-pow((vSpot.y - 3.2) / 6.2, 2.0)) * smoothstep(0.0, 1.4, vSpot.y + 0.3);
        gl_FragColor = vec4(vec3(0.60, 0.72, 0.76) * shape * (0.25 + n) * 0.075, 1.0);
      }`,
  });
  for (const z of [-31, -26, -21, -15.5, -10, -5.5]) { const layer = new Mesh(new PlaneGeometry(38, 17), haze); layer.position.set(0, 8.2, z); layer.renderOrder = 4; group.add(layer); }
  // Dust in the air.
  const motes = 520, seeds = new Float32Array(motes * 4);
  for (let i = 0; i < motes; i++) seeds.set([(rnd() - 0.5) * 26, rnd() * 9, (rnd() - 0.5) * 34 - 4, rnd()], i * 4);
  const specks = new BufferGeometry(); specks.setAttribute('position', new Float32BufferAttribute(new Float32Array(motes * 3), 3)); specks.setAttribute('seed', new Float32BufferAttribute(seeds, 4));
  const mote = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: shaft.uniforms.uTime, uSize: { value: 800 } },
    vertexShader: `attribute vec4 seed; uniform float uTime, uSize; varying float vBright;
      void main() { vec3 p = seed.xyz + vec3(sin(uTime * 0.11 + seed.w * 40.0) * 0.9, mod(seed.w * 9.0 - uTime * 0.05, 9.0) - seed.y, cos(uTime * 0.09 + seed.w * 70.0) * 0.9); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
        gl_PointSize = clamp(uSize * (0.006 + 0.008 * fract(seed.w * 13.0)) / -v.z, 1.0, 9.0); vBright = (0.35 + 0.65 * sin(uTime * 0.6 + seed.w * 90.0) * 0.5 + 0.3) * smoothstep(0.4, 1.6, -v.z); }`,
    fragmentShader: 'varying float vBright; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.85, 0.82, 0.72) * vBright * 0.42 * smoothstep(0.5, 0.0, d), 1.0); }',
  });
  const dust = new Points(specks, mote); dust.frustumCulled = false; dust.renderOrder = 6; group.add(dust);

  // ---------------------------------------------------------------- light
  const day = new DirectionalLight('#bcd9ea', 3.1);
  const key = new SpotLight('#ffcf98', 560, 30, 0.62, 0.75, 2), fill = new SpotLight('#ffb878', 150, 26, 0.7, 0.9, 2);
  key.position.copy(heads[0]).add(new Vector3(-0.4, 0.5, -0.2)); fill.position.copy(heads[1]).add(new Vector3(0.4, 0.4, 0));
  scene.add(day, day.target, key, key.target, fill, fill.target);
  Object.assign(day.shadow.camera, { left: -5, right: 5, top: 6, bottom: -5, near: 2, far: 40 });
  day.shadow.bias = -0.0004; day.shadow.normalBias = 0.022; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = 2; key.shadow.camera.far = 26;
  day.shadow.radius = 3; key.shadow.radius = 4;

  const blocks = [{ x: mark.x, z: mark.z, r: 1.4 }, { x: 11.6, z: -9.4, r: 3.4 }, { x: 7.6, z: 5.4, r: 1.5 }, { x: -8.4, z: 2.6, r: 1.5 }, { x: 9.2, z: 2.2, r: 1.5 }, { x: -8.6, z: -4.4, r: 1.5 }];
  const place: Place = {
    ground, mark, round: { x: 0, z: 0, r: 4.6 },
    // The long side of the two stacked containers.
    wall: { x: -12.78, z: -16.8, top: 5.14, turn: -Math.PI / 2, deep: 2.44, half: 2.9 },
    open(point) {
      point.x = clamp(point.x, -9.6, 9.6); point.z = clamp(point.z, -27, 11); point.y = 0;
      for (const { x, z, r } of blocks) { const [dx, dz] = [point.x - x, point.z - z], gap = Math.hypot(dx, dz); if (gap < r) { point.x = x + (dx / (gap || 1)) * r; point.z = z + (dz / (gap || 1)) * r; } }
      return point;
    },
    circuit: new CatmullRomCurve3([[0, 2.2, 1], [3, 3, -3], [5.5, 5, -11], [1, 7.6, -20], [-7, 8, -19], [-10, 6.2, -9], [-7.5, 4.2, 0], [-2, 3, 5], [3.5, 2.5, 5], [2.4, 2.1, 1.6], [0, 2.1, 0]].map((p) => new Vector3(...(p as [number, number, number]))), false, 'centripetal'),
  };
  return {
    place, group, lights: { day, key, fill }, mote,
    update(time: number, focus: Vector3) {
      shaft.uniforms.uTime.value = reduced ? 20 : time;
      if (!reduced) (dome.material as ShaderMaterial).uniforms.uTime.value = time;
      // The shadow area travels with the character in whole steps, so its edges do not crawl.
      const x = Math.round(focus.x * 8) / 8, z = Math.round(focus.z * 8) / 8;
      day.target.position.set(x, focus.y - 0.4, z); day.position.set(x - 5.5, focus.y + 11.5, z - 17);
      key.target.position.copy(focus); fill.target.position.copy(focus);
    },
  };
}
export type Hangar = ReturnType<typeof createHangar>;
