import { Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { ease, ramp } from '../kit/math.ts';
import { aarti, loadMurti } from '../kit/murti.ts';
import { PetalBurst } from '../kit/petals.ts';
import { button, caption, el, onTap, pick, show } from '../ui/page.ts';
import { FLOOR as F, GANESH } from '../world/plan.ts';
import { createGaneshShrine } from '../world/shrines.ts';
import type { Chapter } from './types.ts';

/** Ganesha, before anyone else. */
export const ganesh: Chapter = {
  id: 'ganesh',
  title: 'Shri Ganesh',
  screens: 5,
  reach: [1, 0.55],
  camera: [
    { at: 0.22, position: [0.5, 11.75, 17.4], lookAt: [-5.6, 12, 9.4] },
    { at: 0.42, position: [-0.6, 11.7, 12.2], lookAt: [-7, 12.12, 11.7], narrow: { position: [0.6, 11.75, 12.4], lookAt: [-7, 11.75, 11.7] } },
    { at: 0.72, position: [-1.7, 11.72, 11.5], lookAt: [-7, 12.05, 11.72], narrow: { position: [-0.3, 11.75, 11.5], lookAt: [-7, 11.7, 11.7] } },
    { at: 0.9, position: [0.2, 11.75, 8.6], lookAt: [-1.6, 12.1, -4] },
  ],
  stops: [{ at: 0.6, label: 'Continue to Shri Ganesh', walk: 27, stay: 7 }],
  build({ group, pin, kit, loader, lamps, sound, camera, waitFor }) {
    const fire = new Flames(60), origin = new Vector3(GANESH.x, F, GANESH.z), facing = Math.PI / 2, shrine = createGaneshShrine(kit, fire, origin, facing);
    group.add(shrine.group, fire);
    waitFor(loadMurti('ganesh', loader, kit.indoor).then((murti) => {
      murti.scale.setScalar(GANESH.size);
      murti.position.set(0, GANESH.base - F, -0.18);
      shrine.group.add(murti);
    }));
    const lamp = lamps.add(new Vector3(GANESH.x + 2.2, F + 2.7, GANESH.z + 1.2), '#ffb36a', 9);
    const petals = new PetalBurst(420, ['#ff8a12', '#ffb70f', '#d8261f', '#ff9d0a'], F + 0.02, 0.06);
    group.add(petals.mesh);

    const words = caption(pin, 'low', [['title hindi', 'श्री गणेशाय नमः'], ['text', 'We begin with Ganesh ji, who clears the way for every new beginning.']], 0.34, 0.78);
    const dock = el('div', 'dock'), swings = [0, 0];
    const ring = (i: number) => { swings[i] = 1; sound.bell(i ? 0.62 : 0.7, 1); for (let k = 0; k < 3; k++) petals.throw(new Vector3(GANESH.x + 1.2, F + 4.4, GANESH.z - 1.2 + k * 1.2), 0.45, new Vector3(0.2, -0.4, 0), 0.5, 26); };
    let next = 0;
    dock.append(button('chip', 'Ring the bell', () => ring(next++ % 2)));
    pin.append(dock);
    onTap(pin, (event) => { const hit = pick(event, camera, shrine.bells.map((b) => b.body))[0]; if (hit) ring(shrine.bells.findIndex((b) => b.body === hit.object)); });
    return ({ p, dt, time }) => {
      words(p);
      show(dock, p > 0.4 && p < 0.78);
      const near = ramp(-0.05, 0.35, p) * (1 - ramp(0.95, 1.2, p));
      aarti.glow.value = Math.max(near, 0) * 0.8;
      lamp.intensity = near * 7 * (0.94 + 0.06 * Math.sin(time * 9) * Math.sin(time * 5.3));
      swings.forEach((v, i) => { swings[i] = ease(v, 0, 0.8, dt); shrine.bells[i].pivot.rotation.z = Math.sin(time * 6.4 + i) * (0.015 + swings[i] * 0.38); });
    };
  },
};
