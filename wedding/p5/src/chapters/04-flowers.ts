import { BufferAttribute, BufferGeometry, CircleGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { Masonry, tallLampShape } from '../kit/masonry.ts';
import { clamp, ease, random, ramp } from '../kit/math.ts';
import { PetalBurst } from '../kit/petals.ts';
import { surface } from '../kit/surface.ts';
import { button, caption, el, onLevel, onTap, show } from '../ui/page.ts';
import { potShape } from '../world/house.ts';
import { GROUND } from '../world/land.ts';
import type { Chapter } from './types.ts';

const AT = new Vector3(0, GROUND + 0.05, -11.4);
const RADIUS = 3.15;
const RINGS = 8;

const PAINT = { marigold: '#f28a12', deep: '#d9480f', yellow: '#f6c22b', white: '#f7f1e2', rose: '#d2306a', wine: '#7d1238', leaf: '#4d7a2a', violet: '#6b3f93' };

/** The colour of the carpet at a point: a lotus of sixteen petals inside rings, as it is drawn on the ground in chalk first. */
function pattern(r: number, a: number): keyof typeof PAINT {
  const t = r / RADIUS;
  const petal = (n: number, turn = 0) => Math.abs(Math.cos(((a + turn) * n) / 2));
  if (t < 0.11) return 'deep';
  if (t < 0.17) return 'yellow';
  if (t < 0.19 + 0.13 * petal(8)) return 'white';
  if (t < 0.36) return 'rose';
  if (t < 0.39) return 'yellow';
  if (t < 0.4 + 0.17 * petal(8, Math.PI / 8) ** 0.7) return t < 0.41 + 0.08 * petal(8, Math.PI / 8) ? 'deep' : 'marigold';
  if (t < 0.6) return 'wine';
  if (t < 0.63) return 'white';
  if (t < 0.64 + 0.15 * petal(16) ** 0.8) return 'yellow';
  if (t < 0.815) return 'leaf';
  if (t < 0.85) return 'white';
  const step = Math.floor(((a / (Math.PI * 2)) * 48 + 48) % 2);
  if (t < 0.93) return step ? 'violet' : 'rose';
  return 'marigold';
}

export const flowers: Chapter = {
  id: 'flowers',
  title: 'The flower carpet',
  hour: 10.1,
  screens: 5,
  reach: [1.2, 1.1],
  camera: [
    { at: 0.18, position: [0.3, 7.1, -5.4], lookAt: [0, 1.5, -11.2], narrow: { position: [0, 8.9, -5.6], lookAt: [0, 1.5, -11.0] } },
    { at: 0.72, position: [-0.4, 7.9, -6.0], lookAt: [0, 1.5, -11.6], narrow: { position: [0, 9.6, -6.0], lookAt: [0, 1.5, -11.2] } },
    { at: 0.9, position: [-6.4, 4.6, -13.6], lookAt: [-9.5, 3.4, -26] },
    { at: 1, position: [-10.6, 4.1, -18.0], lookAt: [-12.2, 3.8, -26] },
  ],
  build({ group, pin, kit, camera, sound, calm, phone }) {
    // A smooth round of red clay, laid the evening before.
    const bed = new Mesh(new CircleGeometry(RADIUS + 0.55, 64).rotateX(-Math.PI / 2), surface({ ...kit.texture('earth'), metres: 0.36, color: '#8a6250', soak: 0.35, depth: 0.5 }));
    bed.position.set(AT.x, AT.y - 0.012, AT.z);
    bed.receiveShadow = true;
    group.add(bed);

    // Every petal is a small curved leaf that falls into its place.
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -1, 0.62, 0.32, 0, 0, 0.1, 0, 0, 0, -1, 0, 0.1, 0, -0.62, 0.32, 0, 0, 0.1, 0, 0.62, 0.32, 0, 0, 0.16, 1, 0, 0.1, 0, 0, 0.16, 1, -0.62, 0.32, 0].map((v, i) => (i % 3 === 0 ? -v : v))), 3));
    shape.computeVertexNormals();
    const count = phone ? 5200 : 7600;
    const petals = surface({ color: '#ffffff', roughness: 0.62, soak: 0.12, age: 0.15, double: true });
    const laid = { value: 0 };
    const weathered = petals.onBeforeCompile;
    petals.onBeforeCompile = (shader, renderer) => {
      weathered.call(petals, shader, renderer);
      shader.uniforms.laid = laid;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 order;\nuniform float laid;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float fall = clamp((laid - order.x) * 3.2, 0.0, 1.0);
          float left = 1.0 - fall;
          float spin = left * (5.0 + order.y * 9.0);
          transformed.xy = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * transformed.xy;
          transformed *= step(0.0001, fall);
          // In units of the petal's own size, about 5 cm.
          transformed.y += left * left * (46.0 + order.y * 34.0);
          transformed.x += sin(left * 7.0 + order.y * 30.0) * left * 7.0;`);
    };
    petals.customProgramCacheKey = () => 'carpet';
    const carpet = new InstancedMesh(shape, petals, count);
    const order = new Float32Array(count * 2);
    const r = random(8);
    const m = new Matrix4();
    const size = Math.sqrt((Math.PI * RADIUS * RADIUS) / count) * 0.86;
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const d = Math.sqrt((i + 0.5) / count) * RADIUS, a = i * 2.39996;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      m.compose(new Vector3(x, r() * 0.014, z), new Quaternion().setFromAxisAngle(up, r() * 6.28), new Vector3(size, size, size));
      carpet.setMatrixAt(i, m);
      const color = new Color(PAINT[pattern(d + (r() - 0.5) * 0.035, a)]);
      carpet.setColorAt(i, color.offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.09));
      order.set([(d / RADIUS) * 0.98 + r() * 0.05, r()], i * 2);
    }
    shape.setAttribute('order', new InstancedBufferAttribute(order, 2));
    carpet.position.copy(AT);
    carpet.receiveShadow = true;
    carpet.frustumCulled = false;
    group.add(carpet);

    const stones = new Masonry();
    const flames = new Flames(5);
    stones.add(kit.polished, tallLampShape, AT.x, AT.y, AT.z, 0, 1.15);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3;
      flames.light(AT.x + Math.cos(a) * 0.21, AT.y + 0.9, AT.z + Math.sin(a) * 0.21, 0.075);
    }
    for (const [x, z] of [[-4.6, -8.2], [4.6, -8.2], [-4.6, -14.6], [4.6, -14.6]]) stones.add(kit.brass, potShape, x, GROUND, z, 0, 0.55);
    stones.finish(group);
    group.add(flames);
    const thrown = new PetalBurst(700, [PAINT.marigold, PAINT.yellow, PAINT.rose, PAINT.white], AT.y + 0.03, 0.06);
    group.add(thrown.mesh);

    const title = caption(pin, 'high', [['title', 'The flower carpet'], ['text', 'Laid before breakfast, from the middle out.']], 0.02, 0.3);
    const second = caption(pin, 'high', [['big', 'Every ring is somebody’s job.'], ['text', 'Yours is any one you like.']], 0.38, 0.66);
    const dock = el('div', 'dock');
    dock.append(button('chip', 'Lay the next ring', () => lay()));
    pin.append(dock);

    let own = 0;
    let shown = 0;
    let scrolled = 0;
    const lay = (from?: Vector3) => {
      own = Math.min(1, (Math.floor(Math.max(own, scrolled) * RINGS + 0.05) + 1) / RINGS);
      sound.bell(0.5, 0.35);
      const at = from ?? new Vector3(AT.x + (Math.random() - 0.5) * 3, 0, AT.z + (Math.random() - 0.5) * 3);
      thrown.throw(at.clone().setY(GROUND + 0.4), 0.3, new Vector3(0, 3.4, 0), 2.0, 60);
    };
    let playing = false;
    onTap(pin, (event) => {
      const spot = playing && onLevel(event, camera, AT.y);
      if (spot && spot.distanceTo(AT) < RADIUS + 1.5) lay(spot);
    });

    return ({ p, dt }) => {
      playing = p > 0 && p < 0.82;
      scrolled = clamp((p - 0.02) / 0.56);
      if (p < -0.3) own = 0;
      const goal = p > 0.8 ? 1 : Math.max(scrolled, own);
      shown = calm() ? goal : ease(shown, goal, 2.4, dt);
      laid.value = shown * 1.36;
      title(p); second(p);
      show(dock, p > 0.08 && p < 0.7 && Math.max(own, scrolled) < 0.99);
      flames.visible = ramp(-0.9, -0.8, p) > 0;
    };
  },
};
