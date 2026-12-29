const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)'), points = matchMedia('(hover: hover) and (pointer: fine)');

/* Reactions. style.css draws them; this adds what it can't know: whether something is still opening, worked or failed. */
const show = (button, state) => {
  const turn = button.turn = (button.turn ?? 0) + 1;
  if (state) button.dataset.state = state; else delete button.dataset.state;
  button.toggleAttribute('aria-busy', false); if (state === 'busy') button.setAttribute('aria-busy', 'true');
  if (state !== 'done' && state !== 'failed') return;
  // The result stays for 2.5 seconds that the visitor is really here: opening an app or a tab takes them away first.
  const rest = () => { if (button.turn !== turn) return; if (document.hidden || !document.hasFocus()) return setTimeout(rest, 300); setTimeout(() => { if (button.turn === turn) show(button); }, 2500); };
  rest();
};
// Has the visitor left for another tab or app? The page can't see more than that.
const left = (ms) => new Promise((done) => {
  const end = (gone) => { clearTimeout(timer); removeEventListener('blur', yes); document.removeEventListener('visibilitychange', yes); done(gone); }, yes = () => end(true), timer = setTimeout(end, ms, false);
  addEventListener('blur', yes); document.addEventListener('visibilitychange', yes);
});
// Browsers show a press late on touch screens and not at all for Enter on a link, so it is set here, the moment it happens. Scrolling ends it.
const reacts = '.button, .link, .plain, nav a, dd a, .foot a, .picture';
const press = (e) => e.target.closest?.(reacts)?.classList.add('pressed'), release = () => $$('.pressed').forEach((e) => e.classList.remove('pressed'));
document.documentElement.classList.add('presses');
addEventListener('pointerdown', (e) => { if (e.button === 0) press(e); });
addEventListener('keydown', (e) => { if (!e.repeat && (e.key === 'Enter' || (e.key === ' ' && e.target.matches?.('button')))) press(e); });
for (const type of ['pointerup', 'pointercancel', 'keyup', 'blur']) addEventListener(type, release);

/* The clips. With a mouse, the website under it plays. On a phone, the one nearest the middle of the screen plays. */
const sites = $$('.site[data-clip]'), toggle = $('#clips');
let allowed = !still.matches && !navigator.connection?.saveData, playing;
const stop = () => { const video = playing?.querySelector('video'); playing = undefined; if (!video) return; video.classList.remove('on'); setTimeout(() => { if (!video.classList.contains('on')) video.pause(); }, 200); };
const play = (site) => {
  if (site === playing) return;
  stop();
  if (!site || !allowed) return;
  playing = site;
  let video = site.querySelector('video');
  if (!video) {
    video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: site.dataset.clip });
    video.addEventListener('playing', () => { if (playing === site) video.classList.add('on'); });
    site.querySelector('.picture').append(video);
  } else if (video.readyState) video.currentTime = 0;
  // Says how it went: true when it plays, false when it can't, nothing when the visitor moved on first.
  return video.play().then(() => { if (playing !== site) return; video.classList.add('on'); return true; }, (e) => (e.name === 'AbortError' ? undefined : false));
};
for (const site of sites) {
  site.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(site); });
  site.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') play(); });
  site.addEventListener('focusin', () => { if (points.matches) play(site); });
  site.addEventListener('focusout', () => { if (points.matches) play(); });
}
const seen = new Set();
const nearest = () => {
  if (points.matches) return;
  const middle = innerHeight / 2, far = (site) => { const box = site.querySelector('.picture').getBoundingClientRect(); return Math.hypot(box.top + box.height / 2 - middle, (box.left - innerWidth / 4) / 4); };
  return play([...seen].filter((site) => !site.classList.contains('away')).sort((a, b) => far(a) - far(b))[0]);
};
// Starting a film costs a moment, so it waits until the page has come to rest.
let waiting;
const rest = () => { clearTimeout(waiting); waiting = setTimeout(nearest, 140); };
const watch = new IntersectionObserver((entries) => { for (const { target, isIntersecting } of entries) seen[isIntersecting ? 'add' : 'delete'](target); rest(); }, { rootMargin: '-22% 0px' });
sites.forEach((site) => watch.observe(site));
addEventListener('scroll', rest, { passive: true });
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : nearest()));
const label = () => { document.documentElement.toggleAttribute('data-still', !allowed); toggle.textContent = allowed ? 'Stop the clips' : 'Play the clips'; };
toggle.hidden = false; label();
toggle.addEventListener('click', async () => {
  allowed = !allowed; label(); show(toggle);
  if (!allowed) return stop();
  const start = nearest();
  if (!start) return;
  show(toggle, 'busy');
  const worked = await start;
  if (allowed) show(toggle, worked ? 'done' : worked === false ? 'failed' : undefined);
});

