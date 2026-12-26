import { CircleGeometry, Color, Vector3, WebGLRenderTarget, type PerspectiveCamera, type Scene } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { Day } from './day.ts';

/** Things on this layer are drawn for the guest but left out of the lake's mirror. */
export const NOT_IN_MIRROR = 1;

/** The lake: a true mirror at water level (y = 0), broken by waves drawn in the shader. */
export function createLake(scene: Scene, camera: PerspectiveCamera, mirrorSize: number) {
  const lake = new Reflector(new CircleGeometry(860, 72), {
    textureWidth: mirrorSize,
    textureHeight: mirrorSize,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      name: 'Lake',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        time: { value: 0 },
        deep: { value: new Color() },
        haze: { value: new Color() },
        glow: { value: new Color() },
        sun: { value: new Vector3() },
        fogNear: { value: 1 },
        fogFar: { value: 100 },
        boat: { value: new Vector3(0, 1e4, 0) },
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
        uniform vec3 deep, haze, glow, sun, boat;
        uniform float time, fogNear, fogFar;
        varying vec4 vMirror;
        varying vec3 vPlace;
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
          // Long low waves across the view, with smaller ones riding on them.
          vec2 slope = swell(p * vec2(0.055, 0.21) + vec2(time * 0.05, time * 0.16)).yz * vec2(0.055, 0.21) * 1.0
                     + swell(p * vec2(0.19, 0.62) + vec2(-time * 0.11, time * 0.3)).yz * vec2(0.19, 0.62) * 0.27
                     + swell(p * vec2(0.9, 2.2) + vec2(time * 0.3, time * 0.55)).yz * vec2(0.9, 2.2) * 0.045 * smoothstep(60.0, 10.0, far);
          slope *= mix(1.0, 0.3, smoothstep(15.0, 150.0, far));
          // The wake: two arms opening behind the boat, with cross waves between them.
          vec2 behind = p - boat.xy;
          float back = behind.y;
          if (back > 0.0 && back < 60.0 && boat.z > 0.0) {
            float arm = abs(behind.x) - 0.7 - back * 0.32;
            float strength = boat.z * exp(-back * 0.06) * smoothstep(0.0, 1.5, back);
            float ridge = exp(-arm * arm * 1.6);
            slope += vec2(sign(behind.x) * 0.24, 0.12) * ridge * sin(arm * 5.0 - time * 3.0) * strength;
            slope.y += 0.1 * smoothstep(0.4, -1.5, arm) * sin(back * 2.4 - time * 4.0) * strength;
          }
          float calm = 1.0 / (1.0 + far * 0.012);
          vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));

          vec4 mirror = vMirror;
          vec2 ripple = slope * vec2(0.55, 0.95) * (0.09 + 0.3 * calm);
          // Never past the horizon, where the mirror holds nothing: fold back toward the sky.
          float limit = 0.8 * cameraPosition.y / far;
          if (ripple.y > limit) ripple.y = 2.0 * limit - ripple.y;
          mirror.xy += ripple * mirror.w;
          vec3 reflection = min(texture2DProj(tDiffuse, mirror).rgb, vec3(1.6));
          reflection = reflection / (1.0 + max(reflection - 0.8, 0.0) * 0.5);
          float facing = clamp(dot(normal, eye), 0.0, 1.0);
          float fresnel = 0.05 + 0.95 * pow(1.0 - facing, 3.2);
          vec3 color = mix(deep, reflection, clamp(fresnel + 0.12, 0.0, 0.94));

          vec3 halfway = normalize(eye + sun);
          vec3 choppy = normalize(vec3(-slope.x * 1.5, 1.0, -slope.y * 1.5));
          float glitter = pow(max(dot(choppy, halfway), 0.0), 420.0) * 2.4 + pow(max(dot(choppy, halfway), 0.0), 60.0) * 0.16;
          color += glow * glitter * smoothstep(-0.02, 0.06, sun.y);

          color = mix(color, haze, smoothstep(fogNear, fogFar, far));
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    },
  });
  lake.rotation.x = -Math.PI / 2;
  lake.renderOrder = 5;
  scene.add(lake);
  lake.getReflectionCamera(camera).layers.set(0);
  const { uniforms } = lake.material as import('three').ShaderMaterial;
  // The mirror is drawn on every second frame. In between, the last one stays in place in the world.
  const reflect = lake.onBeforeRender;
  let turn = 0;
  lake.onBeforeRender = (...args) => {
    if (turn++ % 2 === 0) reflect.apply(lake, args);
  };
  const target = (lake as unknown as { getRenderTarget(): WebGLRenderTarget }).getRenderTarget();

  return {
    /** Skipped indoors, where the water cannot be seen. */
    setVisible(visible: boolean) { lake.visible = visible; },
    /** Where the boat is, and how strong its wake. */
    setBoat(x: number, z: number, wake: number) { uniforms.boat.value.set(x, z, wake); },
    setMirror(size: number) { if (target.width !== size) target.setSize(size, size); },
    update(day: Day['now'], seconds: number) {
      uniforms.time.value = seconds;
      uniforms.deep.value.copy(day.water);
      uniforms.haze.value.copy(day.horizon);
      uniforms.glow.value.copy(day.glow);
      uniforms.sun.value.copy(day.sun);
      const fog = scene.fog as import('three').Fog;
      uniforms.fogNear.value = fog.near;
      uniforms.fogFar.value = fog.far;
    },
  };
}
export type Lake = ReturnType<typeof createLake>;
