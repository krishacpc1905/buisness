import type { Group, PerspectiveCamera, Texture, Vector2, Vector3 } from 'three';
import type { Kit } from '../kit/materials.ts';
import type { Lamps } from '../kit/lamps.ts';
import type { Sound } from '../ui/sound.ts';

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
  /** The chapter's models go here, in palace coordinates (metres). */
  group: Group;
  /** The chapter's text and buttons go here. It stays pinned while the chapter plays. */
  pin: HTMLElement;
  camera: PerspectiveCamera;
  palace: Group;
  kit: Kit;
  lamps: Lamps;
  sound: Sound;
  /** Added to the camera position and direction this frame. Both start each frame at zero. */
  shift: Vector3;
  turn: Vector2;
  /** True on upright phones. */
  narrow: () => boolean;
  /** True when the guest has asked for reduced motion. */
  calm: () => boolean;
  /** The name in a personal link (?to=Name), or an empty string. */
  guest: string;
  /** Sends a texture to the graphics chip at once, so its first showing does not cause a stutter. */
  upload: (texture: Texture) => void;
  /** Glides to a point in a chapter. */
  travel: (chapterId: string, at: number) => void;
  /** Starts the journey, as soon as every chapter is built. */
  begin: () => void;
  /** Opens the invitation card over the palace. */
  openCard: () => void;
}

export interface Moment {
  /** Progress through the chapter. Below 0 before it starts, above 1 after it ends. */
  p: number;
  /** Seconds since the last frame. */
  dt: number;
  /** Seconds since the page opened. */
  time: number;
  hour: number;
}

export interface Chapter {
  id: string;
  title: string;
  /** Time of day when the chapter starts. It ends at the next chapter's hour, so the day never jumps. */
  hour: number;
  /** How many screens of scrolling it lasts. */
  screens: number;
  /** How much of the sky's light reaches the camera through the chapter: [progress, amount] pairs. */
  daylight?: [at: number, amount: number][];
  /** How far before and after the chapter its models stay in the scene, in chapters. */
  /** From this point of the journey the chapter is drawn again, as part of the view of the palace. */
  again?: number;
  reach?: [before: number, after: number];
  camera: CameraKey[];
  build(stage: Stage): (moment: Moment) => void;
}
