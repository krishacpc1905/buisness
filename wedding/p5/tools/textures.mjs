// Makes every surface of the house: node tools/textures.mjs
// Laterite and teak start from the pictures designed in Canva (design/*.png). The rest are drawn here from noise.
// Each surface becomes two tiling pictures: its colour, and "relief" (red and green: slope, blue: roughness).
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'public/textures';
mkdirSync(OUT, { recursive: true });

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647 ^ 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const wrap = (v, n) => ((v % n) + n) % n;

/** Value noise from 0 to 1 that repeats every `nx` by `ny` cells across the tile. */
const noise = (u, v, nx, ny, seed) => {
  const x = u * nx, y = v * ny, ix = Math.floor(x), iy = Math.floor(y);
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
/** Distance to the nearest and second nearest of scattered points, and which point it was. */
const cells = (u, v, n, seed) => {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y);
  let a = 9, b = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = wrap(ix + i, n), cy = wrap(iy + j, n);
    const d = Math.hypot(ix + i + hash(cx, cy, seed) - x, iy + j + hash(cx, cy, seed + 1) - y);
    if (d < a) { b = a; a = d; id = hash(cx, cy, seed + 2); } else if (d < b) b = d;
  }
  return [a, b, id];
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const times = (a, k) => a.map((v) => v * k);

/** `height` is in pixels of the tile, so a slope of 1 means 45 degrees. */
async function save(name, size, colour, height, rough, quality = 80) {
  const rgb = Buffer.alloc(size * size * 3), relief = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const dx = (height[y * size + ((x + 1) % size)] - height[y * size + ((x + size - 1) % size)]) / 2;
    // Pictures start at the top, texture coordinates at the bottom.
    const dy = (height[((y + size - 1) % size) * size + x] - height[((y + 1) % size) * size + x]) / 2;
    const long = Math.hypot(dx, dy, 1);
    relief[i * 3] = clamp(127.5 - (dx / long) * 127.5, 0, 255);
    relief[i * 3 + 1] = clamp(127.5 - (dy / long) * 127.5, 0, 255);
    relief[i * 3 + 2] = clamp(rough[i]) * 255;
    for (let k = 0; k < 3; k++) rgb[i * 3 + k] = clamp(colour[i * 3 + k], 0, 255);
  }
  const raw = { raw: { width: size, height: size, channels: 3 } };
  await sharp(rgb, raw).webp({ quality }).toFile(`${OUT}/${name}.webp`);
  await sharp(relief, raw).webp({ quality: size > 512 ? 68 : 82, smartSubsample: true }).toFile(`${OUT}/${name}-relief.webp`);
  console.log(name, Math.round(statSync(`${OUT}/${name}.webp`).size / 1024), '+', Math.round(statSync(`${OUT}/${name}-relief.webp`).size / 1024), 'KB');
}

/** `npm run textures plaster oxide` makes only those two again. */
const wanted = process.argv.slice(2);
function draw(name, size, paint, quality) {
  if (wanted.length && !wanted.includes(name)) return;
  const colour = new Float32Array(size * size * 3), height = new Float32Array(size * size), rough = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const [c, h, r] = paint(x / size, y / size);
    colour.set(c, i * 3); height[i] = h; rough[i] = r;
  }
  return save(name, size, colour, height, rough, quality);
}

/** Cuts a repeating piece out of a picture and blends the edges that must meet. */
async function piece(file, crop, seam, size) {
  const [left, top, width, height] = crop, [sx, sy] = seam;
  const w = width + sx, h = height + sy;
  const { data } = await sharp(file).removeAlpha().extract({ left, top, width: w, height: h }).raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(width * height * 3);
  const at = (x, y, k) => data[(y * w + x) * 3 + k];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) {
    const tx = x < sx ? step(0, sx, x) : 1, ty = y < sy ? step(0, sy, y) : 1;
    let v = at(x, y, k);
    if (tx < 1) v = mix(at(x + width, y, k), v, tx);
    if (ty < 1) v = mix(tx < 1 ? mix(at(x + width, y + height, k), at(x, y + height, k), tx) : at(x, y + height, k), v, ty);
    out[(y * width + x) * 3 + k] = v;
  }
  return sharp(out, { raw: { width, height, channels: 3 } }).resize(size, size, { fit: 'fill' }).raw().toBuffer();
}
const blurred = async (values, size, sigma) => {
  const bytes = Buffer.from(Float32Array.from(values, (v) => clamp(v) * 255));
  // Three copies in a row, so the blur also wraps round the edges.
  const soft = await sharp(bytes, { raw: { width: size, height: size, channels: 1 } })
    .extend({ top: 40, bottom: 40, left: 40, right: 40, extendWith: 'repeat' }).blur(sigma).extractChannel(0).raw().toBuffer();
  const w = size + 80;
  return Float32Array.from({ length: size * size }, (_, i) => soft[(Math.floor(i / size) + 40) * w + (i % size) + 40] / 255);
};

