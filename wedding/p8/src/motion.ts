import { $, calm, el } from './dom.ts';

export const SETTLE = 'cubic-bezier(.2, .75, .25, 1)', TRAVEL = 'cubic-bezier(.7, 0, .2, 1)';

/** Two frames: the first lays the page out, the second is on the screen. Movement that starts then has nothing left to wait for. */
export const painted = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
/** Waits for something, but not for ever. */
export const atMost = (ms: number, wait: Promise<unknown>) => Promise.race([wait.catch(() => {}), new Promise((done) => setTimeout(done, ms))]);
/** Pictures unpacked ahead of time cannot hold up a movement. */
export const unpack = (images: Iterable<HTMLImageElement>) => Promise.allSettled([...images].map((image) => image.decode()));

/** What comes after an element on the page, up to `end`. */
function following(box: HTMLElement, end: HTMLElement) {
  const list: HTMLElement[] = [];
  for (let at = box; at !== end && at.parentElement; at = at.parentElement) for (let next = at.nextElementSibling; next; next = next.nextElementSibling) if (next instanceof HTMLElement) list.push(next);
  return list;
}

/**
 * Makes a change that alters an element's height. The page is laid out once, in its final form; what follows then slides there from where it was.
 * A sheet in the colour of the section moves along with it, so the new part is uncovered as if the page itself were drawn down.
 */
export async function grow(box: HTMLElement, change: () => void) {
  if (calm()) return change();
  const page = $('#page'), section = box.closest<HTMLElement>('section')!, top = (each: Element) => each.getBoundingClientRect().top, onPage = (each: Element) => top(each) + window.scrollY;
  if (box.offsetHeight && box.childElementCount) await box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-in' }).finished.catch(() => {});
  const all = following(box, page).filter((each) => each.offsetHeight), was = onPage(all[0]);
  change();
  const by = onPage(all[0]) - was;
  if (!by) return;
  const rest = all.filter((each) => Math.min(top(each), top(each) - by) < innerHeight);
  // Measured from the top of the section: where the change begins, where what follows now begins, and how far it is to the end.
  const next = box.hidden ? top(all[0]) - top(section) : box.getBoundingClientRect().bottom - top(section), start = next - Math.max(0, by), extra = Math.max(0, -by), end = section.offsetHeight - next;
  const sheet = el('i', { class: 'sheet', style: `top:${next - extra - start}px;height:${end + extra}px` });
  // The slot hides whatever of the sheet would slide above the place of the change.
  const slot = el('i', { class: by > 0 ? 'slot' : 'slot closing', 'aria-hidden': 'true', style: `top:${start}px;height:${end + Math.abs(by)}px` }, sheet);
  section.prepend(slot);
  box.classList.add('under');
  const timing = { duration: Math.min(560, 280 + Math.abs(by) * 0.5), easing: SETTLE };
  await Promise.all([...rest, sheet].map((each) => each.animate([{ transform: `translate3d(0, ${-by}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], timing).finished.catch(() => {})));
  slot.remove();
  box.classList.remove('under');
}

/**
 * The first answer someone gives fills a moon and draws the page down, both in ways that nothing was drawn before.
 * Once the choices come into view each does so by less than anyone can see, and the real movement finds everything ready.
 */
export function readyForAnswers(choices: HTMLElement) {
  if (calm()) return;
  new IntersectionObserver(([entry], seen) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    for (const ring of choices.querySelectorAll('i')) ring.animate([{ transform: 'translate3d(-99%, .2px, 0)' }, { transform: 'translate3d(-98%, .4px, 0)' }], { duration: 260, pseudoElement: '::before' });
    const section = choices.closest('section')!, sheet = el('i', { class: 'sheet', style: 'top:0;height:8px' });
    const slot = el('i', { class: 'slot closing', 'aria-hidden': 'true', style: `top:${choices.getBoundingClientRect().top - section.getBoundingClientRect().top}px;height:6px` }, sheet);
    section.prepend(slot);
    sheet.animate([{ transform: 'translate3d(0, .3px, 0)' }, { transform: 'translate3d(0, 1.3px, 0)' }], 260).finished.then(() => slot.remove(), () => slot.remove());
  }).observe(choices);
}

/** A cut in a film: the screen goes to night, something else is put in place, and the night lifts from it. */
export async function dip(change: () => void) {
  const night = el('i', { class: 'night', 'aria-hidden': 'true' });
  document.body.append(night);
  await night.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
  change();
  await painted();
  night.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished.then(() => night.remove(), () => night.remove());
}

/** Sparks that fly from the middle of an element like dust from a struck bell. They are made ready first, and let go by the function this returns. */
export function sparksAround(from: HTMLElement, count = 22) {
  if (calm()) return () => {};
  const radius = from.offsetWidth / 2, sparks = Array.from({ length: count }, () => el('i', { class: 'spark', 'aria-hidden': 'true' }));
  from.prepend(...sparks);
  const flights = sparks.map((spark, i) => {
    const angle = (i + Math.random() * 0.7) / count * Math.PI * 2, far = radius * (1.15 + Math.random() * 0.75), size = 0.35 + Math.random() * 0.75;
    const at = (r: number, down: number, scale: number) => `translate3d(${(Math.cos(angle) * r).toFixed(1)}px, ${(Math.sin(angle) * r + down).toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
    const flight = spark.animate([
      { transform: at(radius * 0.8, 0, size * 0.4), opacity: 0 }, { transform: at(radius * 1.02, 0, size), opacity: 1, offset: 0.12 },
      { transform: at(far, 8, size * 0.9), opacity: 0.9, offset: 0.6, easing: 'ease-in' }, { transform: at(far * 1.04, 34, size * 0.2), opacity: 0 },
    ], { duration: 1500 + Math.random() * 900, delay: Math.random() * 120, easing: 'cubic-bezier(.12, .7, .3, 1)', fill: 'both' });
    flight.pause();
    return flight;
  });
  return () => flights.forEach((flight, i) => { flight.play(); flight.finished.then(() => sparks[i].remove(), () => sparks[i].remove()); });
}

/** For browsers whose animations cannot follow the scroll yet, each figure turns into its place once as it comes into view. */
export function turnFigures(figures: HTMLElement[]) {
  if (calm() || CSS.supports('animation-timeline: view()')) return;
  const waiting = new Map<Element, Animation[]>();
  const seen = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => { if (isIntersecting) { seen.unobserve(target); waiting.get(target)?.forEach((animation) => animation.play()); } }), { rootMargin: '0px 0px -22% 0px' });
  for (const figure of figures) {
    waiting.set(figure, turn(figure, 760, 0));
    seen.observe(figure);
  }
}
/** The stars wheel into place first, as the sky does in a night, then the lines join them, then the thing they stand for appears. */
export function turn(figure: Element, duration: number, delay: number) {
  const parts: [string, Keyframe[], number][] = [['.stars', [{ opacity: 0, transform: 'rotate(-38deg)' }, { opacity: 1, transform: 'none' }], 0], ['.lines', [{ opacity: 0, transform: 'rotate(-9deg)' }, { opacity: 1, transform: 'none' }], 0.45], ['.shape', [{ opacity: 0 }, { opacity: 1 }], 0.8]];
  return parts.map(([part, frames, after]) => { const animation = figure.querySelector(part)!.animate(frames, { duration, delay: delay + after * duration, easing: SETTLE, fill: 'backwards' }); animation.pause(); return animation; });
}
