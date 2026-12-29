import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { longDate, primaryOf, say, timesOf } from '../content/time.ts';
import type { Wedding } from '../content/types.ts';

const folder = fileURLToPath(new URL('..', import.meta.url));
const art = (name: string) => `${folder}public/art/${name}.webp`;
let font: ReturnType<typeof opentype.parse> | undefined;
const letters = () => {
  if (font) return font;
  const file = readFileSync(`${folder}node_modules/@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff`);
  return (font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer));
};

/** The picture in WhatsApp and other link previews: the cover, with the names, the date and the city. Nothing private is on it. */
export async function sharePicture(wedding: Wedding) {
  const W = 1200, H = 630, lang = wedding.languages[0], R = 372;
  const [first, second] = wedding.couple.map((person) => say(person.name, lang));
  /** Letters as shapes, so that the machine that builds the site needs no fonts. */
  const word = (text: string, x: number, y: number, widest: number, tallest: number, align = 0.5) => {
    const size = Math.min(tallest, widest / letters().getAdvanceWidth(text, 1));
    return letters().getPath(text, x - letters().getAdvanceWidth(text, size) * align, y + size * 0.34, size).toPathData(1);
  };
  const side = async (left: boolean) => {
    const print = left ? 'madder' : 'saffron';
    const base = sharp({ create: { width: W / 2, height: H, channels: 3, background: left ? '#ee9a1f' : '#ad3a1e' } });
    const names = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W / 2}" height="${H}" viewBox="${left ? 0 : W / 2} 0 ${W / 2} ${H}"><circle cx="${W / 2}" cy="${H / 2}" r="${R / 2 - 6}" fill="${left ? '#ee9a1f' : '#ad3a1e'}"/></svg>`);
    // The print behind the names is only a shade, as on the cover, so that small previews stay readable.
    const faint = (name: string) => sharp(art(name)).resize(225).linear([1, 1, 1, 0.3], [0, 0, 0, 0]).toBuffer();
    const [leaves, flowers, rosette] = await Promise.all([faint(`cover-leaves-${print}`), faint(`cover-flower-${print}`), sharp(art(`rosette-${print}`)).resize(R / 2, R).toBuffer()]);
    return base.composite([{ input: art(left ? 'saffron' : 'madder'), tile: true }, { input: leaves, tile: true, gravity: 'northwest' }, { input: flowers, tile: true, gravity: 'northwest' }, { input: names }, { input: rosette, left: left ? W / 2 - R / 2 : 0, top: (H - R) / 2 }]).png().toBuffer();
  };
  const date = longDate(timesOf(primaryOf(wedding), wedding).start, wedding.timezone, lang), city = say(wedding.city, lang);
  const card = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><circle cx="${W / 2}" cy="${H / 2}" r="${R * 0.202}" fill="#fff0c6"/><path fill="#822c1f" d="${word(wedding.monogram, W / 2, H / 2, R * 0.3, 54)}"/>
    <path fill="#7a2217" d="${word(first, 222, H / 2 - 6, 350, 128)}"/><path fill="#ffe0a0" d="${word(second, W - 222, H / 2 - 6, 350, 128)}"/>
    <rect x="330" y="546" width="540" height="58" rx="10" fill="#fff0c6"/><path fill="#822c1f" d="${word(`${date}, ${city}`, W / 2, 575, 500, 30)}"/></svg>`);
  const [left, right] = await Promise.all([side(true), side(false)]);
  return sharp({ create: { width: W, height: H, channels: 3, background: '#fff0c6' } }).composite([{ input: left, left: 0, top: 0 }, { input: right, left: W / 2, top: 0 }, { input: card }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}
