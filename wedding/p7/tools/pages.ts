import { calendarFile } from '../content/calendar.ts';
import { inOrder, longDate, primaryOf, say, timesOf } from '../content/time.ts';
import type { Lang, Wedding } from '../content/types.ts';
import { WORDS } from '../content/words.ts';
import { themes } from '../themes/index.ts';

const h = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Runs before the first paint: with scripts on, a guest who has been here goes straight to the details. */
export const FIRST = `(function(r){r.classList.add('js');try{if(location.hash.length>1||localStorage.getItem('press:'+r.dataset.slug+':opened'))r.classList.add('opened')}catch(e){if(location.hash.length>1)r.classList.add('opened')}})(document.documentElement)`;

export const home = (wedding: Wedding, lang: Lang) => `/${wedding.slug}/${lang === wedding.languages[0] ? '' : `${lang}/`}`;

export interface Page { path: string; lang: Lang; head: string; body: string; root: string }

/** The pages of one wedding, one for each language. `site` is the address it will be at, for the picture in link previews. */
export function guestPages(wedding: Wedding, site: string, demo = false): Page[] {
  const theme = themes[wedding.theme];
  return wedding.languages.map((lang) => {
    const names = wedding.couple.map((person) => say(person.name, lang)).join(` ${WORDS[lang].weds} `);
    const line = `${longDate(timesOf(primaryOf(wedding), wedding).start, wedding.timezone, lang)}, ${say(wedding.city, lang)}`;
    const path = home(wedding, lang);
    return {
      path, lang, root: ` data-slug="${wedding.slug}"`,
      head: `<title>${h(names)}</title>
    <meta name="description" content="${h(`${WORDS[lang].invite}. ${line}`)}">
    <meta name="robots" content="noindex">
    <meta name="theme-color" content="${theme.colour}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${h(names)}">
    <meta property="og:description" content="${h(line)}">
    <meta property="og:url" content="${site}${path}">
    <meta property="og:image" content="${site}/${wedding.slug}/share.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${h(`${names}, ${line}`)}">
    <meta name="twitter:card" content="summary_large_image">
    ${wedding.languages.map((each) => `<link rel="alternate" hreflang="${each}" href="${site}${home(wedding, each)}">`).join('')}
    <script>${FIRST}</script>`,
      body: theme.body(wedding, { lang, demo, here: path, others: wedding.languages.filter((each) => each !== lang).map((each) => ({ lang: each, href: home(wedding, each) })) }),
    };
  });
}

/** Where the hosts read the replies. */
export const hostPage = (wedding: Wedding): Page => {
  const names = wedding.couple.map((person) => say(person.name, wedding.languages[0])).join(' and ');
  const data = { slug: wedding.slug, zone: wedding.timezone, home: `/${wedding.slug}/`, events: inOrder(wedding).map((event) => ({ id: event.id, title: say(event.title, wedding.languages[0]) })) };
  return { path: `/${wedding.slug}/host/`, lang: 'en', root: '', head: `<title>Replies for ${h(names)}</title>`, body: `<main id="host"><h1>Replies for ${h(names)}</h1><div id="view"><noscript>This page needs JavaScript.</noscript></div></main><script type="application/json" id="wedding">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` };
};

export const calendars = (wedding: Wedding) => wedding.languages.flatMap((lang) => [
  { path: `${home(wedding, lang)}all.ics`, text: calendarFile(wedding, inOrder(wedding), lang) },
  ...wedding.events.map((event) => ({ path: `${home(wedding, lang)}${event.id}.ics`, text: calendarFile(wedding, [event], lang) })),
]);

export const fillIn = (template: string, page: Page, extra = '') => template
  .replace('<html lang="<!--lang-->"', `<html lang="${page.lang}"${page.root}`).replace('<!--head-->', () => page.head + extra).replace('<!--body-->', () => page.body);
