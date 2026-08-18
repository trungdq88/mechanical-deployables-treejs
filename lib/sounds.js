import { SOUND_IDS } from './contract.js';
import { createSynthAudio } from './synth.js';

const FILES = { heavy: 'rig_heavy.mp3', piece: 'rig_piece.mp3', small: 'rig_small.mp3',
                servo: 'rig_fold.mp3', stow: 'rig_stow.mp3', lock: 'rig_lock.mp3' };
const GAINS = { heavy: 0.5, piece: 0.45, small: 0.4, servo: 0.55, stow: 0.5, lock: 0.9 };

export function createSampleAudio({ base = new URL('./sounds/', import.meta.url) } = {}) {
  const synth = createSynthAudio();
  const raw = {};
  const buffers = {};
  let ctx = null;
  let bus = null;

  for (const id of SOUND_IDS) {
    raw[id] = fetch(new URL(FILES[id], base))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .catch(() => null);
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      bus = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      bus.connect(comp).connect(ctx.destination);
    }
    return ctx;
  }

  async function decode(id) {
    if (buffers[id] !== undefined) return;
    buffers[id] = null;
    const ab = await raw[id];
    if (!ab) return;
    try {
      buffers[id] = await ctx.decodeAudioData(ab.slice(0));
    } catch { /* fallback stays */ }
  }

  return {
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      for (const id of SOUND_IDS) decode(id);
      synth.unlock();
    },
    play({ id, rate = 1, gain = 1 }) {
      const buf = ctx && buffers[id];
      if (!buf) {
        synth.play({ id, rate, gain });
        return;
      }
      if (ctx.state !== 'running') return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = (GAINS[id] ?? 0.5) * gain;
      src.connect(g).connect(bus);
      src.start();
    },
  };
}
