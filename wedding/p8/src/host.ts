import { format } from '../content/time.ts';
import { $, el } from './dom.ts';

interface Row { id: string; name: string; attending: boolean; party: number; events: string[]; message: string; savedAt: number; createdAt: number; sameName: boolean }
interface List { totals: { yes: number; no: number; people: number; events: Record<string, number> }; replies: Row[] }
const wedding: { slug: string; zone: string; home: string; events: { id: string; title: string }[] } = JSON.parse($('#wedding').textContent!);
const view = $('#view'), api = `/api/host/${wedding.slug}`;
const when = (at: number) => format(at, wedding.zone, 'en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const ask = (path: string, more: RequestInit = {}) => fetch(`${api}/${path}`, { ...more, signal: AbortSignal.timeout(12_000) });

function enter(trouble = '') {
  const field = el('input', { type: 'password', id: 'passcode', name: 'passcode', autocomplete: 'current-password', required: '', autocapitalize: 'off', spellcheck: 'false' }), button = el('button', { class: 'press' }, 'Show the replies');
  const line = el('p', { class: 'trouble', role: 'alert' }, trouble), form = el('form', { class: 'enter' }, el('label', { for: 'passcode' }, 'Host passcode'), field, line, button);
  line.hidden = !trouble;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    const answer = await ask('session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passcode: field.value }) }).catch(() => undefined);
    button.disabled = false;
    if (answer?.ok) return load();
    line.textContent = !answer ? 'The server cannot be reached. Check the connection and try again.' : answer.status === 401 ? 'That passcode is not right.' : answer.status === 429 ? 'Too many tries. Wait fifteen minutes and try again.'
      : answer.status === 409 ? `No passcode has been set for this wedding yet. On the computer that runs the site, run: npm run passcode -- ${wedding.slug}` : 'The replies cannot be opened now, because the storage does not answer. They are not lost. Try again in a minute.';
    line.hidden = false; field.select();
  });
  view.replaceChildren(form); field.focus();
}

async function remove(row: Row) {
  const dialog = el('dialog', {}, el('h2', {}, `Delete the reply from ${row.name}?`), el('p', {}, 'It is removed for good. The guest can send a new one.')), yes = el('button', { class: 'press', type: 'button' }, 'Delete the reply'), no = el('button', { class: 'link', type: 'button', autofocus: '' }, 'Keep it');
  const trouble = el('p', { class: 'trouble', role: 'alert', hidden: '' });
  dialog.append(trouble, el('p', { class: 'bar' }, yes, no));
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  no.addEventListener('click', () => dialog.close());
  yes.addEventListener('click', async () => { 
    yes.disabled = true;
    const answer = await ask(`replies/${row.id}`, { method: 'DELETE' }).catch(() => undefined);
    // Already gone is as good as deleted, and a finished session leads back to the passcode.
    if (answer?.ok || answer?.status === 404 || answer?.status === 401) { dialog.close(); return load(); }
    yes.disabled = false;
    trouble.textContent = 'It was not deleted, because the server did not answer. Try again.'; trouble.hidden = false;
  });
  dialog.showModal();
}

function show({ totals, replies }: List) {
  const titles = Object.fromEntries(wedding.events.map(({ id, title }) => [id, title])), search = el('input', { type: 'search', 'aria-label': 'Find a name', placeholder: 'Find a name' }), body = el('tbody');
  const rows = replies.map((row) => {
    const gone = el('button', { type: 'button', class: 'link', 'aria-label': `Delete the reply from ${row.name}` }, 'Delete');
    gone.addEventListener('click', () => void remove(row));
    const name = el('td', { class: 'name' }, row.name);
    if (row.sameName) name.append(el('small', {}, 'Another reply has this name too'));
    return { row, line: el('tr', row.attending ? {} : { class: 'no' }, name, el('td', { 'data-label': 'Coming' }, row.attending ? String(row.party) : 'No'), el('td', { 'data-label': 'Events' }, row.attending ? (row.events.length === wedding.events.length ? 'All' : row.events.map((id) => titles[id] ?? id).join(', ')) : ''),
      el('td', { class: 'message' }, row.message), el('td', { class: 'when' }, when(row.savedAt)), el('td', {}, gone)) };
  });
  body.append(...rows.map(({ line }) => line));
  search.addEventListener('input', () => { const text = search.value.trim().toLocaleLowerCase(); for (const { row, line } of rows) line.hidden = !row.name.toLocaleLowerCase().includes(text); });
  const out = el('button', { type: 'button', class: 'link' }, 'Sign out'), again = el('button', { type: 'button', class: 'link' }, 'Refresh');
  out.addEventListener('click', async () => { await ask('session', { method: 'DELETE' }).catch(() => undefined); enter(); });
  again.addEventListener('click', () => void load());
  view.replaceChildren(
    el('p', { class: 'totals', role: 'status' }, el('strong', {}, String(totals.people)), ` ${totals.people === 1 ? 'person is' : 'people are'} coming, in ${totals.yes} ${totals.yes === 1 ? 'reply' : 'replies'}. ${totals.no} said no.`),
    el('ul', { class: 'each' }, ...wedding.events.map(({ id, title }) => el('li', {}, `${title} `, el('b', {}, String(totals.events[id] ?? 0))))),
    el('div', { class: 'bar' }, ...(replies.length ? [search, el('a', { class: 'press', href: `${api}/replies.csv`, download: '' }, 'Download as a spreadsheet')] : []), again, out),
    replies.length ? el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, ...['Name', 'People', 'Events', 'Message', 'Last changed', ''].map((head) => el('th', { scope: 'col' }, head)))), body))
      : el('p', {}, 'No replies yet. They appear here as soon as a guest sends one. ', el('a', { href: wedding.home, class: 'link' }, 'See the invitation')),
  );
}

async function load() {
  const answer = await ask('replies').catch(() => undefined);
  if (answer?.ok) return show(await answer.json());
  enter(!answer ? 'The server cannot be reached. Check the connection and try again.' : answer.status === 401 ? '' : 'The replies cannot be opened now, because the storage does not answer. They are not lost. Try again in a minute.');
}
void load();
