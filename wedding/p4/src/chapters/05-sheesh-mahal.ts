import { CylinderGeometry, DataTexture, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShapeGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { archFrame, archShape, Masonry, turned } from '../kit/masonry.ts';
import { clamp, ease, ramp } from '../kit/math.ts';
import { createMosaic } from '../kit/mosaic.ts';
import { button, caption, el, onDrag, onTap, pick, pointer, show } from '../ui/page.ts';
import { wedding } from '../wedding.ts';
import { GROUND, room } from '../world/palace.ts';
import type { CameraKey, Chapter } from './types.ts';

const MIRRORS = [-12, -15.5, -19, -22.5, -26];
const WALL = -37;
const PHOTO = { width: 1.42, height: 2.05, spring: 1.35 };
/** When the camera is level with each mirror. */
const middle = (i: number) => 0.2125 + i * 0.142;
const BEFORE = 0.06;
const AFTER = 0.065;

// The camera never stops here. It slows as it passes a photo and moves on, so scrolling feels like one glide.
const visits: CameraKey[] = MIRRORS.flatMap((mirror, i) => [-1, 1].map((s) => [mirror - s * 0.9, middle(i) + s * 0.042]).map(([x, at]) => ({
  at,
  position: [x + 1.55, 3.3, -32.5],
  lookAt: [x + 0.95, 3.72, WALL],
  narrow: { position: [x + 0.15, 3.25, -32.6], lookAt: [x, 3.02, WALL] },
}) satisfies CameraKey));

export const sheeshMahal: Chapter = {
  id: 'sheesh-mahal',
  title: 'Our story',
  hour: 11.25,
  screens: 10,
  daylight: [[0, 0.45], [0.1, 0.1], [0.92, 0.1], [1, 0.5]],
  reach: [0.45, 0.25],
  camera: [
    { at: 0.09, position: [-8.6, 3.35, -32.1], lookAt: [-20, 3.5, -34.6] },
    ...visits,
    { at: 0.93, position: [-28.4, 3.35, -32], lookAt: [-31, 3.4, -32.8] },
  ],
  build({ group, pin, kit, camera, lamps, narrow, calm, upload }) {
    const m = new Masonry();
    const mosaic = createMosaic();
    const dark = new MeshStandardMaterial({ color: '#6b5a50', roughness: 0.6 });
    const hall = { x0: -29, x1: -9, z0: WALL, z1: -28.6, floor: GROUND, height: 5.4 };
    room(m, kit, hall, { east: -32, west: -32 }, { wall: mosaic, floor: dark, ceiling: mosaic });
    // The short passage from the mehendi chamber.
    for (const z of [-30.75, -33.25]) m.box(kit.trim, 4.2, 4.4, 0.3, -7, GROUND, z);
    m.box(kit.roomFloor, 4.2, 0.2, 2.6, -7, GROUND - 0.2, -32);
    m.box(kit.trim, 4.2, 0.2, 2.6, -7, GROUND + 4.3, -32);
    // A carved dado and gilded ribs between the panels.
    for (const [z, turn] of [[WALL, 0], [-28.6, Math.PI]] as const) {
      m.at(-19, GROUND, z, turn, () => {
        m.box(dark, 20, 1.05, 0.14, 0, 0, 0.07);
        m.box(kit.gold, 20, 0.07, 0.2, 0, 1.05, 0.08);
        m.box(kit.gold, 20, 0.1, 0.22, 0, 4.5, 0.08);
        for (let i = 0; i < 11; i++) {
          m.add(kit.shade, archFrame(1.1, 0.72, 0.42, 0.05, 0.03), -8.75 + i * 1.75, 0.14, 0.14);
        }
        for (let i = 0; i <= 5; i++) {
          m.box(dark, 0.34, 3.5, 0.2, -8.75 + i * 3.5, 1.05, 0.08);
          m.box(kit.gold, 0.05, 3.3, 0.06, -8.75 + i * 3.5, 1.15, 0.19);
          m.box(kit.gold, 0.48, 0.24, 0.28, -8.75 + i * 3.5, 4.2, 0.12);
        }
      });
    }
    const flames = new Flames(12);
    const loader = new TextureLoader();
    // Stands in until each photo arrives, so the shader is ready before the guest is.
    const blank = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    blank.colorSpace = SRGBColorSpace;
    blank.needsUpdate = true;
    const photos = MIRRORS.map((x, i) => {
      const story = wedding.story[i];
      m.at(x, GROUND + 1.38, WALL + 0.06, 0, () => {
        m.add(kit.gold, archFrame(PHOTO.width, PHOTO.height, PHOTO.spring, 0.17, 0.12));
        m.box(kit.gold, PHOTO.width + 0.42, 0.17, 0.22, 0, -0.17, 0.05);
        m.box(kit.gold, 0.2, 0.26, 0.14, 0, PHOTO.height + 0.14, 0.07);
      });
      const shape = new ShapeGeometry(archShape(PHOTO.width, PHOTO.height, PHOTO.spring));
      const uv = shape.getAttribute('uv');
      const spot = shape.getAttribute('position');
      // Fills the arch with the middle of a 3:4 photo.
      const cover = Math.max(PHOTO.width / 0.75, PHOTO.height + 0.03);
      for (let k = 0; k < uv.count; k++) uv.setXY(k, spot.getX(k) / (cover * 0.75) + 0.5, spot.getY(k) / cover);
      const material = new MeshBasicMaterial({ color: '#000000', map: blank, toneMapped: false });
      material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSilver;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSilver = uv;');
        // Old silvered glass: warm, and dark toward the edges.
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSilver;').replace('#include <opaque_fragment>', `
          vec2 edge = (vSilver - 0.5) * 2.0;
          outgoingLight *= mix(vec3(1.05, 0.98, 0.86), vec3(0.34, 0.22, 0.13), smoothstep(0.62, 1.12, max(abs(edge.x) * 1.0, abs(edge.y))));
          #include <opaque_fragment>`);
      };
      loader.load(`${import.meta.env.BASE_URL}photos/${story.photo}`, (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
        // Sent to the graphics chip now, not in the middle of a scroll.
        upload(texture);
        material.map = texture;
      });
      const mesh = new Mesh(shape, material);
      mesh.position.set(x, GROUND + 1.38, WALL + 0.09);
      mesh.userData.index = i;
      group.add(mesh);
      for (const s of [-0.62, 0.62]) {
        m.add(kit.brass, turned([[0.001, 0], [0.045, 0.01], [0.06, 0.05], [0.001, 0.045]], 12), x + s, GROUND + 1.12, WALL + 0.24);
        flames.light(x + s, GROUND + 1.17, WALL + 0.24, 0.07);
      }
      return { mesh, material };
    });
    m.finish(group, false);

    // The guest's own candle, in a brass holder.
    const holder = new Group();
    const c = new Masonry();
    c.add(kit.brass, turned([[0.001, 0.012], [0.06, 0.01], [0.085, 0.03], [0.088, 0.034], [0.06, 0.018], [0.018, 0.022], [0.012, 0.05], [0.017, 0.075], [0.011, 0.1], [0.012, 0.125], [0.024, 0.14], [0.001, 0.14]], 28));
    c.add(kit.brass, new TorusGeometry(0.028, 0.004, 8, 24), 0.1, 0.045, 0);
    c.add(new MeshStandardMaterial({ color: '#f6dcae', roughness: 0.6, emissive: '#ff9a40', emissiveIntensity: 0.4 }), new CylinderGeometry(0.0125, 0.0135, 0.105, 16), 0, 0.19, 0);
    c.finish(holder, false);
    group.add(holder);
    const own = flames.light(0, 0, 0, 0.036);
    group.add(flames);
    const candle = lamps.add(new Vector3(), '#ffb566', 13);
    const sconces = [-13.7, -24.3].map((x) => lamps.add(new Vector3(x, GROUND + 3.4, -31), '#ff9a48', 12));

    // The photo viewer.
    const viewer = el('dialog', 'viewer card');
    viewer.setAttribute('aria-label', 'Our story');
    const picture = el('img');
    const heading = el('h2', 'big');
    const words = el('p', 'text');
    const row = el('div', 'row');
    let open = 0;
    const turnTo = (i: number) => {
      open = (i + MIRRORS.length) % MIRRORS.length;
      const story = wedding.story[open];
      picture.src = `${import.meta.env.BASE_URL}photos/${story.photo}`;
      picture.alt = `${wedding.first} and ${wedding.second}: ${story.title}`;
      heading.textContent = story.title;
      words.textContent = story.line;
    };
    row.append(button('chip', 'Previous', () => turnTo(open - 1)), button('chip', 'Close', () => viewer.close()), button('chip', 'Next', () => turnTo(open + 1)));
    viewer.append(picture, heading, words, row);
    viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
    document.body.append(viewer);
    const view = (i: number) => { turnTo(i); viewer.showModal(); };

    const title = caption(pin, 'top', [['caps', 'Chapter four'], ['title', 'Our Story']], 0.03, 0.125);
    const numbers = ['one', 'two', 'three', 'four', 'five'];
    const captions = wedding.story.map((story, i) =>
      caption(pin, 'low side', [['caps', `Memory ${numbers[i]}`], ['big', story.title], ['text', story.line]], middle(i) - BEFORE, middle(i) + AFTER));
    const dock = el('div', 'dock');
    let near = 0;
    dock.append(button('chip', 'Open this memory', () => view(near)));
    pin.append(dock);
    onTap(pin, (event) => {
      const hit = pick(event, camera, photos.map((photo) => photo.mesh))[0];
      if (hit) view(hit.object.userData.index as number);
    });

    // The candle follows the mouse, or a finger dragged across the screen.
    const hold = { x: 0, y: 0 };
    onDrag(pin, (dx, dy, event) => {
      if (event.pointerType === 'mouse') return;
      hold.x = clamp(hold.x + (dx / window.innerWidth) * 2.4, -1, 1);
      hold.y = clamp(hold.y + (dy / window.innerHeight) * 1.6, -1, 1);
    });
    const at = new Vector3();
    const place = new Vector3();
    return ({ p, dt, time }) => {
      const upright = narrow();
      const mouse = pointer.x !== 0 || pointer.y !== 0;
      const x = mouse ? pointer.x : hold.x;
      const y = mouse ? pointer.y : hold.y;
      place.set(upright ? 0.12 + x * 0.12 : 0.2 + x * 0.3, (upright ? -0.44 : -0.36) - y * 0.12, -0.95);
      const sway = calm() ? 0 : Math.sin(time * 1.6) * 0.004;
      at.x = ease(at.x, place.x, 6, dt);
      at.y = ease(at.y, place.y + sway, 6, dt);
      at.z = place.z;
      camera.updateMatrixWorld();
      holder.position.copy(at).applyMatrix4(camera.matrixWorld);
      holder.rotation.y = camera.rotation.y;
      const present = p > 0.02 && p < 0.95;
      holder.visible = present;
      flames.move(own, holder.position.x, holder.position.y + 0.236, holder.position.z);
      flames.setLit(own, present ? 1 : 0);
      candle.position.copy(holder.position);
      candle.position.y += 0.34;
      candle.intensity = present ? (4.6 + Math.sin(time * 9) * 0.22 + Math.sin(time * 23) * 0.12) * ramp(0.02, 0.09, p) * (1 - ramp(0.9, 0.95, p)) : 0;
      sconces.forEach((lamp) => { lamp.intensity = 4.4 * ramp(-0.1, 0.1, p) * (1 - ramp(0.95, 1.1, p)); });
      near = 0;
      photos.forEach(({ mesh, material }, i) => {
        const distance = Math.hypot(mesh.position.x - camera.position.x, mesh.position.z - camera.position.z);
        if (Math.abs(mesh.position.x - camera.position.x) < Math.abs(photos[near].mesh.position.x - camera.position.x)) near = i;
        const glow = material.map !== blank ? 0.2 + 0.72 * (1 - ramp(4.2, 7.5, distance)) : 0;
        material.color.setScalar(glow);
      });
      title(p);
      captions.forEach((update) => update(p));
      show(dock, p > middle(0) - BEFORE && p < middle(4) + AFTER);
    };
  },
};
