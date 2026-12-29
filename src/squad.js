import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SECTORS } from './world.js';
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

const PATROLS = [
  { sec: 1, pts: [[-228, -118], [-248, -114], [-244, -138]] }, { sec: 1, pts: [[-242, -136], [-222, -134], [-235, -120]] }, { sec: 1, pts: [[-214, -112], [-232, -126]] },
  { sec: 2, pts: [[245, -75], [262, -73], [255, -86]] }, { sec: 2, pts: [[266, -82], [247, -64]] },
  { sec: 2, pts: [[210, 5], [310, 5]] }, { sec: 2, pts: [[210, 85], [310, 85]] }, { sec: 2, pts: [[320, -75], [395, -75]] },
  { sec: 2, pts: [[231.2, -96.2, 7.96]] }, { sec: 2, pts: [[277.2, -51.2, 7.96]] },
  { sec: 3, pts: [[199, -310], [199, -326], [216, -324]] }, { sec: 3, pts: [[221, -304], [220, -322]] }, { sec: 3, pts: [[204, -300], [216, -302]] },
  { sec: 4, pts: [[-52, -342], [-38, -342]] }, { sec: 4, pts: [[-60, -348], [-60, -365]] }, { sec: 4, pts: [[-30, -348], [-30, -365]] }, { sec: 4, pts: [[-45, -368], [-45, -348]] },
  { sec: 5, pts: [[-320, -345], [-250, -345]] }, { sec: 5, pts: [[-276, -326], [-254, -326]] }
];

function isInOutpost04(x, z, pad = 0) {
  return x > -48 - pad && x < 48 + pad && z > -64 - pad && z < 24 + pad;
}

