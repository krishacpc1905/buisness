import {
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three';
import { ambience, flood } from '../kit/materials.ts';
import { clamp, mix, ramp } from '../kit/math.ts';

/** Sky colours by hour, taken from the reference screenshots. */
const SKY = [
  { hour: 6.7, top: '#8f86ad', horizon: '#f3d9ae', cloud: '#fff0d2', water: '#3b5170', sun: '#ffd9a0', light: 2.2, fill: 0.95 },
  { hour: 7.6, top: '#8d9ccb', horizon: '#efe2d0', cloud: '#fff8ec', water: '#33506f', sun: '#ffe2b8', light: 3, fill: 1.05 },
  { hour: 10.5, top: '#5f8bcb', horizon: '#dbe2ea', cloud: '#ffffff', water: '#24506f', sun: '#fff2dc', light: 3.5, fill: 1.15 },
  { hour: 14, top: '#4479c0', horizon: '#d3dde8', cloud: '#ffffff', water: '#1f4d6c', sun: '#fff0d6', light: 3.5, fill: 1.15 },
  { hour: 16.3, top: '#6f92c2', horizon: '#efdfc0', cloud: '#fff3da', water: '#2b4d68', sun: '#ffdfae', light: 3.2, fill: 1.05 },
  { hour: 17.4, top: '#9b94b4', horizon: '#f4cf92', cloud: '#ffe3b4', water: '#3c4a66', sun: '#ffc27a', light: 2.7, fill: 0.95 },
  { hour: 18.3, top: '#94699b', horizon: '#ef9a6c', cloud: '#ffb58c', water: '#3f3556', sun: '#ff9a5c', light: 1.6, fill: 0.85 },
  { hour: 18.9, top: '#3a2f63', horizon: '#a8607a', cloud: '#9b5f7f', water: '#221f3f', sun: '#ff8a5c', light: 0.35, fill: 0.6 },
  { hour: 19.6, top: '#080a1c', horizon: '#1d1d40', cloud: '#1d2042', water: '#0a0d1e', sun: '#8fa5e0', light: 0.22, fill: 0.32 },
  { hour: 21, top: '#02030a', horizon: '#0b0f24', cloud: '#0d1228', water: '#060812', sun: '#8fa5e0', light: 0.3, fill: 0.26 },
].map((key) => ({
  ...key,
  top: new Color(key.top),
  horizon: new Color(key.horizon),
  cloud: new Color(key.cloud),
  water: new Color(key.water),
  sun: new Color(key.sun),
}));

const SUNRISE = 6.45;
const SUNSET = 18.6;
const SHADOW_SPAN = 26;

/** The sky, the sun and the light. Everything follows from one number: the hour. */
export function createDay(scene: Scene, shadowSize: number) {
  const now = {
    top: new Color(),
    horizon: new Color(),
    cloud: new Color(),
    water: new Color(),
    /** Direction to the sun by day and to the moon by night. */
    sun: new Vector3(),
    glow: new Color(),
    night: 0,
    /** Colour for things that carry their own paint, such as petals. */
    tint: new Color(),
  };
  const sunDisc = new Vector3();
  const time = { value: 0 };

  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: now.top },
      horizon: { value: now.horizon },
      cloud: { value: now.cloud },
      sun: { value: sunDisc },
      night: { value: 0 },
      time,
    },
    vertexShader: /* glsl */ `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top, horizon, cloud, sun;
      uniform float night, time;
      varying vec3 direction;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float layers(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(direction);
        float up = clamp(d.y, 0.0, 1.0);
        vec3 color = mix(horizon, top, pow(up, 0.55));
        float facing = max(dot(d, sun), 0.0);
        float risen = smoothstep(-0.14, 0.04, sun.y);

        vec2 plane = d.xz / (up + 0.16);
        float bank = layers(plane * vec2(0.55, 1.25) + vec2(time * 0.006, 0.0));
        float cover = smoothstep(0.46, 0.8, bank) * smoothstep(0.02, 0.22, up) * (1.0 - 0.6 * night);
        vec3 lining = cloud * (1.0 + 0.35 * risen * pow(facing, 8.0));
        color = mix(color, lining, cover * 0.72);

        color += vec3(1.0, 0.8, 0.5) * risen * (0.32 * pow(facing, 30.0) + 0.14 * pow(facing, 5.0)) * (1.0 - 0.5 * night);
        color = mix(color, vec3(1.0, 0.97, 0.88), risen * smoothstep(0.99965, 0.9998, facing));

        if (night > 0.01) {
          vec2 cell = d.xz / (up + 0.4) * 90.0;
          float star = step(0.985, hash(floor(cell))) * smoothstep(0.35, 0.0, length(fract(cell) - 0.5));
          color += star * night * smoothstep(0.05, 0.3, up) * (0.5 + 0.5 * sin(time * 2.0 + hash(floor(cell)) * 90.0));
          vec3 moon = normalize(vec3(-0.42, 0.5, -0.76));
          float m = dot(d, moon);
          color += night * (vec3(0.85, 0.9, 1.0) * smoothstep(0.99955, 0.9997, m) + vec3(0.1, 0.13, 0.22) * pow(max(m, 0.0), 420.0));
        }
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
        // A grain finer than one colour step, so the night sky does not band.
        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      }`,
  });
  const dome = new Mesh(new SphereGeometry(900, 48, 24), material);
  // After everything solid, so hidden sky costs nothing.
  dome.renderOrder = 10;
  dome.frustumCulled = false;

  const fog = new Fog(0xffffff, 40, 700);
  const sunLight = new DirectionalLight();
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.setScalar(shadowSize);
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.05;
  const box = sunLight.shadow.camera;
  box.left = box.bottom = -SHADOW_SPAN;
  box.right = box.top = SHADOW_SPAN;
  box.near = 1;
  box.far = 160;
  const fill = new HemisphereLight('#ffffff', '#b59c82');
  scene.fog = fog;
  scene.add(dome, sunLight, sunLight.target, fill);

  const moon = new Vector3(-0.42, 0.6, 0.3).normalize();
  const focus = new Vector3();

  /** `daylight` is 1 under the open sky and falls toward 0 deep indoors. */
  const update = (hour: number, eye: Vector3, ahead: Vector3, daylight: number, seconds: number) => {
    const next = SKY.findIndex((key) => key.hour > hour);
    const b = SKY[next === -1 ? SKY.length - 1 : next];
    const a = SKY[next === -1 ? SKY.length - 1 : Math.max(0, next - 1)];
    const t = b.hour > a.hour ? clamp((hour - a.hour) / (b.hour - a.hour)) : 0;
    for (const part of ['top', 'horizon', 'cloud', 'water'] as const) now[part].lerpColors(a[part], b[part], t);
    now.glow.lerpColors(a.sun, b.sun, t);
    now.night = ramp(18.7, 19.7, hour);
    material.uniforms.night.value = now.night;
    time.value = seconds;

    // Rises behind the palace (-z), crosses the south (+x) and sets over the balcony's side of the lake (+z).
    const arc = ((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
    sunDisc.set(0.2 + 0.45 * Math.sin(arc), Math.sin(arc) * 1.05, -Math.cos(arc)).normalize();
    now.sun.copy(now.night > 0.5 ? moon : sunDisc);

    fog.color.copy(now.horizon);
    // Morning mist lies on the lake and lifts as the boat crosses.
    const mist = 1 - ramp(6.6, 8.3, hour);
    fog.near = mix(70, 6, mist);
    fog.far = mix(760, 330, mist);

    sunLight.color.copy(now.glow);
    // No sun deep indoors, so its shadows need not be drawn there either.
    sunLight.intensity = mix(a.light, b.light, t) * ramp(0.12, 0.42, daylight);
    const sky = mix(0.12, 1, daylight);
    fill.color.copy(now.top).lerp(now.horizon, 0.55).lerp(now.glow, 0.25);
    fill.intensity = mix(a.fill, b.fill, t) * 1.5 * sky;
    scene.environmentIntensity = mix(0.55, 0.22, now.night) * mix(0.35, 1, daylight);
    ambience.value = scene.environmentIntensity;
    flood.value = ramp(18.35, 19.4, hour);
    now.tint.copy(now.glow).lerp(now.horizon, 0.4).multiplyScalar(mix(1.05, 0.35, now.night) * mix(0.35, 1, daylight));

    dome.position.copy(eye);
    // The shadow box follows the guest in whole steps, so shadow edges do not crawl.
    focus.copy(eye).addScaledVector(ahead, 14);
    const step = 2;
    focus.set(Math.round(focus.x / step) * step, 4, Math.round(focus.z / step) * step);
    sunLight.target.position.copy(focus);
    sunLight.position.copy(focus).addScaledVector(now.sun.y > 0.06 ? now.sun : now.sun.clone().setY(0.06).normalize(), 80);
  };

  return { now, update };
}
export type Day = ReturnType<typeof createDay>;
