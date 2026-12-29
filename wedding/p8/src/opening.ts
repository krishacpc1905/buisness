import { $, $$, calm, el, kept, root } from './dom.ts';
import { atMost, painted, SETTLE, TRAVEL, unpack } from './motion.ts';

const cover = $('#cover'), page = $('#page'), dock = $('#dock'), button = $('#open'), start = $('.start'), straight = $('#straight'), skip = $('#skip'), title = $('h1');
const disc = $('.disc'), umbra = $('.umbra', disc), halves = [$('.half.left'), $('.half.right')], rims = [$('.rim.left'), $('.rim.right')], moon = $('.hero .moon');
let running: Animation[] = [], ready: Promise<unknown> | undefined, rehearsed = false, busy = false, pressed: Animation | undefined;

const closed = (is: boolean) => { page.inert = is; dock.inert = is; };
const waiting = () => !busy && !root.classList.contains('opened');
function drop() { running.forEach((animation) => animation.cancel()); running = []; }
function finish(focus: boolean) {
  root.classList.add('opened'); root.classList.remove('opening');
  busy = false;
  closed(false);
  drop(); pressed?.cancel();
  skip.hidden = true; start.hidden = false;
  kept.set('opened', '1');
  if (focus) title.focus({ preventScroll: true });
}

/** Each half, and the crescent above it, goes the same way: just off its own side of the screen. */
const aside = (i: number) => `translate3d(${((i % 2 ? 1.04 : -1.04) * halves[0]!.offsetWidth).toFixed(1)}px, 0, 0)`;
/** From the middle of the cover to where the moon stands above the names. */
function rise() {
  const from = disc.getBoundingClientRect(), to = $('img', moon).getBoundingClientRect();
  return `translate3d(${(to.left + to.width / 2 - from.left - from.width / 2).toFixed(1)}px, ${(to.top + to.height / 2 - from.top - from.height / 2).toFixed(1)}px, 0) scale(${(to.width / from.width).toFixed(4)})`;
}
/**
 * The shadow leaves the moon, the ring around it parts into two crescents that take the dark away with them,
 * the moon climbs to its place among the stars, and the names come up last: a little under three seconds.
 * All of it is made while the cover is still closed, and waits. The tap then only has to let it go.
 */
