// Builds character packs: npm run model [-- names] (--clips keeps the last geometry and only remakes the motion, --draft bakes faster, --full skips the phone model)
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { createClips, FPS } from './clips.mjs';
import { STYLES } from './styles.mjs';

const BLENDER = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const CAST = { 'test-suit': { source: 'suit', model: 'suit' }, toll: { source: 'toll', model: 'body' }, fulmar: { source: 'fulmar', model: 'body' }, belay: { source: 'belay', model: 'body' } };
const flags = process.argv.slice(2), wanted = flags.filter((a) => CAST[a]), names = wanted.length ? wanted : Object.keys(CAST), light = !flags.includes('--full');
const SIZES = light ? ['', '-light'] : [''];
if (!flags.includes('--clips')) await Promise.all(names.flatMap((id) => SIZES.map(async (size) => {
  const { stdout } = await promisify(execFile)(BLENDER, ['-b', '--factory-startup', '-P', `tools/${CAST[id].source}.py`, '--', `art/build/${id}${size}`, ...(size ? ['--light'] : []), ...(flags.includes('--draft') ? ['--draft'] : [])], { maxBuffer: 1e8 });
  console.log(id + size, stdout.split('\n').filter((line) => /triangles|Error|line \d/.test(line)).join('\n'));
})));
for (const id of names) {
  const OUT = `public/cast/${id}`, { model } = CAST[id];
  mkdirSync(OUT, { recursive: true });
  for (const size of SIZES) if (existsSync(`art/build/${id}${size}/suit.json`)) write(OUT, `${model}${size}.glb`, `${id}${size}`, true);
  write(OUT, 'motion.glb', id, false);
}

/** Writes one file: the skeleton with either the body or the motion. */
function write(OUT, file, build, withBody) {
const info = JSON.parse(readFileSync(`art/build/${build}/suit.json`, 'utf8'));
const raw = readFileSync(`art/build/${build}/suit.bin`), bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const read = (name, Type) => new Type(bytes, info.blobs[name][0], info.blobs[name][1] / Type.BYTES_PER_ELEMENT);
const src = { position: read('position', Float32Array), normal: read('normal', Float32Array), color: read('color', Float32Array), mask: read('mask', Float32Array), uv: read('uv', Float32Array),
  joints: read('joints', Uint16Array), weights: read('weights', Float32Array), breath: read('breath', Float32Array), brace: read('brace', Float32Array), index: read('index', Uint32Array) };

const gltf = { asset: { version: '2.0', generator: 'P6 tools/model.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [], ...(withBody && { meshes: [{ name: 'body', primitives: [], extras: { targetNames: ['breath', 'brace'] } }], skins: [], materials: [] }), accessors: [], bufferViews: [], ...(!withBody && { animations: [] }), buffers: [], extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'] };
const chunks = []; let size = 0;
const TYPES = new Map([[Int8Array, 5120], [Uint8Array, 5121], [Int16Array, 5122], [Uint16Array, 5123], [Uint32Array, 5125], [Float32Array, 5126]]);
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
/** `stride` keeps small vectors on four-byte steps, as the format asks. */
const store = (data, type, { normalized = false, target, stride, bounds = false } = {}) => {
  const buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - (buffer.length % 4)) % 4;
  gltf.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: buffer.length, ...(stride && { byteStride: stride }), ...(target && { target }) });
  chunks.push(buffer, Buffer.alloc(pad)); size += buffer.length + pad;
  const wide = stride ? stride / data.BYTES_PER_ELEMENT : WIDTH[type], accessor = { bufferView: gltf.bufferViews.length - 1, componentType: TYPES.get(data.constructor), count: data.length / wide, type, ...(normalized && { normalized }) };
  if (bounds) {
    const n = WIDTH[type], min = Array(n).fill(Infinity), max = Array(n).fill(-Infinity);
    for (let i = 0; i < data.length; i += wide) for (let k = 0; k < n; k++) { min[k] = Math.min(min[k], data[i + k]); max[k] = Math.max(max[k], data[i + k]); }
    Object.assign(accessor, { min, max });
  }
  return gltf.accessors.push(accessor) - 1;
};

