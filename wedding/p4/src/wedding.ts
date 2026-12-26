interface Celebration {
  name: string;
  line: string;
  /** Counted from the wedding date: -1 is the day before. */
  day: number;
  time: string;
  place: string;
  dress: string;
  colour: string;
  swatches: string[];
  /** Events with the same `block` share one block on the closing card. */
  block?: string;
  /** Only for an event away from the main venue: the address its Location button opens. */
  address?: string;
}

/**
 * The one file to edit for a new couple.
 * Every name, date, place and line of story on the site reads from here.
 */
export const wedding = {
  first: 'Aarav',
  second: 'Meera',
  /** Year-month-day. Weekdays, and the days of the other celebrations, are worked out from it. */
  date: '2027-02-20',
  city: 'Udaipur',

  venue: {
    name: 'The Lake Palace',
    address: 'Lake Pichola, Udaipur, Rajasthan 313001',
    time: '7:30 PM',
    travel: 'Udaipur airport is about 45 minutes from the lake by car. The boat leaves from the city ghat.',
    stay: 'Rooms are held for our guests on the lake shore. Tell us in your reply if you need one.',
  },

  celebrations: [
    { name: 'Haldi', line: 'Turmeric, laughter and blessings, the morning before', day: -1, time: '10:00 AM', place: 'The courtyard', dress: 'Yellow, and nothing you mind staining', colour: '#e7a817', swatches: ['#f2c230', '#fff3cf', '#e08a1e'] },
    { name: 'Sangeet', line: 'A night of music, with both families on one stage', day: -1, time: '7:30 PM', place: 'The roof terrace', dress: 'Bright silks to dance in', colour: '#c2186b', swatches: ['#d6237a', '#5a2a83', '#f0a63a'] },
    { name: 'Baraat', line: 'The groom’s family dance him to the door', day: 0, block: 'Wedding', time: '5:00 PM', place: 'From the lake ghat', dress: 'Safa and sherwani', colour: '#e8761e', swatches: ['#ef7f22', '#fff1dc', '#b92f27'] },
    { name: 'Pheras', line: 'Seven rounds of the sacred fire, seven promises', day: 0, block: 'Wedding', time: '8:30 PM', place: 'The marble pavilion', dress: 'Reds, golds and ivory', colour: '#a5161d', swatches: ['#a5161d', '#d6aa57', '#f7f1e3'] },
    { name: 'Reception', line: 'Dinner under the stars, above the lake', day: 1, time: '8:00 PM', place: 'The lake terrace', dress: 'Evening jewel tones', colour: '#2a4fa3', swatches: ['#27408b', '#c9ccd6', '#d6aa57'] },
  ] as Celebration[],

  /** Who guests can call: one contact for each family. The numbers and emails below are only samples. Leave person or email empty to hide it. */
  contacts: {
    first: { person: '', phone: '+91 00000 00001', email: 'aarav@example.com' },
    second: { person: '', phone: '+91 00000 00002', email: 'meera@example.com' },
  },

  /** Five photos from public/photos, one for each mirror. */
  story: [
    { photo: 'beach.webp', title: 'The long beach', line: 'We walked until the tide chased us home.' },
    { photo: 'forest.webp', title: 'The forest path', line: 'One of us had the map. Neither of us read it.' },
    { photo: 'hills.webp', title: 'Above the valley', line: 'Cold wind, one shawl, no hurry.' },
    { photo: 'road.webp', title: 'The open road', line: 'The car stopped. We did not mind.' },
    { photo: 'palace.webp', title: 'The palace steps', line: 'And here, we said yes.' },
  ],
};

const base = new Date(`${wedding.date}T00:00:00Z`);
if (Number.isNaN(base.getTime())) throw new Error(`wedding.ts: "${wedding.date}" is not a year-month-day date`);

const format = (options: Intl.DateTimeFormatOptions, offset = 0) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(base.getTime() + offset * 864e5));

export const names = `${wedding.first} & ${wedding.second}`;
export const initials = [wedding.first[0], wedding.second[0]] as const;
export const weekday = format({ weekday: 'long' });
export const longDate = format({ day: 'numeric', month: 'long', year: 'numeric' });
export const dayOf = (offset: number) => `${format({ weekday: 'long' }, offset)}, ${format({ day: 'numeric', month: 'long' }, offset)}`;

export const mapLink = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export const contacts = ([['first', wedding.first], ['second', wedding.second]] as const).map(([key, name]) => {
  const contact = wedding.contacts[key];
  const digits = contact.phone.replace(/\D/g, '');
  return { ...contact, side: `${name}’s family`, call: `tel:+${digits}`, whatsapp: `https://wa.me/${digits}` };
});

/** The events as the closing card shows them. A shared block takes the place and colour of its last event. */
export const eventBlocks = [...new Set(wedding.celebrations.map((event) => event.block ?? event.name))].map((name) => {
  const events = wedding.celebrations.filter((event) => (event.block ?? event.name) === name);
  const last = events.at(-1)!;
  const address = last.address ?? `${wedding.venue.name}, ${wedding.venue.address}`;
  return {
    name,
    colour: last.colour,
    date: dayOf(last.day),
    times: events.length === 1 ? last.time : events.map((event) => `${event.name} ${event.time}`.replaceAll(' ', '\u00a0')).join(' · '),
    place: last.place,
    address,
    map: mapLink(address),
  };
});
