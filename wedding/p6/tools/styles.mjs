// How each hero carries itself, and the moves only that hero has. Angles are added to the shared clips.
import { Quaternion, Vector3 } from 'three';
import { FPS } from './clips.mjs';

const both = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => { const [n, ...rest] = k.split('.'); return ['L', 'R'].map((s) => [[n, s, ...rest].join('.'), v]); }));

// ---------------------------------------------------------------- Toll: heavy, planted, swings from the hips
const toll = {
  always: both({ 'arm.z': 9 }), grip: 78,
  stand: { ...both({ 'arm.x': -4, 'arm.z': 5, 'arm.y': -8, 'fore.x': -16, 'plant.X': 0.045, 'plant.turn': 7 }), 'hips.Y': -0.035, 'upper.x': 5, 'neck.x': -4, 'plant.R.Z': -0.05 },
  idle: (k, t, wave) => ({ 'hips.z': wave(t, 8, 0.02) * 1.4, 'upper.z': wave(t, 8, 0.1) * -1, 'chest.x': wave(t, 4) * -0.8 })[k] ?? 0,
  walk: { time: 1.32, trunk: { lean: 8, nod: 2, turn: 10 }, arms: { mid: -2, swing: 17, out: 6, turn: -10, elbow: 34, bend: 7 }, pelvis: { turn: 7, drop: 4.5, sway: 0.045 }, narrow: -3 },
  run: { time: 0.82, trunk: { lean: 21, nod: 2.6, turn: 15 }, arms: { mid: 0, swing: 27, out: 12, turn: -14, elbow: 70, bend: 9 }, pelvis: { turn: 9, drop: 5, sway: 0.032 }, narrow: -1.5 },
  moves: ({ posed, home, smooth }) => {
    const GUARD = { 'hips.Y': -0.12, 'hips.x': 9, 'hips.y': -8, 'spine.y': 0, 'upper.y': -4, 'upper.x': 9, 'head.x': -10, 'head.y': 8, 'arm.L.x': -42, 'arm.R.x': -30, ...both({ 'arm.z': 14, 'arm.y': -22 }), 'fore.L.x': -92, 'fore.R.x': -104, 'plant.L.Z': 0.17, 'plant.R.Z': -0.17, 'plant.L.X': 0.07, 'plant.R.X': 0.07, 'plant.L.Y': 0, 'plant.R.pitch': 6 };
    const ends = home('hips.Y', 'hips.Z', 'hips.x', 'hips.y', 'spine.x', 'spine.y', 'chest.x', 'upper.x', 'upper.y', 'neck.x', 'head.x', 'head.y', 'arm.L.x', 'arm.R.x', 'arm.L.y', 'arm.R.y', 'arm.L.z', 'arm.R.z', 'fore.L.x', 'fore.R.x', 'plant.L.X', 'plant.R.X', 'plant.L.Y', 'plant.R.Y', 'plant.L.Z', 'plant.R.Z', 'plant.R.pitch', 'plant.L.pitch');
    const combo = posed(3.5, [
      [0, { 'plant.L.Y': 0, 'plant.R.pitch': 0, 'plant.L.pitch': 0, 'plant.R.Y': 0 }], [0.16, { 'plant.L.Y': 0.07 }], [0.3, GUARD],
      [0.48, { 'hips.y': -20, 'spine.y': -8, 'upper.y': -20, 'head.y': 22, 'arm.R.x': 8, 'fore.R.x': -112, 'hips.Z': -0.05 }],
      [0.62, { 'hips.Y': -0.13, 'hips.Z': 0.08, 'hips.y': 18, 'spine.y': 12, 'upper.y': 24, 'head.y': -20, 'arm.R.x': -84, 'arm.R.y': 0, 'arm.R.z': -2, 'fore.R.x': -10, 'plant.R.pitch': 24 }],
      [0.74, { 'arm.R.x': -80, 'fore.R.x': -18 }],
      [0.96, { 'hips.y': 26, 'spine.y': 14, 'upper.y': 30, 'head.y': -34, 'arm.R.x': -40, 'arm.R.y': -22, 'arm.R.z': 14, 'fore.R.x': -100, 'arm.L.x': -34, 'arm.L.y': 10, 'arm.L.z': 62, 'fore.L.x': -70, 'hips.Z': 0.03 }],
      [1.13, { 'hips.Y': -0.15, 'hips.y': -20, 'spine.y': -13, 'upper.y': -30, 'head.y': 30, 'arm.L.x': -76, 'arm.L.y': -34, 'arm.L.z': 26, 'fore.L.x': -58, 'hips.Z': 0.07, 'plant.R.pitch': 16 }],
      [1.28, { 'upper.y': -34, 'arm.L.y': -46 }],
      [1.72, { 'hips.Y': -0.03, 'hips.Z': -0.03, 'hips.x': -8, 'hips.y': 0, 'spine.x': -9, 'spine.y': 0, 'chest.x': -8, 'upper.x': -9, 'upper.y': 0, 'neck.x': 0, 'head.x': 8, 'head.y': 0, ...both({ 'arm.x': -158, 'arm.y': -6, 'arm.z': 10, 'fore.x': -52 }), 'plant.R.pitch': 26 }],
      [1.84, { 'hips.Y': -0.025, ...both({ 'arm.x': -166 }), ...both({ 'grab.w': 0, 'grab.X': 0.17, 'grab.Y': 0.22, 'grab.Z': 0.66 }) }],
      [2.02, { 'hips.Y': -0.47, 'hips.Z': -0.05, 'hips.x': 50, 'spine.x': 20, 'chest.x': 12, 'upper.x': 12, 'neck.x': -14, 'head.x': -34, ...both({ 'arm.x': -62, 'fore.x': -14, 'grab.w': 1 }), 'plant.R.pitch': 34 }],
      [2.12, { 'hips.Y': -0.44 }], [2.5, { 'hips.Y': -0.45, 'hips.x': 49, 'spine.x': 19, 'chest.x': 11, 'upper.x': 11, 'head.x': -30, ...both({ 'grab.w': 1, 'arm.x': -60, 'fore.x': -16 }), 'plant.R.pitch': 32, 'plant.L.X': 0.07, 'plant.R.X': 0.07, 'plant.L.Z': 0.17, 'plant.R.Z': -0.17, 'plant.L.Y': 0, 'plant.R.Y': 0 }],
      [2.85, { ...both({ 'grab.w': 0 }), 'plant.R.pitch': 14 }], [3.1, { 'plant.R.Y': 0.06, 'plant.R.pitch': 12, 'plant.R.Z': -0.1 }], [3.28, { 'plant.R.Y': 0, 'plant.R.pitch': 0, 'plant.R.Z': -0.05 }], [3.5, { ...ends, 'plant.R.Y': 0 }],
    ]);
    // The bells meet in front of the chest, then shiver.
    const ring = posed(3.6, [
      [0, both({ 'grab.w': 0, 'grab.X': 0.36, 'grab.Y': 1.26, 'grab.Z': 0.46 })],
      [0.62, { 'hips.Y': -0.05, 'hips.x': -4, 'spine.x': -7, 'chest.x': -7, 'upper.x': -8, 'neck.x': -2, 'head.x': 2, ...both({ 'arm.x': -26, 'arm.y': 24, 'arm.z': 66, 'fore.x': -34, 'grab.w': 0 }) }],
      [0.98, { 'hips.Y': -0.03, 'spine.x': -9, 'chest.x': -9, 'upper.x': -10, ...both({ 'arm.x': -30, 'arm.y': 32, 'arm.z': 74, 'fore.x': -26, 'grab.w': 0, 'grab.X': 0.30 }) }],
      [1.13, { 'hips.Y': -0.17, 'hips.x': 9, 'spine.x': 6, 'chest.x': 6, 'upper.x': 9, 'neck.x': 2, 'head.x': 6, ...both({ 'arm.x': -70, 'arm.y': -30, 'arm.z': 12, 'fore.x': -50, 'grab.w': 1, 'grab.X': 0.135 }) }],
      [1.3, both({ 'grab.X': 0.17 })], [2.5, { 'hips.Y': -0.14, 'hips.x': 8, 'spine.x': 5, 'chest.x': 4, 'upper.x': 8, 'head.x': 4, ...both({ 'arm.x': -66, 'arm.y': -28, 'arm.z': 12, 'fore.x': -52, 'grab.w': 1, 'grab.X': 0.19, 'grab.Y': 1.22, 'grab.Z': 0.44 }) }],
      [3.0, both({ 'grab.w': 0 })], [3.6, ends],
    ], { extra: (k, t) => (/grab\..\.X/.test(k) ? 0.012 : /^(upper|head)\.x/.test(k) ? 0.5 : 0) * Math.sin(t * 88) * smooth(1.12, 1.16, t) * smooth(2.5, 1.2, t) });
    // While waiting it rolls its shoulders and taps the bells together.
    const check = posed(4.4, [
      [0, both({ 'grab.w': 0, 'grab.X': 0.34, 'grab.Y': 1.16, 'grab.Z': 0.42 })], [0.7, { 'clavicle.L.z': 9, 'clavicle.R.z': 2, 'head.z': 5, 'upper.z': -3, 'head.x': -4 }], [1.3, { 'clavicle.L.z': 0, 'clavicle.R.z': 9, 'head.z': -5, 'upper.z': 3 }], [1.9, { 'clavicle.R.z': 0, 'head.z': 0, 'upper.z': 0 }],
      [2.2, both({ 'grab.w': 1, 'grab.X': 0.24 })], [2.42, both({ 'grab.X': 0.145 })], [2.62, both({ 'grab.X': 0.24 })], [2.8, both({ 'grab.X': 0.145 })], [3.05, both({ 'grab.X': 0.24, 'grab.w': 1 })], [3.0, { 'head.x': 8 }], [3.6, both({ 'grab.w': 0 })], [4.4, { ...home('head.x', 'head.z', 'upper.z', 'clavicle.L.z', 'clavicle.R.z') }],
    ].sort((a, b) => a[0] - b[0]));
    return { check, combo, ring };
  },
};

