import { AnimationMixer, PropertyBinding, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack, AnimationClip, type Object3D, type SkinnedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Pack } from './pack.ts';

export interface Rig {
  scene: Object3D;
  /** Joints by the engine's own names, such as `arm.L`. */
  bones: Map<string, Object3D>;
  meshes: SkinnedMesh[];
  clips: Map<string, AnimationClip>;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const clean = (name: string) => PropertyBinding.sanitizeNodeName(name);

/** Joint names every pack may map: trunk, limbs and three joints for each finger. */
const TRUNK = ['hips', 'spine', 'chest', 'upper', 'neck', 'head'];
const LIMBS = ['clavicle', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe'];
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'];
const JOINTS = [...TRUNK, ...['L', 'R'].flatMap((s) => [...LIMBS.map((n) => `${n}.${s}`), ...FINGERS.flatMap((f) => [1, 2, 3].map((k) => `${f}${k}.${s}`))])];

function findBones(scene: Object3D, names: Record<string, string> = {}) {
  const found = new Map<string, Object3D>();
  const engineName = new Map(JOINTS.map((joint) => [clean(names[joint] ?? joint), joint]));
  scene.traverse((node) => {
    const joint = engineName.get(node.name);
    if (joint) found.set(joint, node);
    // Parts only this character has, such as an antenna, keep the name from the file.
    else if (node.type === 'Bone') found.set(node.userData.name ?? node.name, node);
  });
  return found;
}

export async function loadRig(pack: Pack, base: string, light: boolean): Promise<Rig> {
  const [model, motion] = await Promise.all([loader.loadAsync(base + (light ? (pack.model.light ?? pack.model.full) : pack.model.full)), loader.loadAsync(pack.motion.startsWith('/') ? pack.motion : base + pack.motion)]);
  const bones = findBones(model.scene, pack.bones);
  const missing = [...TRUNK, 'thigh.L', 'shin.L', 'foot.L', 'thigh.R', 'shin.R', 'foot.R', 'arm.L', 'fore.L', 'hand.L', 'arm.R', 'fore.R', 'hand.R'].filter((joint) => !bones.has(joint));
  if (missing.length) throw new Error(`${pack.name} has no joint for: ${missing.join(', ')}`);

  const meshes: SkinnedMesh[] = [];
  model.scene.traverse((node) => { if ((node as SkinnedMesh).isSkinnedMesh) meshes.push(node as SkinnedMesh); });
  model.scene.updateMatrixWorld(true);
  const made = pack.retarget ? retarget(motion.animations, motion.scene, findBones(motion.scene), bones) : motion.animations;
  const clips = new Map(made.map((clip) => [clip.name, clip]));
  for (const [ours, theirs] of Object.entries(pack.clips ?? {})) { const clip = clips.get(theirs); if (clip) clips.set(ours, clip); }
  return { scene: model.scene, bones, meshes, clips };
}

/** The joint each limb points at. Only these are lined up; trunk and feet keep their own rest angle. */
const TOWARD: Record<string, string> = { arm: 'fore', fore: 'hand', hand: 'middle1', thigh: 'shin', shin: 'foot' };
for (const f of FINGERS) { TOWARD[`${f}1`] = `${f}2`; TOWARD[`${f}2`] = `${f}3`; }

/**
 * Rewrites clips made for one skeleton so they drive another with different names, proportions, joint axes and rest pose.
 * It copies how far each joint has turned from rest in the world, after lining up the two rest poses.
 */
function retarget(clips: AnimationClip[], sourceRoot: Object3D, source: Map<string, Object3D>, target: Map<string, Object3D>) {
  sourceRoot.updateMatrixWorld(true);
  const turn = (node: Object3D) => node.getWorldQuaternion(new Quaternion());
  const spot = (node: Object3D) => node.getWorldPosition(new Vector3());
  const joints = [...target].filter(([name]) => source.has(name)).map(([name, node]) => {
    const [part, side] = name.split('.');
    const next = TOWARD[part] && (side ? `${TOWARD[part]}.${side}` : TOWARD[part]);
    const [from, to] = [target.get(next), source.get(next)];
    const align = new Quaternion();
    if (from && to) align.setFromUnitVectors(spot(from).sub(spot(node)).normalize(), spot(to).sub(spot(source.get(name)!)).normalize());
    return { name, node, like: source.get(name)!, undo: turn(source.get(name)!).invert(), rest: align.multiply(turn(node)) };
  });
  // The last joint of a finger has nothing to point at, so it follows the joint before it.
  for (const joint of joints) if (/3\./.test(joint.name)) {
    const before = joints.find((j) => j.name === joint.name.replace('3.', '2.'));
    if (before) joint.rest.copy(before.rest).multiply(turn(before.node).invert()).multiply(turn(joint.node));
  }
  const byNode = new Map(joints.map((j) => [j.node, j]));
  const all: Object3D[] = [];
  const top = target.get('hips')!;
  top.traverse((node) => all.push(node));
  const hipsLike = source.get('hips')!, [hipsHere, hipsThere] = [spot(top), spot(hipsLike)], size = hipsHere.y / hipsThere.y;
  const parentTurn = turn(top.parent!), parentBack = top.parent!.matrixWorld.clone().invert();
  const mixer = new AnimationMixer(sourceRoot);

  return clips.map((clip) => {
    const times = clip.tracks.reduce((a, t) => (t.times.length > a.length ? t.times : a), clip.tracks[0].times);
    const turns = new Map(joints.map((j) => [j, new Float32Array(times.length * 4)])), moves = new Float32Array(times.length * 3);
    const action = mixer.clipAction(clip).play();
    const world = new Map<Object3D, Quaternion>();
    times.forEach((time, i) => {
      action.time = time;
      mixer.update(0);
      sourceRoot.updateMatrixWorld(true);
      for (const node of all) {
        const up = node === top ? parentTurn : world.get(node.parent!)!, joint = byNode.get(node);
        const now = joint ? turn(joint.like).multiply(joint.undo).multiply(joint.rest) : up.clone().multiply(node.quaternion);
        world.set(node, now);
        if (joint) up.clone().invert().multiply(now).toArray(turns.get(joint)!, i * 4);
      }
      spot(hipsLike).sub(hipsThere).multiplyScalar(size).add(hipsHere).applyMatrix4(parentBack).toArray(moves, i * 3);
    });
    mixer.stopAllAction();
    const tracks = [...turns].map(([joint, values]) => new QuaternionKeyframeTrack(`${joint.node.name}.quaternion`, times as unknown as number[], values as unknown as number[]));
    return new AnimationClip(clip.name, clip.duration, [...tracks, new VectorKeyframeTrack(`${top.name}.position`, times as unknown as number[], moves as unknown as number[])]);
  });
}
