import { inOrder } from '../content/time.ts';
import type { Lang, Wedding } from '../content/types.ts';

export interface Reply {
  name: string;
  attending: boolean;
  /** 0 when they are not coming. */
  party: number;
  events: string[];
  message: string;
  language: Lang;
}
export type Field = 'name' | 'attending' | 'party' | 'events' | 'key';

/** Tidies text from outside. Marks that hide or reorder letters go; the joiners that Hindi and emoji need stay. */
const clean = (value: unknown, longest: number) => typeof value !== 'string' ? '' : [...value.normalize('NFC')
  .replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').trim()].slice(0, longest).join('');

/** The same rules as the form, checked again: the server does not trust the page. */
export function readReply(body: Record<string, unknown>, wedding: Wedding): { reply: Reply } | { wrong: Field[] } {
  const wrong: Field[] = [];
  const name = clean(body.name, 80).replace(/\s+/g, ' ');
  if (!/\p{L}/u.test(name)) wrong.push('name');
  const { attending } = body;
  if (typeof attending !== 'boolean') wrong.push('attending');
  let party = 0, events: string[] = [];
  if (attending === true) {
    party = body.party as number;
    if (!Number.isInteger(party) || party < 1 || party > wedding.rsvp.maxParty) wrong.push('party');
    const known = inOrder(wedding).map((event) => event.id);
    const asked = Array.isArray(body.events) ? body.events : [];
    events = known.filter((id) => asked.includes(id));
    if (!events.length || asked.some((id) => !known.includes(id))) wrong.push('events');
  }
  const language = wedding.languages.includes(body.language as Lang) ? body.language as Lang : wedding.languages[0];
  return wrong.length ? { wrong } : { reply: { name, attending: attending as boolean, party, events, message: clean(body.message, 600), language } };
}
