import type { Wedding } from './types.ts';
import { ashaVeer } from './weddings/asha-veer.ts';
import { longNames } from './weddings/long-names.ts';

/** Every wedding of this site. The first one also answers at the site's own address. */
export const weddings: Wedding[] = [ashaVeer, longNames];
export const published = (drafts: boolean) => weddings.filter((wedding) => drafts || !wedding.draft);
