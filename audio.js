/* audio.js - dark-fantasy SFX, separated volume persistence, instant global auto-unlock, and BPM-locked parry synchronization. */

const AUDIO_STORAGE_KEY = 'eighth_ember_audio_v1';

let muted = false;
let masterVolume = 0.90;
let musicVolume = 0.72;
let sfxVolume = 0.90;

let ac = null;
let masterGain = null;
let mus = null;
let sfxIn = null;
let sfxRv = null;
let nbuf = null;
let musWant = 0;
let musTimer = null;
let unlockBound = false;
let audioUnlocked = false;
let lastSyncedMuted = muted;

function clamp01(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
}

function loadAudioSettings() {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') {
      if (typeof data.muted === 'boolean') muted = data.muted;
      if (data.masterVolume !== undefined) masterVolume = clamp01(data.masterVolume);
      if (data.musicVolume !== undefined) musicVolume = clamp01(data.musicVolume);
      if (data.sfxVolume !== undefined) sfxVolume = clamp01(data.sfxVolume);
    }
  } catch (e) {}
  lastSyncedMuted = muted;
}

function saveAudioSettings() {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify({
      muted: !!muted,
      masterVolume: clamp01(masterVolume),
      musicVolume: clamp01(musicVolume),
      sfxVolume: clamp01(sfxVolume)
    }));
  } catch (e) {}
}

loadAudioSettings();

function applyAudioGains(immediate) {
  if (!ac) return;
  const now = ac.currentTime;
  const mVal = muted ? 0 : clamp01(masterVolume);
  const sfxVal = clamp01(sfxVolume);
  const musVal = clamp01(musicVolume) * 0.56;

  if (masterGain) {
    masterGain.gain.cancelScheduledValues(now);
    if (immediate) masterGain.gain.setValueAtTime(mVal, now);
    else masterGain.gain.setTargetAtTime(mVal, now, 0.02);
  }
  if (sfxIn) {
    sfxIn.gain.cancelScheduledValues(now);
    if (immediate) sfxIn.gain.setValueAtTime(sfxVal, now);
    else sfxIn.gain.setTargetAtTime(sfxVal, now, 0.02);
  }
  if (mus && mus.m) {
    mus.m.gain.cancelScheduledValues(now);
    if (immediate) mus.m.gain.setValueAtTime(musVal, now);
    else mus.m.gain.setTargetAtTime(musVal, now, 0.03);
  }
}

function syncAudioState() {
  if (muted !== lastSyncedMuted) {
    lastSyncedMuted = muted;
    saveAudioSettings();
    applyAudioGains(false);
  }
}

function setMasterVolume(v) {
  masterVolume = clamp01(v);
  saveAudioSettings();
  applyAudioGains(false);
  return masterVolume;
}

function setMusicVolume(v) {
  musicVolume = clamp01(v);
  saveAudioSettings();
  applyAudioGains(false);
  return musicVolume;
}

function setSfxVolume(v) {
  sfxVolume = clamp01(v);
  saveAudioSettings();
  applyAudioGains(false);
  return sfxVolume;
}

function setMuted(flag) {
  muted = !!flag;
  lastSyncedMuted = muted;
  saveAudioSettings();
  applyAudioGains(false);
  return muted;
}

function toggleMute() {
  return setMuted(!muted);
}

function getAudioSettings() {
  syncAudioState();
  return {
    muted: !!muted,
    masterVolume,
    musicVolume,
    sfxVolume,
    unlocked: audioUnlocked && !!ac && ac.state === 'running'
  };
}

function getAudioContext() {
  return ac;
}

// ---------- Core Context & Global Auto-Unlock ----------
function audio() {
  if (!ac) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      ac = new Ctx();
    } catch (e) {
      return null;
    }
    masterGain = ac.createGain();
    masterGain.gain.value = muted ? 0 : clamp01(masterVolume);
    masterGain.connect(ac.destination);
    sfxInit();
    musInit();
    applyAudioGains(true);
  }

  if (ac && ac.state === 'suspended') {
    const res = ac.resume();
    if (res && typeof res.then === 'function') {
      res.then(() => {
        audioUnlocked = true;
        applyAudioGains(true);
        if (mus && mus.next < ac.currentTime) mus.next = ac.currentTime + 0.02;
        musTick();
        if (typeof onAudioUnlocked === 'function') onAudioUnlocked();
        if (unlockBound) removeAutoUnlockListeners();
      }).catch(() => {});
    }
  } else if (ac && ac.state === 'running') {
    audioUnlocked = true;
    applyAudioGains(false);
    musTick();
    if (unlockBound) removeAutoUnlockListeners();
  }
  return ac;
}

