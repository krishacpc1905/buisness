import { closes, timesOf } from './time.ts';
import { STAMPS, type Text, type Wedding } from './types.ts';

/** Everything that is wrong with a record, in words. An empty list means it can be published. */
export function problems(wedding: Wedding, themes: string[], photoExists: (file: string) => boolean = () => true) {
  const found: string[] = [];
  const bad = (what: string) => found.push(`${wedding.slug || 'A wedding'}: ${what}`);
  const need = (text: Text | undefined, where: string) => {
    for (const lang of wedding.languages) if (!text?.[lang]?.trim()) bad(`${where} has no text in "${lang}"`);
  };
  const unique = (ids: string[], what: string) => {
    for (const id of new Set(ids.filter((each, i) => ids.indexOf(each) !== i))) bad(`${what} "${id}" is used twice`);
    for (const id of ids) if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) bad(`${what} "${id}" may only have small letters, digits and single dashes`);
  };
  const link = (url: string, where: string) => {
    if (!URL.canParse(url) || new URL(url).protocol !== 'https:') bad(`${where} "${url}" is not an https link`);
  };

  unique([wedding.slug], 'The slug');
  if (['api', 'assets', 'art', 'photos', 'host'].includes(wedding.slug)) bad('this slug is a folder of the site');
  if (!themes.includes(wedding.theme)) bad(`there is no theme "${wedding.theme}"; there is ${themes.join(', ')}`);
  if (!wedding.languages.length) bad('it needs a language');
  if (wedding.couple.length !== 2) bad('the couple is two people');
  wedding.couple.forEach((person, i) => { need(person.name, `Name ${i + 1}`); need(person.family, `Family line ${i + 1}`); });
  for (const [where, text] of Object.entries({ City: wedding.city, Welcome: wedding.welcome, Closing: wedding.closing })) need(text, where);
  if (wedding.gifts) need(wedding.gifts, 'Gifts');

  try {
    new Intl.DateTimeFormat('en', { timeZone: wedding.timezone });
  } catch {
    bad(`"${wedding.timezone}" is not a timezone`);
    return found;
  }

  if (!wedding.events.length) bad('it has no events');
  unique(wedding.events.map((event) => event.id), 'Event');
  unique(wedding.venues.map((venue) => venue.id), 'Venue');
  for (const event of wedding.events) {
    const where = `Event "${event.id}"`;
    need(event.title, `${where} title`); need(event.line, `${where} line`);
    if (event.attire) {
      need(event.attire.text, `${where} attire`);
      for (const colour of event.attire.colours) if (!/^#[0-9a-f]{6}$/i.test(colour)) bad(`${where} colour "${colour}" is not like #ad3a1e`);
    }
    if (event.pickup) need(event.pickup, `${where} pickup`);
    if (!STAMPS.includes(event.stamp)) bad(`${where} has no stamp "${event.stamp}"`);
    if (!wedding.venues.some((venue) => venue.id === event.venue)) bad(`${where} is at "${event.venue}", which is not one of the venues`);
    try {
      const { start, end } = timesOf(event, wedding);
      if (end <= start) bad(`${where} ends before it starts`);
      if (end - start > 24 * 3600_000) bad(`${where} lasts longer than a day`);
    } catch (error) {
      bad(`${where}: ${(error as Error).message}`);
    }
  }
  for (const venue of wedding.venues) {
    need(venue.name, `Venue "${venue.id}" name`); need(venue.address, `Venue "${venue.id}" address`);
    link(venue.map, `Venue "${venue.id}" map`);
    if (!venue.find.trim()) bad(`Venue "${venue.id}" has no words for the small map`);
    if (!wedding.events.some((event) => event.venue === venue.id)) bad(`nothing happens at venue "${venue.id}"`);
  }
  const primary = wedding.events.find((event) => event.id === wedding.primary);
  if (!primary) bad(`the primary event "${wedding.primary}" is not one of the events`);

  for (const photo of wedding.photos) {
    need(photo.alt, `Photo ${photo.file}`);
    if (photo.caption) need(photo.caption, `Photo ${photo.file} caption`);
    if (!photoExists(photo.file)) bad(`public/photos/${photo.file} does not exist`);
  }
  for (const [i, hotel] of (wedding.travel?.hotels ?? []).entries()) { need(hotel.name, `Hotel ${i + 1}`); need(hotel.note, `Hotel ${i + 1} note`); }
  if (wedding.travel?.arrive) need(wedding.travel.arrive, 'Arriving');
  if (!wedding.contacts.length) bad('it needs a host contact');
  for (const contact of wedding.contacts) {
    need(contact.name, 'Contact');
    if (!/^\+[0-9][0-9 ]{7,18}$/.test(contact.phone)) bad(`phone "${contact.phone}" must start with + and the country`);
  }
  if (!Number.isInteger(wedding.rsvp.maxParty) || wedding.rsvp.maxParty < 1 || wedding.rsvp.maxParty > 20) bad('the largest party must be 1 to 20');
  try {
    if (primary && closes(wedding) >= timesOf(primary, wedding).start) bad('replies close after the wedding has begun');
  } catch {
    bad(`the last day for replies "${wedding.rsvp.deadline}" is not a day like 2028-01-20`);
  }
  return found;
}

/** Things that are fine on this computer and wrong in front of guests. */
export const warnings = (wedding: Wedding) => wedding.contacts.some(({ phone }) => phone.includes('00000 0000'))
  ? [`${wedding.slug}: the phone numbers are still samples. Replace them before sharing the invitation.`] : [];
