import { InstancedMesh, MeshStandardMaterial, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { turned } from '../kit/masonry.ts';
import { ease, ramp } from '../kit/math.ts';
import { caption, el, show } from '../ui/page.ts';
import { longDate, moment, wedding, weekday } from '../wedding.ts';
import { shoreHeight } from '../world/ghat.ts';
import { at } from '../world/mandir.ts';
import { EDGE } from '../world/plan.ts';
import type { Chapter } from './types.ts';

/** The numbers, five lamps wide and seven steps high. */
const DIGITS = ['01110 10001 10011 10101 11001 10001 01110', '00100 01100 00100 00100 00100 00100 01110', '01110 10001 00001 00110 01000 10000 11111', '11110 00001 00001 01110 00001 00001 11110', '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110', '00110 01000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 01000 01000 01000', '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00010 01100'].map((d) => d.replaceAll(' ', ''));
const STEP = 1 / 3;
/** How far out on the river the guest stands when the numbers are read. */
const EYE = 61;
/** Nine numerals: three for the days, and two each for hours, minutes and seconds. */
const GROUPS = [['days', 3], ['hours', 2], ['minutes', 2], ['seconds', 2]] as const;

/** From the river, the time that is left is written on the steps in burning lamps, with the mandir above it. */
export const ginti: Chapter = {
  id: 'ginti',
  title: 'The countdown',
  screens: 7,
  camera: [
    // Down the side stair, out over the ghat, and round to look back at the mandir with its first lamps.
    { at: 0.09, position: [25, 9.2, -1], lookAt: [60, 6.8, 1] },
    { at: 0.21, position: [40, 8, 2], lookAt: [58, 6.8, 17] },
    { at: 0.32, position: [52.5, 7, 13], lookAt: [51, 8, 40] },
    { at: 0.45, position: [58.6, 6.4, 21], lookAt: [6, 13, -2], narrow: { position: [62, 6.6, 24], lookAt: [6, 12, -2] } },
    { at: 0.64, position: [61.4, 6, 2.2], lookAt: [30, 6.7, 0], narrow: { position: [63, 6, 0.6], lookAt: [30, 6.6, 0] } },
    { at: 0.87, position: [60.6, 5.9, 0], lookAt: [30, 6.8, 0], narrow: { position: [62.4, 6, 0], lookAt: [30, 6.7, 0] } },
  ],
  stops: [{ at: 0.73, label: 'See the countdown', walk: 17 }],
  build({ group, pin, camera, shift, narrow, sound, lamps }) {
    // All those flames together light the steps they stand on.
    const lights = [-4.6, 4.6].map((z) => lamps.add(new Vector3(EDGE.x + 12.4, 6.2, z), '#ff9a48', 13));
    const lampsEach = 35, total = 9 * lampsEach, fire = new Flames(total), clay = turned([[0.001, 0.012], [0.03, 0.012], [0.062, 0.045], [0.066, 0.045], [0.04, 0], [0.001, 0]], 9, true), bowls = new InstancedMesh(clay, new MeshStandardMaterial({ color: '#b4552c', roughness: 0.9 }), total);
    group.add(fire, bowls);
    for (let i = 0; i < total; i++) fire.light(0, 0, 0, 0.21, 0);
    const marks = GROUPS.map(() => new Vector3());
    let upright: boolean | undefined;
    const lay = (tall: boolean) => {
      upright = tall;
      // On a wide screen everything stands on one flight; on an upright one the days and hours take the upper flight.
      const rows = tall ? [[0, 1], [2, 3]] : [[0, 1, 2, 3]];
      let digit = 0;
      rows.forEach((groups, r) => {
        const gap = tall ? (r ? 0.205 : 0.245) : 0.245, columns = groups.reduce((sum, g) => sum + GROUPS[g][1] * 6 - 1, 0) + (groups.length - 1) * 4, first = tall && !r ? 0 : 9;
        let column = 0;
        for (const g of groups) {
          const start = column;
          for (let k = 0; k < GROUPS[g][1]; k++, digit++) {
            for (let i = 0; i < lampsEach; i++) {
              // Steps further from the guest look narrower, so there the lamps stand further apart: seen from the river the numbers are upright.
              const out = first + (3 + Math.floor(i / 5) + 0.42) * STEP, x = EDGE.x + out, z = ((columns - 1) / 2 - column - (i % 5)) * gap * ((EYE - x) / (EYE - EDGE.x - first - 2.1)), y = shoreHeight(out), n = digit * lampsEach + i;
              fire.move(n, x, y + 0.045, z);
              bowls.setMatrixAt(n, at(x, y, z, 1.15));
            }
            column += 6;
          }
          const out = tall ? first + 11.4 * STEP : first - 0.1;
          marks[g].set(EDGE.x + out, shoreHeight(out), ((columns - 1) / 2 - (start + column - 2) / 2) * gap);
          column += 3;
        }
      });
      bowls.instanceMatrix.needsUpdate = true;
      bowls.computeBoundingSphere();
    };
    const words = caption(pin, 'high', [['title', `Until ${wedding.countName}`], ['text', `${weekday}, ${longDate}`]], 0.52, 0.93);
    const names = GROUPS.map(([name]) => { const label = el('span', 'unit', name); pin.append(label); return label; });
    // A browser takes a moment over the first soft shadow it draws under words. That moment is spent here, during the opening.
    const first = el('span', 'unit first', 'days');
    document.body.append(first);
    setTimeout(() => first.remove(), 1500);
    const clock = el('p', 'hidden');
    clock.setAttribute('role', 'timer');
    pin.append(clock);
    const done = el('p', 'sheet done', `The day is here. Come and join us.`);
    pin.append(done);
    const spot = new Vector3(), now = Array.from({ length: total }, () => 0);
    let shown = '', told = '';
    return ({ p, dt }) => {
      if (upright !== narrow()) lay(narrow());
      words(p);
      const on = p > 0.54 && p < 0.93, left = Math.max(0, moment - Date.now()), s = Math.floor(left / 1000);
      // A window between upright and wide steps back until all nine numerals fit.
      if (!narrow()) shift.x += Math.max(0, 1.62 - camera.aspect) * 11 * ramp(0.45, 0.64, p) * (1 - ramp(0.87, 1, p));
      const text = [String(Math.min(999, Math.floor(s / 86400))).padStart(3, '0'), ...[Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((v) => String(v).padStart(2, '0'))].join('');
      if (on && text !== shown && shown) sound.flame();
      shown = on ? text : '';
      const wave = ramp(0.52, 0.7, p) * 1.25;
      for (const light of lights) light.intensity = 26 * Math.min(1, wave) * (1 - ramp(0.98, 1.25, p));
      for (let i = 0; i < total; i++) {
        const wanted = p > 0.48 && p < 1.35 && DIGITS[Number(text[Math.floor(i / lampsEach)])][i % lampsEach] === '1' && (i % lampsEach) / 90 + Math.floor(i / lampsEach) / 12 < wave ? 1 : 0;
        if (Math.abs(now[i] - wanted) > 0.002) { now[i] = ease(now[i], wanted, wanted ? 9 : 6, dt); fire.setLit(i, now[i] < 0.004 ? 0 : now[i]); }
      }
      names.forEach((label, g) => {
        const below = narrow();
        label.classList.toggle('on', on && left > 0);
        if (!on) return;
        spot.copy(marks[g]).project(camera);
        label.style.transform = `translate(-50%, ${below ? 0 : -100}%) translate(${((spot.x + 1) / 2) * window.innerWidth}px, ${((1 - spot.y) / 2) * window.innerHeight}px)`;
      });
      show(done, on && left === 0);
      const spoken = `${Number(text.slice(0, 3))} days, ${Number(text.slice(3, 5))} hours and ${Number(text.slice(5, 7))} minutes until ${wedding.countName}`;
      if (spoken !== told) clock.textContent = told = spoken;
    };
  },
};
