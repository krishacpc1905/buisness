// A small sculpting kit: soft shapes described by their distance, joined like clay, then turned into light meshes.
// Units are metres. x is the viewer's right, y is up, z points to the viewer.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const { hypot, min, max, abs, sqrt } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (p) => new Vector3(...p);

/** Every shape is { d(x, y, z): distance, c: centre, r: radius of a ball that holds it }. */
const ball = (d, c, r) => ({ d, c, r });

export function ell(c, r, turn) {
  const [cx, cy, cz] = c, [a, b, e] = r;
  const m = turn ? new Matrix4().makeRotationFromEuler({ isEuler: true, x: turn[0], y: turn[1], z: turn[2], order: 'XYZ' }).invert().elements : null;
  return ball((x, y, z) => {
    x -= cx; y -= cy; z -= cz;
    if (m) [x, y, z] = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
    const k = hypot(x / a, y / b, z / e);
    if (k < 1e-6) return -min(a, b, e);
    return (k * (k - 1)) / hypot(x / (a * a), y / (b * b), z / (e * e));
  }, c, max(...r));
}
export const orb = (c, r) => ell(c, [r, r, r]);

/** A limb whose thickness changes along its length. */
export function cap(a, b, ra, rb = ra) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return ball((x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2];
    const t = clamp((x * d[0] + y * d[1] + z * d[2]) / long);
    return hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - (ra + (rb - ra) * t);
  }, a.map((v, i) => (v + b[i]) / 2), sqrt(long) / 2 + max(ra, rb));
}

/** A limb along a smooth curve. `flat` squeezes it along the given axis; `ripple(s)` is added at arc length s. */
export function tube(points, radii, { steps = 28, ripple, flat } = {}) {
  const curve = new CatmullRomCurve3(points.map(V), false, 'centripetal');
  const p = curve.getPoints(steps), n = p.length;
  const at = (t) => { const f = t * (radii.length - 1), i = min(radii.length - 2, Math.floor(f)); return radii[i] + (radii[i + 1] - radii[i]) * smooth(0, 1, f - i); };
  const r = p.map((_, i) => at(i / (n - 1)));
  const s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1]));
  const lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const q of p) { lo.min(q); hi.max(q); }
  const c = lo.clone().add(hi).multiplyScalar(0.5);
  return ball((x, y, z) => {
    let best = 1e9, along = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = p[i], b = p[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, px = x - a.x, py = y - a.y, pz = z - a.z;
      const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
      let ox = px - dx * t, oy = py - dy * t, oz = pz - dz * t;
      if (flat) {
        // Cloth: thin along the given direction.
        const o = (ox * flat[0] + oy * flat[1] + oz * flat[2]) * (flat[3] - 1);
        ox += o * flat[0]; oy += o * flat[1]; oz += o * flat[2];
      }
      const v = (hypot(ox, oy, oz) - (r[i] + (r[i + 1] - r[i]) * t)) * (flat ? 0.5 : 1);
      if (v < best) { best = v; along = s[i] + (s[i + 1] - s[i]) * t; }
    }
    return ripple ? best + ripple(along) : best;
  }, c.toArray(), hi.distanceTo(lo) / 2 + max(...radii) * 1.1);
}

export function box(c, half, round = 0.01, turn) {
  const m = turn ? new Matrix4().makeRotationFromEuler({ isEuler: true, x: turn[0], y: turn[1], z: turn[2], order: 'XYZ' }).invert().elements : null;
  return ball((x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (m) [x, y, z] = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
    const a = abs(x) - half[0] + round, b = abs(y) - half[1] + round, e = abs(z) - half[2] + round;
    return hypot(max(a, 0), max(b, 0), max(e, 0)) + min(max(a, b, e), 0) - round;
  }, c, hypot(...half));
}

const around = (parts) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const { c, r } of parts) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], c[i] - r); hi[i] = max(hi[i], c[i] + r); }
  const c = lo.map((v, i) => (v + hi[i]) / 2);
  return [c, max(...parts.map((p) => hypot(p.c[0] - c[0], p.c[1] - c[1], p.c[2] - c[2]) + p.r))];
};

