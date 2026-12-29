// Sculpts the murtis of the darshan: node tools/murtis.mjs  (or only some: node tools/murtis.mjs ganesh ram)
// White marble bodies as the carvers of Jaipur make them, with cloth, gold and flowers put on afterwards.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import {
  above, aim, bar, bead, below, box, cap, cut, ell, fold, girdle, grow, hide, join, lathe, leaf, meet, merge, mesh, orb, pack, place, rest, ring, smooth, string, hang, tube,
} from './sculpt.mjs';

const { abs, atan2, cos, hypot, min, max, sin, PI } = Math;
const both = (make) => [make(-1), make(1)];
/** The face texture covers 0.3 by 0.3 metres of the head, seen from the front. */
const FACE = 0.3;

// ---- Parts that several figures share ------------------------------------------------------------

/** A face as Jaipur carves it: smooth and full, with the features kept soft. The painter does the rest. Chin at -0.115, crown at 0.12. */
function face({ jaw = 1, nose = 1 } = {}) {
  let d = join(0.045, ell([0, 0.032, -0.012], [0.081, 0.092, 0.092]), ell([0, -0.034, 0.016], [0.0685 * jaw, 0.079, 0.07]));
  d = join(0.03, d, both((s) => ell([s * 0.037, -0.034, 0.048], [0.03, 0.031, 0.0255])), ell([0, -0.096, 0.056], [0.023 * jaw, 0.0165, 0.018]));
  d = join(0.022, d, both((s) => ell([s * 0.032, 0.024, 0.066], [0.027, 0.0085, 0.013], [0, 0, s * 0.1])));
  d = cut(d, join(0.002, both((s) => ell([s * 0.0335, 0.004, 0.096], [0.021, 0.0105, 0.0125]))), 0.014);
  d = join(0.004, d, both((s) => ell([s * 0.0335, 0.0035, 0.0655], [0.0215, 0.0118, 0.0165])));
  let n = join(0.01, cap([0, 0.02, 0.08], [0, -0.025, 0.1005], 0.0062 * nose, 0.0088 * nose), ell([0, -0.0285, 0.1005], [0.0092 * nose, 0.0078, 0.0085]));
  n = join(0.007, n, both((s) => ell([s * 0.0098 * nose, -0.031, 0.0915], [0.0068, 0.0058, 0.0085])));
  d = join(0.011, d, n);
  const lips = join(0.003, both((s) => ell([s * 0.0085, -0.0565, 0.0825], [0.0128, 0.0042, 0.0075], [0, 0, s * -0.16])), ell([0, -0.0635, 0.0815], [0.0148, 0.0052, 0.0078]));
  return join(0.004, d, lips);
}
const ears = (long = 1) => both((s) => join(0.008, ell([s * 0.083, 0.0, -0.008], [0.009, 0.03, 0.018], [0, s * 0.35, 0]), ell([s * 0.084, -0.034 * long, -0.002], [0.0075, 0.02 * long, 0.009])));

/** A hand from the wrist up: fingers along y, palm to z, thumb to x. */
const openHand = ({ close = 1, curl = 0.012 } = {}) => {
  const palm = join(0.018, box([0, 0.043, 0], [0.033, 0.041, 0.0105], 0.01), ell([0.021, 0.026, 0.006], [0.015, 0.025, 0.012]), ell([-0.019, 0.026, 0.004], [0.014, 0.026, 0.01]), cap([0, -0.02, -0.001], [0, 0.02, 0], 0.0225, 0.022));
  const fingers = [0.06, 0.068, 0.063, 0.05].map((long, i) => {
    const x = 0.0245 - i * 0.0163, out = (1.5 - i) * 0.0045 * close, y = 0.079 - (i === 3 ? 0.006 : 0);
    return tube([[x, y, 0], [x + out * 0.6, y + long * 0.55, 0.002], [x + out, y + long, curl]], [0.0086, 0.0079, 0.0058], { steps: 6 });
  });
  const thumb = tube([[0.024, 0.02, 0.006], [0.043, 0.046, 0.012], [0.046, 0.079, 0.012]], [0.0125, 0.0098, 0.0066], { steps: 6 });
  return join(0.009, palm, join(0.0012, fingers), thumb);
};
/** A hand closed round a rod that runs along x, 0.03 in front of the palm. */
const gripHand = () => {
  const palm = join(0.016, box([0, 0.042, 0], [0.033, 0.039, 0.012], 0.011), cap([0, -0.02, -0.001], [0, 0.02, 0], 0.0225, 0.022));
  const fingers = [0, 1, 2, 3].map((i) => { const x = 0.0245 - i * 0.0163; return tube([[x, 0.074, 0.002], [x, 0.091, 0.022], [x, 0.074, 0.05], [x, 0.05, 0.045]], [0.0092, 0.0088, 0.0082, 0.0066], { steps: 10 }); });
  const thumb = tube([[0.024, 0.018, 0.008], [0.03, 0.03, 0.036], [0.012, 0.048, 0.056]], [0.0125, 0.0098, 0.0072], { steps: 7 });
  return join(0.007, palm, join(0.0012, fingers), thumb);
};
const arm = (a, b, c, thick = 1) => join(0.03, cap(a, b, 0.049 * thick, 0.0385 * thick), cap(b, c, 0.039 * thick, 0.0255 * thick), ell(a, [0.058 * thick, 0.056 * thick, 0.054 * thick]));

/** The tall crown, a kirita mukut, for a head at the origin. */
function crown({ tall = 1, wide = 1, plume = true } = {}) {
  const m = new Matrix4().makeScale(wide, 1, wide).setPosition(0, 0, -0.012);
  const y = (v) => 0.055 + v * tall;
  const gold = [
    lathe([[0.084, y(-0.012)], [0.0945, y(-0.008)], [0.0955, y(0.004)], [0.091, y(0.008)], [0.0925, y(0.03)], [0.0985, y(0.036)], [0.0985, y(0.045)], [0.09, y(0.05)], [0.09, y(0.075)], [0.0935, y(0.1)], [0.087, y(0.128)], [0.071, y(0.15)], [0.0745, y(0.156)], [0.0745, y(0.165)], [0.064, y(0.17)], [0.061, y(0.19)], [0.0455, y(0.214)], [0.049, y(0.219)], [0.049, y(0.227)], [0.035, y(0.232)], [0.031, y(0.25)], [0.0165, y(0.266)], [0.0225, y(0.276)], [0.0225, y(0.286)], [0.0085, y(0.3)], [0.0115, y(0.309)], [0.0001, y(0.336)]], m, 40),
  ];
  const red = [], green = [], pearl = [];
  const around = (count, r, h, make) => { for (let i = 0; i < count; i++) { const a = (i / count) * PI * 2; make([sin(a) * r * wide, y(h), cos(a) * r * wide - 0.012], [sin(a), 0, cos(a)], i); } };
  around(30, 0.096, -0.002, (p) => pearl.push(bead(p, 0.0052)));
  around(18, 0.094, 0.019, (p, _, i) => (i % 2 ? red : green).push(bead(p, 0.0075, [1, 1.15, 1])));
  around(34, 0.0995, 0.0405, (p) => pearl.push(bead(p, 0.0042)));
  // A ring of upright petals, tall in front.
  around(16, 0.0945, 0.043, (p, out) => gold.push(leaf(p, [out[0] * 0.32, 1, out[2] * 0.32], out, (0.052 + 0.036 * max(0, out[2]) ** 3) * tall, 0.0165)));
  around(16, 0.0985, 0.066, (p) => red.push(bead(p, 0.0045)));
  around(12, 0.0755, 0.16, (p, out) => gold.push(leaf(p, [out[0] * 0.25, 1, out[2] * 0.25], out, 0.036 * tall, 0.014)));
  around(22, 0.0755, 0.1605, (p) => pearl.push(bead(p, 0.0036)));
  around(9, 0.05, 0.223, (p, out) => gold.push(leaf(p, [out[0] * 0.2, 1, out[2] * 0.2], out, 0.025 * tall, 0.011)));
  if (plume) {
    gold.push(leaf([0, y(0.022), 0.0885 * wide], [0, 1, 0.12], [0, 0, 1], 0.148 * tall, 0.036, 0.012));
    red.push(bead([0, y(0.072), 0.111 * wide], 0.0125, [0.85, 1.25, 0.6]));
    green.push(bead([0, y(0.042), 0.108 * wide], 0.0068));
    pearl.push(bead([0, y(0.1), 0.113 * wide], 0.0068));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; pearl.push(bead([sin(a) * 0.0165, y(0.072) + cos(a) * 0.0215, 0.108 * wide], 0.0032)); }
  }
  return { gold, red, green, pearl };
}
/** Round ear ornaments with a hanging drop. */
function kundal(s, at, size = 1) {
  const p = (x, y, z) => [at[0] + s * x * size, at[1] + y * size, at[2] + z * size], front = [s * 0.45, 0, 1];
  const gold = [ring(p(0, 0, 0), 0.019 * size, 0.0052 * size, front), bead(p(0, 0, 0), 0.0125 * size, [1, 1, 0.6])];
  const pearl = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2; return bead(p(sin(a) * 0.0245, cos(a) * 0.0245, 0), 0.0038 * size); });
  gold.push(lathe([[0.0001, -0.024], [0.0185, -0.024], [0.0165, -0.022], [0.012, -0.006], [0.0001, 0]], new Matrix4().makeScale(size, size, size).setPosition(...p(0, -0.021, 0)), 14));
  for (let i = -1; i <= 1; i++) pearl.push(bead(p(i * 0.011, -0.05, 0.003), 0.0044 * size));
  return { gold, pearl, red: [bead(p(0, 0, 0.007), 0.0068 * size)] };
}
const moveAll = (set, m) => Object.fromEntries(Object.entries(set).map(([k, list]) => [k, list.map((g) => g.applyMatrix4(m))]));

