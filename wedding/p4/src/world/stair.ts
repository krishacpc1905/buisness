import { Vector3 } from 'three';
import type { Marigolds } from '../kit/flowers.ts';
import type { Masonry } from '../kit/masonry.ts';
import type { Kit } from '../kit/materials.ts';
import { balustrade } from '../kit/props.ts';
import { GROUND, ROOF } from './palace.ts';

/** The stair up from the mirror hall, 28 steps between stone walls, and the garlands along the terrace above it. */
export function stair(m: Masonry, kit: Kit, flowers: Marigolds) {
  m.box(kit.roomFloor, 3, 0.2, 5, -30.8, GROUND - 0.2, -31.2);
  for (let i = 0; i < 28; i++) m.box(i % 2 ? kit.trim : kit.honey, 3, 0.4, 0.46, -30.8, GROUND - 0.4 + (i + 1) * 0.25, -34 - (i + 0.5) * 0.41);
  for (const [s, inner] of [[-1, -32.45], [1, -29.15]] as const) {
    m.box(kit.wall, 0.3, ROOF - GROUND, 12.6, inner, GROUND, -39.2);
    if (s < 0) m.box(kit.wall, 0.3, ROOF - GROUND, 4.4, inner, GROUND, -30.7);
    else m.box(kit.wall, 0.3, ROOF - GROUND, 2.1, inner, GROUND, -29.6);
    for (let i = 0; i < 5; i++) m.box(kit.trim, 0.12, 0.12, 2.6, inner - s * 0.18, GROUND + 1.2 + i * 1.5, -35.2 - i * 2.45);
  }
  m.box(kit.wall, 3.4, ROOF - GROUND, 0.3, -30.8, GROUND, -28.6);
  m.at(-32.3, 0, -42.5, Math.PI / 2, () => balustrade(m, kit, -3, 3, ROOF, 0, 0.9));
  m.at(-29.3, 0, -42.5, Math.PI / 2, () => balustrade(m, kit, -3, 3, ROOF, 0, 0.9));
  balustrade(m, kit, -32.3, -29.3, ROOF, -39.5, 0.9);
  for (let i = 0; i < 5; i++) {
    const x = -31.5 + i * 4;
    m.box(kit.brass, 0.08, 2.5, 0.08, x, ROOF, -60.9);
    if (i < 4) for (const h of [2.4, 2.05]) flowers.garland(new Vector3(x, ROOF + h, -60.9), new Vector3(x + 4, ROOF + h, -60.9), 0.55, 0.062, h < 2.2 ? '#d9290f' : undefined);
  }
}
