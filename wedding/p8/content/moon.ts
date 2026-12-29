/**
 * The moon as it will really be: how much of its face is lit, from 0 to 1, and whether it is still growing.
 * The main terms of the lunar theory in Meeus, "Astronomical Algorithms", good to well under one percent.
 */
export function moon(at: number) {
  const T = (at / 864e5 + 2440587.5 - 2451545) / 36525, rad = Math.PI / 180, sin = (degrees: number) => Math.sin(degrees * rad);
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T;
  const behind = 180 - D - 6.289 * sin(m) + 2.1 * sin(M) - 1.274 * sin(2 * D - m) - 0.658 * sin(2 * D) - 0.214 * sin(2 * m) - 0.11 * sin(D);
  return { lit: (1 + Math.cos(behind * rad)) / 2, growing: ((D % 360) + 360) % 360 < 180 };
}