/** Gold, red, green and pearl collected from everywhere on the figure. */
class Jewels {
  gold = []; red = []; green = []; pearl = [];
  add(set) { for (const [k, list] of Object.entries(set)) this[k].push(...list); return this; }
  /** A necklace that lies on the body, from one shoulder over the chest to the other. */
  necklace(body, [x, y, z], low, size, { rows = 1, stone = false, wide = 0.75 } = {}) {
    for (let k = 0; k < rows; k++) {
      const drop = low - k * size * 2.6, pts = [];
      for (let i = 0; i <= 14; i++) { const t = (i / 14) * 2 - 1; pts.push([x * t * (1 + k * 0.05), drop + (y - drop) * abs(t) ** (2 / wide), 0.02 + z * (1 - t * t * 0.75) + 0.05]); }
      const { spots, beads } = string(body, pts, size, { big: stone ? 0.3 : 0 });
      this.gold.push(...beads);
      if (stone && k === rows - 1) {
        const mid = spots[Math.round(spots.length / 2)];
        this.gold.push(bead([mid[0], mid[1] - size * 2.6, mid[2]], size * 2.7, [1, 1.2, 0.5]));
        this.red.push(bead([mid[0], mid[1] - size * 2.6, mid[2] + size * 0.9], size * 1.5, [1, 1.25, 0.7]));
        spots.forEach((p, i) => { if (i % 3 === 0) this.pearl.push(bead([p[0], p[1] - size * 1.7, p[2] + size * 0.3], size * 0.62)); });
      }
    }
    return this;
  }
  /** Rings round a limb between a and b, at share t of its length. */
  bangle(a, b, t, r, thick = 0.005, count = 1, gem = true) {
    const A = new Vector3(...a), dir = new Vector3(...b).sub(A), long = dir.length(), unit = dir.clone().normalize();
    for (let k = 0; k < count; k++) {
      const p = A.clone().addScaledVector(unit, t * long + (k - (count - 1) / 2) * thick * 1.9);
      this.gold.push(ring(p.toArray(), r, thick, unit.toArray()));
    }
    if (gem) {
      const p = A.clone().addScaledVector(unit, t * long), front = new Vector3(0, 0, 1).addScaledVector(unit, -unit.z).normalize();
      p.addScaledVector(front, r + thick * 0.6);
      this.gold.push(bead(p.toArray(), 0.013, [1, 1.2, 0.6]));
      this.red.push(bead(p.addScaledVector(front, 0.005).toArray(), 0.0078, [1, 1.2, 0.7]));
    }
    return this;
  }
  belt(body, centre, wide, size, tilt, stones = true) {
    const pts = girdle(body, centre, wide, size * 0.5, tilt, 72);
    this.gold.push(bar(pts, [size], { steps: 96, sides: 6, closed: true }));
    pts.forEach((p, i) => { if (stones && i % 3 === 0 && p[2] > centre[2] - 0.05) (i % 2 ? this.red : this.green).push(bead([p[0], p[1], p[2] + size * 0.5], size * 0.72)); });
    return pts;
  }
  parts() { return Object.fromEntries(['gold', 'red', 'green', 'pearl'].map((k) => [k, this[k].length ? merge(this[k]) : undefined])); }
}

/** Marks where the painter's face lies on a mesh, for a head placed by `m`. */
function paintFace(geometry, m, span = FACE) {
  const back = m.clone().invert(), p = geometry.getAttribute('position'), uv = new Float32Array(p.count * 2), v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(back);
    const edge = v.z < -0.02 ? 9 : 1;
    uv[i * 2] = min(1, max(0, 0.5 + (v.x * edge) / span)); uv[i * 2 + 1] = min(1, max(0, 0.5 + (v.y * edge) / span));
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}
/** Flower heads along a line that rests on the body: [x, y, z, size, kind] each. */
function mala(body, points, size, kinds, lift = 0.55, gap = 1.62) {
  const spots = hang(body, points, size, { lift: size * lift, gap });
  return spots.flatMap((p, i) => [...p.map((v) => +v.toFixed(4)), size, kinds[i % kinds.length]]);
}

/** Folds that hang in curves across a leg, and pleats that fall straight between the legs. */
const dhotiFolds = (legs, top, strength = 1) => (x, y, z) => {
  const s = x < 0 ? -1 : 1, a = atan2(x - legs(s, y), z + 0.02), t = smooth(top, top - 0.12, y);
  // The folds climb round the leg from the inside of the knee to the hip.
  const wave = sin((y - 0.085 * a * s + 0.03 * a * a) * 92) * 0.55 + sin((y - 0.12 * a * s) * 47 + 1.3) * 0.45;
  const mid = smooth(0.062, 0.03, abs(x)) * (z > 0 ? 1 : 0);
  return -0.0034 * strength * wave * t * (1 - mid) - 0.0062 * mid * sin(x * 230) * t;
};

const FIGURES = {};

// ---- Ram and Laxman ------------------------------------------------------------------------------

