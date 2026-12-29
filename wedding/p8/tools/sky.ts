// Makes every picture of the theme from nothing but arithmetic: npm run sky [-- moon milky ...]
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp, { type Sharp } from 'sharp';

const to = fileURLToPath(new URL('../public/art/', import.meta.url));
type Rgb = [number, number, number];
const hex = (colour: string) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)) as Rgb;
const PEARL = hex('#f5f2ee'), GROUND = hex('#efedee');
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** The same picture every time. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const row = (j: number, k: number) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}
/** Clouds within clouds, from -1 to 1. */
function clouds(x: number, y: number, z = 0, octaves = 5) { let sum = 0, size = 0.5, all = 0; for (let i = 0; i < octaves; i++) { sum += (noise(x, y, z) * 2 - 1) * size; all += size; x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; z = z * 2.03 + 7.9; size *= 0.5; } return sum / all; }

/** Colours and see-through from a function of the place, with a little grain so that dark blues do not fall into bands. */
function paint(W: number, H: number, at: (x: number, y: number) => [number, number, number, number], grain = 1.2, seed = 9) {
  const data = Buffer.alloc(W * H * 4), roll = dice(seed);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const [r, g, b, a] = at(x, y), n = (roll() + roll() - 1) * grain; data[i] = clamp(r + n, 0, 255); data[i + 1] = clamp(g + n, 0, 255); data[i + 2] = clamp(b + n, 0, 255); data[i + 3] = clamp(a * 255, 0, 255); }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } });
}

