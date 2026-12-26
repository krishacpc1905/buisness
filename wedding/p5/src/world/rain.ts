import { Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type Vector3 } from 'three';
import { random } from '../kit/math.ts';
import { air, SHELTER } from '../kit/surface.ts';

const FRAGMENT = /* glsl */ `
  uniform vec3 tint;
  varying vec2 vUv;
  varying float vSeen;
  void main() {
    float across = 1.0 - abs(vUv.x * 2.0 - 1.0);
    gl_FragColor = vec4(tint, across * smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.9, vUv.y) * vSeen);
    #include <colorspace_fragment>
  }`;

function streaks(count: number, seeds: Float32Array, vertexShader: string, tint: Color) {
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  geometry.setAttribute('uv', quad.getAttribute('uv'));
  geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;
  const mesh = new Mesh(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { time: air.time, rain: air.rain, wet: air.wet, roofs: air.roofs, eaves: air.eaves, tint: { value: tint } },
    vertexShader, fragmentShader: FRAGMENT,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}

/** Falling rain in a box that follows the guest. It stops at every roof. */
export function createRain(count: number) {
  const r = random(31);
  const tint = new Color('#dfe9e4');
  const mesh = streaks(count, new Float32Array(count * 4).map(() => r()), /* glsl */ `
    attribute vec4 seed;
    uniform float time, rain;
    varying vec2 vUv;
    varying float vSeen;
    ${SHELTER}
    void main() {
      vUv = uv;
      // Half of the drops fall close by, the rest fill the distance.
      float wide = seed.w < 0.5 ? 9.0 : 30.0;
      vec3 box = vec3(wide, 15.0, wide);
      vec3 fall = normalize(vec3(0.09, -1.0, 0.05));
      vec3 p = seed.xyz * box + fall * time * (12.5 + seed.w * 5.0);
      p = mod(p - cameraPosition + box * 0.5, box) - box * 0.5 + cameraPosition;
      vec3 toEye = cameraPosition - p;
      float far = length(toEye);
      vec3 side = normalize(cross(fall, toEye));
      float width = 0.004 + far * 0.0011;
      p += side * position.x * width - fall * position.y * (0.42 + seed.w * 0.4);
      float here = step(fract(seed.w * 7.13 + seed.x), rain) * step(sheltered(p), 0.12) * step(0.02, p.y);
      vSeen = here * smoothstep(0.7, 1.8, far) * smoothstep(wide * 0.52, wide * 0.36, far) * 0.5;
      gl_Position = vSeen > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
    }`, tint);
  return { mesh, setTint: (color: Color) => tint.copy(color).lerp(new Color('#ffffff'), 0.72) };
}

/** Drops running off the edge of a roof, long after the rain itself has stopped. */
export function drips(edges: [from: Vector3, to: Vector3, ground: number][], each: number) {
  const r = random(77);
  const seeds: number[] = [];
  const edge: number[] = [];
  for (const [a, b, ground] of edges) {
    const n = Math.round(a.distanceTo(b) * each);
    for (let i = 0; i < n; i++) {
      const p = a.clone().lerp(b, (i + r() * 0.5) / n);
      seeds.push(p.x, p.y, p.z, r());
      edge.push(ground);
    }
  }
  const mesh = streaks(edge.length, new Float32Array(seeds), /* glsl */ `
    attribute vec4 seed;
    attribute float ground;
    uniform float time, wet, rain;
    varying vec2 vUv;
    varying float vSeen;
    void main() {
      vUv = uv;
      float drop = seed.y - ground;
      float beat = time * mix(0.35, 1.5, rain) * (0.7 + seed.w * 0.6) + seed.w * 13.0;
      float t = fract(beat) / mix(0.35, 1.5, rain);
      float fallen = 4.9 * t * t;
      vec3 p = vec3(seed.x, seed.y - fallen, seed.z);
      vec3 toEye = cameraPosition - p;
      vec3 side = normalize(vec3(toEye.z, 0.0, -toEye.x));
      p += side * position.x * (0.006 + length(toEye) * 0.0006);
      p.y += position.y * (0.05 + min(t * 0.5, 0.42));
      vSeen = step(fallen, drop) * step(fract(seed.w * 91.7), wet * 1.1 - 0.1) * 0.62;
      gl_Position = vSeen > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
    }`, new Color('#eef4ef'));
  mesh.geometry.setAttribute('ground', new InstancedBufferAttribute(new Float32Array(edge), 1));
  return mesh;
}