/** Joins shapes; `k` is how softly, in metres. */
export function join(k, ...parts) {
  parts = parts.flat().filter(Boolean);
  const [c, r] = around(parts);
  return ball((x, y, z) => {
    let d = 1e9;
    for (const part of parts) {
      // The ball around a shape says how near it can be at best.
      const least = hypot(x - part.c[0], y - part.c[1], z - part.c[2]) - part.r;
      if (least > d + k) continue;
      const v = max(part.d(x, y, z), least), h = max(k - abs(d - v), 0) / (k || 1);
      d = min(d, v) - h * h * k * 0.25;
    }
    return d < 1e8 ? d : hypot(x - c[0], y - c[1], z - c[2]) - r + k + 0.001;
  }, c, r + k * 0.25);
}
export const cut = (a, b, k = 0.001) => ball((x, y, z) => {
  const p = a.d(x, y, z), q = -b.d(x, y, z), h = max(k - abs(p - q), 0) / k;
  return max(p, q) + h * h * k * 0.25;
}, a.c, a.r);
export const meet = (a, b, k = 0.001) => ball((x, y, z) => {
  const p = a.d(x, y, z), q = b.d(x, y, z), h = max(k - abs(p - q), 0) / k;
  return max(p, q) + h * h * k * 0.25;
}, a.c, a.r);
/** Pushes the surface in and out: folds of cloth, rings of a trunk. */
export const fold = (a, f, most = 0.012) => ball((x, y, z) => { const d = a.d(x, y, z); return abs(d) < 0.08 ? d + f(x, y, z) : d; }, a.c, a.r + most);
export const grow = (a, by) => ball((x, y, z) => a.d(x, y, z) - by, a.c, a.r + by);
/** Everything on one side of a level. */
export const above = (y0) => ball((x, y) => y0 - y, [0, 0, 0], 1e6);
export const below = (y0) => ball((x, y) => y - y0, [0, 0, 0], 1e6);

export function place(node, matrix) {
  const size = new Vector3().setFromMatrixScale(matrix).y, m = matrix.clone().invert().elements;
  const c = V(node.c).applyMatrix4(matrix).toArray();
  return ball((x, y, z) => size * node.d(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]), c, node.r * size);
}
/** Turns a piece made with y along its length and z to its front so that they point along `dir` and `front`. */
export function aim(at, dir, front, { mirror = false, size = 1 } = {}) {
  const y = V(dir).normalize(), z = V(front).addScaledVector(y, -V(front).dot(y)).normalize(), x = new Vector3().crossVectors(y, z);
  if (mirror) x.negate();
  return new Matrix4().makeBasis(x, y, z).scale(new Vector3(size, size, size)).setPosition(V(at));
}

/** The slope of a shape: which way is out. */
export function slope(node, x, y, z, e = 0.0015) {
  const a = node.d(x + e, y, z) - node.d(x - e, y, z), b = node.d(x, y + e, z) - node.d(x, y - e, z), c = node.d(x, y, z + e) - node.d(x, y, z - e), l = hypot(a, b, c) || 1;
  return [a / l, b / l, c / l];
}
/** Moves a point onto a shape, `lift` above its surface. */
export function rest(node, p, lift = 0) {
  let [x, y, z] = p;
  for (let i = 0; i < 14; i++) {
    const d = node.d(x, y, z) - lift, n = slope(node, x, y, z);
    x -= n[0] * d * 0.8; y -= n[1] * d * 0.8; z -= n[2] * d * 0.8;
    if (abs(d) < 0.0004) break;
  }
  return [x, y, z];
}