const names = info.bones.map((b) => b.name), ids = Object.fromEntries(names.map((n, i) => [n, i]));
info.bones.forEach((b, i) => {
  const up = b.parent ? info.bones[ids[b.parent]].at : [0, 0, 0];
  gltf.nodes.push({ name: b.name, translation: b.at.map((v, k) => +(v - up[k]).toFixed(5)) });
  if (b.parent) (gltf.nodes[ids[b.parent]].children ??= []).push(i);
});
if (withBody) {
const inverse = new Float32Array(names.length * 16);
info.bones.forEach((b, i) => inverse.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16));
gltf.skins.push({ joints: names.map((_, i) => i), skeleton: 0, inverseBindMatrices: store(inverse, 'MAT4') });
gltf.nodes.push({ name: 'body', mesh: 0, skin: 0 });
gltf.scenes[0].nodes.push(names.length);

const MATERIALS = [['suit', 0, 0.82], ['ceramic', 0, 0.42], ['metal', 1, 0.38], ['visor', 0.1, 0.06], ['glow', 0, 0.5], ['decal', 0, 0.5]];
for (const [name, metallicFactor, roughnessFactor] of MATERIALS) gltf.materials.push({ name, pbrMetallicRoughness: { metallicFactor, roughnessFactor }, ...(name === 'decal' && { alphaMode: 'BLEND' }) });
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
for (const [material, start, count] of info.groups) {
  // Each material gets only the corners it uses.
  const used = new Map(), index = new Uint32Array(count);
  for (let i = 0; i < count; i++) { const v = src.index[start + i]; if (!used.has(v)) used.set(v, used.size); index[i] = used.get(v); }
  const from = [...used.keys()], n = from.length;
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mask = new Uint8Array(n * 4), uv = new Uint16Array(n * 2), joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4), breath = new Int16Array(n * 4), brace = new Int16Array(n * 4);
  let moves = false;
  from.forEach((v, i) => {
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = src.position[v * 3 + k]; nor[i * 4 + k] = Math.round(src.normal[v * 3 + k] * 127);
      col[i * 4 + k] = byte(Math.sqrt(src.color[v * 3 + k])); // square root keeps dark colours apart in eight bits
      breath[i * 4 + k] = Math.round(src.breath[v * 3 + k] * 32767); brace[i * 4 + k] = Math.round(src.brace[v * 3 + k] * 32767);
      if (breath[i * 4 + k] || brace[i * 4 + k]) moves = true;
    }
    col[i * 4 + 3] = 255; uv.set([src.uv[v * 2] * 65535, src.uv[v * 2 + 1] * 65535], i * 2);
    for (let k = 0; k < 4; k++) { mask[i * 4 + k] = byte(src.mask[v * 4 + k]); joints[i * 4 + k] = src.joints[v * 4 + k]; weights[i * 4 + k] = byte(src.weights[v * 4 + k]); }
    weights[i * 4] += 255 - weights[i * 4] - weights[i * 4 + 1] - weights[i * 4 + 2] - weights[i * 4 + 3];
  });
  const t = 34962;
  gltf.meshes[0].primitives.push({
    material, indices: store(n < 65536 ? Uint16Array.from(index) : index, 'SCALAR', { target: 34963 }),
    attributes: { POSITION: store(pos, 'VEC3', { target: t, bounds: true }), NORMAL: store(nor, 'VEC3', { target: t, normalized: true, stride: 4 }), _TINT: store(col, 'VEC4', { target: t, normalized: true }), _MASK: store(mask, 'VEC4', { target: t, normalized: true }),
      ...(material === 5 && { TEXCOORD_0: store(uv, 'VEC2', { target: t, normalized: true }) }), JOINTS_0: store(joints, 'VEC4', { target: t }), WEIGHTS_0: store(weights, 'VEC4', { target: t, normalized: true }) },
    ...(moves && { targets: [breath, brace].map((m) => ({ POSITION: store(m, 'VEC3', { target: t, normalized: true, stride: 8, bounds: true }) })) }),
  });
}

} else {
const { clips } = createClips(info.bones, STYLES[build], info.extras);
const times = new Map(), speeds = {};
for (const [name, clip] of Object.entries(clips)) {
  if (clip.speed) speeds[name] = +clip.speed.toFixed(3);
  const n = clip.poses.length, key = `${n}`;
  if (!times.has(key)) times.set(key, store(Float32Array.from({ length: n }, (_, i) => i / FPS), 'SCALAR', { bounds: true }));
  // The clock runs in whole samples, so a clip's true length is samples / FPS.
  const animation = { name, channels: [], samplers: [] };
  const track = (node, path, output) => { animation.samplers.push({ input: times.get(key), output, interpolation: 'LINEAR' }); animation.channels.push({ sampler: animation.samplers.length - 1, target: { node, path } }); };
  for (const bone of names) {
    const out = new Int16Array(n * 4); let last, still = true;
    clip.poses.forEach((pose, i) => {
      const q = pose[bone]; let v = q ? [q.x, q.y, q.z, q.w] : [0, 0, 0, 1];
      if (last && v.reduce((s, c, k) => s + c * last[k], 0) < 0) v = v.map((c) => -c);
      last = v; v.forEach((c, k) => { out[i * 4 + k] = Math.round(c * 32767); });
      for (let k = 0; k < 4; k++) if (out[i * 4 + k] !== out[k]) still = false;
    });
    // A joint that never moves in this clip needs one pose, not a whole track.
    if (still) { const two = new Int16Array(n * 4); for (let i = 0; i < n; i++) two.set(out.subarray(0, 4), i * 4); if (out[0] === 0 && out[1] === 0 && out[2] === 0) continue; }
    track(ids[bone], 'rotation', store(out, 'VEC4', { normalized: true }));
  }
  const move = new Float32Array(n * 3), rest = info.bones[0].at;
  clip.poses.forEach((pose, i) => move.set([rest[0] + pose.move.x, rest[1] + pose.move.y, rest[2] + pose.move.z], i * 3));
  track(0, 'translation', store(move, 'VEC3'));
  gltf.animations.push(animation);
}

console.log(`${build}: ${Object.keys(clips).length} clips, speeds ${JSON.stringify(speeds)}`);
// The ground speed of each gait goes straight into the pack, so feet and floor always agree.
const climb = Object.values(clips).find((c) => c.climb)?.climb, pack = `${OUT}/pack.json`, line = (o) => JSON.stringify(o, null, 1).replace(/\n\s*/g, ' ');
if (existsSync(pack)) { let text = readFileSync(pack, 'utf8').replace(/"speeds": \{[^}]*\}/, `"speeds": ${line(speeds)}`); if (climb) text = text.replace(/"climb": \{[^}]*\}/, `"climb": ${line(climb)}`); writeFileSync(pack, text); }
}

gltf.buffers.push({ byteLength: size });
const json = Buffer.from(JSON.stringify(gltf)), jsonPad = Buffer.alloc((4 - (json.length % 4)) % 4, 0x20), head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
h1.writeUInt32LE(json.length + jsonPad.length, 0); h1.write('JSON', 4); h2.writeUInt32LE(size, 0); h2.write('BIN\0', 4);
head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + jsonPad.length + 8 + size, 8);
const out = Buffer.concat([head, h1, json, jsonPad, h2, ...chunks]);
writeFileSync(`${OUT}/${file}`, out);
console.log(`${file} ${(out.length / 1e6).toFixed(2)} MB${withBody ? `, ${info.triangles} triangles` : ''}`);
}
