/** A short piece made for this page and played by the browser itself: a drone and a plucked string on five notes. There is no recording, so there is nothing to license. */
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19], BEAT = 0.42;
/** Sixteen steps a line; a dot is a rest. */
const LINES = ['4..3 2..1 2.3. 4...', '4.5. 6..5 4..3 2...', '0.1. 2..4 3..2 1...', '2..1 0... 1.2. 0...'];

export function music() {
  const audio = new AudioContext(), out = audio.createGain(), room = audio.createConvolver();
  out.gain.value = 0; out.connect(audio.destination);
  const tail = audio.createBuffer(2, audio.sampleRate * 1.8, audio.sampleRate);
  for (let c = 0; c < 2; c++) { const data = tail.getChannelData(c); for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2; }
  room.buffer = tail;
  const wet = audio.createGain(); wet.gain.value = 0.22; room.connect(wet).connect(out);

  const drone = audio.createGain(); drone.gain.value = 0.035;
  const soft = audio.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 520; drone.connect(soft).connect(out);
  for (const [hz, off] of [[130.81, -4], [130.81, 5], [196, 2]]) { const voice = audio.createOscillator(); voice.type = 'sawtooth'; voice.frequency.value = hz; voice.detune.value = off; voice.connect(drone); voice.start(); }

  function pluck(note: number, at: number, strength: number) {
    const hz = 261.63 * 2 ** (NOTES[note] / 12), body = audio.createGain();
    body.gain.setValueAtTime(0, at); body.gain.linearRampToValueAtTime(strength, at + 0.006); body.gain.exponentialRampToValueAtTime(0.0004, at + 1.9);
    body.connect(out); body.connect(room);
    for (const [times, level] of [[1, 1], [2.003, 0.38], [3.01, 0.16]]) { const voice = audio.createOscillator(), part = audio.createGain(); voice.type = 'triangle'; voice.frequency.value = hz * times; part.gain.value = level; voice.connect(part).connect(body); voice.start(at); voice.stop(at + 2); }
  }
  const steps = LINES.join('').replaceAll(' ', '');
  let step = 0, next = 0, timer = 0;
  const ahead = () => { while (next < audio.currentTime + 0.6) { const note = steps[step % steps.length]; if (note !== '.') pluck(Number(note) + (step % (steps.length * 2) >= steps.length ? 2 : 0), next, 0.11 + (step % 8 ? 0 : 0.03)); step++; next += BEAT / 2 * 1.25; } };
  return {
    async on() { await audio.resume(); next = Math.max(next, audio.currentTime + 0.1); ahead(); timer = window.setInterval(ahead, 200); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(0.8, audio.currentTime, 0.5); },
    off() { clearInterval(timer); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(0, audio.currentTime, 0.12); setTimeout(() => { if (out.gain.value < 0.02) void audio.suspend(); }, 900); },
  };
}
