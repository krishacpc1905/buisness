import { $, calm, el } from './dom.ts';

export const SETTLE = 'cubic-bezier(.2, .75, .25, 1)', TRAVEL = 'cubic-bezier(.74, 0, .2, 1)';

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
 * A sheet moves along with it, so the new part is uncovered as if a drawer were pulled out: the card in the reply form, paper everywhere else.
 */
export async function grow(box: HTMLElement, change: () => void) {
  if (calm()) return change();
  const page = $('#page'), card = box.closest<HTMLElement>('.card'), section = box.closest<HTMLElement>('section')!, host = card ?? section;
  const top = (each: Element) => each.getBoundingClientRect().top, onPage = (each: Element) => top(each) + window.scrollY;
  if (box.offsetHeight && box.childElementCount) await box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-in' }).finished.catch(() => {});
  const all = following(box, page).filter((each) => each.offsetHeight), was = onPage(all[0]);
  change();
  const by = onPage(all[0]) - was;
  if (!by) return;
  const rest = all.filter((each) => Math.min(top(each), top(each) - by) < innerHeight);

  // Measured from the top of the card or section: where the change begins, where what follows now begins, and how far it is to the end.
  const next = box.hidden ? top(all[0]) - top(host) : box.getBoundingClientRect().bottom - top(host), start = next - Math.max(0, by), extra = Math.max(0, -by), left = card?.offsetLeft ?? 0;
  const end = section.getBoundingClientRect().bottom - top(host) - next, first = next - extra;
  const sheet = el('i', { class: card ? 'drawer' : 'drawer ground', style: `top:${first - start}px;height:${end + extra}px;` + (card ? `background-position:0 ${-(card.offsetTop + first)}px` : `--at:${onPage(host) + first}px`) });
  if (card) sheet.append(el('i', { style: `left:${left}px;width:${card.offsetWidth}px;height:${card.offsetHeight - first}px` }));
  // The slot hides whatever of the sheet would slide above the place of the change.
  const slot = el('i', { class: by > 0 ? 'slot' : 'slot closing', 'aria-hidden': 'true', style: `top:${start}px;left:${-left}px;width:${section.offsetWidth}px;height:${end + Math.abs(by)}px` }, sheet);
  // Sections without a colour of their own bring their paper along; otherwise the one above would show through.
  const grounds = rest.filter((each) => each.parentElement === page && getComputedStyle(each).backgroundImage === 'none').map((each) => { const ground = el('i', { class: 'ground', 'aria-hidden': 'true', style: `--at:${onPage(each)}px` }); each.prepend(ground); return ground; });
  host.prepend(slot);
  box.classList.add('under');

  const timing = { duration: Math.min(560, 280 + Math.abs(by) * 0.5), easing: SETTLE };
  await Promise.all([...rest, sheet].map((each) => each.animate([{ transform: `translate3d(0, ${-by}px, 0)` }, { transform: 'translate3d(0, 0, 0)' }], timing).finished.catch(() => {})));
  for (const each of [slot, ...grounds]) each.remove();
  box.classList.remove('under');
}

/** A ring of petals that comes loose and drifts away from the middle of an element. They are made ready first, and let go by the function this returns. */
export function petalsAround(from: HTMLElement, count = 20) {
  if (calm()) return () => {};
  const radius = from.offsetWidth * 0.36;
  const petals = Array.from({ length: count }, () => el('i', { class: 'petal', 'aria-hidden': 'true' }));
  from.append(...petals);
  const flights = petals.map((petal, i) => {
    const angle = (i + Math.random() * 0.6) / count * Math.PI * 2, far = radius * (1.7 + Math.random() * 0.9), turn = angle * 57.3 + 90, spin = (Math.random() - 0.5) * 420;
    const at = (r: number, down: number, rotate: number, scale: number) => `translate3d(${(Math.cos(angle) * r).toFixed(1)}px, ${(Math.sin(angle) * r + down).toFixed(1)}px, 0) rotate(${rotate.toFixed(0)}deg) scale(${scale})`;
    const flight = petal.animate([
      { transform: at(radius, 0, turn, 0.7), opacity: 0 }, { transform: at(radius * 1.1, 0, turn, 1.15), opacity: 1, offset: 0.1 },
      { transform: at(far, 20, turn + spin * 0.6, 1.1), opacity: 1, offset: 0.55, easing: 'ease-in' }, { transform: at(far * 1.08, 130, turn + spin, 0.9), opacity: 0 },
    ], { duration: 1300 + Math.random() * 700, delay: Math.random() * 90, easing: 'cubic-bezier(.15, .7, .4, 1)', fill: 'both' });
    flight.pause();
    return flight;
  });
  return () => flights.forEach((flight, i) => { flight.play(); flight.finished.then(() => petals[i].remove(), () => petals[i].remove()); });
}

/** For browsers whose animations cannot follow the scroll yet, each stamp is printed once as it comes into view. */
export function printStamps(stamps: HTMLElement[]) {
  if (calm() || CSS.supports('animation-timeline: view()')) return;
  const waiting = new Map<Element, Animation[]>();
  const seen = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => { if (isIntersecting) { seen.unobserve(target); waiting.get(target)?.forEach((animation) => animation.play()); } }), { rootMargin: '0px 0px -22% 0px' });
  for (const stamp of stamps) {
    waiting.set(stamp, [...stamp.children].map((plate, i) => {
      const animation = plate.animate([{ opacity: 0, transform: i ? 'translate3d(20px,-14px,0) rotate(3deg)' : 'translate3d(-16px,12px,0) rotate(-3deg)' }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: 'none' }], { duration: 620, delay: i * 190, easing: SETTLE, fill: 'backwards' });
      animation.pause();
      return animation;
    }));
    seen.observe(stamp);
  }
}