/* The fan of glass cards. The words come first: this waits until they are painted, have finished their opening, and the page has nothing else to do.
   It is drawn in a worker, only while it can be seen. Without WebGL, or for people who ask for less motion or less data,
   it is a still picture instead. */
const fan = $('#fan');
let tell;
const picture = () => { tell?.({ go: false }); tell = undefined; fan.innerHTML = '<img src="images/fan.webp" alt="">'; };
const glass = async () => {
  if (still.matches || navigator.connection?.saveData || !window.WebGL2RenderingContext) return picture();
  try {
    // The cards carry the pictures that are already on the page, so nothing is downloaded twice.
    const bitmaps = await Promise.all($$('.site .picture img').map(async (img) => { img.loading = 'eager'; await img.decode(); return createImageBitmap(img, { imageOrientation: 'flipY' }); }));
    const canvas = document.createElement('canvas'), size = () => [fan.clientWidth, fan.clientHeight, devicePixelRatio];
    let seen = false;
    const answer = (word) => { if (!tell) return; if (word !== 'ready') return picture(); requestAnimationFrame(() => canvas.classList.add('on')); };
    if (canvas.transferControlToOffscreen) {
      const worker = new Worker('fan.js', { type: 'module' }); worker.onmessage = ({ data }) => answer(data); worker.onerror = () => answer('none');
      tell = (message, move) => worker.postMessage(message, move);
    } else tell = (await import('./fan.js')).start(answer);
    fan.replaceChildren(canvas);
    const surface = canvas.transferControlToOffscreen?.() ?? canvas;
    tell({ canvas: surface, bitmaps, size: size() }, [surface, ...bitmaps]);
    const run = () => { const stopped = document.documentElement.hasAttribute('data-still'); tell?.({ go: seen && !document.hidden && !stopped, stopped }); };
    new ResizeObserver(() => tell?.({ size: size() })).observe(fan);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(fan);
    new MutationObserver(run).observe(document.documentElement, { attributeFilter: ['data-still'] });
    document.addEventListener('visibilitychange', run);
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && seen) tell?.({ look: [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5] }); }, { passive: true });
  } catch { picture(); }
};
const painted = new Promise((done) => { setTimeout(done, 4000); new PerformanceObserver((list) => { if (list.getEntriesByName('first-contentful-paint').length) done(); }).observe({ type: 'paint', buffered: true }); });
const opened = () => Promise.allSettled($('.hello').getAnimations?.({ subtree: true }).map((motion) => motion.finished) ?? []);
addEventListener('load', async () => { await document.fonts.ready; await painted; await opened(); (window.requestIdleCallback ?? setTimeout)(glass); });
still.addEventListener('change', () => { if (still.matches) picture(); });

/* Scrolling. The page scrolls as it always does; this only reads how far it is and places things to match, so everything runs
   backward too. One animation frame loop, awake only while the page scrolls, and it changes nothing but transform and opacity. */
