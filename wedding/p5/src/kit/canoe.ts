import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Group, TubeGeometry, Vector3 } from 'three';
import { potShape } from '../world/house.ts';
import { Blooms, JASMINE, ORANGE } from './blooms.ts';
import { Flames } from './fire.ts';
import { lampShape, Masonry } from './masonry.ts';
import type { Kit } from './materials.ts';
import { random } from './math.ts';

const LENGTH = 7.4;
const beam = (t: number) => 0.6 * (1 - Math.abs(t) ** 2.3) ** 0.7;
const rim = (t: number) => 0.32 + 0.95 * Math.abs(t) ** 3.6;
const keel = (t: number) => -0.2 + 1.08 * Math.abs(t) ** 4.4;

function hull(shrink: number) {
  const along = 44, round = 14;
  const position: number[] = [], index: number[] = [];
  for (let i = 0; i <= along; i++) {
    const t = (i / along) * 2 - 1;
    for (let k = 0; k <= round; k++) {
      const a = (k / round - 0.5) * Math.PI;
      position.push(
        Math.sin(a) * Math.max(0.015, beam(t) - shrink),
        rim(t) + (keel(t) + shrink - rim(t)) * Math.cos(a) ** 0.8,
        (t * (LENGTH - shrink)) / 2,
      );
      if (i < along && k < round) {
        const n = i * (round + 1) + k;
        index.push(n, n + 1, n + round + 1, n + 1, n + round + 2, n + round + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A vallam: planks sewn with coir and black with fish oil, dressed for a wedding. Its bow points to -z. */
export function buildCanoe(kit: Kit) {
  const canoe = new Group();
  const m = new Masonry();
  m.add(kit.tarred, hull(0));
  m.add(kit.tarred, hull(0.045));
  for (const s of [-1, 1]) {
    const edge = new CatmullRomCurve3(Array.from({ length: 27 }, (_, i) => {
      const t = (i / 26) * 2 - 1;
      return new Vector3(s * beam(t), rim(t) + 0.01, (t * LENGTH) / 2);
    }));
    m.add(kit.carved, new TubeGeometry(edge, 52, 0.032, 6));
  }
  for (const z of [-2.1, -0.75, 0.75, 2.1]) m.box(kit.carved, beam((z * 2) / LENGTH) * 1.94, 0.045, 0.3, 0, 0.2, z);
  const silk = kit.silk('#b3261e');
  m.box(silk, 0.9, 0.1, 0.42, 0, 0.24, 0.75);
  m.box(silk, 0.9, 0.1, 0.42, 0, 0.24, -0.75);
  m.box(kit.plait, 0.86, 0.02, 3.4, 0, -0.06, 0);
  m.add(kit.brass, potShape, 0, -0.02, -1.75, 0, 0.3);
  m.add(kit.polished, lampShape, 0, rim(0.93) - 0.03, -LENGTH / 2 + 0.3, 0, 0.09);
  // A paddle, laid across the seats.
  m.beam(kit.teak, [0.34, 0.31, 2.7], [0.2, 0.34, -0.2], 0.045);
  m.beam(kit.teak, [0.36, 0.305, 3.1], [0.34, 0.31, 2.6], 0.17, 0.025);
  m.finish(canoe);
  const blooms = new Blooms();
  const at = (t: number, s: number) => new Vector3(s * (beam(t) + 0.03), rim(t) + 0.02, (t * LENGTH) / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) blooms.garland(at(-0.96 + i * 0.29, s), at(-0.67 + i * 0.29, s), 0.09, 0.032, i % 2 ? JASMINE : ORANGE);
  const r = random(3);
  for (let i = 0; i < 40; i++) {
    const a = r() * 7, d = Math.sqrt(r()) * 0.13;
    blooms.add(Math.cos(a) * d, 0.31 + (0.13 - d) * 0.6, -1.75 + Math.sin(a) * d, 0.036, ORANGE);
  }
  blooms.finish(canoe);
  const flames = new Flames(1);
  flames.light(0, rim(0.93) + 0.07, -LENGTH / 2 + 0.3, 0.08);
  canoe.add(flames);
  return canoe;
}
