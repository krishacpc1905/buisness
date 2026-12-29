// Authors the skeletal clips: the ones every character shares, shaded by its own style, plus its own moves from styles.mjs.
// Each clip becomes joint rotations at 30 samples a second.
// Angles are in degrees. x: + leans or bends a joint backward (knee) / forward (spine), y: + turns to its left, z: + lifts the left arm outward.
import { Matrix4, Quaternion, Vector3, Euler } from 'three';

const RAD = Math.PI / 180;
const SIDES = ['L', 'R'];
export const FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rot = (x = 0, y = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x * RAD, y * RAD, z * RAD, 'YXZ'));

/** A curve through keys that never overshoots them. With `loop` its end meets its start. */
function curve(keys, loop = 0) {
  if (loop) { const n = keys.length; keys = [[keys[n - 2][0] - loop, keys[n - 2][1]], ...keys, [keys[1][0] + loop, keys[1][1]]]; }
  const n = keys.length;
  const m = keys.map((k, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [h0, h1] = [k[0] - keys[i - 1][0], keys[i + 1][0] - k[0]];
    const [a, b] = [(k[1] - keys[i - 1][1]) / h0, (keys[i + 1][1] - k[1]) / h1];
    return a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  });
  return (t) => {
    if (n === 1 || t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (keys[i + 1][0] <= t) i++;
    const h = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * keys[i + 1][1] + (s3 - s2) * h * m[i + 1];
  };
}

export function createClips(bones, style, extras = {}) {
  const always = style?.always ?? {};
  const at = Object.fromEntries(bones.map((b) => [b.name, new Vector3(...b.at)]));
  const parent = Object.fromEntries(bones.map((b) => [b.name, b.parent]));
  const names = bones.map((b) => b.name);

  /** World rotation and position of every joint in a pose. */
  const solve = (pose) => {
    const R = {}, P = {};
    for (const name of names) {
      const q = pose[name] ?? new Quaternion(), up = parent[name];
      if (!up) { R[name] = q.clone(); P[name] = at[name].clone().add(pose.move); continue; }
      R[name] = R[up].clone().multiply(q);
      P[name] = at[name].clone().sub(at[up]).applyQuaternion(R[up]).add(P[up]);
    }
    return { R, P };
  };
  const point = ({ R, P }, name, v) => v.clone().sub(at[name]).applyQuaternion(R[name]).add(P[name]);

  const frame = (down, hinge) => {
    const y = down.clone().negate().normalize();
    const x = hinge.clone().addScaledVector(y, -hinge.dot(y)).normalize();
    return new Matrix4().makeBasis(x, y, x.clone().cross(y));
  };
  /** Bends a two-part limb so that its end reaches a point, with the middle joint pointing along `ahead`. `last` is the end's own rotation in the world, or nothing to leave it. */
  const bend = (pose, [first, middle, end], target, last, ahead) => {
    const { R, P } = solve(pose), hip = P[first], pelvis = R[parent[first]];
    const d1 = at[middle].clone().sub(at[first]), d2 = at[end].clone().sub(at[middle]);
    const [a, b] = [d1.length(), d2.length()], line = target.clone().sub(hip), c = clamp(line.length(), Math.min(0.2, Math.abs(a - b) + 0.11), (a + b) * 0.9995);
    line.normalize();
    const pole = ahead.clone().addScaledVector(line, -ahead.dot(line)).normalize();
    const cos = clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1), sin = Math.sqrt(1 - cos * cos);
    const knee = hip.clone().addScaledVector(line, a * cos).addScaledVector(pole, a * sin), ankle = hip.clone().addScaledVector(line, c);
    const hinge = pole.clone().cross(line).normalize(), rest = new Vector3(1, 0, 0);
    // A knee's hinge always points left. An elbow's may pass through any direction, so it keeps one sign and never flips over.
    if (first.startsWith('arm') || hinge.x < 0) hinge.negate();
    const turn = (d, n) => new Quaternion().setFromRotationMatrix(frame(n, hinge).multiply(frame(d, rest).transpose()));
    const thigh = turn(d1, knee.clone().sub(hip)), shin = turn(d2, ankle.clone().sub(knee));
    pose[first] = pelvis.clone().invert().multiply(thigh);
    pose[middle] = thigh.clone().invert().multiply(shin);
    if (last) pose[end] = shin.clone().invert().multiply(last);
  };
  const reach = (pose, s, target, foot, ahead) => bend(pose, ['thigh', 'shin', 'foot'].map((n) => `${n}.${s}`), target, foot, ahead);
  const grab = (pose, s, target, hand, ahead = new Vector3(s === 'L' ? 0.6 : -0.6, -0.7, -0.25)) => bend(pose, ['arm', 'fore', 'hand'].map((n) => `${n}.${s}`), target, hand, ahead);

  /** Turns flat numbers such as `arm.L.x` into joint rotations. */
  const build = (v, legs) => {
    const pose = { move: new Vector3(v('hips.X'), v('hips.Y'), v('hips.Z')) };
    for (const n of ['hips', 'spine', 'chest', 'upper', 'neck', 'head']) pose[n] = rot(v(`${n}.x`), v(`${n}.y`), v(`${n}.z`));
    for (const s of SIDES) {
      const m = s === 'L' ? 1 : -1, q = (n) => rot(v(`${n}.${s}.x`), v(`${n}.${s}.y`) * m, v(`${n}.${s}.z`) * m);
      for (const n of ['clavicle', 'arm', 'fore', 'hand', 'podarm', 'pod', 'flap']) pose[`${n}.${s}`] = q(n);
      const curl = style?.grip ?? v(`curl.${s}`), spread = v(`spread.${s}`);
      ['index', 'middle', 'ring', 'little'].forEach((f, i) => {
        const c = curl * (0.86 + i * 0.09);
        pose[`${f}1.${s}`] = rot((1.5 - i) * -spread, 0, -c * 0.75 * m);
        pose[`${f}2.${s}`] = rot(0, 0, -c * m);
        pose[`${f}3.${s}`] = rot(0, 0, -c * 0.7 * m);
      });
      const t = curl * 0.42;
      pose[`thumb1.${s}`] = rot(t * 0.5, 0, -t * 0.5 * m); pose[`thumb2.${s}`] = rot(t * 0.6, 0, -t * 0.6 * m); pose[`thumb3.${s}`] = rot(t * 0.7, 0, -t * 0.5 * m);
      if (legs === 'joints') for (const n of ['thigh', 'shin', 'foot', 'toe']) pose[`${n}.${s}`] = q(n);
    }
    // A hand can be sent to a place, by any share.
    for (const s of SIDES) {
      const w = v(`grab.${s}.w`); if (w < 0.001) continue;
      const other = { ...pose }; grab(other, s, new Vector3(v(`grab.${s}.X`) * (s === 'L' ? 1 : -1), v(`grab.${s}.Y`), v(`grab.${s}.Z`)));
      for (const n of [`arm.${s}`, `fore.${s}`]) pose[n] = pose[n].slerp(other[n], Math.min(1, w));
    }
    if (legs === 'planted') for (const s of SIDES) {
      const m = s === 'L' ? 1 : -1, yaw = v(`plant.${s}.turn`) * m, pitch = v(`plant.${s}.pitch`);
      const foot = rot(pitch, yaw, 0), ankle = at[`foot.${s}`].clone().add(new Vector3(v(`plant.${s}.X`) * m, v(`plant.${s}.Y`), v(`plant.${s}.Z`)));
      // Heel up: the foot turns about its ball, so the toes stay where they stand.
      const ball = at[`toe.${s}`].clone().setY(0.004).sub(at[`foot.${s}`]);
      if (pitch > 0) ankle.add(ball).sub(ball.clone().applyQuaternion(foot)).add(new Vector3(0, 0, 0));
      reach(pose, s, ankle, foot, new Vector3(Math.sin((yaw * 0.8 + v('hips.y') * 0.3) * RAD), 0, Math.cos((yaw * 0.8 + v('hips.y') * 0.3) * RAD)));
      pose[`toe.${s}`] = rot(-Math.max(0, pitch));
    }
    return pose;
  };

  // ---------------------------------------------------------------- posed clips
  const STAND = {
    'hips.X': 0, 'hips.Y': -0.022, 'hips.Z': -0.004, 'hips.x': 1, 'spine.x': -1, 'chest.x': 1, 'upper.x': 2, 'neck.x': 3, 'head.x': -3,
    'plant.L.X': 0.05, 'plant.L.Z': 0.03, 'plant.L.turn': 11, 'plant.R.X': 0.055, 'plant.R.Z': -0.05, 'plant.R.turn': 15,
    'arm.L.x': 3, 'arm.L.z': -1, 'arm.L.y': -6, 'fore.L.x': -17, 'hand.L.x': -3, 'arm.R.x': 4, 'arm.R.z': 0, 'arm.R.y': -6, 'fore.R.x': -20, 'hand.R.x': -3,
    'curl.L': 24, 'curl.R': 30, 'spread.L': 2, 'spread.R': 2, 'pod.L.x': 0, 'pod.R.x': 0,
  };
  // Outer joints follow a little later than the trunk, so a move travels through the body.
  const LATE = { neck: 0.02, head: 0.05, arm: 0.02, fore: 0.05, hand: 0.09, curl: 0.09, podarm: 0.05, pod: 0.09 };
  const posed = (duration, keys, { loop = false, legs = 'planted', base = STAND, extra } = {}) => {
    const tracks = {};
    for (const [t, set] of keys) for (const [k, value] of Object.entries(set)) (tracks[k] ??= []).push([t, value]);
    for (const [k, list] of Object.entries(tracks)) {
      if (list[0][0] > 0) list.unshift([0, base[k] ?? 0]);
      tracks[k] = curve(list, loop && list.length > 2 ? duration : 0);
    }
    const frames = Math.round(duration * FPS), poses = [], own = base === STAND ? (style?.stand ?? {}) : {};
    for (let i = 0; i <= frames; i++) {
      const t = (i / frames) * duration;
      const v = (k) => plain(k) + (own[k] ?? 0) + (always[k] ?? 0), plain = (k) => {
        const f = tracks[k]; if (!f) return (base[k] ?? 0) + (extra?.(k, t) ?? 0);
        const late = LATE[k.split('.')[0]] ?? 0, when = loop ? (t - late + duration) % duration : Math.max(0, Math.min(duration, t >= duration - 0.12 ? t : t - late * smooth(0, 0.15, t) * smooth(duration, duration - 0.3, t)));
        return f(when) + (extra?.(k, t) ?? 0);
      };
      const pose = build(v, legs), turn = v('turn');
      // Spins the whole body on the spot, feet included.
      if (turn) { const q = rot(0, turn); pose.hips.premultiply(q); pose.move.applyQuaternion(q); }
      poses.push(pose);
    }
    return { duration, poses };
  };
  const wave = (t, period, phase = 0) => Math.sin(((t / period) + phase) * 2 * Math.PI);

  const idle = posed(8, [
    [0, { 'hips.X': 0.018, 'hips.z': -1.2, 'spine.z': 1, 'upper.z': 0.6, 'hips.y': 2, 'head.y': 4, 'head.x': -3, 'head.z': 0 }],
    [1.8, { 'head.y': 6, 'head.x': -2 }],
    [2.6, { 'hips.X': 0.022, 'hips.z': -1.6, 'spine.z': 1.4, 'upper.z': 0.8, 'hips.y': 3, 'head.y': -9, 'head.x': 0, 'head.z': 1.5 }],
    [4.4, { 'hips.X': -0.026, 'hips.z': 1.8, 'spine.z': -1.5, 'upper.z': -0.8, 'hips.y': -2, 'head.y': -11, 'head.x': -1, 'head.z': 1 }],
    [6.2, { 'hips.X': -0.022, 'hips.z': 1.5, 'spine.z': -1.2, 'upper.z': -0.7, 'hips.y': -1, 'head.y': 5, 'head.x': -4, 'head.z': -1 }],
    [8, { 'hips.X': 0.018, 'hips.z': -1.2, 'spine.z': 1, 'upper.z': 0.6, 'hips.y': 2, 'head.y': 4, 'head.x': -3, 'head.z': 0 }],
  ], { loop: true, extra: (k, t) => {
    const breath = wave(t, 4);
    return (style?.idle?.(k, t, wave) ?? 0) + ({ 'chest.x': -breath * 1.3, 'upper.x': -breath * 1.8, 'neck.x': breath * 1.6, 'hips.Y': breath * 0.0025, 'clavicle.L.z': breath * 1.5, 'clavicle.R.z': breath * 1.5, 'arm.L.z': wave(t, 4, -0.08) * 1.3, 'arm.R.z': wave(t, 4, -0.1) * 1.3,
      'fore.L.x': wave(t, 8, 0.2) * 2.5, 'fore.R.x': wave(t, 8, 0.55) * 3, 'curl.L': wave(t, 4, 0.3) * 5, 'curl.R': wave(t, 8, 0.1) * 7, 'pod.L.x': wave(t, 8, 0.1) * 2, 'pod.R.x': wave(t, 8, 0.6) * 2 }[k] ?? 0);
  } });

  const check = posed(4.6, [
    [0, {}],
    [0.8, { 'arm.R.x': -34, 'arm.R.y': -16, 'arm.R.z': 4, 'fore.R.x': -92, 'fore.R.y': -14, 'hand.R.x': 0, 'curl.R': 12, 'head.y': -20, 'head.x': 16, 'upper.y': -7, 'hips.X': 0.02, 'spread.R': 5 }],
    [1.35, { 'curl.R': 78, 'fore.R.y': -28 }], [1.8, { 'curl.R': 8, 'fore.R.y': -4, 'spread.R': 8 }], [2.25, { 'curl.R': 80, 'fore.R.y': -30 }],
    [2.0, { 'arm.L.x': -20, 'arm.L.y': -30, 'fore.L.x': -84, 'curl.L': 40 }], [2.7, { 'arm.L.x': -30, 'arm.L.y': -42, 'arm.L.z': 2, 'fore.L.x': -98, 'curl.L': 34 }], [2.95, { 'fore.L.x': -90 }], [3.15, { 'fore.L.x': -99 }],
    [3.3, { 'arm.R.x': -34, 'arm.R.y': -16, 'fore.R.x': -92, 'curl.R': 40, 'head.y': -20, 'head.x': 16, 'upper.y': -7, 'arm.L.x': -30, 'arm.L.y': -42, 'curl.L': 34 }],
    [4.6, { 'arm.R.x': 4, 'arm.R.y': -6, 'arm.R.z': 0, 'fore.R.x': -20, 'fore.R.y': 0, 'hand.R.x': -3, 'curl.R': 30, 'spread.R': 2, 'head.y': 0, 'head.x': -3, 'upper.y': 0, 'arm.L.x': 3, 'arm.L.y': -6, 'arm.L.z': -1, 'fore.L.x': -17, 'curl.L': 24, 'hips.X': 0 }],
  ].sort((a, b) => a[0] - b[0]));

  // ---------------------------------------------------------------- walking and running
  /** Joint angles through one stride: hip, knee and ankle at each tenth of the cycle, from heel strike to heel strike. */
  const gait = (duration, table, { stance, trunk, arms, pelvis, narrow = 0, hold = {} }) => {
    const ring = (list) => curve(list.map((v, i) => [i / (list.length - 1), v]), 1);
    const [hip, knee, ankle] = table.map(ring), frames = Math.round(duration * FPS), wrap = (p) => ((p % 1) + 1) % 1;
    const ankle0 = at['foot.L'], toe0 = at['toe.L'], long = (toe0.z - ankle0.z) / 0.135, heel = new Vector3(ankle0.x, 0.004, ankle0.z - 0.08 * long), ball = new Vector3(ankle0.x + 0.006, 0.004, toe0.z - 0.015 * long), tip = new Vector3(ankle0.x + 0.01, 0.004, toe0.z + 0.1 * long);
    const make = (p) => {
      const v = {};
      SIDES.forEach((s, i) => {
        const q = wrap(p + i * 0.5), a = wrap(p + (1 - i) * 0.5);
        v[`thigh.${s}.x`] = -hip(q); v[`thigh.${s}.z`] = -narrow; v[`shin.${s}.x`] = knee(q); v[`foot.${s}.x`] = -ankle(q); v[`foot.${s}.y`] = 5; v[`foot.${s}.z`] = narrow * 0.7;
        const raised = -hip(q) + knee(q) - ankle(q) + trunk.lean * 0;
        v[`toe.${s}.x`] = -clamp(raised, 0, 38) * smooth(stance + 0.12, stance - 0.12, q) * smooth(0.2, 0.32, q);
        // Each arm swings with the opposite leg.
        const swing = Math.cos((a - 0.02) * 2 * Math.PI);
        v[`arm.${s}.x`] = arms.mid - arms.swing * swing; v[`arm.${s}.z`] = arms.out; v[`arm.${s}.y`] = arms.turn * (0.5 + 0.5 * swing);
        v[`fore.${s}.x`] = -(arms.elbow + arms.bend * Math.cos((a - 0.08) * 2 * Math.PI)); v[`hand.${s}.x`] = -4 + 5 * Math.cos((a - 0.2) * 2 * Math.PI);
        v[`clavicle.${s}.y`] = -arms.swing * 0.12 * swing; v[`curl.${s}`] = arms.curl; v[`pod.${s}.x`] = trunk.pod + 2.5 * Math.cos((p * 2 + 0.2) * 2 * Math.PI);
      });
      const turn = Math.cos(p * 2 * Math.PI), sway = Math.sin(p * 2 * Math.PI);
      Object.assign(v, { 'hips.y': -pelvis.turn * turn, 'hips.z': -pelvis.drop * Math.sin((p - 0.04) * 2 * Math.PI), 'hips.x': trunk.lean * 0.35, 'hips.X': pelvis.sway * Math.sin((p - 0.02) * 2 * Math.PI),
        'spine.x': trunk.lean * 0.25, 'chest.x': trunk.lean * 0.2, 'upper.x': trunk.lean * 0.2 + trunk.nod * Math.cos((p * 2 + 0.15) * 2 * Math.PI), 'spine.y': pelvis.turn * 0.7 * turn, 'chest.y': trunk.turn * 0.5 * turn, 'upper.y': trunk.turn * 0.5 * turn, 'spine.z': pelvis.drop * 0.8 * sway,
        'neck.x': -trunk.lean * 0.4, 'head.x': -trunk.lean * 0.5 - trunk.nod * Math.cos((p * 2 + 0.1) * 2 * Math.PI), 'head.y': (pelvis.turn * 0.3 - trunk.turn) * turn });
      return build((k) => (v[k] ?? 0) + (hold[k] ?? 0) + (always[k] ?? 0), 'joints');
    };
    // The lowest standing point of either foot decides how high the hips ride and how far they travel.
    const N = 240, low = [];
    for (let i = 0; i < N; i++) {
      const w = solve(make(i / N)), feet = SIDES.map((s, k) => {
        const m = k ? -1 : 1, side = (p) => p.clone().multiply(new Vector3(m, 1, 1));
        return [point(w, `foot.${s}`, side(heel)), point(w, `foot.${s}`, side(ball)), point(w, `toe.${s}`, side(tip))];
      });
      low.push(feet);
    }
    const height = [], travel = [];
    for (let i = 0; i < N; i++) {
      const p = i / N, standing = SIDES.map((_, k) => wrap(p + k * 0.5) < stance), use = standing.some(Boolean) ? [0, 1].filter((k) => standing[k]) : [];
      let y = null, step = null;
      for (const k of use) low[i][k].forEach((q, j) => { if (y === null || q.y < y) { y = q.y; step = low[(i + 1) % N][k][j].z - q.z; } });
      height.push(y === null ? null : 0.004 - y); travel.push(step);
    }
    // In the air the hips follow a thrown arc between the two contacts.
    for (let i = 0; i < N; i++) if (height[i] === null) {
      let a = i, b = i; while (height[(a + N) % N] === null) a--; while (height[b % N] === null) b++;
      const s = (i - a) / (b - a), [ya, yb] = [height[(a + N) % N], height[b % N]], air = ((b - a) / N) * duration;
      travel[i] = null; low[i].arc = ya + (yb - ya) * s + 4 * s * (1 - s) * (9.81 * air * air) / 8;
    }
    height.forEach((h, i) => { if (h === null) height[i] = low[i].arc; });
    const known = travel.filter((t) => t !== null), mean = known.reduce((a, b) => a + b, 0) / known.length;
    const steps = travel.map((t) => -(t ?? mean)), stride = steps.reduce((a, b) => a + b, 0);
    let z = 0; const surge = steps.map((s, i) => { const at = z - (stride * i) / N; z += s; return at; }), centre = surge.reduce((a, b) => a + b, 0) / N;
    const soft = (list, r) => list.map((_, i) => { let sum = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-((k / (r * 0.5)) ** 2)); sum += g * list[(i + k + N) % N]; w += g; } return sum / w; });
    const [H, Z] = [soft(height, 5), soft(surge.map((s) => s - centre), 6)], poses = [];
    for (let i = 0; i <= frames; i++) {
      const p = (i / frames) % 1, pose = make(p), x = p * N, j = Math.floor(x), f = x - j, get = (l) => l[j % N] * (1 - f) + l[(j + 1) % N] * f;
      pose.move.y += get(H); pose.move.z += get(Z); poses.push(pose);
    }
    return { duration, poses, speed: stride / duration };
  };
  // A style changes the timing and the way the body carries itself; the leg angles stay those of a person.
  const paced = (time, table, look, own = {}) => gait(own.time ?? time, own.table ?? table, Object.fromEntries([...new Set([...Object.keys(look), ...Object.keys(own)])].filter((k) => k !== 'time' && k !== 'table').map((k) => [k, typeof own[k] === 'object' ? { ...look[k], ...own[k] } : (own[k] ?? look[k])])));
  const walk = paced(1.12, [[27, 24, 15, 5, -5, -12, -8, 9, 24, 29, 27], [5, 16, 17, 11, 6, 11, 36, 60, 53, 22, 5], [0, -5, 2, 7, 10, 4, -15, -8, 1, 2, 0]],
    { stance: 0.6, trunk: { lean: 5, nod: 1, turn: 6, pod: -3 }, arms: { mid: 4, swing: 21, out: 1, turn: -3, elbow: 24, bend: 9, curl: 32 }, pelvis: { turn: 5, drop: 3, sway: 0.022 }, narrow: 1.5 }, style?.walk);
  const run = paced(0.7, [[38, 30, 14, -3, -14, -8, 14, 36, 48, 46, 38], [18, 40, 38, 22, 15, 42, 84, 100, 74, 32, 18], [4, 18, 21, 6, -22, -16, -4, 0, 2, 4, 4]],
    { stance: 0.38, trunk: { lean: 17, nod: 1.6, turn: 13, pod: -12 }, arms: { mid: 12, swing: 38, out: 7, turn: -12, elbow: 82, bend: 14, curl: 62 }, pelvis: { turn: 8, drop: 4, sway: 0.012 }, narrow: 3 }, style?.run);
  const step = posed(1.1, [
    [0, { 'plant.L.Y': 0, 'plant.L.pitch': 0, 'plant.R.Y': 0, 'plant.R.pitch': 0, 'hips.X': 0, 'hips.z': 0 }],
    [0.14, { 'plant.L.pitch': 18, 'hips.X': -0.045, 'hips.z': 2.5 }], [0.28, { 'plant.L.Y': 0.10, 'plant.L.pitch': 14, 'arm.R.x': -7, 'arm.L.x': 9 }], [0.46, { 'plant.L.Y': 0, 'plant.L.pitch': 0 }], [0.55, { 'hips.X': 0, 'hips.z': 0, 'plant.R.pitch': 0, 'plant.R.Y': 0 }],
    [0.69, { 'plant.R.pitch': 18, 'hips.X': 0.045, 'hips.z': -2.5 }], [0.83, { 'plant.R.Y': 0.10, 'plant.R.pitch': 14, 'arm.R.x': 9, 'arm.L.x': -7 }], [1.01, { 'plant.R.Y': 0, 'plant.R.pitch': 0 }], [1.1, { 'plant.L.Y': 0, 'plant.L.pitch': 0, 'plant.R.Y': 0, 'plant.R.pitch': 0, 'hips.X': 0, 'hips.z': 0, 'arm.R.x': 4, 'arm.L.x': 3 }],
  ]);

  // ---------------------------------------------------------------- jumping and flight
  const CROUCH = { 'hips.Y': -0.27, 'hips.Z': -0.10, 'hips.x': 30, 'spine.x': 12, 'chest.x': 8, 'neck.x': -14, 'head.x': -24, 'arm.L.x': 46, 'arm.R.x': 46, 'arm.L.z': 10, 'arm.R.z': 10, 'fore.L.x': -34, 'fore.R.x': -34 };
  const UP = { 'hips.Y': 0.03, 'hips.Z': 0.03, 'hips.x': -2, 'spine.x': -4, 'chest.x': -4, 'neck.x': -4, 'head.x': -10, 'arm.L.x': -58, 'arm.R.x': -58, 'arm.L.z': 14, 'arm.R.z': 14, 'fore.L.x': -40, 'fore.R.x': -40, 'plant.L.pitch': 38, 'plant.R.pitch': 38 };
  const jump = posed(0.62, [[0, { 'plant.L.pitch': 0, 'plant.R.pitch': 0 }], [0.34, { ...CROUCH, 'plant.L.pitch': 2, 'plant.R.pitch': 2 }], [0.62, UP]]);
  const AIR = { 'hips.x': 8, 'spine.x': 6, 'chest.x': 3, 'neck.x': 2, 'head.x': 6, 'arm.L.x': -26, 'arm.R.x': -20, 'arm.L.z': 38, 'arm.R.z': 42, 'fore.L.x': -52, 'fore.R.x': -46, 'curl.L': 14, 'curl.R': 16, 'spread.L': 7, 'spread.R': 7,
    'thigh.L.x': -48, 'shin.L.x': 62, 'foot.L.x': 12, 'thigh.R.x': -20, 'shin.R.x': 48, 'foot.R.x': 20, 'thigh.L.z': 4, 'thigh.R.z': 5 };
  const air = posed(1.2, [[0, {}]], { loop: true, legs: 'joints', base: AIR, extra: (k, t) => ({ 'arm.L.x': wave(t, 1.2) * 8, 'arm.R.x': wave(t, 1.2, 0.4) * 8, 'thigh.L.x': wave(t, 1.2, 0.2) * 5, 'thigh.R.x': wave(t, 1.2, 0.7) * 5, 'arm.L.z': wave(t, 0.6) * 3, 'arm.R.z': wave(t, 0.6, 0.3) * 3 })[k] ?? 0 });
  const land = posed(1.0, [
    [0, { 'hips.Y': -0.06, 'hips.x': 6, 'arm.L.x': -20, 'arm.R.x': -20, 'arm.L.z': 34, 'arm.R.z': 34, 'fore.L.x': -40, 'fore.R.x': -40, 'plant.L.pitch': 14, 'plant.R.pitch': 14, 'plant.L.X': 0.08, 'plant.R.X': 0.08 }],
    [0.05, { 'plant.L.pitch': 0, 'plant.R.pitch': 0 }],
    [0.2, { ...CROUCH, 'hips.Y': -0.31, 'arm.L.x': 14, 'arm.R.x': 14, 'arm.L.z': 26, 'arm.R.z': 26, 'fore.L.x': -28, 'fore.R.x': -28, 'curl.L': 20, 'curl.R': 20 }],
    [0.62, { 'hips.Y': -0.01, 'hips.x': 3, 'spine.x': 1, 'chest.x': 1, 'neck.x': 1, 'head.x': 0, 'arm.L.x': 0, 'arm.R.x': 0, 'arm.L.z': 4, 'arm.R.z': 4 }],
    [1.0, Object.fromEntries(['hips.Y', 'hips.Z', 'hips.x', 'spine.x', 'chest.x', 'neck.x', 'head.x', 'arm.L.x', 'arm.R.x', 'arm.L.z', 'arm.R.z', 'fore.L.x', 'fore.R.x', 'plant.L.X', 'plant.R.X', 'curl.L', 'curl.R'].map((k) => [k, STAND[k] ?? 0]))],
  ]);
  const HOVER = { 'hips.x': 4, 'spine.x': -3, 'chest.x': -3, 'upper.x': 0, 'neck.x': 4, 'head.x': 6, 'arm.L.x': 10, 'arm.R.x': 8, 'arm.L.z': 24, 'arm.R.z': 26, 'fore.L.x': -36, 'fore.R.x': -40, 'hand.L.x': 6, 'hand.R.x': 6, 'curl.L': 26, 'curl.R': 26, 'spread.L': 5, 'spread.R': 5,
    'thigh.L.x': -24, 'shin.L.x': 42, 'foot.L.x': 24, 'thigh.R.x': -6, 'shin.R.x': 26, 'foot.R.x': 28, 'thigh.L.z': 3, 'thigh.R.z': 5, 'toe.L.x': 6, 'toe.R.x': 6 };
  const hover = posed(4, [[0, {}]], { loop: true, legs: 'joints', base: HOVER, extra: (k, t) => ({ 'hips.x': wave(t, 4) * 2.2, 'hips.z': wave(t, 4, 0.25) * 2, 'spine.z': -wave(t, 4, 0.2) * 1.8, 'thigh.L.x': wave(t, 4, 0.1) * 5, 'thigh.R.x': wave(t, 4, 0.55) * 5, 'shin.L.x': wave(t, 4, 0.02) * 6, 'shin.R.x': wave(t, 4, 0.45) * 6,
    'arm.L.z': wave(t, 2, 0.1) * 3, 'arm.R.z': wave(t, 2, 0.35) * 3, 'arm.L.x': wave(t, 4, 0.6) * 5, 'arm.R.x': wave(t, 4, 0.2) * 5, 'fore.L.x': wave(t, 2, 0.3) * 4, 'fore.R.x': wave(t, 2, 0.6) * 4, 'pod.L.x': wave(t, 2) * 5, 'pod.R.x': wave(t, 2, 0.3) * 5, 'pod.L.z': wave(t, 4, 0.3) * 4, 'pod.R.z': wave(t, 4, 0.1) * 4, 'head.y': wave(t, 4, 0.7) * 5 })[k] ?? 0 });
  const FLY = { 'hips.x': 62, 'spine.x': -6, 'chest.x': -8, 'upper.x': -6, 'neck.x': -18, 'head.x': -26, 'arm.L.x': 26, 'arm.R.x': 22, 'arm.L.z': 14, 'arm.R.z': 16, 'fore.L.x': -16, 'fore.R.x': -20, 'curl.L': 44, 'curl.R': 44, 'thigh.L.x': 4, 'shin.L.x': 10, 'foot.L.x': 38, 'thigh.R.x': -10, 'shin.R.x': 24, 'foot.R.x': 36, 'pod.L.x': -34, 'pod.R.x': -34, 'podarm.L.x': -10, 'podarm.R.x': -10 };
  const fly = posed(2, [[0, {}]], { loop: true, legs: 'joints', base: FLY, extra: (k, t) => ({ 'hips.z': wave(t, 2) * 3, 'thigh.L.x': wave(t, 1, 0.1) * 3, 'thigh.R.x': wave(t, 1, 0.5) * 3, 'arm.L.z': wave(t, 1) * 2.5, 'arm.R.z': wave(t, 1, 0.4) * 2.5, 'pod.L.x': wave(t, 1, 0.2) * 4, 'pod.R.x': wave(t, 1, 0.6) * 4 })[k] ?? 0 });
  const takeoff = posed(1.0, [
    [0, { 'plant.L.pitch': 0, 'plant.R.pitch': 0 }], [0.3, { 'pod.L.x': 26, 'pod.R.x': 26 }],
    [0.55, { ...CROUCH, 'hips.Y': -0.24, 'arm.L.x': 26, 'arm.R.x': 26, 'arm.L.z': 26, 'arm.R.z': 26, 'plant.L.pitch': 2, 'plant.R.pitch': 2, 'pod.L.x': -8, 'pod.R.x': -8 }],
    [1.0, { ...UP, 'hips.x': 3, 'arm.L.x': 14, 'arm.R.x': 14, 'arm.L.z': 22, 'arm.R.z': 24, 'fore.L.x': -34, 'fore.R.x': -36, 'pod.L.x': 0, 'pod.R.x': 0, 'head.x': 2 }],
  ]);
  const touchdown = posed(1.5, [
    [0, { 'hips.Y': -0.05, 'hips.x': 8, 'arm.L.x': 6, 'arm.R.x': 6, 'arm.L.z': 34, 'arm.R.z': 36, 'fore.L.x': -40, 'fore.R.x': -40, 'plant.L.pitch': 16, 'plant.R.pitch': 20, 'plant.L.Z': 0.12, 'plant.R.Z': -0.16, 'plant.L.X': 0.09, 'plant.R.X': 0.09, 'pod.L.x': 12, 'pod.R.x': 12 }],
    [0.06, { 'plant.L.pitch': 0, 'plant.R.pitch': 8 }],
    [0.26, { 'hips.Y': -0.37, 'hips.Z': -0.05, 'hips.x': 26, 'hips.y': -14, 'spine.x': 14, 'chest.x': 8, 'upper.y': 10, 'neck.x': -10, 'head.x': -26, 'arm.L.x': -34, 'arm.L.z': 12, 'fore.L.x': -26, 'arm.R.x': 40, 'arm.R.z': 38, 'fore.R.x': -24, 'curl.L': 8, 'curl.R': 60, 'plant.R.pitch': 30, 'pod.L.x': 30, 'pod.R.x': 30 }],
    [0.62, { 'hips.Y': -0.33, 'hips.x': 24, 'arm.L.x': -30, 'arm.R.x': 34, 'plant.R.pitch': 28, 'head.x': -30 }],
    [1.12, { 'hips.Y': -0.02, 'hips.x': 3, 'hips.y': -3, 'spine.x': 1, 'chest.x': 0, 'upper.y': 2, 'neck.x': 2, 'head.x': -5, 'arm.L.x': 0, 'arm.L.z': 4, 'arm.R.x': 6, 'arm.R.z': 6, 'plant.R.pitch': 4, 'pod.L.x': 0, 'pod.R.x': 0 }],
    [1.5, Object.fromEntries(['hips.Y', 'hips.Z', 'hips.x', 'hips.y', 'spine.x', 'chest.x', 'upper.y', 'neck.x', 'head.x', 'arm.L.x', 'arm.L.z', 'fore.L.x', 'arm.R.x', 'arm.R.z', 'fore.R.x', 'curl.L', 'curl.R', 'plant.L.X', 'plant.R.X', 'plant.L.Z', 'plant.R.Z', 'plant.R.pitch'].map((k) => [k, STAND[k] ?? 0]))],
  ]);

  // ---------------------------------------------------------------- actions
  const AIM = { 'arm.R.x': -78, 'arm.R.z': 2, 'arm.R.y': 4, 'fore.R.x': -9, 'hand.R.x': -8, 'curl.R': 66, 'arm.L.x': -58, 'arm.L.y': -46, 'arm.L.z': 2, 'fore.L.x': -44, 'curl.L': 46, 'upper.y': 13, 'chest.y': 7, 'upper.x': 5, 'head.y': -14, 'head.x': 0, 'clavicle.R.y': 8 };
  const arc = posed(3.0, [
    [0, {}], [0.28, { 'arm.R.x': 22, 'arm.R.z': 16, 'fore.R.x': -78, 'upper.y': -10, 'chest.y': -4, 'head.y': 6, 'curl.R': 80, 'arm.L.x': -14, 'fore.L.x': -40 }],
    [0.62, AIM], [0.72, { 'arm.R.x': -84, 'fore.R.x': -16, 'upper.x': 0, 'clavicle.R.y': 0 }], [0.9, { 'arm.R.x': -79, 'fore.R.x': -10, 'upper.x': 4, 'clavicle.R.y': 6 }],
    [2.2, AIM], [3.0, Object.fromEntries(Object.keys(AIM).map((k) => [k, STAND[k] ?? 0]))],
  ], { extra: (k, t) => ({ 'arm.R.x': 1, 'fore.R.x': -1.4, 'upper.x': 0.5, 'arm.L.x': 0.8 }[k] ?? 0) * Math.sin(t * 74) * smooth(0.66, 0.76, t) * smooth(2.2, 2.05, t) });
  const pulse = posed(2.6, [
    [0, { 'plant.L.X': 0.05, 'plant.R.X': 0.055 }],
    [0.55, { 'hips.Y': -0.17, 'hips.x': 20, 'hips.Z': -0.05, 'spine.x': 16, 'chest.x': 12, 'upper.x': 12, 'neck.x': 8, 'head.x': 14, 'arm.L.x': -46, 'arm.R.x': -50, 'arm.L.y': -34, 'arm.R.y': -30, 'arm.L.z': 4, 'arm.R.z': 4, 'fore.L.x': -98, 'fore.R.x': -94, 'curl.L': 84, 'curl.R': 84, 'pod.L.x': 18, 'pod.R.x': 18 }],
    [0.98, { 'hips.Y': -0.20, 'hips.x': 22, 'spine.x': 18, 'arm.L.y': -38, 'arm.R.y': -34 }],
    [1.14, { 'hips.Y': -0.06, 'hips.x': -5, 'hips.Z': 0.02, 'spine.x': -9, 'chest.x': -9, 'upper.x': -9, 'neck.x': -6, 'head.x': -12, 'arm.L.x': 14, 'arm.R.x': 14, 'arm.L.y': 30, 'arm.R.y': 30, 'arm.L.z': 52, 'arm.R.z': 52, 'fore.L.x': -22, 'fore.R.x': -22, 'curl.L': 4, 'curl.R': 4, 'spread.L': 11, 'spread.R': 11, 'pod.L.x': -20, 'pod.R.x': -20 }],
    [1.6, { 'hips.Y': -0.055, 'arm.L.z': 46, 'arm.R.z': 46, 'spine.x': -7, 'chest.x': -7, 'upper.x': -7, 'fore.L.x': -26, 'fore.R.x': -26, 'arm.L.y': 26, 'arm.R.y': 26 }],
    [2.6, Object.fromEntries(['hips.Y', 'hips.Z', 'hips.x', 'spine.x', 'chest.x', 'upper.x', 'neck.x', 'head.x', 'arm.L.x', 'arm.R.x', 'arm.L.y', 'arm.R.y', 'arm.L.z', 'arm.R.z', 'fore.L.x', 'fore.R.x', 'curl.L', 'curl.R', 'spread.L', 'spread.R', 'pod.L.x', 'pod.R.x'].map((k) => [k, STAND[k] ?? 0]))],
  ]);
  const salute = posed(2.6, [
    [0, {}], [0.6, { 'arm.L.x': -30, 'arm.L.z': 96, 'arm.L.y': 0, 'fore.L.x': -30, 'fore.L.z': 62, 'curl.L': 4, 'spread.L': 8, 'head.y': 7, 'upper.z': -3, 'head.z': 3 }],
    [0.9, { 'fore.L.z': 34 }], [1.18, { 'fore.L.z': 72 }], [1.46, { 'fore.L.z': 34 }], [1.76, { 'fore.L.z': 64, 'arm.L.x': -30, 'arm.L.z': 96, 'fore.L.x': -30, 'curl.L': 6, 'head.y': 7, 'upper.z': -3 }],
    [2.6, { 'arm.L.x': 3, 'arm.L.z': -1, 'arm.L.y': -6, 'fore.L.x': -17, 'fore.L.z': 0, 'curl.L': 24, 'spread.L': 2, 'head.y': 0, 'upper.z': 0, 'head.z': 0 }],
  ]);
  const startle = posed(1.5, [
    [0, { 'plant.L.X': 0.05 }], [0.16, { 'hips.Y': -0.07, 'hips.Z': -0.05, 'spine.x': -8, 'upper.x': -7, 'head.x': 8, 'arm.L.x': -36, 'arm.R.x': -30, 'arm.L.z': 26, 'arm.R.z': 24, 'fore.L.x': -80, 'fore.R.x': -76, 'curl.L': 6, 'curl.R': 8, 'spread.L': 10, 'spread.R': 10 }],
    [0.5, { 'hips.Y': -0.05, 'hips.Z': -0.03, 'spine.x': -4, 'upper.x': -3, 'head.x': 4, 'arm.L.x': -30, 'arm.R.x': -24, 'fore.L.x': -72, 'fore.R.x': -66 }], [0.8, { 'head.z': 8, 'head.x': 4 }],
    [1.5, Object.fromEntries(['hips.Y', 'hips.Z', 'spine.x', 'upper.x', 'head.x', 'head.z', 'arm.L.x', 'arm.R.x', 'arm.L.z', 'arm.R.z', 'fore.L.x', 'fore.R.x', 'curl.L', 'curl.R', 'spread.L', 'spread.R'].map((k) => [k, STAND[k] ?? 0]))],
  ]);
  const shared = { idle, check, step, walk, run, jump, air, land, startle }, flight = { takeoff, hover, fly, touchdown };
  if (!style) return { clips: { ...shared, ...flight, arc, pulse, salute }, solve, at };
  const home = (...keys) => Object.fromEntries(keys.map((k) => [k, STAND[k] ?? 0]));
  return { clips: { ...shared, ...(style.flies && flight), ...style.moves({ posed, build, reach, grab, solve, home, wave, smooth, clamp, rot, at, extras, STAND, CROUCH, UP }) }, solve, at };
}
