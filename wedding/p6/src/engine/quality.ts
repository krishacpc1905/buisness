/** Steps of graphics quality, best first. `sharp` is the most pixels drawn for each page pixel. */
export const STEPS = [
  { name: 'high', sharp: 1.5, samples: 4, mirror: 0.6, shadow: 2048, second: true, glow: true },
  { name: 'high', sharp: 1.15, samples: 4, mirror: 0.5, shadow: 2048, second: true, glow: true },
  { name: 'medium', sharp: 1, samples: 2, mirror: 0.4, shadow: 1024, second: false, glow: true },
  { name: 'medium', sharp: 0.7, samples: 2, mirror: 0.32, shadow: 1024, second: false, glow: true },
  { name: 'low', sharp: 0.75, samples: 0, mirror: 0, shadow: 1024, second: false, glow: false },
  { name: 'low', sharp: 0.55, samples: 0, mirror: 0, shadow: 512, second: false, glow: false },
] as const;
export type Step = (typeof STEPS)[number];

/** Picks a first guess from the graphics chip, then follows the real frame time down or up. */
export function createQuality(gl: WebGL2RenderingContext, touch: boolean, change: (step: Step) => void) {
  const info = gl.getExtension('WEBGL_debug_renderer_info'), chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const asked = STEPS.findIndex((step) => step.name === new URLSearchParams(location.search).get('quality'));
  let level = asked >= 0 ? asked : touch ? 3 : /nvidia|geforce|rtx|radeon rx|apple m/i.test(chip) ? 0 : innerWidth * innerHeight > 1.3e6 ? 3 : 2;
  let frames: number[] = [], opened = 0, last = 0, slow = 0, quick = 0, bounced = 0, raised = false;
  const recent: number[] = [];
  const middle = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;

  return {
    chip, light: touch || level >= 4,
    get step() { return STEPS[level]; },
    /** The usual and the worst frame times of the last two seconds or so, in milliseconds. */
    get frame() { return { usual: middle(recent), worst: [...recent].sort((a, b) => a - b)[Math.floor(recent.length * 0.95)] ?? 0 }; },
    watch(now: number) {
      if (document.hidden) { last = 0; return; }
      if (last) { const took = now - last; if (took < 400) { frames.push(took); recent.push(took); if (recent.length > 130) recent.shift(); } }
      last = now; opened ||= now;
      if (now - opened < 1600) return;
      const usual = middle(frames), seen = frames.length;
      frames = []; opened = now;
      // Very few frames means a hidden tab, not a slow computer.
      if (seen < 14 || asked >= 0) return;
      slow = usual > 30 ? slow + 1 : 0; quick = usual < 17.6 ? quick + 1 : 0;
      const by = slow >= 2 && level < STEPS.length - 1 ? 1 : quick >= 7 && level > 0 && bounced < 2 ? -1 : 0;
      if (!by) return;
      // Only a drop straight after a rise means the better step is too much for this computer.
      // Any other drop may be a busy moment, and the picture gets better again once that has passed.
      if (by > 0 && raised) bounced++;
      raised = by < 0;
      level += by; slow = quick = 0;
      change(STEPS[level]);
    },
    restart() { last = 0; frames = []; opened = 0; },
  };
}