function autoUnlockHandler() {
  const ctx = audio();
  if (ctx && ctx.state === 'running') {
    audioUnlocked = true;
    if (typeof onAudioUnlocked === 'function') onAudioUnlocked();
    removeAutoUnlockListeners();
  }
}

function removeAutoUnlockListeners() {
  if (!unlockBound) return;
  unlockBound = false;
  window.removeEventListener('pointerdown', autoUnlockHandler, true);
  window.removeEventListener('keydown', autoUnlockHandler, true);
}

function registerAutoUnlock() {
  if (unlockBound) return;
  unlockBound = true;
  window.addEventListener('pointerdown', autoUnlockHandler, { capture: true, passive: true });
  window.addEventListener('keydown', autoUnlockHandler, { capture: true, passive: true });
}
registerAutoUnlock();

// ---------- SFX Bus & Synthesis ----------
function sfxInit() {
  if (!ac || sfxIn) return;
  sfxIn = ac.createGain();
  sfxIn.gain.value = clamp01(sfxVolume);
  sfxIn.connect(masterGain || ac.destination);

  const len = (ac.sampleRate * 1.9) | 0;
  const b = ac.createBuffer(2, len, ac.sampleRate);
  const w = ac.createGain();
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.9);
  }
  sfxRv = ac.createConvolver();
  sfxRv.buffer = b;
  w.gain.value = 0.72;
  sfxRv.connect(w);
  w.connect(sfxIn);

  const n = (ac.sampleRate * 2) | 0;
  nbuf = ac.createBuffer(1, n, ac.sampleRate);
  const nd = nbuf.getChannelData(0);
  for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;
}

function out(g, rev) {
  g.connect(sfxIn);
  if (rev && sfxRv) {
    const s = ac.createGain();
    s.gain.value = rev;
    g.connect(s);
    s.connect(sfxRv);
  }
}

