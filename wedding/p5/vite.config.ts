import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { defineConfig, type Connect, type Plugin } from 'vite';
import { createApi } from './server/api.mjs';
import { contacts, longDate, names, wedding, weekday } from './src/wedding.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Chat apps read the share preview without running scripts, so it is written into the HTML. */
const sharePreview: Plugin = {
  name: 'wedding-details',
  transformIndexHtml: (html) => {
    // Chat apps need the picture's full address: SITE_URL=https://… when building.
    const site = process.env.SITE_URL?.replace(/\/$/, '');
    return html
      .replaceAll('%WEDDING_TITLE%', () => escape(`The wedding of ${names}`))
      .replaceAll('%WEDDING_LINE%', () => escape(`${weekday}, ${longDate}, ${wedding.venue.name}, ${wedding.city}. ${wedding.tagline}`))
      .replace('</head>', () => (site ? `  <meta property="og:image" content="${escape(site)}/share.jpg" />\n  </head>` : '</head>'));
  },
};

/** Cuts the names out of their typeface while building, so phones never download a font to do it. */
const brassNames: Plugin = {
  name: 'brass-names',
  resolveId: (id) => (id === 'virtual:brass-names' ? '\0brass-names' : undefined),
  load(id) {
    if (id !== '\0brass-names') return;
    const data = readFileSync(new URL('./node_modules/young-serif-woff/files/young-serif-latin-400-normal.woff', import.meta.url));
    const serif = opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
    const cut = (text: string) =>
      serif.getPath(text, 0, 0, 1).commands.map((c) =>
        [c.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter((key) => key in c).map((key) => +Number(c[key]).toFixed(4))]);
    return `export default ${JSON.stringify([cut(wedding.first), cut('&'), cut(wedding.second)])}`;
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
  // p1 to p4 use 5173 to 5176. host: true lets a phone on the same Wi-Fi open it.
  server: { port: 5177, strictPort: true, host: true, watch: { ignored: ['**/data/**', '**/design/**'] } },
  build: { chunkSizeWarningLimit: 900 },
  plugins: [sharePreview, brassNames, sampleContacts, api],
});
