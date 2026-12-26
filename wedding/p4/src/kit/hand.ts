import { BufferAttribute, BufferGeometry } from 'three';

/** Loads the open palm sculpted by tools/hand.mjs. Metres; the palm faces +y and the fingers point to -z. */
export async function loadHand() {
  const response = await fetch(`${import.meta.env.BASE_URL}models/hand.bin`);
  if (!response.ok) throw new Error(`hand.bin: ${response.status}`);
  const data = await response.arrayBuffer();
  const [points, corners] = new Uint32Array(data, 0, 2);
  const position = Float32Array.from(new Int16Array(data, 8, points * 3), (v) => v / 80000);
  const normal = new Int8Array(data, 8 + points * 6, points * 3);
  const index = new Uint16Array(data, 8 + points * 9 + (points % 2), corners);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3, true));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}
