import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, ShapePath } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import outlines from 'virtual:gold-names';
import { Birds } from '../kit/birds.ts';
import { clamp, ramp } from '../kit/math.ts';
import { button, caption, el, show } from '../ui/page.ts';
import { longDate, names, wedding, weekday } from '../wedding.ts';
import { NOT_IN_MIRROR } from '../world/lake.ts';
import type { Chapter } from './types.ts';

const NAMES_AT = { y: 9.4, z: 116 };

/** Solid gold letters from the outlines cut at build time. */
function cast(commands: (string | number)[][]) {
  const path = new ShapePath();
  for (const [kind, ...v] of commands as [string, ...number[]][]) {
    if (kind === 'M') path.moveTo(v[0], -v[1]);
    else if (kind === 'L') path.lineTo(v[0], -v[1]);
    else if (kind === 'Q') path.quadraticCurveTo(v[0], -v[1], v[2], -v[3]);
    else if (kind === 'C') path.bezierCurveTo(v[0], -v[1], v[2], -v[3], v[4], -v[5]);
  }
  const letters = path.toShapes().map(
    (shape) => new ExtrudeGeometry(shape, { depth: 0.07, bevelSize: 0.011, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 7 }),
  );
  const geometry = mergeGeometries(letters);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  geometry.translate(-(min.x + max.x) / 2, 0, 0);
  return { geometry, width: max.x - min.x };
}

export const opening: Chapter = {
  id: 'opening',
  title: 'Sunrise',
  hour: 6.72,
  screens: 3,
  daylight: [[0, 1]],
  reach: [1, 0.2],
  camera: [
    { at: 0, position: [0, 3, 150], lookAt: [0, 8.2, 116] },
    { at: 0.3, position: [0, 3, 148], lookAt: [0, 8.2, 116] },
    { at: 0.95, position: [0, 2.7, 118], lookAt: [0, 7, 0] },
  ],
  build({ group, pin, narrow, camera, begin, openCard, calm }) {
    const parts = outlines.map(cast);
    const total = parts.reduce((sum, part) => sum + part.width, 0);
    const uniforms = { written: { value: 0 }, lost: { value: 0 }, sweep: { value: -1 } };
    const gold = parts.map((_, i) => {
      const material = new MeshStandardMaterial({ color: '#f0b04a', metalness: 1, roughness: 0.2, envMapIntensity: 1.5, fog: false });
      // Each part is written in turn, from left to right.
      const start = parts.slice(0, i).reduce((sum, part) => sum + part.width, 0) / total;
      const width = parts[i].width;
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vPen;\nvarying vec2 vSpot;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            vPen = vec2(${start.toFixed(4)} + (position.x / ${width.toFixed(4)} + 0.5) * ${(width / total).toFixed(4)}, position.y);
            vSpot = position.xy;`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            varying vec2 vPen;
            varying vec2 vSpot;
            uniform float written, lost, sweep;
            float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(41.3, 289.1))) * 43758.5); }`)
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
            float pen = vPen.x + vPen.y * 0.05 + (grain(vSpot * 60.0) - 0.5) * 0.012;
            float ahead = written * 1.1 - pen;
            float dust = grain(vSpot * 90.0) * 0.7 + (1.0 - vPen.x) * 0.3 - lost * 1.02;
            if (ahead < 0.0 || dust < 0.0) discard;`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            totalEmissiveRadiance += vec3(1.0, 0.55, 0.14) * 3.0 * (smoothstep(0.02, 0.0, ahead) + smoothstep(0.05, 0.0, dust) * step(0.001, lost));
            totalEmissiveRadiance += vec3(1.0, 0.72, 0.3) * 0.75 * smoothstep(0.07, 0.0, abs(vPen.x + vPen.y * 0.12 - sweep));`);
      };
      material.customProgramCacheKey = () => `gold-name-${i}`;
      return material;
    });
    const letters = new Group();
    const meshes = parts.map((part, i) => new Mesh(part.geometry, gold[i]));
    letters.add(...meshes);
    letters.traverse((object) => object.layers.set(NOT_IN_MIRROR));
    group.add(letters);

    // Fits the names between the lines of text above and below them.
    const fit = () => {
      const distance = 150 - NAMES_AT.z;
      const high = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
      const wide = high * camera.aspect;
      const upright = narrow();
      const longest = upright ? Math.max(parts[0].width, parts[2].width) : total + 0.3;
      const size = Math.min((wide * (upright ? 0.8 : 0.58)) / longest, high * (upright ? 0.16 : 0.3));
      letters.scale.setScalar(size);
      letters.position.set(0, NAMES_AT.y + (upright ? high * 0.035 : 0), NAMES_AT.z);
      if (upright) {
        meshes[0].position.set(-0.04, 0.72, 0);
        meshes[1].position.set(0, -0.02, 0);
        meshes[2].position.set(0.04, -0.72, 0);
      } else {
        let x = -(total + 0.3) / 2;
        meshes.forEach((mesh, i) => {
          mesh.position.set(x + parts[i].width / 2, i === 1 ? -0.1 : -0.1, 0);
          x += parts[i].width + 0.15;
        });
      }
    };

    const flock = new Birds(9, 0.8, '#3d2c33');
    group.add(flock);

    pin.append(el('h1', 'visually-hidden', names));
    const over = caption(pin, 'over', [['caps', 'The wedding of']], -1, 0.3);
    const under = caption(pin, 'under', [
      ['big', 'A day that begins with the sun on the lake'],
      ['caps', `${weekday} · ${longDate} · ${wedding.city}`],
    ], -1, 0.3);
    // The guest chooses first: the whole journey, or the card with every detail.
    const dock = el('div', 'dock choose');
    const journey = button('chip lake', '', begin);
    dock.append(journey, button('chip', 'See the invitation card', openCard));
    pin.append(dock);

    let aspect = 0;
    let written = 0;
    return ({ p, dt, time }) => {
      if (aspect !== camera.aspect) {
        aspect = camera.aspect;
        fit();
      }
      written = calm() ? 1 : clamp(written + dt / 3.2);
      uniforms.written.value = written;
      uniforms.lost.value = ramp(0.3, 0.62, p);
      uniforms.sweep.value = written < 1 ? -1 : ((time * 0.22) % 1.9) - 0.3;
      meshes.forEach((mesh) => { mesh.visible = p < 0.63; });
      letters.position.y = NAMES_AT.y + (narrow() ? 1.3 : 0) + ramp(0.25, 0.65, p) * 4;
      over(p);
      under(written > 0.75 ? p : 2);
      show(dock, p < 0.3);
      const waiting = document.documentElement.classList.contains('waiting');
      const text = waiting ? 'Opening the palace…' : 'Take the journey';
      if (journey.textContent !== text) journey.textContent = text;
      journey.disabled = waiting;
      for (let i = 0; i < 9; i++) {
        const along = ((time * 3.2 + 20) % 150) - 60;
        const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
        flock.put(i, along - Math.abs(row) * 2.1, 27 + row * 0.5 + Math.sin(time + i) * 0.5, 70 + row * 2.4, -Math.PI / 2, time * 6 + i * 1.3);
      }
    };
  },
};