function tnAt(f, absTime, d, type, v, f2, rev, lp) {
  syncAudioState();
  if (muted || !ac || !sfxIn) return;
  try {
    const t = Math.max(ac.currentTime, absTime);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t + d);
    if (lp) {
      const fl = ac.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = lp;
      o.connect(fl);
      fl.connect(g);
    } else {
      o.connect(g);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v || 0.1, t + Math.min(0.008, d * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out(g, rev);
    o.start(t);
    o.stop(t + d + 0.03);
  } catch (e) {}
}

function tn(f, d, type, v, f2, delay, rev, lp) {
  if (!ac) return;
  tnAt(f, ac.currentTime + (delay || 0), d, type, v, f2, rev, lp);
}
const beep = tn;

function nzAt(absTime, d, type, f1, f2, q, v, rev, att) {
  syncAudioState();
  if (muted || !ac || !sfxIn || !nbuf) return;
  try {
    const t = Math.max(ac.currentTime, absTime);
    const s = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    s.buffer = nbuf;
    f.type = type;
    f.Q.value = q || 1;
    f.frequency.setValueAtTime(f1, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(att || 0.008, d * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f);
    f.connect(g);
    out(g, rev);
    s.start(t, Math.random() * Math.max(0, 1.9 - d), d + 0.05);
  } catch (e) {}
}

function nz(d, type, f1, f2, q, v, delay, rev, att) {
  if (!ac) return;
  nzAt(ac.currentTime + (delay || 0), d, type, f1, f2, q, v, rev, att);
}

function vib(p) {
  try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {}
}

// ---------- Sound Effects ----------
const SFX = {
  // Deep opening chord (EE - Eighth Ember)
  openingChord: () => {
    tn(36.71, 2.8, 'sine',     0.38, 36.2, 0.00, 0.70);
    tn(55.00, 2.6, 'triangle', 0.16, 54.6, 0.02, 0.80, 320);
    tn(73.42, 2.7, 'sawtooth', 0.09, 73.1, 0.03, 0.85, 480);
    tn(87.31, 2.5, 'sawtooth', 0.06, 87.0, 0.06, 0.90, 620);
    tn(110.0, 2.4, 'triangle', 0.07, 109.6, 0.08, 0.90, 900);
    tn(164.8, 2.2, 'sine',     0.04, 164.2, 0.12, 0.95);
    nz(1.4, 'lowpass', 240, 70, 0.9, 0.22, 0.0, 0.65, 0.18);
  },

  place: () => {
    tn(190, 0.09, 'triangle', 0.12, 110);
    nz(0.06, 'lowpass', 900, 300, 1, 0.12);
  },
  rot: () => tn(420, 0.06, 'square', 0.05, 620),

  phys: () => {
    nz(0.24, 'bandpass', 3400, 700, 1.4, 0.50);
    nz(0.12, 'highpass', 5200, 2400, 0.7, 0.16, 0.02);
    tn(1850, 0.35, 'triangle', 0.05, 1840, 0.03, 0.25);
    tn(2570, 0.30, 'triangle', 0.03, 2560, 0.03, 0.25);
    tn(110,  0.30, 'sine',     0.45, 38,   0.02);
  },
  fire: () => {
    nz(0.6, 'bandpass', 350, 1400, 3.5, 0.50, 0, 0.12, 0.12);
    nz(0.5, 'lowpass',  600, 180,  0.8, 0.30);
    tn(72, 0.55, 'sawtooth', 0.14, 42, 0, 0, 280);
    for (let i = 0; i < 8; i++) {
      nz(0.02 + Math.random() * 0.03, 'highpass', 2200 + Math.random() * 3000, null, 0.7, 0.12 + Math.random() * 0.16, 0.04 + Math.random() * 0.5);
    }
  },
  water: () => {
    nz(0.8, 'lowpass',  260, 1300, 5,  0.30, 0,    0.30, 0.3);
    nz(0.7, 'bandpass', 1000, 500, 14, 0.12, 0.08, 0.35, 0.1);
    tn(1760, 0.9, 'sine', 0.07, null, 0.12, 0.5);
    tn(2790, 0.8, 'sine', 0.05, null, 0.20, 0.5);
    tn(3951, 0.6, 'sine', 0.03, null, 0.30, 0.5);
    tn(130,  0.5, 'sine', 0.22, 70);
  },
  CHIAROSCURO: () => [392, 523, 659, 784].forEach((f, i) => tn(f, 0.5, 'triangle', 0.09, f * 1.01, i * 0.07, 0.4)),
  pure: () => {
    tn(880,  0.9, 'sine', 0.10, null, 0.00, 0.6);
    tn(1318, 1.0, 'sine', 0.07, null, 0.08, 0.6);
    tn(1760, 1.1, 'sine', 0.05, null, 0.16, 0.6);
  },
  warn: () => {
    tn(95, 0.55, 'sawtooth', 0.08, 55, 0, 0.2, 420);
    nz(0.45, 'lowpass', 320, 120, 1, 0.12, 0, 0.2, 0.15);
  },
  parryCue: (accent, kind) => {
    const a = accent ? 1.15 : 1.0;
    if (kind === 'fast') {
      tn(1396.9, 0.09, 'triangle', 0.10 * a, 1318.5, 0.00, 0.25);
      tn(2637.0, 0.10, 'sine',     0.07 * a, 2349.3, 0.01, 0.30);
      nz(0.03, 'bandpass', 3600, 1800, 3.6, 0.19 * a, 0.00, 0.15);
    } else if (kind === 'slow') {
      tn(587.33, 0.18, 'triangle', 0.10 * a, 523.25, 0.00, 0.42);
      tn(1174.7, 0.20, 'sine',     0.06 * a, 1046.5, 0.02, 0.45);
      nz(0.05, 'bandpass', 1800, 900, 2.4, 0.14 * a, 0.00, 0.20);
    } else if (kind === 'feint') {
      tn(880.0,  0.08, 'sine',     0.08 * a, 1318.5, 0.00, 0.35);
      tn(1760.0, 0.14, 'triangle', 0.05 * a, 1174.7, 0.06, 0.45);
      nz(0.04, 'highpass', 3200, 1600, 3.0, 0.12 * a, 0.02, 0.22);
    } else {
      tn(1046.5, 0.12, 'triangle', 0.09 * a, 987.8, 0.00, 0.30);
      tn(2093.0, 0.16, 'sine',     0.06 * a, 1975.5, 0.01, 0.40);
      nz(0.04, 'bandpass', 2800, 1400, 3.2, 0.16 * a, 0.00, 0.15);
    }
  },

  // Sharp high-pitched metallic ping 0.22s before actual parry impact (Clair Obscur blade-flash cue)
  bladePing: (accent, kind) => {
    const a = accent ? 1.18 : 1.0;
    const base = kind === 'feint' ? 2489.0 : (kind === 'fast' ? 2793.8 : 2217.5);
    tn(base, 0.14, 'sine', 0.14 * a, base * 0.992, 0.00, 0.35);
    tn(base * 1.5, 0.12, 'triangle', 0.09 * a, base * 1.48, 0.00, 0.30);
    tn(base * 2.1, 0.09, 'sine', 0.06 * a, null, 0.01, 0.28);
    nz(0.028, 'highpass', 4200, 2600, 2.2, 0.20 * a, 0.00, 0.18);
  },

  // Heavy metallic Perfect Parry
  parry: () => {
    nz(0.08, 'highpass', 2600, 1200, 0.9, 0.44, 0.00, 0.35);
    nz(0.18, 'bandpass', 1400, 420,  1.8, 0.38, 0.00, 0.45);
    tn(145,  0.28, 'sine',     0.44, 52,   0.00, 0.25);
    tn(460,  0.42, 'sawtooth', 0.12, 410,  0.00, 0.70, 1800);
    tn(1740, 1.15, 'triangle', 0.14, 1720, 0.00, 0.95);
    tn(2765, 1.00, 'sine',     0.12, 2740, 0.00, 0.95);
    tn(4180, 0.65, 'sine',     0.07, null, 0.01, 0.90);
    tn(1180, 0.55, 'square',   0.05, 1110, 0.00, 0.65, 2800);
  },

  // Devastating heavy steel Full Counter-Attack
  counterHeavy: () => {
    nz(0.14, 'highpass', 2200, 850, 0.85, 0.56, 0.00, 0.55);
    nz(0.28, 'bandpass', 1100, 260, 1.4, 0.48, 0.02, 0.65);
    tn(98,   0.46, 'sine',     0.58, 34,   0.00, 0.35);
    tn(220,  0.40, 'sawtooth', 0.20, 110,  0.00, 0.55, 950);
    tn(1396, 1.30, 'triangle', 0.16, 1380, 0.00, 0.95);
    tn(2093, 1.15, 'sine',     0.14, 2075, 0.01, 0.95);
    tn(3136, 0.85, 'sine',     0.09, null, 0.02, 0.90);
  },

  // Metallic shield-brace Partial Block (distinct dull iron thud vs ringing Parry)
  block: () => {
    nz(0.11, 'bandpass', 1100, 380, 1.6, 0.36, 0.00, 0.32);
    tn(185,  0.22, 'triangle', 0.32, 74,   0.00, 0.25);
    tn(680,  0.28, 'triangle', 0.10, 620,  0.00, 0.42);
    tn(1020, 0.22, 'sine',     0.07, 940,  0.01, 0.38);
  },

  // Premature parry whiff / cooldown click
  whiff: () => {
    nz(0.08, 'bandpass', 900, 350, 2, 0.18);
    tn(190, 0.10, 'triangle', 0.12, 95);
  },

  hit: () => {
    nz(0.4, 'lowpass', 900, 150, 0.8, 0.55);
    tn(120, 0.5, 'sine',     0.50, 32);
    tn(90,  0.4, 'sawtooth', 0.12, 30, 0, 0, 300);
  },

  // Crystalline sound for gaining +1 WARD
  wardGain: () => {
    tn(784.0,  0.45, 'sine',     0.09, 786.0,  0.00, 0.65);
    tn(1174.7, 0.55, 'sine',     0.08, 1178.0, 0.05, 0.75);
    tn(1568.0, 0.75, 'triangle', 0.06, null,   0.10, 0.85, 3400);
    tn(2349.3, 0.85, 'sine',     0.04, null,   0.14, 0.90);
    nz(0.18, 'highpass', 3800, 5600, 1.2, 0.08, 0.04, 0.55, 0.02);
  },

  // Shattering shield sound when Ward absorbs damage
  wardShatter: () => {
    nz(0.26, 'highpass', 2400, 900,  0.9, 0.44, 0.00, 0.70);
    nz(0.18, 'bandpass', 4800, 1800, 2.2, 0.30, 0.02, 0.80);
    tn(210,  0.26, 'sine',     0.32, 65,   0.00, 0.30);
    tn(1980, 0.35, 'triangle', 0.09, 1320, 0.00, 0.85);
    const shards = [3120, 2480, 3790, 1860, 2910];
    for (let i = 0; i < shards.length; i++) {
      tn(shards[i], 0.18 + i * 0.03, 'sine', 0.055, shards[i] * 0.88, 0.03 + i * 0.038, 0.85);
    }
  },

  // Boss mechanic & spell SFX
  chains: () => {
    nz(0.22, 'bandpass', 2200, 800, 2.5, 0.32, 0, 0.45);
    tn(120, 0.35, 'sawtooth', 0.16, 68, 0.02, 0.3, 420);
    tn(940, 0.25, 'square', 0.04, 620, 0.06, 0.5, 1800);
  },
  gloomSpawn: () => {
    nz(0.20, 'lowpass', 720, 180, 1.1, 0.30, 0, 0.35);
    tn(105, 0.28, 'sine', 0.28, 44, 0, 0.25);
  },
  paint: () => {
    nz(0.28, 'bandpass', 1400, 420, 3.0, 0.22, 0, 0.4, 0.04);
    tn(520, 0.3, 'sine', 0.09, 780, 0.02, 0.45);
  },
  garbage: () => {
    nz(0.35, 'lowpass', 600, 120, 1.2, 0.45, 0, 0.35);
    tn(85, 0.42, 'sine', 0.42, 34, 0, 0.25);
  },
  spell: () => {
    [440, 554.37, 659.25, 880].forEach((f, i) => tn(f, 0.45, 'triangle', 0.08, f * 1.02, i * 0.05, 0.65));
  },
  altar: () => {
    tn(140, 0.4, 'sawtooth', 0.14, 70, 0, 0.4, 520);
    nz(0.2, 'bandpass', 1600, 400, 2, 0.24, 0.02, 0.4);
  },

  flask: () => {
    nz(0.45, 'lowpass', 700, 300, 0.8, 0.20);
    tn(330, 0.5, 'sine',     0.10, 495, 0.00, 0.3);
    tn(495, 0.6, 'sine',     0.08, 660, 0.08, 0.3);
    tn(660, 0.8, 'triangle', 0.05, 990, 0.16, 0.4);
    for (let i = 0; i < 4; i++) {
      nz(0.025, 'highpass', 2500 + Math.random() * 2500, null, 0.7, 0.10, 0.05 + Math.random() * 0.3);
    }
  },
  buy: () => {
    tn(660, 0.12, 'triangle', 0.10);
    tn(990, 0.20, 'triangle', 0.10, 990, 0.08);
  },
  felled: () => {
    [262, 330, 392, 523, 659].forEach((f, i) => tn(f, 0.5, 'triangle', 0.11, f, i * 0.1, 0.3));
    tn(70, 0.9, 'sine', 0.4, 32);
  },
  victory: () => {
    [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => tn(f, 1.1, 'triangle', 0.11, f, i * 0.11, 0.75));
    tn(73.42, 1.8, 'sine', 0.38, 36.7, 0, 0.6);
  },
  dead: () => {
    tn(280, 1.2, 'sawtooth', 0.16, 32);
    nz(0.9, 'lowpass', 500, 80, 0.8, 0.4, 0, 0.3);
  },
  soulAbsorb: (pitchBoost) => {
    const p = 1 + (pitchBoost || 0) * 0.08;
    tn(587.33 * p, 0.22, 'sine', 0.065, 880 * p, 0.00, 0.55);
    tn(1174.7 * p, 0.28, 'triangle', 0.04, 1568 * p, 0.02, 0.65);
    tn(110, 0.18, 'sine', 0.11, 78, 0.00, 0.25);
    nz(0.10, 'bandpass', 2400 * p, 4200 * p, 2.6, 0.06, 0.00, 0.45);
  }
};

SFX.ee = SFX.openingChord;
SFX.intro = SFX.openingChord;
SFX.wardUp = SFX.wardGain;
SFX.ward = SFX.wardShatter;
const SFXT = [SFX.CHIAROSCURO, SFX.phys, SFX.fire, SFX.water];

// ---------- Procedural Music (4 Zone Themes) + Rhythmic Clock ----------
const mf = n => 440 * Math.pow(2, (n - 69) / 12);

const ZM = [
  { ch: [[50,53,57,62],[46,50,53,58],[43,50,55,58],[45,49,52,57]], root: [38,34,31,33], sc: [[62,65,69,74,76],[58,62,65,70,72],[55,58,62,67,70],[57,61,64,69,73]],
    dt: 0.4545, pad: 'sawtooth', pv: 0.03, plp: 650, att: 2.4, bass: 'triangle', bv: 0.17, mel: 0.70, melF: 0.45, mt: 'triangle', bell: 0.06, drum: 1.0, drumIdle: 0.0 },
  { ch: [[54,57,61,66],[50,54,57,62],[57,61,64,69],[52,56,59,64]], root: [42,38,33,40], sc: [[66,69,73,76,78],[62,66,69,73,74],[69,73,76,78,71],[64,68,71,75,76]],
    dt: 0.5200, pad: 'triangle', pv: 0.05, plp: 1100, att: 3.0, bass: 'sine', bv: 0.16, mel: 0.85, melF: 0.60, mt: 'sine', bell: 0.07, bell2: 0.035, choir: 0.02, drum: 0.7, drumIdle: 0.0 },
  { ch: [[48,51,55,60],[44,48,51,56],[41,48,53,56],[43,47,50,55]], root: [36,32,29,31], sc: [[60,63,67,70,72],[60,63,68,72,75],[60,65,68,72,77],[62,67,71,74,77]],
    dt: 0.4000, pad: 'sawtooth', pv: 0.035, plp: 900, att: 1.6, bass: 'sawtooth', bv: 0.11, mel: 0.50, melF: 0.40, mt: 'triangle', bell: 0.05, clash: 1, pulse: 1, drum: 1.1, drumIdle: 0.45 },
  { ch: [[45,48,52,57],[41,45,48,53],[48,52,55,60],[43,47,50,55]], root: [33,29,36,31], sc: [[57,60,64,69,72],[57,60,65,69,72],[60,64,67,72,76],[59,62,67,71,74]],
    dt: 0.4000, pad: 'sawtooth', pv: 0.04, plp: 1100, att: 1.2, bass: 'triangle', bv: 0.20, mel: 0.00, melF: 0.00, mt: 'triangle', bell: 0.05, choir: 0.025, pulse: 1,
    lead: [4,-1,-1,3,-1,2,-1,-1,3,-1,4,-1,2,-1,1,-1], drum: 1.3, drumIdle: 0.6 }
];

function isFightState() {
  return typeof state !== 'undefined' && (state === 'play' || state === 'strike' || state === 'busy');
}

function isBossFight() {
  return isFightState() && typeof foe !== 'undefined' && !!foe && !!foe.boss;
}

function setZone(z) {
  musWant = ((z % ZM.length) + ZM.length) % ZM.length;
}

function musInit() {
  if (mus || !ac) return;
  const m = ac.createGain();
  const rv = ac.createConvolver();
  const wet = ac.createGain();
  const dry = ac.createGain();
  const len = (ac.sampleRate * 3) | 0;
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
  }
  rv.buffer = buf;
  wet.gain.value = 0.55;
  dry.gain.value = 0.60;
  m.gain.value = clamp01(musicVolume) * 0.56;
  rv.connect(wet);
  wet.connect(m);
  dry.connect(m);
  m.connect(masterGain || ac.destination);

  const bus = ZM.map((_, i) => {
    const g = ac.createGain();
    g.gain.value = i === musWant ? 1 : 0;
    g.connect(dry);
    g.connect(rv);
    return g;
  });

  const now = ac.currentTime;
  const z = ZM[musWant];
  mus = {
    m, rv, dry, bus,
    zone: musWant,
    step: 0,
    next: now + 0.04,
    lastStepTime: now + 0.04,
    lastStepIndex: 0,
    lastStepDur: z.dt
  };

  if (musTimer) clearInterval(musTimer);
  musTimer = setInterval(musTick, 50);
  musTick();
}

function mout(g) {
  g.connect(mus.bus[mus.zone]);
}

function musSwitch(t) {
  const o = mus.bus[mus.zone];
  const n = mus.bus[musWant];
  o.gain.cancelScheduledValues(t);
  o.gain.setValueAtTime(o.gain.value, t);
  o.gain.linearRampToValueAtTime(0, t + 3.2);
  n.gain.cancelScheduledValues(t);
  n.gain.setValueAtTime(n.gain.value, t);
  n.gain.linearRampToValueAtTime(1, t + 3.0);
  mus.zone = musWant;
  mus.step = ((mus.step >> 6) + 1) << 6;
}

function mnote(f, t, d, type, v, att, lp) {
  const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
  o.type = type;
  o.frequency.value = f;
  fl.type = 'lowpass';
  fl.frequency.value = lp;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(fl);
  fl.connect(g);
  mout(g);
  o.start(t);
  o.stop(t + d + 0.1);
}

function bell(t, f, v) {
  [1, 2.76, 5.4].forEach((r, i) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = f * r;
    g.gain.setValueAtTime(v / (i + 1), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5 / (i + 1));
    o.connect(g);
    mout(g);
    o.start(t);
    o.stop(t + 5);
  });
}

