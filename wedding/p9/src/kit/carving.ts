import { BufferAttribute, BufferGeometry, Mesh, Vector3, type Group, type Material } from 'three';

/** The bands on the sheet that tools/textures.mjs cuts, from the bottom up, with their heights in metres. */
const SHEET = [['lotus', 0.3], ['elephants', 0.6], ['beads', 0.15], ['creeper', 0.45], ['niches', 1.2], ['net', 0.6], ['lines', 0.3], ['blocks', 1.2]] as const;
const TALL = 4.8, LONG = 2.4, EDGE = 0.0022;
export type Band = (typeof SHEET)[number][0];
const BANDS = {} as Record<Band, [from: number, to: number]>;
/** The width after which each carving repeats, so a wall always ends between two figures. */
const UNIT: Record<Band, number> = { lotus: 0.16, elephants: 0.8, beads: 0.08, creeper: 0.6, niches: 0.8, net: 0.3, lines: 0.6, blocks: 0.8 };
const times = (long: number, band: Band) => (Math.max(1, Math.round(long / UNIT[band])) * UNIT[band]) / LONG;
{ let y = 0; for (const [name, tall] of SHEET) { BANDS[name] = [(y + EDGE) / TALL, (y + tall - EDGE) / TALL]; y += tall; } }

export type Point = [x: number, z: number];
export interface Ring {
  y: number;
  /** How far the wall stands out from the footprint here. */
  out: number;
  /** For spires: how much the footprint has shrunk towards its middle. */
  scale?: number;
  /** What is carved on the wall from this ring up to the next. Without it the stone is plain. */
  band?: Band;
  /** How much light reaches it: 1 is open, 0 is a deep joint. */
  shade?: number;
}

/** Lists of numbers that grow as the stone is cut. */
class Heap {
  index = new Uint32Array(6 * 4096); corners = 0;
  /** Two triangles over the last four points. */
  face(order: readonly number[]) {
    if (this.corners + 6 > this.index.length) { const wide = new Uint32Array(this.index.length * 2); wide.set(this.index); this.index = wide; }
    for (const i of order) this.index[this.corners++] = this.count - 4 + i;
  }
  p = new Float32Array(3 * 4096); n = new Int8Array(3 * 4096); t = new Float32Array(2 * 4096); s = new Uint8Array(4096);
  count = 0;
  add(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, shade: number) {
    const i = this.count++;
    if (i === this.s.length) {
      const more = <T extends Float32Array | Int8Array | Uint8Array>(old: T) => { const wide = new (old.constructor as new (size: number) => T)(old.length * 2); wide.set(old); return wide; };
      this.p = more(this.p); this.n = more(this.n); this.t = more(this.t); this.s = more(this.s);
    }
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.n[i * 3] = Math.round(nx * 127); this.n[i * 3 + 1] = Math.round(ny * 127); this.n[i * 3 + 2] = Math.round(nz * 127);
    this.t[i * 2] = u; this.t[i * 2 + 1] = v;
    this.s[i] = Math.round(Math.min(1, Math.max(0, shade)) * 255);
  }
}
const FORWARD = [0, 1, 2, 0, 2, 3], BACKWARD = [0, 2, 1, 0, 3, 2];

/** Builds carved stonework: outlines raised through a list of mouldings, everything merged into two meshes. */
export class Carver {
  #sets = { carved: new Heap(), plain: new Heap() };

