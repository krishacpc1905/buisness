import { Group, MathUtils, Object3D, Quaternion, Vector3, type CatmullRomCurve3 } from 'three';
import { clamp, ease, mix, ramp } from '../engine/math.ts';
import { createCloth, createSpring, pointAt, reach, spot, turnWorld } from './body.ts';
import type { Move, Pack } from './pack.ts';
import { createPlayer } from './player.ts';
import type { Rig } from './rig.ts';

/** What the actor needs to know about where it stands. */
export interface Place {
  ground(x: number, z: number): number;
  /** Moves a point that is not walkable to the nearest one that is. */
  open(point: Vector3): Vector3;
  round: { x: number; z: number; r: number };
  circuit: CatmullRomCurve3;
  mark: Vector3;
  /** A wall that can be climbed: a point on its face, its height, the way a climber faces, and the size of its top. */
  wall: { x: number; z: number; top: number; turn: number; deep: number; half: number };
}

export type Mode = 'ground' | 'jump' | 'air' | 'land' | 'takeoff' | 'flight' | 'touchdown' | 'body' | 'fidget' | 'climb' | 'mantle';
export type Cue = (name: string, at: Vector3, strength: number) => void;
type Route = { kind: 'point'; to: Vector3; run: boolean } | { kind: 'round'; run: boolean } | { kind: 'circuit'; at: number } | undefined;

const LOOPS = ['idle', 'walk', 'run', 'air', 'hover', 'fly', 'step', 'climb'];
const SIDES = ['L', 'R'] as const;
const UP = new Vector3(0, 1, 0);
const G = 9.81;
const angleTo = (from: number, to: number) => MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;

/** How much of an upper-body move each joint takes. The legs and hips keep walking. */
const share = (joint: string, arms?: 'L' | 'R') => {
  const [part, side] = joint.split('.');
  if (side) return /thigh|shin|foot|toe/.test(part) || (arms && arms !== side) ? 0 : 1;
  return { spine: 0.2, chest: 0.6, upper: 0.85, neck: 0.8, head: 0.8 }[part] ?? 0;
};

