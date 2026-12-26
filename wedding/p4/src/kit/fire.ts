import {
  AdditiveBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

const time = { value: 0 };
export const setFireTime = (seconds: number) => { time.value = seconds; };

const material = new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  uniforms: { time },
  vertexShader: /* glsl */ `
    attribute vec4 place;  // position and size
    attribute float lit;
    uniform float time;
    varying vec2 vUv;
    varying float vLit, vSeed;
    void main() {
      vUv = uv * 2.0 - 1.0;
      vLit = lit;
      vSeed = fract(dot(place.xz, vec2(3.17, 7.31))) * 40.0;
      vec4 center = modelMatrix * vec4(place.xyz, 1.0);
      vec3 side = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
      float grow = place.w * smoothstep(0.0, 0.4, lit);
      center.xyz += (side * vUv.x + vec3(0.0, 1.0, 0.0) * vUv.y) * grow * 3.0;
      gl_Position = projectionMatrix * viewMatrix * center;
    }`,
  fragmentShader: /* glsl */ `
    uniform float time;
    varying vec2 vUv;
    varying float vLit, vSeed;
    void main() {
      vec2 p = vUv * 3.0;                         // the flame is 1 unit tall, its foot at -0.35
      float h = clamp((p.y + 0.35) / 1.35, 0.0, 1.0);
      p.x += h * h * 0.12 * sin(time * 7.0 + vSeed) + h * 0.05 * sin(time * 17.0 + vSeed * 2.0);
      float width = 0.3 * sqrt(h) * (1.0 - h) * 2.2 + 0.001;
      float body = smoothstep(width, width * 0.35, abs(p.x)) * step(-0.35, p.y) * step(p.y, 1.0);
      float halo = exp(-dot(p - vec2(0.0, 0.1), p - vec2(0.0, 0.1)) * 1.1);
      float edge = smoothstep(1.0, 0.6, length(vUv));
      float flicker = 0.9 + 0.1 * sin(time * 11.0 + vSeed * 3.0);
      vec3 color = body * mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.95, 0.78), smoothstep(0.9, 0.15, h)) * 1.3
                 + halo * vec3(1.0, 0.52, 0.16) * 0.34 * edge;
      gl_FragColor = vec4(color * vLit * flicker, 1.0);
    }`,
});

/** Lamp flames and their glow, all in one draw. */
export class Flames extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  readonly place: InstancedBufferAttribute;
  readonly lit: InstancedBufferAttribute;
  #count = 0;

  constructor(max: number) {
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.getAttribute('position'));
    geometry.setAttribute('uv', quad.getAttribute('uv'));
    const place = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage);
    const lit = new InstancedBufferAttribute(new Float32Array(max), 1).setUsage(DynamicDrawUsage);
    geometry.setAttribute('place', place);
    geometry.setAttribute('lit', lit);
    geometry.instanceCount = 0;
    super(geometry, material);
    this.place = place;
    this.lit = lit;
    this.frustumCulled = false;
    this.renderOrder = 5;
  }

  /** Adds a flame with its foot at this point and returns its number. */
  light(x: number, y: number, z: number, size: number, lit = 1) {
    const i = this.#count++;
    this.place.setXYZW(i, x, y + size * 0.35, z, size);
    this.lit.setX(i, lit);
    this.geometry.instanceCount = this.#count;
    return i;
  }

  move(i: number, x: number, y: number, z: number) {
    const size = this.place.getW(i);
    this.place.setXYZW(i, x, y + size * 0.35, z, size);
    this.place.needsUpdate = true;
  }

  setLit(i: number, lit: number) {
    if (Math.abs(this.lit.getX(i) - lit) < 0.001) return;
    this.lit.setX(i, lit);
    this.lit.needsUpdate = true;
  }
}