/** A prince with a bow, standing 1.64 to the top of the head. `bow` is the side that holds it, as the viewer sees it. */
async function archer({ bow = 1, blessing = true, sway = 0.012 }) {
  const b = bow, o = -bow;
  const headAt = new Matrix4().makeRotationFromEuler({ isEuler: true, x: 0.05, y: 0, z: -b * 0.03, order: 'XYZ' }).setPosition(b * sway * 0.6, 1.512, 0.014);
  const head = place(join(0.004, face(), ears()), headAt);
  const torso = join(0.055, ell([-b * sway, 0.87, 0], [0.134, 0.09, 0.098]), ell([0, 1.0, 0.004], [0.121, 0.12, 0.09]), ell([0, 1.175, 0], [0.155, 0.135, 0.1]), both((s) => ell([s * 0.068, 1.225, 0.066], [0.066, 0.05, 0.036])), both((s) => ell([s * 0.12, 1.31, -0.008], [0.09, 0.05, 0.06])));
  const neck = cap([0, 1.32, -0.004], [b * sway * 0.5, 1.47, 0.002], 0.056, 0.05);
  // The arm with the bow.
  const bs = [b * 0.192, 1.312, 0], be = [b * 0.325, 1.105, 0.015], bw = [b * 0.392, 1.225, 0.17], grip = [b * 0.438, 1.27, 0.232];
  const bowHand = place(gripHand(), aim(bw, [b * 0.35, 0.62, 0.7], [b * 0.35, -0.55, 0.72], { mirror: b > 0 }));
  // The other arm blesses, or rests at the waist.
  const fs = [o * 0.192, 1.312, 0], fe = blessing ? [o * 0.298, 1.075, 0.03] : [o * 0.33, 1.08, -0.035], fw = blessing ? [o * 0.268, 1.225, 0.195] : [o * 0.185, 0.985, 0.105];
  const freeHand = blessing ? place(openHand(), aim(fw, [o * 0.06, 1, 0.12], [o * -0.04, -0.12, 1], { mirror: o > 0 })) : place(openHand({ close: 0.4, curl: 0.03 }), aim(fw, [o * -0.86, -0.22, 0.36], [o * -0.3, 0, -1], { mirror: o < 0 }));
  const feet = both((s) => join(0.02, ell([s * 0.098, 0.034, 0.055], [0.041, 0.03, 0.105], [0, s * 0.16, 0]), cap([s * 0.095, 0.04, -0.01], [s * 0.095, 0.16, -0.01], 0.034, 0.04), [0, 1, 2, 3, 4].map((i) => ell([s * (0.082 + i * 0.0165 + 0.018), 0.02, 0.158 - i * i * 0.0042], [0.0095, 0.0105, 0.017]))));
  const skin = join(0.02, join(0.028, torso, neck, arm(bs, be, bw), arm(fs, fe, fw)), head, bowHand, freeHand, feet);

  const legs = (s, y) => s * (0.068 + 0.024 * smooth(0.8, 0.2, y));
  const lower = meet(join(0.035, both((s) => cap([s * 0.066, 0.85, 0], [s * 0.09, 0.47, 0.014], 0.099, 0.076)), both((s) => cap([s * 0.09, 0.47, 0.014], [s * 0.094, 0.09, -0.004], 0.076, 0.056)), ell([0, 0.89, 0], [0.139, 0.07, 0.106]),
    // The pleats gathered in front, which open towards the feet.
    tube([[0, 0.9, 0.085], [0, 0.62, 0.108], [0, 0.34, 0.096], [0, 0.16, 0.088]], [0.026, 0.036, 0.05, 0.062], { flat: [0, 0, 1, 1.7] })), above(0.088), 0.012);
  const dhoti = fold(meet(lower, below(0.95), 0.012), dhotiFolds(legs, 0.93));
  // A sash at the waist with two hanging ends, and the shawl over the shoulders and arms.
  const waist = girdle(join(0.02, torso, lower), [0, 0.928, 0], 0.3, 0.002, (a) => -0.012 * cos(a), 20);
  /** A length of cloth that hangs, thin along `flat`, with folds running down it. */
  const ribbon = (pts, r, flat) => fold(tube(pts, r, { steps: 30, flat }), (x, y, z) => -0.0016 * sin((flat[2] > 0.8 ? x : x * 0.5 + z) * 190));
  const sash = join(0.012, tube([...waist, waist[0]], [0.019, 0.019], { steps: 44 }),
    ribbon([[0.024, 0.92, 0.12], [0.046, 0.8, 0.143], [0.052, 0.62, 0.146], [0.056, 0.42, 0.136]], [0.022, 0.032, 0.041, 0.05], [0, 0, 1, 3]), ribbon([[-0.016, 0.92, 0.122], [-0.03, 0.82, 0.146], [-0.036, 0.7, 0.15], [-0.04, 0.56, 0.148]], [0.022, 0.03, 0.037, 0.044], [0, 0, 1, 3]));
  const shawl = join(0.012, both((s) => {
    const elbow = s === b ? be : fe;
    return ribbon([[s * 0.075, 1.375, -0.052], [s * 0.15, 1.375, -0.03], [s * 0.235, 1.27, -0.05], [elbow[0] + s * 0.012, elbow[1] - 0.04, elbow[2] - 0.02], [elbow[0] + s * 0.02, 0.86, 0.0], [elbow[0] - s * 0.012, 0.6, 0.02], [elbow[0] + s * 0.022, 0.34, 0.0]], [0.03, 0.036, 0.036, 0.034, 0.046, 0.056, 0.074], [s * 0.42, 0, 0.91, 3.4]);
  }), tube([[-0.075, 1.375, -0.052], [0, 1.36, -0.09], [0.075, 1.375, -0.052]], [0.03, 0.034, 0.03], { flat: [0, 0.5, 0.86, 2.6] }));
  const hair = place(fold(join(0.03, ell([0, 0.036, -0.03], [0.091, 0.096, 0.088]), cap([0, -0.02, -0.066], [0, -0.17, -0.072], 0.074, 0.075), both((s) => tube([[s * 0.083, 0.03, -0.004], [s * 0.092, -0.05, -0.022], [s * 0.112, -0.135, -0.018], [s * 0.128, -0.19, 0.026]], [0.017, 0.022, 0.022, 0.011]))), (x, y, z) => -0.0022 * sin(atan2(x, z + 0.03) * 46 + sin(y * 40) * 1.2)), headAt);

  const j = new Jewels(), body = join(0.01, skin, sash, dhoti);
  j.add(moveAll(crown(), headAt));
  for (const s of [-1, 1]) j.add(moveAll(kundal(s, [s * 0.0905, -0.058, 0.012]), headAt));
  j.necklace(skin, [0.066, 1.415, 0.07], 1.335, 0.0062, { rows: 2 }).necklace(skin, [0.1, 1.39, 0.08], 1.235, 0.0072, { stone: true });
  const armOf = (a, c) => [a.map((v, i) => v + (c[i] - v) * 0.0), c];
  j.bangle(...armOf(bs, be), 0.55, 0.049, 0.006, 2).bangle(...armOf(fs, fe), 0.55, 0.049, 0.006, 2);
  j.bangle(be, bw, 0.84, 0.0335, 0.0052, 3, false).bangle(fe, fw, 0.84, 0.0335, 0.0052, 3, false);
  for (const s of [-1, 1]) j.bangle([s * 0.095, 0.02, -0.008], [s * 0.095, 0.2, -0.008], 0.36, 0.043, 0.0062, 2, false);
  j.belt(join(0.01, sash, torso), [0, 0.93, 0], 0.3, 0.0085, (a) => -0.012 * cos(a));
  const buckle = rest(join(0.01, sash, dhoti), [0, 0.918, 0.3], 0.006);
  j.gold.push(bead(buckle, 0.026, [1.15, 1, 0.45]));
  j.red.push(bead([buckle[0], buckle[1], buckle[2] + 0.009], 0.0135, [1.1, 1, 0.6]));
  // The sacred thread, from one shoulder to the hip.
  const thread = string(skin, [[0.085, 1.37, 0.06], [0.06, 1.25, 0.15], [0, 1.12, 0.16], [-0.07, 1.0, 0.12], [-0.115, 0.95, 0.05]], 0.0035, { gap: 1.2 });
  j.gold.push(bar(thread.spots.filter((_, i) => i % 3 === 0), [0.0034], { steps: 40, sides: 5 }));
  // Kodanda, the great bow, its string, and the quiver on the back.
  const g = (dx, y) => [grip[0] + b * dx, y, grip[2]];
  j.gold.push(bar([g(-0.055, 2.03), g(-0.025, 1.985), g(0.012, 1.87), g(0.105, 1.62), g(0.075, 1.42), g(0, 1.27), g(0.075, 1.1), g(0.115, 0.85), g(0.05, 0.42), g(-0.02, 0.13), g(-0.055, 0.075)], [0.005, 0.011, 0.0145, 0.0165, 0.0165, 0.019, 0.0165, 0.0165, 0.0145, 0.011, 0.005], { steps: 72, sides: 8 }));
  j.pearl.push(bar([g(-0.042, 2.0), g(-0.044, 1.0), g(-0.042, 0.1)], [0.0021], { steps: 4, sides: 5 }));
  for (const y of [1.62, 1.42, 1.1, 0.85]) j.red.push(bead([g(y === 1.62 ? 0.105 : y === 0.85 ? 0.115 : 0.075, y)[0], y, grip[2] + 0.014], 0.0085));
  const q = aim([o * 0.02, 1.13, -0.135], [o * 0.42, 1, -0.05], [0, 0, 1]);
  j.gold.push(lathe([[0.0001, 0], [0.036, 0.004], [0.041, 0.03], [0.038, 0.06], [0.043, 0.22], [0.05, 0.235], [0.05, 0.25], [0.04, 0.25], [0.001, 0.2]], q, 18));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, at = new Vector3(sin(a) * 0.022, 0.2, cos(a) * 0.022).applyMatrix4(q), top = new Vector3(sin(a) * 0.034, 0.37 + (i % 2) * 0.025, cos(a) * 0.034).applyMatrix4(q);
    j.gold.push(bar([at.toArray(), at.clone().lerp(top, 0.5).toArray(), top.toArray()], [0.0035], { steps: 2, sides: 5 }));
    for (const turn of [0, 1]) j.red.push(leaf(at.clone().lerp(top, 0.62).toArray(), top.clone().sub(at).toArray(), turn ? [1, 0, 0.2] : [0, 0.2, 1], 0.07, 0.013, 0.002));
  }

  const flowers = [
    ...mala(join(0.01, body, shawl), [[-0.098, 1.385, 0.0], [-0.112, 1.33, 0.075], [-0.115, 1.2, 0.125], [-0.108, 1.0, 0.13], [-0.082, 0.8, 0.15], [-0.042, 0.68, 0.17], [0, 0.65, 0.175], [0.042, 0.68, 0.17], [0.082, 0.8, 0.15], [0.108, 1.0, 0.13], [0.115, 1.2, 0.125], [0.112, 1.33, 0.075], [0.098, 1.385, 0.0]], 0.0205, [0, 0, 0, 0, 1, 2, 1], 0.7, 1.5),
  ];
  const whole = join(0, skin, dhoti, sash, shawl, hair);
  const [mSkin, mDhoti, mSash, mShawl, mHair] = await Promise.all([mesh(skin, 0.0042, { keep: 0.2, error: 0.0008 }), mesh(dhoti, 0.0055, { keep: 0.2, error: 0.001 }), mesh(sash, 0.0046, { keep: 0.2, error: 0.0008 }), mesh(shawl, 0.005, { keep: 0.2, error: 0.0008 }), mesh(hair, 0.0055, { keep: 0.25 })]);
  hide(mSkin, join(0, dhoti, hair, sash)); hide(mDhoti, join(0, sash, shawl)); hide(mHair, skin);
  return pack({ skin: paintFace(mSkin, headAt), cloth: mDhoti, sash: mSash, shawl: mShawl, hair: mHair, ...j.parts() }, whole, { flowers });
}
FIGURES.ram = () => archer({ bow: 1, blessing: true });
FIGURES.laxman = () => archer({ bow: -1, blessing: false, sway: 0.014 });

