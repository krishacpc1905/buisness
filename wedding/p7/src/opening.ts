import { $, $$, calm, kept, root } from './dom.ts';
import { atMost, painted, SETTLE, TRAVEL, unpack } from './motion.ts';

const cover = $('#cover'), page = $('#page'), dock = $('#dock'), seal = $('#open'), straight = $('#straight'), skip = $('#skip'), title = $('h1');
const halves = [$('.half.left'), $('.half.right')];
let running: Animation[] = [], ready: Promise<unknown> | undefined, busy = false;

const closed = (is: boolean) => { page.inert = is; dock.inert = is; };
function finish(focus: boolean) {
  root.classList.add('opened'); root.classList.remove('opening');
  busy = false;
  closed(false);
  running.forEach((animation) => animation.cancel());
  running = [];
  skip.hidden = true; straight.hidden = false; seal.hidden = false;
  kept.set('opened', '1');
  if (focus) title.focus({ preventScroll: true });
}

/**
 * The two cloths slide apart, the picture beneath is printed plate by plate, and the names come up last: a little over two seconds.
 * All of it is made while the cover is still closed, and waits. The tap then only has to let it go.
 */
function prepare() {
  if (running.length) return;
  const move = (target: Element, frames: Keyframe[], delay: number, duration: number, easing = SETTLE) => { const animation = target.animate(frames, { delay, duration, easing, fill: 'both' }); animation.pause(); running.push(animation); };
  move(seal, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.93)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.16)', opacity: 0 }], 0, 420, 'ease-out');
  halves.forEach((half, i) => {
    const way = i ? 1 : -1;
    move(half, [{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(0, ${way * 101}%, 0)` }], 150, 1100, TRAVEL);
    // The inks come off a little apart, as when a screen is lifted.
    move($('.leaves', half), [{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(0, ${way * -15}px, 0)`, offset: 0.4 }, { transform: 'translate3d(0, 0, 0)' }], 60, 900, 'ease-in-out');
    move($('.flowers', half), [{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(0, ${way * 9}px, 0)`, offset: 0.4 }, { transform: 'translate3d(0, 0, 0)' }], 60, 900, 'ease-in-out');
  });
  // While it waits, everything beneath stands in full under the closed cover, because a browser does not send what is transparent
  // to the graphics chip until it shows. The first moment of the movement hides it, and by then it is ready to be shown again.
  const later = (target: Element, first: Keyframe, delay: number, duration: number, easing = SETTLE) => {
    const all = delay + duration, there = { opacity: 1, transform: 'none' };
    move(target, [{ ...there, offset: 0 }, { ...there, ...first, offset: 1 / all }, { ...there, ...first, offset: delay / all, easing }, { ...there, offset: 1 }], 0, all, 'linear');
  };
  for (const plate of $$('.hero [data-plate]')) {
    const n = Number(plate.dataset.plate), side = n % 2 ? 1 : -1;
    if (n) later(plate, { opacity: 0, transform: `translate3d(${side * 17}px, ${side * -11}px, 0)` }, 700 + n * 95, 470); else later(plate, { transform: 'translate3d(0, -100%, 0)' }, 700, 760);
  }
  later($('.names'), { opacity: 0 }, 1250, 600, 'ease-out');
  later($('.welcome'), { opacity: 0 }, 1650, 600, 'ease-out');
}
/** Moves everything by less than anyone can see, once. The graphics driver then has its drawing programs ready before the real movement. */
async function rehearse() {
  const tiny = [...halves, ...$$('.plate', cover), seal].map((each) => each.animate([{ transform: 'translate3d(.02px, .02px, 0) scale(1)', opacity: 1 }, { transform: 'translate3d(0, .04px, 0) scale(.9998)', opacity: 0.999 }], { duration: 120 }));
  await Promise.all(tiny.map((each) => each.finished.catch(() => {})));
}
function play() {
  skip.hidden = false; straight.hidden = true;
  running.forEach((animation) => animation.play());
  return Promise.all(running.map((animation) => animation.finished)).then(() => true, () => false);
}

async function open(byKeyboard: boolean) {
  if (busy) return;
  if (calm()) return finish(byKeyboard);
  busy = true;
  await atMost(1500, ready ?? Promise.resolve());
  if (!running.length) { prepare(); await painted(); }
  if (await play()) finish(byKeyboard);
}

export function setUpCover() {
  const start = !root.classList.contains('opened');
  closed(start);
  // The picture under the cover is ready before anyone taps.
  if (start) ready = unpack($$<HTMLImageElement>('.cover img, .hero img')).then(painted).then(async () => { if (busy || calm() || root.classList.contains('opened')) return; prepare(); await painted(); await rehearse(); });
  seal.addEventListener('click', (event) => void open(event.detail === 0));
  skip.addEventListener('click', () => { finish(document.activeElement === skip); });
  straight.addEventListener('click', async (event) => {
    event.preventDefault();
    const target = $('#events');
    // Lay the page out under the cover, stand at the details, and only then let the cover go.
    root.classList.add('opened', 'opening');
    target.scrollIntoView({ behavior: 'instant' });
    history.replaceState(null, '', '#events');
    if (!calm()) { await painted(); await cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' }).finished; }
    finish(false);
    target.tabIndex = -1; target.focus({ preventScroll: true });
  });
  // A link such as #rsvp opens the page there, also when someone adds it to the address of an open cover.
  window.addEventListener('hashchange', () => { if (!root.classList.contains('opened') && location.hash.length > 1) { finish(false); document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); } });
  if (location.hash.length > 1 && !start) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });

  $('#replay').addEventListener('click', async () => {
    if (busy) return;
    window.scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });
    if (calm()) { root.classList.remove('opened'); closed(true); seal.focus(); return; }
    await new Promise<void>((there) => { const look = () => (window.scrollY < 2 ? there() : requestAnimationFrame(look)); look(); });
    // The cloths come back, rest for a moment, and part again.
    busy = true;
    root.classList.add('opening'); closed(true);
    straight.hidden = true;
    const timing: KeyframeAnimationOptions = { duration: 760, easing: TRAVEL, fill: 'both' };
    const back = halves.map((half, i) => half.animate([{ transform: `translate3d(0, ${i ? 101 : -101}%, 0)` }, { transform: 'translate3d(0, 0, 0)' }], timing));
    back.push(seal.animate([{ opacity: 0, transform: 'scale(1.16)' }, { opacity: 1, transform: 'none' }], { delay: 560, duration: 300, easing: SETTLE, fill: 'both' }));
    back.forEach((each) => each.pause());
    await painted();
    back.forEach((each) => each.play());
    await Promise.all(back.map((each) => each.finished));
    prepare(); back.forEach((each) => each.cancel());
    await new Promise((done) => setTimeout(done, 420));
    if (await play()) finish(false);
  });
}
