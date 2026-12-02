// Spellbound's sounds: synthesised WebAudio blips, no files, no network.
// The context is created on the first user gesture; muted stays silent.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  /** One note: a sine blip sliding from `from` Hz to `to` Hz over `ms`. */
  function note(from, to, ms, gain = 0.12, when = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime + when;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + ms / 1000);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + ms / 1000);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + ms / 1000 + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    select() { note(520, 640, 70, 0.08); },
    undo() { note(420, 320, 70, 0.07); },
    word() { note(523, 523, 110, 0.12); note(784, 784, 140, 0.12, 0.09); },
    spell() {
      note(523, 523, 100, 0.12);
      note(659, 659, 100, 0.12, 0.08);
      note(784, 784, 130, 0.12, 0.16);
      note(1047, 1047, 220, 0.12, 0.24);
    },
    reject() { note(180, 110, 220, 0.12); },
    tick() { note(880, 880, 40, 0.05); },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, f, 200, 0.12, i * 0.11));
    },
    timeup() { note(392, 392, 180, 0.12); note(311, 262, 320, 0.12, 0.16); },
  };
}