// ---- Sita ----------------------------------------------------------------------------------------

FIGURES.sita = async () => {
  const headAt = new Matrix4().makeRotationFromEuler({ isEuler: true, x: 0.07, y: 0, z: 0.045, order: 'XYZ' }).setPosition(-0.004, 1.402, 0.016);
  const head = place(join(0.004, face({ jaw: 0.93, nose: 0.9 }), ears(1)), headAt);
  const torso = join(0.05, ell([0, 0.82, 0], [0.145, 0.1, 0.105]), ell([0, 0.965, 0.004], [0.098, 0.1, 0.078]), ell([0, 1.1, 0], [0.126, 0.115, 0.086]), both((s) => ell([s * 0.112, 1.21, -0.006], [0.066, 0.042, 0.05])));
  const neck = cap([0, 1.22, -0.004], [-0.002, 1.36, 0.002], 0.046, 0.0415);
  const rs = [-0.158, 1.21, 0], re = [-0.246, 0.995, 0.03], rw = [-0.148, 1.105, 0.18], ls = [0.158, 1.21, 0], le = [0.232, 0.985, -0.005], lw = [0.262, 0.79, 0.1];
  const lotusHand = place(gripHand(), aim(rw, [0.35, 0.8, 0.42], [0.45, -0.32, 0.8]));
  const giving = place(openHand({ close: 0.8 }), aim(lw, [0.08, -1, 0.2], [0, 0.16, 1]));
  const skin = join(0.018, join(0.026, torso, neck, arm(rs, re, rw, 0.84), arm(ls, le, lw, 0.84)), head, lotusHand, giving, both((s) => join(0.012, ell([s * 0.075, 0.03, 0.105], [0.034, 0.024, 0.07]), [0, 1, 2, 3, 4].map((i) => ell([s * (0.057 + i * 0.0135), 0.018, 0.172 - i * i * 0.0035], [0.0075, 0.009, 0.0135])))));

  const blouse = meet(grow(join(0.03, ell([0, 1.1, 0], [0.128, 0.118, 0.089]), both((s) => ell([s * 0.056, 1.115, 0.058], [0.058, 0.055, 0.05])), both((s) => cap([s * 0.158, 1.21, 0], [s * 0.2, 1.1, 0.014], 0.05, 0.043)), both((s) => ell([s * 0.112, 1.21, -0.006], [0.067, 0.042, 0.052]))), 0.006), join(0.02, below(1.215), cut(below(1.3), orb([0, 1.28, 0.06], 0.092), 0.012)), 0.006);
  const cone = meet(join(0.05, ell([0, 0.83, 0], [0.15, 0.09, 0.112]), cap([0, 0.76, 0], [0, 0.16, 0.012], 0.135, 0.2)), above(0.034), 0.014);
  const flatter = place(cone, new Matrix4().makeScale(1, 1, 0.8));
  const skirt = fold({ ...cone, d: (x, y, z) => cone.d(x, y, z * 1.22) * 0.84 }, (x, y, z) => {
    const a = atan2(x, z), t = smooth(0.84, 0.5, y), front = smooth(0.8, 0.25, abs(a));
    return -0.0078 * t * (front * sin(a * 34 + sin(y * 5) * 0.4) * 0.9 + (1 - front) * sin(a * 12 + y * 9) * 0.95) - 0.003 * sin(a * 60) * front * t;
  });
  void flatter;
  // The end of the sari: across the body, over the shoulder, then behind the crown as a veil.
  const across = fold(join(0.02, tube([[-0.16, 0.86, 0.02], [-0.1, 0.92, 0.112], [0.01, 1.03, 0.125], [0.085, 1.16, 0.1], [0.125, 1.262, 0.012], [0.13, 1.2, -0.085]], [0.034, 0.04, 0.042, 0.038, 0.034, 0.034]), tube([[-0.13, 0.84, 0.05], [-0.05, 0.9, 0.122], [0.05, 1.0, 0.122], [0.115, 1.13, 0.085], [0.155, 1.24, 0.004]], [0.028, 0.032, 0.034, 0.03, 0.028])), (x, y) => -0.0042 * sin((y - x * 0.95) * 170));
  const veilOut = join(0.05, ell([0, 1.4, -0.07], [0.15, 0.2, 0.14]), ell([0, 1.12, -0.1], [0.25, 0.33, 0.115]), ell([0, 0.72, -0.105], [0.27, 0.42, 0.1]));
  const veil = fold(cut(veilOut, join(0.05, ell([0, 1.385, 0.006], [0.128, 0.195, 0.16]), ell([0, 1.1, 0.0], [0.224, 0.36, 0.155]), ell([0, 0.7, 0.01], [0.245, 0.46, 0.15])), 0.01), (x, y, z) => -0.0036 * sin(atan2(x, z + 0.32) * 74 + y * 5));
  const hair = place(fold(join(0.02, ell([0, 0.034, -0.026], [0.0885, 0.0945, 0.086]), ell([0, -0.02, -0.07], [0.07, 0.08, 0.05])), (x, y, z) => -0.0018 * sin(atan2(x, y + 0.02) * 54)), headAt);

  const j = new Jewels(), clothed = join(0.008, skin, blouse, across);
  j.add(moveAll(crown({ tall: 0.84, wide: 0.96 }), headAt));
  for (const s of [-1, 1]) j.add(moveAll(kundal(s, [s * 0.087, -0.06, 0.012], 1.05), headAt));
  // The nose ring, on her left.
  j.gold.push(ring(new Vector3(0.0165, -0.036, 0.0965).applyMatrix4(headAt).toArray(), 0.0105, 0.0011, [0.5, 0, 1]));
  j.red.push(bead(new Vector3(0.0165, -0.0465, 0.099).applyMatrix4(headAt).toArray(), 0.0024));
  j.necklace(join(0.01, skin, blouse), [0.052, 1.305, 0.06], 1.238, 0.0058, { rows: 2 }).necklace(join(0.01, skin, blouse), [0.078, 1.27, 0.08], 1.165, 0.0066, { stone: true });
  j.bangle(rs, re, 0.62, 0.0425, 0.005, 2).bangle(ls, le, 0.62, 0.0425, 0.005, 2);
  j.bangle(re, rw, 0.8, 0.0288, 0.0042, 5, false).bangle(le, lw, 0.8, 0.0288, 0.0042, 5, false);
  j.belt(join(0.01, skirt, across, torso), [0, 0.86, 0], 0.32, 0.008, (a) => -0.016 * cos(a));
  // The hem of the skirt is woven with gold.
  for (const [y, r] of [[0.062, 0.007], [0.092, 0.0038]]) j.gold.push(bar(girdle(skirt, [0, y, 0], 0.36, 0.0015, undefined, 150), [r], { steps: 220, sides: 5, closed: true }));
  for (const s of [-1, 1]) j.bangle([s * 0.075, 0.05, 0.06], [s * 0.075, 0.1, 0.05], 0.4, 0.033, 0.005, 2, false);
  // A lotus on its stem.
  const bud = [-0.098, 1.292, 0.266], petals = [];
  for (const [n, open, long, wide] of [[5, 0.25, 0.066, 0.02], [8, 0.62, 0.068, 0.022], [9, 1.15, 0.064, 0.021]]) for (let i = 0; i < n; i++) { const a = ((i + open) / n) * PI * 2; petals.push(leaf(bud, [sin(a) * open, 1, cos(a) * open], [-sin(a), open, -cos(a)], long, wide, 0.006)); }
  const stem = bar([[-0.12, 0.93, 0.225], [-0.113, 1.1, 0.236], [-0.105, 1.2, 0.252], bud], [0.0052, 0.0062], { steps: 14, sides: 6 });

  const flowers = mala(join(0.01, clothed, skirt), [[-0.088, 1.275, 0.0], [-0.1, 1.22, 0.07], [-0.1, 1.1, 0.13], [-0.09, 0.93, 0.145], [-0.066, 0.77, 0.16], [-0.032, 0.68, 0.17], [0, 0.66, 0.172], [0.032, 0.68, 0.17], [0.066, 0.77, 0.16], [0.09, 0.93, 0.15], [0.1, 1.1, 0.14], [0.1, 1.22, 0.07], [0.088, 1.275, 0.0]], 0.0185, [2, 1, 0, 0, 1], 0.7, 1.5);
  const whole = join(0, skin, skirt, blouse, across, veil, hair);
  const [mSkin, mSkirt, mBlouse, mAcross, mVeil, mHair] = await Promise.all([mesh(skin, 0.0042, { keep: 0.2, error: 0.0008 }), mesh(skirt, 0.005, { keep: 0.2, error: 0.0008 }), mesh(blouse, 0.0055, { keep: 0.25 }), mesh(across, 0.005, { keep: 0.2, error: 0.001 }), mesh(veil, 0.0066, { keep: 0.2, error: 0.001 }), mesh(hair, 0.0055, { keep: 0.25 })]);
  hide(mSkin, join(0, skirt, blouse, across, hair)); hide(mBlouse, across); hide(mHair, join(0, skin, veil));
  return pack({ skin: paintFace(mSkin, headAt), cloth: mSkirt, sash: mBlouse, shawl: merge([mAcross, mVeil]), hair: mHair, lotus: merge(petals), stem, ...j.parts() }, whole, { flowers });
};

