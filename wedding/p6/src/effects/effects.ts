import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, NormalBlending, PlaneGeometry, PointLight, Points, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type PerspectiveCamera, type Scene,
} from 'three';
import type { Actor } from '../actors/actor.ts';
import { clamp, ease, ramp, random } from '../engine/math.ts';

const UP = new Vector3(0, 1, 0);
const rnd = random(99);
const spread = () => rnd() * 2 - 1;

/** A fixed pool of soft points. New ones replace the oldest. */
function createPool(size: number, glow: boolean, drag: number, fall: number) {
  const at = new Float32Array(size * 3), look = new Float32Array(size * 4), speed = new Float32Array(size * 3), life = new Float32Array(size * 4);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(at, 3)); geometry.setAttribute('look', new BufferAttribute(look, 4));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: glow ? AdditiveBlending : NormalBlending, uniforms: { uSize: { value: 800 }, uColor: { value: new Color('#ffffff') } },
    vertexShader: 'attribute vec4 look; uniform float uSize; varying vec2 vLook; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(look.x * uSize / -v.z, 0.0, 220.0); vLook = look.yz; }',
    fragmentShader: glow
      ? 'uniform vec3 uColor; varying vec2 vLook; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.95, 0.85), vLook.y) * vLook.x * (smoothstep(1.0, 0.0, d) * 1.4 + smoothstep(0.35, 0.0, d) * 5.0), 1.0); }'
      : `uniform vec3 uColor; varying vec2 vLook; float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
         void main() { vec2 p = gl_PointCoord - 0.5; float d = length(p) * 2.0, n = noise(p * 4.0 + vLook.y * 40.0) * 0.6 + noise(p * 9.0 + vLook.y * 17.0) * 0.4; gl_FragColor = vec4(uColor * (0.75 + 0.5 * (0.5 - p.y)), vLook.x * smoothstep(1.0, 0.15, d + (n - 0.5) * 0.7)); }`,
  });
  const points = new Points(geometry, material); points.frustumCulled = false; points.renderOrder = glow ? 9 : 7;
  let next = 0, live = 0;
  return {
    points, material,
    /** `grow` is the size gained in a second. */
    add(p: Vector3, v: Vector3, seconds: number, wide: number, bright: number, grow = 0) {
      const i = next; next = (next + 1) % size; live = Math.max(live, seconds);
      p.toArray(at, i * 3); v.toArray(speed, i * 3); life.set([seconds, seconds, bright, grow], i * 4); look.set([wide, bright, rnd(), 0], i * 4);
    },
    update(dt: number) {
      points.visible = live > 0; live -= dt;
      if (!points.visible) return;
      const slow = Math.exp(-drag * dt);
      for (let i = 0; i < size; i++) {
        const k = i * 3, l = i * 4;
        if (life[l] <= 0) { look[l] = 0; continue; }
        life[l] -= dt;
        speed[k + 1] -= fall * dt;
        for (let j = 0; j < 3; j++) { speed[k + j] *= slow; at[k + j] += speed[k + j] * dt; }
        if (at[k + 1] < 0.015 && fall > 0) { at[k + 1] = 0.015; speed[k + 1] *= -0.42; speed[k] *= 0.7; speed[k + 2] *= 0.7; }
        const left = life[l] / life[l + 1]; look[l] = Math.max(0, look[l] + life[l + 3] * dt); look[l + 1] = life[l + 2] * (glow ? left : Math.min(1, (1 - left) * 7) * left);
      }
      geometry.attributes.position.needsUpdate = geometry.attributes.look.needsUpdate = true;
    },
  };
}

const NOISE = 'float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }';
const [BOLTS, STEPS] = [5, 26];

/** How many moments a streak remembers. */
const TRAIL = 30;

