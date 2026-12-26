import {
  AdditiveBlending, CanvasTexture, CapsuleGeometry, ConeGeometry, DataTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  RedFormat, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadHand } from '../kit/hand.ts';
import { Masonry } from '../kit/masonry.ts';
import { clamp, ease, ramp } from '../kit/math.ts';
import { blockPrint, brocade, jali } from '../kit/textures.ts';
import { caption, el, pick, show } from '../ui/page.ts';
import { initials } from '../wedding.ts';
import { GROUND, room } from '../world/palace.ts';
import type { Chapter } from './types.ts';

// The part of the hand the henna covers, in the hand's own metres.
const AREA = { x: -0.075, z: -0.17, width: 0.17, depth: 0.25 };
const GRID = { x: 68, z: 100 };
const TOP = GROUND + 0.62;

/** Paints the henna design once. Brown ink in the red channel; the initial alone in the green one. */
function design(initial: string, mirrored: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1506;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / AREA.width;
  c.setTransform(scale, 0, 0, scale, -AREA.x * scale, -AREA.z * scale);
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = c.fillStyle = '#f00';
  c.lineCap = c.lineJoin = 'round';
  const line = (width: number, draw: () => void) => { c.lineWidth = width; c.beginPath(); draw(); c.stroke(); };
  const petal = (x: number, z: number, angle: number, length: number, wide: number, fill: boolean) => {
    c.save();
    c.translate(x, z);
    c.rotate(angle);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(wide, -length * 0.35, wide * 0.7, -length * 0.8, 0, -length);
    c.bezierCurveTo(-wide * 0.7, -length * 0.8, -wide, -length * 0.35, 0, 0);
    if (fill) c.fill();
    else { c.lineWidth = 0.0007; c.stroke(); }
    c.restore();
  };
  // The mandala in the palm.
  const [mx, mz] = [0.001, 0.0];
  const ring = (radius: number, width: number) => line(width, () => c.arc(mx, mz, radius, 0, 7));
  ring(0.0105, 0.0009);
  ring(0.012, 0.0005);
  const petals = (n: number, from: number, length: number, wide: number, fill: boolean, turn = 0) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + turn) / n) * Math.PI * 2;
      petal(mx + Math.sin(a) * from, mz - Math.cos(a) * from, a, length, wide, fill);
    }
  };
  petals(12, 0.0125, 0.0075, 0.0026, true);
  ring(0.0212, 0.0006);
  petals(16, 0.0215, 0.0068, 0.0034, false);
  petals(16, 0.0215, 0.0036, 0.0015, true);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    c.beginPath();
    c.arc(mx + Math.sin(a) * 0.0305, mz - Math.cos(a) * 0.0305, 0.0008, 0, 7);
    c.fill();
  }
  // Vine up to the fingers and down to the wrist.
  for (const [x, z, a, s] of [[-0.024, 0.034, 2.5, 1], [0.024, 0.036, -2.5, 1], [0.0, 0.043, 3.14, 1.1], [-0.031, -0.026, -0.6, 0.8], [0.034, -0.024, 0.7, 0.8]]) {
    petal(x, z, a, 0.018 * s, 0.009 * s, false);
    petal(x, z, a, 0.0125 * s, 0.0055 * s, false);
    petal(x, z, a, 0.007 * s, 0.003 * s, true);
  }
  for (const z of [0.056, 0.0585, 0.0705, 0.073]) line(0.0008, () => { c.moveTo(-0.05, z); c.quadraticCurveTo(0, z + 0.004, 0.06, z); });
  for (let x = -0.045; x < 0.05; x += 0.0052) {
    petal(x, 0.0705, 0, 0.0105, 0.0026, false);
    petal(x, 0.0705, 0, 0.005, 0.0014, true);
  }
  // Each finger: a dipped tip, bands, and a chain of leaves.
  for (const [x, z, lean, length] of [[0.0285, -0.044, 0.13, 0.098], [0.0093, -0.05, 0.03, 0.107], [-0.0105, -0.047, -0.07, 0.1], [-0.0285, -0.038, -0.2, 0.079]]) {
    c.save();
    c.translate(x, z);
    c.rotate(lean);
    c.fillRect(-0.013, -length - 0.012, 0.026, 0.031);
    for (const at of [0.024, 0.0265, 0.029]) line(0.0009, () => { c.moveTo(-0.013, -length + at); c.quadraticCurveTo(0, -length + at + 0.003, 0.013, -length + at); });
    for (let at = 0.006; at < length - 0.036; at += 0.0078) {
      petal(0, -at, 0.75, 0.0085, 0.0024, true);
      petal(0, -at, -0.75, 0.0085, 0.0024, true);
    }
    line(0.0007, () => { c.moveTo(0, -0.002); c.lineTo(0, -length + 0.03); });
    line(0.0009, () => { c.moveTo(-0.013, 0); c.quadraticCurveTo(0, 0.004, 0.013, 0); });
    c.restore();
  }
  // Thumb: net and a dipped tip.
  c.save();
  c.translate(0.055, 0.002);
  c.rotate(0.42);
  c.fillRect(-0.016, -0.075, 0.034, 0.032);
  for (let i = 0; i < 9; i++) {
    line(0.0006, () => { c.moveTo(-0.018, -0.036 + i * 0.006); c.lineTo(0.018, -0.052 + i * 0.006); });
    line(0.0006, () => { c.moveTo(-0.018, -0.052 + i * 0.006); c.lineTo(0.018, -0.036 + i * 0.006); });
  }
  c.restore();
  // The lines of the palm and the finger joints go in the blue channel: they are skin, not henna.
  c.strokeStyle = '#00f';
  line(0.0013, () => { c.moveTo(-0.036, -0.021); c.bezierCurveTo(-0.018, -0.012, 0.006, -0.017, 0.017, -0.041); });
  line(0.0013, () => { c.moveTo(0.038, -0.024); c.bezierCurveTo(0.016, -0.02, -0.008, -0.004, -0.028, 0.013); });
  line(0.0015, () => { c.moveTo(0.037, -0.027); c.bezierCurveTo(0.006, -0.012, 0.0, 0.026, 0.009, 0.05); });
  for (const [x, z, lean, bones] of [[0.0285, -0.044, 0.13, [0.006, 0.046, 0.075]], [0.0093, -0.05, 0.03, [0.005, 0.05, 0.083]], [-0.0105, -0.047, -0.07, [0.005, 0.047, 0.077]], [-0.0285, -0.038, -0.2, [0.004, 0.037, 0.059]]] as const) {
    for (const at of bones) line(0.0011, () => {
      const [px, pz] = [x + Math.sin(lean) * at, z - Math.cos(lean) * at];
      c.moveTo(px - 0.008, pz - 0.001);
      c.quadraticCurveTo(px, pz + 0.0012, px + 0.008, pz - 0.001);
    });
  }
  c.fillStyle = '#ff0';
  c.textAlign = 'center';
  // Tiny type is unreliable, so the letter is drawn large and scaled down.
  c.save();
  c.translate(mx, mz + 0.0057);
  c.scale(mirrored ? -0.0001 : 0.0001, 0.0001);
  c.font = '600 160px Cinzel, Georgia, serif';
  c.strokeStyle = '#ff0';
  c.lineWidth = 9;
  c.strokeText(initial, 0, 0);
  c.fillText(initial, 0, 0);
  c.restore();
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.anisotropy = 8;
  return texture;
}

