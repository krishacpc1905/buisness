import {
  BackSide, BoxGeometry, Color, DataTexture, DoubleSide, FrontSide, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PMREMGenerator, RedFormat, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, Vector4,
  type Texture, type TextureLoader, type WebGLRenderer,
} from 'three';

/** What the hour does to every surface at once. main.ts sets these each frame. */
export const air = {
  time: { value: 0 },
  /** Lamplight on the walls after sunset. */
  flood: { value: 0 },
  /** How low the first sunlight has come down the mandir, as a height in metres. */
  dawn: { value: -50 },
  wind: { value: 1 },
  /** Lamplight inside: where each group of lamps is, and how bright it burns. */
  lamps: { value: Array.from({ length: 5 }, () => new Vector4(0, 0, 0, 0)) },
};

export const NOISE = /* glsl */ `
  float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float sNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y);
  }`;

/** How stone has aged, 24 by 24 metres that repeat: large patches with smaller ones in them. One look-up is cheaper than working it out at every point. */
const age = (() => {
  const N = 128, data = new Uint8Array(N * N), dots = (cells: number, seed: number) => { let n = seed; const list = Array.from({ length: cells * cells }, () => (n = (n * 16807) % 2147483647) / 2147483647); return (x: number, y: number) => {
    const u = (x / N) * cells, v = (y / N) * cells, i = Math.floor(u), j = Math.floor(v), soft = (t: number) => t * t * (3 - 2 * t), a = soft(u - i), b = soft(v - j), at = (p: number, q: number) => list[(q % cells) * cells + (p % cells)];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }; }, broad = dots(4, 71), fine = dots(19, 1234);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) data[y * N + x] = (broad(x, y) * 0.6 + fine(x, y) * 0.4) * 255;
  const texture = new DataTexture(data, N, N, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return { value: texture };
})();

export interface Stone {
  map?: Texture;
  relief?: Texture;
  /** Metres that one tile covers. Leave it out when the shape brings its own coordinates. */
  metres?: number;
  color?: string;
  roughness?: number;
  metalness?: number;
  depth?: number;
  /** Lit by lamps instead of the sky. */
  indoor?: Texture;
  /** How much of the room it mirrors. */
  shine?: number;
  double?: boolean;
  /** How strongly the lamps outside colour it at night. */
  flood?: number;
  /** The shape carries its own shading in an attribute called `shade`. */
  shaded?: boolean;
}

