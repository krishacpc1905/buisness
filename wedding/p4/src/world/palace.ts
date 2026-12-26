import { BoxGeometry, CylinderGeometry, Group, ShapeGeometry, type Material } from 'three';
import type { Kit } from '../kit/materials.ts';
import { archFrame, archShape, columnShape, domeShape, finialShape, Masonry, turned, wallWithOpenings } from '../kit/masonry.ts';
import { arcade, balustrade, eave, kiosk, merlons } from '../kit/props.ts';

/**
 * The palace plan, in metres. The gate is at 0, 0; the lake approach is +z; the water is y = 0.
 *
 *   x -34 ........ -12 ....... 12 ........ 34
 *   z   0   wing     | gatehouse |   wing (reply loggia x 22, blessings x 12)
 *   z  -8   west     | courtyard |   east
 *   z -28   Sheesh   | mehendi   |   venue model x 18, z -44
 *   z -50   terrace  | pavilion  |   open hall
 *   z -62   north edge of the roof, over the lake
 */
export const GROUND = 1.6;
export const ROOF = 8.6;
const STOREY = 3.7;
const BAY = 4.4;

const corbel = turned([[0.001, 0], [0.12, 0.05], [0.16, 0.16], [0.4, 0.34], [0.5, 0.5], [0.92, 0.82], [1, 1]], 16);

/** A hanging balcony window, standing out along +z. */
function jharokha(m: Masonry, kit: Kit, x: number, y: number, width: number) {
  const depth = width * 0.42;
  const height = width * 0.86;
  m.add(kit.trim, corbel, x, y - width * 0.52, 0.02, 0, [width * 0.5, width * 0.52, depth]);
  m.box(kit.trim, width * 1.08, 0.1, depth * 1.08, x, y, depth / 2);
  m.box(kit.pane, width * 0.86, height * 0.8, 0.05, x, y + height * 0.12, depth - 0.12);
  const opening = { width: width * 0.23, height: height * 0.6, spring: height * 0.36, sill: height * 0.2 };
  m.add(kit.trim, wallWithOpenings(width, height, 0.1, [-0.3, 0, 0.3].map((o) => ({ ...opening, x: o * width }))), x, y + 0.1, depth);
  for (const s of [-1, 1]) m.box(kit.trim, 0.1, height, depth, x + (s * (width - 0.1)) / 2, y + 0.1, depth / 2);
  m.box(kit.trim, width * 1.2, 0.09, depth * 1.35, x, y + height + 0.1, depth * 0.6);
  m.add(kit.trim, domeShape, x, y + height + 0.18, depth * 0.35, 0, [width * 0.46, width * 0.34, depth * 0.72]);
  m.add(kit.gold, finialShape, x, y + height + 0.18 + width * 0.43, depth * 0.35, 0, width * 0.42);
}

/** Two storeys of facade bays along x, faces at z = 0. */
function facadeBays(m: Masonry, kit: Kit, x0: number, bays: number, balconyAt: number) {
  for (let i = 0; i < bays; i++) {
    const x = x0 + (i + 0.5) * BAY;
    // Ground floor: a deep blind arch with a shuttered window in it.
    m.add(kit.wall, wallWithOpenings(BAY, STOREY, 0.5, [{ x: 0, width: 2.9, height: 3.1, spring: 1.7 }]), x, GROUND, 0);
    m.add(kit.trim, archFrame(2.9, 3.1, 1.7, 0.17, 0.09), x, GROUND, 0);
    m.box(kit.wall, 3.3, STOREY, 0.1, x, GROUND, -0.5);
    m.box(kit.trim, 1.3, 1.5, 0.09, x, GROUND + 0.62, -0.42);
    for (const s of [-1, 1]) m.box(kit.pane, 0.46, 1.2, 0.06, x + s * 0.28, GROUND + 0.77, -0.38);
    // Upper floor: an open gallery, or a balcony window.
    const y = GROUND + STOREY;
    if (i === balconyAt) {
      m.box(kit.wall, BAY, ROOF - y, 0.4, x, y, -0.2);
      jharokha(m, kit, x, y + 0.75, 1.9);
      for (const s of [-1, 1]) m.add(kit.trim, archFrame(0.55, 1.5, 0.95, 0.1, 0.06), x + s * 1.6, y + 0.9, 0);
    } else {
      m.at(x, y, 0, 0, () => arcade(m, kit, kit.wall, BAY, ROOF - y, 0.35, [-1.3, 0, 1.3].map((o) => ({ x: o, width: 1.06, height: 2.4, spring: 1.6 })), 0.08));
    }
    m.box(kit.trim, 0.36, ROOF - GROUND, 0.22, x - BAY / 2, GROUND, 0.06);
  }
}

