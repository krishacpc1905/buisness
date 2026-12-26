import {
  BackSide,
  BoxGeometry,
  Color,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';
import * as paint from './textures.ts';

/** Shared by every stone surface: how strongly the palace is floodlit from the foot of its walls. */
export const flood = { value: 0 };
/** Light that reaches stone from everywhere at once. Stone skips the costly reflections that metal needs. */
export const ambience = { value: 0 };

/** Adds the ambient light, and warm light from below after sunset, without a single extra lamp. */
function floodlit(material: MeshLambertMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.flood = flood;
    shader.uniforms.ambience = ambience;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nvarying float vUp;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vUp = normalize(mat3(modelMatrix) * objectNormal).y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float flood, ambience;\nvarying vec3 vPlace;\nvarying float vUp;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * ambience * vec3(0.62, 0.585, 0.54);
        float climb = exp(-max(vPlace.y - 1.6, 0.0) * 0.075);
        totalEmissiveRadiance += diffuseColor.rgb * flood * vec3(1.0, 0.66, 0.31) * (0.16 + 0.6 * climb) * (0.75 - 0.45 * vUp);`,
      );
  };
  return material;
}

const stone = (color: string, map: Texture, metres: number) => {
  const own = map.clone();
  own.repeat.setScalar(1 / metres);
  return floodlit(new MeshLambertMaterial({ color, map: own }));
};

export type Kit = ReturnType<typeof createKit>;

export function createKit() {
  const marbleMap = paint.marble();
  const plasterMap = paint.plaster();
  const teakMap = paint.teak();
  teakMap.repeat.set(1 / 0.8, 1 / 2);
  const frescoMap = paint.fresco();
  const metal = (color: string, roughness: number) => new MeshStandardMaterial({ color, metalness: 1, roughness });

  return {
    wall: stone('#e6dccb', plasterMap, 3),
    trim: stone('#fffaf0', marbleMap, 2.4),
    honey: stone('#ecd2a8', marbleMap, 1.8),
    floor: stone('#dcd3cb', paint.slabs(), 4),
    roomFloor: stone('#a9a6b0', paint.slabs(), 3.4),
    shade: new MeshStandardMaterial({ color: '#4a3d38', roughness: 1 }),
    gold: metal('#e2a94c', 0.27),
    brass: metal('#b98240', 0.34),
    silver: metal('#d9d6cf', 0.26),
    teak: new MeshStandardMaterial({ map: teakMap, roughness: 0.72 }),
    darkWood: new MeshStandardMaterial({ color: '#8a5a42', map: teakMap, roughness: 0.5 }),
    fresco: new MeshStandardMaterial({ map: frescoMap, roughness: 0.85, side: DoubleSide }),
    velvet: new MeshStandardMaterial({ color: '#6d0f22', roughness: 0.85 }),
    leaf: new MeshStandardMaterial({ color: '#2d5a24', roughness: 0.7, side: DoubleSide }),
    /** Window panes. They glow once the lamps are lit. */
    pane: new MeshStandardMaterial({ color: '#2b2f3a', roughness: 0.35, emissive: '#ffb75c', emissiveIntensity: 0 }),
    frescoMap,
    marbleMap,
    jaliMap: paint.jali(),
  };
}

/** A small painted room with bright windows, so gold and silver always have something to reflect. */
export function createReflections(renderer: WebGLRenderer) {
  const scene = new Scene();
  const flat = (color: string, strength: number) =>
    new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide });
  scene.add(new Mesh(new SphereGeometry(20, 16, 8), new MeshBasicMaterial({ color: '#8d8a94', side: BackSide })));
  const panel = (color: string, strength: number, w: number, h: number, x: number, y: number, z: number) => {
    const mesh = new Mesh(new BoxGeometry(w, h, 0.2), flat(color, strength));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel('#ffe2b0', 7, 7, 10, 10, 6, -8);
  panel('#fff1d8', 4, 14, 6, 0, 15, 2);
  panel('#ffc987', 5, 5, 9, -13, 4, 3);
  panel('#cfdcff', 2.5, 9, 8, 2, 5, 14);
  panel('#7a4a28', 0.8, 40, 40, 0, -9, 0);
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(scene, MathUtils.degToRad(3));
  generator.dispose();
  return target.texture;
}
