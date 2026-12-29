import { format, longDate } from '../content/time.ts';
import type { Reply } from '../server/reply.ts';
import { fill } from '../content/words.ts';
import { $, $$, always, calm, draft, el, info, kept, now } from './dom.ts';
import { grow, SETTLE, unpack } from './motion.ts';

type Saved = Omit<Reply, 'language'> & { revision: number; savedAt: number };
interface Mine { key: string; revision: number; /** What was last sent under this revision. */ sent?: string; saved?: boolean }

const form = $<HTMLFormElement>('#reply-form'), receipt = $('#receipt'), failed = $('#failed'), status = $('#reply-status'), send = $<HTMLButtonElement>('#send'), more = $('#if-yes'), keep = $('#keep'), by = $('#reply-by');
const party = $<HTMLInputElement>('#party'), stepper = $$<HTMLButtonElement>('[data-step]');
const address = () => `/api/weddings/${info.slug}/reply`;

/** One key for each guest's browser. With it the server knows a second try from a second guest, and lets only this guest change the reply. */
let mine: Mine = (() => {
  try { const old = JSON.parse(kept.get('reply') ?? ''); if (/^[0-9a-f]{32}$/.test(old.key) && Number.isSafeInteger(old.revision)) return old; } catch { /* The first visit. */ }
  return { key: [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join(''), revision: 0 };
})();
const remember = (change: Partial<Mine>) => { mine = { ...mine, ...change }; kept.set('reply', JSON.stringify(mine)); };

let saved: Saved | undefined, busy = false, trouble: 'failNetwork' | 'failServer' | 'failMany' | undefined;
const wrongs = new Map<string, string>();

function answers() {
  const data = new FormData(form), attending = data.get('attending');
  return { name: String(data.get('name')).trim(), attending: attending === null ? undefined : attending === 'yes', party: Number(data.get('party')), events: data.getAll('events').map(String), message: String(data.get('message')).trim() };
}
function put(to: { name?: string; attending?: boolean; party?: number; events?: string[]; message?: string }) {
  $<HTMLInputElement>('#guest-name').value = to.name ?? '';
  for (const radio of $$<HTMLInputElement>('[name=attending]', form)) radio.checked = to.attending !== undefined && radio.value === (to.attending ? 'yes' : 'no');
  party.value = String(to.party || 1);
  // Most guests come to everything, so that is where a new reply starts.
  for (const box of $$<HTMLInputElement>('[name=events]', form)) box.checked = to.events?.length ? to.events.includes(box.value) : true;
  $<HTMLTextAreaElement>('#message').value = to.message ?? '';
  more.hidden = to.attending !== true;
  steps();
}
const steps = () => { const n = Number(party.value) || 0; stepper[0].disabled = n <= 1; stepper[1].disabled = n >= info.maxParty; };

/* What is wrong, beside the field it is about. */
function showWrongs(fields: string[]) {
  const w = info.words, said: Record<string, string> = { name: w.wrongName, attending: w.wrongAttending, party: fill(w.wrongParty, { n: info.maxParty }), events: w.wrongEvents };
  wrongs.clear();
  for (const field of fields) if (said[field]) wrongs.set(field, said[field]);
  for (const field of Object.keys(said)) {
    const line = $(`#${field}-wrong`);
    line.textContent = wrongs.get(field) ?? ''; line.hidden = !wrongs.has(field);
    for (const input of $$(`[name=${field}]`, form)) if (wrongs.has(field)) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
}
function check() {
  const { name, attending, party: people, events } = answers(), fields: string[] = [];
  if (!/\p{L}/u.test(name)) fields.push('name');
  if (attending === undefined) fields.push('attending');
  if (attending) { if (!Number.isInteger(people) || people < 1 || people > info.maxParty) fields.push('party'); if (!events.length) fields.push('events'); }
  return fields;
}
function goToWrong(fields: string[]) {
  showWrongs(fields);
  const first = form.querySelector<HTMLElement>(`[name=${fields[0]}]`);
  if (!first) return;
  first.focus({ preventScroll: true });
  first.closest('.field')!.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' });
}

function label() { $('span', send).textContent = busy ? info.words.sending : trouble ? info.words.again : info.words.send; send.setAttribute('aria-disabled', String(busy)); }
const sayTrouble = () => { if (trouble) failed.replaceChildren(el('p', {}, info.words[trouble])); else failed.replaceChildren(); };

/** What the server has, and not what the page hopes it has. */
function writeReceipt(reply: Saved) {
  const w = info.words, first = reply.name.split(' ')[0].length > 2 ? reply.name.split(' ')[0] : reply.name;
  const stamps = reply.events.filter((id) => info.events[id]).map((id) => el('li', {}, el('div', { class: 'stamp', 'aria-hidden': 'true' }, ...$$<HTMLImageElement>(`#event-${id} .stamp img`).map((image) => el('img', { src: image.getAttribute('src')!, alt: '', width: '92', height: '92', loading: 'eager', class: image.className }))), info.events[id]));
  const change = el('button', { type: 'button', class: 'link' }, w.change);
  change.addEventListener('click', () => { put(reply); $('#keep').hidden = false; trouble = undefined; sayTrouble(); showWrongs([]); label(); void swap(form).then(() => form.focus({ preventScroll: true })); });
  receipt.replaceChildren(
    el('h3', {}, fill(reply.attending ? w.savedYes : w.savedNo, { name: first })),
    el('p', {}, reply.attending ? (reply.party === 1 ? w.savedOneLine : fill(w.savedYesLine, { n: reply.party })) : w.savedNoLine),
    ...(stamps.length ? [el('ul', { 'aria-label': w.yourEvents }, ...stamps)] : []),
    ...(reply.message ? [el('blockquote', { 'aria-label': w.yourMessage }, reply.message)] : []),
    ...(info.demo ? [] : [el('p', {}, el('small', {}, fill(w.savedAt, { time: format(reply.savedAt, Intl.DateTimeFormat().resolvedOptions().timeZone, info.lang, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) })))]),
    ...(now() > info.closes ? [] : [el('p', {}, change)]),
  );
}

/**
 * Changes the form for the receipt, or back. The two have very different heights, so the card's lower edge is held still on the screen
 * and only its upper edge travels: a sheet of the same paper folds away above it. Nothing else on the page moves.
 */
async function swap(to: HTMLElement) {
  const from = to === form ? receipt : form, card = $('#reply'), head = [$('h2', card), by];
  const change = () => { from.hidden = true; to.hidden = false; head.forEach((each) => { each.hidden = to === receipt; }); };
  if (from.hidden) return change();
  if (calm()) { change(); card.scrollIntoView({ block: 'start', behavior: 'instant' }); return; }
  if (to === receipt) await Promise.race([unpack($$<HTMLImageElement>('img', receipt)), new Promise((done) => setTimeout(done, 400))]);
  await Promise.all([from, ...head].map((each) => each.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished));
  const before = card.getBoundingClientRect();
  change();
  const after = card.getBoundingClientRect(), less = before.height - after.height;
  [from, ...head].forEach((each) => each.getAnimations().forEach((animation) => animation.cancel()));
  if (less > 0) {
    window.scrollBy({ top: after.bottom - before.bottom, behavior: 'instant' });
    // If that leaves the top of the receipt off the screen, the page glides down to it.
    const bottom = Math.max(after.height + 20, Math.min(before.bottom, innerHeight - 20));
    if (Math.abs(bottom - before.bottom) > 4) window.scrollBy({ top: before.bottom - bottom, behavior: 'smooth' });
    const sheet = el('i', { class: 'curtain', style: `height:${Math.min(less, innerHeight) + 22}px`, 'aria-hidden': 'true' });
    card.append(sheet);
    sheet.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 520, easing: SETTLE, fill: 'forwards' }).finished.then(() => sheet.remove(), () => sheet.remove());
  } else window.scrollTo({ top: scrollY + after.top - 16, behavior: 'smooth' });
  to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 80, easing: 'ease-out', fill: 'backwards' });
  if (to === receipt) $$('.stamp', receipt).forEach((stamp, i) => [...stamp.children].forEach((plate, k) => plate.animate([
    { opacity: 0, transform: k ? 'translate3d(12px,-9px,0)' : 'translate3d(-10px,8px,0)' }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 220 + i * 90 + k * 110, easing: SETTLE, fill: 'backwards' })));
}

