// Synthesized sound effects with plain WebAudio: no audio files.
export function createAudio() {
  const audio = {
    ctx: null,
    enabled: true,
    ensure() {
      if (!audio.ctx) {
        try {
          audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch {
          audio.ctx = null;
        }
      }
      if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
      return audio.ctx;
    },
    blip(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
      const ctx = audio.ensure();
      if (!ctx || !audio.enabled) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    noise(dur, vol = 0.1, lowpass = 1200) {
      const ctx = audio.ensure();
      if (!ctx || !audio.enabled) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    },
    chop() { audio.noise(0.09, 0.16, 900); audio.blip(180, 0.08, 'triangle', 0.1, -60); },
    mine() { audio.blip(320, 0.07, 'square', 0.07, -120); audio.noise(0.05, 0.1, 2400); },
    swing() { audio.noise(0.08, 0.05, 1800); },
    hit() { audio.blip(140, 0.12, 'sawtooth', 0.12, -50); audio.noise(0.08, 0.12, 1000); },
    pickup() { audio.blip(660, 0.09, 'sine', 0.1, 220); },
    eat() { audio.blip(420, 0.1, 'sine', 0.1, -120); audio.blip(520, 0.08, 'sine', 0.08, -100); },
    craft() { audio.blip(520, 0.1, 'triangle', 0.12, 180); audio.blip(780, 0.12, 'triangle', 0.1, 120); },
    cook() { audio.noise(0.25, 0.08, 600); audio.blip(300, 0.2, 'sine', 0.08, 120); },
    hurt() { audio.blip(110, 0.25, 'sawtooth', 0.16, -40); },
    kill() { audio.blip(220, 0.2, 'triangle', 0.12, -140); },
    night() { audio.blip(98, 0.8, 'sine', 0.07, 12); audio.blip(147, 0.8, 'sine', 0.05, -8); },
  };
  return audio;
}
