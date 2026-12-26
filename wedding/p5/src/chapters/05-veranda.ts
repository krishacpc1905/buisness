import { CylinderGeometry, DataTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector3 } from 'three';
import { Blooms, JASMINE, ORANGE } from '../kit/blooms.ts';
import { Flames } from '../kit/fire.ts';
import { Masonry, turned } from '../kit/masonry.ts';
import { ramp } from '../kit/math.ts';
import { button, caption, el, onTap, pick, show } from '../ui/page.ts';
import { wedding } from '../wedding.ts';
import { FLOOR, WALL } from '../world/house.ts';
import type { CameraKey, Chapter } from './types.ts';

/** The middle of each frame along the wall. The front door is between the third and the fourth. */
const FRAMES = [-12.4, -8.2, -4.0, 4.0, 8.2];
const PHOTO = { width: 1.2, height: 1.6 };
const HANG = FLOOR + 1.62;
/** When the guest stands in front of each photo. The longer walk past the door takes longer. */
const ARRIVE = [0.15, 0.3, 0.45, 0.67, 0.82];
const LINGER = 0.028;
const EYE = -22.95;

const walk: CameraKey[] = FRAMES.flatMap((x, i) => [-1, 1].map((s) => ({
  at: ARRIVE[i] + s * LINGER,
  position: [x + s * 0.2, HANG + 0.02, EYE] as [number, number, number],
  lookAt: [x + s * 0.2 + 0.14, HANG - 0.02, WALL] as [number, number, number],
  narrow: { position: [x + s * 0.16, HANG - 0.06, EYE + 0.22] as [number, number, number], lookAt: [x + s * 0.16, HANG - 0.22, WALL] as [number, number, number] },
})));