/** A wing of the front: its bays, the gallery behind the upper arches, and the eaves. */
function gallery(m: Masonry, kit: Kit, x0: number, bays: number, balconyAt: number) {
  const y = GROUND + STOREY;
  facadeBays(m, kit, x0, bays, balconyAt);
  for (let i = 0; i < bays; i++) {
    const x = x0 + (i + 0.5) * BAY;
    m.box(kit.trim, 2.6, 2.1, 0.06, x, y, -2.2);
    for (const s of [-0.8, 0.8]) m.box(kit.pane, 0.8, 1.7, 0.06, x + s, y + 0.1, -2.15);
  }
  const length = bays * BAY;
  const middle = x0 + length / 2;
  m.box(kit.wall, length, ROOF - y, 0.2, middle, y, -2.35);
  m.box(kit.floor, length, 0.16, 2.3, middle, y - 0.1, -1.2);
  m.box(kit.trim, 0.36, ROOF - GROUND, 0.22, x0 + length, GROUND, 0.06);
  balustrade(m, kit, x0, x0 + length, y, -0.05, 0.75);
  eave(m, kit, x0, x0 + length, y - 0.02, 0, 0.75);
  eave(m, kit, x0, x0 + length, ROOF - 0.1, 0, 0.85);
}

function tower(m: Masonry, kit: Kit, x: number, z: number) {
  const top = 14;
  const w = 5.6;
  m.at(x, 0, z, 0, () => {
    for (let side = 0; side < 4; side++) {
      m.at(0, 0, 0, (side * Math.PI) / 2, () => {
        m.add(kit.wall, wallWithOpenings(w, top - GROUND, 0.5, [
          { x: 0, width: 1.7, height: 3.1, spring: 1.9, sill: 0.3 },
          ...[-1.2, 0, 1.2].map((o) => ({ x: o, width: 0.86, height: 1.9, spring: 1.3, sill: 9.1 })),
        ]), 0, GROUND, w / 2);
        m.add(kit.trim, archFrame(1.7, 3.1, 1.9, 0.18, 0.09), 0, GROUND + 0.3, w / 2);
        for (const o of [-1.2, 0, 1.2]) m.add(kit.trim, archFrame(0.86, 1.9, 1.3, 0.09, 0.06), o, GROUND + 9.1, w / 2);
        m.box(kit.pane, 4, 2.4, 0.06, 0, GROUND + 8.9, w / 2 - 0.6);
        m.box(kit.pane, 2, 3.2, 0.06, 0, GROUND + 0.3, w / 2 - 0.6);
        m.at(0, 0, w / 2, 0, () => jharokha(m, kit, 0, GROUND + 4.7, 2.1));
        eave(m, kit, -w / 2, w / 2, ROOF + 0.3, w / 2, 0.6);
        eave(m, kit, -w / 2, w / 2, top - 0.1, w / 2, 0.7);
        merlons(m, kit.trim, -w / 2, w / 2, top, w / 2 - 0.15, 0.7);
      });
    }
    m.box(kit.trim, w + 0.5, GROUND + 2, w + 0.5, 0, -2, 0);
    m.box(kit.floor, w, 0.3, w, 0, top - 0.2, 0);
    kiosk(m, kit, 0, top, 0, 3.5, 2.5);
  });
}

