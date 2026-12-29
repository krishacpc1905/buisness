// Builds a second, deliberately different test character: node tools/dummy.mjs
// Other bone names, a T-pose, joints whose axes run along the limbs, centimetre units and shorter proportions.
// It has no clips of its own, so it only moves if the engine's retargeting works.
import { mkdirSync, writeFileSync } from 'node:fs';
import { Blob } from 'node:buffer';
import { Bone, CapsuleGeometry, Group, Matrix4, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Uint16BufferAttribute, Float32BufferAttribute, Vector3, Color } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

globalThis.FileReader = class { readAsArrayBuffer(blob) { blob.arrayBuffer().then((r) => { this.result = r; this.onloadend(); }); } };
globalThis.Blob ??= Blob;

// name: [parent, x, y, z of the joint in centimetres, limb radius]. The limb runs to the first child.
const J = { Root_Pelvis: [null, 0, 90, 0, 12], Spine_A: ['Root_Pelvis', 0, 100, 0, 11], Spine_B: ['Spine_A', 0, 114, 0, 12.5], Spine_C: ['Spine_B', 0, 128, 0, 12], Neck_: ['Spine_C', 0, 145, 0, 4.6], Head_: ['Neck_', 0, 153, 1, 9.5] };
const F = ['Thumb', 'Point', 'Mid', 'Ring', 'Pinky'];
for (const [s, m] of [['Left', 1], ['Right', -1]]) {
  Object.assign(J, { [`${s}Collar`]: ['Spine_C', 4 * m, 140, 0, 4], [`${s}UpArm`]: [`${s}Collar`, 17 * m, 140, 0, 4.8], [`${s}LowArm`]: [`${s}UpArm`, 43 * m, 140, 0, 3.9], [`${s}Palm`]: [`${s}LowArm`, 66 * m, 140, 0, 3.3],
    [`${s}UpLeg`]: ['Root_Pelvis', 9 * m, 86, 0, 7.4], [`${s}LowLeg`]: [`${s}UpLeg`, 9.5 * m, 47, 1, 5.4], [`${s}Ankle`]: [`${s}LowLeg`, 10 * m, 8, -2, 4], [`${s}Ball`]: [`${s}Ankle`, 10 * m, 3.4, 10, 3.4] });
  F.forEach((f, i) => { for (let k = 0; k < 3; k++) J[`${s}${f}${k}`] = [k ? `${s}${f}${k - 1}` : `${s}Palm`, (i ? 74.5 + k * 3 : 69 + k * 2.6) * m, 140 - (i ? 0 : 0.6), i ? 3.2 - i * 1.5 + 1.2 : 3.4 + k * 1.6, 0.95]; });
}
const names = Object.keys(J), at = (n) => new Vector3(...J[n].slice(1, 4)), kids = (n) => names.filter((k) => J[k][0] === n);
const end = (n) => { const c = kids(n); if (c.length) return at(n.endsWith('Palm') ? n.replace('Palm', 'Mid0') : c[0]); const p = at(n), d = p.clone().sub(at(J[n][0])).normalize(); return p.addScaledVector(n === 'Head_' ? new Vector3(0, 1, 0) : d, n === 'Head_' ? 11 : n.endsWith('Ball') ? 7 : 2.4); };
// Every joint's own Y axis points along its limb.
const world = Object.fromEntries(names.map((n) => [n, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), end(n).sub(at(n)).normalize())]));
const bones = Object.fromEntries(names.map((n) => { const b = new Bone(); b.name = n; return [n, b]; }));
for (const n of names) {
  const p = J[n][0], back = p ? world[p].clone().invert() : new Quaternion();
  bones[n].quaternion.copy(back).multiply(world[n]); bones[n].position.copy(p ? at(n).sub(at(p)).applyQuaternion(back) : at(n));
  if (p) bones[p].add(bones[n]);
}
const parts = names.map((n, i) => {
  const a = at(n), b = end(n), long = a.distanceTo(b), r = J[n][4], g = n === 'Head_' ? new SphereGeometry(r, 24, 16).translate(0, 8, 0) : new CapsuleGeometry(r, Math.max(0.1, long - r * 0.7), 4, 14).translate(0, long / 2, 0);
  if (/Spine|Pelvis/.test(n)) g.scale(1.25, 1, 0.8);
  g.applyMatrix4(new Matrix4().compose(a, world[n], new Vector3(1, 1, 1))); g.deleteAttribute('uv');
  const c = g.attributes.position.count, skin = new Uint16Array(c * 4), weight = new Float32Array(c * 4), tint = new Float32Array(c * 3), color = new Color(/Up|Head|Spine_B/.test(n) ? '#d9a514' : '#2b2d2f');
  for (let v = 0; v < c; v++) { skin[v * 4] = i; weight[v * 4] = 1; color.toArray(tint, v * 3); }
  g.setAttribute('skinIndex', new Uint16BufferAttribute(skin, 4)); g.setAttribute('skinWeight', new Float32BufferAttribute(weight, 4)); g.setAttribute('color', new Float32BufferAttribute(tint, 3));
  return g;
});
const armature = new Group(); armature.name = 'Armature'; armature.scale.setScalar(0.01);
const mesh = new SkinnedMesh(mergeGeometries(parts), new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); mesh.name = 'Body';
armature.add(bones.Root_Pelvis, mesh); armature.updateMatrixWorld(true); mesh.bind(new Skeleton(names.map((n) => bones[n])));
const glb = await new GLTFExporter().parseAsync(armature, { binary: true });
mkdirSync('public/cast/test-dummy', { recursive: true }); writeFileSync('public/cast/test-dummy/dummy.glb', Buffer.from(glb));

