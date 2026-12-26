import {
  BackSide, CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3,
  type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { clamp, mix, ramp } from '../kit/math.ts';
import { air, NOISE } from '../kit/surface.ts';

const key = (hour: number, top: string, horizon: string, cloud: string, water: string, sun: string, light: number, fill: number) =>
  ({ hour, top: new Color(top), horizon: new Color(horizon), cloud: new Color(cloud), water: new Color(water), sun: new Color(sun), light, fill });

/** The colours of the day: rain in the morning, a washed noon, gold, and night. */
const SKY = [
  key(6.5, '#3b4c4c', '#8c9f97', '#586866', '#16302a', '#dfe4dc', 0.9, 1.35),
  key(8.0, '#526a6a', '#a3b4aa', '#7b8a86', '#1b3a30', '#eae8da', 1.4, 1.3),
  key(9.2, '#4d86a0', '#d6dbc8', '#e2ded0', '#1f4636', '#ffe3b4', 3.2, 1.1),
  key(12.5, '#3a83b6', '#cfe0dc', '#ffffff', '#235040', '#fff1da', 3.6, 1.15),
  key(15.5, '#4a8bb4', '#ecdcb8', '#fff3dc', '#28503f', '#ffd9a0', 3.5, 1.05),
  key(17.4, '#5a80a8', '#ffc684', '#ffc295', '#3a4a40', '#ffb163', 3, 0.8),
  key(18.4, '#46588a', '#ff9a5c', '#e5736a', '#33343c', '#ff8a45', 2.1, 0.7),
  key(19.1, '#232e5c', '#a85f6c', '#6a4668', '#1a2030', '#b98aa8', 0.5, 0.55),
  key(19.8, '#0d1734', '#2f3a5c', '#232b46', '#070f18', '#93a9dc', 0.55, 0.42),
  key(20.8, '#060d20', '#16243c', '#141e32', '#030a12', '#9db4e6', 0.6, 0.38),
];
const SUNRISE = 6.2;
const SUNSET = 18.75;
const SHADOW_SPAN = 24;
/** The moon stands over the house as the guest looks back from the water. */
const MOON = new Vector3(0.34, 0.4, 0.85).normalize();

/** The sky, the sun and the light. Everything follows from two numbers: the hour, and how far the storm has cleared. */
export function createDay(renderer: WebGLRenderer, scene: Scene, shadowSize: number) {
  const now = {
    top: new Color(), horizon: new Color(), cloud: new Color(), water: new Color(),
    /** Direction to the sun by day and to the light of the moon by night. */
    sun: new Vector3(), glow: new Color(), night: 0,
    /** Colour for things that carry their own paint, such as petals. */
    tint: new Color(),
  };
  const sunDisc = new Vector3();
  const uniforms = {
    top: { value: now.top }, horizon: { value: now.horizon }, cloud: { value: now.cloud }, sun: { value: sunDisc },
    night: { value: 0 }, storm: { value: 1 }, disc: { value: 1 }, time: { value: 0 }, moon: { value: MOON },
  };
  const material = new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms,
    vertexShader: /* glsl */ `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top, horizon, cloud, sun, moon;
      uniform float night, time, storm, disc;
      varying vec3 direction;
      ${NOISE}
      float layers(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * sNoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(direction);
        float up = clamp(d.y, 0.0, 1.0);
        vec3 color = mix(horizon, top, pow(up, 0.55));
        float facing = max(dot(d, sun), 0.0);
        float risen = smoothstep(-0.14, 0.04, sun.y);

        vec2 plane = d.xz / (up + 0.18);
        vec2 drift = vec2(time * (0.006 + storm * 0.02), time * 0.004);
        float bank = layers(plane * vec2(0.6, 1.1) + drift);
        float shape = layers(plane * vec2(1.7, 2.3) + drift * 1.7 + 31.0);
        float thick = bank * 0.75 + shape * 0.25;
        float cover = smoothstep(mix(0.47, 0.12, storm), mix(0.78, 0.5, storm), thick) * smoothstep(0.0, 0.2, up) * (1.0 - 0.55 * night);
        // Rain clouds are dark underneath, with light leaking between them.
        vec3 body = cloud * mix(1.0 + 0.3 * risen * pow(facing, 6.0), 0.62 + 0.72 * smoothstep(0.75, 0.25, thick), storm);
        color = mix(color, body, cover * mix(0.76, 0.96, storm));

        float clear = 1.0 - storm * 0.94;
        color += vec3(1.0, 0.76, 0.46) * risen * clear * (0.34 * pow(facing, 26.0) + 0.16 * pow(facing, 5.0)) * (1.0 - 0.5 * night);
        color = mix(color, vec3(1.0, 0.96, 0.86) * 1.15, risen * clear * disc * smoothstep(0.99955, 0.99975, facing) * (1.0 - cover * 0.7));

        if (night > 0.01) {
          vec2 cell = d.xz / (up + 0.4) * 90.0;
          float star = step(0.985, sHash(floor(cell))) * smoothstep(0.35, 0.0, length(fract(cell) - 0.5));
          color += disc * star * night * (1.0 - cover) * smoothstep(0.05, 0.3, up) * (0.5 + 0.5 * sin(time * 2.0 + sHash(floor(cell)) * 90.0));
          float m = dot(d, moon);
          color += night * (disc * vec3(0.9, 0.92, 0.98) * smoothstep(0.99942, 0.9996, m) * (0.86 + 0.14 * sNoise(d.xy * 90.0)) + vec3(0.12, 0.15, 0.24) * pow(max(m, 0.0), 300.0));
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
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.045;
  sunLight.shadow.radius = 2.5;
  const box = sunLight.shadow.camera;
  box.left = box.bottom = -SHADOW_SPAN;
  box.right = box.top = SHADOW_SPAN;
  box.near = 1;
  box.far = 160;
  const fill = new HemisphereLight('#ffffff', '#6b5a3c', 0);
  scene.fog = fog;
  scene.add(dome, sunLight, sunLight.target, fill);

  // Wet stone and brass mirror this same sky, so its reflection is taken again as the hour moves on.
  const small = new Scene();
  const ground = new MeshBasicMaterial();
  const floor = new Mesh(new CircleGeometry(60, 24).rotateX(-Math.PI / 2).translate(0, -2.5, 0), ground);
  small.add(new Mesh(new SphereGeometry(80, 32, 16), material), floor);
  const generator = new PMREMGenerator(renderer);
  let mirrored: WebGLRenderTarget | undefined;
  let taken = { hour: -9, storm: -9 };
  const mirrorSky = (hour: number, storm: number) => {
    if (Math.abs(hour - taken.hour) < 0.3 && Math.abs(storm - taken.storm) < 0.12) return;
    taken = { hour, storm };
    uniforms.disc.value = 0;
    ground.color.copy(now.horizon).lerp(now.water, 0.55).multiplyScalar(mix(0.42, 0.5, now.night));
    const next = generator.fromScene(small, 0.015, 0.5, 200);
    uniforms.disc.value = 1;
    scene.environment = next.texture;
    mirrored?.dispose();
    mirrored = next;
  };

  const focus = new Vector3();
  const low = new Vector3();
  const update = (hour: number, storm: number, eye: Vector3, ahead: Vector3, seconds: number) => {
    const next = SKY.findIndex((entry) => entry.hour > hour);
    const b = SKY[next === -1 ? SKY.length - 1 : next];
    const a = SKY[next === -1 ? SKY.length - 1 : Math.max(0, next - 1)];
    const t = b.hour > a.hour ? clamp((hour - a.hour) / (b.hour - a.hour)) : 0;
    for (const part of ['top', 'horizon', 'cloud', 'water'] as const) now[part].lerpColors(a[part], b[part], t);
    now.glow.lerpColors(a.sun, b.sun, t);
    now.night = ramp(18.9, 19.8, hour);
    uniforms.night.value = now.night;
    uniforms.storm.value = storm;
    uniforms.time.value = seconds;

    // Rises behind the canal (+z), crosses over the umbrellas' side (+x) and sets in the lake behind the house (-z).
    const arc = ((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
    sunDisc.set(0.16 + 0.55 * Math.sin(arc), Math.sin(arc) * 1.05, Math.cos(arc)).normalize();
    if (now.night > 0.45) now.sun.set(-0.45, 0.55, -0.7).normalize();
    else now.sun.copy(sunDisc);

    fog.color.copy(now.horizon);
    fog.near = mix(mix(55, 8, storm), 30, now.night);
    fog.far = mix(mix(620, 230, storm), 480, now.night);

    sunLight.color.copy(now.glow);
    sunLight.intensity = mix(a.light, b.light, t) * mix(1, 0.55, storm) * (1 - ramp(0.25, 0.45, now.night) * (1 - ramp(0.45, 0.7, now.night)));
    fill.intensity = 0.4 * mix(a.fill, b.fill, t);
    fill.color.copy(now.horizon);
    scene.environmentIntensity = mix(a.fill, b.fill, t) * 1.05;
    air.flood.value = ramp(18.2, 19.4, hour);
    now.tint.copy(now.glow).lerp(now.horizon, 0.4).multiplyScalar(mix(1.05, 0.34, now.night));
    mirrorSky(hour, storm);

    dome.position.copy(eye);
    // The shadow box follows the guest in whole steps, so shadow edges do not crawl.
    focus.copy(eye).addScaledVector(ahead, 13);
    focus.set(Math.round(focus.x / 2) * 2, 4, Math.round(focus.z / 2) * 2);
    sunLight.target.position.copy(focus);
    low.copy(now.sun);
    if (low.y < 0.09) low.setY(0.09).normalize();
    sunLight.position.copy(focus).addScaledVector(low, 80);
  };

  return { now, update };
}
export type Day = ReturnType<typeof createDay>;