export class SquadManager {
  constructor(scene, world, audio, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.cb = callbacks;
    this.vehicles = null; this.blackhawk = null; this.shared = buildSharedAssets();
    this.units = []; this.order = 'FOLLOW'; this.attackSectorIdx = 1;
    this.moveTarget = { x: 0, z: -28 }; this.wave = 1; this.reinforceTimer = 0;

    this.secStates = SECTORS.map((s, i) => ({
      id: s.id, name: s.name, x: s.fx, z: s.fz, capR: s.capR,
      capture: i === 0 ? 1.0 : s.initCap, owner: i === 0 ? 1 : s.initOwner, contested: false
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
    const offsets = [{ name: '1-2', x: -3.2, z: -3.5, fx: -4.0, fz: -3.6 }, { name: '1-3', x: 3.2, z: -3.5, fx: 4.0, fz: -3.6 }, { name: '1-4', x: 0.2, z: -5.6, fx: 0.0, fz: -6.2 }];
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i], parts = createSoldierMesh(0, i, this.shared), y = getWalkHeight(o.x, o.z);
      parts.root.position.set(o.x, y, o.z); this.scene.add(parts.root);
      this.units.push({ team: 0, name: o.name, slot: i, inVehicle: null, ...parts, x: o.x, y, z: o.z, yaw: Math.PI, hp: 100, alive: true, downTimer: 0, reviveProg: 0, deathT: 0, deathDir: -1, deathRoll: 0, wpnDropped: false, wpnVy: 0, wpnVx: 0, wpnVz: 0, formX: o.fx, formZ: o.fz, goalX: o.x, goalZ: o.z, holdX: o.x, holdZ: o.z, target: null, sup: 0, crouch: 0, aiTimer: i * 0.08, fireCd: 0.5 + i * 0.2, burst: 0, flashTimer: 0, walkPhase: 0, lastCall: -10 });
    }
  }

  _spawnAllEnemies() {
    for (let i = 0; i < PATROLS.length; i++) {
      const p = PATROLS[i], pt = p.pts[0], sx = pt[0], sz = pt[1], sy = pt[2] !== undefined ? pt[2] : getWalkHeight(sx, sz);
      const parts = createSoldierMesh(1, i, this.shared); parts.root.position.set(sx, sy, sz); this.scene.add(parts.root);
      this.units.push({ team: 1, name: 'EDF-' + (i + 1), slot: i, sec: p.sec, inVehicle: null, patrol: p.pts, pIdx: 1 % p.pts.length, isRoof: pt[2] !== undefined, ...parts, x: sx, y: sy, z: sz, yaw: 0, hp: 100, alive: true, downTimer: 0, deathT: 0, deathDir: -1, deathRoll: 0, wpnDropped: false, wpnVy: 0, wpnVx: 0, wpnVz: 0, goalX: sx, goalZ: sz, holdX: sx, holdZ: sz, target: null, sup: 0, crouch: 0, aiTimer: (i * 0.06) % 0.25, fireCd: 0.9 + Math.random() * 1.1, burst: 0, flashTimer: 0, walkPhase: 0, pingTimer: 0 });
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
    if (targetSecIdx === 0) return;
    const s = SECTORS[targetSecIdx], dead = this.units.filter(u => u.team === 1 && !u.alive && !u.isRoof).slice(0, 5);
    for (let i = 0; i < dead.length; i++) {
      const u = dead[i], ang = (i / Math.max(1, dead.length)) * Math.PI * 2;
      const rx = s.fx + Math.cos(ang) * 65, rz = s.fz - Math.abs(Math.sin(ang)) * 55;
      if (isInOutpost04(rx, rz, 12)) continue;
      u.x = rx; u.z = rz; u.y = getWalkHeight(u.x, u.z);
      u.goalX = s.fx + (i - 2) * 3; u.goalZ = s.fz;
      u.hp = 100; u.alive = true; u.downTimer = 0; u.sup = 0; u.crouch = 0; u.sec = targetSecIdx;
      this._resetUnitPose(u); u.root.visible = true; u.root.position.set(u.x, u.y, u.z);
    }
  }

  setOrder(ord, tx, tz, px, pz) {
    this.order = ord;
    if (ord === 'MOVE' && tx !== undefined) { this.moveTarget.x = tx; this.moveTarget.z = tz; this.orderRing.position.set(tx, getWalkHeight(tx, tz) + 0.14, tz); this.orderRing.visible = true; this.ringTimer = 4.0; }
    else if (ord === 'HOLD') { for (const u of this.units) if (u.team === 0 && u.alive && !u.inVehicle) { u.holdX = u.x; u.holdZ = u.z; } }
    else if (ord === 'ATTACK') {
      let best = 1, bd = 9999;
      for (let i = 1; i < this.secStates.length; i++) { if (this.secStates[i].owner === 1) continue; const d = Math.hypot(this.secStates[i].x - (px || 0), this.secStates[i].z - (pz || 0)); if (d < bd) { bd = d; best = i; } }
      this.attackSectorIdx = best; this._playRadio(true); this.cb.onToast('SQUAD: ASSAULT SECTOR ' + this.secStates[best].id + ' ' + this.secStates[best].name); return;
    }
    this._playRadio(true);
    this.cb.onToast({ FOLLOW: 'SQUAD: FORM ON LEAD', HOLD: 'SQUAD: HOLDING POSITION', MOVE: 'SQUAD: MOVING TO MARK' }[ord] || 'ORDER SENT');
  }

  respawnPlayerSupport(px, pz) {
    if (this.units.filter(u => u.team === 0 && u.alive).length === 0) {
      for (const u of this.units) {
        if (u.team !== 0) continue;
        u.inVehicle = null; u.x = px + u.formX; u.z = pz + u.formZ; u.y = getWalkHeight(u.x, u.z);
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

  // Distance-delayed AI shot with rolling 2-tap desert/urban echo (Squad & Arma feel!)
  _playAiShot(dist) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || dist > 230) return;
    const vol = Math.max(0.018, 0.24 / (1 + dist * 0.04));
    const t = ctx.currentTime + Math.min(0.65, dist / 340);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.max(220, 820 - dist * 2.8); bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.16);

    // 2-tap rolling urban/valley echo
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

  // Soft realistic Doppler bullet pass-by whistle/zip (NO loud smack!)
  _playSnap(prox = 0.5) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime;
    const p = Math.max(0.15, Math.min(1, prox));
    const dur = 0.11 + p * 0.05;
    const peak = 0.026 + p * 0.042; // soft subtle whistle (~0.03–0.07)

    // Primary high-velocity Doppler whistle sweep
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

    // Subtle soft air whoosh beneath the whistle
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
    let nx = Math.max(-1920, Math.min(1920, x)), nz = Math.max(-1920, Math.min(1920, z));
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
    const pts = SECTORS[secIdx] ? SECTORS[secIdx].covers : SECTORS[1].covers;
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
    b.pos.set(ox, oy, oz); b.vel.set(vx, vy, vz); b.mesh.material = u.team === 0 ? b.fMat : b.eMat;
    b.mesh.position.copy(b.pos); b.mesh.lookAt(ox + vx, oy + vy, oz + vz); b.mesh.visible = true;
    u.flash.visible = true; u.flashTimer = 0.05; if (u.team === 1) u.pingTimer = 4.0;
    this._playAiShot(Math.hypot(u.x - px, u.z - pz));
  }

  checkPlayerBulletHit(x0, y0, z0, x1, y1, z1, px, pz) {
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
    const segLen2 = sx * sx + sy * sy + sz * sz;
    let best = null, bestT = 2.0;

    for (const u of this.units) {
      if (!u.alive || u.team === 0 || u.inVehicle) continue;
      const hMax = u.crouch > 0.4 ? 1.38 : 1.92;
      const midY = u.y + hMax * 0.5;
      const t = segLen2 > 1e-6 ? Math.max(0, Math.min(1, ((u.x - x0) * sx + (midY - y0) * sy + (u.z - z0) * sz) / segLen2)) : 0;
      if (t >= bestT) continue;
      const cx = x0 + sx * t, cy = y0 + sy * t, cz = z0 + sz * t;
      if (Math.hypot(cx - u.x, cz - u.z) < 0.56 && cy >= u.y - 0.12 && cy <= u.y + hMax) {
        bestT = t;
        best = { u, head: cy > u.y + (u.crouch > 0.4 ? 0.96 : 1.42), x: cx, y: cy, z: cz };
      }
    }
    if (!best) return null;
    const { u, head, x, y, z } = best;
    this._triggerDeath(u);
    return { hit: true, kill: true, head, dist: Math.round(Math.hypot(u.x - px, u.z - pz)), x, y, z };
  }

  _updateFlagVisual(idx) {
    const fl = this.world.sectorFlags[idx], st = this.secStates[idx]; if (!fl || !st) return;
    fl.mesh.position.y = fl.baseY + 2.2 + Math.abs(st.capture) * 5.0;
    if (st.capture > 0.18) fl.mesh.material.color.setHex(0x3b5873);
    else if (st.capture < -0.18) fl.mesh.material.color.setHex(0x7d3830);
    else fl.mesh.material.color.setHex(0x9a947c);
  }

  getHudSummary(px, pz) {
    let squadDots = ''; for (const u of this.units) if (u.team === 0) squadDots += u.alive ? (u.inVehicle ? '◆ ' : '● ') : '○ ';
    const enemies = this.units.filter(u => u.team === 1 && u.alive).length, held = this.secStates.filter(s => s.owner === 1).length;
    let focus = this.secStates[0], bestD = 9999;
    for (const st of this.secStates) { const d = Math.hypot(px - st.x, pz - st.z); if (d < bestD) { bestD = d; focus = st; } }
    return { squadDots: squadDots.trim(), enemies, held, totalSec: this.secStates.length, focusId: focus.id, focusName: focus.name, focusDist: Math.round(bestD), capture: focus.capture, owner: focus.owner, contested: focus.contested };
  }

  getMapState() {
    return {
      sectors: this.secStates,
      friends: this.units.filter(u => u.team === 0).map(u => ({ x: u.x, z: u.z, alive: u.alive })),
      contacts: this.units.filter(u => u.team === 1 && u.alive && u.pingTimer > 0).map(u => ({ x: u.x, z: u.z }))
    };
  }

  update(dt, simTime, player, combatActive, playerInVeh) {
    if (this.ringTimer > 0) { this.ringTimer -= dt; if (this.ringTimer <= 0) this.orderRing.visible = false; else this.orderRing.material.opacity = Math.min(0.75, this.ringTimer * 0.4); }
    const playerSafeInBase = isInOutpost04(player.x, player.z);

    for (const u of this.units) {
      if (u.flashTimer > 0) { u.flashTimer -= dt; if (u.flashTimer <= 0) u.flash.visible = false; }
      if (u.pingTimer > 0) u.pingTimer -= dt;
      if (u.inVehicle) { u.ao.visible = false; u.legL.rotation.x = -1.25; u.legR.rotation.x = -1.25; continue; }

      if (!u.alive) {
        u.ao.visible = false; if (u.tag) u.tag.visible = false;
        u.deathT = Math.min(1, u.deathT + dt * 2.1);
        const fall = u.deathT * u.deathT;
        u.body.rotation.x = fall * (u.deathDir * 1.54);
        u.body.rotation.z = fall * u.deathRoll;
        u.body.position.y = fall * 0.14;
        u.legL.rotation.x = fall * 0.18; u.legR.rotation.x = fall * -0.14;

        if (u.weapon && u.wpnDropped && (u.weapon.position.y > 0.065 || u.wpnVy > 0.1)) {
          u.wpnVy -= 9.81 * dt;
          u.weapon.position.x += u.wpnVx * dt; u.weapon.position.z += u.wpnVz * dt; u.weapon.position.y += u.wpnVy * dt;
          u.weapon.rotation.z += 4.5 * dt;
          if (u.weapon.position.y <= 0.06) {
            u.weapon.position.y = 0.06;
            u.wpnVy = Math.abs(u.wpnVy) > 0.8 ? -u.wpnVy * 0.25 : 0;
            u.wpnVx *= 0.35; u.wpnVz *= 0.35;
            u.weapon.rotation.x = 0; u.weapon.rotation.z = Math.PI / 2;
          }
        }

        if (u.team === 1) { u.downTimer -= dt; if (u.downTimer <= 0) u.root.visible = false; }
        else if (combatActive && !playerInVeh && Math.hypot(player.x - u.x, player.z - u.z) < 3.2) {
          u.reviveProg += dt;
          if (u.reviveProg > 2.2) { u.alive = true; u.hp = 75; u.reviveProg = 0; u.sup = 0; this._resetUnitPose(u); this._playRadio(true); this.cb.onToast(u.name + ' BACK IN FIGHT'); }
        }
        continue;
      }

      u.ao.visible = true; if (u.tag) u.tag.visible = true; u.sup = Math.max(0, u.sup - dt * 0.28); if (u.fireCd > 0) u.fireCd -= dt;
      const distToPlayer = Math.hypot(u.x - player.x, u.z - player.z); u.root.visible = distToPlayer < 260;
      if (!combatActive) { u.root.position.set(u.x, u.y, u.z); u.root.rotation.y = u.yaw; continue; }
      if (u.team === 1 && distToPlayer > 215 && u.patrol && !u.isRoof) {
        const pt = u.patrol[u.pIdx], gx = pt[0] - u.x, gz = pt[1] - u.z, gd = Math.hypot(gx, gz);
        if (gd < 2.2) u.pIdx = (u.pIdx + 1) % u.patrol.length; else { u.x += (gx / gd) * 1.9 * dt; u.z += (gz / gd) * 1.9 * dt; u.y = getWalkHeight(u.x, u.z); }
        continue;
      }

      u.aiTimer -= dt;
      if (u.aiTimer <= 0) {
        u.aiTimer = 0.26 + Math.random() * 0.08;
        let bestTgt = null, bestD = u.isRoof ? 115 : 88;
        const myEye = u.y + 1.45, unitInSafeBase = isInOutpost04(u.x, u.z);
        if (u.team === 1 && player.alive && !playerSafeInBase && distToPlayer < bestD && this._hasLOS(u.x, myEye, u.z, player.x, player.y + (playerInVeh ? 1.5 : player.curEye), player.z)) {
          bestD = distToPlayer; bestTgt = { isPlayer: true, x: player.x, y: player.y + (playerInVeh ? 1.2 : player.curEye * 0.78), z: player.z };
        }
        if (!(u.team === 0 && unitInSafeBase)) {
          for (const o of this.units) {
            if (!o.alive || o.team === u.team || o.inVehicle) continue;
            if (o.team === 0 && isInOutpost04(o.x, o.z)) continue;
            const d = Math.hypot(o.x - u.x, o.z - u.z);
            if (d < bestD && this._hasLOS(u.x, myEye, u.z, o.x, o.y + 1.35, o.z)) { bestD = d; bestTgt = { isPlayer: false, x: o.x, y: o.y + 1.05, z: o.z }; }
          }
        }
        u.target = bestTgt;
        if (u.team === 0) {
          if (this.order === 'FOLLOW') { const s = Math.sin(player.yaw), c = Math.cos(player.yaw); u.goalX = player.x + c * u.formX + s * (-u.formZ); u.goalZ = player.z - s * u.formX + c * (-u.formZ); }
          else if (this.order === 'HOLD') { u.goalX = u.holdX; u.goalZ = u.holdZ; }
          else if (this.order === 'MOVE') { u.goalX = this.moveTarget.x + (u.slot - 1) * 2.8; u.goalZ = this.moveTarget.z + (u.slot === 2 ? -2.2 : 0.8); }
          else if (this.order === 'ATTACK') { const st = SECTORS[this.attackSectorIdx], cov = this._nearestCover(st.fx + (u.slot - 1) * 5, st.fz + 2, 16, this.attackSectorIdx); u.goalX = cov ? cov[0] : st.fx + (u.slot - 1) * 3.5; u.goalZ = cov ? cov[1] : st.fz; }
          if (bestTgt && simTime - u.lastCall > 18) { u.lastCall = simTime; this.cb.onToast(u.name + ': CONTACT!'); }
        } else if (!u.isRoof) {
          const home = SECTORS[u.sec || 1];
          if (isInOutpost04(u.x, u.z, 8) || isInOutpost04(u.goalX, u.goalZ, 8)) { u.goalX = home.fx; u.goalZ = home.fz; u.target = null; }
          else if (u.sup > 0.45) { const cov = this._nearestCover(u.x, u.z, 12, u.sec || 1); if (cov && !isInOutpost04(cov[0], cov[1], 8)) { u.goalX = cov[0]; u.goalZ = cov[1]; } }
          else if (u.patrol && !u.target) { const pt = u.patrol[u.pIdx]; if (Math.hypot(pt[0] - u.x, pt[1] - u.z) < 2.2) u.pIdx = (u.pIdx + 1) % u.patrol.length; u.goalX = pt[0]; u.goalZ = pt[1]; }
        }
      }

      const gx = u.goalX - u.x, gz = u.goalZ - u.z, gDist = Math.hypot(gx, gz);
      const wantCrouch = (u.sup > 0.35) || (u.team === 0 && !playerInVeh && player.stance > 0 && this.order === 'FOLLOW' && gDist < 2.2) || (u.target && gDist < 1.2);
      u.crouch += ((wantCrouch ? 1 : 0) - u.crouch) * Math.min(1, dt * 7);
      let moveSpd = 0;
      if (!u.isRoof && gDist > 1.1) {
        moveSpd = gDist > 14 ? 4.4 : (u.crouch > 0.4 ? 1.8 : 2.8);
        const [nx, nz] = this._resolveUnitCol(u.x + (gx / gDist) * moveSpd * dt, u.z + (gz / gDist) * moveSpd * dt, u.y);
        if (u.team === 1 && isInOutpost04(nx, nz, 4)) { const home = SECTORS[u.sec || 1]; u.goalX = home.fx; u.goalZ = home.fz; }
        else { u.x = nx; u.z = nz; }
        u.y = this.world.getFloorHeight ? Math.max(getWalkHeight(u.x, u.z), this.world.getFloorHeight(u.x, u.z, u.y)) : getWalkHeight(u.x, u.z);
        u.walkPhase += dt * (moveSpd * 3.1);
      }
      let wantYaw = u.target ? Math.atan2(u.target.x - u.x, u.target.z - u.z) : (gDist > 1.1 ? Math.atan2(gx, gz) : u.yaw);
      let diff = wantYaw - u.yaw; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      u.yaw += diff * Math.min(1, dt * 8);
      if (u.target && Math.abs(diff) < 0.38 && u.fireCd <= 0) {
        this._fireAiBullet(u, u.target.x, u.target.y, u.target.z, player.x, player.z);
        u.burst++; if (u.burst >= 2 + (u.slot % 2)) { u.burst = 0; u.fireCd = (u.team === 0 ? 1.05 : 1.35) + Math.random() * 1.1 + u.sup * 0.6; } else u.fireCd = 0.16 + Math.random() * 0.08;
      }
      u.root.position.set(u.x, u.y, u.z); u.root.rotation.y = u.yaw; u.body.position.y = -u.crouch * 0.30;
      const swing = moveSpd > 0.2 ? Math.sin(u.walkPhase) * 0.48 : 0; u.legL.rotation.x = swing; u.legR.rotation.x = -swing;
    }

    for (const b of this.bullets) {
      if (!b.active) continue; b.life -= dt; if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
      const px0 = b.pos.x, py0 = b.pos.y, pz0 = b.pos.z;
      b.vel.y -= 9.81 * dt; b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
      if (this.world.hitWindow) this.world.hitWindow(px0, py0, pz0, b.pos.x, b.pos.y, b.pos.z);
      let hit = false, hitT = 1.0;
      if (this.vehicles && this.vehicles.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, 14, b.team === 1)) hit = true;
      if (!hit && this.blackhawk && this.blackhawk.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, 14, b.team === 1)) hit = true;
      if (!hit && b.team === 1 && player.alive && !playerInVeh && !playerSafeInBase) {
        const sx = b.pos.x - px0, sy = b.pos.y - py0, sz = b.pos.z - pz0, segLen2 = sx * sx + sy * sy + sz * sz || 1, headY = player.y + player.curEye;
        const t = Math.max(0, Math.min(1, ((player.x - px0) * sx + (headY - py0) * sy + (player.z - pz0) * sz) / segLen2));
        const cx = px0 + sx * t, cy = py0 + sy * t, cz = pz0 + sz * t, dFlat = Math.hypot(cx - player.x, cz - player.z), dHead = Math.hypot(cx - player.x, cy - headY, cz - player.z);
        if (dFlat < 0.46 && cy >= player.y && cy <= headY + 0.22) { this.cb.onPlayerHit(19); hit = true; }
        else if (!b.suppressed && dHead < 5.0) {
          b.suppressed = true;
          const prox = 1 - dHead / 5.0;
          this._playSnap(prox);
          this.cb.onPlayerSuppress(0.14 + prox * 0.24);
        }
      }
      if (!hit) {
        for (const u of this.units) {
          if (!u.alive || u.team === b.team || u.inVehicle) continue;
          if (Math.hypot(b.pos.x - u.x, b.pos.z - u.z) < 0.52 && b.pos.y >= u.y && b.pos.y <= u.y + 1.85) {
            u.hp -= u.team === 0 ? 15 : 22; u.sup = 0.85;
            if (u.hp <= 0) { this._triggerDeath(u); if (u.team === 0) { this._playRadio(false); this.cb.onToast(u.name + ' DOWN! MOVE CLOSE TO REVIVE'); } }
            hit = true; break;
          }
        }
      }
      if (!hit) {
        const cols = this.world.queryColliders ? this.world.queryColliders(px0, pz0, b.pos.x, b.pos.z) : this.world.colliders;
        for (let i = 0; i < cols.length; i++) { const c = cols[i], res = intersectRayAABB(px0, py0, pz0, b.pos.x, b.pos.y, b.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ); if (res && res.t < hitT) { hitT = res.t; hit = true; } }
      }
      if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) hit = true;
      if (hit) {
        if (b.team === 1 && !b.suppressed && player.alive && !playerInVeh && !playerSafeInBase && Math.hypot(b.pos.x - player.x, b.pos.z - player.z) < 4.5) {
          this._playSnap(0.28);
          this.cb.onPlayerSuppress(0.12);
        }
        b.active = false; b.mesh.visible = false;
      }
    }

