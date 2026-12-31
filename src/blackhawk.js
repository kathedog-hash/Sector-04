import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SUPERBASE } from './world.js';
import { buildBlackHawkMesh, buildHelipad } from './blackhawkModel.js';

const SPAWN_X = SUPERBASE.helipadX, SPAWN_Z = SUPERBASE.helipadZ;
const MAX_AIRSPEED = 48.2; // 90-95 knots cruise (~93.7 KTS!)

const SEATS = [
  { label: 'PILOT', type: 'pilot', lx: 0.54, ly: 1.58, lz: -1.52 },
  { label: 'COPILOT', type: 'copilot', lx: -0.54, ly: 1.58, lz: -1.52 },
  { label: 'CABIN L1', type: 'pax', lx: -0.66, ly: 1.48, lz: -0.20 },
  { label: 'CABIN R1', type: 'pax', lx: 0.66, ly: 1.48, lz: -0.20 },
  { label: 'CABIN L2', type: 'pax', lx: -0.66, ly: 1.48, lz: 0.28 },
  { label: 'CABIN R2', type: 'pax', lx: 0.66, ly: 1.48, lz: 0.28 },
  { label: 'CABIN L3', type: 'pax', lx: -0.66, ly: 1.48, lz: 0.76 },
  { label: 'CABIN R3', type: 'pax', lx: 0.66, ly: 1.48, lz: 0.76 },
  { label: 'REAR L', type: 'pax', lx: -0.52, ly: 1.48, lz: 1.56 },
  { label: 'REAR C', type: 'pax', lx: 0, ly: 1.48, lz: 1.56 },
  { label: 'REAR R', type: 'pax', lx: 0.52, ly: 1.48, lz: 1.56 }
];

