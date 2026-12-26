import { rain } from './01-rain.ts';
import { canoe } from './02-canoe.ts';
import { gate } from './03-gate.ts';
import { flowers } from './04-flowers.ts';
import { veranda } from './05-veranda.ts';
import { umbrellas } from './06-umbrellas.ts';
import { mandapam } from './07-mandapam.ts';
import { reply } from './08-reply.ts';
import { fireflies } from './09-fireflies.ts';
import type { Chapter } from './types.ts';

/** The journey, in order. */
export const chapters: Chapter[] = [rain, canoe, gate, flowers, veranda, umbrellas, mandapam, reply, fireflies];

/** When the last chapter ends. */
export const END_HOUR = 20.8;

/** The weather along the journey: [journey position, how hard it rains, how thick the clouds are, how wet everything is]. */
export const WEATHER: [at: number, rain: number, storm: number, wet: number][] = [
  [0, 1, 1, 1],
  [1.2, 0.9, 1, 1],
  [1.75, 0.35, 0.8, 1],
  [2.05, 0.12, 0.5, 1],
  [2.4, 0, 0.26, 0.96],
  [3, 0, 0.06, 0.8],
  [4, 0, 0, 0.55],
  [5, 0, 0, 0.36],
  [6.2, 0, 0, 0.12],
  [7, 0, 0, 0],
];
