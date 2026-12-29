/** What a wedding is made of. Every name, date and place on the page, in the calendar files and in the replies comes from one record. */
export type Lang = 'en' | 'hi';
/** The first language of a record must be complete; `npm run build` checks the others. */
export type Text = Partial<Record<Lang, string>>;

export const STAMPS = ['mehendi', 'haldi', 'dhol', 'kalash', 'thali'] as const;
export type Stamp = (typeof STAMPS)[number];

export interface Venue {
  id: string;
  name: Text;
  /** Shown as written, and copied by the Copy button. */
  address: Text;
  /** An https link that opens the place in a map app. */
  map: string;
  /** Words for the small map that loads when a guest asks for it. */
  find: string;
}

export interface WeddingEvent {
  /** Never change it after the invitation is out: replies and calendar entries point to it. */
  id: string;
  title: Text;
  line: Text;
  stamp: Stamp;
  /** Local time at the wedding: 2028-02-14T10:30 */
  start: string;
  end: string;
  venue: string;
  attire?: { text: Text; colours: string[] };
  pickup?: Text;
}

export interface Wedding {
  /** The address of the page, and the name its replies are kept under. */
  slug: string;
  theme: string;
  /** Only for trying things out: left out of the real build. */
  draft?: boolean;
  /** The first is the one guests see first. */
  languages: Lang[];
  couple: { name: Text; family: Text }[];
  /** On the cover's seal. */
  monogram: string;
  city: Text;
  welcome: Text;
  /** The event the countdown and the date seal are about. */
  primary: string;
  /** Such as Asia/Kolkata. */
  timezone: string;
  events: WeddingEvent[];
  venues: Venue[];
  /** Files in public/photos. Leave empty to hide the gallery. */
  photos: { file: string; alt: Text; caption?: Text; credit?: string }[];
  travel?: { arrive?: Text; hotels: { name: Text; note: Text }[] };
  gifts?: Text;
  contacts: { name: Text; phone: string }[];
  rsvp: { /** The last day for replies, at the wedding. */ deadline: string; maxParty: number };
  closing: Text;
}
