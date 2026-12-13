// audio-synth.js — every sound Lantern Tide makes, synthesized with WebAudio.
// No audio files: a cast whoosh, a plip, a bite alarm, reel clicks, a splash
// of triumph. The context is created on the first user gesture, as browsers ask.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.25, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume = 0.2, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(t0);
}

export function playCastWhoosh() { noiseBurst(0.35, 900, 0.16); }
export function playBobberPlip() { tone(620, 240, 0.16, 'sine', 0.22); noiseBurst(0.12, 1800, 0.08); }
export function playNibbleTick() { tone(980, 760, 0.07, 'triangle', 0.12); }
export function playBiteAlarm() {
  tone(880, 880, 0.12, 'square', 0.14);
  tone(1174, 1174, 0.16, 'square', 0.14, 0.13);
  noiseBurst(0.3, 1400, 0.18);
}
export function playHookSet() { tone(300, 720, 0.18, 'triangle', 0.3); }
export function playReelClick() { noiseBurst(0.03, 2600, 0.05); }
export function playLineSnap() { tone(1400, 120, 0.3, 'sawtooth', 0.2); noiseBurst(0.2, 700, 0.2); }
export function playCatchFanfare() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.24, i * 0.11));
  noiseBurst(0.5, 1200, 0.14, 0.05);
}
export function playCoinChime() { tone(1568, 1568, 0.12, 'sine', 0.18); tone(2093, 2093, 0.2, 'sine', 0.16, 0.09); }
export function playBuyThunk() { tone(220, 140, 0.15, 'triangle', 0.28); playCoinChime(); }
export function playDenyBuzz() { tone(160, 130, 0.22, 'square', 0.12); }