// ---- Hanuman -------------------------------------------------------------------------------------

/** On one knee, hands joined, looking up at Ram. */
FIGURES.hanuman = async () => {
  const headAt = new Matrix4().makeRotationFromEuler({ isEuler: true, x: -0.1, y: 0, z: 0, order: 'XYZ' }).setPosition(0, 1.02, 0.045);
  let f = join(0.045, ell([0, 0.035, -0.012], [0.083, 0.088, 0.09]), ell([0, -0.03, 0.012], [0.072, 0.074, 0.07]));
  f = join(0.02, f, both((s) => ell([s * 0.032, 0.029, 0.069], [0.029, 0.0105, 0.016], [0, 0, s * 0.08])));
  f = cut(f, join(0.002, both((s) => ell([s * 0.033, 0.006, 0.098], [0.02, 0.0105, 0.012]))), 0.014);
  f = join(0.004, f, both((s) => ell([s * 0.033, 0.0055, 0.068], [0.0205, 0.0115, 0.0165])));
  // The muzzle: broad and round, with a short nose above it.
  f = join(0.02, f, ell([0, -0.052, 0.075], [0.05, 0.036, 0.042]), both((s) => ell([s * 0.026, -0.046, 0.092], [0.028, 0.026, 0.024])));
  f = join(0.008, f, cap([0, 0.012, 0.085], [0, -0.02, 0.108], 0.0085, 0.0105), both((s) => ell([s * 0.0095, -0.024, 0.11], [0.0085, 0.0065, 0.0075])));
  f = cut(f, both((s) => tube([[0, -0.057, 0.125], [s * 0.022, -0.0615, 0.12], [s * 0.043, -0.053, 0.099]], [0.0026, 0.0026, 0.001]))[0], 0.004);
  f = cut(f, tube([[0, -0.057, 0.125], [0.022, -0.0615, 0.12], [0.043, -0.053, 0.099]], [0.0026, 0.0026, 0.001]), 0.004);
  const head = place(join(0.006, f, ears(1.15)), headAt);
  const torso = join(0.055, ell([0, 0.36, 0], [0.15, 0.1, 0.11]), ell([0, 0.49, 0.004], [0.132, 0.12, 0.1]), ell([0, 0.655, 0], [0.178, 0.135, 0.114]), both((s) => ell([s * 0.075, 0.7, 0.076], [0.074, 0.054, 0.04])), both((s) => ell([s * 0.14, 0.79, -0.008], [0.098, 0.055, 0.068])));
  const neck = cap([0, 0.8, 0], [0, 0.96, 0.03], 0.068, 0.06);
  const arms = both((s) => arm([s * 0.222, 0.79, 0], [s * 0.285, 0.575, 0.1], [s * 0.05, 0.655, 0.245], 1.18));
  const hands = both((s) => place(openHand({ close: 0, curl: 0.002 }), aim([s * 0.0155, 0.665, 0.262], [0, 1, 0.14], [-s, 0, 0], { mirror: s < 0 })));
  const up = { hip: [-0.1, 0.35, 0.02], knee: [-0.205, 0.455, 0.3], ankle: [-0.2, 0.075, 0.285] }, down = { hip: [0.1, 0.32, 0.02], knee: [0.2, 0.085, 0.27], ankle: [0.18, 0.07, -0.14] };
  const legs = [up, down].map((l) => join(0.04, cap(l.hip, l.knee, 0.108, 0.07), cap(l.knee, l.ankle, 0.066, 0.043)));
  const feet = [join(0.02, ell([-0.2, 0.034, 0.345], [0.045, 0.031, 0.105]), [0, 1, 2, 3, 4].map((i) => ell([-0.17 - i * 0.0165, 0.02, 0.45 - i * i * 0.0042], [0.0095, 0.0105, 0.017]))), ell([0.18, 0.05, -0.2], [0.04, 0.045, 0.075])];
  const tail = tube([[0, 0.31, -0.09], [-0.12, 0.24, -0.24], [-0.33, 0.34, -0.3], [-0.42, 0.66, -0.28], [-0.36, 1.0, -0.24], [-0.38, 1.28, -0.22], [-0.27, 1.45, -0.2], [-0.16, 1.4, -0.19], [-0.17, 1.31, -0.18]], [0.034, 0.03, 0.027, 0.025, 0.023, 0.022, 0.022, 0.026, 0.012], { steps: 60 });
  const skin = join(0.02, join(0.03, torso, neck, arms, legs, tail), head, join(0.0005, hands), feet);

  const lower = join(0.05, ell([0, 0.375, 0], [0.16, 0.09, 0.122]), cap(up.hip, [-0.196, 0.442, 0.272], 0.122, 0.09), cap(down.hip, [0.186, 0.12, 0.236], 0.122, 0.092));
  const dhoti = fold(meet(lower, below(0.47), 0.012), (x, y, z) => -0.0048 * sin((y * 0.5 + z * 1.1 - abs(x) * 0.4) * 105) * smooth(0.46, 0.4, y));
  const waist = girdle(join(0.02, torso, lower), [0, 0.432, 0], 0.32, 0.002, (a) => -0.012 * cos(a), 20);
  const sash = fold(join(0.012, tube([...waist, waist[0]], [0.022, 0.022], { steps: 44 }), tube([[0.0, 0.43, 0.135], [0.0, 0.33, 0.172], [0.0, 0.2, 0.19], [0.0, 0.07, 0.2]], [0.024, 0.04, 0.052, 0.064], { flat: [0, 0, 1, 3] })), (x) => -0.0017 * sin(x * 200) * smooth(0.09, 0.05, abs(x)));
  const shawl = join(0.01, both((s) => fold(tube([[s * 0.085, 0.87, -0.07], [s * 0.18, 0.875, -0.03], [s * 0.27, 0.77, -0.045], [s * 0.32, 0.56, 0.05], [s * 0.335, 0.34, 0.03], [s * 0.35, 0.1, 0.03]], [0.034, 0.04, 0.04, 0.04, 0.052, 0.07], { flat: [s * 0.42, 0, 0.91, 3.2] }), (x, y, z) => -0.0016 * sin((x + z) * 190))), tube([[-0.085, 0.87, -0.07], [0, 0.85, -0.105], [0.085, 0.87, -0.07]], [0.028, 0.03, 0.028]));
  const hair = place(fold(join(0.03, ell([0, 0.034, -0.028], [0.095, 0.098, 0.09]), cap([0, -0.02, -0.06], [0, -0.13, -0.066], 0.078, 0.08)), (x, y, z) => -0.0022 * sin(atan2(x, z + 0.03) * 44 + sin(y * 40))), headAt);

  const j = new Jewels();
  j.add(moveAll(crown({ tall: 0.86, wide: 1.03 }), headAt));
  for (const s of [-1, 1]) j.add(moveAll(kundal(s, [s * 0.094, -0.064, 0.012], 1.1), headAt));
  j.necklace(skin, [0.078, 0.9, 0.08], 0.81, 0.0068, { rows: 2 }).necklace(skin, [0.112, 0.875, 0.09], 0.72, 0.0078, { stone: true });
  for (const s of [-1, 1]) j.bangle([s * 0.222, 0.79, 0], [s * 0.285, 0.575, 0.1], 0.5, 0.0575, 0.0066, 2).bangle([s * 0.285, 0.575, 0.1], [s * 0.05, 0.655, 0.245], 0.8, 0.0385, 0.0056, 3, false);
  j.bangle(up.knee, up.ankle, 0.86, 0.0515, 0.0066, 2, false);
  j.belt(join(0.01, sash, torso), [0, 0.436, 0], 0.32, 0.0088, (a) => -0.012 * cos(a));
  // The gada stands beside him.
  const m = aim([0.45, 0, 0.12], [0.05, 1, -0.05], [0, 0, 1]);
  j.gold.push(lathe([[0.0001, 0], [0.03, 0.002], [0.034, 0.02], [0.018, 0.045], [0.0165, 0.4], [0.021, 0.42], [0.0165, 0.44], [0.0175, 0.62], [0.034, 0.64], [0.036, 0.655], [0.075, 0.675], [0.106, 0.725], [0.112, 0.775], [0.1, 0.83], [0.07, 0.868], [0.042, 0.882], [0.046, 0.894], [0.03, 0.91], [0.012, 0.925], [0.016, 0.94], [0.0001, 0.965]], m, 32));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, at = (r, y) => new Vector3(sin(a) * r, y, cos(a) * r).applyMatrix4(m).toArray(); j.gold.push(bar([at(0.04, 0.655), at(0.097, 0.7), at(0.114, 0.775), at(0.094, 0.843), at(0.046, 0.88)], [0.005, 0.0082, 0.005], { steps: 14, sides: 6 })); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2; j.red.push(bead(new Vector3(sin(a) * 0.036, 0.648, cos(a) * 0.036).applyMatrix4(m).toArray(), 0.0052)); }

  const flowers = mala(join(0.01, skin, sash), [[-0.115, 0.88, 0.0], [-0.135, 0.82, 0.08], [-0.135, 0.7, 0.135], [-0.11, 0.55, 0.14], [-0.06, 0.45, 0.16], [0, 0.42, 0.17], [0.06, 0.45, 0.16], [0.11, 0.55, 0.14], [0.135, 0.7, 0.135], [0.135, 0.82, 0.08], [0.115, 0.88, 0.0]], 0.0205, [0, 0, 2], 0.7, 1.5);
  const whole = join(0, skin, dhoti, sash, shawl, hair);
  const [mSkin, mDhoti, mSash, mShawl, mHair] = await Promise.all([mesh(skin, 0.0044, { keep: 0.16, error: 0.0009 }), mesh(dhoti, 0.0055, { keep: 0.2, error: 0.001 }), mesh(sash, 0.0046, { keep: 0.2, error: 0.0008 }), mesh(shawl, 0.005, { keep: 0.2, error: 0.0008 }), mesh(hair, 0.0055, { keep: 0.25 })]);
  hide(mSkin, join(0, dhoti, hair, sash)); hide(mDhoti, sash); hide(mHair, skin);
  return pack({ skin: paintFace(mSkin, headAt), cloth: mDhoti, sash: mSash, shawl: mShawl, hair: mHair, ...j.parts() }, whole, { flowers });
};

