/**
 * What a character pack may say. A pack is a folder with `pack.json` and its model files; the engine knows
 * nothing about any one character. To swap characters, add a folder and open the page with ?cast=<folder>.
 */
export type Spot = [x: number, y: number, z: number];

export interface Move {
  id: string;
  label: string;
  clip: string;
  /**
   * `upper` plays over walking or flying; `body` takes the whole body and needs the ground.
   * `leap` turns a jump into this clip, `roll` turns the body over in flight, `climb` goes up the wall of the place.
   */
  layer: 'upper' | 'body' | 'leap' | 'roll' | 'climb';
  /** What the button says while this move can be taken back. */
  undo?: string;
  /** Which arm an upper move uses. Both when left out. */
  arms?: 'L' | 'R';
  /** Points the right arm at the target while it plays. */
  aim?: boolean;
  /** Effects to start, by the clip's own seconds, and how many metres ahead of the body. */
  cues: { at: number; do: string; ahead?: number }[];
}

export interface Pack {
  name: string;
  /** True for stand-ins. The page then says so. */
  temporary: boolean;
  rights: string;
  model: { full: string; light?: string };
  /** The file that holds the clips. It may belong to another pack: start it with / then. */
  motion: string;
  /** Set when the clips were made for another skeleton. */
  retarget?: boolean;
  /** Engine joint name to the name in the model file. Joints left out keep the engine's name. */
  bones?: Record<string, string>;
  /** Engine clip name to the name in the motion file. */
  clips?: Record<string, string>;
  height: number;
  /** Ground speed the walk and run clips were made for, in metres a second. */
  speeds: { walk: number; run: number };
  /** How the climb clip was made: metres a second, distance from the wall, height of the edge when it is reached, and the way over it. */
  climb?: { rate: number; away: number; reach: number; over: number };
  /** `suit` paints the model from its own tint and wear data. Without it the file's materials are used. */
  finish?: 'suit';
  morphs?: { breath?: string; brace?: string };
  glow: string;
  /** Strength of a light worn on the head, for characters without engines. */
  lamp?: number;
  /** Colour of the mirrored glass, of the metal that shows where paint is worn off, and of the bloom on old bronze. */
  visor?: string;
  wear?: string;
  patina?: string;
  /** Colour of pressed buttons, and the words for each stop of the scroll: a title and a line. */
  accent?: string;
  words?: [title: string, text: string][];
  /** Who this is, in a few words, for people who cannot see the picture: "a climber in a green hooded jacket". */
  about?: string;
  moves: Move[];
  jets?: { bone: string; at: Spot; along: Spot; size: number }[];
  coil?: { bone: string; at: Spot };
  springs?: { bone: string; tip: Spot; stiffness: number; damping: number; limit: number }[];
  cloth?: { bone: string; at: Spot; across: Spot; length: number; color: string; trim?: string }[];
  /** Edges that leave a streak: while a move asks for it, or always in fast flight. */
  trails?: { bone: string; from: Spot; to: Spot; flight?: boolean }[];
}

/** The characters offered on the page. All three are original designs for P6, and stand in until licensed files arrive. */
export const HEROES = [{ id: 'toll', name: 'Toll', role: 'Ground fighter' }, { id: 'fulmar', name: 'Fulmar', role: 'Armoured flyer' }, { id: 'belay', name: 'Belay', role: 'Climber' }];

/** Packs that may be published live in /cast. Licensed ones stay outside the repository and are served only on this computer. */
export async function openPack(id: string) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`"${id}" is not a pack name`);
  for (const base of ['/cast/', ...(import.meta.env.DEV ? ['/cast-private/'] : [])]) {
    const reply = await fetch(`${base}${id}/pack.json`);
    if (reply.ok && reply.headers.get('content-type')?.includes('json')) return { pack: (await reply.json()) as Pack, base: `${base}${id}/` };
  }
  throw new Error(`There is no character pack called "${id}"`);
}