function gatehouse(m: Masonry, kit: Kit) {
  const top = 14;
  const half = 6.2;
  const face = 1.6;
  m.at(0, 0, face, 0, () => {
    m.add(kit.wall, wallWithOpenings(half * 2, top - GROUND, 1.5, [{ x: 0, width: 5.2, height: 8, spring: 5.1 }]), 0, GROUND, 0);
    m.add(kit.trim, archFrame(5.2, 8, 5.1, 0.2, 0.12), 0, GROUND, 0);
    for (const s of [-1, 1]) {
      m.box(kit.trim, 0.42, ROOF - GROUND + 0.4, 0.4, s * 3.75, GROUND, 0.12);
      m.box(kit.trim, 0.5, top - GROUND, 0.4, s * 6.05, GROUND, 0.1);
      // Tall blind niches, and lamp niches under them.
      m.add(kit.trim, archFrame(1.15, 3.6, 2.8, 0.17, 0.1), s * 4.95, GROUND + 3.3, 0);
      m.add(kit.honey, new ShapeGeometry(archShape(1.15, 3.6, 2.8)), s * 4.95, GROUND + 3.3, 0.012);
      m.add(kit.trim, archFrame(1, 1.9, 1.2, 0.15, 0.1), s * 4.95, GROUND + 0.8, 0);
      m.add(kit.honey, new ShapeGeometry(archShape(1, 1.9, 1.2)), s * 4.95, GROUND + 0.8, 0.012);
      m.box(kit.trim, 1.3, 0.12, 0.3, s * 4.95, GROUND + 0.72, 0.1);
      const roundel = new CylinderGeometry(0.42, 0.42, 0.08, 28).rotateX(Math.PI / 2);
      m.add(kit.trim, roundel, s * 2.75, GROUND + 7.45, 0.04);
      m.add(kit.gold, new CylinderGeometry(0.1, 0.12, 0.12, 16).rotateX(Math.PI / 2), s * 2.75, GROUND + 7.45, 0.12);
      jharokha(m, kit, s * 4.6, ROOF + 1.6, 1.6);
    }
    jharokha(m, kit, 0, ROOF + 1.6, 2.5);
    eave(m, kit, -half, half, ROOF + 0.5, 0, 1);
    eave(m, kit, -half, half, top - 0.1, 0, 0.8);
    merlons(m, kit.trim, -half, half, top, -0.15);
  });
  // The wall behind the great arch, with the doorway and the sun of Mewar above it.
  m.add(kit.wall, wallWithOpenings(6, 8.4, 0.4, [{ x: 0, width: 4.2, height: 4.9 }]), 0, GROUND, 0.2);
  m.box(kit.trim, 4.7, 0.26, 0.2, 0, GROUND + 4.9, 0.26);
  for (const s of [-1, 1]) m.box(kit.trim, 0.26, 4.9, 0.2, s * 2.22, GROUND, 0.26);
  m.at(0, GROUND + 6.45, 0.22, 0, () => {
    const ray = new CylinderGeometry(0.001, 0.11, 0.62, 4).translate(0, 0.84, 0).scale(1, 1, 0.3);
    for (let i = 0; i < 16; i++) m.add(kit.gold, ray.clone().scale(1, i % 2 ? 0.82 : 1, 1).rotateZ((i / 16) * Math.PI * 2), 0, 0, 0.05);
    m.add(kit.gold, turned([[0.56, 0], [0.56, 0.05], [0.44, 0.07], [0.43, 0.05], [0.42, 0.06], [0.33, 0.2], [0.15, 0.27], [0.001, 0.28]], 32).rotateX(Math.PI / 2));
  });
  // The passage through to the courtyard.
  for (const s of [-1, 1]) {
    m.box(kit.wall, 0.3, 5.8, 8, s * 2.5, GROUND, -4);
    m.box(kit.trim, 0.12, 0.7, 7.6, s * 2.33, GROUND, -4);
    m.box(kit.wall, 0.4, top - ROOF + 0.4, face + 8, s * 6, ROOF - 0.4, -3.2);
  }
  m.box(kit.trim, 5, 0.2, 8, 0, GROUND + 5.7, -4);
  m.box(kit.wall, 12.4, top - ROOF, 0.4, 0, ROOF, -7.8);
  m.at(0, 0, -8, Math.PI, () => {
    merlons(m, kit.trim, -half, half, top, -0.15);
    for (const o of [-3.8, 0, 3.8]) {
      m.add(kit.trim, archFrame(1.5, 3, 2, 0.15, 0.08), o, ROOF + 1, 0);
      m.add(kit.pane, new ShapeGeometry(archShape(1.5, 3, 2)), o, ROOF + 1, 0.02);
    }
  });
  m.box(kit.floor, 12.4, 0.3, 9.6, 0, top - 0.25, -3.2);
  m.add(kit.trim, new CylinderGeometry(4, 4.1, 1.1, 40), 0, top + 0.5, -3.4);
  m.add(kit.trim, domeShape, 0, top + 1, -3.4, 0, [4, 4.3, 4]);
  m.add(kit.gold, finialShape, 0, top + 6.4, -3.4, 0, 3.4);
  for (const sx of [-1, 1]) for (const z of [0.1, -6.8]) kiosk(m, kit, sx * 5, top, z, 2, 1.7);
}

