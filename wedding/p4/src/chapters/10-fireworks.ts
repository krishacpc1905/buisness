import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, Points, ShaderMaterial, Vector3, Vector4,
} from 'three';
import { Flames } from '../kit/fire.ts';
import { clamp, random, ramp } from '../kit/math.ts';
import { diyaShape } from '../kit/props.ts';
import { savedReply, shared } from '../ui/api.ts';
import { eventsCard } from '../ui/events.ts';
import { button, caption, el, onTap, show } from '../ui/page.ts';
import { longDate, names, wedding } from '../wedding.ts';
import type { Chapter } from './types.ts';

const SHELLS = 12;
const SPARKS = 240;
const RISE = 1.15;
const COLORS = ['#ffc45a', '#ff5a4a', '#ff7fb0', '#7fd0ff', '#9dffb0', '#c99bff', '#fff0c8'];

export const fireworks: Chapter = {
  id: 'fireworks',
  title: 'Fireworks',
  hour: 18.85,
  screens: 8,
  reach: [0.9, 1],
  camera: [
    { at: 0.08, position: [12.2, 14.6, 2.6], lookAt: [10, 11, 24] },
    { at: 0.18, position: [10, 14, 20], lookAt: [0, 6, 52] },
    { at: 0.3, position: [6, 8, 46], lookAt: [-16, 7, 42] },
    { at: 0.42, position: [0, 3.6, 66], lookAt: [0, 14, 0], narrow: { position: [0, 3.6, 78], lookAt: [0, 17, 0] } },
    { at: 1, position: [0, 3.3, 72], lookAt: [0, 14, 0], narrow: { position: [0, 3.3, 84], lookAt: [0, 17, 0] } },
  ],
  build({ group, pin, camera, sound, travel, calm }) {
    // Every spark of every shell, worked out on the graphics chip from the moment its shell went up.
    const where = Array.from({ length: SHELLS }, () => new Vector4(0, 0, 0, -1e4));
    const tint = Array.from({ length: SHELLS }, () => new Color('#ffffff'));
    const kind = Array.from({ length: SHELLS }, () => 0);
    const clock = { value: 0 };
    const scale = { value: 1 };
    const r = random(77);
    const total = SHELLS * SPARKS;
    const way = new Float32Array(total * 3);
    const own = new Float32Array(total * 2);
    const v = new Vector3();
    for (let i = 0; i < total; i++) {
      v.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      way.set([v.x, v.y, v.z], i * 3);
      own.set([Math.floor(i / SPARKS), r()], i * 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(way, 3));
    geometry.setAttribute('own', new BufferAttribute(own, 2));
    const sparks = new Points(geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { time: clock, scale, where: { value: where }, tint: { value: tint }, kind: { value: kind } },
      vertexShader: /* glsl */ `
        attribute vec2 own;
        uniform float time, scale, kind[${SHELLS}];
        uniform vec4 where[${SHELLS}];
        uniform vec3 tint[${SHELLS}];
        varying vec3 vColor;
        void main() {
          int shell = int(own.x + 0.5);
          vec4 home = where[shell];
          float style = kind[shell];
          float age = time - home.w;
          vec3 p = home.xyz;
          float bright = 0.0, size = 0.0;
          if (age > 0.0 && age < ${RISE}) {
            // The climb: a short comet of sparks behind the shell.
            float t = age - own.y * 0.16;
            float climb = 1.0 - pow(1.0 - clamp(t / ${RISE}, 0.0, 1.0), 2.2);
            p.y = mix(1.0, home.y, climb);
            p.xz += position.xz * own.y * 0.22;
            bright = step(own.y, 0.4) * (1.0 - own.y * 2.0) * step(0.0, t) * 0.8;
            size = 0.6;
          } else if (age >= ${RISE}) {
            float t = age - ${RISE};
            float speed = style > 1.5 ? 25.0 : style > 0.5 ? 21.0 : 27.0 * (0.72 + 0.28 * own.y);
            vec3 way = position;
            if (style > 1.5) way = normalize(vec3(position.x, position.y * 0.08, position.z)); // a ring
            float drag = style > 0.5 && style < 1.5 ? 1.5 : 2.4;
            p += way * speed * (1.0 - exp(-drag * t)) / drag;
            p.y -= (style > 0.5 && style < 1.5 ? 2.6 : 1.6) * t * t * 0.62; // willow falls lower
            float life = style > 0.5 && style < 1.5 ? 3.4 : 2.3;
            float left = clamp(1.0 - t / (life * (0.75 + 0.25 * own.y)), 0.0, 1.0);
            float glitter = 0.6 + 0.4 * sin(time * 30.0 + own.y * 90.0) * smoothstep(0.7, 0.2, left);
            bright = 1.5 * left * sqrt(left) * glitter * (1.0 + 2.5 * exp(-t * 9.0));
            size = 0.8 + 0.55 * left;
          }
          vColor = mix(tint[shell], vec3(1.0, 0.95, 0.8), 0.25 + 0.5 * step(0.8, own.y)) * bright;
          vec4 view = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * view;
          gl_PointSize = bright > 0.004 ? clamp(size * scale / -view.z, 1.0, 40.0) : 0.0;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vColor * (smoothstep(1.0, 0.0, d) * 0.9 + smoothstep(0.35, 0.0, d)), 1.0);
        }`,
    }));
    sparks.frustumCulled = false;
    group.add(sparks);
    let next = 0;
    const launch = (x: number, y: number, z: number, style = Math.floor(Math.random() * 3)) => {
      where[next].set(x, y, z, clock.value);
      tint[next].set(COLORS[Math.floor(Math.random() * COLORS.length)]);
      kind[next] = style;
      next = (next + 1) % SHELLS;
      setTimeout(() => sound.boom(), RISE * 1000 + 180);
    };

    // Lamps on the water. The last one belongs to this guest.
    const COUNT = 54;
    const places = Array.from({ length: COUNT }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      return { x: side * (3 + r() ** 0.8 * 27), z: 17 + r() * 47, seed: r() * 9 };
    });
    const boats = new InstancedMesh(diyaShape, new MeshStandardMaterial({ color: '#9a5a2c', roughness: 0.8 }), COUNT + 1);
    boats.frustumCulled = false;
    const flames = new Flames(COUNT + 1);
    places.forEach(({ x, z }) => flames.light(x, 0.2, z, 0.24));
    const mine = flames.light(0, 0.2, 0, 0.3, 0);
    group.add(boats, flames);

    const start = caption(pin, 'top', [['caps', 'Chapter nine'], ['title', 'The night begins']], 0.05, 0.18);
    const lampsLine = el('div', 'caption top');
    const lampsText = el('span');
    const holder = el('p', 'line big');
    holder.append(lampsText);
    lampsLine.append(holder);
    pin.append(lampsLine);
    const final = caption(pin, 'top', [['title', names], ['caps', `${longDate} · ${wedding.city}`], ['big', 'Come. The lamps are lit.']], 0.54, 0.8);
    // Last of all: every event on one card, with the fireworks going on behind it.
    const events = eventsCard();
    pin.append(events);
    const dock = el('div', 'dock');
    const release = button('chip', 'Release your lamp', () => free());
    const first = el('div', 'row');
    first.append(button('chip', 'Light a firework', () => sky()), release);
    const last = el('div', 'row');
    last.append(button('chip', 'Reply', () => travel('reply', 0.4)), button('chip', 'Back to sunrise', () => travel('opening', 0)));
    dock.append(first, last);
    pin.append(dock);

    let freed = -1;
    const free = () => {
      if (freed >= 0) return;
      freed = clock.value;
      release.textContent = 'Your lamp is on the lake';
      release.disabled = true;
      sound.bell(0.8, 0.6);
    };
    const sky = (event?: PointerEvent) => {
      const across = event ? (event.clientX / window.innerWidth) * 2 - 1 : (Math.random() - 0.5) * 1.3;
      const half = Math.tan((camera.fov * Math.PI) / 360) * 92;
      const up = event ? clamp(1 - event.clientY / window.innerHeight, 0.45, 0.92) : 0.62 + Math.random() * 0.24;
      launch(across * half * camera.aspect, 16 + (up * 2 - 1) * half, -14);
    };
    let playing = false;
    onTap(pin, (event) => { if (playing) sky(event); });

    let wait = 0;
    const matrix = new Matrix4();
    return ({ p, dt, time }) => {
      clock.value = time;
      scale.value = (window.innerHeight * Math.min(window.devicePixelRatio, 2)) / (2 * Math.tan((camera.fov * Math.PI) / 360));
      playing = p > 0.38;
      wait -= dt;
      if (p > 0.35 && wait < 0) {
        const busy = ramp(0.35, 0.65, p);
        wait = (calm() ? 3.4 : 1.7 - busy * 0.95) * (0.7 + Math.random() * 0.6);
        launch((Math.random() - 0.5) * 2 * 40 * Math.min(1, camera.aspect), 27 + Math.random() * 17, -10 - Math.random() * 16);
      }
      // The scroll lets the lamp go if the guest has not.
      if (p > 0.62) free();
      const lit = ramp(-0.2, 0.25, p);
      places.forEach((place, i) => {
        const x = place.x + Math.sin(time * 0.13 + place.seed) * 0.7;
        const z = place.z + Math.cos(time * 0.11 + place.seed) * 0.6;
        const y = Math.sin(time * 1.1 + place.seed) * 0.02;
        boats.setMatrixAt(i, matrix.makeScale(0.24, 0.24, 0.24).setPosition(x, y - 0.02, z));
        flames.move(i, x, y + 0.16, z);
        flames.setLit(i, clamp(lit * 3 - (place.seed / 9) * 2));
      });
      const drift = freed < 0 ? 0 : clock.value - freed;
      const away = 9 + (1 - Math.exp(-drift * 0.12)) * 26;
      const mz = camera.position.z - away;
      const mx = (freed < 0 ? 0 : Math.sin(drift * 0.25) * 1.2) + 0.6;
      boats.setMatrixAt(COUNT, matrix.makeScale(0.3, 0.3, 0.3).setPosition(mx, p > 0.42 ? -0.02 : -5, mz));
      flames.move(mine, mx, 0.2, mz);
      flames.setLit(mine, p > 0.42 ? clamp(freed < 0 ? 0.35 : 0.35 + drift) : 0);
      boats.instanceMatrix.needsUpdate = true;

      start(p);
      const yes = shared.now?.lamps ?? 0;
      const text = yes ? `${yes} ${yes === 1 ? 'guest has' : 'guests have'} said yes. A lamp for each.` : savedReply()?.reply.coming ? 'Your lamp is among them.' : 'A lamp on the lake for everyone we love.';
      if (lampsText.textContent !== text) lampsText.textContent = text;
      lampsLine.classList.toggle('on', p > 0.21 && p < 0.38);
      final(p);
      const closing = p > 0.84;
      show(events, closing);
      first.hidden = closing;
      show(dock, p > 0.42);
    };
  },
};
