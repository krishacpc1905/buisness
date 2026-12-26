import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { Marigolds } from '../kit/flowers.ts';
import { Masonry, turned } from '../kit/masonry.ts';
import { ease } from '../kit/math.ts';
import { arcade, diyaShape, eave, merlons } from '../kit/props.ts';
import { button, caption, el, onDrag, show } from '../ui/page.ts';
import { mapLink, wedding } from '../wedding.ts';
import { ROOF } from '../world/palace.ts';
import type { Chapter } from './types.ts';

const AT = { x: 18, z: -44 };
const SCALE = 1 / 17.5;
const WATER = ROOF + 0.98;

export const venue: Chapter = {
  id: 'venue',
  title: 'The venue',
  hour: 15.5,
  screens: 5,
  reach: [0.8, 1],
  camera: [
    { at: 0.18, position: [12.4, ROOF + 3.5, -38.4], lookAt: [18.9, ROOF + 1.2, -43], narrow: { position: [11.6, ROOF + 4.1, -37.6], lookAt: [18, ROOF + 0.55, -44] } },
    { at: 0.82, position: [12.6, ROOF + 3.2, -38.7], lookAt: [18.9, ROOF + 1.2, -43], narrow: { position: [11.9, ROOF + 3.8, -37.9], lookAt: [18, ROOF + 0.55, -44] } },
    { at: 1, position: [22.4, ROOF + 2.2, -36.5], lookAt: [26.5, ROOF + 1.7, -22] },
  ],
  build({ group, pin, kit, palace }) {
    const m = new Masonry();
    m.add(kit.trim, turned([[0.001, 0], [3.0, 0], [3.0, 0.12], [2.7, 0.2], [2.7, 0.66], [2.95, 0.8], [3.12, 0.9], [3.12, 1.06], [2.94, 1.06], [2.94, 0.94], [0.001, 0.94]], 16, true), AT.x, ROOF, AT.z);
    const flames = new Flames(16);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      m.add(kit.brass, diyaShape, AT.x + Math.cos(a) * 3.03, ROOF + 1.05, AT.z + Math.sin(a) * 3.03, 0, 0.085);
      flames.light(AT.x + Math.cos(a) * 3.03, ROOF + 1.1, AT.z + Math.sin(a) * 3.03, 0.07);
    }
    // An open hall beside it, hung with marigolds.
    m.at(26.5, ROOF, -50, 0, () => {
      arcade(m, kit, kit.trim, 13, 4.7, 0.5, [-4, 0, 4].map((x) => ({ x, width: 3, height: 3.9, spring: 2.4 })), 0.13);
      eave(m, kit, -6.8, 6.8, 4.7, 0, 0.95);
      merlons(m, kit.trim, -6.5, 6.5, 5, -0.1, 0.65);
    });
    for (const x of [20.1, 32.9]) m.box(kit.wall, 0.3, 4.7, 11.8, x, ROOF, -56);
    m.box(kit.honey, 13, 4.7, 0.3, 26.5, ROOF, -61.4);
    m.box(kit.trim, 13.4, 0.3, 12.2, 26.5, ROOF + 4.7, -56);
    const flowers = new Marigolds();
    for (let i = 0; i < 4; i++) flowers.garland(new Vector3(20.6 + i * 2.95, ROOF + 4.1, -61.1), new Vector3(23.55 + i * 2.95, ROOF + 4.1, -61.1), 0.6, 0.06);
    flowers.finish(group);
    m.finish(group);
    group.add(flames);

    // The model is the palace itself, in small, with its reflection built upside down under clear water.
    const table = new Group();
    table.position.set(AT.x, WATER, AT.z);
    const model = palace.clone();
    model.visible = true;
    model.scale.setScalar(SCALE);
    model.position.z = 31 * SCALE;
    model.traverse((part) => { part.castShadow = false; part.receiveShadow = false; });
    table.add(model);
    const seeThrough = !window.matchMedia('(pointer: coarse)').matches;
    if (seeThrough) {
      const mirrored = model.clone();
      mirrored.scale.y *= -1;
      table.add(mirrored);
    }
    group.add(table);
    const water = new Mesh(
      new CylinderGeometry(2.94, 2.94, 0.01, 40),
      new MeshStandardMaterial({ color: '#2f6f8c', roughness: 0.08, metalness: 0.15, transparent: seeThrough, opacity: seeThrough ? 0.72 : 1 }),
    );
    water.position.set(AT.x, WATER, AT.z);
    water.renderOrder = 1;
    group.add(water);

    const title = caption(pin, 'top', [['caps', 'Chapter six'], ['title', 'The Venue']], -0.02, 0.16);
    const panel = el('section', 'panel card venue-card');
    panel.setAttribute('aria-label', 'The venue');
    const { name, address, time, travel, stay } = wedding.venue;
    const more = el('p', 'text more', `Everyone is asked to be seated by ${time}.`);
    more.setAttribute('aria-live', 'polite');
    const row = el('div', 'row');
    const map = el('a', 'chip', 'Map');
    map.href = mapLink(`${name}, ${address}`);
    map.target = '_blank';
    map.rel = 'noreferrer';
    row.append(map, button('chip', 'Travel', () => { more.textContent = travel; }), button('chip', 'Stay', () => { more.textContent = stay; }));
    panel.append(el('h3', 'big', name), el('p', 'text', address), more, row);
    const turning = el('div', 'row turning');
    const nudge = (label: string, text: string, by: number) => {
      const element = button('chip', text, () => { goal += by; used = true; });
      element.setAttribute('aria-label', label);
      return element;
    };
    turning.append(nudge('Turn the palace left', '↺', -Math.PI / 6), el('span', 'caps', 'Drag to turn the palace'), nudge('Turn the palace right', '↻', Math.PI / 6));
    panel.prepend(turning);
    pin.append(panel);

    let goal = 0;
    let turn = 0;
    let speed = 0;
    let used = false;
    let playing = false;
    onDrag(pin, (dx) => {
      if (!playing) return;
      used = true;
      const by = (dx / window.innerWidth) * 4;
      goal += by;
      speed = by * 9;
    });
    return ({ p, dt }) => {
      playing = p > 0.1 && p < 0.9;
      // A flick keeps it spinning for a while.
      goal += speed * dt;
      speed *= Math.exp(-dt * 2.2);
      turn = ease(turn, goal, 9, dt);
      table.rotation.y = -0.8 + turn + (used ? 0 : (p - 0.5) * 1.1);
      title(p);
      show(panel, p > 0.15 && p < 0.86);
    };
  },
};
