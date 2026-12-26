import { Vector3 } from 'three';
import { Masonry } from '../kit/masonry.ts';
import { ramp } from '../kit/math.ts';
import { PetalBurst } from '../kit/petals.ts';
import { Umbrella } from '../kit/umbrella.ts';
import { button, caption, el, onTap, show } from '../ui/page.ts';
import { dayOf, wedding } from '../wedding.ts';
import { GROUND } from '../world/land.ts';
import type { Chapter } from './types.ts';

const PATH = 26.4;
const FIRST = -33;
const STEP = 7;
const events = wedding.celebrations.slice(0, 6);
/** The path ends in the same place however many events there are. */
const gap = (STEP * 3) / Math.max(1, events.length - 1);
const spotOf = (i: number) => new Vector3(PATH + (i % 2 ? 1.05 : -1.05), GROUND, FIRST - i * gap);
const [FROM, TO] = [0.16, 0.88];
/** The part of the chapter that belongs to each umbrella. */
const share = (TO - FROM) / events.length;

export const umbrellas: Chapter = {
  id: 'umbrellas',
  title: 'The celebrations',
  hour: 14.8,
  screens: 8,
  reach: [1, 1.1],
  camera: [
    { at: 0.1, position: [23.6, GROUND + 1.95, -24.6], lookAt: [26, GROUND + 2.1, -34] },
    { at: 0.18, position: [PATH, GROUND + 1.75, -27.2], lookAt: [PATH, GROUND + 2.15, -40] },
    { at: TO, position: [PATH, GROUND + 1.75, FIRST - STEP * 3 + 0.8], lookAt: [PATH, GROUND + 2.15, -68] },
    { at: 1, position: [22.6, GROUND + 2.0, -59.2], lookAt: [8, GROUND + 2.6, -60] },
  ],
  build({ group, pin, kit, camera, sound, calm }) {
    const m = new Masonry();
    const canopies = events.map((event, i) => {
      const umbrella = new Umbrella(kit, event.colour, 1.72, 2.55);
      const at = spotOf(i);
      umbrella.group.position.copy(at);
      umbrella.group.rotation.set((i % 2 ? -1 : 1) * 0.02, i, (i % 2 ? 1 : -1) * 0.045);
      m.box(kit.granite, 0.62, 0.3, 0.62, at.x, GROUND, at.z);
      m.box(kit.granite, 0.42, 0.12, 0.42, at.x, GROUND + 0.3, at.z);
      group.add(umbrella.group);
      return { umbrella, at };
    });
    // Stepping stones through the wet grass.
    for (let i = 0; i < 24; i++) m.box(kit.granite, 1.0 + (i % 3) * 0.12, 0.06, 0.72, PATH + Math.sin(i * 1.9) * 0.16, GROUND - 0.015, -25.6 - i * 1.36, Math.sin(i * 2.7) * 0.12);
    m.finish(group);
    // Rain that was still lying on the silk.
    const drops = new PetalBurst(900, ['#f2f8f6', '#d5e6e2', '#ffffff'], GROUND + 0.01, 0.024);
    group.add(drops.mesh);

    const title = caption(pin, 'high', [['title', 'The umbrellas'], ['text', 'One for each celebration. Walk under them.']], 0.02, FROM);
    const notes = events.map((event, i) => {
      const from = FROM + share * i;
      const note = caption(pin, 'low event', [['title', event.name], ['big', [dayOf(event.day), event.time].map((part) => part.replaceAll(' ', '\u00a0')).join(', ')], ['text', event.place], ['text', `Wear: ${event.dress}`]], from, from + share);
      pin.lastElementChild!.setAttribute('style', `--colour: ${event.colour}`);
      return note;
    });
    const dock = el('div', 'dock');
    dock.append(button('chip', 'Spin the umbrella', () => spin(current)));
    pin.append(dock);

    let current = 0;
    const spin = (i: number) => {
      const { umbrella, at } = canopies[i];
      if (umbrella.open < 0.5) return;
      umbrella.speed = Math.min(16, umbrella.speed + 9);
      sound.drop(0.6);
      sound.bell(0.4, 0.3);
      // Drops leave the hem all round, the way it is turning.
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const from = new Vector3(at.x + Math.cos(a) * 1.7, GROUND + 2.6, at.z + Math.sin(a) * 1.7);
        drops.throw(from, 0.05, new Vector3(Math.cos(a) * 2.4 + Math.sin(a) * 3.4, 1.1, Math.sin(a) * 2.4 - Math.cos(a) * 3.4), 0.5, 6);
      }
    };
    onTap(pin, () => { if (camera.position.x > 20) spin(current); });

    return ({ p, dt, time }) => {
      const step = Math.floor((p - FROM) / share);
      current = Math.min(events.length - 1, Math.max(0, step));
      const sun = 0.2 + 0.1 * ramp(0, 1, p);
      canopies.forEach(({ umbrella }, i) => {
        // Each one opens as the guest comes up to it.
        const open = p > 0.05 + share * (i - 0.25) + (i ? 0.05 : 0);
        umbrella.step(open ? 1 : 0, sun, calm() ? 9 : dt);
        umbrella.top.rotation.z = Math.sin(time * 0.8 + i * 2) * 0.012;
      });
      title(p);
      notes.forEach((note) => note(p));
      show(dock, p > FROM && p < TO);
    };
  },
};