/* ---------- the moon ---------- */
/** The seas as they lie on the near side: latitude, longitude and radius in degrees. */
const SEAS = [[33, -16, 18], [28, 17, 10.5], [8.5, 31, 13], [17, 59, 8], [-8, 51, 11], [-15, 35, 5.5], [18, -57, 15], [4, -50, 14], [36, -58, 9], [-24, -39, 6.3], [-21, -17, 11], [-10, -23, 6.5], [7, -31, 9], [13, 4, 4], [57, 1, 5], [58, -22, 5], [56, 24, 4.5], [2, 14, 4], [-3, 24, 5], [44, 30, 3], [-2, 87, 5], [13, 86, 6]];
/** Young craters that throw bright rays: latitude, longitude, size and how far the rays go. */
const RAYS = [[-43, -11, 1.5, 62], [10, -20, 1.7, 17], [8, -38, 1, 13], [24, -47, 1, 9], [16, 47, 0.8, 9], [-9, 61, 1.6, 9], [-33, 5, 0.5, 6], [32, 11, 0.4, 6], [62, 40, 0.5, 15]];
const vector = (lat: number, lon: number) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)] as const; };
function moon(S = 1000) {
  const R = S / 2 - 2, roll = dice(4), high = new Float32Array(S * S), bright = new Float32Array(S * S);
  const crater = (cx: number, cy: number, cz: number, size: number, deep: number) => {
    // Near the edge a crater is seen from the side, as an ellipse.
    const px = cx * R + S / 2, py = S / 2 - cy * R, r = size * R, reach = Math.ceil(r * 1.7);
    for (let y = Math.max(0, Math.floor(py - reach)); y <= Math.min(S - 1, py + reach); y++) for (let x = Math.max(0, Math.floor(px - reach)); x <= Math.min(S - 1, px + reach); x++) {
      const X = (x + 0.5 - S / 2) / R, Y = (S / 2 - y - 0.5) / R, q = 1 - X * X - Y * Y;
      if (q <= 0) continue;
      const Z = Math.sqrt(q), d = Math.sqrt((X - cx) ** 2 + (Y - cy) ** 2 + (Z - cz) ** 2) / size;
      if (d > 1.7) continue;
      high[y * S + x] += deep * size * (d < 1 ? (d * d - 0.72) * 1.2 : 0.34 * Math.exp(-((d - 1) ** 2) / 0.08));
      bright[y * S + x] += d < 1.25 ? 0.035 * (1 - Math.abs(d - 1) * 3) * deep : 0;
    }
  };
  for (let i = 0; i < 9000; i++) {
    const lat = Math.asin(roll() * 2 - 1) * 180 / Math.PI, lon = roll() * 180 - 90, [x, y, z] = vector(lat, lon);
    const sea = SEAS.some(([a, b, r]) => { const [p, q, s] = vector(a, b); return Math.acos(clamp(x * p + y * q + z * s, -1, 1)) * 57.3 < r; });
    // The seas are younger and have few craters; the south is crowded with them.
    if (z < 0.06 || (sea && roll() < 0.82) || (y > 0.1 && roll() < 0.35)) continue;
    crater(x, y, z, Math.min(0.026, 0.0026 * (1 - roll()) ** -0.5), 0.35 + roll() * 0.55);
  }
  for (const [lat, lon, size] of RAYS) { const [x, y, z] = vector(lat, lon); crater(x, y, z, size * 0.011, 1); }
  const L = [0.42, 0.44, 0.79];
  return paint(S, S, (px, py) => {
    const x = (px + 0.5 - S / 2) / R, y = (S / 2 - py - 0.5) / R, d = Math.hypot(x, y);
    if (d > 1.006) return [0, 0, 0, 0];
    const k = d > 0.999 ? 0.999 / d : 1, X = x * k, Y = y * k, Z = Math.sqrt(1 - X * X - Y * Y), i = py * S + px;
    const wx = clouds(X * 4 + 3, Y * 4, Z * 4, 6) * 0.17, wy = clouds(X * 4, Y * 4 + 9, Z * 4, 6) * 0.17, vx = X + wx, vy = Y + wy, n = Math.hypot(vx, vy, Z);
    let sea = 0;
    for (const [lat, lon, r] of SEAS) { const [a, b, c] = vector(lat, lon), far = Math.acos(clamp((vx * a + vy * b + Z * c) / n, -1, 1)) * 57.3; sea = 1 - (1 - sea) * (1 - smooth(r + 5, r - 4.5, far)); }
    let light = mix(0.85, 0.47, clamp(sea * (0.84 + clouds(X * 5, Y * 5, Z * 5, 5) * 0.62))) + clouds(X * 8, Y * 8, Z * 8, 6) * 0.13 + clouds(X * 40, Y * 40, Z * 40, 4) * 0.075;
    for (const [lat, lon, size, reach] of RAYS) {
      const [a, b, c] = vector(lat, lon), dot = clamp(X * a + Y * b + Z * c, -1, 1), far = Math.acos(dot) * 57.3;
      if (far > reach) continue;
      const u = [X - a * dot, Y - b * dot, Z - c * dot], east = [c, 0, -a], north = [-a * b, a * a + c * c, -c * b], turn = Math.atan2(u[0] * north[0] + u[1] * north[1] + u[2] * north[2], u[0] * east[0] + u[2] * east[2]);
      const streak = Math.max(0, noise(Math.cos(turn) * 7 + lat, Math.sin(turn) * 7 + lon) - 0.4) * 1.9 * clamp(0.35 + 1.1 * noise(X * 26, Y * 26, Z * 26));
      light += 0.2 * streak * (1 - far / reach) ** 1.1 * smooth(0, size * 3, far) + 0.17 * smooth(size * 2.4, size * 0.7, far) - 0.08 * smooth(size * 1.1, size * 0.5, far);
    }
    const right = high[i + 1] ?? 0, down = high[i + S] ?? 0, gx = (right - high[i]) * R, gy = -(down - high[i]) * R;
    const slope = 1 / Math.sqrt(1 + gx * gx + gy * gy), relief = ((X - gx * slope * 0.9) * L[0] + (Y - gy * slope * 0.9) * L[1] + Z * L[2]) - (X * L[0] + Y * L[1] + Z * L[2]);
    light = (light + bright[i] + relief * 0.3) * (0.80 + 0.20 * Z ** 0.55);
    const tone = clamp(light, 0, 1.06), cool = hex('#5f6e98'), mid = hex('#b4bccf');
    const [r, g, b] = tone < 0.62 ? blend(cool, mid, clamp((tone - 0.25) / 0.37)) : blend(mid, hex('#fdfaf5'), clamp((tone - 0.62) / 0.34));
    return [r, g, b, clamp((1 - d) * R + 0.6)];
  }, 2).webp({ quality: 80, alphaQuality: 90, effort: 6 });
}

