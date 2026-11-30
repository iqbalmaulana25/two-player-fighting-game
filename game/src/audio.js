// Synthesised sound effects, made with the Web Audio API and nothing else: no
// audio files, no network. The context starts on the first user gesture, so a
// silent page never complains.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    const ctx = ensure();
    if (ctx === null) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    /** Call from any key or pointer handler: unlocks sound for the session. */
    unlock() {
      ensure();
    },
    /** A short thump when a blow lands; deeper for the heavy moves. */
    hit(heavy) {
      tone(heavy ? 90 : 140, heavy ? 0.22 : 0.12, 'sine', 0.5, 45);
      tone(heavy ? 320 : 520, 0.08, 'square', 0.12, 120);
    },
    /** A blocked hit: a dull metallic tick. */
    block() {
      tone(720, 0.07, 'square', 0.12, 420);
    },
    /** The whoosh of a swing that misses. */
    swing() {
      tone(300, 0.12, 'sawtooth', 0.06, 90);
    },
    /** The round bell. */
    bell() {
      tone(880, 0.5, 'sine', 0.3);
      tone(1320, 0.4, 'sine', 0.15);
    },
    /** The KO gong: a low boom that rings out. */
    gong() {
      tone(70, 0.9, 'sine', 0.6, 38);
      tone(210, 0.6, 'triangle', 0.2, 90);
    },
  };
}