// ---- Ganesha -------------------------------------------------------------------------------------

/** Seated, four arms, 1.55 to the top of the crown. His broken tusk is on the viewer's right. */
FIGURES.ganesh = async () => {
  const headAt = new Matrix4().setPosition(0, 1.0, 0.09);
  let head = join(0.07, ell([0, 1.02, 0.05], [0.198, 0.18, 0.175]), both((s) => ell([s * 0.083, 1.115, 0.105], [0.098, 0.08, 0.092])), both((s) => ell([s * 0.115, 0.935, 0.125], [0.085, 0.085, 0.085])));
  // Brow and eyelids; the painter adds the eyes.
  head = join(0.02, head, both((s) => ell([s * 0.112, 1.032, 0.208], [0.045, 0.012, 0.02], [0, s * 0.5, s * -0.22])));
  head = join(0.006, head, both((s) => ell([s * 0.113, 1.0, 0.196], [0.031, 0.0165, 0.018], [0, s * 0.55, s * -0.1])));
  const trunk = tube([[0, 1.03, 0.17], [0, 0.9, 0.265], [0.004, 0.765, 0.352], [0.03, 0.635, 0.408], [0.09, 0.53, 0.43], [0.175, 0.488, 0.432], [0.25, 0.53, 0.43], [0.262, 0.605, 0.43], [0.216, 0.632, 0.436]], [0.098, 0.084, 0.071, 0.061, 0.053, 0.046, 0.04, 0.034, 0.025], { steps: 72, ripple: (s) => 0.0013 * sin(s * 150) * smooth(0.05, 0.16, s) });
  const ear = (s) => {
    const m = new Matrix4().makeRotationFromEuler({ isEuler: true, x: 0.05, y: s * -0.42, z: s * 0.08, order: 'YXZ' }).setPosition(s * 0.18, 1.02, 0.045);
    const plate = join(0.06, ell([s * 0.155, 0.045, 0], [0.165, 0.165, 0.024]), ell([s * 0.12, -0.11, 0], [0.115, 0.15, 0.022]), ell([s * 0.07, -0.235, 0.0], [0.055, 0.075, 0.02]));
    // Hollowed in front, with a rolled rim and soft waves.
    const hollow = cut(plate, join(0.05, ell([s * 0.15, 0.04, 0.034], [0.135, 0.135, 0.024]), ell([s * 0.115, -0.105, 0.032], [0.088, 0.125, 0.022])), 0.016);
    return place(fold(hollow, (x, y) => -0.0036 * sin(hypot(x, y * 0.9) * 74)), m);
  };
  const tusks = [tube([[-0.1, 0.905, 0.22], [-0.136, 0.852, 0.3], [-0.146, 0.858, 0.39]], [0.0245, 0.0205, 0.0065], { steps: 12 }), cap([0.1, 0.905, 0.22], [0.126, 0.866, 0.282], 0.0245, 0.0215)];
  const belly = join(0.07, ell([0, 0.2, 0], [0.3, 0.19, 0.24]), ell([0, 0.43, 0.075], [0.325, 0.3, 0.285]), ell([0, 0.7, 0.01], [0.27, 0.2, 0.19]), both((s) => ell([s * 0.13, 0.725, 0.13], [0.12, 0.08, 0.07])), both((s) => ell([s * 0.24, 0.8, -0.01], [0.115, 0.09, 0.105])));
  const navel = ell([0, 0.375, 0.365], [0.014, 0.018, 0.02]);
  const T = 1.55;
  const A = {
    bless: { a: [-0.3, 0.8, 0.02], b: [-0.45, 0.575, 0.1], c: [-0.4, 0.69, 0.3], hand: place(openHand({ close: 0.6 }), aim([-0.4, 0.69, 0.3], [-0.05, 1, 0.12], [0.03, -0.12, 1], { size: 1.32 })) },
    sweet: { a: [0.3, 0.8, 0.02], b: [0.455, 0.55, 0.1], c: [0.36, 0.475, 0.315], hand: place(openHand({ close: 0.5, curl: 0.03 }), aim([0.36, 0.475, 0.315], [-0.62, 0.05, 0.78], [0, 1, 0], { size: 1.32, mirror: true })) },
    axe: { a: [-0.27, 0.85, -0.05], b: [-0.51, 0.86, -0.06], c: [-0.56, 1.07, 0.0], hand: place(gripHand(), aim([-0.56, 1.07, 0.0], [-0.06, 1, 0.3], [0.1, -0.3, 1], { size: 1.25 })) },
    lotus: { a: [0.27, 0.85, -0.05], b: [0.51, 0.86, -0.06], c: [0.56, 1.07, 0.0], hand: place(gripHand(), aim([0.56, 1.07, 0.0], [0.06, 1, 0.3], [-0.1, -0.3, 1], { size: 1.25, mirror: true })) },
  };
  const limbs = Object.values(A).map(({ a, b, c }) => join(0.04, cap(a, b, 0.052 * T, 0.041 * T), cap(b, c, 0.041 * T, 0.0265 * T)));
  const feet = [join(0.02, ell([0.17, 0.085, 0.452], [0.095, 0.036, 0.05], [0, 0.35, 0]), [0, 1, 2, 3, 4].map((i) => ell([0.275 - i * i * 0.002, 0.107 - i * 0.0125, 0.42 + i * 0.006], [0.021, 0.0105, 0.012]))), join(0.02, ell([-0.24, 0.07, 0.42], [0.09, 0.034, 0.05], [0, -0.35, 0]), [0, 1, 2, 3, 4].map((i) => ell([-0.335 + i * i * 0.002, 0.09 - i * 0.0115, 0.385 + i * 0.006], [0.021, 0.0105, 0.012])))];
  const upper = join(0.035, cut(belly, navel, 0.012), limbs);
  const skin = join(0.022, join(0.045, upper, join(0.05, head, trunk)), both(ear), tusks, Object.values(A).map((v) => v.hand), feet);

  const lap = join(0.05, cap([-0.13, 0.17, 0.06], [-0.47, 0.135, 0.22], 0.15, 0.108), cap([0.13, 0.17, 0.06], [0.47, 0.135, 0.22], 0.15, 0.108), cap([0.47, 0.12, 0.22], [0.07, 0.088, 0.385], 0.1, 0.066), cap([-0.47, 0.12, 0.22], [-0.14, 0.075, 0.375], 0.1, 0.064), ell([0, 0.12, 0], [0.33, 0.13, 0.27]));
  const dhoti = fold(meet(lap, above(0.006), 0.01), (x, y, z) => -0.006 * sin((hypot(x * 0.5, z * 1.2) + y * 0.9) * 82) - 0.0025 * sin((x - z) * 130));
  const fan = fold(meet(ell([0, 0.02, 0.44], [0.11, 0.04, 0.085]), above(0.006), 0.008), (x, y, z) => -0.006 * sin(atan2(x, z - 0.36) * 24));
  const shawl = join(0.012, both((s) => fold(tube([[s * 0.13, 0.885, -0.11], [s * 0.3, 0.9, -0.06], [s * 0.375, 0.75, -0.08], [s * 0.5, 0.52, 0.0], [s * 0.56, 0.3, 0.05], [s * 0.6, 0.03, 0.14]], [0.04, 0.05, 0.05, 0.05, 0.062, 0.088], { flat: [s * 0.42, 0, 0.91, 3] }), (x, y, z) => -0.002 * sin((x + z) * 150))), tube([[-0.13, 0.885, -0.11], [0, 0.88, -0.16], [0.13, 0.885, -0.11]], [0.034, 0.036, 0.034]));

  const j = new Jewels();
  const big = new Matrix4().makeScale(1.86, 1.5, 1.86).setPosition(0, 1.088, 0.062);
  j.add(moveAll(crown({ tall: 0.86 }), big));
  j.necklace(skin, [0.17, 0.87, 0.14], 0.775, 0.0105, { rows: 2 }).necklace(skin, [0.225, 0.86, 0.16], 0.655, 0.0115, { stone: true });
  for (const { a, b, c } of Object.values(A)) j.bangle(a, b, 0.5, 0.0735, 0.0085, 2).bangle(b, c, 0.84, 0.0475, 0.0072, 3, false);
  j.belt(skin, [0, 0.335, 0.03], 0.5, 0.0125, (a) => -0.045 * cos(a));
  const drop = rest(skin, [0, 0.27, 0.5], 0.01);
  j.gold.push(bead(drop, 0.034, [1.2, 1, 0.45])); j.red.push(bead([drop[0], drop[1], drop[2] + 0.012], 0.018, [1.1, 1, 0.6]));
  j.gold.push(lathe([[0.0001, -0.016], [0.024, -0.016], [0.0285, -0.012], [0.027, 0.016], [0.0001, 0.02]], aim([0.126, 0.866, 0.282], [0.36, -0.52, 0.77], [0, 1, 0.5]), 20), ring([-0.124, 0.87, 0.272], 0.0245, 0.0052, [-0.36, -0.45, 0.82]));
  // An ornament hangs down the forehead and the top of the trunk.
  const brow = [[0, 1.17, 0.3], [0, 1.1, 0.32], [0, 1.03, 0.34]].map((p) => rest(skin, p, 0.004));
  brow.forEach((p, i) => { j.gold.push(bead(p, 0.019 - i * 0.003, [1, 1.2, 0.5])); j.red.push(bead([p[0], p[1], p[2] + 0.007], 0.0095 - i * 0.0015)); });
  // The snake he wears as his thread is a cord of gold here.
  const cord = string(upper, [[0.16, 0.87, 0.1], [0.17, 0.72, 0.24], [0.13, 0.55, 0.38], [0.02, 0.4, 0.42], [-0.13, 0.33, 0.38], [-0.27, 0.3, 0.25]], 0.006, { gap: 1.2 });
  j.gold.push(bar(cord.spots.filter((_, i) => i % 3 === 0), [0.0062], { steps: 60, sides: 6 }));
  for (const [p, q] of [[[0.24, 0.105, 0.4], [0.06, 0.08, 0.46]], [[-0.3, 0.095, 0.36], [-0.14, 0.07, 0.42]]]) j.bangle(p, q, 0.2, 0.052, 0.0068, 2, false);
  // The axe, and a lotus.
  const haft = [-0.563, 1.145, 0.055];
  j.gold.push(bar([[haft[0], 0.93, haft[2] + 0.02], haft, [haft[0], 1.4, haft[2] - 0.02]], [0.0125, 0.0115, 0.0125], { steps: 12, sides: 8 }), bead([haft[0], 1.41, haft[2] - 0.021], 0.02), bead([haft[0], 0.925, haft[2] + 0.02], 0.0175));
  const blade = await mesh(meet(cut(ell([-0.645, 1.325, 0.04], [0.1, 0.085, 0.016]), join(0, ell([-0.62, 1.445, 0.04], [0.09, 0.06, 0.06]), ell([-0.62, 1.205, 0.04], [0.09, 0.06, 0.06])), 0.004), box([-0.65, 1.325, 0.04], [0.1, 0.12, 0.04], 0.002), 0.002), 0.004, { keep: 0.15 });
  j.gold.push(blade);
  const petals = [], bud = [0.572, 1.295, 0.05];
  for (const [n, open, long, wide] of [[5, 0.25, 0.088, 0.026], [8, 0.62, 0.092, 0.029], [9, 1.15, 0.086, 0.028]]) for (let i = 0; i < n; i++) { const a = ((i + open) / n) * PI * 2; petals.push(leaf(bud, [sin(a) * open, 1, cos(a) * open], [-sin(a), open, -cos(a)], long, wide, 0.008)); }
  const stem = bar([[0.555, 0.96, 0.085], [0.563, 1.145, 0.055], bud], [0.0075, 0.009], { steps: 12, sides: 6 });
  // A bowl of modaks in the hand, which the trunk is about to taste.
  const bowl = [0.292, 0.497, 0.408], sweets = [];
  j.gold.push(lathe([[0.0001, 0], [0.034, 0.002], [0.036, 0.01], [0.058, 0.022], [0.079, 0.052], [0.084, 0.054], [0.079, 0.056], [0.056, 0.03], [0.0001, 0.02]], new Matrix4().setPosition(...bowl), 30));
  const modak = (x, y, z, s = 1) => sweets.push(lathe([[0.0001, 0], [0.018, 0.001], [0.026, 0.011], [0.024, 0.024], [0.0125, 0.037], [0.004, 0.047], [0.0001, 0.05]], new Matrix4().makeScale(s, s, s).setPosition(bowl[0] + x, bowl[1] + y, bowl[2] + z), 14));
  for (let i = 0; i < 6; i++) modak(sin(i * 1.047) * 0.044, 0.034, cos(i * 1.047) * 0.044); modak(0, 0.048, 0, 1.1);

  // Mooshak waits below with a sweet of his own.
  const M = new Matrix4().makeRotationY(0.5).setPosition(-0.52, 0, 0.56);
  const mouse = place(join(0.03, ell([0, 0.075, -0.03], [0.062, 0.068, 0.095]), ell([0, 0.112, 0.07], [0.041, 0.04, 0.052]), ell([0, 0.1, 0.118], [0.018, 0.017, 0.026]), join(0.008, both((s) => ell([s * 0.036, 0.155, 0.05], [0.026, 0.028, 0.008], [0, s * -0.3, 0]))), both((s) => ell([s * 0.034, 0.02, 0.03], [0.018, 0.018, 0.04])), tube([[0, 0.05, -0.11], [0.07, 0.02, -0.18], [0.15, 0.02, -0.14]], [0.012, 0.009, 0.004])), M);
  sweets.push(lathe([[0.0001, 0], [0.018, 0.001], [0.026, 0.011], [0.024, 0.024], [0.0125, 0.037], [0.004, 0.047], [0.0001, 0.05]], new Matrix4().makeTranslation(0, 0.035, 0.155).premultiply(M), 14));
  const eyes = both((s) => bead(new Vector3(s * 0.026, 0.127, 0.104).applyMatrix4(M).toArray(), 0.0062));

  const flowers = [
    ...mala(join(0.02, upper, dhoti), [[-0.25, 0.885, 0.02], [-0.285, 0.78, 0.13], [-0.275, 0.6, 0.27], [-0.2, 0.42, 0.36], [-0.1, 0.32, 0.385], [0, 0.29, 0.39], [0.1, 0.32, 0.385], [0.2, 0.42, 0.36], [0.275, 0.6, 0.27], [0.285, 0.78, 0.13], [0.25, 0.885, 0.02]], 0.029, [0, 0, 0, 1, 2, 1], 0.6, 1.5),
  ];
  const whole = join(0, skin, dhoti, fan, shawl, mouse);
  const [mSkin, mDhoti, mFan, mShawl, mMouse] = await Promise.all([mesh(skin, 0.0062, { keep: 0.2, error: 0.0009 }), mesh(dhoti, 0.0075, { keep: 0.2, error: 0.001 }), mesh(fan, 0.005, { keep: 0.2, error: 0.001 }), mesh(shawl, 0.0075, { keep: 0.2, error: 0.001 }), mesh(mouse, 0.005, { keep: 0.2, error: 0.001 })]);
  hide(mSkin, dhoti); hide(mDhoti, join(0, skin));
  return pack({ skin: paintFace(mSkin, headAt, 0.6), cloth: merge([mDhoti]), sash: mFan, shawl: mShawl, lotus: merge(petals), stem, sweet: merge(sweets), mouse: mMouse, hair: merge(eyes), ...j.parts() }, whole, { flowers });
};