/** Laterite: porous red stone in lime mortar. The Canva picture repeats after two blocks and four courses. */
async function laterite() {
  const size = 1024;
  const px = await piece('design/laterite.png', [0, 320, 2024, 1552], [24, 16], size);
  const light = new Float32Array(size * size), joint = new Float32Array(size * size), colour = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    const [r, g, b] = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]];
    light[i] = (0.35 * r + 0.5 * g + 0.15 * b) / 255;
    joint[i] = step(0.62, 0.42, (r - b) / (r + 1)) * step(0.25, 0.45, light[i]);
    // Real laterite is browner than the picture.
    const grey = 0.4 * r + 0.45 * g + 0.15 * b;
    colour.set([mix(r, grey, 0.16) * 0.97, mix(g, grey, 0.12) * 1.02, mix(b, grey, 0.06) * 1.04], i * 3);
  }
  const wide = await blurred(light, size, 9), bed = await blurred(joint, size, 3);
  const height = light.map((v, i) => clamp((v - wide[i]) * 2.4 + 0.5) * 7 * (1 - bed[i]) - bed[i] * 7);
  const rough = light.map((v, i) => mix(0.9 + (wide[i] - v) * 0.4, 0.97, bed[i]));
  await save('laterite', size, colour, height, rough, 82);
}

/** Old teak planks, 8 across. */
async function teak() {
  const size = 1024;
  const px = await piece('design/teak.png', [163, 0, 1751, 1788], [0, 260], size);
  const light = new Float32Array(size * size), colour = new Float32Array(size * size * 3);
  for (let i = 0; i < size * size; i++) light[i] = (0.3 * px[i * 3] + 0.55 * px[i * 3 + 1] + 0.15 * px[i * 3 + 2]) / 255;
  const wide = await blurred(light, size, 7);
  const rough = new Float32Array(size * size), height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const v = light[i];
    // The picture's silver weathering stays only where it is strongest. Under it the wood is oiled and brown.
    const silver = step(0.36, 0.62, v);
    colour.set(blend([v * 330 + 14, v * 205 + 6, v * 120 + 2], [px[i * 3] * 1.15, px[i * 3 + 1] * 1.05, px[i * 3 + 2] * 0.95], silver * 0.55), i * 3);
    height[i] = clamp((v - wide[i]) * 2.2 + 0.5) * 3.2 - step(0.17, 0.07, wide[i]) * 6;
    rough[i] = mix(0.5, 0.88, step(0.2, 0.55, v)) + (0.5 - noise((i % size) / size, Math.floor(i / size) / size, 24, 6, 4)) * 0.16;
  }
  await save('teak', size, colour, height, rough, 82);
}

await laterite();
await teak();

