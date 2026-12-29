import {
  BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, Matrix4, Mesh, MeshStandardMaterial, Quaternion,
  SRGBColorSpace, Vector3, type Texture, type TextureLoader,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { random } from './math.ts';

/** Where a packed list starts, and how many bytes it takes. */
type Packed = [start: number, bytes: number];
interface Part { name: string; points: number; corners: number; position: Packed; normal: Packed; uv?: Packed; index: Packed }
interface Info { scale: number; flowers: number[]; parts: Part[] }

export interface Dress {
  /** The lower garment, the second cloth, and the shawl or veil. */
  cloth: string; sash: string; shawl: string;
  /** Hair, or for Ganesha the eyes of his mouse. */
  hair?: string;
}

/** What each figure wears. */
export const DRESS: Record<string, Dress> = {
  ganesh: { cloth: '#e2620f', sash: '#c8202a', shawl: '#c01f2c', hair: '#0c0605' },
  ram: { cloth: '#f2a50c', sash: '#c21d22', shawl: '#c81e24', hair: '#120b0a' },
  sita: { cloth: '#c3142f', sash: '#1f7a4a', shawl: '#d3203a', hair: '#120a09' },
  laxman: { cloth: '#d9560f', sash: '#1d5a9c', shawl: '#2263ab', hair: '#140c0a' },
  hanuman: { cloth: '#c41a22', sash: '#f0ab17', shawl: '#f0ab17', hair: '#5a1c0b' },
};

/** Light that only the murtis receive: the lamps held before them. main.ts and the darshan chapters set it. */
export const aarti = { glow: { value: 0 }, tilak: { value: 0 } };

function finish(material: MeshStandardMaterial, kind: 'marble' | 'silk' | 'metal') {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.aartiGlow = aarti.glow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float shade;\nvarying float vShade;\nvarying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade;\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vShade;
        varying vec3 vSpot;
        uniform float aartiGlow;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        ${kind === 'silk' ? `
          // Small gold flowers woven into the silk, and a sheen along the folds.
          vec2 weave = vec2(atan(vSpot.x, vSpot.z + 0.35) * 0.62, vSpot.y) / 0.047;
          weave.x += 0.5 * mod(floor(weave.y), 2.0);
          vec2 butti = fract(weave) - 0.5;
          float turn = atan(butti.y, butti.x), petal = 0.17 + 0.065 * cos(turn * 5.0);
          float gold = smoothstep(petal, petal - 0.05, length(butti)) * smoothstep(0.035, 0.07, length(butti));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.62, 0.2), gold * 0.85);
          metalnessFactor = mix(metalnessFactor, 0.75, gold);
          roughnessFactor = mix(roughnessFactor, 0.36, gold);` : ''}
        float hidden = clamp(vShade, 0.0, 1.0);
        diffuseColor.rgb *= mix(${kind === 'marble' ? 'vec3(0.72, 0.5, 0.42)' : 'vec3(0.38)'}, vec3(1.0), hidden);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= mix(0.35, 1.0, hidden);
        reflectedLight.indirectSpecular *= mix(0.12, 1.0, hidden);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${kind === 'marble' ? `
          // Light enters polished marble a little way and comes back warmer.
          float rim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.5) * (0.05 + rim * 0.12) * (0.3 + aartiGlow) * hidden;` : ''}`);
  };
  material.customProgramCacheKey = () => `murti-${kind}`;
  return material;
}

const metal = (color: string, roughness: number, metalness = 1) => finish(new MeshStandardMaterial({ color, roughness, metalness }), 'metal');
const GOLD = metal('#ffc04d', 0.27);
const FIXED: Record<string, MeshStandardMaterial> = {
  gold: GOLD,
  red: metal('#c00a1c', 0.12, 0.25), green: metal('#0b8a4e', 0.12, 0.25), pearl: metal('#fff3df', 0.22, 0),
  lotus: metal('#f58aa6', 0.55, 0), stem: metal('#4c7a35', 0.6, 0), sweet: metal('#fbf0d8', 0.6, 0), mouse: metal('#8d8078', 0.5, 0),
};
GOLD.envMapIntensity = 1.5;

const flower = new IcosahedronGeometry(1, 1);
const PETALS = [['#ff8a12', '#f7700c', '#ff9d0a'], ['#c3161d', '#d8261f'], ['#fff6e4', '#fdf0d6']].map((set) => set.map((c) => new Color(c)));
const heads = new MeshStandardMaterial({ roughness: 0.8 });
heads.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead = position;');
  // Rings of small petals, dark between them.
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHead;').replace('#include <color_fragment>', `#include <color_fragment>
    vec3 head = normalize(vHead);
    float ring = acos(clamp(head.y, -1.0, 1.0)) * 3.6;
    diffuseColor.rgb *= mix(0.45, 1.2, abs(sin(atan(head.x, head.z) * 6.0 + floor(ring) * 1.9)) * smoothstep(0.0, 0.55, fract(ring)));`);
};
export const flowerMaterial = heads;

/** Opens a file that tools/murtis.mjs wrote: one shape for each material, and where the flowers of its garland go. */
export async function loadShapes(name: string) {
  const response = await fetch(`${import.meta.env.BASE_URL}models/${name}.bin`);
  if (!response.ok) throw new Error(`${name}.bin: ${response.status}`);
  const data = await response.arrayBuffer(), head = new Uint32Array(data, 0, 1)[0];
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, head))) as Info, start = 4 + head;
  await MeshoptDecoder.ready;
  const open = ([from, bytes]: Packed, count: number, size: number, index = false) => {
    const out = new Uint8Array(count * size), source = new Uint8Array(data, start + from, bytes);
    if (index) MeshoptDecoder.decodeIndexBuffer(out, count, size, source);
    else MeshoptDecoder.decodeVertexBuffer(out, count, size, source);
    return out.buffer;
  };
  const shapes = info.parts.map((part) => {
    const geometry = new BufferGeometry(), whole = new Int16Array(open(part.position, part.points, 8)), position = new Float32Array(part.points * 3);
    for (let i = 0; i < part.points; i++) for (let a = 0; a < 3; a++) position[i * 3 + a] = whole[i * 4 + a] * info.scale;
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    const packed = new InterleavedBuffer(new Int8Array(open(part.normal, part.points, 4)), 4);
    geometry.setAttribute('normal', new InterleavedBufferAttribute(packed, 3, 0, true));
    geometry.setAttribute('shade', new InterleavedBufferAttribute(packed, 1, 3, true));
    if (part.uv !== undefined) geometry.setAttribute('uv', new BufferAttribute(new Uint16Array(open(part.uv, part.points, 4)), 2, true));
    geometry.setIndex(new BufferAttribute(new Uint32Array(open(part.index, part.corners, 4, true)), 1));
    geometry.name = part.name;
    return geometry;
  });
  return { shapes, flowers: info.flowers ?? [] };
}

/** Loads one figure carved by tools/murtis.mjs. Its feet, or its seat, are at y = 0 and it looks to +z. `room` is what its gold mirrors. */
export async function loadMurti(name: string, loader: TextureLoader, room?: Texture): Promise<Group> {
  const { shapes, flowers: f } = await loadShapes(name), group = new Group(), dress = DRESS[name];
  const face: Texture = loader.load(`${import.meta.env.BASE_URL}textures/face-${name}.webp`);
  face.colorSpace = SRGBColorSpace;
  face.anisotropy = 8;
  const silk = (color: string) => finish(new MeshStandardMaterial({ color, roughness: 0.55 }), 'silk');
  const own: Record<string, MeshStandardMaterial> = {
    skin: finish(new MeshStandardMaterial({ map: face, roughness: 0.34 }), 'marble'),
    cloth: silk(dress.cloth), sash: silk(dress.sash), shawl: silk(dress.shawl), hair: metal(dress.hair ?? '#120b0a', 0.5, 0),
  };
  for (const geometry of shapes) {
    const material = own[geometry.name] ?? FIXED[geometry.name], mesh = new Mesh(geometry, material);
    if (room) { material.envMap = room; material.envMapIntensity = material === GOLD ? 1.5 : material === own.skin ? 0.75 : 0.9; }
    mesh.name = geometry.name;
    group.add(mesh);
  }
  if (room) { heads.envMap = room; heads.envMapIntensity = 0.9; }
  const r = random(7), mala = new InstancedMesh(flower, heads, f.length / 5), m = new Matrix4(), turn = new Quaternion();
  for (let i = 0; i < f.length / 5; i++) {
    const [x, y, z, size, kind] = f.slice(i * 5, i * 5 + 5), set = PETALS[kind], s = size * (0.92 + r() * 0.2);
    turn.set(r() - 0.5, r() - 0.5, r() - 0.5, r()).normalize();
    mala.setMatrixAt(i, m.compose(new Vector3(x, y, z), turn, new Vector3(s, s * 0.8, s)));
    mala.setColorAt(i, set[Math.floor(r() * set.length)]);
  }
  mala.computeBoundingSphere();
  group.add(mala);
  group.name = name;
  return group;
}
