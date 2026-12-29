/** The carvings. Black prints and white is cut away. Every shape is drawn here; nothing is traced or bought. */
const turn = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const at = (x: number, y: number, inside: string, rotate = 0, scale: number | string = 1) => `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">${inside}</g>`;
const p = (d: string, fill = '#000', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const cut = (d: string, width = 1.6) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line = (d: string, width = 2.4) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, fill = '#000') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

/** One frilled marigold petal, pointing up. */
const petal = (from: number, to: number, w: number) => {
  const h = to - from, y = (k: number) => -(from + h * k);
  return `M${-w * 0.34} ${y(0)}C${-w} ${y(0.35)} ${-w * 1.06} ${y(0.8)} ${-w * 0.64} ${y(0.93)}Q${-w * 0.38} ${y(1.07)} ${-w * 0.2} ${y(0.95)}Q0 ${y(1.1)} ${w * 0.2} ${y(0.95)}Q${w * 0.38} ${y(1.07)} ${w * 0.64} ${y(0.93)}C${w * 1.06} ${y(0.8)} ${w} ${y(0.35)} ${w * 0.34} ${y(0)}Z`;
};
/** A marigold seen from the front. `hollow` leaves the middle open. */
export function bloom(R: number, { rings = R < 22 ? [[1, 0.55, 11], [0.7, 0.24, 8], [0.38, 0.04, 5]] : [[1, 0.6, 16], [0.8, 0.42, 14], [0.58, 0.24, 11], [0.36, 0.06, 8]], gap = R < 22 ? 0.9 + R * 0.035 : R * 0.04, hollow = 0, lines = R >= 22 } = {}) {
  return rings.map(([out, inn, n], k) => turn(n, (i) => {
    const w = Math.PI * R * out / n * 1.12;
    return `<g transform="rotate(${(i + (k % 2) / 2) * 360 / n + k * 3})">${p(petal(R * inn, R * out, w), '#000', `stroke="#fff" stroke-width="${gap}" paint-order="stroke"`)}${lines ? cut(`M0 ${-R * (inn + (out - inn) * 0.32)}V${-R * (inn + (out - inn) * 0.78)}M${-w * 0.4} ${-R * (inn + (out - inn) * 0.5)}L${-w * 0.46} ${-R * (inn + (out - inn) * 0.76)}M${w * 0.4} ${-R * (inn + (out - inn) * 0.5)}L${w * 0.46} ${-R * (inn + (out - inn) * 0.76)}`, Math.max(0.7, gap * 0.62)) : ''}</g>`;
  })).join('') + (hollow ? dot(0, 0, hollow, '#fff') : dot(0, 0, R * 0.1) + cut(`M${-R * 0.05} 0H${R * 0.05}M0 ${-R * 0.05}V${R * 0.05}`, gap * 0.6));
}
const leaf = (L: number, w: number, veins = 5) => p(`M0 0C${w} ${-L * 0.28} ${w * 0.92} ${-L * 0.72} 0 ${-L}C${-w * 0.92} ${-L * 0.72} ${-w} ${-L * 0.28} 0 0Z`)
  + cut(`M0 ${-L * 0.05}V${-L * 0.9}` + turn(veins, (i) => { const y = -L * (0.2 + i * 0.6 / veins), s = w * (0.62 - Math.abs(i / veins - 0.35) * 0.5); return `M0 ${y}L${s} ${y - L * 0.09}M0 ${y}L${-s} ${y - L * 0.09}`; }), Math.max(0.9, L * 0.022));
/** The marigold's own feathered leaf. */
const frond = (L: number, pairs = 5) => line(`M0 0Q${L * 0.08} ${-L * 0.5} 0 ${-L * 0.94}`, L * 0.035)
  + turn(pairs, (i) => { const t = (i + 0.6) / (pairs + 0.4), size = L * (0.36 - t * 0.17), x = L * 0.075 * Math.sin(t * Math.PI); return at(x, -L * t * 0.92, leaf(size, size * 0.24, 0), 58 - t * 16) + at(x, -L * t * 0.92, leaf(size, size * 0.24, 0), -58 + t * 16); })
  + at(0, -L * 0.86, leaf(L * 0.24, L * 0.065, 0));
