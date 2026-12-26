import { Color, DoubleSide, FrontSide, MeshStandardMaterial, Vector4, type Texture, type WebGLProgramParametersWithUniforms } from 'three';

/** What the weather does to every surface at once. main.ts sets these each frame. */
export const air = {
  /** 1 is soaked, 0 is dry. */
  wet: { value: 1 },
  /** How hard it is raining now. */
  rain: { value: 1 },
  time: { value: 0 },
  /** Lamplight on the walls after sunset. */
  flood: { value: 0 },
  wind: { value: 1 },
  /** Ground under a roof: centre x and z, half width, half depth. It stays dry, and gets less of the sky. */
  roofs: { value: Array.from({ length: 4 }, () => new Vector4(0, 1e4, 1, 1)) },
  /** The height of each roof's eave. */
  eaves: { value: [0, 0, 0, 0] },
};
let roofs = 0;
export function shelter(x: number, z: number, halfWidth: number, halfDepth: number, eave: number) {
  air.roofs.value[roofs].set(x, z, halfWidth, halfDepth);
  air.eaves.value[roofs++] = eave;
}

export const NOISE = /* glsl */ `
  float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float sNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y);
  }`;

/** The slope of the rings that raindrops leave on still water. Needs sHash. */
export const RINGS = /* glsl */ `
  vec2 rainRings(vec2 p, float t) {
    vec2 slope = vec2(0.0);
    for (int k = 0; k < 3; k++) {
      float n = float(k);
      vec2 q = p / (0.5 + 0.38 * n) + n * 17.3;
      vec2 cell = floor(q);
      float h = sHash(cell + n * 3.1);
      float beat = t * (0.8 + 0.4 * h) + h * 11.0;
      float age = fract(beat), turn = floor(beat);
      vec2 d = fract(q) - 0.32 - 0.36 * vec2(sHash(cell + turn * 1.7), sHash(cell.yx + turn * 2.3));
      float r = length(d);
      float w = (r - age * 0.42) * 24.0;
      slope -= d / max(r, 0.001) * w * exp(-w * w * 0.5) * (1.0 - age) * (1.0 - age) * smoothstep(0.32, 0.26, r - 0.04);
    }
    return slope;
  }`;

export const SHELTER = /* glsl */ `
  uniform vec4 roofs[4];
  uniform float eaves[4];
  float sheltered(vec3 p) {
    float c = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 d = abs(p.xz - roofs[i].xy) - roofs[i].zw;
      float edge = max(d.x, d.y);
      // The roof rises from its eave, and so does the space under it.
      c = max(c, smoothstep(0.3, -1.8, edge) * step(p.y, eaves[i] + max(-edge, 0.0) * 0.42));
    }
    return c;
  }`;

export interface Surface {
  map?: Texture;
  relief?: Texture;
  /** Metres that one tile of the picture covers. */
  metres?: number | [number, number];
  color?: string;
  roughness?: number;
  metalness?: number;
  /** How deep the relief is drawn. */
  depth?: number;
  /** How much it darkens when wet: porous stone a lot, brass not at all. */
  soak?: number;
  moss?: number;
  /** Water stands on it in puddles. */
  puddles?: boolean;
  /** Sways in the wind: metres at 10 metres up. */
  sway?: number;
  /** Uneven weathering over metres, which hides that the picture repeats. */
  age?: number;
  double?: boolean;
  emissive?: string;
}

/** Every solid thing is made of this: a rough surface that gets wet, dries, and grows moss at its foot. */
export function surface(o: Surface) {
  const material = new MeshStandardMaterial({ color: o.color ?? '#ffffff', roughness: o.roughness ?? 1, metalness: o.metalness ?? 0, side: o.double ? DoubleSide : FrontSide });
  if (o.emissive) material.emissive = new Color(o.emissive);
  const [across, up] = typeof o.metres === 'object' ? o.metres : [o.metres ?? 1, o.metres ?? 1];
  const tile = (texture: Texture) => { const own = texture.clone(); own.repeat.set(1 / across, 1 / up); return own; };
  if (o.map) material.map = tile(o.map);
  if (o.relief) {
    material.normalMap = tile(o.relief);
    material.normalScale.setScalar(o.depth ?? 1);
  }
  weathered(material, o);
  return material;
}

