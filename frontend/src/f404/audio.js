// Procedural audio for 404: THE FORGOTTEN WORLD.
// Everything is synthesized with WebAudio: music, ambience, positional emitters and SFX.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // midi -> Hz

class Audio404 {
  constructor() {
    this.ctx = null;
    this.vol = { master: 0.8, music: 0.6, sfx: 0.8 };
    this.track = null;
    this.trackName = '';
    this.corrupt = 0;
    this.emitters = new Map();
    this.amb = new Map();
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.ambBus = ctx.createGain();
    this.duckGain = ctx.createGain();
    this.musicBus.connect(this.duckGain).connect(this.master);
    this.sfxBus.connect(this.master);
    this.ambBus.connect(this.master);
    // white noise buffer shared by everything noisy
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    this.timer = setInterval(() => this.schedule(), 50);
    if (this.pending) { const p = this.pending; this.pending = null; this.music(p); }
  }

  setVolumes(v) { Object.assign(this.vol, v); this.applyVolumes(); }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.55, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx * 0.7, t, 0.05);
    this.ambBus.gain.setTargetAtTime(this.vol.sfx * 0.6, t, 0.05);
  }

  // temporarily silence music (dramatic pauses)
  duck(level = 0, time = 0.6) {
    if (!this.ctx) return;
    this.duckGain.gain.setTargetAtTime(level, this.ctx.currentTime, time / 3);
  }

  // ------------------------------------------------------------ primitives
  tone(freq, dur, { type = 'sine', vol = 0.2, when = 0, bus = this.sfxBus, slide = 0, attack = 0.005, release = null, detune = 0, pan = 0 } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    o.detune.value = detune;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (release ?? dur));
    let node = o.connect(g);
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(bus);
    o.start(t0);
    o.stop(t0 + (release ?? dur) + 0.05);
  }

  noise(dur, { vol = 0.2, when = 0, type = 'lowpass', freq = 1200, q = 0.7, bus = this.sfxBus, sweep = 0, pan = 0 } = {}) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = s.connect(f).connect(g);
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(bus);
    s.start(t0, Math.random() * 1.5);
    s.stop(t0 + dur + 0.05);
  }

  // ------------------------------------------------------------ sound effects
  sfx(name, opt = {}) {
    if (!this.ctx) return;
    const v = opt.vol ?? 1;
    switch (name) {
      case 'step': {
        const surf = opt.surface || 'snow';
        if (surf === 'metal') { this.noise(0.05, { vol: 0.09 * v, freq: 2600, type: 'bandpass', q: 3 }); this.tone(180, 0.04, { vol: 0.03 * v, type: 'square' }); }
        else if (surf === 'wood') this.noise(0.06, { vol: 0.12 * v, freq: 700, type: 'bandpass', q: 2 });
        else if (surf === 'grass') this.noise(0.08, { vol: 0.07 * v, freq: 3000, type: 'highpass' });
        else this.noise(0.09, { vol: 0.1 * v, freq: 900, type: 'lowpass' });
        break;
      }
      case 'use': this.tone(660, 0.06, { type: 'square', vol: 0.06 }); this.tone(990, 0.08, { type: 'square', vol: 0.05, when: 0.05 }); break;
      case 'move': this.tone(520, 0.04, { type: 'square', vol: 0.04 }); break;
      case 'select': this.tone(784, 0.06, { type: 'square', vol: 0.05 }); this.tone(1175, 0.1, { type: 'square', vol: 0.05, when: 0.06 }); break;
      case 'back': this.tone(440, 0.07, { type: 'square', vol: 0.05 }); this.tone(330, 0.09, { type: 'square', vol: 0.04, when: 0.06 }); break;
      case 'blip': this.tone(opt.pitch || 520, 0.035, { type: opt.wave || 'square', vol: 0.035 }); break;
      case 'term': for (let i = 0; i < 3; i++) this.tone(1200 + Math.random() * 600, 0.03, { type: 'square', vol: 0.03, when: i * 0.04 }); break;
      case 'key': this.tone(1500 + Math.random() * 400, 0.02, { type: 'square', vol: 0.025 }); break;
      case 'boot':
        this.tone(110, 1.2, { type: 'sawtooth', vol: 0.05, slide: 4 });
        this.noise(0.5, { vol: 0.08, freq: 4000, type: 'highpass', when: 0.1 });
        for (let i = 0; i < 6; i++) this.tone(800 + i * 160, 0.05, { type: 'square', vol: 0.03, when: 0.8 + i * 0.07 });
        break;
      case 'glitch':
        for (let i = 0; i < 5; i++) this.tone(80 + Math.random() * 2000, 0.03 + Math.random() * 0.05, { type: 'square', vol: 0.05 * v, when: i * 0.035 });
        this.noise(0.18, { vol: 0.12 * v, freq: 2500, type: 'bandpass', q: 1 });
        break;
      case 'static': this.noise(opt.dur || 0.6, { vol: 0.07 * v, freq: 3500, type: 'bandpass', q: 0.5 }); break;
      case 'detect':
        this.tone(440, 0.5, { type: 'sawtooth', vol: 0.1, slide: 0.25 });
        this.tone(466, 0.5, { type: 'sawtooth', vol: 0.08, slide: 0.25 });
        this.noise(0.4, { vol: 0.15, freq: 1800, type: 'bandpass', sweep: 0.2 });
        break;
      case 'chime': [72, 76, 79, 84].forEach((n, i) => this.tone(NOTE(n), 0.6, { type: 'triangle', vol: 0.08, when: i * 0.11 })); break;
      case 'error': this.tone(140, 0.16, { type: 'square', vol: 0.08 }); this.tone(110, 0.22, { type: 'square', vol: 0.08, when: 0.17 }); break;
      case 'pickup': [79, 83, 86, 91].forEach((n, i) => this.tone(NOTE(n), 0.18, { type: 'square', vol: 0.045, when: i * 0.06 })); break;
      case 'fragment':
        [67, 74, 79, 86, 91].forEach((n, i) => this.tone(NOTE(n), 1.1, { type: 'sine', vol: 0.09, when: i * 0.09 }));
        this.noise(1.2, { vol: 0.05, freq: 6000, type: 'highpass' });
        break;
      case 'door': this.noise(0.25, { vol: 0.15, freq: 500, type: 'lowpass' }); this.tone(90, 0.2, { type: 'triangle', vol: 0.1 }); break;
      case 'unlock': this.tone(900, 0.05, { type: 'square', vol: 0.05 }); this.tone(1400, 0.12, { type: 'square', vol: 0.05, when: 0.07 }); break;
      case 'whoosh': this.noise(0.9, { vol: 0.12, freq: 300, type: 'bandpass', q: 1.5, sweep: 8 }); break;
      case 'caught':
        this.noise(1.2, { vol: 0.25, freq: 3000, type: 'lowpass', sweep: 0.05 });
        this.tone(220, 1.1, { type: 'sawtooth', vol: 0.12, slide: 0.1 });
        break;
      case 'musicbox': [64, 67, 72, 71, 67, 64, 62, 64].forEach((n, i) => this.tone(NOTE(n + 12), 0.5, { type: 'sine', vol: 0.06, when: i * 0.28 })); break;
      case 'alarm': for (let i = 0; i < 4; i++) { this.tone(880, 0.22, { type: 'square', vol: 0.05, when: i * 0.5 }); this.tone(660, 0.22, { type: 'square', vol: 0.05, when: i * 0.5 + 0.25 }); } break;
      case 'heartbeat': this.tone(55, 0.12, { type: 'sine', vol: 0.22 * v }); this.tone(50, 0.14, { type: 'sine', vol: 0.18 * v, when: 0.18 }); break;
      case 'achieve': this.tone(NOTE(79), 0.12, { type: 'square', vol: 0.05 }); this.tone(NOTE(86), 0.3, { type: 'square', vol: 0.05, when: 0.1 }); break;
      case 'thud': this.tone(60, 0.3, { type: 'sine', vol: 0.3, slide: 0.5 }); this.noise(0.2, { vol: 0.15, freq: 300 }); break;
      case 'powerdown': this.tone(400, 1.4, { type: 'sawtooth', vol: 0.06, slide: 0.08 }); break;
      case 'whisper': this.whisper(opt.pan || 0, v); break;
      case 'crt': this.noise(0.08, { vol: 0.08, freq: 8000, type: 'highpass' }); this.tone(15000, 0.3, { vol: 0.01 }); break;
      default: break;
    }
  }

  whisper(pan = 0, v = 1) {
    // breathy, formant-filtered noise bursts that almost sound like syllables
    const n = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const f = [700, 1100, 1600, 2400][Math.floor(Math.random() * 4)];
      this.noise(0.12 + Math.random() * 0.15, { vol: 0.05 * v, freq: f, type: 'bandpass', q: 8, when: i * 0.16 + Math.random() * 0.05, sweep: 0.7 + Math.random() * 0.6, pan, bus: this.ambBus });
    }
  }

  // ------------------------------------------------------------ music
  music(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (name === this.trackName) return;
    this.stopTrack();
    this.trackName = name;
    const def = TRACKS[name];
    if (!def) return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.5);
    out.connect(this.musicBus);
    this.track = { def, out, step: 0, next: ctx.currentTime + 0.1, nodes: [] };
    this.duck(1, 0.3);
    if (def.drone) def.drone(this, this.track);
  }

  stopTrack() {
    const tr = this.track;
    if (!tr || !this.ctx) return;
    const t = this.ctx.currentTime;
    tr.out.gain.cancelScheduledValues(t);
    tr.out.gain.setValueAtTime(tr.out.gain.value, t);
    tr.out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    for (const n of tr.nodes) { try { n.stop(t + 1.3); } catch { /* already stopped */ } }
    setTimeout(() => tr.out.disconnect(), 1500);
    this.track = null;
    this.trackName = '';
  }

  schedule() {
    const tr = this.track;
    if (!tr || !this.ctx) return;
    const ahead = this.ctx.currentTime + 0.25;
    const stepDur = 60 / tr.def.bpm / 2; // eighth notes
    while (tr.next < ahead) {
      tr.def.step?.(this, tr, tr.step, tr.next - this.ctx.currentTime, stepDur);
      tr.step++;
      tr.next += stepDur;
    }
  }

  // note helper bound to the current track's output
  n(tr, midi, dur, opts = {}) {
    const cor = this.corrupt;
    let detune = opts.detune || 0;
    if (cor > 0 && Math.random() < cor * 0.25) detune += (Math.random() - 0.5) * 120 * cor;
    if (cor > 0.5 && Math.random() < (cor - 0.5) * 0.3) return; // dropped notes
    this.tone(NOTE(midi), dur, { ...opts, detune, bus: tr.out });
  }

  drone(tr, freq, { type = 'sine', vol = 0.05, filter = 800, lfo = 0 } = {}) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter;
    const g = ctx.createGain(); g.gain.value = vol;
    o.connect(f).connect(g).connect(tr.out);
    if (lfo) {
      const l = ctx.createOscillator(); l.frequency.value = lfo;
      const lg = ctx.createGain(); lg.gain.value = vol * 0.6;
      l.connect(lg).connect(g.gain); l.start(); tr.nodes.push(l);
    }
    o.start();
    tr.nodes.push(o);
    return o;
  }

  // ------------------------------------------------------------ ambience loops
  ambience(names) {
    if (!this.ctx) { this.pendingAmb = names; return; }
    const want = new Set(names);
    for (const [k, a] of this.amb) if (!want.has(k)) { this.fadeOutNode(a); this.amb.delete(k); }
    for (const k of want) if (!this.amb.has(k)) this.amb.set(k, this.makeLoop(k));
  }

  makeLoop(kind) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(this.ambBus);
    const nodes = [];
    const noiseSrc = (filterType, freq, q = 0.7) => {
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      s.connect(f).connect(g); s.start(); nodes.push(s);
      return f;
    };
    let target = 0.05;
    if (kind === 'wind') {
      const f = noiseSrc('bandpass', 420, 0.8);
      const l = ctx.createOscillator(); l.frequency.value = 0.09;
      const lg = ctx.createGain(); lg.gain.value = 260;
      l.connect(lg).connect(f.frequency); l.start(); nodes.push(l);
      target = 0.12;
    } else if (kind === 'rain') {
      noiseSrc('highpass', 1800);
      target = 0.05;
    } else if (kind === 'room') {
      noiseSrc('lowpass', 220);
      target = 0.05;
    } else if (kind === 'static') {
      noiseSrc('bandpass', 3800, 0.4);
      target = 0.025;
    } else if (kind === 'hum') {
      for (const fr of [50, 100]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
        const og = ctx.createGain(); og.gain.value = fr === 50 ? 0.5 : 0.2;
        o.connect(og).connect(g); o.start(); nodes.push(o);
      }
      noiseSrc('lowpass', 300);
      target = 0.08;
    } else if (kind === 'void') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 36;
      o.connect(g); o.start(); nodes.push(o);
      target = 0.16;
    }
    g.gain.exponentialRampToValueAtTime(target, ctx.currentTime + 2);
    return { g, nodes, target };
  }

  fadeOutNode(a) {
    const t = this.ctx.currentTime;
    a.g.gain.cancelScheduledValues(t);
    a.g.gain.setValueAtTime(Math.max(0.0001, a.g.gain.value), t);
    a.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    for (const n of a.nodes) { try { n.stop(t + 1.3); } catch { /* ignore */ } }
    setTimeout(() => a.g.disconnect(), 1500);
  }

  setAmbLevel(kind, mult) {
    const a = this.amb.get(kind);
    if (!a || !this.ctx) return;
    a.g.gain.setTargetAtTime(Math.max(0.0001, a.target * mult), this.ctx.currentTime, 0.3);
  }

  // ------------------------------------------------------------ positional emitters
  // list: [{ id, kind: 'buzz'|'fan'|'null'|'water'|'fire', x, y, range }]
  setEmitters(list) {
    if (!this.ctx) return;
    const want = new Set(list.map((e) => e.id));
    for (const [id, e] of this.emitters) if (!want.has(id)) { this.fadeOutNode(e); this.emitters.delete(id); }
    for (const def of list) {
      let e = this.emitters.get(def.id);
      if (!e) { e = this.makeEmitter(def.kind); this.emitters.set(def.id, e); }
      e.def = def;
    }
  }

  makeEmitter(kind) {
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    const p = ctx.createStereoPanner();
    g.connect(p).connect(this.ambBus);
    const nodes = [];
    if (kind === 'buzz') {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      const og = ctx.createGain(); og.gain.value = 0.25;
      o.connect(f).connect(og).connect(g); o.start(); nodes.push(o);
    } else if (kind === 'fan') {
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      s.connect(f).connect(g); s.start(); nodes.push(s);
    } else if (kind === 'water') {
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 0.6;
      s.connect(f).connect(g); s.start(); nodes.push(s);
    } else if (kind === 'null') {
      // grinding mechanical noise: detuned low saws + modulated noise
      for (const fr of [55, 58.3]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
        o.connect(f).connect(g); o.start(); nodes.push(o);
      }
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 7;
      const lg = ctx.createGain(); lg.gain.value = 500;
      lfo.connect(lg).connect(f.frequency); lfo.start(); nodes.push(lfo);
      s.connect(f).connect(g); s.start(); nodes.push(s);
    } else if (kind === 'terminal') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 15600;
      const og = ctx.createGain(); og.gain.value = 0.15;
      o.connect(og).connect(g); o.start(); nodes.push(o);
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 2;
      s.connect(f).connect(g); s.start(); nodes.push(s);
    }
    return { g, p, nodes, target: 0 };
  }

  updateEmitters(lx, ly) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const e of this.emitters.values()) {
      const d = e.def;
      if (!d) continue;
      const dx = d.x - lx, dy = d.y - ly;
      const dist = Math.hypot(dx, dy);
      const range = d.range || 120;
      const base = { buzz: 0.06, fan: 0.07, water: 0.05, null: 0.35, terminal: 0.03 }[d.kind] ?? 0.05;
      const vol = dist > range ? 0.0001 : base * Math.pow(1 - dist / range, 1.6) * (d.mult ?? 1);
      e.g.gain.setTargetAtTime(Math.max(0.0001, vol), t, 0.15);
      e.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, dx / 140)), t, 0.15);
    }
  }

  stopAll() {
    this.stopTrack();
    this.ambience([]);
    this.setEmitters([]);
  }
}

