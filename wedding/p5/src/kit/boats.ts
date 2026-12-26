import { BufferAttribute, BufferGeometry } from 'three';

/** A folded paper boat, 2 long. Its creases stay sharp because no two faces share a point. */
export const paperBoat = (() => {
  const bow = [0, 0.5, -1], stern = [0, 0.5, 1], peak = [0, 0.78, 0], low = [[0, 0, -0.42], [0, 0, 0.42]];
  const points: number[] = [];
  const face = (...corners: number[][]) => points.push(...corners.flat());
  for (const s of [-1, 1]) {
    const side = [s * 0.46, 0.34, 0], foot = [low[0], low[1]];
    const wind = (a: number[], b: number[], c: number[]) => (s > 0 ? face(a, b, c) : face(a, c, b));
    wind(bow, side, foot[0]);
    wind(foot[0], side, foot[1]);
    wind(foot[1], side, stern);
    // The folded middle that stands up like a sail.
    const mid = s * 0.05;
    wind([mid, 0.12, 0.5], [mid, 0.12, -0.5], peak);
    // The inside of the hull.
    wind(bow, [0, 0.1, -0.4], [s * 0.42, 0.33, 0]);
    wind([0, 0.1, -0.4], [0, 0.1, 0.4], [s * 0.42, 0.33, 0]);
    wind([0, 0.1, 0.4], stern, [s * 0.42, 0.33, 0]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.computeVertexNormals();
  return geometry;
})();
