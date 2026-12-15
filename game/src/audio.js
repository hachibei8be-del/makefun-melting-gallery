// Synthesized WebAudio sounds. No assets. Created lazily on first user gesture.
let ctx = null, muted = false;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, t0, dur, type = 'sine', vol = 0.16, slideTo = null) {
  const a = ac(); if (!a || muted) return;
  const o = a.createOscillator(), g = a.createGain();
  const t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  click() { tone(660, 0, 0.08, 'triangle', 0.08); },
  found(n = 0) { const base = 523 * Math.pow(1.059, Math.min(n, 12)); tone(base, 0, 0.28, 'sine', 0.18); tone(base * 1.5, 0.07, 0.34, 'sine', 0.14); },
  mistake() { tone(160, 0, 0.22, 'sawtooth', 0.07, 90); },
  breed() { tone(300, 0, 0.5, 'sine', 0.14, 900); tone(450, 0.12, 0.5, 'triangle', 0.1, 1200); },
  hint() { tone(880, 0, 0.3, 'sine', 0.1, 1320); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.16)); },
  drip() { tone(900, 0, 0.18, 'sine', 0.06, 300); },
};
