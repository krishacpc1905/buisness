import { CylinderGeometry, ExtrudeGeometry, Group, Shape, SphereGeometry, Vector3 } from 'three';
import { finialShape, Masonry, tallLampShape, pillarShape, turned, wallWithOpenings } from '../kit/masonry.ts';
import type { Kit } from '../kit/materials.ts';
import { shelter } from '../kit/surface.ts';
import { GROUND } from './land.ts';
import { drips } from './rain.ts';

/** The floor of the veranda. */
export const FLOOR = GROUND + 0.7;
/** The wall that the photos hang on. */
export const WALL = -26;
export const MANDAPAM = { x: 8, z: -60, floor: GROUND + 0.7 };
export const JETTY = { x: 2, end: -89, deck: 0.98 };

interface Roof { width: number; depth: number; eave: number; rise: number; /** The share of the height that ends in an upright gable. */ gable?: number }

/** A Kerala roof: steep clay tiles on all four sides, with a carved gable at each end of the ridge. The ridge runs along x. */
export function tiledRoof(m: Masonry, kit: Kit, { width, depth, eave, rise, gable = 0.34 }: Roof, cover = kit.tiles) {
  const [hw, hd] = [width / 2, depth / 2];
  const top = eave + rise;
  const x = hw - hd * (1 - gable), z = hd * gable, y = eave + rise * (1 - gable), out = 0.42;
  for (const s of [-1, 1]) {
    // The long sides, up to the foot of the gables and then on to the ridge.
    m.slope(cover, [[-hw * s, eave, hd * s], [hw * s, eave, hd * s], [x * s, y, z * s], [-x * s, y, z * s]]);
    m.slope(cover, [[(-x - out) * s, y, z * s], [(x + out) * s, y, z * s], [(x + out) * s, top, 0], [(-x - out) * s, top, 0]]);
    // The short sides.
    m.slope(cover, [[hw * s, eave, hd * s], [hw * s, eave, -hd * s], [x * s, y, -z * s], [x * s, y, z * s]]);
    // Boarded underneath, a hand lower.
    const d = 0.13;
    m.slope(kit.teak, [[hw * s, eave - d, hd * s], [-hw * s, eave - d, hd * s], [-x * s, y - d, z * s], [x * s, y - d, z * s]]);
    m.slope(kit.teak, [[hw * s, eave - d, -hd * s], [hw * s, eave - d, hd * s], [x * s, y - d, z * s], [x * s, y - d, -z * s]]);
    m.slope(kit.teak, [[(x + out) * s, y - d, z * s], [(-x - out) * s, y - d, z * s], [(-x - out) * s, top - d, 0], [(x + out) * s, top - d, 0]]);
    // The gable: boards, a sun of brass, and bargeboards that cross at the top.
    const board = new Shape();
    board.moveTo(-z, 0).lineTo(z, 0).lineTo(0, top - y).closePath();
    m.add(kit.carved, new ExtrudeGeometry(board, { depth: 0.1, bevelEnabled: false }), x * s - (s > 0 ? 0.1 : 0), y, 0, Math.PI / 2);
    for (let i = 1; i < 5; i++) m.box(kit.teak, 0.07, 0.05, z * 2 * (1 - i / 5.4), x * s + s * 0.04, y + ((top - y) * i) / 5.4, 0);
    m.add(kit.polished, new SphereGeometry(Math.min(0.24, z * 0.16), 14, 8).scale(0.4, 1, 1), (x + 0.06) * s, y + (top - y) * 0.36, 0);
    for (const t of [-1, 1]) m.beam(kit.carved, [(x + out) * s, y - 0.16, z * 1.06 * t], [(x + out) * s, top + 0.3, -0.1 * t], 0.07, 0.24);
    // Half-round tiles close the hips.
    for (const t of [-1, 1]) m.rod(cover, [hw * s, eave + 0.02, hd * t], [x * s, y + 0.05, z * t], 0.13, 7);
    // Eave boards, and the ends of the rafters showing below them.
    m.box(kit.carved, width + 0.06, 0.2, 0.06, 0, eave - 0.21, hd * s);
    m.box(kit.carved, 0.06, 0.2, depth + 0.06, hw * s, eave - 0.21, 0);
  }
  m.rod(cover, [-x - out, top + 0.04, 0], [x + out, top + 0.04, 0], 0.15, 7);
  for (const s of [-1, 1]) m.add(kit.polished, finialShape, (x + out - 0.1) * s, top + 0.12, 0, 0, Math.min(0.85, rise * 0.3));
}