/** Every solid thing is made of this: a rough surface that ages unevenly, catches the sun by day and lamplight by night. */
export function stone(o: Stone) {
  // Bare sandstone does not shine, and most of the screen is sandstone: without the arithmetic of gloss it is drawn in half the time.
  const matte = !o.metalness && (o.roughness ?? 1) === 1 && (!o.indoor || (o.shine ?? 0.35) < 0.2), side = o.double ? DoubleSide : FrontSide, color = o.color ?? '#ffffff';
  const material = matte ? new MeshLambertMaterial({ color, side }) : new MeshStandardMaterial({ color, side, roughness: o.roughness ?? 1, metalness: o.metalness ?? 0 });
  const tile = (texture: Texture) => { if (!o.metres) return texture; const own = texture.clone(); own.repeat.setScalar(1 / o.metres); return own; };
  if (o.map) material.map = tile(o.map);
  if (o.relief) { material.normalMap = tile(o.relief); material.normalScale.setScalar(o.depth ?? 1); }
  if (o.indoor && !matte) { material.envMap = o.indoor; material.envMapIntensity = o.shine ?? 0.35; }
  material.defines = { ...material.defines, ...(o.relief && { USE_PACKED_NORMALMAP: '' }), ...(o.indoor && { INDOOR: '' }), ...(o.shaded && { SHADED: '' }) };
  const own = { floodShare: { value: o.flood ?? 1 } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, { airTime: air.time, flood: air.flood, dawn: air.dawn, lamps: air.lamps, age });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace;
        varying float vUp, vShade;
        #ifdef SHADED
          attribute float shade;
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 place = vec4(transformed, 1.0);
        vec3 facing = objectNormal;
        #ifdef USE_INSTANCING
          place = instanceMatrix * place;
          facing = mat3(instanceMatrix) * facing;
        #endif
        vPlace = (modelMatrix * place).xyz;
        vUp = normalize(mat3(modelMatrix) * facing).y;
        vShade = 1.0;
        #ifdef SHADED
          vShade = shade;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace;
        varying float vUp, vShade;
        uniform float airTime, flood, floodShare, dawn;
        uniform vec4 lamps[5];
        uniform sampler2D age;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #ifdef USE_NORMALMAP_TANGENTSPACE
          roughnessFactor *= texture2D(normalMap, vNormalMapUv).b;
        #endif
        #include <specularmap_fragment>`)
      .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
        vec2 spread = vec2(vPlace.x + vPlace.z * 0.73, vPlace.y * 1.15 + vPlace.z * 0.31 - vPlace.x * 0.2);
        float broad = texture2D(age, spread * 0.042).r;
        diffuseColor.rgb *= mix(0.86, 1.12, broad) * mix(0.42, 1.0, vShade);`)
      // Bare stone inside gets what little the hall itself throws back. The lamps are added below.
      .replace('#include <lights_fragment_maps>', matte && o.indoor ? 'irradiance += vec3(0.1, 0.055, 0.026);' : '#include <lights_fragment_maps>')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #ifndef INDOOR
          // At sunrise the light touches the kalash first and then comes down the walls.
          float risen = smoothstep(dawn - 2.5, dawn + 2.5, vPlace.y);
          reflectedLight.directDiffuse *= risen;
          reflectedLight.directSpecular *= risen;
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef INDOOR
          vec3 warm = vec3(0.0), toward = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          for (int i = 0; i < 5; i++) {
            vec3 to = lamps[i].xyz - vPlace;
            float far = dot(to, to), share = 1.0 / (1.0 + far * 0.083);
            warm += lamps[i].w * share * (0.55 + 0.45 * dot(to, toward) * inversesqrt(far)) * vec3(1.0, 0.7 + 0.08 * share, 0.43);
          }
          // Metal has no colour of its own to light up: it shows the lamps by mirroring them.
          #ifdef STANDARD
            warm *= 1.0 - 0.86 * metalnessFactor;
          #endif
          totalEmissiveRadiance += diffuseColor.rgb * warm * vShade;
        #else
          // Lamps at the foot of the walls, on the roofs and round the spires shine upward.
          if (flood > 0.002) {
          float h = vPlace.y;
          float glow = 0.13 * step(h, 5.9) + 0.62 * exp(-max(h - 6.2, 0.0) * 0.5) * step(5.9, h) + 0.72 * exp(-max(h - 10.0, 0.0) * 0.23) * step(9.9, h) + 0.6 * exp(-max(h - 17.0, 0.0) * 0.12) * step(16.9, h) + 0.34 * exp(-abs(h - 34.0) * 0.1);
          totalEmissiveRadiance += diffuseColor.rgb * flood * floodShare * vec3(1.0, 0.54, 0.2) * glow * (0.72 + 0.28 * broad) * mix(1.0, 0.45, max(vUp, 0.0)) * mix(0.3, 1.0, vShade);
          }
        #endif`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= vShade;
        reflectedLight.indirectSpecular *= vShade * vShade;`);
  };
  material.customProgramCacheKey = () => 'stone';
  return material;
}

/** A dark hall with rows of lamps, which gold and polished marble mirror when they are inside. */
export function lampRoom(renderer: WebGLRenderer) {
  const room = new Scene(), glow = (color: string, k: number) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), side: DoubleSide });
  room.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#2a1206', side: BackSide })));
  const lamp = new SphereGeometry(1, 12, 8), warm = glow('#ffb45e', 9);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, m = new Mesh(lamp, warm); m.position.set(Math.sin(a) * 12, i % 2 ? 4.5 : -1.5, Math.cos(a) * 12); m.scale.setScalar(i % 2 ? 0.55 : 0.4); room.add(m); }
  const panel = (w: number, h: number, x: number, y: number, z: number, color: string, k: number) => { const m = new Mesh(new BoxGeometry(w, h, 0.1), glow(color, k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  panel(7, 5, 0, 13, 3, '#ffd9a2', 3.2); panel(5, 9, -12, 3, 9, '#ffb878', 2.2); panel(5, 9, 12, 3, 9, '#ffcf9a', 1.6); panel(12, 3, 0, -11, 4, '#8a3c18', 1.4);
  return mirrorMaker(renderer).fromScene(room, 0.02).texture;
}

let maker: PMREMGenerator | undefined;
/** What turns a scene into something to mirror. One is shared, since its shaders take a while to prepare. */
export const mirrorMaker = (renderer: WebGLRenderer) => (maker ??= new PMREMGenerator(renderer));

export type Kit = ReturnType<typeof createKit>;

/** Every material of the mandir. The pictures are made by tools/textures.mjs. */
export function createKit(loader: TextureLoader, renderer: WebGLRenderer) {
  const load = (name: string, colour: boolean) => {
    const texture = loader.load(`${import.meta.env.BASE_URL}textures/${name}.webp`);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
    if (colour) texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const files = new Map<string, { map: Texture; relief: Texture }>();
  const of = (name: string) => { if (!files.has(name)) files.set(name, { map: load(name, true), relief: load(`${name}-relief`, false) }); return files.get(name)!; };
  const indoor = lampRoom(renderer);
  return {
    of, indoor,
    carved: stone({ ...of('carving'), shaded: true, depth: 1.15 }),
    /** Pillars and small spires, drawn many times. */
    block: stone({ ...of('sandstone'), metres: 3.2, shaded: true }),
    paving: stone({ ...of('sandstone'), metres: 3.2, color: '#eedfc8', shaded: true, flood: 0.5 }),
    /** For pieces that bring no shading of their own. */
    wall: stone({ ...of('sandstone'), metres: 3.2, color: '#e6cfb6', flood: 0.75 }),
    ghat: stone({ ...of('sandstone'), metres: 3.2, color: '#d9cdb4', shaded: true, flood: 0.5 }),
    grass: stone({ ...of('grass'), metres: 1.8, shaded: true, color: '#d5dca8', flood: 0.12 }),
    gold: stone({ ...of('brass'), metres: 1.1, color: '#ffc457', metalness: 1, roughness: 0.62, depth: 0.12, flood: 1.7 }),
    carvedIn: stone({ ...of('carving'), shaded: true, indoor, shine: 0.16, depth: 1.25 }),
    blockIn: stone({ ...of('sandstone'), metres: 3.2, shaded: true, indoor, shine: 0.16 }),
    floorIn: stone({ ...of('marble'), metres: 2.4, shaded: true, indoor, shine: 0.62, depth: 0.5 }),
    marbleIn: stone({ color: '#f3e6d8', roughness: 0.34, indoor, shine: 0.42 }),
    goldIn: stone({ color: '#ffb945', metalness: 1, roughness: 0.28, indoor, shine: 1.9 }),
    goldCarved: stone({ relief: of('carving').relief, color: '#ffbd4d', metalness: 1, roughness: 0.42, shaded: true, indoor, shine: 2, depth: 1.5 }),
    velvetIn: stone({ color: '#a80f1f', roughness: 0.86, indoor, shine: 0.3, double: true }),
  };
}
