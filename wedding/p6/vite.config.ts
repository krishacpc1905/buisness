import { createReadStream, readdirSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Packs that are our own work. Only these may be published. */
const OURS = ['toll', 'fulmar', 'belay', 'test-suit', 'test-dummy'];
/** Licensed packs live here, outside the repository. P6_CAST_DIR names another folder. */
const PRIVATE = resolve(process.env.P6_CAST_DIR ?? resolve(import.meta.dirname, '../../../p6-private/cast'));
const TYPES: Record<string, string> = { '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ktx2': 'image/ktx2' };

const privateCast = (): Plugin => ({
  name: 'private-cast',
  // Serves licensed packs while developing, and only to this computer: a phone on the same Wi-Fi gets nothing.
  configureServer(server) {
    server.middlewares.use('/cast-private', (request, reply) => {
      const refuse = () => { reply.statusCode = 404; reply.end(); };
      if (!/^(::1|(::ffff:)?127\.)/.test(request.socket.remoteAddress ?? '')) return refuse();
      let file = '';
      try { file = resolve(PRIVATE, `.${decodeURIComponent((request.url ?? '').split('?')[0])}`); if (!file.startsWith(PRIVATE + sep) || !TYPES[extname(file)] || !statSync(file).isFile()) return refuse(); } catch { return refuse(); }
      reply.setHeader('content-type', TYPES[extname(file)]); reply.setHeader('cache-control', 'no-store');
      createReadStream(file).pipe(reply);
    });
  },
  // A licensed pack left in the public folder by mistake stops the build.
  buildStart() {
    const strays = readdirSync(resolve(import.meta.dirname, 'public/cast')).filter((name) => !OURS.includes(name));
    if (this.meta.watchMode === false && strays.length) this.error(`public/cast holds packs that may not be published: ${strays.join(', ')}. Move them to ${PRIVATE}.`);
  },
});

export default defineConfig({
  // p1 to p5 use 5173 to 5177. host: true lets a phone on the same Wi-Fi open it.
  server: { port: 5178, strictPort: true, host: true, watch: { ignored: ['**/art/**'] } },
  preview: { port: 5178 },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [privateCast()],
});