/* ---------- the sky ---------- */
/** How far a place is into the Milky Way, which crosses the picture from the lower left to the upper right. */
const river = (x: number, y: number) => { const u = x * 0.86 + y * 0.5, v = -x * 0.5 + y * 0.86; return [u, v + clouds(u * 1.6, 3.3, 0, 3) * 0.16] as const; };
function milky(W = 1300, H = 1800) {
  const roll = dice(77), dust = new Float32Array(W * H);
  // Its light is stars too small to tell apart, so it is sown with them.
  for (let i = 0; i < 150000; i++) {
    const x = roll(), y = roll(), [, v] = river((x - 0.5) * W / H * 1.35, 0.42 - y), band = Math.exp(-(v * v) / 0.028);
    if (roll() > 0.05 + band * 0.95) continue;
    dust[Math.floor(y * (H - 1)) * W + Math.floor(x * (W - 1))] += (0.1 + roll() ** 7 * 1.1) * (0.4 + band);
  }
  return paint(W, H, (px, py) => {
    const [u, v] = river((px / W - 0.5) * W / H * 1.35, 0.42 - py / H), band = Math.exp(-(v * v) / 0.028), core = Math.exp(-(v * v) / 0.006);
    const cloud = clouds(u * 4.6, v * 6.4, 1, 7), lane = smooth(-0.12, 0.62, clouds(u * 3.7 + 20, v * 6 + 4, 2, 7)) * smooth(0.24, 0, Math.abs(v + 0.01));
    const glow = clamp(band * (0.5 + cloud * 0.5) + core * 0.26, 0, 1) * (1 - lane * 0.62);
    const down = py / H, base = blend(hex('#080f2c'), hex('#142354'), smooth(0, 1, down) * 0.9 + clouds(px / 700, py / 700, 4, 3) * 0.12);
    let [r, g, b] = blend(base, hex('#8b9dd2'), clamp(glow * 0.56));
    [r, g, b] = blend([r, g, b], hex('#d9dbe6'), clamp(glow - 0.5) * 0.3);
    const star = dust[py * W + px] * 175;
    return [r + star * 0.92, g + star * 0.95, b + star, 1];
  }, 2.6).webp({ quality: 62, effort: 6 });
}
/** Loose stars on nothing, to lie over the sky. The tile repeats without a seam. */
function stars(W: number, H: number, count: number, seed: number, size: [number, number], bright: [number, number]) {
  const roll = dice(seed), light = new Float32Array(W * H), tint = new Float32Array(W * H);
  for (let n = 0; n < count; n++) {
    const x = roll() * W, y = roll() * H, big = roll() ** 5, r = mix(size[0], size[1], big), power = mix(bright[0], bright[1], big) * (0.75 + roll() * 0.5), cold = roll(), reach = Math.ceil(r * 6);
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const X = Math.floor(x) + dx, Y = Math.floor(y) + dy, d = Math.hypot(X + 0.5 - x, Y + 0.5 - y), v = power * (Math.exp(-(d * d) / (r * r)) + 0.09 * Math.exp(-d / (r * 1.6)));
      if (v < 0.012) continue;
      const i = ((Y + H) % H) * W + ((X + W) % W); light[i] += v; tint[i] = cold;
    }
  }
  return paint(W, H, (x, y) => { const i = y * W + x, a = clamp(light[i]), [r, g, b] = blend(hex('#c9d6ff'), hex('#fffaf2'), tint[i] ? clamp(a * 0.6 + tint[i] * 0.5) : 1); return [r, g, b, a]; }, 0).webp({ quality: 60, alphaQuality: 82, effort: 6 });
}
/** One bright star with the thin cross that a lens gives it. */
const star = (S = 192) => paint(S, S, (px, py) => {
  const x = (px + 0.5 - S / 2) / (S / 2), y = (py + 0.5 - S / 2) / (S / 2), d = Math.hypot(x, y), fade = smooth(1, 0.55, d);
  const ray = (a: number, b: number) => Math.exp(-Math.abs(a) * 85) * Math.max(0, 1 - Math.abs(b)) ** 3.2;
  return [250, 249, 247, clamp((Math.exp(-(d * d) / 0.0065) * 1.25 + 0.34 * Math.exp(-d / 0.105) + 0.62 * (ray(x, y) + ray(y, x))) * fade)];
}, 0).webp({ quality: 80, alphaQuality: 90 });