/** Mangalore clay tiles: 6 across and 5 rows up the slope, each with two flutes. */
await draw('tiles', 1024, (u, v) => {
  const across = u * 6, up = (1 - v) * 5, column = Math.floor(across), row = Math.floor(up);
  const x = across - column, y = up - row, id = hash(column, row, 5), wear = layers(u, v, 6, 6, 21), grit = noise(u, v, 220, 220, 9);
  const flute = Math.abs(Math.sin(x * Math.PI * 2)) ** 0.75;
  const lock = step(0.05, 0.0, Math.min(x, 1 - x));
  // Each row lies over the one below it: high at its lower lip, and in the lip's shadow just under it.
  const lip = 1 - y, shade = step(0.86, 1, y);
  const height = flute * 9 + lip * 13 + lock * 8 + grit * 1.4 + wear * 3 - step(0.035, 0, y) * 4;
  const clay = blend(blend(hex('#a8502f'), hex('#c4693e'), hash(column, row, 7)), hex('#7d3b27'), id > 0.72 ? 0.65 : id * 0.25);
  const soot = step(0.52, 0.78, wear + (1 - flute) * 0.16 + shade * 0.18), moss = step(0.6, 0.8, layers(u, v, 9, 9, 33) + (1 - flute) * 0.1);
  const base = blend(blend(clay, hex('#33261f'), soot * 0.72), hex('#59663a'), moss * 0.5);
  return [times(base, (0.8 + grit * 0.24) * (1 - shade * 0.45) * (0.82 + flute * 0.22)), height, 0.82 + soot * 0.12 - id * 0.06 + (grit - 0.5) * 0.1];
}, 80);

/** Beaten red earth with small stones. */
await draw('earth', 1024, (u, v) => {
  const wide = layers(u, v, 4, 4, 41, 5), grain = layers(u, v, 90, 90, 43, 3), [a, b, id] = cells(u, v, 30, 45), [c, , id2] = cells(u, v, 74, 47);
  const stone = id > 0.72 ? step(0.34, 0.16, a) * step(0, 0.16, b - a) : 0, chip = id2 > 0.6 ? step(0.3, 0.14, c) : 0;
  let colour = blend(hex('#7a4a30'), hex('#a56b45'), step(0.3, 0.72, wide));
  colour = blend(colour, hex('#4f3a2a'), step(0.55, 0.8, layers(u, v, 7, 7, 49)) * 0.55);
  colour = blend(colour, blend(hex('#8d5a40'), hex('#b9a48c'), id * 3 % 1), stone * 0.8);
  colour = blend(colour, blend(hex('#5b3524'), hex('#b98a66'), id2 * 5 % 1), chip * 0.6);
  return [times(colour, 0.78 + grain * 0.44), wide * 14 + grain * 5 + stone * 5 + chip * 2.4, 0.93 - stone * 0.2 - chip * 0.08];
}, 78);

/** Lime plaster, laid by hand: trowel marks, hair cracks and rain stains. */
await draw('plaster', 1024, (u, v) => {
  const wide = layers(u, v, 3, 3, 61, 5), sweep = layers(u, v, 5, 22, 63, 3), grit = noise(u, v, 300, 300, 65);
  const bend = (layers(u, v, 8, 8, 67) - 0.5) * 0.09, [a, b] = cells(u + bend, v + bend, 5, 69);
  const crack = step(0.012, 0.002, b - a) * step(0.56, 0.74, layers(u, v, 4, 4, 71));
  const pit = step(0.86, 0.95, noise(u, v, 120, 120, 73)), stain = step(0.5, 0.8, layers(u, v, 9, 3, 75));
  let colour = blend(hex('#e9e1cf'), hex('#d3c8b0'), step(0.35, 0.75, wide));
  colour = blend(colour, hex('#a99f83'), stain * 0.4);
  colour = blend(colour, hex('#5b5140'), crack * 0.42 + pit * 0.16);
  return [times(colour, 0.95 + grit * 0.08), wide * 9 + sweep * 8 + grit * 0.9 - crack * 2.2 - pit * 1.4, 0.84 + (sweep - 0.5) * 0.22 + crack * 0.1];
}, 78);

/** Red oxide floor, polished by bare feet. */
await draw('oxide', 512, (u, v) => {
  const wide = layers(u, v, 3, 3, 81, 5), smear = layers(u, v, 5, 14, 83, 3), bend = (wide - 0.5) * 0.12, [a, b] = cells(u + bend, v + bend, 4, 85);
  const crack = step(0.01, 0.002, b - a), scuff = step(0.6, 0.85, layers(u, v, 26, 26, 87));
  const colour = blend(blend(hex('#7c2618'), hex('#a03c28'), step(0.3, 0.7, wide)), hex('#4a1a12'), crack * 0.4);
  return [blend(colour, hex('#a4634d'), scuff * 0.3), wide * 2.4 - crack * 1, 0.2 + smear * 0.3 + scuff * 0.3 + crack * 0.3];
}, 78);

