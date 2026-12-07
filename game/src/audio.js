// audio.js — every sound in DARKCHART is synthesized live with WebAudio:
// the warp's rising sweep, the scanner's answering ping, the soft chime of a
// discovery landing, the storm's growl. No audio files exist anywhere.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, gainPeak, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  click() {
    tone(660, 520, 0.07, 'triangle', 0.25);
  },
  warp() {
    tone(140, 880, 0.7, 'sawtooth', 0.12);
    tone(70, 440, 0.7, 'triangle', 0.2, 0.05);
    noiseBurst(0.6, 0.05, 0.05);
  },
  scan() {
    tone(1180, 1180, 0.09, 'sine', 0.3);
    tone(1180, 1180, 0.09, 'sine', 0.22, 0.16);
    tone(1560, 1560, 0.14, 'sine', 0.26, 0.34);
  },
  discovery() {
    tone(523, 523, 0.16, 'sine', 0.3);
    tone(659, 659, 0.16, 'sine', 0.3, 0.13);
    tone(784, 784, 0.3, 'sine', 0.32, 0.26);
    tone(1046, 1046, 0.42, 'sine', 0.2, 0.4);
  },
  scoop() {
    noiseBurst(0.5, 0.12);
    tone(220, 330, 0.4, 'triangle', 0.15, 0.05);
  },
  storm() {
    noiseBurst(0.8, 0.3);
    tone(90, 55, 0.8, 'sawtooth', 0.2);
  },
  medal() {
    tone(784, 784, 0.12, 'square', 0.12);
    tone(988, 988, 0.22, 'square', 0.12, 0.11);
  },
  gate() {
    tone(196, 196, 0.5, 'sine', 0.3);
    tone(294, 294, 0.5, 'sine', 0.3, 0.3);
    tone(392, 392, 0.7, 'sine', 0.3, 0.6);
    tone(587, 587, 1.1, 'sine', 0.28, 0.9);
  },
  denied() {
    tone(220, 160, 0.18, 'square', 0.14);
  },
};
