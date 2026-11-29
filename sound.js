// Little synthesized alerts, so there are no audio files to load.
let ctx;

// Call from a user gesture (the Start button) so later alerts are allowed to play.
export function unlock() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
}

function note(freq, start, { type = 'sine', dur = 1.2, gain = 0.3, volume = 0.6 } = {}) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * volume), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SOUNDS = {
  // A bright rising arpeggio, played twice.
  chime(volume) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      note(f, i * 0.13, { volume, dur: 1.4, gain: 0.28 });
      note(f * 2, i * 0.13, { volume, dur: 0.6, gain: 0.05 });
    });
    [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => note(f, 0.75 + i * 0.13, { volume, dur: 1.6, gain: 0.24 }));
  },
  // Woody, bouncy notes.
  marimba(volume) {
    [392, 523.25, 659.25, 523.25, 783.99].forEach((f, i) => {
      note(f, i * 0.16, { type: 'triangle', volume, dur: 0.45, gain: 0.5 });
      note(f * 4, i * 0.16, { volume, dur: 0.08, gain: 0.08 });
    });
  },
  // A soft temple bell with inharmonic partials.
  bell(volume) {
    for (const start of [0, 1.1]) {
      [[440, 0.3, 3], [440 * 2.76, 0.12, 1.6], [440 * 5.4, 0.06, 0.9], [440 * 1.5, 0.08, 2.2]]
        .forEach(([f, gain, dur]) => note(f, start, { volume, gain, dur }));
    }
  },
};

export function play(name, volume) {
  if (!ctx || name === 'off' || !SOUNDS[name] || volume <= 0) return;
  if (ctx.state === 'suspended') ctx.resume();
  SOUNDS[name](volume);
}

// A tiny "pop" when a timer starts.
export function pop(volume) {
  if (!ctx || volume <= 0) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.setValueAtTime(320, t);
  osc.frequency.exponentialRampToValueAtTime(900, t + 0.08);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18 * volume, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.15);
}