/** Turns a shape into a mesh whose cells are `cell` wide, then drops the points that a flat or gently curved part does not need. */
export async function mesh(node, cell, { keep = 0.3, error = 0.0007 } = {}) {
  const lo = node.c.map((v) => v - node.r - cell * 2), n = Math.ceil((node.r * 2) / cell / 8 + 1) * 8 + 1;
  const field = new Float32Array(n ** 3).fill(NaN), id = (x, y, z) => x + n * (y + n * z);
  const live = [], B = 8, half = (B * cell) / 2, reach = half * 1.7321 * 1.55;
  for (let z = 0; z < n - 1; z += B) for (let y = 0; y < n - 1; y += B) for (let x = 0; x < n - 1; x += B) {
    if (abs(node.d(lo[0] + x * cell + half, lo[1] + y * cell + half, lo[2] + z * cell + half)) > reach) continue;
    live.push([x, y, z]);
    for (let c = z; c <= z + B; c++) for (let b = y; b <= y + B; b++) for (let a = x; a <= x + B; a++) {
      const i = id(a, b, c);
      if (field[i] !== field[i]) field[i] = node.d(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell);
    }
  }
  const vertexAt = new Map(), positions = [], index = [];
  const EDGES = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) EDGES.push([a, a | bit]);
  for (const [bx, by, bz] of live) for (let z = bz; z < bz + B; z++) for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) {
    let sx = 0, sy = 0, sz = 0, hits = 0;
    for (const [a, b] of EDGES) {
      const va = field[id(x + (a & 1), y + ((a >> 1) & 1), z + (a >> 2))], vb = field[id(x + (b & 1), y + ((b >> 1) & 1), z + (b >> 2))];
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      hits++;
    }
    if (!hits) continue;
    let p = [lo[0] + (x + sx / hits) * cell, lo[1] + (y + sy / hits) * cell, lo[2] + (z + sz / hits) * cell];
    const d = node.d(...p), g = slope(node, ...p, cell * 0.3), pull = clamp(d * 0.8, -cell * 0.6, cell * 0.6);
    p = p.map((v, i) => v - g[i] * pull);
    vertexAt.set(id(x, y, z), positions.length / 3);
    positions.push(...p);
  }
  const AXES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
  for (const [bx, by, bz] of live) for (let z = bz; z < bz + B; z++) for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) {
    const inside = field[id(x, y, z)] < 0;
    for (const [axis, u, v] of AXES) {
      if (inside === field[id(x + axis[0], y + axis[1], z + axis[2])] < 0) continue;
      const q = [];
      for (const [a, b] of [[1, 1], [0, 1], [0, 0], [1, 0]]) q.push(vertexAt.get(id(x - a * u[0] - b * v[0], y - a * u[1] - b * v[1], z - a * u[2] - b * v[2])));
      if (q.includes(undefined)) continue;
      if (inside) index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  await MeshoptSimplifier.ready;
  const position = Float32Array.from(positions);
  const [thin] = MeshoptSimplifier.simplify(Uint32Array.from(index), position, 3, Math.floor((index.length * keep) / 3) * 3, error, ['ErrorAbsolute']);
  const geometry = new BufferGeometry();
  const seen = new Map(), out = [];
  const corners = Array.from(thin, (i) => { if (!seen.has(i)) { seen.set(i, out.length / 3); out.push(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]); } return seen.get(i); });
  const normal = new Float32Array(out.length);
  for (let i = 0; i < out.length; i += 3) normal.set(slope(node, out[i], out[i + 1], out[i + 2], cell * 0.4), i);
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(out), 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setIndex(corners);
  return geometry;
}

/** Drops the faces of `geometry` that lie well inside `body`, where nobody can see them. */
export function hide(geometry, body, deep = 0.004) {
  const p = geometry.getAttribute('position'), index = geometry.getIndex().array, kept = [];
  const gone = Uint8Array.from({ length: p.count }, (_, i) => (body.d(p.getX(i), p.getY(i), p.getZ(i)) < -deep ? 1 : 0));
  for (let i = 0; i < index.length; i += 3) if (!(gone[index[i]] && gone[index[i + 1]] && gone[index[i + 2]])) kept.push(index[i], index[i + 1], index[i + 2]);
  geometry.setIndex(kept);
  return geometry;
}