const root = document.documentElement, hero = $('.hero'), night = $('.night'), shape = $('.sky svg'), pin = $('.pin'), stage = $('.stage'), grid = $('.grid'), cards = $$('.site'), chrome = $('meta[name=theme-color]');
const part = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => v * v * (3 - 2 * v);
let frame = 0, stale = true, at = {}, tone;
const paint = (next) => {
  if (next === tone) return;
  tone = next;
  root.classList.add('switching'); root.dataset.tone = tone; void hero.offsetWidth; root.classList.remove('switching');
  chrome.content = tone === 'dark' ? '#161b2c' : '#f5f7fc';
};
// How many cards fit on the screen at once, where each one stands, and where the holding starts and ends.
const measure = () => {
  pin.classList.add('on');
  cards.forEach((card) => { card.style.gridArea = ''; }); stage.style.removeProperty('--tall');
  const room = pin.offsetHeight - stage.offsetHeight, across = Math.round(grid.clientWidth / cards[0].offsetWidth), wide = 12 / across, span = across === 4 ? 3 : getComputedStyle(cards[0]).getPropertyValue('--tile'), top = grid.getBoundingClientRect().top - stage.getBoundingClientRect().top, gap = 24;
  let tall = Math.max(...cards.map((card) => card.offsetHeight + parseFloat(getComputedStyle(card).top || 0) || card.offsetHeight));
  if (across === 4) { // Side by side: the pictures give up some height, so the words fit under them.
    const words = Math.max(...cards.map((card) => card.offsetHeight - card.firstElementChild.offsetHeight)), step = Math.max(0, Math.min(48, (innerHeight - 700) * .24)), picture = Math.floor(room - top - words - step - 16);
    if (picture < 190) return flat();
    stage.style.setProperty('--tall', `${picture}px`); tall = 0;
  }
  const rows = across === 4 ? 1 : Math.floor((room - 16 + gap) / (tall + gap)), each = [4, 2, 1].find((n) => n % across === 0 && n / across <= rows);
  if (!each) return flat();
  cards.forEach((card, i) => { const late = i - each * 2, row = late < 0 ? Math.floor((i % each) / across) : each / across + Math.floor(late / across); card.style.gridArea = `${row + 1} / ${(i % across) * span + 1} / auto / span ${getComputedStyle(card).getPropertyValue('--tile')}`; });
  const block = (each / across) * (tall + gap) - gap, hold = across === 4 || top + block + 16 <= room ? 0 : Math.round((room - block) / 2 - top);
  stage.style.setProperty('--hold', `${hold}px`);
  at = { each, room, start: pin.getBoundingClientRect().top + scrollY - hold };
};
const flat = () => { pin.classList.remove('on'); stage.style.cssText = ''; cards.forEach((card) => { card.style.gridArea = ''; card.classList.remove('away'); for (const e of card.children) e.style.cssText = ''; }); at = {}; };
const place = () => {
  frame = 0;
  if (stale) { stale = false; measure(); at.leave = hero.offsetHeight; at.lift = innerWidth < 900 ? .1 : .35; }
  const y = Math.max(0, scrollY), gone = part((y / at.leave - .12) / .8);
  // The background goes from dark to light while the first screen leaves. Neither light nor dark text reads well on the greys
  // between 36% and 48%, so it steps over them at the moment the text changes from light to dark.
  const light = gone < .5 ? gone * .72 : .48 + (gone - .5) * 1.04;
  night.style.opacity = 1 - light; paint(gone < .5 ? 'dark' : light < .9 ? 'turn' : 'light');
  // Three layers: the heart behind goes at a quarter of the speed of the page, the words with the page, the glass cards ahead of it.
  shape.style.transform = `translate3d(0, ${-y * .25}px, 0)`;
  fan.style.transform = `translate3d(0, ${-Math.min(y, at.leave * 1.4) * at.lift}px, 0)`;
  // The held section: each card turns to its edge, and the next one turns out of it.
  if (at.each) for (let i = 0; i < Math.min(cards.length, at.each * 2); i++) {
    const card = cards[i], second = i >= at.each, turn = smooth(part(((y - at.start) / at.room - .18 - (i % at.each) * .27 / at.each) / .4)), mine = second ? turn >= .5 : turn < .5;
    if (card.turn === turn) continue;
    card.turn = turn; card.classList.toggle('away', !mine);
    const [picture, about] = card.children, words = second ? part(turn * 2.6 - 1.6) : part(1 - turn * 2.6);
    picture.style.transform = `perspective(1200px) rotateY(${(second ? 180 : 0) - turn * 180}deg)`; picture.style.opacity = mine ? 1 : 0;
    about.style.transform = `translate3d(0, ${(1 - words) * (second ? 16 : -16)}px, 0)`; about.style.opacity = words;
  }
};
const ask = () => { frame ||= requestAnimationFrame(place); };
const again = () => { stale = true; cards.forEach((card) => { card.turn = undefined; }); ask(); };
// With the keyboard, reaching a card that has turned away scrolls to where it faces the visitor.
const face = (e) => { const i = cards.indexOf(e.target.closest('.site')); if (at.each && i >= 0 && cards[i].classList.contains('away')) scrollTo({ top: at.start + (i < at.each ? 0 : at.room) }); };
const scrolling = () => {
  const on = !still.matches, change = on ? addEventListener : removeEventListener;
  root.classList.toggle('moving', on);
  change('scroll', ask, { passive: true }); change('resize', again); grid[on ? 'addEventListener' : 'removeEventListener']('focusin', face);
  if (on) { stale = true; cards.forEach((card) => { card.turn = undefined; }); place(); return; }
  cancelAnimationFrame(frame); frame = 0; tone = undefined; delete root.dataset.tone; flat(); for (const e of [night, shape, fan]) e.style.cssText = '';
};
scrolling(); still.addEventListener('change', scrolling);
document.fonts.ready.then(() => { if (!still.matches) again(); });

