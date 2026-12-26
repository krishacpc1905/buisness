import {
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { random } from './math.ts';

const light = { value: new Color(1, 1, 1) };
const time = { value: 0 };
/** Petals are unlit, so they take the colour of the hour from here. */
export const setPetalWorld = (seconds: number, color: Color) => {
  time.value = seconds;
  light.value.copy(color);
};

const petalShape = () => {
  const plane = new PlaneGeometry(1, 1, 2, 3);
  const position = plane.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    position.setXYZ(i, x * (0.75 - 0.6 * (y - 0.05) ** 2 * 2), y, 0.35 * x * x + 0.25 * y * y);
  }
  return plane;
};

const TUMBLE = /* glsl */ `
  mat3 tumble(float a, float b) {
    float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    return mat3(ca, 0.0, -sa, sa * sb, cb, ca * sb, sa * cb, -sb, ca * cb);
  }`;

const FRAGMENT = /* glsl */ `
  uniform vec3 light;
  varying vec3 vColor;
  varying vec2 vUv;
  void main() {
    vec3 color = vColor * (0.7 + 0.45 * vUv.y) * (gl_FrontFacing ? 1.0 : 0.78) * light;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`;

function petalMesh(count: number, vertexShader: string, uniforms: Record<string, IUniform> = {}) {
  const geometry = new InstancedBufferGeometry();
  const shape = petalShape();
  geometry.index = shape.index;
  geometry.setAttribute('position', shape.getAttribute('position'));
  geometry.setAttribute('uv', shape.getAttribute('uv'));
  geometry.instanceCount = count;
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({ side: DoubleSide, uniforms: { time, light, ...uniforms }, vertexShader, fragmentShader: FRAGMENT }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

/** Petals that drift for ever in a box that follows the camera. */
export function createDrift(count: number, colors: string[]) {
  const mesh = petalMesh(
    count,
    /* glsl */ `
    attribute vec4 seed;
    attribute vec3 tint;
    uniform float time, gust;
    varying vec3 vColor;
    varying vec2 vUv;
    ${TUMBLE}
    void main() {
      vUv = uv;
      vColor = tint;
      vec3 box = vec3(26.0, 16.0, 26.0);
      vec3 p = seed.xyz * box + vec3(0.5 + seed.w * 0.5, -0.45 - seed.w * 0.35, 0.35) * time + vec3(0.0, gust, 0.0) * (0.4 + seed.w);
      p += vec3(sin(time * 0.9 + seed.w * 40.0), 0.0, cos(time * 0.7 + seed.x * 40.0)) * 0.5;
      p = mod(p - cameraPosition + box * 0.5, box) - box * 0.5;
      float near = smoothstep(1.2, 3.0, length(p));
      vec3 edge = smoothstep(vec3(0.5), vec3(0.4), abs(p / box));
      float size = 0.085 * (0.6 + seed.w * 0.7) * near * edge.x * edge.y * edge.z;
      vec3 q = tumble(time * (1.0 + seed.x) + seed.y * 20.0, time * (0.7 + seed.z) + seed.w * 20.0) * position * size;
      gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + p + q, 1.0);
    }`,
    { gust: { value: 0 } },
  );
  const r = random(7);
  const seeds = new Float32Array(count * 4).map(() => r());
  const tints = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) new Color(colors[i % colors.length]).toArray(tints, i * 3);
  mesh.geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4));
  mesh.geometry.setAttribute('tint', new InstancedBufferAttribute(tints, 3));
  return mesh;
}

/** Petals thrown into the air. The whole flight is worked out on the graphics chip from its start. */
export class PetalBurst {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  #start: InstancedBufferAttribute;
  #speed: InstancedBufferAttribute;
  #tint: InstancedBufferAttribute;
  #next = 0;
  #max: number;
  #colors: Color[];
  #size: number;

  constructor(max: number, colors: string[], floor: number, size = 0.05) {
    this.#max = max;
    this.#size = size;
    this.#colors = colors.map((c) => new Color(c));
    this.mesh = petalMesh(
      max,
      /* glsl */ `
      attribute vec4 start;   // where, and when
      attribute vec4 speed;   // which way, and a seed
      attribute vec3 tint;
      uniform float time, floorY, size;
      varying vec3 vColor;
      varying vec2 vUv;
      ${TUMBLE}
      void main() {
        vUv = uv;
        vColor = tint;
        float age = time - start.w;
        float drag = 2.2;
        float glide = (1.0 - exp(-drag * age)) / drag;
        float fall = 0.75 + speed.w * 0.5;
        vec3 p = start.xyz + speed.xyz * glide;
        p.y -= fall * (age - glide);
        float air = 1.0;
        if (p.y < floorY) { p.y = floorY + 0.006 + speed.w * 0.012; air = 0.0; }
        float swing = air * min(age, 1.0);
        p.xz += vec2(sin(age * 2.1 + speed.w * 30.0), cos(age * 1.7 + speed.w * 50.0)) * 0.12 * swing;
        vec3 q = tumble(age * (2.0 + speed.w * 3.0) + speed.w * 20.0, age * 2.6 + speed.w * 9.0) * position;
        vec3 flat_ = tumble(speed.w * 40.0, 0.0) * vec3(position.x, position.z * 0.4, position.y);
        q = mix(flat_, q, air);
        float alive = step(0.0, age) * step(start.w, 1e5) * smoothstep(0.0, 0.12, age);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + q * size * (0.7 + speed.w * 0.6) * alive, 1.0);
      }`,
      { floorY: { value: floor }, size: { value: size } },
    );
    const attribute = (n: number) => new InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(DynamicDrawUsage);
    this.#start = attribute(4);
    this.#speed = attribute(4);
    this.#tint = attribute(3);
    for (let i = 0; i < max; i++) this.#start.setW(i, 1e6);
    this.mesh.geometry.setAttribute('start', this.#start);
    this.mesh.geometry.setAttribute('speed', this.#speed);
    this.mesh.geometry.setAttribute('tint', this.#tint);
    this.mesh.renderOrder = 1;
  }

  throw(from: Vector3, spread: number, force: Vector3, scatter: number, count: number) {
    for (let k = 0; k < count; k++) {
      const i = this.#next;
      this.#next = (this.#next + 1) % this.#max;
      const jitter = () => (Math.random() - 0.5) * 2;
      this.#start.setXYZW(i, from.x + jitter() * spread, from.y + jitter() * spread, from.z + jitter() * spread, time.value + Math.random() * 0.12);
      this.#speed.setXYZW(i, force.x + jitter() * scatter, force.y + jitter() * scatter, force.z + jitter() * scatter, Math.random());
      const color = this.#colors[Math.floor(Math.random() * this.#colors.length)];
      this.#tint.setXYZ(i, color.r, color.g, color.b);
    }
    this.#start.needsUpdate = this.#speed.needsUpdate = this.#tint.needsUpdate = true;
  }

  get size() { return this.#size; }
}
