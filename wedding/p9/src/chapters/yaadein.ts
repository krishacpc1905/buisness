import { BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Shape, SRGBColorSpace, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { Garlands } from '../kit/garland.ts';
import { lampShape, Masonry, pillarShape } from '../kit/masonry.ts';
import { ease, mix, ramp } from '../kit/math.ts';
import { button, el, onTap, pick, show } from '../ui/page.ts';
import { wedding } from '../wedding.ts';
import { ARCADE as A } from '../world/plan.ts';
import type { Chapter } from './types.ts';

const photos = wedding.photos, count = photos.length, z = (i: number) => A.from - i * A.step, WIDE = 1.62, TALL = 2.16, MIDDLE = A.base + 1.92;
/** The stretch of the chapter in which the guest walks past the photographs. */
const FIRST = 0.12, LAST = 0.88, when = (i: number) => mix(FIRST, LAST, count > 1 ? i / (count - 1) : 0);

/** One arch of the arcade, with the lobes that Mughal and Awadhi builders gave it. */
function archway() {
  const w = A.step / 2, shape = new Shape(), foot = 2.72, inner = w - 0.2, lobes = 7;
  shape.moveTo(-w, foot); shape.lineTo(-w, 4.55); shape.lineTo(w, 4.55); shape.lineTo(w, foot); shape.lineTo(inner, foot);
  for (let i = 0; i <= lobes * 8; i++) { const a = (i / (lobes * 8)) * Math.PI, cusp = Math.abs(Math.sin((i / 8) * Math.PI)) * 0.13; shape.lineTo(Math.cos(a) * (inner - 0.13 + cusp), foot + Math.sin(a) * (1.32 - 0.1 + cusp)); }
  shape.lineTo(-w, foot);
  return new ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -0.17);
}

