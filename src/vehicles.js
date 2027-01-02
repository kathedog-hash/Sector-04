import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, BRIDGES, SUPERBASE } from './world.js';
import { buildVehicleMesh, createVehicleSharedMaterials } from './vehicleModels.js';

function makeSoftSmokeTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const lobes = [
    [64, 64, 48, 0.72], [46, 54, 32, 0.56], [82, 56, 30, 0.54],
    [54, 78, 30, 0.52], [78, 76, 28, 0.48], [62, 42, 26, 0.46]
  ];
  for (let i = 0; i < lobes.length; i++) {
    const [x, y, r, a] = lobes[i];
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0.0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.48, `rgba(242,240,236,${a * 0.58})`);
    g.addColorStop(1.0, 'rgba(235,232,226,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function intersectRayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0.0, tmax = 1.0;
  if (Math.abs(dx) < 1e-6) { if (p0x < minX || p0x > maxX) return null; }
  else { const ood = 1.0 / dx; let t1 = (minX - p0x) * ood, t2 = (maxX - p0x) * ood; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (Math.abs(dy) < 1e-6) { if (p0y < minY || p0y > maxY) return null; }
  else { const ood = 1.0 / dy; let t1 = (minY - p0y) * ood, t2 = (maxY - p0y) * ood; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (Math.abs(dz) < 1e-6) { if (p0z < minZ || p0z > maxZ) return null; }
  else { const ood = 1.0 / dz; let t1 = (minZ - p0z) * ood, t2 = (maxZ - p0z) * ood; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (tmin < 0 || tmin > 1) return null;
  return { t: tmin, x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin };
}

const SPECS = {
  jeep: {
    name: 'M1151 HUMVEE', mapCode: 'H', radius: 2.5, halfW: 1.18, halfL: 2.46,
    maxSpeed: 23, revSpeed: 8.5, accel: 11.2, brake: 20, turnRate: 1.95, steerHigh: 0.56, pivot: false,
    mass: 3.5, suspK: 42, suspDamp: 11.5, bodyRoll: 0.052, bodyPitch: 0.028, yawDamp: 9.0,
    fuelMax: 150, fuelBurn: 0.65, hullMax: 420, engMax: 240, mobMax: 240, armor: 0.58,
    hasSmoke: false,
    trunkInit: { ammoCrates: 4, rockets: 2, medkits: 3 },
    seats: [
      { label: 'DRV', type: 'drive', lx: -0.62, ly: 1.54, lz: 0.06 },
      { label: 'PSG', type: 'pass', lx: 0.62, ly: 1.54, lz: 0.06 },
      { label: 'GNR', type: 'gun', lx: 0, ly: 2.52, lz: 0.20 },
      { label: 'PSG', type: 'pass', lx: 0.62, ly: 1.54, lz: 0.70 }
    ],
    wpn: { name: 'M2 .50 CAL', mag: 100, cd: 0.12, reload: 2.5, speed: 295, dmg: 120, splash: 0, kick: 0.06, auto: true },
    chaseDist: 8.2, chaseH: 3.3
  },
  truck: {
    name: 'M939 5-TON', mapCode: 'T', radius: 3.1, halfW: 1.25, halfL: 3.3,
    maxSpeed: 18, revSpeed: 6.5, accel: 6.4, brake: 15.0, turnRate: 1.32, steerHigh: 0.48, pivot: false,
    mass: 7.5, suspK: 34, suspDamp: 10.5, bodyRoll: 0.062, bodyPitch: 0.032, yawDamp: 6.5,
    fuelMax: 200, fuelBurn: 0.95, hullMax: 520, engMax: 280, mobMax: 260, armor: 0.55,
    hasSmoke: false,
    trunkInit: { ammoCrates: 12, rockets: 8, medkits: 8 },
    seats: [
      { label: 'DRV', type: 'drive', lx: -0.56, ly: 2.12, lz: -1.48 },
      { label: 'PSG', type: 'pass', lx: 0.56, ly: 2.12, lz: -1.48 },
      { label: 'BED', type: 'pass', lx: -0.72, ly: 2.02, lz: 1.45 },
      { label: 'BED', type: 'pass', lx: 0.72, ly: 2.02, lz: 1.45 }
    ],
    wpn: null, chaseDist: 10.6, chaseH: 4.3
  },
  apc: {
    name: 'LAV-25 IFV', mapCode: 'L', radius: 3.3, halfW: 1.45, halfL: 3.45,
    maxSpeed: 19, revSpeed: 7.2, accel: 7.4, brake: 15.5, turnRate: 1.35, steerHigh: 0.55, pivot: false,
    mass: 16, suspK: 50, suspDamp: 13.0, bodyRoll: 0.030, bodyPitch: 0.022, yawDamp: 7.2,
    fuelMax: 220, fuelBurn: 1.15, hullMax: 900, engMax: 360, mobMax: 340, armor: 0.84,
    hasSmoke: true,
    trunkInit: { ammoCrates: 6, rockets: 4, medkits: 4 },
    seats: [
      { label: 'DRV', type: 'drive', lx: -0.45, ly: 2.12, lz: -1.8 },
      { label: 'GNR', type: 'gun', lx: 0, ly: 2.52, lz: -0.45 },
      { label: 'PSG', type: 'pass', lx: -0.5, ly: 2.05, lz: 1.2 },
      { label: 'PSG', type: 'pass', lx: 0.5, ly: 2.05, lz: 1.2 }
    ],
    wpn: { name: '25MM CHAIN', mag: 45, cd: 0.22, reload: 2.8, speed: 245, dmg: 120, splash: 3.8, kick: 0.16, auto: true },
    chaseDist: 10.2, chaseH: 4.2
  },
  tank: {
    name: 'M1A2 ABRAMS', mapCode: 'M', radius: 3.6, halfW: 1.8, halfL: 3.6,
    maxSpeed: 15.5, revSpeed: 6.8, accel: 5.8, brake: 14.0, turnRate: 1.18, steerHigh: 0.65, pivot: true,
    mass: 62, suspK: 64, suspDamp: 15.5, bodyRoll: 0.015, bodyPitch: 0.024, yawDamp: 8.5,
    fuelMax: 280, fuelBurn: 1.45, hullMax: 1600, engMax: 550, mobMax: 500, armor: 0.95,
    hasSmoke: true,
    trunkInit: { ammoCrates: 4, rockets: 2, medkits: 2 },
    seats: [
      { label: 'DRV', type: 'drive', lx: 0, ly: 2.05, lz: -1.5 },
      { label: 'GNR', type: 'gun', lx: 0, ly: 2.24, lz: -0.6 },
      { label: 'PSG', type: 'pass', lx: 0.58, ly: 2.55, lz: -0.2 },
      { label: 'PSG', type: 'pass', lx: -0.58, ly: 2.4, lz: 0.5 }
    ],
    wpn: { name: '120MM M256', mag: 24, cd: 3.0, reload: 3.0, speed: 205, dmg: 260, splash: 9.8, kick: 0.58, auto: false },
    chaseDist: 11.4, chaseH: 4.4
  }
};

const _eyeVec = new THREE.Vector3();
const _muzzlePos = new THREE.Vector3();
const _shellDir = new THREE.Vector3();
const _lookVec = new THREE.Vector3();
const _paxWpnSpec = { name: 'SQUAD RIFLE', dmg: 38, splash: 0 };
const _gnrWpnSpec = { name: 'M2 .50 CAL', dmg: 78, splash: 0 };

export class VehicleManager {
  constructor(scene, world, audio, squad, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.squad = squad; this.cb = callbacks;
    this.shared = createVehicleSharedMaterials();

    this.shells = [];
    this.tracerMatYel = new THREE.MeshBasicMaterial({ color: 0xffd880, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    this.tracerMatRed = new THREE.MeshBasicMaterial({ color: 0xff5a28, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
    const sGeo = new THREE.BoxGeometry(0.14, 0.14, 1.45);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(sGeo, this.tracerMatYel); m.visible = false; scene.add(m);
      this.shells.push({ active: false, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, spec: null });
    }

    this.fx = [];
    const fGeo = new THREE.PlaneGeometry(1.35, 1.35);
    const smokeTex = makeSoftSmokeTex();
    for (let i = 0; i < 72; i++) {
      const m = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({ map: smokeTex, color: 0x9a8b6e, transparent: true, opacity: 0.45, depthWrite: false }));
      m.visible = false; scene.add(m);
      this.fx.push({ active: false, mesh: m, vy: 0, life: 0, maxLife: 1, grow: 2, startOp: 0.45, rot: 0, rotSpd: 0 });
    }
    this._activeFxCount = 0;
    this._activeShellCount = 0;
    this._ricochetCd = 0;

    this.smokeClouds = [];
    this.list = [];
    this._spawnDefaultFleet();

    this.active = null; this.seatIdx = 0; this.thirdPerson = true;
    this.passYawOff = 0;
    this.drvYawOff = 0;
    this.drvLookTimer = 0;
    this.engOsc = null; this.engGain = null;
    this.smokeClock = 0; this.dustClock = 0;

    this.destination = null;
    this.aiEnabled = true;
    this.aiRoute = null;
  }

  _enemyList() {
    if (!this.squad) return [];
    return Array.isArray(this.squad._enemyAlive) ? this.squad._enemyAlive : (this.squad.units || []);
  }

  _spawnDefaultFleet() {
    for (const v of this.list) this.scene.remove(v.root);
    this.list.length = 0;
    this.smokeClouds.length = 0;
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    this._spawn('jeep',  bx + 40, bz + 20, -Math.PI / 2);
    this._spawn('truck', bx + 40, bz + 40, -Math.PI / 2);
    this._spawn('apc',   bx + 65, bz + 20, -Math.PI / 2);
    this._spawn('tank',  bx + 65, bz + 40, -Math.PI / 2);
  }

  resetAllToBase() {
    this.active = null; this.aiRoute = null; this._stopEngineAudio();
    this.passYawOff = 0; this.drvYawOff = 0; this.drvLookTimer = 0;
    this._spawnDefaultFleet();
  }

  _spawn(type, x, z, yaw) {
    const spec = SPECS[type], m = buildVehicleMesh(type, this.shared), y = getWalkHeight(x, z);
    m.root.position.set(x, y, z); m.root.rotation.order = 'YXZ'; m.root.rotation.y = yaw; this.scene.add(m.root);
    const v = {
      type, spec, ...m, x, y, z, prevGroundY: y, yaw, yawVel: 0, speed: 0, prevSpeed: 0, steer: 0,
      pitch: 0, roll: 0, pitchOff: 0, pitchVel: 0, rollOff: 0, rollVel: 0,
      suspY: 0, suspVel: 0, _settled: false,
      turretYaw: yaw, gunPitch: 0, recoilAmt: 0, flashTimer: 0,
      fuel: spec.fuelMax, hullHp: spec.hullMax, engHp: spec.engMax, mobHp: spec.mobMax,
      destroyed: false, headlights: false, ammo: spec.wpn ? spec.wpn.mag : 0, fireCd: 0, reloadTimer: 0,
      smokeCharges: spec.hasSmoke ? 3 : 0, smokeCd: 0, _shotCount: 0,
      occupants: [null, null, null, null],
      paxFireCds: [0, 0, 0, 0],
      trunk: { ...spec.trunkInit },
      aiSquadId: null, aiCarrySquadId: null, aiRoute: null, aiTarget: null,
      aiScanTimer: Math.random() * 0.4, _feelerTimer: 0, _cachedAvoid: 0, _cachedCenterBlk: false,
      _stuckCount: 0, _snapCd: 0, _justSnapped: 0
    };
    this.list.push(v);
    return v;
  }

  spawnCommanderVehicle(type, x, z, yaw, squadId) {
    if (!SPECS[type]) return null;
    if (this.list.length >= 16) {
      const deadIdx = this.list.findIndex(o => o !== this.active && o.destroyed);
      if (deadIdx >= 0) { this.scene.remove(this.list[deadIdx].root); this.list.splice(deadIdx, 1); }
    }
    const v = this._spawn(type, x, z, yaw);
    v.aiSquadId = squadId;
    v.fuel = 9999;
    return v;
  }

  spawnInGarage(type) {
    if (!SPECS[type]) return null;
    const gx = SUPERBASE.garageX, gz = SUPERBASE.garageZ;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i];
      if (o !== this.active && !o.aiSquadId && Math.hypot(o.x - gx, o.z - gz) < 10.5) {
        this.scene.remove(o.root);
        this.list.splice(i, 1);
      }
    }
    if (this.list.length >= 16) {
      const oldIdx = this.list.findIndex(o => o !== this.active && !o.aiSquadId && o.destroyed);
      const rmIdx = oldIdx >= 0 ? oldIdx : this.list.findIndex(o => o !== this.active && !o.aiSquadId);
      if (rmIdx >= 0) { this.scene.remove(this.list[rmIdx].root); this.list.splice(rmIdx, 1); }
    }
    const v = this._spawn(type, gx, gz, -Math.PI / 2);
    this.cb.onToast(`SPAWNED ${v.spec.name} IN GARAGE`);
    return v;
  }

  snapVehicleToRoad(v) {
    if (!v || v.destroyed || !this.world || !this.world.roads || this.world.roads.length === 0) return false;
    const st = (v === this.active && this.aiRoute && !this.aiRoute.arrived) ? this.aiRoute : v.aiRoute;
    const aim = st && st.path && st.idx < st.path.length ? st.path[st.idx] : [v.x - Math.sin(v.yaw) * 20, v.z - Math.cos(v.yaw) * 20];
    const roads = this.world.roads;

    let bestScore = Infinity, bx = v.x, bz = v.z, ux = 0, uz = -1;
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      const ax = r[0], az = r[1], cx1 = r[2], cz1 = r[3];
      const vx = cx1 - ax, vz = cz1 - az;
      const l2 = vx * vx + vz * vz;
      if (l2 < 1) continue;
      let t = ((v.x - ax) * vx + (v.z - az) * vz) / l2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const px = ax + vx * t, pz = az + vz * t;
      const d = Math.hypot(v.x - px, v.z - pz);
      const dAim = Math.hypot(aim[0] - px, aim[1] - pz);
      const score = d + Math.min(30, dAim * 0.04);
      if (score < bestScore) {
        bestScore = score; bx = px; bz = pz;
        const inv = 1 / Math.sqrt(l2);
        ux = vx * inv; uz = vz * inv;
      }
    }

    const dot = ux * (aim[0] - bx) + uz * (aim[1] - bz);
    if (dot < 0) { ux = -ux; uz = -uz; }

    let sx = bx, sz = bz;
    for (let step = 0; step < 5; step++) {
      let clash = false;
      for (let i = 0; i < this.list.length; i++) {
        const o = this.list[i];
        if (o === v) continue;
        if (Math.hypot(sx - o.x, sz - o.z) < (v.spec.radius + o.spec.radius) * 0.9) { clash = true; break; }
      }
      if (!clash) break;
      sx += ux * 7.5; sz += uz * 7.5;
    }

    v.x = sx; v.z = sz;
    v.y = getWalkHeight(sx, sz);
    v.prevGroundY = v.y;
    v.yaw = Math.atan2(-ux, -uz);
    v.speed = 0; v.prevSpeed = 0; v.yawVel = 0;
    v._settled = false; v._stuckCount = 0;
    v._snapCd = 3.0; v._justSnapped = 2.4;
    if (st) {
      st.stuckTimer = 0; st.revTimer = 0; st.roadSnapTimer = 0;
      st.anchorX = sx; st.anchorZ = sz;
    }
    if (v.root) v.root.position.set(v.x, v.y, v.z);
    if (v.aiSquadId && this.squad && this.squad._squadById) {
      const sq = this.squad._squadById.get(v.aiSquadId);
      if (sq) sq.recoverTimer = 2.4;
    }
    return true;
  }

  _isOnPavedRoad(x, z) {
    if (!this.world.getRoadInfo) return false;
    const [d, paved] = this.world.getRoadInfo(x, z);
    return d < 6.5 && paved === 1;
  }

  _startEngineAudio(type) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return; this._stopEngineAudio();
    const osc = ctx.createOscillator(); osc.type = type === 'tank' ? 'sawtooth' : 'triangle';
    osc.frequency.value = type === 'tank' ? 36 : (type === 'apc' ? 44 : (type === 'truck' ? 50 : 66));
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = type === 'tank' ? 185 : 245;
    const g = ctx.createGain(); g.gain.value = 0.055;
    osc.connect(lp); lp.connect(g); g.connect(ctx.destination); osc.start(); this.engOsc = osc; this.engGain = g;
  }
  _stopEngineAudio() { if (this.engOsc) { try { this.engOsc.stop(); this.engOsc.disconnect(); } catch (_) {} this.engOsc = null; this.engGain = null; } }

  _playBoom(isHeavy, dist = 0) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf; if (!ctx || !buf || this.audio.muted || dist > 320) return;
    const att = dist > 15 ? Math.max(0.08, 1 - dist / 320) : 1.0;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = isHeavy ? 260 : 560;
    const g = ctx.createGain(); g.gain.setValueAtTime((isHeavy ? 0.62 : 0.36) * att, t); g.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.78 : 0.28));
    s.connect(lp); lp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + (isHeavy ? 0.8 : 0.3));
    if (isHeavy && att > 0.2) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(22, t + 0.5);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.58 * att, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      o.connect(og); og.connect(ctx.destination); o.start(t); o.stop(t + 0.55);
    }
  }

  _playRicochet() {
    if (this._ricochetCd > 0) return;
    this._ricochetCd = 0.08;
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    try {
      const t = ctx.currentTime, o = ctx.createOscillator();
      o.type = 'sine';
      const f0 = 1850 + Math.random() * 550;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.19);
    } catch (_) {}
  }

  _playSmokePop() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf; if (!ctx || !buf || this.audio.muted) return;
    try {
      const t = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const dt0 = i * 0.06;
        const o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.setValueAtTime(220, t + dt0); o.frequency.exponentialRampToValueAtTime(65, t + dt0 + 0.12);
        const og = ctx.createGain(); og.gain.setValueAtTime(0.18, t + dt0); og.gain.exponentialRampToValueAtTime(0.001, t + dt0 + 0.14);
        o.connect(og); og.connect(ctx.destination); o.start(t + dt0); o.stop(t + dt0 + 0.15);
      }
      const s = ctx.createBufferSource(); s.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
      s.connect(bp); bp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 1.3);
    } catch (_) {}
  }

  // Defensive turret smoke grenade launchers (Tank / APC)
  popSmoke(v = this.active) {
    if (!v || v.destroyed || !v.spec.hasSmoke) return false;
    if (v.smokeCharges <= 0) {
      if (v === this.active) this.cb.onToast('SMOKE DEPLETED — RESUPPLY AT BASE/FOB');
      return false;
    }
    if (v.smokeCd > 0) {
      if (v === this.active) this.cb.onToast(`SMOKE RECHARGING (${Math.ceil(v.smokeCd)}S)`);
      return false;
    }
    v.smokeCharges--;
    v.smokeCd = 16.0;
    const baseYaw = v.turret ? v.turretYaw : v.yaw;
    for (let i = 0; i < 8; i++) {
      const ang = baseYaw + ((i - 3.5) * 0.24);
      const dist = 7.5 + (i % 2) * 3.8;
      const sx = v.x - Math.sin(ang) * dist;
      const sz = v.z - Math.cos(ang) * dist;
      const sy = v.y + 1.1 + (i % 3) * 0.4;
      this._spawnFx(sx, sy, sz, 0xd8dcd4, 2.2, 3.6, 8.2, 0.45, 0.78);
    }
    this.smokeClouds.push({
      x: v.x - Math.sin(baseYaw) * 8.5,
      z: v.z - Math.cos(baseYaw) * 8.5,
      r: 15.5,
      life: 9.0
    });
    this._playSmokePop();
    if (v === this.active) this.cb.onToast(`SMOKE SCREEN OUT (${v.smokeCharges} LEFT)`);
    return true;
  }

  isInsideSmoke(x, z) {
    for (let i = 0; i < this.smokeClouds.length; i++) {
      const c = this.smokeClouds[i];
      if (Math.hypot(x - c.x, z - c.z) <= c.r) return true;
    }
    return false;
  }

  _spawnFx(x, y, z, color, startScale, grow, life, vy, startOp = 0.65) {
    const p = this.fx.find(o => !o.active) || this.fx[0];
    if (!p.active) this._activeFxCount++;
    p.active = true; p.life = life; p.maxLife = life; p.vy = vy; p.grow = grow; p.startOp = startOp;
    p.rot = Math.random() * Math.PI * 2; p.rotSpd = (Math.random() - 0.5) * 0.9;
    p.mesh.visible = true; p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(startScale);
    p.mesh.material.color.setHex(color); p.mesh.material.opacity = startOp;
  }

  _killUnit(u, dist, label) {
    if (this.squad._triggerDeath) this.squad._triggerDeath(u);
    else { u.alive = false; u.hp = 0; u.downTimer = 24; }
    if (dist < 220) this.cb.onToast(label + ' — ' + Math.round(dist) + 'm');
  }

  isPassengerAiCapable(v = this.active) {
    if (!v || v.destroyed) return false;
    if (v.type !== 'jeep' && v.type !== 'truck') return false;
    return v.spec.seats[this.seatIdx].type === 'pass';
  }

  isAiDrivingActive() {
    return this.aiEnabled && this.destination && this.isPassengerAiCapable() && this.aiRoute && !this.aiRoute.arrived;
  }

  setDestination(target) {
    this.destination = target;
    this.aiEnabled = true;
    this.aiRoute = null;
    if (this.active && this.isPassengerAiCapable(this.active)) {
      this._initAiRoute(this.active);
    }
  }

  clearDestination() {
    this.destination = null;
    this.aiRoute = null;
  }

  toggleAiDrive() {
    if (!this.isPassengerAiCapable()) return;
    if (!this.destination) { this.cb.onToast('MARK A CITY OR WAYPOINT ON MAP FIRST'); return; }
    this.aiEnabled = !this.aiEnabled;
    if (this.aiEnabled) this._initAiRoute(this.active);
    else { this.aiRoute = null; this.cb.onToast('AI DRIVER: PAUSED'); }
  }

  _buildSmoothVehicleRoute(sx, sz, tx, tz) {
    const directD = Math.hypot(tx - sx, tz - sz);
    if (directD < 155 || !this.world.findRoadPath) return [[tx, tz]];
    const raw = this.world.findRoadPath(sx, sz, { x: tx, z: tz });
    if (!raw || raw.length === 0) return [[tx, tz]];

    const vx = (tx - sx) / directD, vz = (tz - sz) / directD;
    const trimmed = [];
    for (let i = 0; i < raw.length; i++) {
      const p = raw[i];
      const dotStart = (p[0] - sx) * vx + (p[1] - sz) * vz;
      const dotEnd = (p[0] - tx) * (-vx) + (p[1] - tz) * (-vz);
      if (dotStart < 15 || dotEnd < 18) continue;
      if (trimmed.length === 0 || Math.hypot(p[0] - trimmed[trimmed.length - 1][0], p[1] - trimmed[trimmed.length - 1][1]) > 22) {
        trimmed.push([p[0], p[1]]);
      }
    }
    trimmed.push([tx, tz]);
    if (trimmed.length <= 2) return trimmed;

    const pts = [[sx, sz], ...trimmed];
    const smooth = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (i > 0) smooth.push([a[0] * 0.72 + b[0] * 0.28, a[1] * 0.72 + b[1] * 0.28]);
      if (i < pts.length - 2) smooth.push([a[0] * 0.28 + b[0] * 0.72, a[1] * 0.28 + b[1] * 0.72]);
      else smooth.push([b[0], b[1]]);
    }
    return smooth;
  }

  _initAiRoute(v) {
    if (!v || !this.destination) return;
    const tx = this.destination.gateX !== undefined ? this.destination.gateX : this.destination.x;
    const tz = this.destination.gateZ !== undefined ? this.destination.gateZ : this.destination.z;
    const path = this._buildSmoothVehicleRoute(v.x, v.z, tx, tz);
    this.aiRoute = { path, idx: 0, stuckTimer: 0, roadSnapTimer: 0, anchorX: v.x, anchorZ: v.z, revTimer: 0, arrived: false, arriveDist: 12 };
    v._feelerTimer = 0; v._cachedAvoid = 0; v._cachedCenterBlk = false; v._stuckCount = 0;
    const lbl = this.destination.id ? `SEC ${this.destination.id} ${this.destination.name}` : (this.destination.name || 'WAYPOINT');
    this.cb.onToast(`AI DRIVER → ${lbl}`);
  }

  setAiSquadDestination(v, tx, tz, ord = 'MOVE', arriveDist = 18) {
    if (!v || v.destroyed) return [];
    const path = this._buildSmoothVehicleRoute(v.x, v.z, tx, tz);
    v.aiRoute = { path, idx: 0, stuckTimer: 0, roadSnapTimer: 0, anchorX: v.x, anchorZ: v.z, revTimer: 0, arrived: false, arriveDist, ord, tx, tz };
    v._feelerTimer = 0; v._cachedAvoid = 0; v._cachedCenterBlk = false; v._stuckCount = 0;
    return path;
  }

  _probeBlocked(v, x, z) {
    if (getWalkHeight(x, z) - v.y > 0.95) return true;
    const cols = this.world.queryColliders ? this.world.queryColliders(x, z, v.spec.halfW + 1.0) : this.world.colliders;
    const rad = v.spec.halfW * 0.9;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (v.y > c.maxY - 0.35 || v.y + 1.8 < c.minY) continue;
      if (x + rad > c.minX && x - rad < c.maxX && z + rad > c.minZ && z - rad < c.maxZ) return true;
    }
    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i]; if (o === v) continue;
      const dx = x - o.x, dz = z - o.z;
      if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
      const minD = (v.spec.radius + o.spec.radius) * 0.72;
      if (dx * dx + dz * dz < minD * minD) return true;
    }
    return false;
  }

  _computeAiInputs(v, state, dt) {
    if (!state || state.arrived || state.path.length === 0) return [0, 0];
    while (state.idx < state.path.length - 1) {
      const cur = state.path[state.idx], nxt = state.path[state.idx + 1];
      const dCur = Math.hypot(cur[0] - v.x, cur[1] - v.z);
      if (dCur < 16) { state.idx++; continue; }
      const segX = nxt[0] - cur[0], segZ = nxt[1] - cur[1];
      const dot = (v.x - cur[0]) * segX + (v.z - cur[1]) * segZ;
      if (dot > 0 && dCur < 46) { state.idx++; continue; }
      break;
    }
    const tgt = state.path[state.idx];
    const dToTgt = Math.hypot(tgt[0] - v.x, tgt[1] - v.z);
    const arrR = state.arriveDist || 12;
    if (state.idx === state.path.length - 1 && dToTgt < arrR) {
      state.arrived = true;
      state.roadSnapTimer = 0;
      v._stuckCount = 0;
      if (!v.aiSquadId) {
        const lbl = this.destination && this.destination.id ? `SEC ${this.destination.id} ${this.destination.name}` : 'WAYPOINT';
        this.cb.onToast(`ARRIVED AT ${lbl} — DISMOUNT!`);
      }
      return [0, 0];
    }

    if (state.anchorX === undefined) { state.anchorX = v.x; state.anchorZ = v.z; state.roadSnapTimer = 0; }
    const movedAnchor = Math.hypot(v.x - state.anchorX, v.z - state.anchorZ);
    if (movedAnchor >= 2.8) {
      state.anchorX = v.x; state.anchorZ = v.z;
      state.roadSnapTimer = 0;
    } else {
      state.roadSnapTimer = (state.roadSnapTimer || 0) + dt;
      if (state.roadSnapTimer >= 5.0 && (v._snapCd || 0) <= 0) {
        this.snapVehicleToRoad(v);
        if (v === this.active) this.cb.onToast(`${v.spec.name} RECOVERED TO ROAD`);
        return [0.4, 0];
      }
    }

    let aimX = tgt[0], aimZ = tgt[1];
    if (state.idx < state.path.length - 1 && dToTgt < 20) {
      const nxt = state.path[state.idx + 1];
      const blend = Math.max(0, Math.min(1, (20 - dToTgt) / 20));
      aimX = tgt[0] + (nxt[0] - tgt[0]) * blend * 0.55;
      aimZ = tgt[1] + (nxt[1] - tgt[1]) * blend * 0.55;
    }
    const tgtYaw = Math.atan2(-(aimX - v.x), -(aimZ - v.z));
    let diff = tgtYaw - v.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    if (state.revTimer > 0) { state.revTimer -= dt; return [-0.65, diff > 0 ? 0.55 : -0.55]; }
    if (Math.abs(v.speed) < 0.55) {
      state.stuckTimer += dt;
      if (state.stuckTimer > 2.0) {
        state.stuckTimer = 0;
        v._stuckCount = (v._stuckCount || 0) + 1;
        state.revTimer = 0.9;
      }
    } else {
      state.stuckTimer = Math.max(0, state.stuckTimer - dt * 2.5);
      if (Math.abs(v.speed) > 3.0) v._stuckCount = 0;
    }

    v._feelerTimer -= dt;
    if (v._feelerTimer <= 0) {
      v._feelerTimer = 0.14;
      const feelDist = Math.max(8, Math.min(15, Math.abs(v.speed) * 0.85 + 6));
      const cBlk = this._probeBlocked(v, v.x - Math.sin(v.yaw) * feelDist, v.z - Math.cos(v.yaw) * feelDist);
      const lBlk = this._probeBlocked(v, v.x - Math.sin(v.yaw + 0.44) * feelDist, v.z - Math.cos(v.yaw + 0.44) * feelDist);
      const rBlk = this._probeBlocked(v, v.x - Math.sin(v.yaw - 0.44) * feelDist, v.z - Math.cos(v.yaw - 0.44) * feelDist);
      let avoid = 0;
      if (lBlk && !rBlk) avoid = 0.85;
      else if (rBlk && !lBlk) avoid = -0.85;
      else if (cBlk) avoid = diff > 0 ? -0.9 : 0.9;
      v._cachedAvoid = avoid;
      v._cachedCenterBlk = cBlk;
    }

    const steer = Math.max(-1, Math.min(1, -diff * 1.85 + v._cachedAvoid));
    const throttle = (v._cachedCenterBlk ? 0.42 : (Math.abs(diff) > 0.7 ? 0.48 : (Math.abs(diff) > 0.35 ? 0.76 : 0.96)));
    return [throttle, steer];
  }

  findNearestEnterable(px, pz) {
    let best = null, bd = 5.4;
    for (const v of this.list) {
      if (v.destroyed || Math.abs(v.x - px) > bd || Math.abs(v.z - pz) > bd) continue;
      const d = Math.hypot(v.x - px, v.z - pz); if (d < bd) { bd = d; best = v; }
    }
    return best;
  }

  findNearestTrunk(px, pz) {
    let best = null, bd = 6.2;
    for (const v of this.list) {
      if (v.destroyed || Math.abs(v.x - px) > bd || Math.abs(v.z - pz) > bd) continue;
      const d = Math.hypot(v.x - px, v.z - pz); if (d < bd && d < v.spec.radius + 3.2) { bd = d; best = v; }
    }
    return best;
  }

  enter(v, player) {
    if (!v || v.destroyed) return false;
    this.active = v; this.seatIdx = 0; v.occupants[0] = 'player'; this.thirdPerson = true;
    this.passYawOff = 0; this.drvYawOff = 0; this.drvLookTimer = 0;
    v.turretYaw = v.turret ? v.turretYaw : v.yaw;
    let boarded = 0;
    for (const u of this.squad.units) {
      if (u.team !== 0 || !u.alive || u.inVehicle || u.recruitable) continue;
      if (Math.hypot(u.x - v.x, u.z - v.z) < 22) {
        const sIdx = v.occupants.indexOf(null);
        if (sIdx >= 0) { v.occupants[sIdx] = u; u.inVehicle = v; u.stuckTimer = 0; u.root.visible = (v.type === 'jeep' || (v.type === 'truck' && sIdx >= 2)); boarded++; }
      }
    }
    player.sprint = false; player.ads = false; this._startEngineAudio(v.type);
    this.cb.onToast(boarded > 0 ? v.spec.name + ' — ' + boarded + ' SQUAD BOARDED (FREE-LOOK ENABLED)' : 'ENTERED ' + v.spec.name);
    return true;
  }

  dismountSquad(v) {
    if (!v) return; let cnt = 0;
    for (let i = 0; i < v.occupants.length; i++) {
      const occ = v.occupants[i]; if (!occ || occ === 'player') continue;
      const side = (i % 2 === 0 ? -1 : 1) * (v.spec.halfW + 1.5), back = (i - 1) * 1.4;
      occ.x = v.x + Math.cos(v.yaw) * side + Math.sin(v.yaw) * back;
      occ.z = v.z - Math.sin(v.yaw) * side + Math.cos(v.yaw) * back;
      occ.y = getWalkHeight(occ.x, occ.z);
      occ.inVehicle = null;
      occ.stuckTimer = 0; occ.snapCd = 1.5; occ.anchorX = occ.x; occ.anchorZ = occ.z;
      occ.root.visible = true; occ.body.position.y = 0; occ.root.position.set(occ.x, occ.y, occ.z);
      v.occupants[i] = null; cnt++;
    }
    if (cnt > 0 && v === this.active) this.cb.onToast('SQUAD DISMOUNTED (' + cnt + ')');
    return cnt;
  }

  exit(player) {
    const v = this.active; if (!v) return;
    const ex = v.x - Math.cos(v.yaw) * (v.spec.halfW + 1.45), ez = v.z + Math.sin(v.yaw) * (v.spec.halfW + 1.45);
    player.x = ex; player.z = ez; player.y = getWalkHeight(ex, ez); player.vy = 0; player.grounded = true;
    v.occupants[this.seatIdx] = null;
    if (!v.aiSquadId) this.dismountSquad(v);
    this.active = null;
    this.drvYawOff = 0; this.passYawOff = 0; this.drvLookTimer = 0;
    this.aiRoute = null; this._stopEngineAudio();
    this.cb.onToast('EXITED ' + v.spec.name);
  }

  switchSeat() {
    const v = this.active; if (!v) return;
    const prev = this.seatIdx, next = (prev + 1) % v.spec.seats.length;
    const swapOcc = v.occupants[next]; v.occupants[next] = 'player'; v.occupants[prev] = swapOcc && swapOcc !== 'player' ? swapOcc : null;
    this.seatIdx = next; this.passYawOff = 0; this.drvYawOff = 0; this.drvLookTimer = 0;
    const st = v.spec.seats[next];
    if (st.type === 'gun') this.thirdPerson = false;

    if (this.isPassengerAiCapable(v)) {
      if (this.destination && this.aiEnabled) this._initAiRoute(v);
      else this.cb.onToast('SEAT: ' + st.label + ' — MARK CITY/WP ON MAP FOR AI');
    } else {
      this.aiRoute = null;
      this.cb.onToast('SEAT: ' + st.label + ' (' + (next + 1) + '/' + v.spec.seats.length + ')');
    }
  }

  toggleCam() { this.thirdPerson = !this.thirdPerson; }
  toggleLights() {
    const v = this.active; if (!v) return; v.headlights = !v.headlights;
    for (const b of v.lights.bulbs) b.material = v.headlights ? this.shared.lampOn : this.shared.lampOff;
    for (const bm of v.lights.beams) bm.visible = v.headlights;
    this.cb.onToast(v.headlights ? 'HEADLIGHTS: ON' : 'HEADLIGHTS: OFF');
  }
  canRepair(v) {
    if (!v || v.destroyed || Math.abs(v.speed) > 1.8) return false;
    if (Math.hypot(v.x - SUPERBASE.repairX, v.z - SUPERBASE.repairZ) < 15.5) return true;
    if (this.squad.isCapturedFobNear && this.squad.isCapturedFobNear(v.x, v.z, 26)) return true;
    for (const [sx, sz] of this.world.supplySpots) if (Math.hypot(v.x - sx, v.z - sz) < 12.5) return true;
    return false;
  }
  repairActive() {
    const v = this.active; if (!v) return;
    if (!this.canRepair(v)) { this.cb.onToast('STOP AT MOTOR POOL, + SUPPLY, OR CAPTURED FOB'); return; }
    v.hullHp = v.spec.hullMax; v.engHp = v.spec.engMax; v.mobHp = v.spec.mobMax; v.fuel = v.spec.fuelMax;
    if (v.spec.hasSmoke) { v.smokeCharges = 3; v.smokeCd = 0; }
    if (v.spec.wpn) v.ammo = v.spec.wpn.mag;
    v.trunk = { ...v.spec.trunkInit };
    this.cb.onToast(v.spec.name + ': REPAIRED, REFUELED, SMOKE & TRUNK RESTOCKED');
  }
  aimTurret(dyaw, dpitch) { const v = this.active; if (!v || !v.turret) return; v.turretYaw -= dyaw; v.gunPitch = Math.max(-0.18, Math.min(0.62, v.gunPitch - dpitch)); }
  aimPassenger(dyaw, dpitch, player) {
    this.passYawOff = Math.max(-2.25, Math.min(2.25, this.passYawOff - dyaw));
    player.pitch = Math.max(-0.65, Math.min(0.55, player.pitch - dpitch));
  }
  aimDriver(dyaw, dpitch, player) {
    this.drvYawOff = Math.max(-2.15, Math.min(2.15, this.drvYawOff - dyaw));
    this.drvLookTimer = 2.4;
    player.pitch = Math.max(-0.55, Math.min(0.48, player.pitch - dpitch));
  }

  _spawnVehicleShot(v, distToPlayer = 0, isAi = false) {
    const w = v.spec.wpn;
    if (!w || v.destroyed || v.fireCd > 0 || v.reloadTimer > 0) return false;
    if (v.ammo <= 0) {
      v.reloadTimer = w.reload;
      if (!isAi) this.cb.onToast('RELOADING ' + w.name);
      return false;
    }
    v.ammo--; v._shotCount++;
    v.fireCd = isAi ? Math.max(w.cd, v.type === 'tank' ? 3.4 : (v.type === 'apc' ? 0.34 : 0.20)) : w.cd;
    v.recoilAmt = 1.0; v.flashTimer = 0.075;
    if (v.muzzleFlash) {
      v.muzzleFlash.visible = true; v.muzzleFlash.rotation.z = Math.random() * Math.PI;
      v.muzzleFlash.getWorldPosition(_muzzlePos);
    } else {
      _muzzlePos.set(v.x, v.y + 2.2, v.z);
    }
    _shellDir.set(-Math.sin(v.turretYaw) * Math.cos(v.gunPitch), Math.sin(v.gunPitch), -Math.cos(v.turretYaw) * Math.cos(v.gunPitch)).normalize();
    if (isAi) {
      const spr = v.type === 'tank' ? 0.024 : 0.042;
      _shellDir.x += (Math.random() - 0.5) * spr;
      _shellDir.y += (Math.random() - 0.5) * spr * 0.6;
      _shellDir.z += (Math.random() - 0.5) * spr;
      _shellDir.normalize();
    }
    const sh = this.shells.find(o => !o.active);
    if (sh) {
      if (!sh.active) this._activeShellCount++;
      sh.active = true; sh.life = 2.6; sh.spec = w;
      const isTracer = (v.type === 'jeep' || v.type === 'apc') && (v._shotCount % 5 === 0);
      sh.mesh.material = isTracer ? this.tracerMatRed : this.tracerMatYel;
      sh.mesh.scale.set(isTracer ? 1.55 : 1.0, isTracer ? 1.55 : 1.0, isTracer ? 2.4 : 1.0);
      sh.pos.copy(_muzzlePos);
      if (w.splash === 0) sh.pos.addScaledVector(_shellDir, -0.6);
      sh.vel.copy(_shellDir).multiplyScalar(w.speed);
      sh.mesh.position.copy(sh.pos);
      _lookVec.copy(sh.pos).add(sh.vel);
      sh.mesh.lookAt(_lookVec);
      sh.mesh.visible = true;
    }
    if (v.type === 'tank') {
      const dustCol = 0xa8946e;
      this._spawnFx(_muzzlePos.x, v.y + 0.5, _muzzlePos.z, dustCol, 1.4, 7.2, 0.9, 1.2, 0.58);
      this._spawnFx(v.x - Math.cos(v.turretYaw) * 2.1, v.y + 0.35, v.z + Math.sin(v.turretYaw) * 2.1, dustCol, 1.1, 4.8, 0.85, 0.9, 0.44);
      this._spawnFx(v.x + Math.cos(v.turretYaw) * 2.1, v.y + 0.35, v.z - Math.sin(v.turretYaw) * 2.1, dustCol, 1.1, 4.8, 0.85, 0.9, 0.44);
    }
    v.pitchVel -= w.kick * 0.55;
    this._playBoom(v.type === 'tank', isAi ? distToPlayer : 0);
    if (v.ammo === 0) v.reloadTimer = w.reload;
    return true;
  }

  fireWeapon() {
    const v = this.active; if (!v || !v.spec.wpn || v.destroyed || v.fireCd > 0 || v.reloadTimer > 0) return false;
    if (v.type === 'jeep' && v.spec.seats[this.seatIdx].type !== 'gun') return false;
    return this._spawnVehicleShot(v, 0, false);
  }

  _detonate(x, y, z, radius, dmg, isBig) {
    const distP = this.squad ? Math.hypot(x - (this.squad.playerX || x), z - (this.squad.playerZ || z)) : 0;
    this._playBoom(isBig, distP);
    this._spawnFx(x, y + 0.5, z, 0xffaa48, 0.9, isBig ? 9.5 : 4.2, 0.42, 1.5, 0.86);
    this._spawnFx(x, y + 0.8, z, 0x3a3732, 1.1, isBig ? 7.5 : 3.5, 1.35, 3.2, 0.72);
    if (this.world.damageStructure && this.world.damageStructure(x, y, z, radius * 0.72, dmg)) {
      this._spawnFx(x, y + 1.2, z, 0x998666, 1.3, 5.5, 1.2, 2.2, 0.68);
      if (isBig && distP < 240) this.cb.onToast('STRUCTURE DAMAGED / BREACHED');
    }
    const et = this.squad && this.squad.jets && this.squad.jets.enemyTheater;
    if (et && typeof et.checkAreaDamage === 'function') {
      et.checkAreaDamage(x, y, z, radius, dmg, this.squad.playerX || x, this.squad.playerZ || z);
    }
    const enemies = this._enemyList();
    const r2 = radius * radius;
    for (let i = 0; i < enemies.length; i++) {
      const u = enemies[i];
      if (!u.alive || u.team === 0 || u.inVehicle) continue;
      const dx = u.x - x, dz = u.z - z;
      if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 <= r2) {
        const d = Math.sqrt(d2);
        u.hp -= dmg * (1 - d / (radius + 0.8)); u.sup = 1.0;
        if (u.hp <= 0) this._killUnit(u, distP, 'VEHICLE KILL');
      }
    }
    for (const tg of this.world.targets) if (Math.hypot(tg.x - x, tg.z - z) < radius) tg.downTimer = 4.0;
  }

  _hasAiLos(x1, y1, z1, x2, y2, z2) {
    if (this.isInsideSmoke(x1, z1) || this.isInsideSmoke(x2, z2)) return false;
    const cols = this.world.queryColliders ? this.world.queryColliders(x1, z1, x2, z2) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY < y1 - 0.6) continue;
      if (intersectRayAABB(x1, y1, z1, x2, y2, z2, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ)) return false;
    }
    return true;
  }

  _updateAiVehicleCombat(v, dt, player) {
    if (!v.spec.wpn || v.destroyed) return;
    if (v.type === 'jeep' && v.aiCarrySquadId && !v.aiSquadId) return;

    const maxR = (v.type === 'tank' || v.type === 'apc') ? 210 : 145;
    const maxR2 = maxR * maxR;
    const myY = v.y + 2.3;
    v.aiScanTimer -= dt;

    if (v.aiScanTimer <= 0) {
      v.aiScanTimer = 0.42 + Math.random() * 0.18;
      let best = null, bestScore = 1e9;

      const et = this.squad && this.squad.jets && this.squad.jets.enemyTheater;
      if (et) {
        const pools = [et.armors, et.aaSites, et.vehicles, et.enemies, et.units];
        for (let pi = 0; pi < pools.length; pi++) {
          const arr = pools[pi];
          if (!Array.isArray(arr)) continue;
          for (let i = 0; i < arr.length; i++) {
            const e = arr[i];
            if (!e || typeof e.x !== 'number' || typeof e.z !== 'number') continue;
            if (e.dead || e.destroyed || (e.hp !== undefined && e.hp <= 0) || e.team === 0) continue;
            const dx = e.x - v.x, dz = e.z - v.z;
            if (Math.abs(dx) > maxR + 40 || Math.abs(dz) > maxR + 40) continue;
            const d = Math.hypot(dx, dz);
            if (d > maxR + 40) continue;
            const ey = (e.y !== undefined ? e.y : getWalkHeight(e.x, e.z)) + 1.4;
            if (d * 0.72 < bestScore && this._hasAiLos(v.x, myY, v.z, e.x, ey, e.z)) {
              bestScore = d * 0.72;
              best = { x: e.x, y: ey, z: e.z };
            }
          }
        }
      }

      const enemies = this._enemyList();
      for (let i = 0; i < enemies.length; i++) {
        const u = enemies[i];
        if (!u.alive || u.team === 0 || u.inVehicle) continue;
        const dx = u.x - v.x, dz = u.z - v.z;
        if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 > maxR2) continue;
        const d = Math.sqrt(d2);
        if (d < bestScore && this._hasAiLos(v.x, myY, v.z, u.x, u.y + 1.25, u.z)) {
          bestScore = d;
          best = { x: u.x, y: u.y + 1.05, z: u.z };
        }
      }
      v.aiTarget = best;
    }

    if (v.aiTarget) {
      const dx = v.aiTarget.x - v.x, dz = v.aiTarget.z - v.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxR + 45) { v.aiTarget = null; return; }
      const dy = v.aiTarget.y - myY;
      const wantYaw = Math.atan2(-dx, -dz);
      let diff = wantYaw - v.turretYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnSpd = v.type === 'tank' ? 2.4 : 3.4;
      v.turretYaw += Math.max(-turnSpd * dt, Math.min(turnSpd * dt, diff));
      const dropComp = (v.type === 'tank' ? 0.00018 : 0.00008) * dist;
      const wantPitch = Math.max(-0.18, Math.min(0.58, Math.atan2(dy, Math.max(1, dist)) + dropComp));
      v.gunPitch += (wantPitch - v.gunPitch) * Math.min(1, dt * 6);

      if (Math.abs(diff) < 0.16 && v.fireCd <= 0 && v.reloadTimer <= 0) {
        const distToPlayer = Math.hypot(v.x - player.x, v.z - player.z);
        this._spawnVehicleShot(v, distToPlayer, true);
      }
    } else if (Math.abs(v.speed) > 2.0) {
      let diff = v.yaw - v.turretYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      v.turretYaw += diff * Math.min(1, dt * 1.6);
      v.gunPitch += (0 - v.gunPitch) * Math.min(1, dt * 3.0);
    }
  }

  _fireMountedPassenger(v, sIdx, occ, tgt, isJeepGunner) {
    const sh = this.shells.find(o => !o.active);
    if (!sh) return;
    v._shotCount++;
    const isTracer = (v._shotCount % 5 === 0);
    const origY = v.y + (isJeepGunner ? 2.45 : (v.type === 'jeep' ? 1.58 : 1.92));
    const dx = tgt.x - occ.x, dz = tgt.z - occ.z;
    const dy = (tgt.y + 1.15) - origY;
    const aimYaw = Math.atan2(-dx, -dz);

    if (isJeepGunner && v.turret) {
      v.turretYaw = aimYaw;
      v.gunPitch = Math.max(-0.18, Math.min(0.55, Math.atan2(dy, Math.hypot(dx, dz))));
      if (v.muzzleFlash) { v.muzzleFlash.visible = true; v.flashTimer = 0.06; }
    } else {
      occ.root.rotation.y = aimYaw + Math.PI;
    }

    const spread = (isJeepGunner ? 0.045 : 0.065) + Math.min(0.055, Math.abs(v.speed) * 0.0028);
    _shellDir.set(dx, dy, dz).normalize();
    _shellDir.x += (Math.random() - 0.5) * spread;
    _shellDir.y += (Math.random() - 0.5) * spread * 0.65;
    _shellDir.z += (Math.random() - 0.5) * spread;
    _shellDir.normalize();

    this._activeShellCount++;
    sh.active = true; sh.life = 1.6; sh.spec = isJeepGunner ? _gnrWpnSpec : _paxWpnSpec;
    sh.mesh.material = isTracer ? this.tracerMatRed : this.tracerMatYel;
    sh.mesh.scale.set(isTracer ? 1.45 : 0.9, isTracer ? 1.45 : 0.9, isTracer ? 2.1 : 1.0);
    sh.pos.set(occ.x, origY, occ.z).addScaledVector(_shellDir, isJeepGunner ? 1.1 : 0.55);
    sh.vel.copy(_shellDir).multiplyScalar(isJeepGunner ? 245 : 195);
    sh.mesh.position.copy(sh.pos);
    _lookVec.copy(sh.pos).add(sh.vel);
    sh.mesh.lookAt(_lookVec);
    sh.mesh.visible = true;

    this._spawnFx(sh.pos.x, sh.pos.y, sh.pos.z, 0xffd078, isJeepGunner ? 0.34 : 0.22, 1.4, 0.12, 0.3, 0.72);
    if (this.audio && this.audio.playShot) this.audio.playShot(isJeepGunner ? 'lmg' : 'm4');
    v.paxFireCds[sIdx] = isJeepGunner ? (0.19 + Math.random() * 0.12) : (0.42 + Math.random() * 0.32);
  }

  checkBulletHit(x, y, z, dmg, fromEnemy, srcX, srcZ) {
    for (const v of this.list) {
      if (Math.abs(x - v.x) > v.spec.radius || Math.abs(z - v.z) > v.spec.radius) continue;
      if (Math.hypot(x - v.x, z - v.z) > v.spec.radius) continue;
      if (y < v.y + 0.25 || y > v.y + (v.type === 'truck' ? 3.2 : 2.15)) continue;

      let weakMult = 1.0;
      let hitTag = true;
      if ((v.type === 'tank' || v.type === 'apc') && typeof srcX === 'number' && typeof srcZ === 'number') {
        const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
        const ix = srcX - v.x, iz = srcZ - v.z;
        const ilen = Math.hypot(ix, iz) || 1;
        const dot = (ix / ilen) * fx + (iz / ilen) * fz;
        if (dot > 0.48 && dmg < 100) {
          this._spawnFx(x, y, z, 0xffc660, 0.35, 2.2, 0.18, 1.8, 0.92);
          this._playRicochet();
          return 'ricochet';
        }
        if (dot <= 0.15) {
          weakMult = 2.0;
          hitTag = 'crit';
          this._spawnFx(x, y, z, 0xff8c2a, 0.42, 2.4, 0.22, 1.5, 0.90);
        }
      }

      const mult = 1 - v.spec.armor;
      if (fromEnemy && !v.destroyed) {
        const eff = dmg * mult * weakMult;
        v.hullHp = Math.max(0, v.hullHp - eff);
        if (y < v.y + 0.95) v.mobHp = Math.max(0, v.mobHp - eff * 1.15);
        else if (Math.random() < (weakMult > 1 ? 0.52 : 0.24)) v.engHp = Math.max(0, v.engHp - eff);
        if (v.hullHp <= 0) {
          v.destroyed = true; v.speed = 0; this._detonate(v.x, v.y, v.z, 8, 120, true);
          this.dismountSquad(v);
          if (this.active === v) { this.exit({ x: v.x, z: v.z, y: v.y, vy: 0, grounded: true }); this.cb.onPlayerHit(60); }
        }
      }
      return hitTag;
    }
    return false;
  }

  checkPlayerCollision(px, pz, py, rad) {
    let nx = px, nz = pz;
    for (let i = 0; i < this.list.length; i++) {
      const v = this.list[i]; if (v === this.active) continue;
      if (py > v.y + 2.5 || py + 1.6 < v.y) continue;
      const cCos = Math.abs(Math.cos(v.yaw)), cSin = Math.abs(Math.sin(v.yaw));
      const hx = (v.spec.halfW * cCos + v.spec.halfL * cSin) * 0.95;
      const hz = (v.spec.halfW * cSin + v.spec.halfL * cCos) * 0.95;
      const minX = v.x - hx, maxX = v.x + hx, minZ = v.z - hz, maxZ = v.z + hz;
      if (nx + rad > minX && nx - rad < maxX && nz + rad > minZ && nz - rad < maxZ) {
        const penL = (nx + rad) - minX, penR = maxX - (nx - rad), penB = (nz + rad) - minZ, penT = maxZ - (nz - rad);
        const minXPen = penL < penR ? -penL : penR, minZPen = penB < penT ? -penB : penT;
        if (Math.abs(minXPen) < Math.abs(minZPen)) nx += minXPen; else nz += minZPen;
      }
    }
    return [nx, nz];
  }

  _vehCollide(v, nx, nz) {
    let x = Math.max(-2920, Math.min(2920, nx)), z = Math.max(-2920, Math.min(2920, nz));
    const r = v.spec.halfW, isHeavy = v.type === 'tank' || v.type === 'apc';
    if (getWalkHeight(x, z) - v.y > 0.95) { x = v.x; z = v.z; v.speed *= 0.25; return [x, z]; }

    const cols = this.world.queryColliders ? this.world.queryColliders(x, z, v.spec.radius + 1.5) : this.world.colliders;
    let hitAny = false;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (v.y > c.maxY - 0.35 || v.y + 1.8 < c.minY) continue;
      if (isHeavy && !c.hard && c.maxY <= v.y + 1.35) continue;
      if (x + r <= c.minX || x - r >= c.maxX || z + r <= c.minZ || z - r >= c.maxZ) continue;
      const penL = (x + r) - c.minX, penR = c.maxX - (x - r), penB = (z + r) - c.minZ, penT = c.maxZ - (z - r);
      const minXPen = penL < penR ? -penL : penR, minZPen = penB < penT ? -penB : penT;
      if (Math.abs(minXPen) < Math.abs(minZPen)) x += minXPen; else z += minZPen;
      hitAny = true;
    }

    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i]; if (o === v) continue;
      const dx = x - o.x, dz = z - o.z;
      const minD = (v.spec.radius + o.spec.radius) * 0.78;
      if (Math.abs(dx) > minD || Math.abs(dz) > minD || Math.abs(v.y - o.y) >= 2.0) continue;
      const d = Math.hypot(dx, dz);
      if (d < minD) {
        const overlap = minD - d, pushX = d > 0.001 ? dx / d : 1, pushZ = d > 0.001 ? dz / d : 0;
        x += pushX * overlap * 0.85; z += pushZ * overlap * 0.85; hitAny = true;
        v.speed *= 0.4;
      }
    }

    if (hitAny) {
      if (Math.abs(v.speed) > 10.5 && !v.aiSquadId) {
        v.hullHp = Math.max(20, v.hullHp - 2);
        v.engHp = Math.max(10, v.engHp - 1);
        v.pitchVel -= 0.42;
      }
      v.speed *= 0.80;
    }
    return [x, z];
  }

  getMapMarkers() { return this.list.map(v => ({ x: v.x, z: v.z, code: v.spec.mapCode, destroyed: v.destroyed, active: v === this.active, aiSquadId: v.aiSquadId })); }

  getHudInfo() {
    const v = this.active; if (!v) return null;
    const seat = v.spec.seats[this.seatIdx], canFire = v.spec.wpn && (v.type !== 'jeep' || seat.type === 'gun');
    const showAiBtn = this.isPassengerAiCapable(v);
    const aiOn = this.isAiDrivingActive();
    const destLbl = this.destination ? (this.destination.id ? 'SEC ' + this.destination.id : 'CUSTOM WP') : '';
    return {
      name: v.spec.name, kmh: Math.round(Math.abs(v.speed) * 3.6),
      fuelPct: Math.round((v.fuel / v.spec.fuelMax) * 100), hullPct: Math.round((v.hullHp / v.spec.hullMax) * 100),
      engPct: Math.round((v.engHp / v.spec.engMax) * 100), mobPct: Math.round((v.mobHp / v.spec.mobMax) * 100),
      seatLbl: (aiOn ? 'AI DRV · ' : '') + seat.label + ' ' + (this.seatIdx + 1) + '/' + v.spec.seats.length, canFire,
      wpnText: canFire ? (v.reloadTimer > 0 ? 'RELOAD ' + v.reloadTimer.toFixed(1) + 'S' : v.spec.wpn.name + ': ' + v.ammo) : (aiOn ? 'DEST: ' + destLbl : ''),
      reloadPct: v.spec.wpn && v.reloadTimer > 0 ? Math.max(0, 1 - v.reloadTimer / v.spec.wpn.reload) : 1,
      canRepair: this.canRepair(v), lights: v.headlights, autoFire: v.spec.wpn ? v.spec.wpn.auto : false,
      showAiBtn, aiOn,
      hasSmoke: !!v.spec.hasSmoke,
      smokeCharges: v.smokeCharges || 0,
      smokeCd: v.smokeCd || 0
    };
  }

  update(dt, throttle, steerInput, camera, player, isNight = false) {
    if (this._ricochetCd > 0) this._ricochetCd -= dt;
    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      this.smokeClouds[i].life -= dt;
      if (this.smokeClouds[i].life <= 0) this.smokeClouds.splice(i, 1);
    }

    if (this._activeShellCount > 0) {
      let aliveSh = 0;
      const et = this.squad && this.squad.jets && this.squad.jets.enemyTheater;
      const enemies = this._enemyList();
      for (let si = 0; si < this.shells.length; si++) {
        const sh = this.shells[si];
        if (!sh.active) continue;
        sh.life -= dt; if (sh.life <= 0) { sh.active = false; sh.mesh.visible = false; continue; }
        const p0x = sh.pos.x, p0y = sh.pos.y, p0z = sh.pos.z;
        sh.vel.y -= 9.81 * dt; sh.pos.addScaledVector(sh.vel, dt); sh.mesh.position.copy(sh.pos);
        if (this.world.hitWindow) this.world.hitWindow(p0x, p0y, p0z, sh.pos.x, sh.pos.y, sh.pos.z);

        const sx = sh.pos.x - p0x, sy = sh.pos.y - p0y, sz = sh.pos.z - p0z, segLen2 = sx * sx + sy * sy + sz * sz;
        let hit = false, hitT = 1.0, hitX = sh.pos.x, hitY = sh.pos.y, hitZ = sh.pos.z, hitUnit = null;
        if (et && typeof et.checkBulletHit === 'function' && et.checkBulletHit(sh.pos.x, sh.pos.y, sh.pos.z, sh.spec.dmg)) {
          hit = true;
        }
        if (!hit) {
          const cols = this.world.queryColliders ? this.world.queryColliders(p0x, p0z, sh.pos.x, sh.pos.z) : this.world.colliders;
          for (let i = 0; i < cols.length; i++) {
            const c = cols[i], res = intersectRayAABB(p0x, p0y, p0z, sh.pos.x, sh.pos.y, sh.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
            if (res && res.t < hitT) { hitT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z; hit = true; }
          }
        }
        const minX = Math.min(p0x, sh.pos.x) - 1, maxX = Math.max(p0x, sh.pos.x) + 1;
        const minZ = Math.min(p0z, sh.pos.z) - 1, maxZ = Math.max(p0z, sh.pos.z) + 1;
        for (let ei = 0; ei < enemies.length; ei++) {
          const u = enemies[ei];
          if (!u.alive || u.team === 0 || u.inVehicle || u.x < minX || u.x > maxX || u.z < minZ || u.z > maxZ) continue;
          const hMax = u.crouch > 0.4 ? 1.40 : 1.95, midY = u.y + hMax * 0.5;
          const t = segLen2 > 1e-6 ? Math.max(0, Math.min(1, ((u.x - p0x) * sx + (midY - p0y) * sy + (u.z - p0z) * sz) / segLen2)) : 0;
          if (t >= hitT) continue;
          const cx = p0x + sx * t, cy = p0y + sy * t, cz = p0z + sz * t;
          if (Math.hypot(cx - u.x, cz - u.z) < 0.68 && cy >= u.y - 0.15 && cy <= u.y + hMax) {
            hitT = t; hitX = cx; hitY = cy; hitZ = cz; hitUnit = u; hit = true;
          }
        }
        if (!hit && sh.pos.y <= getTerrainHeight(sh.pos.x, sh.pos.z)) { hit = true; hitX = sh.pos.x; hitY = getTerrainHeight(sh.pos.x, sh.pos.z) + 0.08; hitZ = sh.pos.z; }
        if (hit) {
          if (sh.spec.splash > 0) this._detonate(hitX, hitY, hitZ, sh.spec.splash, sh.spec.dmg, sh.spec.splash > 5);
          else if (hitUnit) {
            hitUnit.hp -= sh.spec.dmg; hitUnit.sup = 1.0;
            if (hitUnit.hp <= 0) this._killUnit(hitUnit, Math.hypot(hitUnit.x - player.x, hitUnit.z - player.z), sh.spec.name + ' KILL');
            this._spawnFx(hitX, hitY, hitZ, 0xb8a482, 0.4, 1.8, 0.36, 1.0, 0.62);
          } else this._spawnFx(hitX, hitY, hitZ, 0xb8a482, 0.32, 1.6, 0.4, 0.9, 0.58);
          sh.active = false; sh.mesh.visible = false;
          continue;
        }
        aliveSh++;
      }
      this._activeShellCount = aliveSh;
    }

    if (this._activeFxCount > 0) {
      let aliveFx = 0;
      for (let i = 0; i < this.fx.length; i++) {
        const p = this.fx[i];
        if (!p.active) continue;
        p.life -= dt; if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
        aliveFx++;
        const t = 1 - p.life / p.maxLife;
        p.mesh.position.y += p.vy * dt;
        p.mesh.scale.addScalar(p.grow * dt);
        p.rot += p.rotSpd * dt;
        if (camera) { p.mesh.quaternion.copy(camera.quaternion); p.mesh.rotateZ(p.rot); }
        p.mesh.material.opacity = (1 - t) * p.startOp;
      }
      this._activeFxCount = aliveFx;
    }

    this.smokeClock += dt; const emitSmoke = this.smokeClock > 0.28; if (emitSmoke) this.smokeClock = 0;
    this.dustClock += dt; const emitDust = this.dustClock > 0.12; if (emitDust) this.dustClock = 0;
    const enemies = this._enemyList();

    for (let vi = 0; vi < this.list.length; vi++) {
      const v = this.list[vi];
      const sp = v.spec;
      if (v._snapCd > 0) v._snapCd -= dt;
      if (v._justSnapped > 0) v._justSnapped -= dt;
      if (v.smokeCd > 0) v.smokeCd = Math.max(0, v.smokeCd - dt);
      if (v.fireCd > 0) v.fireCd -= dt;
      if (v.reloadTimer > 0) { v.reloadTimer -= dt; if (v.reloadTimer <= 0 && sp.wpn) { v.ammo = sp.wpn.mag; if (v === this.active) this.cb.onToast(sp.wpn.name + ' READY'); } }
      if (v.flashTimer > 0) { v.flashTimer -= dt; if (v.flashTimer <= 0 && v.muzzleFlash) v.muzzleFlash.visible = false; }
      if (v.recoilAmt > 0.001) {
        v.recoilAmt = Math.max(0, v.recoilAmt - dt * 3.5);
        if (v.barrelRecoil) v.barrelRecoil.position.z = v.recoilAmt * (v.type === 'tank' ? 0.52 : 0.16);
      }
      if (emitSmoke && (v.destroyed || v.engHp < sp.engMax * 0.48)) {
        this._spawnFx(v.x - Math.sin(v.yaw) * (v.type === 'tank' ? -1.8 : 1.5), v.y + 1.4, v.z - Math.cos(v.yaw) * (v.type === 'tank' ? -1.8 : 1.5), v.destroyed ? 0x1e1d1a : 0x5d5b54, 0.55, 2.2, 1.8, 1.8, 0.72);
      }

      const isPlayerVeh = (this.active === v);
      const seatType = sp.seats[this.seatIdx].type;
      let vThrottle = 0, vSteer = 0, canDrive = false;

      if (isPlayerVeh && !v.destroyed && v.fuel > 0 && v.engHp > 0) {
        if (seatType === 'drive') {
          canDrive = true; vThrottle = throttle; vSteer = steerInput;
        } else if (this.isAiDrivingActive()) {
          canDrive = true;
          [vThrottle, vSteer] = this._computeAiInputs(v, this.aiRoute, dt);
          if (isNight && !v.headlights) this.toggleLights();
        }
      } else if (!isPlayerVeh && (v.aiSquadId || v.aiCarrySquadId) && !v.destroyed && v.fuel > 0 && v.engHp > 0) {
        const aiSq = v.aiSquadId && this.squad && this.squad._squadById ? this.squad._squadById.get(v.aiSquadId) : null;
        if (aiSq && aiSq.order === 'FOLLOW') {
          const escX = player.x + Math.sin(player.yaw) * 14, escZ = player.z + Math.cos(player.yaw) * 14;
          const dP = Math.hypot(escX - v.x, escZ - v.z);
          if (dP > 22 && (!v.aiRoute || v.aiRoute.arrived || Math.hypot(v.aiRoute.tx - escX, v.aiRoute.tz - escZ) > 16)) {
            this.setAiSquadDestination(v, escX, escZ, 'FOLLOW', 14);
          }
        }
        if (v.aiRoute && !v.aiRoute.arrived) {
          canDrive = true;
          [vThrottle, vSteer] = this._computeAiInputs(v, v.aiRoute, dt);
          if (v.aiRoute.arrived && v.aiCarrySquadId && this.squad && this.squad.onVehicleArrived) {
            this.squad.onVehicleArrived(v, v.aiRoute.tx, v.aiRoute.tz, v.aiRoute.ord);
          }
        }
        if (v.aiSquadId) this._updateAiVehicleCombat(v, dt, player);
      }

      v.prevSpeed = v.speed;
      const engMult = v.engHp < sp.engMax * 0.45 ? 0.55 : 1.0, mobMult = v.mobHp < sp.mobMax * 0.45 ? 0.6 : 1.0;
      const paved = Math.abs(v.speed) > 0.5 ? this._isOnPavedRoad(v.x, v.z) : true;
      const surfaceGrip = paved ? 1.0 : 0.86;
      const speedFrac = Math.min(1, Math.abs(v.speed) / sp.maxSpeed);

      if (canDrive) {
        const steerScale = 1.0 - (1.0 - sp.steerHigh) * speedFrac;
        v.steer += (vSteer * steerScale - v.steer) * Math.min(1, dt * (Math.abs(vSteer) > 0.05 ? 6.0 : 8.5));
        if (Math.abs(vThrottle) > 0.08) {
          const surfMax = paved ? 1.0 : 0.88;
          const targetSpd = vThrottle > 0 ? vThrottle * sp.maxSpeed * engMult * mobMult * surfMax : vThrottle * sp.revSpeed * engMult * mobMult;
          const rate = Math.sign(vThrottle) === Math.sign(v.speed) || Math.abs(v.speed) < 0.5 ? sp.accel * surfaceGrip : sp.brake;
          v.speed += Math.max(-rate * dt, Math.min(rate * dt, targetSpd - v.speed));
          if (!v.aiSquadId) v.fuel = Math.max(0, v.fuel - sp.fuelBurn * Math.abs(vThrottle) * 0.65 * dt);
        } else {
          v.speed *= Math.pow(paved ? 0.34 : 0.22, dt);
          if (Math.abs(v.speed) < 0.08) v.speed = 0;
        }
        const turnDir = v.speed >= -0.2 ? 1 : -1;
        const turnFactor = sp.pivot ? 1.0 : Math.min(1, Math.abs(v.speed) / 4.2);
        const tgtYawVel = -v.steer * sp.turnRate * mobMult * surfaceGrip * turnFactor * turnDir;
        v.yawVel += (tgtYawVel - v.yawVel) * Math.min(1, dt * sp.yawDamp);
        v.yaw += v.yawVel * dt;
      } else {
        v.speed *= Math.pow(0.16, dt); if (Math.abs(v.speed) < 0.08) v.speed = 0;
        v.steer *= Math.pow(0.05, dt);
        v.yawVel *= Math.pow(0.05, dt);
        v.yaw += v.yawVel * dt;
      }

      if (Math.abs(v.speed) > 0.01) {
        [v.x, v.z] = this._vehCollide(v, v.x - Math.sin(v.yaw) * v.speed * dt, v.z - Math.cos(v.yaw) * v.speed * dt);
        v._settled = false;
      }
      const pdx = Math.abs(v.x - player.x), pdz = Math.abs(v.z - player.z);
      v.root.visible = isPlayerVeh || (pdx < 400 && pdz < 400 && (pdx * pdx + pdz * pdz) < 160000);

      const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
      if (v.root.visible && emitDust && Math.abs(v.speed) > 3.2) {
        const op = paved ? 0.16 : Math.min(0.46, 0.20 + Math.abs(v.speed) * 0.014);
        const dustCol = paved ? 0x9c988e : 0xb39b6e, backZ = sp.halfL * 0.85, sideX = sp.halfW * 0.88;
        const scl = v.type === 'jeep' ? 0.55 : (v.type === 'tank' ? 0.96 : 0.78);
        this._spawnFx(v.x + sy * backZ - cy * sideX, v.y + 0.35, v.z + cy * backZ + sy * sideX, dustCol, scl, paved ? 1.4 : 2.8, paved ? 0.6 : 1.05, 0.8, op);
        this._spawnFx(v.x + sy * backZ + cy * sideX, v.y + 0.35, v.z + cy * backZ - sy * sideX, dustCol, scl, paved ? 1.4 : 2.8, paved ? 0.6 : 1.05, 0.8, op);
      }

      if (!v._settled || isPlayerVeh || Math.abs(v.speed) > 0.01 || Math.abs(v.suspVel) > 0.002) {
        const hF = getWalkHeight(v.x - sy * sp.halfL * 0.72, v.z - cy * sp.halfL * 0.72);
        const hB = getWalkHeight(v.x + sy * sp.halfL * 0.72, v.z + cy * sp.halfL * 0.72);
        const hL = getWalkHeight(v.x - cy * sp.halfW * 0.72, v.z + sy * sp.halfW * 0.72);
        const hR = getWalkHeight(v.x + cy * sp.halfW * 0.72, v.z - sy * sp.halfW * 0.72);
        const groundAvg = (hF + hB + hL + hR) * 0.25;
        const groundDelta = groundAvg - v.prevGroundY;
        v.prevGroundY = groundAvg;

        v.y += (groundAvg - v.y) * Math.min(1, dt * 10);
        v.pitch += (Math.atan2(hF - hB, sp.halfL * 1.44) - v.pitch) * Math.min(1, dt * 7.5);
        v.roll += (Math.atan2(hL - hR, sp.halfW * 1.44) - v.roll) * Math.min(1, dt * 7.5);

        const roadBump = (!paved && Math.abs(v.speed) > 3.5) ? (Math.random() - 0.5) * 0.14 * speedFrac : 0;
        v.suspVel += (-groundDelta * 2.2 + roadBump - sp.suspK * v.suspY - sp.suspDamp * v.suspVel) * dt;
        v.suspY = Math.max(-0.14, Math.min(0.14, v.suspY + v.suspVel * dt));

        const longAccel = Math.max(-22, Math.min(22, (v.speed - v.prevSpeed) / Math.max(0.008, dt)));
        const latAccel = v.speed * v.yawVel;
        const tgtPitchOff = Math.max(-sp.bodyPitch, Math.min(sp.bodyPitch, -longAccel * (sp.bodyPitch / 14)));
        const tgtRollOff = Math.max(-sp.bodyRoll, Math.min(sp.bodyRoll, latAccel * (sp.bodyRoll / 11)));

        v.pitchVel += ((tgtPitchOff - v.pitchOff) * 32 - v.pitchVel * 9.5) * dt;
        v.pitchOff = Math.max(-0.08, Math.min(0.08, v.pitchOff + v.pitchVel * dt));
        v.rollVel += ((tgtRollOff - v.rollOff) * 30 - v.rollVel * 9.5) * dt;
        v.rollOff = Math.max(-0.09, Math.min(0.09, v.rollOff + v.rollVel * dt));

        if (Math.abs(v.speed) < 0.01 && Math.abs(v.suspY) < 0.002 && Math.abs(v.suspVel) < 0.002) {
          v.suspY = 0; v.suspVel = 0; v._settled = true;
        }
      }

      if (v.root.visible) {
        v.root.position.set(v.x, v.y, v.z);
        v.root.rotation.order = 'YXZ'; v.root.rotation.y = v.yaw; v.root.rotation.x = v.pitch; v.root.rotation.z = v.roll;
        v.body.rotation.x = v.pitchOff; v.body.rotation.z = v.rollOff;
        v.body.position.y = v.suspY;

        for (const w of v.wheels) { w.mesh.rotation.order = 'YXZ'; if (w.steer) w.mesh.rotation.y = -v.steer * 0.42; w.mesh.rotation.x -= (v.speed * dt) / w.r; }
        if (v.steerWheel) v.steerWheel.rotation.z = -v.steer * 1.4;
        if (v.trackTex && Math.abs(v.speed) > 0.02) v.trackTex.offset.x += v.speed * dt * 0.45;
        if (v.turret) v.turret.rotation.y = v.turretYaw - v.yaw;
        if (v.gunPivot) v.gunPivot.rotation.x = v.gunPitch;
      }

      let hasOpenShooter = false;
      for (let i = 0; i < v.occupants.length; i++) {
        const occ = v.occupants[i]; if (!occ || occ === 'player') continue;
        const st = sp.seats[i];
        occ.x = v.x + cy * st.lx + sy * st.lz; occ.z = v.z - sy * st.lx + cy * st.lz; occ.y = v.y;
        occ.root.visible = v.root.visible && !(isPlayerVeh && !this.thirdPerson) && (v.type === 'jeep' || (v.type === 'truck' && i >= 2));
        if (occ.root.visible) {
          const seatY = st.type === 'gun' ? v.y + 0.72 : (v.type === 'jeep' ? v.y + 0.04 : v.y + st.ly - 1.25);
          occ.root.position.set(occ.x, seatY, occ.z);
          if (v.paxFireCds[i] > 0) v.paxFireCds[i] -= dt;
          if (occ.alive && !v.destroyed && (v.type === 'jeep' || (v.type === 'truck' && i >= 2))) {
            hasOpenShooter = true;
          } else {
            occ.root.rotation.y = v.yaw + Math.PI;
          }
        }
      }

      if (hasOpenShooter && enemies.length > 0) {
        for (let i = 0; i < v.occupants.length; i++) {
          const occ = v.occupants[i];
          if (!occ || occ === 'player' || !occ.alive) continue;
          if (!(v.type === 'jeep' || (v.type === 'truck' && i >= 2))) continue;
          const isJeepGunner = (v.type === 'jeep' && sp.seats[i].type === 'gun');
          const maxR = isJeepGunner ? 115 : 92;
          let best = null, bestD2 = maxR * maxR;
          for (let ui = 0; ui < enemies.length; ui++) {
            const u = enemies[ui];
            if (!u.alive || u.team === 0 || u.inVehicle) continue;
            const dx = u.x - v.x, dz = u.z - v.z;
            if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) continue;
            const d2 = dx * dx + dz * dz;
            if (d2 < bestD2) { bestD2 = d2; best = u; }
          }
          if (best) {
            if (!isJeepGunner) occ.root.rotation.y = Math.atan2(-(best.x - occ.x), -(best.z - occ.z)) + Math.PI;
            if (v.paxFireCds[i] <= 0) this._fireMountedPassenger(v, i, occ, best, isJeepGunner);
          } else {
            occ.root.rotation.y = v.yaw + Math.PI;
          }
        }
      }

      if (isPlayerVeh) {
        if (this.engOsc && this.engGain && this.audio.ctx) {
          const baseF = v.type === 'tank' ? 36 : (v.type === 'apc' ? 44 : (v.type === 'truck' ? 50 : 66));
          const rev = Math.abs(v.speed) / sp.maxSpeed;
          this.engOsc.frequency.setTargetAtTime(baseF + rev * 62, this.audio.ctx.currentTime, 0.08);
          this.engGain.gain.setTargetAtTime(this.audio.muted || v.fuel <= 0 || v.engHp <= 0 ? 0 : (0.045 + rev * 0.065), this.audio.ctx.currentTime, 0.08);
        }

        if (seatType === 'drive') {
          if (this.drvLookTimer > 0) this.drvLookTimer -= dt;
          else if (Math.abs(v.speed) > 2.5 && Math.abs(this.drvYawOff) > 0.005) {
            this.drvYawOff *= Math.pow(0.28, dt);
            if (Math.abs(this.drvYawOff) < 0.006) this.drvYawOff = 0;
          }
        }

        player.x = v.x; player.y = v.y; player.z = v.z;
        const isPass = seatType === 'pass';
        const isDrive = seatType === 'drive';
        const aimYaw = isDrive ? (v.yaw + this.drvYawOff) : (v.turret ? v.turretYaw : (v.yaw + (isPass ? this.passYawOff : 0)));
        player.yaw = aimYaw;
        const sinA = Math.sin(aimYaw), cosA = Math.cos(aimYaw);

        if (this.thirdPerson) {
          const cx = v.x + sinA * sp.chaseDist, cz = v.z + cosA * sp.chaseDist;
          camera.position.set(cx, Math.max(getWalkHeight(cx, cz) + 1.2, v.y + sp.chaseH), cz);
          camera.lookAt(v.x - sinA * 2.5, v.y + 1.85, v.z - cosA * 2.5);
          if (Math.abs(camera.fov - 68) > 0.2) { camera.fov = 68; camera.updateProjectionMatrix(); }
        } else {
          const st = sp.seats[this.seatIdx];
          if (st.type === 'gun' && v.type === 'jeep' && v.gunPivot) {
            v.gunPivot.updateWorldMatrix(true, false);
            _eyeVec.set(0, 0.16, 0.26);
            v.gunPivot.localToWorld(_eyeVec);
            camera.position.copy(_eyeVec);
            camera.rotation.order = 'YXZ'; camera.rotation.y = aimYaw; camera.rotation.x = v.gunPitch; camera.rotation.z = 0;
            if (Math.abs(camera.fov - 46) > 0.2) { camera.fov = 46; camera.updateProjectionMatrix(); }
          } else {
            const wx = v.x + cy * st.lx + sy * st.lz, wz = v.z - sy * st.lx + cy * st.lz;
            const isOptic = st.type === 'gun' && (v.type === 'tank' || v.type === 'apc');
            camera.position.set(wx, v.y + st.ly + v.suspY + (isOptic ? 0.22 : 0), wz);
            camera.rotation.order = 'YXZ'; camera.rotation.y = aimYaw;
            camera.rotation.x = (v.turret && st.type === 'gun') ? v.gunPitch : player.pitch * (isPass || isDrive ? 0.85 : 0.35);
            camera.rotation.z = v.roll * 0.45 + v.rollOff * 0.45;
            const tgtFov = isOptic ? 32 : 68;
            if (Math.abs(camera.fov - tgtFov) > 0.2) { camera.fov = tgtFov; camera.updateProjectionMatrix(); }
          }
        }
      }
    }
    void BRIDGES;
  }
}
