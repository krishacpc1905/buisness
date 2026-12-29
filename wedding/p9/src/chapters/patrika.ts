import { ramp } from '../kit/math.ts';
import { button, el, show } from '../ui/page.ts';
import { cardFront, ganeshMark } from '../ui/prints.ts';
import { longDate, mapLink, moment, names, wedding, weekday } from '../wedding.ts';
import type { Chapter } from './types.ts';

/** A calendar entry for the pheras, with a reminder on the day before. */
function saveDate() {
  const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, ''), clean = (text: string) => text.replace(/[\\;,]/g, '\\$&');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ayodhya invitation//EN', 'BEGIN:VEVENT', `UID:${wedding.date}-${wedding.family.toLowerCase()}@wedding`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(moment)}`, `DTEND:${stamp(moment + 3 * 36e5)}`,
    `SUMMARY:${clean(`The wedding of ${names}`)}`, `LOCATION:${clean(`${wedding.venue.name}, ${wedding.venue.address}`)}`, `URL:${mapLink}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${clean(`The wedding of ${names} is tomorrow`)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  link.download = 'wedding.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Out through the side of the hall, where the river lies in the evening sun, and the invitation opens like two doors. */
export const patrika: Chapter = {
  id: 'patrika',
  title: 'The invitation',
  screens: 6,
  camera: [
    { at: 0, position: [0.6, 11.8, -2.6], lookAt: [9, 12, -3.4] },
    { at: 0.16, position: [6, 11.78, -1.1], lookAt: [30, 10.6, -1] },
    { at: 0.36, position: [15.6, 11.75, -1], lookAt: [60, 7.4, -1] },
    { at: 0.86, position: [16.8, 11.75, -1], lookAt: [60, 7.2, -0.6] },
  ],
  stops: [{ at: 0.62, label: 'Open the invitation', walk: 15 }],
  build({ pin, guest }) {
    const card = el('article', 'card'), paper = el('div', 'paper'), page = el('div', 'page');
    card.setAttribute('aria-label', 'Wedding invitation');
    page.innerHTML = ganeshMark;
    page.append(el('p', 'shlok', 'श्री गणेशाय नमः'));
    if (guest) page.append(el('p', 'dear', `Dear ${guest},`));
    page.append(el('p', 'ask', `With the blessings of Siya Ram and our elders, the ${wedding.family} family invites you to the wedding of`));
    const couple = el('h2', 'couple');
    couple.append(el('span', '', wedding.first), el('span', 'and', '&'), el('span', '', wedding.second));
    const pheras = wedding.celebrations.find((event) => event.day === 0), when = el('p', 'when', `${weekday}, ${longDate}`);
    page.append(couple, when);
    if (pheras) page.append(el('p', 'at', pheras.time));
    page.append(el('p', 'at', `${wedding.venue.name}, ${wedding.venue.area}`));
    const ways = el('div', 'ways'), map = el('a', 'chip', 'Open the map');
    Object.assign(map, { href: mapLink, target: '_blank', rel: 'noreferrer' });
    ways.append(map, button('chip', 'Add to calendar', saveDate));
    page.append(ways);
    paper.append(page);
    // Outside, the mandir is printed across both doors. Inside each is one line of the Ramcharitmanas, sung before anything good begins.
    const doors = (['left', 'right'] as const).map((side) => {
      const door = el('div', `door ${side}`), front = el('div', 'front'), back = el('div', 'back');
      front.innerHTML = cardFront;
      back.append(el('p', '', side === 'left' ? 'मंगल भवन अमंगल हारी' : 'द्रवहु सुदसरथ अजिर बिहारी'));
      door.append(front, back);
      door.setAttribute('aria-hidden', 'true');
      return door;
    });
    card.append(paper, ...doors);
    pin.append(card);
    return ({ p }) => {
      show(card, p > 0.33 && p < 0.9);
      card.style.setProperty('--open', ramp(0.4, 0.58, p).toFixed(4));
    };
  },
};
