import type { Group, PerspectiveCamera, TextureLoader, Vector2, Vector3 } from 'three';
import type { Lamps } from '../kit/lamps.ts';
import type { Kit } from '../kit/stone.ts';
import type { Sound } from '../ui/sound.ts';
import type { Feast } from '../world/feast.ts';
import type { Water } from '../world/water.ts';

export type Vec3 = [x: number, y: number, z: number];

export interface Pose {
  position: Vec3;
  lookAt: Vec3;
}

/** A point the camera passes through. `at` runs from 0 (chapter start) to 1 (chapter end). */
export interface CameraKey extends Pose {
  at: number;
  /** Replaces the pose on upright phones, where the subject must fit a narrow window. */
  narrow?: Partial<Pose>;
}

/** Everything a chapter may use. */
export interface Stage {
  /** The chapter's models go here, in world coordinates (metres). */
  group: Group;
  /** The chapter's text and buttons go here. It covers the screen while the chapter plays. */
  pin: HTMLElement;
  camera: PerspectiveCamera;
  kit: Kit;
  loader: TextureLoader;
  lamps: Lamps;
  water: Water;
  sound: Sound;
  /** The lamps of the whole riverside. */
  feast: Feast;
  /** Added to the camera position and direction this frame. Both start each frame at zero. */
  shift: Vector3;
  turn: Vector2;
  phone: boolean;
  /** True on upright phones. */
  narrow: () => boolean;
  /** True when the guest has asked for reduced motion. */
  calm: () => boolean;
  /** The name in a personal link (?to=Name), or an empty string. */
  guest: string;
  /** How far the opening has played: 0 is night and the written welcome, 1 is sunrise. */
  opening: { value: number };
  /** Anything put here is waited for before the Go button works. */
  waitFor: (thing: Promise<unknown>) => void;
  /** Goes on to the next stop, as the guide's button does. */
  onward: () => void;
  /** Starts the walk with the guide, from the river to the Ram Darbar and on to the invitation. */
  begin: () => void;
  /** Glides to a point in a chapter. */
  travel: (chapterId: string, at: number) => void;
}

export interface Moment {
  /** Progress through the chapter. Below 0 before it starts, above 1 after it ends. */
  p: number;
  /** Where the walk that is under way will end, measured like `p`. */
  goal?: number;
  /** Seconds since the last frame. */
  dt: number;
  /** Seconds since the page opened. */
  time: number;
  hour: number;
}

/** A place where the walk pauses. Its label is what the button at the foot of the screen says. */
export interface Stop {
  at: number;
  label: string;
  /** Seconds of walking to get here from the stop before. Under two it is a step, not a walk, and there is nothing to pause. */
  walk: number;
  /** With the guide, the walk goes on by itself after this many seconds. */
  stay?: number;
}

export interface Chapter {
  id: string;
  title: string;
  /** How many screens of scrolling it lasts. */
  screens: number;
  /** How far before and after the chapter its models stay in the scene, in chapters. */
  reach?: [before: number, after: number];
  camera: CameraKey[];
  stops: Stop[];
  build(stage: Stage): (moment: Moment) => void;
}
