import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { published } from '../content/index.ts';
import { problems, warnings } from '../content/validate.ts';
import { createApp } from '../server/app.ts';
import { serve } from '../server/http.ts';
import { storage } from '../server/storage.ts';
import { themes } from '../themes/index.ts';
import { calendars, fillIn, guestPages, hostPage } from './pages.ts';
import { sharePicture } from './share.ts';

const folder = fileURLToPath(new URL('..', import.meta.url));

/** The address in link previews. Set SITE_URL for your own domain; on Vercel the project's address is known. */
const site = () => {
  const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env;
  return SITE_URL ? new URL(SITE_URL).origin : vercel ? `https://${vercel}` : '';
};
/** DEMO=1 makes the pages for a site without a backend: the form says that nothing is sent, and there is no page for the hosts. */
const demo = () => process.env.DEMO === '1';
/** Stops with a list in words when a record is not complete. */
function checked(drafts: boolean) {
  const weddings = published(drafts), slugs = weddings.map(({ slug }) => slug);
  const wrong = weddings.flatMap((wedding) => problems(wedding, Object.keys(themes), (file) => existsSync(`${folder}public/photos/${file}`)));
  for (const slug of new Set(slugs.filter((each, i) => slugs.indexOf(each) !== i))) wrong.push(`Two weddings have the slug "${slug}"`);
  if (wrong.length) throw new Error(`The wedding records are not ready:\n  ${wrong.join('\n  ')}`);
  return weddings;
}

/** Turns the records into pages, both while working (npm run dev) and in the build. */
export function pages(): Plugin {
  return {
    name: 'wedding-pages',
    configureServer(server) {
      const drafts = published(true);
      const app = createApp({ weddings: drafts, db: storage });
      server.middlewares.use((request, response, next) => {
        const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
        const send = (type: string, body: string | Buffer) => { response.setHeader('content-type', type); response.setHeader('cache-control', 'no-store'); response.end(body); };
        (async () => {
          if (path.startsWith('/api/')) return serve(app, request, response, false);
          const [slug] = path.split('/').filter(Boolean);
          const wedding = path === '/' ? drafts[0] : drafts.find((each) => each.slug === slug);
          if (!wedding) return next();
          if (path === `/${slug}`) { response.writeHead(308, { location: `/${slug}/` }); return void response.end(); }
          const guest = guestPages(wedding, site(), demo()).find((each) => each.path === path) ?? (path === '/' ? guestPages(wedding, site(), demo())[0] : undefined);
          const page = guest ?? (path === `/${slug}/host/` ? hostPage(wedding) : undefined);
          if (page) return send('text/html; charset=utf-8', await server.transformIndexHtml(request.url!, fillIn(readFileSync(`${folder}${guest ? 'index' : 'host'}.html`, 'utf8'), page)));
          const calendar = calendars(wedding).find((each) => each.path === path);
          if (calendar) return send('text/calendar; charset=utf-8', calendar.text);
          if (path === `/${slug}/share.jpg`) return send('image/jpeg', await sharePicture(wedding));
          next();
        })().catch(next);
      });
    },
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const weddings = checked(false), source = (name: string) => { const file = bundle[name]; if (file?.type !== 'asset') throw new Error(`${name} is missing`); return String(file.source); };
        const guest = source('index.html'), host = demo() ? '' : source('host.html');
        delete bundle['index.html']; delete bundle['host.html'];
        const emit = (fileName: string, text: string | Uint8Array) => this.emitFile({ type: 'asset', fileName: fileName.replace(/^\//, ''), source: text });
        const fonts = (lang: string) => Object.keys(bundle).filter((name) => (lang === 'hi' ? /gotu-devanagari-400|hindi-devanagari-400/ : /kalnia-latin-wght|alegreya-sans-latin-400/).test(name) && name.endsWith('.woff2'));
        for (const warning of weddings.flatMap(warnings)) this.warn(warning);
        if (!site()) this.warn('SITE_URL is not set, so WhatsApp and others cannot show the picture in link previews.');
        await Promise.all(weddings.map(async (wedding, i) => {
          for (const page of guestPages(wedding, site(), demo())) {
            const early = [...fonts(page.lang).map((name) => `<link rel="preload" href="/${name}" as="font" type="font/woff2" crossorigin>`), ...themes[wedding.theme].first.map((src) => `<link rel="preload" href="${src}" as="image" type="image/webp">`)].join('');
            const html = fillIn(guest, page, early);
            emit(`${page.path}index.html`, html);
            if (!i && page.lang === wedding.languages[0]) emit('index.html', html);
          }
          if (host) emit(`${wedding.slug}/host/index.html`, fillIn(host, hostPage(wedding)));
          for (const { path, text } of calendars(wedding)) emit(path, text);
          emit(`${wedding.slug}/share.jpg`, await sharePicture(wedding));
        }));
        emit('404.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg"><title>Page not found</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#0a1233;color:#f5f2ee;font:1.1rem/1.6 system-ui,sans-serif;padding:24px"><h1 style="margin:0">There is no invitation here</h1><p>Please check the link you were sent.</p></body></html>`);
        emit('robots.txt', 'User-agent: *\nDisallow: /api/\n');
      },
    },
  };
}