/** Everything a character gives off: thrust, dust, streaks, cracks, rings of sound, the electric arc and the ground pulse. */
export function createEffects(scene: Scene, mark: Vector3, tint: string, floor: Record<string, { value: any }>, reduced: boolean, lamp = 0) {
  const color = new Color(tint), group = new Group();
  scene.add(group);
  const sparks = createPool(520, true, 0.7, 7), smoke = createPool(260, false, 1.7, -0.12);
  sparks.material.uniforms.uColor.value.copy(color); smoke.material.uniforms.uColor.value.set('#74787a');
  group.add(sparks.points, smoke.points);
  const [p, v, w, x] = Array.from({ length: 4 }, () => new Vector3()), q = new Quaternion();

  // Thrust: a hollow, streaming flame with a hot heart.
  const flameShape = new CylinderGeometry(1, 0.35, 1, 28, 12, true).translate(0, -0.5, 0);
  const flames = [0, 1].map(() => {
    const material = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uColor: { value: color } },
      vertexShader: 'varying vec2 vAt; varying vec3 vN, vE; void main() { vAt = vec2(uv.x, 1.0 - uv.y); vec4 e = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
      fragmentShader: `varying vec2 vAt; varying vec3 vN, vE; uniform float uTime, uPower; uniform vec3 uColor; ${NOISE}
        void main() { float n = noise(vec2(vAt.x * 18.0, vAt.y * 3.0 - uTime * 11.0)) * 0.6 + noise(vec2(vAt.x * 40.0, vAt.y * 7.0 - uTime * 19.0)) * 0.4;
          float body = pow(abs(dot(vN, vE)), 1.6), down = clamp(1.0 - vAt.y, 0.0, 1.0), fade = pow(down, 1.8) * smoothstep(0.0, 0.04, vAt.y), rings = 0.75 + 0.25 * cos(vAt.y * 34.0 - uTime * 6.0);
          gl_FragColor = vec4(mix(uColor * 1.5, vec3(1.0, 0.96, 0.88) * 3.4, pow(down, 4.0) * body) * fade * body * (0.35 + n) * rings * uPower * 1.7, 1.0); }`,
    });
    const mesh = new Mesh(flameShape, material); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 8; group.add(mesh);
    return { mesh, material };
  });
  const thrust = new PointLight(color, 0, 9, 2), spark = new PointLight(color, 0, 16, 2), burst = new PointLight(color, 0, 24, 2);
  group.add(thrust, spark, burst);

  // The arc: ribbons that turn to the camera, redrawn many times a second.
  const count = BOLTS * STEPS * 6, arcAt = new Float32Array(count * 3), arcLook = new Float32Array(count * 2), arcShape = new BufferGeometry();
  arcShape.setAttribute('position', new BufferAttribute(arcAt, 3)); arcShape.setAttribute('look', new BufferAttribute(arcLook, 2));
  const arc = new Mesh(arcShape, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uColor: { value: color }, uPower: { value: 0 } },
    vertexShader: 'attribute vec2 look; varying vec2 vLook; void main() { vLook = look; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vLook; uniform vec3 uColor; uniform float uPower; void main() { float d = abs(vLook.x), heart = smoothstep(0.24, 0.0, d); gl_FragColor = vec4((uColor * exp(-d * d * 7.0) * 1.3 + vec3(0.95, 1.0, 0.97) * heart * 11.0) * vLook.y * uPower, 1.0); }',
  }));
  arc.frustumCulled = false; arc.visible = false; arc.renderOrder = 10; group.add(arc);
  const draw = (from: Vector3, to: Vector3, eye: Vector3) => {
    let k = 0;
    const way = w.subVectors(to, from), long = way.length(), side = new Vector3().crossVectors(way, UP).normalize(), over = new Vector3().crossVectors(side, way).normalize();
    for (let bolt = 0; bolt < BOLTS; bolt++) {
      const thin = bolt === 0 ? 1 : 0.42, wild = (bolt === 0 ? 0.04 : 0.085) * long, stop = bolt < 3 ? 1 : 0.35 + rnd() * 0.45, bright = bolt === 0 ? 1 : 0.3 + rnd() * 0.4;
      const [s1, s2, s3, s4] = [rnd() * 9, rnd() * 9, rnd() * 9, rnd() * 9], path: Vector3[] = [];
      for (let i = 0; i <= STEPS; i++) {
        const t = (i / STEPS) * stop, hold = bolt < 3 ? Math.sin(Math.PI * t) ** 0.7 : t, jag = spread() * 0.2;
        path.push(new Vector3().copy(from).addScaledVector(way, t).addScaledVector(side, (Math.sin(t * 9 + s1) * 0.5 + Math.sin(t * 23 + s2) * 0.25 + jag) * wild * hold).addScaledVector(over, (Math.sin(t * 8 + s3) * 0.5 + Math.sin(t * 27 + s4) * 0.25 + jag) * wild * hold));
      }
      for (let i = 0; i < STEPS; i++) {
        const [a, b] = [path[i], path[i + 1]], out = p.subVectors(b, a).cross(v.subVectors(eye, a)).normalize().multiplyScalar(0.055 * thin), power = bright * (bolt < 3 ? 1 : 1 - i / STEPS);
        for (const [c, e] of [[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]] as const) { arcAt.set([c.x + out.x * e, c.y + out.y * e, c.z + out.z * e], k * 3); arcLook.set([e, power], k * 2); k++; }
      }
    }
    arcShape.attributes.position.needsUpdate = arcShape.attributes.look.needsUpdate = true;
  };

  // The pulse: a ring that runs along the floor inside a thin rising shell.
  const wave = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uAge: { value: 1 }, uMany: { value: 1 }, uPower: { value: 1 }, uColor: { value: color } }, vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float uAge, uMany, uPower; uniform vec3 uColor; ${NOISE} void main() { float r = length(vAt), a = atan(vAt.y, vAt.x), n = noise(vec2(a * 7.0, r * 2.2)) * 0.6 + noise(vec2(a * 21.0, r * 6.0)) * 0.4; vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) { if (float(i) >= uMany) break; float age = clamp(uAge * (1.0 + (uMany - 1.0) * 0.17) - float(i) * 0.17, 0.0, 1.0), front = 9.5 * (1.0 - pow(1.0 - age, 2.4)), d = r - front + (n - 0.5) * 0.5;
        float edge = exp(-d * d * 14.0) * 3.2 + smoothstep(-3.4, 0.0, d) * step(d, 0.0) * (0.25 + 0.7 * n) * 0.6 / uMany; sum += mix(uColor, vec3(1.0), exp(-d * d * 60.0) * 0.6) * edge * pow(1.0 - age, 1.4) * smoothstep(0.0, 0.02, age); }
      gl_FragColor = vec4(sum * smoothstep(0.2, 0.9, r) * uPower, 1.0); }`,
  });
  const ring = new Mesh(new PlaneGeometry(22, 22).rotateX(-Math.PI / 2), wave); ring.renderOrder = 6; ring.visible = false;
  const bubble = new Mesh(new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: wave.uniforms, vertexShader: 'varying vec3 vN, vE, vP; void main() { vP = position; vec4 e = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
    fragmentShader: `varying vec3 vN, vE, vP; uniform float uAge; uniform vec3 uColor; ${NOISE} void main() { float rim = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vE))), 0.0, 1.0), 3.0); float n = noise(vec2(atan(vP.z, vP.x) * 9.0, vP.y * 12.0 - uAge * 9.0)); gl_FragColor = vec4(uColor * rim * (0.3 + n) * pow(1.0 - uAge, 2.0) * 1.3, 1.0); }`,
  }));
  bubble.renderOrder = 8; bubble.visible = false; group.add(ring, bubble);

  // Rings in the air: sound that spreads from a struck bell, or a hoop of pushed air that travels forward.
  const halo = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uAge: { value: 1 }, uMany: { value: 4 }, uPower: { value: 1 }, uColor: { value: color } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float uAge, uMany, uPower; uniform vec3 uColor; ${NOISE} void main() { float r = length(vAt), a = atan(vAt.y, vAt.x), n = noise(vec2(a * 5.0, r * 9.0 - uAge * 5.0)), s = 0.0;
      for (int i = 0; i < 4; i++) { if (float(i) >= uMany) break; float t = clamp(uAge * (1.0 + (uMany - 1.0) * 0.15) - float(i) * 0.15, 0.0, 1.0), front = 0.92 * (1.0 - pow(1.0 - t, 2.0)), d = (r - front) / (0.006 + 0.016 * t); s += exp(-d * d) * (1.0 - t) * smoothstep(0.0, 0.05, t); }
      gl_FragColor = vec4(uColor * s * (0.35 + 0.9 * n) * uPower * smoothstep(1.0, 0.9, r), 1.0); }`,
  }));
  halo.renderOrder = 9; halo.visible = false; group.add(halo);
  let haloAge = 1, haloSpan = 1, gust = false, flare = 0; const drift = new Vector3();

  // The floor breaks where something heavy lands, glows for a moment, and is swept clean later.
  const cracks = new Mesh(new PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uAge: { value: 99 }, uSeed: { value: 0 }, uColor: { value: color } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float uAge, uSeed; uniform vec3 uColor; ${NOISE}
      float rays(vec2 p, float n, float seed, float most) { float r = length(p), s = atan(p.y, p.x) / 6.28318 * n + (noise(p * 3.1 + seed) * 0.62 + noise(p * 9.0 + seed) * 0.3 - 0.45) * 1.5 * smoothstep(0.05, 0.9, r), id = mod(floor(s) + n, n), stretch = most * (0.35 + 0.65 * hash(vec2(id, seed))) * smoothstep(0.0, 0.14, uAge);
        float d = abs(fract(s) - 0.5) / n * 6.28318 * r; return smoothstep(0.004 + 0.020 * max(0.0, 1.0 - r / stretch), 0.0, d) * step(r, stretch); }
      void main() { vec2 p = vAt + (vec2(noise(vAt * 4.0 + uSeed), noise(vAt * 4.0 + uSeed + 31.0)) - 0.5) * 0.16; float r = length(p), a = atan(p.y, p.x);
        float line = max(rays(p, 10.0, uSeed, 2.5), rays(p, 16.0, uSeed + 7.0, 1.25)), hoop = 0.42 + 0.5 * noise(vec2(cos(a), sin(a)) * 2.2 + uSeed);
        line = max(line, smoothstep(0.016, 0.0, abs(r - hoop)) * step(0.42, noise(vec2(cos(a), sin(a)) * 3.4 + uSeed + 11.0)));
        float dent = smoothstep(0.62, 0.05, r + (noise(p * 8.0 + uSeed) - 0.5) * 0.5) * 0.55, hot = exp(-uAge * 1.9) * smoothstep(2.2, 0.0, r), stay = 1.0 - smoothstep(6.0, 9.0, uAge);
        gl_FragColor = vec4(mix(vec3(0.018, 0.02, 0.022), uColor * 3.2, hot * line), max(line * 0.9, dent) * stay); }`,
  }));
  cracks.renderOrder = 5; cracks.visible = false; group.add(cracks);

  // Streaks: ribbons drawn between where an edge is and where it has just been.
  const trailAt = new Float32Array(2 * TRAIL * 6), trailLook = new Float32Array(2 * TRAIL * 4), trailShape = new BufferGeometry(), strip: number[] = [];
  for (let e = 0; e < 2; e++) for (let i = 0; i < TRAIL - 1; i++) { const n = (e * TRAIL + i) * 2; strip.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  trailShape.setAttribute('position', new BufferAttribute(trailAt, 3)); trailShape.setAttribute('look', new BufferAttribute(trailLook, 2)); trailShape.setIndex(strip);
  const trails = new Mesh(trailShape, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uColor: { value: color.clone().lerp(new Color('#dfe9ee'), 0.55) } },
    vertexShader: 'attribute vec2 look; varying vec2 vLook; void main() { vLook = look; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vLook; uniform vec3 uColor; void main() { float across = vLook.x * vLook.x * vLook.x; gl_FragColor = vec4(uColor * vLook.y * vLook.y * (0.06 + 0.5 * across + 0.5 * smoothstep(0.93, 1.0, vLook.x)) * smoothstep(1.0, 0.985, vLook.x), 1.0); }',
  }));
  trails.frustumCulled = false; trails.renderOrder = 8; group.add(trails);
  let trailing = 0, streaking = false, since = 0;

  let arcing = false, arcPower = 0, redraw = 0, age = 1, charge = 0, charging = false, shake = 0, flash = 0, clock = 0, blow = 0, span = 1.5, crackAge = 99;
  const from = new Vector3(), origin = new Vector3();
  const puff = (at: Vector3, n: number, force: number, wide: number, seconds: number, rise = 0.25) => {
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, f = force * (0.5 + rnd() * 0.7); smoke.add(p.set(at.x + Math.cos(a) * 0.12, Math.max(0, at.y) + 0.08, at.z + Math.sin(a) * 0.12), v.set(Math.cos(a) * f, rise * (0.4 + rnd()), Math.sin(a) * f), seconds * (0.7 + rnd() * 0.6), wide * (0.7 + rnd() * 0.6), 0.16 + rnd() * 0.12, wide * 1.5); }
  };

  /** Bits thrown up from a spot. */
  const chips = (at: Vector3, n: number, force: number, size: number) => { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, f = force * (0.4 + rnd()); sparks.add(p.copy(at), v.set(Math.cos(a) * f, force * (0.5 + rnd()), Math.sin(a) * f), 0.25 + rnd() * 0.55, size * (0.7 + rnd()), 0.9); } };
  /** Starts a ring along the floor. */
  const spread3 = (at: Vector3, seconds: number, many: number, power: number) => { age = 0; span = seconds; origin.copy(at); wave.uniforms.uMany.value = many; wave.uniforms.uPower.value = power; };
  const hoop = (seconds: number, many: number, power: number) => { haloAge = 0; haloSpan = seconds; const u = (halo.material as ShaderMaterial).uniforms; u.uMany.value = many; u.uPower.value = power; };

  return {
    /** Starts what a clip or a landing asks for by name. Unknown names do nothing, so a pack can never break the page. */
    cue(name: string, at: Vector3, strength: number) {
      if (name === 'arc') arcing = true;
      else if (name === 'arc-end') arcing = false;
      else if (name === 'charge') charging = true;
      else if (name === 'step') puff(at, strength > 0.7 ? 4 : 2, 0.35 * strength, 0.16, 0.9, 0.12);
      else if (name === 'land') { puff(at, 26, 2.6 * strength, 0.34, 1.7); shake = Math.max(shake, 0.6 * strength); }
      else if (name === 'leap') puff(at, 18, 1.9, 0.32, 1.5);
      else if (name === 'trail') streaking = true;
      else if (name === 'trail-end') streaking = false;
      else if (name === 'strike') { chips(at, 12, 1.5, 0.011); smoke.add(p.copy(at), v.set(0, 0.1, 0), 0.8, 0.1, 0.16, 0.25); }
      else if (name === 'slam') {
        const u = (cracks.material as ShaderMaterial).uniforms; crackAge = 0; u.uSeed.value = rnd() * 50; cracks.position.set(at.x, at.y + 0.012, at.z); cracks.rotation.y = rnd() * Math.PI * 2;
        shake = 1; flash = 0.3; flare = 1; spread3(at, 1.1, 1, 0.45); puff(at, 70, 4.4, 0.42, 2.2, 0.7); chips(x.set(at.x, at.y + 0.08, at.z), 70, 3.6, 0.02);
      } else if (name === 'toll') {
        spread3(at, 2.3, 3, 0.5); hoop(1.9, 4, 1.5); halo.position.set(at.x, at.y + 1.24, at.z); halo.scale.setScalar(3.6); drift.set(0, 0, 0);
        shake = Math.max(shake, 0.55); flash = 0.25; flare = 1.6; puff(at, 54, 4.8, 0.26, 2.2, 0.35); chips(halo.position, 34, 2.2, 0.014);
      } else if (name === 'gust') gust = true;
      else if (name === 'pulse') {
        charging = false; spread3(at, 1.5, 1, 1); shake = 1; flash = 1; puff(at, 60, 5.4, 0.5, 2.1, 0.5);
        for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, f = 3 + rnd() * 5; sparks.add(p.set(at.x, 0.7 + rnd() * 0.8, at.z), v.set(Math.cos(a) * f, 1 + rnd() * 3.4, Math.sin(a) * f), 0.5 + rnd() * 0.9, 0.022 + rnd() * 0.02, 0.9); }
      }
    },
    /** How much the camera should shake, and how bright the frame flashes. */
    get shake() { return reduced ? 0 : shake; },
    get flash() { return reduced ? 0 : flash; },
    /** How brightly the character's own lamps glow. */
    get glow() { return 1 + charge * 3 + arcPower * 3 + flare * 2.4; },
    update(dt: number, actor: Actor, camera: PerspectiveCamera, pixels: number) {
      clock += dt;
      const power = actor.jets;
      for (const pool of [sparks, smoke]) pool.material.uniforms.uSize.value = pixels / (2 * Math.tan((camera.fov * Math.PI) / 360));
      let lit = 0; x.set(0, 0, 0);
      flames.forEach(({ mesh, material }, i) => {
        const size = actor.emitter(i, p, v); mesh.visible = size > 0 && power > 0.03;
        if (!mesh.visible) return;
        mesh.position.copy(p); mesh.quaternion.copy(q.setFromUnitVectors(UP, v.negate()));
        const flick = 1 + (reduced ? 0 : Math.sin(clock * 61 + i * 2) * 0.07 + Math.sin(clock * 97) * 0.05); mesh.scale.set(size * (0.8 + power * 0.25), (0.22 + power * 0.95) * flick, size * (0.8 + power * 0.25));
        material.uniforms.uTime.value = clock + i * 3; material.uniforms.uPower.value = power; x.add(p); lit++;
      });
      if (lit) thrust.position.copy(x.divideScalar(lit)).y -= 1.15;
      thrust.intensity = lit ? power * 3.4 : 0;
      // Without engines the same light serves as a lamp worn on the head.
      if (!lit && lamp) { actor.joint('head', thrust.position); const h = actor.object.rotation.y; thrust.position.x += Math.sin(h) * 0.6; thrust.position.z += Math.cos(h) * 0.6; thrust.position.y += 0.2; thrust.intensity = lamp; }
      // Thrust near the floor drives the dust outward.
      const low = lit ? ramp(4.2, 0.6, thrust.position.y - 1) * power : 0; blow += low * dt * 46;
      for (; blow > 1; blow--) { const a = rnd() * Math.PI * 2, f = 2.4 + rnd() * 2.6; smoke.add(p.set(thrust.position.x + Math.cos(a) * 0.5, 0.06, thrust.position.z + Math.sin(a) * 0.5), v.set(Math.cos(a) * f, 0.15 + rnd() * 0.4, Math.sin(a) * f), 1.1 + rnd() * 0.8, 0.24 + rnd() * 0.2, 0.1 + rnd() * 0.1, 0.55); }

      // The arc.
      arcPower = ease(arcPower, arcing ? 1 : 0, arcing ? 30 : 11, dt);
      arc.visible = arcPower > 0.02;
      actor.coil(from);
      if (arc.visible) {
        redraw -= dt;
        if (redraw <= 0) { redraw = reduced ? 0.12 : 0.034; v.subVectors(from, mark).setLength(0.24); draw(from, x.copy(mark).add(v), camera.position); }
        const flick = reduced ? 1 : 0.65 + rnd() * 0.6; (arc.material as ShaderMaterial).uniforms.uPower.value = arcPower * flick;
        spark.position.lerpVectors(from, mark, 0.35).y += 0.2; spark.intensity = 44 * arcPower * flick;
        if (arcing) for (let i = 0; i < 3; i++) sparks.add(p.copy(mark).addScaledVector(v.subVectors(from, mark).normalize(), 0.24), x.set(spread(), spread() + 0.3, spread()).multiplyScalar(1.4 + rnd() * 3.6), 0.4 + rnd() * 0.8, 0.014 + rnd() * 0.018, 0.9);
      } else spark.intensity = 0;

      // The pulse.
      charge = ease(charge, charging ? 1 : 0, charging ? 2.6 : 9, dt);
      if (charging && rnd() < dt * 70) { actor.joint('chest', x); const a = rnd() * Math.PI * 2, r = 1.1 + rnd() * 0.7; p.set(x.x + Math.cos(a) * r, 0.2 + rnd() * 2, x.z + Math.sin(a) * r); sparks.add(p, v.subVectors(x, p).multiplyScalar(2.6).setY((x.y - p.y) * 2.6 + 1.2), 0.42, 0.018, 0.9); }
      age = Math.min(1, age + dt / span);
      ring.visible = age < 1; bubble.visible = age < 1 && span === 1.5;
      if (ring.visible) { ring.position.set(origin.x, origin.y + 0.03, origin.z); bubble.position.set(origin.x, origin.y + 0.02, origin.z); bubble.scale.setScalar(Math.max(0.01, 6.2 * (1 - (1 - Math.min(1, age * 1.5)) ** 2.6))); wave.uniforms.uAge.value = age; }
      actor.joint('chest', p); p.addScaledVector(v.set(Math.sin(actor.object.rotation.y), 0.1, Math.cos(actor.object.rotation.y)), 0.95); burst.position.copy(age < 1 ? x.copy(origin).setY(1.1).addScaledVector(v, 0.6) : p); burst.intensity = charge * 3.2 + (age < 1 ? 120 * wave.uniforms.uPower.value ** 2.4 * (1 - age) ** 5 : 0);
      floor.uGlowAt.value.set(burst.position.x, burst.position.z, age < 1 ? 1 + age * 8 : 1, charge * 0.3);

      // Air: a push that leaves the character forward, and the rings.
      if (gust) {
        gust = false; const h = actor.object.rotation.y, f = v.set(Math.sin(h), 0, Math.cos(h)).clone();
        halo.position.copy(actor.at).addScaledVector(f, 0.7).y += 1.25; halo.scale.setScalar(2.1); hoop(0.95, 2, 0.5); drift.copy(f).multiplyScalar(8.5); shake = Math.max(shake, 0.45);
        for (let i = 0; i < 90; i++) { const a = h + spread() * 0.62, s = 4 + rnd() * 6; smoke.add(p.copy(actor.at).addScaledVector(f, 0.5 + rnd() * 0.8).add(w.set(spread() * 0.7, 0.08 + rnd() * rnd() * 1.3, spread() * 0.7)), v.set(Math.sin(a) * s, rnd() * 0.5, Math.cos(a) * s), 0.9 + rnd() * 1.1, 0.16 + rnd() * 0.2, 0.09 + rnd() * 0.09, 0.7); }
      }
      haloAge = Math.min(1, haloAge + dt / haloSpan); halo.visible = haloAge < 1;
      if (halo.visible) {
        (halo.material as ShaderMaterial).uniforms.uAge.value = haloAge; halo.position.addScaledVector(drift, dt); drift.multiplyScalar(Math.exp(-2.2 * dt));
        if (drift.lengthSq() > 0.001) halo.quaternion.setFromUnitVectors(w.set(0, 0, 1), v.copy(drift).normalize()); else halo.quaternion.copy(camera.quaternion);
      }
      crackAge += dt; cracks.visible = crackAge < 9; (cracks.material as ShaderMaterial).uniforms.uAge.value = crackAge;

      // Streaks.
      trailing = ease(trailing, streaking ? 1 : 0, streaking ? 26 : 9, dt); since += dt;
      const next = since > 1 / 70; if (next) since = 0;
      let seen = 0;
      for (let e = 0; e < 2; e++) {
        const fast = actor.trail(e, v, w); if (fast === undefined) continue;
        const a = e * TRAIL * 6, b = e * TRAIL * 4;
        if (next) { trailAt.copyWithin(a + 6, a, a + (TRAIL - 1) * 6); trailLook.copyWithin(b + 4, b, b + (TRAIL - 1) * 4); for (let i = 1; i < TRAIL; i++) for (const n of [1, 3]) trailLook[b + i * 4 + n] *= 0.90; }
        const power = Math.max(trailing, fast * 0.55); v.toArray(trailAt, a); w.toArray(trailAt, a + 3); trailLook.set([0, power, 1, power], b);
        seen = Math.max(seen, trailLook[b + 5], power, trailLook[b + TRAIL * 2 + 1]);
      }
      trails.visible = seen > 0.01;
      if (trails.visible) trailShape.attributes.position.needsUpdate = trailShape.attributes.look.needsUpdate = true;
      flare *= Math.exp(-1.7 * dt);
      shake *= Math.exp(-4.2 * dt); flash *= Math.exp(-7 * dt);
      sparks.update(dt); smoke.update(dt);
      if (clamp(shake) < 0.002) shake = 0;
    },
    /** Takes everything off the stage when another character comes on. */
    dispose() {
      scene.remove(group); floor.uGlowAt.value.set(0, 0, 1, 0);
      group.traverse((node) => { const { geometry, material } = node as Mesh; geometry?.dispose(); (material as ShaderMaterial | undefined)?.dispose(); });
    },
  };
}