export function createActor(rig: Rig, pack: Pack, place: Place, cue: Cue) {
  const { bones } = rig;
  const object = new Group(), tilt = new Group();
  object.add(tilt); tilt.add(rig.scene);
  const base = createPlayer(rig.scene, rig.clips, LOOPS);

  // The action layer plays on a hidden copy of the skeleton, then joins the real one joint by joint.
  const real: Object3D[] = [], copies: Object3D[] = [];
  const copy = (node: Object3D, into: Object3D) => {
    const twin = new Object3D(); twin.name = node.name; twin.quaternion.copy(node.quaternion); twin.position.copy(node.position); into.add(twin); real.push(node); copies.push(twin);
    for (const child of node.children) if (child.type === 'Bone') copy(child, twin);
  };
  const shadowRoot = new Object3D();
  copy(bones.get('hips')!, shadowRoot);
  const over = createPlayer(shadowRoot, rig.clips, []);
  const nameOf = new Map([...bones].map(([name, node]) => [node, name]));
  const clean = real.map((node) => ({ node, turn: node.quaternion.clone(), at: node.position.clone() }));

  const bone = (name: string) => bones.get(name)!;
  const rest = (node: Object3D) => new Vector3().setFromMatrixPosition(node.matrixWorld).y;
  // How high ankle and toe joints sit above the ground when the character simply stands.
  const legs = SIDES.map((s) => ({ hip: bone(`thigh.${s}`), knee: bone(`shin.${s}`), foot: bone(`foot.${s}`), toe: bones.get(`toe.${s}`) ?? bone(`foot.${s}`), lift: 0, at: new Vector3(), tip: new Vector3() })).map((leg) => ({ ...leg, ankleRest: rest(leg.foot), toeRest: rest(leg.toe) }));
  const springs = (pack.springs ?? []).filter((spec) => bones.has(spec.bone)).map((spec) => createSpring(bone(spec.bone), spec));
  const cloths = (pack.cloth ?? []).filter((spec) => bones.has(spec.bone)).map((spec) => createCloth(bones, spec));
  const morph = (name: string | undefined, value: number) => {
    if (name) for (const mesh of rig.meshes) { const i = mesh.morphTargetDictionary?.[name]; if (i !== undefined) mesh.morphTargetInfluences![i] = value; }
  };

  // ---------------------------------------------------------------- state
  const at = object.position, velocity = new Vector3(), focus = new Vector3(0, 1.1, 0), wind = new Vector3(), was = new Vector3(), jolt = new Vector3();
  let mode: Mode = 'ground', t = 0, clock = 0, still = 0;
  let heading = 0, turning = 0, speed = 0, stride = 0, foot = 0, floor = 0, airborne = 0, roll = 0;
  let route: Route, face: Vector3 | undefined, queue: Move | undefined, landing = false;
  let upper: { move: Move; t: number; weight: number } | undefined, body: Move | undefined;
  // Climbing and leaping: whether it stands on top of the wall, is on its way to it, or is about to jump off.
  let aloft = false, bound = false, leaving = false, flipping = false, rolling = 0, pending: (() => void) | undefined, hooks = 0;
  const { wall } = place, out = new Vector3(-Math.sin(wall.turn), 0, -Math.cos(wall.turn));
  const level = (x: number, z: number) => (aloft ? wall.top : place.ground(x, z)), here = new Vector3(), flies = rig.clips.has('takeoff');
  /** The floor under a point: where dust rises. */
  const under = (p: Vector3) => here.set(p.x, level(p.x, p.z), p.z);
  const hanging = () => mode === 'climb' || mode === 'mantle';
  let jets = 0, breath = 0, brace = 0, gaze = 0, gazeYaw = 0, gazePitch = 0;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()], q = new Quaternion();

  const enter = (next: Mode, fade: number, clip?: string) => { mode = next; t = 0; still = 0; base.begin(fade, ...(clip ? [clip] : [])); };
  const flying = () => mode === 'flight' || mode === 'takeoff';
  const cues = (move: Move, from: number, to: number) => { for (const one of move.cues) if (one.at > from && one.at <= to) cue(one.do, one.ahead ? here.set(at.x + Math.sin(heading) * one.ahead, floor, at.z + Math.cos(heading) * one.ahead) : at, 1); };

  const steer = (dt: number) => {
    let want = 0, toward: number | undefined;
    if (route?.kind === 'point') {
      const [dx, dz] = [route.to.x - at.x, route.to.z - at.z], away = Math.hypot(dx, dz);
      if (away < 0.1 || (away < 0.4 && speed < 0.12)) route = undefined;
      else { toward = Math.atan2(dx, dz); want = Math.min(route.run ? pack.speeds.run : pack.speeds.walk, Math.sqrt(2 * 1.9 * Math.max(0.02, away - 0.05))); }
    } else if (route?.kind === 'round') {
      const { x, z, r } = place.round, now = Math.atan2(at.x - x, at.z - z), ahead = now + 0.42;
      toward = Math.atan2(x + Math.sin(ahead) * r - at.x, z + Math.cos(ahead) * r - at.z);
      want = route.run ? pack.speeds.run : pack.speeds.walk;
    } else if (face) toward = Math.atan2(face.x - at.x, face.z - at.z);
    let rate = 0;
    if (toward !== undefined) {
      const off = angleTo(heading, toward), most = mix(2.2, 3.4, clamp(speed / 2));
      rate = clamp(off * 4.5, -most, most);
      want *= Math.max(0, Math.cos(off)) ** 1.5;
      if (face && Math.abs(off) < 0.03) face = undefined;
    }
    turning = ease(turning, rate, 11, dt);
    heading += turning * dt;
    speed += clamp(want - speed, -3.6 * dt, (want > pack.speeds.walk ? 3 : 2) * dt);
    velocity.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed);
  };

  /** Walking and running share one stride clock, so a foot never lands twice while the two blend. */
  const gait = (dt: number) => {
    const { walk, run } = pack.speeds, fast = ramp(walk * 1.15, run * 0.9, speed), going = clamp(speed / walk) ** 0.8, step = ramp(0.25, 1.4, Math.abs(turning)) * (1 - going);
    const long = mix(walk * base.length('walk'), run * base.length('run'), fast);
    const before = stride;
    stride = (stride + (speed * dt) / (long * Math.max(0.35, mix(going, 1, fast)))) % 1;
    base.lead('walk', stride); base.lead('run', stride);
    // A foot comes down at 0 and at half of the stride.
    if (speed > 0.4) for (const [i, when] of [0, 0.5].entries()) if ((before < when && stride >= when) || (when === 0 && stride < before)) { foot = i; cue('step', under(legs[i].at), mix(0.35, 1, fast)); }
    return { idle: (1 - going) * (1 - step), step, walk: going * (1 - fast), run: going * fast };
  };

  const fly = (dt: number) => {
    if (route?.kind === 'circuit') {
      const curve = place.circuit, long = curve.getLength();
      curve.getPointAt(Math.min(1, route.at), a);
      // The carrot waits when the body falls behind.
      route.at += (dt * 8.2 * clamp(1.6 - a.distanceTo(at) / 5)) / long;
      if (route.at >= 1) route = undefined;
    } else if (route?.kind === 'point') {
      a.set(route.to.x, 1.9, route.to.z);
      if (a.distanceTo(at) < 0.35) route = undefined;
    } else a.copy(hold);
    if (landing && !route) { hold.y = Math.max(floor - 0.3, hold.y - (at.y > 1.2 ? 2 : 1.1) * dt); a.copy(hold); }
    if (route) hold.copy(a).setY(Math.max(1.75, a.y));
    b.subVectors(a, at);
    const most = route ? 9 : 4, pull = b.length();
    b.setLength(Math.min(most, pull * 2.2) || 0.0001);
    velocity.lerp(b, 1 - Math.exp(-(route ? 2.6 : 3.4) * dt));
    speed = Math.hypot(velocity.x, velocity.z);
    const toward = speed > 1.2 ? Math.atan2(velocity.x, velocity.z) : face ? Math.atan2(face.x - at.x, face.z - at.z) : heading;
    turning = ease(turning, clamp(angleTo(heading, toward) * 3.4, -2.8, 2.8), 6, dt);
    heading += turning * dt;
  };
  const hold = new Vector3();

  // ---------------------------------------------------------------- one frame
  const advance = (dt: number) => {
    const before = t;
    t += dt;
    let power = 0;
    switch (mode) {
      case 'ground': {
        steer(dt);
        base.want(gait(dt));
        still = speed < 0.05 && !upper ? still + dt : 0;
        if (bound && !route) {
          face ??= new Vector3(at.x - out.x, 0, at.z - out.z);
          if (speed < 0.12 && Math.abs(angleTo(heading, wall.turn)) < 0.25) { bound = false; face = undefined; hooks = 0; enter('climb', 0.3, 'climb'); break; }
        }
        if (leaving) {
          face ??= new Vector3(at.x + out.x, 0, at.z + out.z);
          if (Math.abs(angleTo(heading, wall.turn + Math.PI)) < 0.12) { leaving = false; flipping = true; face = undefined; speed = 0; enter('jump', 0.16, 'jump'); break; }
        } else if (pending) { const next = pending; if (aloft) leaving = true; else { pending = undefined; next(); } }
        if (queue && speed < 0.35) { const next = queue; queue = undefined; startBody(next); break; }
        if (still > 9 && !bound && base.has('check')) enter('fidget', 0.45, 'check');
        break;
      }
      case 'fidget':
        base.want({ check: 1 });
        if (t > base.length('check') - 0.1 || route || face || queue || upper || leaving || pending) enter('ground', 0.4);
        break;
      case 'jump': {
        base.want({ jump: 1 });
        const go = base.length('jump');
        speed = ease(speed, Math.min(speed, 2.6), 3, dt); velocity.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed);
        power = ramp(go * 0.7, go, t);
        if (t >= go - 0.02) {
          cue('leap', under(at), 1);
          if (flipping) { speed = aloft ? 3.4 : Math.max(speed, 1.7); velocity.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed); }
          velocity.y = aloft ? 4.4 : 5.4; aloft = false; enter('air', flipping ? 0.12 : 0.24, flipping ? 'flip' : undefined);
        }
        break;
      }
      case 'air': {
        if (flipping && t > base.length('flip') - 0.04) { flipping = false; base.begin(0.2); }
        base.want(flipping ? { flip: 1 } : { air: 1 });
        // It never leaves the open floor.
        if (Math.abs(at.x + velocity.x * 0.2) > 13 || at.z + velocity.z * 0.2 > 13 || at.z + velocity.z * 0.2 < -29) velocity.x = velocity.z = 0;
        const height = at.y - floor;
        velocity.y -= (velocity.y < 0 && height < 1.4 ? 7.2 : G) * dt;
        power = velocity.y > 0 ? 0.85 * ramp(0, 3, velocity.y) : 0.75 * ramp(1.5, 0.5, height) + 0.12;
        if (velocity.y < 0 && height + velocity.y * dt <= 0.05) { cue('land', under(at), clamp(-velocity.y / 5)); velocity.y = 0; airborne = 0; flipping = false; enter('land', 0.07, 'land'); }
        break;
      }
      case 'land':
        base.want({ land: 1 });
        speed = Math.max(0, speed - (route ? 1.2 : 4) * dt); velocity.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed);
        if (t > (route ? 0.42 : base.length('land') - 0.15)) enter('ground', 0.35);
        break;
      case 'takeoff': {
        base.want({ takeoff: 1 });
        const go = base.length('takeoff');
        speed = Math.max(0, speed - 5 * dt); velocity.set(Math.sin(heading) * speed, 0, Math.cos(heading) * speed);
        power = ramp(0.1, go, t);
        if (t >= go - 0.05) { velocity.y = 2.6; hold.copy(at).setY(2.1); enter('flight', 0.45); cue('leap', under(at), 1); }
        break;
      }
      case 'climb': {
        base.want({ climb: 1 });
        const { rate, away } = pack.climb!, end = wall.top - pack.climb!.reach, now = Math.floor((base.time('climb') / base.length('climb')) * 2 + 0.4) % 2;
        speed = 0; heading += angleTo(heading, wall.turn) * (1 - Math.exp(-9 * dt));
        at.x = ease(at.x, wall.x + out.x * away, 9, dt); at.z = ease(at.z, wall.z, 9, dt);
        velocity.set(0, rate * ramp(0.05, 0.4, t), 0);
        // Each hook that bites knocks something loose.
        if (now !== hooks) { hooks = now; const edge = pack.trails?.[now ? 0 : 1]; if (edge) cue('strike', spot(edge.to, bone(edge.bone), here), 1); }
        if (at.y >= end) { velocity.set(0, 0, 0); at.y = end; enter('mantle', 0.16, 'mantle'); }
        break;
      }
      case 'mantle': {
        base.want({ mantle: 1 });
        const { away, reach: high, over } = pack.climb!, k = t / base.length('mantle'), on = away - over * ramp(0.42, 0.94, k);
        velocity.set(0, 0, 0); at.set(wall.x + out.x * on, wall.top - high + high * ramp(0.04, 0.66, k), wall.z + out.z * on);
        if (k >= 1) { aloft = true; floor = at.y; enter('ground', 0.3); }
        break;
      }
      case 'flight': {
        fly(dt);
        const fast = ramp(1.6, 5.2, speed);
        base.want({ hover: 1 - fast, fly: fast });
        power = mix(0.62 + clamp(velocity.y * 0.12, -0.2, 0.25), 1, fast);
        if (!landing && !route && t > 1.6 && !toured) { toured = true; route = { kind: 'circuit', at: nearest() }; }
        if (rolling > 0) { rolling = Math.max(0, rolling - dt / 0.95); if (!rolling) cue('trail-end', at, 1); }
        if (landing && !route && at.y - floor < 0.05) { cue('land', under(at), 0.9); rolling = 0; velocity.set(0, 0, 0); landing = false; airborne = 0; enter('touchdown', 0.12, 'touchdown'); }
        break;
      }
      case 'touchdown':
        base.want({ touchdown: 1 });
        speed = 0; velocity.set(0, 0, 0);
        power = ramp(0.35, 0, t) * 0.6;
        if (t > base.length('touchdown') - 0.15) enter('ground', 0.35);
        break;
      case 'body': {
        base.want({ [body!.clip]: 1 });
        speed = 0; velocity.set(0, 0, 0);
        cues(body!, before, t);
        if (t > base.length(body!.clip) - 0.2) enter('ground', 0.4);
        break;
      }
    }
    turning = mode === 'ground' || mode === 'flight' ? turning : ease(turning, 0, 8, dt);
    jets = ease(jets, power, power > jets ? 9 : 5, dt);
  };
  let toured = false;
  const nearest = () => {
    let best = 0, far = Infinity;
    for (let i = 0; i < 40; i++) { const gap = place.circuit.getPointAt(i / 100, c).distanceTo(at); if (gap < far) { far = gap; best = i / 100; } }
    return best;
  };
  const startBody = (move: Move) => { body = move; route = undefined; enter('body', 0.28, move.clip); };

  const settle = (dt: number) => {
    const up = mode === 'air' || mode === 'flight', hang = hanging();
    at.addScaledVector(velocity, dt);
    // The body stands on the lower of its two feet; each leg then finds its own ground.
    // The heel and the ball of a foot can stand on different heights, such as at the side of a ramp. The higher one carries it.
    const beneath = legs.map((leg) => Math.max(level(leg.at.x, leg.at.z), level(leg.tip.x, leg.tip.z)));
    const low = Math.min(...beneath, level(at.x, at.z) + 0.02);
    floor = hang ? at.y : ease(floor, up ? level(at.x, at.z) : low, 12, dt);
    airborne = ease(airborne, up ? 1 : 0, 9, dt);
    if (!up && !hang) at.y = ease(at.y, floor, 24, dt);
    object.rotation.y = heading;
    const lean = up ? clamp(-turning * speed * 0.085, -0.75, 0.75) : clamp(-turning * speed * 0.035, -0.16, 0.16);
    roll = ease(roll, lean, 5, dt);
    const pivot = pack.height * 0.53 * airborne;
    tilt.rotation.z = roll + ramp(1, 0, rolling) * (rolling > 0 ? Math.PI * 2 : 0); tilt.position.y = pivot; rig.scene.position.y = -pivot;
    return beneath;
  };

  const look = (dt: number, eye: Vector3) => {
    const aiming = upper?.move.aim, goal = aiming ? place.mark : eye;
    a.setFromMatrixPosition(bone('head').matrixWorld); b.subVectors(goal, a);
    const fly = mode === 'flight' ? ramp(1.6, 5, speed) : 0;
    let yaw = angleTo(heading, Math.atan2(b.x, b.z)), pitch = Math.atan2(b.y, Math.hypot(b.x, b.z));
    // It glances at whoever is watching, but looks where it is going once it moves.
    const wide = Math.abs(yaw) > 1.75 && !aiming, wants = mode === 'body' || mode === 'touchdown' || mode === 'land' || mode === 'jump' || hanging() || flipping ? 0 : aiming ? 0.7 : wide ? 0 : 0.75 * (1 - 0.8 * clamp(speed / 1.4)) * (1 - fly);
    gaze = ease(gaze, wants, 3, dt);
    yaw = clamp(yaw, -1.05, 1.05); pitch = clamp(pitch, -0.45, 0.4);
    gazeYaw = ease(gazeYaw, wide ? 0 : yaw, 4.5, dt); gazePitch = ease(gazePitch, pitch, 4.5, dt);
    c.set(Math.cos(heading), 0, -Math.sin(heading));
    for (const [name, part] of [['upper', 0.16], ['neck', 0.3], ['head', 0.54]] as const) {
      turnWorld(bone(name), q.setFromAxisAngle(UP, gazeYaw * gaze * part));
      turnWorld(bone(name), q.setFromAxisAngle(c, -gazePitch * gaze * part));
    }
  };

  const update = (dt: number, eye: Vector3) => {
    clock += dt;
    if (dt > 0) advance(dt);
    const beneath = settle(dt), off = mode === 'air' || mode === 'flight' || hanging();

    // Clips first, on the pose they left last time.
    for (const one of clean) { one.node.quaternion.copy(one.turn); one.node.position.copy(one.at); }
    base.update(dt, mode === 'jump' && speed > 1 ? 1.25 : 1);
    for (const one of clean) { one.turn.copy(one.node.quaternion); one.at.copy(one.node.position); }

    if (upper) {
      const { move } = upper, end = over.length(move.clip), last = upper.t;
      upper.t += dt;
      cues(move, last, upper.t);
      upper.weight = ramp(0, 0.28, upper.t) * ramp(end, end - 0.5, upper.t);
      over.want({ [move.clip]: 1 });
      over.update(dt);
      real.forEach((node, i) => { const w = share(nameOf.get(node) ?? '', move.arms); if (w) node.quaternion.slerp(copies[i].quaternion, w * upper!.weight); });
      if (upper.t >= end) upper = undefined;
    }
    object.updateMatrixWorld(true);

    look(dt, eye);
    if (upper?.move.aim) {
      const hold = ramp(0.3, 0.62, upper.t) * ramp(2.75, 2.2, upper.t);
      if (hold > 0.001) pointAt(bone('arm.R'), a.clone().setFromMatrixPosition(bone('hand.R').matrixWorld), place.mark, 0.95, hold);
    }
    legs.forEach((leg, i) => {
      leg.at.setFromMatrixPosition(leg.foot.matrixWorld); leg.tip.setFromMatrixPosition(leg.toe.matrixWorld);
      const want = off ? 0 : clamp(beneath[i] - at.y, -0.2, 0.3);
      leg.lift = ease(leg.lift, want, 20, dt);
      // Halfway through a blend a foot can dip below the floor. It is lifted by exactly that much.
      const sunk = hanging() || mode === 'flight' ? 0 : Math.max(0, beneath[i] + leg.toeRest - 0.004 - b.setFromMatrixPosition(leg.toe.matrixWorld).y - leg.lift, beneath[i] + leg.ankleRest * 0.86 - leg.at.y - leg.lift);
      const up = leg.lift + Math.min(sunk, 0.15);
      if (Math.abs(up) < 0.002) return;
      leg.foot.getWorldQuaternion(q);
      reach(leg.hip, leg.knee, leg.foot, a.clone().copy(leg.at).setY(leg.at.y + up));
      turnWorld(leg.foot, q.multiply(leg.foot.getWorldQuaternion(new Quaternion()).invert()));
    });

    // Speed felt by hanging and springy parts.
    wind.copy(velocity).multiplyScalar(-1.5); wind.x += Math.sin(clock * 0.7) * 0.35; wind.z += 0.5; wind.y += jets * 1.2;
    jolt.subVectors(velocity, was).multiplyScalar(-0.35 / Math.max(dt, 0.001)).clampLength(0, 14); was.copy(velocity);
    jolt.x += Math.sin(clock * 41) * jets * 2.2; jolt.z += Math.cos(clock * 37) * jets * 2.2;
    if (dt > 0) { for (const spring of springs) spring(dt, jolt); for (const cloth of cloths) cloth.update(dt, wind, floor); }

    const effort = clamp(speed / 3 + jets * 0.5);
    breath += dt * mix(1.55, 3.4, effort);
    morph(pack.morphs?.breath, 0.5 + 0.5 * Math.sin(breath));
    const tense = mode === 'body' ? ramp(0.1, 0.9, t) * ramp(1.9, 1.3, t) : mode === 'land' || mode === 'touchdown' ? ramp(0.5, 0.05, t) : upper?.move.aim ? 0.6 * upper.weight : mode === 'flight' ? 0.35 : 0;
    brace = ease(brace, tense, 10, dt);
    morph(pack.morphs?.brace, brace);
    focus.lerp(a.set(at.x, at.y + pack.height * 0.55, at.z), 1 - Math.exp(-(speed > 3 ? 5 : 3.4) * dt));
  };

  const self = {
    object, focus, cloths: cloths.map((cloth) => cloth.mesh), moves: pack.moves,
    get mode() { return mode; },
    get jets() { return jets; },
    get at() { return at; },
    get speed() { return speed; },
    get going() { return route?.kind === 'round' ? (route.run ? 'run' : 'walk') : undefined; },
    get flying() { return flying() && !landing; },
    /** True while it can take a move back, such as standing on top of the wall. */
    get aloft() { return aloft && !leaving; },
    flies,
    get busy() { return bound || hanging() ? pack.moves.find((one) => one.layer === 'climb')?.id : flipping ? pack.moves.find((one) => one.layer === 'leap')?.id : rolling ? pack.moves.find((one) => one.layer === 'roll')?.id : body && mode === 'body' ? body.id : upper?.move.id; },
    get airborne() { return airborne; },
    get foot() { return foot; },
    feet: legs.map((leg) => leg.at),
    /** World position of an emitter, and the way it points. */
    emitter(index: number, out: Vector3, along: Vector3) {
      const jet = pack.jets?.[index];
      if (!jet || !bones.has(jet.bone)) return 0;
      spot(jet.at, bone(jet.bone), out); along.set(...jet.along).transformDirection(bone(jet.bone).matrixWorld);
      return jet.size;
    },
    coil: (out: Vector3) => (pack.coil && bones.has(pack.coil.bone) ? spot(pack.coil.at, bone(pack.coil.bone), out) : out.setFromMatrixPosition(bone('hand.R').matrixWorld)),
    /** The two ends of an edge that can leave a streak, and whether fast flight alone draws it. */
    trail(index: number, from: Vector3, to: Vector3) {
      const edge = pack.trails?.[index];
      if (!edge || !bones.has(edge.bone)) return undefined;
      spot(edge.from, bone(edge.bone), from); spot(edge.to, bone(edge.bone), to);
      return edge.flight ? ramp(3.5, 7, mode === 'flight' ? speed : 0) : 0;
    },
    joint: (name: string, out: Vector3) => out.setFromMatrixPosition(bone(name).matrixWorld),
    place(x: number, z: number, turn: number) { at.set(x, place.ground(x, z), z); heading = turn; focus.set(x, pack.height * 0.55, z); },
    /** Walks or flies to a spot. Far spots are reached at a run. */
    goTo(point: Vector3, run?: boolean) {
      if (aloft || hanging()) { pending = () => self.goTo(point, run); return; }
      bound = false;
      const to = place.open(point.clone()), away = Math.hypot(to.x - at.x, to.z - at.z);
      landing = false;
      route = { kind: 'point', to, run: run ?? away > 5.5 };
      face = queue = undefined;
    },
    /** Walks or runs round and round. Asking again for the same stops it. */
    circle(run: boolean) {
      if (route?.kind === 'round' && route.run === run) { route = undefined; return; }
      if (flying()) return;
      if (aloft || hanging()) { pending = () => self.circle(run); return; }
      bound = false;
      route = { kind: 'round', run }; face = queue = undefined;
    },
    jump() { if (aloft) { leaving = true; return; } if (mode === 'ground' || mode === 'fidget') { bound = false; enter('jump', 0.16, 'jump'); } },
    fly() {
      if (!flies) return;
      if (mode === 'flight') { landing = !landing; if (landing) { route = undefined; hold.copy(place.open(hold.copy(at))); hold.y = at.y; } return; }
      if (mode !== 'ground' && mode !== 'fidget') return;
      route = face = queue = undefined; landing = toured = false; enter('takeoff', 0.25, 'takeoff');
    },
    act(id: string) {
      const move = pack.moves.find((one) => one.id === id);
      if (!move || upper || mode === 'body' || hanging()) return;
      if (move.layer === 'climb') {
        if (aloft) { leaving = true; return; }
        if (!pack.climb || mode === 'jump' || mode === 'air') return;
        queue = face = undefined; bound = true;
        // It stops a step short, so that nothing it carries goes through the wall.
        const short = pack.climb.away + 0.36, to = new Vector3(wall.x + out.x * short, 0, wall.z + out.z * short);
        route = { kind: 'point', to, run: to.distanceTo(at) > 4 };
        return;
      }
      if (move.layer === 'leap') {
        if (aloft) { leaving = true; return; }
        if (mode === 'ground' || mode === 'fidget') { bound = false; flipping = true; enter('jump', 0.16, 'jump'); }
        return;
      }
      if (move.layer === 'roll') {
        if (mode === 'flight' && !rolling && !landing) { rolling = 1; cue('trail', at, 1); } else if (mode === 'ground' || mode === 'fidget') self.fly();
        return;
      }
      bound = false;
      if (move.layer === 'body') {
        if (flying()) { landing = true; route = undefined; hold.copy(at); queue = move; } else { route = undefined; queue = move; }
        return;
      }
      if (move.aim) { face = place.mark; if (route?.kind !== 'circuit') route = undefined; }
      over.begin(0, move.clip);
      upper = { move, t: 0, weight: 0 };
    },
    /** Reacts to a touch. */
    startle() { if ((mode === 'ground' || mode === 'fidget') && !upper && base.has('startle')) { route = undefined; body = { id: 'startle', label: '', clip: 'startle', layer: 'body', cues: [] }; enter('body', 0.09, 'startle'); } },
    update,
    mix: () => base.mix(),
  };
  return self;
}
export type Actor = ReturnType<typeof createActor>;
