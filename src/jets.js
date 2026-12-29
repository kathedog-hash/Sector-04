import * as THREE from 'three';
import { JET_SPECS, createJetSharedMaterials, buildJetMesh } from './jetModels.js';
import { getTerrainHeight, getWalkHeight, SUPERBASE, SECTORS } from './world.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();

export class JetManager {
  constructor(scene, world, audio, squad, vehicles, callbacks) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.squad = squad;
    this.vehicles = vehicles;
    this.cb = callbacks || {};

    this.shared = createJetSharedMaterials();
    this.active = null;       // Active piloted jet object
    this.camMode = 1;         // 0: Cockpit, 1: Chase, 2: Orbit, 3: Rear, 4: Target Pod
    this.orbitYaw = 0;
    this.orbitPitch = 0.2;

    // Flight assistance toggle (auto-level wings & pitch assist)
    this.assist = true;

    // Air-to-Ground targeting
    this.targets = [];
    this.selectedTarget = null;
    this.targetTimer = 0;

    // Projectile & FX Pools
    this.projectiles = [];
    this.fx = [];
    this.contrails = [];
    this._initPools();

    // Spawn 3 default aircraft on the Southwest Superbase Flight Line
    this.fleet = [];
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    // Hangar 1: F-16
    this._spawnFleetJet('f16', bx - 110, bz - 88, 0);
    // Hangar 2: F/A-18
    this._spawnFleetJet('f18', bx - 76, bz - 88, 0);
    // Runway Threshold Ready-Pad: A-10
    this._spawnFleetJet('a10', bx - 138, bz - 42, -Math.PI / 2);

    // Audio nodes
    this.snd = {
      engineOsc: null,
      engineGain: null,
      noiseSrc: null,
      noiseGain: null,
      roarFilter: null,
      abGain: null,
      gauSrc: null,
      gauGain: null
    };

