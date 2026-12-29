import {
  BackSide, CircleGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, Scene, ShaderMaterial, SphereGeometry, Vector3,
  type WebGLRenderer, type WebGLRenderTarget,
} from 'three';
import { clamp, mix, ramp } from '../kit/math.ts';
import { air, mirrorMaker, NOISE } from '../kit/stone.ts';

const key = (hour: number, top: string, horizon: string, cloud: string, water: string, sun: string, light: number, fill: number) =>
  ({ hour, top: new Color(top), horizon: new Color(horizon), cloud: new Color(cloud), water: new Color(water), sun: new Color(sun), light, fill });

/** The colours of the day: first light over the Saryu, a white noon, a saffron dusk and the night of lamps. */
const SKY = [
  key(4.6, '#0a1130', '#2b2c50', '#20264a', '#060b1c', '#8ea2dc', 0.35, 0.34),
  key(5.5, '#1f2c62', '#b0687a', '#6d4a72', '#141a34', '#ff9d6e', 0.3, 0.5),
  key(6.25, '#4a69a4', '#ffb27a', '#f0a08c', '#33425a', '#ff9c50', 2.5, 0.72),
  key(6.9, '#5c8dc4', '#ffd6a0', '#ffd2ac', '#3a5a64', '#ffbe78', 3.4, 0.9),
  key(8.5, '#4a8ccc', '#f2e0c0', '#fff0dc', '#2f5c62', '#ffe0b0', 3.7, 1.05),
  key(12, '#3c84cc', '#d9e4e2', '#ffffff', '#2c5f68', '#fff2dc', 3.9, 1.15),
  key(16.4, '#4e88c0', '#f4d9ac', '#fff0d6', '#3a5c5c', '#ffd292', 3.4, 1),
  key(17.5, '#5474a8', '#ffb868', '#ffb27c', '#4a4a4c', '#ff9f4c', 2.9, 0.78),
  key(18.3, '#38457e', '#ff8248', '#dc5f58', '#32283e', '#ff7a38', 1.7, 0.62),
  key(18.9, '#1c2656', '#b2526a', '#6a3a66', '#151a32', '#c08aa4', 0.4, 0.5),
  key(19.6, '#0c1536', '#39345c', '#262a4c', '#070d1c', '#93a9dc', 0.5, 0.4),
  key(20.8, '#070d26', '#1c2346', '#161c38', '#040916', '#9db4e6', 0.55, 0.36),
];
const SUNRISE = 5.95;
const SUNSET = 18.45;
/** The shadows of the whole mandir are drawn at once, and again only when the sun has moved. */
const SPAN = 66;
/** The moon stands beyond the river. */
const MOON = new Vector3(-0.62, 0.42, -0.66).normalize();

