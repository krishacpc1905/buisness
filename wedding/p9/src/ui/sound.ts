type Bed = 'river' | 'night' | 'hum' | 'birds';

/** Every sound is made in the browser: there are no recordings to download or license. */
export class Sound {
  #context?: AudioContext;
  #out?: GainNode;
  #hall?: ConvolverNode;
  #noise?: AudioBuffer;
  #beds: Record<Bed, GainNode | undefined> = { river: undefined, night: undefined, hum: undefined, birds: undefined };
  on = false;

  toggle(on = !this.on) {
    this.on = on;
    if (on && !this.#context) this.#start();
    if (this.#context?.state === 'suspended') void this.#context.resume();
    this.#out?.gain.setTargetAtTime(on ? 0.55 : 0, this.#context!.currentTime, 0.5);
    return on;
  }

  #start() {
    const context = (this.#context = new AudioContext());
    this.#out = context.createGain();
    this.#out.gain.value = 0;
    this.#out.connect(context.destination);
    const length = context.sampleRate * 4, echo = context.createBuffer(2, length, context.sampleRate);
    this.#noise = context.createBuffer(2, length, context.sampleRate);
    for (let c = 0; c < 2; c++) {
      const tail = echo.getChannelData(c), hiss = this.#noise.getChannelData(c);
      for (let i = 0; i < length; i++) { hiss[i] = Math.random() * 2 - 1; tail[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2; }
    }
    this.#hall = context.createConvolver();
    this.#hall.buffer = echo;
    const wet = context.createGain();
    wet.gain.value = 0.42;
    this.#hall.connect(wet).connect(this.#out);
    const bed = (name: Bed) => { const gain = context.createGain(); gain.gain.value = 0; gain.connect(this.#out!); this.#beds[name] = gain; return gain; };

    // The river: two soft layers of moving water.
    const river = bed('river');
    for (const [type, pitch, volume, rate] of [['lowpass', 420, 0.12, 0.13], ['bandpass', 1900, 0.022, 0.21]] as const) {
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain(), swell = context.createOscillator(), depth = context.createGain();
      Object.assign(source, { buffer: this.#noise, loop: true });
      filter.type = type;
      filter.frequency.value = pitch;
      gain.gain.value = volume;
      swell.frequency.value = rate;
      depth.gain.value = volume * 0.5;
      swell.connect(depth).connect(gain.gain);
      source.connect(filter).connect(gain).connect(river);
      source.start();
      swell.start();
    }
    // Crickets for the night.
    const night = bed('night');
    for (const [pitch, rate] of [[4300, 23], [4720, 19]]) {
      const tone = context.createOscillator(), beat = context.createOscillator(), depth = context.createGain(), gain = context.createGain();
      tone.frequency.value = pitch;
      beat.type = 'square';
      beat.frequency.value = rate;
      depth.gain.value = gain.gain.value = 0.004;
      beat.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(night);
      tone.start();
      beat.start();
    }
    // The hum of a great hall, a fifth above and below the tanpura.
    const hum = bed('hum');
    for (const [pitch, volume] of [[69.3, 0.05], [138.6, 0.028], [207.9, 0.014], [277.2, 0.01]]) {
      const tone = context.createOscillator(), gain = context.createGain(), drift = context.createOscillator(), depth = context.createGain();
      tone.type = 'triangle';
      tone.frequency.value = pitch;
      gain.gain.value = volume;
      drift.frequency.value = 0.07 + Math.random() * 0.1;
      depth.gain.value = volume * 0.5;
      drift.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(hum);
      gain.connect(this.#hall);
      tone.start();
      drift.start();
    }
    bed('birds');
    // A tanpura: four strings plucked in turn for as long as the page is open.
    const strings = [207.65, 277.18, 277.18, 138.59];
    let i = 0;
    const next = () => { if (this.on && !document.hidden) this.#pluck(strings[i++ % 4]); window.setTimeout(next, i % 4 ? 1250 : 1900); };
    next();
    const sing = () => { if (this.on && !document.hidden) this.#chirp(); window.setTimeout(sing, 700 + Math.random() * 3800); };
    sing();
  }

  /** How loud each background is, from 0 to 1. Called every frame. */
  place(river: number, night: number, hum: number, birds: number) {
    if (!this.#context || !this.on) return;
    for (const [name, to] of Object.entries({ river, night, hum, birds }) as [Bed, number][]) this.#beds[name]!.gain.setTargetAtTime(to, this.#context.currentTime, 0.7);
  }

  #pluck(pitch: number) {
    // A tanpura's bridge lets the upper parts bloom after the string is plucked.
    const context = this.#context!, now = context.currentTime;
    for (let n = 1; n <= 11; n++) {
      const tone = context.createOscillator(), gain = context.createGain(), bloom = 0.02 + n * 0.055, volume = 0.03 / n ** 0.75;
      tone.frequency.value = pitch * n * (1 + n * n * 0.00006);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + bloom);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.6 - n * 0.16);
      tone.connect(gain);
      gain.connect(this.#out!);
      gain.connect(this.#hall!);
      tone.start(now);
      tone.stop(now + 4.8);
    }
  }

  #chirp() {
    const context = this.#context!, now = context.currentTime, pitch = 2300 + Math.random() * 1700, notes = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < notes; i++) {
      const tone = context.createOscillator(), gain = context.createGain(), at = now + i * 0.13;
      tone.frequency.setValueAtTime(pitch * (0.92 + Math.random() * 0.2), at);
      tone.frequency.exponentialRampToValueAtTime(pitch * (0.86 + Math.random() * 0.4), at + 0.08);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.018, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
      tone.connect(gain).connect(this.#beds.birds!);
      tone.start(at);
      tone.stop(at + 0.12);
    }
  }

  /** `size` is 1 for the large temple bell; smaller is higher and shorter. */
  bell(size = 1, strength = 1) {
    const pitch = 392 / size;
    this.#ring([[0.5, 0.5, 5], [1, 1, 4.2], [1.19, 0.5, 3.4], [2.01, 0.55, 2.8], [2.77, 0.42, 2], [4.13, 0.26, 1.3], [5.43, 0.2, 0.8]].map(([n, v, d]) => [pitch * n, v * 0.13 * strength, d * size]), 0.003);
  }

  /** The conch that opens the sanctum. */
  conch() {
    const context = this.#context;
    if (!context || !this.on) return;
    const now = context.currentTime, long = 3.1, low = context.createBiquadFilter(), gain = context.createGain();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(400, now);
    low.frequency.linearRampToValueAtTime(1500, now + 0.9);
    low.frequency.linearRampToValueAtTime(700, now + long);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.5);
    gain.gain.setValueAtTime(0.13, now + long - 0.9);
    gain.gain.linearRampToValueAtTime(0, now + long);
    for (const [k, volume] of [[1, 1], [2, 0.5], [3, 0.22]]) {
      const tone = context.createOscillator(), part = context.createGain(), shake = context.createOscillator(), depth = context.createGain();
      tone.type = k === 1 ? 'sawtooth' : 'triangle';
      tone.frequency.setValueAtTime(262 * k, now);
      tone.frequency.linearRampToValueAtTime(311 * k, now + 0.6);
      tone.frequency.setValueAtTime(311 * k, now + long - 0.7);
      tone.frequency.linearRampToValueAtTime(284 * k, now + long);
      shake.frequency.value = 5.1;
      depth.gain.value = 2.2 * k;
      shake.connect(depth).connect(tone.frequency);
      part.gain.value = volume;
      tone.connect(part).connect(low);
      for (const o of [tone, shake]) { o.start(now); o.stop(now + long + 0.1); }
    }
    low.connect(gain);
    gain.connect(this.#out!);
    gain.connect(this.#hall!);
  }

  /** A lamp catching fire. */
  flame() { this.#puff(600, 2600, 0.09, 0.06, 0.42); }

  /** Stiff paper sliding off a stack. */
  card() { this.#puff(1500, 5200, 0.12, 0.09, 0.3); }

  #puff(from: number, to: number, volume: number, rise: number, long: number) {
    const context = this.#context;
    if (!context || !this.on) return;
    const now = context.currentTime, source = context.createBufferSource(), band = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = this.#noise!;
    band.type = 'bandpass';
    band.frequency.setValueAtTime(from, now);
    band.frequency.exponentialRampToValueAtTime(to, now + long * 0.6);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + long);
    source.connect(band).connect(gain).connect(this.#out!);
    source.start(now, Math.random() * 3);
    source.stop(now + long + 0.1);
  }

  #ring(partials: number[][], attack: number) {
    const context = this.#context;
    if (!context || !this.on) return;
    const now = context.currentTime;
    for (const [pitch, volume, decay] of partials) {
      const tone = context.createOscillator(), gain = context.createGain();
      tone.frequency.value = pitch;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
      tone.connect(gain);
      gain.connect(this.#out!);
      gain.connect(this.#hall!);
      tone.start(now);
      tone.stop(now + attack + decay + 0.05);
    }
  }
}
