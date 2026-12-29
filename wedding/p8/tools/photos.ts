// Makes photographs ready for the page, in their own colours: npm run photos -- <folder with the originals>
// Each comes out as public/photos/<its name>.webp. The whole picture is kept; portrait pictures of 3 by 4 fit best.
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const from = resolve(process.argv[2] ?? '../photos');
const to = fileURLToPath(new URL('../public/photos/', import.meta.url));
/** The sample pictures get names that say what is on them. */
const samples: Record<string, string> = { i1: 'shore', i3: 'hills', i4: 'palace', i5: 'road', i6: 'jetty' };
const W = 900, H = 1200;

mkdirSync(to, { recursive: true });
await Promise.all(readdirSync(from).filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file) && (from !== resolve('../photos') || samples[parse(file).name])).map(async (file) => {
  const name = samples[parse(file).name] ?? parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), out = join(to, `${name}.webp`);
  // What a picture of another shape leaves free takes the colour of the page.
  await sharp(join(from, file)).rotate().resize(W, H, { fit: 'contain', background: '#efedee' }).flatten({ background: '#efedee' }).webp({ quality: 80, effort: 5 }).toFile(out);
  console.log(name.padEnd(8), `${Math.round(statSync(out).size / 1024)} KB`);
}));
