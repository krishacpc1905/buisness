// Cuts every surface of the mandir: node tools/textures.mjs  (or only some: node tools/textures.mjs carving)
// Each surface becomes two pictures: its colour, and "relief" (red and green: slope, blue: roughness).
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'public/textures';
mkdirSync(OUT, { recursive: true });
const { abs, atan2, cos, floor, hypot, max, min, sin, sqrt, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1597334677);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const wrap = (v, n) => ((v % n) + n) % n;
/** Value noise from 0 to 1 that repeats every nx by ny cells across the tile. */
const noise = (u, v, nx, ny, seed) => {
  const x = u * nx, y = v * ny, ix = floor(x), iy = floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const at = (a, b) => hash(wrap(a, nx), wrap(b, ny), seed);
  return mix(mix(at(ix, iy), at(ix + 1, iy), fx), mix(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy);
};
const layers = (u, v, nx, ny, seed, octaves = 4) => {
  let sum = 0, size = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) { sum += size * noise(u, v, nx << i, ny << i, seed + i); total += size; size *= 0.5; }
  return sum / total;
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const times = (a, k) => a.map((v) => v * k);

/** `paint(u, v)` gives [colour, height in pixels, roughness]; v = 0 is the bottom. */
async function draw(name, W, H, paint, quality = 80, reliefQuality = 78) {
  const wanted = process.argv.slice(2);
  if (wanted.length && !wanted.includes(name)) return;
  const colour = new Float32Array(W * H * 3), height = new Float32Array(W * H), rough = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, [c, h, r] = paint((x + 0.5) / W, 1 - (y + 0.5) / H);
    colour.set(c, i * 3); height[i] = h; rough[i] = r;
  }
  const rgb = Buffer.alloc(W * H * 3), relief = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = (height[y * W + ((x + 1) % W)] - height[y * W + ((x + W - 1) % W)]) / 2, dy = (height[((y + H - 1) % H) * W + x] - height[((y + 1) % H) * W + x]) / 2, long = hypot(dx, dy, 1);
    relief[i * 3] = clamp(127.5 - (dx / long) * 127.5, 0, 255);
    relief[i * 3 + 1] = clamp(127.5 - (dy / long) * 127.5, 0, 255);
    relief[i * 3 + 2] = clamp(rough[i]) * 255;
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = clamp(colour[i * 3 + k], 0, 255);
  }
  const raw = { raw: { width: W, height: H, channels: 3 } };
  await Promise.all([sharp(rgb, raw).webp({ quality }).toFile(`${OUT}/${name}.webp`), sharp(relief, raw).webp({ quality: reliefQuality, smartSubsample: true }).toFile(`${OUT}/${name}-relief.webp`)]);
  console.log(name, Math.round(statSync(`${OUT}/${name}.webp`).size / 1024), '+', Math.round(statSync(`${OUT}/${name}-relief.webp`).size / 1024), 'KB');
}

// ---- Shapes for the carver, in metres. Negative inside. -------------------------------------------
const round = (x, y, cx, cy, r) => hypot(x - cx, y - cy) - r;
const oval = (x, y, cx, cy, a, b) => { const k = hypot((x - cx) / a, (y - cy) / b); return (k - 1) * min(a, b); };
const limb = (x, y, ax, ay, bx, by, ra, rb = ra) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return hypot(x - ax - dx * t, y - ay - dy * t) - mix(ra, rb, t); };
const block = (x, y, cx, cy, w, h) => { const a = abs(x - cx) - w, b = abs(y - cy) - h; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0); };
/** Rounded like carved stone: 0 at the edge, 1 once `w` metres inside. */
const swell = (d, w) => { const t = clamp(-d / w); return sqrt(1 - (1 - t) * (1 - t)); };
const cell = (x, size) => { const i = floor(x / size); return [x - (i + 0.5) * size, i]; };