/** A window of upright wooden bars in a heavy frame, facing +z. */
function barred(m: Masonry, kit: Kit, x: number, y: number, z: number, w: number, h: number) {
  m.box(kit.pane, w, h, 0.04, x, y, z - 0.1);
  for (const s of [-1, 1]) {
    m.box(kit.carved, 0.13, h + 0.34, 0.17, x + s * (w / 2 + 0.065), y - 0.17, z + 0.02);
    m.box(kit.carved, w + 0.5, 0.13, 0.19, x, s > 0 ? y + h : y - 0.13, z + 0.03);
  }
  const n = Math.round(w / 0.17);
  for (let i = 1; i < n; i++) m.box(kit.carved, 0.045, h, 0.045, x - w / 2 + (i * w) / n, y, z + 0.02);
  m.box(kit.carved, w, 0.05, 0.07, x, y + h * 0.5, z + 0.02);
}

/** A panelled double door, its leaves open into the room by `open`. */
function doorway(m: Masonry, kit: Kit, x: number, y: number, z: number, w: number, h: number, open: number) {
  // A dim hall behind it, with a lamp on the floor and a barred window to the court.
  for (const s of [-1, 1]) m.box(kit.plaster, 0.1, h + 0.3, 3.1, x + s * (w / 2 + 0.4), y, z - 1.95);
  m.box(kit.teak, w + 0.9, 0.08, 3.1, x, y + h + 0.12, z - 1.95);
  m.box(kit.plaster, w + 0.9, h + 0.3, 0.1, x, y, z - 3.5);
  barred(m, kit, x, 1.05, z - 3.42, 1.1, 1.1);
  m.add(kit.polished, tallLampShape, x, y, z - 2.5, 0, 1.05);
  for (const s of [-1, 1]) {
    m.box(kit.carved, 0.24, h + 0.24, 0.34, x + s * (w / 2 + 0.12), y, z + 0.02);
    m.at(x + (s * w) / 2, y, z - 0.08, s * open, () => {
      m.box(kit.carved, w / 2, h, 0.07, (-s * w) / 4, 0, 0);
      for (const py of [0.2, h * 0.36, h * 0.68]) {
        m.box(kit.teak, w / 2 - 0.24, h * 0.26, 0.03, (-s * w) / 4, py, 0.045);
        m.add(kit.polished, new SphereGeometry(0.055, 12, 8), (-s * w) / 4, py + h * 0.13, 0.06);
      }
    });
  }
  m.box(kit.carved, w + 0.9, 0.3, 0.42, x, y + h, z + 0.02);
  m.box(kit.brass, w + 0.5, 0.05, 0.02, x, y + h + 0.12, z + 0.24);
  m.box(kit.granite, w + 0.6, 0.14, 0.6, x, y, z + 0.1);
}

