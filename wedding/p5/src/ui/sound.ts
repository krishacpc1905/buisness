/** Every sound is made in the browser: there are no recordings to download or license. */
export class Sound {
  #context?: AudioContext;
  #out?: GainNode;
  #hall?: ConvolverNode;
  #rain?: GainNode;
  #night?: GainNode;
  #noise?: AudioBuffer;
  on = false;

  toggle() {
    this.on = !this.on;
    if (this.on && !this.#context) this.#start();
    this.#out?.gain.setTargetAtTime(this.on ? 0.5 : 0, this.#context!.currentTime, 0.4);
    return this.on;
  }

  #start() {
    const context = (this.#context = new AudioContext());
    this.#out = context.createGain();
    this.#out.gain.value = 0;
    this.#out.connect(context.destination);
    const length = context.sampleRate * 3;
    const echo = context.createBuffer(2, length, context.sampleRate);
    this.#noise = context.createBuffer(2, length, context.sampleRate);
    for (let c = 0; c < 2; c++) {
      const tail = echo.getChannelData(c);
      const hiss = this.#noise.getChannelData(c);
      for (let i = 0; i < length; i++) {
        hiss[i] = Math.random() * 2 - 1;
        tail[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.6;
      }
    }
    this.#hall = context.createConvolver();
    this.#hall.buffer = echo;
    const wet = context.createGain();
    wet.gain.value = 0.3;
    this.#hall.connect(wet).connect(this.#out);

    // Rain: a soft roar, with a brighter patter on the leaves above it.
    this.#rain = context.createGain();
    this.#rain.gain.value = 0;
    this.#rain.connect(this.#out);
    for (const [type, pitch, volume] of [['lowpass', 620, 0.34], ['bandpass', 3400, 0.13]] as const) {
      const source = context.createBufferSource();
      source.buffer = this.#noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = pitch;
      const gain = context.createGain();
      gain.gain.value = volume;
      source.connect(filter).connect(gain).connect(this.#rain);
      source.start();
    }
    // Crickets for the night.
    this.#night = context.createGain();
    this.#night.gain.value = 0;
    this.#night.connect(this.#out);
    for (const [pitch, rate] of [[4300, 23], [4720, 19]]) {
      const tone = context.createOscillator();
      tone.frequency.value = pitch;
      const beat = context.createOscillator();
      beat.type = 'square';
      beat.frequency.value = rate;
      const depth = context.createGain();
      depth.gain.value = 0.006;
      const gain = context.createGain();
      gain.gain.value = 0.006;
      beat.connect(depth).connect(gain.gain);
      tone.connect(gain).connect(this.#night);
      tone.start();
      beat.start();
    }
    // Four strings plucked in turn for as long as the page is open.
    const strings = [174.61, 233.08, 233.08, 116.54];
    let i = 0;
    const next = () => {
      if (this.on && !document.hidden) this.#pluck(strings[i++ % 4]);
      window.setTimeout(next, 1500);
    };
    next();
  }

  /** How hard it rains, and how much of the night can be heard. Called every frame. */
  weather(rain: number, night: number) {
    if (!this.#context || !this.on) return;
    this.#rain!.gain.setTargetAtTime(rain, this.#context.currentTime, 0.5);
    this.#night!.gain.setTargetAtTime(night, this.#context.currentTime, 0.8);
  }

  #pluck(pitch: number) {
    this.#ring([1, 2, 3, 4, 5, 6, 7].map((n) => [pitch * n * (1 + n * 0.0004), 0.036 / n ** 0.9, 3.6 / n ** 0.4]), 0.015);
  }

  /** `size` is 1 for a temple bell; smaller is higher and shorter. */
  bell(size = 1, strength = 1) {
    const pitch = 420 / size;
    this.#ring([[1, 1, 4], [2.01, 0.6, 3], [2.77, 0.5, 2.2], [4.13, 0.3, 1.4], [5.43, 0.22, 0.9]].map(([n, v, d]) => [pitch * n, v * 0.16 * strength, d * size]), 0.003);
  }

  /** A drop on still water. */
  drop(strength = 1) {
    const context = this.#context;
    if (!context || !this.on) return;
    const now = context.currentTime;
    const tone = context.createOscillator();
    const gain = context.createGain();
    const pitch = 700 + Math.random() * 500;
    tone.frequency.setValueAtTime(pitch * 0.6, now);
    tone.frequency.exponentialRampToValueAtTime(pitch * 1.7, now + 0.09);
    gain.gain.setValueAtTime(0.16 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    tone.connect(gain);
    gain.connect(this.#out!);
    gain.connect(this.#hall!);
    tone.start(now);
    tone.stop(now + 0.25);
  }

  /** One stroke on a chenda, the temple drum. */
  drum(strength = 1, wait = 0) {
    const context = this.#context;
    if (!context || !this.on) return;
    const at = context.currentTime + wait;
    const source = context.createBufferSource();
    source.buffer = this.#noise!;
    const band = context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1250;
    band.Q.value = 1.1;
    const snap = context.createGain();
    snap.gain.setValueAtTime(0.5 * strength, at);
    snap.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
    source.connect(band).connect(snap);
    const skin = context.createOscillator();
    skin.frequency.setValueAtTime(290, at);
    skin.frequency.exponentialRampToValueAtTime(170, at + 0.12);
    const body = context.createGain();
    body.gain.setValueAtTime(0.4 * strength, at);
    body.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    skin.connect(body);
    for (const part of [snap, body]) {
      part.connect(this.#out!);
      part.connect(this.#hall!);
    }
    source.start(at, Math.random());
    source.stop(at + 0.2);
    skin.start(at);
    skin.stop(at + 0.3);
  }

  #ring(partials: number[][], attack: number) {
    const context = this.#context;
    if (!context || !this.on) return;
    const now = context.currentTime;
    for (const [pitch, volume, decay] of partials) {
      const tone = context.createOscillator();
      const gain = context.createGain();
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