const bud = (s: number) => p(`M${-s * 0.42} ${-s * 0.5}Q${-s * 0.5} ${-s * 1.15} ${-s * 0.2} ${-s * 1.02}Q0 ${-s * 1.3} ${s * 0.2} ${-s * 1.02}Q${s * 0.5} ${-s * 1.15} ${s * 0.42} ${-s * 0.5}Z`) + p(`M0 0C${-s * 0.5} ${-s * 0.1} ${-s * 0.52} ${-s * 0.5} ${-s * 0.42} ${-s * 0.62}L0 ${-s * 0.46}L${s * 0.42} ${-s * 0.62}C${s * 0.52} ${-s * 0.5} ${s * 0.5} ${-s * 0.1} 0 0Z`, '#000', 'stroke="#fff" stroke-width="1.4"');

/** A flowering sprig, about 150 high, standing on 0 0. */
export const sprigFlower = () => at(6, -112, bloom(33, { gap: 1.7 })) + at(-34, -66, bud(17), -34) + at(38, -58, bud(15), 38);
export const sprigLeaves = () => line('M0 0C-6 -30 8 -56 4 -84', 3.2) + line('M0 -26C-10 -44 -22 -52 -33 -66', 2.4) + line('M2 -20C14 -34 26 -44 37 -57', 2.4) + at(-1, -8, frond(56, 4), -66) + at(1, -6, frond(54, 4), 64) + at(3, -56, frond(30, 3), 52) + at(1, -60, frond(28, 3), -58);

/** The cover's all-over print, 300 by 380, with every second sprig dropped by half. */
export const allOver = (part: 'flower' | 'leaves') => {
  const draw = part === 'flower' ? sprigFlower() : sprigLeaves();
  const spots: [number, number, number][] = [[75, 168, -5], [225, 358, 6]];
  const wrapped = (x: number, y: number, r: number) => turn(9, (i) => at(x + (i % 3 - 1) * 300, y + (Math.floor(i / 3) - 1) * 380, draw, r));
  const small = [[225, 128], [75, 318]].map(([x, y]) => (part === 'flower' ? at(x, y - 26, bloom(12)) : at(x, y - 6, leaf(26, 6, 0), 146) + at(x, y - 6, leaf(26, 6, 0), 214) + turn(4, (i) => dot(x + [-42, 42, -30, 30][i], y + [-22, -22, 26, 26][i], 2.6)))).join('');
  return spots.map(([x, y, r]) => wrapped(x, y, r)).join('') + small;
};

/** Half of the cover's great flower, 250 by 500, open in the middle for the seal. Each panel carries its own half. */
export const rosette = (side: 0 | 1) => at(250 - side * 250, 250, bloom(236, { rings: [[1, 0.7, 26], [0.86, 0.58, 24], [0.72, 0.46, 21], [0.6, 0.4, 18]], gap: 5, hollow: 104 })
  + `<circle r="97" fill="none" stroke="#000" stroke-width="2.6"/>` + turn(44, (i) => at(90.5 * Math.cos(i * Math.PI / 22), 90.5 * Math.sin(i * Math.PI / 22), dot(0, 0, 1.9))));

/** The date seal's ring: 420 by 420, clear inside a radius of 122. */
export const sealRing = () => at(210, 210, bloom(200, { rings: [[1, 0.74, 24], [0.87, 0.6, 22]], gap: 4.4, hollow: 128 }) + `<circle r="124" fill="none" stroke="#000" stroke-width="2.4"/>`);

/** The heart of the date seal, 270 by 270: solid, so that it hides the date until a guest rubs it away. */
export const sealHeart = (part: 'ground' | 'petals') => at(135, 135, part === 'ground' ? dot(0, 0, 131) : bloom(131, { rings: [[1, 0.72, 20], [0.8, 0.52, 17], [0.6, 0.32, 13], [0.4, 0.06, 9]], gap: 4.4 }));