/** The form gives way to the receipt. */
async function finish(reply: Saved) {
  saved = reply;
  draft.set('form', null);
  writeReceipt(reply);
  status.textContent = receipt.querySelector('h3')!.textContent;
  await swap(receipt);
  receipt.focus({ preventScroll: true });
}

async function submit() {
  if (busy) return;
  const fields = check();
  if (fields.length) return goToWrong(fields);
  showWrongs([]);
  const said = answers(), body = { ...said, party: said.attending ? said.party : 0, events: said.attending ? said.events : [], language: info.lang }, sent = JSON.stringify(body);
  if (info.demo) { busy = true; await finish({ ...said, attending: said.attending === true, party: body.party, events: body.events, revision: 1, savedAt: Date.now() }); busy = false; return; }
  // The same words sent again are the same reply. Only changed words are a new one.
  if (sent !== mine.sent || !mine.revision) remember({ revision: mine.revision + 1, sent });
  busy = true; trouble = undefined; void grow(failed, sayTrouble); label(); status.textContent = info.words.sending;
  let refused: string[] | undefined;
  try {
    const answer = await fetch(address(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, key: mine.key, revision: mine.revision }), signal: AbortSignal.timeout(12_000) });
    const back = await answer.json().catch(() => ({}));
    if (answer.ok && back.reply) {
      remember({ saved: true, revision: Math.max(mine.revision, back.reply.revision) });
      await finish(back.reply);
    } else if (answer.status === 422 && back.fields?.length) refused = back.fields;
    else if (answer.status === 403 && back.error === 'closed') { closeReplies(); }
    else trouble = answer.status === 429 ? 'failMany' : 'failServer';
  } catch { trouble = 'failNetwork'; }
  busy = false; label();
  if (trouble) { status.textContent = ''; await grow(failed, sayTrouble); }
  if (refused) goToWrong(refused);
}

