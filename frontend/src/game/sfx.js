// Tiny chiptune sound effects with the Web Audio API (no audio files needed).
let ac = null;

function audio() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur, { type = 'square', vol = 0.04, slide = 0, delay = 0 } = {}) {
  if (sfx.muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.1, cutoff = 1400) {
  if (sfx.muted) return;
  const a = audio();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export const sfx = {
  muted: false,
  cast: () => tone(420, 0.2, { type: 'triangle', slide: 500, vol: 0.05 }),
  splash: () => noise(0.3, 0.18, 1200),
  thud: () => tone(140, 0.12, { slide: -70, vol: 0.05 }),
  nibble: () => noise(0.06, 0.06, 2500),
  bite: () => {
    tone(880, 0.08, { vol: 0.05 });
    tone(1175, 0.12, { vol: 0.05, delay: 0.09 });
  },
  hook: () => tone(260, 0.15, { type: 'sawtooth', slide: 320, vol: 0.03 }),
  tick: () => tone(1500, 0.02, { vol: 0.012 }),
  catch: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.05, delay: i * 0.08 })),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.05, delay: i * 0.1 })),
  coin: () => {
    tone(988, 0.07, { vol: 0.04 });
    tone(1319, 0.2, { vol: 0.04, delay: 0.07 });
  },
  click: () => tone(660, 0.04, { vol: 0.02 }),
  swish: () => noise(0.12, 0.05, 3000),
  chop: () => { tone(180, 0.08, { type: 'square', slide: -60, vol: 0.05 }); noise(0.08, 0.08, 900); },
  mine: () => { tone(900, 0.05, { type: 'square', vol: 0.03 }); tone(600, 0.08, { type: 'triangle', vol: 0.04, delay: 0.03 }); },
  fell: () => { noise(0.5, 0.15, 600); tone(110, 0.4, { slide: -50, vol: 0.05 }); },
  pop: () => tone(520, 0.1, { type: 'triangle', slide: 400, vol: 0.05 }),
};
