import { dayOf, longDate, mapLink, names, venueAddress, wedding, weekday } from '../wedding.ts';
import { onReply, savedReply, type Reply } from './api.ts';
import { contactList } from './contacts.ts';
import { button, el } from './page.ts';
import { buildForm } from './reply-form.ts';

const mapButton = (address: string, what: string) => {
  const link = el('a', 'chip locate', 'Location');
  Object.assign(link, { href: mapLink(address), target: '_blank', rel: 'noreferrer' });
  link.setAttribute('aria-label', `Location of ${what} on the map`);
  return link;
};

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

/** The same questions as on the jetty, with a plain button. Shows a thank-you once the reply is in. */
function replySection(guest: string) {
  const section = el('section', 'answer');
  section.setAttribute('aria-label', 'Your reply');
  // Lets the "Reply" button move keyboard focus here.
  section.tabIndex = -1;
  const body = el('div');
  const ask = () => {
    const send = el('button', 'chip red wide', 'Send my reply');
    send.type = 'submit';
    const ui = buildForm(guest, send, 'send it again');
    ui.form.addEventListener('submit', async () => {
      if (send.disabled) return;
      if (!ui.ready()) {
        ui.form.querySelector('input')!.scrollIntoView({ block: 'center' });
        return;
      }
      send.disabled = true;
      send.textContent = 'Sending…';
      await ui.send();
      send.disabled = false;
      send.textContent = 'Send my reply';
    });
    body.replaceChildren(ui.form);
  };
  const thank = (answer: Reply) => {
    const words = el('p', 'text', answer.coming ? `See you in ${wedding.city}. We have your reply.` : 'We will miss you. We have your reply.');
    words.setAttribute('role', 'status');
    body.replaceChildren(el('h4', '', answer.coming ? `Thank you, ${answer.name}.` : `Thank you for telling us, ${answer.name}.`), words, button('chip', 'Change my reply', ask));
  };
  const before = savedReply();
  if (before) thank(before.reply); else ask();
  onReply((answer) => {
    thank(answer);
    // The thank-you is much shorter than the form, so what the guest was looking at has moved.
    section.scrollIntoView({ block: 'center' });
  });
  section.append(el('h3', 'big', 'Your reply'), body);
  return section;
}

/** The whole invitation on one card, for guests who want the details without the journey. Its look is the card designed in Canva. */
export function invitationCard(guest: string, journey: () => void) {
  const card = el('dialog', 'invite');
  card.setAttribute('aria-label', `Invitation to the wedding of ${names}`);
  const sheet = el('article', 'sheet');
  // The card opens at its top, not at the first link inside it.
  sheet.tabIndex = -1;
  sheet.autofocus = true;

  const picture = el('img', 'art');
  Object.assign(picture, { src: `${import.meta.env.BASE_URL}card.webp`, width: 1000, height: 871, alt: 'Two people in a teak canoe, under a red temple umbrella, in the rain' });
  const front = el('header', 'front');
  if (guest) front.append(el('p', 'text', `Dear ${guest},`));
  front.append(
    el('p', 'text', 'Together with our families, we invite you to the wedding of'),
    el('h2', 'title', names),
    el('p', 'when', `${weekday}, ${longDate}`),
    el('p', 'text', `${wedding.venue.name}, ${wedding.city}`),
    el('p', 'tagline', wedding.tagline),
  );

  const programme = el('section', 'programme');
  programme.setAttribute('aria-label', 'The celebrations');
  for (const day of new Set(wedding.celebrations.map((event) => event.day))) {
    const list = el('ul', 'blocks');
    list.append(...wedding.celebrations.filter((event) => event.day === day).map(eventBlock));
    programme.append(el('h3', 'big', dayOf(day)), list);
  }

  const { travel, stay } = wedding.venue;
  const getting = el('section', 'getting');
  getting.append(el('h3', 'big', 'Getting there'), el('p', 'text', travel), el('p', 'text', stay));
  const talk = el('section');
  talk.append(el('h3', 'big', 'Contact us'), contactList(true));
  const inside = el('div', 'inside');
  const answer = replySection(guest);
  inside.append(front, programme, getting, answer, talk);
  sheet.append(picture, inside);

  const reply = button('chip', 'Reply', () => {
    answer.focus({ preventScroll: true });
    answer.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  const bar = el('div', 'bar');
  bar.append(button('chip', 'Back', () => card.close()), reply, button('chip red', 'Take the journey', journey));
  card.append(sheet, bar);
  document.body.append(card);
  return card;
}