    // Build Touchscreen UI, War Thunder HUD canvas, and 3D Hangar Menu
    this._buildFlightHud();
    this._buildHangarModal();
  }

  _initPools() {
    // 60 pooled projectiles (bullets, bombs, rockets, missiles)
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
        trailClock: 0, bGeo, bombGeo, mslGeo, bMat, mslMat
      });
    }

    // 40 pooled explosion & smoke puffs
    const fGeo = new THREE.DodecahedronGeometry(0.7, 0);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({ color: 0x9a8b6e, transparent: true, opacity: 0.65, depthWrite: false }));
      m.visible = false;
      this.scene.add(m);
      this.fx.push({ active: false, mesh: m, vy: 0, life: 0, maxLife: 1, grow: 2, startOp: 0.65 });
    }

    // Wingtip contrail ribbon points
    const cGeo = new THREE.BufferGeometry();
    const cCount = 120;
    const pos = new Float32Array(cCount * 3);
    cGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cMat = new THREE.PointsMaterial({ color: 0xeff5fa, size: 1.8, transparent: true, opacity: 0.45, depthWrite: false });
    this.trailPts = new THREE.Points(cGeo, cMat);
    this.trailPts.frustumCulled = false;
    this.scene.add(this.trailPts);
    this.trailArr = pos;
    this.trailIdx = 0;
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
      gearDeploy: 1.0, wingFold: 0, canopyOpen: 0,
      pitch: 0, roll: 0, yaw,
      pitchRate: 0, rollRate: 0, yawRate: 0,
      grounded: true, crashed: false, hp: spec.hpMax, fuel: spec.fuelMax,
      selectedWpnIdx: 0, ammo: spec.weapons.map(w => w.ammo), fireCd: 0,
      flamePhase: 0, stall: false
    };
    this.fleet.push(jet);
    return jet;
  }

  // --- AUDIO SYNTHESIS ENGINE (Jet turbines, afterburners, GAU-8 BRRRT) ---
  _startJetAudio(type) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    this._stopJetAudio();

    // Turbine whine oscillator
    const osc = ctx.createOscillator();
    osc.type = type === 'a10' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(type === 'a10' ? 240 : 380, ctx.currentTime);
    const og = ctx.createGain(); og.gain.value = 0.0001;
    osc.connect(og); og.connect(ctx.destination);
    osc.start();
    this.snd.engineOsc = osc;
    this.snd.engineGain = og;

    // Jet exhaust roar (bandpass noise)
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = buf; nSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = type === 'a10' ? 210 : 320;
    bp.Q.value = 0.75;
    const ng = ctx.createGain(); ng.gain.value = 0.0001;
    nSrc.connect(bp); bp.connect(ng); ng.connect(ctx.destination);
    nSrc.start();
    this.snd.noiseSrc = nSrc;
    this.snd.noiseGain = ng;
    this.snd.roarFilter = bp;

    // Afterburner rumble layer
    const abG = ctx.createGain(); abG.gain.value = 0.0;
    const abLp = ctx.createBiquadFilter(); abLp.type = 'lowpass'; abLp.frequency.value = 110;
    const abSrc = ctx.createBufferSource(); abSrc.buffer = buf; abSrc.loop = true;
    abSrc.connect(abLp); abLp.connect(abG); abG.connect(ctx.destination);
    abSrc.start();
    this.snd.abGain = abG;
    this.snd.abSrc = abSrc;
  }

  _stopJetAudio() {
    for (const k of ['engineOsc', 'noiseSrc', 'abSrc', 'gauSrc']) {
      if (this.snd[k]) { try { this.snd[k].stop(); this.snd[k].disconnect(); } catch (_) {} this.snd[k] = null; }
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
      if (this.snd.gauGain) {
        this.snd.gauGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
        setTimeout(() => {
          if (this.snd.gauSrc) { try { this.snd.gauSrc.stop(); } catch (_) {} this.snd.gauSrc = null; }
        }, 120);
      }
      return;
    }
    if (this.snd.gauSrc) return;
    // Continuous 30mm Gatling "BRRRT" buzz
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 4.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.48, ctx.currentTime);
    const lfo = ctx.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 65; // ~3900 RPM frequency
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.35;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination);
    s.start(); lfo.start();
    this.snd.gauSrc = s;
    this.snd.gauGain = g;
  }

  _playWarningBeep(isPullUp = false) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(isPullUp ? 880 : 540, t);
    o.frequency.setValueAtTime(isPullUp ? 1180 : 420, t + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.18);
  }

  _playBoom(isHeavy) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf; if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = isHeavy ? 260 : 520;
    const g = ctx.createGain(); g.gain.setValueAtTime(isHeavy ? 0.68 : 0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.9 : 0.4));
    s.connect(lp); lp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + (isHeavy ? 0.95 : 0.45));
  }

  // --- TOUCHSCREEN FLIGHT HUD & WAR THUNDER TARGETING CANVAS ---
  _buildFlightHud() {
    const wrap = document.createElement('div');
    wrap.id = 'jet-hud';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;z-index:18;font-family:monospace;color:#78f090;user-select:none;touch-action:none;';

    // War Thunder Air-To-Ground Target / HUD Canvas
    const cv = document.createElement('canvas');
    cv.id = 'jet-wt-canvas';
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    this.hudCanvas = cv;
    this.hudCtx = cv.getContext('2d');
    wrap.appendChild(cv);

    // Left analog stick zone (pitch/roll)
    const joyZone = document.createElement('div');
    joyZone.id = 'jet-joy-zone';
    joyZone.style.cssText = 'position:absolute;left:max(20px,env(safe-area-inset-left));bottom:max(24px,env(safe-area-inset-bottom));width:130px;height:130px;border-radius:50%;background:rgba(18,22,18,0.42);border:1px solid rgba(120,240,144,0.35);pointer-events:auto;touch-action:none;';
    const joyKnob = document.createElement('div');
    joyKnob.style.cssText = 'position:absolute;left:50%;top:50%;width:48px;height:48px;transform:translate(-50%,-50%);border-radius:50%;background:rgba(120,240,144,0.45);border:1px solid #78f090;';
    joyZone.appendChild(joyKnob);
    wrap.appendChild(joyZone);

    this.joy = { id: null, sx: 0, sy: 0, x: 0, y: 0, knob: joyKnob };
    joyZone.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (this.joy.id !== null) return;
      this.joy.id = e.pointerId; joyZone.setPointerCapture(e.pointerId);
      const r = joyZone.getBoundingClientRect(); this.joy.sx = r.left + r.width / 2; this.joy.sy = r.top + r.height / 2;
      this._updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', e => { if (e.pointerId === this.joy.id) { e.preventDefault(); this._updateJoy(e.clientX, e.clientY); } });
    const endJoy = e => {
      if (e.pointerId === this.joy.id) {
        this.joy.id = null; this.joy.x = 0; this.joy.y = 0;
        joyKnob.style.transform = 'translate(-50%,-50%)';
      }
    };
    joyZone.addEventListener('pointerup', endJoy); joyZone.addEventListener('pointercancel', endJoy);

    // Right control deck (Throttle slider, Rudder pedals, Weapons, Gear, Camera)
    const deck = document.createElement('div');
    deck.style.cssText = 'position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));display:flex;gap:8px;align-items:flex-end;pointer-events:auto;';

    // Throttle vertical touch track
    const thTrack = document.createElement('div');
    thTrack.style.cssText = 'width:38px;height:140px;background:rgba(18,22,18,0.72);border:1px solid rgba(120,240,144,0.42);border-radius:19px;position:relative;touch-action:none;';
    const thBar = document.createElement('div');
    thBar.style.cssText = 'position:absolute;bottom:0;left:0;right:0;height:0%;background:rgba(120,240,144,0.65);border-radius:19px;transition:height 0.08s;';
    const thHandle = document.createElement('div');
    thHandle.style.cssText = 'position:absolute;bottom:0%;left:50%;transform:translate(-50%,50%);width:46px;height:24px;background:#78f090;color:#121812;font:bold 9px monospace;display:flex;align-items:center;justify-content:center;border-radius:4px;';
    thHandle.textContent = 'THR';
    thTrack.append(thBar, thHandle);
    deck.appendChild(thTrack);
    this.thUi = { bar: thBar, handle: thHandle };

    const updateThrTouch = (cy) => {
      const r = thTrack.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (r.bottom - cy) / r.height));
      if (this.active) {
        this.active.throttle = pct;
        if (pct >= 0.96) this.active.afterburner = true;
        else if (pct < 0.88) this.active.afterburner = false;
      }
    };
    thTrack.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); thTrack.setPointerCapture(e.pointerId); updateThrTouch(e.clientY); });
    thTrack.addEventListener('pointermove', e => { if (e.buttons) updateThrTouch(e.clientY); });

    // Buttons cluster (Fire, Weapon Swap, Lock, Rudder, Gear, Brake, Cam, Exit)
    const btnCol = document.createElement('div');
    btnCol.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:flex-end;';

    const btnRow1 = document.createElement('div'); btnRow1.style.cssText = 'display:flex;gap:4px;';
    const mkBtn = (txt, fn, w = 48, h = 42, color = 'rgba(18,24,18,0.78)') => {
      const b = document.createElement('button');
      b.textContent = txt;
      b.style.cssText = `width:${w}px;height:${h}px;background:${color};border:1px solid rgba(120,240,144,0.48);color:#dcf8e0;font:bold 10px monospace;border-radius:6px;touch-action:none;padding:2px;`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(b); });
      return b;
    };

    const rudL = mkBtn('◀RUD', () => { this.rudderInput = -1; }, 44, 38);
    const rudR = mkBtn('RUD▶', () => { this.rudderInput = 1; }, 44, 38);
    const endRud = () => { this.rudderInput = 0; };
    rudL.addEventListener('pointerup', endRud); rudL.addEventListener('pointercancel', endRud);
    rudR.addEventListener('pointerup', endRud); rudR.addEventListener('pointercancel', endRud);
    btnRow1.append(rudL, rudR);

    const btnRow2 = document.createElement('div'); btnRow2.style.cssText = 'display:flex;gap:4px;';
    this.btnGear = mkBtn('GEAR', () => this.toggleGear(), 44, 38);
    this.btnBrake = mkBtn('BRK', () => this.toggleAirBrake(), 44, 38);
    this.btnAb = mkBtn('A/B', () => this.toggleAfterburner(), 44, 38);
    btnRow2.append(this.btnGear, this.btnBrake, this.btnAb);

    const btnRow3 = document.createElement('div'); btnRow3.style.cssText = 'display:flex;gap:4px;';
    this.btnCam = mkBtn('CAM', () => this.cycleCamera(), 44, 38);
    this.btnLock = mkBtn('LOCK', () => this.cycleTarget(), 44, 38);
    this.btnWpn = mkBtn('WPN', () => this.cycleWeapon(), 44, 38);
    btnRow3.append(this.btnCam, this.btnLock, this.btnWpn);

    const btnRow4 = document.createElement('div'); btnRow4.style.cssText = 'display:flex;gap:5px;';
    this.btnFire = mkBtn('FIRE', () => this.fireWeapon(), 84, 52, 'rgba(110,42,32,0.82)');
    this.btnExit = mkBtn('EXIT', () => this.exitPilot(), 50, 52, 'rgba(64,30,26,0.85)');
    btnRow4.append(this.btnFire, this.btnExit);

    btnCol.append(btnRow1, btnRow2, btnRow3, btnRow4);
    deck.appendChild(btnCol);
    wrap.appendChild(deck);

    // Continuous fire hold
    this.firing = false;
    this.btnFire.addEventListener('pointerdown', () => { this.firing = true; });
    const endFire = () => {
      this.firing = false;
      this._playGau8Audio(false);
    };
    this.btnFire.addEventListener('pointerup', endFire);
    this.btnFire.addEventListener('pointercancel', endFire);

    document.body.appendChild(wrap);
    this.hudEl = wrap;

    window.addEventListener('resize', () => {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
    });
  }

  _updateJoy(cx, cy) {
    const maxR = 48;
    let dx = cx - this.joy.sx, dy = cy - this.joy.sy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
    this.joy.x = dx / maxR; // roll
    this.joy.y = dy / maxR; // pitch
    this.joy.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  // --- 3D AIRCRAFT HANGAR SELECTION MENU ---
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

    // 3D Preview Canvas for selected jet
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

    // 3D scene for hangar menu preview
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
        `SPEED: ${spec.statSpeed}% · AGILITY: ${spec.statAgility}%<br>` +
        `ARMOR: ${spec.statArmor}% · CAS FIREPOWER: ${spec.statCas}%<br>` +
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
      spawnX = bx - 138; spawnZ = bz - 42; spawnYaw = -Math.PI / 2; // Threshold lined up along 260m paved runway
    } else {
      spawnX = type === 'f18' ? bx - 76 : bx - 110;
      spawnZ = bz - 88; spawnYaw = 0; // Inside hangar facing apron
    }

    // Reuse existing fleet instance or spawn fresh
    let jet = this.fleet.find(j => j.type === type && !j.crashed);
    if (!jet) jet = this._spawnFleetJet(type, spawnX, spawnZ, spawnYaw);

    jet.x = spawnX; jet.z = spawnZ; jet.y = getWalkHeight(spawnX, spawnZ);
    jet.vx = 0; jet.vy = 0; jet.vz = 0;
    jet.speed = 0; jet.throttle = 0; jet.afterburner = false; jet.airBrakeOpen = false;
    jet.gearDown = true; jet.gearDeploy = 1.0; jet.grounded = true;
    jet.pitch = 0; jet.roll = 0; jet.yaw = spawnYaw;
    jet.hp = spec.hpMax; jet.fuel = spec.fuelMax;
    jet.ammo = spec.weapons.map(w => w.ammo);
    jet.root.position.set(jet.x, jet.y, jet.z);
    jet.root.rotation.set(0, jet.yaw, 0);

    this.enterPilot(jet);
    this.cb.onToast && this.cb.onToast(`${spec.name} DEPLOYED — READY FOR TAKEOFF`);
  }

  enterPilot(jet) {
    if (!jet || jet.crashed) return false;
    this.active = jet;
    this.camMode = 1;
    this.hudEl.style.display = 'block';
    this._startJetAudio(jet.type);
    return true;
  }

  exitPilot() {
    const jet = this.active; if (!jet) return;
    if (!jet.grounded && jet.speed > 18) {
      this.cb.onToast && this.cb.onToast(`CANNOT EXIT IN FLIGHT (${Math.round(jet.speed * 1.94)} KTS)`);
      return;
    }
    this.active = null;
    this._stopJetAudio();
    this.hudEl.style.display = 'none';
    this.cb.onToast && this.cb.onToast(`EXITED ${jet.spec.name}`);
  }

  toggleGear() {
    if (!this.active) return;
    this.active.gearDown = !this.active.gearDown;
    this.btnGear.style.borderColor = this.active.gearDown ? '#78f090' : '#456645';
    this.cb.onToast && this.cb.onToast(this.active.gearDown ? 'LANDING GEAR: DOWN' : 'LANDING GEAR: UP');
  }

  toggleAirBrake() {
    if (!this.active) return;
    this.active.airBrakeOpen = !this.active.airBrakeOpen;
    this.btnBrake.style.borderColor = this.active.airBrakeOpen ? '#f0c452' : '#456645';
  }

  toggleAfterburner() {
    if (!this.active) return;
    this.active.afterburner = !this.active.afterburner;
    this.btnAb.style.borderColor = this.active.afterburner ? '#ff7244' : '#456645';
  }

  cycleCamera() {
    this.camMode = (this.camMode + 1) % 5;
    const names = ['COCKPIT', 'CHASE', 'ORBIT', 'REAR', 'TARGET POD'];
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

    // Transform muzzle / hardpoint release coordinate into world space
    _v1.set(jet.muzzlePos[0], jet.muzzlePos[1], jet.muzzlePos[2]);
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
      // Inherit aircraft forward momentum with ballistic drop
      p.vel.set(jet.vx, jet.vy, jet.vz).addScaledVector(_fwd, 15);
      p.mesh.geometry = p.bombGeo; p.mesh.material = p.mslMat;
    } else if (w.kind === 'missile' || w.kind === 'rocket') {
      p.life = 6.0;
      p.target = this.selectedTarget;
      p.vel.copy(_fwd).multiplyScalar(w.speed).addScaledVector(_v2.set(jet.vx, jet.vy, jet.vz), 0.85);
      p.mesh.geometry = p.mslGeo; p.mesh.material = p.mslMat;
    }
    p.mesh.lookAt(p.pos.clone().add(p.vel));
    p.mesh.visible = true;
  }

  // --- AERODYNAMICS & FLIGHT PHYSICS ENGINE ---
  _updatePhysics(jet, dt) {
    const sp = jet.spec;
    const groundY = getWalkHeight(jet.x, jet.z);

    // Engine acceleration, afterburner, and air brake drag
    let tgtSpeed = jet.throttle * (jet.afterburner ? sp.maxSpd * sp.abMult : sp.cruiseSpd);
    if (jet.airBrakeOpen) tgtSpeed *= 0.65;
    if (jet.gearDown) tgtSpeed = Math.min(tgtSpeed, sp.cruiseSpd * 0.75);

    const accelRate = jet.throttle > 0.05 ? sp.accel : sp.accel * 0.55;
    jet.speed += (tgtSpeed - jet.speed) * Math.min(1, dt * (accelRate / sp.cruiseSpd));

    // Dynamic flight control authority scaled by dynamic pressure
    const dynPres = Math.max(0.15, Math.min(1.25, jet.speed / sp.cruiseSpd));
    const pitchIn = -this.joy.y; // Up pushes nose down, down pulls nose up
    const rollIn = this.joy.x;
    const yawIn = this.rudderInput || 0;

    jet.pitchRate += (pitchIn * sp.pitchRate * dynPres - jet.pitchRate) * Math.min(1, dt * 7);
    jet.rollRate += (rollIn * sp.rollRate * dynPres - jet.rollRate) * Math.min(1, dt * 8);
    jet.yawRate += (-yawIn * sp.turnRate * dynPres - jet.yawRate) * Math.min(1, dt * 6);

    // Flight assistance: auto-wings level when stick released
    if (this.assist && Math.abs(rollIn) < 0.08 && !jet.grounded) {
      jet.rollRate += (-jet.roll * 1.8 - jet.rollRate) * Math.min(1, dt * 4);
    }

    // Lift calculation: L = Cl * V^2
    const stall = jet.speed < sp.stallSpd && !jet.grounded;
    jet.stall = stall;
    const liftFactor = stall ? Math.max(0.1, jet.speed / sp.stallSpd) : 1.0;
    const grav = 9.81;

    // Update orientation from pitch/roll/yaw rates
    jet.pitch += jet.pitchRate * dt;
    jet.roll += jet.rollRate * dt;
    jet.yaw += jet.yawRate * dt;

    _q1.setFromEuler(new THREE.Euler(jet.pitch, jet.yaw, jet.roll, 'YXZ'));
    _fwd.set(0, 0, -1).applyQuaternion(_q1);
    _up.set(0, 1, 0).applyQuaternion(_q1);

    if (jet.grounded) {
      // Ground roll / taxi physics
      jet.vy = 0;
      jet.vx = _fwd.x * jet.speed;
      jet.vz = _fwd.z * jet.speed;
      jet.roll = 0; jet.pitch = 0;

      // Lift-off when exceeding takeoff speed with back-stick
      if (jet.speed > sp.stallSpd * 1.15 && pitchIn > 0.25) {
        jet.grounded = false;
        this.cb.onToast && this.cb.onToast('AIRBORNE');
      }
    } else {
      // 3D Aerodynamic Velocity
      const thrust = jet.speed;
      const lift = Math.cos(jet.roll) * Math.cos(jet.pitch) * grav * liftFactor;
      jet.vx = _fwd.x * thrust;
      jet.vz = _fwd.z * thrust;
      jet.vy += (lift - grav + _fwd.y * thrust * 0.45) * dt;

      // Stall nose-drop
      if (stall) jet.pitch += 0.42 * dt;
    }

    jet.x += jet.vx * dt;
    jet.z += jet.vz * dt;
    jet.y += jet.vy * dt;

    // Ground Touchdown & Landing Detection
    if (jet.y <= groundY + 0.08) {
      const vertImpact = -jet.vy;
      jet.y = groundY;
      jet.vy = 0;
      if (!jet.grounded) {
        if (!jet.gearDown || vertImpact > 8.5) {
          // Crash explosion
          jet.crashed = true;
          this._playBoom(true);
          this.cb.onToast && this.cb.onToast('AIRCRAFT DESTROYED');
          this.exitPilot();
        } else {
          jet.grounded = true;
          this.cb.onToast && this.cb.onToast('TOUCHDOWN');
        }
      }
    }

    // Retractable Landing Gear & Control Surfaces Animations
    const tgtGear = jet.gearDown ? 1.0 : 0.0;
    jet.gearDeploy += (tgtGear - jet.gearDeploy) * Math.min(1, dt * 2.5);
    jet.gearGroup.scale.set(1, jet.gearDeploy, 1);
    jet.gearGroup.visible = jet.gearDeploy > 0.05;

    // Animate control surfaces
    if (jet.aileronL) jet.aileronL.rotation.x = -jet.rollRate * 0.22;
    if (jet.aileronR) jet.aileronR.rotation.x = jet.rollRate * 0.22;
    if (jet.elevatorL) jet.elevatorL.rotation.x = jet.pitchRate * 0.25;
    if (jet.elevatorR) jet.elevatorR.rotation.x = jet.pitchRate * 0.25;
    if (jet.rudderL) jet.rudderL.rotation.y = jet.yawRate * 0.28;
    if (jet.rudderR) jet.rudderR.rotation.y = jet.yawRate * 0.28;

    // Airbrake & Afterburner Flames
    if (jet.airBrake) jet.airBrake.rotation.x = jet.airBrakeOpen ? -0.75 : 0;
    jet.flamePhase += dt * 38;
    const showAb = jet.afterburner && jet.throttle > 0.8;
    for (const ab of jet.afterburners) {
      ab.visible = showAb;
      if (showAb) ab.scale.set(1, 1 + Math.sin(jet.flamePhase) * 0.12, 1);
    }

    jet.root.position.set(jet.x, jet.y, jet.z);
    jet.root.rotation.order = 'YXZ';
    jet.root.rotation.set(jet.pitch, jet.yaw, jet.roll);
  }

  // --- WAR THUNDER AIR-TO-GROUND TARGETING DISPLAY ---
  _renderTargetingHud(jet) {
    const ctx = this.hudCtx;
    const W = this.hudCanvas.width, H = this.hudCanvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!this.active) return;

    const cx = W * 0.5, cy = H * 0.5;
    ctx.strokeStyle = '#78f090';
    ctx.fillStyle = '#78f090';
    ctx.lineWidth = 1.5;

    // Speed in Knots, Altitude in Meters, Throttle %
    const kts = Math.round(jet.speed * 1.9438);
    const agl = Math.max(0, Math.round(jet.y - getTerrainHeight(jet.x, jet.z)));
    const hdg = String(Math.round(((-jet.yaw * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0');

    ctx.font = 'bold 13px monospace';
    ctx.fillText(`IAS  ${kts} KTS`, cx - 180, cy - 35);
    ctx.fillText(`ALT  ${agl} M`, cx + 110, cy - 35);
    ctx.fillText(`THR  ${Math.round(jet.throttle * 100)}%${jet.afterburner ? ' [AB]' : ''}`, cx - 180, cy - 15);
    ctx.fillText(`HDG  ${hdg}°`, cx - 30, 42);

    // Flight Path Vector (Circle with wings indicating true velocity vector)
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.moveTo(cx - 24, cy); ctx.lineTo(cx - 14, cy);
    ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy - 20);
    ctx.stroke();

    // Pitch ladder lines
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-jet.roll);
    const pPix = jet.pitch * 320;
    for (const deg of [-30, -20, -10, 10, 20, 30]) {
      const y = -deg * 5.2 - pPix;
      if (Math.abs(y) > 160) continue;
      ctx.beginPath();
      ctx.moveTo(-45, y); ctx.lineTo(-15, y);
      ctx.moveTo(15, y); ctx.lineTo(45, y);
      ctx.stroke();
      ctx.fillText(String(Math.abs(deg)), 50, y + 4);
    }
    ctx.restore();

    // Warning text overlays
    if (jet.stall) {
      ctx.fillStyle = '#ff3828';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('STALL', cx, cy - 70);
      this._playWarningBeep(false);
    } else if (agl < 38 && !jet.grounded && jet.vy < -4) {
      ctx.fillStyle = '#ff7b2b';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PULL UP', cx, cy - 70);
      this._playWarningBeep(true);
    }

    // Refresh candidate ground targets (enemy cities, vehicles)
    this.targetTimer += 0.016;
    if (this.targetTimer > 0.4) {
      this.targetTimer = 0;
      this.targets = [];
      for (const s of SECTORS) {
        if (s.initOwner === -1 || s.owner === -1) {
          this.targets.push({ id: s.id, name: `SEC ${s.id} ${s.name}`, x: s.fx, y: GROUND_Y + 2, z: s.fz, hostile: true });
        }
      }
      for (const v of this.vehicles.list) {
        if (v !== jet && !v.destroyed) {
          this.targets.push({ id: v.type, name: v.spec.name, x: v.x, y: v.y + 1.2, z: v.z, hostile: false });
        }
      }
    }

    // War Thunder Diamond Target Boxes & Aiming CCIP Pip
    for (const tgt of this.targets) {
      _v1.set(tgt.x, tgt.y, tgt.z).project(this.activeCam || this.scene);
      if (_v1.z > 1.0) continue; // Behind camera
      const sx = (_v1.x * 0.5 + 0.5) * W;
      const sy = (-_v1.y * 0.5 + 0.5) * H;
      const dist = Math.round(Math.hypot(tgt.x - jet.x, tgt.z - jet.z));
      const isLocked = (tgt === this.selectedTarget);

      ctx.strokeStyle = isLocked ? '#ffd438' : (tgt.hostile ? '#ff4242' : '#6ec2ff');
      ctx.lineWidth = isLocked ? 2.5 : 1.5;
      // Diamond box
      ctx.beginPath();
      ctx.moveTo(sx, sy - 10); ctx.lineTo(sx + 10, sy); ctx.lineTo(sx, sy + 10); ctx.lineTo(sx - 10, sy);
      ctx.closePath(); ctx.stroke();

      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`${tgt.name} [${dist}m]`, sx + 14, sy + 4);
    }
  }

  update(dt, camera, player, keys) {
    // Menu preview rotation
    if (this.hangarModal && this.hangarModal.style.display !== 'none') {
      const activeMenuM = this.menuJetModels[this.hangarSelected];
      if (activeMenuM) activeMenuM.root.rotation.y += dt * 0.65;
      this.renderer.render(this.menuScene, this.menuCam);
      this.hangarCtx.drawImage(this.renderer.domElement, 0, 0, 300, 240);
    }

    // Keyboard support for flight controls
    if (this.active && keys) {
      if (keys['KeyW']) this.joy.y = -1;
      else if (keys['KeyS']) this.joy.y = 1;
      if (keys['KeyA']) this.joy.x = -1;
      else if (keys['KeyD']) this.joy.x = 1;
      if (keys['ShiftLeft']) this.active.throttle = Math.min(1.0, this.active.throttle + dt * 0.85);
      if (keys['ControlLeft']) this.active.throttle = Math.max(0.0, this.active.throttle - dt * 0.85);
      if (keys['KeyQ']) this.rudderInput = -1;
      else if (keys['KeyE']) this.rudderInput = 1;
      else if (!this.rudderInput) this.rudderInput = 0;
      if (keys['KeyG'] && !this._gPressed) { this._gPressed = true; this.toggleGear(); }
      if (!keys['KeyG']) this._gPressed = false;
      if (keys['KeyB'] && !this._bPressed) { this._bPressed = true; this.toggleAirBrake(); }
      if (!keys['KeyB']) this._bPressed = false;
      if (keys['Space']) this.fireWeapon();
    }

    // Update active jet flight dynamics
    if (this.active) {
      const jet = this.active;
      this._updatePhysics(jet, dt);

      if (this.firing) this.fireWeapon();
      if (jet.fireCd > 0) jet.fireCd -= dt;

      // Update Audio Engine parameters
      if (this.snd.engineGain && this.snd.engineOsc) {
        const rev = jet.speed / jet.spec.maxSpd;
        this.snd.engineOsc.frequency.setTargetAtTime(320 + rev * 480, this.audio.ctx.currentTime, 0.08);
        this.snd.engineGain.gain.setTargetAtTime(0.045 + rev * 0.08, this.audio.ctx.currentTime, 0.08);
        this.snd.noiseGain.gain.setTargetAtTime(0.06 + rev * 0.14, this.audio.ctx.currentTime, 0.08);
        if (this.snd.abGain) this.snd.abGain.gain.setTargetAtTime(jet.afterburner ? 0.22 : 0.0, this.audio.ctx.currentTime, 0.08);
      }

      // Sync player coordinates to jet
      player.x = jet.x; player.y = jet.y; player.z = jet.z; player.yaw = jet.yaw;

      // 5 Camera Modes
      this.activeCam = camera;
      if (this.camMode === 0) {
        // Cockpit
        _v1.set(jet.spec.cockpitEye[0], jet.spec.cockpitEye[1], jet.spec.cockpitEye[2]);
        _v1.applyEuler(jet.root.rotation).add(jet.root.position);
        camera.position.copy(_v1);
        camera.rotation.copy(jet.root.rotation);
        camera.fov = 65; camera.updateProjectionMatrix();
      } else if (this.camMode === 1) {
        // Chase
        _fwd.set(0, 0, 1).applyEuler(jet.root.rotation);
        _up.set(0, 1, 0).applyEuler(jet.root.rotation);
        const cd = jet.spec.chaseDist + (jet.afterburner ? 3.5 : 0);
        camera.position.copy(jet.root.position).addScaledVector(_fwd, cd).addScaledVector(_up, jet.spec.chaseH);
        camera.lookAt(jet.root.position.clone().addScaledVector(_up, 1.2));
        camera.fov = 68 + (jet.speed / jet.spec.maxSpd) * 14; camera.updateProjectionMatrix();
      } else if (this.camMode === 2) {
        // Orbit
        const dist = 22;
        camera.position.set(jet.x + Math.sin(this.orbitYaw) * dist, jet.y + 6.0, jet.z + Math.cos(this.orbitYaw) * dist);
        camera.lookAt(jet.root.position);
      } else if (this.camMode === 3) {
        // Rear Camera
        _fwd.set(0, 0, -1).applyEuler(jet.root.rotation);
        camera.position.copy(jet.root.position).add(new THREE.Vector3(0, 2.5, 4.5).applyEuler(jet.root.rotation));
        camera.lookAt(jet.root.position.clone().addScaledVector(_fwd, -35));
      } else if (this.camMode === 4) {
        // Target Pod
        if (this.selectedTarget) {
          camera.position.copy(jet.root.position).add(new THREE.Vector3(0, -1.2, -1.5).applyEuler(jet.root.rotation));
          camera.lookAt(this.selectedTarget.x, this.selectedTarget.y, this.selectedTarget.z);
        } else {
          this.camMode = 1;
        }
      }

      this._renderTargetingHud(jet);

      // Wingtip Contrails at High-G / High-Speed
      if (jet.speed > 80 && Math.abs(jet.pitchRate) > 0.8) {
        for (const sgn of [-1, 1]) {
          _v1.set(sgn * 4.8, 1.2, 1.8).applyEuler(jet.root.rotation).add(jet.root.position);
          this.trailArr[this.trailIdx * 3] = _v1.x;
          this.trailArr[this.trailIdx * 3 + 1] = _v1.y;
          this.trailArr[this.trailIdx * 3 + 2] = _v1.z;
          this.trailIdx = (this.trailIdx + 1) % 40;
        }
        this.trailPts.geometry.attributes.position.needsUpdate = true;
      }
    }

    // Update In-Flight Projectiles (Gun, JDAM Bombs, Mavericks, Hydras)
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }

      const p0x = p.pos.x, p0y = p.pos.y, p0z = p.pos.z;
      if (p.type === 'bomb') {
        p.vel.y -= 9.81 * dt; // Ballistic gravity drop
      } else if (p.type === 'missile' && p.target) {
        // Guided Maverick proportional navigation
        _v1.set(p.target.x - p.pos.x, p.target.y - p.pos.y, p.target.z - p.pos.z).normalize();
        p.vel.lerp(_v1.multiplyScalar(240), Math.min(1, dt * 4.5));
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      _v2.copy(p.pos).add(p.vel);
      p.mesh.lookAt(_v2);

      // Ground & Structure Collision Detection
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
