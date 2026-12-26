import { opening } from './01-opening.ts';
import { boat } from './02-boat.ts';
import { gate } from './03-gate.ts';
import { mehendi } from './04-mehendi.ts';
import { sheeshMahal } from './05-sheesh-mahal.ts';
import { celebrations } from './06-celebrations.ts';
import { venue } from './07-venue.ts';
import { reply } from './08-reply.ts';
import { blessings } from './09-blessings.ts';
import { fireworks } from './10-fireworks.ts';
import type { Chapter } from './types.ts';

/** The journey, in order. */
export const chapters: Chapter[] = [
  opening, boat, gate, mehendi, sheeshMahal, celebrations, venue, reply, blessings, fireworks,
];

/** When the last chapter ends. */
export const END_HOUR = 21.5;