function drum(t, v, f) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.4);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(g);
  mout(g);
  o.start(t);
  o.stop(t + 0.55);
}

function musTick() {
  syncAudioState();
  if (!ac || !mus || ac.state !== 'running') return;
  applyAudioGains(false);

  if (mus.next < ac.currentTime - 0.1) mus.next = ac.currentTime + 0.02;

  while (mus.next < ac.currentTime + 0.35) {
    const t = mus.next;
    if (musWant !== mus.zone && (mus.step & 3) === 0) musSwitch(t);

    const z = ZM[mus.zone];
    const s = mus.step;
    const ch = (s >> 4) & 3;
    const k = s & 15;
    const fight = isFightState();
    const boss = isBossFight();
    const hard = fight && typeof foe !== 'undefined' && foe && (foe.boss || foe.hp < foe.max * 0.5);
    const stepDur = z.dt * (boss ? 0.88 : 1);
    const dur = stepDur * 16.5;
    const dv = z.drum;

    if (k === 0) {
      z.ch[ch].forEach((n, i) => mnote(mf(n) * (i % 2 ? 1.004 : 0.996), t, dur, z.pad, z.pv, z.att, z.plp));
      mnote(mf(z.root[ch]), t, dur, z.bass, z.bv, 0.6, 260);
      bell(t, mf(z.root[ch] + 24), z.bell);
      if (z.choir) z.ch[ch].forEach(n => mnote(mf(n + 12), t, dur, 'triangle', z.choir, z.att + 0.4, 1400));
    }
    if (k === 8) bell(t, mf(z.sc[ch][2] + 12), z.bell * 0.6);
    if (z.bell2 && (k === 4 || k === 12)) bell(t, mf(z.sc[ch][1] + 12), z.bell2);
    if (!z.lead && k % 4 === 0 && Math.random() < (fight ? z.melF : z.mel)) {
      const f = mf(z.sc[ch][(Math.random() * 5) | 0]);
      mnote(f, t, 3, z.mt, 0.05, 0.7, 1700);
      mnote(f * 1.006, t, 3, 'sine', 0.04, 0.9, 2200);
      if (z.clash && Math.random() < 0.2) mnote(f * 1.0595, t, 2, 'sine', 0.02, 0.4, 1500);
    }
    if (z.lead) {
      const dg = z.lead[(k + ch * 4) & 15];
      if (dg >= 0) {
        const f = mf(z.sc[ch][dg]);
        mnote(f, t, 0.9, 'sawtooth', fight ? 0.05 : 0.035, 0.03, 2200);
        mnote(f * 2, t, 0.9, 'triangle', 0.02, 0.03, 3000);
      }
    }
    if ((z.pulse || boss) && k % 2 === 0 && (fight || z.pulse > 1)) {
      mnote(mf(z.root[ch] + 12), t, 0.35, 'sawtooth', boss ? 0.07 : 0.04, 0.01, 300);
    }
    if (fight || z.drumIdle) {
      const m = fight ? 1 : z.drumIdle * 0.6;
      if (k % 8 === 0) drum(t, 0.45 * m * dv, 150);
      if (k % 8 === 4) drum(t, 0.25 * m * dv, 120);
      if (hard && (k % 8 === 2 || k % 8 === 6)) drum(t, 0.15 * dv, 100);
      if (hard && k === 15) drum(t, 0.30 * dv, 90);
      if (boss) {
        if (k % 4 === 2) drum(t, 0.20 * dv, 110);
        if (k === 14) drum(t, 0.25 * dv, 85);
      }
    }

    mus.lastStepTime = t;
    mus.lastStepIndex = s;
    mus.lastStepDur = stepDur;
    mus.step++;
    mus.next += stepDur;
  }
}

