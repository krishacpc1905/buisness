import {
  AdditiveBlending, BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, Mesh, Points, Quaternion, ShaderMaterial, ShapeGeometry, Vector2, Vector3,
} from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import outlines from 'virtual:brass-names';
import { paperBoat } from '../kit/boats.ts';
import { Flames } from '../kit/fire.ts';
import { ease, random, ramp } from '../kit/math.ts';
import { surface } from '../kit/surface.ts';
import { countFireflies, savedReply, shared } from '../ui/api.ts';
import { eventsCard } from '../ui/events.ts';
import { button, caption, el, onTap, show } from '../ui/page.ts';
import { wedding } from '../wedding.ts';
import { letterShapes } from './01-rain.ts';
import type { Chapter } from './types.ts';

/** Where the names are written, over the trees between the guest and the house. */
const SKY = new Vector3(0, 0, -86);

export const fireflies: Chapter = {
  id: 'fireflies',
  title: 'Fireflies',
  hour: 19.0,
  screens: 8,
  reach: [0.8, 1],
  camera: [
    { at: 0.1, position: [-1.5, 2.6, -106], lookAt: [-14, 3.4, -112] },
    { at: 0.26, position: [-5, 2.7, -117], lookAt: [-8, 5.4, -90] },
    { at: 0.4, position: [-3.4, 2.8, -119], lookAt: [0, 7.4, -80], narrow: { position: [-1, 3.0, -126], lookAt: [0.4, 9.4, -80] } },
    { at: 1, position: [-1.6, 3.0, -116.5], lookAt: [0, 7.4, -80], narrow: { position: [0, 3.1, -122], lookAt: [0.4, 9.2, -80] } },
  ],
  build({ group, pin, narrow, camera, sound, travel, calm, water, phone }) {
    // Points spread evenly over the letters of the names.
    const count = phone ? 1300 : 2100;
    const strays = phone ? 260 : 420;
    const total = count + strays;
    const letters = outlines.map((commands) => {
      const geometry = new ShapeGeometry(letterShapes(commands), 8);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      geometry.translate(-(min.x + max.x) / 2, 0, 0);
      return { geometry, width: max.x - min.x };
    });
    const r = random(77);
    const goal = new Float32Array(total * 3);
    const wander = new Float32Array(total * 3);
    const seed = new Float32Array(total * 2);
    const spot = new Vector3();
    const weights = letters.map(({ width }, i) => width * (i === 1 ? 0.8 : 1));
    const sum = weights.reduce((a, b) => a + b, 0);
    let made = 0;
    letters.forEach(({ geometry }, part) => {
      const sampler = new MeshSurfaceSampler(new Mesh(geometry)).build();
      const until = part === letters.length - 1 ? count : made + Math.round((weights[part] / sum) * count);
      for (; made < until; made++) {
        sampler.sample(spot);
        goal.set([spot.x, spot.y, part], made * 3);
      }
    });
    for (let i = count; i < total; i++) goal.set([0, 0, -1], i * 3);
    for (let i = 0; i < total; i++) {
      // Over the water, along the shore and up in the palms.
      const shore = r() < 0.55;
      wander.set([(r() - 0.5) * (shore ? 70 : 44), 0.5 + r() ** 1.7 * (shore ? 11 : 5), shore ? -80 + r() * 16 : -84 - r() * 30], i * 3);
      seed.set([r(), r()], i * 2);
    }
    const swarm = new BufferGeometry();
    swarm.setAttribute('position', new BufferAttribute(wander, 3));
    swarm.setAttribute('goal', new BufferAttribute(goal, 3));
    swarm.setAttribute('seed', new BufferAttribute(seed, 2));
    const uniforms = {
      time: { value: 0 }, scale: { value: 1 }, gather: { value: 0 }, awake: { value: 0 }, size: { value: 1 }, still: { value: 1 },
      center: { value: SKY.clone() }, places: { value: [new Vector2(), new Vector2(), new Vector2()] },
    };
    const points = new Points(swarm, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms,
      vertexShader: /* glsl */ `
        attribute vec3 goal;
        attribute vec2 seed;
        uniform float time, scale, gather, awake, size, still;
        uniform vec3 center;
        uniform vec2 places[3];
        varying float vBright;
        void main() {
          float t = time * (0.22 + seed.x * 0.3) * still + seed.y * 60.0;
          vec3 loose = position + vec3(sin(t) + 0.5 * sin(t * 2.3 + 1.0), 0.6 * sin(t * 1.4 + 2.0), cos(t * 0.9) + 0.5 * sin(t * 1.9)) * (1.1 + seed.x * 1.6);
          loose.y = max(loose.y, 0.25);
          float g = 0.0;
          vec3 p = loose;
          if (goal.z > -0.5) {
            // They arrive one by one, each on its own curve.
            g = smoothstep(0.0, 1.0, clamp(gather * 1.7 - seed.x * 0.7, 0.0, 1.0));
            vec2 home = (goal.xy + places[int(goal.z + 0.5)]) * size;
            // Facing the lake, so x runs the other way.
            vec3 letter = center + vec3(-home.x, home.y, 0.0) + 0.035 * vec3(sin(t * 3.0), cos(t * 3.7), sin(t * 2.0));
            p = mix(loose, letter, g);
            p += vec3(sin(g * 3.14159) * (seed.y - 0.5) * 9.0, sin(g * 3.14159) * (1.0 + seed.x * 3.0), 0.0);
          }
          // Out on their own they blink; in the letters they burn steadily.
          float blink = pow(0.5 + 0.5 * sin(time * (1.3 + seed.x) + seed.y * 40.0), 3.0);
          vBright = mix(blink, 0.95 + 0.3 * sin(time * 2.0 + seed.y * 50.0), g) * awake * step(seed.y * 0.8, awake);
          vec4 view = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * view;
          gl_PointSize = clamp((0.36 + seed.x * 0.18) * scale / -view.z, 4.0, 26.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vBright;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float body = smoothstep(0.34, 0.0, d), glow = pow(max(1.0 - d, 0.0), 2.4);
          gl_FragColor = vec4((vec3(1.0, 0.98, 0.62) * body * 1.3 + vec3(0.78, 0.9, 0.18) * glow * 0.5) * vBright, 1.0);
        }`,
    }));
    points.frustumCulled = false;
    points.renderOrder = 30;
    group.add(points);

    const fit = () => {
      const upright = narrow();
      const eye = upright ? 122 : 116.5;
      const high = 2 * (eye + SKY.z) * Math.tan((camera.fov * Math.PI) / 360);
      const wide = high * camera.aspect;
      const gap = 0.22;
      const line = letters.reduce((a, b) => a + b.width, 0) + gap * 2;
      const longest = upright ? Math.max(letters[0].width, letters[2].width) : line;
      const size = Math.min((wide * (upright ? 0.8 : 0.52)) / longest, high * (upright ? 0.13 : 0.2));
      uniforms.size.value = size;
      let x = -line / 2;
      letters.forEach(({ width }, i) => {
        const at = uniforms.places.value[i];
        if (upright) at.set(i === 1 ? -0.62 : 0, [1.86, 0.9, 0][i]);
        else {
          at.set(x + width / 2, 0);
          x += width + gap;
        }
      });
      // High enough to clear the roof, low enough to stay below the title.
      uniforms.center.value.set(upright ? 0.3 : 0, upright ? 11.2 : 12.7, SKY.z);
    };

    // One paper boat for every guest who said yes, with a light in each.
    const MOST = 48;
    const boats = new InstancedMesh(paperBoat, surface({ color: '#f3e6c8', roughness: 0.9, emissive: '#ff9a3c', soak: 0, double: true }), MOST);
    (boats.material as unknown as { emissiveIntensity: number }).emissiveIntensity = 0.3;
    boats.frustumCulled = false;
    const flames = new Flames(MOST);
    const fleet = Array.from({ length: MOST }, () => ({ x: (r() - 0.5) * 40, z: -91 - r() * 20, turn: r() * 7, seed: r() * 9 }));
    fleet[0] = { x: 1.8, z: -109, turn: 0.4, seed: 1 };
    fleet.forEach(({ x, z }) => flames.light(x, 0.3, z, 0.2, 0));
    group.add(boats, flames);

    const start = caption(pin, 'high', [['title', 'Now look back'], ['text', 'They lit every lamp in the house.']], 0.12, 0.34);
    const tally = el('div', 'caption low');
    const countText = el('span');
    const holder = el('p', 'line big');
    holder.append(countText);
    tally.append(holder);
    pin.append(tally);
    const final = caption(pin, 'low', [['big', wedding.tagline]], 0.58, 0.78);
    // Last of all: every event on one card, with the fireflies going on behind it.
    const events = eventsCard();
    pin.append(events);
    const dock = el('div', 'dock');
    const first = el('div', 'row');
    first.append(button('chip', 'Scatter the fireflies', () => scatter()));
    const last = el('div', 'row');
    last.append(button('chip red', 'Reply', () => travel('reply', 0.4)), button('chip', 'Back to the rain', () => travel('rain', 0)));
    dock.append(first, last);
    pin.append(dock);

    let away = 0;
    let gathered = 0;
    const scatter = () => {
      away = 2.4;
      countFireflies();
      sound.bell(0.42, 0.35);
      window.setTimeout(() => sound.bell(0.33, 0.25), 130);
      water.touch(camera.position.x + (Math.random() - 0.5) * 6, camera.position.z + 9, 1);
    };
    let playing = false;
    onTap(pin, () => { if (playing) scatter(); });

    let aspect = 0;
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), at = new Vector3(), one = new Vector3(0.5, 0.5, 0.5);
    return ({ p, dt, time }) => {
      if (aspect !== camera.aspect) {
        aspect = camera.aspect;
        fit();
      }
      playing = p > 0.3;
      away = Math.max(0, away - dt);
      const goalNow = p > 0.38 && away === 0 ? 1 : 0;
      gathered = ease(gathered, goalNow, goalNow ? 0.85 : 2.6, dt);
      uniforms.time.value = time;
      uniforms.still.value = calm() ? 0.25 : 1;
      uniforms.gather.value = calm() ? goalNow : gathered;
      uniforms.awake.value = ramp(-0.25, 0.25, p);
      uniforms.scale.value = (window.innerHeight * Math.min(window.devicePixelRatio, 2)) / (2 * Math.tan((camera.fov * Math.PI) / 360));

      const yes = Math.min(MOST, Math.max(shared.now?.boats ?? 0, savedReply()?.reply.coming ? 1 : 0));
      boats.count = yes;
      fleet.forEach(({ x, z, turn, seed: s }, i) => {
        at.set(x + Math.sin(time * 0.1 + s) * 1.2, Math.sin(time * 1.2 + s) * 0.02, z + Math.cos(time * 0.08 + s));
        if (i < yes) boats.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(up, turn + Math.sin(time * 0.2 + s) * 0.3), one));
        flames.move(i, at.x, at.y + 0.42, at.z);
        flames.setLit(i, i < yes ? ramp(-0.2, 0.2, p) : 0);
      });
      boats.instanceMatrix.needsUpdate = true;

      start(p);
      const text = yes ? `${yes} ${yes === 1 ? 'guest has' : 'guests have'} said yes. There is a boat for each.` : 'There will be a boat out here for everyone who says yes.';
      if (countText.textContent !== text) countText.textContent = text;
      tally.classList.toggle('on', p > 0.37 && p < 0.55);
      final(p);
      const closing = p > 0.82;
      show(events, closing);
      first.hidden = closing;
      last.hidden = !closing;
      show(dock, p > 0.42);
    };
  },
};
