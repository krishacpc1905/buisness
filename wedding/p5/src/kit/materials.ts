import { RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { surface, type Surface } from './surface.ts';

export type Kit = ReturnType<typeof createKit>;

/** Every material of the house. The pictures are made by tools/textures.mjs. */
export function createKit(loader: TextureLoader) {
  const load = (name: string, colour: boolean) => {
    const texture: Texture = loader.load(`${import.meta.env.BASE_URL}textures/${name}.webp`);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
    if (colour) texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const files = new Map<string, Pick<Surface, 'map' | 'relief'>>();
  const of = (name: string) => {
    if (!files.has(name)) files.set(name, { map: load(name, true), relief: load(`${name}-relief`, false) });
    return files.get(name)!;
  };
  const silk = (color: string) => surface({ ...of('silk'), metres: 0.09, color, soak: 0.28, age: 0.35, double: true, depth: 0.8 });

  return {
    /** Porous red stone, two blocks and four courses to a tile. */
    laterite: surface({ ...of('laterite'), metres: [1.3, 1.0], soak: 0.42, moss: 0.75, depth: 1.25 }),
    plaster: surface({ ...of('plaster'), metres: 3.2, soak: 0.3, moss: 0.5, depth: 0.9 }),
    teak: surface({ ...of('teak'), metres: [1.25, 1.5], soak: 0.35, depth: 1 }),
    /** Carved and oiled, for pillars, doors and frames. */
    carved: surface({ ...of('teak'), metres: [0.9, 1.3], color: '#c08a68', roughness: 0.78, soak: 0.3, depth: 0.7 }),
    /** Boats are tarred with fish oil and cashew resin: nearly black. */
    tarred: surface({ ...of('teak'), metres: [0.8, 1.6], color: '#6e5a50', roughness: 0.8, soak: 0.2, depth: 1.1, double: true }),
    tiles: surface({ ...of('tiles'), metres: [1.5, 1.6], soak: 0.4, moss: 0.35, depth: 1.2 }),
    earth: surface({ ...of('earth'), metres: 3.4, soak: 0.42, puddles: true, depth: 1.1 }),
    oxide: surface({ ...of('oxide'), metres: 2.6, soak: 0.2, depth: 0.6 }),
    granite: surface({ ...of('granite'), metres: 1.5, soak: 0.42, moss: 0.55, puddles: true }),
    grass: surface({ ...of('grass'), metres: 2.4, soak: 0.25, puddles: true, depth: 1 }),
    plait: surface({ ...of('plait'), metres: 1.1, soak: 0.35, moss: 0.2 }),
    brass: surface({ ...of('brass'), metres: 0.32, color: '#d9a24a', metalness: 1, soak: 0, age: 0.4, depth: 0.7 }),
    /** For small or slender brass, where beaten marks would only sparkle. */
    polished: surface({ color: '#dba850', metalness: 1, roughness: 0.3, soak: 0, age: 0.8 }),
    iron: surface({ color: '#3a322c', metalness: 0.4, roughness: 0.75, soak: 0.1 }),
    leaf: surface({ color: '#4a7a32', roughness: 0.82, soak: 0.12, age: 0.7, sway: 0.55, double: true }),
    broadLeaf: surface({ color: '#5f9238', roughness: 0.72, soak: 0.1, age: 0.6, sway: 3, double: true }),
    bark: surface({ ...of('earth'), metres: [0.9, 0.5], color: '#e6dac4', soak: 0.3, moss: 0.4, sway: 0.55 }),
    pane: surface({ color: '#1d1a16', roughness: 0.3, emissive: '#ffb155', soak: 0 }),
    shadow: surface({ color: '#1a120d', roughness: 1, soak: 0 }),
    white: surface({ color: '#f6f0e0', roughness: 0.8, soak: 0.1, age: 0.2 }),
    silk,
    texture: of,
  };
}