/* Contact. The form writes a message and hands it to WhatsApp or the email app; nothing is sent from this page. */
const form = $('#form'), names = $('#names'), wrong = $('#names-wrong'), status = $('#status'), whatsapp = $('#whatsapp'), email = $('#email'), instagram = $('#instagram');
const number = whatsapp?.href.replace(/\D/g, ''), address = email?.href.replace('mailto:', '');
const sample = [/^\d{0,3}0{7,}$/.test(number ?? ''), /@example\./.test(address ?? ''), /your\.name/.test(instagram?.href ?? '')];
form.hidden = !(whatsapp || email);
if (!whatsapp) $('[value=whatsapp]').remove();
if (!email) $('[value=email]').remove();
$('#sample').hidden = !sample.some(Boolean);

for (const link of $$('[data-like]')) link.addEventListener('click', () => { $('#like').value = link.dataset.like; if (points.matches) setTimeout(() => names.focus({ preventScroll: true }), still.matches ? 0 : 700); });
const check = () => { const empty = !names.value.trim(); wrong.hidden = !empty; names.toggleAttribute('aria-invalid', empty); return !empty; };
names.addEventListener('input', () => { if (!wrong.hidden) check(); });
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const way = event.submitter?.value ?? (whatsapp ? 'whatsapp' : 'email'), button = $(`[value=${way}]`), of = (id) => $(id).value.trim();
  if (button.dataset.state === 'busy') return;
  status.textContent = '';
  if (!check()) { show(button, 'failed'); return names.focus(); }
  if (sample[way === 'whatsapp' ? 0 : 1]) { show(button, 'failed'); status.textContent = `The ${way === 'whatsapp' ? 'WhatsApp number' : 'email address'} on this page is still a sample, so there is nobody to write to yet.`; return; }
  const like = of('#like'), text = [`Hello, we are ${of('#names')}.`, of('#date') && `Our wedding date: ${of('#date')}`, like === 'Something new' ? 'We would like something new.' : like !== 'Not sure yet' && `We like: ${like}`, of('#message')].filter(Boolean).join('\n');
  let worked;
  show(button, 'busy');
  if (way === 'whatsapp') {
    const tab = open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, '_blank'); if (tab) tab.opener = null;
    status.textContent = 'WhatsApp is opening in a new tab. Press send there.';
    worked = (await left(1500)) || Boolean(tab); // Some phones go straight to the app and report no tab.
  } else {
    location.href = `mailto:${address}?subject=${encodeURIComponent('A wedding website')}&body=${encodeURIComponent(text)}`;
    status.textContent = 'Your email app is opening. Press send there.';
    worked = await left(8000);
  }
  show(button, worked ? 'done' : 'failed');
  if (!worked) status.textContent = way === 'whatsapp' ? "WhatsApp didn't open. Allow new tabs for this page, then press the button again." : `Your email app didn't open. You can write to ${address} yourself.`;
});
