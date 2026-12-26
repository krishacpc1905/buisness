import { dayOf, longDate, mapLink, names, wedding, weekday } from '../wedding.ts';
import { contactList } from './contacts.ts';
import { button, el } from './page.ts';

const ARCH = 'M10 370V165A40 40 0 0 1 36 108A42 42 0 0 1 84 60A60 60 0 0 1 150 22A60 60 0 0 1 216 60A42 42 0 0 1 264 108A40 40 0 0 1 290 165V370Z';

const mapButton = (address: string, what: string) => {
  const link = el('a', 'chip locate', 'Location');
  Object.assign(link, { href: mapLink(address), target: '_blank', rel: 'noreferrer' });
  link.setAttribute('aria-label', `Location of ${what} on the map`);
  return link;
};

const venueAddress = `${wedding.venue.name}, ${wedding.venue.address}`;

function eventBlock(event: (typeof wedding.celebrations)[number]) {
  const block = el('li', 'block');
  block.style.setProperty('--colour', event.colour);
  const top = el('div', 'heading');
  top.append(el('h4', '', event.name), el('p', 'time', event.time));

  const address = event.address ?? venueAddress;
  const where = el('div', 'where');
  const words = el('div');
  words.append(el('p', 'place', event.place), el('p', 'address', address));
  where.append(words, mapButton(address, event.name));

  const dress = el('p', 'dress');
  const swatches = el('span', 'swatches');
  swatches.setAttribute('aria-hidden', 'true');
  for (const colour of event.swatches) swatches.append(Object.assign(el('i'), { style: `background:${colour}` }));
  dress.append(swatches, `Wear: ${event.dress}`);

  block.append(top, el('p', 'about', event.line), where, dress);
  return block;
}

/** The whole invitation on paper, for guests who want the details without the journey. */
export function invitationCard(guest: string, go: { journey: () => void; reply: () => Promise<void> }) {
  const card = el('dialog', 'invite');
  card.setAttribute('aria-label', `Invitation to the wedding of ${names}`);
  const sheet = el('article', 'sheet');
  // The card opens at its top, not at the first link inside it.
  sheet.tabIndex = -1;
  sheet.autofocus = true;

  const front = el('header', 'front');
  front.innerHTML = `<svg viewBox="0 0 300 380" aria-hidden="true">
    <clipPath id="arch"><path d="${ARCH}"/></clipPath>
    <image href="/photos/${wedding.story.at(-1)!.photo}" x="-60" y="-70" width="420" height="560" preserveAspectRatio="xMidYMid slice" clip-path="url(#arch)"/>
    <path d="${ARCH}" fill="none" stroke="#b98d4b" stroke-width="3"/>
  </svg>`;
  if (guest) front.append(el('p', 'big', `Dear ${guest},`));
  front.append(
    el('p', 'text', 'Together with our families, we invite you to the wedding of'),
    el('h2', 'title', names),
    el('p', 'when', `${weekday}, ${longDate}`),
    el('p', 'text', `${wedding.venue.name}, ${wedding.city}`),
  );
  sheet.append(front);

  const programme = el('section', 'programme');
  programme.setAttribute('aria-label', 'The celebrations');
  for (const day of new Set(wedding.celebrations.map((event) => event.day))) {
    const list = el('ul', 'blocks');
    list.append(...wedding.celebrations.filter((event) => event.day === day).map(eventBlock));
    programme.append(el('h3', 'big', dayOf(day)), list);
  }
  sheet.append(programme);

  const { travel, stay } = wedding.venue;
  const getting = el('section', 'getting');
  getting.append(el('h3', 'big', 'Getting there'), el('p', 'text', travel), el('p', 'text', stay));
  const talk = el('section');
  talk.append(el('h3', 'big', 'Contact us'), contactList(true));
  sheet.append(getting, talk);

  const reply = button('chip', 'Reply', async () => {
    reply.disabled = true;
    reply.textContent = 'Opening…';
    await go.reply();
    reply.disabled = false;
    reply.textContent = 'Reply';
  });
  const bar = el('div', 'bar');
  bar.append(
    button('chip', 'Back', () => card.close()),
    reply,
    button('chip lake', 'Take the journey', go.journey),
  );
  card.append(sheet, bar);
  document.body.append(card);
  return card;
}
