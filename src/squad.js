import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SECTORS, CITY_GARRISONS, isInSuperbase, SUPERBASE } from './world.js';
import { buildSharedAssets, createSoldierMesh } from './soldierMesh.js';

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

export class SquadManager {
  constructor(scene, world, audio, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.cb = callbacks;
    this.vehicles = null; this.blackhawk = null; this.shared = buildSharedAssets();
    this.units = []; this.order = 'FOLLOW'; this.attackSectorIdx = 0;
    this.moveTarget = { x: SUPERBASE.spawnX, z: SUPERBASE.spawnZ }; this.wave = 1; this.reinforceTimer = 0;

    this.secStates = SECTORS.map((s) => ({
      id: s.id, name: s.name, x: s.fx, z: s.fz, capR: s.capR,
      capture: s.initCap, owner: s.initOwner, contested: false
    }));

    this.orderRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 16), new THREE.MeshBasicMaterial({ color: 0x9ec4e0, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
    this.orderRing.rotation.x = -Math.PI / 2; this.orderRing.visible = false; this.ringTimer = 0; scene.add(this.orderRing);
    this.bullets = [];
    const bGeo = new THREE.BoxGeometry(0.028, 0.028, 0.85), fMat = new THREE.MeshBasicMaterial({ color: 0xd9ecff }), eMat = new THREE.MeshBasicMaterial({ color: 0xffc68a });
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(bGeo, eMat); m.visible = false; scene.add(m); this.bullets.push({ active: false, team: 1, suppressed: false, mesh: m, fMat, eMat, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 }); }
    this._spawnFireteam(); this._spawnAllEnemies();
    for (let i = 0; i < this.secStates.length; i++) this._updateFlagVisual(i);
  }

