import { readFileSync } from 'node:fs';
import opentype, { type Font } from 'opentype.js';
import { defineConfig, type Connect, type Plugin } from 'vite';
import { createApi } from './server/api.mjs';
import { contacts, longDate, names, wedding, weekday } from './src/wedding.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Chat apps read the share preview without running scripts, so it is written into the HTML. */
const sharePreview: Plugin = {
  name: 'wedding-details',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%WEDDING_TITLE%', () => escape(`The wedding of ${names}`))
      .replaceAll('%WEDDING_LINE%', () => escape(`${weekday}, ${longDate}, ${wedding.city}`)),
};

/** Cuts the names out of their typefaces while building, so phones never download a font to do it. */
const goldNames: Plugin = {
  name: 'gold-names',
  resolveId: (id) => (id === 'virtual:gold-names' ? '\0gold-names' : undefined),
  load(id) {
    if (id !== '\0gold-names') return;
    const font = (file: string) => {
      const data = readFileSync(new URL(`./node_modules/@fontsource/${file}`, import.meta.url));
      return opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
    };
    const serif = font('cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff');
    const script = font('great-vibes/files/great-vibes-latin-400-normal.woff');
    const cut = (face: Font, text: string, size: number) =>
      face.getPath(text, 0, 0, size).commands.map((c) =>
        [c.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter((key) => key in c).map((key) => +Number(c[key]).toFixed(4))]);
    return `export default ${JSON.stringify([cut(serif, wedding.first, 1), cut(script, '&', 0.95), cut(serif, wedding.second, 1)])}`;
  },
};

/** The sample numbers must not reach the guests. */
const sampleContacts: Plugin = {
  name: 'sample-contacts',
  apply: 'build',
  buildEnd() {
    if (contacts.some(({ phone, email }) => phone.includes('00000 0000') || email.endsWith('@example.com'))) this.warn('src/wedding.ts still has the sample phone numbers or emails. Replace them before sharing the invitation.');
  },
};

const api: Plugin = {
  name: 'wedding-api',
  configureServer: (server) => void server.middlewares.use(createApi() as Connect.NextHandleFunction),
  configurePreviewServer: (server) => void server.middlewares.use(createApi() as Connect.NextHandleFunction),
};

export default defineConfig({
  // p1, p2 and p3 use 5173 to 5175. host: true lets a phone on the same Wi-Fi open it.
  server: { port: 5176, strictPort: true, host: true, watch: { ignored: ['**/data/**', '**/screenshots/**'] } },
  build: { chunkSizeWarningLimit: 900 },
  plugins: [sharePreview, goldNames, sampleContacts, api],
});