/** The loggia on the front of the roof, where the guest replies. */
function loggia(m: Masonry, kit: Kit, x: number) {
  const width = 10.4;
  const height = 3.9;
  m.at(x, ROOF, -0.7, 0, () => {
    arcade(m, kit, kit.trim, width, height, 0.5, [-3.3, 0, 3.3].map((o) => ({ x: o, width: 2.75, height: 3.1, spring: 1.9 })), 0.1);
    m.at(0, 0, -0.5, Math.PI, () => {
      for (const o of [-3.3, 0, 3.3]) m.add(kit.honey, archFrame(2.75, 3.1, 1.9, 0.12, 0.08), o, 0, 0);
    });
    for (const o of [-1.65, 1.65]) m.add(kit.trim, columnShape, o, 0, -0.25, 0, [2.1, 1.95, 2.1]);
    for (const o of [-width / 2 + 0.3, width / 2 - 0.3]) {
      m.add(kit.trim, columnShape, o, 0, -4.2, 0, [1.7, height, 1.7]);
      m.box(kit.trim, 0.3, 0.5, 4, o, height - 0.5, -2.3);
    }
    m.box(kit.trim, width + 0.6, 0.3, 5.1, 0, height, -2.2);
    m.box(kit.trim, width, 0.5, 0.3, 0, height - 0.5, -4.2);
    eave(m, kit, -width / 2 - 0.3, width / 2 + 0.3, height - 0.06, 0, 0.9);
    merlons(m, kit.trim, -width / 2, width / 2, height + 0.3, 0, 0.55);
    balustrade(m, kit, -width / 2, width / 2, 0, 0.2, 0.95);
    for (const o of [-3.6, 3.6]) kiosk(m, kit, o, height + 0.3, -2.2, 1.7, 1.3);
  });
}