  /** Corners as x, y, z in order: two along the bottom, then two back along the top. One normal for each. */
  #face(p: number[], n: number[], uv: number[], shade: number[], carved: boolean) {
    const set = this.#sets[carved ? 'carved' : 'plain'];
    // The two diagonals give the direction the face looks to, even when one side has shrunk to a point.
    const ax = p[6] - p[0], ay = p[7] - p[1], az = p[8] - p[2], bx = p[9] - p[3], by = p[10] - p[4], bz = p[11] - p[5];
    const facing = (ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2];
    for (let i = 0; i < 4; i++) set.add(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2], uv[i * 2], uv[i * 2 + 1], shade[i]);
    set.face(facing >= 0 ? FORWARD : BACKWARD);
  }

  quad(corners: Vector3[], normals: Vector3[], uv: number[][], shade: number[], carved: boolean) {
    this.#face(corners.flatMap((c) => [c.x, c.y, c.z]), normals.flatMap((c) => [c.x, c.y, c.z]), uv.flat(), shade, carved);
  }

  /** Raises a footprint. `skip` leaves out edges, for doorways; `inward` turns the walls to face a room. */
  loft(footprint: Point[], rings: Ring[], { skip, inward = false, centre = [0, 0] as Point }: { skip?: (edge: number) => boolean; inward?: boolean; centre?: Point } = {}) {
    const n = footprint.length, area = footprint.reduce((sum, [x, z], i) => { const [a, b] = footprint[(i + 1) % n]; return sum + x * b - a * z; }, 0), side = area > 0 ? 1 : -1;
    const out = footprint.map(([x, z], i) => { const [a, b] = footprint[(i + 1) % n], l = Math.hypot(a - x, b - z) || 1; return [((b - z) / l) * side, (-(a - x) / l) * side]; });
    // At each corner the wall moves out along both of its sides at once.
    const corner = footprint.map((_, i) => { const [ax, az] = out[(i + n - 1) % n], [bx, bz] = out[i], c = ax * bx + az * bz; return c > 0.99 || c < -0.99 ? [bx, bz] : [(ax + bx) / (1 + c), (az + bz) / (1 + c)]; });
    const at = (ring: Ring) => footprint.map(([x, z], i): Point => { const s = ring.scale ?? 1; return [centre[0] + (x - centre[0]) * s + corner[i][0] * ring.out, centre[1] + (z - centre[1]) * s + corner[i][1] * ring.out]; });
    let low = at(rings[0]);
    const wide = low.map(([x, z], i) => Math.hypot(x - low[(i + 1) % n][0], z - low[(i + 1) % n][1]));
    for (let r = 0; r + 1 < rings.length; r++) {
      const a = rings[r], b = rings[r + 1], high = at(b), rise = b.y - a.y, flat = Math.abs(rise) < 1e-4, from = a.shade ?? 1, to = b.shade ?? from;
      let along = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, start = along;
        along += Math.hypot(low[i][0] - low[j][0], low[i][1] - low[j][1]);
        if (skip?.(i)) continue;
        const [ox, oz] = out[i], away = (high[i][0] - low[i][0]) * ox + (high[i][1] - low[i][1]) * oz, l = (Math.hypot(rise, away) || 1) * (inward ? -1 : 1);
        const nx = flat ? 0 : (ox * rise) / l, ny = -away / l, nz = flat ? 0 : (oz * rise) / l;
        const p = [low[i][0], a.y, low[i][1], low[j][0], a.y, low[j][1], high[j][0], b.y, high[j][1], high[i][0], b.y, high[i][1]];
        const normals = [nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz], shade = [from, from, to, to];
        if (a.band && !flat) {
          const [v0, v1] = BANDS[a.band], u = times(wide[i], a.band);
          this.#face(p, normals, [0, v0, u, v0, u, v1, 0, v1], shade, true);
        } else if (flat) this.#face(p, normals, [p[0], p[2], p[3], p[5], p[6], p[8], p[9], p[11]], shade, false);
        else { const top = b.y + Math.abs(away); this.#face(p, normals, [start, a.y, along, a.y, along, top, start, top], shade, false); }
      }
      low = high;
    }
  }

  /** Turned stonework: domes, drums and pendants. `ribs` presses flutes into it. */
  turn(rings: (Ring & { r: number })[], [cx, cz]: Point, sides = 40, { inward = false, ribs = 0, deep = 0, start = 0, sharp = false }: { inward?: boolean; ribs?: number; deep?: number; /** Turns the first corner, in radians. */ start?: number; /** Flat faces, for an octagon. */ sharp?: boolean } = {}) {
    const angle = (i: number) => start + (i / sides) * Math.PI * 2, sin = Array.from({ length: sides + 1 }, (_, i) => Math.sin(angle(i))), cos = Array.from({ length: sides + 1 }, (_, i) => Math.cos(angle(i)));
    const press = sin.map((_, i) => (ribs ? deep * (0.5 - 0.5 * Math.cos((i / sides) * Math.PI * 2 * ribs)) : 0)), round = rings[0].r * Math.PI * 2;
    for (let k = 0; k + 1 < rings.length; k++) {
      const a = rings[k], b = rings[k + 1], ra = a.r + a.out, rb = b.r + b.out, rise = b.y - a.y, away = rb - ra, flat = Math.abs(rise) < 1e-4, from = a.shade ?? 1, to = b.shade ?? from;
      const l = (Math.hypot(rise, away) || 1) * (inward ? -1 : 1), up = -away / l, across = rise / l, band = a.band && !flat ? a.band : undefined, u = band ? times(round, band) : round;
      const [v0, v1] = band ? BANDS[band] : [a.y, b.y];
      for (let i = 0; i < sides; i++) {
        const j = i + 1, a0 = Math.max(0, ra - press[i]), a1 = Math.max(0, ra - press[j]), b0 = Math.max(0, rb - press[i]), b1 = Math.max(0, rb - press[j]);
        const p = [cx + sin[i] * a0, a.y, cz + cos[i] * a0, cx + sin[j] * a1, a.y, cz + cos[j] * a1, cx + sin[j] * b1, b.y, cz + cos[j] * b1, cx + sin[i] * b0, b.y, cz + cos[i] * b0];
        let [si, ci, sj, cj] = [sin[i], cos[i], sin[j], cos[j]];
        if (sharp) { const m = angle(i + 0.5); si = sj = Math.sin(m); ci = cj = Math.cos(m); }
        const n = [si * across, up, ci * across, sj * across, up, cj * across, sj * across, up, cj * across, si * across, up, ci * across];
        const s0 = (i / sides) * u, s1 = (j / sides) * u;
        this.#face(p, n, flat ? [p[0], p[2], p[3], p[5], p[6], p[8], p[9], p[11]] : [s0, v0, s1, v0, s1, v1, s0, v1], [from, from, to, to], !!band);
      }
    }
  }

  /** A flat square ceiling or floor with a round hole in its middle. */
  collar([cx, cz]: Point, half: Point, r: number, y: number, down: boolean, shade = 0.8, sides = 48) {
    // The four corners are among the points, or the plate would be cut off there.
    const n = down ? -1 : 1, turn = Math.atan2(half[0], half[1]), angles = [...Array.from({ length: sides + 1 }, (_, i) => (i / sides) * Math.PI * 2), turn, Math.PI - turn, Math.PI + turn, Math.PI * 2 - turn].sort((p, q) => p - q);
    const spots = angles.map((a) => { const s = Math.sin(a), c = Math.cos(a), k = Math.min(half[0] / Math.max(1e-6, Math.abs(s)), half[1] / Math.max(1e-6, Math.abs(c))); return [cx + s * r, cz + c * r, cx + s * k, cz + c * k]; });
    for (let i = 0; i + 1 < spots.length; i++) {
      const [a, b, c, d] = spots[i], [e, f, g, h] = spots[i + 1];
      this.#face([a, y, b, e, y, f, g, y, h, c, y, d], [0, n, 0, 0, n, 0, 0, n, 0, 0, n, 0], [a, b, e, f, g, h, c, d], [shade, shade, shade, shade], false);
    }
  }

  /** A level rectangle. */
  slab(x0: number, x1: number, z0: number, z1: number, y: number, down = false, shade = 1) {
    const n = down ? -1 : 1;
    this.#face([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1], [0, n, 0, 0, n, 0, 0, n, 0, 0, n, 0], [x0, z0, x1, z0, x1, z1, x0, z1], [shade, shade, shade, shade], false);
  }

  /** One merged geometry for each of the two materials. */
  geometries() {
    return (['carved', 'plain'] as const).map((kind) => {
      const { p, n, t, s, count, index, corners } = this.#sets[kind];
      if (!count) return undefined;
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(p.slice(0, count * 3), 3));
      geometry.setAttribute('normal', new BufferAttribute(n.slice(0, count * 3), 3, true));
      geometry.setAttribute('uv', new BufferAttribute(t.slice(0, count * 2), 2));
      geometry.setAttribute('shade', new BufferAttribute(s.slice(0, count), 1, true));
      geometry.setIndex(new BufferAttribute(count > 65535 ? index.slice(0, corners) : Uint16Array.from(index.subarray(0, corners)), 1));
      return geometry;
    }) as [BufferGeometry | undefined, BufferGeometry | undefined];
  }

  finish(group: Group, carved: Material, plain: Material, shadow = true) {
    const meshes = this.geometries().flatMap((geometry, i) => {
      if (!geometry) return [];
      const mesh = new Mesh(geometry, i ? plain : carved);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      group.add(mesh);
      return [mesh];
    });
    return meshes;
  }
}

/** A rectangle as a footprint. */
export const rect = (x0: number, x1: number, z0: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** Half an outline, mirrored across x = 0. */
export const mirrored = (right: Point[]): Point[] => [...right, ...[...right].reverse().map(([x, z]) => [-x, z] as Point)];
/** A square whose faces step out towards their middles, as the plan of a shikhara does. Half width 1. */
export const stepped = (steps: [along: number, out: number][]): Point[] => {
  const side: Point[] = [];
  steps.forEach(([along, out], i) => { side.push([out, along]); if (steps[i + 1]) side.push([out, steps[i + 1][0]]); });
  const right: Point[] = [...side, ...[...side].reverse().map(([x, z]) => [x, -z] as Point)];
  const all = [0, 1, 2, 3].flatMap((q) => right.map(([x, z]) => { for (let i = 0; i < q; i++) [x, z] = [z, -x]; return [x, z] as Point; }));
  return all.filter(([x, z], i) => { const [a, b] = all[(i + all.length - 1) % all.length]; return Math.hypot(a - x, b - z) > 1e-6; });
};
export const moved = (points: Point[], size: number, x = 0, z = 0): Point[] => points.map(([a, b]) => [a * size + x, b * size + z]);