export function weathered(material: MeshStandardMaterial, o: Surface) {
  const own = { soak: { value: o.soak ?? 0.45 }, moss: { value: o.moss ?? 0 }, age: { value: o.age ?? 1 }, sway: { value: o.sway ?? 0 } };
  material.defines = { ...material.defines, ...(o.relief && { USE_PACKED_NORMALMAP: '' }), ...(o.puddles && { PUDDLES: '' }), ...(o.sway && { SWAYS: '' }) };
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, own, { wet: air.wet, rain: air.rain, airTime: air.time, flood: air.flood, wind: air.wind, roofs: air.roofs, eaves: air.eaves });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace;
        varying float vUp;
        uniform float airTime, sway, wind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef SWAYS
          #ifdef USE_INSTANCING
            float phase = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.4;
          #else
            float phase = 0.0;
          #endif
          float bend = sway * wind * pow(max(position.y, 0.0) * 0.1, 1.6);
          transformed.x += bend * (sin(airTime * 0.9 + phase) + 0.35 * sin(airTime * 2.7 + phase * 2.0 + position.z));
          transformed.z += bend * 0.7 * sin(airTime * 1.1 + phase * 1.7 + position.x * 0.6);
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 place = vec4(transformed, 1.0);
        vec3 facing = objectNormal;
        #ifdef USE_INSTANCING
          place = instanceMatrix * place;
          facing = mat3(instanceMatrix) * facing;
        #endif
        vPlace = (modelMatrix * place).xyz;
        vUp = normalize(mat3(modelMatrix) * facing).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace;
        varying float vUp;
        uniform float wet, rain, airTime, flood, soak, moss, age;
        ${NOISE}${RINGS}${SHELTER}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #ifdef USE_NORMALMAP_TANGENTSPACE
          roughnessFactor *= texture2D(normalMap, vNormalMapUv).b;
        #endif
        vec2 spread = vec2(vPlace.x + vPlace.z * 0.73, vPlace.y * 1.15 + vPlace.z * 0.31 - vPlace.x * 0.2);
        float broad = sNoise(spread * 0.23) * 0.62 + sNoise(spread * 0.9 + 7.0) * 0.38;
        float level = clamp(vUp, 0.0, 1.0), upright = 1.0 - abs(vUp);
        float roof = sheltered(vPlace);
        float low = exp(-max(vPlace.y - 1.5, 0.0) * 1.6);
        diffuseColor.rgb *= mix(1.0, mix(0.7, 1.22, broad), age);
        roughnessFactor = clamp(roughnessFactor + (broad - 0.5) * 0.14 * age, 0.04, 1.0);
        float green = moss * smoothstep(0.5, 0.86, sNoise(spread * 1.9 + 3.0) * 0.55 + broad * 0.25 + low * 0.4 * upright);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.088, 0.028) * (0.5 + broad), green);
        // Rain soaks in: the colour deepens and the surface turns glossy. It dries in patches.
        float soaked = smoothstep(0.0, 0.55, wet * 1.45 - broad * 0.45) * (1.0 - roof) * mix(0.72, 1.0, level);
        diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.08)) * (1.0 - soak * 0.62), soaked);
        roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.46 + 0.05, soaked * min(1.0, soak * 2.6));
        // Threads of water run down the walls while it rains.
        float thread = smoothstep(0.6, 0.95, sNoise(vec2(spread.x * 21.0, vPlace.y * 1.7 + airTime * 1.6))) * rain * upright * (1.0 - roof);
        roughnessFactor = mix(roughnessFactor, 0.07, thread * 0.75);
        float pool = 0.0;
        #ifdef PUDDLES
          pool = smoothstep(0.55, 0.62, sNoise(vPlace.xz * 0.31) * 0.72 + sNoise(vPlace.xz * 1.4) * 0.28) * smoothstep(0.12, 0.6, wet) * step(0.94, vUp) * (1.0 - roof);
          diffuseColor.rgb *= 1.0 - 0.45 * pool;
          roughnessFactor = mix(roughnessFactor, 0.06, pool);
        #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef PUDDLES
          normal = normalize(mix(normal, nonPerturbedNormal, pool * 0.97));
          if (pool > 0.01 && rain > 0.01) {
            vec2 ring = rainRings(vPlace.xz * 1.3, airTime * 1.3) * 0.32 * rain * pool;
            normal = normalize(normal + (viewMatrix * vec4(ring.x, 0.0, ring.y, 0.0)).xyz);
          }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * flood * vec3(1.0, 0.56, 0.22) * (0.34 * exp(-max(vPlace.y - 1.6, 0.0) * 0.42) * step(0.2, vPlace.y) + roof * 0.5);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        // Less sky reaches what is under a roof, or in the corner between wall and ground.
        float open = mix(1.0, 0.4, roof) * mix(1.0, 0.7, low * upright);
        reflectedLight.indirectDiffuse *= open;
        // A puddle mirrors the trees and walls round it as well as the sky, so it is darker than the sky alone.
        reflectedLight.indirectSpecular *= mix(1.0, open, 0.85) * (1.0 - 0.62 * pool) * (1.0 - 0.45 * level * soaked);`);
  };
  material.customProgramCacheKey = () => 'weathered';
}
