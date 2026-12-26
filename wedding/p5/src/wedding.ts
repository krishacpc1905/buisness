interface Celebration {
  name: string;
  line: string;
  /** Counted from the wedding date: -1 is the day before. */
  day: number;
  time: string;
  place: string;
  dress: string;
  /** The silk of its umbrella, and its colour on the cards. */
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
  first: 'Arjun',
  second: 'Nila',
  /** Year-month-day. Weekdays, and the days of the other celebrations, are worked out from it. */
  date: '2027-08-22',
  city: 'Kumarakom',
  tagline: 'Come when the rain does.',

  venue: {
    name: 'Punnamada House',
    address: 'Kumarakom, Kottayam, Kerala 686563',
    time: '10:15 in the morning',
    travel: 'Kochi airport is about two hours away by car, and Kottayam railway station about 40 minutes. The last stretch is by canoe.',
    stay: 'Rooms are held for our guests along the backwater. Tell us in your reply if you need one.',
  },

  celebrations: [
    { name: 'Haldi', line: 'Turmeric, wet grass and a great deal of laughing', day: -1, time: '10:00 AM', place: 'The front yard', dress: 'Yellow, and nothing you mind staining', colour: '#d99a16', swatches: ['#e9b52c', '#f6e6b4', '#7c9a3c'] },
    { name: 'Mehendi night', line: 'Henna, songs and both families on one veranda', day: -1, time: '6:30 PM', place: 'The long veranda', dress: 'Greens you can dance in', colour: '#1f6b4a', swatches: ['#1f6b4a', '#a8c256', '#c9752d'] },
    { name: 'Thalikettu', line: 'The thali is tied, the drums rise, and it is done', day: 0, time: '10:30 AM', place: 'The teak mandapam', dress: 'Kasavu, cream and gold', colour: '#b3261e', swatches: ['#efe6cf', '#b8873b', '#b3261e'] },
    { name: 'Reception', line: 'Lamps on the water, and nowhere else to be', day: 0, time: '6:30 PM', place: 'The lake jetty', dress: 'Silk, in the colours of the evening', colour: '#5b2f6b', swatches: ['#5b2f6b', '#c25a3a', '#d9b262'] },
  ] as Celebration[],

  /** Who guests can call: one contact for each family. The numbers and emails below are only samples. Leave person or email empty to hide it. */
  contacts: {
    first: { person: '', phone: '+91 00000 00001', email: 'arjun@example.com' },
    second: { person: '', phone: '+91 00000 00002', email: 'nila@example.com' },
  },

  /** Five photos from public/photos, one for each frame on the veranda. */
  story: [
    { photo: 'beach.webp', title: 'The first long walk', line: 'We talked until the tide took our shoes.' },
    { photo: 'forest.webp', title: 'The wrong path', line: 'One of us had the map. Neither of us read it.' },
    { photo: 'hills.webp', title: 'One shawl, two people', line: 'It was cold up there. We stayed anyway.' },
    { photo: 'meadow.webp', title: 'The dry week in June', line: 'It did not rain once. We noticed.' },
    { photo: 'jetty.webp', title: 'The jetty', line: 'And here, before the rain, we said yes.' },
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
export const venueAddress = `${wedding.venue.name}, ${wedding.venue.address}`;

export const contacts = ([['first', wedding.first], ['second', wedding.second]] as const).map(([key, name]) => {
  const contact = wedding.contacts[key];
  const digits = contact.phone.replace(/\D/g, '');
  return { ...contact, side: `${name}’s family`, call: `tel:+${digits}`, whatsapp: `https://wa.me/${digits}` };
});

/** The events as the closing card shows them. A shared block takes the place and colour of its last event. */
export const eventBlocks = [...new Set(wedding.celebrations.map((event) => event.block ?? event.name))].map((name) => {
  const events = wedding.celebrations.filter((event) => (event.block ?? event.name) === name);
  const last = events.at(-1)!;
  const address = last.address ?? venueAddress;
  return {
    name,
    colour: last.colour,
    date: dayOf(last.day),
    times: events.length === 1 ? last.time : events.map((event) => `${event.name} ${event.time}`.replaceAll(' ', '\u00a0')).join(', '),
    place: last.place,
    address,
    map: mapLink(address),
  };
});
