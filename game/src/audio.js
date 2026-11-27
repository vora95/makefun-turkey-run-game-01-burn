// Synthesised sound effects with WebAudio only — no audio files, no network.
// The context is created on the first user gesture; staging (screenshots) never
// touches it, so headless runs stay silent and error-free.
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastWarn = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol || 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }

  noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t0);
    } catch {
      // Audio is decoration; a failure must never break the game.
    }
  }

  click() { this.tone(660, 0.07, 'square', 0.12, 520); }
  jump() { this.tone(280, 0.14, 'square', 0.14, 620); }
  pickup() { this.tone(880, 0.09, 'sine', 0.18); this.tone(1318, 0.12, 'sine', 0.14); }
  pie() { this.tone(523, 0.1, 'sine', 0.18); this.tone(659, 0.1, 'sine', 0.18); this.tone(784, 0.16, 'sine', 0.18); }
  feather() { this.tone(1046, 0.12, 'triangle', 0.2, 1568); }
  hit() { this.tone(140, 0.22, 'sawtooth', 0.25, 60); this.noise(0.18, 0.3, 900); }
  hide() { this.noise(0.3, 0.16, 2400); }
  stage() { this.tone(523, 0.12, 'triangle', 0.2); this.tone(659, 0.12, 'triangle', 0.2); this.tone(784, 0.22, 'triangle', 0.22); }
  win() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.2), i * 110));
  }
  lose() { this.tone(392, 0.25, 'sawtooth', 0.18, 311); this.tone(311, 0.35, 'sawtooth', 0.18, 196); }

  warn() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastWarn < 0.9) return;
    this.lastWarn = now;
    this.tone(98, 0.22, 'sine', 0.22, 82);
  }
}
