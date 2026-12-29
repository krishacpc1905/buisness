// The built site and its replies in one process, for any computer or server with Node: npm run build, then npm start
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { published } from '../content/index.ts';
import { createApp } from './app.ts';
import { PAGE_HEADERS } from './headers.ts';
import { serve } from './http.ts';
import { storage } from './storage.ts';

const dist = fileURLToPath(new URL('../dist', import.meta.url)), port = Number(process.env.PORT ?? 8787), proxied = process.env.BEHIND_PROXY === '1';
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ics': 'text/calendar; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
/** Text travels at about a quarter of its size. Each file is packed once and then kept. */
const packers = { br: (data: Buffer) => promisify(brotliCompress)(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }), gzip: promisify(gzip) }, packed = new Map<string, Promise<Buffer>>();
const pack = (file: string, tag: string, how: keyof typeof packers) => {
  const name = `${how} ${tag} ${file}`;
  if (!packed.has(name)) packed.set(name, readFile(file).then(packers[how]));
  return packed.get(name)!;
};
const db = await storage();
const app = createApp({ weddings: published(false), db: () => db });

const server = createServer(async (request, response) => {
  try {
    if (request.url?.startsWith('/api/')) return await serve(app, request, response, proxied);
    if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405, { allow: 'GET, HEAD' }); return void response.end(); }
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    let file = normalize(join(dist, path)), found = path.includes('\0') || (file !== dist && !file.startsWith(dist + sep)) ? undefined : await stat(file).catch(() => undefined);
    if (found?.isDirectory()) {
      if (!path.endsWith('/')) { response.writeHead(308, { location: `${path}/`.replace(/^\/+/, '/') }); return void response.end(); }
      file = join(file, 'index.html'); found = await stat(file).catch(() => undefined);
    }
    const missing = !found;
    if (!found) { file = join(dist, '404.html'); found = await stat(file); }
    const type = extname(file), asks = request.headers['accept-encoding'] ?? '', text = /^\.(html|js|css|svg|ics|txt)$/.test(type) && found.size > 800;
    const how = !text ? undefined : /\bbr\b/.test(asks) ? 'br' : /\bgzip\b/.test(asks) ? 'gzip' : undefined;
    const tag = `"${found.size.toString(36)}-${Math.floor(found.mtimeMs).toString(36)}${how ? `-${how}` : ''}"`;
    const headers: Record<string, string> = {
      ...(type === '.html' ? PAGE_HEADERS : { 'x-content-type-options': 'nosniff' }), 'content-type': TYPES[type] ?? 'application/octet-stream', etag: tag,
      'cache-control': path.startsWith('/assets/') && !missing ? 'public, max-age=31536000, immutable' : type === '.html' || type === '.ics' ? 'no-cache' : 'public, max-age=86400',
      ...(text ? { vary: 'accept-encoding' } : {}),
    };
    if (!missing && request.headers['if-none-match'] === tag) { response.writeHead(304, headers); return void response.end(); }
    if (how) {
      const body = await pack(file, tag, how);
      response.writeHead(missing ? 404 : 200, { ...headers, 'content-encoding': how, 'content-length': String(body.length) });
      return void response.end(request.method === 'HEAD' ? undefined : body);
    }
    response.writeHead(missing ? 404 : 200, { ...headers, 'content-length': String(found.size) });
    if (request.method === 'HEAD') return void response.end();
    createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch (error) {
    console.error('[site]', error instanceof Error ? error.message : error);
    if (!response.headersSent) response.writeHead(400); response.end();
  }
});
server.listen(port, () => console.log(`The invitation is at http://localhost:${port}, and replies are kept in ${db.kind === 'sqlite' ? 'data/replies.db' : 'the online database'}.`));
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { server.close(() => void db.close().then(() => process.exit(0))); setTimeout(() => process.exit(0), 3000).unref(); });
