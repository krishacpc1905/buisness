// Puts the finished build into the layout that Vercel deploys as it is: npm run build:vercel
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { PAGE_HEADERS } from '../server/headers.ts';

const root = fileURLToPath(new URL('..', import.meta.url)), out = `${root}.vercel/output`, api = `${out}/functions/api.func`;
await rm(out, { recursive: true, force: true });
await mkdir(api, { recursive: true });
await cp(`${root}dist`, `${out}/static`, { recursive: true });

// The backend with everything it needs, in one file.
await build({
  root, configFile: false, logLevel: 'warn', publicDir: false, ssr: { noExternal: true },
  build: { ssr: 'server/vercel.ts', outDir: api, emptyOutDir: false, target: 'node24', minify: false, rolldownOptions: { output: { entryFileNames: 'index.mjs', format: 'es' } } },
});
await writeFile(`${api}/.vc-config.json`, JSON.stringify({ runtime: 'nodejs24.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 15 }, null, 2));

const keep = (value: string) => ({ 'cache-control': value });
await writeFile(`${out}/config.json`, JSON.stringify({
  version: 3,
  routes: [
    { src: '^/assets/.*$', headers: keep('public, max-age=31536000, immutable'), continue: true },
    { src: '^/(?:art|photos)/.*$', headers: keep('public, max-age=86400'), continue: true },
    { src: '^/(?!api/)(?:.*/)?$', headers: PAGE_HEADERS, continue: true },
    { src: '^/api/.*$', dest: '/api' },
    { src: '^/((?:[^/]+/)*[^/.]+)$', status: 308, headers: { location: '/$1/' } },
    { handle: 'filesystem' },
    { src: '^/.*$', status: 404, dest: '/404.html', headers: PAGE_HEADERS },
  ],
}, null, 2));
console.log('Ready in .vercel/output. On Vercel, DATABASE_URL must name a Postgres database before replies can be saved.');
