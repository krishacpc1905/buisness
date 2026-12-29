// Movement that no clip holds: bones that spring, limbs that reach, cloth that swings.
import { BufferAttribute, Color, DoubleSide, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type Object3D } from 'three';
import type { Pack, Spot } from './pack.ts';

const [a, b, c, d, e] = Array.from({ length: 5 }, () => new Vector3());
const [q, r, s] = Array.from({ length: 3 }, () => new Quaternion());
const NONE = new Quaternion();

/** Turns a joint by a rotation given in world space, then brings its children along. */
export function turnWorld(node: Object3D, by: Quaternion) {
  node.parent!.getWorldQuaternion(q);
  node.quaternion.premultiply(s.copy(q).invert().multiply(by).multiply(q));
  node.updateWorldMatrix(false, true);
}

/** Bends a two-part limb so its end reaches `goal`. The bend keeps the direction it already has. */
export function reach(upper: Object3D, lower: Object3D, end: Object3D, goal: Vector3) {
  const [root, elbow, tip] = [a.setFromMatrixPosition(upper.matrixWorld), b.setFromMatrixPosition(lower.matrixWorld), c.setFromMatrixPosition(end.matrixWorld)];
  const [l1, l2] = [root.distanceTo(elbow), elbow.distanceTo(tip)], far = MathUtils.clamp(root.distanceTo(goal), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.9995);
  const inside = (x: number) => Math.acos(MathUtils.clamp((l1 * l1 + l2 * l2 - x * x) / (2 * l1 * l2), -1, 1));
  d.subVectors(root, elbow); e.subVectors(tip, elbow).cross(d).normalize();
  const change = inside(root.distanceTo(tip)) - inside(far);
  if (e.lengthSq() > 0.5) turnWorld(lower, r.setFromAxisAngle(e, change));
  c.setFromMatrixPosition(end.matrixWorld).sub(root).normalize();
  turnWorld(upper, r.setFromUnitVectors(c, d.subVectors(goal, root).normalize()));
}

/** Turns a joint so that `tip` points at `goal`, no further than `most` radians, by the share `weight`. */
export function pointAt(node: Object3D, tip: Vector3, goal: Vector3, most: number, weight: number) {
  a.setFromMatrixPosition(node.matrixWorld);
  r.setFromUnitVectors(b.subVectors(tip, a).normalize(), c.subVectors(goal, a).normalize());
  const angle = 2 * Math.acos(Math.min(1, Math.abs(r.w)));
  turnWorld(node, r.slerp(NONE, 1 - weight * Math.min(1, most / Math.max(angle, 1e-5))));
}

/** A bone whose tip lags behind and swings, such as an antenna. */
export function createSpring(bone: Object3D, spec: NonNullable<Pack['springs']>[number]) {
  const tip = new Vector3(...spec.tip), at = new Vector3(), speed = new Vector3(), home = new Vector3(), long = tip.length(), limit = MathUtils.degToRad(spec.limit);
  let fresh = true;
  return (dt: number, jolt: Vector3) => {
    bone.updateWorldMatrix(true, false);
    home.copy(tip).applyMatrix4(bone.matrixWorld);
    if (fresh || at.distanceTo(home) > 2) { at.copy(home); speed.set(0, 0, 0); fresh = false; }
    speed.addScaledVector(a.subVectors(home, at), spec.stiffness * dt).multiplyScalar(Math.exp(-spec.damping * dt)).addScaledVector(jolt, dt);
    at.addScaledVector(speed, dt);
    const away = a.subVectors(at, home), most = Math.sin(limit) * long * 1.4;
    if (away.length() > most) { at.copy(home).add(away.setLength(most)); speed.multiplyScalar(0.7); }
    pointAt(bone, home, at, limit, 1);
  };
}

