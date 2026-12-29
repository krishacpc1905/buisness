import type { Stamp } from '../../content/types.ts';

type Point = [number, number];

/** Each numeral as stars, in the order a hand would draw it, in a box of 1 by 1. A point that comes twice is one star. */
const NUMERALS: Point[][] = [
  [[0.5, 0], [0.04, 0.27], [0.04, 0.73], [0.5, 1], [0.96, 0.73], [0.96, 0.27], [0.5, 0]],
  [[0.22, 0.2], [0.68, 0], [0.68, 1]],
  [[0.04, 0.24], [0.46, 0], [0.94, 0.2], [0.8, 0.52], [0, 1], [1, 1]],
  [[0.06, 0], [0.96, 0], [0.42, 0.4], [0.98, 0.68], [0.56, 1], [0, 0.88]],
  [[0.74, 1], [0.74, 0], [0, 0.68], [1, 0.68]],
  [[0.92, 0], [0.16, 0], [0.1, 0.44], [0.66, 0.38], [1, 0.68], [0.6, 1], [0, 0.9]],
  [[0.84, 0], [0.22, 0.36], [0.02, 0.72], [0.46, 1], [0.98, 0.76], [0.64, 0.46], [0.02, 0.72]],
  [[0, 0], [1, 0], [0.34, 1]],
  [[0.5, 0.45], [0.08, 0.22], [0.5, 0], [0.92, 0.22], [0.5, 0.45], [1, 0.74], [0.5, 1], [0, 0.74], [0.5, 0.45]],
  [[0.16, 1], [0.78, 0.64], [0.98, 0.28], [0.54, 0], [0.02, 0.24], [0.36, 0.54], [0.98, 0.28]],
];
/** A day of the month as one or two strokes of stars, in percent of the moon they are drawn on. */
export function dayInStars(day: number): Point[][] {
  const digits = [...String(day)].map(Number), wide = 26, tall = 43, gap = 13;
  // A one is as narrow as it looks, so that the pair stands in the middle.
  const width = (digit: number) => (digit === 1 ? wide * 0.62 : wide);
  let left = 50 - (digits.reduce((sum, digit) => sum + width(digit), 0) + gap * (digits.length - 1)) / 2;
  return digits.map((digit) => {
    const from = left - (digit === 1 ? wide * 0.14 : 0);
    left += width(digit) + gap;
    return NUMERALS[digit].map(([x, y]) => [+(from + x * wide).toFixed(2), +(50 - tall / 2 + y * tall).toFixed(2)]);
  });
}
export const inkDay = (strokes: Point[][]) => `<svg class="ink" viewBox="0 0 100 100" aria-hidden="true">${strokes.map((stroke) => `<path d="M${stroke.map((point) => point.join(' ')).join('L')}"/>${stroke.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.75"/>`).join('')}`).join('')}</svg>`;

/** A thing drawn as an old star atlas would: a pale shape, the stars on it with their brightness, and the lines that join them. */
interface Figure { shape: string; stars: [number, number, number][]; lines: string }
const FIGURES: Record<Stamp, Figure> = {
  telescope: {
    shape: 'M10 62 72 25l5-3 13 22-6 3-62 35zM45 58h13l17 37h-6L52 66 35 95h-6z',
    stars: [[10, 62, 2.2], [22, 82, 1.6], [74, 23, 3.4], [89, 45, 2.4], [51, 60, 3], [31, 95, 2], [73, 95, 2], [92, 12, 1.4]],
    lines: 'M10 62 22 82 89 45 74 23zM31 95 51 60 73 95',
  },
  paisley: {
    shape: 'M70 5C46 9 14 28 12 60c-1 20 14 34 34 34 21 0 35-16 33-36-2-17-20-21-20-34 0-8 6-14 11-19z',
    stars: [[70, 5, 3.4], [38, 23, 2], [14, 50, 2.6], [22, 82, 2], [46, 94, 2.8], [73, 81, 2], [78, 57, 2.6], [59, 27, 1.8], [45, 62, 3]],
    lines: 'M70 5 38 23 14 50 22 82 46 94 73 81 78 57 59 27zM45 62 14 50M45 62 46 94M45 62 78 57',
  },
  drum: {
    shape: 'M16 30c20-15 48-15 68 0v42c-20 15-48 15-68 0zM10 28h8v46h-8zM82 28h8v46h-8z',
    stars: [[14, 28, 3], [14, 74, 2.2], [50, 18, 2.6], [86, 28, 2.4], [86, 74, 3.2], [50, 84, 2], [32, 80, 1.7], [68, 21, 1.7]],
    lines: 'M14 28 50 18 86 28 86 74 50 84 14 74zM14 28 32 80 50 18 68 81 86 28',
  },
  flame: {
    shape: 'M52 3c4 19 23 28 21 50-1 14-10 21-23 21S27 66 27 52c0-11 8-15 10-27 6 4 8 9 8 14 7-10 9-22 7-36zM20 80h60l-9 16H29z',
    stars: [[52, 3, 3.6], [71, 38, 2.2], [69, 62, 2], [50, 74, 2.8], [29, 60, 2], [37, 25, 2.4], [45, 40, 1.7], [20, 80, 2.2], [80, 80, 2.2], [71, 96, 1.7], [29, 96, 1.7]],
    lines: 'M52 3 71 38 69 62 50 74 29 60 37 25 45 40zM20 80 80 80 71 96 29 96z',
  },
  lantern: {
    shape: 'M38 18h24l12 16v38L62 86H38L26 72V34zM45 6a5 5 0 0 1 10 0v12H45z',
    stars: [[50, 3, 2.4], [38, 18, 1.8], [62, 18, 1.8], [26, 34, 2.4], [74, 34, 2.6], [74, 72, 2], [26, 72, 2.4], [38, 86, 1.8], [62, 86, 2], [50, 54, 3.8]],
    lines: 'M50 3 38 18 26 34 26 72 38 86 62 86 74 72 74 34 62 18zM38 18 62 18M26 34 74 34M26 72 74 72',
  },
};
/** The parts are pictures of their own, so that a phone can move them without drawing them again. */
export const figure = (name: Stamp) => {
  const { shape, stars, lines } = FIGURES[name], picture = (part: string, inside: string) => `<svg class="${part}" viewBox="-4 -4 108 108">${inside}</svg>`;
  return picture('shape', `<path d="${shape}"/>`) + picture('lines', `<path d="${lines}"/>`) + picture('stars', stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join(''));
};

/** The moon of one night: the lit part is bounded by the edge of the disc and by half an ellipse. */
export function phase(lit: number, growing: boolean) {
  const across = +(46 * Math.abs(1 - 2 * lit)).toFixed(1);
  return `<svg class="phase" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46"/><path d="M0-46A46 46 0 0 1 0 46A${across} 46 0 0 ${lit > 0.5 ? 1 : 0} 0-46"${growing ? '' : ' transform="scale(-1 1)"'}/></svg>`;
}
