import { Vector3, type Scene } from 'three';
import { random, ramp } from '../kit/math.ts';
import { Deepmala, shoreHeight, shorePoint, towerLamps } from './ghat.ts';
import { WALL } from './mandir.ts';
import { EDGE, FLOOR, GHAT, TERRACE } from './plan.ts';

/** All the oil lamps of the riverside: some burn every evening, and thousands more once the guest has replied. */
export function createFeast(scene: Scene, phone: boolean, towers: [x: number, z: number][]) {
  const r = random(77), evening: Vector3[] = [], night: Vector3[] = [];
  // On the mandir: the foot of its walls, its railings and its eaves.
  WALL.forEach(([ax, az], i) => {
    const [bx, bz] = WALL[(i + 1) % WALL.length], long = Math.hypot(bx - ax, bz - az), nx = (bz - az) / long, nz = -(bx - ax) / long, side = nx * (ax + bx) + nz * (az + bz + 4) > 0 ? 1 : -1;
    for (const [y, out, gap] of [[TERRACE + 0.02, 1.15, 0.75], [FLOOR + 6.72, 0.05, 0.6], [FLOOR + 1.04, -0.1, 0.8]]) {
      if (y === FLOOR + 1.04 && ((az + bz) / 2 < -7 || (az + bz) / 2 > 29.8 || (Math.abs(ax) > 18 && Math.abs((az + bz) / 2 + 1) < 0.2))) continue;
      for (let s = gap / 2; s < long; s += gap) evening.push(new Vector3(ax + ((bx - ax) * s) / long + nx * side * out, y, az + ((bz - az) * s) / long + nz * side * out));
    }
  });
  for (const [x, z] of towers) for (const p of towerLamps()) evening.push(new Vector3(p.x + x, p.y + TERRACE, p.z + z));
  // Along the steps. Where the countdown is written, the steps stay free.
  const row = (list: Vector3[], out: number, gap: number) => {
    const long = EDGE.z - EDGE.back + EDGE.x - EDGE.side, n = Math.round(long / gap);
    for (let i = 0; i < n; i++) {
      const [x, z] = shorePoint((i + 0.5 + (r() - 0.5) * 0.3) / n, out);
      if (x > EDGE.x - 1 && Math.abs(z) < 8.4 && out < GHAT.lower.from) continue;
      list.push(new Vector3(x, shoreHeight(out) + 0.03, z));
    }
  };
  row(evening, -0.4, 1.05); row(evening, 8.7, 1.05); row(evening, 20.7, 1.05);
  for (const out of phone ? [1.2, 3.2, 6, 10.2, 12.2, 15.5, 18, 22.2, 24.2] : [0.8, 1.8, 2.8, 3.8, 5.6, 7.2, 9.8, 10.8, 11.8, 14, 16, 18.4, 21.8, 22.8, 23.8]) row(night, out, phone ? 0.8 : 0.62);
  // And on the water, where the current takes them.
  for (let i = 0; i < (phone ? 500 : 1100); i++) { const x = 63.5 + r() ** 1.6 * 150, z = -120 + r() * 250; night.push(new Vector3(x, 0.1, z)); }
  const every = new Deepmala(evening, new Vector3(0, FLOOR, 30), 0.13), many = new Deepmala(night, new Vector3(86, 0, 0), 0.15);
  scene.add(every, many);
  let lit = 0, wanted = 0;
  return {
    count: night.length,
    /** Lights the river. `at once` skips the wave, for a guest who has already replied. */
    light(atOnce = false) { wanted = 1; if (atOnce) lit = 1; },
    get lit() { return lit; },
    update(hour: number, dt: number, view: number) {
      every.lit = ramp(18.55, 19.35, hour) + (hour < 6 ? 1 - ramp(5, 5.9, hour) : 0);
      lit = Math.min(wanted, lit + dt / 9);
      many.lit = hour > 18.6 ? lit : 0;
      every.setView(view);
      many.setView(view);
    },
  };
}
export type Feast = ReturnType<typeof createFeast>;
