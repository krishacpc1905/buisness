// Draws the one tiling picture every surface shares: node tools/textures.mjs
// Red: broad stains. Green: scratches and scuffs. Blue: height of pits and bumps.
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
const N = 1024;
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 974634777); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth noise that repeats every `cells` across the tile. */
const layer = (cells, seed) => {
  const grid = Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells), seed)), out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const v = (y / N) * cells, j = Math.floor(v), fy = step(0, 1, v - j), a = (j % cells) * cells, b = ((j + 1) % cells) * cells;
    for (let x = 0; x < N; x++) { const u = (x / N) * cells, i = Math.floor(u), fx = step(0, 1, u - i), k = (i + 1) % cells; out[y * N + x] = (grid[a + i] * (1 - fx) + grid[a + k] * fx) * (1 - fy) + (grid[b + i] * (1 - fx) + grid[b + k] * fx) * fy; }
  }
  return out;
};
const sum = (parts) => { const out = new Float32Array(N * N); let total = 0; for (const [cells, weight, seed] of parts) { const l = layer(cells, seed); total += weight; for (let i = 0; i < out.length; i++) out[i] += l[i] * weight; } for (let i = 0; i < out.length; i++) out[i] /= total; return out; };
const stain = sum([[4, 5, 1], [9, 3, 2], [21, 2, 3], [57, 1.2, 4], [140, 0.8, 5]]), warp = sum([[6, 2, 6], [15, 1, 7]]), fine = sum([[64, 1, 8], [170, 1, 9], [400, 1.2, 10]]), pits = sum([[90, 1, 11], [230, 1, 12]]);
const scratch = new Float32Array(N * N);
let seed = 1; const rnd = () => hash(seed++, 77, 13);
for (let k = 0; k < 1500; k++) {
  // Most scuffs run the same way, as if things were dragged past.
  const long = 12 + rnd() ** 3 * 260, turn = (rnd() < 0.7 ? 0.35 : 0) + (rnd() - 0.5) * (rnd() < 0.7 ? 0.5 : 6), depth = 0.15 + rnd() ** 2 * 0.85, bend = (rnd() - 0.5) * 0.004; let x = rnd() * N, y = rnd() * N, a = turn;
  for (let i = 0; i < long; i++) { const w = depth * Math.sin((Math.PI * i) / long); const at = ((y | 0) & (N - 1)) * N + ((x | 0) & (N - 1)); scratch[at] = Math.max(scratch[at], w); x += Math.cos(a); y += Math.sin(a); a += bend; }
}
const px = Buffer.alloc(N * N * 3);
for (let i = 0; i < N * N; i++) {
  const s = step(0.3, 0.72, stain[i]), g = clamp(scratch[i] * 0.85 + step(0.52, 0.8, fine[i]) * 0.5 + (warp[i] - 0.5) * 0.3), h = clamp(0.62 + (fine[i] - 0.5) * 0.5 - step(0.66, 0.78, pits[i]) * 0.55 - scratch[i] * 0.35);
  px[i * 3] = s * 255; px[i * 3 + 1] = g * 255; px[i * 3 + 2] = h * 255;
}
mkdirSync('public/textures', { recursive: true });
await sharp(px, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 72 }).toFile('public/textures/grime.webp');
console.log(`grime.webp ${(statSync('public/textures/grime.webp').size / 1024).toFixed(0)} KB`);
