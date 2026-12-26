import { BoxGeometry, CanvasTexture, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three';
import { Flames } from '../kit/fire.ts';
import { Marigolds } from '../kit/flowers.ts';
import { domeShape, finialShape, Masonry, turned } from '../kit/masonry.ts';
import { clamp, ease } from '../kit/math.ts';
import { arcade, eave, merlons } from '../kit/props.ts';
import { button, caption, el, onDrag, onTap, pick, show } from '../ui/page.ts';
import { dayOf, wedding } from '../wedding.ts';
import { ROOF } from '../world/palace.ts';
import { stair } from '../world/stair.ts';
import type { Chapter } from './types.ts';

/** The share of the chapter spent climbing the stair from the mirror hall. */
const WALK = 0.25;
const after = (p: number) => WALK + p * (1 - WALK);

const MIDDLE = -1;
const STEP = 3.7;
const FRONT = -55;
const CARD = { width: 1.9, height: 2.85 };
const archX = (i: number) => MIDDLE + (i - 2) * STEP;

type Celebration = (typeof wedding.celebrations)[number];
type Pen = CanvasRenderingContext2D;

/** One small drawing for each celebration, about 200 units across, centred on 0, 0. */
const MOTIFS: ((c: Pen) => void)[] = [
  // Haldi: a bowl of turmeric under a marigold.
  (c) => {
    for (let i = 0; i < 14; i++) { c.save(); c.rotate((i / 14) * Math.PI * 2); c.beginPath(); c.ellipse(0, -62, 15, 34, 0, 0, 7); c.fill(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill();
    c.beginPath(); c.arc(0, 104, 62, 0, Math.PI); c.fill();
    c.fillRect(-76, 96, 152, 9);
  },
  // Sangeet: a dhol with its cords.
  (c) => {
    c.save(); c.rotate(-0.25);
    c.beginPath(); c.moveTo(-86, -48); c.quadraticCurveTo(0, -86, 86, -48); c.lineTo(86, 48); c.quadraticCurveTo(0, 86, -86, 48); c.closePath(); c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 88, 0, 18, 52, 0, 0, 7); c.fill(); }
    c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-70 + i * 17.5, i % 2 ? 62 : -62); c.stroke();
    c.restore();
    for (const [x, y] of [[-78, 116], [70, -118]]) { c.beginPath(); c.ellipse(x, y, 13, 9, -0.4, 0, 7); c.fill(); c.fillRect(x + 9, y - 46, 4, 46); }
  },
  // Baraat: a safa with its plume.
  (c) => {
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(0, 40 - i * 17, 92 - i * 9, 30, i % 2 ? 0.16 : -0.16, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(8, -44); c.quadraticCurveTo(66, -96, 26, -142); c.quadraticCurveTo(-14, -98, 8, -44); c.fill();
    c.beginPath(); c.arc(6, -30, 15, 0, 7); c.fill();
    c.beginPath(); c.moveTo(74, 52); c.quadraticCurveTo(112, 92, 84, 138); c.lineTo(58, 128); c.quadraticCurveTo(76, 92, 52, 62); c.fill();
  },
  // Pheras: the sacred fire in its square hearth.
  (c) => {
    for (const [s, w] of [[1, 1], [0.62, 0.7]]) {
      c.beginPath(); c.moveTo(0, 56); c.bezierCurveTo(-78 * w, 40, -52 * w, -34, -6, -128 * s); c.bezierCurveTo(2, -68 * s, 74 * w, -34, 58 * w, 22); c.bezierCurveTo(52 * w, 48, 26, 56, 0, 56);
      if (s === 1) c.stroke(); else c.fill();
    }
    c.fillRect(-84, 66, 168, 15); c.fillRect(-68, 90, 136, 15); c.fillRect(-52, 114, 104, 15);
  },
  // Reception: a moon over the lake.
  (c) => {
    c.beginPath(); c.arc(0, -34, 62, 0.6, Math.PI * 2 - 0.9); c.bezierCurveTo(-24, -66, -18, 0, 51, 1); c.fill();
    for (let i = 0; i < 3; i++) { c.beginPath(); for (let x = -92; x <= 92; x += 4) c.lineTo(x, 66 + i * 22 + Math.sin(x / 15 + i) * 5); c.stroke(); }
    for (const [x, y, s] of [[70, -100, 11], [92, -28, 7], [-88, -92, 8]]) { c.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.lineTo(x + Math.cos(a) * (k % 2 ? s * 0.35 : s), y + Math.sin(a) * (k % 2 ? s * 0.35 : s)); } c.fill(); }
  },
];

