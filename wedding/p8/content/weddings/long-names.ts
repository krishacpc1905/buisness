import type { Wedding } from '../types.ts';

const map = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/** The awkward one: very long names, one language, no photos, no travel notes, four venues and clocks that change. */
export const longNames: Wedding = {
  slug: 'long-names-test',
  theme: 'stars',
  draft: true,
  languages: ['en'],
  couple: [
    { name: { en: 'Annapurneshwari' }, family: { en: 'Daughter of Dr Lakshminarayanan Venkataraghavan and the late Smt Rajarajeswari Venkataraghavan' } },
    { name: { en: 'Maximilian' }, family: { en: 'Son of Bartholomew and Wilhelmina Featherstonehaugh-Montgomery' } },
  ],
  monogram: 'A & M',
  city: { en: 'Thiruvananthapuram and London' },
  welcome: { en: 'Two families, two countries and four venues. Thank you for reading the schedule carefully.' },
  primary: 'ceremony',
  timezone: 'Europe/London',
  events: [
    { id: 'welcome-supper', stamp: 'telescope', venue: 'boathouse', start: '2028-03-24T18:30', end: '2028-03-24T22:00', title: { en: 'Welcome supper and introductions' }, line: { en: 'Name badges will be provided, and needed.' } },
    { id: 'ceremony', stamp: 'flame', venue: 'hall', start: '2028-03-25T11:00', end: '2028-03-25T13:00', title: { en: 'The ceremony' }, line: { en: 'Please be seated by a quarter to eleven.' }, attire: { text: { en: 'Kanjeevaram silk, morning dress or anything in between' }, colours: ['#7c1f2c', '#c9962b'] } },
    { id: 'dancing', stamp: 'drum', venue: 'pavilion', start: '2028-03-25T20:00', end: '2028-03-26T02:30', title: { en: 'Dancing until the clocks go forward' }, line: { en: 'They do so at one in the morning, so the night is an hour shorter.' } },
    { id: 'breakfast', stamp: 'lantern', venue: 'garden', start: '2028-03-26T10:00', end: '2028-03-26T12:00', title: { en: 'A slow breakfast' }, line: { en: 'Dosas and marmalade.' } },
  ],
  venues: [
    { id: 'boathouse', name: { en: 'The Boathouse' }, address: { en: 'Lower Mall, Hammersmith, London W6 9DJ' }, map: map('Lower Mall Hammersmith London W6'), find: 'Lower Mall, Hammersmith, London' },
    { id: 'hall', name: { en: 'The Old Assembly Hall and Winter Gardens' }, address: { en: 'Richmond Road, Twickenham, London TW1' }, map: map('Richmond Road Twickenham London'), find: 'Richmond Road, Twickenham, London' },
    { id: 'pavilion', name: { en: 'The Cricket Pavilion' }, address: { en: 'Kew Green, Richmond, London TW9' }, map: map('Kew Green London'), find: 'Kew Green, London' },
    { id: 'garden', name: { en: 'The Walled Garden' }, address: { en: 'Ham, Richmond, London TW10' }, map: map('Ham Richmond London'), find: 'Ham, Richmond, London' },
  ],
  photos: [],
  contacts: [{ name: { en: 'Wilhelmina Featherstonehaugh-Montgomery' }, phone: '+44 00000 00000' }],
  rsvp: { deadline: '2028-02-29', maxParty: 4 },
  closing: { en: 'With love, and with thanks for your patience.' },
};
