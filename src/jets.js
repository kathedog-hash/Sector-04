import * as THREE from 'three';
import { JET_SPECS, createJetSharedMaterials, buildJetMesh } from './jetModels.js';
import { getTerrainHeight, getWalkHeight, SUPERBASE, SECTORS, WORLD_HALF } from './world.js';

const KTS_PER_MPS = 1.943844;
const MAX_SPEED_KTS = 110;
const MAX_SPEED_MPS = MAX_SPEED_KTS / KTS_PER_MPS;
const TAKEOFF_MPS = 22.0;
const AUTO_TAKEOFF_MPS = 25.0;
const STALL_MPS = 15.0;
const MAX_BANK_RAD = 0.96;
const MAX_PITCH_RAD = 0.78;
const MAX_ALT_M = 260;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _glSize = new THREE.Vector2();

function wrapAng(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function rayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-6) { if (p0x < minX || p0x > maxX) return null; }
  else { const o = 1 / dx; let t1 = (minX - p0x) * o, t2 = (maxX - p0x) * o; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (Math.abs(dy) < 1e-6) { if (p0y < minY || p0y > maxY) return null; }
  else { const o = 1 / dy; let t1 = (minY - p0y) * o, t2 = (maxY - p0y) * o; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (Math.abs(dz) < 1e-6) { if (p0z < minZ || p0z > maxZ) return null; }
  else { const o = 1 / dz; let t1 = (minZ - p0z) * o, t2 = (maxZ - p0z) * o; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (tmin < 0 || tmin > 1) return null;
  return { t: tmin, x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin };
}

export class JetManager {
  constructor(scene, world, audio, squad, vehicles, callbacks) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.squad = squad;
    this.vehicles = vehicles;
    this.cb = callbacks || {};
    this.enemyTheater = (callbacks && callbacks.enemyTheater) || null;

    this.shared = createJetSharedMaterials();
    this.active = null;
    this.camMode = 1;
    this.orbitYaw = 0;
    this.assist = true;

    this.targets = [];
    this.selectedTarget = null;
    this.targetTimer = 0;
    this.rudderInput = 0;
    this.kbRoll = 0;
    this.aimYaw = 0;
    this.aimPitch = 0;
    this.mouseAimActive = false;
    this.mouseFiring = false;
    this._kbRudder = false;
    this._gauPlaying = false;
    this._dustCd = 0;
    this._hudDrawTimer = 0;
    this._blinkClock = 0;
    this._activeFxCount = 0;
    this._activeRingCount = 0;
    this._activeProjCount = 0;
    this._lastThPct = -1;
    this._lastSpdKts = -1;
    this._lastAb = null;

    this._keyLatch = {};
    this.thPtrId = null;
    this.warnCd = 0;
    this.rwrToneCd = 0;
    this.activeCam = null;

    this.projectiles = [];
    this.fx = [];
    this.rings = [];
    this._initPools();
    this._buildCockpitRig();

    this.fleet = [];
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    this._spawnFleetJet('f16', bx - 110, bz - 88, Math.PI);
    this._spawnFleetJet('f18', bx - 76, bz - 88, Math.PI);
    this._spawnFleetJet('a10', bx - 138, bz - 42, -Math.PI / 2);

    this.snd = {
      rumbleSrc: null, rumbleFilter: null, rumbleGain: null,
      rushSrc: null, rushFilter: null, rushGain: null,
      humOsc: null, humFilter: null, humGain: null,
      abSrc: null, abGain: null,
      gauSrc: null, gauLfo: null, gauGain: null
    };

    this._buildFlightHud();
    this._buildHangarModal();
    this._bindPcFlightInput();
  }

  _bindPcFlightInput() {
    this._onMouseMove = e => {
      if (!this.active || !this.renderer) return;
      if (document.pointerLockElement !== this.renderer.domElement) return;
      this.mouseAimActive = true;
      this.aimYaw = wrapAng(this.aimYaw - e.movementX * 0.0024);
      this.aimPitch = Math.max(-MAX_PITCH_RAD, Math.min(MAX_PITCH_RAD, this.aimPitch - e.movementY * 0.0020));
    };
    this._onMouseDown = e => {
      if (!this.active || !this.renderer) return;
      if (document.pointerLockElement !== this.renderer.domElement) {
        if (e.target === this.renderer.domElement && !document.body.classList.contains('ui-open')) {
          this._requestFlightLock();
        }
        return;
      }
      if (e.button === 0) { this.mouseFiring = true; this.fireWeapon(); }
      else if (e.button === 2) { this.cycleTarget(); }
    };
    this._onMouseUp = e => {
      if (e.button === 0) {
        this.mouseFiring = false;
        if (!this.firing) this._playGau8Audio(false);
      }
    };
    this._onWheel = e => {
      if (!this.active || !this.renderer) return;
      if (document.pointerLockElement !== this.renderer.domElement) return;
      if (Math.abs(e.deltaY) > 4) this.cycleWeapon();
    };
    this._onPtrLockChange = () => {
      const locked = this.renderer && document.pointerLockElement === this.renderer.domElement;
      if (locked && this.active) {
        this.mouseAimActive = true;
        this.aimYaw = this.active.yaw;
        this.aimPitch = this.active.pitch;
      } else {
        this.mouseFiring = false;
        this.mouseAimActive = false;
        if (!this.firing) this._playGau8Audio(false);
      }
      if (this.jetJoyZone) {
        const hideJoy = !!(locked || document.body.classList.contains('pc-mode'));
        this.jetJoyZone.style.display = hideJoy ? 'none' : 'block';
      }
      if (this.pcHintBar) {
        const showPc = !!(this.active && (locked || document.body.classList.contains('pc-mode')));
        this.pcHintBar.style.display = showPc ? 'block' : 'none';
      }
      if (this.pcLockBadge) {
        const showBadge = !!(this.active && !locked && document.body.classList.contains('pc-mode'));
        this.pcLockBadge.style.display = showBadge ? 'block' : 'none';
      }
    };
    document.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this._onPtrLockChange);
  }

  _requestFlightLock() {
    if (!this.active || !this.renderer || !this.renderer.domElement.requestPointerLock) return;
    if (document.pointerLockElement === this.renderer.domElement) return;
    try { Promise.resolve(this.renderer.domElement.requestPointerLock()).catch(() => {}); } catch (_) {}
  }

  _initPools() {
    const bGeo = new THREE.BoxGeometry(0.14, 0.14, 2.0);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xffe478 });
    const bombGeo = new THREE.CylinderGeometry(0.20, 0.20, 1.8, 6);
    bombGeo.rotateX(Math.PI / 2);
    const mslGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.5, 6);
    mslGeo.rotateX(Math.PI / 2);
    const mslMat = new THREE.MeshBasicMaterial({ color: 0xe0e4e8 });

    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      m.visible = false;
      this.scene.add(m);
      this.projectiles.push({
        active: false, mesh: m, type: 'gun',
        pos: new THREE.Vector3(), vel: new THREE.Vector3(),
        life: 0, dmg: 75, splash: 0, target: null, trailClock: 0,
        bGeo, bombGeo, mslGeo, bMat, mslMat
      });
    }

    const fGeo = new THREE.OctahedronGeometry(1.0, 0);
    for (let i = 0; i < 52; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffaa44, transparent: true, opacity: 0.85, depthWrite: false
      });
      const m = new THREE.Mesh(fGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.fx.push({
        active: false, mesh: m,
        vx: 0, vy: 0, vz: 0,
        life: 0, maxLife: 1,
        scale0: 1, grow: 4, startOp: 0.85,
        cStart: new THREE.Color(0xffdd77),
        cEnd: new THREE.Color(0x282420),
        fadeCol: false
      });
    }

    const rGeo = new THREE.RingGeometry(0.75, 1.0, 18);
    rGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe4b8, transparent: true, opacity: 0.72,
        side: THREE.DoubleSide, depthWrite: false
      });
      const m = new THREE.Mesh(rGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.rings.push({ active: false, mesh: m, life: 0, maxLife: 0.75, maxScale: 24 });
    }

    const cGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(120 * 3);
    cGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cMat = new THREE.PointsMaterial({ color: 0xf2f7fc, size: 1.5, transparent: true, opacity: 0.42, depthWrite: false });
    this.trailPts = new THREE.Points(cGeo, cMat);
    this.trailPts.frustumCulled = false;
    this.scene.add(this.trailPts);
    this.trailArr = pos;
    this.trailIdx = 0;
  }

  _spawnPuff(x, y, z, colStart, colEnd, scale0, grow, maxLife, vx = 0, vy = 2, vz = 0, op = 0.82, fadeCol = false) {
    let p = null;
    for (let i = 0; i < this.fx.length; i++) {
      if (!this.fx[i].active) { p = this.fx[i]; break; }
    }
    if (!p) p = this.fx[0];
    if (!p.active) this._activeFxCount++;
    p.active = true;
    p.life = maxLife; p.maxLife = maxLife;
    p.scale0 = scale0; p.grow = grow; p.startOp = op;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.cStart.setHex(colStart); p.cEnd.setHex(colEnd); p.fadeCol = fadeCol;
    p.mesh.material.color.setHex(colStart); p.mesh.material.opacity = op;
    p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(scale0); p.mesh.visible = true;
  }

  spawnExplosion(x, y, z, power = 1.0) {
    const gy = Math.max(y, getTerrainHeight(x, z));
    this._spawnPuff(x, gy + 1.2 * power, z, 0xfff3b0, 0xff5518, 2.5 * power, 10.5 * power, 0.55, 0, 6 * power, 0, 0.96, true);
    const fCount = Math.min(4, Math.max(2, Math.round(3 * power)));
    for (let i = 0; i < fCount; i++) {
      const a = (i / fCount) * Math.PI * 2 + Math.random() * 0.5, spd = (2.5 + Math.random() * 4.5) * power;
      this._spawnPuff(x + Math.cos(a) * 1.4 * power, gy + 0.9 * power, z + Math.sin(a) * 1.4 * power, 0xffaa33, 0x3b2c24, 1.8 * power, 8.2 * power, 0.8 + Math.random() * 0.3, Math.cos(a) * spd, (5 + Math.random() * 4.5) * power, Math.sin(a) * spd, 0.88, true);
    }
    const sCount = Math.min(4, Math.max(3, Math.round(3.5 * power)));
    for (let i = 0; i < sCount; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 2.6 * power;
      this._spawnPuff(x + Math.cos(a) * r, gy + (1.6 + i * 0.9) * power, z + Math.sin(a) * r, 0x403a34, 0x1e1c1a, 2.2 * power, 10.5 * power, 2.2 + Math.random() * 1.4, Math.cos(a) * 1.8 + 1.2, (7 + i * 1.8) * power, Math.sin(a) * 1.8 - 0.8, 0.72, true);
    }
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * Math.PI * 2;
      this._spawnPuff(x + Math.cos(a) * 2.4 * power, gy + 0.5, z + Math.sin(a) * 2.4 * power, 0x8c7755, 0x625238, 1.3 * power, 4.5 * power, 0.95 + Math.random() * 0.35, Math.cos(a) * 7 * power, (8 + Math.random() * 4) * power, Math.sin(a) * 7 * power, 0.72, true);
    }
    const ring = this.rings.find(o => !o.active) || this.rings[0];
    if (!ring.active) this._activeRingCount++;
    ring.active = true; ring.life = 0.65; ring.maxLife = 0.65; ring.maxScale = 18 * power;
    ring.mesh.position.set(x, gy + 0.35, z); ring.mesh.scale.setScalar(1.0);
    ring.mesh.material.opacity = 0.78; ring.mesh.visible = true;
    this.playExplosionSfx(power >= 1.1);
  }

  spawnBulletDust(x, y, z) {
    if (this._dustCd > 0) return;
    this._dustCd = 0.06;
    this._spawnPuff(x, y + 0.4, z, 0xffd070, 0x8f7e62, 0.85, 3.2, 0.52, (Math.random() - 0.5) * 2, 3.5, (Math.random() - 0.5) * 2, 0.72, true);
  }

  _updateFx(dt) {
    if (this._activeFxCount > 0) {
      let alive = 0;
      for (let i = 0; i < this.fx.length; i++) {
        const p = this.fx[i]; if (!p.active) continue;
        p.life -= dt; if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
        alive++;
        const t = 1 - p.life / p.maxLife;
        p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
        p.vy *= (1 - dt * 0.4); p.mesh.scale.setScalar(p.scale0 + t * p.grow);
        p.mesh.material.opacity = (1 - t * t) * p.startOp;
        if (p.fadeCol) p.mesh.material.color.copy(p.cStart).lerp(p.cEnd, Math.min(1, t * 1.4));
      }
      this._activeFxCount = alive;
    }
    if (this._activeRingCount > 0) {
      let aliveR = 0;
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i]; if (!r.active) continue;
        r.life -= dt; if (r.life <= 0) { r.active = false; r.mesh.visible = false; continue; }
        aliveR++;
        const t = 1 - r.life / r.maxLife;
        r.mesh.scale.setScalar(1.5 + t * r.maxScale); r.mesh.material.opacity = (1 - t) * 0.75;
      }
      this._activeRingCount = aliveR;
    }
  }

  _buildCockpitRig() {
    const rig = new THREE.Group();
    const matDash = new THREE.MeshLambertMaterial({ color: 0x1b2022 });
    const matTrim = new THREE.MeshLambertMaterial({ color: 0x2c3336 });
    const matScreen = new THREE.MeshBasicMaterial({ color: 0x0d2b18 });
    const matScreenB = new THREE.MeshBasicMaterial({ color: 0x0f2533 });
    const matHudGlass = new THREE.MeshBasicMaterial({ color: 0x58f088, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false });
    const matFrame = new THREE.MeshBasicMaterial({ color: 0x161a1c });
    const matGoldTint = new THREE.MeshBasicMaterial({ color: 0xb89640, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
    const matNoseGray = new THREE.MeshLambertMaterial({ color: 0x6c757d });
    const matNoseOlive = new THREE.MeshLambertMaterial({ color: 0x5a6258 });
    const matSteel = new THREE.MeshLambertMaterial({ color: 0x24282c });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.15, 0.34), matDash); dash.position.set(0, -0.28, -0.56); rig.add(dash);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.065, 0.30), matTrim); hood.position.set(0, -0.19, -0.56); rig.add(hood);
    for (const sx of [-0.46, 0.46]) { const sill = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.72), matDash); sill.position.set(sx, -0.24, -0.34); rig.add(sill); }

    const mfdL = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), matScreen); mfdL.position.set(-0.22, -0.24, -0.388); mfdL.rotation.x = -0.22;
    const mfdR = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), matScreenB); mfdR.position.set(0.22, -0.24, -0.388); mfdR.rotation.x = -0.22;
    rig.add(mfdL, mfdR);

    const hudFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.17, 0.012), matFrame); hudFrameL.position.set(-0.13, -0.08, -0.50); hudFrameL.rotation.x = 0.24;
    const hudFrameR = hudFrameL.clone(); hudFrameR.position.x = 0.13;
    const hudGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.16), matHudGlass); hudGlass.position.set(0, -0.08, -0.50); hudGlass.rotation.x = 0.24;
    rig.add(hudFrameL, hudFrameR, hudGlass);

    for (const sx of [-0.41, 0.41]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.56, 0.028), matFrame);
      pillar.position.set(sx, 0.05, -0.50); pillar.rotation.z = sx < 0 ? -0.34 : 0.34; pillar.rotation.x = 0.18; rig.add(pillar);
    }
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.024, 0.03), matFrame); topArch.position.set(0, 0.30, -0.45); rig.add(topArch);

    const f16Tint = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.65), matGoldTint); f16Tint.position.set(0, 0.08, -0.49); rig.add(f16Tint);
    const noseGray = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.55, 10), matNoseGray); noseGray.rotation.x = -Math.PI / 2; noseGray.position.set(0, -0.37, -1.65); rig.add(noseGray);

    const noseA10 = new THREE.Group();
    const aBody = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.35, 10), matNoseOlive); aBody.rotation.x = Math.PI / 2; aBody.position.set(0, -0.38, -1.55);
    const aGun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 8), matSteel); aGun.rotation.x = Math.PI / 2; aGun.position.set(-0.04, -0.42, -2.15);
    noseA10.add(aBody, aGun); noseA10.visible = false; rig.add(noseA10);

    rig.visible = false;
    this.cockpitRig = rig;
    this.ckpAccents = { f16Tint, noseGray, noseA10 };
  }

  _syncCockpitStyle(type) {
    if (!this.ckpAccents) return;
    this.ckpAccents.f16Tint.visible = (type === 'f16');
    this.ckpAccents.noseGray.visible = (type !== 'a10');
    this.ckpAccents.noseA10.visible = (type === 'a10');
  }

  _spawnFleetJet(type, x, z, yaw) {
    const spec = JET_SPECS[type];
    const m = buildJetMesh(type, this.shared);
    const gy = getWalkHeight(x, z);
    m.root.position.set(x, gy, z); m.root.rotation.order = 'YXZ'; m.root.rotation.y = yaw;
    this.scene.add(m.root);

    const jet = {
      type, spec, ...m,
      homeX: x, homeZ: z, homeYaw: yaw,
      x, y: gy, z, vx: 0, vy: 0, vz: 0,
      speed: 0, throttle: 0, afterburner: false, airBrakeOpen: false, gearDown: true,
      gearDeploy: 1.0, takeoffGrace: 0, pitch: 0, roll: 0, yaw,
      pitchRate: 0, rollRate: 0, yawRate: 0,
      grounded: true, crashed: false, missionLocked: false,
      hp: spec.hpMax, fuel: spec.fuelMax,
      selectedWpnIdx: 0, ammo: spec.weapons.map(w => w.ammo), fireCd: 0,
      flamePhase: 0, stall: false
    };
    this.fleet.push(jet);
    return jet;
  }

  returnJetToHome(jet) {
    if (!jet) return;
    jet.crashed = false; jet.missionLocked = false; jet.root.visible = true;
    jet.x = jet.homeX; jet.z = jet.homeZ; jet.y = getWalkHeight(jet.homeX, jet.homeZ);
    jet.vx = 0; jet.vy = 0; jet.vz = 0; jet.speed = 0; jet.throttle = 0;
    jet.afterburner = false; jet.airBrakeOpen = false; jet.gearDown = true; jet.gearDeploy = 1.0;
    jet.grounded = true; jet.takeoffGrace = 0; jet.pitch = 0; jet.roll = 0; jet.yaw = jet.homeYaw;
    jet.pitchRate = 0; jet.rollRate = 0; jet.yawRate = 0;
    jet.hp = jet.spec.hpMax; jet.ammo = jet.spec.weapons.map(w => w.ammo);
    if (jet.gearGroup) { jet.gearGroup.position.y = 0; jet.gearGroup.scale.set(1, 1, 1); jet.gearGroup.visible = true; }
    if (jet.afterburners) for (const ab of jet.afterburners) ab.visible = false;
    jet.root.position.set(jet.x, jet.y, jet.z); jet.root.rotation.order = 'YXZ'; jet.root.rotation.set(0, jet.yaw, 0);
  }

  _startJetAudio(type) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    this._stopJetAudio();

    const rSrc = ctx.createBufferSource(); rSrc.buffer = buf; rSrc.loop = true;
    const rLp = ctx.createBiquadFilter(); rLp.type = 'lowpass'; rLp.frequency.value = 110; rLp.Q.value = 0.7;
    const rG = ctx.createGain(); rG.gain.value = 0.0001;
    rSrc.connect(rLp); rLp.connect(rG); rG.connect(ctx.destination); rSrc.start();
    this.snd.rumbleSrc = rSrc; this.snd.rumbleFilter = rLp; this.snd.rumbleGain = rG;

    const wSrc = ctx.createBufferSource(); wSrc.buffer = buf; wSrc.loop = true;
    const wBp = ctx.createBiquadFilter(); wBp.type = 'bandpass'; wBp.frequency.value = 320; wBp.Q.value = 0.5;
    const wG = ctx.createGain(); wG.gain.value = 0.0001;
    wSrc.connect(wBp); wBp.connect(wG); wG.connect(ctx.destination); wSrc.start();
    this.snd.rushSrc = wSrc; this.snd.rushFilter = wBp; this.snd.rushGain = wG;

    const hOsc = ctx.createOscillator(); hOsc.type = 'sawtooth';
    hOsc.frequency.setValueAtTime(type === 'a10' ? 92 : 118, ctx.currentTime);
    const hLp = ctx.createBiquadFilter(); hLp.type = 'lowpass'; hLp.frequency.value = 320;
    const hG = ctx.createGain(); hG.gain.value = 0.0001;
    hOsc.connect(hLp); hLp.connect(hG); hG.connect(ctx.destination); hOsc.start();
    this.snd.humOsc = hOsc; this.snd.humFilter = hLp; this.snd.humGain = hG;

    const abSrc = ctx.createBufferSource(); abSrc.buffer = buf; abSrc.loop = true;
    const abLp = ctx.createBiquadFilter(); abLp.type = 'lowpass'; abLp.frequency.value = 125;
    const abG = ctx.createGain(); abG.gain.value = 0.0;
    abSrc.connect(abLp); abLp.connect(abG); abG.connect(ctx.destination); abSrc.start();
    this.snd.abSrc = abSrc; this.snd.abGain = abG;
  }

  _stopJetAudio() {
    this._gauPlaying = false;
    for (const k of ['rumbleSrc', 'rushSrc', 'humOsc', 'abSrc', 'gauSrc', 'gauLfo']) {
      if (this.snd[k]) { try { this.snd[k].stop(); this.snd[k].disconnect(); } catch (_) {} this.snd[k] = null; }
    }
    this.snd.rumbleFilter = null; this.snd.rumbleGain = null;
    this.snd.rushFilter = null; this.snd.rushGain = null;
    this.snd.humFilter = null; this.snd.humGain = null;
    this.snd.abGain = null; this.snd.gauGain = null;
  }

  _playGau8Audio(firing) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    if (!firing) {
      if (!this._gauPlaying) return;
      this._gauPlaying = false;
      const oldSrc = this.snd.gauSrc, oldLfo = this.snd.gauLfo, oldGain = this.snd.gauGain;
      this.snd.gauSrc = null; this.snd.gauLfo = null; this.snd.gauGain = null;
      if (oldGain) { try { oldGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); } catch (_) {} }
      setTimeout(() => {
        if (oldSrc) { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }
        if (oldLfo) { try { oldLfo.stop(); oldLfo.disconnect(); } catch (_) {} }
      }, 140);
      return;
    }
    if (this.snd.gauSrc) return;
    this._gauPlaying = true;
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 1.4;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.28, ctx.currentTime);
    const lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 38;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.16;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination);
    s.start(); lfo.start();
    this.snd.gauSrc = s; this.snd.gauLfo = lfo; this.snd.gauGain = g;
  }

  playExplosionSfx(isHeavy = true) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime, dur = isHeavy ? 1.8 : 0.9;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(isHeavy ? 96 : 120, t); o.frequency.exponentialRampToValueAtTime(24, t + (isHeavy ? 0.55 : 0.28));
    const og = ctx.createGain(); og.gain.setValueAtTime(isHeavy ? 0.42 : 0.26, t); og.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.65 : 0.32));
    o.connect(og); og.connect(ctx.destination); o.start(t); o.stop(t + (isHeavy ? 0.7 : 0.35));

    const s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isHeavy ? 420 : 620, t); lp.frequency.exponentialRampToValueAtTime(80, t + dur);
    const ng = ctx.createGain(); ng.gain.setValueAtTime(isHeavy ? 0.45 : 0.25, t); ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(lp); lp.connect(ng); ng.connect(ctx.destination); s.start(t); s.stop(t + dur + 0.05);
  }

  _playWarningBeep(isPullUp = false) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(isPullUp ? 640 : 480, t);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.032, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.16);
  }

  _setThrottle(val) {
    if (!this.active) return;
    const pct = Math.max(0, Math.min(1, val));
    this.active.throttle = pct; this.active.afterburner = pct >= 0.92;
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

    const cv = document.createElement('canvas'); cv.id = 'jet-wt-canvas';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    const resizeHudCv = () => {
      const w = Math.max(320, Math.min(1280, window.innerWidth));
      const h = Math.max(240, Math.round(w * (window.innerHeight / Math.max(1, window.innerWidth))));
      cv.width = w; cv.height = h;
    };
    resizeHudCv();
    this.hudCanvas = cv; this.hudCtx = cv.getContext('2d'); wrap.appendChild(cv);

    const pcLockBadge = document.createElement('button');
    pcLockBadge.type = 'button';
    pcLockBadge.textContent = 'CLICK TO LOCK MOUSE FLIGHT · ESC UNLOCKS';
    pcLockBadge.style.cssText = 'position:absolute;left:50%;top:64%;transform:translateX(-50%);display:none;pointer-events:auto;cursor:pointer;background:rgba(14,22,16,0.82);border:1px solid rgba(120,240,144,0.62);color:#dcf8e0;border-radius:5px;padding:6px 14px;font:bold 10px monospace;letter-spacing:0.1em;';
    pcLockBadge.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this._requestFlightLock(); });
    wrap.appendChild(pcLockBadge);
    this.pcLockBadge = pcLockBadge;

    const pcHintBar = document.createElement('div');
    pcHintBar.style.cssText = 'position:absolute;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));display:none;pointer-events:none;background:rgba(12,18,14,0.66);border:1px solid rgba(120,240,144,0.34);border-radius:4px;padding:5px 8px;font:600 9px/1.5 monospace;color:#d6f5dc;max-width:410px;';
    pcHintBar.innerHTML = '<b>MOUSE</b> Steer &amp; Aim · <b>W/SHIFT</b> Thr+ · <b>S/Z</b> Thr- · <b>A/D</b> Roll · <b>Q/E</b> Rudder<br><b>LMB/SPACE</b> Fire · <b>RMB/T</b> Lock · <b>SCR/R</b> Wpn · <b>C</b> Ckp · <b>V</b> Cam · <b>G</b> Gear · <b>B</b> Brk · <b>X</b> Flr · <b>F</b> Exit';
    wrap.appendChild(pcHintBar);
    this.pcHintBar = pcHintBar;

    const joyZone = document.createElement('div'); joyZone.id = 'jet-joy-zone';
    joyZone.style.cssText = 'position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(22px,env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;background:rgba(14,20,16,0.56);border:2px solid rgba(120,240,144,0.48);pointer-events:auto;touch-action:none;';
    const joyKnob = document.createElement('div');
    joyKnob.style.cssText = 'position:absolute;left:50%;top:50%;width:52px;height:52px;transform:translate(-50%,-50%);border-radius:50%;background:rgba(120,240,144,0.42);border:2px solid #78f090;pointer-events:none;';
    const joyLbl = document.createElement('div');
    joyLbl.style.cssText = 'position:absolute;left:0;right:0;top:-18px;text-align:center;font:bold 9px monospace;color:#9df5ac;pointer-events:none;';
    joyLbl.textContent = 'PITCH / BANK';
    joyZone.append(joyKnob, joyLbl); wrap.appendChild(joyZone);
    this.jetJoyZone = joyZone;

    this.joy = { id: null, sx: 0, sy: 0, x: 0, y: 0, knob: joyKnob };
    joyZone.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (this.joy.id !== null) return;
      this.joy.id = e.pointerId; joyZone.setPointerCapture(e.pointerId);
      const r = joyZone.getBoundingClientRect(); this.joy.sx = r.left + r.width / 2; this.joy.sy = r.top + r.height / 2;
      this._updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', e => { if (e.pointerId === this.joy.id) { e.preventDefault(); e.stopPropagation(); this._updateJoy(e.clientX, e.clientY); } });
    const endJoy = e => { if (e.pointerId === this.joy.id) { this.joy.id = null; this.joy.x = 0; this.joy.y = 0; joyKnob.style.transform = 'translate(-50%,-50%)'; } };
    joyZone.addEventListener('pointerup', endJoy); joyZone.addEventListener('pointercancel', endJoy);

    const deck = document.createElement('div');
    deck.style.cssText = 'position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:8px;align-items:flex-end;pointer-events:auto;';

    const mkBtn = (txt, fn, w = 46, h = 38, color = 'rgba(16,22,18,0.86)') => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
      b.style.cssText = `width:${w}px;height:${h}px;background:${color};border:1px solid rgba(120,240,144,0.55);color:#dcf8e0;font:bold 10px monospace;border-radius:6px;touch-action:none;padding:2px;cursor:pointer;`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(b); });
      return b;
    };

    const thrBtns = document.createElement('div'); thrBtns.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:center;';
    const bMax = mkBtn('MAX', () => { this._setThrottle(1.0); }, 44, 34, 'rgba(38,90,46,0.92)');
    const bUp = mkBtn('THR+', () => { if (this.active) this._setThrottle(this.active.throttle + 0.25); }, 44, 34, 'rgba(26,62,34,0.9)');
    const bDn = mkBtn('THR-', () => { if (this.active) this._setThrottle(this.active.throttle - 0.25); }, 44, 34, 'rgba(54,48,26,0.9)');
    const bIdle = mkBtn('IDLE', () => { this._setThrottle(0.0); }, 44, 34, 'rgba(72,34,26,0.9)');
    thrBtns.append(bMax, bUp, bDn, bIdle);

    const spdWrap = document.createElement('div'); spdWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;';
    const spdValLbl = document.createElement('div'); spdValLbl.style.cssText = 'font:bold 10px monospace;color:#82e0ff;white-space:nowrap;'; spdValLbl.textContent = '0 KTS';
    const spdTrack = document.createElement('div'); spdTrack.style.cssText = 'width:22px;height:146px;background:rgba(12,18,22,0.86);border:1px solid rgba(130,224,255,0.55);border-radius:11px;position:relative;overflow:hidden;';
    const spdBar = document.createElement('div'); spdBar.style.cssText = 'position:absolute;bottom:0;left:0;right:0;height:0%;background:#5bc8f0;border-radius:11px;';
    const toTick = document.createElement('div'); toTick.style.cssText = 'position:absolute;bottom:43%;left:0;right:0;height:2px;background:#ffe066;pointer-events:none;';
    spdTrack.append(spdBar, toTick);
    const spdTag = document.createElement('div'); spdTag.style.cssText = 'font:bold 9px monospace;color:#82e0ff;'; spdTag.textContent = 'SPD';
    spdWrap.append(spdValLbl, spdTrack, spdTag);
    this.spdUi = { bar: spdBar, lbl: spdValLbl };

    const thWrap = document.createElement('div'); thWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px;';
    const thValLbl = document.createElement('div'); thValLbl.style.cssText = 'font:bold 10px monospace;color:#78f090;'; thValLbl.textContent = '0%';
    const thTrack = document.createElement('div'); thTrack.style.cssText = 'width:48px;height:146px;background:rgba(14,22,16,0.88);border:2px solid rgba(120,240,144,0.65);border-radius:20px;position:relative;touch-action:none;';
    const thBar = document.createElement('div'); thBar.style.cssText = 'position:absolute;bottom:0;left:0;right:0;height:0%;background:rgba(120,240,144,0.72);border-radius:18px;pointer-events:none;';
    const thHandle = document.createElement('div'); thHandle.style.cssText = 'position:absolute;bottom:0%;left:50%;transform:translate(-50%,50%);width:52px;height:22px;background:#78f090;color:#101810;font:bold 9px monospace;display:flex;align-items:center;justify-content:center;border-radius:5px;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,0.65);'; thHandle.textContent = 'THR';
    thTrack.append(thBar, thHandle);
    const thTag = document.createElement('div'); thTag.style.cssText = 'font:bold 9px monospace;color:#78f090;'; thTag.textContent = 'THR';
    thWrap.append(thValLbl, thTrack, thTag);
    this.thUi = { bar: thBar, handle: thHandle, lbl: thValLbl };

    const updateThrTouch = (cy) => { const r = thTrack.getBoundingClientRect(); this._setThrottle((r.bottom - cy) / Math.max(1, r.height)); };
    thTrack.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.thPtrId = e.pointerId; try { thTrack.setPointerCapture(e.pointerId); } catch (_) {} updateThrTouch(e.clientY); });
    thTrack.addEventListener('pointermove', e => { if (e.pointerId !== this.thPtrId) return; e.preventDefault(); e.stopPropagation(); updateThrTouch(e.clientY); });
    const endThr = e => { if (e.pointerId === this.thPtrId) this.thPtrId = null; };
    thTrack.addEventListener('pointerup', endThr); thTrack.addEventListener('pointercancel', endThr);

    deck.append(thrBtns, spdWrap, thWrap);

    const btnCol = document.createElement('div'); btnCol.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:flex-end;';

    const btnRow1 = document.createElement('div'); btnRow1.style.cssText = 'display:flex;gap:4px;';
    this.btnCkp = mkBtn('CKP', () => {
      this.camMode = this.camMode === 0 ? 1 : 0;
      this.btnCkp.style.borderColor = this.camMode === 0 ? '#78f090' : '#456645';
      this.cb.onToast && this.cb.onToast(this.camMode === 0 ? 'VIEW: 1ST PERSON COCKPIT' : 'VIEW: 3RD PERSON CHASE');
    }, 42, 36, 'rgba(30,52,62,0.9)');
    this.btnFlare = mkBtn('FLR', () => { if (this.enemyTheater) this.enemyTheater.popJetFlares(); }, 42, 36, 'rgba(78,56,18,0.92)');
    const rudL = mkBtn('◀R', () => { this.rudderInput = -1; }, 40, 36);
    const rudR = mkBtn('R▶', () => { this.rudderInput = 1; }, 40, 36);
    const endRud = () => { this.rudderInput = 0; };
    rudL.addEventListener('pointerup', endRud); rudL.addEventListener('pointercancel', endRud);
    rudR.addEventListener('pointerup', endRud); rudR.addEventListener('pointercancel', endRud);
    btnRow1.append(this.btnCkp, this.btnFlare, rudL, rudR);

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
    this.btnFire = mkBtn('FIRE', () => { this.firing = true; this.fireWeapon(); }, 86, 52, 'rgba(116,42,32,0.88)');
    const endFire = () => { this.firing = false; if (!this.mouseFiring) this._playGau8Audio(false); };
    this.btnFire.addEventListener('pointerup', endFire); this.btnFire.addEventListener('pointercancel', endFire);
    this.btnExit = mkBtn('EXIT', () => this.exitPilot(), 52, 52, 'rgba(64,30,26,0.9)');
    btnRow4.append(this.btnFire, this.btnExit);

    btnCol.append(btnRow1, btnRow2, btnRow3, btnRow4);
    deck.appendChild(btnCol);
    wrap.appendChild(deck);
    document.body.appendChild(wrap);
    this.hudEl = wrap;

    window.addEventListener('resize', resizeHudCv);
  }

  _syncBars() {
    const jet = this.active; if (!jet) return;
    const thPct = Math.round(Math.max(0, Math.min(1, jet.throttle)) * 100);
    if (this.thUi && (thPct !== this._lastThPct || jet.afterburner !== this._lastAb)) {
      this._lastThPct = thPct;
      this._lastAb = jet.afterburner;
      this.thUi.bar.style.height = thPct + '%';
      this.thUi.bar.style.background = jet.afterburner ? '#ff8b4d' : 'rgba(120,240,144,0.72)';
      this.thUi.handle.style.bottom = thPct + '%';
      this.thUi.handle.style.background = jet.afterburner ? '#ff8b4d' : '#78f090';
      this.thUi.lbl.textContent = thPct + '%';
    }
    const kts = Math.round(jet.speed * KTS_PER_MPS);
    if (this.spdUi && kts !== this._lastSpdKts) {
      this._lastSpdKts = kts;
      const spdPct = Math.max(0, Math.min(100, (kts / MAX_SPEED_KTS) * 100));
      this.spdUi.bar.style.height = spdPct + '%';
      this.spdUi.bar.style.background = kts < 45 ? '#5bc8f0' : (kts > 98 ? '#ffbe4d' : '#78f090');
      this.spdUi.lbl.textContent = kts + ' KTS';
    }
  }

  _updateJoy(cx, cy) {
    const maxR = 48; let dx = cx - this.joy.sx, dy = cy - this.joy.sy; const len = Math.hypot(dx, dy);
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
    this.joy.x = dx / maxR; this.joy.y = dy / maxR;
    this.joy.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  _buildHangarModal() {
    const modal = document.createElement('div'); modal.id = 'jet-hangar-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(12,14,12,0.92);z-index:32;display:none;flex-direction:column;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f0f5e8;user-select:none;touch-action:none;';
    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:820px;max-height:92vh;background:rgba(20,24,20,0.95);border:1px solid rgba(120,240,144,0.45);border-radius:6px;display:flex;flex-direction:column;gap:8px;padding:12px;';
    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(120,240,144,0.3);padding-bottom:6px;';
    top.innerHTML = '<span style="font-size:12px;font-weight:700;letter-spacing:0.18em;color:#78f090;">SUPERBASE AIR WING // FLIGHT HANGAR</span>';
    const closeBtn = document.createElement('button'); closeBtn.textContent = 'CLOSE';
    closeBtn.style.cssText = 'background:#4c3528;border:1px solid #c2b086;color:#f7f1e3;border-radius:4px;padding:6px 14px;font:bold 11px monospace;cursor:pointer;';
    closeBtn.onclick = () => { modal.style.display = 'none'; };
    top.appendChild(closeBtn);

    const body = document.createElement('div');
    body.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px;align-items:stretch;justify-content:center;overflow-y:auto;';
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 240;
    cv.style.cssText = 'width:300px;height:240px;background:radial-gradient(circle,#283228 0%,#101510 100%);border:1px solid rgba(120,240,144,0.35);border-radius:4px;align-self:center;';

    const infoCol = document.createElement('div');
    infoCol.style.cssText = 'flex:1;min-width:240px;display:flex;flex-direction:column;gap:8px;text-align:left;font-size:11px;';
    const tabs = document.createElement('div'); tabs.style.cssText = 'display:flex;gap:6px;';
    const mkTab = (id, txt) => {
      const b = document.createElement('button'); b.textContent = txt; b.dataset.jet = id;
      b.style.cssText = 'flex:1;background:rgba(28,34,28,0.9);border:1px solid rgba(120,240,144,0.4);color:#d0ecd4;padding:8px;font:bold 11px monospace;border-radius:4px;cursor:pointer;';
      b.onclick = () => { this._selectHangarJet(id); }; tabs.appendChild(b); return b;
    };
    mkTab('f16', 'F-16 FALCON'); mkTab('f18', 'F/A-18 HORNET'); mkTab('a10', 'A-10 WARTHOG');

    const desc = document.createElement('div'); desc.id = 'jet-menu-desc';
    desc.style.cssText = 'line-height:1.45;color:#dde5dc;background:rgba(16,20,16,0.7);padding:8px;border-radius:4px;border:1px solid rgba(120,240,144,0.2);';

    const actRow = document.createElement('div'); actRow.style.cssText = 'display:flex;gap:8px;margin-top:auto;';
    const btnRunway = document.createElement('button'); btnRunway.textContent = 'DEPLOY TO RUNWAY';
    btnRunway.style.cssText = 'flex:1;background:#385e3a;border:1px solid #78f090;color:#f0ffe8;padding:10px;font:bold 11px monospace;border-radius:4px;cursor:pointer;';
    btnRunway.onclick = () => { if (this._deployHangarJet(this.hangarSelected, 'runway')) modal.style.display = 'none'; };
    const btnHangar = document.createElement('button'); btnHangar.textContent = 'SPAWN IN HANGAR';
    btnHangar.style.cssText = 'flex:1;background:#2b3a4a;border:1px solid #82b8e6;color:#e8f4fc;padding:10px;font:bold 11px monospace;border-radius:4px;cursor:pointer;';
    btnHangar.onclick = () => { if (this._deployHangarJet(this.hangarSelected, 'hangar')) modal.style.display = 'none'; };

    actRow.append(btnRunway, btnHangar); infoCol.append(tabs, desc, actRow); body.append(cv, infoCol);
    card.append(top, body); modal.appendChild(card); document.body.appendChild(modal);

    this.hangarModal = modal; this.hangarCanvas = cv; this.hangarCtx = cv.getContext('2d'); this.hangarSelected = 'f16';
    this.menuScene = new THREE.Scene();
    this.menuScene.background = new THREE.Color(0x182018);
    this.menuCam = new THREE.PerspectiveCamera(38, 300 / 240, 0.1, 50);
    this.menuCam.position.set(0, 3.2, 12.2); this.menuCam.lookAt(0, 1.3, 0);
    this.menuScene.add(new THREE.HemisphereLight(0xdce8dc, 0x334433, 1.35));
    const dL = new THREE.DirectionalLight(0xfff0d0, 1.5); dL.position.set(5, 7, 6); this.menuScene.add(dL);
    this.menuJetModels = { f16: buildJetMesh('f16', this.shared), f18: buildJetMesh('f18', this.shared), a10: buildJetMesh('a10', this.shared) };
    for (const k of Object.keys(this.menuJetModels)) { this.menuJetModels[k].root.visible = (k === 'f16'); this.menuScene.add(this.menuJetModels[k].root); }
  }

  openHangarMenu() {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    this.hangarModal.style.display = 'flex';
    this._selectHangarJet(this.hangarSelected || 'f16');
  }

  _selectHangarJet(type) {
    this.hangarSelected = type;
    const spec = JET_SPECS[type], jet = this.fleet.find(j => j.type === type), busy = jet && jet.missionLocked;
    for (const k of Object.keys(this.menuJetModels)) this.menuJetModels[k].root.visible = (k === type);
    const dEl = document.getElementById('jet-menu-desc');
    if (dEl) {
      dEl.innerHTML =
        `<b style="color:#78f090;font-size:13px;">${spec.name}</b>` +
        (busy ? ` <span style="color:#ffbe4d;">[ON AIR STRIKE]</span>` : ` <span style="color:#78f090;">[AVAILABLE]</span>`) +
        `<br><span style="color:#9ad4a4;">ROLE: ${spec.role}</span><br>${spec.desc}<br><br>` +
        `MAX SPD: ${MAX_SPEED_KTS} KTS · 1ST PERSON: C / CKP · FLARES: X / FLR<br>` +
        `WEAPONS: ${spec.weapons.map(w => w.name + ` (${w.ammo})`).join(' · ')}`;
    }
    this.hangarModal.querySelectorAll('button[data-jet]').forEach(b => {
      b.style.borderColor = b.dataset.jet === type ? '#78f090' : 'rgba(120,240,144,0.4)';
      b.style.background = b.dataset.jet === type ? '#344634' : 'rgba(28,34,28,0.9)';
    });
  }

  _deployHangarJet(type, loc = 'runway') {
    const jet = this.fleet.find(j => j.type === type);
    if (!jet) return false;
    if (jet.missionLocked) { this.cb.onToast && this.cb.onToast(`${jet.spec.short} IS ON AN AIR STRIKE MISSION`); return false; }
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    this.returnJetToHome(jet);
    if (loc === 'runway') { jet.x = bx - 138; jet.z = bz - 42; jet.yaw = -Math.PI / 2; }
    else { jet.x = type === 'f18' ? bx - 76 : bx - 110; jet.z = bz - 88; jet.yaw = Math.PI; }
    jet.y = getWalkHeight(jet.x, jet.z);
    jet.root.position.set(jet.x, jet.y, jet.z); jet.root.rotation.order = 'YXZ'; jet.root.rotation.set(0, jet.yaw, 0);
    this.enterPilot(jet);
    this.cb.onToast && this.cb.onToast(`${jet.spec.name} READY — W/SHIFT TO TAKE OFF`);
    return true;
  }

  enterPilot(jet) {
    if (!jet || jet.crashed) return false;
    if (jet.missionLocked) { this.cb.onToast && this.cb.onToast(`${jet.spec.short} IS ON AN AIR STRIKE MISSION`); return false; }
    this.active = jet; this.camMode = 1; this._syncCockpitStyle(jet.type);
    this.joy.x = 0; this.joy.y = 0; this.joy.id = null;
    if (this.joy.knob) this.joy.knob.style.transform = 'translate(-50%,-50%)';
    this.kbRoll = 0; this.aimYaw = jet.yaw; this.aimPitch = 0; this.mouseAimActive = false; this.mouseFiring = false;
    this.rudderInput = 0; this._kbRudder = false; this._keyLatch = {};
    this.firing = false; this.thPtrId = null;
    this._lastThPct = -1; this._lastSpdKts = -1; this._lastAb = null;
    this._hudDrawTimer = 1.0;
    this.hudEl.style.display = 'block';
    if (this.btnCkp) this.btnCkp.style.borderColor = '#456645';
    if (this.btnGear) this.btnGear.style.borderColor = jet.gearDown ? '#78f090' : '#456645';
    if (this.btnBrake) this.btnBrake.style.borderColor = jet.airBrakeOpen ? '#f0c452' : '#456645';
    if (this.btnLvl) this.btnLvl.style.borderColor = this.assist ? '#78f090' : '#456645';
    this._onPtrLockChange();
    this._syncBars(); this._startJetAudio(jet.type);
    this.cb.onModeChange && this.cb.onModeChange();
    return true;
  }

  exitPilot(force = false) {
    const jet = this.active; if (!jet) return;
    if (!force && !jet.grounded && jet.speed > 25) {
      this.cb.onToast && this.cb.onToast(`SLOW DOWN TO EXIT (${Math.round(jet.speed * KTS_PER_MPS)} KTS)`);
      return;
    }
    if (this.renderer && document.pointerLockElement === this.renderer.domElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    this.cockpitRig.visible = false; this.active = null; this.firing = false; this.mouseFiring = false; this.thPtrId = null;
    this.rudderInput = 0; this.kbRoll = 0; this.mouseAimActive = false; this._kbRudder = false; this.joy.x = 0; this.joy.y = 0;
    if (this.pcHintBar) this.pcHintBar.style.display = 'none';
    if (this.pcLockBadge) this.pcLockBadge.style.display = 'none';
    this._stopJetAudio(); this.hudEl.style.display = 'none';
    if (this.activeCam) { this.activeCam.fov = 68; this.activeCam.rotation.z = 0; this.activeCam.updateProjectionMatrix(); }
    if (!jet.missionLocked) this.returnJetToHome(jet);
    this.cb.onModeChange && this.cb.onModeChange();
    if (!force) this.cb.onToast && this.cb.onToast(`EXITED ${jet.spec.name} — RETURNED TO BASE`);
  }

  _triggerCrash(jet, reason = 'CRASHED INTO TERRAIN') {
    const cx = jet.x, cy = jet.y, cz = jet.z;
    this.spawnExplosion(cx, cy, cz, 2.0);
    this.exitPilot(true); this.returnJetToHome(jet);
    this.cb.onToast && this.cb.onToast(reason);
    if (this.cb.onPlayerHit) this.cb.onPlayerHit(999);
  }

  _checkBuildingCrash(jet) {
    if (jet.grounded || jet.takeoffGrace > 0.35 || jet.y > 42) return null;
    const cols = this.world.queryColliders ? this.world.queryColliders(jet.x - 3.5, jet.z - 3.5, jet.x + 3.5, jet.z + 3.5) : this.world.colliders;
    if (!cols) return null;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (jet.x + 2.4 > c.minX && jet.x - 2.4 < c.maxX && jet.z + 2.4 > c.minZ && jet.z - 2.4 < c.maxZ && jet.y + 1.8 > c.minY && jet.y - 0.3 < c.maxY) return c;
    }
    return null;
  }

  toggleGear() {
    const jet = this.active; if (!jet) return;
    if (jet.grounded && jet.gearDown) { this.cb.onToast && this.cb.onToast('GEAR LOCKED ON GROUND — TAKE OFF FIRST'); return; }
    jet.gearDown = !jet.gearDown;
    if (this.btnGear) this.btnGear.style.borderColor = jet.gearDown ? '#78f090' : '#456645';
    this.cb.onToast && this.cb.onToast(jet.gearDown ? 'LANDING GEAR: DOWN' : 'LANDING GEAR: UP');
  }

  toggleAirBrake() {
    const jet = this.active; if (!jet) return;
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
    if (this.btnCkp) this.btnCkp.style.borderColor = this.camMode === 0 ? '#78f090' : '#456645';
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
    const jet = this.active; if (!jet || jet.crashed || jet.fireCd > 0) return;
    const wIdx = jet.selectedWpnIdx, w = jet.spec.weapons[wIdx];
    if (jet.ammo[wIdx] <= 0) { this.cb.onToast && this.cb.onToast(`OUT OF ${w.name}!`); return; }
    jet.ammo[wIdx]--; jet.fireCd = w.cd;
    const p = this.projectiles.find(o => !o.active); if (!p) return;

    const mp = jet.muzzlePos || [0, 0, -4];
    _v1.set(mp[0], mp[1], mp[2]).applyEuler(jet.root.rotation).add(jet.root.position);
    _fwd.set(0, 0, -1).applyEuler(jet.root.rotation);
    p.active = true; this._activeProjCount++;
    p.type = w.kind; p.dmg = w.dmg; p.splash = w.splash; p.trailClock = 0;
    p.pos.copy(_v1); p.mesh.position.copy(_v1);

    if (w.kind === 'gun') {
      p.life = 2.4; p.vel.copy(_fwd).multiplyScalar(w.speed).addScaledVector(_v2.set(jet.vx, jet.vy, jet.vz), 0.7);
      p.mesh.geometry = p.bGeo; p.mesh.material = p.bMat;
      if (jet.type === 'a10') this._playGau8Audio(true); else this.audio.playShot && this.audio.playShot('m4');
    } else if (w.kind === 'bomb') {
      p.life = 8.0; p.vel.set(jet.vx, jet.vy, jet.vz).addScaledVector(_fwd, 12);
      p.mesh.geometry = p.bombGeo; p.mesh.material = p.mslMat;
    } else if (w.kind === 'missile' || w.kind === 'rocket') {
      p.life = 6.0; p.target = this.selectedTarget;
      p.vel.copy(_fwd).multiplyScalar(w.speed).addScaledVector(_v2.set(jet.vx, jet.vy, jet.vz), 0.8);
      p.mesh.geometry = p.mslGeo; p.mesh.material = p.mslMat;
    }
    _v3.copy(p.pos).add(p.vel); p.mesh.lookAt(_v3); p.mesh.visible = true;
  }

  _updatePhysics(jet, dt) {
    const groundY = getWalkHeight(jet.x, jet.z);
    if (jet.takeoffGrace > 0) jet.takeoffGrace = Math.max(0, jet.takeoffGrace - dt);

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

    const manualRoll = Math.abs(this.kbRoll) > 0.05;
    const stickX = Math.max(-1, Math.min(1, this.joy.x + this.kbRoll));
    const stickY = Math.max(-1, Math.min(1, this.joy.y));
    const yawIn = this.rudderInput || 0;
    let justLiftedOff = false;

    // War Thunder smooth Mouse-Aim Instructor vs Touch Joystick / Manual Roll
    if (this.mouseAimActive && !manualRoll && Math.abs(this.joy.x) < 0.05 && Math.abs(this.joy.y) < 0.05) {
      const yawErr = wrapAng(this.aimYaw - jet.yaw);
      if (jet.grounded) {
        jet.roll += (0 - jet.roll) * Math.min(1, dt * 10); jet.rollRate = 0;
        const steerAuth = Math.min(1, jet.speed / 10);
        jet.yawRate = Math.max(-0.95, Math.min(0.95, yawErr * 1.8 - yawIn * 0.95)) * steerAuth;
        jet.yaw = wrapAng(jet.yaw + jet.yawRate * dt);
        const wantLift = (jet.speed >= TAKEOFF_MPS && this.aimPitch > 0.08 && jet.throttle >= 0.4 && !jet.airBrakeOpen)
          || (jet.speed >= AUTO_TAKEOFF_MPS && jet.throttle >= 0.5 && !jet.airBrakeOpen);
        if (wantLift) {
          jet.grounded = false; jet.takeoffGrace = 1.2;
          jet.pitch = Math.max(0.18, Math.min(0.32, this.aimPitch > 0.08 ? this.aimPitch : 0.18));
          jet.y = groundY + 0.85; justLiftedOff = true;
          this.cb.onToast && this.cb.onToast('AIRBORNE!');
        } else { jet.pitch += (0 - jet.pitch) * Math.min(1, dt * 8); jet.vy = 0; }
        jet.pitchRate = 0; jet.stall = false;
      } else {
        const turnAuthority = Math.max(0.5, Math.min(1.0, jet.speed / 26));
        const targetRoll = Math.max(-MAX_BANK_RAD, Math.min(MAX_BANK_RAD, yawErr * 2.25));
        const newRoll = jet.roll + (targetRoll - jet.roll) * Math.min(1, dt * 5.8);
        jet.rollRate = (newRoll - jet.roll) / Math.max(0.001, dt);
        jet.roll = newRoll;

        jet.yawRate = Math.sin(jet.roll) * 1.05 * turnAuthority + Math.max(-0.42, Math.min(0.42, yawErr * 0.95)) - yawIn * 0.55;
        jet.yaw = wrapAng(jet.yaw + jet.yawRate * dt);

        const minClimbPitch = jet.takeoffGrace > 0.4 ? 0.12 : -MAX_PITCH_RAD;
        jet.stall = jet.takeoffGrace <= 0 && jet.speed < STALL_MPS;
        const stallBias = jet.stall ? -0.18 : 0;
        const tgtPitch = Math.max(minClimbPitch, Math.min(MAX_PITCH_RAD, this.aimPitch + stallBias));
        const newPitch = jet.pitch + (tgtPitch - jet.pitch) * Math.min(1, dt * 5.2);
        jet.pitchRate = (newPitch - jet.pitch) / Math.max(0.001, dt);
        jet.pitch = newPitch;
      }
    } else {
      const pitchIn = -stickY, rollIn = stickX;
      if (jet.grounded) {
        jet.roll += (0 - jet.roll) * Math.min(1, dt * 10); jet.rollRate = 0;
        const steerAuth = Math.min(1, jet.speed / 12);
        jet.yawRate = (-rollIn * 0.75 - yawIn * 0.95) * steerAuth; jet.yaw = wrapAng(jet.yaw + jet.yawRate * dt);

        const canManualLift = jet.speed >= TAKEOFF_MPS && pitchIn > 0.12 && jet.throttle >= 0.4 && !jet.airBrakeOpen;
        const canAutoLift = jet.speed >= AUTO_TAKEOFF_MPS && jet.throttle >= 0.5 && !jet.airBrakeOpen;

        if (canManualLift || canAutoLift) {
          jet.grounded = false; jet.takeoffGrace = 1.2;
          jet.pitch = Math.max(0.18, Math.min(0.32, pitchIn > 0.12 ? pitchIn * 0.32 : 0.18));
          jet.y = groundY + 0.85; justLiftedOff = true;
          this.cb.onToast && this.cb.onToast('AIRBORNE!');
        } else { jet.pitch += (0 - jet.pitch) * Math.min(1, dt * 8); jet.vy = 0; }
        jet.pitchRate = 0; jet.stall = false;
      } else {
        const turnAuthority = Math.max(0.45, Math.min(1.0, jet.speed / 28));
        const targetRoll = Math.abs(rollIn) > 0.05 ? (-rollIn * MAX_BANK_RAD) : (this.assist ? 0 : jet.roll);
        const newRoll = jet.roll + (targetRoll - jet.roll) * Math.min(1, dt * 5.0);
        jet.rollRate = (newRoll - jet.roll) / Math.max(0.001, dt);
        jet.roll = Math.max(-MAX_BANK_RAD, Math.min(MAX_BANK_RAD, newRoll));

        jet.yawRate = Math.sin(jet.roll) * 0.95 * turnAuthority + (-yawIn * 0.55);
        jet.yaw = wrapAng(jet.yaw + jet.yawRate * dt);

        const minClimbPitch = jet.takeoffGrace > 0.4 ? 0.12 : -MAX_PITCH_RAD;
        const targetPitch = Math.abs(pitchIn) > 0.05 ? (pitchIn * MAX_PITCH_RAD) : (this.assist ? (jet.takeoffGrace > 0.4 ? 0.16 : 0) : jet.pitch);
        jet.stall = jet.takeoffGrace <= 0 && jet.speed < STALL_MPS;
        const stallBias = jet.stall ? -0.18 : 0;
        const newPitch = jet.pitch + ((targetPitch + stallBias) - jet.pitch) * Math.min(1, dt * 3.8);
        jet.pitchRate = (newPitch - jet.pitch) / Math.max(0.001, dt);
        jet.pitch = Math.max(minClimbPitch, Math.min(MAX_PITCH_RAD, newPitch));
      }
      if (manualRoll) { this.aimYaw = jet.yaw; this.aimPitch = jet.pitch; }
    }

    _euler.set(jet.pitch, jet.yaw, jet.roll, 'YXZ'); _q1.setFromEuler(_euler); _fwd.set(0, 0, -1).applyQuaternion(_q1);
    jet.vx = _fwd.x * jet.speed; jet.vz = _fwd.z * jet.speed;
    if (!jet.grounded) { const sink = jet.stall ? (STALL_MPS - jet.speed) * 0.45 : 0; jet.vy = _fwd.y * jet.speed - sink; if (justLiftedOff) jet.vy = Math.max(4.5, jet.vy); }
    jet.x += jet.vx * dt; jet.z += jet.vz * dt; jet.y += jet.vy * dt;

    if (this._checkBuildingCrash(jet)) { this._triggerCrash(jet, 'KIA — COLLIDED WITH BUILDING'); return; }

    const bound = WORLD_HALF - 180;
    if (Math.abs(jet.x) > bound || Math.abs(jet.z) > bound) {
      jet.x = Math.max(-bound, Math.min(bound, jet.x)); jet.z = Math.max(-bound, Math.min(bound, jet.z));
      jet.yaw = Math.atan2(jet.x, jet.z);
      this.aimYaw = jet.yaw;
    }
    if (jet.y > MAX_ALT_M) { jet.y = MAX_ALT_M; if (jet.pitch > 0) jet.pitch *= 0.85; }

    const nextGroundY = getWalkHeight(jet.x, jet.z);
    if (jet.grounded) { jet.y = nextGroundY; jet.vy = 0; }
    else if (jet.y <= nextGroundY + 0.12) {
      if (jet.takeoffGrace > 0 || jet.vy >= -0.5) jet.y = Math.max(jet.y, nextGroundY + 0.15);
      else if (jet.gearDown && jet.pitch > -0.35 && jet.vy >= -12.5) {
        jet.y = nextGroundY; jet.grounded = true; jet.pitch = 0; jet.roll = 0; jet.vy = 0;
        this.cb.onToast && this.cb.onToast('TOUCHDOWN — S/IDLE OR BRK TO STOP');
      } else {
        this._triggerCrash(jet, jet.gearDown ? 'KIA — HARD IMPACT' : 'KIA — CRASHED (NO GEAR)');
        return;
      }
    }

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
    if (jet.afterburners) for (const ab of jet.afterburners) { ab.visible = showAb; if (showAb) ab.scale.set(1, 1 + Math.sin(jet.flamePhase) * 0.12, 1); }

    jet.root.position.set(jet.x, jet.y, jet.z); jet.root.rotation.order = 'YXZ'; jet.root.rotation.set(jet.pitch, jet.yaw, jet.roll);

    const agl = Math.max(0, jet.y - nextGroundY);
    if (agl < 18 && !jet.grounded && jet.takeoffGrace <= 0 && jet.vy < -2.5 && !jet.gearDown && this.warnCd <= 0) {
      this._playWarningBeep(true); this.warnCd = 0.65;
    }
  }

  _renderTargetingHud(jet, dt) {
    this.targetTimer += dt;
    if (this.targetTimer > 0.5) {
      this.targetTimer = 0; this.targets = [];
      for (const s of SECTORS) {
        if (s.initOwner === -1 || s.owner === -1) this.targets.push({ id: s.id, name: `SEC ${s.id} ${s.name}`, x: s.fx, y: getTerrainHeight(s.fx, s.fz) + 2, z: s.fz, hostile: true });
      }
      if (this.enemyTheater && Array.isArray(this.enemyTheater.enemyVehicles)) {
        for (const ev of this.enemyTheater.enemyVehicles) {
          if (!ev.destroyed) this.targets.push({ id: ev.type, name: `ENM ${ev.type.toUpperCase()}`, x: ev.x, y: ev.y + 1.5, z: ev.z, hostile: true });
        }
      }
      if (this.vehicles && Array.isArray(this.vehicles.list)) {
        for (const v of this.vehicles.list) if (v !== jet && !v.destroyed) this.targets.push({ id: v.type, name: v.spec.name, x: v.x, y: v.y + 1.2, z: v.z, hostile: false });
      }
    }

    this._hudDrawTimer += dt;
    if (this._hudDrawTimer < 0.033) return;
    this._hudDrawTimer = 0;

    const ctx = this.hudCtx; if (!ctx || !this.hudCanvas) return;
    const W = this.hudCanvas.width, H = this.hudCanvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!this.active) return;

    const cx = W * 0.5, cy = H * 0.5;
    ctx.strokeStyle = '#78f090'; ctx.fillStyle = '#78f090'; ctx.lineWidth = 1.5; ctx.textAlign = 'left';

    const kts = Math.round(jet.speed * KTS_PER_MPS), agl = Math.max(0, Math.round(jet.y - getTerrainHeight(jet.x, jet.z)));
    const hdg = String(Math.round(((-jet.yaw * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0'), w = jet.spec.weapons[jet.selectedWpnIdx];
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`IAS  ${kts}/${MAX_SPEED_KTS} KTS`, 16, 62);
    ctx.fillText(`ALT  ${agl} M`, 16, 80);
    ctx.fillText(`THR  ${Math.round(jet.throttle * 100)}%${jet.airBrakeOpen ? ' [BRK]' : ''}`, 16, 98);
    ctx.fillText(`GEAR ${jet.gearDown ? 'DOWN' : 'UP'}`, 16, 116);
    if (w) ctx.fillText(`WPN  ${w.name} (${jet.ammo[jet.selectedWpnIdx]})`, 16, 134);

    ctx.textAlign = 'center';
    ctx.fillText(`HDG ${hdg}°  ·  ${jet.spec.short}  ·  ${this.camMode === 0 ? 'COCKPIT' : (this.camMode === 1 ? 'CHASE' : (this.camMode === 2 ? 'ORBIT' : (this.camMode === 3 ? 'REAR' : 'TGP')))}`, cx, 42);

    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.moveTo(cx - 22, cy); ctx.lineTo(cx - 12, cy); ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 22, cy); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy - 18); ctx.stroke();

    // War Thunder Mouse-Aim Cursor Circle
    if (this.mouseAimActive && this.activeCam) {
      const ca = Math.cos(this.aimPitch);
      _v1.set(
        this.activeCam.position.x - Math.sin(this.aimYaw) * ca * 140,
        this.activeCam.position.y + Math.sin(this.aimPitch) * 140,
        this.activeCam.position.z - Math.cos(this.aimYaw) * ca * 140
      ).project(this.activeCam);
      if (_v1.z > -1 && _v1.z < 1) {
        const ax = (_v1.x * 0.5 + 0.5) * W, ay = (-_v1.y * 0.5 + 0.5) * H;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(ax, ay, 18, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay); ctx.stroke();
        ctx.restore();
      }
    }

    ctx.save(); ctx.translate(cx, cy); ctx.rotate(jet.roll);
    const pPix = jet.pitch * 260;
    ctx.beginPath(); ctx.moveTo(-70, pPix); ctx.lineTo(-22, pPix); ctx.moveTo(22, pPix); ctx.lineTo(70, pPix); ctx.stroke();
    for (const deg of [-20, -10, 10, 20]) {
      const y = -deg * 4.5 + pPix; if (Math.abs(y) > 130) continue;
      ctx.beginPath(); ctx.moveTo(-36, y); ctx.lineTo(-14, y); ctx.moveTo(14, y); ctx.lineTo(36, y); ctx.stroke();
    }
    ctx.restore();

    if (jet.stall) {
      ctx.fillStyle = '#ff3828'; ctx.font = 'bold 20px monospace'; ctx.fillText('STALL — W / SHIFT', cx, cy - 66);
      if (this.warnCd <= 0) { this._playWarningBeep(false); this.warnCd = 0.6; }
    } else if (agl < 26 && !jet.grounded && jet.takeoffGrace <= 0 && jet.vy < -3 && !jet.gearDown) {
      ctx.fillStyle = '#ff9933'; ctx.font = 'bold 20px monospace'; ctx.fillText('PULL UP / GEAR DOWN', cx, cy - 66);
    }

    if (this.enemyTheater && this.enemyTheater.rwrWarning) {
      if (Math.floor(this._blinkClock * 10) % 2 === 0) {
        ctx.fillStyle = '#ff3848'; ctx.font = 'bold 18px monospace'; ctx.fillText('RWR: MISSILE LOCK — FLR / X!', cx, cy - 92);
      }
      if (this.rwrToneCd <= 0) { this._playWarningBeep(true); this.rwrToneCd = 0.36; }
    }

    if (!this.activeCam || this.targets.length === 0) return;

    this.activeCam.getWorldDirection(_fwd);
    ctx.textAlign = 'left';
    ctx.font = 'bold 10px monospace';

    for (let i = 0; i < this.targets.length; i++) {
      const tgt = this.targets[i];
      const dx = tgt.x - this.activeCam.position.x;
      const dy = tgt.y - this.activeCam.position.y;
      const dz = tgt.z - this.activeCam.position.z;
      if (dx * _fwd.x + dy * _fwd.y + dz * _fwd.z <= 1.0) continue;

      _v1.set(tgt.x, tgt.y, tgt.z).project(this.activeCam);
      if (_v1.z > 1.0 || _v1.z < -1.0) continue;
      const sx = (_v1.x * 0.5 + 0.5) * W, sy = (-_v1.y * 0.5 + 0.5) * H;
      if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
      const dist = Math.round(Math.hypot(tgt.x - jet.x, tgt.z - jet.z)), isLocked = (tgt === this.selectedTarget);
      const col = isLocked ? '#ffd438' : (tgt.hostile ? '#ff4242' : '#6ec2ff');
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.lineWidth = isLocked ? 2.5 : 1.5;
      ctx.beginPath(); ctx.moveTo(sx, sy - 9); ctx.lineTo(sx + 9, sy); ctx.lineTo(sx, sy + 9); ctx.lineTo(sx - 9, sy); ctx.closePath(); ctx.stroke();
      ctx.fillText(`${tgt.name} [${dist}m]`, sx + 12, sy + 4);
    }
  }

  _latchKey(keys, code, fn) {
    if (keys[code]) {
      if (!this._keyLatch[code]) { this._keyLatch[code] = true; fn(); }
    } else {
      this._keyLatch[code] = false;
    }
  }

  update(dt, camera, player, keys) {
    this.warnCd = Math.max(0, this.warnCd - dt);
    this.rwrToneCd = Math.max(0, this.rwrToneCd - dt);
    this._dustCd = Math.max(0, this._dustCd - dt);
    this._blinkClock += dt;
    this._updateFx(dt);

    if (this.hangarModal && this.hangarModal.style.display !== 'none') {
      const activeMenuM = this.menuJetModels[this.hangarSelected];
      if (activeMenuM) activeMenuM.root.rotation.y += dt * 0.65;
      if (this.renderer && this.hangarCtx) {
        this.renderer.getDrawingBufferSize(_glSize);
        const glW = Math.max(1, _glSize.x), glH = Math.max(1, _glSize.y);
        const pw = Math.min(300, glW), ph = Math.min(240, glH);
        const prevScissor = this.renderer.getScissorTest();
        this.renderer.setScissorTest(true);
        this.renderer.setViewport(0, 0, pw, ph);
        this.renderer.setScissor(0, 0, pw, ph);
        this.renderer.clear();
        this.renderer.render(this.menuScene, this.menuCam);
        this.hangarCtx.drawImage(this.renderer.domElement, 0, glH - ph, pw, ph, 0, 0, 300, 240);
        this.renderer.setScissorTest(prevScissor);
        this.renderer.setViewport(0, 0, glW, glH);
      }
    }

    if (this.active && keys) {
      // Remapped for smooth Mouse-Aim flight: W/Shift = Throttle+, S/Z = Throttle-, A/D = Roll, Q/E = Rudder
      this.kbRoll = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) + (keys['KeyA'] || keys['ArrowLeft'] ? -1 : 0);
      if (keys['KeyW'] || keys['ShiftLeft'] || keys['ShiftRight'] || keys['ArrowUp']) this._setThrottle(this.active.throttle + dt * 0.75);
      if (keys['KeyS'] || keys['KeyZ'] || keys['ArrowDown']) this._setThrottle(this.active.throttle - dt * 0.75);
      if (keys['KeyQ']) this.rudderInput = -1;
      else if (keys['KeyE']) this.rudderInput = 1;
      else if (this._kbRudder) this.rudderInput = 0;
      this._kbRudder = !!(keys['KeyQ'] || keys['KeyE']);

      this._latchKey(keys, 'KeyG', () => this.toggleGear());
      this._latchKey(keys, 'KeyB', () => this.toggleAirBrake());
      this._latchKey(keys, 'KeyX', () => { if (this.enemyTheater) this.enemyTheater.popJetFlares(); });
      this._latchKey(keys, 'KeyR', () => this.cycleWeapon());
      this._latchKey(keys, 'KeyT', () => this.cycleTarget());
      this._latchKey(keys, 'KeyV', () => this.cycleCamera());
      this._latchKey(keys, 'KeyL', () => this.toggleAssist());
      const toggleCkp = () => {
        this.camMode = this.camMode === 0 ? 1 : 0;
        if (this.btnCkp) this.btnCkp.style.borderColor = this.camMode === 0 ? '#78f090' : '#456645';
        this.cb.onToast && this.cb.onToast(this.camMode === 0 ? 'VIEW: 1ST PERSON COCKPIT' : 'VIEW: 3RD PERSON CHASE');
      };
      this._latchKey(keys, 'KeyK', toggleCkp);
      this._latchKey(keys, 'KeyC', toggleCkp);
    }

    if (this.active) {
      const jet = this.active;
      this._updatePhysics(jet, dt);
      if (!this.active) return;
      this._syncBars();

      if (jet.fireCd > 0) jet.fireCd -= dt;
      const wantFire = !!(this.firing || this.mouseFiring || (keys && keys['Space']));
      if (wantFire) this.fireWeapon();
      else this._playGau8Audio(false);

      if (this.audio.ctx && this.snd.rumbleGain) {
        const t = this.audio.ctx.currentTime, thr = jet.throttle, rev = jet.speed / MAX_SPEED_MPS;
        this.snd.rumbleFilter.frequency.setTargetAtTime(85 + thr * 95 + rev * 50, t, 0.14);
        this.snd.rumbleGain.gain.setTargetAtTime(0.03 + thr * 0.08 + rev * 0.04, t, 0.14);
        this.snd.rushFilter.frequency.setTargetAtTime(240 + rev * 520, t, 0.14);
        this.snd.rushGain.gain.setTargetAtTime(0.015 + rev * 0.075, t, 0.14);
        this.snd.humOsc.frequency.setTargetAtTime((jet.type === 'a10' ? 88 : 112) + thr * 55 + rev * 42, t, 0.16);
        this.snd.humGain.gain.setTargetAtTime(0.004 + thr * 0.012, t, 0.16);
        this.snd.abGain.gain.setTargetAtTime(jet.afterburner && !jet.airBrakeOpen ? 0.08 : 0.0, t, 0.16);
      }

      player.x = jet.x; player.y = jet.y; player.z = jet.z; player.yaw = jet.yaw;
      this.activeCam = camera;
      if (this.cockpitRig.parent !== camera) camera.add(this.cockpitRig);
      camera.rotation.order = 'YXZ';

      if (this.camMode === 0) {
        jet.root.visible = false; this.cockpitRig.visible = true;
        _v1.set(0, 1.85, -1.6).applyEuler(jet.root.rotation).add(jet.root.position);
        camera.position.copy(_v1); camera.rotation.set(jet.pitch, jet.yaw, jet.roll);
        if (Math.abs(camera.fov - 70) > 0.2) { camera.fov = 70; camera.updateProjectionMatrix(); }
      } else {
        jet.root.visible = true; this.cockpitRig.visible = false;
        if (this.camMode === 1) {
          _fwd.set(0, 0, 1).applyEuler(jet.root.rotation); _up.set(0, 1, 0).applyEuler(jet.root.rotation);
          const cd = (jet.spec.chaseDist || 14) + 1.5, ch = (jet.spec.chaseH || 3.6) + 0.8;
          _v1.copy(jet.root.position).addScaledVector(_fwd, cd).addScaledVector(_up, ch);
          const camMinY = getTerrainHeight(_v1.x, _v1.z) + 1.8; if (_v1.y < camMinY) _v1.y = camMinY;
          camera.position.copy(_v1); _v2.copy(jet.root.position).addScaledVector(_up, 1.2); camera.lookAt(_v2);
          const targetFov = 68 + (jet.speed / MAX_SPEED_MPS) * 8;
          if (Math.abs(camera.fov - targetFov) > 0.2) { camera.fov = targetFov; camera.updateProjectionMatrix(); }
        } else if (this.camMode === 2) {
          this.orbitYaw += dt * 0.35;
          camera.position.set(jet.x + Math.sin(this.orbitYaw) * 20, Math.max(getTerrainHeight(jet.x, jet.z) + 2, jet.y + 5.5), jet.z + Math.cos(this.orbitYaw) * 20);
          camera.lookAt(jet.root.position);
        } else if (this.camMode === 3) {
          _fwd.set(0, 0, -1).applyEuler(jet.root.rotation);
          camera.position.copy(_v1.set(0, 2.6, 5.2).applyEuler(jet.root.rotation).add(jet.root.position));
          camera.lookAt(_v2.copy(jet.root.position).addScaledVector(_fwd, -35));
        } else if (this.camMode === 4) {
          if (this.selectedTarget) {
            camera.position.copy(_v1.set(0, -1.2, -1.5).applyEuler(jet.root.rotation).add(jet.root.position));
            camera.lookAt(this.selectedTarget.x, this.selectedTarget.y, this.selectedTarget.z);
          } else this.camMode = 1;
        }
      }

      this._renderTargetingHud(jet, dt);

      if (jet.speed > 36 && Math.abs(jet.roll) > 0.35) {
        for (const sgn of [-1, 1]) {
          _v1.set(sgn * 4.8, 1.0, 1.6).applyEuler(jet.root.rotation).add(jet.root.position);
          this.trailArr[this.trailIdx * 3] = _v1.x; this.trailArr[this.trailIdx * 3 + 1] = _v1.y; this.trailArr[this.trailIdx * 3 + 2] = _v1.z;
          this.trailIdx = (this.trailIdx + 1) % 120;
        }
        this.trailPts.geometry.attributes.position.needsUpdate = true;
      }
    }

    if (this._activeProjCount <= 0) return;
    let aliveProj = 0;
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i]; if (!p.active) continue;
      p.life -= dt; if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
      if (p.type === 'bomb') p.vel.y -= 9.81 * dt;
      else if (p.type === 'missile' || p.type === 'rocket') {
        if (p.type === 'missile' && p.target) {
          _v1.set(p.target.x - p.pos.x, p.target.y - p.pos.y, p.target.z - p.pos.z).normalize();
          p.vel.lerp(_v1.multiplyScalar(180), Math.min(1, dt * 4.5));
        }
        p.trailClock += dt;
        if (p.trailClock > 0.06) { p.trailClock = 0; this._spawnPuff(p.pos.x, p.pos.y, p.pos.z, 0xe8e2d4, 0x706c64, 0.65, 2.3, 0.65, 0, 0.6, 0, 0.52, true); }
      }
      const p0x = p.pos.x, p0y = p.pos.y, p0z = p.pos.z;
      p.pos.addScaledVector(p.vel, dt); p.mesh.position.copy(p.pos); _v2.copy(p.pos).add(p.vel); p.mesh.lookAt(_v2);

      if (this.enemyTheater && this.enemyTheater.checkBulletHit(p.pos.x, p.pos.y, p.pos.z, p.dmg)) {
        p.active = false; p.mesh.visible = false;
        if (p.splash >= 4) {
          this.spawnExplosion(p.pos.x, p.pos.y, p.pos.z, p.type === 'bomb' ? 1.45 : 1.05);
          this.enemyTheater.checkAreaDamage(p.pos.x, p.pos.y, p.pos.z, p.splash, p.dmg, player.x, player.z);
        }
        continue;
      }

      // Check building walls/roofs BEFORE ground height!
      let hit = false, hitX = p.pos.x, hitY = p.pos.y, hitZ = p.pos.z, bestT = 2.0;
      const cols = this.world.queryColliders ? this.world.queryColliders(p0x, p0z, p.pos.x, p.pos.z) : this.world.colliders;
      if (cols) {
        for (let ci = 0; ci < cols.length; ci++) {
          const c = cols[ci];
          const res = rayAABB(p0x, p0y, p0z, p.pos.x, p.pos.y, p.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
          if (res && res.t < bestT) { bestT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z; hit = true; }
        }
      }
      const gy = getTerrainHeight(p.pos.x, p.pos.z);
      if (!hit && p.pos.y <= gy + 0.15) { hit = true; hitX = p.pos.x; hitY = gy; hitZ = p.pos.z; }

      if (hit) {
        p.active = false; p.mesh.visible = false;
        if (p.splash >= 6) this.spawnExplosion(hitX, hitY, hitZ, p.type === 'bomb' ? 1.45 : 1.05);
        else this.spawnBulletDust(hitX, hitY, hitZ);
        const structDmg = p.splash >= 6 ? 2200 : p.dmg * 2.5;
        if (this.world.damageStructure) this.world.damageStructure(hitX, hitY, hitZ, Math.max(4, p.splash || 2), structDmg);
        if (this.squad.applyAreaDamage) this.squad.applyAreaDamage(hitX, hitY, hitZ, p.splash || 2, p.dmg, player.x, player.z);
        if (this.enemyTheater) {
          if (p.splash >= 4) this.enemyTheater.checkAreaDamage(hitX, hitY, hitZ, p.splash, p.dmg, player.x, player.z);
          else this.enemyTheater.checkBulletHit(hitX, hitY, hitZ, p.dmg);
        }
        this.vehicles.checkBulletHit(hitX, hitY, hitZ, p.dmg, false);
        continue;
      }
      aliveProj++;
    }
    this._activeProjCount = aliveProj;
  }
}
