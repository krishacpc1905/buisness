import { contacts } from '../wedding.ts';
import { el } from './page.ts';

/** Both families, side by side, each with the ways to reach them. */
export function contactList(withEmail: boolean) {
  const list = el('ul', 'contacts');
  for (const contact of contacts) {
    const item = el('li', 'contact');
    item.append(el('h3', '', contact.side));
    if (contact.person) item.append(el('p', 'person', contact.person));
    const number = el('a', 'number', contact.phone);
    number.href = contact.call;
    item.append(number);
    if (withEmail && contact.email) {
      const email = el('a', 'number', contact.email);
      email.href = `mailto:${contact.email}`;
      item.append(email);
    }
    const ways = el('div', 'ways');
    for (const [text, href] of [['Call', contact.call], ['WhatsApp', contact.whatsapp]]) {
      const link = el('a', 'chip', text);
      link.href = href;
      link.setAttribute('aria-label', `${text} ${contact.side}`);
      if (href.startsWith('https')) Object.assign(link, { target: '_blank', rel: 'noreferrer' });
      ways.append(link);
    }
    item.append(ways);
    list.append(item);
  }
  return list;
}