function prepare() {
  if (running.length) return;
  const move = (target: Element, frames: Keyframe[], delay: number, duration: number, easing = SETTLE) => { const animation = target.animate(frames, { delay, duration, easing, fill: 'both' }); animation.pause(); running.push(animation); };
  const all = 2900;
  move(start, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0, 14px, 0)' }], 0, 300, 'ease-in');
  move(umbra, [{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(112%, 0, 0)' }], 60, 1250, 'cubic-bezier(.5, 0, .35, 1)');
  [...halves, ...rims].forEach((part, i) => move(part, [{ transform: 'translate3d(0, 0, 0)' }, { transform: aside(i) }], 620, 1250, TRAVEL));
  move(disc, [{ transform: 'translate3d(0, 0, 0) scale(1)' }, { transform: rise() }], 900, 1250, 'cubic-bezier(.62, 0, .16, 1)');
  // While it waits, everything beneath stands in full under the closed cover, because a browser does not send what is transparent
  // to the graphics chip until it shows. The first moment of the movement hides it, and by then it is ready to be shown again.
  const later = (target: Element, first: Keyframe, delay: number, duration: number, easing = SETTLE) => {
    const until = delay + duration, there = { opacity: 1, transform: 'none' };
    move(target, [{ ...there, offset: 0 }, { ...there, ...first, offset: 1 / until }, { ...there, ...first, offset: delay / until, easing }, { ...there, offset: 1 }], 0, until, 'linear');
  };
  // The sky comes nearer as it opens: far stars a little, near stars more.
  later($('.milky'), { transform: 'scale(1.12)' }, 620, 2000);
  later($('.far'), { transform: 'scale(1.2)' }, 620, 2050);
  later($('.near'), { transform: 'scale(1.5)' }, 620, 2150);
  later(moon, { opacity: 0 }, 2120, 30, 'linear');
  later($('.together'), { opacity: 0 }, 1850, 600, 'ease-out');
  $$('h1 span', page).forEach((name, i) => later(name, { opacity: 0, transform: `translate3d(${i ? 12 : -12}px, 0, 0)` }, 1700 + i * 160, 760, 'ease-out'));
  later($('h1 small', page), { opacity: 0, transform: 'scaleX(.2)' }, 2050, 700);
  later($('.families'), { opacity: 0 }, 2200, 600, 'ease-out');
  later($('.welcome'), { opacity: 0 }, 2300, all - 2300, 'ease-out');
}
/**
 * The first time something is drawn in a new way, a graphics driver stops to build a program for it, sometimes for a fifth of a second.
 * So the whole opening is gone through once, unseen, while the cover is still closed: doubles of its parts move right behind the real ones,
 * and what the cover hides anyway, the sky and the names, moves itself.
 */
async function rehearse() {
  const parts = [start, disc, ...halves, ...rims], doubles = parts.map((part) => part.cloneNode(true) as HTMLElement);
  for (const each of doubles) { each.inert = true; for (const named of [each, ...$$('[id]', each)]) named.removeAttribute('id'); }
  const behind = el('div', { class: 'behind' });
  behind.append(...doubles);
  cover.prepend(behind);
  const twin = (target: Element) => (target === umbra ? $('.umbra', doubles[1]) : doubles[parts.indexOf(target as HTMLElement)]);
  const going = running.map((animation) => {
    const effect = animation.effect as KeyframeEffect, double = twin(effect.target!);
    if (!double) return animation;
    const same = new Animation(new KeyframeEffect(double, effect.getKeyframes() as unknown as Keyframe[], effect.getTiming() as KeyframeEffectOptions));
    same.pause();
    return same;
  });
  // Each step stays until it has surely been drawn: a browser leaves out pictures while the driver is busy.
  for (const moment of [30, 200, 450, 700, 1000, 1300, 1600, 1900, 2135, 2400, 2600]) { for (const each of going) each.currentTime = moment; await painted(); await new Promise((next) => setTimeout(next, 30)); }
  for (const each of going) each.currentTime = 0;
  await painted();
  behind.remove();
  rehearsed = true;
}
function play() {
  skip.hidden = false;
  running.forEach((animation) => animation.play());
  return Promise.all(running.map((animation) => animation.finished)).then(() => true, () => false);
}

async function open(byKeyboard: boolean) {
  if (busy) return;
  if (calm()) return finish(byKeyboard);
  busy = true;
  // Someone quicker than the rehearsal sees the button leave at once, and the shadow follows as soon as it can move smoothly.
  if (!rehearsed) pressed = start.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
  await atMost(1500, ready ?? Promise.resolve());
  if (!running.length) { prepare(); await painted(); }
  if (await play()) finish(byKeyboard);
}

export function setUpCover() {
  const shut = !root.classList.contains('opened');
  closed(shut);
  // The sky behind the cover is ready before anyone taps, with the letters in place, because the moon's way depends on them.
  if (shut) ready = Promise.allSettled([unpack($$<HTMLImageElement>('.cover img, .hero img')), document.fonts.ready]).then(painted).then(async () => { if (!waiting() || calm()) return; prepare(); await painted(); await rehearse(); });
  button.addEventListener('click', (event) => void open(event.detail === 0));
  disc.addEventListener('click', () => void open(false));
  skip.addEventListener('click', () => { finish(document.activeElement === skip); });
  let turned = 0;
  window.addEventListener('resize', () => { clearTimeout(turned); turned = window.setTimeout(() => { if (waiting() && running.length) { drop(); prepare(); } }, 160); });
  straight.addEventListener('click', async (event) => {
    event.preventDefault();
    const target = $('#events');
    // Lay the page out under the cover, stand at the details, and only then let the cover go.
    root.classList.add('opened', 'opening');
    target.scrollIntoView({ behavior: 'instant' });
    history.replaceState(null, '', '#events');
    if (!calm()) { await painted(); await cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).finished; }
    finish(false);
    target.tabIndex = -1; target.focus({ preventScroll: true });
  });
  // A link such as #rsvp opens the page there, also when someone adds it to the address of an open cover.
  window.addEventListener('hashchange', () => { if (!root.classList.contains('opened') && location.hash.length > 1) { finish(false); document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); } });
  if (location.hash.length > 1 && !shut) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });

  $('#replay').addEventListener('click', async () => {
    if (busy) return;
    window.scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });
    if (calm()) { root.classList.remove('opened'); closed(true); button.focus(); return; }
    await new Promise<void>((there) => { const look = () => (window.scrollY < 2 ? there() : requestAnimationFrame(look)); look(); });
    // The crescents close on the moon again, rest for a moment, and part once more.
    busy = true;
    root.classList.add('opening'); closed(true);
    start.hidden = true;
    const timing: KeyframeAnimationOptions = { duration: 900, easing: TRAVEL, fill: 'both' }, back = [...halves, ...rims].map((part, i) => part.animate([{ transform: aside(i) }, { transform: 'translate3d(0, 0, 0)' }], timing));
    back.push(disc.animate([{ transform: rise() }, { transform: 'translate3d(0, 0, 0) scale(1)' }], timing), umbra.animate([{ transform: 'translate3d(112%, 0, 0)' }, { transform: 'translate3d(0, 0, 0)' }], { ...timing, delay: 500 }));
    const hide = [moon, $('.names'), $('.welcome')].map((each, i) => each.animate([{ opacity: 1 }, { opacity: 0 }], { duration: i ? 260 : 1, fill: 'forwards' }));
    [...back, ...hide].forEach((each) => each.pause());
    await painted();
    [...back, ...hide].forEach((each) => each.play());
    await Promise.all(back.map((each) => each.finished));
    prepare(); [...back, ...hide].forEach((each) => each.cancel());
    await new Promise((done) => setTimeout(done, 420));
    if (await play()) finish(false);
  });
}