/** Everything a guest can see of the palace from outside. The venue chapter shows the same group in miniature. */
export function createPalace(kit: Kit) {
  const m = new Masonry();
  gatehouse(m, kit);

  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 6.2 : -28.2;
    gallery(m, kit, x0, 5, 2);
    m.box(kit.trim, 22.4, GROUND + 2, 1, s * 17.2, -2, -0.1);
    tower(m, kit, s * 31.2, -2.6);
    tower(m, kit, s * 31.2, -59.4);
    loggia(m, kit, s * 22);
    // The blessings terrace: two kiosks with the balustrade between them.
    for (const x of [9, 15.4]) kiosk(m, kit, s * x, ROOF, -1.7, 2.4, 2.35);
    const span = [6.3, 16.8].map((x) => x * s).sort((a, b) => a - b);
    balustrade(m, kit, span[0], span[1], ROOF, -0.35);

    // Side walls, seen from the lake at an angle and on the miniature.
    m.at(s * 34, 0, -31, (s * Math.PI) / 2, () => {
      m.box(kit.trim, 52, GROUND + 2, 0.9, 0, -2, -0.2);
      m.box(kit.wall, 52, ROOF - GROUND, 0.4, 0, GROUND, -0.25);
      for (let i = -5; i <= 5; i++) {
        m.add(kit.trim, archFrame(2.6, 3.1, 1.8, 0.18, 0.1), i * 4.6, GROUND, -0.05);
        m.add(kit.trim, archFrame(1.6, 2.2, 1.4, 0.13, 0.08), i * 4.6, GROUND + STOREY + 0.5, -0.05);
        m.add(kit.pane, new ShapeGeometry(archShape(1.6, 2.2, 1.4)), i * 4.6, GROUND + STOREY + 0.5, -0.03);
      }
      eave(m, kit, -26, 26, GROUND + STOREY, 0, 0.7);
      eave(m, kit, -26, 26, ROOF - 0.1, 0, 0.8);
      merlons(m, kit.trim, -26, 26, ROOF, -0.2);
    });

    // Courtyard side.
    m.at(s * 12, GROUND, -18, (-s * Math.PI) / 2, () => {
      arcade(m, kit, kit.wall, 20, STOREY, 0.4, [-7.5, -3.75, 0, 3.75, 7.5].map((x) => ({ x, width: 2.7, height: 3, spring: 1.7 })), 0.16);
      m.box(kit.honey, 20, ROOF - GROUND, 0.2, 0, 0, -2);
      m.at(0, STOREY, 0, 0, () => arcade(m, kit, kit.wall, 20, ROOF - GROUND - STOREY, 0.4, [-7.5, -3.75, 0, 3.75, 7.5].map((x) => ({ x, width: 2, height: 2.3, spring: 1.4, sill: 0.55 })), 0.12));
      m.box(kit.floor, 20, 0.16, 2, 0, STOREY - 0.1, -1);
      eave(m, kit, -10, 10, STOREY - 0.02, 0, 0.7);
      eave(m, kit, -10, 10, ROOF - GROUND - 0.1, 0, 0.8);
    });
  }
  const group = new Group();

  // Courtyard north wall, with the door to the women's quarters.
  m.at(0, GROUND, -28, 0, () => {
    arcade(m, kit, kit.wall, 24, ROOF - GROUND, 0.5, [{ x: 0, width: 2.4, height: 4, spring: 2.6 }], 0.22);
    for (const x of [-9, -5.2, 5.2, 9]) {
      m.add(kit.trim, archFrame(2.4, 3, 1.8, 0.16, 0.09), x, 0, 0);
      m.add(kit.honey, new ShapeGeometry(archShape(2.4, 3, 1.8)), x, 0, 0.012);
    }
    for (const x of [-7.5, 0, 7.5]) jharokha(m, kit, x, STOREY + 1.1, 1.9);
    eave(m, kit, -12, 12, ROOF - GROUND - 0.1, 0, 0.8);
  });
  m.at(0, GROUND, -8, Math.PI, () => {
    for (const s of [-1, 1]) {
      m.box(kit.wall, 9.4, ROOF - GROUND, 0.4, s * 7.3, 0, -0.2);
      m.add(kit.trim, archFrame(2.4, 3, 1.8, 0.16, 0.09), s * 7.3, 0, 0);
      m.add(kit.honey, new ShapeGeometry(archShape(2.4, 3, 1.8)), s * 7.3, 0, 0.012);
    }
    m.box(kit.wall, 5.4, ROOF - GROUND - 5.6, 0.4, 0, 5.6, -0.2);
    eave(m, kit, -12, 12, ROOF - GROUND - 0.1, 0, 0.8);
  });
  m.box(kit.floor, 24, 0.3, 28, 0, GROUND - 0.3, -14);

  // The roof, with openings for the courtyard and the stair.
  const slab = (x0: number, x1: number, z0: number, z1: number) =>
    m.box(kit.floor, x1 - x0, 0.36, z1 - z0, (x0 + x1) / 2, ROOF - 0.36, (z0 + z1) / 2);
  slab(-34, -6, -8, 0);
  slab(6, 34, -8, 0);
  slab(12, 34, -62, -8);
  slab(-12, 12, -62, -28);
  slab(-29.3, -12, -62, -8);
  slab(-34, -32.3, -62, -8);
  slab(-32.3, -29.3, -39.5, -8);
  slab(-32.3, -29.3, -62, -45.5);
  // Low walls round the courtyard.
  for (const s of [-1, 1]) m.at(s * 12, 0, -18, Math.PI / 2, () => balustrade(m, kit, -10, 10, ROOF, 0, 0.9));
  balustrade(m, kit, -12, 12, ROOF, -28, 0.9);

  // The north side, over the lake.
  m.at(0, 0, -62, Math.PI, () => {
    m.box(kit.trim, 56.8, GROUND + 2, 0.9, 0, -2, -0.2);
    m.box(kit.wall, 56.8, ROOF - GROUND, 0.4, 0, GROUND, -0.25);
    for (let i = -6; i <= 6; i++) m.add(kit.trim, archFrame(2.6, 5.4, 4, 0.18, 0.1), i * 4.3, GROUND, -0.05);
    eave(m, kit, -28.4, 28.4, ROOF - 0.1, 0, 0.8);
    m.box(kit.trim, 56.8, 0.55, 0.35, 0, ROOF, -0.2);
    merlons(m, kit.trim, -28.4, 28.4, ROOF + 0.55, -0.2, 0.75);
  });

  // The water steps, with a kiosk on either side.
  for (let i = 0; i < 7; i++) m.box(i % 2 ? kit.trim : kit.honey, 19, 2.6, 1.35, 0, GROUND - 2.6 - i * 0.27, 5.6 + i * 1.1);
  m.box(kit.floor, 19, 0.3, 5.6, 0, GROUND - 0.3, 2.2);
  for (const s of [-1, 1]) {
    m.box(kit.trim, 3.3, 3, 12.4, s * 11.1, -2.2, 6.6);
    kiosk(m, kit, s * 11.1, 0.8, 10.6, 2.7, 2.5);
  }

  m.finish(group, true, 24);
  return group;
}

