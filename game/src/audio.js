// audio.js — every sound is synthesized with WebAudio: no audio files,
// no network, nothing to download. Bell, footsteps, clicks, and a quiet
// pre-dawn drone that warms up when the bell finally rings.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let ambientNodes = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  return {
    setMuted(m) {
      muted = m;
      if (ambientNodes) ambientNodes.gain.gain.value = m ? 0 : 0.05;
    },
    blip(freq, dur, type = 'sine') {
      tone(freq, dur, type, 0.12);
    },
    footstep() {
      tone(140 + Math.random() * 40, 0.07, 'sine', 0.05);
    },
    // A bell is a fundamental plus inharmonic partials, decaying slowly.
    bell(kind) {
      const base = kind === 'low' ? 196 : 392;
      tone(base, 2.2, 'sine', 0.3);
      tone(base * 2.76, 1.4, 'sine', 0.12);
      tone(base * 5.4, 0.9, 'sine', 0.05);
    },
    success() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, i * 0.12));
    },
    startAmbient() {
      const ac = ensure();
      if (!ac || muted || ambientNodes) return;
      const gain = ac.createGain();
      gain.gain.value = 0.05;
      gain.connect(ac.destination);
      const o1 = ac.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = 110;
      const o2 = ac.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = 164.8;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ac.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      o1.connect(gain);
      o2.connect(gain);
      o1.start();
      o2.start();
      lfo.start();
      ambientNodes = { gain, o1, o2, lfo };
    },
  };
}
