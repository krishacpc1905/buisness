import { $, always, calm, el, info, kept } from './dom.ts';
import { painted, SETTLE, sparksAround } from './motion.ts';

interface Star { x: number; y: number; mark: HTMLElement }
/** One star to reach, and the line that leads to it. The first star of a numeral has none. */
interface Step { star: Star; from?: Star; line?: HTMLElement }

/**
 * The day of the wedding stands in the sky as loose stars. A guest joins them in the order a hand would write it,
 * in one long stroke, in pieces, or by tapping star after star. With each one the moon behind them grows.
 */
export function setUpStars({ known, tell }: { known: boolean; tell: () => void }) {
  if (known || kept.get('date')) return;
  const section = $('#date'), dial = $('.dial'), chart = $('.chart'), title = $('#date-title'), asking = $('.asking'), face = $('.face'), umbra = $('.umbra', dial), sky = $('.sky');
  const steps: Step[] = [], pull = el('i', { class: 'pull' });
  for (const stroke of JSON.parse(dial.dataset.stars!) as [number, number][][]) {
    const stars: Star[] = [];
    stroke.forEach(([x, y], i) => {
      let star = stars.find((each) => each.x === x && each.y === y);
      if (!star) stars.push(star = { x, y, mark: el('i', { class: 'star', style: `left:${x}%;top:${y}%` }) });
      const from = i ? steps.at(-1)!.star : undefined;
      const line = from && el('i', { class: 'join', style: `left:${from.x}%;top:${from.y}%;width:${Math.hypot(x - from.x, y - from.y)}%;rotate:${Math.atan2(y - from.y, x - from.x)}rad` });
      steps.push({ star, from, line });
    });
    chart.append(...steps.flatMap(({ line }) => (line && !line.parentElement ? [line] : [])), ...stars.map(({ mark }) => mark));
  }
  chart.append(pull);
  let at = 0, done = false, letGo: (() => void) | undefined;
  section.classList.add('masked'); dial.classList.add('live'); asking.hidden = false; chart.hidden = false;
  always(() => { if (!done) title.textContent = info.words.starsTitle; });
  const point = () => { for (const { star } of steps) star.mark.classList.toggle('next', star === steps[at]?.star); };
  point();

  function join() {
    const { star, line } = steps[at++];
    line?.classList.add('on'); star.mark.classList.add('lit');
    // It is full only when the last star is joined.
    umbra.style.transform = `translate3d(${(at / steps.length * 78).toFixed(1)}%, 0, 0)`;
    document.dispatchEvent(new CustomEvent('star', { detail: at - 1 }));
    if (at === steps.length) reveal(); else point();
  }

  /* Drawing. A place is measured in percent of the dial, like the stars. */
  let last: [number, number] | undefined, box: DOMRect;
  const place = (event: PointerEvent): [number, number] => [(event.clientX - box.left) / box.width * 100, (event.clientY - box.top) / box.height * 100];
  /** How close the way from one place to another comes to a star. A quick finger is seen only here and there. */
  function nearest([ax, ay]: [number, number], [bx, by]: [number, number], { x, y }: Star) {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y);
  }
  const reach = () => Math.max(25, box.width * 0.08) / box.width * 100;
  function through(from: [number, number], to: [number, number]) { while (!done && nearest(from, to, steps[at].star) < reach()) join(); }
  function stretch(to?: [number, number]) {
    const from = !done && to ? steps[at]?.from : undefined;
    pull.style.opacity = from ? '1' : '';
    if (from) { const dx = (to![0] - from.x) * box.width / 100, dy = (to![1] - from.y) * box.height / 100; pull.style.transform = `translate3d(${from.x * box.width / 100}px, ${from.y * box.height / 100}px, 0) rotate(${Math.atan2(dy, dx)}rad) scaleX(${Math.hypot(dx, dy) / 100})`; }
  }
  chart.addEventListener('pointerdown', (event) => {
    if (done || event.button) return;
    box = chart.getBoundingClientRect();
    chart.setPointerCapture(event.pointerId); sky.classList.add('held');
    last = place(event);
    const before = at;
    through(last, last); stretch(last);
    // A touch that meets no star points to the one that is waiting.
    if (at === before && !calm()) steps[at].star.mark.animate([{ scale: 1 }, { scale: 1.9 }, { scale: 1 }], { duration: 460, easing: 'ease-out' });
  });
  chart.addEventListener('pointermove', (event) => { if (!last || done) return; for (const each of event.getCoalescedEvents?.().length ? event.getCoalescedEvents() : [event]) { const next = place(each); through(last, next); last = next; } stretch(last); });
  for (const end of ['pointerup', 'pointercancel']) chart.addEventListener(end, () => { last = undefined; stretch(); sky.classList.remove('held'); });

  let byButton = false;
  $('#reveal').addEventListener('click', async () => {
    if (done || byButton) return;
    byButton = true;
    if (calm()) return reveal();
    // The page draws what is left, a star at a time.
    while (!done) { join(); if (!done) await new Promise((next) => setTimeout(next, 95)); }
  });

  function reveal() {
    if (done) return;
    done = true; last = undefined; stretch(); sky.classList.remove('held');
    kept.set('date', '1');
    const knownPart = $('.known'), ink = $('.ink'), when = $('.when'), halo = $('.halo', dial);
    if (calm()) { section.classList.remove('masked'); umbra.style.transform = ''; chart.hidden = true; tell(); asking.hidden = true; if (byButton) $('#day-link').focus({ preventScroll: true }); return; }
    // First what is already on the graphics chip: the shadow leaves, the moon lights up behind the figure, and the figure turns to ink. The words follow two frames later.
    chart.style.pointerEvents = 'none';
    const show = (target: HTMLElement | SVGElement, frames: Keyframe[], delay: number, duration: number, easing = 'ease-out') => target.animate(frames, { delay, duration, easing, fill: 'both' });
    const all = [
      show(umbra, [{ transform: umbra.style.transform }, { transform: 'translate3d(112%, 0, 0)' }], 60, 760, SETTLE),
      show(face, [{ opacity: 0.34 }, { opacity: 1 }], 120, 760, 'ease-in-out'),
      show(halo, [{ opacity: 0.002, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], 160, 1100, SETTLE),
      show(chart, [{ opacity: 1 }, { opacity: 0 }], 260, 460), show(ink as unknown as SVGElement, [{ opacity: 0.002 }, { opacity: 1 }], 220, 420),
      show(when, [{ opacity: 0.002 }, { opacity: 1 }], 620, 520),
    ];
    setTimeout(letGo ?? sparksAround(dial), 170);
    void Promise.all(all.map((each) => each.finished)).then(() => { section.classList.remove('masked'); umbra.style.transform = ''; chart.hidden = true; all.forEach((each) => each.cancel()); }, () => {});
    knownPart.style.visibility = 'hidden';
    void painted().then(() => {
      tell();
      knownPart.style.visibility = 'visible';
      knownPart.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 520, duration: 560, easing: 'ease-out', fill: 'backwards' });
      title.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: 'ease-out' });
      asking.style.pointerEvents = 'none';
      asking.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(() => { asking.hidden = true; }, () => {});
      if (byButton) $('#day-link').focus({ preventScroll: true });
    });
  }
  // The sparks are made while the stars come into view, not under the finger. The waiting star glows only while someone can see it.
  new IntersectionObserver(([entry], seen) => { if (done) { seen.disconnect(); return; } section.classList.toggle('seen', entry.isIntersecting); if (entry.isIntersecting) letGo ??= sparksAround(dial); }).observe(dial);
}
