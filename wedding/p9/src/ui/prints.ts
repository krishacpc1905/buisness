/** Line drawings for the invitation, printed in one colour like a block print. */

/** Ganesha in a few strokes of the brush, with a sun behind him. */
export const ganeshMark = `<svg class="mark" viewBox="0 0 120 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
<path d="M60 8c-5 5-8 9-8 13h16c0-4-3-8-8-13ZM46 26c4-4 24-4 28 0M44 32c8-5 24-5 32 0"/>
<path d="M45 35c-9-5-24-3-26 10-2 14 10 23 22 18M75 35c9-5 24-3 26 10 2 14-10 23-22 18"/>
<path d="M45 35c-3 9-3 19 1 27M75 35c3 8 3 16 1 23"/>
<path d="M53 45c2-2 5-2 7 0M66 45c1-2 4-2 6 0" stroke-width="2.6"/>
<path d="M57 55c-3 9-4 19 3 26 6 6 17 4 18-4 1-6-6-9-9-5M69 55c1 5 0 9-2 12"/>
<path d="M50 62c-4 2-6 5-6 9M60 26v8" stroke-width="2.8"/>
<circle cx="60" cy="38.5" r="1.8" fill="currentColor" stroke="none"/>
<path d="M30 90h60M38 84h4M78 84h4" stroke-width="2.8"/></svg>`;

const mark = (drawing: string) => `<svg class="mark" viewBox="0 0 120 96" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
const dots = (list: [x: number, y: number][], r = 2) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`).join('');
const round = (count: number, x: number, y: number, r: number) => Array.from({ length: count }, (_, i): [number, number] => { const a = (i / count) * Math.PI * 2; return [+(x + Math.sin(a) * r).toFixed(1), +(y - Math.cos(a) * r).toFixed(1)]; });

/** One drawing for each celebration: a kalash, a hand with henna, a dhol, the sacred fire and a thali. */
export const MARKS = {
  haldi: mark(`<path d="M37 60c0 16 10 26 23 26s23-10 23-26c0-7-5-12-11-15H48c-6 3-11 8-11 15ZM45 45l2-6h26l2 6ZM51 91h18"/><path d="M51 38c-3-9 1-18 9-24 8 6 12 15 9 24"/><path d="M48 38c-10-1-18-7-21-17 11 0 18 5 22 14M72 38c10-1 18-7 21-17-11 0-18 5-22 14"/><path d="M38 57c14 5 30 5 44 0M42 72c12 5 24 5 36 0" stroke-width="2"/>${dots([[45, 65.5], [52.5, 67.3], [60, 68], [67.5, 67.3], [75, 65.5]])}`),
  mehendi: mark(`<path d="M44 92V68c-7-5-13-12-17-20-3-6 4-9 8-4l8 9V25c0-6 8-6 8 0v18V17c0-6 8-6 8 0v25V20c0-6 8-6 8 0v24V28c0-6 8-6 8 0v32c0 9-3 14-7 19v13"/><path d="M42 86h28" stroke-width="2"/><circle cx="58.5" cy="62" r="4.5" stroke-width="2"/>${dots(round(8, 58.5, 62, 9), 1.8)}<path d="M45 33h4M53 25h4M61 28h4M69 36h4" stroke-width="2"/>`),
  sangeet: mark(`<ellipse cx="29" cy="54" rx="8" ry="21"/><ellipse cx="29" cy="54" rx="3" ry="9" stroke-width="2"/><path d="M29 33c18-8 44-8 62 0M29 75c18 8 44 8 62 0M91 33c5 0 8 9 8 21s-3 21-8 21"/><path d="M36 41l10 37 10-49 9 51 10-50 9 44" stroke-width="2"/><path d="M34 31C40 8 80 8 86 31" stroke-width="2.4"/><path d="M8 34l13 13M9 76l12-12"/>${dots([[8, 34], [9, 76]], 3.4)}`),
  pheras: mark(`<path d="M60 8c3 13 17 20 17 35 0 11-8 18-17 18s-17-7-17-18c0-6 3-11 7-15 1 4 3 7 6 8-2-10 0-20 4-28Z"/><path d="M60 39c4 5 6 8 6 12a6 6 0 0 1-12 0c0-4 2-7 6-12Z" stroke-width="2.4"/><path d="M28 63h64v7H28ZM34 70h52v7H34ZM41 77h38v10H41Z"/><path d="M36 90h48" stroke-width="2.4"/>${dots([[50, 82], [60, 82], [70, 82]])}`),
  reception: mark(`<circle cx="60" cy="50" r="38"/><circle cx="60" cy="50" r="33" stroke-width="1.8"/><circle cx="41" cy="42" r="7.5"/><circle cx="54" cy="30" r="7.5"/><circle cx="71" cy="32" r="7.5"/><circle cx="80" cy="47" r="7.5"/><path d="M44 66c2-11 12-16 18-10 6 5 12 1 14 10-8 9-24 9-32 0Z"/><path d="M52 64c4 3 10 3 15 0" stroke-width="2"/>${dots([[41, 42], [54, 30], [71, 32], [80, 47]], 2.2)}`),
};

