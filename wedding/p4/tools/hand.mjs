// Sculpts the open palm used in the mehendi chapter and writes public/models/hand.bin.
// Units are metres. The palm faces +y, the fingers point to -z, the thumb is on +x.
import { mkdirSync, writeFileSync } from 'node:fs';

const { hypot, min, max, abs, floor } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const join = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return b + (a - b) * h - k * h * (1 - h); };
const carve = (a, b, k) => -join(-a, b, k);
/** A limb between two points whose thickness changes along its length. */
const limb = (p, a, b, ra, rb, flat = 1) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = clamp((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2));
  return hypot(q[0] - d[0] * t, (q[1] - d[1] * t) / flat, q[2] - d[2] * t) - (ra + (rb - ra) * t);
};
const egg = (p, c, r) => {
  const k = hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]);
  return (k - 1) * min(...r);
};

// Base, direction, joint lengths and thickness of each finger.
const fingers = [
  { base: [0.0285, 0, -0.044], lean: 0.13, bones: [0.046, 0.029, 0.023], r: 0.0092 },
  { base: [0.0093, 0.001, -0.05], lean: 0.03, bones: [0.05, 0.033, 0.024], r: 0.0095 },
  { base: [-0.0105, 0, -0.047], lean: -0.07, bones: [0.047, 0.03, 0.023], r: 0.009 },
  { base: [-0.0285, -0.001, -0.038], lean: -0.2, bones: [0.037, 0.022, 0.02], r: 0.0078 },
].map(({ base, lean, bones, r }) => {
  const joints = [base];
  let rise = 0.06;
  for (const bone of bones) {
    const [x, y, z] = joints.at(-1);
    joints.push([x + Math.sin(lean) * bone, y + Math.sin(rise) * bone, z - Math.cos(lean) * bone]);
    rise += 0.13;
  }
  return { joints, r };
});

function distance(p) {
  // Palm: a soft slab, broader at the knuckles, with the two pads at its heel.
  const wide = 0.036 + 0.003 * clamp(-p[2] / 0.05, -1, 1);
  const q = [abs(p[0]) - wide + 0.011, abs(p[1] + 0.003) - 0.0015, abs(p[2]) - 0.037];
  let d = hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - 0.0115;
  d = join(d, egg(p, [0.024, 0.004, 0.018], [0.02, 0.0135, 0.032]), 0.014);
  d = join(d, egg(p, [-0.024, 0.003, 0.016], [0.016, 0.012, 0.032]), 0.014);
  d = join(d, egg(p, [0, 0.003, -0.037], [0.036, 0.0095, 0.012]), 0.01);
  d = carve(d, hypot(p[0] + 0.001, (p[1] - 0.047) * 1, p[2] + 0.004) - 0.0385, 0.012);
  // Wrist and forearm.
  d = join(d, limb(p, [0, -0.002, 0.045], [0, -0.004, 0.11], 0.026, 0.0275, 0.74), 0.022);
  d = join(d, limb(p, [0, -0.004, 0.1], [0, -0.006, 0.3], 0.0275, 0.036, 0.84), 0.02);
  // Thumb.
  let thumb = limb(p, [0.03, 0, 0.026], [0.057, 0.003, -0.002], 0.0145, 0.0112);
  thumb = join(thumb, limb(p, [0.057, 0.003, -0.002], [0.0725, 0.007, -0.03], 0.0108, 0.0094), 0.005);
  thumb = join(thumb, limb(p, [0.0725, 0.007, -0.03], [0.079, 0.013, -0.053], 0.0094, 0.0072), 0.004);
  d = join(d, thumb, 0.012);
  // Fingers blend into the palm, but not into each other.
  let all = 1;
  for (const { joints, r } of fingers) {
    let f = limb(p, joints[0], joints[1], r * 1.03, r * 0.94);
    f = join(f, limb(p, joints[1], joints[2], r * 0.98, r * 0.88), 0.003);
    f = join(f, limb(p, joints[2], joints[3], r * 0.92, r * 0.72), 0.003);
    all = join(all, f, 0.0016);
  }
  return join(d, all, 0.0075);
}

