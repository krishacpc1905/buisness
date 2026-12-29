/** A short piece made for this page and played by the browser itself: a low held chord and slow bells. There is no recording, so there is nothing to license. */
const NOTES = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19], STEP = 0.62;
/** Eight steps a bar; a dot is a rest. The letters go on after nine. */
const BARS = ['0.4.7...', '2.6.9.8.', '4...7.b.', '..9.7.6.', '0.4.8...', '1.5.a.9.', '3...6.7.', '4.2.0...'];

export function music() {
  const audio = new AudioContext(), out = audio.createGain(), room = audio.createConvolver();
  out.gain.value = 0; out.connect(audio.destination);
  const tail = audio.createBuffer(2, audio.sampleRate * 4, audio.sampleRate);
  for (let c = 0; c < 2; c++) { const data = tail.getChannelData(c); for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2.6; }
  room.buffer = tail;
  const wet = audio.createGain(); wet.gain.value = 0.34; room.connect(wet).connect(out);

  const pad = audio.createGain(); pad.gain.value = 0.03;
  const soft = audio.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 420; pad.connect(soft); soft.connect(out); soft.connect(room);
  // The chord opens and closes slowly, like breathing.
  const breath = audio.createOscillator(), depth = audio.createGain(); breath.frequency.value = 0.07; depth.gain.value = 170; breath.connect(depth).connect(soft.frequency); breath.start();
  for (const [hz, off] of [[73.42, -5], [73.42, 6], [110, 3], [164.81, -4], [185, 4]]) { const voice = audio.createOscillator(); voice.type = 'sawtooth'; voice.frequency.value = hz; voice.detune.value = off; voice.connect(pad); voice.start(); }

  function bell(note: number, at: number, strength: number) {
    const hz = 293.66 * 2 ** (NOTES[note % NOTES.length] / 12 + Math.floor(note / NOTES.length)), body = audio.createGain();
    body.gain.setValueAtTime(0, at); body.gain.linearRampToValueAtTime(strength, at + 0.012); body.gain.exponentialRampToValueAtTime(0.0003, at + 3.4);
    body.connect(out); body.connect(room);
    for (const [times, level] of [[1, 1], [2.756, 0.22], [5.404, 0.07]]) { const voice = audio.createOscillator(), part = audio.createGain(); voice.frequency.value = hz * times; part.gain.value = level; voice.connect(part).connect(body); voice.start(at); voice.stop(at + 3.5); }
  }
  const steps = BARS.join('');
  let step = 0, next = 0, timer = 0;
  const ahead = () => { while (next < audio.currentTime + 0.8) { const note = steps[step % steps.length]; if (note !== '.') bell(parseInt(note, 16), next, step % 8 ? 0.07 : 0.1); step++; next += STEP; } };
  return {
    async on() { await audio.resume(); next = Math.max(next, audio.currentTime + 0.1); clearInterval(timer); ahead(); timer = window.setInterval(ahead, 200); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(0.85, audio.currentTime, 0.9); },
    off() { clearInterval(timer); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(0, audio.currentTime, 0.18); setTimeout(() => { if (out.gain.value < 0.02) void audio.suspend(); }, 1200); },
    /** Each joined star rings, one note above the last. */
    star(n: number) { bell(n + 3, audio.currentTime + 0.01, 0.15); },
  };
}
