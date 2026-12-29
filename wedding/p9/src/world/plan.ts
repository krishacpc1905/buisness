/**
 * Where everything stands, in metres. The mandir faces east, as in Ayodhya: guests come from +z and walk towards -z.
 * The Saryu runs past the north side (+x) and the front (+z), and its water is y = 0.
 */
export const TERRACE = 6;
export const FLOOR = 10;
/** The front stair. 32 steps, as many as the real mandir has. */
export const STAIR = { top: 30, foot: 40.24, steps: 32, half: 5 };
/** The way out to the river, on the north side. */
export const EXIT = { top: 19, foot: 27.32, steps: 26, z: -1, half: 3.6 };
/** The terrace, whose edge turns the corner above the river. */
export const EDGE = { x: 36, z: 50, back: -62, side: -70, corner: 8 };
/** The ghat: flights of steps with two landings between them, measured outward from the terrace edge. */
export const GHAT = { upper: { from: 4, to: 9, y: 4 }, lower: { from: 13, to: 21, y: 2 }, end: 26 };
/** The three halls and the sanctum, by the middle of their domes. */
export const HALL = { nritya: 22.8, rang: 11.7, sabha: -1, side: 14.5 };
export const GANESH = { x: -7, z: 11.7, base: FLOOR + 0.92, size: 1.3 };
export const DARBAR = { z: -16.6, base: FLOOR + 1.18, size: 1.3 };
/** Lamp towers along the terrace above the river, one for each celebration. They are lit at dusk. */
export const TOWERS = { x: 32.4, from: 5, to: 33 };
export const towerAt = (i: number, count: number) => TOWERS.from + (count > 1 ? (i / (count - 1)) * (TOWERS.to - TOWERS.from) : 0);
/** The photographs hang between these arches on the lower landing. */
export const ARCADE = { x: 56, from: -11.4, step: 3.7, base: 2 };