/* ---------- the white desert ---------- */
/** Salt plates under the moon, seen by someone standing on them. The picture ends in the plain colour of the ground. */
function desert(W = 2000, H = 1240) {
  const horizon = 520, f = 1050, tall = 1.55, roll = dice(5);
  const cell = (x: number, y: number) => {
    const X = Math.floor(x), Y = Math.floor(y); let one = 9, two = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const d = Math.hypot(X + i + 0.12 + 0.76 * hash(X + i, Y + j, 1) - x, Y + j + 0.12 + 0.76 * hash(X + i, Y + j, 2) - y); if (d < one) { two = one; one = d; } else if (d < two) two = d; }
    return two - one;
  };
  /** The salt grows upwards along the cracks. */
  const height = (x: number, z: number) => { const bx = x + clouds(x * 1.9, z * 1.9, 0, 3) * 0.16, bz = z + clouds(x * 1.9 + 40, z * 1.9, 0, 3) * 0.16, edge = cell(bx * 0.72, bz * 0.72); return Math.exp(-edge * 13) * 0.62 + Math.exp(-edge * 46) * 0.42 + clouds(x * 7, z * 7, 1, 4) * 0.12; };
  const land = Array.from({ length: W }, (_, x) => 3 + clouds(x / 190, 8, 0, 4) * 5 + Math.max(0, clouds(x / 420, 2, 0, 2)) * 9);
  // Round huts with pointed roofs, as they are built in Kutch, very far away.
  const huts = [[1206, 15], [1234, 11], [1262, 17], [1299, 12], [1322, 9], [690, 8], [706, 10]];
  const hut = (x: number, up: number) => huts.some(([at, s]) => { const d = Math.abs(x - at); return (d < s * 0.62 && up < s * 0.62) || (up >= s * 0.5 && up < s * 1.5 && d < s * 0.95 * (1 - (up - s * 0.5) / s)); });
  const glints = new Map<number, number>();
  for (let i = 0; i < 1500; i++) { const y = horizon + 24 + Math.floor(roll() ** 1.5 * 560); glints.set(y * W + Math.floor(roll() * W), roll()); }
  return paint(W, H, (px, py) => {
    const up = horizon - py;
    if (up > 0) {
      const t = up / horizon, haze = Math.exp(-((px - W / 2) ** 2) / (2 * (W * 0.3) ** 2));
      let sky = blend(hex('#c3cbe0'), hex('#6f82b8'), smooth(0, 0.2, t));
      sky = blend(sky, hex('#2f437f'), smooth(0.1, 0.52, t)); sky = blend(sky, hex('#142354'), smooth(0.4, 0.95, t));
      sky = blend(sky, PEARL, haze * 0.34 * Math.exp(-t * 9));
      if (up < land[px]) sky = blend(sky, hex('#5a6a9c'), 0.72);
      if (hut(px, up)) sky = blend(hex('#2c3c72'), hex('#5a6a9c'), clamp(up / 30));
      return [...sky, smooth(1, 0.42, t)];
    }
    const z = f * tall / Math.max(0.6, -up), x = (px - W / 2) * z / f, near = smooth(46, 5, z), e = 0.012 * Math.max(1, z / 5);
    let light = 0;
    if (near > 0) { const a = height(x, z), b = height(x + e, z), c = height(x, z + e); light = ((a - b) / e * 0.045 + (a - c) / e * 0.075) * near + (a - 0.24) * 0.24 * near; }
    const path = Math.exp(-((px - W / 2) ** 2) / (2 * (170 + (py - horizon) * 0.62) ** 2));
    let colour = blend(hex('#aab6d4'), hex('#dfe1e9'), clamp(0.56 + light * 1.5 + path * 0.34 + clouds(x * 0.5, z * 0.5, 3, 3) * 0.12));
    colour = blend(colour, hex('#fdfbf7'), clamp((light - 0.13) * 2.4 + path * 0.24));
    colour = blend(hex('#b9c3dc'), colour, smooth(0, 60, -up));
    const spark = glints.get(py * W + px); if (spark) colour = blend(colour, hex('#ffffff'), 0.5 + spark * 0.5);
    return [...blend(colour, GROUND, smooth(H - 330, H - 14, py)), 1];
  }, 2).webp({ quality: 72, alphaQuality: 80, effort: 6 });
}

/** The faint tooth of dark paper. */
const grain = (S = 128) => { const roll = dice(12); return paint(S, S, () => { const x = roll(); return x > 0.5 ? [190, 202, 240, (x - 0.5) * 0.075] : [2, 5, 20, (0.5 - x) * 0.2]; }, 0).webp({ quality: 50, alphaQuality: 60 }); };

const jobs: Record<string, () => Sharp> = {
  moon, milky, star, desert, grain,
  'stars-far': () => stars(1300, 1700, 1100, 21, [0.75, 1.6], [0.3, 0.95]),
  'stars-near': () => stars(1500, 1900, 74, 33, [1.2, 2.9], [0.6, 1.1]),
};
mkdirSync(to, { recursive: true });
const wanted = process.argv.slice(2);
for (const [name, make] of Object.entries(jobs)) {
  if (wanted.length && !wanted.includes(name)) continue;
  await make().toFile(`${to}${name}.webp`);
  console.log(name.padEnd(12), `${Math.round(statSync(`${to}${name}.webp`).size / 1024)} KB`);
}
