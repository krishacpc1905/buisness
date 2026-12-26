import { eventBlocks } from '../wedding.ts';
import { contactList } from './contacts.ts';
import { el } from './page.ts';

/** The closing card: every event as one block, with its day, time, place and a button that opens the map. Then both families' numbers. */
export function eventsCard() {
  const card = el('section', 'events card');
  card.setAttribute('aria-label', 'All the events');
  const list = el('ul', 'blocks');
  for (const event of eventBlocks) {
    const block = el('li', 'block');
    block.style.setProperty('--colour', event.colour);
    const where = el('div', 'where');
    const words = el('div');
    words.append(el('p', 'place', event.place), el('p', 'address', event.address));
    const link = el('a', 'chip locate', 'Location');
    link.href = event.map;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.setAttribute('aria-label', `Location of ${event.name} on the map`);
    where.append(words, link);
    block.append(el('h3', '', event.name), el('p', 'when', `${event.date} · ${event.times}`), where);
    list.append(block);
  }
  card.append(el('h2', 'big', 'Join us for'), list, el('h2', 'big', 'Contact us'), contactList(false));
  return card;
}
