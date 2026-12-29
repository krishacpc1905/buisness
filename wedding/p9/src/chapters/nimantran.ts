import { InstancedMesh, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { turned } from '../kit/masonry.ts';
import { mix, ramp, random } from '../kit/math.ts';
import { demo, onReply, savedReply, shared } from '../ui/api.ts';
import { contactList } from '../ui/contacts.ts';
import { button, el, show } from '../ui/page.ts';
import { buildForm } from '../ui/reply-form.ts';
import { longDate, mapLink, names, wedding, weekday } from '../wedding.ts';
import { at } from '../world/mandir.ts';
import type { Chapter } from './types.ts';

/** Out on the river at night. The guest's reply lights one lamp, and that lamp lights all the others. */
export const nimantran: Chapter = {
  id: 'nimantran',
  title: 'Your reply',
  screens: 4,
  camera: [
    { at: 0.03, position: [53.6, 4.2, -37.5], lookAt: [66, 4.4, -58] },
    { at: 0.28, position: [70, 5.2, -52], lookAt: [58, 6, -92] },
    { at: 0.5, position: [98, 6.4, -42], lookAt: [30, 13, -56] },
    { at: 0.78, position: [104, 6.2, -16], lookAt: [0, 15, -24], narrow: { position: [118, 7, -10], lookAt: [0, -9, -6] } },
    { at: 1, position: [101, 6.2, -8], lookAt: [0, 15, -20], narrow: { position: [114, 7, -5], lookAt: [0, -9, -5] } },
  ],
  stops: [{ at: 0.9, label: 'Send your reply', walk: 13 }],
  build({ group, pin, sound, feast, guest, water, narrow, travel }) {
    // Leaf cups with a flame in each, floating near the guest.
    const r = random(9), number = 46, cups = new InstancedMesh(turned([[0.001, 0.02], [0.16, 0.02], [0.24, 0.09], [0.26, 0.09], [0.2, 0], [0.001, 0]], 12, true), new MeshStandardMaterial({ color: '#6f8a34', roughness: 0.85 }), number + 1), fire = new Flames(number + 1), m = new Matrix4();
    const places = Array.from({ length: number }, () => ({ x: 78 + r() * 21, z: -44 + r() * 58, speed: 0.05 + r() * 0.09, phase: r() * 9 }));
    for (let i = 0; i <= number; i++) fire.light(0, 0, 0, i < number ? 0.13 : 0.2, 0);
    group.add(cups, fire);

    const panel = el('article', 'sheet rsvp'), asking = el('div'), thanks = el('div', 'thanks');
    const submit = button('chip strong', demo ? 'Light a lamp' : 'Send reply and light a lamp', () => { if (!form.ready()) return; submit.disabled = true; void form.send().finally(() => { submit.disabled = false; }); });
    const form = buildForm(guest, submit);
    asking.append(el('h2', 'title', 'Will you be with us?'), el('p', 'text', `Your reply lights a lamp on the Saryu, and that lamp lights the rest.${demo ? ' This is a demo, so replies are not sent or saved.' : ''}`), form.form);
    const heading = el('h2', 'title'), line = el('p', 'text'), others = el('p', 'text'), again = el('div', 'ways'), map = el('a', 'chip', 'Open the map');
    Object.assign(map, { href: mapLink, target: '_blank', rel: 'noreferrer' });
    again.append(button('chip', 'Change my reply', () => swap(false)), map, button('chip', 'Darshan again', () => travel('welcome', 0)));
    thanks.append(heading, line, others, again, contactList(false));
    panel.append(asking, thanks);
    pin.append(panel);
    const swap = (sent: boolean) => {
      asking.hidden = sent;
      thanks.hidden = !sent;
      panel.classList.toggle('sent', sent);
      const reply = savedReply()?.reply;
      if (!sent || !reply) return;
      heading.textContent = reply.coming ? `Thank you, ${reply.name}.` : `We will miss you, ${reply.name}.`;
      line.textContent = reply.coming ? `We will see you in Adajan on ${weekday}, ${longDate}. ${wedding.first} and ${wedding.second} are waiting for you.` : `${names} have your blessings, and your lamp is on the river all the same.`;
      const n = shared.now?.lamps ?? 0;
      others.textContent = demo ? 'This is a demo. Your reply was not sent or saved.' : n > 1 ? `${n} families have lit a lamp here so far.` : '';
      panel.scrollTop = 0;
    };
    /** Where the guest's own lamp is on its way: 0 in their hands, 1 out on the river. */
    let sail = savedReply() ? 1 : 0, sailing = !!savedReply();
    swap(sailing);
    if (sailing) feast.light(true);
    onReply(() => { swap(true); sail = 0; sailing = true; sound.flame(); sound.bell(0.9, 0.8); });
    let touched = false;
    const from = new Vector3(), to = new Vector3(86, 0.02, 0);
    return ({ p, dt, time }) => {
      show(panel, p > 0.66);
      if (sailing && sail < 1) {
        sail = Math.min(1, sail + dt / 4.2);
        if (sail > 0.55 && !touched) { touched = true; feast.light(); water.touch(to.x, to.z, 1); sound.bell(1.4, 0.7); for (let k = 0; k < 5; k++) setTimeout(() => sound.bell(0.6 + (k % 3) * 0.2, 0.5), 900 + k * 700); }
      }
      const show_ = ramp(0.1, 0.4, p);
      places.forEach((c, i) => {
        const z = ((((c.z + time * c.speed + 50) % 64) + 64) % 64) - 50, y = 0.015 * Math.sin(time * 1.1 + c.phase), x = c.x + 0.3 * Math.sin(time * 0.17 + c.phase);
        cups.setMatrixAt(i, at(x, y, z, 1, c.phase));
        fire.move(i, x, y + 0.09, z);
        fire.setLit(i, show_ * 0.95);
      });
      from.set(narrow() ? 111 : 98.5, 0.02, narrow() ? -8 : -12);
      const s = ramp(0, 1, sail), x = mix(from.x, to.x, s), z = mix(from.z, to.z, s), on = sailing ? 1 : 0;
      cups.setMatrixAt(number, on ? at(x, 0.02 * Math.sin(time * 1.3), z, 1.5, time * 0.1) : m.makeScale(0, 0, 0));
      fire.move(number, x, 0.14, z);
      fire.setLit(number, on * Math.min(1, sail * 6));
      cups.instanceMatrix.needsUpdate = true;
      cups.computeBoundingSphere();
    };
  },
};
