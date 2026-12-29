import { clamp, ramp } from '../kit/math.ts';
import { contactList } from '../ui/contacts.ts';
import { button, el, show } from '../ui/page.ts';
import { cardFront, ganeshMark, MARKS } from '../ui/prints.ts';
import { dayOf, longDate, mapFrame, mapLink, moment, names, wedding, weekday } from '../wedding.ts';
import type { Chapter } from './types.ts';

const events = wedding.celebrations;
/** Behind the invitation lie one card for each celebration, and one for the venue. */
const BEHIND = events.length + 1;
/** In screens of scrolling: where the guest stands before the open invitation, how far on each next card is, and the whole chapter. In its last screen the page moves on, so the last card has left before that. */
const OPENED = 3.75, EACH = 0.7, SCREENS = OPENED + BEHIND * EACH + 1.5;
const at = (screens: number) => screens / SCREENS;
const FIRST = at(OPENED), GAP = at(EACH);

/** Where the guest steps out of the hall, and where they are outside. The light and the sounds change between the two. */
export const STEP_OUT = [at(0.72), at(2.04)] as const;
/** The hour while the guest walks out and reads: [how far into the chapter, hour]. */
export const EVENING: [at: number, hour: number][] = [[at(1.2), 16.9], [at(OPENED), 17.45], [1, 17.9]];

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

const outside = (text: string, href: string) => Object.assign(el('a', 'chip', text), { href, target: '_blank', rel: 'noreferrer' });
const row = (...buttons: HTMLElement[]) => { const ways = el('div', 'ways'); ways.append(...buttons); return ways; };

/** One card of the stack, and the page printed on it. */
function leaf(look: string, name: string) {
  const card = el('article', `leaf ${look}`), paper = el('div', 'paper'), page = el('div', 'page');
  card.setAttribute('aria-label', name);
  paper.append(page);
  card.append(paper);
  return { card, page };
}

/** On a small screen a card is printed smaller, so that all of it can be read at once. */
function fit(cards: HTMLElement[]) {
  for (const card of cards) {
    const paper = card.firstElementChild as HTMLElement, page = paper.firstElementChild as HTMLElement;
    let size = 1;
    page.style.zoom = '';
    while (paper.scrollHeight > paper.clientHeight + 1 && size > 0.72) page.style.zoom = (size -= 0.03).toFixed(2);
  }
}

/** The invitation itself. It opens like two doors. */
function invitation(guest: string) {
  const { card, page } = leaf('main', 'Wedding invitation');
  page.innerHTML = ganeshMark;
  page.append(el('p', 'shlok', 'श्री गणेशाय नमः'));
  if (guest) page.append(el('p', 'dear', `Dear ${guest},`));
  page.append(el('p', 'ask', `With the blessings of Siya Ram and our elders, the ${wedding.family} family invites you to the wedding of`));
  const couple = el('h2', 'couple');
  couple.append(el('span', '', wedding.first), el('span', 'and', '&'), el('span', '', wedding.second));
  const pheras = events.find((event) => event.day === 0);
  page.append(couple, el('p', 'when', `${weekday}, ${longDate}`));
  if (pheras) page.append(el('p', 'at', pheras.time));
  page.append(el('p', 'at', `${wedding.venue.name}, ${wedding.venue.area}`), row(outside('Open the map', mapLink), button('chip', 'Add to calendar', saveDate)), el('p', 'hint', 'Tap the card to see the next one'));
  // Outside, the mandir is printed across both doors. Inside each is one line of the Ramcharitmanas, sung before anything good begins.
  for (const side of ['left', 'right']) {
    const door = el('div', `door ${side}`), front = el('div', 'front'), back = el('div', 'back');
    front.innerHTML = cardFront;
    back.append(el('p', '', side === 'left' ? 'मंगल भवन अमंगल हारी' : 'द्रवहु सुदसरथ अजिर बिहारी'));
    door.append(front, back);
    door.setAttribute('aria-hidden', 'true');
    card.append(door);
  }
  return card;
}

function celebration(event: (typeof events)[number], previous: HTMLElement) {
  const { card, page } = leaf(event.look, event.name), facts = el('dl', 'facts');
  page.innerHTML = MARKS[event.look];
  for (const [term, detail] of [['Day', dayOf(event.day)], ['Time', event.time], ['Place', event.place], ['Wear', event.dress]]) facts.append(el('dt', '', term), el('dd', '', detail));
  page.append(el('h2', 'title', event.name), el('p', 'line', event.line), facts, row(outside('Open the map', event.mapUrl ?? mapLink), previous));
  return card;
}