// Goldsmith's work is made directly, so that it stays crisp.
const plain = (geometry) => {
  for (const name of Object.keys(geometry.attributes)) if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
  return geometry.index ? geometry : mergeVertices(geometry);
};
const seed = plain(new IcosahedronGeometry(1, 1));
{ const p = seed.getAttribute('position'), n = seed.getAttribute('normal'); for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i)); }
const tiny = plain(mergeVertices(new IcosahedronGeometry(1, 0).deleteAttribute('uv').deleteAttribute('normal')));
tiny.setAttribute('normal', tiny.getAttribute('position').clone());
const bigSeed = plain(mergeVertices(new IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')));
bigSeed.setAttribute('normal', bigSeed.getAttribute('position').clone());

export const bead = (c, r, squash = [1, 1, 1], turn) => (r > 0.02 ? bigSeed : r < 0.0055 ? tiny : seed).clone().applyMatrix4(new Matrix4().compose(V(c), turn ?? new Quaternion(), new Vector3(r * squash[0], r * squash[1], r * squash[2])));
/** A turned piece from [radius, height] pairs. */
export const lathe = (profile, matrix = new Matrix4(), sides = 28) => plain(new LatheGeometry(profile.map(([r, y]) => new Vector2(max(r, 0.0001), y)), sides)).applyMatrix4(matrix);
export const ring = (c, R, r, axis = [0, 1, 0], flat = [1, 1]) => plain(new TorusGeometry(R, r, 8, 32)).applyMatrix4(
  new Matrix4().compose(V(c), new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), V(axis).normalize()), new Vector3(flat[0], flat[1], 1)));
/** A round bar along a curve, thicker or thinner along the way. */
export function bar(points, radii, { steps = 40, sides = 8, closed = false } = {}) {
  const curve = new CatmullRomCurve3(points.map(V), closed, 'centripetal'), frames = curve.computeFrenetFrames(steps, closed), position = [], normal = [], index = [];
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPointAt(i / steps), f = (i / steps) * (radii.length - 1), k = min(radii.length - 2, Math.floor(f)), r = radii.length === 1 ? radii[0] : radii[k] + (radii[k + 1] - radii[k]) * (f - k);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2, q = frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a));
      position.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); normal.push(q.x, q.y, q.z);
      if (i < steps) { const a0 = i * sides + j, a1 = i * sides + ((j + 1) % sides); index.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(Float32Array.from(normal), 3));
  geometry.setIndex(index);
  return geometry;
}
/** A pointed leaf or petal, standing on `at` and pointing along `dir`. */
export function leaf(at, dir, front, long, wide, thick = 0.006) {
  const N = 9, position = [], normal = [], index = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = wide * Math.sin(Math.PI * t ** 0.72) ** 0.9 * (1 - t * 0.25) + 0.0002;
    for (let j = 0; j <= 6; j++) {
      const s = (j / 6) * 2 - 1, z = thick * (1 - s * s) * Math.sin(Math.PI * clamp(t * 0.9 + 0.08));
      position.push(s * w, t * long, z); normal.push(s * 0.75, 0.1, 1);
      if (i < N && j < 6) { const a = i * 7 + j; index.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(Float32Array.from(normal), 3));
  geometry.setIndex(index);
  geometry.normalizeNormals();
  return geometry.applyMatrix4(aim(at, dir, front));
}
/** Beads along a curve that rests on a body. Every `gem`th one is a stone. */
export function string(body, points, size, { lift = size * 0.6, gap = 1.9, closed = false, big = 0 } = {}) {
  const curve = new CatmullRomCurve3(points.map((p) => V(rest(body, p, lift))), closed, 'centripetal'), n = max(3, Math.round(curve.getLength() / (size * gap)));
  const spots = Array.from({ length: n + (closed ? 0 : 1) }, (_, i) => rest(body, curve.getPointAt(i / n).toArray(), lift));
  return { spots, beads: spots.map((p, i) => bead(p, size * (1 + big * smooth(0.5, 0, abs(i / n - 0.5))))) };
}
/** A string that hangs freely in front of a body, and only touches it where it would go through. */
export function hang(body, points, size, { lift = size * 0.6, gap = 1.7 } = {}) {
  const curve = new CatmullRomCurve3(points.map(V), false, 'centripetal'), n = max(3, Math.round(curve.getLength() / (size * gap)));
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = curve.getPointAt(i / n).toArray(), d = body.d(...p);
    return d < lift ? rest(body, p, lift) : p;
  });
}
/** A band that hugs a body all the way round at one height. */
export function girdle(body, centre, wide, lift = 0.004, tilt = () => 0, count = 48) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2, y = centre[1] + tilt(a);
    let r = wide;
    // Walks in from outside at this height until it meets the body.
    for (let k = 0; k < 60; k++) { const d = body.d(centre[0] + Math.sin(a) * r, y, centre[2] + Math.cos(a) * r) - lift; r -= d * 0.7; if (d < 0.0005) break; }
    return [centre[0] + Math.sin(a) * r, y, centre[2] + Math.cos(a) * r];
  });
}

