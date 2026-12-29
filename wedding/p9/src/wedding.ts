export interface Celebration {
  name: string;
  line: string;
  /** Counted from the wedding date: -1 is the day before. */
  day: number;
  time: string;
  place: string;
  dress: string;
  /** The colour of its card and the drawing on it. */
  look: 'haldi' | 'mehendi' | 'sangeet' | 'pheras' | 'reception';
  /** Only for an event away from the main venue: a Google Maps link of its own. */
  mapUrl?: string;
}

/**
 * The one file to edit for a new family.
 * Every name, date, place and line on the site reads from here.
 * Everything marked SAMPLE still has to be replaced; building the site warns while any of it is left.
 */
export const wedding = {
  /** The opening message reads "The Aggrawal Family invites you". */
  family: 'Aggrawal',
  /** SAMPLE names. */
  first: 'Raghav',
  second: 'Vaidehi',
  /** SAMPLE. Year-month-day. Weekdays, and the days of the other events, are worked out from it. */
  date: '2027-12-05',
  /** The moment the countdown runs to, in Indian time. */
  countTo: '19:00',
  countName: 'the pheras',

  venue: {
    /** SAMPLE. The name guests should look for at the gate. */
    name: 'Wedding venue',
    area: 'Adajan, Surat',
    address: 'Adajan, Surat, Gujarat',
    /** Paste the venue's Google Maps link here. While it is empty, the button and the map show Adajan, Surat. */
    mapUrl: '',
    travel: 'Surat railway station and Surat airport are both a short drive from Adajan.',
  },

  /** SAMPLE events: check every name, time and place. Each has a card behind the invitation, in this order. */
  celebrations: [
    { name: 'Ganesh Sthapana and Haldi', line: 'Ganesh ji is welcomed home, and then the turmeric comes out.', day: -1, time: '10:00 AM', place: 'Family home, Adajan', dress: 'Yellow', look: 'haldi' },
    { name: 'Mehendi', line: 'Henna on every hand, and dhol by the end of it.', day: -1, time: '4:00 PM', place: 'Family home, Adajan', dress: 'Greens', look: 'mehendi' },
    { name: 'Sangeet', line: 'Both families have been practising. Some of us needed it.', day: -1, time: '7:30 PM', place: 'Wedding venue, Adajan', dress: 'Something you can dance in', look: 'sangeet' },
    { name: 'Baraat and Pheras', line: 'Seven steps round the fire, with all of you as witness.', day: 0, time: 'Baraat 5:00 PM, pheras 7:00 PM', place: 'Wedding venue, Adajan', dress: 'Saffron, red and gold', look: 'pheras' },
    { name: 'Reception', line: 'Dinner, blessings and a great many photographs.', day: 1, time: '7:30 PM', place: 'Wedding venue, Adajan', dress: 'Indian formal', look: 'reception' },
  ] as Celebration[],

  /** SAMPLE numbers. Who guests can call: one contact for each side. Leave person empty to hide it. */
  contacts: {
    first: { person: '', phone: '+91 00000 00001', email: '' },
    second: { person: '', phone: '+91 00000 00002', email: '' },
  },

  /** The photographs along the river, from public/photos. Run "npm run photos" after changing the folder. */
  photos: [
    { file: '1.webp', title: 'By the sea' },
    { file: '2.webp', title: 'Under the trees' },
    { file: '3.webp', title: 'Up in the hills' },
    { file: '4.webp', title: 'At the palace' },
    { file: '5.webp', title: 'On the road' },
    { file: '6.webp', title: 'At the jetty' },
    { file: '7.webp', title: 'In the meadow' },
  ],

  meals: ['Vegetarian', 'Jain'],
};

const base = new Date(`${wedding.date}T00:00:00Z`);
if (Number.isNaN(base.getTime())) throw new Error(`wedding.ts: "${wedding.date}" is not a year-month-day date`);

const format = (options: Intl.DateTimeFormatOptions, offset = 0) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(base.getTime() + offset * 864e5));

export const names = `${wedding.first} & ${wedding.second}`;
export const weekday = format({ weekday: 'long' });
export const longDate = format({ day: 'numeric', month: 'long', year: 'numeric' });
export const dayOf = (offset: number) => `${format({ weekday: 'long' }, offset)}, ${format({ day: 'numeric', month: 'long' }, offset)}`;
/** The instant the countdown ends, whatever clock the guest's phone keeps. */
export const moment = new Date(`${wedding.date}T${wedding.countTo}:00+05:30`).getTime();

const search = `${wedding.venue.name === 'Wedding venue' ? '' : `${wedding.venue.name}, `}${wedding.venue.address}`;
export const mapLink = wedding.venue.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(search)}`;
export const mapFrame = `https://www.google.com/maps?q=${encodeURIComponent(search)}&z=14&output=embed`;

export const contacts = ([['first', wedding.first], ['second', wedding.second]] as const).map(([key, name]) => {
  const contact = wedding.contacts[key];
  const digits = contact.phone.replace(/\D/g, '');
  return { ...contact, side: `${name}’s family`, call: `tel:+${digits}`, whatsapp: `https://wa.me/${digits}` };
});

/** What is still a sample, for the warning when the site is built. */
export const samples = [
  wedding.first === 'Raghav' && wedding.second === 'Vaidehi' && 'the couple’s names',
  contacts.some(({ phone }) => phone.includes('00000 0000')) && 'the phone numbers',
  wedding.venue.name === 'Wedding venue' && 'the venue’s name',
  !wedding.venue.mapUrl && 'the venue’s map link',
  wedding.date === '2027-12-05' && 'the date',
].filter((item): item is string => !!item);