/** How far the henna has come at every point of one palm: 0 bare, then wet, then 1 dry. */
class Stain {
  readonly amount = new Uint8Array(GRID.x * GRID.z);
  readonly texture = new DataTexture(this.amount, GRID.x, GRID.z, RedFormat);
  #touched = new Uint8Array(GRID.x * GRID.z);
  #order = new Float32Array(GRID.x * GRID.z);
  #exact = new Float32Array(GRID.x * GRID.z);
  found = false;

  constructor() {
    this.texture.magFilter = this.texture.minFilter = LinearFilter;
    this.texture.flipY = false;
    for (let i = 0; i < this.#order.length; i++) {
      const x = AREA.x + ((i % GRID.x) / GRID.x) * AREA.width;
      const z = AREA.z + (Math.floor(i / GRID.x) / GRID.z) * AREA.depth;
      // The fingers first, then the wrist, and the heart of the mandala last.
      this.#order[i] = 1 - clamp(Math.hypot(x, z) / 0.155);
    }
  }

  touch(x: number, z: number) {
    const cx = ((x - AREA.x) / AREA.width) * GRID.x;
    const cz = ((z - AREA.z) / AREA.depth) * GRID.z;
    const r = 4.6;
    for (let j = Math.max(0, Math.floor(cz - r)); j < Math.min(GRID.z, cz + r); j++) for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(GRID.x, cx + r); i++) {
      if (Math.hypot(i - cx, j - cz) < r) this.#touched[j * GRID.x + i] = 1;
    }
    if (Math.hypot(x, z) < 0.013) this.found = true;
  }

  update(progress: number, dt: number) {
    let changed = false;
    for (let i = 0; i < this.#exact.length; i++) {
      const wanted = this.#touched[i] || this.#order[i] < progress ? 1 : 0;
      const before = this.#exact[i];
      if (before === wanted) continue;
      this.#exact[i] = wanted ? Math.min(1, before + dt / 3.4) : Math.max(0, before - dt / 0.8);
      this.amount[i] = this.#exact[i] * 255;
      changed = true;
    }
    if (changed) this.texture.needsUpdate = true;
  }

  clear() { this.#touched.fill(0); this.found = false; }
}

