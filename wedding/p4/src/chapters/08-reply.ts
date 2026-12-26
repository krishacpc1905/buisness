import { Color, Curve, Group, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { Marigolds } from '../kit/flowers.ts';
import { Masonry } from '../kit/masonry.ts';
import { clamp, random } from '../kit/math.ts';
import { diyaShape } from '../kit/props.ts';
import { savedReply, sendReply, shared, type Reply } from '../ui/api.ts';
import { button, caption, el, show } from '../ui/page.ts';
import { wedding } from '../wedding.ts';
import { ROOF } from '../world/palace.ts';
import type { Chapter } from './types.ts';

/** The pillar the guest ties a thread to. */
const PILLAR = new Vector3(23.65, ROOF, -0.95);

/** A thread wound round the pillar, ending in a knot with two loose ends. */
class Winding extends Curve<Vector3> {
  constructor(readonly height: number, readonly turns: number, readonly from: number) { super(); }
  override getPoint(t: number, target = new Vector3()) {
    const wound = Math.min(1, t / 0.93);
    const a = this.from + wound * this.turns * Math.PI * 2;
    const loose = Math.max(0, t - 0.93) / 0.07;
    const radius = 0.279 + 0.003 * Math.sin(a * 5) + loose * 0.05;
    return target.set(Math.cos(a) * radius, this.height + wound * this.turns * 0.0135 + Math.sin(a * 2) * 0.006 - loose * 0.17, Math.sin(a) * radius);
  }
}

const twisted = (() => {
  const material = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 });
  // Red and yellow strands, wound together.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTwist;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTwist = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTwist;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat ply = fract(vTwist.x * 420.0 + vTwist.y * 2.0);\ndiffuseColor.rgb = mix(vec3(0.62, 0.02, 0.03), vec3(0.95, 0.52, 0.04), step(0.68, ply)) * (0.62 + 0.38 * sin(ply * 3.14159));');
  };
  return material;
})();

function buildForm(guest: string, tied: (reply: Reply) => void) {
  const saved = savedReply()?.reply;
  const form = el('form', 'reply-form');
  form.noValidate = true;
  const field = (label: string, control: HTMLElement) => {
    const wrap = el('label', 'field');
    wrap.append(el('span', 'caps', label), control);
    return wrap;
  };
  const choices = (legend: string, type: 'radio' | 'checkbox', name: string, options: [value: string, text: string, on: boolean][]) => {
    const set = el('fieldset');
    set.append(el('legend', 'caps', legend));
    const row = el('div', 'choices');
    const inputs = options.map(([value, text, on]) => {
      const label = el('label', 'choice');
      const input = el('input');
      Object.assign(input, { type, name, value, checked: on });
      label.append(input, el('span', '', text));
      row.append(label);
      return input;
    });
    set.append(row);
    return { set, inputs };
  };
  const name = el('input');
  Object.assign(name, { type: 'text', name: 'name', autocomplete: 'name', maxLength: 80, value: saved?.name ?? guest });
  const coming = choices('Will you come?', 'radio', 'coming', [['yes', 'With joy', saved ? saved.coming : true], ['no', 'Sadly, no', saved ? !saved.coming : false]]);
  let count = saved?.guests || 1;
  const number = el('output', 'big', String(count));
  const change = (by: number) => { count = clamp(count + by, 1, 6); number.textContent = String(count); };
  const stepper = el('div', 'stepper');
  const fewer = button('chip', '−', () => change(-1));
  const more = button('chip', '+', () => change(1));
  fewer.setAttribute('aria-label', 'One guest fewer');
  more.setAttribute('aria-label', 'One guest more');
  stepper.append(el('span', 'caps', 'Guests'), fewer, number, more);
  const events = choices('Join us for', 'checkbox', 'events', wedding.celebrations.map((c) => [c.name, c.name, saved?.coming ? saved.celebrations.includes(c.name) : true]));
  const meal = choices('Your meal', 'radio', 'meal', ['Vegetarian', 'Non-vegetarian', 'Jain'].map((m) => [m, m, m === (saved?.meal || 'Vegetarian')]));
  const note = el('textarea');
  Object.assign(note, { name: 'note', rows: 1, maxLength: 600, value: saved?.note ?? '' });
  const attending = el('div', 'attending');
  attending.append(stepper, events.set, meal.set);
  const problem = el('p', 'problem');
  problem.setAttribute('role', 'alert');
  const tie = el('button', 'tie');
  tie.type = 'button';
  tie.append(el('span', 'fill'), el('span', 'say', 'Hold to tie your thread'));
  form.append(field('Your name', name), coming.set, attending, field('A note, if you like', note), problem, tie);
  const refresh = () => { attending.hidden = !coming.inputs[0].checked; };
  coming.set.addEventListener('change', refresh);
  refresh();
  form.addEventListener('submit', (event) => event.preventDefault());

  const read = (): Reply => ({
    name: name.value.trim(),
    coming: coming.inputs[0].checked,
    guests: coming.inputs[0].checked ? count : 0,
    celebrations: coming.inputs[0].checked ? events.inputs.filter((input) => input.checked).map((input) => input.value) : [],
    meal: coming.inputs[0].checked ? meal.inputs.find((input) => input.checked)!.value : '',
    note: note.value.trim(),
  });
  const send = async () => {
    problem.textContent = '';
    const reply = read();
    try {
      await sendReply(reply);
      tied(reply);
    } catch {
      problem.textContent = 'Your reply was not sent: the server did not answer. Please try again in a moment.';
    }
  };
  return {
    form, tie, send,
    ready() {
      if (name.value.trim()) return true;
      problem.textContent = 'Please write your name first.';
      name.focus({ preventScroll: true });
      form.parentElement!.scrollTop = 0;
      return false;
    },
  };
}

