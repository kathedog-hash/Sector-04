import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight } from './world.js';

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _s0 = new THREE.Vector3();
const _s1 = new THREE.Vector3();
const _mid = new THREE.Vector3();

function rayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-6) { if (p0x < minX || p0x > maxX) return null; }
  else {
    const o = 1 / dx; let t1 = (minX - p0x) * o, t2 = (maxX - p0x) * o;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  if (Math.abs(dy) < 1e-6) { if (p0y < minY || p0y > maxY) return null; }
  else {
    const o = 1 / dy; let t1 = (minY - p0y) * o, t2 = (maxY - p0y) * o;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  if (Math.abs(dz) < 1e-6) { if (p0z < minZ || p0z > maxZ) return null; }
  else {
    const o = 1 / dz; let t1 = (minZ - p0z) * o, t2 = (maxZ - p0z) * o;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  if (tmin < 0 || tmin > 1) return null;
  return { t: tmin, x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin };
}

export class TacticalGearSystem {
  constructor(opts) {
    this.scene = opts.scene;
    this.camera = opts.camera;
    this.world = opts.world;
    this.jets = opts.jets;
    this.squad = opts.squad;
    this.vehicles = opts.vehicles;
    this.audio = opts.audio;
    this.onToast = opts.onToast || (() => {});

    // Starting tactical gear & consumables
    this.counts = { frag: 2, flash: 2, c4: 1, plates: 2, bandages: 2 };
    this.armor = 50; // 0..100 ballistic plate armor (absorbs 60% of incoming dmg)

    // Owned/active weapon attachments (toggled via SHOP)
    this.attachments = {
      suppressor: false,
      bipod: false,
      foregrip: false,
      optic: false,
      irLaser: false
    };

    // Action progress (plate insert / bandaging)
    this.action = null; // { kind: 'plate'|'bandage', t: 0, dur: 2.0 }
    this.flashOverlayAlpha = 0;

    // Active thrown objects & planted C4
    this.thrown = [];
    this.charges = [];
    this.rngTick = 0;
    this.rangeMeters = 0;

    this._buildVisuals();
    this._buildHud();
  }

  reset() {
    this.counts = { frag: 2, flash: 2, c4: 1, plates: 2, bandages: 2 };
    this.armor = 50;
    this.action = null;
    this.flashOverlayAlpha = 0;
    for (const t of this.thrown) this.scene.remove(t.mesh);
    this.thrown = [];
    for (const c of this.charges) this.scene.remove(c.mesh);
    this.charges = [];
    if (this.flashEl) this.flashEl.style.opacity = '0';
    if (this.irBeam) this.irBeam.visible = false;
    if (this.irDot) this.irDot.visible = false;
    if (this.strobeMesh) this.strobeMesh.visible = false;
    this.syncUi();
  }

  _buildVisuals() {
    // NVG-visible IR green rifle laser beam + dot
    const bGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.0, 5);
    bGeo.rotateX(Math.PI / 2);
    const bMat = new THREE.MeshBasicMaterial({ color: 0x4dff7a, transparent: true, opacity: 0.42, depthWrite: false });
    this.irBeam = new THREE.Mesh(bGeo, bMat);
    this.irBeam.visible = false;
    this.scene.add(this.irBeam);

    this.irDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x7dff9c })
    );
    this.irDot.visible = false;
    this.scene.add(this.irDot);

    // IR Strobe blinking green marker on player at night
    this.strobeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x6dff88 })
    );
    this.strobeMesh.visible = false;
    this.scene.add(this.strobeMesh);

    // Shared throwable geos/mats
    this.fragGeo = new THREE.SphereGeometry(0.10, 8, 6);
    this.fragMat = new THREE.MeshLambertMaterial({ color: 0x3b4a34 });
    this.flashGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 8);
    this.flashMat = new THREE.MeshLambertMaterial({ color: 0x5c646a });
    this.c4Geo = new THREE.BoxGeometry(0.24, 0.12, 0.16);
    this.c4Mat = new THREE.MeshLambertMaterial({ color: 0x5e5848 });
    this.ledMat = new THREE.MeshBasicMaterial({ color: 0xff2626 });
  }

  _buildHud() {
    // Fullscreen flashbang white overlay
    const fl = document.createElement('div');
    fl.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:40;';
    document.body.appendChild(fl);
    this.flashEl = fl;

    // Compact action strip (FRG / FLS / C4-DET / PLT / BND)
    const strip = document.createElement('div');
    strip.id = 'tac-gear-strip';
    strip.style.cssText = 'position:fixed;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);display:none;gap:5px;z-index:16;font-family:monospace;pointer-events:auto;';

    const mk = (id, lbl, bg, border, fn) => {
      const b = document.createElement('button');
      b.type = 'button'; b.id = id; b.textContent = lbl;
      b.style.cssText = `padding:6px 8px;background:${bg};border:1px solid ${border};color:#f2f5ea;font:bold 9px monospace;border-radius:5px;touch-action:none;white-space:nowrap;`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      return b;
    };

    this.bFrag = mk('btn-tac-frag', 'FRG:2', 'rgba(34,42,30,0.86)', '#8ca678', () => this.throwGrenade('frag'));
    this.bFlash = mk('btn-tac-flash', 'FLS:2', 'rgba(36,40,46,0.86)', '#a8b8c8', () => this.throwGrenade('flash'));
    this.bC4 = mk('btn-tac-c4', 'C4:1', 'rgba(56,34,26,0.88)', '#e08a60', () => this.useOrDetonateC4());
    this.bPlate = mk('btn-tac-plt', 'PLT:2', 'rgba(22,38,54,0.88)', '#6cb4ec', () => this.startAction('plate'));
    this.bBand = mk('btn-tac-bnd', 'BND:2', 'rgba(54,28,30,0.88)', '#e07a7a', () => this.startAction('bandage'));

    strip.append(this.bFrag, this.bFlash, this.bC4, this.bPlate, this.bBand);
    document.body.appendChild(strip);
    this.strip = strip;

    // Armor + Rangefinder + Attachment mini pill (top center under compass)
    const status = document.createElement('div');
    status.style.cssText = 'position:fixed;left:50%;top:max(44px,calc(env(safe-area-inset-top) + 38px));transform:translateX(-50%);display:none;align-items:center;gap:8px;padding:3px 9px;background:rgba(14,18,16,0.72);border:1px solid rgba(130,175,140,0.35);border-radius:4px;font:bold 9px monospace;color:#d6e6d4;z-index:15;pointer-events:none;white-space:nowrap;';
    status.innerHTML = '<span id="tac-arm-lbl" style="color:#78c2ff;">ARM 50</span><span id="tac-rng-lbl">RNG --</span><span id="tac-att-lbl" style="color:#a8e690;"></span>';
    document.body.appendChild(status);
    this.statusEl = status;
    this.armLbl = status.querySelector('#tac-arm-lbl');
    this.rngLbl = status.querySelector('#tac-rng-lbl');
    this.attLbl = status.querySelector('#tac-att-lbl');

    // Progress bar for inserting Armor Plate / Bandaging
    const prog = document.createElement('div');
    prog.style.cssText = 'position:fixed;left:50%;top:58%;transform:translateX(-50%);width:150px;display:none;flex-direction:column;align-items:center;gap:3px;z-index:20;pointer-events:none;font:bold 10px monospace;color:#f5f2e4;';
    const pTxt = document.createElement('div'); pTxt.textContent = 'INSERTING PLATE...';
    const pBarWrap = document.createElement('div');
    pBarWrap.style.cssText = 'width:100%;height:7px;background:rgba(12,16,14,0.8);border:1px solid #c8d2bc;border-radius:4px;overflow:hidden;';
    const pFill = document.createElement('div');
    pFill.style.cssText = 'height:100%;width:0%;background:#6cb4ec;';
    pBarWrap.appendChild(pFill);
    prog.append(pTxt, pBarWrap);
    document.body.appendChild(prog);
    this.progEl = prog; this.progTxt = pTxt; this.progFill = pFill;

    this.syncUi();
  }

  setHudVisible(vis) {
    if (this.strip) this.strip.style.display = vis ? 'flex' : 'none';
    if (this.statusEl) this.statusEl.style.display = vis ? 'flex' : 'none';
  }

  enableAttachment(id) {
    if (id in this.attachments) this.attachments[id] = true;
    this.syncUi();
  }

  toggleAttachment(id) {
    if (id in this.attachments) {
      this.attachments[id] = !this.attachments[id];
      this.onToast(`${id.toUpperCase()}: ${this.attachments[id] ? 'ON' : 'OFF'}`);
      this.syncUi();
    }
  }

  syncUi() {
    if (this.bFrag) this.bFrag.textContent = `FRG:${this.counts.frag}`;
    if (this.bFlash) this.bFlash.textContent = `FLS:${this.counts.flash}`;
    if (this.bC4) this.bC4.textContent = this.charges.length > 0 ? 'DET!' : `C4:${this.counts.c4}`;
    if (this.bPlate) this.bPlate.textContent = `PLT:${this.counts.plates}`;
    if (this.bBand) this.bBand.textContent = `BND:${this.counts.bandages}`;
    if (this.armLbl) this.armLbl.textContent = `ARM ${Math.round(this.armor)}`;
  }

  // Returns recoil & bloom multiplier based on owned attachments + prone bipod
  getWeaponMods(stance) {
    let recoilMul = 1.0, bloomMul = 1.0;
    const bipodActive = this.attachments.bipod && stance === 2;
    if (bipodActive) { recoilMul *= 0.35; bloomMul *= 0.35; }
    if (this.attachments.foregrip) { recoilMul *= 0.80; bloomMul *= 0.85; }
    if (this.attachments.optic) { bloomMul *= 0.78; recoilMul *= 0.90; }
    if (this.attachments.suppressor) { recoilMul *= 0.92; bloomMul *= 0.94; }
    return { recoilMul, bloomMul, suppressed: this.attachments.suppressor, bipodActive };
  }

  // Applies ballistic armor plate mitigation (returns final HP damage)
  absorbDamage(dmg) {
    if (this.armor <= 0) return dmg;
    const absorbed = Math.min(this.armor, dmg * 0.60);
    this.armor = Math.max(0, this.armor - absorbed);
    this.syncUi();
    return dmg - absorbed;
  }

  getActionLowerOffset() {
    if (!this.action) return 0;
    const p = this.action.t / this.action.dur;
    return Math.sin(p * Math.PI) * 0.28;
  }

  isBusy() {
    return !!this.action;
  }

  startAction(kind) {
    if (this.action) return;
    if (kind === 'plate') {
      if (this.counts.plates <= 0) { this.onToast('NO ARMOR PLATES (BUY IN SHOP)'); return; }
      if (this.armor >= 100) { this.onToast('ARMOR FULL (100)'); return; }
      this.action = { kind: 'plate', t: 0, dur: 2.0 };
      this.progTxt.textContent = 'INSERTING ARMOR PLATE...';
      this.progFill.style.background = '#6cb4ec';
      this._playClickSfx(240);
    } else if (kind === 'bandage') {
      if (this.counts.bandages <= 0) { this.onToast('NO BANDAGES (BUY IN SHOP)'); return; }
      this.action = { kind: 'bandage', t: 0, dur: 1.7 };
      this.progTxt.textContent = 'APPLYING BANDAGE...';
      this.progFill.style.background = '#e07a7a';
      this._playClickSfx(320);
    }
    this.progEl.style.display = 'flex';
  }
  playFireSelector(isAuto) {
    this._playClickSfx(isAuto ? 520 : 390);
  }

  playSuppressedShot() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 540; bp.Q.value = 0.9;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination);
    s.start(t); s.stop(t + 0.095);
  }

  _playClickSfx(freq = 420) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.07);
  }

  _playFlashPop() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    s.connect(hp); hp.connect(g); g.connect(ctx.destination);
    s.start(t); s.stop(t + 0.28);
  }

  throwGrenade(kind) {
    if (this.counts[kind] <= 0) {
      this.onToast(kind === 'frag' ? 'NO FRAG GRENADES (BUY IN SHOP)' : 'NO FLASHBANGS (BUY IN SHOP)');
      return;
    }
    this.counts[kind]--;
    this.syncUi();
    this.camera.getWorldDirection(_fwd);
    const mesh = new THREE.Mesh(
      kind === 'frag' ? this.fragGeo : this.flashGeo,
      kind === 'frag' ? this.fragMat : this.flashMat
    );
    const x = this.camera.position.x + _fwd.x * 0.6;
    const y = this.camera.position.y - 0.1;
    const z = this.camera.position.z + _fwd.z * 0.6;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.thrown.push({
      kind, mesh, x, y, z,
      vx: _fwd.x * 16.5, vy: _fwd.y * 16.5 + 4.4, vz: _fwd.z * 16.5,
      fuse: kind === 'frag' ? 2.4 : 1.35
    });
    this._playClickSfx(310);
    this.onToast(kind === 'frag' ? 'FRAG OUT!' : 'FLASH OUT!');
  }

  useOrDetonateC4() {
    if (this.charges.length > 0) {
      for (const c of this.charges) {
        if (this.jets && this.jets.spawnExplosion) this.jets.spawnExplosion(c.x, c.y, c.z, 1.55);
        if (this.world.damageStructure) this.world.damageStructure(c.x, c.y, c.z, 9.5, 480);
        if (this.squad.applyAreaDamage) this.squad.applyAreaDamage(c.x, c.y, c.z, 11.0, 320, this.camera.position.x, this.camera.position.z);
        this.vehicles.checkBulletHit(c.x, c.y, c.z, 380, false);
        this.scene.remove(c.mesh);
      }
      this.charges = [];
      this.onToast('BREACH CHARGE DETONATED!');
      this.syncUi();
      return;
    }
    if (this.counts.c4 <= 0) { this.onToast('NO C4 CHARGES (BUY IN SHOP)'); return; }
    const hit = this._raycastSurface(6.5);
    if (!hit) { this.onToast('MOVE CLOSER TO A WALL, DOOR, OR GROUND'); return; }
    this.counts.c4--;
    const grp = new THREE.Group();
    const pack = new THREE.Mesh(this.c4Geo, this.c4Mat);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), this.ledMat);
    led.position.set(0, 0.08, 0);
    grp.add(pack, led);
    grp.position.set(hit.x, hit.y + 0.08, hit.z);
    this.scene.add(grp);
    this.charges.push({ mesh: grp, led, x: hit.x, y: hit.y, z: hit.z, beepClock: 0, autoFuse: 12.0 });
    this._playClickSfx(620);
    this.onToast('C4 PLANTED — STAND BACK & TAP DET!');
    this.syncUi();
  }

  _raycastSurface(maxDist = 300) {
    const cam = this.camera;
    cam.getWorldDirection(_fwd);
    const p0x = cam.position.x, p0y = cam.position.y, p0z = cam.position.z;
    const p1x = p0x + _fwd.x * maxDist, p1y = p0y + _fwd.y * maxDist, p1z = p0z + _fwd.z * maxDist;
    let bestT = 1.0, hx = p1x, hy = p1y, hz = p1z, hit = false;
    const cols = this.world.queryColliders
      ? this.world.queryColliders(p0x, p0z, p1x, p1z)
      : this.world.colliders;
    if (cols) {
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        const r = rayAABB(p0x, p0y, p0z, p1x, p1y, p1z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
        if (r && r.t < bestT) { bestT = r.t; hx = r.x; hy = r.y; hz = r.z; hit = true; }
      }
    }
    const steps = maxDist <= 10 ? 12 : 28;
    for (let s = 1; s <= steps; s++) {
      const t = (s / steps) * bestT;
      const sx = p0x + _fwd.x * maxDist * t, sy = p0y + _fwd.y * maxDist * t, sz = p0z + _fwd.z * maxDist * t;
      const gy = getWalkHeight(sx, sz);
      if (sy <= gy) { hx = sx; hy = gy + 0.05; hz = sz; hit = true; break; }
    }
    if (!hit) return null;
    return { x: hx, y: hy, z: hz, dist: Math.round(Math.hypot(hx - p0x, hy - p0y, hz - p0z)) };
  }

  update(dt, simTime, player, nvgOn, inVehicleOrJet, blockedUi, onHeal) {
    // 1. Progress plate insert / bandage action
    if (this.action) {
      this.action.t += dt;
      const pct = Math.min(1, this.action.t / this.action.dur);
      this.progFill.style.width = Math.round(pct * 100) + '%';
      if (this.action.t >= this.action.dur) {
        if (this.action.kind === 'plate') {
          this.counts.plates--;
          this.armor = Math.min(100, this.armor + 50);
          this.onToast('ARMOR PLATE INSERTED (+50 ARM)');
        } else {
          this.counts.bandages--;
          if (onHeal) onHeal(45);
          this.onToast('BANDAGE APPLIED (+45 HP)');
        }
        this.action = null;
        this.progEl.style.display = 'none';
        this.syncUi();
      }
    }

    // 2. Flashbang screen fade
    if (this.flashOverlayAlpha > 0) {
      this.flashOverlayAlpha = Math.max(0, this.flashOverlayAlpha - dt * 0.72);
      if (this.flashEl) this.flashEl.style.opacity = this.flashOverlayAlpha.toFixed(2);
    }

    // 3. Thrown grenades (frag & flash)
    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const g = this.thrown[i];
      g.fuse -= dt;
      g.vy -= 16.0 * dt;
      g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      const gy = getTerrainHeight(g.x, g.z) + 0.08;
      if (g.y <= gy) {
        g.y = gy;
        if (Math.abs(g.vy) > 2.2) { g.vy = -g.vy * 0.32; g.vx *= 0.52; g.vz *= 0.52; }
        else { g.vy = 0; g.vx *= 0.85; g.vz *= 0.85; }
      }
      g.mesh.position.set(g.x, g.y, g.z);
      g.mesh.rotation.x += 5 * dt; g.mesh.rotation.z += 4 * dt;

      if (g.fuse <= 0) {
        this.scene.remove(g.mesh);
        this.thrown.splice(i, 1);
        if (g.kind === 'frag') {
          if (this.jets && this.jets.spawnExplosion) this.jets.spawnExplosion(g.x, g.y, g.z, 1.15);
          if (this.world.damageStructure) this.world.damageStructure(g.x, g.y, g.z, 6.5, 220);
          if (this.squad.applyAreaDamage) this.squad.applyAreaDamage(g.x, g.y, g.z, 10.5, 240, player.x, player.z);
          this.vehicles.checkBulletHit(g.x, g.y, g.z, 220, false);
        } else {
          this._playFlashPop();
          if (this.jets && this.jets.spawnBulletDust) this.jets.spawnBulletDust(g.x, g.y, g.z);
          if (this.squad.applyAreaDamage) this.squad.applyAreaDamage(g.x, g.y, g.z, 13.0, 28, player.x, player.z);
          const pd = Math.hypot(g.x - player.x, g.z - player.z);
          if (pd < 15) {
            this.flashOverlayAlpha = Math.max(this.flashOverlayAlpha, Math.min(0.95, 1 - pd / 16));
          }
        }
      }
    }

    // 4. Planted C4 blinking LED + beep
    for (let i = this.charges.length - 1; i >= 0; i--) {
      const c = this.charges[i];
      c.autoFuse -= dt;
      c.beepClock -= dt;
      c.led.visible = (Math.floor(simTime * (c.autoFuse < 3 ? 8 : 3)) % 2 === 0);
      if (c.beepClock <= 0) {
        c.beepClock = c.autoFuse < 3 ? 0.25 : 0.9;
        this._playClickSfx(c.autoFuse < 3 ? 980 : 720);
      }
      if (c.autoFuse <= 0) { this.useOrDetonateC4(); break; }
    }

    // 5. Rangefinder + Attachments label (throttled for zero lag!)
    this.rngTick += dt;
    if (!inVehicleOrJet && !blockedUi && this.rngTick >= 0.18) {
      this.rngTick = 0;
      const rh = this._raycastSurface(280);
      this.rangeMeters = rh ? rh.dist : 0;
      if (this.rngLbl) this.rngLbl.textContent = rh ? `RNG ${rh.dist}m` : 'RNG ---';
      if (this.attLbl) {
        const tags = [];
        if (this.attachments.suppressor) tags.push('SUP');
        if (this.attachments.bipod && player.stance === 2) tags.push('BIPOD');
        if (this.attachments.irLaser && nvgOn) tags.push('IR');
        this.attLbl.textContent = tags.join('·');
      }
    }

    // 6. NVG-only IR Rifle Laser + Blinking Strobe
    const showIr = !inVehicleOrJet && !blockedUi && player.alive && this.attachments.irLaser && nvgOn;
    if (showIr) {
      const hit = this._raycastSurface(220);
      if (hit) {
        this.camera.getWorldDirection(_fwd);
        _right.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
        _up.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
        _s0.copy(this.camera.position).addScaledVector(_right, 0.15).addScaledVector(_up, -0.11).addScaledVector(_fwd, 0.45);
        _s1.set(hit.x, hit.y, hit.z);
        const dist = _s0.distanceTo(_s1);
        _mid.addVectors(_s0, _s1).multiplyScalar(0.5);
        this.irBeam.position.copy(_mid);
        this.irBeam.lookAt(_s1);
        this.irBeam.scale.set(1, 1, Math.max(0.2, dist));
        this.irBeam.visible = true;
        this.irDot.position.copy(_s1);
        this.irDot.visible = true;
      } else {
        this.irBeam.visible = false;
        this.irDot.visible = false;
      }
      this.strobeMesh.position.set(player.x, player.y + 2.05, player.z);
      this.strobeMesh.visible = (Math.floor(simTime * 2.4) % 4 === 0);
    } else {
      this.irBeam.visible = false;
      this.irDot.visible = false;
      this.strobeMesh.visible = false;
    }
  }
}
