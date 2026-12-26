import { Group, Mesh, Vector3 } from 'three';
import { paperBoat } from '../kit/boats.ts';
import { buildCanoe } from '../kit/canoe.ts';
import { Flames } from '../kit/fire.ts';
import { lampShape, Masonry } from '../kit/masonry.ts';
import { clamp, ease, ramp } from '../kit/math.ts';
import { surface } from '../kit/surface.ts';
import { onReply, savedReply, shared, type Reply } from '../ui/api.ts';
import { button, caption, el, show } from '../ui/page.ts';
import { buildForm } from '../ui/reply-form.ts';
import { wedding } from '../wedding.ts';
import { JETTY } from '../world/house.ts';
import type { Chapter } from './types.ts';

export const reply: Chapter = {
  id: 'reply',
  title: 'Your reply',
  hour: 18.05,
  screens: 5,
  reach: [0.9, 1.2],
  camera: [
    { at: 0.16, position: [2.4, 2.75, -80.2], lookAt: [1.0, 1.5, -94], narrow: { position: [2.0, 2.95, -80.2], lookAt: [1.4, 0.8, -92] } },
    // On a phone the form covers the lower half, so the guest looks down to keep the boat above it.
    { at: 0.36, position: [2.4, 2.75, -80.5], lookAt: [1.2, 1.4, -94], narrow: { position: [2.0, 3.0, -81], lookAt: [1.2, -2.6, -93] } },
    { at: 0.84, position: [2.3, 2.7, -81.2], lookAt: [0.8, 1.6, -95], narrow: { position: [2.0, 3.0, -81.6], lookAt: [1.2, -2.6, -93.6] } },
    { at: 1, position: [1.4, 2.5, -93], lookAt: [-3, 2.6, -110] },
  ],
  build({ group, pin, kit, guest, sound, water, calm, narrow }) {
    const paper = surface({ color: '#f7f0df', roughness: 0.88, soak: 0.05, age: 0.2, double: true });
    const boat = new Group();
    const hull = new Mesh(paperBoat, paper);
    hull.castShadow = true;
    boat.add(hull);
    boat.scale.setScalar(0.62);
    const flames = new Flames(12);
    const own = flames.light(0, 0, 0, 0.12, 0);
    group.add(boat, flames);

    const m = new Masonry();
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const [x, z] = [JETTY.x + s * 1.12, -78.2 - i * 2.25];
      m.add(kit.polished, lampShape, x, JETTY.deck + 0.09, z - 1.1, 0, 0.1);
      flames.light(x, JETTY.deck + 0.2, z - 1.1, 0.09);
    }
    m.finish(group);
    // The canoe that will take the guest out on the lake is tied up here.
    const canoe = buildCanoe(kit);
    canoe.position.set(JETTY.x + 2.5, 0.06, -84.6);
    canoe.rotation.y = -0.05;
    group.add(canoe);

    const title = caption(pin, 'high', [['title', 'Send a boat'], ['text', 'Fold your answer and let the lake carry it to us.']], 0.06, 0.3);
    const panel = el('section', 'panel card reply-card');
    panel.setAttribute('aria-label', 'Your reply');
    pin.append(panel);

    let progress = 0;
    let holding = false;
    let alone = false;
    let finished = false;
    let sending = false;
    /** Seconds since the boat was let go, or -1 while it waits by the jetty. */
    let sailed = -1;
    let ui: ReturnType<typeof buildForm>;
    let launch: HTMLButtonElement;
    const thank = (answer: Reply) => {
      finished = true;
      progress = 1;
      const boats = shared.now?.boats ?? 0;
      panel.replaceChildren(
        el('h3', 'big', answer.coming ? `Your boat is on its way, ${answer.name}.` : `Thank you for telling us, ${answer.name}.`),
        el('p', 'text', answer.coming
          ? `See you in ${wedding.city}. ${boats > 1 ? `${boats} boats are out on the lake now, and one is yours.` : 'It is the first boat on the lake.'}`
          : 'We will miss you. We will leave a lamp on the jetty all the same.'),
        button('chip', 'Change my reply', ask),
      );
    };
    const ask = () => {
      finished = alone = holding = false;
      progress = 0;
      sailed = -1;
      launch = el('button', 'launch');
      launch.type = 'button';
      launch.append(el('span', 'fill'), el('span', 'say', 'Hold to launch your boat'));
      ui = buildForm(guest, launch, 'hold the button again');
      const named = () => {
        if (ui.ready()) return true;
        panel.scrollTop = 0;
        return false;
      };
      panel.replaceChildren(ui.form);
      launch.addEventListener('pointerdown', (event) => {
        if (!named()) return;
        launch.setPointerCapture(event.pointerId);
        holding = true;
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) launch.addEventListener(type, () => { holding = false; });
      launch.addEventListener('contextmenu', (event) => event.preventDefault());
      // A key press, or a screen reader's click, launches it without holding.
      launch.addEventListener('click', (event) => { if (event.detail === 0 && named()) alone = true; });
    };
    const before = savedReply();
    if (before) { sailed = 40; thank(before.reply); } else ask();
    onReply((answer) => {
      // A reply sent from the invitation card has its boat far out already.
      sailed = sending ? 0 : 40;
      if (sending) sound.bell(1, 0.7);
      thank(answer);
    });

    const at = new Vector3();
    let ring = 0;
    return ({ p, dt, time }) => {
      title(p);
      show(panel, p > 0.32 && p < 0.86);
      if (!finished && !sending) {
        progress = clamp(progress + (holding || alone ? dt / 1.8 : -dt / 0.9));
        if (progress === 1) {
          sending = true;
          holding = alone = false;
          navigator.vibrate?.(30);
          // The boat waits at the end of the jetty while the reply travels, and drifts back if it does not arrive.
          void ui.send().finally(() => { sending = false; });
        }
        launch.style.setProperty('--held', String(progress));
      }
      if (sailed >= 0) sailed += dt;
      // Holding pushes it out from the jetty; a sent reply sets it sailing toward the sunset.
      const out = Math.max(0, sailed);
      const far = calm() ? (sailed >= 0 ? 24 : 0) : 30 * (1 - Math.exp(-out * 0.075)) + out * 0.12;
      // It waits where the guest can see it: past the end of the jetty on a phone, beside it on a wide screen.
      const [x, z] = narrow() ? [0.9, -92.4] : [-1.7, -89.2];
      at.set(x - progress * 0.6 - Math.sin(out * 0.12) * 2.4, 0.02 + Math.sin(time * 1.5) * 0.02, z - progress * 2 - far);
      boat.position.lerp(at, sailed > 1 ? 1 : 1 - Math.exp(-dt * 5));
      if (boat.position.z > -80) boat.position.copy(at);
      boat.rotation.set(Math.sin(time * 1.3) * 0.05, ease(boat.rotation.y, Math.sin(time * 0.4) * 0.25 - 0.1, 2, dt), Math.sin(time * 1.1 + 1) * 0.06);
      flames.move(own, boat.position.x, boat.position.y + 0.5, boat.position.z);
      flames.setLit(own, ramp(0.1, 1, progress));
      ring -= dt;
      if (ring < 0 && p > 0 && p < 1 && (holding || (sailed >= 0 && sailed < 25))) {
        ring = 1.1;
        water.touch(boat.position.x, boat.position.z, 0.45);
      }
      canoe.position.y = 0.06 + Math.sin(time * 0.9) * 0.02;
      canoe.rotation.z = Math.sin(time * 0.7) * 0.02;
    };
  },
};