function closeReplies() {
  form.hidden = true;
  $('h2', $('#reply')).textContent = saved ? info.words.replyTitle : info.words.closedTitle;
  by.textContent = fill(info.words.closedLine, { date: longDate(info.closes, info.zone, info.lang) });
}

export function setUpReply() {
  const closed = now() > info.closes;
  let old: ReturnType<typeof answers> | undefined;
  try { old = JSON.parse(draft.get('form') ?? ''); } catch { /* Nothing was begun. */ }
  put(old ?? {});
  always(() => { label(); sayTrouble(); showWrongs([...wrongs.keys()]); if (saved) writeReceipt(saved); if (now() > info.closes) closeReplies(); });

  form.addEventListener('submit', (event) => { event.preventDefault(); void submit(); });
  form.addEventListener('input', (event) => {
    const { name } = event.target as HTMLInputElement;
    if (wrongs.has(name) && !check().includes(name)) showWrongs([...wrongs.keys()].filter((each) => each !== name));
    if (name === 'party') { party.value = party.value.replace(/\D/g, ''); steps(); }
    draft.set('form', JSON.stringify(answers()));
  });
  form.addEventListener('change', (event) => { if ((event.target as HTMLInputElement).name === 'attending') { const yes = answers().attending === true; if (more.hidden === yes) void grow(more, () => { more.hidden = answers().attending !== true; }); } });
  for (const button of stepper) button.addEventListener('click', () => { party.value = String(Math.max(1, Math.min(info.maxParty, (Number(party.value) || 1) + Number(button.dataset.step)))); party.dispatchEvent(new Event('input', { bubbles: true })); });
  keep.addEventListener('click', () => { draft.set('form', null); void swap(receipt); });

  // Someone who has replied sees what the server holds for them. The server is asked only once the guest comes near.
  if (!mine.saved || info.demo) return;
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    const back = await fetch(address(), { headers: { 'x-reply-key': mine.key }, signal: AbortSignal.timeout(8000) }).then((answer) => answer.json(), () => undefined);
    if (!back?.reply || old) { if (back?.reply) { saved = back.reply; writeReceipt(saved!); keep.hidden = false; } return; }
    saved = back.reply as Saved;
    put(saved); writeReceipt(saved);
    form.hidden = true; receipt.hidden = false; $('h2', $('#reply')).hidden = !closed; by.hidden = !closed;
  }, { rootMargin: '900px 0px' });
  near.observe($('#reply'));
}
