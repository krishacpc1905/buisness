import { BoxGeometry, CylinderGeometry, type Material } from 'three';
import type { Kit } from './materials.ts';
import {
  archFrame,
  balusterShape,
  columnShape,
  domeShape,
  finialShape,
  Masonry,
  turned,
  wallWithOpenings,
  type Opening,
} from './masonry.ts';

export const diyaShape = turned([[0.001, 0.1], [0.42, 0.12], [0.45, 0.2], [0.75, 0.42], [1, 0.72], [0.96, 0.74], [0.7, 0.5], [0.35, 0.36], [0.001, 0.34]], 20);
export const urliShape = turned([[0.001, 0], [0.55, 0.02], [0.92, 0.16], [1.08, 0.36], [1.12, 0.4], [1.04, 0.42], [0.86, 0.22], [0.5, 0.1], [0.001, 0.08]], 32);

/** A domed kiosk. `size` is its width between the outer columns. */
export function kiosk(m: Masonry, kit: Kit, x: number, y: number, z: number, size: number, height = size * 0.95) {
  const half = size / 2 - 0.08 * size;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(kit.trim, columnShape, x + sx * half, y, z + sz * half, 0, [size * 0.42, height, size * 0.42]);
  m.box(kit.trim, size * 1.02, size * 0.09, size * 1.02, x, y + height, z);
  // The sloping eave that keeps the sun out.
  m.add(kit.trim, new CylinderGeometry(size * 0.72, size * 1.02, size * 0.13, 4, 1), x, y + height + size * 0.12, z, Math.PI / 4);
  m.add(kit.trim, new CylinderGeometry(size * 0.44, size * 0.47, size * 0.14, 24), x, y + height + size * 0.24, z);
  m.add(kit.trim, domeShape, x, y + height + size * 0.3, z, 0, size * 0.44);
  m.add(kit.gold, finialShape, x, y + height + size * 0.86, z, 0, size * 0.62);
}

/** A run of turned balusters between two rails, along x. */
export function balustrade(m: Masonry, kit: Kit, x0: number, x1: number, y: number, z: number, height = 0.95) {
  const length = x1 - x0;
  const middle = (x0 + x1) / 2;
  m.box(kit.trim, length, 0.14, 0.34, middle, y, z);
  m.box(kit.trim, length, 0.13, 0.4, middle, y + height - 0.13, z);
  const n = Math.max(1, Math.round(length / 0.42));
  for (let i = 0; i < n; i++) m.add(kit.trim, balusterShape, x0 + ((i + 0.5) * length) / n, y + 0.12, z, 0, [0.42, height - 0.23, 0.42]);
}

/** A row of pointed merlons along x. */
export function merlons(m: Masonry, material: Material, x0: number, x1: number, y: number, z: number, height = 0.8) {
  const n = Math.max(1, Math.round((x1 - x0) / (height * 1.05)));
  const step = (x1 - x0) / n;
  const body = new BoxGeometry(step * 0.72, height * 0.62, 0.28);
  const cap = new CylinderGeometry(0.02, step * 0.51, height * 0.4, 4);
  cap.rotateY(Math.PI / 4);
  cap.scale(1, 1, 0.4);
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * step;
    m.add(material, body, x, y + height * 0.31, z);
    m.add(material, cap, x, y + height * 0.82, z);
  }
}

/** The deep stone eave on brackets. Stands out along +z. */
export function eave(m: Masonry, kit: Kit, x0: number, x1: number, y: number, z: number, out = 0.9) {
  const length = x1 - x0;
  const slab = new BoxGeometry(length, 0.1, out);
  slab.rotateX(0.2);
  m.add(kit.trim, slab, (x0 + x1) / 2, y, z + out / 2);
  m.box(kit.trim, length, 0.16, 0.18, (x0 + x1) / 2, y - 0.02, z + 0.06);
  const n = Math.max(2, Math.round(length / 0.95));
  const bracket = new BoxGeometry(0.13, 0.42, out * 0.62);
  bracket.rotateX(0.5);
  for (let i = 0; i < n; i++) m.add(kit.trim, bracket, x0 + ((i + 0.5) * length) / n, y - 0.33, z + out * 0.27);
}

/** A wall whose arches each carry a raised white frame. */
export function arcade(m: Masonry, kit: Kit, material: Material, width: number, height: number, depth: number, openings: Opening[], band = 0.16) {
  m.add(material, wallWithOpenings(width, height, depth, openings));
  for (const o of openings) if (o.spring !== undefined) m.add(kit.trim, archFrame(o.width, o.height, o.spring, band, 0.07), o.x, o.sill ?? 0, 0);
}
