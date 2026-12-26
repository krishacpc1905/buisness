import {
  BoxGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, AdditiveBlending,
} from 'three';
import { Flames } from '../kit/fire.ts';
import { Marigolds } from '../kit/flowers.ts';
import { palms } from '../kit/garden.ts';
import { columnShape, Masonry, turned } from '../kit/masonry.ts';
import { clamp, ease, random, ramp } from '../kit/math.ts';
import { PetalBurst } from '../kit/petals.ts';
import { diyaShape } from '../kit/props.ts';
import { rangoli } from '../kit/textures.ts';
import { button, caption, el, onTap, pick, show } from '../ui/page.ts';
import { GROUND } from '../world/palace.ts';
import type { Chapter } from './types.ts';

const LINTEL = GROUND + 4.86;
const LEAF = { width: 2.08, height: 4.82 };

/** One strand of the toran: a chain of flowers that hangs, sways and settles. */
class Strand {
  points: Vector3[];
  #before: Vector3[];
  constructor(readonly top: Vector3, count: number, readonly gap: number) {
    this.points = Array.from({ length: count }, (_, i) => top.clone().setY(top.y - i * gap));
    this.#before = this.points.map((p) => p.clone());
  }
  push(force: number, sideways: number) {
    this.points.forEach((p, i) => p.add(new Vector3(sideways * i * 0.012, 0, force * i * 0.02)));
  }
  step(time: number) {
    const breeze = Math.sin(time * 1.3 + this.top.x * 0.8) * 0.00045 + Math.sin(time * 3.1 + this.top.x * 2) * 0.0002;
    this.points.forEach((p, i) => {
      if (!i) return;
      const old = this.#before[i];
      const vx = (p.x - old.x) * 0.982;
      const vy = (p.y - old.y) * 0.982;
      const vz = (p.z - old.z) * 0.982;
      old.copy(p);
      p.set(p.x + vx + breeze, p.y + vy - 0.0027, p.z + vz + breeze * 0.7);
    });
    for (let pass = 0; pass < 4; pass++) for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      const d = b.clone().sub(a);
      const slack = (d.length() - this.gap) / d.length();
      if (i === 1) b.addScaledVector(d, -slack);
      else {
        a.addScaledVector(d, slack * 0.5);
        b.addScaledVector(d, -slack * 0.5);
      }
    }
  }
}