/** The last card. Its map is fetched from Google only when the guest stands still before it, because a map that starts up holds up everything that moves. */
function venue(previous: HTMLElement) {
  const { card, page } = leaf('venue', 'The venue'), frame = el('div', 'map');
  page.append(el('h2', 'title', `In ${wedding.venue.area}`), el('p', 'line', `${wedding.venue.name}, ${wedding.venue.address}. ${wedding.venue.travel}`), frame, row(outside('Open in Google Maps', mapLink), previous), contactList(false));
  const fetchMap = () => {
    if (frame.firstChild) return;
    frame.append(Object.assign(el('iframe'), { src: mapFrame, title: `Map of ${wedding.venue.address}`, referrerPolicy: 'no-referrer-when-downgrade' }));
  };
  return { card, fetchMap };
}

/** Out through the side of the hall, where the river lies in the evening sun. The cards are a stack: each one that is tapped pops away, and the next lies behind it. */
export const patrika: Chapter = {
  id: 'patrika',
  title: 'The invitation',
  screens: SCREENS,
  camera: [
    { at: 0, position: [0.6, 11.8, -2.6], lookAt: [9, 12, -3.4] },
    { at: at(0.96), position: [6, 11.78, -1.1], lookAt: [30, 10.6, -1] },
    { at: at(2.16), position: [15.6, 11.75, -1], lookAt: [60, 7.4, -1] },
    { at: at(SCREENS - 1), position: [16.8, 11.75, -1], lookAt: [60, 7.2, -0.6] },
  ],
  stops: [
    { at: FIRST, label: 'Open the invitation', walk: 15 },
    ...events.map((event, i) => ({ at: FIRST + GAP * (i + 1), label: i ? `Next: ${event.name}` : 'See the celebrations', walk: 0.9 })),
    { at: FIRST + GAP * BEHIND, label: 'Find the venue', walk: 0.9 },
  ],
  build({ pin, guest, sound, onward, travel }) {
    const previous = (i: number) => button('chip', 'Previous card', () => travel('patrika', FIRST + GAP * (i - 1)));
    const stack = el('div', 'card'), last = venue(previous(BEHIND)), cards = [invitation(guest), ...events.map((event, i) => celebration(event, previous(i + 1))), last.card];
    cards.forEach((card, i) => { card.style.zIndex = String(cards.length - i); card.style.setProperty('--way', i % 2 ? '1' : '-1'); });
    stack.append(...cards);
    // The map and the phone numbers on a card do their own work. Anywhere else, a tap sends the card away.
    stack.addEventListener('click', (event) => { if (!(event.target as Element).closest('a, button') && !getSelection()?.toString()) onward(); });
    pin.append(stack);
    new ResizeObserver(() => fit(cards)).observe(stack);
    document.fonts.addEventListener('loadingdone', () => fit(cards));

    let top = -1, forward = true, turned = 0, resting = 0;
    /** Which card lies on top. One goes as soon as the guest sets off from it, and comes back as soon as they turn round. */
    const lying = (p: number, goal?: number) => {
      const s = (p - FIRST) / GAP;
      if (forward ? s > turned : s < turned) turned = s;
      else if (Math.abs(s - turned) > 0.06) { forward = !forward; turned = s; }
      const found = goal !== undefined ? Math.ceil((goal - FIRST) / GAP - 0.02) : forward ? Math.ceil(s - 0.04) : Math.floor(s + 0.04);
      return clamp(found, 0, cards.length);
    };
    const lay = (next: number) => {
      const before = top;
      top = next;
      cards.forEach((card, i) => {
        card.classList.toggle('gone', i < top);
        card.classList.toggle('back', i >= top && i < before);
        card.style.setProperty('--deep', String(clamp(i - top, 0, 3)));
        card.inert = i !== top;
      });
      if (before >= 0) sound.card();
    };
    return ({ p, dt, goal }) => {
      show(stack, p > at(1.98) && p < FIRST + GAP * (BEHIND + 0.5));
      cards[0].style.setProperty('--open', ramp(at(2.4), at(3.48), p).toFixed(4));
      const next = lying(p, goal);
      if (next !== top) lay(next);
      resting = top === cards.length - 1 && goal === undefined ? resting + dt : 0;
      if (resting > 0.4) last.fetchMap();
    };
  },
};