const spire = (x: number, y: number, w: number, h: number) => `<path d="M${x - w} ${y}C${x - w} ${y - h * 0.5} ${x - w * 0.42} ${y - h * 0.86} ${x} ${y - h}C${x + w * 0.42} ${y - h * 0.86} ${x + w} ${y - h * 0.5} ${x + w} ${y}Z"/><path d="M${x} ${y}V${y - h}M${x - w * 0.5} ${y}C${x - w * 0.5} ${y - h * 0.5} ${x - w * 0.2} ${y - h * 0.8} ${x} ${y - h}M${x + w * 0.5} ${y}C${x + w * 0.5} ${y - h * 0.5} ${x + w * 0.2} ${y - h * 0.8} ${x} ${y - h}" stroke-width="1.1"/><path d="M${x - w * 0.24} ${y - h}h${w * 0.48}M${x} ${y - h}v-${h * 0.09}"/><circle cx="${x}" cy="${y - h - h * 0.05}" r="${h * 0.028}" fill="currentColor"/>`;
const dome = (x: number, y: number, r: number) => `<path d="M${x - r} ${y}a${r} ${r * 0.86} 0 0 1 ${r * 2} 0ZM${x} ${y - r * 0.86}v-${r * 0.34}M${x - r * 0.5} ${y}a${r * 0.5} ${r * 0.86} 0 0 1 ${r} 0"/>`;
const arch = (x: number, y: number, w: number, h: number) => `<path d="M${x - w} ${y}v-${h}c0-${w * 0.7} ${w * 0.5}-${w * 0.6} ${w * 0.55}-${w * 1.05}c${w * 0.2} ${w * 0.2} ${w * 0.7} ${w * 0.2} ${w * 0.9} 0c0 ${w * 0.45} ${w * 0.55} ${w * 0.35} ${w * 0.55} ${w * 1.05}v${h}"/>`;
const diya = (x: number, y: number) => `<path d="M${x - 11} ${y}h22c-1 6-5 9-11 9s-10-3-11-9Z" fill="currentColor"/><path d="M${x} ${y - 14}c4 5 5 7 5 9a5 5 0 0 1-10 0c0-2 1-4 5-9Z"/>`;
const rays = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 41 : 47; return `M${(150 + Math.cos(a) * 34).toFixed(1)} ${(92 + Math.sin(a) * 34).toFixed(1)}L${(150 + Math.cos(a) * r).toFixed(1)} ${(92 + Math.sin(a) * r).toFixed(1)}`; }).join('');

/** The closed card: the mandir on the river, printed across both doors. */
export const cardFront = `<svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
<rect x="10" y="10" width="280" height="400" rx="2" stroke-width="2.4"/><rect x="16" y="16" width="268" height="388" stroke-width="0.9"/>
<g stroke-width="1.1">${Array.from({ length: 17 }, (_, i) => `<path d="M${22 + i * 16} 34c0-8 4-12 8-14c4 2 8 6 8 14ZM${22 + i * 16} 386c0 8 4 12 8 14c4-2 8-6 8-14Z"/>`).join('')}</g><path d="M16 36h268M16 384h268" stroke-width="0.9"/>
<circle cx="150" cy="92" r="28" stroke-width="2"/><path d="${rays}"/>
<text x="150" y="101" text-anchor="middle" fill="currentColor" stroke="none" font-family="Jaini" font-size="29">श्री राम</text>
${spire(150, 268, 31, 104)}${spire(112, 268, 15, 58)}${spire(188, 268, 15, 58)}${dome(76, 268, 20)}${dome(224, 268, 20)}${dome(41, 276, 13)}${dome(259, 276, 13)}
<path d="M26 276h248M22 282h256M30 268h240"/>${[42, 69, 96, 204, 231, 258].map((x) => arch(x, 318, 10, 18)).join('')}${arch(150, 318, 21, 14)}
<path d="M20 318h260M24 324h252M40 330h220M52 336h196M64 342h172M76 348h148"/><path d="M128 324v24M172 324v24"/>
<path d="M20 362q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0M28 372q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0" stroke-width="1.2"/>
${diya(60, 352)}${diya(240, 352)}
<text x="150" y="200" text-anchor="middle"/></svg>`;
