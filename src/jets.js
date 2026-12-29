import * as THREE from 'three';
import { JET_SPECS, createJetSharedMaterials, buildJetMesh } from './jetModels.js';
import { getTerrainHeight, getWalkHeight, SUPERBASE, SECTORS, WORLD_HALF } from './world.js';

const KTS_PER_MPS = 1.943844;
const MAX_SPEED_KTS = 110;
const MAX_SPEED_MPS = MAX_SPEED_KTS / KTS_PER_MPS; // ~56.59 m/s (110 KTS max)
const TAKEOFF_MPS = 22.0;                          // ~43 KTS manual rotate
const AUTO_TAKEOFF_MPS = 25.0;                     // ~49 KTS auto-rotate on short runway
const STALL_MPS = 15.0;                            // ~29 KTS gentle stall margin
const MAX_BANK_RAD = 0.92;                         // ~53 deg max bank
const MAX_PITCH_RAD = 0.78;                        // ~45 deg max climb/dive
const MAX_ALT_M = 260;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export class JetManager {
  constructor(scene, world, audio, squad, vehicles, callbacks) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.squad = squad;
    this.vehicles = vehicles;
    this.cb = callbacks || {};

    this.shared = createJetSharedMaterials();
    this.active = null;
    this.camMode = 1; // 0: Cockpit, 1: Chase, 2: Orbit, 3: Rear, 4: Target Pod
    this.orbitYaw = 0;
    this.assist = true;

    this.targets = [];
    this.selectedTarget = null;
    this.targetTimer = 0;
    this.rudderInput = 0;
    this.kbX = 0;
    this.kbY = 0;
    this._kbRudder = false;
    this.thPtrId = null;
    this.warnCd = 0;
    this.activeCam = null;

    this.projectiles = [];
    this.fx = [];
    this._initPools();
    this._buildCockpitRig();

    this.fleet = [];
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    this._spawnFleetJet('f16', bx - 110, bz - 88, Math.PI);
    this._spawnFleetJet('f18', bx - 76, bz - 88, Math.PI);
    this._spawnFleetJet('a10', bx - 138, bz - 42, -Math.PI / 2);

    this.snd = {
      engineOsc: null,
      engineGain: null,
      noiseSrc: null,
      noiseGain: null,
      roarFilter: null,
      abSrc: null,
      abGain: null,
      gauSrc: null,
      gauLfo: null,
      gauGain: null
    };

    this._buildFlightHud();
    this._buildHangarModal();
  }

  _initPools() {
    const bGeo = new THREE.BoxGeometry(0.12, 0.12, 1.8);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xffea78 });
    const bombGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.6, 7);
    bombGeo.rotateX(Math.PI / 2);
    const mslGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.4, 7);
    mslGeo.rotateX(Math.PI / 2);
    const mslMat = new THREE.MeshBasicMaterial({ color: 0xd8dce0 });

    for (let i = 0; i < 60; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      m.visible = false;
      this.scene.add(m);
      this.projectiles.push({
        active: false, mesh: m, type: 'gun',
        pos: new THREE.Vector3(), vel: new THREE.Vector3(),
        life: 0, dmg: 75, splash: 0, target: null,
        bGeo, bombGeo, mslGeo, bMat, mslMat
      });
    }

    const fGeo = new THREE.DodecahedronGeometry(0.7, 0);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({ color: 0x9a8b6e, transparent: true, opacity: 0.65, depthWrite: false }));
      m.visible = false;
      this.scene.add(m);
      this.fx.push({ active: false, mesh: m, vy: 0, life: 0, maxLife: 1, grow: 2, startOp: 0.65 });
    }

    const cGeo = new THREE.BufferGeometry();
    const cCount = 120;
    const pos = new Float32Array(cCount * 3);
    cGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cMat = new THREE.PointsMaterial({ color: 0xeff5fa, size: 1.5, transparent: true, opacity: 0.42, depthWrite: false });
    this.trailPts = new THREE.Points(cGeo, cMat);
    this.trailPts.frustumCulled = false;
    this.scene.add(this.trailPts);
    this.trailArr = pos;
    this.trailIdx = 0;
  }

  _buildCockpitRig() {
    const rig = new THREE.Group();
    const matDash = new THREE.MeshLambertMaterial({ color: 0x1d2224 });
    const matTrim = new THREE.MeshLambertMaterial({ color: 0x303638 });
    const matScreen = new THREE.MeshBasicMaterial({ color: 0x102818 });
    const matHudGlass = new THREE.MeshBasicMaterial({ color: 0x60f088, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false });
    const matFrame = new THREE.MeshBasicMaterial({ color: 0x181c1e });
    const matNose = new THREE.MeshLambertMaterial({ color: 0x5c6468 });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.34), matDash);
    dash.position.set(0, -0.29, -0.58);
    rig.add(dash);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.30), matTrim);
    hood.position.set(0, -0.20, -0.58);
    rig.add(hood);

    for (const sx of [-0.22, 0.22]) {
      const mfd = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), matScreen);
      mfd.position.set(sx, -0.25, -0.405);
      mfd.rotation.x = -0.25;
      rig.add(mfd);
    }

    const hudFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.17, 0.012), matFrame);
    hudFrameL.position.set(-0.13, -0.09, -0.52);
    hudFrameL.rotation.x = 0.25;
    const hudFrameR = hudFrameL.clone();
    hudFrameR.position.x = 0.13;
    const hudGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.16), matHudGlass);
    hudGlass.position.set(0, -0.09, -0.52);
    hudGlass.rotation.x = 0.25;
    rig.add(hudFrameL, hudFrameR, hudGlass);

    for (const sx of [-0.46, 0.46]) {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.72), matDash);
      sill.position.set(sx, -0.24, -0.34);
      rig.add(sill);
    }

    for (const sx of [-0.42, 0.42]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.56, 0.026), matFrame);
      pillar.position.set(sx, 0.05, -0.52);
      pillar.rotation.z = sx < 0 ? -0.34 : 0.34;
      pillar.rotation.x = 0.18;
      rig.add(pillar);
    }
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.022, 0.028), matFrame);
    topArch.position.set(0, 0.30, -0.47);
    rig.add(topArch);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 8), matNose);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, -0.38, -1.55);
    rig.add(nose);

    rig.visible = false;
    this.cockpitRig = rig;
  }

  _spawnFleetJet(type, x, z, yaw) {
    const spec = JET_SPECS[type];
    const m = buildJetMesh(type, this.shared);
    const gy = getWalkHeight(x, z);
    m.root.position.set(x, gy, z);
    m.root.rotation.order = 'YXZ';
    m.root.rotation.y = yaw;
    this.scene.add(m.root);

    const jet = {
      type, spec, ...m,
      x, y: gy, z,
      vx: 0, vy: 0, vz: 0,
      speed: 0, throttle: 0, afterburner: false, airBrakeOpen: false, gearDown: true,
      gearDeploy: 1.0, takeoffGrace: 0,
      pitch: 0, roll: 0, yaw,
      pitchRate: 0, rollRate: 0, yawRate: 0,
      grounded: true, crashed: false, hp: spec.hpMax, fuel: spec.fuelMax,
      selectedWpnIdx: 0, ammo: spec.weapons.map(w => w.ammo), fireCd: 0,
      flamePhase: 0, stall: false
    };
    this.fleet.push(jet);
    return jet;
  }

  _startJetAudio(type) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    this._stopJetAudio();

    const osc = ctx.createOscillator();
    osc.type = type === 'a10' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(type === 'a10' ? 210 : 320, ctx.currentTime);
    const og = ctx.createGain(); og.gain.value = 0.0001;
    osc.connect(og); og.connect(ctx.destination);
    osc.start();
    this.snd.engineOsc = osc;
    this.snd.engineGain = og;

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = buf; nSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = type === 'a10' ? 210 : 300;
    bp.Q.value = 0.75;
    const ng = ctx.createGain(); ng.gain.value = 0.0001;
    nSrc.connect(bp); bp.connect(ng); ng.connect(ctx.destination);
    nSrc.start();
    this.snd.noiseSrc = nSrc;
    this.snd.noiseGain = ng;
    this.snd.roarFilter = bp;

    const abG = ctx.createGain(); abG.gain.value = 0.0;
    const abLp = ctx.createBiquadFilter(); abLp.type = 'lowpass'; abLp.frequency.value = 110;
    const abSrc = ctx.createBufferSource(); abSrc.buffer = buf; abSrc.loop = true;
    abSrc.connect(abLp); abLp.connect(abG); abG.connect(ctx.destination);
    abSrc.start();
    this.snd.abGain = abG;
    this.snd.abSrc = abSrc;
  }

  _stopJetAudio() {
    for (const k of ['engineOsc', 'noiseSrc', 'abSrc', 'gauSrc', 'gauLfo']) {
      if (this.snd[k]) {
        try { this.snd[k].stop(); this.snd[k].disconnect(); } catch (_) {}
        this.snd[k] = null;
      }
    }
    this.snd.engineGain = null;
    this.snd.noiseGain = null;
    this.snd.abGain = null;
    this.snd.gauGain = null;
  }

  _playGau8Audio(firing) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    if (!firing) {
      const oldSrc = this.snd.gauSrc;
      const oldLfo = this.snd.gauLfo;
      const oldGain = this.snd.gauGain;
      this.snd.gauSrc = null;
      this.snd.gauLfo = null;
      this.snd.gauGain = null;
      if (oldGain) {
        try { oldGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04); } catch (_) {}
      }
      setTimeout(() => {
        if (oldSrc) { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }
        if (oldLfo) { try { oldLfo.stop(); oldLfo.disconnect(); } catch (_) {} }
      }, 120);
      return;
    }
    if (this.snd.gauSrc) return;
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 4.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.45, ctx.currentTime);
    const lfo = ctx.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 65;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.35;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination);
    s.start(); lfo.start();
    this.snd.gauSrc = s;
    this.snd.gauLfo = lfo;
    this.snd.gauGain = g;
  }

  _playWarningBeep(isPullUp = false) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(isPullUp ? 880 : 540, t);
    o.frequency.setValueAtTime(isPullUp ? 1180 : 420, t + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.18);
  }

  _playBoom(isHeavy) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf; if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = isHeavy ? 260 : 520;
    const g = ctx.createGain(); g.gain.setValueAtTime(isHeavy ? 0.65 : 0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.85 : 0.38));
    s.connect(lp); lp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + (isHeavy ? 0.9 : 0.42));
  }
  _setThrottle(val) {
    if (!this.active) return;
    const pct = Math.max(0, Math.min(1, val));
    this.active.throttle = pct;
    this.active.afterburner = pct >= 0.92;
    if (pct > 0.12 && this.active.airBrakeOpen) {
      this.active.airBrakeOpen = false;
      if (this.btnBrake) this.btnBrake.style.borderColor = '#456645';
    }
    this._syncBars();
  }

  _buildFlightHud() {
    const wrap = document.createElement('div');
    wrap.id = 'jet-hud';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;z-index:25;font-family:monospace;color:#78f090;user-select:none;touch-action:none;';

    const cv = document.createElement('canvas');
    cv.id = 'jet-wt-canvas';
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    this.hudCanvas = cv;
    this.hudCtx = cv.getContext('2d');
    wrap.appendChild(cv);

    // Left analog stick (Pitch UP/DOWN + Bank/Turn LEFT/RIGHT)
    const joyZone = document.createElement('div');
    joyZone.id = 'jet-joy-zone';
    joyZone.style.cssText = 'position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(22px,env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;background:rgba(14,20,16,0.56);border:2px solid rgba(120,240,144,0.48);pointer-events:auto;touch-action:none;';
    const joyKnob = document.createElement('div');
    joyKnob.style.cssText = 'position:absolute;left:50%;top:50%;width:52px;height:52px;transform:translate(-50%,-50%);border-radius:50%;background:rgba(120,240,144,0.42);border:2px solid #78f090;pointer-events:none;';
    const joyLbl = document.createElement('div');
    joyLbl.style.cssText = 'position:absolute;left:0;right:0;top:-18px;text-align:center;font:bold 9px monospace;color:#9df5ac;pointer-events:none;';
    joyLbl.textContent = 'PITCH / BANK';
    joyZone.append(joyKnob, joyLbl);
    wrap.appendChild(joyZone);

    this.joy = { id: null, sx: 0, sy: 0, x: 0, y: 0, knob: joyKnob };
    joyZone.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (this.joy.id !== null) return;
      this.joy.id = e.pointerId; joyZone.setPointerCapture(e.pointerId);
      const r = joyZone.getBoundingClientRect(); this.joy.sx = r.left + r.width / 2; this.joy.sy = r.top + r.height / 2;
      this._updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', e => {
      if (e.pointerId === this.joy.id) {
        e.preventDefault(); e.stopPropagation();
        this._updateJoy(e.clientX, e.clientY);
      }
    });
    const endJoy = e => {
      if (e.pointerId === this.joy.id) {
        this.joy.id = null; this.joy.x = 0; this.joy.y = 0;
        joyKnob.style.transform = 'translate(-50%,-50%)';
      }
    };
    joyZone.addEventListener('pointerup', endJoy);
    joyZone.addEventListener('pointercancel', endJoy);

    // Right side control deck: Speed Bar + Throttle Slider + MAX/IDLE Tap Buttons + Flight Controls
    const deck = document.createElement('div');
    deck.style.cssText = 'position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:8px;align-items:flex-end;pointer-events:auto;';

    const mkBtn = (txt, fn, w = 46, h = 38, color = 'rgba(16,22,18,0.86)') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = txt;
      b.style.cssText = `width:${w}px;height:${h}px;background:${color};border:1px solid rgba(120,240,144,0.55);color:#dcf8e0;font:bold 10px monospace;border-radius:6px;touch-action:none;padding:2px;`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(b); });
      return b;
    };

    // Quick reliable Throttle Tap Buttons (MAX / + / - / IDLE)
    const thrBtns = document.createElement('div');
    thrBtns.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:center;';
    const bMax = mkBtn('MAX', () => { this._setThrottle(1.0); }, 44, 34, 'rgba(38,90,46,0.92)');
    const bUp = mkBtn('THR+', () => { if (this.active) this._setThrottle(this.active.throttle + 0.25); }, 44, 34, 'rgba(26,62,34,0.9)');
    const bDn = mkBtn('THR-', () => { if (this.active) this._setThrottle(this.active.throttle - 0.25); }, 44, 34, 'rgba(54,48,26,0.9)');
    const bIdle = mkBtn('IDLE', () => { this._setThrottle(0.0); }, 44, 34, 'rgba(72,34,26,0.9)');
    thrBtns.append(bMax, bUp, bDn, bIdle);

    // Live Airspeed Bar (0 - 110 KTS)
    const spdWrap = document.createElement('div');
    spdWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;';
    const spdValLbl = document.createElement('div');
    spdValLbl.style.cssText = 'font:bold 10px monospace;color:#82e0ff;white-space:nowrap;';
    spdValLbl.textContent = '0 KTS';
    const spdTrack = document.createElement('div');
    spdTrack.style.cssText = 'width:22px;height:146px;background:rgba(12,18,22,0.86);border:1px solid rgba(130,224,255,0.55);border-radius:11px;position:relative;overflow:hidden;';
    const spdBar = document.createElement('div');
    spdBar.style.cssText = 'position:absolute;bottom:0;left:0;right:0;height:0%;background:#5bc8f0;border-radius:11px;';
    const toTick = document.createElement('div');
    toTick.style.cssText = 'position:absolute;bottom:43%;left:0;right:0;height:2px;background:#ffe066;pointer-events:none;';
    spdTrack.append(spdBar, toTick);
    const spdTag = document.createElement('div');
    spdTag.style.cssText = 'font:bold 9px monospace;color:#82e0ff;';
    spdTag.textContent = 'SPD';
    spdWrap.append(spdValLbl, spdTrack, spdTag);
    this.spdUi = { bar: spdBar, lbl: spdValLbl };

    // Wide Touch Throttle Slider (0% - 100%)
    const thWrap = document.createElement('div');
    thWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;';
    const thValLbl = document.createElement('div');
    thValLbl.style.cssText = 'font:bold 10px monospace;color:#78f090;';
    thValLbl.textContent = '0%';
    const thTrack = document.createElement('div');
    thTrack.style.cssText = 'width:48px;height:146px;background:rgba(14,22,16,0.88);border:2px solid rgba(120,240,144,0.65);border-radius:20px;position:relative;touch-action:none;';
    const thBar = document.createElement('div');
    thBar.style.cssText = 'position:absolute;bottom:0;left:0;right:0;height:0%;background:rgba(120,240,144,0.72);border-radius:18px;pointer-events:none;';
    const thHandle = document.createElement('div');
    thHandle.style.cssText = 'position:absolute;bottom:0%;left:50%;transform:translate(-50%,50%);width:52px;height:22px;background:#78f090;color:#101810;font:bold 9px monospace;display:flex;align-items:center;justify-content:center;border-radius:5px;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,0.65);';
    thHandle.textContent = 'THR';
    thTrack.append(thBar, thHandle);
    const thTag = document.createElement('div');
    thTag.style.cssText = 'font:bold 9px monospace;color:#78f090;';
    thTag.textContent = 'THR';
    thWrap.append(thValLbl, thTrack, thTag);
    this.thUi = { bar: thBar, handle: thHandle, lbl: thValLbl };

    const updateThrTouch = (cy) => {
      const r = thTrack.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (r.bottom - cy) / Math.max(1, r.height)));
      this._setThrottle(pct);
    };
    thTrack.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      this.thPtrId = e.pointerId;
      try { thTrack.setPointerCapture(e.pointerId); } catch (_) {}
      updateThrTouch(e.clientY);
    });
    thTrack.addEventListener('pointermove', e => {
      if (e.pointerId !== this.thPtrId) return;
      e.preventDefault(); e.stopPropagation();
      updateThrTouch(e.clientY);
    });
    const endThr = e => { if (e.pointerId === this.thPtrId) this.thPtrId = null; };
    thTrack.addEventListener('pointerup', endThr);
    thTrack.addEventListener('pointercancel', endThr);

    deck.append(thrBtns, spdWrap, thWrap);

    const btnCol = document.createElement('div');
    btnCol.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:flex-end;';

    const btnRow1 = document.createElement('div'); btnRow1.style.cssText = 'display:flex;gap:4px;';
    const rudL = mkBtn('◀RUD', () => { this.rudderInput = -1; }, 48, 36);
    const rudR = mkBtn('RUD▶', () => { this.rudderInput = 1; }, 48, 36);
    const endRud = () => { this.rudderInput = 0; };
    rudL.addEventListener('pointerup', endRud); rudL.addEventListener('pointercancel', endRud);
    rudR.addEventListener('pointerup', endRud); rudR.addEventListener('pointercancel', endRud);
    btnRow1.append(rudL, rudR);

    const btnRow2 = document.createElement('div'); btnRow2.style.cssText = 'display:flex;gap:4px;';
    this.btnGear = mkBtn('GEAR', () => this.toggleGear(), 46, 38);
    this.btnBrake = mkBtn('BRK', () => this.toggleAirBrake(), 46, 38);
    this.btnLvl = mkBtn('LVL', () => this.toggleAssist(), 46, 38);
    this.btnLvl.style.borderColor = '#78f090';
    btnRow2.append(this.btnGear, this.btnBrake, this.btnLvl);

    const btnRow3 = document.createElement('div'); btnRow3.style.cssText = 'display:flex;gap:4px;';
    this.btnCam = mkBtn('CAM', () => this.cycleCamera(), 46, 38);
    this.btnLock = mkBtn('LOCK', () => this.cycleTarget(), 46, 38);
    this.btnWpn = mkBtn('WPN', () => this.cycleWeapon(), 46, 38);
    btnRow3.append(this.btnCam, this.btnLock, this.btnWpn);

    const btnRow4 = document.createElement('div'); btnRow4.style.cssText = 'display:flex;gap:5px;';
    this.firing = false;
    this.btnFire = mkBtn('FIRE', () => {
      this.firing = true;
      this.fireWeapon();
    }, 86, 52, 'rgba(116,42,32,0.88)');
    const endFire = () => {
      this.firing = false;
      this._playGau8Audio(false);
    };
    this.btnFire.addEventListener('pointerup', endFire);
    this.btnFire.addEventListener('pointercancel', endFire);
    this.btnExit = mkBtn('EXIT', () => this.exitPilot(), 52, 52, 'rgba(64,30,26,0.9)');
    btnRow4.append(this.btnFire, this.btnExit);

    btnCol.append(btnRow1, btnRow2, btnRow3, btnRow4);
    deck.appendChild(btnCol);
    wrap.appendChild(deck);

    document.body.appendChild(wrap);
    this.hudEl = wrap;

    window.addEventListener('resize', () => {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
    });
  }

  _syncBars() {
    const jet = this.active;
    if (!jet) return;
    if (this.thUi) {
      const thPct = Math.round(Math.max(0, Math.min(1, jet.throttle)) * 100);
      this.thUi.bar.style.height = thPct + '%';
      this.thUi.bar.style.background = jet.afterburner ? '#ff8b4d' : 'rgba(120,240,144,0.72)';
      this.thUi.handle.style.bottom = thPct + '%';
      this.thUi.handle.style.background = jet.afterburner ? '#ff8b4d' : '#78f090';
      this.thUi.lbl.textContent = thPct + '%';
    }
    if (this.spdUi) {
      const kts = Math.round(jet.speed * KTS_PER_MPS);
      const spdPct = Math.max(0, Math.min(100, (kts / MAX_SPEED_KTS) * 100));
      this.spdUi.bar.style.height = spdPct + '%';
      this.spdUi.bar.style.background = kts < 45 ? '#5bc8f0' : (kts > 98 ? '#ffbe4d' : '#78f090');
      this.spdUi.lbl.textContent = kts + ' KTS';
    }
  }

  _updateJoy(cx, cy) {
    const maxR = 48;
    let dx = cx - this.joy.sx, dy = cy - this.joy.sy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
    this.joy.x = dx / maxR;
    this.joy.y = dy / maxR;
    this.joy.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  _buildHangarModal() {
    const modal = document.createElement('div');
    modal.id = 'jet-hangar-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(12,14,12,0.92);z-index:32;display:none;flex-direction:column;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f0f5e8;user-select:none;touch-action:none;';

    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:820px;max-height:92vh;background:rgba(20,24,20,0.95);border:1px solid rgba(120,240,144,0.45);border-radius:6px;display:flex;flex-direction:column;gap:8px;padding:12px;';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(120,240,144,0.3);padding-bottom:6px;';
    top.innerHTML = '<span style="font-size:12px;font-weight:700;letter-spacing:0.18em;color:#78f090;">SUPERBASE AIR WING // FLIGHT HANGAR</span>';
    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'CLOSE';
    closeBtn.style.cssText = 'background:#4c3528;border:1px solid #c2b086;color:#f7f1e3;border-radius:4px;padding:6px 14px;font:bold 11px monospace;';
    closeBtn.onclick = () => { modal.style.display = 'none'; };
    top.appendChild(closeBtn);

    const body = document.createElement('div');
    body.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:stretch;justify-content:center;overflow-y:auto;';

    const cv = document.createElement('canvas');
    cv.width = 300; cv.height = 240;
    cv.style.cssText = 'width:300px;height:240px;background:radial-gradient(circle,#283228 0%,#101510 100%);border:1px solid rgba(120,240,144,0.35);border-radius:4px;align-self:center;';

    const infoCol = document.createElement('div');
    infoCol.style.cssText = 'flex:1;min-width:240px;display:flex;flex-direction:column;gap:8px;text-align:left;font-size:11px;';

    const tabs = document.createElement('div');
    tabs.style.cssText = 'display:flex;gap:6px;';
    const mkTab = (id, txt) => {
      const b = document.createElement('button');
      b.textContent = txt;
      b.dataset.jet = id;
      b.style.cssText = 'flex:1;background:rgba(28,34,28,0.9);border:1px solid rgba(120,240,144,0.4);color:#d0ecd4;padding:8px;font:bold 11px monospace;border-radius:4px;';
      b.onclick = () => { this._selectHangarJet(id); };
      tabs.appendChild(b);
      return b;
    };
    mkTab('f16', 'F-16 FALCON');
    mkTab('f18', 'F/A-18 HORNET');
    mkTab('a10', 'A-10 WARTHOG');

    const desc = document.createElement('div');
    desc.id = 'jet-menu-desc';
    desc.style.cssText = 'line-height:1.45;color:#dde5dc;background:rgba(16,20,16,0.7);padding:8px;border-radius:4px;border:1px solid rgba(120,240,144,0.2);';

    const actRow = document.createElement('div');
    actRow.style.cssText = 'display:flex;gap:8px;margin-top:auto;';
    const btnRunway = document.createElement('button');
    btnRunway.textContent = 'DEPLOY TO RUNWAY';
    btnRunway.style.cssText = 'flex:1;background:#385e3a;border:1px solid #78f090;color:#f0ffe8;padding:10px;font:bold 11px monospace;border-radius:4px;';
    btnRunway.onclick = () => { this._deployHangarJet(this.hangarSelected, 'runway'); modal.style.display = 'none'; };

    const btnHangar = document.createElement('button');
    btnHangar.textContent = 'SPAWN IN HANGAR';
    btnHangar.style.cssText = 'flex:1;background:#2b3a4a;border:1px solid #82b8e6;color:#e8f4fc;padding:10px;font:bold 11px monospace;border-radius:4px;';
    btnHangar.onclick = () => { this._deployHangarJet(this.hangarSelected, 'hangar'); modal.style.display = 'none'; };

    actRow.append(btnRunway, btnHangar);
    infoCol.append(tabs, desc, actRow);
    body.append(cv, infoCol);
    card.append(top, body);
    modal.appendChild(card);
    document.body.appendChild(modal);

    this.hangarModal = modal;
    this.hangarCanvas = cv;
    this.hangarCtx = cv.getContext('2d');
    this.hangarSelected = 'f16';

    this.menuScene = new THREE.Scene();
    this.menuCam = new THREE.PerspectiveCamera(38, 300 / 240, 0.1, 50);
    this.menuCam.position.set(0, 3.2, 11.5);
    this.menuCam.lookAt(0, 1.2, 0);
    this.menuScene.add(new THREE.HemisphereLight(0xccddcc, 0x334433, 1.3));
    const dL = new THREE.DirectionalLight(0xfff0d0, 1.4);
    dL.position.set(5, 7, 6);
    this.menuScene.add(dL);

    this.menuJetModels = {
      f16: buildJetMesh('f16', this.shared),
      f18: buildJetMesh('f18', this.shared),
      a10: buildJetMesh('a10', this.shared)
    };
    for (const k of Object.keys(this.menuJetModels)) {
      this.menuJetModels[k].root.visible = (k === 'f16');
      this.menuScene.add(this.menuJetModels[k].root);
    }
  }
  openHangarMenu() {
    this.hangarModal.style.display = 'flex';
    this._selectHangarJet(this.hangarSelected || 'f16');
  }

  _selectHangarJet(type) {
    this.hangarSelected = type;
    const spec = JET_SPECS[type];
    for (const k of Object.keys(this.menuJetModels)) {
      this.menuJetModels[k].root.visible = (k === type);
    }
    const dEl = document.getElementById('jet-menu-desc');
    if (dEl) {
      dEl.innerHTML =
        `<b style="color:#78f090;font-size:13px;">${spec.name}</b><br>` +
        `<span style="color:#9ad4a4;">ROLE: ${spec.role}</span><br>` +
        `${spec.desc}<br><br>` +
        `MAX SPD: ${MAX_SPEED_KTS} KTS · TAKEOFF: ~3–4s · LAND: ~4–5s<br>` +
        `AGILITY: ${spec.statAgility}% · ARMOR: ${spec.statArmor}% · CAS: ${spec.statCas}%<br>` +
        `WEAPONS: ${spec.weapons.map(w => w.name + ` (${w.ammo})`).join(' · ')}`;
    }
    this.hangarModal.querySelectorAll('button[data-jet]').forEach(b => {
      b.style.borderColor = b.dataset.jet === type ? '#78f090' : 'rgba(120,240,144,0.4)';
      b.style.background = b.dataset.jet === type ? '#344634' : 'rgba(28,34,28,0.9)';
    });
  }

  _deployHangarJet(type, loc = 'runway') {
    const spec = JET_SPECS[type];
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    let spawnX, spawnZ, spawnYaw;

    if (loc === 'runway') {
      spawnX = bx - 138; spawnZ = bz - 42; spawnYaw = -Math.PI / 2;
    } else {
      spawnX = type === 'f18' ? bx - 76 : bx - 110;
      spawnZ = bz - 88; spawnYaw = Math.PI;
    }

    let jet = this.fleet.find(j => j.type === type);
    if (!jet) jet = this._spawnFleetJet(type, spawnX, spawnZ, spawnYaw);

    jet.crashed = false;
    jet.root.visible = true;
    jet.x = spawnX; jet.z = spawnZ; jet.y = getWalkHeight(spawnX, spawnZ);
    jet.vx = 0; jet.vy = 0; jet.vz = 0;
    jet.speed = 0; jet.throttle = 0; jet.afterburner = false; jet.airBrakeOpen = false;
    jet.gearDown = true; jet.gearDeploy = 1.0; jet.grounded = true; jet.takeoffGrace = 0;
    jet.pitch = 0; jet.roll = 0; jet.yaw = spawnYaw;
    jet.pitchRate = 0; jet.rollRate = 0; jet.yawRate = 0;
    jet.hp = spec.hpMax; jet.fuel = spec.fuelMax;
    jet.ammo = spec.weapons.map(w => w.ammo);
    jet.root.position.set(jet.x, jet.y, jet.z);
    jet.root.rotation.order = 'YXZ';
    jet.root.rotation.set(0, jet.yaw, 0);

    this.enterPilot(jet);
    this.cb.onToast && this.cb.onToast(`${spec.name} READY — TAP MAX OR SLIDE THR UP`);
  }

  enterPilot(jet) {
    if (!jet || jet.crashed) return false;
    this.active = jet;
    this.camMode = 1;
    this.joy.x = 0; this.joy.y = 0; this.joy.id = null;
    if (this.joy.knob) this.joy.knob.style.transform = 'translate(-50%,-50%)';
    this.kbX = 0; this.kbY = 0; this.rudderInput = 0; this._kbRudder = false;
    this.firing = false; this.thPtrId = null;
    this.hudEl.style.display = 'block';
    if (this.btnGear) this.btnGear.style.borderColor = jet.gearDown ? '#78f090' : '#456645';
    if (this.btnBrake) this.btnBrake.style.borderColor = jet.airBrakeOpen ? '#f0c452' : '#456645';
    if (this.btnLvl) this.btnLvl.style.borderColor = this.assist ? '#78f090' : '#456645';
    this._syncBars();
    this._startJetAudio(jet.type);
    this.cb.onModeChange && this.cb.onModeChange();
    return true;
  }

  exitPilot(force = false) {
    const jet = this.active;
    if (!jet) return;
    if (!force && !jet.grounded && jet.speed > 25) {
      this.cb.onToast && this.cb.onToast(`SLOW DOWN TO EXIT (${Math.round(jet.speed * KTS_PER_MPS)} KTS)`);
      return;
    }
    jet.root.visible = true;
    this.cockpitRig.visible = false;
    this.active = null;
    this.firing = false;
    this.thPtrId = null;
    this.rudderInput = 0;
    this.kbX = 0; this.kbY = 0; this._kbRudder = false;
    this.joy.x = 0; this.joy.y = 0;
    this._stopJetAudio();
    this.hudEl.style.display = 'none';
    if (this.activeCam) {
      this.activeCam.fov = 68;
      this.activeCam.rotation.z = 0;
      this.activeCam.updateProjectionMatrix();
    }
    this.cb.onModeChange && this.cb.onModeChange();
    this.cb.onToast && this.cb.onToast(`EXITED ${jet.spec.name}`);
  }

  toggleGear() {
    const jet = this.active;
    if (!jet) return;
    if (jet.grounded && jet.gearDown) {
      this.cb.onToast && this.cb.onToast('GEAR LOCKED ON GROUND — TAKE OFF FIRST');
      return;
    }
    jet.gearDown = !jet.gearDown;
    if (this.btnGear) this.btnGear.style.borderColor = jet.gearDown ? '#78f090' : '#456645';
    this.cb.onToast && this.cb.onToast(jet.gearDown ? 'LANDING GEAR: DOWN' : 'LANDING GEAR: UP');
  }

  toggleAirBrake() {
    const jet = this.active;
    if (!jet) return;
    jet.airBrakeOpen = !jet.airBrakeOpen;
    if (jet.airBrakeOpen) jet.afterburner = false;
    if (this.btnBrake) this.btnBrake.style.borderColor = jet.airBrakeOpen ? '#f0c452' : '#456645';
    this.cb.onToast && this.cb.onToast(jet.airBrakeOpen ? 'BRAKES: ON' : 'BRAKES: OFF');
  }

  toggleAssist() {
    this.assist = !this.assist;
    if (this.btnLvl) this.btnLvl.style.borderColor = this.assist ? '#78f090' : '#456645';
    this.cb.onToast && this.cb.onToast(this.assist ? 'AUTO-LEVEL: ON' : 'AUTO-LEVEL: OFF');
  }

  cycleCamera() {
    this.camMode = (this.camMode + 1) % 5;
    const names = ['COCKPIT (1ST PERSON)', 'CHASE', 'ORBIT', 'REAR', 'TARGET POD'];
    this.cb.onToast && this.cb.onToast(`CAMERA: ${names[this.camMode]}`);
  }

  cycleWeapon() {
    if (!this.active) return;
    this.active.selectedWpnIdx = (this.active.selectedWpnIdx + 1) % this.active.spec.weapons.length;
    const w = this.active.spec.weapons[this.active.selectedWpnIdx];
    this.cb.onToast && this.cb.onToast(`WPN: ${w.name} (${this.active.ammo[this.active.selectedWpnIdx]})`);
  }

  cycleTarget() {
    if (this.targets.length === 0) return;
    const curIdx = this.targets.indexOf(this.selectedTarget);
    this.selectedTarget = this.targets[(curIdx + 1) % this.targets.length];
    this.cb.onToast && this.cb.onToast(`TARGET: ${this.selectedTarget.name}`);
  }

  fireWeapon() {
    const jet = this.active;
    if (!jet || jet.crashed || jet.fireCd > 0) return;
    const wIdx = jet.selectedWpnIdx;
    const w = jet.spec.weapons[wIdx];
    if (jet.ammo[wIdx] <= 0) {
      this.cb.onToast && this.cb.onToast(`OUT OF ${w.name}!`);
      return;
    }
    jet.ammo[wIdx]--;
    jet.fireCd = w.cd;

    const p = this.projectiles.find(o => !o.active);
    if (!p) return;

    const mp = jet.muzzlePos || [0, 0, -4];
    _v1.set(mp[0], mp[1], mp[2]);
    _v1.applyEuler(jet.root.rotation);
    _v1.add(jet.root.position);
    _fwd.set(0, 0, -1).applyEuler(jet.root.rotation);

    p.active = true;
    p.type = w.kind;
    p.dmg = w.dmg;
    p.splash = w.splash;
    p.pos.copy(_v1);
    p.mesh.position.copy(_v1);

    if (w.kind === 'gun') {
      p.life = 2.4;
      p.vel.copy(_fwd).multiplyScalar(w.speed).addScaledVector(_v2.set(jet.vx, jet.vy, jet.vz), 0.7);
      p.mesh.geometry = p.bGeo; p.mesh.material = p.bMat;
      if (jet.type === 'a10') this._playGau8Audio(true);
      else this.audio.playShot && this.audio.playShot('m4');
    } else if (w.kind === 'bomb') {
      p.life = 8.0;
      p.vel.set(jet.vx, jet.vy, jet.vz).addScaledVector(_fwd, 12);
      p.mesh.geometry = p.bombGeo; p.mesh.material = p.mslMat;
    } else if (w.kind === 'missile' || w.kind === 'rocket') {
      p.life = 6.0;
      p.target = this.selectedTarget;
      p.vel.copy(_fwd).multiplyScalar(w.speed).addScaledVector(_v2.set(jet.vx, jet.vy, jet.vz), 0.8);
      p.mesh.geometry = p.mslGeo; p.mesh.material = p.mslMat;
    }
    _v3.copy(p.pos).add(p.vel);
    p.mesh.lookAt(_v3);
    p.mesh.visible = true;
  }

  _updatePhysics(jet, dt) {
    const groundY = getWalkHeight(jet.x, jet.z);
    if (jet.takeoffGrace > 0) jet.takeoffGrace = Math.max(0, jet.takeoffGrace - dt);

    const stickX = Math.max(-1, Math.min(1, this.joy.x + this.kbX));
    const stickY = Math.max(-1, Math.min(1, this.joy.y + this.kbY));

    // Smooth throttle -> speed (110 KTS max, ~3–4s takeoff, ~4–5s landing)
    let tgtSpeed = jet.throttle * MAX_SPEED_MPS;
    if (jet.airBrakeOpen) tgtSpeed = jet.grounded ? 0 : Math.min(tgtSpeed, STALL_MPS * 1.15);

    if (tgtSpeed > jet.speed) {
      const accel = jet.type === 'f16' ? 12.2 : (jet.type === 'f18' ? 11.4 : 10.2);
      jet.speed = Math.min(tgtSpeed, jet.speed + accel * dt);
    } else {
      let decel = 5.2;
      if (jet.grounded) decel = jet.airBrakeOpen ? 14.5 : (jet.throttle <= 0.12 ? 12.0 : 8.5);
      else if (jet.airBrakeOpen) decel = 9.5;
      jet.speed = Math.max(tgtSpeed, jet.speed - decel * dt);
    }
    jet.speed = Math.max(0, Math.min(MAX_SPEED_MPS, jet.speed));

    const pitchIn = -stickY; // Push UP = nose UP
    const rollIn = stickX;   // Push RIGHT = bank/turn RIGHT
    const yawIn = this.rudderInput || 0;

    let justLiftedOff = false;

    if (jet.grounded) {
      jet.roll += (0 - jet.roll) * Math.min(1, dt * 10);
      jet.rollRate = 0;
      const steerAuth = Math.min(1, jet.speed / 12);
      jet.yawRate = (-rollIn * 0.75 - yawIn * 0.95) * steerAuth;
      jet.yaw += jet.yawRate * dt;

      const canManualLift = jet.speed >= TAKEOFF_MPS && pitchIn > 0.12 && jet.throttle >= 0.4 && !jet.airBrakeOpen;
      const canAutoLift = jet.speed >= AUTO_TAKEOFF_MPS && jet.throttle >= 0.5 && !jet.airBrakeOpen;

      if (canManualLift || canAutoLift) {
        jet.grounded = false;
        jet.takeoffGrace = 1.2; // PREVENTS false touchdown snap right after lift-off!
        jet.pitch = Math.max(0.18, Math.min(0.32, pitchIn > 0.12 ? pitchIn * 0.32 : 0.18));
        jet.y = groundY + 0.85; // Clear runway cleanly right away
        justLiftedOff = true;
        this.cb.onToast && this.cb.onToast('AIRBORNE!');
      } else {
        jet.pitch += (0 - jet.pitch) * Math.min(1, dt * 8);
        jet.vy = 0;
      }
      jet.pitchRate = 0;
      jet.stall = false;
    } else {
      const turnAuthority = Math.max(0.45, Math.min(1.0, jet.speed / 28));
      const targetRoll = Math.abs(rollIn) > 0.05
        ? (-rollIn * MAX_BANK_RAD)
        : (this.assist ? 0 : jet.roll);

      const newRoll = jet.roll + (targetRoll - jet.roll) * Math.min(1, dt * 4.8);
      jet.rollRate = (newRoll - jet.roll) / Math.max(0.001, dt);
      jet.roll = Math.max(-MAX_BANK_RAD, Math.min(MAX_BANK_RAD, newRoll));

      jet.yawRate = Math.sin(jet.roll) * 0.92 * turnAuthority + (-yawIn * 0.55);
      jet.yaw += jet.yawRate * dt;

      // During takeoff grace, keep positive climb unless pilot strongly pushes down
      const minClimbPitch = jet.takeoffGrace > 0.4 ? 0.12 : -MAX_PITCH_RAD;
      const targetPitch = Math.abs(pitchIn) > 0.05
        ? (pitchIn * MAX_PITCH_RAD)
        : (this.assist ? (jet.takeoffGrace > 0.4 ? 0.16 : 0) : jet.pitch);

      jet.stall = jet.takeoffGrace <= 0 && jet.speed < STALL_MPS;
      const stallBias = jet.stall ? -0.18 : 0;
      const newPitch = jet.pitch + ((targetPitch + stallBias) - jet.pitch) * Math.min(1, dt * 3.8);
      jet.pitchRate = (newPitch - jet.pitch) / Math.max(0.001, dt);
      jet.pitch = Math.max(minClimbPitch, Math.min(MAX_PITCH_RAD, newPitch));
    }

    _euler.set(jet.pitch, jet.yaw, jet.roll, 'YXZ');
    _q1.setFromEuler(_euler);
    _fwd.set(0, 0, -1).applyQuaternion(_q1);

    jet.vx = _fwd.x * jet.speed;
    jet.vz = _fwd.z * jet.speed;
    if (!jet.grounded) {
      const sink = jet.stall ? (STALL_MPS - jet.speed) * 0.45 : 0;
      jet.vy = _fwd.y * jet.speed - sink;
      if (justLiftedOff) jet.vy = Math.max(4.5, jet.vy);
    }

    jet.x += jet.vx * dt;
    jet.z += jet.vz * dt;
    jet.y += jet.vy * dt;

    // Keep inside theater bounds
    const bound = WORLD_HALF - 180;
    if (Math.abs(jet.x) > bound || Math.abs(jet.z) > bound) {
      jet.x = Math.max(-bound, Math.min(bound, jet.x));
      jet.z = Math.max(-bound, Math.min(bound, jet.z));
      jet.yaw = Math.atan2(jet.x, jet.z);
    }

    // Ceiling cap so cities below stay crisp in fog/view distance
    if (jet.y > MAX_ALT_M) { jet.y = MAX_ALT_M; if (jet.pitch > 0) jet.pitch *= 0.85; }

    // Ground & Landing Detection (ONLY when descending and past takeoffGrace!)
    const nextGroundY = getWalkHeight(jet.x, jet.z);
    if (jet.grounded) {
      jet.y = nextGroundY;
      jet.vy = 0;
    } else if (jet.y <= nextGroundY + 0.12) {
      if (jet.takeoffGrace > 0 || jet.vy >= -0.5) {
        jet.y = Math.max(jet.y, nextGroundY + 0.15);
      } else if (jet.gearDown && jet.pitch > -0.45) {
        jet.y = nextGroundY;
        jet.grounded = true;
        jet.pitch = 0;
        jet.roll = 0;
        jet.vy = 0;
        this.cb.onToast && this.cb.onToast('TOUCHDOWN — IDLE OR BRK TO STOP');
      } else {
        jet.y = nextGroundY + 0.8;
        jet.pitch = Math.max(0.14, jet.pitch);
        jet.vy = 4.2;
        jet.hp = Math.max(10, jet.hp - 12);
        this._playBoom(false);
        this.cb.onToast && this.cb.onToast('TERRAIN HIT — DEPLOY GEAR TO LAND');
      }
    }

    // Retractable gear smoothly tucks UP into the fuselage belly
    const tgtGear = jet.gearDown ? 1.0 : 0.0;
    jet.gearDeploy += (tgtGear - jet.gearDeploy) * Math.min(1, dt * 3.0);
    if (jet.gearGroup) {
      jet.gearGroup.position.y = (1 - jet.gearDeploy) * 0.9;
      jet.gearGroup.scale.set(1, Math.max(0.05, jet.gearDeploy), 1);
      jet.gearGroup.visible = jet.gearDeploy > 0.06;
    }

    if (jet.aileronL) jet.aileronL.rotation.x = Math.max(-0.4, Math.min(0.4, jet.roll * 0.45));
    if (jet.aileronR) jet.aileronR.rotation.x = Math.max(-0.4, Math.min(0.4, -jet.roll * 0.45));
    if (jet.elevatorL) jet.elevatorL.rotation.x = Math.max(-0.35, Math.min(0.35, -jet.pitch * 0.45));
    if (jet.elevatorR) jet.elevatorR.rotation.x = Math.max(-0.35, Math.min(0.35, -jet.pitch * 0.45));
    if (jet.rudderL) jet.rudderL.rotation.y = Math.max(-0.35, Math.min(0.35, jet.yawRate * 0.35));
    if (jet.rudderR) jet.rudderR.rotation.y = Math.max(-0.35, Math.min(0.35, jet.yawRate * 0.35));

    if (jet.airBrake) jet.airBrake.rotation.x = jet.airBrakeOpen ? -0.75 : 0;
    jet.flamePhase += dt * 38;
    const showAb = jet.afterburner && jet.throttle > 0.88 && !jet.airBrakeOpen;
    if (jet.afterburners) {
      for (const ab of jet.afterburners) {
        ab.visible = showAb;
        if (showAb) ab.scale.set(1, 1 + Math.sin(jet.flamePhase) * 0.12, 1);
      }
    }

    jet.root.position.set(jet.x, jet.y, jet.z);
    jet.root.rotation.order = 'YXZ';
    jet.root.rotation.set(jet.pitch, jet.yaw, jet.roll);

    const agl = Math.max(0, jet.y - nextGroundY);
    if (agl < 18 && !jet.grounded && jet.takeoffGrace <= 0 && jet.vy < -2.5 && !jet.gearDown && this.warnCd <= 0) {
      this._playWarningBeep(true);
      this.warnCd = 0.65;
    }
  }

  _renderTargetingHud(jet) {
    const ctx = this.hudCtx;
    if (!ctx || !this.hudCanvas) return;
    const W = this.hudCanvas.width, H = this.hudCanvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!this.active) return;

    const cx = W * 0.5, cy = H * 0.5;
    ctx.strokeStyle = '#78f090';
    ctx.fillStyle = '#78f090';
    ctx.lineWidth = 1.5;
    ctx.textAlign = 'left';

    const kts = Math.round(jet.speed * KTS_PER_MPS);
    const agl = Math.max(0, Math.round(jet.y - getTerrainHeight(jet.x, jet.z)));
    const hdg = String(Math.round(((-jet.yaw * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0');
    const w = jet.spec.weapons[jet.selectedWpnIdx];

    ctx.font = 'bold 12px monospace';
    ctx.fillText(`IAS  ${kts}/${MAX_SPEED_KTS} KTS`, 16, 62);
    ctx.fillText(`ALT  ${agl} M`, 16, 80);
    ctx.fillText(`THR  ${Math.round(jet.throttle * 100)}%${jet.airBrakeOpen ? ' [BRK]' : ''}`, 16, 98);
    ctx.fillText(`GEAR ${jet.gearDown ? 'DOWN' : 'UP'}`, 16, 116);
    if (w) ctx.fillText(`WPN  ${w.name} (${jet.ammo[jet.selectedWpnIdx]})`, 16, 134);

    ctx.textAlign = 'center';
    ctx.fillText(`HDG ${hdg}°  ·  ${jet.spec.short}  ·  ${this.camMode === 0 ? 'COCKPIT' : (this.camMode === 1 ? 'CHASE' : (this.camMode === 2 ? 'ORBIT' : (this.camMode === 3 ? 'REAR' : 'TGP')))}`, cx, 42);

    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.moveTo(cx - 22, cy); ctx.lineTo(cx - 12, cy);
    ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 22, cy);
    ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy - 18);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(jet.roll);
    const pPix = jet.pitch * 260;
    ctx.beginPath();
    ctx.moveTo(-70, pPix); ctx.lineTo(-22, pPix);
    ctx.moveTo(22, pPix); ctx.lineTo(70, pPix);
    ctx.stroke();
    for (const deg of [-20, -10, 10, 20]) {
      const y = -deg * 4.5 + pPix;
      if (Math.abs(y) > 130) continue;
      ctx.beginPath();
      ctx.moveTo(-36, y); ctx.lineTo(-14, y);
      ctx.moveTo(14, y); ctx.lineTo(36, y);
      ctx.stroke();
    }
    ctx.restore();

    if (jet.stall) {
      ctx.fillStyle = '#ff3828';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('STALL — TAP MAX', cx, cy - 66);
      if (this.warnCd <= 0) { this._playWarningBeep(false); this.warnCd = 0.6; }
    } else if (agl < 26 && !jet.grounded && jet.takeoffGrace <= 0 && jet.vy < -3 && !jet.gearDown) {
      ctx.fillStyle = '#ff9933';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('PULL UP / GEAR DOWN', cx, cy - 66);
    }

    ctx.textAlign = 'left';

    this.targetTimer += 0.016;
    if (this.targetTimer > 0.45) {
      this.targetTimer = 0;
      this.targets = [];
      for (const s of SECTORS) {
        if (s.initOwner === -1 || s.owner === -1) {
          this.targets.push({
            id: s.id,
            name: `SEC ${s.id} ${s.name}`,
            x: s.fx,
            y: getTerrainHeight(s.fx, s.fz) + 2,
            z: s.fz,
            hostile: true
          });
        }
      }
      if (this.vehicles && Array.isArray(this.vehicles.list)) {
        for (const v of this.vehicles.list) {
          if (v !== jet && !v.destroyed) {
            this.targets.push({ id: v.type, name: v.spec.name, x: v.x, y: v.y + 1.2, z: v.z, hostile: false });
          }
        }
      }
    }

    if (!this.activeCam) return;
    for (const tgt of this.targets) {
      _v1.set(tgt.x, tgt.y, tgt.z).project(this.activeCam);
      if (_v1.z > 1.0 || _v1.z < -1.0) continue;
      const sx = (_v1.x * 0.5 + 0.5) * W;
      const sy = (-_v1.y * 0.5 + 0.5) * H;
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      const dist = Math.round(Math.hypot(tgt.x - jet.x, tgt.z - jet.z));
      const isLocked = (tgt === this.selectedTarget);

      ctx.strokeStyle = isLocked ? '#ffd438' : (tgt.hostile ? '#ff4242' : '#6ec2ff');
      ctx.lineWidth = isLocked ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 9); ctx.lineTo(sx + 9, sy); ctx.lineTo(sx, sy + 9); ctx.lineTo(sx - 9, sy);
      ctx.closePath(); ctx.stroke();

      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`${tgt.name} [${dist}m]`, sx + 12, sy + 4);
    }
  }

  update(dt, camera, player, keys) {
    this.warnCd = Math.max(0, this.warnCd - dt);

    if (this.hangarModal && this.hangarModal.style.display !== 'none') {
      const activeMenuM = this.menuJetModels[this.hangarSelected];
      if (activeMenuM) activeMenuM.root.rotation.y += dt * 0.65;
      if (this.renderer && this.hangarCtx) {
        this.renderer.render(this.menuScene, this.menuCam);
        this.hangarCtx.drawImage(this.renderer.domElement, 0, 0, 300, 240);
      }
    }

    if (this.active && keys) {
      this.kbY = (keys['KeyW'] ? -1 : 0) + (keys['KeyS'] ? 1 : 0);
      this.kbX = (keys['KeyD'] ? 1 : 0) + (keys['KeyA'] ? -1 : 0);
      if (keys['ShiftLeft']) this._setThrottle(this.active.throttle + dt * 0.75);
      if (keys['ControlLeft']) this._setThrottle(this.active.throttle - dt * 0.75);
      if (keys['KeyQ']) this.rudderInput = -1;
      else if (keys['KeyE']) this.rudderInput = 1;
      else if (this._kbRudder) this.rudderInput = 0;
      this._kbRudder = !!(keys['KeyQ'] || keys['KeyE']);
      if (keys['KeyG'] && !this._gPressed) { this._gPressed = true; this.toggleGear(); }
      if (!keys['KeyG']) this._gPressed = false;
      if (keys['KeyB'] && !this._bPressed) { this._bPressed = true; this.toggleAirBrake(); }
      if (!keys['KeyB']) this._bPressed = false;
      if (keys['Space']) this.fireWeapon();
    }

    if (this.active) {
      const jet = this.active;
      this._updatePhysics(jet, dt);
      this._syncBars();

      if (this.firing) this.fireWeapon();
      if (jet.fireCd > 0) jet.fireCd -= dt;

      if (this.snd.engineGain && this.snd.engineOsc && this.audio.ctx) {
        const rev = jet.speed / MAX_SPEED_MPS;
        this.snd.engineOsc.frequency.setTargetAtTime(240 + rev * 360, this.audio.ctx.currentTime, 0.08);
        this.snd.engineGain.gain.setTargetAtTime(0.035 + rev * 0.06, this.audio.ctx.currentTime, 0.08);
        this.snd.noiseGain.gain.setTargetAtTime(0.04 + rev * 0.11, this.audio.ctx.currentTime, 0.08);
        if (this.snd.abGain) this.snd.abGain.gain.setTargetAtTime(jet.afterburner ? 0.14 : 0.0, this.audio.ctx.currentTime, 0.08);
      }

      player.x = jet.x; player.y = jet.y; player.z = jet.z; player.yaw = jet.yaw;

      this.activeCam = camera;
      if (this.cockpitRig.parent !== camera) camera.add(this.cockpitRig);
      camera.rotation.order = 'YXZ';

      if (this.camMode === 0) {
        jet.root.visible = false;
        this.cockpitRig.visible = true;
        _v1.set(0, 1.55, -0.35).applyEuler(jet.root.rotation).add(jet.root.position);
        camera.position.copy(_v1);
        camera.rotation.set(jet.pitch, jet.yaw, jet.roll);
        if (Math.abs(camera.fov - 70) > 0.2) { camera.fov = 70; camera.updateProjectionMatrix(); }
      } else {
        jet.root.visible = true;
        this.cockpitRig.visible = false;

        if (this.camMode === 1) {
          _fwd.set(0, 0, 1).applyEuler(jet.root.rotation);
          _up.set(0, 1, 0).applyEuler(jet.root.rotation);
          const cd = (jet.spec.chaseDist || 14) + 1.5;
          const ch = (jet.spec.chaseH || 3.6) + 0.8;
          _v1.copy(jet.root.position).addScaledVector(_fwd, cd).addScaledVector(_up, ch);
          const camMinY = getTerrainHeight(_v1.x, _v1.z) + 1.8;
          if (_v1.y < camMinY) _v1.y = camMinY;
          camera.position.copy(_v1);
          _v2.copy(jet.root.position).addScaledVector(_up, 1.2);
          camera.lookAt(_v2);
          const targetFov = 68 + (jet.speed / MAX_SPEED_MPS) * 8;
          if (Math.abs(camera.fov - targetFov) > 0.2) { camera.fov = targetFov; camera.updateProjectionMatrix(); }
        } else if (this.camMode === 2) {
          this.orbitYaw += dt * 0.35;
          const dist = 20;
          camera.position.set(jet.x + Math.sin(this.orbitYaw) * dist, Math.max(getTerrainHeight(jet.x, jet.z) + 2, jet.y + 5.5), jet.z + Math.cos(this.orbitYaw) * dist);
          camera.lookAt(jet.root.position);
        } else if (this.camMode === 3) {
          _fwd.set(0, 0, -1).applyEuler(jet.root.rotation);
          _v1.set(0, 2.6, 5.2).applyEuler(jet.root.rotation).add(jet.root.position);
          camera.position.copy(_v1);
          _v2.copy(jet.root.position).addScaledVector(_fwd, -35);
          camera.lookAt(_v2);
        } else if (this.camMode === 4) {
          if (this.selectedTarget) {
            _v1.set(0, -1.2, -1.5).applyEuler(jet.root.rotation).add(jet.root.position);
            camera.position.copy(_v1);
            camera.lookAt(this.selectedTarget.x, this.selectedTarget.y, this.selectedTarget.z);
          } else {
            this.camMode = 1;
          }
        }
      }

      this._renderTargetingHud(jet);

      if (jet.speed > 36 && Math.abs(jet.roll) > 0.35) {
        for (const sgn of [-1, 1]) {
          _v1.set(sgn * 4.8, 1.0, 1.6).applyEuler(jet.root.rotation).add(jet.root.position);
          this.trailArr[this.trailIdx * 3] = _v1.x;
          this.trailArr[this.trailIdx * 3 + 1] = _v1.y;
          this.trailArr[this.trailIdx * 3 + 2] = _v1.z;
          this.trailIdx = (this.trailIdx + 1) % 120;
        }
        this.trailPts.geometry.attributes.position.needsUpdate = true;
      }
    }

    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }

      if (p.type === 'bomb') {
        p.vel.y -= 9.81 * dt;
      } else if (p.type === 'missile' && p.target) {
        _v1.set(p.target.x - p.pos.x, p.target.y - p.pos.y, p.target.z - p.pos.z).normalize();
        p.vel.lerp(_v1.multiplyScalar(180), Math.min(1, dt * 4.5));
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      _v2.copy(p.pos).add(p.vel);
      p.mesh.lookAt(_v2);

      const gy = getTerrainHeight(p.pos.x, p.pos.z);
      if (p.pos.y <= gy + 0.1) {
        p.active = false; p.mesh.visible = false;
        this._playBoom(p.splash > 5);
        if (this.world.damageStructure) this.world.damageStructure(p.pos.x, gy, p.pos.z, p.splash, p.dmg);
        if (this.squad.applyAreaDamage) this.squad.applyAreaDamage(p.pos.x, gy, p.pos.z, p.splash, p.dmg, player.x, player.z);
        this.vehicles.checkBulletHit(p.pos.x, gy, p.pos.z, p.dmg, false);
      }
    }
  }
}