  _spawnFireteam() {
    const offsets = [
      { name: '1-2', sx: -3.2, sz: -3.2, fx: -4.0, fz: -3.6 },
      { name: '1-3', sx: -3.2, sz: 3.2, fx: 4.0, fz: -3.6 },
      { name: '1-4', sx: -5.4, sz: 0.0, fx: 0.0, fz: -6.2 }
    ];
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i];
      const ux = SUPERBASE.spawnX + o.sx, uz = SUPERBASE.spawnZ + o.sz;
      const parts = createSoldierMesh(0, i, this.shared), y = getWalkHeight(ux, uz);
      parts.root.position.set(ux, y, uz); this.scene.add(parts.root);
      this.units.push({
        team: 0, name: o.name, slot: i, inVehicle: null, ...parts,
        x: ux, y, z: uz, yaw: -Math.PI / 2, hp: 100, alive: true, downTimer: 0, reviveProg: 0,
        deathT: 0, deathDir: -1, deathRoll: 0, wpnDropped: false, wpnVy: 0, wpnVx: 0, wpnVz: 0,
        formX: o.fx, formZ: o.fz, goalX: ux, goalZ: uz, holdX: ux, holdZ: uz,
        target: null, sup: 0, crouch: 0, aiTimer: i * 0.08, fireCd: 0.5 + i * 0.2, burst: 0, flashTimer: 0, walkPhase: 0, lastCall: -10
      });
    }
  }

  _spawnAllEnemies() {
    for (let i = 0; i < CITY_GARRISONS.length; i++) {
      const p = CITY_GARRISONS[i], pt = p.pts[0], sx = pt[0], sz = pt[1];
      if (isInSuperbase(sx, sz, 24)) continue;
      const stayInside = pt[3] === true || pt[2] !== undefined;
      const sy = pt[2] !== undefined ? pt[2] : getWalkHeight(sx, sz);
      const isElevated = pt[2] !== undefined && sy > 5.0;
      const parts = createSoldierMesh(1, i, this.shared); parts.root.position.set(sx, sy, sz); this.scene.add(parts.root);
      this.units.push({
        team: 1, name: 'EDF-' + (i + 1), slot: i, sec: p.sec, inVehicle: null,
        patrol: p.pts, pIdx: 1 % p.pts.length, isRoof: stayInside, isElevated,
        ...parts, x: sx, y: sy, z: sz, yaw: (i * 1.3) % (Math.PI * 2), hp: 100, alive: true, downTimer: 0,
        deathT: 0, deathDir: -1, deathRoll: 0, wpnDropped: false, wpnVy: 0, wpnVx: 0, wpnVz: 0,
        goalX: sx, goalZ: sz, holdX: sx, holdZ: sz, target: null, sup: 0, crouch: 0,
        aiTimer: (i * 0.06) % 0.25, fireCd: 0.9 + Math.random() * 1.1, burst: 0, flashTimer: 0, walkPhase: 0, pingTimer: 0
      });
    }
  }

  _triggerDeath(u) {
    u.alive = false; u.hp = 0; u.downTimer = 24; u.deathT = 0;
    u.deathDir = Math.random() < 0.55 ? -1 : 1;
    u.deathRoll = (Math.random() - 0.5) * 0.35;
    u.target = null; u.flash.visible = false;
    if (u.weapon && !u.wpnDropped) {
      u.wpnDropped = true; u.body.remove(u.weapon); u.root.add(u.weapon);
      const side = Math.random() < 0.5 ? -1 : 1;
      u.weapon.position.set(side * 0.26, 0.96, 0.25);
      u.weapon.rotation.set(0.2, (Math.random() - 0.5) * 1.6, side * 0.5);
      u.wpnVx = side * (0.9 + Math.random() * 0.6); u.wpnVy = 1.6 + Math.random() * 0.9; u.wpnVz = 0.5 + (Math.random() - 0.5) * 0.8;
    }
  }

  _resetUnitPose(u) {
    u.deathT = 0; u.wpnDropped = false;
    u.body.rotation.set(0, 0, 0); u.body.position.set(0, 0, 0);
    u.legL.rotation.set(0, 0, 0); u.legR.rotation.set(0, 0, 0);
    if (u.weapon) {
      if (u.weapon.parent !== u.body) { u.root.remove(u.weapon); u.body.add(u.weapon); }
      u.weapon.position.set(-0.20, 1.34, 0.35); u.weapon.rotation.set(0, 0, 0);
    }
    u.ao.visible = true; if (u.tag) u.tag.visible = true;
  }

  _respawnReinforcements(targetSecIdx) {
    const s = SECTORS[targetSecIdx];
    if (!s) return;
    const dead = this.units.filter(u => u.team === 1 && !u.alive && !u.isRoof).slice(0, 4);
    for (let i = 0; i < dead.length; i++) {
      const u = dead[i], ang = (i / Math.max(1, dead.length)) * Math.PI * 2;
      const rx = s.fx + Math.cos(ang) * 95, rz = s.fz - Math.abs(Math.sin(ang)) * 85;
      if (isInSuperbase(rx, rz, 28)) continue;
      u.x = rx; u.z = rz; u.y = getWalkHeight(u.x, u.z);
      u.goalX = s.fx + (i - 2) * 4; u.goalZ = s.fz;
      u.hp = 100; u.alive = true; u.downTimer = 0; u.sup = 0; u.crouch = 0; u.sec = targetSecIdx;
      this._resetUnitPose(u); u.root.visible = true; u.root.position.set(u.x, u.y, u.z);
    }
  }

  resetAll() {
    for (const u of this.units) {
      u.inVehicle = null; u.hp = 100; u.alive = true; u.downTimer = 0; u.reviveProg = 0; u.sup = 0; u.crouch = 0; u.target = null;
      if (u.team === 0) {
        u.x = SUPERBASE.spawnX - 3.0; u.z = SUPERBASE.spawnZ + (u.slot - 1) * 2.5;
        u.y = getWalkHeight(u.x, u.z); u.yaw = -Math.PI / 2;
      } else {
        const pt = u.patrol[0]; u.x = pt[0]; u.z = pt[1];
        u.y = pt[2] !== undefined ? pt[2] : getWalkHeight(u.x, u.z);
        u.pIdx = 1 % u.patrol.length;
      }
      u.goalX = u.x; u.goalZ = u.z;
      this._resetUnitPose(u); u.root.visible = true; u.root.position.set(u.x, u.y, u.z);
    }
    for (let i = 0; i < this.secStates.length; i++) {
      this.secStates[i].capture = SECTORS[i].initCap;
      this.secStates[i].owner = SECTORS[i].initOwner;
      this.secStates[i].contested = false;
      SECTORS[i].captured = false;
      this._updateFlagVisual(i);
    }
    this.order = 'FOLLOW';
  }

  setOrder(ord, tx, tz, px, pz) {
    this.order = ord;
    if (ord === 'MOVE' && tx !== undefined) { this.moveTarget.x = tx; this.moveTarget.z = tz; this.orderRing.position.set(tx, getWalkHeight(tx, tz) + 0.14, tz); this.orderRing.visible = true; this.ringTimer = 4.0; }
    else if (ord === 'HOLD') { for (const u of this.units) if (u.team === 0 && u.alive && !u.inVehicle) { u.holdX = u.x; u.holdZ = u.z; } }
    else if (ord === 'ATTACK') {
      let best = 0, bd = 99999;
      for (let i = 0; i < this.secStates.length; i++) {
        if (this.secStates[i].owner === 1) continue;
        const d = Math.hypot(this.secStates[i].x - (px || 0), this.secStates[i].z - (pz || 0));
        if (d < bd) { bd = d; best = i; }
      }
      this.attackSectorIdx = best; this._playRadio(true);
      this.cb.onToast('SQUAD: ASSAULT SECTOR ' + this.secStates[best].id + ' ' + this.secStates[best].name);
      return;
    }
    this._playRadio(true);
    this.cb.onToast({ FOLLOW: 'SQUAD: FORM ON LEAD', HOLD: 'SQUAD: HOLDING POSITION', MOVE: 'SQUAD: MOVING TO MARK' }[ord] || 'ORDER SENT');
  }

  respawnPlayerSupport(px, pz) {
    for (const u of this.units) {
      if (u.team !== 0) continue;
      if (!u.alive || (!u.inVehicle && Math.hypot(u.x - px, u.z - pz) > 90)) {
        u.inVehicle = null;
        u.x = px - 3.0; u.z = pz + (u.slot - 1) * 2.5;
        u.y = getWalkHeight(u.x, u.z);
        u.hp = 100; u.alive = true; u.downTimer = 0; u.reviveProg = 0;
        this._resetUnitPose(u); u.root.visible = true; u.root.position.set(u.x, u.y, u.z);
      }
    }
    this.order = 'FOLLOW';
  }

  _playRadio(high) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(high ? 920 : 620, t); o.frequency.setValueAtTime(high ? 1180 : 520, t + 0.055);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.15);
  }

  _playAiShot(dist) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || dist > 230) return;
    const vol = Math.max(0.018, 0.24 / (1 + dist * 0.04));
    const t = ctx.currentTime + Math.min(0.65, dist / 340);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.max(220, 820 - dist * 2.8); bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.16);

    const echo1 = ctx.createBufferSource(); echo1.buffer = buf;
    const e1f = ctx.createBiquadFilter(); e1f.type = 'bandpass'; e1f.frequency.value = Math.max(180, 420 - dist * 1.1); e1f.Q.value = 0.85;
    const e1g = ctx.createGain(), t1 = t + 0.16 + Math.random() * 0.05;
    e1g.gain.setValueAtTime(0.0001, t1); e1g.gain.linearRampToValueAtTime(vol * 0.34, t1 + 0.04); e1g.gain.exponentialRampToValueAtTime(0.0004, t1 + 0.48);
    echo1.connect(e1f); e1f.connect(e1g); e1g.connect(ctx.destination); echo1.start(t1, Math.random() * 0.4, 0.52);

    const echo2 = ctx.createBufferSource(); echo2.buffer = buf;
    const e2f = ctx.createBiquadFilter(); e2f.type = 'lowpass'; e2f.frequency.value = 210;
    const e2g = this.audio.ctx.createGain(), t2 = t + 0.44 + Math.random() * 0.09;
    e2g.gain.setValueAtTime(0.0001, t2); e2g.gain.linearRampToValueAtTime(vol * 0.18, t2 + 0.07); e2g.gain.exponentialRampToValueAtTime(0.0004, t2 + 0.88);
    echo2.connect(e2f); e2f.connect(e2g); e2g.connect(ctx.destination); echo2.start(t2, Math.random() * 0.4, 0.92);
  }

  _playSnap(prox = 0.5) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime;
    const p = Math.max(0.15, Math.min(1, prox));
    const dur = 0.11 + p * 0.05;
    const peak = 0.026 + p * 0.042;

    const ws = ctx.createBufferSource(); ws.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5.5;
    const fStart = 2350 + Math.random() * 750;
    bp.frequency.setValueAtTime(fStart, t);
    bp.frequency.exponentialRampToValueAtTime(680 + Math.random() * 240, t + dur);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, t);
    wg.gain.linearRampToValueAtTime(peak, t + dur * 0.28);
    wg.gain.exponentialRampToValueAtTime(0.0003, t + dur);
    ws.connect(bp); bp.connect(wg); wg.connect(ctx.destination);
    ws.start(t, Math.random() * 0.3, dur + 0.02);

    const air = ctx.createBufferSource(); air.buffer = buf;
    const af = ctx.createBiquadFilter(); af.type = 'bandpass'; af.Q.value = 1.4;
    af.frequency.setValueAtTime(980, t); af.frequency.exponentialRampToValueAtTime(340, t + dur);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.0001, t);
    ag.gain.linearRampToValueAtTime(peak * 0.38, t + dur * 0.25);
    ag.gain.exponentialRampToValueAtTime(0.0003, t + dur);
    air.connect(af); af.connect(ag); ag.connect(ctx.destination);
    air.start(t, Math.random() * 0.3, dur + 0.02);
  }

  _hasLOS(x1, y1, z1, x2, y2, z2) {
    if (Math.hypot(x2 - x1, z2 - z1) < 1.5) return true;
    const cols = this.world.queryColliders ? this.world.queryColliders(x1, z1, x2, z2) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) { const c = cols[i]; if (intersectRayAABB(x1, y1, z1, x2, y2, z2, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ)) return false; }
    return true;
  }

  _resolveUnitCol(x, z, footY) {
    let nx = Math.max(-2920, Math.min(2920, x)), nz = Math.max(-2920, Math.min(2920, z));
    const rad = 0.45, cols = this.world.queryColliders ? this.world.queryColliders(nx, nz, 1.5) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i]; if (footY > c.maxY - 0.1 || footY + 1.4 < c.minY) continue;
      if (nx + rad < c.minX || nx - rad > c.maxX || nz + rad < c.minZ || nz - rad > c.maxZ) continue;
      const cx = Math.max(c.minX, Math.min(nx, c.maxX)), cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
      const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) { const d = Math.sqrt(d2); if (d > 0.001) { nx += (dx / d) * (rad - d); nz += (dz / d) * (rad - d); } else nz = c.maxZ + rad; }
    }
    return [nx, nz];
  }

  _nearestCover(x, z, maxR, secIdx) {
    const pts = SECTORS[secIdx] ? SECTORS[secIdx].covers : SECTORS[0].covers;
    let best = null, bd = maxR;
    for (const [cx, cz] of pts) { const d = Math.hypot(cx - x, cz - z); if (d < bd) { bd = d; best = [cx, cz]; } }
    return best;
  }

  _fireAiBullet(u, tx, ty, tz, px, pz) {
    const b = this.bullets.find(o => !o.active); if (!b) return;
    const ox = u.x, oy = u.y + (u.crouch > 0.4 ? 0.92 : 1.32), oz = u.z;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz, d = Math.hypot(dx, dy, dz) || 1;
    const spread = (u.team === 0 ? 0.042 : 0.068) + u.sup * 0.055;
    const vx = (dx / d + (Math.random() - 0.5) * spread) * 210, vy = (dy / d + (Math.random() - 0.5) * spread) * 210, vz = (dz / d + (Math.random() - 0.5) * spread) * 210;
    b.active = true; b.team = u.team; b.suppressed = false; b.life = 1.1;
    b.pos.set(ox, oy, oz); b.
