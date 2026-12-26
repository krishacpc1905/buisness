export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `from`, 1 after `to`, smooth between. */
export const ramp = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Eases `v` toward `to` at a rate that does not depend on the frame rate. */
export const ease = (v: number, to: number, rate: number, dt: number) => v + (to - v) * (1 - Math.exp(-rate * dt));

/** Follows a target like a damped spring: it starts and stops gently, and never overshoots. `speed` is kept between frames. */
export function follow(state: { value: number; speed: number }, to: number, rate: number, dt: number) {
  const away = state.value - to;
  const pull = (state.speed + rate * away) * dt;
  const left = Math.exp(-rate * dt);
  state.speed = (state.speed - rate * pull) * left;
  state.value = to + (away + pull) * left;
}

/** A repeatable random stream, so the palace is the same on every visit. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
