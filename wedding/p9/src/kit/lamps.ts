import { Color, PointLight, Vector3, type Scene } from 'three';

export interface Lamp {
  position: Vector3;
  color: Color;
  intensity: number;
  reach: number;
}

const POOL = 3;

/**
 * Chapters declare as many lamps as they like, but the renderer only ever sees a fixed few.
 * A changing number of lights would recompile every shader in the middle of a scroll.
 */
export class Lamps {
  #sources: Lamp[] = [];
  #pool: PointLight[];

  constructor(scene: Scene) {
    this.#pool = Array.from({ length: POOL }, () => new PointLight(0xffffff, 0, 10, 1.6));
    scene.add(...this.#pool);
  }

  add(position: Vector3, color: string, reach: number): Lamp {
    const lamp = { position, color: new Color(color), intensity: 0, reach };
    this.#sources.push(lamp);
    return lamp;
  }

  update(eye: Vector3) {
    const ranked = this.#sources
      .filter((lamp) => lamp.intensity > 0.001)
      .map((lamp) => {
        const distance = lamp.position.distanceTo(eye);
        // Fades with distance, so a lamp leaving the pool is already dark.
        const near = Math.max(0, 1 - distance / (lamp.reach * 2.5));
        return { lamp, strength: lamp.intensity * near };
      })
      .sort((a, b) => b.strength - a.strength);
    this.#pool.forEach((light, i) => {
      const entry = ranked[i];
      light.intensity = entry?.strength ?? 0;
      if (!entry) return;
      light.position.copy(entry.lamp.position);
      light.color.copy(entry.lamp.color);
      light.distance = entry.lamp.reach;
    });
  }
}