/** An arcade by the water, with a photograph hanging in each arch. */
export const yaadein: Chapter = {
  id: 'yaadein',
  title: 'Photographs',
  screens: 3 + count * 1.15,
  reach: [1.2, 0.9],
  camera: [
    { at: 0.02, position: [54.4, 4.3, -5.6], lookAt: [54.6, 3.9, -20] },
    ...photos.map((_, i) => ({
      at: when(i), position: [51, 3.86, z(i) + 1.6] as [number, number, number], lookAt: [A.x, MIDDLE - 0.34, z(i) - 0.35] as [number, number, number],
      narrow: { position: [51.4, 3.8, z(i) + 0.75] as [number, number, number], lookAt: [A.x, MIDDLE - 0.42, z(i) - 0.05] as [number, number, number] },
    })),
  ],
  stops: [{ at: LAST + 0.02, label: 'Walk past the photographs', walk: 7 + count * 3.4 }],
  build({ group, pin, camera, kit, loader, lamps, calm }) {
    const m = new Masonry(), arch = archway(), fire = new Flames(count * 3 + 4), g = new Garlands();
    for (let i = 0; i <= count; i++) {
      const at = A.from + A.step / 2 - i * A.step;
      m.box(kit.wall, 0.62, 0.42, 0.62, A.x, A.base, at);
      m.add(kit.wall, pillarShape, A.x, A.base + 0.42, at, 0, [1.35, 2.32, 1.35]);
      m.box(kit.wall, 0.56, 0.12, 0.56, A.x, A.base + 2.66, at);
      m.add(kit.goldIn, lampShape, A.x - 0.0, A.base + 4.86, at, 0, 0.09);
      fire.light(A.x, A.base + 4.96, at, 0.1);
    }
    for (let i = 0; i < count; i++) {
      m.at(A.x, A.base, z(i), -Math.PI / 2, () => m.add(kit.wall, arch));
      // A low wall by the water, with two lamps on it.
      m.box(kit.wall, 0.3, 0.34, A.step - 0.6, A.x + 0.1, A.base, z(i));
      for (const s of [-1, 1]) { m.add(kit.goldIn, lampShape, A.x - 0.02, A.base + 0.34, z(i) + s * 1.24, 0, 0.075); fire.light(A.x - 0.02, A.base + 0.43, z(i) + s * 1.24, 0.085); }
    }
    m.box(kit.wall, 0.62, 0.16, count * A.step + 0.5, A.x, A.base + 4.55, z((count - 1) / 2));
    m.box(kit.wall, 0.44, 0.12, count * A.step + 0.3, A.x, A.base + 4.71, z((count - 1) / 2));
    m.finish(group, false);

    const gold = new BoxGeometry(WIDE + 0.16, TALL + 0.16, 0.05), sheet = new PlaneGeometry(WIDE, TALL);
    const frames = photos.map(({ file }, i) => {
      const hang = new Group(), texture = loader.load(`${import.meta.env.BASE_URL}photos/${file}`);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      const picture = new Mesh(sheet, new MeshBasicMaterial({ map: texture, toneMapped: false, color: '#f4eee6' })), back = new Mesh(gold, kit.goldIn);
      // It hangs from the top of the arch, so it turns and sways from there.
      const drop = A.base + 3.78 - MIDDLE;
      hang.position.set(A.x, A.base + 3.78, z(i));
      back.position.y = picture.position.y = -drop;
      picture.position.z = 0.03;
      hang.add(back, picture);
      group.add(hang);
      for (const s of [-1, 1]) g.drop(new Vector3(A.x - 0.03, A.base + 3.86, z(i) + s * (WIDE / 2 + 0.17)), 2.1, 0.05, ['marigold', 'jasmine', 'marigold', 'rose']);
      g.swag(new Vector3(A.x - 0.03, A.base + 3.86, z(i) - WIDE / 2 - 0.17), new Vector3(A.x - 0.03, A.base + 3.86, z(i) + WIDE / 2 + 0.17), -0.18, 0.052, ['marigold', 'yellow']);
      return { hang, picture };
    });
    g.finish(group, kit.indoor);
    group.add(fire);
    const lamp = lamps.add(new Vector3(A.x - 2, A.base + 2.6, z(0)), '#ffb469', 7);

    const titles = photos.map(({ title }) => { const line = el('p', 'plate', title); pin.append(line); return line; });
    const large = el('dialog', 'large'), image = el('img'), name = el('p', 'title');
    let open = 0;
    const turnTo = (i: number) => { open = (i + count) % count; image.src = `${import.meta.env.BASE_URL}photos/${photos[open].file}`; image.alt = photos[open].title; name.textContent = photos[open].title; };
    const row = el('div', 'ways');
    row.append(button('chip', 'Previous', () => turnTo(open - 1)), button('chip', 'Next', () => turnTo(open + 1)), button('chip', 'Close', () => large.close()));
    large.append(image, name, row);
    large.addEventListener('click', (event) => { if (event.target === large) large.close(); });
    large.addEventListener('keydown', (event) => { if (event.key === 'ArrowRight') turnTo(open + 1); if (event.key === 'ArrowLeft') turnTo(open - 1); });
    document.body.append(large);
    const see = (i: number) => { turnTo(i); large.showModal(); };
    const look = button('chip look', 'See it larger', () => see(near));
    pin.append(look);
    let near = 0;
    onTap(pin, (event) => { const hit = pick(event, camera, frames.map((f) => f.picture))[0]; if (hit) see(frames.findIndex((f) => f.picture === hit.object)); });
    const lean = photos.map(() => 0);
    return ({ p, dt, time }) => {
      const at = ((p - FIRST) / (LAST - FIRST)) * (count - 1);
      near = Math.min(count - 1, Math.max(0, Math.round(at)));
      titles.forEach((line, i) => line.classList.toggle('on', i === near && Math.abs(at - i) < 0.4 && p > 0.05 && p < 0.95));
      show(look, p > 0.07 && p < 0.95);
      frames.forEach(({ hang }, i) => {
        // Each photograph turns a little to face the guest as they come up to it.
        const close = Math.max(0, 1 - Math.abs(at - i) / 1.6), away = Math.atan2(camera.position.z - hang.position.z, hang.position.x - camera.position.x);
        lean[i] = ease(lean[i], close * Math.max(-0.5, Math.min(0.5, away)) * 0.8, 4, dt);
        hang.rotation.set(0, -Math.PI / 2 + lean[i], 0);
        hang.rotateX(calm() ? 0 : Math.sin(time * 0.9 + i * 1.3) * 0.012);
      });
      lamp.position.z = mix(z(0), z(count - 1), Math.min(1, Math.max(0, at / (count - 1))));
      lamp.intensity = 5 * ramp(-0.1, 0.1, p) * (1 - ramp(0.95, 1.1, p));
    };
  },
};
