import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { random } from './math.ts';

type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;

function paint(width: number, height: number, draw: Paint, colour = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height, random(width * 31 + height));
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  if (colour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Soft blotches that wrap at the edges, so the tile repeats without a seam. */
function blotches(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, count: number, size: number, tint: string) {
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * h;
    const s = size * (0.4 + r());
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx < -s || x + dx > w + s || y + dy < -s || y + dy > h + s) continue;
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
      g.addColorStop(0, tint);
      // Fades to the same colour, not to black, or every blotch gets a dirty rim.
      g.addColorStop(1, tint.replace(/[\d.]+\)$/, '0)'));
      c.fillStyle = g;
      c.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
    }
  }
}

/** White marble with faint grey and honey veins. Multiplies the material's own colour. */
export const marble = () =>
  paint(512, 512, (c, w, h, r) => {
    c.fillStyle = '#fbf9f5';
    c.fillRect(0, 0, w, h);
    blotches(c, w, h, r, 60, 90, 'rgba(196,186,172,0.13)');
    blotches(c, w, h, r, 40, 50, 'rgba(255,250,238,0.35)');
    for (let i = 0; i < 16; i++) {
      let x = r() * w;
      let y = r() * h;
      const angle = 0.7 + r() * 0.7;
      c.strokeStyle = `rgba(${r() > 0.5 ? '150,140,130' : '186,152,108'},${0.08 + r() * 0.16})`;
      c.lineWidth = 0.6 + r() * 1.6;
      for (let k = 0; k < 40; k++) {
        const nx = x + Math.cos(angle + (r() - 0.5) * 1.6) * 9;
        const ny = y + Math.sin(angle + (r() - 0.5) * 1.6) * 9;
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
          c.beginPath();
          c.moveTo(x + dx, y + dy);
          c.lineTo(nx + dx, ny + dy);
          c.stroke();
        }
        x = (nx + w) % w;
        y = (ny + h) % h;
      }
    }
  });