export const gate: Chapter = {
  id: 'gate',
  title: 'The palace gate',
  hour: 8.4,
  screens: 5,
  daylight: [[0, 1], [0.6, 1], [0.68, 0.75], [0.76, 1], [1, 1]],
  reach: [2.2, 1],
  again: 9.15,
  camera: [
    { at: 0.17, position: [0, 3.9, 10.2], lookAt: [0, 6.9, 0], narrow: { position: [0, 3.9, 12.6], lookAt: [0, 6.2, 0] } },
    { at: 0.5, position: [0, 3.8, 9.2], lookAt: [0, 6.5, 0], narrow: { position: [0, 3.8, 11.6], lookAt: [0, 5.9, 0] } },
    { at: 0.66, position: [0, 3.35, -1.5], lookAt: [0, 3.9, -14] },
    { at: 0.76, position: [0, 3.35, -9.4], lookAt: [0.2, 3.9, -18] },
    { at: 1, position: [4.4, 3.35, -17.5], lookAt: [0.6, 3.5, -28] },
  ],
  build({ group, pin, kit, lamps, sound, camera, guest, calm }) {
    // Two leaves of studded teak, hung from the sides.
    const leaves = [-1, 1].map((side) => {
      const leaf = new Group();
      const m = new Masonry();
      const x = (-side * LEAF.width) / 2;
      m.box(kit.teak, LEAF.width, LEAF.height, 0.14, x, 0, 0);
      for (const y of [0.45, 1.75, 3.05, 4.3]) m.box(kit.shade, LEAF.width, 0.13, 0.03, x, y, 0.08);
      const stud = new SphereGeometry(0.055, 12, 8).scale(1, 1, 0.75);
      const small = new SphereGeometry(0.022, 8, 6);
      for (let row = 0; row < 15; row++) for (let i = 0; i < 5; i++) {
        const strap = [0.515, 1.815, 3.115, 4.365].find((y) => Math.abs(y - (0.19 + row * 0.325)) < 0.12);
        const y = strap ?? 0.19 + row * 0.325;
        const sx = x - LEAF.width / 2 + 0.24 + i * 0.4;
        m.add(kit.gold, stud, sx, y, strap ? 0.1 : 0.075, 0, strap ? 1.25 : 1);
        if (strap && i < 4) m.add(kit.gold, small, sx + 0.2, y, 0.1);
      }
      const inner = -side * (LEAF.width - 0.24);
      m.add(kit.gold, turned([[0.13, 0], [0.12, 0.03], [0.06, 0.05], [0.04, 0.09], [0.001, 0.1]], 20).rotateX(Math.PI / 2), inner, 2.45, 0.08);
      m.add(kit.gold, new TorusGeometry(0.15, 0.021, 10, 28), inner, 2.29, 0.15);
      m.finish(leaf);
      leaf.position.set(side * LEAF.width, GROUND + 0.02, 0.05);
      group.add(leaf);
      return leaf;
    });

    // The toran across the lintel, with mango leaves above it.
    const strands = Array.from({ length: 19 }, (_, i) => {
      const x = -2.05 + (i * 4.1) / 18;
      const length = [6, 8, 7, 10, 9, 11, 10, 12, 11, 14, 11, 12, 10, 11, 9, 10, 7, 8, 6][i];
      return new Strand(new Vector3(x, LINTEL - 0.06, 0.52), length, 0.105);
    });
    const hanging = new Marigolds();
    const beads: { strand: Strand; i: number }[] = [];
    strands.forEach((strand) => strand.points.forEach((p, i) => {
      hanging.add(p.x, p.y, p.z, i === strand.points.length - 1 ? 0.085 : 0.062, i % 4 === 3 ? '#e2300c' : undefined);
      beads.push({ strand, i });
    }));
    const toran = hanging.finish(group);
    toran.frustumCulled = false;
    const turns = beads.map((_, i) => { const m = new Matrix4(); toran.getMatrixAt(i, m); return new Quaternion().setFromRotationMatrix(m.clone().scale(new Vector3(1, 1, 1).divideScalar(m.getMaxScaleOnAxis()))); });

    const still = new Marigolds();
    still.garland(new Vector3(-2.15, LINTEL + 0.02, 0.5), new Vector3(2.15, LINTEL + 0.02, 0.5), 0, 0.085);
    const high = GROUND + 8.55;
    for (let i = 0; i < 4; i++) still.garland(new Vector3(-3.6 + i * 1.8, high, 1.95), new Vector3(-1.8 + i * 1.8, high, 1.95), 0.42, 0.06, i % 2 ? '#e2300c' : undefined);
    for (let i = 0; i < 5; i++) still.add(-3.6 + i * 1.8, high, 1.98, 0.17, '#ff7a10');
    for (const s of [-1, 1]) {
      for (let y = 0; y < 62; y++) still.add(s * 3.75, high - 0.2 - y * 0.098, 1.97, 0.058, y % 9 < 2 ? '#ffb01f' : '#e8420c');
      still.garland(new Vector3(s * 4.4, GROUND + 3.4, 1.72), new Vector3(s * 5.5, GROUND + 3.4, 1.72), 0.3, 0.05);
    }
    still.finish(group);
    const leafShape = new PlaneGeometry(0.17, 0.34, 2, 3).translate(0, -0.14, 0);
    const lp = leafShape.getAttribute('position');
    for (let i = 0; i < lp.count; i++) lp.setXYZ(i, lp.getX(i) * Math.sin(Math.PI * clamp((lp.getY(i) + 0.33) / 0.38, 0.03, 0.97)) ** 0.8, lp.getY(i), Math.abs(lp.getX(i)) * 0.5);
    leafShape.computeVertexNormals();
    const mango = new InstancedMesh(leafShape, kit.leaf, 40);
    const r = random(9);
    for (let i = 0; i < 40; i++) {
      mango.setMatrixAt(i, new Matrix4().makeRotationZ((r() - 0.5) * 0.7).setPosition(-2.12 + i * 0.109, LINTEL + 0.14, 0.47 + r() * 0.05));
    }
    group.add(mango);

    // Painted vines up the sides and over the top.
    const vine = (length: number, x: number, y: number, up: boolean) => {
      const strip = new PlaneGeometry(length, 0.42);
      const uv = strip.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (length / 1.7));
      const mesh = new Mesh(strip, kit.fresco);
      mesh.position.set(x, y, 1.62);
      if (up) mesh.rotation.z = Math.PI / 2;
      mesh.receiveShadow = true;
      group.add(mesh);
    };
    for (const s of [-1, 1]) vine(8.3, s * 3.18, GROUND + 4.25, true);
    vine(6.78, 0, GROUND + 8.62, false);

    // Lanterns, rangoli and lamps on the landing.
    const m = new Masonry();
    const flames = new Flames(40);
    for (const s of [-1, 1]) {
      m.box(kit.shade, 0.05, 0.05, 0.7, s * 3.75, GROUND + 3.55, 2.1);
      m.add(kit.brass, new CylinderGeometry(0.012, 0.012, 0.45, 5), s * 3.75, GROUND + 3.32, 2.42);
      m.add(kit.gold, turned([[0.001, 0.52], [0.05, 0.47], [0.19, 0.4], [0.2, 0.37], [0.001, 0.37]], 6, true), s * 3.75, GROUND + 2.6, 2.42);
      m.add(kit.gold, turned([[0.001, 0], [0.17, 0], [0.19, 0.03], [0.001, 0.04]], 6, true), s * 3.75, GROUND + 2.6, 2.42);
      for (let k = 0; k < 6; k++) m.box(kit.gold, 0.016, 0.36, 0.016, s * 3.75 + Math.cos((k * Math.PI) / 3) * 0.165, GROUND + 2.62, 2.42 + Math.sin((k * Math.PI) / 3) * 0.165);
      flames.light(s * 3.75, GROUND + 2.66, 2.42, 0.17);
      for (let i = -1; i <= 1; i++) {
        m.add(kit.brass, diyaShape, s * 4.95 + i * 0.32, GROUND + 0.84, 1.76, 0, 0.11);
        flames.light(s * 4.95 + i * 0.32, GROUND + 0.9, 1.76, 0.09);
      }
      // Marigold pots either side of the steps.
      m.box(kit.trim, 0.8, 0.45, 0.8, s * 2.75, GROUND, 3.9);
      m.add(kit.brass, turned([[0.001, 0], [0.2, 0], [0.33, 0.22], [0.27, 0.44], [0.32, 0.5], [0.29, 0.5], [0.001, 0.42]], 20), s * 2.75, GROUND + 0.45, 3.9);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      m.add(kit.brass, diyaShape, Math.cos(a) * 1.72, GROUND + 0.01, 3.3 + Math.sin(a) * 1.3, 0, 0.1);
      flames.light(Math.cos(a) * 1.72, GROUND + 0.07, 3.3 + Math.sin(a) * 1.3, 0.09);
    }
    const pots = new Marigolds();
    for (const s of [-1, 1]) for (let i = 0; i < 44; i++) {
      const a = r() * 7;
      const up = r();
      const d = Math.sqrt(1 - up * up) * 0.36;
      pots.add(s * 2.75 + Math.cos(a) * d, GROUND + 0.92 + up * 0.34, 3.9 + Math.sin(a) * d, 0.075);
    }
    pots.finish(group);
    group.add(flames);
    const powder = new Mesh(new PlaneGeometry(2.9, 2.2), new MeshStandardMaterial({ map: rangoli(), transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    powder.rotation.x = -Math.PI / 2;
    powder.position.set(0, GROUND + 0.012, 3.3);
    powder.receiveShadow = true;
    group.add(powder);

    // The courtyard: a fountain with two bowls, planted beds and palms.
    const f = { x: 0, y: GROUND, z: -18 };
    m.add(kit.trim, turned([[2.35, 0], [2.4, 0.1], [2.25, 0.2], [2.25, 0.5], [2.4, 0.6], [2.4, 0.68], [2.12, 0.68], [2.1, 0.3], [0.001, 0.3]], 8, true), f.x, f.y, f.z, Math.PI / 8);
    m.add(kit.trim, columnShape, f.x, f.y + 0.3, f.z, 0, [1.6, 1.05, 1.6]);
    const bowl = turned([[0.001, 0], [0.3, 0.02], [0.75, 0.14], [1, 0.32], [1.04, 0.36], [0.96, 0.36], [0.7, 0.22], [0.001, 0.14]], 36);
    m.add(kit.trim, bowl, f.x, f.y + 1.3, f.z, 0, 1.25);
    m.add(kit.trim, columnShape, f.x, f.y + 1.45, f.z, 0, [1.05, 0.75, 1.05]);
    m.add(kit.trim, bowl, f.x, f.y + 2.15, f.z, 0, 0.68);
    m.add(kit.gold, turned([[0.09, 0], [0.12, 0.08], [0.04, 0.2], [0.07, 0.28], [0.001, 0.42]], 12), f.x, f.y + 2.3, f.z);
    for (const sx of [-1, 1]) for (const z of [-12, -24]) {
      m.box(kit.trim, 2.6, 0.42, 2.6, sx * 8, GROUND, z);
      m.box(kit.leaf, 2.2, 0.3, 2.2, sx * 8, GROUND + 0.35, z);
    }
    m.finish(group);
    palms(group, [[-8, GROUND + 0.4, -12, 4.6], [8, GROUND + 0.4, -12, 5.3], [-8, GROUND + 0.4, -24, 5.4], [8, GROUND + 0.4, -24, 4.7]]);

    const clock = { value: 0 };
    const water = new MeshStandardMaterial({ color: '#7fa6b4', roughness: 0.08, metalness: 0.3 });
    for (const [radius, y] of [[2.12, 0.6], [1.19, 1.68], [0.64, 2.35]]) {
      const pool = new Mesh(new CylinderGeometry(radius, radius, 0.02, 32), water);
      pool.position.set(f.x, f.y + y, f.z);
      group.add(pool);
    }
    const sheet = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { time: clock },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float time;
        float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
        void main() {
          float strand = vUv.x * 150.0;
          float id = floor(strand);
          float thin = smoothstep(0.5, 0.05, abs(fract(strand) - 0.5));
          float run = fract(vUv.y * (0.7 + hash(id) * 0.5) + time * (0.9 + hash(id + 7.0) * 0.5) + hash(id + 3.0));
          float torn = mix(0.55, smoothstep(0.25, 0.8, run), smoothstep(0.95, 0.4, vUv.y));
          gl_FragColor = vec4(vec3(0.75, 0.86, 0.92) * thin * torn * 0.26, 1.0);
        }`,
    });
    for (const [r0, r1, y, h] of [[1.3, 1.48, 0.62, 1.12], [0.7, 0.84, 1.7, 0.7]]) {
      const fall = new Mesh(new CylinderGeometry(r0, r1, h, 48, 1, true), sheet);
      fall.position.set(f.x, f.y + y + h / 2, f.z);
      group.add(fall);
    }

    const petals = new PetalBurst(1100, ['#ff7a10', '#f2470c', '#ffb01f', '#d92c10'], GROUND, 0.075);
    group.add(petals.mesh);

    const lantern = [-1, 1].map((s) => lamps.add(new Vector3(s * 3.75, GROUND + 2.8, 2.9), '#ffb060', 6));

    const title = caption(pin, 'top dark', [['caps', 'Chapter two'], ['title', 'The Palace Gate']], 0.1, 0.3);
    const line = caption(pin, 'low', [['big', 'In Mewar, every door opens to a blessing.']], 0.14, 0.36);
    const welcome = caption(pin, 'top', [['big', 'Padharo mhare des.'], ['text', guest ? `Welcome to our home, ${guest}.` : 'Welcome to our home.']], 0.6, 0.8);
    const dock = el('div', 'dock');
    dock.append(button('chip', 'Touch the marigolds to open the doors', () => open()));
    pin.append(dock);

    let opened = false;
    let swing = 0;
    const open = () => {
      strands.forEach((strand) => strand.push(3.5 + Math.random() * 3, (Math.random() - 0.5) * 5));
      for (const strand of strands) petals.throw(strand.points[strand.points.length >> 1], 0.3, new Vector3(0, 0.6, 2.6), 1.7, opened ? 8 : 22);
      sound.bell(1, 1);
      setTimeout(() => sound.bell(0.8, 0.8), 420);
      opened = true;
    };
    const target = new Mesh(new BoxGeometry(4.4, 5.2, 0.5));
    target.position.set(0, GROUND + 2.6, 0.3);
    target.updateMatrixWorld();
    onTap(pin, (event) => { if (swing < 0.9 && pick(event, camera, [target]).length) open(); });

    const matrix = new Matrix4();
    let carry = 0;
    return ({ p, dt, time }) => {
      clock.value = time;
      if (p > 0.38 && p < 0.7 && !opened) open();
      if (p < -0.2) opened = false;
      // Heavy leaves: they follow with a lag, whether the guest taps or scrolls.
      swing = calm() ? Number(opened) : ease(swing, opened ? 1 : 0, 1.15, dt);
      leaves.forEach((leaf, i) => { leaf.rotation.y = (i ? 1 : -1) * swing * -1.62; });
      lantern.forEach((lamp) => { lamp.intensity = 3 * ramp(-0.6, 0, p) * (1 - ramp(0.7, 0.9, p)); });

      if (p > -0.7 && p < 0.72) {
        carry = Math.min(carry + dt, 0.05);
        while (carry > 1 / 60) {
          strands.forEach((strand) => strand.step(time));
          carry -= 1 / 60;
        }
        beads.forEach(({ strand, i }, n) => {
          const size = i === strand.points.length - 1 ? 0.085 : 0.062;
          toran.setMatrixAt(n, matrix.compose(strand.points[i], turns[n], new Vector3(size, size, size)));
        });
        toran.instanceMatrix.needsUpdate = true;
      }
      title(p); line(p); welcome(p);
      show(dock, p > 0.06 && p < 0.42 && !opened);
    };
  },
};
