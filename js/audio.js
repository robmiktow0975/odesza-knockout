// Chiptune sound effects, an original soundtrack, and the ring announcer's voice.

const NOTE_INDEX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function noteFreq(n) {
  const m = /^([A-G]#?)(\d)$/.exec(n);
  if (!m) return 0;
  const midi = 12 * (parseInt(m[2], 10) + 1) + NOTE_INDEX[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Parse "E5 - . G5" style strings: '-' holds the previous note, '.' is a rest.
function parseLine(str) {
  const toks = str.replace(/\|/g, ' ').trim().split(/\s+/);
  const ev = [];
  toks.forEach((tk, i) => {
    if (tk === '-' || tk === '.') return;
    let len = 1;
    for (let j = i + 1; j < toks.length && toks[j] === '-'; j++) len++;
    ev.push({ step: i, note: tk, len });
  });
  return { ev, steps: toks.length };
}

// All music below is original: 80s training-montage style anthems written for
// this game (power chords, chugging bass, big gated snare). Lines:
//   lead/bass/chords: notes like E5, '-' holds, '.' rests, 'A2+E3' plays a chord.
//   drums: k kick, s snare, S big snare, h hi-hat, c crash, t tom.
// A shorter line repeats under a longer one.
const SONGS = {
  // "Rise of the Comet" - the title anthem, E minor.
  title: {
    bpm: 138, loop: true,
    lead: 'E5 - - B4 E5 - G5 - | G5 - F#5 - E5 - D5 - | D5 - - A4 D5 - F#5 - | F#5 - - - D#5 - B4 - | E5 - - B4 E5 - G5 - | A5 - G5 - E5 - C5 - | D5 - E5 - F#5 - A5 - | B5 - - - - - . . | E6 - - D6 C6 - B5 - | A5 - - G5 F#5 - D5 - | E5 - G5 - B5 - E6 - | D6 - B5 - G5 - . . | C6 - - B5 A5 - G5 - | F#5 - G5 - A5 - D6 - | D#6 - - - F#5 - B5 - | B5 - A5 - G5 - F#5 -',
    bass: 'E2 E2 E2 E2 E2 E2 E3 E2 | C2 C2 C2 C2 C2 C2 C3 C2 | D2 D2 D2 D2 D2 D2 D3 D2 | B1 B1 B1 B1 B1 B1 B2 B1 | E2 E2 E2 E2 E2 E2 E3 E2 | C2 C2 C2 C2 C2 C2 C3 C2 | D2 D2 D2 D2 D2 D2 D3 D2 | B1 B1 B1 B1 B2 B2 B1 B1 | C2 C2 C2 C2 C2 C2 C3 C2 | D2 D2 D2 D2 D2 D2 D3 D2 | E2 E2 E2 E2 E2 E2 E3 E2 | E2 E2 E2 E2 E2 E2 E3 E2 | C2 C2 C2 C2 C2 C2 C3 C2 | D2 D2 D2 D2 D2 D2 D3 D2 | B1 B1 B1 B1 B1 B1 B2 B1 | B1 B1 B1 B1 B2 B2 B2 B2',
    chords: 'E3+B3+E4 - - - - - E3+B3+E4 - | C3+G3+C4 - - - - - C3+G3+C4 - | D3+A3+D4 - - - - - D3+A3+D4 - | B2+F#3+B3 - - - - - B2+F#3+B3 - | E3+B3+E4 - - - - - E3+B3+E4 - | C3+G3+C4 - - - - - C3+G3+C4 - | D3+A3+D4 - - - - - D3+A3+D4 - | B2+F#3+B3 - - - B2+F#3+B3 - B2+F#3+B3 - | C3+G3+C4 - - - - - - - | D3+A3+D4 - - - - - - - | E3+B3+E4 - - - - - - - | E3+B3+E4 - - - E3+B3+E4 . E3+B3+E4 . | C3+G3+C4 - - - - - - - | D3+A3+D4 - - - - - - - | B2+F#3+B3 - - - - - - - | B2+F#3+B3 . B2+F#3+B3 . B2+F#3+B3 B2+F#3+B3 B2+F#3+B3 B2+F#3+B3',
    drums: 'c . h . S . h . | k . h k S . h . | k . h . S . h . | k . h k S . t t | k . h . S . h . | k . h k S . h . | k . h . S . h . | k k S . t t S S | c . h . S . h k | k . h . S . h . | k . h . S . h k | k . h . S . S . | c . h . S . h k | k . h . S . h . | k . h . S . h . | k S k S t t S S',
  },
  // "Eye on the Belt" - driving fight music, A minor.
  fight: {
    bpm: 150, loop: true,
    lead: 'A4 - . E5 . A5 G5 E5 | F5 - . C5 . F5 E5 C5 | D5 - . B4 . D5 G5 F5 | E5 - - - G#4 - B4 - | A4 - . E5 . A5 B5 C6 | A5 - . F5 . C6 A5 F5 | G5 - . D5 . B5 A5 G5 | G#5 - - - E5 - - - | C6 - A5 - F5 - A5 - | B5 - G5 - D5 - G5 - | C6 - B5 - A5 - E5 - | A5 - - - . . . . | C6 - A5 - C6 - D6 - | D6 - B5 - D6 - E6 - | E6 - - - D6 - B5 - | G#5 - - - B5 - D6 -',
    bass: 'A2 A2 A2 A2 A2 A2 A3 A2 | F2 F2 F2 F2 F2 F2 F3 F2 | G2 G2 G2 G2 G2 G2 G3 G2 | E2 E2 E2 E2 E2 E2 E3 E2 | A2 A2 A2 A2 A2 A2 A3 A2 | F2 F2 F2 F2 F2 F2 F3 F2 | G2 G2 G2 G2 G2 G2 G3 G2 | E2 E2 E2 E2 E3 E3 E2 E2 | F2 F2 F2 F2 F2 F2 F3 F2 | G2 G2 G2 G2 G2 G2 G3 G2 | A2 A2 A2 A2 A2 A2 A3 A2 | A2 A2 A2 A2 A2 A2 A3 A2 | F2 F2 F2 F2 F2 F2 F3 F2 | G2 G2 G2 G2 G2 G2 G3 G2 | E2 E2 E2 E2 E2 E2 E3 E2 | E2 E2 E2 E2 E3 E3 E3 E3',
    chords: 'A2+E3+A3 - . A2+E3+A3 . . A2+E3+A3 - | F2+C3+F3 - . F2+C3+F3 . . F2+C3+F3 - | G2+D3+G3 - . G2+D3+G3 . . G2+D3+G3 - | E3+B3+E4 - - - E3+B3+E4 - - - | A2+E3+A3 - . A2+E3+A3 . . A2+E3+A3 - | F2+C3+F3 - . F2+C3+F3 . . F2+C3+F3 - | G2+D3+G3 - . G2+D3+G3 . . G2+D3+G3 - | E3+B3+E4 - - - E3+B3+E4 . E3+B3+E4 . | F2+C3+F3 - - - F2+C3+F3 - - - | G2+D3+G3 - - - G2+D3+G3 - - - | A2+E3+A3 - - - A2+E3+A3 - - - | A2+E3+A3 . A2+E3+A3 . A2+E3+A3 . A2+E3+A3 . | F2+C3+F3 - - - F2+C3+F3 - - - | G2+D3+G3 - - - G2+D3+G3 - - - | E3+B3+E4 - - - E3+B3+E4 - - - | E3+B3+E4 . E3+B3+E4 . E3+B3+E4 E3+B3+E4 E3+B3+E4 E3+B3+E4',
    drums: 'c . h . S . h . | k . h k S . h . | k . h . S . h . | k . h k S . h h | k . h . S . h . | k . h k S . h . | k . h . S . h . | k k S . t t S . | c . h k S . h . | k . h k S . h . | k . h k S . h . | k . S . k . S . | c . h k S . h . | k . h k S . h . | k . h k S . h . | S S S S t t S S',
  },
  // "Back to the Gym" - menu groove, D minor.
  menu: {
    bpm: 116, loop: true,
    lead: 'D5 - - - F5 - A5 - | G5 - F5 - D5 - - - | E5 - - - G5 - C6 - | A5 - - - C#5 - E5 - | D5 - - - F5 - A5 - | D6 - C6 - A5 - F5 - | G5 - A5 - G5 - E5 - | C#5 - - - A4 - . .',
    bass: 'D3 . D3 D3 . D3 D2 . | A#2 . A#2 A#2 . A#2 A#1 . | C3 . C3 C3 . C3 C2 . | A2 . A2 A2 . A2 A1 . | D3 . D3 D3 . D3 D2 . | A#2 . A#2 A#2 . A#2 A#1 . | C3 . C3 C3 . C3 C2 . | A2 . A2 A2 A2 . A1 .',
    chords: 'D3+A3+D4 - - - - - - - | A#2+F3+A#3 - - - - - - - | C3+G3+C4 - - - - - - - | A2+E3+A3 - - - - - - - | D3+A3+D4 - - - - - - - | A#2+F3+A#3 - - - - - - - | C3+G3+C4 - - - - - - - | A2+E3+A3 - - - A2+E3+A3 - . .',
    drums: 'k . h . S . h . | k . h k S . h . | k . h . S . h . | k . h k S . h h',
  },
  // Victory fanfare (plays once).
  win: {
    bpm: 160, loop: false,
    lead: 'G4 C5 E5 G5 - E5 G5 - | A5 - A5 B5 C6 - - - | D6 - C6 - B5 - D6 - | C6 - - - - - - -',
    bass: 'C3 - - - C3 - - - | F2 - - - F3 - - - | G2 - - - G3 - - - | C3 - - - - - - -',
    chords: 'C3+G3+C4 - - - - - - - | F3+C4+F4 - - - - - - - | G3+D4+G4 - - - - - - - | C3+G3+C4 - - - - - - -',
    drums: 'c . S . k . S . | k . S . k k S . | k . S . k S S S | c . . . . . . .',
  },
  // Lost the fight (plays once).
  lose: {
    bpm: 96, loop: false,
    lead: 'E5 - D5 - C5 - B4 - | A4 - - - G#4 - - - | A4 - - - - - - .',
    bass: 'A2 - - - E2 - - - | F2 - - - E2 - - - | A2 - - - - - - .',
    drums: 'k . . . s . . . | k . . . s . . . | k . . . . . . .',
  },
  // "Champion of the Family" - the title belt anthem, C major.
  champion: {
    bpm: 126, loop: true,
    lead: 'E5 - G5 - C6 - - - | B5 - - - D6 - G5 - | A5 - - C6 E6 - - - | F5 - - - A5 - C6 - | E6 - D6 - C6 - G5 - | D6 - - - B5 - G5 - | A5 - C6 - F6 - E6 - | D6 - - - - - . . | C6 - - - B5 - A5 - | A5 - G5 - F5 - A5 - | G5 - - - E5 - G5 - | D6 - - - B5 - - - | C6 - A5 - C6 - F6 - | E6 - D6 - B5 - D6 - | C6 - - - G5 - E6 - | C6 - - - - - . .',
    bass: 'C2 C2 C3 C2 C2 C2 C3 C2 | G1 G1 G2 G1 G1 G1 G2 G1 | A1 A1 A2 A1 A1 A1 A2 A1 | F1 F1 F2 F1 F1 F1 F2 F1 | C2 C2 C3 C2 C2 C2 C3 C2 | G1 G1 G2 G1 G1 G1 G2 G1 | F1 F1 F2 F1 F1 F1 F2 F1 | G1 G1 G2 G1 G2 G2 G2 G2 | A1 A1 A2 A1 A1 A1 A2 A1 | F1 F1 F2 F1 F1 F1 F2 F1 | C2 C2 C3 C2 C2 C2 C3 C2 | G1 G1 G2 G1 G1 G1 G2 G1 | F1 F1 F2 F1 F1 F1 F2 F1 | G1 G1 G2 G1 G1 G1 G2 G1 | C2 C2 C3 C2 C2 C2 C3 C2 | C2 C2 C3 C2 C2 . . .',
    chords: 'C3+G3+C4 - - - - - - - | G2+D3+G3 - - - - - - - | A2+E3+A3 - - - - - - - | F2+C3+F3 - - - - - - - | C3+G3+C4 - - - - - - - | G2+D3+G3 - - - - - - - | F2+C3+F3 - - - - - - - | G2+D3+G3 - - - G2+D3+G3 G2+D3+G3 G2+D3+G3 G2+D3+G3 | A2+E3+A3 - - - - - - - | F2+C3+F3 - - - - - - - | C3+G3+C4 - - - - - - - | G2+D3+G3 - - - - - - - | F2+C3+F3 - - - - - - - | G2+D3+G3 - - - - - - - | C3+G3+C4 - - - - - - - | C3+G3+C4 - - - . . . .',
    drums: 'c . h . S . h . | k . h k S . h . | k . h . S . h . | k . h k S . h . | c . h . S . h . | k . h k S . h . | k . h . S . h . | k k S . t t S S',
  },
};
for (const s of Object.values(SONGS)) {
  s.parsed = { lead: parseLine(s.lead), bass: parseLine(s.bass), chords: s.chords ? parseLine(s.chords) : null };
  s.drumToks = s.drums.replace(/\|/g, ' ').trim().split(/\s+/);
  s.steps = Math.max(s.parsed.lead.steps, s.parsed.bass.steps, s.parsed.chords ? s.parsed.chords.steps : 0, s.drumToks.length);
}

export class Sound {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.song = null;
    this.voice = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = this.ctx = new AC();
        this.master = ctx.createGain(); this.master.gain.value = 0.7; this.master.connect(ctx.destination);
        this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 1; this.sfxBus.connect(this.master);
        this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.32; this.musicBus.connect(this.master);
        const len = ctx.sampleRate;
        this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.pulse25 = this.makePulse(0.25);
        this.pulse12 = this.makePulse(0.125);
        // iOS: play a silent buffer inside the tap to unlock audio.
        const sb = ctx.createBufferSource(); sb.buffer = ctx.createBuffer(1, 1, 22050); sb.connect(ctx.destination); sb.start(0);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      if ('speechSynthesis' in window && !this.voiceUnlocked) {
        this.voiceUnlocked = true;
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch (e) { console.warn('audio unlock failed', e); }
  }

  makePulse(duty) {
    const n = 32, real = new Float32Array(n), imag = new Float32Array(n);
    for (let i = 1; i < n; i++) real[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    return this.ctx.createPeriodicWave(real, imag);
  }

  get t() { return this.ctx ? this.ctx.currentTime : 0; }

  osc(type, f0, t0, dur, vol, bus, f1 = null, attack = 0.004) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'p25') o.setPeriodicWave(this.pulse25);
    else if (type === 'p12') o.setPeriodicWave(this.pulse12);
    else o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus || this.sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  noise(t0, dur, vol, bus, type = 'bandpass', f0 = 1000, f1 = null, q = 1) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t0); f.Q.value = q;
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(bus || this.sfxBus);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.03);
  }

  sfx(name) {
    if (!this.ctx || !this.settings.sfx) return;
    const t = this.t + 0.005;
    switch (name) {
      case 'swing': this.noise(t, 0.09, 0.25, null, 'bandpass', 2500, 900, 1.5); break;
      case 'hit':
        this.noise(t, 0.12, 0.9, null, 'lowpass', 1800, 300, 1);
        this.osc('square', 140, t, 0.12, 0.35, null, 50);
        break;
      case 'bighit':
        this.noise(t, 0.3, 1.0, null, 'lowpass', 2500, 200, 1);
        this.osc('square', 220, t, 0.25, 0.4, null, 40);
        this.osc('p25', 880, t + 0.02, 0.2, 0.15, null, 220);
        break;
      case 'blocked':
        this.osc('square', 1400, t, 0.05, 0.18, null, 900);
        this.noise(t, 0.05, 0.4, null, 'highpass', 3000);
        break;
      case 'hurt':
        this.noise(t, 0.2, 0.9, null, 'lowpass', 1200, 200, 1);
        this.osc('square', 300, t, 0.22, 0.3, null, 80);
        break;
      case 'whiff': this.noise(t, 0.22, 0.35, null, 'bandpass', 1800, 400, 2); break;
      case 'dodge': this.noise(t, 0.12, 0.2, null, 'bandpass', 900, 2400, 2); break;
      case 'tell1': this.osc('p25', 1250, t, 0.06, 0.16); break;
      case 'tell2': this.osc('p25', 880, t, 0.05, 0.16); this.osc('p25', 880, t + 0.08, 0.05, 0.16); break;
      case 'tell3': this.osc('p25', 500, t, 0.16, 0.16, null, 1500); break;
      case 'star':
        [1047, 1319, 1568, 2093].forEach((f, i) => this.osc('p25', f, t + i * 0.05, 0.12, 0.18));
        break;
      case 'starpunch':
        this.osc('p25', 300, t, 0.35, 0.25, null, 1800);
        this.noise(t + 0.15, 0.4, 1.0, null, 'lowpass', 3000, 200, 1);
        break;
      case 'bell': this.bell(t); break;
      case 'bell3': this.bell(t); this.bell(t + 0.28); this.bell(t + 0.56); break;
      case 'count': this.osc('square', 660, t, 0.12, 0.2); break;
      case 'down':
        this.noise(t, 0.6, 1.0, null, 'lowpass', 800, 80, 1);
        this.osc('triangle', 110, t, 0.5, 0.5, null, 40);
        break;
      case 'cheer':
        this.noise(t, 1.6, 0.35, null, 'bandpass', 1400, 900, 0.6);
        this.noise(t + 0.1, 1.4, 0.25, null, 'bandpass', 2600, 1600, 0.6);
        break;
      case 'flash': this.osc('sine', 3000, t, 0.08, 0.2, null, 6000); this.noise(t, 0.06, 0.4, null, 'highpass', 5000); break;
      case 'select': this.osc('p25', 988, t, 0.06, 0.2); this.osc('p25', 1319, t + 0.06, 0.1, 0.2); break;
      case 'move': this.osc('p25', 660, t, 0.05, 0.15); break;
      case 'robot': this.osc('square', 520, t, 0.07, 0.12); this.osc('square', 780, t + 0.08, 0.07, 0.12); break;
      case 'glitch': for (let i = 0; i < 6; i++) this.osc('square', 200 + Math.random() * 1200, t + i * 0.04, 0.035, 0.12); break;
      case 'zap': this.noise(t, 0.15, 0.6, null, 'highpass', 4000, 1500, 1); this.osc('sawtooth', 1800, t, 0.12, 0.08, null, 300); break;
      case 'ok': [784, 988, 1175].forEach((f, i) => this.osc('p25', f, t + i * 0.07, 0.1, 0.18)); break;
      case 'kiss': this.osc('sine', 1200, t, 0.1, 0.25, null, 2400); break;
      case 'arr': this.osc('sawtooth', 160, t, 0.25, 0.12, null, 110); break;
      case 'giggle': [1100, 1400, 1150, 1500].forEach((q, i) => this.osc('triangle', q, t + i * 0.07, 0.05, 0.16)); break;
      case 'sip': this.noise(t, 0.35, 0.25, null, 'bandpass', 700, 1400, 3); break;
      case 'puff': this.noise(t, 0.4, 0.22, null, 'lowpass', 900, 300, 1); break;
      case 'yawn': this.osc('triangle', 300, t, 0.5, 0.25, null, 150); break;
    }
  }

  bell(t) {
    [1318, 1975, 2637, 3520].forEach((f, i) => this.osc('sine', f, t, 1.3 - i * 0.2, 0.22 / (i + 1), null, null, 0.002));
  }

  drum(kind, t) {
    if (kind === 'k') this.osc('sine', 150, t, 0.12, 0.6, this.musicBus, 45);
    else if (kind === 's') this.noise(t, 0.1, 0.45, this.musicBus, 'bandpass', 1800, 1200, 0.8);
    else if (kind === 'h') this.noise(t, 0.03, 0.25, this.musicBus, 'highpass', 7000);
    else if (kind === 'S') { this.noise(t, 0.22, 0.55, this.musicBus, 'bandpass', 1500, 700, 0.7); this.osc('triangle', 200, t, 0.08, 0.3, this.musicBus, 120); }
    else if (kind === 'c') this.noise(t, 0.9, 0.3, this.musicBus, 'highpass', 5000, 3000, 0.5);
    else if (kind === 't') this.osc('sine', 220, t, 0.18, 0.5, this.musicBus, 90);
  }

  playMusic(name) {
    if (this.song && this.song.name === name) return;
    this.stopMusic();
    if (!this.ctx || !SONGS[name]) return;
    const s = SONGS[name];
    this.song = { name, s, step: 0, next: this.t + 0.06, stepDur: 60 / s.bpm / 2 };
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
  }
  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.song = null;
  }
  schedule() {
    const sg = this.song;
    if (!sg || !this.ctx) return;
    const s = sg.s;
    while (sg.next < this.t + 0.15) {
      const st = sg.step % s.steps;
      if (!s.loop && sg.step >= s.steps) { this.stopMusic(); return; }
      if (this.settings.music) {
        const play = (line, type, vol, gate) => {
          if (!line) return;
          const ls = st % line.steps;
          for (const e of line.ev) if (e.step === ls) for (const n of e.note.split('+')) this.osc(type, noteFreq(n), sg.next, e.len * sg.stepDur * gate, vol, this.musicBus, null, 0.01);
        };
        play(s.parsed.lead, 'p25', 0.16, 0.95);
        play(s.parsed.bass, 'triangle', 0.42, 0.9);
        play(s.parsed.chords, 'p12', 0.05, 0.92);
        const d = s.drumToks[st % s.drumToks.length];
        if (d && d !== '.') this.drum(d, sg.next);
      }
      sg.next += sg.stepDur;
      sg.step++;
    }
  }

  // Ring announcer (uses the device's built-in text-to-speech).
  say(text, opts = {}) {
    if (!this.settings.voice || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (!opts.queue) synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = opts.rate || 0.95;
      u.pitch = opts.pitch || 0.8;
      u.volume = 1;
      const voices = synth.getVoices();
      const v = voices.find(v => /en[-_]US/i.test(v.lang) && /Daniel|Alex|Fred|Google US|Aaron|Arthur/i.test(v.name))
        || voices.find(v => /^en/i.test(v.lang));
      if (v) u.voice = v;
      synth.speak(u);
    } catch (e) { /* speech is optional */ }
  }
  hush() { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { } }
}
