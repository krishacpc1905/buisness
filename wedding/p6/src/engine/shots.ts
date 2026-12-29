import { Vector3, type PerspectiveCamera } from 'three';
import type { Pack } from '../actors/pack.ts';
import { el } from '../ui/page.ts';
import { clamp, ease, mix, ramp } from './math.ts';

/** Where the camera stands for each stop of the scroll, measured from the character: around, up, away, aim height and lens. */
const SHOTS: { turn: number; high: number; away: number; aim: number; lens: number; side?: number; title: string; text: string }[] = [
  { turn: -0.20, high: -0.62, away: 6.6, aim: 0.42, lens: 30, title: 'Hangar test', text: '' },
  { turn: 0.52, high: 0.05, away: 4.1, aim: 0.08, lens: 32, title: 'It holds its own weight', text: 'Tap the floor and it walks there. Far spots make it run.' },
  { turn: 0.24, high: 0.72, away: 2.05, aim: 0.66, lens: 30, title: 'It knows you are there', text: 'The helmet follows the camera. Tap the suit and it flinches.' },
  { turn: -0.24, high: 0.5, away: 4.7, aim: 0.3, lens: 34, side: 0.04, title: 'Discharge', text: 'The coil on its right arm throws an arc to the earthing mast.' },
  { turn: 2.62, high: 0.75, away: 3.7, aim: 0.42, lens: 34, title: 'Two fans lift it', text: 'Fly takes it round the hall and back. Land brings it down.' },
  { turn: 0.42, high: 0.55, away: 6.4, aim: 0.0, lens: 34, title: 'Look around it', text: 'Drag to turn the camera. Every action works from any angle.' },
];

/** The stacked containers, with room for the lens: the camera stays in front of them. */
const block = { x: -12.3, top: 5.6, back: -20.6, front: -13 };

export function createShots(camera: PerspectiveCamera, reduced: boolean) {
  const at = new Vector3(), aim = new Vector3(), shown = new Vector3();
  let [yaw, pitch, yawTo, pitchTo] = [0, 0, 0, 0], journey = 0, fresh = true, before = 0;
  return {
    /** Turns the camera around the character, by shares of the screen. */
    turn(x: number, y: number) { yawTo -= x * 5.2; pitchTo = clamp(pitchTo + y * 2.4, -0.6, 1.1); },
    update(dt: number, to: number, focus: Vector3, airborne: number, shake: number, time: number) {
      journey = fresh || reduced ? to : ease(journey, to, 6.5, dt);
      // Scrolling on hands the camera back to the next shot.
      const moved = Math.abs(to - before); before = to;
      if (moved > 0.0005) { const keep = Math.exp(-moved * 5); yawTo = (((yawTo + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI; if (Math.abs(yaw - yawTo) > Math.PI) yaw -= Math.PI * 2 * Math.round((yaw - yawTo) / (Math.PI * 2)); yawTo *= keep; pitchTo *= keep; }
      yaw = ease(yaw, yawTo, 9, dt); pitch = ease(pitch, pitchTo, 9, dt);
      const i = Math.min(SHOTS.length - 2, Math.floor(journey)), k = ramp(0.08, 0.92, journey - i), [a, b] = [SHOTS[i], SHOTS[i + 1]], of = (key: 'turn' | 'high' | 'away' | 'aim' | 'lens') => mix(a[key], b[key], k), beside = mix(a.side ?? -0.115, b.side ?? -0.115, k);
      const tall = camera.aspect < 0.8, drift = reduced ? 0 : 1;
      let away = of('away') * (tall ? 1.32 : 1) + airborne * 2.4;
      const around = of('turn') + yaw + drift * Math.sin(time * 0.13) * 0.035, rise = clamp(of('high') / away + pitch + airborne * -0.04, -0.5, 1.35);
      shown.copy(focus);
      at.set(shown.x + Math.sin(around) * Math.cos(rise) * away, shown.y + Math.sin(rise) * away + drift * Math.sin(time * 0.31) * 0.018, shown.z + Math.cos(around) * Math.cos(rise) * away);
      // The camera never leaves the hall or sinks into the floor.
      at.x = clamp(at.x, -15.5, 15.5); at.z = clamp(at.z, -31, 27); at.y = clamp(at.y, 0.32, 15);
      if (at.x < block.x && at.y < block.top && at.z > block.back && at.z < block.front) at.x = block.x;
      camera.position.copy(at);
      // On phones the character stands above the words; on wide screens beside them.
      const side = tall ? 0 : beside * away * Math.tan((of('lens') * Math.PI) / 360) * camera.aspect * 2, drop = tall ? -0.17 * away * Math.tan((of('lens') * Math.PI) / 360) * 2 : 0;
      aim.set(shown.x + Math.cos(around) * side, shown.y + of('aim') + drop, shown.z - Math.sin(around) * side);
      camera.lookAt(aim);
      if (shake > 0) { camera.rotateZ(Math.sin(time * 47) * shake * 0.008); camera.rotateX(Math.sin(time * 61 + 1) * shake * 0.009); camera.rotateY(Math.cos(time * 53) * shake * 0.007); }
      camera.fov = of('lens') * (tall ? 1.18 : 1) + airborne * 3;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      fresh = false;
    },
  };
}

/** Lays out the scroll track and the words that belong to each stop. */
createShots.page = (walk: HTMLElement) => {
  const sections = SHOTS.map(() => el('section')), notes = SHOTS.map((shot, i) => { const note = el('div', 'note'); note.append(el(i ? 'h2' : 'h1', '', shot.title), el('p', '', shot.text)); return note; });
  sections.forEach((section, i) => section.append(notes[i]));
  walk.append(...sections);
  return { sections: sections.slice(0, -1), notes };
};
/** Puts the character's own words beside each stop, and says plainly who is on stage and, for a stand-in, that it is one. */
createShots.say = (notes: HTMLElement[], pack: Pack) => notes.forEach((note, i) => {
  const [title, text] = pack.words?.[i] ?? [SHOTS[i].title, SHOTS[i].text];
  note.firstElementChild!.textContent = title;
  note.querySelector('p')!.textContent = i ? text : text || (pack.temporary
    ? `${pack.name} is a temporary stand-in, drawn for this test. The Marvel roster takes its place once licensed files arrive.`
    : `${pack.name}. ${pack.rights}`);
});