const roles = { hips: 'Root_Pelvis', spine: 'Spine_A', chest: 'Spine_B', upper: 'Spine_C', neck: 'Neck_', head: 'Head_' };
for (const [s, side] of [['L', 'Left'], ['R', 'Right']]) {
  Object.assign(roles, { [`clavicle.${s}`]: `${side}Collar`, [`arm.${s}`]: `${side}UpArm`, [`fore.${s}`]: `${side}LowArm`, [`hand.${s}`]: `${side}Palm`, [`thigh.${s}`]: `${side}UpLeg`, [`shin.${s}`]: `${side}LowLeg`, [`foot.${s}`]: `${side}Ankle`, [`toe.${s}`]: `${side}Ball` });
  ['thumb', 'index', 'middle', 'ring', 'little'].forEach((f, i) => { for (let k = 0; k < 3; k++) roles[`${f}${k + 1}.${s}`] = `${side}${F[i]}${k}`; });
}
writeFileSync('public/cast/test-dummy/pack.json', JSON.stringify({
  name: 'Test dummy', temporary: true, rights: 'Own work for P6. Free to use and share.', model: { full: 'dummy.glb' }, motion: '../test-suit/motion.glb', retarget: true, bones: roles, height: 1.72, speeds: { walk: 1.22, run: 3.03 },
  moves: [{ id: 'arc', label: 'Discharge', clip: 'arc', layer: 'upper', aim: true, cues: [{ at: 0.66, do: 'arc' }, { at: 2.1, do: 'arc-end' }] }, { id: 'pulse', label: 'Ground pulse', clip: 'pulse', layer: 'body', cues: [{ at: 0.1, do: 'charge' }, { at: 1.06, do: 'pulse' }] }, { id: 'salute', label: 'Wave', clip: 'salute', layer: 'upper', arms: 'L', cues: [] }],
  glow: '#ffd27a', jets: [{ bone: 'foot.L', at: [0, 0, 0], along: [0, -1, 0], size: 0.05 }, { bone: 'foot.R', at: [0, 0, 0], along: [0, -1, 0], size: 0.05 }], coil: { bone: 'hand.R', at: [0, 0, 0] },
}, null, 2));
console.log(`dummy.glb ${(glb.byteLength / 1e6).toFixed(2)} MB, ${names.length} bones`);