    if (combatActive) {
      for (let i = 0; i < this.secStates.length; i++) {
        if (i === 0) continue;
        const st = this.secStates[i]; let blue = 0, red = 0;
        if (player.alive && Math.hypot(player.x - st.x, player.z - st.z) < st.capR) blue++;
        for (const u of this.units) { if (!u.alive) continue; if (Math.hypot(u.x - st.x, u.z - st.z) < st.capR) { if (u.team === 0) blue++; else red++; } }
        st.contested = blue > 0 && red > 0;
        if (!st.contested && blue !== red) {
          const prev = st.owner; st.capture = Math.max(-1, Math.min(1, st.capture + (blue - red) * 0.055 * dt));
          if (st.capture >= 0.99) { st.owner = 1; if (prev !== 1) { this._playRadio(true); this.cb.onToast('SECTOR ' + st.id + ' ' + st.name + ' CAPTURED!'); } }
          else if (st.capture <= -0.99) st.owner = -1; else if (Math.abs(st.capture) < 0.15) st.owner = 0;
          this._updateFlagVisual(i);
        }
      }
      this.reinforceTimer += dt;
      if (this.reinforceTimer > 38) {
        this.reinforceTimer = 0;
        const ownedIdx = this.secStates.findIndex((s, i) => i > 0 && s.owner === 1);
        if (ownedIdx >= 0) { this._respawnReinforcements(ownedIdx); this.wave++; }
      }
    }
  }
}
