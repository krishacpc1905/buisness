import { CircleGeometry, Color, Vector3, Vector4, WebGLRenderTarget, type Fog, type PerspectiveCamera, type Scene, type ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { air, NOISE, RINGS } from '../kit/surface.ts';
import type { Day } from './day.ts';

/** Things on this layer are drawn for the guest but left out of the water's mirror. */
export const NOT_IN_MIRROR = 1;
const TAPS = 6;

/** The backwater: a true mirror at y = 0, broken by swell, rain, the canoe's wake and the guest's own ripples. */
export function createWater(scene: Scene, camera: PerspectiveCamera, mirrorSize: number) {
  const taps = Array.from({ length: TAPS }, () => new Vector4(0, 0, -99, 0));
  const water = new Reflector(new CircleGeometry(860, 72), {
    textureWidth: mirrorSize, textureHeight: mirrorSize, clipBias: 0.002, multisample: 0,
    shader: {
      name: 'Backwater',
      uniforms: {
        color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, rain: { value: 1 },
        deep: { value: new Color() }, top: { value: new Color() }, plain: { value: 0 }, haze: { value: new Color() }, glow: { value: new Color() }, sun: { value: new Vector3() },
        fogNear: { value: 1 }, fogFar: { value: 100 }, boat: { value: new Vector4(0, 1e4, 0, 0) }, taps: { value: taps },
      },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix;
        varying vec4 vMirror;
        varying vec3 vPlace;
        void main() {
          vMirror = textureMatrix * vec4(position, 1.0);
          vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform vec3 deep, haze, glow, sun, top;
        uniform vec4 boat, taps[${TAPS}];
        uniform float time, rain, fogNear, fogFar, plain;
        varying vec4 vMirror;
        varying vec3 vPlace;
        ${NOISE}${RINGS}
        vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453) * 2.0 - 1.0; }
        // Gradient noise with its slope: x is the height, yz the slope.
        vec3 swell(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
          vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
          vec2 ga = hash2(i), gb = hash2(i + vec2(1, 0)), gc = hash2(i + vec2(0, 1)), gd = hash2(i + vec2(1, 1));
          float a = dot(ga, f), b = dot(gb, f - vec2(1, 0)), c = dot(gc, f - vec2(0, 1)), d = dot(gd, f - vec2(1, 1));
          return vec3(a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d),
            ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * (a - b - c + d) + vec2(b, c) - a));
        }
        void main() {
          vec3 toEye = cameraPosition - vPlace;
          float far = length(toEye);
          vec3 eye = toEye / far;
          vec2 p = vPlace.xz;
          // A canal is quieter than a lake: long low swell, with small ripples riding on it.
          vec2 slope = swell(p * vec2(0.06, 0.2) + vec2(time * 0.04, time * 0.13)).yz * vec2(0.06, 0.2) * 0.55
                     + swell(p * vec2(0.22, 0.6) + vec2(-time * 0.1, time * 0.26)).yz * vec2(0.22, 0.6) * 0.16
                     + swell(p * vec2(1.0, 2.2) + vec2(time * 0.3, time * 0.5)).yz * vec2(1.0, 2.2) * 0.03 * smoothstep(50.0, 8.0, far);
          slope *= mix(1.0, 0.35, smoothstep(15.0, 150.0, far));
          // Rain: rings close by, and farther away only a trembling of the surface.
          if (rain > 0.01) {
            float close = smoothstep(34.0, 6.0, far);
            if (close > 0.01) slope += rainRings(p, time) * 0.32 * rain * close;
            slope += (vec2(sNoise(p * 5.0 + time * 6.0), sNoise(p.yx * 5.0 - time * 6.0)) - 0.5) * 0.09 * rain * (1.0 - close * 0.6);
          }
          // Where the guest touched the water.
          for (int i = 0; i < ${TAPS}; i++) {
            float age = time - taps[i].z;
            if (age > 0.0 && age < 7.0) {
              vec2 d = p - taps[i].xy;
              float r = length(d);
              float behind = age * 1.55 - r;
              slope += d / max(r, 0.01) * sin(behind * 7.5) * smoothstep(-0.12, 0.3, behind) * exp(-max(behind, 0.0) * 1.15) * 0.42 * taps[i].w * smoothstep(7.0, 1.5, age) / (1.0 + r * 0.22);
            }
          }
          // The wake: two arms opening behind the canoe, with cross waves between them.
          vec2 behind = p - boat.xy;
          float back = behind.y;
          if (back > 0.0 && back < 50.0 && boat.z > 0.0) {
            float arm = abs(behind.x) - 0.42 - back * 0.27;
            float strength = boat.z * exp(-back * 0.075) * smoothstep(0.0, 1.5, back);
            slope += vec2(sign(behind.x) * 0.2, 0.1) * exp(-arm * arm * 2.2) * sin(arm * 6.0 - time * 3.0) * strength;
            slope.y += 0.07 * smoothstep(0.4, -1.2, arm) * sin(back * 2.8 - time * 4.0) * strength;
          }
          float still = 1.0 / (1.0 + far * 0.012);
          vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));

          vec4 mirror = vMirror;
          vec2 ripple = slope * vec2(0.5, 0.9) * (0.09 + 0.3 * still);
          // Never past the horizon, where the mirror holds nothing: fold back toward the sky.
          float limit = 0.8 * cameraPosition.y / far;
          if (ripple.y > limit) ripple.y = 2.0 * limit - ripple.y;
          mirror.xy += ripple * mirror.w;
          vec3 reflection = min(texture2DProj(tDiffuse, mirror).rgb, vec3(1.6));
          reflection = reflection / (1.0 + max(reflection - 0.8, 0.0) * 0.5);
          // From the yard the lake is far off, and the colours of the sky are mirror enough.
          reflection = mix(reflection, mix(haze, top, clamp(0.12 + slope.y * 1.6, 0.0, 0.6)) * 0.92, plain);
          float facing = clamp(dot(normal, eye), 0.0, 1.0);
          float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 3.4);
          // Silt and weed: the water's own colour is not even.
          vec3 body = deep * (0.75 + 0.5 * sNoise(p * 0.11));
          vec3 color = mix(body, reflection, clamp(fresnel + 0.12, 0.0, 0.93));

          vec3 halfway = normalize(eye + sun);
          float spark = max(dot(normalize(vec3(-slope.x * 1.6, 1.0, -slope.y * 1.6)), halfway), 0.0);
          color += glow * (pow(spark, 420.0) * 2.2 + pow(spark, 60.0) * 0.14) * smoothstep(-0.02, 0.06, sun.y) * (1.0 - rain * 0.92);

          color = mix(color, haze, smoothstep(fogNear, fogFar, far));
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    },
  });
  water.rotation.x = -Math.PI / 2;
  water.renderOrder = 5;
  scene.add(water);
  water.getReflectionCamera(camera).layers.set(0);
  const { uniforms } = water.material as ShaderMaterial;
  // Reflector copies its uniforms, so the live ones are linked again here.
  uniforms.taps.value = taps;
  uniforms.rain = air.rain;
  uniforms.time = air.time;
  // The mirror is drawn on every second frame. In between, the last one stays in place in the world.
  const reflect = water.onBeforeRender;
  let turn = 0;
  water.onBeforeRender = (...args) => {
    if (uniforms.plain.value < 1 && turn++ % 2 === 0) reflect.apply(water, args);
  };
  const target = (water as unknown as { getRenderTarget(): WebGLRenderTarget }).getRenderTarget();
  let next = 0;

  return {
    mesh: water,
    /** 0 is a true mirror; 1 takes the colours of the sky instead, at half the cost. */
    setPlain(share: number) { uniforms.plain.value = share; },
    /** Where the canoe is, and how strong its wake. */
    setBoat(x: number, z: number, wake: number) { uniforms.boat.value.set(x, z, wake, 0); },
    touch(x: number, z: number, strength = 1) { taps[next++ % TAPS].set(x, z, air.time.value, strength); },
    setMirror(size: number) { if (target.width !== size) target.setSize(size, size); },
    update(day: Day['now']) {
      uniforms.deep.value.copy(day.water);
      uniforms.top.value.copy(day.top);
      uniforms.haze.value.copy(day.horizon);
      uniforms.glow.value.copy(day.glow);
      uniforms.sun.value.copy(day.sun);
      const fog = scene.fog as Fog;
      uniforms.fogNear.value = fog.near;
      uniforms.fogFar.value = fog.far;
    },
  };
}
export type Water = ReturnType<typeof createWater>;
