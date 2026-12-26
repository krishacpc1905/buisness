import type { WebGLRenderer } from 'three';

/** Steps the resolution down when frames come late, and back up when they are fast again. */
export function createSharpness(renderer: WebGLRenderer, phone: boolean) {
  // Pixels for each CSS pixel, and the size of the water's mirror. Phones never go below 1.5.
  const levels = phone
    ? [{ ratio: 2, mirror: 768 }, { ratio: 1.75, mirror: 640 }, { ratio: 1.5, mirror: 512 }, { ratio: 1.5, mirror: 320 }]
    : [{ ratio: 2, mirror: 1024 }, { ratio: 1.5, mirror: 1024 }, { ratio: 1.15, mirror: 768 }, { ratio: 1, mirror: 512 }];
  let level = phone ? 1 : 0;
  let size = { width: 1, height: 1 };
  let frames: number[] = [];
  let last = 0;
  let opened = 0;
  let slow = 0;
  let quick = 0;

  const apply = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, levels[level].ratio));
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
      if (now - opened < 2500) return;
      const typical = frames.sort((a, b) => a - b)[frames.length >> 1];
      const watched = frames.length;
      frames = [];
      opened = now;
      // Very few frames means the tab was hidden, not that the phone is slow.
      if (watched < 12) return;
      slow = typical > 24 ? slow + 1 : 0;
      quick = typical < 17.5 ? quick + 1 : 0;
      const change = slow >= 2 && level < levels.length - 1 ? 1 : quick >= 6 && level > 0 ? -1 : 0;
      if (!change) return;
      level += change;
      slow = quick = 0;
      apply();
      setMirror(levels[level].mirror);
    },
  };
}
