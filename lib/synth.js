export function createSynthAudio() {
  let ctx = null;
  let bus = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      bus = ctx.createGain();
      bus.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      bus.connect(comp).connect(ctx.destination);
    }
    return ctx;
  }

  function thud(freq, dur, gain, rate) {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * rate * 1.8, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * rate * 0.6), t + dur);
    const og = ctx.createGain();
    og.gain.setValueAtTime(gain, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(og).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    const len = Math.floor(ctx.sampleRate * dur * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq * rate * 6;
    f.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.value = gain * 0.7;
    src.connect(f).connect(ng).connect(bus);
    src.start(t);
  }

  function servo(rate, gain, down) {
    const t = ctx.currentTime;
    const dur = 0.26 / rate;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const f0 = (down ? 340 : 170) * rate;
    const f1 = (down ? 170 : 340) * rate;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.linearRampToValueAtTime(f1, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);
    osc.connect(lp).connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.1);
    thud(220, 0.08, gain * 0.25, rate);
  }

  const RECIPES = {
    heavy: (rate, gain) => thud(75, 0.3, gain * 0.5, rate),
    piece: (rate, gain) => thud(150, 0.16, gain * 0.35, rate),
    small: (rate, gain) => thud(300, 0.09, gain * 0.22, rate),
    servo: (rate, gain) => servo(rate, gain, false),
    stow: (rate, gain) => servo(rate, gain * 0.8, true),
    lock: (rate, gain) => {
      thud(95, 0.16, gain * 0.45, rate);
      setTimeout(() => ctx && thud(140, 0.22, gain * 0.55, rate), 90);
    },
  };

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    play({ id, rate = 1, gain = 1 }) {
      if (!ensure() || ctx.state !== 'running') return;
      (RECIPES[id] || RECIPES.piece)(rate, gain);
    },
  };
}