export const veranda: Chapter = {
  id: 'veranda',
  title: 'Our story',
  hour: 12.4,
  screens: 9,
  reach: [1, 0.5],
  camera: [
    ...walk,
    { at: 0.93, position: [13.6, HANG, -23.5], lookAt: [18, HANG, -24.6] },
    { at: 1, position: [17.4, HANG - 0.1, -24.3], lookAt: [24, 3.3, -28] },
  ],
  build({ group, pin, kit, camera, lamps, upload }) {
    const m = new Masonry();
    const blooms = new Blooms();
    const flames = new Flames(27);
    const loader = new TextureLoader();
    // Stands in until each photo arrives, so the shader is ready before the guest is.
    const blank = new DataTexture(new Uint8Array([40, 30, 22, 255]), 1, 1);
    blank.colorSpace = SRGBColorSpace;
    blank.needsUpdate = true;
    const { width: w, height: h } = PHOTO;
    const photos = FRAMES.map((x, i) => {
      const story = wedding.story[i];
      m.at(x, HANG, WALL + 0.05, 0, () => {
        // Teak, pegged at the corners with brass, round a mount of kasavu cloth.
        for (const s of [-1, 1]) {
          m.beam(kit.carved, [s * (w / 2 + 0.16), -h / 2 - 0.26, 0.05], [s * (w / 2 + 0.16), h / 2 + 0.26, 0.05], 0.15, 0.12);
          m.beam(kit.carved, [-w / 2 - 0.34, s * (h / 2 + 0.16), 0.06], [w / 2 + 0.34, s * (h / 2 + 0.16), 0.06], 0.12, 0.15);
          for (const t of [-1, 1]) m.add(kit.polished, new SphereGeometry(0.036, 12, 8), s * (w / 2 + 0.16), t * (h / 2 + 0.16), 0.13);
          m.box(kit.polished, 0.012, h + 0.05, 0.012, s * (w / 2 + 0.02), -h / 2 - 0.025, 0.05);
          m.box(kit.polished, w + 0.05, 0.012, 0.012, 0, s * (h / 2 + 0.02) - 0.006, 0.05);
        }
        m.box(kit.white, w + 0.2, h + 0.2, 0.03, 0, -h / 2 - 0.1, 0.015);
        blooms.garland(new Vector3(x - w / 2 - 0.24, HANG + h / 2 + 0.26, WALL + 0.2), new Vector3(x + w / 2 + 0.24, HANG + h / 2 + 0.26, WALL + 0.2), 0.13, 0.026, i % 2 ? ORANGE : JASMINE);
      });
      const material = new MeshBasicMaterial({ map: blank, toneMapped: false });
      loader.load(`${import.meta.env.BASE_URL}photos/${story.photo}`, (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
        // Sent to the graphics chip now, not in the middle of a scroll.
        upload(texture);
        material.map = texture;
      });
      const mesh = new Mesh(new PlaneGeometry(w, h), material);
      mesh.position.set(x, HANG, WALL + 0.085);
      mesh.userData.index = i;
      group.add(mesh);
      return { mesh, material };
    });

    // Hanging lamps between the photos, each on its chain.
    const bowl = turned([[0.001, 0], [0.05, 0.01], [0.09, 0.05], [0.15, 0.08], [0.16, 0.1], [0.13, 0.095], [0.05, 0.085], [0.02, 0.12], [0.035, 0.16], [0.012, 0.2], [0.001, 0.26]], 18, false, 2);
    const hung = [-10.3, -6.1, 6.1, 10.2, 14.4];
    for (const x of hung) {
      const y = FLOOR + 1.98, z = -24.9;
      m.add(kit.polished, bowl, x, y, z);
      m.add(kit.polished, new CylinderGeometry(0.006, 0.006, 0.85, 5), x, y + 0.67, z);
      for (let k = 0; k < 6; k++) m.add(kit.polished, new TorusGeometry(0.018, 0.005, 5, 10), x, y + 0.3 + k * 0.14, z, k % 2 ? 0 : Math.PI / 2);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.6;
        flames.light(x + Math.cos(a) * 0.145, y + 0.1, z + Math.sin(a) * 0.145, 0.052);
      }
    }
    // The lamp in the hall behind the front door.
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      flames.light(Math.cos(a) * 0.19, FLOOR + 0.82, WALL - 2.5 + Math.sin(a) * 0.19, 0.075);
    }
    // Seats of polished wood between the pillars, where nobody walks through.
    for (const x of [-6.15, -2.05 - 0.1, 6.15, 10.25]) {
      m.box(kit.carved, 3.5, 0.08, 0.62, x, FLOOR + 0.44, -22.2);
      for (const s of [-1, 1]) m.box(kit.carved, 0.1, 0.44, 0.5, x + s * 1.5, FLOOR, -22.2);
    }
    blooms.finish(group);
    m.finish(group, false);
    group.add(flames);
    const glow = [...hung.map((x) => new Vector3(x, FLOOR + 2.0, -24.5)), new Vector3(0, FLOOR + 1.3, WALL - 2)].map((at) => lamps.add(at, '#ffb468', 6.5));

    // The photo viewer.
    const viewer = el('dialog', 'viewer card');
    viewer.setAttribute('aria-label', 'Our story');
    const picture = el('img');
    const heading = el('h2', 'big');
    const words = el('p', 'text');
    const row = el('div', 'row');
    let open = 0;
    const turnTo = (i: number) => {
      open = (i + FRAMES.length) % FRAMES.length;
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

    const title = caption(pin, 'high', [['title', 'The long veranda'], ['text', 'Five pictures, hung out of the rain.']], -0.06, 0.08);
    const captions = wedding.story.map((story, i) => caption(pin, 'low', [['big', story.title], ['text', story.line]], ARRIVE[i] - 0.062, ARRIVE[i] + 0.062));
    const dock = el('div', 'dock');
    let near = 0;
    dock.append(button('chip', 'Open this photo', () => view(near)));
    pin.append(dock);
    onTap(pin, (event) => {
      const hit = pick(event, camera, photos.map((photo) => photo.mesh))[0];
      if (hit) view(hit.object.userData.index as number);
    });

    return ({ p }) => {
      const present = ramp(-0.25, 0.05, p) * (1 - ramp(0.98, 1.2, p));
      glow.forEach((lamp) => { lamp.intensity = 3.4 * present; });
      near = 0;
      photos.forEach(({ mesh, material }, i) => {
        const away = Math.abs(mesh.position.x - camera.position.x);
        if (away < Math.abs(photos[near].mesh.position.x - camera.position.x)) near = i;
        // The photo in front of the guest is the brightest.
        material.color.setScalar(0.96 - 0.46 * ramp(1.2, 4.2, away));
      });
      title(p);
      captions.forEach((update) => update(p));
      show(dock, ARRIVE.some((at) => Math.abs(p - at) < 0.062));
    };
  },
};
