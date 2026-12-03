// audio.js — small original WebAudio synth: countdown beeps, a GO tone, a
// finish jingle, UI clicks. No samples, no network. Engine hum is deferred
// (Denny's clarification: audio is low priority and may be minimal).

let ctx = null;
let muted = false;

export function audioInit() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, delay, dur, type = "square", gain = 0.05) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
export const sfx = {
  click() { tone(660, 0, 0.06, "square", 0.04); },
  count() { tone(440, 0, 0.14, "square", 0.06); },
  go() { tone(880, 0, 0.3, "square", 0.07); },
  lap() { tone(740, 0, 0.09, "triangle", 0.05); tone(988, 0.09, 0.12, "triangle", 0.05); },
  finish() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.22, "triangle", 0.06)); },
};