/** Lime plaster: grain and slow stains. */
export const plaster = () =>
  paint(512, 512, (c, w, h, r) => {
    c.fillStyle = '#f3efe8';
    c.fillRect(0, 0, w, h);
    blotches(c, w, h, r, 70, 80, 'rgba(160,142,120,0.14)');
    blotches(c, w, h, r, 200, 14, 'rgba(120,104,86,0.07)');
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '110,96,80'},${r() * 0.16})`;
      c.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
  });

/** Stone slabs, 4 by 4 in a tile. */
export const slabs = () =>
  paint(512, 512, (c, w, h, r) => {
    const n = 4;
    const s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 236 + r() * 14;
      c.fillStyle = `rgb(${v},${v - 5},${v - 13})`;
      c.fillRect(x * s, y * s, s, s);
    }
    blotches(c, w, h, r, 80, 50, 'rgba(150,132,112,0.12)');
    c.strokeStyle = 'rgba(112,96,84,0.6)';
    c.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      c.strokeRect(-1, i * s, w + 2, 0.01);
      c.strokeRect(i * s, -1, 0.01, h + 2);
    }
  });

export const teak = () =>
  paint(256, 512, (c, w, h, r) => {
    for (let i = 0; i < 4; i++) {
      const v = r() * 14;
      c.fillStyle = `rgb(${104 + v},${60 + v},${34 + v / 2})`;
      c.fillRect((i * w) / 4, 0, w / 4, h);
    }
    for (let i = 0; i < 260; i++) {
      const x = r() * w;
      c.strokeStyle = `rgba(${r() > 0.35 ? '40,18,8' : '176,112,66'},${0.08 + r() * 0.2})`;
      c.lineWidth = 0.5 + r() * 1.4;
      c.beginPath();
      c.moveTo(x, -5);
      c.bezierCurveTo(x + r() * 6 - 3, h * 0.3, x + r() * 6 - 3, h * 0.6, x, h + 5);
      c.stroke();
    }
    c.fillStyle = 'rgba(20,8,4,0.8)';
    for (let i = 0; i < 4; i++) c.fillRect((i * w) / 4 - 1, 0, 2, h);
  });

function flower(c: CanvasRenderingContext2D, x: number, y: number, size: number, petals: number, fill: string, heart: string) {
  c.fillStyle = fill;
  for (let i = 0; i < petals; i++) {
    c.save();
    c.translate(x, y);
    c.rotate((i / petals) * Math.PI * 2);
    c.beginPath();
    c.ellipse(size * 0.6, 0, size * 0.45, size * 0.27, 0, 0, 7);
    c.fill();
    c.restore();
  }
  c.fillStyle = heart;
  c.beginPath();
  c.arc(x, y, size * 0.26, 0, 7);
  c.fill();
}

/** The painted vine that runs round the gate. Repeats along its length. */
export const fresco = () =>
  paint(512, 128, (c, w, h) => {
    c.fillStyle = '#f3e4c4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#a5402c';
    c.fillRect(0, 4, w, 7);
    c.fillRect(0, h - 11, w, 7);
    c.fillStyle = '#d6a34a';
    c.fillRect(0, 13, w, 3);
    c.fillRect(0, h - 16, w, 3);
    c.strokeStyle = '#5f7340';
    c.lineWidth = 4;
    c.beginPath();
    for (let x = -4; x <= w + 4; x += 4) c.lineTo(x, h / 2 + Math.sin((x / w) * Math.PI * 4) * 22);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * (w / 8);
      const up = i % 2 ? 1 : -1;
      flower(c, x, h / 2 + up * 18, 19, 6, i % 4 < 2 ? '#c23b2a' : '#4d5a86', '#efc55a');
      c.fillStyle = '#6f8449';
      c.beginPath();
      c.ellipse(x + 26, h / 2 - up * 16, 13, 6, up * 0.7, 0, 7);
      c.fill();
    }
  });

/** Block-printed cloth: a small flower on a plain ground. */
export const blockPrint = (ground: string, ink: string, heart: string) =>
  paint(128, 128, (c, w, h) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    flower(c, w / 2, h / 2, 27, 8, ink, heart);
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) flower(c, x, y, 15, 5, ink, heart);
  });

/** Red silk with a gold lattice. */
export const brocade = () =>
  paint(256, 256, (c, w, h) => {
    c.fillStyle = '#a31220';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#dba94e';
    c.lineWidth = 5;
    for (let i = -4; i < 8; i++) {
      c.beginPath();
      c.moveTo(i * 64, 0);
      c.lineTo(i * 64 + 256, 256);
      c.moveTo(i * 64, 256);
      c.lineTo(i * 64 + 256, 0);
      c.stroke();
    }
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      for (const o of [0, 32]) flower(c, x * 64 + o + 0, y * 64 + 32 - o, 9, 4, '#efc874', '#a31220');
    }
  });

/** The pierced stone screen: white is stone, black is a hole. Used as an alpha map. */
export const jali = () =>
  paint(
    256,
    256,
    (c, w, h) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#000';
      const star = (x: number, y: number, s: number, n: number) => {
        c.beginPath();
        for (let i = 0; i < n * 2; i++) {
          const radius = i % 2 ? s * 0.62 : s;
          const angle = (i / (n * 2)) * Math.PI * 2;
          c.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        }
        c.fill();
      };
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) star(x, y, 62, 8);
      for (const [x, y] of [[w / 2, 0], [w / 2, h], [0, h / 2], [w, h / 2]]) star(x, y, 38, 4);
    },
    false,
  );

/** A chalk-powder rangoli on a clear ground. */
export const rangoli = () =>
  paint(512, 512, (c, w) => {
    const m = w / 2;
    c.translate(m, m);
    const ring = (radius: number, n: number, size: number, fill: string) => {
      c.fillStyle = fill;
      for (let i = 0; i < n; i++) {
        c.save();
        c.rotate((i / n) * Math.PI * 2);
        c.beginPath();
        c.moveTo(radius + size, 0);
        c.quadraticCurveTo(radius, size * 0.75, radius - size * 0.6, 0);
        c.quadraticCurveTo(radius, -size * 0.75, radius + size, 0);
        c.fill();
        c.restore();
      }
    };
    const disc = (radius: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(0, 0, radius, 0, 7);
      c.fill();
    };
    disc(250, '#c4233b');
    disc(238, '#fff8ea');
    ring(205, 28, 24, '#f0a01c');
    disc(180, '#f5d55e');
    ring(150, 18, 32, '#2f86a6');
    disc(118, '#fff8ea');
    ring(88, 14, 28, '#ee8420');
    disc(64, '#fbe9b4');
    ring(32, 8, 26, '#d42a74');
    disc(13, '#f5d55e');
  });
