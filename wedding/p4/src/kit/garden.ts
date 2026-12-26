import { BufferAttribute, BufferGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, DoubleSide, type Group } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { random } from './math.ts';

/** A date palm: a ringed trunk and a crown of feathered fronds. */
export function palms(group: Group, places: [x: number, y: number, z: number, height: number][]) {
  const r = random(5);
  const trunks: BufferGeometry[] = [];
  const fronds: BufferGeometry[] = [];
  for (const [x, y, z, height] of places) {
    const trunk = new CylinderGeometry(0.13, 0.2, height, 9, 14);
    const position = trunk.getAttribute('position');
    const bend = (r() - 0.5) * 0.5;
    for (let i = 0; i < position.count; i++) {
      const t = position.getY(i) / height + 0.5;
      const ring = 1 + 0.12 * (Math.round(t * 14) % 2);
      position.setXYZ(i, position.getX(i) * ring + bend * t * t, position.getY(i), position.getZ(i) * ring);
    }
    trunk.computeVertexNormals();
    trunks.push(trunk.translate(x, y + height / 2, z));
    for (let k = 0; k < 17; k++) {
      const turn = (k / 17) * Math.PI * 2 + r();
      const length = 1.9 + r() * 0.7;
      const lift = 0.95 - (k % 3) * 0.45 + r() * 0.2;
      const points: number[] = [];
      const steps = 11;
      const spine = (t: number) => {
        const out = length * t;
        return [Math.cos(turn) * out, lift * t * 1.3 - 1.7 * t * t, Math.sin(turn) * out];
      };
      for (let i = 0; i < steps; i++) {
        const a = spine(i / steps);
        const b = spine((i + 0.62) / steps);
        const reach = 0.52 * Math.sin(Math.PI * Math.min(1, (i + 1.6) / (steps + 1.5))) ** 0.7;
        for (const s of [-1, 1]) {
          const tip = spine(Math.min(1, (i + 1.7) / steps));
          points.push(...a, ...b, tip[0] - Math.sin(turn) * reach * s, tip[1] - reach * 0.4, tip[2] + Math.cos(turn) * reach * s);
        }
      }
      const frond = new BufferGeometry();
      frond.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
      frond.computeVertexNormals();
      fronds.push(frond.translate(x + bend, y + height, z));
    }
  }
  const add = (parts: BufferGeometry[], material: MeshStandardMaterial) => {
    const mesh = new Mesh(mergeGeometries(parts), material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(trunks, new MeshStandardMaterial({ color: '#7d6448', roughness: 1 }));
  add(fronds, new MeshStandardMaterial({ color: '#4c7a33', roughness: 0.75, side: DoubleSide }));
}