/** Grey granite, dressed with a chisel, in slabs of 2 by 2. */
await draw('granite', 512, (u, v) => {
  const sx = u * 2 % 1, sy = v * 2 % 1, edge = Math.min(sx, 1 - sx, sy, 1 - sy), joint = step(0.022, 0.008, edge);
  const id = hash(Math.floor(u * 2), Math.floor(v * 2), 91), speck = noise(u, v, 170, 170, 93), wide = layers(u, v, 4, 4, 95), peck = cells(u, v, 44, 97)[0];
  let colour = blend(hex('#6d6a63'), hex('#928c80'), wide * 0.8 + id * 0.3);
  colour = blend(colour, speck > 0.76 ? hex('#c7c0b1') : hex('#3c3a37'), speck > 0.76 || speck < 0.2 ? 0.5 : 0);
  colour = blend(colour, hex('#3d3f2c'), joint * 0.85);
  return [colour, (1 - joint) * 6 + step(0, 0.5, peck) * -2.6 + wide * 5 + speck, 0.74 + speck * 0.14 + joint * 0.12];
}, 78);

/** Cast brass: beaten all over, bright on the high spots and brown in the hollows. */
await draw('brass', 512, (u, v) => {
  const [a] = cells(u, v, 16, 101), dent = 1 - clamp(a * 1.25) ** 2, wide = layers(u, v, 4, 4, 103), fine = layers(u, v, 60, 60, 105, 2);
  const dull = step(0.42, 0.74, wide * 0.65 + (dent) * 0.22 + fine * 0.18);
  return [times(blend(hex('#fff0cf'), hex('#8f6436'), dull * 0.8), 0.92 + fine * 0.1), dent * -4 + fine * 0.8, 0.24 + dull * 0.36 + (fine - 0.5) * 0.16];
}, 78);

/** Plaited coconut leaf, as laid on roofs and floors. */
await draw('plait', 512, (u, v) => {
  const n = 10, a = (u + v) * n, b = (u - v) * n, over = (Math.floor(a) + Math.floor(wrap(b, n * 2))) % 2 === 0;
  const lane = over ? a - Math.floor(a) : wrap(b, 1), along = over ? wrap(b, 1) : a - Math.floor(a);
  const round = Math.sin(lane * Math.PI) ** 0.6, dip = Math.sin(along * Math.PI) ** 0.5, fibre = noise(u, v, 128, 128, 111), old = layers(u, v, 5, 5, 113);
  const id = hash(Math.floor(over ? wrap(a, n * 2) : wrap(b, n * 2)), over ? 1 : 2, 115);
  const colour = blend(blend(hex('#9d7a45'), hex('#c5a468'), id), hex('#5a452b'), step(0.45, 0.8, old) * 0.7);
  return [times(colour, 0.5 + 0.4 * round * dip + fibre * 0.18), round * dip * 9 + fibre * 1.6, 0.86 + (fibre - 0.5) * 0.12];
}, 76);

/** Short wet grass. */
await draw('grass', 512, (u, v) => {
  const wide = layers(u, v, 4, 4, 121), blade = noise(u, v, 128, 34, 123) * 0.5 + noise(u, v, 90, 64, 125) * 0.5, bare = step(0.6, 0.76, layers(u, v, 6, 6, 127));
  const colour = blend(blend(hex('#2f4a22'), hex('#6d8a3a'), step(0.3, 0.75, wide * 0.5 + blade * 0.5)), hex('#6b4a30'), bare * 0.55);
  return [times(colour, 0.62 + blade * 0.62), blade * 11 + wide * 8, 0.86];
}, 74);

/** Silk, close up: warp, weft and slubs. */
await draw('silk', 256, (u, v) => {
  const warp = Math.sin(u * Math.PI * 2 * 64), weft = Math.sin(v * Math.PI * 2 * 64), slub = noise(u, v, 6, 64, 131) * 0.6 + noise(u, v, 64, 6, 133) * 0.4;
  const shine = 226 + slub * 26 + warp * weft * 5;
  return [[shine, shine, shine], (warp + weft) * 0.35 + slub * 1.1, 0.36 + slub * 0.24];
}, 80);
