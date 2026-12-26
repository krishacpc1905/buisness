import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, type Scene } from 'three';
import type { Day } from './day.ts';

/** Two rings of far hills round the lake, tinted by the air in front of them. */
export function createHills(scene: Scene) {
  const rings = [
    { radius: 640, height: 62, haze: 0.68, seed: 1.7 },
    { radius: 470, height: 27, haze: 0.5, seed: 8.2 },
  ].map(({ radius, height, haze, seed }) => {
    const steps = 220;
    const position = new Float32Array((steps + 1) * 6);
    const index: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ridge =
        0.45 + 0.3 * Math.sin(a * 3 + seed) + 0.17 * Math.sin(a * 7 + seed * 2.3) + 0.07 * Math.sin(a * 17 + seed) + 0.035 * Math.sin(a * 41 + seed * 3);
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      position.set([x, -1, z, x, Math.max(2, ridge * height), z], i * 6);
      if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setIndex(index);
    const material = new MeshBasicMaterial({ side: DoubleSide, fog: false, toneMapped: false });
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = -5;
    scene.add(mesh);
    return { material, haze };
  });

  const earth = new Color();
  return (day: Day['now'], mist: number) => {
    for (const { material, haze } of rings) {
      earth.set('#7c6a62').lerp(day.top, 0.35).multiplyScalar(1 - day.night * 0.92);
      material.color.copy(earth).lerp(day.horizon, haze + (1 - haze) * mist * 0.7);
    }
  };
}