export const reply: Chapter = {
  id: 'reply',
  title: 'Your reply',
  hour: 17.3,
  screens: 5,
  reach: [0.6, 1],
  camera: [
    { at: 0.16, position: [27.6, ROOF + 1.75, -18], lookAt: [22.4, ROOF + 1.7, -2] },
    { at: 0.32, position: [22.75, ROOF + 1.6, -4], lookAt: [22.2, ROOF + 1.6, 6], narrow: { position: [22.95, ROOF + 1.62, -3.9], lookAt: [23.3, ROOF + 0.42, -0.95] } },
    { at: 0.84, position: [22.7, ROOF + 1.6, -3.8], lookAt: [22.15, ROOF + 1.6, 6], narrow: { position: [23.0, ROOF + 1.62, -3.8], lookAt: [23.35, ROOF + 0.42, -0.95] } },
    { at: 1, position: [17.6, ROOF + 1.8, -8], lookAt: [12.6, ROOF + 1.8, 3] },
  ],
  build({ group, pin, kit, guest, sound }) {
    const m = new Masonry();
    const flames = new Flames(16);
    for (let i = 0; i < 13; i++) {
      const x = 17.4 + i * 0.78;
      m.add(kit.brass, diyaShape, x, ROOF + 0.94, -0.5, 0, 0.085);
      flames.light(x, ROOF + 0.99, -0.5, 0.085);
    }
    m.finish(group);
    group.add(flames);
    const flowers = new Marigolds();
    for (const x of [18.7, 22, 25.3]) for (const [sag, size] of [[0.35, 0.055], [0.62, 0.045]]) flowers.garland(new Vector3(x - 1.35, ROOF + 2.5, -1.3), new Vector3(x + 1.35, ROOF + 2.5, -1.3), sag, size, size < 0.05 ? '#e2300c' : undefined);
    flowers.finish(group);

    // Threads already on the pillar, and the guest's own above them.
    const threads = new Group();
    threads.position.copy(PILLAR);
    group.add(threads);
    const r = random(70);
    for (let i = 0; i < 7; i++) {
      const old = new Mesh(new TubeGeometry(new Winding(0.62 + i * 0.075 + r() * 0.02, 2 + Math.floor(r() * 3), r() * 6), 150, 0.0062, 6), twisted);
      old.castShadow = true;
      threads.add(old);
    }
    const own = new Mesh(new TubeGeometry(new Winding(1.26, 9, -2.2), 700, 0.0085, 7), twisted.clone());
    (own.material as MeshStandardMaterial).onBeforeCompile = twisted.onBeforeCompile;
    (own.material as MeshStandardMaterial).emissive = new Color('#5a0a04');
    own.castShadow = true;
    threads.add(own);
    const whole = own.geometry.index!.count;

    const title = caption(pin, 'top', [['caps', 'Chapter seven'], ['title', 'Your Reply']], 0.1, 0.32);
    const invites = caption(pin, 'low side', [['big', 'Tie a thread to the pillar, as guests here always have.']], 0.12, 0.29);
    const panel = el('section', 'panel card reply-card');
    panel.setAttribute('aria-label', 'Your reply');
    pin.append(panel);

    let progress = 0;
    let holding = false;
    let alone = false;
    let finished = false;
    let sending = false;
    let ui: ReturnType<typeof buildForm>;
    const thank = (reply: Reply) => {
      finished = true;
      progress = 1;
      const change = button('chip', 'Change my reply', ask);
      const lamps = shared.now?.lamps ?? 0;
      panel.replaceChildren(
        el('h3', 'big', reply.coming ? `Your thread is tied, ${reply.name}.` : `Thank you for telling us, ${reply.name}.`),
        el('p', 'text', reply.coming
          ? `We will see you in ${wedding.city}. ${lamps > 1 ? `Tonight ${lamps} lamps float on the lake, and one is yours.` : 'Tonight the first lamp on the lake is yours.'}`
          : 'You will be missed. We will keep a lamp lit for you.'),
        change,
      );
    };
    const ask = () => {
      finished = alone = holding = false;
      progress = 0;
      ui = buildForm(guest, (reply) => { sound.bell(1, 0.8); thank(reply); });
      panel.replaceChildren(ui.form);
      ui.tie.addEventListener('pointerdown', (event) => {
        if (!ui.ready()) return;
        ui.tie.setPointerCapture(event.pointerId);
        holding = true;
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) ui.tie.addEventListener(type, () => { holding = false; });
      ui.tie.addEventListener('contextmenu', (event) => event.preventDefault());
      // A key press, or a screen reader's click, ties the whole thread without holding.
      ui.tie.addEventListener('click', (event) => { if (event.detail === 0 && ui.ready()) alone = true; });
    };
    const before = savedReply();
    if (before) thank(before.reply); else ask();

    return ({ p, dt }) => {
      title(p);
      invites(p);
      show(panel, p > 0.3 && p < 0.86);
      if (!finished && !sending) {
        progress = clamp(progress + (holding || alone ? dt / 1.9 : -dt / 0.9));
        if (progress === 1) {
          sending = true;
          holding = alone = false;
          navigator.vibrate?.(30);
          // The thread stays tied while the reply travels, and slips loose if it does not arrive.
          void ui.send().finally(() => { sending = false; });
        }
        ui.tie.style.setProperty('--tied', String(progress));
      }
      own.geometry.setDrawRange(0, Math.floor((progress * whole) / 6) * 6);
    };
  },
};