// ------------------------------------------------------------ music tracks
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const TRACKS = {
  menu: {
    bpm: 60,
    drone(a, tr) { a.drone(tr, 55, { type: 'sine', vol: 0.12, lfo: 0.07 }); a.drone(tr, 82.4, { type: 'triangle', vol: 0.04, filter: 400 }); },
    step(a, tr, s, when) {
      if (s % 6 === 0 && Math.random() < 0.7) a.n(tr, 69 + PENTA[Math.floor(Math.random() * 6)], 1.8, { type: 'triangle', vol: 0.05, when, release: 2.2 });
      if (Math.random() < 0.03) a.n(tr, 100 + Math.floor(Math.random() * 10), 0.04, { type: 'square', vol: 0.02, when });
    },
  },
  room: {
    bpm: 66,
    drone(a, tr) { a.drone(tr, 110, { type: 'triangle', vol: 0.05, filter: 500, lfo: 0.1 }); },
    step(a, tr, s, when) {
      const mel = [76, 0, 79, 0, 74, 0, 72, 0, 76, 0, 81, 79, 74, 0, 0, 0];
      const m = mel[s % 16];
      if (m) a.n(tr, m, 1.4, { type: 'sine', vol: 0.06, when, release: 1.6 });
      if (s % 8 === 0) a.n(tr, [57, 53, 55, 52][Math.floor(s / 8) % 4], 3, { type: 'triangle', vol: 0.05, when, release: 3.4 });
    },
  },
  town: {
    bpm: 84,
    step(a, tr, s, when) {
      const chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
      const ch = chords[Math.floor(s / 8) % 4];
      a.n(tr, ch[s % 3] + 12, 0.5, { type: 'triangle', vol: 0.05, when });
      if (s % 8 === 0) a.n(tr, ch[0] - 12, 1.6, { type: 'triangle', vol: 0.07, when });
      const mel = [79, 0, 76, 77, 79, 0, 84, 0, 81, 0, 79, 0, 77, 76, 74, 0, 76, 0, 77, 79, 81, 0, 79, 0, 77, 76, 74, 72, 74, 0, 0, 0];
      const m = mel[s % 32];
      if (m && s % 64 >= 32) a.n(tr, m, 0.4, { type: 'square', vol: 0.022, when });
    },
  },
  townlate: {
    bpm: 70,
    drone(a, tr) { a.drone(tr, 65.4, { type: 'sine', vol: 0.05, lfo: 0.05 }); },
    step(a, tr, s, when) {
      const chords = [[57, 60, 64], [53, 57, 60], [52, 55, 59], [52, 56, 59]];
      const ch = chords[Math.floor(s / 8) % 4];
      a.n(tr, ch[s % 3] + 12, 0.7, { type: 'triangle', vol: 0.045, when, detune: Math.sin(s * 0.3) * 18 });
      if (s % 8 === 0) a.n(tr, ch[0] - 12, 2, { type: 'triangle', vol: 0.06, when });
    },
  },
  forest: {
    bpm: 50,
    drone(a, tr) {
      a.drone(tr, 36.7, { type: 'sawtooth', vol: 0.09, filter: 160, lfo: 0.04 });
      a.drone(tr, 55.2, { type: 'sine', vol: 0.05, lfo: 0.13 });
    },
    step(a, tr, s, when) {
      if (Math.random() < 0.08) a.n(tr, [62, 63, 68, 69, 74][Math.floor(Math.random() * 5)], 3.5, { type: 'sine', vol: 0.035, when, release: 4 });
      if (s % 16 === 8 && Math.random() < 0.5) a.n(tr, 38, 2.5, { type: 'triangle', vol: 0.06, when });
    },
  },
  chase: {
    bpm: 152,
    drone(a, tr) { a.drone(tr, 41.2, { type: 'sawtooth', vol: 0.07, filter: 300 }); },
    step(a, tr, s, when) {
      a.n(tr, s % 2 ? 41 : 53, 0.12, { type: 'square', vol: 0.05, when });
      if (s % 4 === 0) a.noise(0.1, { vol: 0.12, freq: 120, when, bus: tr.out });
      if (s % 8 === 6) a.n(tr, 77 + (s % 16 === 6 ? 1 : 0), 0.3, { type: 'sawtooth', vol: 0.03, when });
    },
  },
  facility: {
    bpm: 72,
    drone(a, tr) { a.drone(tr, 49, { type: 'sawtooth', vol: 0.06, filter: 200, lfo: 0.2 }); },
    step(a, tr, s, when) {
      if (s % 4 === 0) a.noise(0.03, { vol: 0.04, freq: 5000, type: 'highpass', when, bus: tr.out });
      if (Math.random() < 0.05) for (let i = 0; i < 4; i++) a.n(tr, 96 + Math.floor(Math.random() * 12), 0.03, { type: 'square', vol: 0.012, when: when + i * 0.05 });
      if (s % 32 === 0) a.n(tr, 37, 6, { type: 'triangle', vol: 0.06, when });
    },
  },
  final: {
    bpm: 40,
    drone(a, tr) { a.drone(tr, 32.7, { type: 'sine', vol: 0.1, lfo: 0.03 }); },
    step(a, tr, s, when) {
      if (s % 8 === 0 && Math.random() < 0.6) a.n(tr, [69, 72, 76, 74][Math.floor(s / 8) % 4], 4, { type: 'sine', vol: 0.04, when, release: 5 });
    },
  },
  endA: {
    bpm: 76,
    step(a, tr, s, when) {
      const chords = [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]];
      const ch = chords[Math.floor(s / 8) % 4];
      a.n(tr, ch[s % 4] + 12, 0.9, { type: 'triangle', vol: 0.05, when });
      if (s % 8 === 0) a.n(tr, ch[0] - 12, 2.5, { type: 'sine', vol: 0.08, when });
    },
  },
  endB: {
    bpm: 30,
    drone(a, tr) { a.drone(tr, 27.5, { type: 'sine', vol: 0.1 }); },
  },
  endC: {
    bpm: 58,
    drone(a, tr) { a.drone(tr, 65.4, { type: 'sine', vol: 0.04 }); },
    step(a, tr, s, when) {
      const mel = [72, 0, 76, 0, 79, 0, 77, 76, 74, 0, 0, 0, 71, 0, 74, 0, 77, 0, 76, 74, 72, 0, 0, 0];
      const m = mel[s % 24];
      if (m) a.n(tr, m, 1.6, { type: 'triangle', vol: 0.06, when, release: 2 });
      if (s % 12 === 0) a.n(tr, [48, 43, 45, 41][Math.floor(s / 12) % 4], 4, { type: 'sine', vol: 0.07, when });
    },
  },
};

export const audio = new Audio404();
