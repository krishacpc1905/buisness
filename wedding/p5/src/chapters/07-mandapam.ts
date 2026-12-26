import { Vector3 } from 'three';
import { Blooms, JASMINE, leafFringe, ORANGE, RED } from '../kit/blooms.ts';
import { Flames } from '../kit/fire.ts';
import { lampShape, Masonry, tallLampShape } from '../kit/masonry.ts';
import { clamp, ease, ramp } from '../kit/math.ts';
import { button, caption, el, onTap, show } from '../ui/page.ts';
import { mapLink, venueAddress, wedding } from '../wedding.ts';
import { MANDAPAM, potShape } from '../world/house.ts';
import { GROUND } from '../world/land.ts';
import type { Chapter } from './types.ts';

const { x: X, z: Z, floor: Y } = MANDAPAM;

export const mandapam: Chapter = {
  id: 'mandapam',
  title: 'The venue',
  hour: 17.0,
  screens: 5,
  // Lit, it can be seen across the lake at the end.
  reach: [1.2, 9],
  camera: [
    { at: 0.18, position: [18.6, GROUND + 1.9, -58.8], lookAt: [8.6, GROUND + 2.5, -60.2], narrow: { position: [21.4, GROUND + 2.2, -58.6], lookAt: [8, GROUND + 1.4, -60] } },
    { at: 0.78, position: [17.2, GROUND + 1.8, -60.6], lookAt: [8.6, GROUND + 2.5, -60], narrow: { position: [19.8, GROUND + 2.1, -60.8], lookAt: [8, GROUND + 1.3, -60] } },
    { at: 1, position: [9.4, GROUND + 1.9, -69.4], lookAt: [2.4, 2.0, -86] },
  ],
  build({ group, pin, kit, lamps, sound, calm }) {
    const m = new Masonry();
    const blooms = new Blooms();
    const all: { flame: number; when: number }[] = [];
    const flames = new Flames(90);
    const light = (x: number, y: number, z: number, size: number) => all.push({ flame: flames.light(x, y, z, size, 0), when: Math.hypot(x - (X + 3.4), z - Z) / 9 });

    // The great lamp in front, then smaller ones round the floor.
    const great = (x: number, z: number, y: number, size: number) => {
      m.add(kit.polished, tallLampShape, x, y, z, 0, size);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        light(x + Math.cos(a) * 0.18 * size, y + 0.775 * size, z + Math.sin(a) * 0.18 * size, 0.055 * size + 0.02);
      }
    };
    great(X + 2.1, Z, Y, 1.55);
    for (const s of [-1, 1]) for (const t of [-1, 1]) great(X + s * 1.9, Z + t * 1.9, Y, 1.05);
    for (let i = 0; i < 9; i++) for (const side of [0, 1, 2, 3]) {
      const d = -3.15 + i * 0.7875;
      const [x, z] = [[3.25, d], [-3.25, d], [d, 3.25], [d, -3.25]][side];
      if (side > 1 && (i === 0 || i === 8)) continue;
      m.add(kit.polished, lampShape, X + x, Y, Z + z, 0, 0.085);
      light(X + x, Y + 0.09, Z + z, 0.075);
    }
    // Flowers between the pillars, a cloth of red silk overhead, and seats for the couple.
    for (const s of [-1, 1]) {
      for (const [a, b] of [[new Vector3(X - 2.6, Y + 2.95, Z + s * 2.95), new Vector3(X + 2.6, Y + 2.95, Z + s * 2.95)], [new Vector3(X + s * 2.95, Y + 2.95, Z - 2.6), new Vector3(X + s * 2.95, Y + 2.95, Z + 2.6)]]) {
        blooms.garland(a, a.clone().lerp(b, 0.5), 0.4, 0.05, ORANGE);
        blooms.garland(a.clone().lerp(b, 0.5), b, 0.4, 0.05, ORANGE);
      }
      for (let i = 0; i < 6; i++) for (const t of [-1, 1]) blooms.strand(X + 2.72, Y + 2.9, Z + t * (1.2 + i * 0.22), 0.7 + i * 0.22, 0.034, JASMINE, s > 0 ? RED : ORANGE);
      for (let i = 0; i < 9; i++) blooms.strand(X - 2.72, Y + 2.9, Z + s * (0.15 + i * 0.27), 2.1, 0.036, JASMINE);
      m.add(kit.brass, potShape, X + 2.9, Y, Z + s * 2.0, 0, 0.42);
      m.box(kit.carved, 0.62, 0.3, 0.72, X - 0.9, Y, Z + s * 0.5);
      m.box(kit.silk('#b3261e'), 0.6, 0.09, 0.7, X - 0.9, Y + 0.3, Z + s * 0.5);
    }
    m.box(kit.white, 5.1, 0.03, 5.1, X, Y + 2.9, Z);
    m.box(kit.silk('#dda640'), 5.3, 0.025, 5.3, X, Y + 2.94, Z);
    m.box(kit.plait, 3.4, 0.02, 3.4, X - 0.3, Y, Z);
    const eave = GROUND + 3.56, e = 4.3;
    leafFringe(group, new Vector3(X + e, eave, Z - e), new Vector3(X + e, eave, Z + e), 0.6);
    leafFringe(group, new Vector3(X - e, eave, Z - e), new Vector3(X - e, eave, Z + e), 0.6);
    leafFringe(group, new Vector3(X - e, eave, Z - e), new Vector3(X + e, eave, Z - e), 0.6);
    leafFringe(group, new Vector3(X - e, eave, Z + e), new Vector3(X + e, eave, Z + e), 0.6);
    blooms.finish(group);
    m.finish(group);
    group.add(flames);
    const glow = [new Vector3(X + 1.9, Y + 1.7, Z), new Vector3(X - 1.2, Y + 1.2, Z)].map((at) => lamps.add(at, '#ffa24a', 11));

    const { name, address, time, travel, stay } = wedding.venue;
    const title = caption(pin, 'high', [['title', 'The teak mandapam'], ['text', 'This is where it happens.']], 0.02, 0.2);
    const panel = el('section', 'panel card venue-card');
    panel.setAttribute('aria-label', 'The venue');
    const more = el('p', 'text more', `Please be seated by ${time}.`);
    more.setAttribute('aria-live', 'polite');
    const row = el('div', 'row');
    const map = el('a', 'chip', 'Location');
    Object.assign(map, { href: mapLink(venueAddress), target: '_blank', rel: 'noreferrer' });
    row.append(map, button('chip', 'Travel', () => { more.textContent = travel; }), button('chip', 'Stay', () => { more.textContent = stay; }));
    const lightUp = button('chip red wide', 'Light the lamps', () => kindle());
    panel.append(el('h3', 'big', name), el('p', 'text', address), more, row, lightUp);
    pin.append(panel);

    let lit = false;
    let spread = 0;
    const kindle = () => {
      if (lit) return;
      lit = true;
      lightUp.textContent = 'The lamps are lit';
      lightUp.disabled = true;
      sound.bell(1, 0.8);
      [0.5, 0.8, 1.0, 1.15].forEach((at) => sound.drum(0.5, at));
    };
    onTap(pin, () => { if (spread === 0 && panel.classList.contains('on')) kindle(); });

    return ({ p, dt, time: now }) => {
      // The scroll lights them if the guest has not.
      if (p > 0.72) kindle();
      spread = calm() || p > 1.5 ? Number(lit) : ease(spread, lit ? 1 : 0, 0.8, dt);
      all.forEach(({ flame, when }) => flames.setLit(flame, clamp((spread * 1.3 - when) * 7)));
      const flicker = 1 + Math.sin(now * 9) * 0.04 + Math.sin(now * 23) * 0.025;
      glow.forEach((lamp, i) => { lamp.intensity = (i ? 6 : 11) * ramp(0.1, 0.8, spread) * flicker; });
      title(p);
      show(panel, p > 0.22 && p < 0.84);
    };
  },
};