/** A plain rectangular room: floor, ceiling and four walls, each side open where a doorway is asked for. */
export function room(
  m: Masonry,
  kit: Kit,
  size: { x0: number; x1: number; z0: number; z1: number; floor: number; height: number },
  doors: { north?: number; south?: number; east?: number; west?: number },
  faces: { wall: Material; floor: Material; ceiling: Material } = { wall: kit.wall, floor: kit.roomFloor, ceiling: kit.trim },
) {
  const { x0, x1, z0, z1, floor, height } = size;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const wall = (length: number, x: number, z: number, turn: number, door?: number) =>
    m.at(x, floor, z, turn, () => {
      const opening = door === undefined ? [] : [{ x: door, width: 2.1, height: 3.5, spring: 2.3 }];
      m.add(faces.wall, wallWithOpenings(length, height, 0.3, opening));
      if (door !== undefined) m.add(kit.trim, archFrame(2.1, 3.5, 2.3, 0.18, 0.06), door, 0, 0);
    });
  const slabX = new BoxGeometry(x1 - x0 + 0.6, 0.2, z1 - z0 + 0.6);
  m.add(faces.floor, slabX, cx, floor - 0.1, cz);
  m.add(faces.ceiling, slabX, cx, floor + height + 0.1, cz);
  // Each door is given as a world coordinate along its wall.
  wall(x1 - x0, cx, z0, 0, doors.north === undefined ? undefined : doors.north - cx);
  wall(x1 - x0, cx, z1, Math.PI, doors.south === undefined ? undefined : cx - doors.south);
  wall(z1 - z0, x0, cz, Math.PI / 2, doors.west === undefined ? undefined : cz - doors.west);
  wall(z1 - z0, x1, cz, -Math.PI / 2, doors.east === undefined ? undefined : doors.east - cz);
}
