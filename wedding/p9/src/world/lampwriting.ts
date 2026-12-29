import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2 } from 'three';
import { random } from '../kit/math.ts';

/** Words written with flames. They rise from the river, take their places in the letters, and float away again. */
export class LampWriting extends Points<BufferGeometry, ShaderMaterial> {
  constructor() {
    super(new BufferGeometry(), new ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
      uniforms: { time: { value: 0 }, write: { value: 0 }, leave: { value: 0 }, dot: { value: 12 }, screen: { value: new Vector2(1, 1) } },
      vertexShader: /* glsl */ `
        attribute vec2 from, home;
        attribute vec2 turn; // when it starts, and a seed
        uniform float time, write, leave, dot;
        varying float vLit, vSeed;
        void main() {
          float t = clamp((write - turn.x * 0.62) / 0.38, 0.0, 1.0), s = 1.0 - pow(1.0 - t, 3.0);
          vec2 p = mix(from, home, s);
          // A curl on the way up, which is gone when it arrives.
          p.x += sin(t * 5.0 + turn.y * 30.0) * 0.09 * (1.0 - s);
          p += vec2(sin(time * 1.7 + turn.y * 60.0), cos(time * 1.3 + turn.y * 40.0)) * 0.0011 * s;
          float go = clamp((leave - turn.y * 0.4) / 0.6, 0.0, 1.0), away = go * go;
          p += vec2((home.x * 0.5 + (turn.y - 0.5) * 0.4) * away + sin(go * 6.0 + turn.y * 20.0) * 0.03 * go, -away * (0.62 + home.y * 0.6));
          gl_Position = vec4(p, 0.0, 1.0);
          float flicker = 0.82 + 0.18 * sin(time * (7.0 + turn.y * 6.0) + turn.y * 90.0);
          vLit = smoothstep(0.0, 0.12, t) * flicker * (1.0 - smoothstep(0.55, 1.0, go)) * mix(1.25, 0.85, s);
          vSeed = turn.y;
          gl_PointSize = dot * (0.7 + turn.y * 0.6) * mix(1.7, 1.0, s) * (1.0 + go * 0.8);
        }`,
      fragmentShader: /* glsl */ `
        varying float vLit, vSeed;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p), core = smoothstep(0.42, 0.06, length(p * vec2(1.5, 1.0) + vec2(0.0, 0.08)));
          vec3 color = core * vec3(1.0, 0.84, 0.5) + pow(max(0.0, 1.0 - r), 2.2) * mix(vec3(1.0, 0.46, 0.1), vec3(1.0, 0.62, 0.2), vSeed) * 0.5;
          gl_FragColor = vec4(color * vLit, 1.0);
        }`,
    }));
    this.frustumCulled = false;
    this.renderOrder = 100;
  }

  /** Reads where the letters of each line stand on the page and puts a lamp on them. */
  set(lines: HTMLElement[], count: number) {
    const width = window.innerWidth, height = window.innerHeight, canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true })!;
    canvas.width = width;
    canvas.height = height;
    for (const line of lines) {
      const style = getComputedStyle(line), box = line.getBoundingClientRect();
      g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const m = g.measureText(line.textContent ?? ''), rise = m.fontBoundingBoxAscent, whole = rise + m.fontBoundingBoxDescent;
      g.fillText(line.textContent ?? '', box.left + (box.width - m.width) / 2, box.top + (box.height - whole) / 2 + rise);
    }
    const ink = g.getImageData(0, 0, width, height).data, spots: [number, number][] = [];
    let covered = 0;
    for (let i = 3; i < ink.length; i += 4) if (ink[i] > 120) covered++;
    const gap = Math.max(1.5, Math.sqrt(covered / count)), r = random(3);
    for (let y = gap / 2; y < height; y += gap) for (let x = gap / 2; x < width; x += gap) {
      const a = x + (r() - 0.5) * gap * 0.5, b = y + (r() - 0.5) * gap * 0.5;
      if (ink[(Math.floor(b) * width + Math.floor(a)) * 4 + 3] > 120) spots.push([(a / width) * 2 - 1, 1 - (b / height) * 2]);
    }
    const n = spots.length, home = new Float32Array(n * 2), from = new Float32Array(n * 2), turn = new Float32Array(n * 2);
    spots.forEach(([x, y], i) => {
      home.set([x, y], i * 2);
      from.set([x * 0.7 + (r() - 0.5) * 0.9, -0.55 - r() * 0.6], i * 2);
      turn.set([Math.min(1, Math.max(0, (x + 1) / 2 * 0.86 + (0.6 - y) * 0.12 + r() * 0.06)), r()], i * 2);
    });
    const geometry = new BufferGeometry();
    // Points need a position, though these are placed by the shader.
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    geometry.setAttribute('home', new BufferAttribute(home, 2));
    geometry.setAttribute('from', new BufferAttribute(from, 2));
    geometry.setAttribute('turn', new BufferAttribute(turn, 2));
    this.geometry.dispose();
    this.geometry = geometry;
    this.material.uniforms.dot.value = Math.min(26, Math.max(7, gap * 3.1)) * window.devicePixelRatio;
  }

  update(time: number, write: number, leave: number, ratio: number) {
    const { uniforms } = this.material;
    uniforms.time.value = time;
    uniforms.write.value = write;
    uniforms.leave.value = leave;
    uniforms.dot.value = Math.min(uniforms.dot.value, 26 * ratio);
    this.visible = write > 0 && leave < 1;
  }
}