const STONE = hex('#dca78c'), PALE = hex('#ecc3a9'), DEEP = hex('#a8674f'), SOOT = hex('#5d3326');
/** The carved bands, one above the other on a single sheet: 2.4 metres long, each with its height in metres. src/kit/carving.ts has the same list. */
const M = 2.4, PX = 1024 / M;
const bands = [
  // Lotus petals.
  ['lotus', 0.3, (x, y) => {
    const row = (off, tall, wide) => { const [c] = cell(x + off, 0.16), t = clamp(y / tall), w = wide * (0.72 + 0.5 * sin(t * PI * 0.62)) * sqrt(max(0, 1 - t ** 3)); return [swell(abs(c) - w, 0.035) * (y < tall ? 1 : 0), abs(c) / (w + 1e-4)]; };
    const [back] = row(0.08, 0.25, 0.07), [front, across] = row(0, 0.232, 0.066);
    return max(back * 0.5, front * (0.82 + 0.18 * cos(across * 9))) * 0.9 + swell(y > 0.262 ? -(y - 0.262) : 1, 0.02) * 0.9;
  }],
  // A procession of elephants.
  ['elephants', 0.6, (x, y) => {
    const [c, i] = cell(x, 0.8), lift = i % 2 ? 0.01 : 0;
    let d = oval(c, y, -0.05, 0.335, 0.18, 0.122);
    for (const [a, b, s] of [[-0.175, -0.19, 0], [-0.09, -0.075 + lift, 0], [0.035, 0.025 - lift, 0], [0.095, 0.11, 0]]) d = min(d, limb(c, y, a, 0.27, b, 0.095 + s, 0.043, 0.034));
    let h = swell(d, 0.075) * 0.85;
    const head = min(round(c, y, 0.155, 0.4, 0.088), oval(c, y, 0.165, 0.455, 0.06, 0.05));
    h = max(h, swell(head, 0.06));
    h = max(h, swell(min(limb(c, y, 0.215, 0.375, 0.262, 0.24, 0.042, 0.03), limb(c, y, 0.262, 0.24, 0.25, 0.125, 0.03, 0.022), limb(c, y, 0.25, 0.125, 0.3, 0.1, 0.022, 0.015)), 0.03) * 0.92);
    const ear = oval(c, y, 0.095, 0.388, 0.052, 0.08);
    h = ear < 0 ? 1.02 + swell(ear, 0.02) * 0.14 - (ear > -0.012 ? 0.2 : 0) : h;
    h = max(h, swell(limb(c, y, 0.2, 0.335, 0.262, 0.315, 0.012, 0.005), 0.01) * 1.15);
    // The saddle cloth, with a border.
    const cloth = max(block(c, y, -0.055, 0.35, 0.082, 0.1), d + 0.004);
    if (cloth < 0) h = 1.02 + (cloth > -0.014 ? 0.14 : 0.06 * abs(sin((c + 0.055) * 95) * sin(y * 95)));
    h = max(h, swell(limb(c, y, -0.225, 0.37, -0.262, 0.23, 0.012, 0.008), 0.01) * 0.6);
    const edge = max(swell(-(min(y, 0.055) - 0.055) - 0.0 - (y < 0.055 ? 0.055 : 0), 0.01), 0);
    return max(h, y < 0.062 ? 0.95 : 0, y > 0.553 ? 0.95 - (abs(y - 0.577) < 0.006 ? 0.4 : 0) : 0, edge * 0);
  }],
  // Beads between two fillets.
  ['beads', 0.15, (x, y) => { const [c] = cell(x, 0.08); return max(swell(round(c, y, 0, 0.075, 0.034), 0.034), y < 0.024 || y > 0.126 ? 0.9 : 0, swell(block(c, y, 0.04, 0.075, 0.003, 0.02), 0.004) * 0.5); }],
  // A creeper that runs the length of the wall.
  ['creeper', 0.45, (x, y) => {
    const T = 0.6, [c, i] = cell(x, T / 2), up = i % 2 ? -1 : 1, mid = 0.225;
    const stem = abs(y - mid - 0.092 * sin((x / T) * PI * 2 + PI / 2 * 0)) * 0.82 - 0.0125;
    let h = swell(stem, 0.0125) * 0.72;
    const px = c, py = (y - mid) * up + 0.03, r = hypot(px, py), a = atan2(py, px);
    const petals = r - 0.075 * (0.78 + 0.22 * cos(a * 6));
    h = max(h, swell(petals, 0.03) * (0.72 + 0.28 * abs(cos(a * 3))), swell(r - 0.022, 0.018) * 1.15);
    for (const [ax, ay, bx, by, w] of [[0.1, 0.1, 0.16, 0.155, 0.026], [-0.1, 0.1, -0.05, 0.165, 0.026], [0.1, -0.1, 0.055, -0.125, 0.018], [-0.1, -0.08, -0.13, -0.13, 0.02], [0.0, 0.11, 0.035, 0.17, 0.02]]) h = max(h, swell(limb(px, py, ax, ay, bx, by, w, 0.004), 0.02) * 0.82);
    return max(h, y < 0.034 || y > 0.416 ? 0.92 : 0, abs(y - 0.046) < 0.004 || abs(y - 0.404) < 0.004 ? 0.4 : 0);
  }],
  // Niches with attendants in them.
  ['niches', 1.2, (x, y) => {
    const [c, i] = cell(x, 0.8), s = i % 2 ? -1 : 1, q = c * s;
    const post = abs(c) > 0.285 ? 0.86 + 0.14 * swell(-(abs(abs(c) - 0.345) < 0.045 ? 0.02 : -1), 0.02) * (y > 0.14 && y < 0.82 ? 1 : 0) : 0;
    const rings = abs(c) > 0.285 && [0.16, 0.2, 0.5, 0.74, 0.79].some((v) => abs(y - v) < 0.0125) ? 1.16 : 0;
    const base = y < 0.12 ? 0.98 - (abs(y - 0.075) < 0.008 ? 0.35 : 0) : 0;
    // A cusped arch over the niche, and a small spire over that.
    const ax = abs(c), arch = min(round(ax, y, 0.11, 0.8, 0.125), round(ax, y, 0.215, 0.72, 0.08), round(ax, y, 0, 0.86, 0.105));
    const above = y > 0.72 && ax < 0.3 && arch > 0 ? 0.8 + swell(-0.02 + abs(arch - 0.02), 0.012) * 0.25 : 0;
    const tier = y > 0.93 ? (ax < 0.3 - floor((y - 0.93) / 0.045) * 0.052 ? 1.0 - ((y - 0.93) % 0.045 < 0.012 ? 0.28 : 0) : 0.42) : 0;
    const crown = max(swell(oval(c, y, 0, 1.155, 0.05, 0.02), 0.02), 0) * 1.1;
    let d = 1;
    const sway = 0.018 * sin((y - 0.12) * 7);
    const f = q - sway;
    d = min(d, oval(f, y, 0, 0.545, 0.062, 0.095), oval(f, y, 0, 0.43, 0.066, 0.05), limb(f, y, -0.03, 0.42, -0.04, 0.16, 0.04, 0.022), limb(f, y, 0.03, 0.42, 0.055, 0.16, 0.04, 0.022), limb(f, y, -0.04, 0.15, -0.075, 0.135, 0.018), limb(f, y, 0.055, 0.15, 0.09, 0.135, 0.018));
    d = min(d, i % 3 === 0 ? limb(f, y, -0.075, 0.605, -0.14, 0.5, 0.024, 0.018) : limb(f, y, -0.075, 0.605, -0.15, 0.63, 0.024, 0.018), i % 3 === 0 ? limb(f, y, -0.14, 0.5, -0.09, 0.42, 0.018, 0.014) : limb(f, y, -0.15, 0.63, -0.12, 0.75, 0.018, 0.013), limb(f, y, 0.075, 0.605, 0.135, 0.52, 0.024, 0.018), limb(f, y, 0.135, 0.52, i % 3 === 1 ? 0.06 : 0.17, i % 3 === 1 ? 0.56 : 0.4, 0.018, 0.013));
    let h = swell(d, 0.05) * 0.9;
    h = max(h, swell(limb(f, y, 0, 0.62, 0, 0.67, 0.022), 0.02) * 0.8, swell(oval(f, y, 0, 0.705, 0.042, 0.052), 0.04) * 1.04, swell(oval(f, y, 0, 0.768, 0.026, 0.04), 0.024) * 1.04);
    const halo = abs(round(f, y, 0, 0.71, 0.094)) - 0.006;
    h = max(h, swell(halo, 0.006) * 0.4);
    // Belt, necklace and the edge of the skirt.
    if (d < 0 && (abs(y - 0.45) < 0.007 || abs(y - 0.3 - f * 0.3) < 0.005 || abs(hypot(f, y - 0.645) - 0.045) < 0.005)) h += 0.16;
    return max(h, post, rings, base, above, tier, crown);
  }],
  // A net of flowers.
  ['net', 0.6, (x, y) => {
    const s = 0.3, a = wrap(x + y, s) - s / 2, b = wrap(x - y, s) - s / 2, line = max(swell(abs(abs(a) - s / 2) - 0.017, 0.012), swell(abs(abs(b) - s / 2) - 0.017, 0.012));
    const px = (a + b) / 2, py = (a - b) / 2, r = hypot(px, py), t = atan2(py, px);
    return max(line * 0.95, swell(r - 0.066 * (0.74 + 0.26 * cos(t * 8)), 0.026) * 0.88, swell(r - 0.018, 0.014) * 1.1);
  }],
  // Mouldings: only shadows running along.
  ['lines', 0.3, (x, y) => { const p = [[0, 0.04, 1], [0.05, 0.075, 0.45], [0.085, 0.135, 0.8], [0.145, 0.16, 0.3], [0.17, 0.235, 1], [0.245, 0.262, 0.5], [0.27, 0.3, 0.92]].find(([a, b]) => y >= a && y < b); return p ? p[2] * (0.75 + 0.25 * swell(-min(y - p[0], p[1] - y), 0.012)) : 0.1; }],
  // Dressed blocks.
  ['blocks', 1.2, (x, y) => { const row = floor(y / 0.4), [c] = cell(x + (row % 2) * 0.4, 0.8), e = min(0.4 - abs(c), wrap(y, 0.4), 0.4 - wrap(y, 0.4)); return 0.4 + 0.6 * step(0.0015, 0.007, e); }],
];
const tops = []; { let y = 0; for (const [, tall] of bands) { tops.push(y); y += tall; } }
const SHEET = 4.8, total = tops.at(-1) + bands.at(-1)[1];
if (abs(total - SHEET) > 1e-6) throw new Error(`The bands are ${total} metres high, not ${SHEET}`);