export const mehendi: Chapter = {
  id: 'mehendi',
  title: 'Mehendi',
  hour: 9.75,
  screens: 5,
  daylight: [[0, 1], [0.12, 1], [0.24, 0.62], [1, 0.45]],
  reach: [0.7, 0.4],
  camera: [
    { at: 0.13, position: [0.2, 3.35, -25.6], lookAt: [0, 3.1, -34] },
    { at: 0.3, position: [0, 3.0, -32.35], lookAt: [0, 2.2, -33.5], narrow: { position: [0, 3.22, -32.3] } },
    { at: 0.4, position: [0, 2.74, -33.08], lookAt: [0, 2.26, -33.5], narrow: { position: [0, 2.86, -33.0], lookAt: [0, 2.25, -33.49] } },
    { at: 0.78, position: [0, 2.72, -33.1], lookAt: [0, 2.26, -33.5], narrow: { position: [0, 2.84, -33.02], lookAt: [0, 2.25, -33.49] } },
    { at: 1, position: [-3.4, 3.35, -32], lookAt: [-9, 3.4, -32] },
  ],
  build({ group, pin, kit, camera, sound, lamps }) {
    const m = new Masonry();
    const bounds = { x0: -5, x1: 5, z0: -39, z1: -28.5, floor: GROUND, height: 5 };
    room(m, kit, bounds, { south: 0, west: -32 }, { wall: kit.trim, floor: kit.roomFloor, ceiling: kit.trim });
    // Pierced windows on the east and north walls, bright with the morning behind them.
    const screen = jali();
    screen.repeat.set(3, 4);
    const light = new MeshBasicMaterial({ color: '#fff0cf' });
    const pierced = new MeshStandardMaterial({ color: '#efe4d2', alphaMap: screen, alphaTest: 0.5, roughness: 0.8 });
    const window_ = (x: number, z: number, turn: number) => m.at(x, GROUND + 1, z, turn, () => {
      m.add(light, new PlaneGeometry(1.7, 2.7), 0, 1.35, 0.02);
      for (const s of [-1, 1]) m.box(kit.honey, 0.16, 2.95, 0.16, s * 0.93, -0.12, 0.06);
      for (const y of [-0.16, 2.7]) m.box(kit.honey, 2.02, 0.16, 0.18, 0, y, 0.06);
    });
    const lattice = (x: number, z: number, turn: number) => {
      const mesh = new Mesh(new PlaneGeometry(1.7, 2.7), pierced);
      mesh.position.set(x, GROUND + 2.35, z);
      mesh.rotation.y = turn;
      group.add(mesh);
    };
    for (const z of [-31, -34, -37]) { window_(5, z, -Math.PI / 2); lattice(4.92, z, -Math.PI / 2); }
    for (const x of [-3, 0, 3]) { window_(x, -39, 0); lattice(x, -38.92, 0); }
    // The rug, the bolsters and the cushion.
    const print = blockPrint('#efe3d2', '#8e1526', '#1f3058');
    print.repeat.set(4.5, 4.5);
    const cloth = new MeshStandardMaterial({ map: print, roughness: 0.95 });
    m.box(cloth, 5.4, 0.04, 4.6, 0, GROUND, -34.3);
    m.add(kit.velvet, new RoundedBoxGeometry(1.75, 0.5, 1.15, 6, 0.2), 0, GROUND + 0.33, -33.55);
    const gilt = brocade();
    gilt.repeat.set(3.4, 3.4);
    const spread = new MeshStandardMaterial({ map: gilt, color: '#a8848a', roughness: 0.62 });
    m.add(spread, new RoundedBoxGeometry(0.92, 0.506, 1.158, 6, 0.2), 0, GROUND + 0.33, -33.55);
    const roll = new CapsuleGeometry(0.21, 1.1, 8, 20).rotateZ(Math.PI / 2);
    const silk = new MeshStandardMaterial({ color: '#d99a2c', roughness: 0.55 });
    m.add(silk, roll, -1.9, GROUND + 0.25, -35.2, 0.5);
    m.add(silk, roll, 1.9, GROUND + 0.25, -35.2, -0.5);
    m.finish(group);

    // Light falling through the screens onto the floor and the cushion.
    const pattern = jali();
    pattern.repeat.set(2, 3);
    const spill = new MeshBasicMaterial({ color: '#ffdca0', alphaMap: invert(pattern), transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false });
    for (const z of [-31, -34, -37]) {
      const patch = new Mesh(new PlaneGeometry(1.7, 3.1), spill);
      patch.rotation.set(-Math.PI / 2, 0, 0.55);
      patch.position.set(2.7, GROUND + 0.055, z + 0.5);
      group.add(patch);
    }
    const morning = lamps.add(new Vector3(1.7, GROUND + 2.6, -33.4), '#ffdcae', 9);
    const bounce = lamps.add(new Vector3(-1.4, GROUND + 2.1, -32.7), '#ffc890', 7);

    // Her hands.
    const stains = [new Stain(), new Stain()];
    const glints = [{ value: 0 }, { value: 0 }];
    const hands: Mesh[] = [];
    const cone = new Mesh(new ConeGeometry(0.0095, 0.1, 24).rotateX(Math.PI), new MeshStandardMaterial({ color: '#c98f3e', metalness: 0.85, roughness: 0.38 }));
    cone.castShadow = true;
    group.add(cone);
    void Promise.all([loadHand(), document.fonts.load('600 16px Cinzel')]).then(([shape]) => {
      for (const side of [0, 1]) {
        const s = side ? 1 : -1;
        const holder = new Group();
        const skin = new MeshStandardMaterial({ color: '#c98a62', roughness: 0.58 });
        const art = { value: design(initials[side], side === 0) };
        const stain = { value: stains[side].texture };
        skin.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, { art, stain, glint: glints[side] });
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vPalm;\nvarying float vFace;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
              vPalm = (position.xz - vec2(${AREA.x}, ${AREA.z})) / vec2(${AREA.width}, ${AREA.depth});
              vFace = normal.y;`);
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vPalm;\nvarying float vFace;\nuniform sampler2D art, stain;\nuniform float glint;')
            .replace('#include <color_fragment>', `#include <color_fragment>
              // Skin is rosier and paler on the palm than on the back of the hand.
              diffuseColor.rgb *= mix(vec3(0.82, 0.72, 0.68), vec3(1.12, 1.04, 0.98), smoothstep(-0.3, 0.7, vFace));
              vec4 ink = texture2D(art, vPalm);
              float come = texture2D(stain, vPalm).r;
              diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72, 0.5, 0.42), ink.b * 0.55 * smoothstep(0.0, 0.5, vFace));
              float inside = step(0.0, vPalm.x) * step(vPalm.x, 1.0) * step(0.0, vPalm.y) * step(vPalm.y, 1.0) * smoothstep(-0.15, 0.2, vFace);
              // The line grows from a hairline, sits dark and wet, then dries to orange-brown.
              float grow = smoothstep(0.02, 0.3, come);
              float covered = smoothstep(1.0 - grow * 0.62, 1.12 - grow * 0.62, ink.r) * inside * step(0.01, come);
              float dry = smoothstep(0.35, 1.0, come);
              vec3 henna = mix(vec3(0.045, 0.02, 0.012), vec3(0.31, 0.075, 0.022), dry);
              diffuseColor.rgb = mix(diffuseColor.rgb, henna, covered * mix(0.97, 0.86, dry));`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.16, covered * (1.0 - dry));')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.6, 0.15) * ink.g * inside * glint;');
        };
        skin.customProgramCacheKey = () => 'henna';
        const hand = new Mesh(shape, skin);
        hand.castShadow = hand.receiveShadow = true;
        hand.scale.x = s; // The left hand is the right one mirrored.
        hand.userData.side = side;
        hands.push(hand);
        holder.add(hand);
        // Bangles, red and ivory with gold between.
        const bracelets = new Masonry();
        const red = new MeshStandardMaterial({ color: '#8c0f1e', roughness: 0.25 });
        const ivory = new MeshStandardMaterial({ color: '#f6ecd9', roughness: 0.3 });
        for (let i = 0; i < 15; i++) {
          const z = 0.085 + i * 0.0088;
          const radius = 0.031 + i * 0.00036;
          const material = i % 7 === 0 ? kit.gold : i % 3 === 1 ? ivory : red;
          bracelets.add(material, new TorusGeometry(radius, material === kit.gold ? 0.0047 : 0.0041, 10, 40).scale(1.02, 0.86, 1), 0, -0.003, z);
        }
        const sleeve = new MeshStandardMaterial({ color: '#b1233a', roughness: 0.6 });
        bracelets.add(sleeve, new CapsuleGeometry(0.046, 0.1, 6, 24).rotateX(Math.PI / 2), 0, -0.004, 0.28);
        bracelets.finish(holder);
        holder.position.set(s * 0.087, TOP + 0.045, -33.5);
        holder.rotation.set(0.05, -s * 0.1, s * 0.06);
        group.add(holder);
        holder.updateMatrixWorld(true);
      }
    });

    const title = caption(pin, 'top', [['caps', 'Chapter three'], ['title', 'Mehendi']], 0.12, 0.34);
    const recipe = caption(pin, 'top', [['big', 'The henna is mixed with rose water and a little lemon.']], 0.36, 0.5);
    const asks = caption(pin, 'top', [['big', 'Our initials hide in it. Can you find them?']], 0.51, 0.8);
    const found = caption(pin, 'top', [['big', `Found them: ${initials[0]} & ${initials[1]}, hidden in the mandalas.`]], 0, 1);
    const dock = el('div', 'dock');
    dock.append(el('p', 'chip', 'Trace her palms to draw the henna'));
    pin.append(dock);

    const rest = new Vector3(0.0, TOP + 0.16, -33.46);
    const goal = rest.clone();
    let working = false;
    let playing = false;
    let traced = 0;
    const trace = (event: { clientX: number; clientY: number }) => {
      const hit = playing ? pick(event, camera, hands)[0] : undefined;
      if (!hit) return false;
      const local = hit.object.worldToLocal(hit.point.clone());
      stains[hit.object.userData.side as number].touch(local.x, local.z);
      goal.copy(hit.point);
      working = true;
      traced++;
      return true;
    };
    pin.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') working = trace(event); });
    // A finger that lands on a palm draws. Anywhere else it scrolls the page.
    let drawing = false;
    pin.addEventListener('touchstart', (event) => {
      drawing = event.touches.length === 1 && trace(event.touches[0]);
      if (drawing) event.preventDefault();
    }, { passive: false });
    pin.addEventListener('touchmove', (event) => {
      if (!drawing) return;
      event.preventDefault();
      trace(event.touches[0]);
    }, { passive: false });
    for (const type of ['touchend', 'touchcancel'] as const) pin.addEventListener(type, () => { drawing = working = false; });

    let told = false;
    return ({ p, dt, time }) => {
      playing = p > 0.26 && p < 0.86;
      if (p < 0) { stains.forEach((stain) => stain.clear()); told = false; traced = 0; }
      const progress = ramp(0.34, 0.76, p) * 1.05;
      stains.forEach((stain) => stain.update(progress, dt));
      const both = stains.every((stain) => stain.found);
      if (both && !told) { told = true; sound.bell(0.4, 0.5); }
      glints.forEach((glint, i) => { glint.value = ease(glint.value, stains[i].found ? 1.1 + Math.sin(time * 3 + i) * 0.4 : 0, 4, dt); });
      if (!working) goal.set(rest.x + Math.sin(time * 0.8) * 0.012, rest.y, rest.z);
      cone.position.lerp(new Vector3(goal.x + 0.015, goal.y + 0.046, goal.z + 0.018), 1 - Math.exp(-dt * 14));
      cone.rotation.set(0.36, 0, -0.32);
      cone.visible = p < 0.8;
      const present = ramp(0.0, 0.2, p) * (1 - ramp(1.0, 1.25, p));
      morning.intensity = 9 * present;
      bounce.intensity = 3.4 * present;
      title(p); recipe(p); asks(told ? 2 : p); found(told && p < 0.86 ? 0.5 : 2);
      show(dock, p > 0.32 && p < 0.72 && traced < 40);
    };
  },
};

/** Swaps stone and holes, so the light falls where the screen is open. */
function invert(texture: CanvasTexture) {
  const canvas = texture.image as HTMLCanvasElement;
  const c = canvas.getContext('2d')!;
  c.globalCompositeOperation = 'difference';
  c.fillStyle = '#fff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  texture.needsUpdate = true;
  return texture;
}