function gatehouse(m: Masonry, kit: Kit) {
  const y = GROUND;
  for (const s of [-1, 1]) {
    m.box(kit.laterite, 2.6, 3.35, 3.9, s * 3.0, y, 0);
    m.box(kit.granite, 2.8, 0.3, 4.1, s * 3.0, y, 0);
    // A bench on either side for whoever has to wait.
    m.box(kit.laterite, 2.5, 0.52, 0.9, s * 3.05, y, 2.35);
    m.box(kit.oxide, 2.64, 0.07, 1.02, s * 3.05, y + 0.52, 2.35);
    m.add(kit.carved, pillarShape, s * 1.95, y + 0.16, 2.68, 0, [1.25, 3.0, 1.25]);
    m.add(kit.carved, pillarShape, s * 4.15, y + 0.16, 2.68, 0, [1.25, 3.0, 1.25]);
    for (const x of [1.95, 4.15]) m.box(kit.granite, 0.52, 0.17, 0.52, s * x, y, 2.68);
    // A niche for a lamp.
    m.box(kit.shadow, 0.36, 0.46, 0.05, s * 3.05, y + 1.75, 1.94);
    m.box(kit.granite, 0.56, 0.08, 0.2, s * 3.05, y + 1.68, 2.0);
    // The frame the doors hang in.
    m.box(kit.carved, 0.24, 3.05, 0.42, s * 1.58, y, 0.6);
    // The wall that runs away on both sides, with its own little roof.
    m.box(kit.laterite, 28.5, 1.95, 0.55, s * 18.5, y, 0);
    m.box(kit.granite, 28.5, 0.22, 0.75, s * 18.5, y, 0);
    for (const t of [-1, 1]) m.slope(kit.tiles, t > 0
      ? [[s * 18.5 - 14.3, y + 1.93, 0.55], [s * 18.5 + 14.3, y + 1.93, 0.55], [s * 18.5 + 14.3, y + 2.4, 0], [s * 18.5 - 14.3, y + 2.4, 0]]
      : [[s * 18.5 + 14.3, y + 1.93, -0.55], [s * 18.5 - 14.3, y + 1.93, -0.55], [s * 18.5 - 14.3, y + 2.4, 0], [s * 18.5 + 14.3, y + 2.4, 0]]);
    m.rod(kit.tiles, [s * 18.5 - 14.3, y + 2.42, 0], [s * 18.5 + 14.3, y + 2.42, 0], 0.1, 6);
  }
  m.box(kit.carved, 3.6, 0.36, 0.5, 0, y + 3.02, 0.6);
  m.box(kit.carved, 9.2, 0.26, 0.26, 0, y + 3.18, 2.68);
  m.box(kit.teak, 8.7, 0.08, 4.0, 0, y + 3.36, 0);
  for (let i = 0; i < 9; i++) m.box(kit.carved, 0.12, 0.16, 5.6, -4 + i, y + 3.42, 0.2);
  // Two roofs, one above the other, with a slatted loft between them.
  m.at(0, y + 0, 0.1, 0, () => tiledRoof(m, kit, { width: 11, depth: 7.4, eave: 3.42, rise: 2.7, gable: 0.62 }));
  m.box(kit.plaster, 6.2, 1.5, 2.8, 0, y + 4.75, 0.1);
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) m.box(kit.carved, 0.09, 1.1, 0.08, -2.75 + i * 0.262, y + 5.05, 0.1 + s * 1.43);
  for (const s of [-1, 1]) for (const by of [5.0, 6.12]) m.box(kit.carved, 6.3, 0.12, 0.13, 0, y + by, 0.1 + s * 1.45);
  m.at(0, y, 0.1, 0, () => tiledRoof(m, kit, { width: 8.4, depth: 4.9, eave: 6.15, rise: 2.35, gable: 0.45 }));
  // Steps up from the water, worn granite between laterite cheeks.
  for (let i = 0; i < 8; i++) m.box(kit.granite, 7.0, 1.7, 0.78, 0, GROUND - 1.7 - i * 0.25, 8.7 + i * 0.62);
  m.box(kit.granite, 7.2, 0.05, 5.6, 0, GROUND, 5.6);
  for (const s of [-1, 1]) {
    m.box(kit.laterite, 0.6, 2.6, 4.2, s * 3.8, -0.75, 10.4);
    m.box(kit.granite, 0.76, 0.1, 4.36, s * 3.8, 1.85, 10.4);
  }
  // A path of slabs to the flower carpet and on to the house.
  m.box(kit.granite, 2.6, 0.05, 4.6, 0, GROUND, -4.3);
  m.box(kit.granite, 2.6, 0.05, 5.4, 0, GROUND, -18.2);
}

