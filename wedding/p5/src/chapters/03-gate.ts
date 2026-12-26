import { BoxGeometry, Group, Mesh, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Blooms, JASMINE, leafFringe, ORANGE } from '../kit/blooms.ts';
import { Flames } from '../kit/fire.ts';
import { Masonry, tallLampShape, turned } from '../kit/masonry.ts';
import { ease, random, ramp } from '../kit/math.ts';
import { button, caption, el, onTap, pick, show } from '../ui/page.ts';
import { potShape } from '../world/house.ts';
import { GROUND } from '../world/land.ts';
import type { Chapter } from './types.ts';

const LEAF = { width: 1.45, height: 3.0 };

export const gate: Chapter = {
  id: 'gate',
  title: 'The gatehouse',
  hour: 8.7,
  screens: 5,
  reach: [2.2, 1],
  camera: [
    { at: 0.16, position: [0, 3.45, 12.4], lookAt: [0, 4.3, 0], narrow: { position: [0, 3.5, 14.2], lookAt: [0, 4.2, 0] } },
    { at: 0.5, position: [0, 3.35, 9.6], lookAt: [0, 3.9, 0], narrow: { position: [0, 3.4, 11], lookAt: [0, 3.8, 0] } },
    { at: 0.68, position: [0, 3.2, 1.2], lookAt: [0, 3.1, -12] },
    { at: 0.82, position: [0, 3.4, -3.2], lookAt: [0, 2.4, -13] },
    { at: 1, position: [0, 5.2, -4.6], lookAt: [0, 1.8, -12] },
  ],
  build({ group, pin, kit, lamps, sound, camera, guest, calm }) {
    // Two leaves of old teak, armoured with brass, hung from the sides.
    const leaves = [-1, 1].map((side) => {
      const leaf = new Group();
      const m = new Masonry();
      const x = (-side * LEAF.width) / 2;
      m.box(kit.teak, LEAF.width, LEAF.height, 0.11, x, 0, 0);
      for (const edge of [0.09, LEAF.width - 0.09]) m.box(kit.carved, 0.18, LEAF.height, 0.16, -side * edge, 0, 0);
      const boss = turned([[0.001, 0.085], [0.03, 0.08], [0.055, 0.045], [0.075, 0.02], [0.08, 0]], 12, true).rotateX(Math.PI / 2);
      for (const y of [0.32, 0.92, 1.52, 2.12, 2.72]) {
        m.box(kit.carved, LEAF.width, 0.17, 0.15, x, y - 0.085, 0);
        m.box(kit.brass, LEAF.width - 0.04, 0.09, 0.012, x, y - 0.045, 0.08);
        for (let i = 0; i < 4; i++) m.add(kit.polished, boss, -side * (0.22 + i * 0.335), y, 0.08, 0, 0.9);
      }
      const inner = -side * (LEAF.width - 0.2);
      m.add(kit.polished, new SphereGeometry(0.075, 14, 10).scale(1, 1, 0.7), inner, 1.86, 0.1);
      m.add(kit.polished, new TorusGeometry(0.11, 0.017, 9, 26), inner, 1.74, 0.15);
      m.finish(leaf);
      leaf.position.set(side * LEAF.width, GROUND + 0.02, 0.62);
      group.add(leaf);
      return leaf;
    });

    // Tender coconut leaf and flowers for the feast.
    leafFringe(group, new Vector3(-4.4, GROUND + 3.18, 2.86), new Vector3(4.4, GROUND + 3.18, 2.86), 0.72);
    const blooms = new Blooms();
    for (let i = 0; i < 4; i++) blooms.garland(new Vector3(-4.15 + i * 2.075, GROUND + 3.2, 2.92), new Vector3(-2.075 + i * 2.075, GROUND + 3.2, 2.92), 0.42, 0.055, ORANGE);
    for (let i = 0; i <= 14; i++) blooms.strand(-1.4 + i * 0.2, GROUND + 3.0, 0.9, 0.3 + 0.55 * Math.abs(i - 7) / 7, 0.032, JASMINE, ORANGE);
    const m = new Masonry();
    const flames = new Flames(24);
    const r = random(6);
    for (const s of [-1, 1]) {
      // A tall lamp on each side of the landing, with five wicks.
      m.add(kit.polished, tallLampShape, s * 2.35, GROUND + 0.05, 5.4, 0, 1.5);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        flames.light(s * 2.35 + Math.cos(a) * 0.27, GROUND + 1.21, 5.4 + Math.sin(a) * 0.27, 0.085);
      }
      m.add(kit.brass, potShape, s * 3.1, GROUND + 0.05, 6.9, 0, 0.62);
      for (let i = 0; i < 46; i++) {
        const a = r() * 7, d = Math.sqrt(r()) * 0.27;
        blooms.add(s * 3.1 + Math.cos(a) * d, GROUND + 0.68 + (0.27 - d) * 0.75, 6.9 + Math.sin(a) * d, 0.062, i % 4 ? ORANGE : JASMINE);
      }
      flames.light(s * 3.05, GROUND + 1.8, 2.02, 0.09);
    }
    blooms.finish(group, 1);
    m.finish(group);
    group.add(flames);
    const glow = [-1, 1].map((s) => lamps.add(new Vector3(s * 2.1, GROUND + 1.7, 4.6), '#ffac5a', 6));

    const title = caption(pin, 'high', [['title', 'The gatehouse'], ['text', 'It has kept the rain off strangers for two hundred years.']], 0.08, 0.4);
    const welcome = caption(pin, 'high', [['big', guest ? `Come in, ${guest}.` : 'Come in, come in.'], ['text', 'Leave your sandals anywhere. The rain has stopped.']], 0.56, 0.82);
    const dock = el('div', 'dock');
    dock.append(button('chip', 'Push the doors open', () => open()));
    pin.append(dock);

    let opened = false;
    let swing = 0;
    const open = () => {
      if (opened) return;
      opened = true;
      // A roll on the temple drum.
      [0, 0.34, 0.6, 0.8, 0.95, 1.07, 1.17, 1.26, 1.35, 1.6].forEach((at, i) => sound.drum(i === 9 ? 1 : 0.35 + i * 0.05, at));
    };
    const target = new Mesh(new BoxGeometry(3.4, 3.4, 0.6));
    target.position.set(0, GROUND + 1.6, 0.6);
    target.updateMatrixWorld();
    onTap(pin, (event) => { if (!opened && pick(event, camera, [target]).length) open(); });

    return ({ p, dt }) => {
      if (p > 0.42 && p < 0.8) open();
      if (p < -0.2) opened = false;
      // Heavy leaves: they follow with a lag, whether the guest taps or scrolls.
      swing = calm() || p > 0.9 ? Number(opened || p > 0.9) : ease(swing, opened ? 1 : 0, 1.35, dt);
      leaves.forEach((leaf, i) => { leaf.rotation.y = (i ? -1 : 1) * swing * 1.55; });
      glow.forEach((lamp) => { lamp.intensity = 5 * ramp(-0.6, 0, p) * (1 - ramp(0.7, 0.9, p)); });
      title(p); welcome(p);
      show(dock, p > 0.08 && p < 0.42 && !opened);
    };
  },
};
