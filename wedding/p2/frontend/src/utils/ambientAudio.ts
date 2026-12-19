// Gentle procedural Web Audio synthesizer evoking a royal Indian tanpura drone & soft chime notes.
// Works offline with zero external MP3 dependencies and respects browser autoplay policies.

export type AmbientMode = 'tanpura' | 'chimes';

class RoyalAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private chimeTimer: number | null = null;
  private playing = false;
  private mode: AmbientMode = 'tanpura';

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;
    this.masterGain.connect(this.ctx.destination);
  }

  private startDrone() {
    if (!this.ctx || !this.masterGain) return;
    this.stopDrone();

    // Sa-Pa-Sa warm tanpura chord (C3, G3, C4) softened via low-pass filter
    const freqs = this.mode === 'tanpura' ? [130.81, 196.0, 261.63] : [146.83, 220.0, 293.66];
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.connect(this.masterGain);

    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      g.gain.value = idx === 0 ? 0.16 : idx === 1 ? 0.09 : 0.06;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.droneOscs.push(osc);
    });
  }

  private stopDrone() {
    this.droneOscs.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // noop
      }
    });
    this.droneOscs = [];
  }

  private scheduleChime() {
    if (this.chimeTimer !== null) window.clearInterval(this.chimeTimer);
    // Raag Yaman-inspired gentle pentatonic frequencies
    const scale =
      this.mode === 'tanpura'
        ? [261.63, 293.66, 329.63, 369.99, 392.0, 493.88, 523.25]
        : [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];

    const playNote = () => {
      if (!this.playing || !this.ctx || !this.masterGain) return;
      const freq = scale[Math.floor(Math.random() * scale.length)];
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.055, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.9);
    };

    playNote();
    this.chimeTimer = window.setInterval(playNote, this.mode === 'tanpura' ? 2800 : 1900);
  }

  public start(mode?: AmbientMode) {
    if (mode) this.mode = mode;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.playing = true;
    this.startDrone();
    this.scheduleChime();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.38, now + 1.1);
  }

  public stop() {
    this.playing = false;
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    window.setTimeout(() => {
      if (!this.playing) this.stopDrone();
    }, 500);
  }

  public switchMode(next: AmbientMode) {
    this.mode = next;
    if (this.playing) {
      this.startDrone();
      this.scheduleChime();
    }
  }
}

export const ambientAudio = new RoyalAmbientAudio();