function mainHouse(m: Masonry, kit: Kit) {
  const y = FLOOR;
  m.box(kit.laterite, 33.6, 0.66, 23.2, 0, GROUND, -33.2);
  m.box(kit.granite, 34, 0.09, 23.6, 0, FLOOR - 0.16, -33.2);
  m.box(kit.oxide, 33.6, 0.08, 23.2, 0, FLOOR - 0.08, -33.2);
  for (let i = 0; i < 3; i++) for (const z of [-21.45, -44.95]) m.box(kit.granite, 4.4 + i * 0.7, 0.23, 0.42, 0, GROUND + 0.46 - i * 0.23, z + Math.sign(z + 33) * i * 0.4);

  // Front and back are alike: a long plastered wall behind a row of pillars.
  const side = (openings: { x: number; door?: boolean }[]) => {
    m.add(kit.plaster, wallWithOpenings(30, 3.4, 0.4, openings.map(({ x, door }) => (door ? { x, width: 1.9, height: 2.5 } : { x, width: 1.3, height: 1.4, sill: 0.95 }))), 0, 0, 0);
    // A brick foot with a rail on it, broken by the door in the middle.
    for (const s of [-1, 1]) {
      m.box(kit.laterite, 13.85, 0.5, 0.06, s * 8.12, 0, 0.02);
      m.box(kit.carved, 13.85, 0.1, 0.14, s * 8.12, 0.5, 0.04);
    }
    m.box(kit.carved, 30.1, 0.16, 0.16, 0, 3.0, 0.05);
    for (const { x, door } of openings) if (door) doorway(m, kit, x, 0, 0, 1.9, 2.5, 1.15); else barred(m, kit, x, 0.95, 0, 1.3, 1.4);
    for (let i = 0; i < 9; i++) {
      const x = -16.4 + i * 4.1;
      m.box(kit.granite, 0.52, 0.2, 0.52, x, 0, 3.75);
      m.add(kit.carved, pillarShape, x, 0.2, 3.75, 0, [1.3, 2.55, 1.3]);
      for (const s of [-1, 1]) if (Math.abs(x + s) < 16.5) m.beam(kit.carved, [x, 2.35, 3.75], [x + s * 0.62, 2.8, 3.75], 0.1, 0.12);
    }
    m.box(kit.carved, 33.4, 0.26, 0.26, 0, 2.75, 3.75);
    m.box(kit.teak, 33.4, 0.07, 4.6, 0, 3.1, 2.1);
    for (let i = 0; i < 40; i++) m.box(kit.carved, 0.1, 0.13, 4.5, -16.4 + i * 0.84, 2.98, 2.1);
  };
  m.at(0, y, WALL, 0, () => side([{ x: 0, door: true }, { x: 12.5 }]));
  m.at(0, y, -41, Math.PI, () => side([{ x: 0, door: true }, { x: -12 }, { x: -8 }, { x: -4 }, { x: 4 }, { x: 8 }, { x: 12 }]));
  for (const s of [-1, 1]) {
    m.at(s * 15, y, -33.5, (s * Math.PI) / 2, () => {
      m.add(kit.laterite, wallWithOpenings(15, 3.4, 0.4, [-4.5, 0, 4.5].map((x) => ({ x, width: 1.3, height: 1.4, sill: 0.95 }))));
      for (const x of [-4.5, 0, 4.5]) barred(m, kit, x, 0.95, 0, 1.3, 1.4);
    });
    for (const z of [-26.5, -30.7, -36.3, -40.5]) {
      m.box(kit.granite, 0.52, 0.2, 0.52, s * 16.4, y, z);
      m.add(kit.carved, pillarShape, s * 16.4, y + 0.2, z, 0, [1.3, 2.55, 1.3]);
    }
    m.box(kit.carved, 0.26, 0.26, 22.4, s * 16.4, y + 2.75, -33.4);
  }
  // Four roofs round the inner court: two long ones, and two short ones that join them.
  m.at(0, 0, -27.3, 0, () => tiledRoof(m, kit, { width: 38, depth: 13.8, eave: 4.55, rise: 4.7 }));
  m.at(0, 0, -39.1, 0, () => tiledRoof(m, kit, { width: 38, depth: 13.8, eave: 4.55, rise: 4.7 }));
  // The upper storey over the front door.
  m.at(0, 0, -27.3, 0, () => {
    m.box(kit.plaster, 10.4, 3.4, 5.2, 0, 7.1, 0);
    for (const s of [-1, 1]) m.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      for (const x of [-3.2, 0, 3.2]) barred(m, kit, x, 8.35, 2.62, 1.5, 1.35);
      m.box(kit.carved, 10.5, 0.16, 0.14, 0, 8.02, 2.62);
      m.box(kit.carved, 10.5, 0.16, 0.14, 0, 9.95, 2.62);
    });
    tiledRoof(m, kit, { width: 13.6, depth: 8.2, eave: 10.1, rise: 3.3, gable: 0.42 });
  });
}