/** Breaks a sentence into lines that fit, and draws them centred. Returns the height used. */
function write(c: Pen, text: string, x: number, y: number, width: number, height: number) {
  const lines: string[] = [''];
  for (const word of text.split(' ')) {
    if (word === '|') { lines.push(''); continue; }
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (c.measureText(longer).width > width && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  lines.forEach((line, i) => c.fillText(line, x, y + i * height));
  return lines.length * height;
}

function drawCard(event: Celebration, index: number) {
  const face = (draw: (c: Pen) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 960;
    const c = canvas.getContext('2d')!;
    c.textAlign = 'center';
    draw(c);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return new MeshStandardMaterial({ map: texture, roughness: 0.85 });
  };
  const border = (c: Pen, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = 5;
    c.strokeRect(26, 26, 588, 908);
    c.lineWidth = 2;
    c.strokeRect(38, 38, 564, 884);
  };
  const front = face((c) => {
    c.fillStyle = event.colour;
    c.fillRect(0, 0, 640, 960);
    border(c, '#f6dfa8');
    c.fillStyle = c.strokeStyle = '#fdeecb';
    c.lineWidth = 7;
    c.lineJoin = c.lineCap = 'round';
    c.save();
    c.translate(320, 330);
    c.scale(1.35, 1.35);
    MOTIFS[index % MOTIFS.length](c);
    c.restore();
    c.font = '600 104px "Cormorant Garamond", Georgia, serif';
    c.fillText(event.name, 320, 690, 540);
    c.font = 'italic 500 41px "Cormorant Garamond", Georgia, serif';
    write(c, event.line, 320, 760, 480, 46);
  });
  const back = face((c) => {
    c.fillStyle = '#fbf1dc';
    c.fillRect(0, 0, 640, 960);
    border(c, event.colour);
    c.fillStyle = event.colour;
    c.font = '600 84px "Cormorant Garamond", Georgia, serif';
    c.fillText(event.name, 320, 160, 540);
    let y = 236;
    for (const [label, value] of [['When', `${dayOf(event.day)} | ${event.time}`], ['Where', event.place], ['Wear', event.dress]]) {
      c.fillStyle = '#8a5a2b';
      c.font = '600 27px Cinzel, Georgia, serif';
      c.fillText(label, 320, y);
      c.fillStyle = '#3a1a1c';
      c.font = '600 46px "Cormorant Garamond", Georgia, serif';
      y += 54 + write(c, value, 320, y + 50, 510, 50) + 28;
    }
    event.swatches.forEach((swatch, i) => {
      c.fillStyle = swatch;
      c.strokeStyle = '#c9a15c';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(320 + (i - 1) * 104, 830, 38, 0, 7);
      c.fill();
      c.stroke();
    });
  });
  const edge = new MeshStandardMaterial({ color: '#e8d3a4', roughness: 0.8 });
  return new Mesh(new BoxGeometry(CARD.width, CARD.height, 0.035), [edge, edge, edge, edge, front, back]);
}

export const celebrations: Chapter = {
  id: 'celebrations',
  title: 'The celebrations',
  hour: 13.25,
  screens: 8,
  daylight: [[0, 0.5], [0.09, 0.7], [0.195, 1], [1, 1]],
  reach: [0.25, 1.3],
  camera: [
    { at: 0.022, position: [-30.6, 3.35, -32.7], lookAt: [-30.8, 4.6, -40] },
    { at: 0.052, position: [-30.8, 3.4, -33.9], lookAt: [-30.8, 5.4, -40] },
    { at: 0.19, position: [-30.6, ROOF + 1.7, -46.7], lookAt: [-28.5, ROOF + 1.8, -58] },
    { at: 0.27, position: [-19.5, ROOF + 1.8, -46], lookAt: [-8, ROOF + 2.2, -53] },
    { at: after(0.14), position: [MIDDLE, ROOF + 2, -42.6], lookAt: [MIDDLE, ROOF + 2.7, FRONT], narrow: { position: [MIDDLE, ROOF + 1.9, -48.3], lookAt: [MIDDLE, ROOF + 2.15, FRONT] } },
    { at: after(0.86), position: [MIDDLE, ROOF + 2, -42.9], lookAt: [MIDDLE, ROOF + 2.7, FRONT], narrow: { position: [MIDDLE, ROOF + 1.9, -48.6], lookAt: [MIDDLE, ROOF + 2.15, FRONT] } },
    { at: 1, position: [6, ROOF + 2.6, -39.5], lookAt: [16, ROOF + 1.6, -44] },
  ],
  build({ group, pin, kit, camera, shift, narrow, sound }) {
    const m = new Masonry();
    m.at(MIDDLE, ROOF, FRONT, 0, () => {
      arcade(m, kit, kit.trim, 20, 5, 0.55, [-2, -1, 0, 1, 2].map((i) => ({ x: i * STEP, width: 2.95, height: 4.1, spring: 2.6 })), 0.13);
      m.box(kit.honey, 20, 5, 0.2, 0, 0, -5.4);
      for (const s of [-1, 1]) m.box(kit.trim, 0.3, 5, 5.2, s * 9.85, 0, -2.8);
      m.box(kit.trim, 20.6, 0.3, 6.2, 0, 5, -2.6);
      m.box(kit.floor, 20.6, 0.12, 6.4, 0, 0, -2.5);
      eave(m, kit, -10.3, 10.3, 5, 0.2, 1);
      merlons(m, kit.trim, -10, 10, 5.3, 0.1, 0.65);
      for (const [x, s] of [[-7.4, 1.3], [0, 2], [7.4, 1.3]]) {
        m.add(kit.trim, turned([[1.12, 0], [1.12, 0.4]], 24, true), x, 5.3, -2.6, 0, s);
        m.add(kit.trim, domeShape, x, 5.3 + s * 0.35, -2.6, 0, s);
        m.add(kit.gold, finialShape, x, 5.3 + s * 1.62, -2.6, 0, s * 0.95);
      }
      for (let i = -2; i <= 2; i++) {
        m.add(kit.trim, turned([[0.5, 0], [0.5, 0.06], [0.36, 0.1], [0.36, 0.2], [0.44, 0.26], [0.001, 0.26]], 24, true), i * STEP, 0.06, 0.55, 0, [1.7, 1, 1]);
      }
    });
    const flames = new Flames(12);
    const lantern = turned([[0.001, 0.5], [0.08, 0.44], [0.2, 0.34], [0.22, 0.16], [0.12, 0.02], [0.001, 0]], 8, true);
    const flowers = new Marigolds();
    for (let i = 0; i < 6; i++) {
      const x = MIDDLE + (i - 2.5) * STEP;
      m.add(kit.gold, lantern, x, ROOF + 3.55, FRONT + 0.75);
      m.box(kit.brass, 0.015, 0.75, 0.015, x, ROOF + 4.05, FRONT + 0.75);
      flames.light(x, ROOF + 3.75, FRONT + 0.95, 0.13);
      if (i < 5) {
        flowers.garland(new Vector3(x, ROOF + 4.75, FRONT + 0.35), new Vector3(x + STEP, ROOF + 4.75, FRONT + 0.35), 0.4, 0.07);
        flowers.garland(new Vector3(x, ROOF + 4.72, FRONT + 0.33), new Vector3(x + STEP, ROOF + 4.72, FRONT + 0.33), 0.72, 0.055, '#e2300c');
      }
      for (let k = 0; k < 20; k++) flowers.add(x, ROOF + 4.7 - k * 0.09, FRONT + 0.34, 0.055, k % 6 < 2 ? '#ffb01f' : undefined);
    }
    stair(m, kit, flowers);
    flowers.finish(group);
    m.finish(group);
    group.add(flames);

    const cards: { mesh: Mesh; rest: Vector3; turn: number; near: number }[] = [];
    void Promise.all([
      document.fonts.load('600 80px "Cormorant Garamond"'), document.fonts.load('italic 500 40px "Cormorant Garamond"'), document.fonts.load('600 27px Cinzel'),
    ]).then(() => {
      wedding.celebrations.slice(0, 5).forEach((event, i) => {
        const mesh = drawCard(event, i);
        const rest = new Vector3(archX(i), ROOF + 0.36 + CARD.height / 2, FRONT + 0.6);
        mesh.position.copy(rest);
        mesh.castShadow = true;
        mesh.userData.index = i;
        group.add(mesh);
        cards.push({ mesh, rest, turn: 0, near: 0 });
      });
    });

    const title = caption(pin, 'top', [['caps', 'Chapter five'], ['title', 'The Celebrations']], 0.04, 0.2);
    // The same words for screen readers, since the cards are pictures.
    const spoken = el('ul', 'visually-hidden');
    for (const event of wedding.celebrations) spoken.append(el('li', '', `${event.name}: ${dayOf(event.day)}, ${event.time}. ${event.place}. Wear: ${event.dress}.`));
    pin.append(spoken);
    let chosen = 0;
    let flipped = false;
    let scrolled = -1;
    const choose = (i: number, turned_: boolean) => {
      chosen = clamp(i, 0, wedding.celebrations.length - 1);
      flipped = turned_;
      sound.bell(0.35, 0.25);
    };
    const dock = el('div', 'dock');
    const row = el('div', 'row');
    const flip = button('chip', 'Turn the card', () => choose(chosen, !flipped));
    const before = button('chip', '←', () => choose(chosen - 1, false));
    const later = button('chip', '→', () => choose(chosen + 1, false));
    before.setAttribute('aria-label', 'Previous celebration');
    later.setAttribute('aria-label', 'Next celebration');
    row.append(before, flip, later);
    dock.append(row);
    pin.append(dock);
    onTap(pin, (event) => {
      const hit = pick(event, camera, cards.map((card) => card.mesh))[0];
      if (!hit) return;
      const i = hit.object.userData.index as number;
      choose(i, i === chosen ? !flipped : true);
    });
    let pulled = 0;
    onDrag(pin, (dx) => { pulled += dx; }, () => {
      if (Math.abs(pulled) > 45) choose(chosen - Math.sign(pulled), false);
      pulled = 0;
    });

    let side = 0;
    const goal = new Vector3();
    return ({ p: whole, dt, time }) => {
      const p = (whole - WALK) / (1 - WALK);
      title(p);
      const playing = p > 0.17 && p < 0.88;
      // Scrolling walks along the cards: each one arrives, then turns over.
      const along = clamp((p - 0.18) / 0.68, 0, 0.9999) * 5;
      const step = Math.floor(along) * 2 + (along % 1 > 0.35 ? 1 : 0);
      if (playing && step !== scrolled) {
        scrolled = step;
        chosen = step >> 1;
        flipped = step % 2 === 1;
      }
      const upright = narrow();
      side = ease(side, upright && playing ? archX(chosen) - MIDDLE : 0, 5, dt);
      shift.x += side;
      cards.forEach((card, i) => {
        const active = playing && i === chosen;
        card.near = ease(card.near, active ? 1 : 0, 5, dt);
        card.turn = ease(card.turn, active && flipped ? Math.PI : 0, 5, dt);
        // The chosen card steps out of its arch toward the guest.
        goal.set(MIDDLE + (card.rest.x - MIDDLE) * (upright ? 1 : 0.45), ROOF + (upright ? 1.95 : 2.15), FRONT + (upright ? 2.1 : 7.4));
        card.mesh.position.lerpVectors(card.rest, goal, card.near);
        card.mesh.position.y += Math.sin(time * 1.4 + i) * 0.02 * card.near;
        card.mesh.rotation.y = card.turn + Math.sin(time * 0.9 + i * 2) * 0.03;
      });
      show(dock, playing);
      before.disabled = chosen === 0;
      later.disabled = chosen === wedding.celebrations.length - 1;
    };
  },
};