export const merge = (list) => mergeGeometries(list.flat(Infinity).filter(Boolean));

/** Packs the parts of one figure: { name: geometry }, darkened where the body shades itself. */
export async function pack(parts, body, { keep = 0.42, ...extra } = {}) {
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  const list = Object.entries(parts).filter(([, g]) => g);
  let far = 0;
  for (const [, g] of list) for (const v of g.getAttribute('position').array) far = max(far, abs(v));
  const scale = far / 32000, info = { scale, ...extra, parts: [] }, blocks = [];
  let at = 0;
  const add = (buffer) => { const start = [at, buffer.length]; blocks.push(buffer); at += buffer.length; if (at % 4) { blocks.push(Buffer.alloc(4 - (at % 4))); at += 4 - (at % 4); } return start; };
  for (const [name, g] of list) {
    // Only the points that a face still uses.
    const from = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
    // Flat places need few faces. A millimetre, or a normal that turns by a hair, is as far as it may stray.
    const whole = Uint32Array.from(g.getIndex().array), index = keep < 1
      ? MeshoptSimplifier.simplifyWithAttributes(whole, Float32Array.from(from.array), 3, Float32Array.from(n.array), 3, [0.0035, 0.0035, 0.0035], null, Math.floor((whole.length * keep) / 3) * 3, 0.0013, ['ErrorAbsolute'])[0]
      : whole;
    const [remap, count] = MeshoptEncoder.reorderMesh(index, true, true), used = new Array(count);
    remap.forEach((to, i) => { if (to < count) used[to] = i; });
    const position = Buffer.alloc(used.length * 8), normal = Buffer.alloc(used.length * 4), where = uv && Buffer.alloc(used.length * 4);
    used.forEach((i, k) => {
      const p = [from.getX(i), from.getY(i), from.getZ(i)], q = new Vector3(n.getX(i), n.getY(i), n.getZ(i)).normalize();
      p.forEach((v, a) => position.writeInt16LE(Math.round(v / scale), k * 8 + a * 2));
      let dark = 0;
      for (const [h, w] of [[0.012, 0.9], [0.03, 0.8], [0.06, 0.6], [0.11, 0.45]]) dark += (w * max(0, h - body.d(p[0] + q.x * h, p[1] + q.y * h, p[2] + q.z * h))) / h;
      [q.x, q.y, q.z].forEach((v, a) => normal.writeInt8(Math.round(clamp(v, -1, 1) * 127), k * 4 + a));
      normal.writeInt8(Math.round(clamp(1 - dark * 0.4, 0.2, 1) * 127), k * 4 + 3);
      if (uv) { where.writeUInt16LE(Math.round(clamp(uv.getX(i)) * 65535), k * 4); where.writeUInt16LE(Math.round(clamp(uv.getY(i)) * 65535), k * 4 + 2); }
    });
    const squeeze = (buffer, stride) => add(Buffer.from(MeshoptEncoder.encodeVertexBuffer(buffer, used.length, stride)));
    info.parts.push({ name, points: used.length, corners: index.length, position: squeeze(position, 8), normal: squeeze(normal, 4), uv: uv ? squeeze(where, 4) : undefined, index: add(Buffer.from(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(index.buffer), index.length, 4))) });
  }
  let head = JSON.stringify(info);
  head += ' '.repeat((4 - ((Buffer.byteLength(head) + 4) % 4)) % 4);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(Buffer.byteLength(head));
  return { data: Buffer.concat([size, Buffer.from(head), ...blocks]), info };
}
