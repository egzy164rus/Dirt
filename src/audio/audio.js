// ============================================================
// audio.js — tiny procedural audio. No external assets.
// Engine hum: 2 detuned saws through a lowpass + gain by throttle.
// Rumble: filtered noise burst (dig). Chime: contract complete.
// Clunk: bucket dump. UI beep.
// ============================================================

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.engineOsc = [];
    this.engineGain = null;
    this.noiseBuf = null;
    this.enabled = true;
  }

  ensure() {
    if (this.ctx || !this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this._startEngine();
      this._makeNoise();
    } catch (e) {
      console.warn('[DirtTown] audio disabled:', e);
      this.ctx = null;
    }
  }

  _makeNoise() {
    const sr = this.ctx.sampleRate;
    const len = sr * 1.0;
    this.noiseBuf = this.ctx.createBuffer(1, len, sr);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  _startEngine() {
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    filter.Q.value = 0.8;
    const osc1 = this.ctx.createOscillator(); osc1.type = 'sawtooth'; osc1.frequency.value = 55;
    const osc2 = this.ctx.createOscillator(); osc2.type = 'sawtooth'; osc2.frequency.value = 82;
    const g = this.ctx.createGain(); g.gain.value = 0.5;
    osc1.connect(g); osc2.connect(g); g.connect(filter); filter.connect(this.engineGain); this.engineGain.connect(this.master);
    osc1.start(); osc2.start();
    this.engineOsc = [osc1, osc2];
  }

  setEngine(throttle, intensity = 1) {
    if (!this.ctx || !this.engineGain) return;
    const target = this.enabled ? Math.abs(throttle) * 0.22 * intensity : 0;
    this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    const f = 38 + Math.abs(throttle) * 60;
    this.engineOsc[0].frequency.setTargetAtTime(f, this.ctx.currentTime, 0.1);
    this.engineOsc[1].frequency.setTargetAtTime(f * 1.5, this.ctx.currentTime, 0.1);
  }

  rumble(duration = 0.35, intensity = 1) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const n = this.ctx.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = 320; n.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.5 * intensity, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(n); n.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + duration + 0.05);
  }

  clank() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = 110;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 2.2;
    o.connect(f); f.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + 0.25);
  }

  chime() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    [523, 659, 784].forEach((fr, i) => {
      const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.28, t + i * 0.09 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.55);
      o.connect(g); g.connect(this.master);
      o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.6);
    });
  }

  beep(freq = 880, dur = 0.07, vol = 0.12) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  toggle(on) {
    this.enabled = on;
    if (this.master && on && this.ctx) this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.1);
    if (this.master && !on && this.ctx) this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
  }
}
