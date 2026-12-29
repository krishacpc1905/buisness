import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { decompress } from 'wawoff2';
import { longDate, primaryOf, say, timesOf } from '../content/time.ts';
import type { Wedding } from '../content/types.ts';

const folder = fileURLToPath(new URL('..', import.meta.url));
const art = (name: string) => `${folder}public/art/${name}.webp`;
/** The typeface comes packed for browsers; unpacked, its letters can be used as shapes. */
let font: Promise<ReturnType<typeof opentype.parse>> | undefined;
const typeface = () => (font ??= decompress(readFileSync(`${folder}node_modules/@fontsource/kalnia/files/kalnia-latin-400-normal.woff2`)).then((file) => opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)));

/** The picture in WhatsApp and other link previews: the moon coming out of its shadow, the names, the date and the city. Nothing private is on it. */
export async function sharePicture(wedding: Wedding) {
  const W = 1200, H = 630, R = 236, X = 292, Y = 315, lang = wedding.languages[0], letters = await typeface();
  const [first, second] = wedding.couple.map((person) => say(person.name, lang));
  /** Letters as shapes, so that the machine that builds the site needs no fonts. */
  const word = (text: string, x: number, y: number, widest: number, tallest: number) => letters.getPath(text, x, y, Math.min(tallest, widest / letters.getAdvanceWidth(text, 1))).toPathData(1);
  const date = longDate(timesOf(primaryOf(wedding), wedding).start, wedding.timezone, lang), city = say(wedding.city, lang);
  const sky = await sharp(art('milky')).resize(W, H, { fit: 'cover', position: 'top' }).toBuffer();
  const stars = await sharp(art('stars-far')).extract({ left: 0, top: 0, width: W, height: H }).toBuffer(), moon = await sharp(art('moon')).resize(R * 2, R * 2).toBuffer();
  const over = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><clipPath id="m"><circle cx="${X}" cy="${Y}" r="${R + 1}"/></clipPath><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <g clip-path="url(#m)"><circle cx="${X + 112}" cy="${Y - 18}" r="${R + 14}" fill="#0e1740" fill-opacity=".95" filter="url(#soft)"/></g><circle cx="${X}" cy="${Y}" r="${R}" fill="none" stroke="#b4bfda" stroke-width="1.5"/>
    <g fill="#f5f2ee"><path d="${word(first, 580, 262, 560, 150)}"/><path d="${word(second, 580, 420, 560, 150)}"/><path d="${word(date, 584, 506, 540, 46)}"/></g><path fill="#c9d2e8" d="${word(city, 584, 562, 540, 36)}"/></svg>`);
  const glow = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="g"><stop offset=".55" stop-color="#ced7f0" stop-opacity=".42"/><stop offset="1" stop-color="#96a7d6" stop-opacity="0"/></radialGradient></defs><circle cx="${X}" cy="${Y}" r="${R * 1.6}" fill="url(#g)"/></svg>`);
  return sharp(sky).composite([{ input: stars }, { input: glow }, { input: moon, left: X - R, top: Y - R }, { input: over }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
