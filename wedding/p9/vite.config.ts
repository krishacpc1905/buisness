import { defineConfig, type Connect, type Plugin } from 'vite';
import { createApi } from './server/api.mjs';
import { longDate, names, samples, wedding, weekday } from './src/wedding.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Chat apps read the share preview without running scripts, so it is written into the HTML. */
const sharePreview: Plugin = {
  name: 'wedding-details',
  transformIndexHtml: (html) => {
    // Chat apps need the picture's full address: SITE_URL=https://… when building.
    const site = process.env.SITE_URL?.replace(/\/$/, '');
    return html
      .replaceAll('%WEDDING_TITLE%', () => escape(`${names}: the ${wedding.family} family invites you`))
      .replaceAll('%WEDDING_LINE%', () => escape(`${weekday}, ${longDate}, in ${wedding.venue.area}. Come for darshan first, then for the wedding.`))
      .replace('</head>', () => (site ? `  <meta property="og:image" content="${escape(site)}/share.jpg" />\n  </head>` : '</head>'));
  },
};

/** Sample details must not reach the guests. */
const sampleDetails: Plugin = {
  name: 'sample-details',
  apply: 'build',
  buildEnd() {
    if (samples.length) this.warn(`src/wedding.ts still has samples: ${samples.join(', ')}. Replace them before sharing the invitation.`);
  },
};

const api: Plugin = {
  name: 'wedding-api',
  configureServer: (server) => void server.middlewares.use(createApi() as Connect.NextHandleFunction),
  configurePreviewServer: (server) => void server.middlewares.use(createApi() as Connect.NextHandleFunction),
};

export default defineConfig({
  // p1 to p8 and the home page use other ports. host: true lets a phone on the same Wi-Fi open it.
  server: { port: 5182, strictPort: true, host: true, watch: { ignored: ['**/data/**'] } },
  build: { chunkSizeWarningLimit: 900 },
  plugins: [sharePreview, sampleDetails, api],
});
