import { $, always, calm, info, kept } from './dom.ts';
import { painted, petalsAround } from './motion.ts';

/** The heart of the flower hides the date. Rubbing takes the ink off along the finger, and only there. */
export function setUpSeal({ known, tell }: { known: boolean; tell: () => void }) {
  if (known || kept.get('date')) return;
  const section = $('#date'), dial = $('.dial'), canvas = $<HTMLCanvasElement>('.rub'), title = $('#date-title'), rubbing = $('.rubbing'), hero = $('.hero');
  // Many small dabs a frame: quicker in memory, and sent to the graphics chip once, than drawn there one by one.
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return;
  const heart = new Image();
  heart.src = '/art/seal-heart.webp';
  let done = false, side = 0, letGo: (() => void) | undefined;
  section.classList.add('masked'); rubbing.hidden = false;
  always(() => { if (!done) title.textContent = info.words.sealTitle; });

  const CELLS = 24, cleared = new Uint8Array(CELLS * CELLS);
  let inside = 0, open = 0;
  for (let i = 0; i < cleared.length; i++) if (Math.hypot(i % CELLS - 11.5, Math.floor(i / CELLS) - 11.5) < 11) inside++; else cleared[i] = 2;

  let brush: HTMLCanvasElement | undefined;
  /** A worn, uneven tip instead of a perfect circle. */
  function makeBrush(r: number) {
    const tip = document.createElement('canvas'), ink = tip.getContext('2d', { willReadFrequently: true })!;
    tip.width = tip.height = r * 2;
    for (let i = 0; i < 150; i++) {
      const a = i * 2.4, d = Math.sqrt(i / 150) * r * 0.86;
      ink.globalAlpha = i > 100 ? 0.5 : 1;
      ink.beginPath(); ink.arc(r + Math.cos(a) * d, r + Math.sin(a) * d, r * (0.1 + (i * 7 % 5) * 0.022), 0, 7); ink.fill();
    }
    return tip;
  }
  function draw() {
    side = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (!side || done) return;
    canvas.width = canvas.height = side;
    pen!.globalCompositeOperation = 'source-over';
    pen!.drawImage(heart, 0, 0, side, side);
    pen!.globalCompositeOperation = 'destination-out';
    brush = makeBrush(Math.round(side * 0.125));
    // The part already rubbed stays rubbed when the screen turns.
    cleared.forEach((state, i) => { if (state === 1) stampAt((i % CELLS + 0.5) / CELLS * side, (Math.floor(i / CELLS) + 0.5) / CELLS * side); });
  }
  const stampAt = (x: number, y: number) => pen!.drawImage(brush!, x - brush!.width / 2, y - brush!.width / 2);

  function rub(x: number, y: number) {
    stampAt(x, y);
    // Counting squares under the finger is far quicker than reading the picture back.
    const cx = x / side * CELLS, cy = y / side * CELLS, r = CELLS * 0.105;
    for (let gy = Math.max(0, Math.floor(cy - r)); gy <= Math.min(CELLS - 1, cy + r); gy++) for (let gx = Math.max(0, Math.floor(cx - r)); gx <= Math.min(CELLS - 1, cx + r); gx++) {
      const i = gy * CELLS + gx;
      if (!cleared[i] && Math.hypot(gx + 0.5 - cx, gy + 0.5 - cy) <= r) { cleared[i] = 1; open++; }
    }
  }
  let last: [number, number] | undefined;
  const place = (event: PointerEvent, box: DOMRect): [number, number] => [(event.clientX - box.left) / box.width * side, (event.clientY - box.top) / box.height * side];
  function follow(event: PointerEvent) {
    if (!last || done || !brush) return;
    const box = canvas.getBoundingClientRect();
    for (const each of event.getCoalescedEvents?.().length ? event.getCoalescedEvents() : [event]) {
      const next = place(each, box), far = Math.hypot(next[0] - last[0], next[1] - last[1]), steps = Math.max(1, Math.ceil(far / (brush.width * 0.14)));
      for (let i = 1; i <= steps; i++) rub(last[0] + (next[0] - last[0]) * i / steps, last[1] + (next[1] - last[1]) * i / steps);
      last = next;
    }
    if (open / inside >= 0.5) reveal();
  }
  canvas.addEventListener('pointerdown', (event) => { if (done || !brush) return; hero.classList.add('held'); canvas.setPointerCapture(event.pointerId); last = place(event, canvas.getBoundingClientRect()); rub(...last); });
  canvas.addEventListener('pointermove', follow);
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { last = undefined; hero.classList.remove('held'); });
  $('#reveal').addEventListener('click', () => reveal(true));

  function reveal(byButton = false) {
    if (done) return;
    done = true; last = undefined;
    kept.set('date', '1');
    section.classList.remove('masked');
    const known = $('.known');
    if (calm()) { tell(); rubbing.hidden = true; if (byButton) $('#day-link').focus({ preventScroll: true }); return; }
    // First what is already on the graphics chip: the ink lifts and the petals go. The words follow two frames later.
    canvas.style.display = 'block'; canvas.style.pointerEvents = 'none';
    canvas.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.1)' }], { duration: 480, easing: 'ease-out', fill: 'forwards' }).finished.then(() => { canvas.style.display = ''; canvas.width = canvas.height = 0; }, () => {});
    (letGo ?? petalsAround(dial))();
    known.style.visibility = 'hidden';
    void painted().then(() => {
      tell();
      known.style.visibility = '';
      known.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 160, duration: 420, easing: 'ease-out', fill: 'backwards' });
      title.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
      rubbing.style.pointerEvents = 'none';
      rubbing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished.then(() => { rubbing.hidden = true; }, () => {});
      if (byButton) $('#day-link').focus({ preventScroll: true });
    });
  }
  heart.decode().then(draw, () => { section.classList.remove('masked'); rubbing.hidden = true; done = true; tell(); });
  // The petals are made while the seal comes into view, not under the finger.
  new IntersectionObserver(([entry], seen) => { if (!entry.isIntersecting) return; seen.disconnect(); if (!done) letGo ??= petalsAround(dial); }).observe(dial);
  new ResizeObserver(() => { if (brush && Math.abs(canvas.clientWidth * Math.min(2, devicePixelRatio || 1) - side) > 2) draw(); }).observe(dial);
}