// Surface nets over a grid.
const cell = 0.0029;
const lo = [-0.062, -0.042, -0.173];
const n = [0.155, 0.082, 0.433].map((s) => Math.ceil(s / cell));
const id = (x, y, z) => x + n[0] * (y + n[1] * z);
const field = new Float32Array(n[0] * n[1] * n[2]);
for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
  field[id(x, y, z)] = distance([lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell]);
}
const slope = (p) => {
  const e = 0.0006;
  const g = [0, 1, 2].map((i) => { const a = [...p]; const b = [...p]; a[i] += e; b[i] -= e; return distance(a) - distance(b); });
  const l = hypot(...g) || 1;
  return g.map((v) => v / l);
};
const vertexAt = new Map();
const positions = [];
const normals = [];
for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
  let sum = [0, 0, 0];
  let hits = 0;
  const corner = (k) => [k & 1, (k >> 1) & 1, (k >> 2) & 1];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
    if (a & bit) continue;
    const [p, q] = [corner(a), corner(a | bit)];
    const va = field[id(x + p[0], y + p[1], z + p[2])];
    const vb = field[id(x + q[0], y + q[1], z + q[2])];
    if (va < 0 === vb < 0) continue;
    const t = va / (va - vb);
    sum = sum.map((s, i) => s + p[i] + (q[i] - p[i]) * t);
    hits++;
  }
  if (!hits) continue;
  let p = [x, y, z].map((v, i) => lo[i] + (v + sum[i] / hits) * cell);
  for (let k = 0; k < 3; k++) { const g = slope(p); const d = distance(p); p = p.map((v, i) => v - g[i] * d * 0.8); }
  vertexAt.set(id(x, y, z), positions.length / 3);
  positions.push(...p);
  normals.push(...slope(p));
}
const index = [];
for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
  const inside = field[id(x, y, z)] < 0;
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((axis, i) => {
    if (inside === field[id(x + axis[0], y + axis[1], z + axis[2])] < 0) return;
    const u = [[0, 1, 0], [0, 0, 1], [1, 0, 0]][i];
    const v = [[0, 0, 1], [1, 0, 0], [0, 1, 0]][i];
    const q = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([a, b]) => vertexAt.get(id(x - a * u[0] - b * v[0], y - a * u[1] - b * v[1], z - a * u[2] - b * v[2])));
    if (q.some((k) => k === undefined)) return;
    if (inside) index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  });
}
// Make sure the faces look outward.
let agree = 0;
for (let i = 0; i < index.length; i += 3) {
  const [a, b, c] = [0, 1, 2].map((k) => positions.slice(index[i + k] * 3, index[i + k] * 3 + 3));
  const u = b.map((v, k) => v - a[k]);
  const w = c.map((v, k) => v - a[k]);
  const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  agree += Math.sign(f[0] * normals[index[i] * 3] + f[1] * normals[index[i] * 3 + 1] + f[2] * normals[index[i] * 3 + 2]);
}
if (agree < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];

const count = positions.length / 3;
if (count > 65535) throw new Error('Too many points for a 16-bit index');
const data = Buffer.alloc(8 + count * 6 + count * 3 + (count % 2 ? 1 : 0) + index.length * 2);
data.writeUInt32LE(count, 0);
data.writeUInt32LE(index.length, 4);
positions.forEach((v, i) => data.writeInt16LE(Math.round(v * 80000), 8 + i * 2)); // 1/80 mm steps
normals.forEach((v, i) => data.writeInt8(Math.round(v * 127), 8 + count * 6 + i));
const start = 8 + count * 9 + (count % 2 ? 1 : 0);
index.forEach((v, i) => data.writeUInt16LE(v, start + i * 2));
mkdirSync('public/models', { recursive: true });
writeFileSync('public/models/hand.bin', data);
console.log(`${count} points, ${index.length / 3} faces, ${(data.length / 1024).toFixed(0)} kB`);