function mandapam(m: Masonry, kit: Kit) {
  m.at(MANDAPAM.x, GROUND, MANDAPAM.z, 0, () => {
    m.box(kit.laterite, 7.6, 0.36, 7.6, 0, 0, 0);
    m.box(kit.granite, 7.8, 0.07, 7.8, 0, 0.3, 0);
    m.box(kit.laterite, 6.7, 0.34, 6.7, 0, 0.36, 0);
    m.box(kit.oxide, 6.9, 0.07, 6.9, 0, 0.64, 0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      m.box(kit.granite, 0.72, 0.24, 0.72, s * 2.7, 0.7, t * 2.7);
      m.add(kit.carved, pillarShape, s * 2.7, 0.94, t * 2.7, 0, [2, 2.75, 2]);
      for (const y of [1.35, 2.35, 3.2]) m.add(kit.polished, new CylinderGeometry(0.29, 0.29, 0.07, 20), s * 2.7, y, t * 2.7);
      for (const [dx, dz] of [[-s, 0], [0, -t]]) m.beam(kit.carved, [s * 2.7, 3.05, t * 2.7], [s * 2.7 + dx * 0.8, 3.66, t * 2.7 + dz * 0.8], 0.12, 0.16);
    }
    for (const s of [-1, 1]) {
      m.box(kit.carved, 6.3, 0.34, 0.32, 0, 3.66, s * 2.7);
      m.box(kit.carved, 0.32, 0.34, 6.3, s * 2.7, 3.66, 0);
      m.box(kit.brass, 6.34, 0.06, 0.02, 0, 3.8, s * 2.87);
      m.box(kit.brass, 0.02, 0.06, 6.34, s * 2.87, 3.8, 0);
    }
    // A plaited palm-leaf roof, steep enough for this much rain.
    const [e, y, top] = [4.35, 3.72, 7.3];
    for (let i = 0; i < 4; i++) m.at(0, 0, 0, (i * Math.PI) / 2, () => {
      m.slope(kit.plait, [[-e, y, e], [e, y, e], [0, top, 0]]);
      m.slope(kit.plait, [[e, y - 0.16, e], [-e, y - 0.16, e], [0, top - 0.3, 0]]);
      m.box(kit.plait, e * 2, 0.16, 0.05, 0, y - 0.16, e);
      m.rod(kit.plait, [e, y + 0.02, e], [0, top + 0.03, 0], 0.09, 6);
      for (let k = -3; k <= 3; k++) m.beam(kit.carved, [k * 1.15, y - 0.12, e - 0.08], [k * 0.16, top - 0.62, 0.5], 0.07, 0.09);
    });
    m.add(kit.polished, finialShape, 0, top - 0.12, 0, 0, 1.25);
    for (let i = 0; i < 2; i++) m.box(kit.granite, 0.42, 0.24, 2.6, 4.0 + i * 0.4, 0.24 - i * 0.24, 0);
  });
}

function jetty(m: Masonry, kit: Kit) {
  const { x, end, deck } = JETTY;
  m.box(kit.teak, 2.6, 0.09, -76.4 - end, x, deck, (end - 76.4) / 2);
  for (const s of [-1, 1]) {
    m.box(kit.carved, 0.16, 0.2, -76.4 - end, x + s * 1.1, deck - 0.2, (end - 76.4) / 2);
    for (let i = 0; i < 5; i++) {
      const z = -78.6 - i * 2.5, tall = i === 4 ? 1.5 : 0.62;
      m.rod(kit.tarred, [x + s * 1.38, -1.4, z], [x + s * 1.38, deck + tall, z], 0.11, 9, 0.09);
      m.rod(kit.plait, [x + s * 1.38, deck + tall - 0.24, z], [x + s * 1.38, deck + tall - 0.12, z], 0.115, 9);
    }
  }
  m.box(kit.granite, 2.8, 0.3, 1.3, x, GROUND - 0.42, -77.2);
  m.box(kit.granite, 2.8, 0.3, 0.7, x, GROUND - 0.24, -76.7);
}

/** The house by the water: gate, front yard, veranda, the pavilion behind it and the jetty on the lake. */
export function createHouse(kit: Kit) {
  const group = new Group();
  group.name = 'house';
  shelter(0, 0.1, 5.2, 3.6, GROUND + 3.4);
  shelter(0, -33.2, 18.9, 12.8, 4.55);
  shelter(MANDAPAM.x, MANDAPAM.z, 4.3, 4.3, GROUND + 3.7);
  const m = new Masonry();
  gatehouse(m, kit);
  mainHouse(m, kit);
  mandapam(m, kit);
  jetty(m, kit);
  m.finish(group, true, 24);
  // Water still runs off the eaves after the rain.
  const falling = drips([
    [new Vector3(-5.4, GROUND + 3.3, 3.82), new Vector3(5.4, GROUND + 3.3, 3.82), GROUND],
    [new Vector3(-19, 4.4, -20.35), new Vector3(19, 4.4, -20.35), GROUND],
    [new Vector3(19.05, 4.4, -20.4), new Vector3(19.05, 4.4, -34), GROUND],
  ], 3.2);
  group.add(falling);
  return { group, falling };
}

/** Big round-bellied brass vessel, used for flowers and water. */
export const potShape = turned([[0.001, 0], [0.3, 0], [0.34, 0.05], [0.3, 0.09], [0.5, 0.26], [0.62, 0.5], [0.56, 0.74], [0.34, 0.88], [0.3, 0.95], [0.42, 1.02], [0.4, 1.04], [0.24, 0.96], [0.001, 0.9]], 24, false, 2.4);
