import { Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { Marigolds } from '../kit/flowers.ts';
import { Masonry } from '../kit/masonry.ts';
import { random } from '../kit/math.ts';
import { PetalBurst } from '../kit/petals.ts';
import { diyaShape, urliShape } from '../kit/props.ts';
import { countBlessing, sendWish, shared } from '../ui/api.ts';
import { button, caption, el, show } from '../ui/page.ts';
import { names } from '../wedding.ts';
import { ROOF } from '../world/palace.ts';
import type { Chapter } from './types.ts';

const URLIS = [10.4, 12.2, 14].map((x) => new Vector3(x, ROOF + 0.98, -0.75));

export const blessings: Chapter = {
  id: 'blessings',
  title: 'Blessings',
  hour: 18.05,
  screens: 5,
  reach: [1, 0.6],
  camera: [
    { at: 0.14, position: [12.2, ROOF + 1.8, -7.6], lookAt: [12.2, ROOF + 2.3, 8], narrow: { position: [12.2, ROOF + 1.85, -7.9], lookAt: [12.2, ROOF + 1.95, 8] } },
    { at: 0.82, position: [12.2, ROOF + 1.8, -7.2], lookAt: [12.2, ROOF + 2.4, 8], narrow: { position: [12.2, ROOF + 1.85, -7.5], lookAt: [12.2, ROOF + 2.05, 8] } },
    { at: 1, position: [12.2, ROOF + 3.3, -4.4], lookAt: [12.2, ROOF + 2.3, 10] },
  ],
  build({ group, pin, kit, sound }) {
    // Three great urlis of petals on a marble bench by the balustrade.
    const m = new Masonry();
    const flowers = new Marigolds();
    const flames = new Flames(20);
    const r = random(16);
    m.box(kit.trim, 5.4, 0.12, 0.75, 12.2, ROOF + 0.62, -0.95);
    for (const x of [9.9, 12.2, 14.5]) m.box(kit.trim, 0.3, 0.62, 0.5, x, ROOF, -0.95);
    for (const { x, y, z } of URLIS) {
      m.add(kit.brass, urliShape, x, y - 0.24, z - 0.2, 0, 0.5);
      for (let i = 0; i < 64; i++) {
        const a = r() * 7;
        const d = Math.sqrt(r()) * 0.44;
        flowers.add(x + Math.cos(a) * d, y - 0.05 + (1 - d / 0.44) * 0.1, z - 0.2 + Math.sin(a) * d, 0.055, i % 5 === 0 ? '#c9142c' : undefined);
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = 9.7 + i * 0.455;
      m.add(kit.brass, diyaShape, x, ROOF + 0.74, -1.25, 0, 0.055);
      flames.light(x, ROOF + 0.77, -1.25, 0.055);
    }
    for (const [sag, color] of [[0.35, undefined], [0.6, '#e2300c']] as const) flowers.garland(new Vector3(9.9, ROOF + 2.95, -0.95), new Vector3(14.5, ROOF + 2.95, -0.95), sag, 0.06, color);
    flowers.finish(group);
    m.finish(group);
    group.add(flames);
    const petals = new PetalBurst(1500, ['#e01f3d', '#c9142c', '#ff8a12', '#ffb52e', '#f7c6cf'], ROOF, 0.085);
    group.add(petals.mesh);

    const title = caption(pin, 'top', [['caps', 'Chapter eight'], ['title', 'Blessings']], 0.06, 0.22);
    const ask = caption(pin, 'top', [['big', `Shower ${names} with petals.`]], 0.24, 0.86);
    const wall = el('p', 'wall');
    const dock = el('div', 'dock');
    const counter = el('p', 'counter');
    counter.setAttribute('aria-live', 'off');
    const shower = button('chip', 'Tap or hold for petals', () => undefined);
    const form = el('form', 'wish');
    const input = el('input');
    Object.assign(input, { type: 'text', name: 'wish', maxLength: 140, placeholder: 'Write a blessing', autocomplete: 'off' });
    input.setAttribute('aria-label', 'Write a blessing');
    const send = el('button', 'chip', 'Send');
    send.type = 'submit';
    form.append(input, send);
    dock.append(counter, shower, form);
    pin.append(dock, wall);

    let mine = 0;
    let playing = false;
    let held = false;
    let wait = 0;
    const from = new Vector3();
    const force = new Vector3();
    const toss = (count: number) => {
      const bowl = URLIS[mine % 3];
      petals.throw(from.copy(bowl), 0.2, force.set((12.2 - bowl.x) * 0.8, 9.5, -4.2), 2.6, count);
      mine++;
      countBlessing();
      if (mine % 4 === 1) sound.bell(0.45 + Math.random() * 0.15, 0.35);
    };
    // Tapping works anywhere on the scene. Holding keeps the petals coming.
    pin.addEventListener('pointerdown', (event) => {
      if (!playing || !(event.target instanceof Element) || event.target.closest('form')) return;
      if (event.target.closest('button') && event.target !== shower) return;
      held = true;
      wait = 0.32;
      toss(46);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) window.addEventListener(type, () => { held = false; });
    shower.addEventListener('click', (event) => { if (event.detail === 0) toss(46); });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      send.disabled = true;
      try {
        await sendWish(text);
        input.value = '';
        input.placeholder = 'Thank you. It is on the wall.';
        toss(90);
      } catch {
        input.placeholder = 'Not sent';
        wall.textContent = 'The server did not answer, so your blessing was not sent. Please try again.';
      }
      send.disabled = false;
    });

    let shown = '';
    let turn = -1;
    let greeted = false;
    return ({ p, dt, time }) => {
      playing = p > 0.16 && p < 0.88;
      if (!playing) held = false;
      if (held && (wait -= dt) < 0) { wait = 0.16; toss(26); }
      if (p > 0.3 && !greeted) { greeted = true; URLIS.forEach((bowl) => petals.throw(bowl, 0.2, force.set((12.2 - bowl.x) * 0.8, 9, -4), 2.6, 40)); }
      if (p < 0) greeted = false;
      title(p);
      ask(p);
      show(dock, playing);
      const total = Math.max(shared.now?.blessings ?? 0, mine);
      const text = total ? `${total.toLocaleString('en-IN')} ${total === 1 ? 'shower' : 'showers'} of petals so far` : 'Yours will be the first';
      if (text !== shown) { shown = text; counter.textContent = text; }
      const wishes = shared.now?.wall ?? [];
      const now = Math.floor(time / 5);
      if (now !== turn && wishes.length) { turn = now; wall.textContent = `“${wishes[now % wishes.length]}”`; }
    };
  },
};
