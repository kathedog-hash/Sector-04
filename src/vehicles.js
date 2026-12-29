import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, BRIDGES } from './world.js';
import { buildVehicleMesh, createVehicleSharedMaterials } from './vehicleModels.js';

function intersectRayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0.0, tmax = 1.0;
  if (Math.abs(dx) < 1e-6) {
    if (p0x < minX || p0x > maxX) return null;
  } else {
    const ood = 1.0 / dx;
    let t1 = (minX - p0x) * ood, t2 = (maxX - p0x) * ood;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (Math.abs(dy) < 1e-6) {
    if (p0y < minY || p0y > maxY) return null;
  } else {
    const ood = 1.0 / dy;
    let t1 = (minY - p0y) * ood, t2 = (maxY - p0y) * ood;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (Math.abs(dz) < 1e-6) {
    if (p0z < minZ || p0z > maxZ) return null;
  } else {
    const ood = 1.0 / dz;
    let t1 = (minZ - p0z) * ood, t2 = (maxZ - p0z) * ood;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (tmin < 0 || tmin > 1) return null;
  return { t: tmin, x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin };
}

function isOnPavedRoad(x, z) {
  if (Math.abs(x - 36) < 6.0 || Math.abs(z + 75) < 5.6) return true;
  if (Math.abs(x - 255) < 5.2 && z > -400 && z < 220) return true;
  if (Math.abs(z + 292) < 5.4 && x > -52 && x < 262) return true;
  if (Math.abs(z + 392) < 5.2 && x > -292 && x < 262) return true;
  if (x > 160 && x < 560 && (Math.abs(z + 35) < 4.5 || Math.abs(z + 115) < 4.5 || Math.abs(z - 45) < 4.5 || Math.abs(z - 125) < 4.5)) return true;
  if (x > -392 && x < -178 && Math.abs(z + 345) < 10) return true;
  return false;
}

const SPECS = {
  jeep: {
    name: 'M1151 HUMVEE', mapCode: 'H', radius: 2.5, halfW: 1.18, halfL: 2.46,
    maxSpeed: 22, revSpeed: 8.5, accel: 12.5, brake: 18, turnRate: 2.05, pivot: false,
    mass: 3.5, fuelMax: 120, fuelBurn: 0.75, hullMax: 190, engMax: 110, mobMax: 110, armor: 0.35,
    seats: [
      { label: 'DRV', type: 'drive', lx: -0.62, ly: 1.54, lz: 0.06 },
      { label: 'PSG', type: 'pass', lx: 0.62, ly: 1.54, lz: 0.06 },
      { label: 'GNR', type: 'gun', lx: 0, ly: 2.52, lz: 0.20 },
      { label: 'PSG', type: 'pass', lx: 0.62, ly: 1.54, lz: 0.70 }
    ],
    wpn: { name: 'M2 .50 CAL', mag: 100, cd: 0.12, reload: 2.5, speed: 295, dmg: 120, splash: 0, kick: 0.08, auto: true },
    chaseDist: 8.2, chaseH: 3.3
  },
  truck: {
    name: 'M939 5-TON', mapCode: 'T', radius: 3.1, halfW: 1.25, halfL: 3.3,
    maxSpeed: 16.5, revSpeed: 6.5, accel: 6.8, brake: 13.5, turnRate: 1.32, pivot: false,
    mass: 7.5, fuelMax: 160, fuelBurn: 1.15, hullMax: 240, engMax: 130, mobMax: 120, armor: 0.35,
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
    maxSpeed: 18, revSpeed: 7.0, accel: 8.2, brake: 14.5, turnRate: 1.38, pivot: false,
    mass: 16, fuelMax: 180, fuelBurn: 1.35, hullMax: 440, engMax: 180, mobMax: 160, armor: 0.74,
    seats: [
      { label: 'DRV', type: 'drive', lx: -0.45, ly: 2.12, lz: -1.8 },
      { label: 'GNR', type: 'gun', lx: 0, ly: 2.52, lz: -0.45 },
      { label: 'PSG', type: 'pass', lx: -0.5, ly: 2.05, lz: 1.2 },
      { label: 'PSG', type: 'pass', lx: 0.5, ly: 2.05, lz: 1.2 }
    ],
    wpn: { name: '25MM CHAIN', mag: 45, cd: 0.22, reload: 2.8, speed: 245, dmg: 120, splash: 3.8, kick: 0.22, auto: true },
    chaseDist: 10.2, chaseH: 4.2
  },
  tank: {
    name: 'M1A2 ABRAMS', mapCode: 'M', radius: 3.6, halfW: 1.8, halfL: 3.6,
    maxSpeed: 13.5, revSpeed: 6.4, accel: 6.2, brake: 12.5, turnRate: 1.18, pivot: true,
    mass: 62, fuelMax: 240, fuelBurn: 1.8, hullMax: 780, engMax: 280, mobMax: 240, armor: 0.91,
    seats: [
      { label: 'DRV', type: 'drive', lx: 0, ly: 2.05, lz: -1.5 },
      { label: 'GNR', type: 'gun', lx: 0, ly: 2.24, lz: -0.6 },
      { label: 'PSG', type: 'pass', lx: 0.58, ly: 2.55, lz: -0.2 },
      { label: 'PSG', type: 'pass', lx: -0.58, ly: 2.4, lz: 0.5 }
    ],
    wpn: { name: '120MM M256', mag: 24, cd: 3.2, reload: 3.2, speed: 195, dmg: 230, splash: 9.2, kick: 0.75, auto: false },
    chaseDist: 11.4, chaseH: 4.4
  }
};

const _eyeVec = new THREE.Vector3();

export class VehicleManager {
  constructor(scene, world, audio, squad, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.squad = squad; this.cb = callbacks;
    this.shared = createVehicleSharedMaterials();
    this.shells = [];
    const sGeo = new THREE.BoxGeometry(0.14, 0.14, 1.35), sMat = new THREE.MeshBasicMaterial({ color: 0xffd47d });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(sGeo, sMat); m.visible = false; scene.add(m); this.shells.push({ active: false, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, spec: null }); }
    this.fx = [];
    const fGeo = new THREE.DodecahedronGeometry(0.55, 0);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({ color: 0x9a8b6e, transparent: true, opacity: 0.45, depthWrite: false }));
      m.visible = false; scene.add(m);
      this.fx.push({ active: false, mesh: m, vy: 0, life: 0, maxLife: 1, grow: 2, startOp: 0.45 });
    }
    this.list = [];
    this._spawn('jeep', -5.8, -5.5, 0); this._spawn('truck', 12.5, -5.0, 0);
    this._spawn('apc', -10.5, 6.0, 0); this._spawn('tank', 9.5, 7.5, 0);
    this.active = null; this.seatIdx = 0; this.thirdPerson = true; this.engOsc = null; this.engGain = null;
    this.smokeClock = 0; this.dustClock = 0;
  }

  _spawn(type, x, z, yaw) {
    const spec = SPECS[type], m = buildVehicleMesh(type, this.shared), y = getWalkHeight(x, z);
    m.root.position.set(x, y, z); m.root.rotation.order = 'YXZ'; m.root.rotation.y = yaw; this.scene.add(m.root);
    this.list.push({
      type, spec, ...m, x, y, z, yaw, speed: 0, steer: 0, pitch: 0, roll: 0, pitchOff: 0, rollOff: 0,
      turretYaw: yaw, gunPitch: 0, recoilAmt: 0, flashTimer: 0,
      fuel: spec.fuelMax, hullHp: spec.hullMax, engHp: spec.engMax, mobHp: spec.mobMax,
      destroyed: false, headlights: false, ammo: spec.wpn ? spec.wpn.mag : 0, fireCd: 0, reloadTimer: 0, occupants: [null, null, null, null]
    });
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

  _playBoom(isHeavy) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf; if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = isHeavy ? 260 : 560;
    const g = ctx.createGain(); g.gain.setValueAtTime(isHeavy ? 0.62 : 0.36, t); g.gain.exponentialRampToValueAtTime(0.001, t + (isHeavy ? 0.78 : 0.28));
    s.connect(lp); lp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + (isHeavy ? 0.8 : 0.3));
    if (isHeavy) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(22, t + 0.5);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.58, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      o.connect(og); og.connect(ctx.destination); o.start(t); o.stop(t + 0.55);
    }
  }

  _spawnFx(x, y, z, color, startScale, grow, life, vy, startOp = 0.65) {
    const p = this.fx.find(o => !o.active) || this.fx[0];
    p.active = true; p.life = life; p.maxLife = life; p.vy = vy; p.grow = grow; p.startOp = startOp;
    p.mesh.visible = true; p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(startScale);
    p.mesh.material.color.setHex(color); p.mesh.material.opacity = startOp;
  }

  _killUnit(u, dist, label) {
    if (this.squad._triggerDeath) this.squad._triggerDeath(u);
    else { u.alive = false; u.hp = 0; u.downTimer = 24; }
    this.cb.onToast(label + ' — ' + Math.round(dist) + 'm');
  }

  findNearestEnterable(px, pz) {
    let best = null, bd = 5.4;
    for (const v of this.list) { if (v.destroyed) continue; const d = Math.hypot(v.x - px, v.z - pz); if (d < bd) { bd = d; best = v; } }
    return best;
  }

  enter(v, player) {
    if (!v || v.destroyed) return false;
    this.active = v; this.seatIdx = 0; v.occupants[0] = 'player'; this.thirdPerson = true; v.turretYaw = v.turret ? v.turretYaw : v.yaw;
    let boarded = 0;
    for (const u of this.squad.units) {
      if (u.team !== 0 || !u.alive || u.inVehicle) continue;
      if (Math.hypot(u.x - v.x, u.z - v.z) < 18) {
        const sIdx = v.occupants.indexOf(null);
        if (sIdx >= 0) { v.occupants[sIdx] = u; u.inVehicle = v; u.root.visible = (v.type === 'jeep' || (v.type === 'truck' && sIdx >= 2)); boarded++; }
      }
    }
    player.sprint = false; player.ads = false; this._startEngineAudio(v.type);
    this.cb.onToast(boarded > 0 ? v.spec.name + ' — ' + boarded + ' SQUAD BOARDED' : 'ENTERED ' + v.spec.name);
    return true;
  }

  dismountSquad(v) {
    if (!v) return; let cnt = 0;
    for (let i = 0; i < v.occupants.length; i++) {
      const occ = v.occupants[i]; if (!occ || occ === 'player') continue;
      const side = (i % 2 === 0 ? -1 : 1) * (v.spec.halfW + 1.4), back = (i - 1) * 1.4;
      occ.x = v.x + Math.cos(v.yaw) * side + Math.sin(v.yaw) * back; occ.z = v.z - Math.sin(v.yaw) * side + Math.cos(v.yaw) * back;
      occ.y = getWalkHeight(occ.x, occ.z); occ.inVehicle = null; occ.root.visible = true; occ.body.position.y = 0; occ.root.position.set(occ.x, occ.y, occ.z);
      v.occupants[i] = null; cnt++;
    }
    if (cnt > 0) this.cb.onToast('SQUAD DISMOUNTED (' + cnt + ')');
  }

  exit(player) {
    const v = this.active; if (!v) return;
    const ex = v.x - Math.cos(v.yaw) * (v.spec.halfW + 1.45), ez = v.z + Math.sin(v.yaw) * (v.spec.halfW + 1.45);
    player.x = ex; player.z = ez; player.y = getWalkHeight(ex, ez); player.vy = 0; player.grounded = true;
    v.occupants[this.seatIdx] = null; this.dismountSquad(v); this.active = null; this._stopEngineAudio();
    this.cb.onToast('EXITED ' + v.spec.name);
  }

  switchSeat() {
    const v = this.active; if (!v) return;
    const prev = this.seatIdx, next = (prev + 1) % v.spec.seats.length;
    const swapOcc = v.occupants[next]; v.occupants[next] = 'player'; v.occupants[prev] = swapOcc && swapOcc !== 'player' ? swapOcc : null;
    this.seatIdx = next; const st = v.spec.seats[next]; if (st.type === 'gun') this.thirdPerson = false;
    this.cb.onToast('SEAT: ' + st.label + ' (' + (next + 1) + '/' + v.spec.seats.length + ')');
  }

  toggleCam() { this.thirdPerson = !this.thirdPerson; }
  toggleLights() {
    const v = this.active; if (!v) return; v.headlights = !v.headlights;
    for (const b of v.lights.bulbs) b.material = v.headlights ? this.shared.lampOn : this.shared.lampOff;
    for (const bm of v.lights.beams) bm.visible = v.headlights;
    this.cb.onToast(v.headlights ? 'HEADLIGHTS: ON' : 'HEADLIGHTS: OFF');
  }
  canRepair(v) {
    if (!v || v.destroyed || Math.abs(v.speed) > 1.5) return false;
    for (const [sx, sz] of this.world.supplySpots) if (Math.hypot(v.x - sx, v.z - sz) < 10.5) return true;
    return false;
  }
  repairActive() {
    const v = this.active; if (!v) return;
    if (!this.canRepair(v)) { this.cb.onToast('STOP NEAR A + SUPPLY POINT TO REPAIR'); return; }
    v.hullHp = v.spec.hullMax; v.engHp = v.spec.engMax; v.mobHp = v.spec.mobMax; v.fuel = v.spec.fuelMax;
    if (v.spec.wpn) v.ammo = v.spec.wpn.mag;
    this.cb.onToast(v.spec.name + ': REPAIRED, REFUELED & REARMED');
  }
  aimTurret(dyaw, dpitch) { const v = this.active; if (!v || !v.turret) return; v.turretYaw -= dyaw; v.gunPitch = Math.max(-0.18, Math.min(0.62, v.gunPitch - dpitch)); }

  fireWeapon() {
    const v = this.active; if (!v || !v.spec.wpn || v.destroyed || v.fireCd > 0 || v.reloadTimer > 0) return;
    if (v.type === 'jeep' && v.spec.seats[this.seatIdx].type !== 'gun') return;
    if (v.ammo <= 0) { v.reloadTimer = v.spec.wpn.reload; this.cb.onToast('RELOADING ' + v.spec.wpn.name); return; }
    const w = v.spec.wpn; v.ammo--; v.fireCd = w.cd; v.recoilAmt = 1.0; v.flashTimer = 0.075;
    if (v.muzzleFlash) { v.muzzleFlash.visible = true; v.muzzleFlash.rotation.z = Math.random() * Math.PI; }
    const muzzlePos = new THREE.Vector3(); v.muzzleFlash.getWorldPosition(muzzlePos);
    const dir = new THREE.Vector3(-Math.sin(v.turretYaw) * Math.cos(v.gunPitch), Math.sin(v.gunPitch), -Math.cos(v.turretYaw) * Math.cos(v.gunPitch)).normalize();
    const sh = this.shells.find(o => !o.active);
    if (sh) {
      sh.active = true; sh.life = 2.6; sh.spec = w;
      sh.pos.copy(muzzlePos);
      if (w.splash === 0) sh.pos.addScaledVector(dir, -0.6);
      sh.vel.copy(dir).multiplyScalar(w.speed); sh.mesh.position.copy(sh.pos); sh.mesh.lookAt(muzzlePos.clone().add(sh.vel)); sh.mesh.visible = true;
    }
    if (v.type === 'tank') {
      const dustCol = v.x > 120 ? 0x9c8b68 : 0x817760;
      this._spawnFx(muzzlePos.x, v.y + 0.5, muzzlePos.z, dustCol, 1.4, 7.2, 0.9, 1.2, 0.58);
      this._spawnFx(v.x - Math.cos(v.turretYaw) * 2.1, v.y + 0.35, v.z + Math.sin(v.turretYaw) * 2.1, dustCol, 1.1, 4.8, 0.85, 0.9, 0.44);
      this._spawnFx(v.x + Math.cos(v.turretYaw) * 2.1, v.y + 0.35, v.z - Math.sin(v.turretYaw) * 2.1, dustCol, 1.1, 4.8, 0.85, 0.9, 0.44);
    }
    v.pitchOff -= w.kick * 0.14; this._playBoom(v.type === 'tank'); if (v.ammo === 0) v.reloadTimer = w.reload;
  }

  _detonate(x, y, z, radius, dmg, isBig) {
    this._playBoom(isBig);
    this._spawnFx(x, y + 0.5, z, 0xffaa48, 0.9, isBig ? 9.5 : 4.2, 0.42, 1.5, 0.82);
    this._spawnFx(x, y + 0.8, z, 0x3f3c37, 1.1, isBig ? 7.5 : 3.5, 1.35, 3.2, 0.68);
    if (this.world.damageStructure && this.world.damageStructure(x, y, z, radius * 0.72, dmg)) {
      this._spawnFx(x, y + 1.2, z, 0x8c7c62, 1.3, 5.5, 1.2, 2.2, 0.65);
      if (isBig) this.cb.onToast('STRUCTURE DAMAGED / BREACHED');
    }
    for (const u of this.squad.units) {
      if (!u.alive || u.team === 0 || u.inVehicle) continue;
      const d = Math.hypot(u.x - x, u.z - z);
      if (d <= radius) {
        u.hp -= dmg * (1 - d / (radius + 0.8)); u.sup = 1.0;
        if (u.hp <= 0) this._killUnit(u, d, 'VEHICLE KILL');
      }
    }
    for (const tg of this.world.targets) if (Math.hypot(tg.x - x, tg.z - z) < radius) tg.downTimer = 4.0;
  }

  checkBulletHit(x, y, z, dmg, fromEnemy) {
    for (const v of this.list) {
      if (Math.hypot(x - v.x, z - v.z) > v.spec.radius) continue;
      if (y < v.y + 0.25 || y > v.y + (v.type === 'truck' ? 2.65 : 2.15)) continue;
      const mult = 1 - v.spec.armor;
      if (fromEnemy && !v.destroyed) {
        const eff = dmg * mult; v.hullHp = Math.max(0, v.hullHp - eff);
        if (y < v.y + 0.95) v.mobHp = Math.max(0, v.mobHp - eff * 1.4);
        else if (Math.random() < 0.3) v.engHp = Math.max(0, v.engHp - eff * 1.2);
        if (v.hullHp <= 0) {
          v.destroyed = true; v.speed = 0; this._detonate(v.x, v.y, v.z, 8, 120, true);
          if (this.active === v) { this.exit({ x: v.x, z: v.z, y: v.y, vy: 0, grounded: true }); this.cb.onPlayerHit(60); }
        }
      }
      return true;
    }
    return false;
  }

  // Solid Player-vs-Vehicle Collision (prevents infantry from phasing through parked or active vehicles!)
  checkPlayerCollision(px, pz, py, rad) {
    let nx = px, nz = pz;
    for (let i = 0; i < this.list.length; i++) {
      const v = this.list[i];
      if (v === this.active) continue; // inside current active vehicle
      if (py > v.y + 2.5 || py + 1.6 < v.y) continue;
      const cCos = Math.abs(Math.cos(v.yaw)), cSin = Math.abs(Math.sin(v.yaw));
      const hx = (v.spec.halfW * cCos + v.spec.halfL * cSin) * 0.95;
      const hz = (v.spec.halfW * cSin + v.spec.halfL * cCos) * 0.95;
      const minX = v.x - hx, maxX = v.x + hx;
      const minZ = v.z - hz, maxZ = v.z + hz;

      if (nx + rad > minX && nx - rad < maxX && nz + rad > minZ && nz - rad < maxZ) {
        const penL = (nx + rad) - minX, penR = maxX - (nx - rad);
        const penB = (nz + rad) - minZ, penT = maxZ - (nz - rad);
        const minXPen = penL < penR ? -penL : penR;
        const minZPen = penB < penT ? -penB : penT;
        if (Math.abs(minXPen) < Math.abs(minZPen)) nx += minXPen;
        else nz += minZPen;
      }
    }
    return [nx, nz];
  }

  // Vehicle-vs-World AND Vehicle-vs-Vehicle Collisions (vehicles cannot drive through each other!)
  _vehCollide(v, nx, nz) {
    let x = Math.max(-1910, Math.min(1910, nx)), z = Math.max(-1910, Math.min(1910, nz));
    const r = v.spec.halfW, isHeavy = v.type === 'tank' || v.type === 'apc';

    // 1. World Colliders check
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

    // 2. Vehicle-vs-Vehicle Collisions
    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i];
      if (o === v) continue;
      const d = Math.hypot(x - o.x, z - o.z);
      const minD = (v.spec.radius + o.spec.radius) * 0.78;
      if (d < minD && Math.abs(v.y - o.y) < 2.0) {
        const overlap = minD - d;
        const pushX = d > 0.001 ? (x - o.x) / d : 1;
        const pushZ = d > 0.001 ? (z - o.z) / d : 0;
        x += pushX * overlap * 0.85;
        z += pushZ * overlap * 0.85;
        hitAny = true;
        // Transfer impulse / bounce speed
        v.speed *= 0.35;
        if (Math.abs(v.speed) > 3.0) {
          v.hullHp = Math.max(10, v.hullHp - 4);
          o.hullHp = Math.max(10, o.hullHp - 4);
        }
      }
    }

    if (hitAny) {
      if (Math.abs(v.speed) > 4.5) {
        v.hullHp = Math.max(10, v.hullHp - 3);
        v.engHp = Math.max(0, v.engHp - 2);
      }
      v.speed *= 0.84;
    }
    return [x, z];
  }

  getMapMarkers() { return this.list.map(v => ({ x: v.x, z: v.z, code: v.spec.mapCode, destroyed: v.destroyed, active: v === this.active })); }

  getHudInfo() {
    const v = this.active; if (!v) return null;
    const seat = v.spec.seats[this.seatIdx], canFire = v.spec.wpn && (v.type !== 'jeep' || seat.type === 'gun');
    return {
      name: v.spec.name, kmh: Math.round(Math.abs(v.speed) * 3.6),
      fuelPct: Math.round((v.fuel / v.spec.fuelMax) * 100), hullPct: Math.round((v.hullHp / v.spec.hullMax) * 100),
      engPct: Math.round((v.engHp / v.spec.engMax) * 100), mobPct: Math.round((v.mobHp / v.spec.mobMax) * 100),
      seatLbl: seat.label + ' ' + (this.seatIdx + 1) + '/' + v.spec.seats.length, canFire,
      wpnText: canFire ? (v.reloadTimer > 0 ? 'RELOAD ' + v.reloadTimer.toFixed(1) + 'S' : v.spec.wpn.name + ': ' + v.ammo) : '',
      reloadPct: v.spec.wpn && v.reloadTimer > 0 ? Math.max(0, 1 - v.reloadTimer / v.spec.wpn.reload) : 1,
      canRepair: this.canRepair(v), lights: v.headlights, autoFire: v.spec.wpn ? v.spec.wpn.auto : false
    };
  }

  update(dt, throttle, steerInput, camera, player) {
    for (const sh of this.shells) {
      if (!sh.active) continue;
      sh.life -= dt; if (sh.life <= 0) { sh.active = false; sh.mesh.visible = false; continue; }
      const p0x = sh.pos.x, p0y = sh.pos.y, p0z = sh.pos.z;
      sh.vel.y -= 9.81 * dt; sh.pos.addScaledVector(sh.vel, dt); sh.mesh.position.copy(sh.pos);
      if (this.world.hitWindow) this.world.hitWindow(p0x, p0y, p0z, sh.pos.x, sh.pos.y, sh.pos.z);

      const sx = sh.pos.x - p0x, sy = sh.pos.y - p0y, sz = sh.pos.z - p0z, segLen2 = sx * sx + sy * sy + sz * sz;
      let hit = false, hitT = 1.0, hitX = sh.pos.x, hitY = sh.pos.y, hitZ = sh.pos.z, hitUnit = null;
      const cols = this.world.queryColliders ? this.world.queryColliders(p0x, p0z, sh.pos.x, sh.pos.z) : this.world.colliders;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i], res = intersectRayAABB(p0x, p0y, p0z, sh.pos.x, sh.pos.y, sh.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
        if (res && res.t < hitT) { hitT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z; hit = true; }
      }
      for (const u of this.squad.units) {
        if (!u.alive || u.team === 0 || u.inVehicle) continue;
        const hMax = u.crouch > 0.4 ? 1.40 : 1.95, midY = u.y + hMax * 0.5;
        const t = segLen2 > 1e-6 ? Math.max(0, Math.min(1, ((u.x - p0x) * sx + (midY - p0y) * sy + (u.z - p0z) * sz) / segLen2)) : 0;
        if (t >= hitT) continue;
        const cx = p0x + sx * t, cy = p0y + sy * t, cz = p0z + sz * t;
        if (Math.hypot(cx - u.x, cz - u.z) < 0.65 && cy >= u.y - 0.15 && cy <= u.y + hMax) {
          hitT = t; hitX = cx; hitY = cy; hitZ = cz; hitUnit = u; hit = true;
        }
      }
      if (!hit && sh.pos.y <= getTerrainHeight(sh.pos.x, sh.pos.z)) { hit = true; hitX = sh.pos.x; hitY = getTerrainHeight(sh.pos.x, sh.pos.z) + 0.08; hitZ = sh.pos.z; }
      if (hit) {
        if (sh.spec.splash > 0) this._detonate(hitX, hitY, hitZ, sh.spec.splash, sh.spec.dmg, sh.spec.splash > 5);
        else if (hitUnit) { this._killUnit(hitUnit, Math.hypot(hitUnit.x - player.x, hitUnit.z - player.z), sh.spec.name + ' KILL'); this._spawnFx(hitX, hitY, hitZ, 0x998b73, 0.45, 2.0, 0.42, 1.0, 0.65); }
        else this._spawnFx(hitX, hitY, hitZ, 0x998b73, 0.35, 1.8, 0.45, 0.9, 0.6);
        sh.active = false; sh.mesh.visible = false;
      }
    }

    for (const p of this.fx) {
      if (!p.active) continue; p.life -= dt; if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
      const t = 1 - p.life / p.maxLife; p.mesh.position.y += p.vy * dt; p.mesh.scale.addScalar(p.grow * dt); p.mesh.material.opacity = (1 - t) * p.startOp;
    }

    this.smokeClock += dt; const emitSmoke = this.smokeClock > 0.28; if (emitSmoke) this.smokeClock = 0;
    this.dustClock += dt; const emitDust = this.dustClock > 0.11; if (emitDust) this.dustClock = 0;

    for (const v of this.list) {
      const sp = v.spec;
      if (v.fireCd > 0) v.fireCd -= dt;
      if (v.reloadTimer > 0) { v.reloadTimer -= dt; if (v.reloadTimer <= 0 && sp.wpn) { v.ammo = sp.wpn.mag; this.cb.onToast(sp.wpn.name + ' READY'); } }
      if (v.flashTimer > 0) { v.flashTimer -= dt; if (v.flashTimer <= 0 && v.muzzleFlash) v.muzzleFlash.visible = false; }
      v.recoilAmt = Math.max(0, v.recoilAmt - dt * 3.5);
      if (v.barrelRecoil) v.barrelRecoil.position.z = v.recoilAmt * (v.type === 'tank' ? 0.52 : 0.16);
      if (emitSmoke && (v.destroyed || v.engHp < sp.engMax * 0.48)) {
        this._spawnFx(v.x - Math.sin(v.yaw) * (v.type === 'tank' ? -1.8 : 1.5), v.y + 1.4, v.z - Math.cos(v.yaw) * (v.type === 'tank' ? -1.8 : 1.5), v.destroyed ? 0x1a1a18 : 0x565550, 0.55, 2.2, 1.8, 1.8, 0.68);
      }

      const isPlayerVeh = (this.active === v), seatType = sp.seats[this.seatIdx].type;
      const canDrive = isPlayerVeh && !v.destroyed && v.fuel > 0 && v.engHp > 0 && seatType === 'drive';
      const engMult = v.engHp < sp.engMax * 0.45 ? 0.55 : 1.0, mobMult = v.mobHp < sp.mobMax * 0.45 ? 0.6 : 1.0;

      if (canDrive) {
        v.steer += (steerInput - v.steer) * Math.min(1, dt * 6.5);
        if (Math.abs(throttle) > 0.08) {
          const targetSpd = throttle > 0 ? throttle * sp.maxSpeed * engMult * mobMult : throttle * sp.revSpeed * engMult * mobMult;
          const rate = Math.sign(throttle) === Math.sign(v.speed) || Math.abs(v.speed) < 0.5 ? sp.accel : sp.brake;
          v.speed += Math.max(-rate * dt, Math.min(rate * dt, targetSpd - v.speed));
          v.fuel = Math.max(0, v.fuel - sp.fuelBurn * Math.abs(throttle) * dt);
        } else { v.speed *= Math.pow(0.18, dt); if (Math.abs(v.speed) < 0.08) v.speed = 0; }
        const turnDir = v.speed >= -0.2 ? 1 : -1, turnFactor = sp.pivot ? 1.0 : Math.min(1, Math.abs(v.speed) / 3.8);
        v.yaw -= v.steer * sp.turnRate * mobMult * turnFactor * turnDir * dt;
        v.rollOff += (-v.steer * (v.speed / sp.maxSpeed) * 0.08 - v.rollOff) * Math.min(1, dt * 6);
        v.pitchOff += (-throttle * 0.035 - v.pitchOff) * Math.min(1, dt * 6);
      } else {
        v.speed *= Math.pow(0.12, dt); if (Math.abs(v.speed) < 0.08) v.speed = 0;
        v.steer *= Math.pow(0.05, dt); v.rollOff *= Math.pow(0.05, dt); v.pitchOff *= Math.pow(0.05, dt);
      }

      if (Math.abs(v.speed) > 0.01) [v.x, v.z] = this._vehCollide(v, v.x - Math.sin(v.yaw) * v.speed * dt, v.z - Math.cos(v.yaw) * v.speed * dt);
      v.root.visible = Math.hypot(v.x - player.x, v.z - player.z) < 340;
      if (!v.root.visible && !isPlayerVeh) continue;

      const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
      if (emitDust && Math.abs(v.speed) > 3.0) {
        const paved = isOnPavedRoad(v.x, v.z), op = paved ? 0.16 : Math.min(0.46, 0.22 + Math.abs(v.speed) * 0.015);
        const dustCol = paved ? 0x939188 : 0xa39069, backZ = sp.halfL * 0.85, sideX = sp.halfW * 0.88;
        const scl = v.type === 'jeep' ? 0.52 : (v.type === 'tank' ? 0.92 : 0.72);
        this._spawnFx(v.x + sy * backZ - cy * sideX, v.y + 0.35, v.z + cy * backZ + sy * sideX, dustCol, scl, paved ? 1.5 : 3.1, paved ? 0.65 : 1.15, 0.85, op);
        this._spawnFx(v.x + sy * backZ + cy * sideX, v.y + 0.35, v.z + cy * backZ - sy * sideX, dustCol, scl, paved ? 1.5 : 3.1, paved ? 0.65 : 1.15, 0.85, op);
      }
      if (emitSmoke && canDrive && Math.abs(throttle) > 0.55 && Math.abs(v.speed) < sp.maxSpeed * 0.65) {
        this._spawnFx(v.x + sy * (sp.halfL * 0.5) + cy * (sp.halfW * 0.5), v.y + (v.type === 'truck' ? 2.6 : 1.5), v.z + cy * (sp.halfL * 0.5) - sy * (sp.halfW * 0.5), 0x3b3b37, 0.35, 1.4, 0.9, 1.6, 0.32);
      }

      const hF = getWalkHeight(v.x - sy * sp.halfL * 0.72, v.z - cy * sp.halfL * 0.72);
      const hB = getWalkHeight(v.x + sy * sp.halfL * 0.72, v.z + cy * sp.halfL * 0.72);
      const hL = getWalkHeight(v.x - cy * sp.halfW * 0.72, v.z + sy * sp.halfW * 0.72);
      const hR = getWalkHeight(v.x + cy * sp.halfW * 0.72, v.z - sy * sp.halfW * 0.72);
      v.y += ((hF + hB + hL + hR) * 0.25 - v.y) * Math.min(1, dt * 11);
      v.pitch += (Math.atan2(hF - hB, sp.halfL * 1.44) - v.pitch) * Math.min(1, dt * 8);
      v.roll += (Math.atan2(hL - hR, sp.halfW * 1.44) - v.roll) * Math.min(1, dt * 8);

      v.root.position.set(v.x, v.y, v.z);
      v.root.rotation.order = 'YXZ'; v.root.rotation.y = v.yaw; v.root.rotation.x = v.pitch; v.root.rotation.z = v.roll;
      v.body.rotation.x = v.pitchOff; v.body.rotation.z = v.rollOff;
      v.body.position.y = Math.sin(performance.now() * 0.015) * (Math.abs(v.speed) > 0.5 ? 0.025 : 0.004);

      for (const w of v.wheels) { w.mesh.rotation.order = 'YXZ'; if (w.steer) w.mesh.rotation.y = -v.steer * 0.42; w.mesh.rotation.x -= (v.speed * dt) / w.r; }
      if (v.steerWheel) v.steerWheel.rotation.z = -v.steer * 1.4;
      if (v.trackTex && Math.abs(v.speed) > 0.02) v.trackTex.offset.x += v.speed * dt * 0.45;
      if (v.turret) v.turret.rotation.y = v.turretYaw - v.yaw;
      if (v.gunPivot) v.gunPivot.rotation.x = v.gunPitch;

      for (let i = 0; i < v.occupants.length; i++) {
        const occ = v.occupants[i]; if (!occ || occ === 'player') continue;
        const st = sp.seats[i]; occ.x = v.x + cy * st.lx + sy * st.lz; occ.z = v.z - sy * st.lx + cy * st.lz; occ.y = v.y;
        occ.root.visible = !(isPlayerVeh && !this.thirdPerson) && (v.type === 'jeep' || (v.type === 'truck' && i >= 2));
        if (occ.root.visible) {
          const seatY = st.type === 'gun' ? v.y + 0.72 : (v.type === 'jeep' ? v.y + 0.04 : v.y + st.ly - 1.25);
          occ.root.position.set(occ.x, seatY, occ.z); occ.root.rotation.y = v.yaw + Math.PI;
        }
      }

      if (isPlayerVeh) {
        if (this.engOsc && this.engGain && this.audio.ctx) {
          const baseF = v.type === 'tank' ? 36 : (v.type === 'apc' ? 44 : (v.type === 'truck' ? 50 : 66));
          const rev = Math.abs(v.speed) / sp.maxSpeed;
          this.engOsc.frequency.setTargetAtTime(baseF + rev * 62, this.audio.ctx.currentTime, 0.08);
          this.engGain.gain.setTargetAtTime(this.audio.muted || v.fuel <= 0 || v.engHp <= 0 ? 0 : (0.045 + rev * 0.065), this.audio.ctx.currentTime, 0.08);
        }
        player.x = v.x; player.y = v.y; player.z = v.z; player.yaw = v.turret ? v.turretYaw : v.yaw;
        const aimYaw = v.turret ? v.turretYaw : v.yaw, sinA = Math.sin(aimYaw), cosA = Math.cos(aimYaw);
        if (this.thirdPerson) {
          const cx = v.x + sinA * sp.chaseDist, cz = v.z + cosA * sp.chaseDist;
          camera.position.set(cx, Math.max(getWalkHeight(cx, cz) + 1.2, v.y + sp.chaseH), cz);
          camera.lookAt(v.x - sinA * 2.5, v.y + 1.85, v.z - cosA * 2.5);
          if (Math.abs(camera.fov - 68) > 0.2) { camera.fov = 68; camera.updateProjectionMatrix(); }
        } else {
          const st = sp.seats[this.seatIdx];
          if (st.type === 'gun' && v.type === 'jeep' && v.gunPivot) {
            v.root.updateMatrixWorld(true);
            _eyeVec.set(0, 0.16, 0.26);
            v.gunPivot.localToWorld(_eyeVec);
            camera.position.copy(_eyeVec);
            camera.rotation.order = 'YXZ'; camera.rotation.y = aimYaw; camera.rotation.x = v.gunPitch; camera.rotation.z = 0;
            if (Math.abs(camera.fov - 46) > 0.2) { camera.fov = 46; camera.updateProjectionMatrix(); }
          } else {
            const wx = v.x + cy * st.lx + sy * st.lz, wz = v.z - sy * st.lx + cy * st.lz;
            const isOptic = st.type === 'gun' && (v.type === 'tank' || v.type === 'apc');
            camera.position.set(wx, v.y + st.ly + (isOptic ? 0.22 : 0), wz);
            camera.rotation.order = 'YXZ'; camera.rotation.y = aimYaw;
            camera.rotation.x = v.turret ? v.gunPitch : player.pitch * 0.35; camera.rotation.z = v.roll * 0.45;
            const tgtFov = isOptic ? 32 : 68;
            if (Math.abs(camera.fov - tgtFov) > 0.2) { camera.fov = tgtFov; camera.updateProjectionMatrix(); }
          }
        }
      }
    }
    void BRIDGES;
  }
}
