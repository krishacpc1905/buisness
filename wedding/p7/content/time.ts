import type { Lang, Text, Wedding, WeddingEvent } from './types.ts';

export const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN' };
export const say = (text: Text, lang: Lang) => text[lang] ?? '';

/** Minutes that a timezone is ahead of UTC at a moment. */
export function offsetAt(at: number, zone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(at).map(({ type, value }) => [type, Number(value)]));
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(at / 1000) * 1000) / 60000);
}

/** The moment of a local time such as 2028-02-14T10:30 in a timezone. */
export function moment(local: string, zone: string) {
  const asUtc = Date.parse(`${local}:00Z`);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local) || Number.isNaN(asUtc) || new Date(asUtc).toISOString().slice(0, 16) !== local) throw new Error(`"${local}" is not a time like 2028-02-14T10:30`);
  // A second look settles the days on which clocks change.
  const first = asUtc - offsetAt(asUtc, zone) * 60000;
  return asUtc - offsetAt(first, zone) * 60000;
}

/** The end of the last day for replies. */
export const closes = (wedding: Wedding) => moment(`${wedding.rsvp.deadline}T23:59`, wedding.timezone) + 59_999;

export const timesOf = (event: WeddingEvent, wedding: Wedding) => ({ start: moment(event.start, wedding.timezone), end: moment(event.end, wedding.timezone) });
export const inOrder = (wedding: Wedding) => wedding.events.toSorted((a, b) => a.start.localeCompare(b.start));
export const primaryOf = (wedding: Wedding) => wedding.events.find((event) => event.id === wedding.primary)!;
export const venueOf = (event: WeddingEvent, wedding: Wedding) => wedding.venues.find((venue) => venue.id === event.venue)!;

export function format(at: number, zone: string, lang: Lang, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(LOCALE[lang], { timeZone: zone, ...options }).format(at).replaceAll('\u202f', ' ');
}
export const longDay = (at: number, zone: string, lang: Lang) => format(at, zone, lang, { weekday: 'long', day: 'numeric', month: 'long' });
export const longDate = (at: number, zone: string, lang: Lang) => format(at, zone, lang, { day: 'numeric', month: 'long', year: 'numeric' });
/** 10:30 am, and सुबह 10:30 in Hindi, where the part of the day comes first. */
export function clock(at: number, zone: string, lang: Lang) {
  if (lang === 'en') return format(at, zone, lang, { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  const hour = Number(format(at, zone, 'en', { hour: 'numeric', hourCycle: 'h23' }));
  const part = hour < 4 ? 'रात' : hour < 12 ? 'सुबह' : hour < 16 ? 'दोपहर' : hour < 20 ? 'शाम' : 'रात';
  return `${part} ${hour % 12 || 12}:${format(at, zone, 'en', { minute: '2-digit' }).padStart(2, '0')}`;
}