// ---------------------------------------------------------------- Fulmar: upright, quiet, moves the wing before the body
const fold = both({ 'pod.y': 34, 'pod.x': 4 });
const fulmar = {
  flies: true,
  stand: { ...fold, ...both({ 'arm.x': 7, 'arm.z': 5, 'arm.y': 6, 'fore.x': 3, 'plant.X': -0.018, 'plant.turn': 2 }), 'hips.Y': 0.012, 'upper.x': -4, 'chest.x': -2, 'neck.x': 4, 'head.x': 1 },
  idle: (k, t, wave) => ({ 'pod.L.y': wave(t, 8, 0.1) * 5, 'pod.R.y': wave(t, 8, 0.14) * 5, 'head.z': wave(t, 8, 0.4) * 2 })[k] ?? 0,
  walk: { time: 1.14, trunk: { lean: 1, nod: 0.5, turn: 4, pod: 2 }, arms: { mid: 10, swing: 13, out: 6, turn: 4, elbow: 16, bend: 5, curl: 22 }, pelvis: { turn: 5, drop: 2, sway: 0.014 }, narrow: 2.5, hold: fold },
  run: { trunk: { lean: 20, nod: 1, turn: 9, pod: -10 }, arms: { mid: 34, swing: 16, out: 16, turn: 4, elbow: 22, bend: 6, curl: 20 }, pelvis: { turn: 7, drop: 3, sway: 0.008 }, hold: both({ 'pod.y': 46 }) },
  moves: ({ posed, home }) => {
    const ends = home('hips.Y', 'hips.Z', 'hips.x', 'spine.x', 'chest.x', 'upper.x', 'neck.x', 'head.x', 'arm.L.x', 'arm.R.x', 'arm.L.y', 'arm.R.y', 'arm.L.z', 'arm.R.z', 'fore.L.x', 'fore.R.x', 'curl.L', 'curl.R', 'spread.L', 'spread.R', 'pod.L.x', 'pod.R.x', 'pod.L.y', 'pod.R.y', 'plant.L.Z', 'plant.R.Z');
    // The wing folds right back, then claps forward and shoves the air away.
    const gust = posed(2.8, [
      [0, { 'plant.L.Y': 0 }], [0.2, { 'plant.L.Y': 0.06 }], [0.36, { 'plant.L.Y': 0 }],
      [0.72, { 'hips.Y': -0.13, 'hips.x': -7, 'hips.Z': -0.05, 'spine.x': -9, 'chest.x': -7, 'upper.x': -8, 'neck.x': 4, 'head.x': 8, ...both({ 'pod.y': 34, 'pod.x': -12, 'arm.x': 34, 'arm.z': 34, 'arm.y': 10, 'fore.x': -30, 'curl': 8, 'spread': 6 }), 'plant.L.Z': 0.15, 'plant.R.Z': -0.13 }],
      [0.95, { 'hips.Y': -0.15, ...both({ 'pod.y': 40, 'arm.x': 40 }) }],
      [1.12, { 'hips.Y': -0.20, 'hips.x': 17, 'hips.Z': 0.07, 'spine.x': 12, 'chest.x': 9, 'upper.x': 10, 'neck.x': -10, 'head.x': -16, ...both({ 'pod.y': -88, 'pod.x': 8, 'arm.x': -42, 'arm.z': 44, 'arm.y': -10, 'fore.x': -10, 'curl': 2, 'spread': 11 }) }],
      [1.55, { 'hips.Y': -0.18, 'hips.x': 15, ...both({ 'pod.y': -78, 'arm.x': -38, 'arm.z': 42 }) }], [2.8, ends],
    ]);
    const check = posed(4.6, [
      [0, {}], [0.8, { ...both({ 'pod.y': -34 }), 'head.y': 24, 'head.z': 7, 'head.x': 2, 'upper.y': 4 }], [1.3, { 'pod.L.x': -16, 'pod.R.x': 0 }], [1.8, { 'pod.L.x': 0, 'pod.R.x': -16, 'head.y': -22, 'head.z': -7, 'upper.y': -4 }], [2.4, both({ 'pod.x': 0, 'pod.y': -30 })],
      [2.6, { 'arm.L.x': -26, 'arm.L.y': -30, 'fore.L.x': -70, 'head.y': 14, 'head.x': 14, 'curl.L': 18 }], [3.4, { 'arm.L.x': -24, 'fore.L.x': -66, 'head.y': 14, 'head.x': 14 }], [4.6, { ...ends, ...home('head.y', 'head.z', 'upper.y') }],
    ]);
    return { check, gust };
  },
};

