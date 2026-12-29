import { Color, MeshStandardMaterial, RepeatWrapping, ShaderChunk, TextureLoader, Vector3, type IUniform, type MeshStandardMaterialParameters } from 'three';

/** One picture dresses every surface: stains, scratches and pits, laid on from three sides so nothing needs unwrapping. */
export const grime = new TextureLoader().load('/textures/grime.webp');
grime.wrapS = grime.wrapT = RepeatWrapping;
grime.anisotropy = 4;

// A lamp that is off, or whose cone misses the spot, is skipped instead of being worked out and thrown away.
ShaderChunk.lights_fragment_begin = ShaderChunk.lights_fragment_begin.replace(/(RE_Direct\( directLight,)/g, 'if ( directLight.visible ) $1');

/** Warm light under the walkway lamps, one in every bay along both walls. Worked out in the shader, so it costs no real lights. */
export const wallLamps = `vec3 wallLamps(vec3 at, vec3 facing) {
  vec3 to = vec3(sign(at.x) * 16.5, 5.0, (floor((at.z + 34.0) / 6.4) + 0.5) * 6.4 - 34.0) - at; float near = dot(to, to);
  return vec3(1.0, 0.66, 0.36) * step(at.z, 30.0) * step(-34.2, at.z) * step(at.y, 5.2) * (abs(dot(facing, normalize(to))) * 0.85 + 0.15) * 13.0 / (1.6 + near);
}`;

interface Look extends MeshStandardMaterialParameters {
  /** Tiles of the grime picture in a metre. */
  scale?: number;
  /** How strongly stains and scuffs show, and how rough the relief is. */
  dirt?: number;
  bump?: number;
  /** Corrugated sheet: waves in a metre along the given world axis. */
  waves?: number;
  along?: Vector3;
  /** The model carries its own `_tint` and `_mask` (shade, edge, random, glow). Detail then sticks to the moving body. */
  worn?: boolean;
  /** Colour of bare metal where paint has chipped. */
  wear?: string;
  /** Old bronze: the colour that blooms in its hollows and runs down from them. */
  patina?: string;
}

/** A physically based material with wear that follows the shape. */
export function createSurface({ scale = 0.5, dirt = 0.5, bump = 1, waves = 0, along = new Vector3(0, 0, 1), worn = false, wear = '#959799', patina, ...look }: Look) {
  const material = new MeshStandardMaterial(look);
  const uniforms: Record<string, IUniform> = {
    uGrime: { value: grime }, uScale: { value: scale }, uDirt: { value: dirt }, uBump: { value: bump }, uWaves: { value: waves }, uAlong: { value: along }, uGlow: { value: 1 }, uGlowColor: { value: new Color('#8fffd6') },
    uWear: { value: new Color(wear) }, uPatina: { value: new Color(patina ?? '#000000') },
  };
  material.userData.uniforms = uniforms;
  material.customProgramCacheKey = () => `surface ${worn} ${waves > 0} ${!!patina}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSpot; varying vec3 vFace;
        ${worn ? 'attribute vec4 _tint; attribute vec4 _mask; varying vec4 vTint; varying vec4 vMask;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${worn ? 'vSpot = position; vFace = normal; vTint = _tint * _tint; vMask = _mask;' : `
        vec4 spot = vec4(transformed, 1.0); vec3 facing = objectNormal;
        #ifdef USE_INSTANCING
          spot = instanceMatrix * spot; facing = mat3(instanceMatrix) * facing;
        #endif
        vSpot = (modelMatrix * spot).xyz; vFace = mat3(modelMatrix) * facing;`}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uGrime; uniform float uScale, uDirt, uBump, uWaves, uGlow; uniform vec3 uAlong, uGlowColor, uWear, uPatina;
        varying vec3 vSpot; varying vec3 vFace;
        ${worn ? 'varying vec4 vTint; varying vec4 vMask;' : ''}
        ${worn ? '' : wallLamps}
        // Most walls face one way, so a side that would hardly show is not read at all.
        vec3 sides(vec3 at, vec3 share) {
          vec3 dx = dFdx(at), dy = dFdy(at), sum = vec3(0.0);
          if (share.x > 0.02) sum += textureGrad(uGrime, at.zy, dx.zy, dy.zy).rgb * share.x;
          if (share.y > 0.02) sum += textureGrad(uGrime, at.xz, dx.xz, dy.xz).rgb * share.y;
          if (share.z > 0.02) sum += textureGrad(uGrime, at.xy, dx.xy, dy.xy).rgb * share.z;
          return sum;
        }
        vec3 bend(vec3 n, vec3 eye, float height) {
          vec3 dx = dFdx(eye), dy = dFdy(eye), r1 = cross(dy, n), r2 = cross(n, dx);
          float det = dot(dx, r1);
          return normalize(abs(det) * n - sign(det) * (dFdx(height) * r1 + dFdy(height) * r2));
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 share = pow(abs(normalize(vFace)), vec3(5.0)); share /= share.x + share.y + share.z;
        vec3 dirt = sides(vSpot * uScale, share);
        ${worn ? `
        dirt = mix(dirt, sides(vSpot * uScale * 3.1 + vMask.b, share), 0.45);
        // Paint chips first along edges, then where it is scuffed.
        float chip = smoothstep(0.62, 0.74, vMask.g * 0.5 + dirt.g * 0.62 + dirt.r * 0.12) * smoothstep(0.1, 0.5, vMask.g);
        float soot = (1.0 - vMask.r) * 0.55 + smoothstep(0.55, 1.0, dirt.r) * 0.22;
        diffuseColor.rgb = vTint.rgb * (0.93 + 0.12 * vMask.b) * (1.0 - uDirt * soot) * (1.0 - uDirt * 0.25 * dirt.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, uWear, chip * step(0.05, uDirt));
        ${patina ? `
        // It gathers in hollows, runs down in streaks, and is rubbed off edges. Iron, which has no colour, stays clean.
        float runs = texture2D(uGrime, vec2((vSpot.x + vSpot.z) * 1.9, vSpot.y * 0.24)).r;
        float bloom = smoothstep(0.44, 0.80, (1.0 - vMask.r) * 0.62 + dirt.r * 0.42 + runs * 0.42 - vMask.g * 0.5) * smoothstep(0.04, 0.14, vTint.r - vTint.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, uPatina * (0.62 + 0.6 * dirt.g), bloom);` : ''}` : `
        diffuseColor.rgb *= 1.0 - uDirt * (0.62 * smoothstep(0.35, 1.0, dirt.r) + 0.3 * dirt.g);`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + uDirt * ((dirt.g - 0.3) * 0.38 + (dirt.r - 0.45) * 0.24), 0.05, 1.0);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        ${worn ? 'metalnessFactor = mix(metalnessFactor, 1.0, chip * step(0.05, uDirt)); roughnessFactor = mix(roughnessFactor, 0.42, chip);' : ''}
        ${patina ? 'metalnessFactor *= 1.0 - 0.94 * bloom; roughnessFactor = mix(roughnessFactor, 0.88, bloom);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${waves > 0 ? `{
          float turn = dot(vSpot, uAlong) * uWaves * 6.2831853, calm = 1.0 - smoothstep(0.6, 2.4, fwidth(turn));
          normal = normalize(normal + (viewMatrix * vec4(uAlong, 0.0)).xyz * cos(turn) * 0.75 * calm);
          diffuseColor.rgb *= 1.0 - 0.22 * calm * (0.5 - 0.5 * sin(turn));
        }` : ''}
        normal = bend(normal, -vViewPosition, (dirt.b${worn ? ' - chip * 0.6' : ''}) * 0.004 * uBump);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        ${worn ? 'reflectedLight.indirectDiffuse *= vMask.r; reflectedLight.indirectSpecular *= mix(vMask.r, 1.0, 0.25); reflectedLight.directSpecular *= 0.35 + 0.65 * vMask.r;' : ''}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(40.0));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${worn ? 'totalEmissiveRadiance += uGlowColor * vMask.a * uGlow;' : 'totalEmissiveRadiance += diffuseColor.rgb * wallLamps(vSpot, normalize(vFace));'}`);
  };
  return material;
}