// ---------- Rhythmic Clock & Pre-Impact Cue API ----------
function getMusicClock() {
  const boss = isBossFight();
  const zIdx = mus ? mus.zone : musWant;
  const z = ZM[zIdx] || ZM[0];
  const stepSec = mus ? mus.lastStepDur : z.dt * (boss ? 0.88 : 1);
  const beatSec = stepSec;
  const halfBarSec = beatSec * 2;
  const barSec = beatSec * 4;
  const bpm = 60 / beatSec;

  if (!ac || !mus || ac.state !== 'running') {
    const now = ac ? ac.currentTime : performance.now() / 1000;
    return {
      running: false,
      ctxTime: now,
      bpm,
      stepSec,
      beatSec,
      halfBarSec,
      barSec,
      zone: zIdx,
      boss,
      nextBeatTime: now + beatSec,
      nextHalfBarTime: now + halfBarSec,
      nextBarTime: now + barSec,
      phaseBeat: 0,
      phaseHalfBar: 0,
      phaseBar: 0
    };
  }

  const now = ac.currentTime;
  const curStep = mus.lastStepIndex + (now - mus.lastStepTime) / stepSec;
  const nextBeatIdx = Math.ceil(curStep);
  const nextHalfBarIdx = Math.ceil(curStep / 2) * 2;
  const nextBarIdx = Math.ceil(curStep / 4) * 4;

  return {
    running: true,
    ctxTime: now,
    bpm,
    stepSec,
    beatSec,
    halfBarSec,
    barSec,
    zone: zIdx,
    boss,
    nextBeatTime: mus.lastStepTime + (nextBeatIdx - mus.lastStepIndex) * stepSec,
    nextHalfBarTime: mus.lastStepTime + (nextHalfBarIdx - mus.lastStepIndex) * stepSec,
    nextBarTime: mus.lastStepTime + (nextBarIdx - mus.lastStepIndex) * stepSec,
    phaseBeat: ((curStep % 1) + 1) % 1,
    phaseHalfBar: (((curStep / 2) % 1) + 1) % 1,
    phaseBar: (((curStep / 4) % 1) + 1) % 1
  };
}

