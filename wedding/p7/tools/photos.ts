// Prints photographs on small scalloped cards: npm run photos -- <folder with the originals>
// Each comes out as public/photos/<its name>.webp. The whole picture is kept; portrait pictures of 3 by 4 fit best.
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const from = resolve(process.argv[2] ?? '../photos');
const to = fileURLToPath(new URL('../public/photos/', import.meta.url));
/** The sample pictures get names that say what is on them. */
const samples: Record<string, string> = { i3: 'hills', i4: 'palace', i5: 'road', i6: 'jetty', i7: 'meadow' };
const W = 900, H = 1190, SIDE = 36, step = 28.9;

const across = Math.round((W - step) / step), down = Math.round((H - step) / step), dx = (W - step) / across, dy = (H - step) / down, r = 13.6;
const bumps = [...Array(across + 1).keys()].flatMap((i) => [[step / 2 + i * dx, step / 2], [step / 2 + i * dx, H - step / 2]]).concat([...Array(down + 1).keys()].flatMap((i) => [[step / 2, step / 2 + i * dy], [W - step / 2, step / 2 + i * dy]]));
const card = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g fill="#fffaf0"><rect x="${step / 2}" y="${step / 2}" width="${W - step}" height="${H - step}"/>${bumps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g></svg>`);

mkdirSync(to, { recursive: true });
await Promise.all(readdirSync(from).filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file) && (from !== resolve('../photos') || samples[parse(file).name])).map(async (file) => {
  const name = samples[parse(file).name] ?? parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), out = join(to, `${name}.webp`);
  const picture = await sharp(join(from, file)).rotate().resize(W - SIDE * 2, H - SIDE * 2, { fit: 'contain', background: '#fffaf0' }).toBuffer();
  await sharp(card).composite([{ input: picture, left: SIDE, top: SIDE }]).webp({ quality: 74, effort: 5 }).toFile(out);
  console.log(name.padEnd(8), `${Math.round(statSync(out).size / 1024)} KB`);
}));
