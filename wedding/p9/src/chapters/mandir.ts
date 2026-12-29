import { Mesh, PlaneGeometry, Vector3 } from 'three';
import { Garlands, type Flower } from '../kit/garland.ts';
import { ease } from '../kit/math.ts';
import { loadShapes } from '../kit/murti.ts';
import { stone } from '../kit/stone.ts';
import { caption } from '../ui/page.ts';
import { repeat, at } from '../world/mandir.ts';
import { FLOOR as F } from '../world/plan.ts';
import { hangingBell } from '../world/shrines.ts';
import { lettering } from '../world/signs.ts';
import type { Chapter } from './types.ts';

/** Up the ghat, between the lamp towers and the elephants, and up thirty-two steps into the first hall. */
export const mandir: Chapter = {
  id: 'mandir',
  title: 'The mandir',
  screens: 5,
  reach: [2, 5.1],
  camera: [
    { at: 0.3, position: [0, 8.6, 49], lookAt: [0, 14.4, 16], narrow: { position: [0, 8.8, 53], lookAt: [0, 13.6, 14] } },
    { at: 0.5, position: [0, 8.9, 41.5], lookAt: [0, 13, 20] },
    { at: 0.82, position: [0, 11.95, 30.2], lookAt: [0, 12.5, 8] },
    { at: 1, position: [0, 11.8, 24.5], lookAt: [-0.4, 12.4, 6] },
  ],
  stops: [],
  build({ group, pin, kit, sound, waitFor, calm }) {
    // Marigolds along the eaves of the porch and round its pillars.
    const g = new Garlands(), V = (x: number, y: number, z: number) => new Vector3(x, y, z), mix: Flower[] = ['marigold', 'yellow', 'marigold', 'rose'];
    for (let i = 0; i < 6; i++) { g.swag(V(-4.5 + i * 1.5, F + 4.58, 30.02), V(-3 + i * 1.5, F + 4.58, 30.02), 0.52, 0.085, mix); if (i) g.drop(V(-4.5 + i * 1.5, F + 4.58, 30.04), i % 5 ? 0.95 : 1.5, 0.08, mix); }
    for (const s of [-1, 1]) {
      g.drop(V(s * 4.45, F + 3.4, 30.06), 2.2, 0.08, ['marigold', 'jasmine', 'marigold', 'leaf']);
      for (let i = 0; i < 4; i++) g.swag(V(s * 7.02, F + 4.58, 19 + i * 1.9), V(s * 7.02, F + 4.58, 20.9 + i * 1.9), 0.5, 0.085, mix);
      for (let i = 0; i < 5; i++) g.swag(V(s * 10.02, F + 4.58, 6 + i * 2.3), V(s * 10.02, F + 4.58, 8.3 + i * 2.3), 0.55, 0.085, mix);
    }
    // And over the way out to the river.
    for (let i = 0; i < 4; i++) g.swag(V(19.02, F + 4.58, -4.2 + i * 1.6), V(19.02, F + 4.58, -2.6 + i * 1.6), 0.5, 0.085, mix);
    g.finish(group);
    // Between the pillars of the first hall.
    const inside = new Garlands();
    for (const [z, r] of [[22.8, 4.7], [11.7, 5.6], [-1, 5.7]]) for (let k = 0; k < 8; k++) {
      const p = (i: number) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return V(Math.sin(a) * (r - 0.4), F + 4.56, z + Math.cos(a) * (r - 0.4)); };
      inside.swag(p(k), p(k + 1), 0.62, 0.075, mix, 7);
    }
    inside.finish(group, kit.indoor);

    const sign = new Mesh(new PlaneGeometry(5.4, 0.92), stone({ map: lettering('जय श्री राम', 5.4, 0.92, '#ffd772', '#7c1016'), roughness: 0.6, flood: 1.6 }));
    sign.position.set(0, F + 6.62, 30.34);
    group.add(sign);

    const bell = hangingBell(kit, 0.75, 0.82);
    bell.pivot.position.set(0, F + 5.2, 28.7);
    group.add(bell.pivot);
    waitFor(loadShapes('gaja').then(({ shapes }) => { repeat(group, [shapes[0]], [stone({ ...kit.of('sandstone'), color: '#f1dcc6', shaded: true })], [-1, 1].map((s) => at(s * 5.78, F - 2.02, 38.75, 1.5, -s * 0.12))); }));

    const words = caption(pin, 'low', [['title', 'Shri Ram Mandir, Ayodhya'], ['text', 'Thirty-two steps lead up to the first hall. Ganesh ji comes first, as he always does.']], 0.16, 0.68);
    let swing = 0, push = 0, passed = false;
    return ({ p, dt, time }) => {
      words(p);
      const under = p > 0.86 && p < 1.4;
      if (under && !passed) { push = 1; sound.bell(1.15, 0.8); }
      passed = under;
      push = ease(push, 0, 0.7, dt);
      swing = Math.sin(time * 3.1) * (0.02 + push * 0.32) * (calm() ? 0.2 : 1);
      bell.pivot.rotation.x = swing;
    };
  },
};