const [COLS, ROWS] = [4, 11];
/** A strip of cloth hung from a joint. It swings, trails in the wind and rests against the legs and the floor. */
export function createCloth(bones: Map<string, Object3D>, spec: NonNullable<Pack['cloth']>[number]) {
  const hook = bones.get(spec.bone)!, across = new Vector3(...spec.across), from = new Vector3(...spec.at), n = COLS * ROWS;
  const [wide, tall] = [across.length() / (COLS - 1), spec.length / (ROWS - 1)];
  const now = new Float32Array(n * 3), last = new Float32Array(n * 3);
  const geometry = new PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
  geometry.setAttribute('position', new BufferAttribute(now, 3));
  const band = new Float32Array(n * 3), [main, light] = [new Color(spec.color), new Color(spec.trim ?? '#d9d6cc')];
  for (let i = 0; i < n; i++) { const row = Math.floor(i / COLS); (row === 8 || row === 9 ? light : main).toArray(band, i * 3); }
  geometry.setAttribute('color', new BufferAttribute(band, 3));
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: DoubleSide }));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const limbs = (['L', 'R'] as const).flatMap((side) => [['thigh', 'shin', 0.112], ['shin', 'foot', 0.085]].map(([p, k, size]) => ({ top: bones.get(`${p}.${side}`)!, low: bones.get(`${k}.${side}`)!, size: size as number })));
  const links: [number, number, number][] = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const i = y * COLS + x;
    if (x + 1 < COLS) links.push([i, i + 1, wide]);
    if (y + 1 < ROWS) links.push([i, i + COLS, tall]);
    if (x + 1 < COLS && y + 1 < ROWS) links.push([i, i + COLS + 1, Math.hypot(wide, tall)], [i + 1, i + COLS, Math.hypot(wide, tall)]);
  }
  const pin = (x: number, out: Vector3) => out.copy(across).multiplyScalar(x / (COLS - 1) - 0.5).add(from).applyMatrix4(hook.matrixWorld);
  let left = 0, fresh = true, clock = 0;

  const step = (dt: number, wind: Vector3, floor: number) => {
    clock += dt;
    for (let i = COLS; i < n; i++) {
      const k = i * 3, sway = Math.sin(clock * 2.1 + i * 0.35) * 0.5;
      const push = [wind.x + sway, -9.8 + wind.y, wind.z + sway * 0.6];
      for (let j = 0; j < 3; j++) { const v = now[k + j]; now[k + j] += (v - last[k + j]) * 0.982 + push[j] * dt * dt; last[k + j] = v; }
    }
    for (let x = 0; x < COLS; x++) pin(x, a).toArray(now, x * 3);
    for (let round = 0; round < 5; round++) {
      for (const [i, j, rest] of links) {
        const [p, m] = [i * 3, j * 3], [x, y, z] = [now[m] - now[p], now[m + 1] - now[p + 1], now[m + 2] - now[p + 2]];
        const long = Math.hypot(x, y, z) || 1e-6, [wi, wj] = [i < COLS ? 0 : 1, j < COLS ? 0 : 1], pull = (long - rest) / long / (wi + wj || 1);
        now[p] += x * pull * wi; now[p + 1] += y * pull * wi; now[p + 2] += z * pull * wi;
        now[m] -= x * pull * wj; now[m + 1] -= y * pull * wj; now[m + 2] -= z * pull * wj;
      }
      for (const { top, low, size } of limbs) {
        a.setFromMatrixPosition(top.matrixWorld); b.setFromMatrixPosition(low.matrixWorld).sub(a);
        const long = b.lengthSq();
        for (let i = COLS; i < n; i++) {
          c.fromArray(now, i * 3).sub(a);
          const t = MathUtils.clamp(c.dot(b) / long, 0, 1), away = c.addScaledVector(b, -t), gap = away.length();
          if (gap < size) { away.multiplyScalar((size - gap) / (gap || 1)); now[i * 3] += away.x; now[i * 3 + 1] += away.y; now[i * 3 + 2] += away.z; }
        }
      }
    }
    for (let i = COLS; i < n; i++) now[i * 3 + 1] = Math.max(now[i * 3 + 1], floor + 0.012);
  };

  return {
    mesh,
    update(dt: number, wind: Vector3, floor: number) {
      hook.updateWorldMatrix(true, false);
      pin(0, a);
      if (fresh || a.distanceTo(b.fromArray(now)) > 2) {
        for (let i = 0; i < n; i++) { pin(i % COLS, a); a.y -= Math.floor(i / COLS) * tall; a.toArray(now, i * 3); a.toArray(last, i * 3); }
        fresh = false;
      }
      left = Math.min(left + dt, 0.05);
      for (; left >= 1 / 60; left -= 1 / 60) step(1 / 60, wind, floor);
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}

export const spot = (at: Spot, bone: Object3D, out: Vector3) => out.set(...at).applyMatrix4(bone.matrixWorld);
