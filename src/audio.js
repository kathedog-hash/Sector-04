// Squad/Arma-inspired offline procedural military audio engine (zero external files)
export class TacticalAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.muted = false;
    this.windGain = null;
    this.started = false;
    this._ambTimer = null;
    this._lastEcho = -10;
    this._lastImpact = -10;
    this._lastStep = -10;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 1.6;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.started = true;
    this._startWind();
    this._scheduleAmbience();
  }

  setMuted(m) {
    this.muted = m;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(m ? 0 : 0.036, this.ctx.currentTime, 0.12);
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

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.095;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 115;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = this.muted ? 0 : 0.036;

    const ampLfo = this.ctx.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.value = 0.08;
    const ampDepth = this.ctx.createGain();
    ampDepth.gain.value = 0.014;
    ampLfo.connect(ampDepth);
    ampDepth.connect(this.windGain.gain);

    src.connect(filter); filter.connect(this.windGain); this.windGain.connect(this.ctx.destination);
    src.start(); lfo.start(); ampLfo.start();
  }

  _scheduleAmbience() {
    if (this._ambTimer) return;
    const tick = () => {
      if (this.ctx && !this.muted && this.ctx.state === 'running') {
        const r = Math.random();
        if (r < 0.45) this._playForestBird();
        else if (r < 0.78) this._playDistantBurst();
        else this._playDistantArtillery();
      }
      this._ambTimer = setTimeout(tick, 4500 + Math.random() * 6500);
    };
    this._ambTimer = setTimeout(tick, 3200);
  }

  _autoClean(src, nodes) {
    src.onended = () => {
      try {
        src.disconnect();
        for (let i = 0; i < nodes.length; i++) nodes[i].disconnect();
      } catch (_) {}
    };
  }

  _playForestBird() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const base = Math.random() < 0.5 ? 1920 + Math.random() * 340 : 620 + Math.random() * 140;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    if (base > 1000) {
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.78, t + 0.09);
      osc.frequency.setValueAtTime(base * 1.06, t + 0.16);
      osc.frequency.exponentialRampToValueAtTime(base * 0.82, t + 0.28);
      g.gain.linearRampToValueAtTime(0.012, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      g.gain.setValueAtTime(0.0001, t + 0.15);
      g.gain.linearRampToValueAtTime(0.01, t + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.31);
      osc.connect(g); g.connect(this.ctx.destination); osc.start(t); osc.stop(t + 0.33);
    } else {
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.88, t + 0.38);
      g.gain.linearRampToValueAtTime(0.015, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);
      osc.connect(g); g.connect(this.ctx.destination); osc.start(t); osc.stop(t + 0.46);
    }
    this._autoClean(osc, [g]);
  }

  _playDistantArtillery() {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(145, t); lp.frequency.exponentialRampToValueAtTime(48, t + 1.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 1.45);
    s.connect(lp); lp.connect(g); g.connect(this.ctx.destination);
    this._autoClean(s, [lp, g]);
    s.start(t); s.stop(t + 1.5);
  }

  _playDistantBurst() {
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      setTimeout(() => this.playDistantPop(), i * (110 + Math.random() * 90));
    }
  }

  _spawnEchoTap(startTime, delay, freq, q, type, peak, dur) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    if (type === 'bandpass') f.Q.value = q;
    const g = this.ctx.createGain();
    const t0 = startTime + delay;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    this._autoClean(s, [f, g]);
    s.start(t0, Math.random() * 0.4, dur + 0.03);
  }

  playShot(weaponId = 'm4') {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;

    if (weaponId === 'rpg') {
      const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(620, t); bp.frequency.exponentialRampToValueAtTime(220, t + 0.42); bp.Q.value = 0.8;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      s.connect(bp); bp.connect(g); g.connect(this.ctx.destination); this._autoClean(s, [bp, g]); s.start(t); s.stop(t + 0.48);
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.28);
      const og = this.ctx.createGain(); og.gain.setValueAtTime(0.28, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      o.connect(og); og.connect(this.ctx.destination); this._autoClean(o, [og]); o.start(t); o.stop(t + 0.32);
      this._spawnEchoTap(t, 0.22, 300, 0.8, 'lowpass', 0.10, 0.65);
      return;
    }

    const isSniper = weaponId === 'sniper';
    const isLmg = weaponId === 'lmg';
    const isFast = weaponId === 'fastar';

    const crackFreq = (isSniper ? 1650 : (isFast ? 1520 : (isLmg ? 1120 : 1350))) * jitter;
    const bodyFreq = (isSniper ? 320 : (isFast ? 560 : (isLmg ? 390 : 460))) * jitter;
    const thumpFreq = (isSniper ? 120 : (isFast ? 175 : (isLmg ? 135 : 155))) * jitter;
    const volBoost = isSniper ? 1.32 : (isLmg ? 1.10 : (isFast ? 0.88 : 1.0));

    const crack = this.ctx.createBufferSource(); crack.buffer = this.noiseBuf;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = crackFreq;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.42 * volBoost, t); cg.gain.exponentialRampToValueAtTime(0.001, t + (isSniper ? 0.08 : 0.055));
    crack.connect(hp); hp.connect(cg); cg.connect(this.ctx.destination);
    this._autoClean(crack, [hp, cg]);
    crack.start(t); crack.stop(t + 0.09);

    const body = this.ctx.createBufferSource(); body.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = bodyFreq; bp.Q.value = 0.65;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.36 * volBoost, t); bg.gain.exponentialRampToValueAtTime(0.001, t + (isSniper ? 0.34 : 0.24));
    body.connect(bp); bp.connect(bg); bg.connect(this.ctx.destination);
    this._autoClean(body, [bp, bg]);
    body.start(t); body.stop(t + 0.36);

    const osc = this.ctx.createOscillator(); osc.type = 'triangle';
    osc.frequency.setValueAtTime(thumpFreq, t); osc.frequency.exponentialRampToValueAtTime(34, t + (isSniper ? 0.14 : 0.095));
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.40 * volBoost, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(og); og.connect(this.ctx.destination);
    this._autoClean(osc, [og]);
    osc.start(t); osc.stop(t + 0.16);

    // Rate-limit reverb echo tails during rapid full-auto bursts (~70% fewer active audio nodes!)
    if (isSniper || t - this._lastEcho >= 0.16) {
      this._lastEcho = t;
      this._spawnEchoTap(t, 0.13 + Math.random() * 0.03, 520 * jitter, 0.85, 'bandpass', 0.095 * volBoost, 0.36);
      this._spawnEchoTap(t, 0.29 + Math.random() * 0.05, 380 * jitter, 0.90, 'bandpass', 0.072 * volBoost, 0.58);
      if (isSniper || isLmg) {
        this._spawnEchoTap(t, 0.56, 240 * jitter, 0.70, 'lowpass', 0.055 * volBoost, 1.05);
      }
    }

    if ((!isFast && !isLmg) || Math.random() < 0.35) {
      const ct = t + 0.36 + Math.random() * 0.12;
      const tink = this.ctx.createOscillator(); tink.type = 'sine';
      tink.frequency.setValueAtTime(3600 + Math.random() * 550, ct);
      const tg = this.ctx.createGain();
      tg.gain.setValueAtTime(0.018, ct); tg.gain.exponentialRampToValueAtTime(0.0002, ct + 0.045);
      tink.connect(tg); tg.connect(this.ctx.destination);
      this._autoClean(tink, [tg]);
      tink.start(ct); tink.stop(ct + 0.05);
    }
  }

  playExplosion() {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 280;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.65, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    s.connect(lp); lp.connect(g); g.connect(this.ctx.destination); this._autoClean(s, [lp, g]); s.start(t); s.stop(t + 0.88);
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(22, t + 0.52);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(0.60, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.54);
    o.connect(og); og.connect(this.ctx.destination); this._autoClean(o, [og]); o.start(t); o.stop(t + 0.56);
    this._spawnEchoTap(t, 0.35, 190, 0.7, 'lowpass', 0.14, 1.1);
  }

  playNvgClick(on) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(on ? 880 : 640, t);
    o.frequency.exponentialRampToValueAtTime(on ? 2400 : 320, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(this.ctx.destination); this._autoClean(o, [g]); o.start(t); o.stop(t + 0.19);
  }

  playTargetHit(dist) {
    if (!this.ctx || this.muted) return;
    const delay = Math.min(0.65, dist / 340);
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(1320 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.08, 0.26 - dist * 0.001), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g); g.connect(this.ctx.destination);
    this._autoClean(osc, [g]);
    osc.start(t); osc.stop(t + 0.28);
  }

  playImpact(isHard, dist) {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this._lastImpact < 0.055) return;
    this._lastImpact = now;
    const t = now + Math.min(0.45, dist / 340);
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = isHard ? 'bandpass' : 'lowpass'; f.frequency.value = isHard ? 980 : 320;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.02, 0.11 - dist * 0.0006), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    this._autoClean(s, [f, g]);
    s.start(t); s.stop(t + 0.095);
  }

  playReload(stage) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(); osc.type = 'square';
    osc.frequency.setValueAtTime([240, 340, 540][stage] || 300, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.055);
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1250;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(f); f.connect(g); g.connect(this.ctx.destination);
    this._autoClean(osc, [f, g]);
    osc.start(t); osc.stop(t + 0.07);
  }

  playStep(sprint, low) {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    if (t - this._lastStep < 0.08) return;
    this._lastStep = t;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = (low ? 220 : 420) + Math.random() * 90; f.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprint ? 0.105 : (low ? 0.04 : 0.065), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    this._autoClean(s, [f, g]);
    s.start(t); s.stop(t + 0.09);
  }

  playDistantPop() {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const fBase = 260 + Math.random() * 210;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fBase;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.032 + Math.random() * 0.025, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.34);
    s.connect(f); f.connect(g); g.connect(this.ctx.destination);
    this._autoClean(s, [f, g]);
    s.start(t); s.stop(t + 0.38);
    this._spawnEchoTap(t, 0.22 + Math.random() * 0.08, fBase * 0.68, 0.7, 'lowpass', 0.018, 0.68);
  }
}
