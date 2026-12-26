import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Euler, Group, InstancedMesh, Matrix4,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, TubeGeometry, Vector3,
} from 'three';
import { Birds } from '../kit/birds.ts';
import { Flames } from '../kit/fire.ts';
import { diyaShape, urliShape } from '../kit/props.ts';
import { Marigolds } from '../kit/flowers.ts';
import { Masonry } from '../kit/masonry.ts';
import type { Kit } from '../kit/materials.ts';
import { clamp, ease, ramp, random } from '../kit/math.ts';
import { caption, el, onDrag, show } from '../ui/page.ts';
import type { Chapter } from './types.ts';

/** Where the boat comes to rest at the foot of the water steps. */
const LANDING = 15.6;
const LENGTH = 5.4;

const beam = (t: number) => 0.78 * (1 - Math.abs(t) ** 2.4) ** 0.62;
const rim = (t: number) => 0.42 + 0.75 * Math.abs(t) ** 3.2;
const keel = (t: number) => -0.3 + 0.95 * t ** 4;

function hull(shrink: number) {
  const along = 40;
  const round = 14;
  const position: number[] = [];
  const index: number[] = [];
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

export function buildBoat(kit: Kit) {
  const boat = new Group();
  const wood = new MeshStandardMaterial({ map: kit.darkWood.map, color: '#a8714c', roughness: 0.55, side: DoubleSide });
  const m = new Masonry();
  m.add(wood, hull(0));
  m.add(wood, hull(0.05));
  for (const s of [-1, 1]) {
    const edge = new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
      const t = (i / 24) * 2 - 1;
      return new Vector3(s * beam(t), rim(t) + 0.01, (t * LENGTH) / 2);
    }));
    m.add(kit.brass, new TubeGeometry(edge, 48, 0.028, 6));
  }
  for (const z of [-1.35, 0.1, 1.5]) m.box(wood, beam((z * 2) / LENGTH) * 1.92, 0.05, 0.34, 0, 0.2, z);
  m.box(kit.velvet, 1.1, 0.09, 0.3, 0, 0.25, -1.35);
  m.box(wood, 0.9, 0.03, 3.6, 0, -0.08, 0);
  m.add(kit.brass, urliShape, 0, 0.36, -1.35, 0, 0.21);
  m.add(kit.brass, diyaShape, 0, 1.1, -LENGTH / 2 + 0.14, 0, 0.1);
  m.finish(boat);
  const flowers = new Marigolds();
  const edgePoint = (t: number, s: number) => new Vector3(s * (beam(t) + 0.02), rim(t) + 0.02, (t * LENGTH) / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) flowers.garland(edgePoint(-0.97 + i * 0.27, s), edgePoint(-0.7 + i * 0.27, s), 0.1, 0.036);
  const r = random(3);
  for (let i = 0; i < 38; i++) {
    const a = r() * 7;
    const d = Math.sqrt(r()) * 0.17;
    flowers.add(Math.cos(a) * d, 0.42 + r() * 0.05, -1.35 + Math.sin(a) * d, 0.036);
  }
  flowers.finish(boat);
  return boat;
}