/** Mango leaves and marigolds on a string, to hang over a doorway. It repeats every 240. */
export const toran = (part: 'flower' | 'leaves' | 'string') => {
  const one = (x: number) => part === 'string'
    ? line(`M${x - 120} 12Q${x - 60} 26 ${x} 12Q${x + 60} 26 ${x + 120} 12`, 3) + dot(x, 16, 16, '#fff') + dot(x - 60, 15, 12, '#fff')
    : part === 'leaves'
      ? [[-60, 8, 0], [-79, 8, 14], [-41, 8, -14]].map(([dx, y, r]) => at(x + dx, y + 12, leaf(r ? 62 : 76, 14, 6), 180 + r)).join('') + at(x, 98, leaf(30, 7.5, 3), 180)
      : at(x, 16, bloom(17)) + at(x, 46, bloom(15)) + at(x, 73, bloom(13)) + at(x, 95, bloom(9.5)) + at(x - 60, 15, bloom(12.5));
  // Every piece hangs twice, so the halves cut off at one side come back at the other. Strings lie under the flowers, never through them.
  return at(0, 3, [-120, 0, 120, 240, 360].map(one).join('') + (part === 'string' ? [0, 120, 240].map((x) => dot(x, 16, 16, '#fff') + dot(x + 60, 15, 12, '#fff')).join('') : ''));
};

/** The border between sections. It repeats every 180. */
export const border = (part: 'flower' | 'leaves') => part === 'leaves'
  ? line('M-10 5H190M-10 59H190', 2.6) + turn(19, (i) => dot(i * 10, 11.5, 1.35) + dot(i * 10, 52.5, 1.35)) + [0, 90, 180].map((x) => at(x + 45, 32, leaf(29, 7.5, 4), 90) + at(x + 45, 32, leaf(29, 7.5, 4), -90) + at(x + 45, 32, leaf(14, 4, 0)) + at(x + 45, 32, leaf(14, 4, 0), 180)).join('')
  : [0, 90, 180].map((x) => at(x, 32, bloom(16.5))).join('') + [45, 135].map((x) => dot(x, 32, 4.6) + dot(x, 32, 1.7, '#fff')).join('');

/** A parrot looking right, 300 by 350. Block printers carve one and print it both ways round. */
const PARROT = 'M150 42C172 18 224 26 228 72C230 98 216 114 214 136C218 180 192 226 142 240C120 264 86 312 38 344C46 306 62 266 84 230C76 172 106 134 128 106C124 80 130 58 150 42Z';
const WING = 'M126 130C164 120 190 150 180 192C162 220 122 234 88 230C86 190 100 148 126 130Z';
export const parrot = (part: 'body' | 'lines') => part === 'body'
  ? p(PARROT) + cut(WING, 4.4) + cut('M96 214C120 214 150 204 168 188M94 196C120 196 150 184 172 168M100 176C122 176 148 164 172 150', 3) + cut('M112 160q9 9 18 0q9 8 18 -2q8 7 16 -3M120 144q8 7 15 -1q8 6 15 -2', 2.6)
    + cut('M118 252C98 276 78 302 56 326M102 246C86 270 72 294 56 322', 2.6) + dot(196, 66, 11, '#fff') + cut('M198 128C196 160 186 186 168 206M206 124C206 164 194 198 170 220', 1.8)
  : p('M223 54C254 50 268 78 246 108C248 92 238 86 224 88Z') + dot(197, 66, 5) + p('M126 104C152 122 190 128 216 116L214 130C184 140 148 132 122 114Z') + turn(6, (i) => dot(141 + i * 13, 121 + Math.sin(i / 5 * Math.PI) * 6, 1.9, '#fff'))
    + line('M150 236L152 258M152 258L140 266M152 258L164 266M170 226L176 250M176 250L164 258M176 250L188 256', 4) + p('M88 230C98 232 108 232 118 230L70 296C74 272 80 250 88 230Z') + cut('M100 236L78 278', 2.4);
/** The branch the parrots share, 640 by 250, the same from both ends. */
export const bough = (part: 'flower' | 'leaves') => {
  const spots: [number, number, number][] = [[126, 128, 42], [222, 150, 33], [50, 96, 31]];
  const half = part === 'leaves'
    ? line('M320 104C250 98 204 128 150 112C104 98 62 116 8 88', 9) + at(262, 116, frond(98, 5), 196) + at(176, 118, frond(112, 6), 168) + at(82, 108, frond(104, 6), 200) + at(196, 118, frond(72, 5), 30) + at(98, 104, frond(74, 5), -26) + at(18, 90, frond(84, 5), -72) + at(24, 96, frond(88, 5), 232) + at(286, 104, frond(62, 4), 160) + line('M24 94Q34 118 24 142M160 114Q176 98 170 78M290 104Q292 150 276 190', 3.4)
      + spots.map(([x, y, r]) => dot(x, y, r - 1, '#fff')).join('')
    : spots.map(([x, y, r]) => at(x, y, bloom(r))).join('') + at(24, 142, bud(24), 200) + at(170, 78, bud(21), 14) + at(276, 190, bud(20), 176);
  return half + `<g transform="translate(640 0) scale(-1 1)">${half}</g>` + (part === 'flower' ? at(320, 116, bloom(52)) : dot(320, 116, 50, '#fff'));
};