export class BlackHawkManager {
  constructor(scene, world, audio, squad, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.squad = squad; this.cb = callbacks;
    this.spec = { name: 'UH-60 BLACK HAWK', radius: 4.5 };
    this.trunk = { ammoCrates: 6, rockets: 4, medkits: 4 };

    this.model = buildBlackHawkMesh();
    const gy = getWalkHeight(SPAWN_X, SPAWN_Z);
    buildHelipad(scene, SPAWN_X, gy, SPAWN_Z);

    this.x = SPAWN_X; this.y = gy; this.z = SPAWN_Z;
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = -Math.PI / 2; this.yawVel = 0; this.pitch = 0; this.roll = 0;
    this.active = false; this.seatIdx = 0; this.thirdPerson = true; this.grounded = true;
    this.camYawOff = 0; this.camPitchOff = 0; this.lookActive = false;

    this.engOn = false; this.eng1Rpm = 0; this.eng2Rpm = 0; this.rotorRpm = 0;
    this.eng1Temp = 28; this.eng2Temp = 28;
    this.collective = 0.08; this.fuel = 100; this.lightsOn = false;
    this.doorsOpen = false; this.doorAmt = 0;
    this.slingAttached = false; this.slingSwingX = 0; this.slingSwingZ = 0; this.slingVelX = 0; this.slingVelZ = 0;
    this.hoistOut = false; this.hoistLen = 0;
    this.rotorAngle = 0; this.tailAngle = 0; this.strobeClock = 0; this.gaugeClock = 0; this.washClock = 0; this.smokeClock = 0;
    this.destroyed = false;

    this._eye = new THREE.Vector3();
    this._activeWashCount = 0;
    this._lastHudTxt = '';
    this._keyLatch = {};

    // AI Extraction State Machine (DUSTOFF-1)
    this.extractState = 'IDLE'; // 'IDLE' | 'ENROUTE' | 'LANDED' | 'RTB'
    this.extractTarget = { x: SPAWN_X, z: SPAWN_Z, label: 'SUPERBASE' };
    this.extractEta = 0;
    this.autoBoardTimer = 0;

    this.dmg = { hull: 100, mainRotor: 100, tailRotor: 100, eng1: 100, eng2: 100, fuel: 100, hydraulics: 100, gear: 100, elec: 100 };
    this.occupants = new Array(SEATS.length).fill(null);

    this.model.root.position.set(this.x, this.y, this.z);
    this.model.root.rotation.order = 'YXZ';
    this.model.root.rotation.y = this.yaw;
    scene.add(this.model.root);

    this.washFx = [];
    const pGeo = new THREE.OctahedronGeometry(0.68, 0);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xa69470, transparent: true, opacity: 0.42, depthWrite: false }));
      m.visible = false; scene.add(m);
      this.washFx.push({ active: false, mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }

    this.rushSrc = null; this.rushGain = null;
    this.chopSrc = null; this.chopGain = null; this.chopLfo = null; this.chopLfoG = null;

    this.input = { colUp: false, colDn: false };
    this._clearInputs = () => { this.input.colUp = false; this.input.colDn = false; };
    window.addEventListener('blur', this._clearInputs);
    document.addEventListener('visibilitychange', this._clearInputs);

    this._buildHud();
    this._drawGauges();
  }

  _isLzSafe(tx, tz) {
    const gy = getWalkHeight(tx, tz);
    if (gy < 0.2) return false;
    for (const [ox, oz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) {
      if (Math.abs(getWalkHeight(tx + ox, tz + oz) - gy) > 2.2) return false;
    }
    if (this.world.queryColliders) {
      const cols = this.world.queryColliders(tx, tz, 6.2);
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.maxY <= gy + 0.9 || c.minY > gy + 5.0) continue;
        if (tx + 4.8 > c.minX && tx - 4.8 < c.maxX && tz + 4.8 > c.minZ && tz - 4.8 < c.maxZ) return false;
      }
    }
    return true;
  }

  dispatchExtraction(tx, tz, label = 'RED SMOKE LZ') {
    if (this.destroyed) {
      this.cb.onToast('UH-60 DESTROYED — RESPAWN AT SUPERBASE HELIPAD');
      return false;
    }
    if (this.active && this.seatIdx === 0) {
      this.cb.onToast('EXIT PILOT SEAT OR SWITCH TO CABIN FOR AI EXTRACT');
      return false;
    }
    if (!this._isLzSafe(tx, tz)) {
      this.cb.onToast('DUSTOFF-1: LZ BLOCKED/UNSAFE — DROP SMOKE IN CLEAR SPOT!');
      return false;
    }
    this.extractState = 'ENROUTE';
    this.extractTarget = { x: tx, z: tz, label };
    this.engOn = true;
    this.doorsOpen = false;
    this.extractEta = Math.max(8, Math.hypot(tx - this.x, tz - this.z) / 42);
    this.cb.onToast(`DUSTOFF-1 DISPATCHED TO ${label} · ETA ${Math.ceil(this.extractEta)}s`);
    return true;
  }

  requestExtractTakeoff(destX = SPAWN_X, destZ = SPAWN_Z) {
    if (this.destroyed) return false;
    this.extractState = 'RTB';
    this.extractTarget = { x: destX, z: destZ, label: 'SUPERBASE HELIPAD' };
    this.engOn = true;
    this.doorsOpen = false;
    if (this.active && this.seatIdx === 0) {
      const prev = this.seatIdx; this.seatIdx = 2;
      this.occupants[2] = 'player'; this.occupants[prev] = null;
      this.thirdPerson = true;
    }
    this.cb.onToast('DUSTOFF-1: LIFTING OFF — EN ROUTE TO SUPERBASE');
    return true;
  }

  getExtractStatus() {
    return {
      state: this.extractState,
      eta: this.extractEta,
      targetX: this.extractTarget.x,
      targetZ: this.extractTarget.z,
      label: this.extractTarget.label
    };
  }

  respawnAtHelipad() {
    this.dismountSquad();
    this.active = false;
    this.extractState = 'IDLE'; this.extractEta = 0;
    this.occupants.fill(null);
    this.hudEl.style.display = 'none';
    this._stopAudio();
    this._clearInputs();
    this.x = SPAWN_X; this.z = SPAWN_Z; this.y = getWalkHeight(SPAWN_X, SPAWN_Z);
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = -Math.PI / 2; this.yawVel = 0; this.pitch = 0; this.roll = 0;
    this.grounded = true; this.engOn = false; this.eng1Rpm = 0; this.eng2Rpm = 0; this.rotorRpm = 0;
    this.collective = 0.08; this.fuel = 100; this.destroyed = false;
    this.lightsOn = false; this.slingAttached = false; this.hoistOut = false; this.doorsOpen = false;
    this.model.searchCone.visible = false; this.model.slingPivot.visible = false;
    const defBorder = 'rgba(200,185,145,0.55)';
    if (this.btnEng) this.btnEng.style.borderColor = defBorder;
    if (this.btnLts) this.btnLts.style.borderColor = defBorder;
    if (this.btnHook) this.btnHook.style.borderColor = defBorder;
    if (this.btnHoist) this.btnHoist.style.borderColor = defBorder;
    for (const k of Object.keys(this.dmg)) this.dmg[k] = 100;
    this.trunk = { ammoCrates: 6, rockets: 4, medkits: 4 };
    this.model.root.position.set(this.x, this.y, this.z);
    this.model.root.rotation.set(0, this.yaw, 0);
    this.cb.onToast('FRESH UH-60 BLACK HAWK READY ON HELIPAD');
  }

  _getSurfaceY(x, z, refY) {
    let sy = getWalkHeight(x, z);
    if (this.world.getRoofHeight) {
      const rh = this.world.getRoofHeight(x, z, refY);
      if (rh > sy) sy = rh;
    }
    return sy;
  }

  _buildHud() {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;z-index:25;font-family:monospace;color:#f0e6cc;user-select:none;';
    const btnCss = 'pointer-events:auto;background:rgba(20,24,20,0.78);border:1px solid rgba(200,185,145,0.55);color:#f0e6cc;border-radius:10px;font:bold 11px monospace;padding:8px 10px;touch-action:none;cursor:pointer;';

    const top = document.createElement('div');
    top.style.cssText = 'position:absolute;top:98px;left:50%;transform:translateX(-50%);background:rgba(16,20,16,0.76);border:1px solid rgba(190,178,136,0.45);padding:4px 10px;border-radius:6px;font-size:10px;white-space:nowrap;';
    this.hudStats = top;

    const row = document.createElement('div');
    row.style.cssText = 'position:absolute;top:132px;right:44px;display:flex;flex-wrap:wrap;gap:5px;max-width:215px;justify-content:flex-end;';
    const mkBtn = (txt, fn) => {
      const b = document.createElement('button'); b.textContent = txt; b.style.cssText = btnCss + 'padding:6px 8px;font-size:10px;';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      row.appendChild(b); return b;
    };
    this.btnEng = mkBtn('ENG', () => this.toggleEngines());
    this.btnDoor = mkBtn('DOOR', () => this.toggleDoors());
    this.btnHook = mkBtn('HOOK', () => this.toggleSling());
    this.btnHoist = mkBtn('HOIST', () => this.toggleHoist());
    this.btnLts = mkBtn('LTS', () => this.toggleLights());
    mkBtn('RTB', () => this.requestExtractTakeoff(SPAWN_X, SPAWN_Z));
    mkBtn('CAM', () => { this.thirdPerson = !this.thirdPerson; });
    mkBtn('SEAT', () => this.switchSeat());
    mkBtn('DSMT', () => this.dismountSquad());
    mkBtn('EXIT', () => this._requestExit && this._requestExit());

    const pad = document.createElement('div');
    pad.style.cssText = 'position:absolute;bottom:118px;right:44px;display:flex;flex-direction:column;gap:12px;';
    const mkHold = (txt, key) => {
      const b = document.createElement('button'); b.textContent = txt; b.style.cssText = btnCss + 'width:76px;height:54px;font-size:13px;';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (b.setPointerCapture) b.setPointerCapture(e.pointerId); this.input[key] = true; b.style.background = 'rgba(110,138,88,0.88)'; });
      const off = e => { if (e) e.stopPropagation(); this.input[key] = false; b.style.background = 'rgba(20,24,20,0.78)'; };
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
      pad.appendChild(b);
    };
    mkHold('UP ▲', 'colUp');
    mkHold('DN ▼', 'colDn');
    this.colPad = pad;

    wrap.append(top, row, pad);
    document.body.appendChild(wrap);
    this.hudEl = wrap;
  }

  _startAudio() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || this.chopSrc) return;

    const rSrc = ctx.createBufferSource(); rSrc.buffer = buf; rSrc.loop = true;
    const rBp = ctx.createBiquadFilter(); rBp.type = 'bandpass'; rBp.frequency.value = 320; rBp.Q.value = 0.9;
    const rG = ctx.createGain(); rG.gain.value = 0.0001;
    rSrc.connect(rBp); rBp.connect(rG); rG.connect(ctx.destination);
    rSrc.start();
    this.rushSrc = rSrc; this.rushGain = rG;

    const cSrc = ctx.createBufferSource(); cSrc.buffer = buf; cSrc.loop = true;
    const cLp = ctx.createBiquadFilter(); cLp.type = 'lowpass'; cLp.frequency.value = 115;
    const cG = ctx.createGain(); cG.gain.value = 0.0001;
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 6.0;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.0;
    lfo.connect(lfoG); lfoG.connect(cG.gain);
    cSrc.connect(cLp); cLp.connect(cG); cG.connect(ctx.destination);
    cSrc.start(); lfo.start();
    this.chopSrc = cSrc; this.chopGain = cG; this.chopLfo = lfo; this.chopLfoG = lfoG;
  }

  _stopAudio() {
    for (const n of [this.rushSrc, this.chopSrc, this.chopLfo]) {
      if (n) { try { n.stop(); n.disconnect(); } catch (_) {} }
    }
    this.rushSrc = null; this.rushGain = null;
    this.chopSrc = null; this.chopGain = null; this.chopLfo = null; this.chopLfoG = null;
  }

  _playBeep(freq = 640, dur = 0.14) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.055, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }

  findNearestEnterable(px, pz) {
    if (this.destroyed || this.active) return null;
    return Math.hypot(px - this.x, pz - this.z) < 6.8 ? this : null;
  }

  _boardNearbyTroops(maxDist = 26) {
    let boarded = 0;
    for (const u of this.squad.units) {
      if (u.team !== 0 || !u.alive || u.inVehicle || u.recruitable) continue;
      if (Math.hypot(u.x - this.x, u.z - this.z) < maxDist) {
        const idx = this.occupants.indexOf(null, 2);
        if (idx >= 0) { this.occupants[idx] = u; u.inVehicle = this; u.root.visible = true; boarded++; }
      }
    }
    return boarded;
  }

  enter(player, onExitCb) {
    if (this.destroyed) return false;
    const wasExtract = this.extractState === 'LANDED';
    this.active = true;
    this.seatIdx = wasExtract ? 2 : 0;
    this.occupants[this.seatIdx] = 'player';
    this.thirdPerson = true; this._requestExit = onExitCb;
    this.camYawOff = 0; this.camPitchOff = 0; this.yawVel = 0;
    this._lastHudTxt = ''; this._keyLatch = {};
    this._clearInputs();
    const boarded = this._boardNearbyTroops(26);
    this.doorsOpen = true;
    this.hudEl.style.display = 'block';
    this._startAudio();
    if (wasExtract) {
      this.cb.onToast(`BOARDED DUSTOFF-1 (+${boarded} TROOPS) — TAP RTB / [K] OR [R] SEAT`);
    } else {
      this.extractState = 'IDLE'; this.extractEta = 0;
      this.cb.onToast(boarded > 0 ? `UH-60 — ${boarded} TROOPS BOARDED · ENG [X]` : 'UH-60 — ENG [X] TO START');
    }
    return true;
  }

  exit(player) {
    if (!this.active) return false;
    const surfY = this._getSurfaceY(this.x, this.z, this.y + 0.8);
    const agl = this.y - surfY;
    if (agl > 5.5) { this.cb.onToast('DESCEND BELOW 5M OVER LZ TO EXIT (' + Math.round(agl) + 'M)'); return false; }
    this.active = false; this.occupants[this.seatIdx] = null;
    const ex = this.x - Math.cos(this.yaw) * 2.8, ez = this.z + Math.sin(this.yaw) * 2.8;
    player.x = ex; player.z = ez; player.y = this._getSurfaceY(ex, ez, this.y + 1.0); player.vy = 0; player.grounded = true;
    this.dismountSquad();
    this._clearInputs();
    this.hudEl.style.display = 'none';
    this._stopAudio();
    this.cb.onToast('EXITED UH-60 BLACK HAWK');
    return true;
  }

  dismountSquad() {
    const surfY = this._getSurfaceY(this.x, this.z, this.y + 0.8);
    const agl = this.y - surfY;
    if (agl > 10.5) { this.cb.onToast('TOO HIGH TO DROP TROOPS (' + Math.round(agl) + 'M)'); return; }
    let cnt = 0;
    for (let i = 0; i < this.occupants.length; i++) {
      const occ = this.occupants[i]; if (!occ || occ === 'player') continue;
      const side = (i % 2 === 0 ? -1 : 1) * 2.4, back = ((i % 4) - 1.5) * 0.85;
      let tx = this.x + Math.cos(this.yaw) * side + Math.sin(this.yaw) * back;
      let tz = this.z - Math.sin(this.yaw) * side + Math.cos(this.yaw) * back;
      const ty = this._getSurfaceY(tx, tz, this.y + 1.0);
      if (this.world.queryColliders) {
        const cols = this.world.queryColliders(tx, tz, 1.2);
        for (const c of cols) {
          if (ty > c.maxY - 0.1 || ty + 1.4 < c.minY) continue;
          if (tx >= c.minX - 0.5 && tx <= c.maxX + 0.5 && tz >= c.minZ - 0.5 && tz <= c.maxZ + 0.5) { tx = this.x; tz = this.z; break; }
        }
      }
      occ.x = tx; occ.z = tz; occ.y = this._getSurfaceY(tx, tz, this.y + 1.0);
      occ.inVehicle = null; occ.root.visible = true;
      occ.body.position.y = 0; occ.root.position.set(occ.x, occ.y, occ.z);
      this.occupants[i] = null; cnt++;
    }
    if (cnt > 0) this.cb.onToast((agl > 2.2 ? 'AIR ASSAULT DROP (' : 'TROOPS DISMOUNTED (') + cnt + ')');
  }

  switchSeat() {
    const prev = this.seatIdx, next = (prev + 1) % SEATS.length;
    const swap = this.occupants[next];
    this.occupants[next] = 'player'; this.occupants[prev] = swap && swap !== 'player' ? swap : null;
    this.seatIdx = next;
    if (next <= 1) {
      this.extractState = 'IDLE'; this.extractEta = 0;
      this.thirdPerson = false;
    }
    this.cb.onToast('SEAT: ' + SEATS[next].label);
  }

  toggleEngines() {
    if (this.destroyed || this.fuel <= 0) { this.cb.onToast('NO FUEL / AIRCRAFT DISABLED'); return; }
    this.engOn = !this.engOn;
    this._playBeep(this.engOn ? 720 : 380, 0.14);
    this.btnEng.style.borderColor = this.engOn ? '#8cd46c' : 'rgba(200,185,145,0.55)';
    this.cb.onToast(this.engOn ? 'TURBINES SPOOLING UP...' : 'ENGINES SHUTTING DOWN');
  }
  toggleDoors() {
    this.doorsOpen = !this.doorsOpen; this._playBeep(280, 0.14);
    this.cb.onToast(this.doorsOpen ? 'CABIN DOORS: OPEN' : 'CABIN DOORS: CLOSED');
  }
  toggleLights() {
    this.lightsOn = !this.lightsOn; this.model.searchCone.visible = this.lightsOn;
    this.btnLts.style.borderColor = this.lightsOn ? '#f2d974' : 'rgba(200,185,145,0.55)';
    this.cb.onToast(this.lightsOn ? 'SEARCHLIGHT & NAV LIGHTS: ON' : 'LIGHTS: OFF');
  }
  toggleSling() {
    this.slingAttached = !this.slingAttached; this.model.slingPivot.visible = this.slingAttached;
    this.btnHook.style.borderColor = this.slingAttached ? '#e0aa52' : 'rgba(200,185,145,0.55)';
    this.cb.onToast(this.slingAttached ? 'SLING CARGO ATTACHED (+850 KG)' : 'SLING CARGO RELEASED');
  }
  toggleHoist() {
    this.hoistOut = !this.hoistOut; if (this.hoistOut && !this.doorsOpen) this.doorsOpen = true;
    this.btnHoist.style.borderColor = this.hoistOut ? '#7ac6e6' : 'rgba(200,185,145,0.55)';
    this.cb.onToast(this.hoistOut ? 'RESCUE HOIST DEPLOYED' : 'RESCUE HOIST RETRACTED');
  }

  aimLook(dx, dy) {
    this.camYawOff = Math.max(-1.6, Math.min(1.6, this.camYawOff - dx));
    this.camPitchOff = Math.max(-0.55, Math.min(0.45, this.camPitchOff - dy));
    this.lookActive = true;
  }

  checkBulletHit(x, y, z, dmg, fromEnemy) {
    if (!fromEnemy || this.destroyed) return false;
    if (Math.hypot(x - this.x, z - this.z) > 3.2 || y < this.y || y > this.y + 3.2) return false;
    this.dmg.hull = Math.max(0, this.dmg.hull - dmg * 0.16);
    const r = Math.random();
    if (r < 0.08) this.dmg.eng1 = Math.max(0, this.dmg.eng1 - dmg * 0.22);
    else if (r < 0.16) this.dmg.eng2 = Math.max(0, this.dmg.eng2 - dmg * 0.22);
    else if (r < 0.22) this.dmg.tailRotor = Math.max(0, this.dmg.tailRotor - dmg * 0.25);
    else if (r < 0.28) this.dmg.mainRotor = Math.max(0, this.dmg.mainRotor - dmg * 0.18);
    if (this.dmg.hull <= 0) {
      this.destroyed = true; this.engOn = false; this.extractState = 'IDLE';
      this.cb.onToast('BLACK HAWK CRITICAL DAMAGE — AUTOROTATE!');
    }
    return true;
  }

  _spawnWash(x, y, z, color, vx, vy, vz, life) {
    const p = this.washFx.find(o => !o.active) || this.washFx[0];
    if (!p.active) this._activeWashCount++;
    p.active = true; p.life = life; p.maxLife = life; p.vx = vx; p.vy = vy; p.vz = vz;
    p.mesh.visible = true; p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(0.8);
    p.mesh.material.color.setHex(color); p.mesh.material.opacity = 0.36;
  }

  _latchKey(keys, code, fn) {
    if (keys[code]) {
      if (!this._keyLatch[code]) { this._keyLatch[code] = true; fn(); }
    } else {
      this._keyLatch[code] = false;
    }
  }

  _drawGauges() {
    const ctx = this.model.gaugeCtx;
    ctx.fillStyle = '#111411'; ctx.fillRect(0, 0, 256, 128);
    ctx.save(); ctx.translate(64, 52); ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.clip();
    ctx.rotate(-this.roll * 1.4); ctx.translate(0, -this.pitch * 48);
    ctx.fillStyle = '#2d5c82'; ctx.fillRect(-50, -50, 100, 50);
    ctx.fillStyle = '#6e5232'; ctx.fillRect(-50, 0, 100, 50);
    ctx.strokeStyle = '#efe8d0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#6f7c6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(64, 52, 32, 0, Math.PI * 2); ctx.stroke();
    const spdKts = Math.round(Math.hypot(this.vx, this.vz) * 1.9438);
    const agl = Math.max(0, Math.round(this.y - this._getSurfaceY(this.x, this.z, this.y + 0.5)));
    const hdg = String(Math.round(((-this.yaw * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0');
    ctx.fillStyle = '#6ef290'; ctx.font = 'bold 14px monospace';
    ctx.fillText('RPM ' + Math.round(this.rotorRpm) + '%', 112, 26);
    ctx.fillText('KTS ' + spdKts, 112, 46);
    ctx.fillText('ALT ' + agl + 'M', 112, 66);
    ctx.fillText('HDG ' + hdg, 112, 86);
    ctx.fillStyle = this.fuel < 20 ? '#ff5544' : '#e8d47c';
    ctx.fillText('FUEL ' + Math.round(this.fuel) + '%', 16, 112);
    ctx.fillStyle = this.engOn ? '#6ef290' : '#ff7b52';
    ctx.fillText('E1:' + Math.round(this.eng1Temp) + 'C E2:' + Math.round(this.eng2Temp) + 'C', 112, 112);
    this.model.gaugeTex.needsUpdate = true;
  }

  _updateAiExtraction(dt, groundY) {
    const tx = this.extractTarget.x, tz = this.extractTarget.z;
    const dx = tx - this.x, dz = tz - this.z;
    const dist = Math.hypot(dx, dz);

    if (this.extractState === 'LANDED') {
      this.extractEta = 0;
      this.engOn = true;
      this.doorsOpen = true;
      this.rotorRpm = Math.max(this.rotorRpm, 88);
      this.autoBoardTimer += dt;
      if (this.autoBoardTimer >= 1.2) {
        this.autoBoardTimer = 0;
        const b = this._boardNearbyTroops(24);
        if (b > 0) this.cb.onToast(`DUSTOFF-1: +${b} SOLDIER(S) BOARDED`);
      }
      return;
    }

    this.engOn = true;
    this.rotorRpm = Math.min(100, this.rotorRpm + dt * 32);
    this.doorsOpen = false;
    const cruiseAlt = Math.max(groundY, getWalkHeight(tx, tz)) + 44;
    const targetSpd = dist > 110 ? 45.5 : Math.max(4.5, dist * 0.40);
    this.extractEta = Math.max(1, dist / Math.max(12, targetSpd) + (dist < 110 ? 4 : 8));

    const tgtYaw = Math.atan2(-dx, -dz);
    let diff = tgtYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (dist > 8) this.yaw += diff * Math.min(1, dt * 2.4);

    if (this.rotorRpm > 55) {
      this.grounded = false;
      const ux = dist > 0.5 ? dx / dist : 0, uz = dist > 0.5 ? dz / dist : 0;
      const wantVx = ux * targetSpd, wantVz = uz * targetSpd;
      this.vx += (wantVx - this.vx) * Math.min(1, dt * 2.2);
      this.vz += (wantVz - this.vz) * Math.min(1, dt * 2.2);
      const tgtAlt = dist > 65 ? cruiseAlt : (getWalkHeight(tx, tz) + Math.max(0, (dist - 8) * 0.65));
      const wantVy = Math.max(-9.0, Math.min(9.0, (tgtAlt - this.y) * 1.15));
      this.vy += (wantVy - this.vy) * Math.min(1, dt * 3.0);

      this.pitch = -Math.min(0.28, Math.hypot(this.vx, this.vz) / 140);
      this.roll = Math.max(-0.26, Math.min(0.26, -diff * 0.45));

      this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;

      const destGround = this._getSurfaceY(tx, tz, this.y + 1.0);
      if (dist < 9.5 && this.y <= destGround + 1.1) {
        this.x = tx; this.z = tz; this.y = destGround;
        this.vx = 0; this.vy = 0; this.vz = 0; this.pitch = 0; this.roll = 0;
        this.grounded = true; this.doorsOpen = true;
        if (this.extractState === 'ENROUTE') {
          this.extractState = 'LANDED'; this.extractEta = 0;
          this.cb.onToast('DUSTOFF-1: ON THE GROUND AT LZ — BOARD NOW!');
        } else {
          this.extractState = 'IDLE'; this.extractEta = 0;
          this.engOn = false;
          if (!this.active) this.dismountSquad();
          this.cb.onToast('DUSTOFF-1: ARRIVED AT SUPERBASE HELIPAD!');
        }
      }
    }
  }

  update(dt, cycFwd, cycRight, keys, camera, player) {
    const m = this.model;
    m.root.visible = true;

    // Fast idle skip when parked off on the helipad with no active smoke/wash
    if (!this.active && this.grounded && !this.engOn && this.rotorRpm < 1 && this.extractState === 'IDLE' && this._activeWashCount === 0 && !this.destroyed) {
      return;
    }

    const prevY = this.y;
    const groundY = this._getSurfaceY(this.x, this.z, prevY + 0.5);
    const agl = Math.max(0, this.y - groundY);

    if (this.active && keys) {
      this._latchKey(keys, 'KeyR', () => this.switchSeat());
      this._latchKey(keys, 'KeyU', () => this.dismountSquad());
      this._latchKey(keys, 'KeyK', () => this.requestExtractTakeoff(SPAWN_X, SPAWN_Z));
    }

    const isAiFlying = this.extractState !== 'IDLE' && (!this.active || this.seatIdx > 1);
    if (isAiFlying) {
      this._updateAiExtraction(dt, groundY);
    } else {
      const atServicePad = Math.hypot(this.x - SPAWN_X, this.z - SPAWN_Z) < 18 || (this.squad.isCapturedFobNear && this.squad.isCapturedFobNear(this.x, this.z, 26));
      if (this.grounded && !this.engOn && this.rotorRpm < 12 && atServicePad) {
        if (this.fuel < 99.5 || this.dmg.hull < 99.5) {
          this.fuel = 100;
          for (const k of Object.keys(this.dmg)) this.dmg[k] = 100;
          this.trunk = { ammoCrates: 6, rockets: 4, medkits: 4 };
          this.destroyed = false;
          if (this.active) this.cb.onToast('UH-60 REFUELED, SERVICED & CARGO RESTOCKED');
        }
      }

      const eng1Cap = this.dmg.eng1 > 10 ? (0.4 + 0.6 * (this.dmg.eng1 / 100)) : 0;
      const eng2Cap = this.dmg.eng2 > 10 ? (0.4 + 0.6 * (this.dmg.eng2 / 100)) : 0;
      const tgt1 = this.engOn && this.fuel > 0 ? 100 * eng1Cap : 0;
      const tgt2 = this.engOn && this.fuel > 0 ? 100 * eng2Cap : 0;
      this.eng1Rpm += (tgt1 - this.eng1Rpm) * Math.min(1, dt * (this.engOn ? 0.6 : 0.35));
      this.eng2Rpm += (tgt2 - this.eng2Rpm) * Math.min(1, dt * (this.engOn ? 0.6 : 0.35));
      this.eng1Temp += ((28 + this.eng1Rpm * 6.4) - this.eng1Temp) * Math.min(1, dt * 0.6);
      this.eng2Temp += ((28 + this.eng2Rpm * 6.4) - this.eng2Temp) * Math.min(1, dt * 0.6);

      const maxAvailRpm = Math.min(100, (this.eng1Rpm + this.eng2Rpm) * 0.64);
      const tgtRotor = this.engOn && this.fuel > 0 ? maxAvailRpm : 0;
      this.rotorRpm += (tgtRotor - this.rotorRpm) * Math.min(1, dt * (tgtRotor > this.rotorRpm ? 0.48 : 0.16));

      let colInput = 0;
      let pedalYaw = 0;
      const cF = this.active && this.seatIdx <= 1 ? cycFwd : 0;
      const cTurn = this.active && this.seatIdx <= 1 ? cycRight : 0;
      if (this.active && this.seatIdx <= 1) {
        if (this.input.colUp || keys['Space']) colInput += 1;
        if (this.input.colDn || keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyZ'] || keys['KeyC']) colInput -= 1;
        if (keys['KeyQ']) pedalYaw -= 1;
        if (keys['KeyE']) pedalYaw += 1;
      }

      if (colInput !== 0) this.collective = Math.max(0.05, Math.min(1.0, this.collective + colInput * 0.72 * dt));
      else if (!this.grounded && this.rotorRpm > 72) {
        this.collective += (0.51 - this.collective) * Math.min(1, dt * 0.85);
      }

      let pax = 0; for (const o of this.occupants) if (o) pax++;
      const weight = 1.0 + pax * 0.016 + (this.slingAttached ? 0.16 : 0);
      const groundEffect = 1.0 + Math.max(0, (10 - agl) / 10) * 0.28;
      const rotorEff = (this.rotorRpm / 100) * (this.rotorRpm / 100) * (0.55 + 0.45 * (this.dmg.mainRotor / 100));
      const liftAcc = (this.collective * 22.0 * rotorEff * groundEffect) / weight;
      const gravity = 9.81;

      const tgtPitch = this.grounded ? 0 : (-cF * 0.34);
      const tgtRoll = this.grounded ? 0 : (-cTurn * 0.36);
      this.pitch += (tgtPitch - this.pitch) * Math.min(1, dt * 4.5);
      this.roll += (tgtRoll - this.roll) * Math.min(1, dt * 4.5);

      const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
      const fwdThrust = -Math.sin(this.pitch) * liftAcc * 4.1;
      const ax = -sinY * fwdThrust;
      const az = -cosY * fwdThrust;
      const ay = Math.cos(this.pitch) * Math.cos(this.roll) * liftAcc - gravity;

      if (!this.grounded || ay > 0.35) {
        this.grounded = false;
        this.vx += ax * dt; this.vz += az * dt; this.vy += ay * dt;
        const drag = Math.pow(0.74, dt);
        this.vx *= drag; this.vz *= drag; this.vy *= Math.pow(0.65, dt);
        const hSpd = Math.hypot(this.vx, this.vz);
        if (hSpd > MAX_AIRSPEED) { this.vx = (this.vx / hSpd) * MAX_AIRSPEED; this.vz = (this.vz / hSpd) * MAX_AIRSPEED; }

        const tailAuth = 0.45 + 0.55 * (this.dmg.tailRotor / 100);
        const yawInput = Math.max(-1.2, Math.min(1.2, cTurn + pedalYaw * 0.85));
        const tgtYawVel = -yawInput * 1.38 * tailAuth;
        this.yawVel += (tgtYawVel - this.yawVel) * Math.min(1, dt * 5.2);
        if (Math.abs(yawInput) < 0.05 && Math.abs(this.yawVel) < 0.02) this.yawVel = 0;
        this.yaw += this.yawVel * dt;
        this.fuel = Math.max(0, this.fuel - (0.075 + this.collective * 0.14) * dt);
      } else {
        this.vx *= Math.pow(0.05, dt); this.vz *= Math.pow(0.05, dt); this.vy = 0; this.yawVel = 0;
        this.pitch *= Math.pow(0.05, dt); this.roll *= Math.pow(0.05, dt);
      }

      if (this.active && Math.abs(cTurn) > 0.15 && this.thirdPerson) this.camYawOff *= Math.pow(0.25, dt);

      this.x = Math.max(-2880, Math.min(2880, this.x + this.vx * dt));
      this.z = Math.max(-2880, Math.min(2880, this.z + this.vz * dt));
      this.y += this.vy * dt;

      const newGround = this._getSurfaceY(this.x, this.z, Math.max(prevY, this.y) + 0.5);
      if (this.y <= newGround) {
        if (this.vy < -7.5) { this.dmg.gear = Math.max(0, this.dmg.gear - 15); this.dmg.hull = Math.max(20, this.dmg.hull - 8); this._playBeep(180, 0.22); }
        this.y = newGround; this.vy = 0; this.grounded = true;
      }
    }

    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    const omega = (this.rotorRpm / 100) * 26.0;
    this.rotorAngle += omega * dt; this.tailAngle += omega * 4.2 * dt;
    m.mainRotor.rotation.y = this.rotorAngle; m.tailRotor.rotation.x = this.tailAngle;
    m.mats.blur.opacity = Math.max(0, Math.min(0.44, (this.rotorRpm - 30) / 150));

    this.doorAmt += ((this.doorsOpen ? 1 : 0) - this.doorAmt) * Math.min(1, dt * 3.5);
    m.doorL.position.z = 0.48 + this.doorAmt * 1.24;
    m.doorR.position.z = 0.48 + this.doorAmt * 1.24;

    m.cyclic.rotation.x = -cycFwd * 0.28; m.cyclic.rotation.z = -cycRight * 0.28;
    m.collective.rotation.x = this.collective * 0.52;
    m.pedals.position.x = 0.54 - cycRight * 0.04;

    const tgtHoist = this.hoistOut ? Math.min(12, Math.max(1.5, agl - 0.5)) : 0;
    this.hoistLen += (tgtHoist - this.hoistLen) * Math.min(1, dt * 3.0);
    m.hoistCable.visible = this.hoistLen > 0.2; m.stretcher.visible = this.hoistLen > 0.2;
    if (m.hoistCable.visible) {
      m.hoistCable.scale.set(1, this.hoistLen, 1);
      m.hoistCable.position.y = 2.02 - this.hoistLen * 0.5;
      m.stretcher.position.y = 2.02 - this.hoistLen;
    }

    this.strobeClock += dt;
    m.strobe.visible = this.lightsOn && (Math.sin(this.strobeClock * 7.5) > 0.72);
    const vib = (this.rotorRpm > 40 ? 0.008 : 0) + (100 - this.dmg.mainRotor) * 0.001;
    m.root.position.set(this.x, this.y, this.z);
    m.root.rotation.order = 'YXZ';
    m.root.rotation.y = this.yaw;
    m.root.rotation.x = this.pitch + Math.sin(this.strobeClock * 42) * vib * 0.25;
    m.root.rotation.z = this.roll + Math.cos(this.strobeClock * 38) * vib * 0.25;

    let pax = 0;
    for (let i = 0; i < this.occupants.length; i++) {
      const occ = this.occupants[i]; if (!occ) continue; pax++;
      if (occ === 'player') continue;
      const st = SEATS[i];
      occ.x = this.x + cosY * st.lx + sinY * st.lz; occ.z = this.z - sinY * st.lx + cosY * st.lz; occ.y = this.y;
      occ.root.position.set(occ.x, this.y + 0.14, occ.z);
      occ.root.rotation.y = this.yaw + (i >= 2 && i <= 7 ? (st.lx < 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI);
    }

    this.washClock += dt;
    if (this.washClock > 0.18 && this.rotorRpm > 45 && agl < 14) {
      this.washClock = 0;
      const a = Math.random() * Math.PI * 2, r = 2.0 + Math.random() * 2.5;
      this._spawnWash(this.x + Math.cos(a) * r, groundY + 0.35, this.z + Math.sin(a) * r, 0xaa9874, Math.cos(a) * 6.5, 1.2, Math.sin(a) * 6.5, 0.95);
    }
    this.smokeClock += dt;
    if (this.smokeClock > 0.26 && (this.dmg.eng1 < 45 || this.dmg.eng2 < 45 || this.destroyed)) {
      this.smokeClock = 0;
      this._spawnWash(this.x + cosY * 0.74, this.y + 2.5, this.z - sinY * 0.74, 0x262624, 0, 2.2, 0, 1.35);
    }
    if (this._activeWashCount > 0) {
      let aliveW = 0;
      for (let i = 0; i < this.washFx.length; i++) {
        const p = this.washFx[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
        aliveW++;
        p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
        const t = 1 - p.life / p.maxLife; p.mesh.scale.setScalar(0.8 + t * 2.6); p.mesh.material.opacity = (1 - t) * 0.36;
      }
      this._activeWashCount = aliveW;
    }

    if (this.active && this.audio.ctx && this.chopGain && this.rushGain && this.chopLfo) {
      const now = this.audio.ctx.currentTime, r = this.rotorRpm / 100;
      const volScale = this.audio.muted ? 0 : (this.thirdPerson ? 1.0 : 0.62);
      this.rushGain.gain.setTargetAtTime(r * 0.018 * volScale, now, 0.14);
      this.chopGain.gain.setTargetAtTime(r * 0.048 * volScale, now, 0.14);
      this.chopLfo.frequency.setTargetAtTime(Math.max(2.0, r * 10.2), now, 0.14);
      this.chopLfoG.gain.setTargetAtTime(r * 0.032 * volScale, now, 0.14);
    }

    if (this.active) {
      if (this.colPad) {
        this.colPad.style.display = document.body.classList.contains('pc-mode') ? 'none' : 'flex';
      }
      player.x = this.x; player.y = this.y; player.z = this.z; player.yaw = this.yaw;
      if (this.thirdPerson) {
        const cyaw = this.yaw + this.camYawOff * 0.6;
        const cx = this.x + Math.sin(cyaw) * 14.5, cz = this.z + Math.cos(cyaw) * 14.5;
        camera.position.set(cx, Math.max(getWalkHeight(cx, cz) + 1.5, this.y + 4.8 + this.camPitchOff * 4), cz);
        camera.lookAt(this.x, this.y + 1.4, this.z);
        if (Math.abs(camera.fov - 70) > 0.2) { camera.fov = 70; camera.updateProjectionMatrix(); }
      } else {
        const st = SEATS[this.seatIdx];
        m.body.updateWorldMatrix(true, false);
        this._eye.set(st.lx, st.ly, st.lz);
        m.body.localToWorld(this._eye);
        camera.position.copy(this._eye);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = this.yaw + this.camYawOff;
        camera.rotation.x = this.pitch + this.camPitchOff;
        camera.rotation.z = this.roll;
        if (Math.abs(camera.fov - 74) > 0.2) { camera.fov = 74; camera.updateProjectionMatrix(); }
      }

      this.gaugeClock += dt;
      if (this.gaugeClock > 0.14) {
        this.gaugeClock = 0;
        if (!this.thirdPerson) this._drawGauges();
        const kts = Math.round(Math.hypot(this.vx, this.vz) * 1.9438);
        const ext = this.extractState !== 'IDLE' ? ` · ${this.extractState}` : '';
        const hudTxt = `UH-60 · RPM ${Math.round(this.rotorRpm)}% · ${kts} KTS · ALT ${Math.round(agl)}M · FUEL ${Math.round(this.fuel)}% · PAX ${pax}/11${ext}`;
        if (hudTxt !== this._lastHudTxt) { this._lastHudTxt = hudTxt; this.hudStats.textContent = hudTxt; }
      }
    }
  }
}
