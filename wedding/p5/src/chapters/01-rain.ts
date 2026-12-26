import { ExtrudeGeometry, Group, Mesh, ShapePath } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import outlines from 'virtual:brass-names';
import { clamp, ramp } from '../kit/math.ts';
import { surface } from '../kit/surface.ts';
import { button, caption, el, show } from '../ui/page.ts';
import { longDate, names, wedding, weekday } from '../wedding.ts';
import type { Chapter } from './types.ts';

/** The names stand in the canal, 16 metres from the guest. */
const NAMES_AT = { y: 0.12, z: 134 };

/** Turns drawing commands into flat shapes. */
export function letterShapes(commands: (string | number)[][]) {
  const path = new ShapePath();
  for (const [kind, ...v] of commands as [string, ...number[]][]) {
    if (kind === 'M') path.moveTo(v[0], -v[1]);
    else if (kind === 'L') path.lineTo(v[0], -v[1]);
    else if (kind === 'Q') path.quadraticCurveTo(v[0], -v[1], v[2], -v[3]);
    else if (kind === 'C') path.bezierCurveTo(v[0], -v[1], v[2], -v[3], v[4], -v[5]);
  }
  return path.toShapes();
}

/** Solid brass letters from the outlines cut at build time, 1 metre to the em. */
function cast(commands: (string | number)[][]) {
  const geometry = mergeGeometries(letterShapes(commands).map(
    (shape) => new ExtrudeGeometry(shape, { depth: 0.12, bevelSize: 0.009, bevelThickness: 0.016, bevelSegments: 3, curveSegments: 9 }),
  ));
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  geometry.translate(-(min.x + max.x) / 2, 0, -0.06);
  return { geometry, width: max.x - min.x, low: min.y, high: max.y };
}

export const rain: Chapter = {
  id: 'rain',
  title: 'Rain on the canal',
  hour: 6.7,
  screens: 3,
  reach: [1, 0.2],
  camera: [
    { at: 0, position: [0, 2.3, 150], lookAt: [0, 2.9, 134], narrow: { position: [0, 2.7, 150], lookAt: [0, 2.55, 134] } },
    { at: 0.28, position: [0, 2.3, 148.5], lookAt: [0, 2.9, 134], narrow: { position: [0, 2.7, 148.5], lookAt: [0, 2.55, 134] } },
    { at: 0.95, position: [0, 3.1, 130], lookAt: [0, 2.2, 112] },
  ],
  build({ group, pin, narrow, camera, begin, openCard, calm, water, sound, kit }) {
    const parts = outlines.map(cast);
    const GAP = 0.2;
    const total = parts.reduce((sum, part) => sum + part.width, 0) + GAP * 2;
    const uniforms = { washed: { value: 0 } };
    const brass = surface({ ...kit.texture('brass'), metres: 1.1, color: '#f6bd5c', metalness: 1, soak: 0, age: 0.3, depth: 0.16, emissive: '#8a5212' });
    brass.envMapIntensity = 1.9;
    brass.emissiveIntensity = 0.3;
    brass.fog = false;
    const weathered = brass.onBeforeCompile;
    brass.onBeforeCompile = (shader, renderer) => {
      weathered.call(brass, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSpot;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xy;');
      // Rain runs down the letters and leaves them behind: each thread of water at its own pace.
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSpot;\nuniform float washed;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float runs = sNoise(vec2(vSpot.x * 16.0 + vPlace.y * 0.3, 1.0)) * 0.42 + sNoise(vec2(vSpot.x * 55.0, 7.0)) * 0.12;
          float front = washed * 1.75 - runs - (0.86 - vSpot.y) * 0.95;
          if (front < 0.0) discard;`)
        .replace('#include <opaque_fragment>', `
          outgoingLight += vec3(0.75, 0.85, 0.82) * smoothstep(0.06, 0.0, front) * step(washed, 0.995);
          #include <opaque_fragment>`);
    };
    brass.customProgramCacheKey = () => 'names';
    const letters = new Group();
    const meshes = parts.map((part) => {
      const mesh = new Mesh(part.geometry, brass);
      mesh.castShadow = true;
      return mesh;
    });
    letters.add(...meshes);
    group.add(letters);

    // On a phone the three parts are stacked; on a wide screen they stand in one line.
    let tall = 1;
    const fit = () => {
      const distance = 150 - NAMES_AT.z;
      const high = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
      const wide = high * camera.aspect;
      const upright = narrow();
      const longest = upright ? Math.max(parts[0].width, parts[2].width) : total;
      const size = Math.min((wide * (upright ? 0.8 : 0.62)) / longest, high * (upright ? 0.17 : 0.34));
      letters.scale.setScalar(size);
      if (upright) {
        // The tail of the "j" hangs below its line, so the "&" stands lower than halfway and to the left of it.
        meshes.forEach((mesh, i) => mesh.position.set(i === 1 ? -0.62 : 0, [1.86, 0.9, 0][i], 0));
        tall = size * 2.66;
      } else {
        let x = -total / 2;
        meshes.forEach((mesh, i) => {
          mesh.position.set(x + parts[i].width / 2, 0, 0);
          x += parts[i].width + GAP;
        });
        tall = size * 0.8;
      }
      letters.position.set(0, NAMES_AT.y, NAMES_AT.z);
      // The tail of the "j" dips into the water.
      group.userData.width = (upright ? longest : total) * size;
    };

    pin.append(el('h1', 'visually-hidden', names));
    const under = caption(pin, 'under', [
      ['big', `${weekday}, ${longDate}`],
      ['text', `${wedding.venue.name}, ${wedding.city}`],
    ], -1, 0.26);
    // The guest chooses first: the whole journey, or the card with every detail.
    const dock = el('div', 'dock choose');
    const journey = button('chip red', '', begin);
    dock.append(journey, button('chip', 'See the invitation card', openCard));
    pin.append(dock);

    let aspect = 0;
    let washed = 0;
    let wait = 0;
    return ({ p, dt }) => {
      if (aspect !== camera.aspect) {
        aspect = camera.aspect;
        fit();
      }
      washed = calm() ? 1 : clamp(washed + dt / 3.4);
      uniforms.washed.value = washed;
      // The letters go down into the canal, and rings spread where they stood.
      const gone = ramp(0.24, 0.6, p);
      letters.position.y = NAMES_AT.y - gone * (tall + 0.6);
      letters.visible = gone < 1;
      wait -= dt;
      if (gone > 0.02 && gone < 1 && wait < 0) {
        wait = 0.22;
        water.touch((Math.random() - 0.5) * group.userData.width, NAMES_AT.z + 0.3, 0.7);
        sound.drop(0.5);
      }
      under(washed > 0.7 ? p : 2);
      show(dock, p < 0.26);
      const waiting = document.documentElement.classList.contains('waiting');
      const text = waiting ? 'Bringing the canoe…' : 'Take the journey';
      if (journey.textContent !== text) journey.textContent = text;
      journey.disabled = waiting;
    };
  },
};
