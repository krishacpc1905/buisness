import type { PerspectiveCamera } from 'three';
import type { Chapter } from '../chapters/types.ts';

/** Slopes for a curve that never overshoots its points, so the walk cannot swing through a wall. */
function slopes(at: number[], value: number[]) {
  const n = at.length;
  const step = (i: number) => at[i + 1] - at[i];
  const rise = (i: number) => (value[i + 1] - value[i]) / step(i);
  return value.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const a = rise(i - 1);
    const b = rise(i);
    if (a * b <= 0) return 0;
    const w1 = 2 * step(i) + step(i - 1);
    const w2 = step(i) + 2 * step(i - 1);
    return (w1 + w2) / (w1 / a + w2 / b);
  });
}

/** One unbroken camera path through every chapter. Journey position 3.5 is halfway through the fourth. */
export function createCameraPath(chapters: Chapter[], narrow: boolean) {
  const at: number[] = [];
  const tracks: number[][] = [[], [], [], [], []];
  chapters.forEach((chapter, index) => {
    for (const key of chapter.camera) {
      const position = (narrow && key.narrow?.position) || key.position;
      const lookAt = (narrow && key.narrow?.lookAt) || key.lookAt;
      const [x, y, z] = lookAt.map((v, i) => v - position[i]);
      let yaw = Math.atan2(-x, -z);
      const before = tracks[3].at(-1);
      if (before !== undefined) yaw += Math.round((before - yaw) / (2 * Math.PI)) * 2 * Math.PI;
      const time = index + key.at;
      if (time <= (at.at(-1) ?? -1)) throw new Error(`Camera keys out of order in "${chapter.id}" at ${key.at}`);
      at.push(time);
      [...position, yaw, Math.atan2(y, Math.hypot(x, z))].forEach((v, i) => tracks[i].push(v));
    }
  });
  const slope = tracks.map((track) => slopes(at, track));

  const read = (journey: number) => {
    const t = Math.min(at[at.length - 1], Math.max(at[0], journey));
    let i = at.findIndex((key) => key > t) - 1;
    if (i < 0) i = at.length - 2;
    const span = at[i + 1] - at[i];
    const s = (t - at[i]) / span;
    const s2 = s * s;
    const s3 = s2 * s;
    return tracks.map(
      (v, k) =>
        (2 * s3 - 3 * s2 + 1) * v[i] +
        (s3 - 2 * s2 + s) * span * slope[k][i] +
        (3 * s2 - 2 * s3) * v[i + 1] +
        (s3 - s2) * span * slope[k][i + 1],
    );
  };

  const move = (journey: number, camera: PerspectiveCamera) => {
    const [x, y, z, yaw, pitch] = read(journey);
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  };
  return { read, move };
}
