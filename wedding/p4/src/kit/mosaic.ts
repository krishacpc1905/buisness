import { MeshStandardMaterial } from 'three';

/**
 * Sheesh Mahal mirror work, drawn on plain walls. No piece reflects the room: each one only has
 * its own small tilt, so the candle catches a different scatter of them from every point of view.
 */
export function createMosaic() {
  const material = new MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.2 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWall;\nvarying vec3 vWallNormal;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWall = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWallNormal = mat3(modelMatrix) * objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vWall;
        varying vec3 vWallNormal;
        vec3 chipHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
        struct Chip { vec2 tilt; vec3 color; float glass; };
        // One piece of the pattern at a point of the wall, in metres.
        Chip chipAt(vec2 p) {
          Chip chip;
          float cell = 0.46;
          vec2 id = floor(p / cell);
          vec2 q = (p / cell - id - 0.5) * 2.0;
          float r = length(q);
          float a = atan(q.y, q.x);
          vec3 h;
          chip.color = vec3(0.93, 0.9, 0.84);
          if (r < 0.2) {
            // A round boss in the middle: a little dome of glass.
            h = chipHash(id + 3.0);
            chip.tilt = q * 2.6;
            chip.glass = smoothstep(0.2, 0.18, r);
          } else if (r < 0.74) {
            float n = 12.0;
            float k = floor(a / 6.28318 * n + 0.5);
            float da = a - k / n * 6.28318;
            vec2 leaf = vec2(r * cos(da) - 0.47, r * sin(da));
            float shape = length(leaf / vec2(0.235, 0.098));
            h = chipHash(id * 13.0 + k + 40.0);
            chip.tilt = (h.xy - 0.5) * 0.62;
            chip.glass = smoothstep(1.0, 0.88, shape);
            vec3 tint = h.z > 0.93 ? vec3(0.9, 0.08, 0.1) : h.z > 0.86 ? vec3(0.08, 0.62, 0.28) : h.z > 0.72 ? vec3(1.0, 0.72, 0.3) : vec3(0.96, 0.93, 0.88);
            chip.color = tint;
          } else if (r < 0.8) {
            h = vec3(0.5);
            chip.tilt = vec2(0.0);
            chip.color = vec3(0.95, 0.6, 0.2);
            chip.glass = 0.8;
          } else {
            vec2 small = p / 0.0329;
            vec2 sid = floor(small);
            vec2 sq = abs(fract(small) - 0.5);
            h = chipHash(sid + 90.0);
            chip.tilt = (h.xy - 0.5) * 0.7;
            chip.glass = smoothstep(0.42, 0.36, max(sq.x, sq.y));
            chip.color = h.z > 0.9 ? vec3(1.0, 0.7, 0.32) : vec3(0.9, 0.88, 0.85);
          }
          return chip;
        }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec3 side = abs(vWallNormal);
        vec2 spot = side.y > 0.6 ? vWall.xz : side.x > side.z ? vWall.zy : vWall.xy;
        Chip chip = chipAt(spot);
        float grain = length(fwidth(spot));
        float fine = smoothstep(0.03, 0.008, grain);   // pieces too small to see become an even sheen
        float glass = mix(0.6, chip.glass, fine);
        diffuseColor.rgb = mix(vec3(0.05, 0.035, 0.03), mix(vec3(0.95, 0.76, 0.5), chip.color, 0.25 + 0.75 * fine), glass);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.85, mix(0.42, 0.13, fine), glass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = glass;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        vec3 lean = side.y > 0.6 ? vec3(chip.tilt.x, 0.0, chip.tilt.y) : side.x > side.z ? vec3(0.0, chip.tilt.y, chip.tilt.x) : vec3(chip.tilt.x, chip.tilt.y, 0.0);
        normal = normalize(normal + mat3(viewMatrix) * lean * fine * step(0.3, chip.glass));`);
  };
  return material;
}
