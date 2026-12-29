import { clamp, ease, ramp } from '../kit/math.ts';
import { button, el, show } from '../ui/page.ts';
import { longDate, names, wedding, weekday } from '../wedding.ts';
import { LampWriting } from '../world/lampwriting.ts';
import { NOT_IN_MIRROR } from '../world/water.ts';
import { patrika } from './patrika.ts';
import type { Chapter } from './types.ts';

/** Seconds: the lamps write, the words stay, the lamps leave, the sun comes up, and the button is there. */
const WRITE = 3.4, STAY = 6.4, LEAVE = 8.6, SUN = [6.8, 11.6], READY = 10.2;

/** Night on the Saryu. Lamps write the welcome, then the sun rises on the mandir. */
export const welcome: Chapter = {
  id: 'welcome',
  title: 'Welcome',
  screens: 3.2,
  reach: [1, 0.4],
  camera: [
    { at: 0, position: [50, 4.6, 79], lookAt: [-3, 13, -4], narrow: { position: [62, 5.4, 100], lookAt: [-1, 7, -3] } },
    { at: 0.5, position: [27, 8.4, 77], lookAt: [0, 17, -2], narrow: { position: [34, 9, 86], lookAt: [0, 15, -2] } },
    { at: 1, position: [0, 9, 61], lookAt: [0, 15.6, 8], narrow: { position: [0, 9.4, 66], lookAt: [0, 15, 8] } },
  ],
  stops: [{ at: 0, label: '', walk: 6 }],
  build({ group, pin, narrow, calm, phone, opening, begin, travel, guest, sound }) {
    const heading = el('h1', 'written');
    heading.setAttribute('aria-label', `The ${wedding.family} Family invites you.`);
    const lines = (narrow() ? [`The ${wedding.family}`, 'Family', 'invites you.'] : [`The ${wedding.family} Family`, 'invites you.']).map((text) => { const line = el('span', '', text); line.setAttribute('aria-hidden', 'true'); heading.append(line); return line; });
    const writing = new LampWriting();
    writing.layers.set(NOT_IN_MIRROR);
    group.add(writing);
    let seconds = -1;
    // The words are measured only when their typeface is there.
    void document.fonts.load('400 80px Jaini', 'The Aggrawal Family').finally(() => { writing.set(lines, phone ? 1100 : 2100); seconds = 0; });

    const reveal = el('div', 'reveal');
    if (guest) reveal.append(el('p', 'dear', `Dear ${guest},`));
    reveal.append(el('p', 'lead', `The ${wedding.family} family invites you to the wedding of`), el('p', 'names', names), el('p', 'lead', `${weekday}, ${longDate}, in ${wedding.venue.area}`));
    const go = button('go', 'Go', () => { sound.toggle(true); sound.bell(1.1, 0.9); begin(); });
    go.setAttribute('aria-label', 'Go: walk into the mandir');
    const skip = button('quiet', 'Skip to the invitation', () => travel('patrika', patrika.stops[0].at));
    reveal.append(go, skip);
    pin.append(heading, reveal);
    show(reveal, false);
    // A tap hurries the opening along.
    let hurry = 1;
    pin.addEventListener('pointerdown', () => { if (seconds > 0.4) hurry = 4; });

    return ({ p, dt, time }) => {
      if (seconds >= 0) seconds += dt * (calm() ? 2.4 : hurry);
      const s = Math.max(0, seconds), still = calm();
      // A guest who scrolls on does not have to wait for the sun.
      opening.value = Math.max(opening.value, ramp(SUN[0], SUN[1], s), ease(opening.value, clamp(p * 6), 3, dt));
      writing.update(time, still ? 0 : ramp(0, 1, s / WRITE) * 0.35 + clamp(s / WRITE) * 0.65, clamp((s - STAY) / (LEAVE - STAY)) + (p > 0.12 ? 1 : 0), window.devicePixelRatio);
      const words = (still ? ramp(0, 1, s) : ramp(WRITE * 0.72, WRITE * 1.12, s)) * (1 - ramp(STAY - 0.2, STAY + 0.9, s)) * (1 - ramp(0.02, 0.1, p));
      heading.style.opacity = String(words);
      heading.style.visibility = words > 0.001 ? 'visible' : 'hidden';
      show(reveal, (s > READY || opening.value > 0.99) && p < 0.1);
    };
  },
};