await Promise.all([
  draw('carving', 1024, 2048, (u, v) => {
    const y = v * SHEET, i = tops.findLastIndex((top) => y >= top), [name, tall, carve] = bands[i], x = u * M, local = y - tops[i];
    const h = carve(x, clamp(local, 0.001, tall - 0.001)), flat = name === 'blocks';
    const wide = layers(u, v, 3, 6, 11, 5), grain = noise(u, v, 340, 680, 13), pore = step(0.8, 0.95, noise(u, v, 200, 400, 15));
    const id = flat ? hash(floor((x + (floor(local / 0.4) % 2) * 0.4) / 0.8) % 3, floor(local / 0.4), 17) : 0.5;
    let c = blend(blend(STONE, PALE, step(0.4, 0.75, wide)), DEEP, step(0.55, 0.2, wide) * 0.45 + (id - 0.5) * 0.3);
    c = blend(c, SOOT, clamp((0.62 - h) * (flat ? 0.75 : 0.95)) * 0.78);
    return [times(c, 0.9 + grain * 0.14 + min(h, 1.1) * 0.04), h * (flat ? 4 : 11) + grain * 0.55 - pore * 0.8, 0.84 + (grain - 0.5) * 0.12];
  }, 82, 80),

  // Walls and steps: dressed blocks, 3.2 metres to a tile.
  draw('sandstone', 1024, 1024, (u, v) => {
    const y = v * 3.2, x = u * 3.2, row = floor(y / 0.4), shift = (row % 2) * 0.4, n = floor((x + shift) / 0.8), c = x + shift - (n + 0.5) * 0.8, e = min(0.4 - abs(c), wrap(y, 0.4), 0.4 - wrap(y, 0.4));
    const joint = step(0.0075, 0.002, e), id = hash(wrap(n, 4), row, 21), wide = layers(u, v, 4, 4, 23, 5), vein = layers(u, v, 3, 18, 25, 4), grain = noise(u, v, 400, 400, 27), chip = step(0.72, 0.9, noise(u, v, 60, 60, 29)) * step(0.05, 0.0, e);
    let k = blend(blend(STONE, PALE, id * 0.7), DEEP, step(0.5, 0.85, vein) * 0.34 + step(0.6, 0.9, wide) * 0.22);
    k = blend(k, SOOT, joint * 0.62 + chip * 0.2);
    return [times(k, 0.88 + grain * 0.16), (1 - joint) * 4 + id * 1.2 + wide * 3 + vein * 1.4 + grain * 0.7 - chip * 2.4, 0.82 + (grain - 0.5) * 0.14 + joint * 0.1];
  }, 80, 76),

  // The floor of the halls: white marble with a star of pink and dark stone let into it, 2.4 metres to a tile.
  draw('marble', 1024, 1024, (u, v) => {
    const x = (u - 0.5) * 2.4, y = (v - 0.5) * 2.4, r = hypot(x, y), a = atan2(y, x), wob = (layers(u, v, 5, 5, 31) - 0.5) * 0.3;
    const cloud = layers(u + wob * 0.2, v + wob * 0.2, 3, 3, 33, 5), vein = 1 - abs(layers(u + wob * 0.3, v - wob * 0.3, 4, 4, 35, 5) * 2 - 1);
    let c = blend(blend(hex('#f4ece2'), hex('#e4d6c8'), step(0.45, 0.75, cloud)), hex('#b9a798'), step(0.93, 1, vein) * 0.6), cut = 1;
    // An eight-pointed star made of two squares, inside a ring of petals.
    const sq = max(abs(x), abs(y)), dia = (abs(x) + abs(y)) * 0.7071, star = min(max(sq, 0), dia) , both = max(min(sq, dia), 0);
    const inlay = (d, colour) => { const t = step(0.004, -0.004, d); c = blend(c, colour, t); cut = min(cut, 1 - step(0.007, 0.001, abs(d)) * 0.8); };
    const pink = blend(hex('#b9614a'), hex('#cf8367'), noise(u, v, 90, 90, 37)), dark = blend(hex('#3d2620'), hex('#57382e'), noise(u, v, 90, 90, 39)), gold = blend(hex('#d69a3a'), hex('#e6b55d'), noise(u, v, 90, 90, 41));
    inlay(both - 0.52, pink); inlay(both - 0.47, hex('#f1e6da')); inlay(star - 0.33, dark); inlay(r - 0.27 * (0.76 + 0.24 * abs(cos(a * 4))), gold); inlay(r - 0.12 * (0.7 + 0.3 * abs(cos(a * 4 + PI / 4 * 2))), pink); inlay(r - 0.035, hex('#f6efe6'));
    const edge = 1.2 - max(abs(x), abs(y));
    inlay(abs(edge - 0.085) - 0.028, dark); inlay(abs(edge - 0.145) - 0.009, pink);
    const corner = hypot(1.2 - abs(x), 1.2 - abs(y)); inlay(corner - 0.24, pink); inlay(corner - 0.19, hex('#f1e6da')); inlay(corner - 0.1, dark);
    const joint = step(0.003, 0.001, edge);
    return [blend(c, hex('#6b5648'), joint * 0.7), cut * 1.2 - joint * 2, 0.16 + (cloud - 0.5) * 0.12 + (1 - cut) * 0.2 + joint * 0.4];
  }, 82, 84),
]);
