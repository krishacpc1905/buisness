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

  let gliding = 0;
  const stop = () => cancelAnimationFrame(gliding);
  for (const type of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(type, stop, { passive: true });

  /** Glides to a journey position. Any scroll by the guest takes over at once. */
  const glide = (journey: number, instant: boolean) => {
    stop();
    const index = Math.min(sections.length - 1, Math.floor(journey));
    const to = tops[index] + (journey - index) * (tops[index + 1] - tops[index]);
    const from = window.scrollY;
    if (instant) return window.scrollTo(0, to);
    const duration = Math.min(9000, 900 + Math.abs(to - from) * 1.1);
    const start = performance.now();
    const step = (now: number) => {
      const s = Math.min(1, (now - start) / duration);
      window.scrollTo(0, from + (to - from) * (s * s * (3 - 2 * s)));
      if (s < 1) gliding = requestAnimationFrame(step);
    };
    gliding = requestAnimationFrame(step);
  };

  return { read, glide };
}