function scheduleParryCue(impactTime, preOffsetSec, accent) {
  syncAudioState();
  if (muted || !ac || !sfxIn || ac.state !== 'running') return;
  const clk = getMusicClock();
  const offset = preOffsetSec != null ? preOffsetSec : clk.halfBarSec;
  const cueTime = Math.max(ac.currentTime, impactTime - offset);
  const a = accent ? 1.15 : 1.0;

  tnAt(1046.5, cueTime, 0.12, 'triangle', 0.09 * a, 987.8, 0.30);
  tnAt(2093.0, cueTime + 0.01, 0.16, 'sine', 0.06 * a, 1975.5, 0.40);
  nzAt(cueTime, 0.04, 'bandpass', 2800, 1400, 3.2, 0.16 * a, 0.15);

  const midTime = impactTime - offset * 0.5;
  if (midTime > ac.currentTime + 0.05) {
    tnAt(1318.5, midTime, 0.09, 'sine', 0.045 * a, 1244.5, 0.25);
  }
}

function getNextParryTiming(minLeadSec, autoScheduleCue, fastMode) {
  const clk = getMusicClock();
  const lead = minLeadSec != null ? minLeadSec : clk.halfBarSec;
  const travelSec = fastMode ? clk.beatSec : clk.halfBarSec;
  const grid = fastMode ? clk.beatSec : clk.halfBarSec;

  let impactTime = clk.nextHalfBarTime;
  while (impactTime - clk.ctxTime < lead) impactTime += grid;
  const cueTime = impactTime - clk.halfBarSec;

  if (autoScheduleCue) scheduleParryCue(impactTime, clk.halfBarSec, clk.boss);

  return {
    ctxTime: clk.ctxTime,
    cueTime,
    impactTime,
    delayToCue: Math.max(0, cueTime - clk.ctxTime),
    delayToImpact: Math.max(0, impactTime - clk.ctxTime),
    travelSec,
    beatSec: clk.beatSec,
    halfBarSec: clk.halfBarSec,
    bpm: clk.bpm
  };
}

const AudioCtrl = {
  unlock: audio,
  getContext: getAudioContext,
  getSettings: getAudioSettings,
  setMasterVolume,
  setMusicVolume,
  setSfxVolume,
  setMuted,
  toggleMute,
  getMusicClock,
  getNextParryTiming,
  scheduleParryCue,
  setZone,
  SFX
};
if (typeof window !== 'undefined') window.AudioCtrl = AudioCtrl;
