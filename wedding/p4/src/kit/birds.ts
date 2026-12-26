import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';

/** Birds drawn in one go. `place` holds position and heading, `beat` how hard each one flaps. */
export class Birds extends Mesh<InstancedBufferGeometry, ShaderMaterial> {
  readonly place: InstancedBufferAttribute;
  readonly beat: InstancedBufferAttribute;

  constructor(count: number, size: number, color: string) {
    const shape = new BufferGeometry();
    // Body, tail and two wings of two panels each. Heading is -z.
    shape.setAttribute('position', new BufferAttribute(new Float32Array([
      0, 0, -0.55, 0.07, 0.02, 0, -0.07, 0.02, 0, 0.07, 0.02, 0, 0, 0, 0.5, -0.07, 0.02, 0,
      0.05, 0, -0.16, 0.5, 0, -0.2, 0.05, 0, 0.16, 0.5, 0, -0.2, 0.5, 0, 0.08, 0.05, 0, 0.16, 0.5, 0, -0.2, 1, 0, 0.1, 0.5, 0, 0.08,
      -0.05, 0, -0.16, -0.05, 0, 0.16, -0.5, 0, -0.2, -0.5, 0, -0.2, -0.05, 0, 0.16, -0.5, 0, 0.08, -0.5, 0, -0.2, -0.5, 0, 0.08, -1, 0, 0.1,
    ]), 3));
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute('position', shape.getAttribute('position'));
    const place = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    const beat = new InstancedBufferAttribute(new Float32Array(count), 1);
    geometry.setAttribute('place', place);
    geometry.setAttribute('beat', beat);
    geometry.instanceCount = count;
    super(geometry, new ShaderMaterial({
      side: DoubleSide,
      uniforms: { color: { value: new Color(color) }, size: { value: size } },
      vertexShader: /* glsl */ `
        attribute vec4 place;
        attribute float beat;
        uniform float size;
        void main() {
          vec3 p = position;
          float reach = abs(p.x);
          p.y += sin(beat) * reach * 0.55 + sin(beat - 0.9) * max(reach - 0.5, 0.0) * 0.6;
          float c = cos(place.w), s = sin(place.w);
          p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) * size;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(place.xyz + p, 1.0);
        }`,
      fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0);\n#include <colorspace_fragment>\n}',
    }));
    this.place = place;
    this.beat = beat;
    this.frustumCulled = false;
  }

  put(i: number, x: number, y: number, z: number, heading: number, beat: number) {
    this.place.setXYZW(i, x, y, z, heading);
    this.beat.setX(i, beat);
    this.place.needsUpdate = this.beat.needsUpdate = true;
  }
}
