// Sound, synthesized live with WebAudio: no audio files, no network, and
// nothing to load. Every effect is one small oscillator envelope.

export function createAudio() {
  return { ctx: null, muted: false, enabled: true };
}

function context(audio) {
  if (audio.muted || !audio.enabled) return null;
  try {
    if (!audio.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
    }
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function blip(audio, freq, dur, type, vol, slide) {
  const ctx = context(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

export function sfxPickup(audio) {
  blip(audio, 660, 0.14, 'sine', 0.07, 990);
}

export function sfxScan(audio) {
  blip(audio, 880, 0.1, 'triangle', 0.05, 1320);
}

export function sfxHit(audio) {
  blip(audio, 140, 0.25, 'sawtooth', 0.12, 60);
}

export function sfxRelic(audio) {
  blip(audio, 523, 0.16, 'sine', 0.08);
  setTimeout(() => blip(audio, 784, 0.22, 'sine', 0.08), 110);
}

export function sfxWin(audio) {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(audio, f, 0.3, 'sine', 0.09), i * 130));
}

export function sfxOver(audio) {
  blip(audio, 220, 0.6, 'sawtooth', 0.1, 55);
}

export function sfxDock(audio) {
  blip(audio, 392, 0.12, 'triangle', 0.06, 523);
}

export function sfxBuy(audio) {
  blip(audio, 740, 0.1, 'square', 0.04, 880);
}
