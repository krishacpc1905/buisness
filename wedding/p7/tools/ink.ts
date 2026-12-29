import sharp from 'sharp';

/** Value noise that repeats every `period` cells, so printed tiles join without a seam. */
function noise(seed: number, periodX: number, periodY = periodX) {
  const table = new Float32Array(periodX * periodY);
  let state = seed * 2654435761 >>> 0 || 1;
  for (let i = 0; i < table.length; i++) { state ^= state << 13; state >>>= 0; state ^= state >>> 17; state ^= state << 5; state >>>= 0; table[i] = state / 4294967296; }
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const at = (a: number, b: number) => table[((b % periodY) + periodY) % periodY * periodX + ((a % periodX) + periodX) % periodX];
    const top = at(xi, yi) * (1 - u) + at(xi + 1, yi) * u, low = at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u;
    return top * (1 - v) + low * v;
  };
}
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** A carved block: black prints, white is cut away. */
export interface Plate { svg: string; colour: string; /** 0 is freshly inked, 1 is nearly dry. */ dry?: number }
export interface Print { width: number; height: number; scale?: number; seed?: number; tile?: boolean; plates: Plate[] }

/** Presses the plates one after another: wavering edges, a darker rim where ink is squeezed out, specks and dry patches. */
export async function press({ width, height, scale = 2, seed = 1, tile = false, plates }: Print) {
  const w = Math.round(width * scale), h = Math.round(height * scale), out = new Float32Array(w * h * 4);
  for (const [n, { svg, colour, dry = 0.4 }] of plates.entries()) {
    const drawing = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`);
    const plane = async (blur: number) => {
      const image = sharp(drawing).greyscale().extractChannel(0);
      return (await (blur ? image.blur(blur) : image).raw().toBuffer());
    };
    const [mask, wide] = await Promise.all([plane(0.7 * scale / 2 + 0.3), plane(4.5 * scale / 2)]);
    const cells = (size: number) => (tile ? [Math.max(1, Math.round(w / size)), Math.max(1, Math.round(h / size))] : [Math.ceil(w / size) + 2, Math.ceil(h / size) + 2]);
    const layer = (size: number, k: number) => { const [cx, cy] = cells(size), f = noise(seed * 97 + n * 13 + k, cx, cy), sx = tile ? cx / w : 1 / size, sy = tile ? cy / h : 1 / size; return (x: number, y: number) => f(x * sx, y * sy); };
    const waverX = layer(15 * scale, 1), waverY = layer(15 * scale, 2), grain = layer(1.15 * scale, 3), specks = layer(2.4 * scale, 4), patches = layer(46 * scale, 5), tone = layer(24 * scale, 6);
    const [r, g, b] = rgb(colour);
    const read = (plate: Buffer, x: number, y: number) => {
      let px = Math.round(x), py = Math.round(y);
      if (tile) { px = (px + w) % w; py = (py + h) % h; } else if (px < 0 || py < 0 || px >= w || py >= h) return 0;
      return 1 - plate[py * w + px] / 255;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = x + (waverX(x, y) - 0.5) * 3.4 * scale / 2, sy = y + (waverY(x, y) - 0.5) * 3.4 * scale / 2;
      const inked = read(mask, sx, sy);
      if (inked < 0.02) continue;
      const fine = grain(x, y), patch = patches(x, y);
      const edge = step(0.3, 0.62, inked + (fine - 0.5) * 0.34);
      const dryness = dry * (0.35 + 0.95 * step(0.42, 0.85, patch));
      const speck = step(dryness * 0.62 - 0.1, dryness * 0.62 + 0.13, specks(x, y) * 0.62 + fine * 0.38);
      const alpha = edge * (0.34 + 0.66 * speck) * (0.93 + 0.07 * fine);
      if (alpha < 0.004) continue;
      const rim = 1 - step(0.55, 0.98, read(wide, sx, sy));
      const shade = 1 - 0.15 * rim + (tone(x, y) - 0.5) * 0.13 + (fine - 0.5) * 0.06;
      const i = (y * w + x) * 4, under = out[i + 3], total = alpha + under * (1 - alpha);
      // Inks are a little see-through, so a second colour darkens where it crosses the first.
      const mix = (c: number, k: number) => { const over = c * shade, below = out[i + k]; return (over * (1 - 0.22 * under) + over * (below / 255) * 0.22 * under) * alpha / total + below * under * (1 - alpha) / total; };
      const [nr, ng, nb] = [mix(r, 0), mix(g, 1), mix(b, 2)];
      out[i] = nr; out[i + 1] = ng; out[i + 2] = nb; out[i + 3] = total;
    }
  }
  const pixels = Buffer.alloc(w * h * 4);
  for (let i = 0; i < out.length; i += 4) { for (let k = 0; k < 3; k++) pixels[i + k] = Math.max(0, Math.min(255, out[i + k])); pixels[i + 3] = Math.round(out[i + 3] * 255); }
  return sharp(pixels, { raw: { width: w, height: h, channels: 4 } });
}

/** A square of cloth or paper that repeats. `amount` is how far the ground wanders from its colour. */
export async function ground(size: number, colour: string, { seed = 1, weave = 0.03, patch = 0.05, fleck = 0, amount = 1 } = {}) {
  const cells = (n: number) => Math.max(1, Math.round(size / n));
  const layer = (n: number, k: number, m = n) => { const f = noise(seed * 31 + k, cells(n), cells(m)); return (x: number, y: number) => f(x * cells(n) / size, y * cells(m) / size); };
  const warp = layer(3, 1, 40), weft = layer(40, 2, 3), cloud = layer(110, 3), cloud2 = layer(37, 4), grain = layer(1.5, 5), dots = layer(5, 6);
  const [r, g, b] = rgb(colour), pixels = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const cloth = (warp(x, y) + weft(x, y) - 1) * weave + (grain(x, y) - 0.5) * weave * 1.4;
    const dark = fleck && dots(x, y) > 0.965 ? fleck : 0;
    const light = 1 + amount * (cloth + (cloud(x, y) * 0.65 + cloud2(x, y) * 0.35 - 0.5) * patch * 2) - dark;
    const i = (y * size + x) * 3;
    pixels[i] = Math.max(0, Math.min(255, r * light)); pixels[i + 1] = Math.max(0, Math.min(255, g * (light - dark * 0.3))); pixels[i + 2] = Math.max(0, Math.min(255, b * (light - dark * 0.5)));
  }
  return sharp(pixels, { raw: { width: size, height: size, channels: 3 } });
}
