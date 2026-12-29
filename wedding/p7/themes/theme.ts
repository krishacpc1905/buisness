import type { Lang, Wedding } from '../content/types.ts';

/** What the site gives a theme besides the record. */
export interface Place {
  lang: Lang;
  /** The address of this page, such as /asha-veer/hi/ */
  here: string;
  /** The same page in the other languages. */
  others: { lang: Lang; href: string }[];
  /** Shown without a backend: the form says so and sends nothing. */
  demo: boolean;
}
/** A design. It turns a record into the inside of the page; the site adds the head, the calendar files and the replies. */
export interface Theme {
  /** The colour around the page on a phone. */
  colour: string;
  body(wedding: Wedding, place: Place): string;
  /** Pictures the first screen needs, fetched before anything else. */
  first: string[];
}
