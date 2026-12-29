import { AnimationMixer, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { clamp, ramp } from '../engine/math.ts';

interface Track { clip: AnimationClip; time: number; from: number; to: number; weight: number; loop: boolean; led: boolean; action: AnimationAction }

/**
 * Plays any mix of clips and crossfades between mixes. The weights always add up to one,
 * so a pose never sinks toward the rest pose halfway through a change.
 */
export function createPlayer(root: Object3D, clips: Map<string, AnimationClip>, loops: string[]) {
  const mixer = new AnimationMixer(root);
  const tracks = new Map<string, Track>();
  const track = (name: string) => {
    let one = tracks.get(name);
    if (!one) {
      const clip = clips.get(name);
      if (!clip) throw new Error(`This character has no clip called "${name}"`);
      one = { clip, time: 0, from: 0, to: 0, weight: 0, loop: loops.includes(name), led: false, action: mixer.clipAction(clip)! };
      one.action.play().timeScale = 0;
      tracks.set(name, one);
    }
    return one;
  };
  let faded = 0, fade = 0.001;

  return {
    has: (name: string) => clips.has(name),
    length: (name: string) => track(name).clip.duration,
    time: (name: string) => track(name).time,
    /** Starts a change: the present mix fades out over `seconds` while the next one fades in. */
    begin(seconds: number, ...restart: string[]) {
      for (const one of tracks.values()) one.from = one.weight;
      for (const name of restart) { const one = track(name); one.time = 0; one.led = false; }
      faded = 0; fade = Math.max(0.001, seconds);
    },
    /** Sets the mix wanted now. May change every frame. */
    want(mix: Record<string, number>) {
      for (const one of tracks.values()) one.to = 0;
      let sum = 0;
      for (const name in mix) sum += mix[name];
      for (const name in mix) if (mix[name] > 0.0005) track(name).to = mix[name] / sum;
    },
    /** Puts a clip at a moment of its loop, so walking and running keep step with each other. */
    lead(name: string, share: number) { const one = track(name); one.time = share * one.clip.duration; one.led = true; },
    update(dt: number, pace = 1) {
      faded += dt;
      const k = ramp(0, 1, faded / fade);
      let sum = 0;
      for (const one of tracks.values()) { one.weight = one.from + (one.to - one.from) * k; sum += one.weight; }
      for (const one of tracks.values()) {
        const on = one.weight > 0.0005;
        if (on && !one.led) one.time = one.loop ? (one.time + dt * pace) % one.clip.duration : clamp(one.time + dt * pace, 0, one.clip.duration);
        one.action.enabled = on;
        one.action.time = one.time;
        one.action.setEffectiveWeight(on ? one.weight / (sum || 1) : 0);
      }
      mixer.update(0);
    },
    mix: () => [...tracks].filter(([, one]) => one.weight > 0.01).map(([name, one]) => `${name} ${Math.round(one.weight * 100)}`),
  };
}
