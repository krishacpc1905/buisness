import type { Wedding } from './types.ts';
import { longNames } from './weddings/long-names.ts';
import { taraIshaan } from './weddings/tara-ishaan.ts';

/** Every wedding of this site. The first one also answers at the site's own address. */
export const weddings: Wedding[] = [taraIshaan, longNames];
export const published = (drafts: boolean) => weddings.filter((wedding) => drafts || !wedding.draft);
