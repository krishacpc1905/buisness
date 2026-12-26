import { Birds } from '../kit/birds.ts';
import { buildCanoe } from '../kit/canoe.ts';
import { clamp, ease, mix, ramp, random } from '../kit/math.ts';
import { Umbrella } from '../kit/umbrella.ts';
import { caption, el, onLevel, onTap, show } from '../ui/page.ts';
import { BANK, CANAL } from '../world/land.ts';
import type { Chapter } from './types.ts';

/** Where the canoe waits, and where it ties up beside the steps. */
const START = 121;
const LANDING = { x: 2.55, z: 17.9 };
const AHEAD = 9.2;

export const canoe: Chapter = {
  id: 'canoe',
  title: 'The canoe',
  hour: 7.3,
  screens: 5,
  reach: [1, 1.2],
  camera: [
    { at: 0.12, position: [0.4, 3.4, 121], lookAt: [0, 1.9, 104] },
    { at: 0.45, position: [-0.9, 3.0, 80], lookAt: [0.2, 2.2, 62] },
    { at: 0.8, position: [0.7, 3.2, 40], lookAt: [0, 3.0, 20] },
    { at: 1, position: [0, 3.5, 22.5], lookAt: [0, 4.2, 4] },
  ],
  build({ group, pin, kit, camera, water, sound, calm }) {
    const vessel = buildCanoe(kit);
    const umbrella = new Umbrella(kit, '#b3261e', 1.02, 1.62);
    umbrella.group.position.set(0, 0.1, 0.05);
    umbrella.open = 1;
    vessel.add(umbrella.group);
    vessel.rotation.order = 'YXZ';
    group.add(vessel);

    // Egrets stand on the banks and lift as the canoe comes near.
    const r = random(21);
    const egrets = Array.from({ length: 10 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (CANAL + 0.2 + r() * 2.5), z: 34 + i * 8.5 + r() * 5, away: 0, seed: r() * 9 }));
    const birds = new Birds(egrets.length, 0.5, '#f3f3ea');
    group.add(birds);

    const first = caption(pin, 'high', [['title', 'The road ends here'], ['text', 'The last stretch to the house is by canoe.']], 0.04, 0.24);
    const second = caption(pin, 'high', [['big', 'It rained the day we met.'], ['text', 'We have not trusted a clear sky since.']], 0.32, 0.55);
    const third = caption(pin, 'high', [['big', 'Look, it is easing.'], ['text', 'The house is just past the palms.']], 0.63, 0.86);
    const dock = el('div', 'dock');
    dock.append(el('p', 'chip hint', 'Tap the water'));
    pin.append(dock);
    let touched = false;
    onTap(pin, (event) => {
      const spot = onLevel(event, camera, 0);
      if (!spot || Math.abs(spot.x) > CANAL || spot.distanceTo(camera.position) > 60) return;
      touched = true;
      water.touch(spot.x, spot.z, 1.5);
      sound.drop();
      // Whatever stands close by takes off.
      for (const egret of egrets) if (Math.hypot(egret.x - spot.x, egret.z - spot.z) < 14 && !egret.away) egret.away = 0.01;
    });

    let last = START;
    let speed = 0;
    return ({ p, dt, time }) => {
      const z = clamp(camera.position.z - AHEAD, LANDING.z, START);
      speed = ease(speed, Math.abs(z - last) / Math.max(dt, 0.001), 4, dt);
      last = z;
      const near = 1 - ramp(LANDING.z, LANDING.z + 17, z);
      const x = mix(Math.sin(z * 0.045) * 0.9, LANDING.x, near);
      const swell = calm() ? 0 : 1;
      vessel.position.set(x, 0.06 + (Math.sin(time * 1.1) * 0.025 + Math.sin(time * 0.63 + 1) * 0.02) * swell, z);
      vessel.rotation.set(Math.sin(time * 0.95 + 0.6) * 0.01 * swell, mix(-Math.cos(z * 0.045) * 0.045, 0.05, near), Math.sin(time * 0.8) * 0.024 * swell);
      umbrella.step(1, 0.1, dt);
      umbrella.top.rotation.y = Math.sin(time * 0.3) * 0.2;
      water.setBoat(x, z - 3.2, p > -0.4 && p < 1.1 ? clamp(0.12 + speed * 0.2) : 0);

      egrets.forEach((egret, i) => {
        if (camera.position.z - egret.z < 21 || egret.away > 0) egret.away += dt;
        const run = egret.away, side = Math.sign(egret.x);
        birds.put(i, egret.x + side * run * run * 0.7, BANK + 0.2 + Math.max(0, run - 0.25) ** 1.3 * 1.5, egret.z - run * 2.4, -side * Math.min(1, run) * 0.9, run ? time * 11 + egret.seed : 1.35);
      });
      birds.visible = p < 1.1;

      first(p); second(p); third(p);
      show(dock, p > 0.08 && p < 0.8 && !touched);
    };
  },
};
