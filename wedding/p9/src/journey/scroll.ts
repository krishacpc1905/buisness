/**
 * Turns the page's own scrolling into a journey position: 0 at the start, one more for each chapter passed.
 * Native scrolling keeps phones smooth and works with keyboards and screen readers.
 */
export function createScroll(sections: HTMLElement[]) {
  let tops: number[] = [];

  const measure = () => {
    tops = sections.map((section) => section.offsetTop);
    // The last pinned screen never scrolls away, so the journey ends one screen early.
    tops.push(document.documentElement.scrollHeight - window.innerHeight);
  };
  measure();
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure);

  const read = () => {
    const y = Math.max(0, window.scrollY);
    let index = sections.length - 1;
    while (index > 0 && tops[index] > y) index--;
    return index + Math.min(1, (y - tops[index]) / Math.max(1, tops[index + 1] - tops[index]));
  };
  const place = (journey: number) => {
    const index = Math.min(sections.length - 1, Math.floor(journey));
    return tops[index] + (journey - index) * (tops[index + 1] - tops[index]);
  };

  let gliding = 0, walking = false, goal = 0;
  let taken: () => void = () => undefined;
  const stop = () => { cancelAnimationFrame(gliding); walking = false; };
  const SCROLLS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  // Any scroll by the guest takes over at once. A tap does not: it may be on a bell.
  const takeOver = (event: Event) => {
    if (event.target instanceof Element && event.target.closest('.sheet, dialog')) return;
    if (event instanceof KeyboardEvent && (!SCROLLS.has(event.key) || (event.target instanceof Element && event.target.closest('button, a, input, textarea')))) return;
    stop();
    taken();
  };
  for (const type of ['wheel', 'touchmove', 'keydown'] as const) window.addEventListener(type, takeOver, { passive: true });

  return {
    read, stop,
    get walking() { return walking; },
    /** Where the walk that is under way will end. */
    get goal() { return walking ? goal : undefined; },
    /** Hears when the guest starts to scroll. */
    onTaken(heard: () => void) { taken = heard; },
    jump(journey: number) { stop(); window.scrollTo(0, place(journey)); },
    /** Walks to a point of the journey: it starts softly, keeps an even step, and slows down to stop. */
    glide(journey: number, seconds: number, arrived?: () => void) {
      stop();
      const from = read(), a = place(from), start = performance.now(), soft = Math.min(0.3, 2.2 / seconds);
      walking = true;
      goal = journey;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / (seconds * 1000));
        // Speed rises over the first part, stays, and falls over the last.
        const whole = 1 - soft, s = t < soft ? (t * t) / (2 * soft) / whole : t > 1 - soft ? 1 - ((1 - t) * (1 - t)) / (2 * soft) / whole : (t - soft / 2) / whole;
        window.scrollTo(0, a + (place(journey) - a) * s);
        if (t < 1) gliding = requestAnimationFrame(step);
        else { walking = false; arrived?.(); }
      };
      gliding = requestAnimationFrame(step);
    },
  };
}
