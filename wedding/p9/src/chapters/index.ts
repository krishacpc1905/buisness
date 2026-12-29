import { darbar } from './darbar.ts';
import { ganesh } from './ganesh.ts';
import { ginti } from './ginti.ts';
import { mandir } from './mandir.ts';
import { nimantran } from './nimantran.ts';
import { patrika } from './patrika.ts';
import type { Chapter } from './types.ts';
import { utsav } from './utsav.ts';
import { welcome } from './welcome.ts';
import { yaadein } from './yaadein.ts';

/** The journey, in order. */
export const chapters: Chapter[] = [welcome, mandir, ganesh, darbar, patrika, utsav, ginti, yaadein, nimantran];

/** The hour along the journey: [chapter, how far into it, hour]. The day runs once, from sunrise to a night of lamps. */
export const HOURS: [id: string, at: number, hour: number][] = [
  ['welcome', 0, 6.5], ['mandir', 0.2, 6.95], ['ganesh', 0.2, 7.4], ['ganesh', 0.85, 7.6], ['darbar', 0.3, 11.4], ['darbar', 0.6, 12.1], ['darbar', 0.82, 12.5],
  ['patrika', 0.2, 16.9], ['patrika', 0.7, 17.5], ['utsav', 0.2, 17.95], ['utsav', 0.75, 18.6], ['ginti', 0, 18.95], ['ginti', 0.5, 19.35], ['yaadein', 0, 19.5], ['yaadein', 1, 19.95], ['nimantran', 1, 20.6],
];