/** One loose petal, for scattering. */
export const loose = (i: number) => at(20, 38, p(petal(0, 34, [11, 14, 9][i])) + cut(`M0 -8V-26M${[-4, -6, -3][i]} -13V-25M${[4, 6, 3][i]} -13V-25`, 1.3), [0, 8, -10][i]);

/** Behind every event's picture: a pale scalloped disc. */
export const cushion = () => turn(16, (i) => dot(120 + 88 * Math.cos(i * Math.PI / 8), 120 + 88 * Math.sin(i * Math.PI / 8), 21)) + dot(120, 120, 92);
const fingers = (stroke: string, width: number) => `<g fill="none" stroke="${stroke}" stroke-linecap="round" stroke-width="${width}"><path d="M94 132L84 62"/><path d="M117 126L115 46"/><path d="M140 130L148 56"/><path d="M160 142L176 84" stroke-width="${width - 3}"/><path d="M88 176L52 132"/></g>`;
const bowls: [number, number][] = [[73, 108], [99, 78], [141, 78], [167, 108]];
type Plates = Record<'fill' | 'second' | 'line', string>;
export const stamps: Record<string, Plates> = {
  mehendi: {
    fill: fingers('#000', 23) + p('M82 128C90 112 150 112 166 138C174 158 166 190 152 204L150 236H98L96 206C82 196 74 176 78 156Z'),
    second: at(196, 196, frond(58, 4), 34) + at(44, 200, frond(56, 4), -36),
    line: [[84, 62], [115, 46], [148, 56], [176, 84], [52, 132]].map(([x, y]) => dot(x, y, 9)).join('') + [[88, 90, -8], [116, 78, 0], [145, 86, 6], [168, 110, 16], [70, 154, -40]].map(([x, y, r]) => at(x, y, line('M-8 0H8M-8 6H8', 2.4) + dot(0, 13, 2.2), r)).join('')
      + at(122, 160, turn(12, (i) => `<g transform="rotate(${i * 30})">${p('M0 -13Q-7 -22 0 -31Q7 -22 0 -13Z')}</g>`) + `<circle r="11" fill="none" stroke="#000" stroke-width="3"/>` + dot(0, 0, 4.6)) + line('M98 214H150M98 221H150', 2.6) + turn(6, (i) => dot(103 + i * 8.6, 229, 2.2)),
  },
  haldi: {
    fill: p('M58 122C70 84 96 88 108 72C120 58 140 66 146 82C168 84 180 104 184 122Z') + at(196, 86, bloom(17)) + at(38, 96, bloom(13)),
    second: at(182, 184, leaf(50, 12, 5), 58) + at(180, 192, leaf(46, 11, 5), 88) + at(58, 188, leaf(48, 12, 5), -66),
    line: p('M44 120H198C198 172 170 202 146 208L150 220H92L96 208C70 202 44 172 44 120Z') + cut('M50 132H192M56 150H186', 3) + turn(9, (i) => at(66 + i * 13.7, 141, dot(0, 0, 2.6, '#fff'))) + turn(7, (i) => at(76 + i * 15, 172 - Math.abs(i - 3) * 1.6, cut('M0 -9Q-6 0 0 9Q6 0 0 -9', 2.2))) + cut('M92 194H150', 2.6)
      + line('M82 108q8 -8 16 0M112 92q9 -8 17 0M138 108q8 -7 16 0', 2.2) + [[76, 62], [92, 46], [158, 52], [172, 66], [124, 40]].map(([x, y]) => dot(x, y, 3)).join(''),
  },
  dhol: {
    fill: at(120, 112, p('M-58 -34C-28 -52 28 -52 58 -34V34C28 52 -28 52 -58 34Z'), -16),
    second: at(120, 112, p('M-74 0A16 36 0 1 1 -42 0A16 36 0 1 1 -74 0Z') + p('M42 0A16 36 0 1 1 74 0A16 36 0 1 1 42 0Z'), -16) + at(48, 62, bloom(17)) + at(200, 146, bloom(14)),
    line: at(120, 112, line('M-46 -36L-31 40L-15 -43L0 45L15 -43L31 40L43 -30', 3.2) + `<ellipse cx="-58" cy="0" rx="16" ry="36" fill="none" stroke="#000" stroke-width="4.4"/><ellipse cx="58" cy="0" rx="16" ry="36" fill="none" stroke="#000" stroke-width="4.4"/><ellipse cx="58" cy="0" rx="7" ry="15"/>`, -16)
      + line('M64 90C52 30 150 8 172 60', 3.6) + line('M96 202L182 172M112 176L176 204', 6.4) + dot(94, 203, 7) + dot(110, 175, 7) + line('M54 162L44 190M62 168L58 198M70 170L72 198', 3) + dot(43, 193, 4.6) + dot(57, 201, 4.6) + dot(72, 201, 4.6),
  },
  kalash: {
    fill: p('M120 26C138 38 146 58 140 78H100C94 58 102 38 120 26Z') + at(66, 210, bloom(15)) + at(174, 210, bloom(15)) + at(120, 214, bloom(17)),
    second: [-64, -38, -13, 13, 38, 64].map((r) => at(120, 98, leaf(62 - Math.abs(r) * 0.1, 13, 5), r)).join(''),
    line: p('M86 92H154L150 106C184 116 196 142 188 166C180 190 154 202 120 202C86 202 60 190 52 166C44 142 56 116 90 106Z', '#000', 'stroke="#fff" stroke-width="3"') + cut('M90 106H150', 3) + cut('M60 138C90 126 150 126 180 138M58 170C90 184 150 184 182 170', 3)
      + at(120, 155, cut('M-15 -9V9H15M15 -9H0V18M0 -18V0H-15M0 0H15V18M-15 9V18H0M0 -18H15M-15 -18V0', 0.01) + turn(8, (i) => `<g transform="rotate(${i * 45})">${p('M0 -4Q-6 -11 0 -19Q6 -11 0 -4Z', '#fff')}</g>`) + dot(0, 0, 3, '#fff')) + [78, 162].map((x) => at(x, 155, dot(0, 0, 4, '#fff') + dot(0, -11, 2.2, '#fff') + dot(0, 11, 2.2, '#fff'))).join('')
      + line('M108 44Q120 36 132 44M104 58Q120 50 136 58', 2.4) + line('M120 26V14', 3),
  },
  // Lunch on a steel plate: four bowls along the rim, rice, and a puffed puri.
  thali: {
    fill: bowls.map(([x, y]) => dot(x, y, 15)).join('') + p('M66 150C70 122 112 120 118 150C120 166 64 166 66 150Z') + dot(148, 148, 25),
    second: at(120, 120, turn(14, (i) => `<g transform="rotate(${i * 360 / 14})">${at(0, -76, leaf(24, 7.5, 3))}</g>`)) + dot(bowls[1][0], bowls[1][1], 11, '#fff'),
    line: `<circle cx="120" cy="120" r="72" fill="none" stroke="#000" stroke-width="5.4"/>` + bowls.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16.5" fill="none" stroke="#000" stroke-width="4.2"/>`).join('')
      + turn(13, (i) => at(76 + (i * 23) % 34, 136 + (i * 7) % 19, line('M-2 -1L2 1', 2.2), i * 50)) + `<circle cx="148" cy="148" r="25" fill="none" stroke="#000" stroke-width="2.4"/>` + [[140, 138, 3], [156, 146, 2.2], [146, 154, 3.4], [135, 151, 1.8], [153, 134, 1.8], [158, 158, 1.8]].map(([x, y, r]) => dot(x, y, r)).join('') + line('M108 176q12 5 24 0', 2.6)
      + turn(5, (i) => at(bowls[0][0] + 7 * Math.cos(i * 1.257), bowls[0][1] + 7 * Math.sin(i * 1.257), dot(0, 0, 2.3))) + at(...bowls[1], line('M-8 -2q4 -5 8 0t8 0M-7 5q4 -4 7 0t7 0', 2.2)) + at(...bowls[2], dot(-4, -3, 3.4) + dot(5, 2, 3.4) + dot(-3, 6, 2.6)) + at(...bowls[3], line('M-7 0H7M0 -7V7', 2.4)),
  },
};
export const favicon = (colour: string, back: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100"><circle r="50" fill="${back}"/>${bloom(43, { gap: 3, lines: false }).replaceAll('#000', colour).replaceAll('#fff', back)}</svg>`;
