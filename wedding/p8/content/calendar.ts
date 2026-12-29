import { offsetAt, say, timesOf, venueOf } from './time.ts';
import type { Lang, Wedding, WeddingEvent } from './types.ts';

const pad = (n: number) => String(n).padStart(2, '0');
const utc = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, '');
const text = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** Calendar lines may be 75 bytes long; the rest goes on lines that begin with a space. */
function fold(line: string) {
  const parts: string[] = [];
  let part = '', size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > (parts.length ? 74 : 75)) { parts.push(part); part = ''; size = 0; }
    part += letter; size += bytes;
  }
  return [...parts, part].join('\r\n ');
}

/** A calendar file made from the same times as the countdown and the schedule. */
export function calendarFile(wedding: Wedding, events: WeddingEvent[], lang: Lang) {
  const zone = wedding.timezone;
  const times = events.map((event) => timesOf(event, wedding));
  const offsets = new Set(times.flatMap(({ start, end }) => [offsetAt(start, zone), offsetAt(end, zone)]));
  // One fixed offset can be written out as a timezone. If the clocks change in between, UTC is the safe way.
  const [offset] = offsets.size === 1 ? offsets : [undefined];
  const local = (at: number) => utc(at + (offset ?? 0) * 60000).slice(0, -1);
  const when = (name: string, at: number) => (offset === undefined ? `${name}:${utc(at)}` : `${name};TZID=${zone}:${local(at)}`);
  const sign = offset === undefined ? '' : `${offset < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(offset) / 60))}${pad(Math.abs(offset) % 60)}`;
  const couple = wedding.couple.map((person) => say(person.name, lang)).join(' & ');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Written in the Stars//Wedding invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...(offset === undefined ? [] : ['BEGIN:VTIMEZONE', `TZID:${zone}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', `TZOFFSETFROM:${sign}`, `TZOFFSETTO:${sign}`, 'END:STANDARD', 'END:VTIMEZONE']),
    ...events.flatMap((event, i) => {
      const venue = venueOf(event, wedding);
      return [
        'BEGIN:VEVENT', `UID:${event.id}@${wedding.slug}.invitation`, `DTSTAMP:${utc(times[i].start - 365 * 864e5)}`,
        when('DTSTART', times[i].start), when('DTEND', times[i].end),
        `SUMMARY:${text(`${say(event.title, lang)}: ${couple}`)}`,
        `LOCATION:${text(`${say(venue.name, lang)}, ${say(venue.address, lang)}`)}`,
        `DESCRIPTION:${text([say(event.line, lang), event.attire && say(event.attire.text, lang), venue.map].filter(Boolean).join('\n'))}`,
        `URL:${venue.map}`, 'END:VEVENT',
      ];
    }),
    'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}
