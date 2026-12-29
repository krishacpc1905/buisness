// Prints all the artwork again: npm run art. The carvings are in blocks.ts and the ink in ink.ts.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import type { Sharp } from 'sharp';
import * as blocks from './blocks.ts';
import { ground, press } from './ink.ts';

const INK = { cotton: '#fff0c6', saffron: '#ee9a1f', orange: '#e2601f', madder: '#ad3a1e', deep: '#7a2217', leaf: '#6f7d2b', pale: '#fadb8b', indigo: '#33416f', pink: '#c94f6d' };
const folder = new URL('../public/art/', import.meta.url);
mkdirSync(folder, { recursive: true });
// Names given after the command print only those: npm run art stamp toran
const only = process.argv.slice(2);
const jobs: Record<string, () => Promise<Sharp>> = {
  cotton: () => ground(512, INK.cotton, { seed: 3, weave: 0.035, patch: 0.022, fleck: 0.07 }),
  saffron: () => ground(512, INK.saffron, { seed: 5, weave: 0.075, patch: 0.075 }),
  madder: () => ground(512, INK.madder, { seed: 8, weave: 0.1, patch: 0.1 }),
  'cover-flower-madder': () => press({ width: 300, height: 380, seed: 2, tile: true, plates: [{ svg: blocks.allOver('flower'), colour: INK.madder, dry: 0.42 }] }),
  'cover-leaves-madder': () => press({ width: 300, height: 380, seed: 4, tile: true, plates: [{ svg: blocks.allOver('leaves'), colour: INK.deep, dry: 0.42 }] }),
  'cover-flower-saffron': () => press({ width: 300, height: 380, seed: 2, tile: true, plates: [{ svg: blocks.allOver('flower'), colour: INK.saffron, dry: 0.42 }] }),
  'cover-leaves-saffron': () => press({ width: 300, height: 380, seed: 4, tile: true, plates: [{ svg: blocks.allOver('leaves'), colour: '#f6c866', dry: 0.42 }] }),
  'rosette-madder': () => press({ width: 250, height: 500, scale: 1.7, seed: 6, plates: [{ svg: blocks.rosette(0), colour: INK.madder, dry: 0.4 }] }),
  'rosette-saffron': () => press({ width: 250, height: 500, scale: 1.7, seed: 6, plates: [{ svg: blocks.rosette(1), colour: INK.saffron, dry: 0.4 }] }),
  toran: () => press({ width: 240, height: 144, seed: 11, tile: true, plates: [{ svg: blocks.toran('string'), colour: INK.deep, dry: 0.2 }, { svg: blocks.toran('leaves'), colour: INK.leaf }, { svg: blocks.toran('flower'), colour: INK.orange, dry: 0.3 }] }),
  border: () => press({ width: 180, height: 64, seed: 12, tile: true, plates: [{ svg: blocks.border('leaves'), colour: INK.madder }, { svg: blocks.border('flower'), colour: INK.saffron, dry: 0.3 }] }),
  'parrot-body': () => press({ width: 300, height: 350, scale: 1.6, seed: 14, plates: [{ svg: blocks.parrot('body'), colour: INK.leaf, dry: 0.45 }] }),
  'parrot-lines': () => press({ width: 300, height: 350, scale: 1.6, seed: 15, plates: [{ svg: blocks.parrot('lines'), colour: INK.madder, dry: 0.3 }] }),
  'bough-leaves': () => press({ width: 640, height: 250, scale: 1.5, seed: 16, plates: [{ svg: blocks.bough('leaves'), colour: INK.leaf, dry: 0.45 }] }),
  'bough-flowers': () => press({ width: 640, height: 250, scale: 1.5, seed: 17, plates: [{ svg: blocks.bough('flower'), colour: INK.orange, dry: 0.35 }] }),
  seal: () => press({ width: 420, height: 420, scale: 1.5, seed: 18, plates: [{ svg: blocks.sealRing(), colour: INK.madder, dry: 0.4 }] }),
  'seal-heart': () => press({ width: 270, height: 270, scale: 1.8, seed: 21, plates: [{ svg: blocks.sealHeart('ground'), colour: '#c96a12', dry: 0 }, { svg: blocks.sealHeart('petals'), colour: '#f2a42c', dry: 0.12 }] }),
  petals: () => press({ width: 120, height: 48, seed: 19, plates: [INK.orange, INK.saffron, INK.madder].map((colour, i) => ({ svg: `<g transform="translate(${i * 40} 4)">${blocks.loose(i)}</g>`, colour, dry: 0.25 })) }),
};
const colours: Record<string, [string, string, string]> = { mehendi: ['#f0a04a', INK.leaf, INK.deep], haldi: [INK.saffron, INK.leaf, INK.madder], dhol: [INK.orange, '#f3b13c', INK.indigo], kalash: ['#a8662a', INK.leaf, INK.madder], thali: [INK.saffron, INK.leaf, INK.madder] };
for (const [name, plates] of Object.entries(blocks.stamps)) {
  const [fill, second, line] = colours[name];
  jobs[`stamp-${name}-fill`] = () => press({ width: 240, height: 240, scale: 1.8, seed: 30 + name.length, plates: [{ svg: blocks.cushion(), colour: INK.pale, dry: 0.5 }, { svg: plates.fill, colour: fill, dry: 0.3 }, { svg: plates.second, colour: second, dry: 0.4 }] });
  jobs[`stamp-${name}-line`] = () => press({ width: 240, height: 240, scale: 1.8, seed: 40 + name.length, plates: [{ svg: plates.line, colour: line, dry: 0.3 }] });
}
await Promise.all(Object.entries(jobs).filter(([name]) => !only.length || only.some((each) => name.includes(each))).map(async ([name, make]) => {
  const file = new URL(`${name}.webp`, folder);
  await (await make()).webp({ quality: 66, alphaQuality: 62, effort: 5 }).toFile(decodeURIComponent(file.pathname.slice(process.platform === 'win32' ? 1 : 0)));
  console.log(name.padEnd(24), `${Math.round(statSync(file).size / 1024)} KB`);
}));
writeFileSync(new URL('../public/favicon.svg', import.meta.url), blocks.favicon(INK.madder, INK.saffron));
