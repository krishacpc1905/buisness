/** Every sound is made in the browser: there are no recordings to download or license. */
export class Sound {
  #context?: AudioContext;
  #out?: GainNode;
  #hall?: ConvolverNode;
  #timer = 0;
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
    // A stone hall: a few seconds of fading noise.
    const length = context.sampleRate * 3;
    const echo = context.createBuffer(2, length, context.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = echo.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
    }
    this.#hall = context.createConvolver();
    this.#hall.buffer = echo;
    const wet = context.createGain();
    wet.gain.value = 0.35;
    this.#hall.connect(wet).connect(this.#out);
    // A tanpura: four strings plucked in turn for as long as the page is open.
    const strings = [196, 261.63, 261.63, 130.81];
    let i = 0;
    const next = () => {
      if (this.on && !document.hidden) this.#pluck(strings[i++ % 4]);
      this.#timer = window.setTimeout(next, 1150);
    };
    window.clearTimeout(this.#timer);
    next();
  }

  #pluck(pitch: number) {
    this.#ring([1, 2, 3, 4, 5, 6, 7, 9].map((n) => [pitch * n * (1 + n * 0.0003), 0.05 / n ** 0.8, 4.2 / n ** 0.4]), 0.02);
  }

  /** `size` is 1 for a temple bell; smaller is higher and shorter. */
  bell(size = 1, strength = 1) {
    const pitch = 420 / size;
    this.#ring([[1, 1, 4], [2.01, 0.6, 3], [2.77, 0.5, 2.2], [4.13, 0.3, 1.4], [5.43, 0.22, 0.9]].map(([n, v, d]) => [pitch * n, v * 0.16 * strength, d * size]), 0.003);
  }

  /** A firework, heard across the water. */
  boom() {
    const context = this.#context;
    if (!context || !this.on) return;
    const now = context.currentTime;
    const length = context.sampleRate * 1.4;
    const noise = context.createBuffer(1, length, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / length);
    const source = context.createBufferSource();
    source.buffer = noise;
    const low = context.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(900, now);
    low.frequency.exponentialRampToValueAtTime(90, now + 0.8);
    const gain = context.createGain();
    gain.gain.value = 0.5;
    source.connect(low).connect(gain);
    gain.connect(this.#out!);
    gain.connect(this.#hall!);
    source.start(now);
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