// ---- The stone elephants beside the stairs ---------------------------------------------------------

/** A temple elephant standing with its trunk raised in greeting, 1.5 long and 1.35 high, all of one stone. */
FIGURES.gaja = async () => {
  const body = join(0.09, ell([0, 0.78, -0.16], [0.27, 0.29, 0.42]), ell([0, 0.84, 0.12], [0.24, 0.25, 0.26]), ell([0, 0.72, -0.46], [0.2, 0.22, 0.16]));
  const leg = (x, z, s) => join(0.03, cap([x, 0.6, z], [x * 1.04, 0.12, z + s], 0.115, 0.094), cap([x * 1.04, 0.08, z + s], [x * 1.04, 0.05, z + s], 0.102, 0.108), [-1, 0, 1].map((i) => ell([x * 1.04 + i * 0.05, 0.03, z + s + 0.1 - abs(i) * 0.018], [0.026, 0.026, 0.018])));
  const legs = [leg(0.15, 0.17, 0.02), leg(-0.15, 0.17, 0.02), leg(0.15, -0.42, -0.02), leg(-0.15, -0.42, -0.02)];
  const head = join(0.05, ell([0, 1.0, 0.42], [0.165, 0.19, 0.17]), both((s) => ell([s * 0.068, 1.12, 0.4], [0.085, 0.08, 0.09])), ell([0, 0.9, 0.52], [0.105, 0.12, 0.1]), both((s) => ell([s * 0.085, 0.85, 0.5], [0.05, 0.06, 0.08])));
  const trunk = fold(tube([[0, 0.95, 0.55], [0, 0.8, 0.72], [0, 0.78, 0.88], [0, 0.94, 0.99], [0, 1.14, 0.96], [0, 1.26, 0.88], [0, 1.27, 0.8]], [0.095, 0.078, 0.066, 0.056, 0.047, 0.04, 0.036], { steps: 44 }), (x, y, z) => -0.0026 * sin((y * 0.7 + z) * 120));
  const ears = both((s) => fold(ell([s * 0.215, 0.98, 0.33], [0.03, 0.2, 0.15], [0.12, s * -0.5, s * 0.12]), (x, y, z) => -0.003 * sin((z - y * 0.3) * 60)));
  const tusks = both((s) => tube([[s * 0.078, 0.86, 0.56], [s * 0.098, 0.8, 0.68], [s * 0.1, 0.83, 0.78]], [0.026, 0.021, 0.008]));
  const tail = tube([[0, 0.86, -0.6], [0, 0.72, -0.68], [0.03, 0.5, -0.67], [0.02, 0.36, -0.65]], [0.026, 0.017, 0.014, 0.024]);
  const bare = join(0.012, join(0.05, join(0.06, body, legs), head), trunk, ears, tusks, tail);
  // The saddle cloth, a cushion on it, bells round the neck and an ornament on the brow.
  const cloth = join(0.008, meet(grow(body, 0.016), box([0, 0.95, -0.17], [0.4, 0.34, 0.235], 0.03), 0.012), meet(grow(body, 0.03), join(0.001, box([0, 0.95, 0.045], [0.4, 0.33, 0.018], 0.006), box([0, 0.95, -0.385], [0.4, 0.33, 0.018], 0.006)), 0.008), box([0, 1.12, -0.17], [0.15, 0.04, 0.16], 0.03));
  const whole = join(0.006, bare, cloth, box([0, -0.035, -0.02], [0.3, 0.04, 0.74], 0.02));
  // Small beads are cut with few faces: they are only seen from a few metres.
  const pea = (c, r, squash = [1, 1, 1]) => bead(c, 0.005, squash.map((k) => (k * r) / 0.005));
  const beads = [], collar = girdle(join(0.04, body, head), [0, 0.88, 0.2], 0.5, 0.014, (a) => 0.03 * cos(a), 34);
  collar.forEach((p, i) => { beads.push(pea(p, 0.017)); if (i % 2) beads.push(pea([p[0], p[1] - 0.034, p[2]], 0.023, [1, 1.2, 1])); });
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.1; beads.push(pea(rest(head, [sin(a) * 0.14, 1.15 - cos(a) * 0.12, 0.7], 0.004), 0.013)); }
  beads.push(pea(rest(head, [0, 1.06, 0.8], 0.004), 0.026));
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) beads.push(pea(rest(join(0.01, cloth, body), [s * 0.6, 0.66, 0.05 - i * 0.036], 0.004), 0.014, [1, 1.3, 1]));
  return pack({ stone: merge([await mesh(whole, 0.013, { keep: 0.06, error: 0.006 }), ...beads]) }, whole, { keep: 1 });
};

// ---- Running it ----------------------------------------------------------------------------------

const wanted = process.argv.slice(2), names = wanted.length ? wanted : Object.keys(FIGURES);
if (names.length > 1) {
  // One process for each figure, so that they are all carved at once.
  for (const name of names) spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit' }).on('exit', (code) => { if (code) process.exitCode = code; });
} else {
  const [name] = names, started = performance.now();
  if (!FIGURES[name]) throw new Error(`There is no figure called "${name}". Choose from ${Object.keys(FIGURES).join(', ')}.`);
  const { data, info } = await FIGURES[name]();
  mkdirSync('public/models', { recursive: true });
  writeFileSync(`public/models/${name}.bin`, data);
  console.log(name, `${(data.length / 1024).toFixed(0)} kB`, info.parts.map((p) => `${p.name} ${Math.round(p.corners / 3)}`).join(', '), `${((performance.now() - started) / 1000).toFixed(1)} s`);
}
