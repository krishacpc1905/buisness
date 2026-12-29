import { Color, Mesh, MeshStandardMaterial, PlaneGeometry, Vector4, type IUniform, type Texture, type Matrix4 } from 'three';
import { grime, wallLamps } from '../engine/surface.ts';

/** Polished, slightly wet concrete with painted markings. It mirrors the hall softly and darkens where feet touch it. */
export function createFloor(mirror: { texture: Texture; matrix: Matrix4 }) {
  const material = new MeshStandardMaterial({ color: '#7f8483', roughness: 0.6 });
  const uniforms: Record<string, IUniform> = {
    uGrime: { value: grime }, uMirror: { value: mirror.texture }, uMirrorMatrix: { value: mirror.matrix }, uMirrored: { value: 1 },
    uFeet: { value: [new Vector4(), new Vector4()] }, uGlowAt: { value: new Vector4() }, uGlowColor: { value: new Color('#8fffd6') },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot; uniform mat4 uMirrorMatrix; varying vec4 vMirror;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 spot = modelMatrix * vec4(transformed, 1.0); vSpot = spot.xyz; vMirror = uMirrorMatrix * spot;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uGrime, uMirror; uniform float uMirrored; uniform vec4 uFeet[2]; uniform vec4 uGlowAt; uniform vec3 uGlowColor; varying vec3 vSpot; varying vec4 vMirror;
        ${wallLamps}
        float wet, slab; vec2 tilt;
        float line(float d, float w) { float e = max(fwidth(d), 0.002); return 1.0 - smoothstep(w - e, w + e, abs(d)); }
        float joint(float d, float every) { return line((fract(d / every + 0.5) - 0.5) * every, 0.014); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 at = vSpot.xz;
        vec3 broad = texture2D(uGrime, at * 0.045).rgb, mid = texture2D(uGrime, at.yx * 0.21 + 0.3).rgb, near = texture2D(uGrime, at * 0.83).rgb;
        slab = max(joint(at.x, 5.4), joint(at.y + 1.6, 5.4));
        wet = smoothstep(0.52, 0.86, broad.r * 0.75 + mid.r * 0.35) * (1.0 - slab * 0.4);
        // A little more water has blown in near the open door.
        wet = max(wet, smoothstep(-20.0, -36.0, at.y) * smoothstep(0.2, 0.6, mid.r + 0.25));
        float apron = smoothstep(-34.0, -39.0, at.y); wet = mix(wet, 0.72 + 0.2 * mid.g, apron); slab *= 1.0 - 0.6 * apron;
        diffuseColor.rgb *= mix(0.62, 1.12, near.b) * (1.0 - 0.38 * broad.r) * (1.0 - 0.25 * mid.g) * (1.0 - 0.75 * slab);
        float r = length(at), turn = atan(at.x, at.y), worn = smoothstep(0.95, 0.35, near.g * 0.8 + mid.r * 0.45);
        float ring = max(line(r - 5.9, 0.085), max(line(r - 1.7, 0.05), line(r - 6.25, 0.03)));
        float ticks = line((fract(turn / 0.5235988 + 0.5) - 0.5) * 0.5235988 * r, 0.05) * step(5.0, r) * step(r, 5.6);
        float plus = max(line(at.x, 0.05) * step(0.55, abs(at.y)), line(at.y, 0.05) * step(0.55, abs(at.x))) * step(r, 1.3);
        float lanes = line(abs(at.x) - 9.6, 0.07) * step(at.y, 14.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.60, 0.54), max(max(ring, ticks), max(plus, lanes)) * worn * 0.85);
        float sill = step(-33.2, at.y) * step(at.y, -31.9) * step(abs(at.x), 12.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05), vec3(0.62, 0.36, 0.05), step(0.5, fract((at.x + at.y) * 0.72))), sill * worn * 0.9);
        diffuseColor.rgb *= 1.0 - 0.5 * wet;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(mix(0.42 + 0.34 * near.g + 0.16 * mid.r, 0.12, wet), 0.05, 1.0);`)
      // A glint of sun on water is brighter than the picture format can hold.
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(24.0));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float h = (near.b * 0.0035 - slab * 0.006) * (1.0 - wet * 0.92), det = dot(dx, r1);
          vec3 flat0 = normal; normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); vec3 off = (vec4(normal - flat0, 0.0) * viewMatrix).xyz; tilt = off.xz; }`)
      .replace('#include <aomap_fragment>', `
        // Shade where the body meets the floor.
        float shade = 1.0;
        for (int i = 0; i < 2; i++) { vec2 d = at - uFeet[i].xy; float low = exp(-max(uFeet[i].z, 0.0) * 5.0); shade *= 1.0 - 0.72 * low * exp(-dot(d, d) * 26.0) - 0.3 * low * exp(-dot(d, d) * 2.4); }
        reflectedLight.indirectDiffuse *= shade; reflectedLight.directDiffuse *= mix(1.0, shade, 0.55);
        if (uMirrored > 0.5) {
          vec2 spotted = vMirror.xy / vMirror.w + tilt * vec2(0.20, 0.55) / (1.0 + 0.04 * vMirror.w);
          float rough = roughnessFactor, lod = rough * 7.2; vec2 px = 1.6 * exp2(lod) / vec2(textureSize(uMirror, 0));
          vec3 seen = vec3(0.0);
          for (int i = 0; i < 4; i++) { float a = 2.4 * float(i) + 6.28 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5); seen += textureLod(uMirror, spotted + vec2(cos(a), 1.7 * sin(a)) * px * 0.42, lod).rgb; }
          float facing = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
          float share = mix(0.045, 1.0, pow(facing, 5.0)) * mix(1.0, 0.42, rough) + 0.05 * wet;
          reflectedLight.indirectSpecular = min(seen * 0.25, vec3(6.0)) * share * mix(1.0, shade, 0.4);
        }
        reflectedLight.directDiffuse += diffuseColor.rgb * wallLamps(vSpot, vec3(0.0, 1.0, 0.0));
        reflectedLight.directDiffuse += diffuseColor.rgb * uGlowColor * uGlowAt.w * exp(-dot(at - uGlowAt.xy, at - uGlowAt.xy) / (0.25 + uGlowAt.z * uGlowAt.z * 0.5));`);
  };
  const mesh = new Mesh(new PlaneGeometry(260, 260).rotateX(-Math.PI / 2), material);
  mesh.receiveShadow = true; mesh.renderOrder = 1;
  mesh.position.z = -30;
  return { mesh, uniforms };
}