/** The sky, the sun and the light. Everything follows from the hour. */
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
    night: { value: 0 }, disc: { value: 1 }, time: { value: 0 }, moon: { value: MOON },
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
      uniform float night, time, disc;
      varying vec3 direction;
      ${NOISE}
      float layers(vec2 p) {
        float v = 0.03, a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * sNoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(direction);
        float up = clamp(d.y, 0.0, 1.0);
        vec3 color = mix(horizon, top, pow(up, 0.55));
        float facing = max(dot(d, sun), 0.0);
        float risen = smoothstep(-0.14, 0.04, sun.y);

        vec2 plane = d.xz / (up + 0.18);
        vec2 drift = vec2(time * 0.005, time * 0.003);
        float bank = layers(plane * vec2(0.6, 1.1) + drift);
        float shape = 0.62 * sNoise(plane * vec2(1.7, 2.3) + drift * 1.7 + 31.0) + 0.38 * sNoise(plane * vec2(3.9, 5.1) + drift * 2.6 + 7.0);
        float thick = bank * 0.75 + shape * 0.25;
        float cover = smoothstep(0.46, 0.8, thick) * smoothstep(0.0, 0.2, up) * (1.0 - 0.6 * night);
        vec3 body = cloud * (1.0 + 0.3 * risen * pow(facing, 6.0));
        color = mix(color, body, cover * 0.72);

        color += vec3(1.0, 0.76, 0.46) * risen * (0.34 * pow(facing, 26.0) + 0.16 * pow(facing, 5.0)) * (1.0 - 0.5 * night);
        color = mix(color, vec3(1.0, 0.96, 0.86) * 1.15, risen * disc * smoothstep(0.99955, 0.99975, facing) * (1.0 - cover * 0.7));

        if (night > 0.01) {
          vec2 cell = d.xz / (up + 0.4) * 90.0;
          float star = step(0.985, sHash(floor(cell))) * smoothstep(0.24, 0.0, length(fract(cell) - 0.5));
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
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.09;
  sunLight.shadow.radius = 2.5;
  sunLight.target.position.set(0, 14, -2);
  const box = sunLight.shadow.camera;
  box.left = box.bottom = -SPAN;
  box.right = box.top = SPAN;
  box.near = 10;
  box.far = 300;
  const fill = new HemisphereLight('#ffffff', '#6b5a3c', 0);
  scene.fog = fog;
  scene.add(dome, sunLight, sunLight.target, fill);

  // Gold and polished stone mirror this same sky, so its reflection is taken again as the hour moves on.
  const small = new Scene();
  const ground = new MeshBasicMaterial();
  const floor = new Mesh(new CircleGeometry(60, 24).rotateX(-Math.PI / 2).translate(0, -2.5, 0), ground);
  small.add(new Mesh(new SphereGeometry(80, 32, 16), material), floor);
  const generator = mirrorMaker(renderer);
  let mirrored: WebGLRenderTarget | undefined;
  let taken = -9;
  const mirrorSky = (hour: number, rest: boolean) => {
    if (Math.abs(hour - taken) < (rest ? 2 : 0.3)) return;
    taken = hour;
    uniforms.disc.value = 0;
    ground.color.copy(now.horizon).lerp(now.water, 0.55).multiplyScalar(mix(0.42, 0.5, now.night));
    const next = generator.fromScene(small, 0.015, 0.5, 200);
    uniforms.disc.value = 1;
    scene.environment = next.texture;
    mirrored?.dispose();
    mirrored = next;
  };

  const low = new Vector3(), cast = new Vector3();
  /** `rest`: the guest is deep inside, where neither the sun's shadows nor its reflection need to follow it closely. */
  const update = (hour: number, eye: Vector3, seconds: number, rest = false) => {
    const next = SKY.findIndex((entry) => entry.hour > hour);
    const b = SKY[next === -1 ? SKY.length - 1 : next];
    const a = SKY[next === -1 ? SKY.length - 1 : Math.max(0, next - 1)];
    const t = b.hour > a.hour ? clamp((hour - a.hour) / (b.hour - a.hour)) : 0;
    for (const part of ['top', 'horizon', 'cloud', 'water'] as const) now[part].lerpColors(a[part], b[part], t);
    now.glow.lerpColors(a.sun, b.sun, t);
    now.night = Math.max(ramp(18.7, 19.6, hour), 1 - ramp(5, 5.9, hour));
    uniforms.night.value = now.night;
    uniforms.time.value = seconds;

    // Rises before the mandir (+z), crosses the river's side (+x) and sets behind the spire (-z).
    const arc = ((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
    sunDisc.set(0.3 + 0.34 * Math.sin(arc), Math.sin(arc) * 1.05, Math.cos(arc)).normalize();
    if (now.night > 0.45) now.sun.set(0.5, 0.55, 0.62).normalize();
    else now.sun.copy(sunDisc);
    air.dawn.value = mix(52, -8, ramp(5.9, 6.7, hour));

    fog.color.copy(now.horizon);
    fog.near = mix(70, 60, now.night);
    fog.far = mix(620, 560, now.night);

    sunLight.color.copy(now.glow);
    sunLight.intensity = mix(a.light, b.light, t) * (1 - ramp(0.25, 0.45, now.night) * (1 - ramp(0.45, 0.7, now.night)));
    fill.intensity = 0.4 * mix(a.fill, b.fill, t);
    fill.color.copy(now.horizon);
    scene.environmentIntensity = mix(a.fill, b.fill, t) * 1.05;
    air.flood.value = Math.max(ramp(18, 19.1, hour), 0.55 * (1 - ramp(5.7, 6.5, hour)));
    now.tint.copy(now.glow).lerp(now.horizon, 0.4).multiplyScalar(mix(1.05, 0.34, now.night));
    mirrorSky(hour, rest);

    dome.position.copy(eye);
    low.copy(now.sun);
    if (low.y < 0.09) low.setY(0.09).normalize();
    if (low.distanceTo(cast) > (rest ? 0.5 : 0.02)) {
      cast.copy(low);
      sunLight.position.copy(sunLight.target.position).addScaledVector(low, 150);
      renderer.shadowMap.needsUpdate = true;
    }
  };

  return { now, update };
}
export type Day = ReturnType<typeof createDay>;