export const boat: Chapter = {
  id: 'boat',
  title: 'The arrival',
  hour: 7.25,
  screens: 4,
  reach: [0.6, 12],
  camera: [
    { at: 0.7, position: [0, 2.5, 46], lookAt: [0, 8.2, 0] },
    { at: 1, position: [0, 2.5, 20], lookAt: [0, 7, 0] },
  ],
  build({ group, pin, kit, camera, shift, turn, calm, narrow }) {
    const vessel = buildBoat(kit);
    const flames = new Flames(1);
    flames.light(0, 1.17, -LENGTH / 2 + 0.14, 0.1);
    vessel.add(flames);
    group.add(vessel);

    // Egrets rest on the water and lift as the boat comes near.
    const r = random(21);
    const egrets = Array.from({ length: 8 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (5 + r() * 12), z: 35 + r() * 62, away: 0, seed: r() * 9,
    }));
    const birds = new Birds(egrets.length, 0.55, '#fffdf6');
    group.add(birds);

    // Patang kites over the palace.
    const kite = new BufferGeometry();
    kite.setAttribute('position', new BufferAttribute(new Float32Array([0, 1, 0, -0.8, 0, 0.12, 0, -1, 0, 0, 1, 0, 0, -1, 0, 0.8, 0, 0.12, 0, -0.9, 0, -0.22, -1.35, 0, 0.22, -1.35, 0]), 3));
    kite.computeVertexNormals();
    const kites = new InstancedMesh(kite, new MeshBasicMaterial({ side: DoubleSide }), 14);
    kites.frustumCulled = false;
    for (let i = 0; i < 14; i++) kites.setColorAt(i, new Color(['#e8432b', '#f3a11f', '#2f8f6b', '#d62f78', '#3c62b4'][i % 5]));
    group.add(kites);
    const matrix = new Matrix4();
    const spin = new Quaternion();

    const first = caption(pin, 'top', [['caps', 'Chapter one'], ['title', 'The Arrival']], 0.0, 0.2);
    const second = caption(pin, 'top', [['big', 'Every love story needs a journey.']], 0.23, 0.45);
    const third = caption(pin, 'top', [['big', 'Ours crosses the water to a palace of white marble.']], 0.48, 0.75);
    const dock = el('div', 'dock');
    dock.append(el('p', 'chip', 'Drag to look around'));
    pin.append(dock);

    const look = { x: 0, y: 0, used: false };
    let held = false;
    onDrag(pin, (dx) => {
      held = true;
      look.used ||= Math.abs(dx) > 2;
      look.x = clamp(look.x + (dx / window.innerWidth) * 1.5, -0.95, 0.95);
    }, () => { held = false; });

    let last = 0;
    let speed = 0;
    const wind = new Vector3();
    return ({ p, dt, time }) => {
      const z = Math.max(LANDING, camera.position.z - 1.35);
      speed = ease(speed, Math.abs(z - last) / Math.max(dt, 0.001), 4, dt);
      last = z;
      const swell = calm() ? 0 : 1;
      const heave = (Math.sin(time * 1.1) * 0.05 + Math.sin(time * 0.63 + 1) * 0.04) * swell;
      const roll = Math.sin(time * 0.8) * 0.022 * swell;
      const pitch = Math.sin(time * 0.95 + 0.6) * 0.016 * swell;
      vessel.position.set(0, 0.16 + heave, z);
      vessel.rotation.set(pitch, 0, roll);
      vessel.visible = p > -0.35;
      const aboard = ramp(LANDING + 1, LANDING + 3, camera.position.z);
      shift.y += heave * aboard;
      if (!held) look.x = ease(look.x, 0, 0.8, dt);
      turn.x += look.x * aboard;
      turn.y += pitch * 0.6 * aboard - (narrow() ? 0.02 : 0);
      group.userData.wake = clamp(0.25 + speed * 0.16) * aboard;
      group.userData.z = z;

      egrets.forEach((egret, i) => {
        if (camera.position.z - egret.z < 24 || egret.away > 0) egret.away += dt;
        const run = egret.away;
        const side = Math.sign(egret.x);
        birds.put(i, egret.x + side * run * run * 0.9, 0.16 + Math.max(0, run - 0.3) ** 1.35 * 1.5, egret.z - run * 2.6, -side * Math.min(1, run) * 0.9, run ? time * 11 + egret.seed : 1.35);
      });
      birds.visible = p < 1.1;
      kites.visible = p < 1.6;
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        wind.set(Math.sin(a) * 34 + Math.sin(time * 0.4 + a) * 2.4, 21 + (i % 5) * 3.2 + Math.cos(time * 0.55 + a) * 1.8, -4 + Math.cos(a) * 26);
        spin.setFromEuler(new Euler(0.4, Math.sin(a), Math.sin(time * 0.9 + a) * 0.45));
        kites.setMatrixAt(i, matrix.compose(wind, spin, new Vector3(0.62, 0.62, 0.62)));
      }
      kites.instanceMatrix.needsUpdate = true;

      first(p); second(p); third(p);
      show(dock, p > 0.02 && p < 0.72 && !look.used);
    };
  },
};
