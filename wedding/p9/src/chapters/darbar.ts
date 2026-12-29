import { Group, Mesh, Quaternion, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { lampShape } from '../kit/masonry.ts';
import { ramp } from '../kit/math.ts';
import { aarti, loadMurti } from '../kit/murti.ts';
import { PetalBurst } from '../kit/petals.ts';
import { button, caption, el, show } from '../ui/page.ts';
import { DARBAR, FLOOR as F } from '../world/plan.ts';
import { createDarbarShrine, glow, sunbeam } from '../world/shrines.ts';
import type { Chapter } from './types.ts';

/** Where each murti stands: left to right as the guest sees them, with Hanuman kneeling in front. */
const PLACES: Record<string, [x: number, y: number, z: number, turn: number]> = {
  laxman: [-1.62, 1.19, -0.3, 0.1], ram: [0, 1.19, -0.35, 0], sita: [1.5, 1.19, -0.3, -0.1], hanuman: [2.42, 0.57, 1.25, -0.62],
};

/** The curtain opens on Ram, Sita, Laxman and Hanuman, and at noon the sun touches Ram's forehead. */
export const darbar: Chapter = {
  id: 'darbar',
  title: 'Shri Ram Darbar',
  screens: 6,
  reach: [0.75, 0.32],
  camera: [
    { at: 0.06, position: [0, 11.78, 4.6], lookAt: [0, 12.3, -12] },
    { at: 0.24, position: [0, 11.8, -1.6], lookAt: [0, 12.5, -15], narrow: { position: [0, 11.8, 0.4], lookAt: [0, 12.3, -15] } },
    { at: 0.46, position: [0, 11.95, -7.6], lookAt: [0, 12.42, -16.6], narrow: { position: [0.2, 11.95, -3.4], lookAt: [0.42, 11.7, -16.6] } },
    { at: 0.72, position: [0.15, 12, -9], lookAt: [0.1, 12.5, -16.6], narrow: { position: [0.3, 12, -4.1], lookAt: [0.45, 11.75, -16.6] } },
    { at: 0.88, position: [0.2, 11.85, -4.9], lookAt: [3, 12.2, -14] },
  ],
  stops: [{ at: 0.62, label: 'Continue to the Ram Darbar', walk: 17, stay: 11 }],
  build({ group, pin, kit, loader, lamps, sound, waitFor, calm }) {
    const fire = new Flames(110), origin = new Vector3(0, F, DARBAR.z), shrine = createDarbarShrine(kit, fire, origin), room = new Group();
    room.add(shrine.group, fire);
    shrine.parda.position.set(0, F + 4.36, -7.78);
    group.add(room, shrine.parda);
    waitFor(Promise.all(Object.entries(PLACES).map(async ([name, [x, y, z, turn]]) => {
      const murti = await loadMurti(name, loader, kit.indoor);
      murti.scale.setScalar(name === 'hanuman' ? DARBAR.size * 0.96 : DARBAR.size);
      murti.position.set(x, y, z);
      murti.rotation.y = turn;
      shrine.group.add(murti);
    })));
    const key = lamps.add(new Vector3(-1.4, F + 4.2, DARBAR.z + 4.6), '#ffc58a', 13), low = lamps.add(new Vector3(1.9, F + 1.7, DARBAR.z + 3.1), '#ff9a4a', 9);

    // Surya Tilak: a beam of sunlight that finds the middle of Ram's forehead.
    const brow = new Vector3(0, F + 1.19 + 1.565 * DARBAR.size, DARBAR.z - 0.35 + 0.115 * DARBAR.size), window = new Vector3(4.9, F + 6.7, DARBAR.z + 2.6), along = window.clone().sub(brow);
    const beam = sunbeam(along.length(), 0.2, 0.022), spark = glow(0.26, '#ffd792');
    beam.mesh.position.copy(brow);
    beam.mesh.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()));
    spark.mesh.position.copy(brow).z += 0.03;
    room.add(beam.mesh, spark.mesh);

    // The aarti plate, which circles before the murtis when the guest asks for it.
    const plate = new Group(), wicks = new Flames(5), dish = new Mesh(lampShape, kit.goldIn);
    dish.scale.setScalar(0.2);
    plate.add(dish);
    const flames = Array.from({ length: 5 }, () => wicks.light(0, 0, 0, 0.085, 0));
    room.add(plate, wicks);
    const petals = new PetalBurst(900, ['#ff8a12', '#ffb70f', '#d8261f', '#ff9d0a', '#fff3dc'], F + 0.26, 0.062);
    group.add(petals.mesh);

    const words = caption(pin, 'low', [['title hindi', 'सियावर रामचन्द्र की जय'], ['text', 'Shri Ram with Sita Mata, Laxman ji beside him, and Hanuman ji at their feet.']], 0.45, 0.8);
    const dock = el('div', 'dock');
    let turning = 0, opened = false, showers = 0;
    dock.append(
      button('chip', 'Offer flowers', () => { showers = 1.6; sound.bell(0.6, 0.6); }),
      button('chip', 'Do aarti', () => { if (turning <= 0) { turning = 1; sound.bell(1, 0.9); } }),
    );
    pin.append(dock);
    return ({ p, dt, time }) => {
      words(p);
      show(dock, p > 0.5 && p < 0.8);
      const open = ramp(0.2, 0.42, p);
      shrine.setCurtain(open);
      room.visible = open > 0.001 && p < 1.25;
      if (open > 0.02 && !opened) { opened = true; if (p < 0.6) { sound.conch(); sound.bell(1.3, 0.7); } }
      if (open === 0) opened = false;
      const flicker = 0.94 + 0.06 * Math.sin(time * 8.3) * Math.sin(time * 5.1);
      if (p > 0) aarti.glow.value = open;
      key.intensity = open * 17 * flicker * (1 - ramp(0.95, 1.15, p));
      low.intensity = open * 7 * (0.92 + 0.08 * Math.sin(time * 7.1 + 2)) * (1 - ramp(0.95, 1.15, p));
      const sun = ramp(0.46, 0.58, p) * (1 - ramp(0.74, 0.84, p));
      beam.setPower(sun * 0.5);
      spark.setPower(sun * (0.75 + 0.1 * Math.sin(time * 2.3)));
      if (showers > 0) { showers -= dt; petals.throw(new Vector3((Math.random() - 0.5) * 4.4, F + 5.4, DARBAR.z + 0.9), 0.5, new Vector3(0, -0.2, 0.15), 0.55, Math.ceil(dt * 260)); }
      // Three slow circles, clockwise as the guest sees them.
      const was = turning;
      if (turning > 0) turning = Math.max(0, turning - dt / 9);
      const up = Math.min(1, (1 - turning) * 9, turning * 9) * (turning > 0 ? 1 : 0), a = (1 - turning) * Math.PI * 6, centre = plate.position.set(Math.sin(a) * 0.95, F + 2.25 - 0.5 * (1 - up) + Math.cos(a) * 0.55 * up, DARBAR.z + 3.4);
      plate.visible = wicks.visible = turning > 0;
      if (turning > 0) flames.forEach((i, k) => { const t = (k / 5) * Math.PI * 2; wicks.move(i, centre.x + Math.sin(t) * 0.135, centre.y + 0.21, centre.z + Math.cos(t) * 0.135); wicks.setLit(i, up); });
      if (!calm() && was > 0 && Math.floor(was * 14) !== Math.floor(turning * 14)) sound.bell(0.5, 0.45);
    };
  },
};
