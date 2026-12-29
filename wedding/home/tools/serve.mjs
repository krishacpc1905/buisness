// Shows this folder at http://localhost:5181. It is only for looking at the page on this computer.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url))), port = Number(process.env.PORT ?? 5181);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

createServer((ask, reply) => {
  const path = decodeURIComponent(new URL(ask.url, 'http://localhost').pathname);
  let file = normalize(join(root, path));
  if (file !== root && !file.startsWith(root + sep)) return reply.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) return reply.writeHead(308, { location: `${path}/` }).end();
    file = join(file, 'index.html');
  }
  if (!existsSync(file)) return reply.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  // The homepage gets the column overlay (press G). Only this server adds it, so visitors never have it.
  if (file === join(root, 'index.html')) return reply.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' }).end(readFileSync(file, 'utf8').replace('</body>', '<script src="/tools/grid.js" defer></script>\n</body>'));
  const { size } = statSync(file), head = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-cache' };
  // Films are asked for in pieces.
  const part = /^bytes=(\d+)-(\d*)$/.exec(ask.headers.range ?? '');
  if (part) {
    const from = Number(part[1]), to = Math.min(part[2] ? Number(part[2]) : size - 1, size - 1);
    if (from > to) return reply.writeHead(416, { 'content-range': `bytes */${size}` }).end();
    reply.writeHead(206, { ...head, 'content-range': `bytes ${from}-${to}/${size}`, 'content-length': to - from + 1 });
    return createReadStream(file, { start: from, end: to }).pipe(reply);
  }
  reply.writeHead(200, { ...head, 'content-length': size });
  createReadStream(file).pipe(reply);
}).listen(port, () => console.log(`Homepage: http://localhost:${port}`));
