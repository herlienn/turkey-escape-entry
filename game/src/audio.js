// Gobble Dash — all sound is synthesized with WebAudio, no audio files.
// One clear job: tiny named sound effects, built from oscillators, with a
// mute toggle. The context is created on the first user gesture.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, slideTo, delay) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const when = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), when + duration);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'square', 0.06);
    },
    jump() {
      tone(280, 0.16, 'sine', 0.1, 620);
    },
    dash() {
      tone(520, 0.12, 'sawtooth', 0.05, 180);
    },
    pickup() {
      tone(880, 0.09, 'sine', 0.1);
      tone(1320, 0.12, 'sine', 0.08, null, 0.07);
    },
    pie() {
      tone(523, 0.1, 'triangle', 0.11);
      tone(659, 0.1, 'triangle', 0.11, null, 0.09);
      tone(784, 0.16, 'triangle', 0.11, null, 0.18);
    },
    gobble() {
      const notes = [320, 260, 300, 220, 280];
      notes.forEach((freq, i) => tone(freq, 0.09, 'square', 0.07, freq * 0.7, i * 0.08));
    },
    alert() {
      tone(196, 0.14, 'sawtooth', 0.1, 185);
      tone(233, 0.14, 'sawtooth', 0.1, 220, 0.12);
    },
    hurt() {
      tone(220, 0.25, 'sawtooth', 0.12, 70);
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.11, null, i * 0.16));
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => tone(freq, 0.18, 'triangle', 0.1, null, i * 0.11));
    },
    hide() {
      tone(440, 0.1, 'sine', 0.06, 330);
    },
  };
}