// ---------------------------------------------------------------- Belay: low, springy, always ready to push off
const CLIMB = { time: 1, stride: 0.76, away: 0.46, reach: 1.52, over: 0.95 };
const belay = {
  grip: 82,
  stand: { ...both({ 'arm.x': -15, 'arm.z': 9, 'arm.y': -6, 'fore.x': -30, 'plant.X': 0.02 }), 'hips.Y': -0.045, 'hips.x': 7, 'upper.x': 6, 'neck.x': -4, 'head.x': -8, 'plant.L.Z': 0.04, 'plant.R.Z': -0.05 },
  idle: (k, t, wave) => ({ 'hips.Y': wave(t, 2) * 0.004, 'fore.L.x': wave(t, 4, 0.3) * 4, 'fore.R.x': wave(t, 8, 0.7) * 5, 'hand.R.x': wave(t, 2, 0.2) * 3, 'head.y': wave(t, 8, 0.3) * 4 })[k] ?? 0,
  walk: { time: 0.98, trunk: { lean: 9, nod: 1.4, turn: 8 }, arms: { mid: -10, swing: 17, out: 7, turn: -8, elbow: 50, bend: 8 }, pelvis: { turn: 7, drop: 3.4, sway: 0.016 }, narrow: 1 },
  run: { time: 0.6, trunk: { lean: 24, nod: 1.6, turn: 14 }, arms: { mid: 4, swing: 36, out: 11, turn: -12, elbow: 78, bend: 12 }, pelvis: { turn: 10, drop: 4, sway: 0.01 } },
  moves: ({ posed, build, reach, grab, home, smooth, clamp, rot, at, extras, STAND }) => {
    const tip = new Vector3(...extras.tip), side = (s, v) => v.clone().multiply(new Vector3(s === 'L' ? 1 : -1, 1, 1));
    /** Hangs one hook on a point of the wall. The hand goes wherever the hook needs it. */
    const hang = (pose, s, x, y, z, pitch) => { const turn = rot(pitch, s === 'L' ? -6 : 6, 0); grab(pose, s, new Vector3(s === 'L' ? x : -x, y, z).sub(side(s, tip).applyQuaternion(turn)), turn, new Vector3(s === 'L' ? 0.75 : -0.75, -0.7, 0.1)); };
    const kick = (pose, s, x, y, z, pitch, out = 0.8) => { reach(pose, s, new Vector3(s === 'L' ? x : -x, y, z), rot(pitch, s === 'L' ? 14 : -14, 0), new Vector3(s === 'L' ? out : -out, 0.25, 0.55)); pose[`toe.${s}`] = new Quaternion(); };
    const { time, stride, away, reach: high, over } = CLIMB, toes = away - 0.265;
    // One round of the climb: hook, foot, hook, foot. A limb rests on its hold while the body rises past it.
    const N = Math.round(time * FPS), climb = { duration: time, poses: [], climb: { rate: +(stride / time).toFixed(4), away, reach: high, over } };
    for (let i = 0; i <= N; i++) {
      const p = i / N, beat = Math.sin(p * 2 * Math.PI), cross = Math.cos(p * 2 * Math.PI);
      const v = { 'hips.X': -beat * 0.035, 'hips.Y': 0.02 + Math.sin(p * 4 * Math.PI) * 0.012, 'hips.x': 3, 'hips.y': cross * 6, 'hips.z': beat * 5, 'spine.z': -beat * 4, 'spine.y': -cross * 5, 'chest.y': -cross * 6, 'upper.y': -cross * 5, 'upper.x': -5, 'neck.x': -10, 'head.x': -22, 'head.y': cross * 14, 'clavicle.L.z': 14 + cross * 8, 'clavicle.R.z': 14 - cross * 8 };
      const pose = build((k) => v[k] ?? 0, 'joints');
      const limb = (off) => { const q = (((p - off) % 1) + 1) % 1; return { rise: stride * (smooth(0, 0.3, q) - q), off: Math.sin(Math.PI * clamp(q / 0.3)) }; };
      for (const [s, a, f] of [['L', 0, 0.62], ['R', 0.5, 0.12]]) {
        const arm = limb(a), foot = limb(f);
        hang(pose, s, 0.31, 1.66 + arm.rise, away - arm.off * 0.17, -76 - arm.off * 34);
        kick(pose, s, 0.17, 0.13 + foot.rise, toes - foot.off * 0.10, -7 + foot.off * 16);
      }
      climb.poses.push(pose);
    }
    // Over the edge: both hooks on the top, one knee up, then stand. The actor moves the body by the same two curves.
    const M = Math.round(1.7 * FPS), mantle = { duration: 1.7, poses: [] };
    for (let i = 0; i <= M; i++) {
      const k = i / M, up = high * smooth(0.04, 0.66, k), on = over * smooth(0.42, 0.94, k), key = (...list) => { let j = 0; while (j < list.length - 2 && list[j + 1][0] < k) j++; const [a, b] = [list[j], list[j + 1]], f = smooth(a[0], b[0], k); return a[1] + (b[1] - a[1]) * f; };
      const own = belay.stand, last = smooth(0.70, 0.98, k), rest = (n) => (STAND[n] ?? 0) + (own[n] ?? 0);
      const v = (n) => rest(n) * last + (1 - last) * ({ 'hips.x': key([0, 4], [0.45, 34], [0.72, 46]), 'spine.x': 12 * smooth(0.2, 0.6, k), 'upper.x': 8, 'neck.x': -10, 'head.x': key([0, -24], [0.5, -20], [0.75, -30]), 'hips.Y': -0.16 * smooth(0.4, 0.72, k), 'hips.Z': -0.06 * smooth(0.3, 0.7, k), 'clavicle.L.z': 14, 'clavicle.R.z': 14, 'arm.L.x': -44, 'arm.R.x': -44, 'arm.L.z': 20, 'arm.R.z': 20, 'fore.L.x': -40, 'fore.R.x': -40 }[n] ?? 0);
      const pose = build((n) => (n.startsWith('plant') ? 0 : v(n)), 'joints'), free = { ...pose }, hold = 1 - smooth(0.24, 0.60, k);
      for (const s of ['L', 'R']) {
        if (hold > 0) { hang(pose, s, 0.25, high - up + 0.01, away + 0.13 - on, -64 + 30 * smooth(0.1, 0.55, k)); for (const n of ['arm', 'fore', 'hand']) pose[`${n}.${s}`] = free[`${n}.${s}`].clone().slerp(pose[`${n}.${s}`], hold); }
        const m = s === 'L', ankle = at[`foot.${s}`], [t0, t1] = m ? [0.30, 0.70] : [0.52, 0.90], go = smooth(t0, t1, k), arc = Math.sin(Math.PI * clamp((k - t0) / (t1 - t0)));
        const zEnd = over + ankle.z + rest(`plant.${s}.Z`), xEnd = Math.abs(ankle.x) + rest(`plant.${s}.X`), y0 = m ? 0.42 : 0.22;
        kick(pose, s, 0.17 + (xEnd - 0.17) * go + arc * 0.17, y0 + (high + ankle.y - y0) * smooth(t0, t0 + (t1 - t0) * 0.75, k) + arc * 0.03 - up, toes + (zEnd - toes) * smooth(t0 + (t1 - t0) * 0.45, t1, k) - arc * 0.12 - on, -7 * (1 - go) + 22 * arc, 0.8 - 0.62 * go);
      }
      mantle.poses.push(pose);
    }
    const TUCK = { 'spine.x': 20, 'chest.x': 14, 'neck.x': 12, 'head.x': 20, ...both({ 'thigh.x': -104, 'shin.x': 118, 'foot.x': 18, 'arm.x': -48, 'arm.z': 16, 'fore.x': -84 }) };
    const flip = posed(0.98, [
      [0, { 'hips.x': 0, 'spine.x': -4, 'head.x': 0, ...both({ 'thigh.x': -8, 'shin.x': 14, 'foot.x': 34, 'arm.x': -140, 'arm.z': 14, 'fore.x': -24 }) }],
      [0.14, { 'hips.x': 24 }], [0.32, TUCK], [0.66, { ...TUCK, 'thigh.L.x': -98, 'thigh.R.x': -100 }], [0.82, { 'hips.x': 338 }],
      [0.98, { 'hips.x': 368, 'spine.x': 6, 'chest.x': 3, 'neck.x': 2, 'head.x': 6, ...both({ 'thigh.x': -34, 'shin.x': 52, 'foot.x': 16, 'arm.x': -24, 'arm.z': 40, 'fore.x': -50 }) }],
    ], { legs: 'joints', base: {} });
    const ends = home('hips.Y', 'hips.Z', 'hips.x', 'hips.y', 'spine.x', 'spine.y', 'chest.x', 'upper.x', 'upper.y', 'neck.x', 'head.x', 'head.y', 'arm.L.x', 'arm.R.x', 'arm.L.y', 'arm.R.y', 'arm.L.z', 'arm.R.z', 'fore.L.x', 'fore.R.x', 'hand.L.x', 'hand.R.x', 'plant.L.X', 'plant.R.X', 'plant.L.Z', 'plant.R.Z');
    const hooks = posed(3.0, [
      [0, { turn: 0, ...both({ 'plant.Y': 0, 'plant.pitch': 0 }) }], [0.12, { 'plant.L.Y': 0.05 }],
      [0.26, { 'plant.L.Y': 0, 'plant.L.Z': 0.17, 'plant.R.Z': -0.15, 'hips.Y': -0.05, 'hips.y': -14, 'upper.y': -20, 'upper.x': -4, 'head.y': 18, 'arm.R.x': -138, 'arm.R.z': 18, 'fore.R.x': -58, 'hand.R.x': 16, 'arm.L.x': -28, 'fore.L.x': -66 }],
      [0.42, { 'hips.Y': -0.17, 'hips.Z': 0.07, 'hips.x': 14, 'hips.y': 14, 'spine.x': 10, 'upper.x': 16, 'upper.y': 22, 'head.x': -16, 'head.y': -16, 'arm.R.x': -34, 'arm.R.z': 4, 'arm.R.y': -8, 'fore.R.x': -12, 'hand.R.x': -14, 'plant.R.pitch': 18 }],
      [0.66, { 'hips.Y': -0.12, 'hips.x': 6, 'hips.y': 24, 'spine.x': 2, 'spine.y': 10, 'upper.x': 4, 'upper.y': 30, 'head.y': -30, 'arm.L.x': -44, 'arm.L.z': 74, 'arm.L.y': 14, 'fore.L.x': -40, 'arm.R.x': -20, 'fore.R.x': -58 }],
      [0.84, { 'hips.Y': -0.15, 'hips.y': -18, 'spine.y': -12, 'upper.y': -32, 'head.y': 26, 'arm.L.x': -74, 'arm.L.z': 6, 'arm.L.y': -38, 'fore.L.x': -16, 'hand.L.x': -12, 'plant.R.pitch': 10 }],
      [1.04, { turn: 0, 'hips.Y': -0.22, 'hips.x': 12, 'hips.y': -26, 'spine.x': 8, 'spine.y': -10, 'upper.y': -26, 'head.y': 10, ...both({ 'arm.x': -20, 'arm.z': 40, 'fore.x': -50, 'plant.Y': 0, 'plant.pitch': 0 }) }],
      [1.26, { 'hips.Y': 0.10, 'hips.x': 4, 'hips.y': 0, 'spine.x': 0, 'spine.y': 0, 'upper.y': 0, 'head.y': 0, ...both({ 'arm.x': -14, 'arm.z': 84, 'arm.y': 0, 'fore.x': -8, 'plant.Y': 0.16, 'plant.pitch': 24 }), 'plant.L.Z': 0.05, 'plant.R.Z': -0.05 }],
      [1.5, { turn: 360, 'hips.Y': -0.30, 'hips.x': 24, 'hips.y': 12, 'spine.x': 12, 'upper.x': 10, 'upper.y': 14, 'head.x': -28, 'head.y': -12, 'arm.R.x': -58, 'arm.R.z': 12, 'fore.R.x': -20, 'arm.L.x': 44, 'arm.L.z': 34, 'fore.L.x': -26, 'plant.L.Y': 0, 'plant.R.Y': 0, 'plant.L.pitch': 0, 'plant.R.pitch': 26, 'plant.L.X': 0.09, 'plant.R.X': 0.1, 'plant.L.Z': 0.20, 'plant.R.Z': -0.24 }],
      [1.62, { 'hips.Y': -0.35 }], [2.05, { 'hips.Y': -0.33, 'hips.x': 22, 'arm.R.x': -54, 'arm.L.x': 40, 'head.x': -30, 'plant.R.pitch': 24 }],
      [2.5, { 'plant.R.Y': 0.05, 'plant.R.pitch': 12 }], [2.72, { 'plant.R.Y': 0, 'plant.R.pitch': 0, 'plant.R.Z': -0.05 }], [3.0, { turn: 360, ...ends }],
    ]);
    const check = posed(4.4, [
      [0, { 'plant.L.Y': 0, 'plant.L.pitch': 0 }], [0.7, { 'head.x': -30, 'head.y': 26, 'upper.y': 8, 'upper.x': -4, 'hips.X': 0.02 }], [1.5, { 'head.x': -34, 'head.y': 14 }], [1.9, { 'head.x': 4, 'head.y': -14, 'arm.R.x': -40, 'fore.R.x': -74, 'arm.R.y': -18 }],
      [2.15, { 'hand.R.x': 26 }], [2.35, { 'hand.R.x': -20 }], [2.55, { 'hand.R.x': 24 }], [2.75, { 'hand.R.x': -14 }], [3.1, { 'arm.R.x': -36, 'fore.R.x': -70, 'head.x': 2, 'head.y': -10, 'plant.L.pitch': 0 }], [3.3, { 'plant.L.pitch': 20 }], [3.5, { 'plant.L.pitch': 0 }],
      [4.4, { ...home('head.x', 'head.y', 'upper.y', 'upper.x', 'hips.X', 'arm.R.x', 'arm.R.y', 'fore.R.x', 'hand.R.x') }],
    ]);
    return { check, climb, mantle, flip, hooks };
  },
};

export const STYLES = { toll, fulmar, belay };
