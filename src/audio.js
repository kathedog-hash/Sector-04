// Procedural offline military audio engine (zero external files)
export class TacticalAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.muted = false;
    this.windGain = null;
    this.started = false;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.started = true;
    this._startWind();
  }

  setMuted(m) {
    this.muted = m;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(m ? 0 : 0.032, this.ctx.currentTime, 0.1);
    }
  }

  _startWind() {
    if (!this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = this.muted ? 0 : 0.032;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    src.start();
  }

  playShot() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    // Sharp supersonic crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100 * jitter;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.42, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    crack.connect(hp); hp.connect(cg); cg.connect(this.ctx.destination);
    crack.start(t); crack.stop(t + 0.06);

    // Mid rifle bark / echo tail
    const body = this.ctx.createBufferSource();
    body.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 440 * jitter;
    bp.Q.value = 0.65;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.36, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    body.connect(bp); bp.connect(bg); bg.connect(this.ctx.destination);
    body.start(t); body.stop(t + 0.25);

    // Low receiver thump
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 * jitter, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.38, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(og); og.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.11);
  }

  playTargetHit(dist) {
    if (!this.ctx || this.muted) return;
    // Speed of sound delay (~340 m/s) for authentic Arma feedback
    const delay = Math.min(0.65, dist / 340);
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1320 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.22);
    const g = this.ctx.createGain();
    const vol = Math.max(0.08, 0.26 - dist * 0.001);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.28);
  }

  playImpact(isHard, dist) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + Math.min(0.45, dist / 340);
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = isHard ? 'bandpass' : 'lowpass';
    f.frequency.value = isHard ? 900 : 320;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.02, 0.1 - dist * 0.0006), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    s.start(t); s.stop(t + 0.09);
  }

  playReload(stage) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    const freqs = [240, 340, 520];
    osc.frequency.setValueAtTime(freqs[stage] || 300, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.05);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(f); f.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.065);
  }

  playStep(sprint, low) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = low ? 220 : 380;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprint ? 0.09 : (low ? 0.035 : 0.055), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    s.start(t); s.stop(t + 0.08);
  }

  playDistantPop() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 280 + Math.random() * 180;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    s.start(t); s.stop(t + 0.38);
  }
}
