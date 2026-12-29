import { Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { ramp } from '../kit/math.ts';
import { contactList } from '../ui/contacts.ts';
import { el, show } from '../ui/page.ts';
import { dayOf, mapFrame, mapLink, wedding } from '../wedding.ts';
import { towerLamps } from '../world/ghat.ts';
import { TERRACE as T, towerAt, TOWERS } from '../world/plan.ts';
import type { CameraKey, Chapter } from './types.ts';

const events = wedding.celebrations, count = events.length;
/** When the guest stands before each tower, and before the venue's map. */
const FIRST = 0.24, LAST = 0.7, VENUE = 0.88;
const when = (i: number) => (count > 1 ? FIRST + ((LAST - FIRST) * i) / (count - 1) : FIRST);
const half = count > 1 ? (LAST - FIRST) / (count - 1) / 2 : 0.12;

const outside = (link: HTMLAnchorElement, href: string) => Object.assign(link, { href, target: '_blank', rel: 'noreferrer' });

/** Along the terrace above the river: one lamp tower for each celebration, lit as the guest reaches it. */
export const utsav: Chapter = {
  id: 'utsav',
  title: 'The celebrations',
  screens: 4 + count * 1.6,
  camera: [
    { at: 0.02, position: [18.4, 11.7, -1], lookAt: [60, 6.8, 0] },
    { at: 0.1, position: [24, 9.1, -1], lookAt: [44, 6.2, 5] },
    ...events.map((_, i): CameraKey => {
      const z = towerAt(i, count);
      return { at: when(i), position: [28.2, 7.9, z - 6.4], lookAt: [30.9, 9.3, z], narrow: { position: [28.6, 7.9, z - 7.6], lookAt: [32, 7.7, z] } };
    }),
    { at: VENUE, position: [31.5, 8.3, 40.5], lookAt: [6, 15.5, 4], narrow: { position: [31.5, 8.3, 41.5], lookAt: [4, 10.5, 2] } },
  ],
  stops: [...events.map((event, i) => ({ at: when(i), label: i ? `Next: ${event.name}` : 'See the celebrations', walk: i ? 5 : 12 })), { at: VENUE, label: 'Find the venue', walk: 7 }],
  build({ group, pin, sound, lamps }) {
    const spots = towerLamps(), fire = new Flames(count * spots.length), order = spots.map((p, i) => ({ i, rank: p.y / 8 + (i % 10) / 160 })).map(({ rank }) => rank);
    const towers = events.map((_, k) => { const z = towerAt(k, count); return spots.map((p) => fire.light(p.x + TOWERS.x, p.y + T, p.z + z, 0.075, 0)); });
    group.add(fire);
    const glows = events.map((_, k) => lamps.add(new Vector3(TOWERS.x - 1.6, T + 3.4, towerAt(k, count) - 1.8), '#ff9d48', 8));
    const lit = events.map(() => 0);

    const cards = events.map((event) => {
      const card = el('article', 'sheet event'), facts = el('dl', 'facts');
      card.append(el('h2', 'title', event.name), el('p', 'text', event.line));
      for (const [term, detail] of [['Day', dayOf(event.day)], ['Time', event.time], ['Place', event.place], ['Wear', event.dress]]) facts.append(el('dt', '', term), el('dd', '', detail));
      const ways = el('div', 'ways');
      ways.append(outside(el('a', 'chip', 'Open the map'), event.mapUrl ?? mapLink));
      card.append(facts, ways);
      pin.append(card);
      return card;
    });
    const venue = el('article', 'sheet venue'), frame = el('div', 'map');
    venue.append(el('h2', 'title', 'In Adajan, Surat'), el('p', 'text', `${wedding.venue.name}, ${wedding.venue.address}. ${wedding.venue.travel}`), frame);
    const ways = el('div', 'ways');
    ways.append(outside(el('a', 'chip', 'Open in Google Maps'), mapLink));
    venue.append(ways, contactList(false));
    pin.append(venue);
    let mapped = false;
    return ({ p, dt }) => {
      events.forEach((_, i) => {
        const here = p > when(i) - half * 0.78 && p < when(i) + half * 0.78;
        show(cards[i], here);
        const burn = p > when(i) - half * 1.15 ? 1 : 0;
        if (burn && lit[i] === 0 && here) { sound.flame(); sound.bell(0.5 + i * 0.06, 0.5); }
        lit[i] = burn ? Math.min(1, lit[i] + dt / 1.5) : Math.max(0, lit[i] - dt);
        if (lit[i] > 0 || fire.lit.getX(towers[i][0]) > 0) towers[i].forEach((flame, k) => fire.setLit(flame, ramp(order[k] * 0.88, order[k] * 0.88 + 0.12, lit[i])));
        glows[i].intensity = lit[i] * 9 * ramp(when(i) - half * 2, when(i), p) * (1 - ramp(when(i) + half, when(i) + half * 2.4, p));
      });
      show(venue, p > VENUE - 0.07 && p < VENUE + 0.06);
      // The map is fetched from Google only when the guest comes near it.
      if (!mapped && p > LAST) {
        mapped = true;
        const map = el('iframe');
        Object.assign(map, { src: mapFrame, title: `Map of ${wedding.venue.address}`, loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade' });
        frame.append(map);
      }
    };
  },
};
