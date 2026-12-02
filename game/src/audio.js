// Synthesised sound only: no audio files, no network. Every effect is
// a short WebAudio oscillator burst, so the game stays silent until
// the player first interacts (browser autoplay rules) and M mutes it.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    // The collect blip climbs with the combo: a rising scale rewards chains.
    collect(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 12));
      tone(base, 0.09, 'sine', 0.5);
      tone(base * 1.5, 0.12, 'sine', 0.25);
    },
    golden() {
      [660, 830, 990, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.4), i * 55));
    },
    hit() {
      tone(160, 0.28, 'sawtooth', 0.5, 55);
      tone(90, 0.32, 'square', 0.3, 40);
    },
    shatter() {
      tone(900, 0.12, 'square', 0.3, 180);
      tone(1400, 0.1, 'triangle', 0.2, 300);
    },
    dash() {
      tone(300, 0.14, 'sine', 0.3, 900);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.35), i * 70));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.25), i * 160));
    },
    start() {
      [262, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.3), i * 60));
    },
  };
}
