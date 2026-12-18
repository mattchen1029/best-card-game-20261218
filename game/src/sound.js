// Tiny synthesized sound: no audio files, just WebAudio oscillators.
// A soft card thock, a strike, a chime for healing, a low bell at the end.

let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration; never break the duel */ }
}

export const sfx = {
  play() { tone(220, 0.14, 'triangle', 0.14, 130); tone(660, 0.08, 'sine', 0.05, null, 0.03); },
  attack() { tone(180, 0.16, 'sawtooth', 0.07, 70); },
  hurt() { tone(140, 0.2, 'square', 0.06, 90); },
  heal() { tone(523, 0.22, 'sine', 0.09); tone(784, 0.3, 'sine', 0.08, null, 0.1); },
  draw() { tone(880, 0.07, 'sine', 0.04, 1180); },
  turn() { tone(392, 0.16, 'triangle', 0.09); tone(587, 0.2, 'triangle', 0.08, null, 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.11, null, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.17)); },
};
