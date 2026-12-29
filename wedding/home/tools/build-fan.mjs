// Makes fan.js from fan.src.js and the parts of Three.js it uses. Three.js and the bundler come from p5, so nothing is installed here.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = (p) => fileURLToPath(new URL(p, import.meta.url)), from = createRequire(here('../../p5/package.json'));
const { rolldown } = await import(pathToFileURL(from.resolve('rolldown')));
const bundle = await rolldown({ input: here('fan.src.js'), resolve: { alias: { three: here('../../p5/node_modules/three/src/Three.js') } }, treeshake: { moduleSideEffects: false } });
await bundle.write({ file: here('../fan.js'), format: 'es', minify: true, codeSplitting: false });
const { version } = JSON.parse(readFileSync(here('../../p5/node_modules/three/package.json'), 'utf8')), code = readFileSync(here('../fan.js'), 'utf8');
writeFileSync(here('../fan.js'), `/* Made by tools/build-fan.mjs. Contains Three.js ${version}, MIT License, copyright 2010-2026 three.js authors. */\n${code}`);
console.log(`fan.js: ${Math.round(code.length / 1024)} KB, ${Math.round(gzipSync(code, { level: 9 }).length / 1024)} KB compressed`);
