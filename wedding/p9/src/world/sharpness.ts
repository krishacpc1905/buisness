import type { WebGLRenderer } from 'three';

/** Pixels for each CSS pixel, and the size of the water's mirror. */
const STEPS = [{ ratio: 2, mirror: 1024 }, { ratio: 1.75, mirror: 1024 }, { ratio: 1.5, mirror: 768 }, { ratio: 1.25, mirror: 768 }, { ratio: 1, mirror: 512 }, { ratio: 0.85, mirror: 512 }, { ratio: 0.72, mirror: 512 }];

/** Steps the resolution down when frames come late, and back up when they are fast again. */
export function createSharpness(renderer: WebGLRenderer, phone: boolean) {
  const screen = Math.min(window.devicePixelRatio, phone ? 1.75 : 2);
  // The screen's own sharpness first, then every step below it. On a phone's fine screen less than 1.25 would look soft.
  const levels = [{ ratio: screen, mirror: phone ? 640 : 1024 }, ...STEPS.filter((step) => step.ratio < screen - 0.05 && step.ratio >= (phone ? 1.25 : 0.7))];
  let level = 0, size = { width: 1, height: 1 }, frames: number[] = [], last = 0, opened = 0, slow = 0, quick = 0;
  /** The sharpest level still worth trying, what a frame took before the first step down, and whether the last step was up. */
  let sharpest = 0, atFirst = 0, settled = false, rose = false;

  const apply = () => {
    renderer.setPixelRatio(levels[level].ratio);
    renderer.setSize(size.width, size.height, false);
  };

  return {
    fit(width: number, height: number) {
      size = { width, height };
      apply();
    },
    watch(now: number, setMirror: (size: number) => void) {
      if (last) frames.push(now - last);
      last = now;
      opened ||= now;
      if (settled || now - opened < 800) return;
      // The mean of the middle half: a single late frame says nothing.
      const middle = frames.sort((a, b) => a - b).slice(frames.length >> 2, Math.ceil(frames.length * 0.75)), typical = middle.reduce((sum, t) => sum + t, 0) / middle.length;
      const watched = frames.length;
      frames = [];
      opened = now;
      // Very few frames means the tab was hidden, not that the graphics card is slow.
      if (watched < 8) return;
      slow = typical > 19.5 ? slow + 1 : 0;
      quick = typical < 17.2 ? quick + 1 : 0;
      if (level === 0) atFirst = typical;
      // Fewer pixels did not help, so something else sets the pace, such as a battery saver. Then the picture may as well be sharp.
      if (slow >= 4 && level === levels.length - 1 && typical > atFirst * 0.9) { settled = true; level = 0; }
      else if (slow >= 2 && level < levels.length - 1) {
        level++;
        // It was tried a second time and was still too much. Going back and forth would show.
        if (rose) sharpest = level;
        rose = false;
      } else if (quick >= 12 && level > sharpest) { level--; rose = true; }
      else return;
      slow = quick = 0;
      apply();
      setMirror(levels[level].mirror);
    },
  };
}
