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

const SQ_CALLSIGNS = [
  { code: 'A-1', name: 'ALPHA',   color: '#6ec2ff' },
  { code: 'B-2', name: 'BRAVO',   color: '#8de07a' },
  { code: 'C-3', name: 'CHARLIE', color: '#f2cb66' },
  { code: 'D-4', name: 'DELTA',   color: '#f2936b' },
  { code: 'E-5', name: 'ECHO',    color: '#c99eff' },
  { code: 'F-6', name: 'FOXTROT', color: '#6ef0dc' }
];
const FIRST_NAMES = ['SGT CARTER', 'CPL MILLER', 'PVT REYES', 'CPL DAVIS', 'SPC BROOKS', 'PVT HARPER', 'SGT NGUYEN', 'CPL TORRES', 'PVT KHAN', 'SPC FOSTER', 'PVT RAMOS', 'CPL HAYES'];

const ROLE_STATS = {
  rifleman: { tag: 'RFL', hp: 100, range: 105, dmg: 48, burst: 3, spread: 0.026 },
  gunner:   { tag: 'LMG', hp: 115, range: 115, dmg: 42, burst: 5, spread: 0.032 },
  at:       { tag: 'AT',  hp: 105, range: 125, dmg: 85, burst: 1, spread: 0.022 },
  sniper:   { tag: 'SNP', hp: 95,  range: 155, dmg: 100, burst: 1, spread: 0.010 },
  medic:    { tag: 'MED', hp: 100, range: 90,  dmg: 40, burst: 2, spread: 0.028 },
  rpg:      { tag: 'RPG', hp: 95,  range: 165, dmg: 46, burst: 1, spread: 0.035 }
};

export class SquadManager {
  constructor(scene, world, audio, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.cb = callbacks;
    this.vehicles = null; this.blackhawk = null; this.jets = null; this.economy = null; this.onFeed = null;
    this.shared = buildSharedAssets();
    this._recruitTagMat = new THREE.MeshBasicMaterial({ color: 0x76e888, transparent: true, opacity: 0.85 });
    this._resTagMat = new THREE.MeshBasicMaterial({ color: 0xf0be48, transparent: true, opacity: 0.9 });
    this._rpgTubeMat = new THREE.MeshLambertMaterial({ color: 0x454e38 });
    this._rpgConeMat = new THREE.MeshLambertMaterial({ color: 0x363b2d });

    this._uidSeq = 1;
    this.units = [];
    this._unitById = new Map();
    this._squadById = new Map();
    this._friendlyAlive = [];
    this._downedFriendly = [];
    this._enemyAlive = [];
    this._edfAlive = [];
    this._resAlive = [];
    this._nearEdf = [];
    this._nearRes = [];
    this._nearFriendly = [];
    this._activeBulletCount = 0;
    this._activeRocketCount = 0;

    this.dragTarget = null;
    this.squads = [];
    this.rallyPoint = { x: SUPERBASE.cx + 100, z: SUPERBASE.cz + 15 };
    this.credits = 160;
    this.reinforceCost = 2500;
    this.reinforceCd = 0;
    this.reinforceCdMax = 20;

    this.order = 'FOLLOW';
    this.attackSectorIdx = 0;
    this.moveTarget = { x: SUPERBASE.spawnX, z: SUPERBASE.spawnZ };
    this.wave = 1; this.reinforceTimer = 0;
    this.playerX = SUPERBASE.spawnX; this.playerZ = SUPERBASE.spawnZ;

    this._lastAiShotSfx = 0;
    this._statsTimer = 0;
    this._cachedEnemies = 0;
    this._cachedHeld = 0;
    this._cachedActiveSquads = 1;
    this._cachedTotalFriendly = 3;
    this._cachedContacts = [];
    this._cachedFriendsMap = [];

    this.secStates = SECTORS.map((s) => ({
      id: s.id, name: s.name, x: s.fx, z: s.fz, capR: s.capR, isMajor: !!s.isMajor,
      capture: s.initCap, owner: s.initOwner, contested: false
    }));

    this.orderRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 16),
      new THREE.MeshBasicMaterial({ color: 0x9ec4e0, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    this.orderRing.rotation.x = -Math.PI / 2; this.orderRing.visible = false; this.ringTimer = 0; scene.add(this.orderRing);

    this.bullets = [];
    const bGeo = new THREE.BoxGeometry(0.028, 0.028, 0.85);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xd9ecff });
    const eMat = new THREE.MeshBasicMaterial({ color: 0xffc68a });
    const rMat = new THREE.MeshBasicMaterial({ color: 0xffe468 });
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(bGeo, eMat); m.visible = false; scene.add(m);
      this.bullets.push({ active: false, team: 1, dmg: 48, suppressed: false, mesh: m, fMat, eMat, rMat, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 });
    }

    // Enemy RPG-7 Rocket Pool (anti-armor threat!)
    this.rockets = [];
    const rktGeo = new THREE.ConeGeometry(0.095, 0.72, 7); rktGeo.rotateX(Math.PI / 2);
    const rktMat = new THREE.MeshBasicMaterial({ color: 0xffaa38 });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(rktGeo, rktMat); m.visible = false; scene.add(m);
      this.rockets.push({ active: false, team: 1, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, smokeCd: 0 });
    }
    this._tmpLook = new THREE.Vector3();

    this._spawnInitialSquad();
    this._spawnBasePersonnel();
    this._spawnAllEnemies();
    this._spawnResistanceFaction();
    for (let i = 0; i < this.secStates.length; i++) this._updateFlagVisual(i);
    this._recomputeStats();
  }

  getUnitById(uid) { return this._unitById.get(uid) || null; }
  _nextName(idx) { return FIRST_NAMES[idx % FIRST_NAMES.length]; }

  _attachRpgVisual(u) {
    if (!u || !u.body) return;
    if (u.weapon) u.weapon.visible = false;
    const rpg = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.08, 7), this._rpgTubeMat);
    tube.rotation.x = Math.PI / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.28, 7), this._rpgConeMat);
    cone.rotation.x = Math.PI / 2; cone.position.z = 0.62;
    rpg.add(tube, cone);
    rpg.position.set(0.22, 1.46, 0.08);
    u.body.add(rpg);
    u.rpgMesh = rpg;
  }

  findNearestRoadPoint(x, z, aimX = x, aimZ = z) {
    const roads = this.world && this.world.roads;
    if (!roads || roads.length === 0) return { x, z, ux: 0, uz: -1, dist: 0 };
    let bestScore = Infinity, bestX = x, bestZ = z, bestUx = 0, bestUz = -1, bestDist = Infinity;
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      const ax = r[0], az = r[1], bx = r[2], bz = r[3];
      const vx = bx - ax, vz = bz - az;
      const len2 = vx * vx + vz * vz;
      if (len2 < 1) continue;
      let t = ((x - ax) * vx + (z - az) * vz) / len2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const cx = ax + vx * t, cz = az + vz * t;
      const d = Math.hypot(x - cx, z - cz);
      const dGoal = Math.hypot(aimX - cx, aimZ - cz);
      const score = d + Math.min(25, dGoal * 0.04);
      if (score < bestScore) {
        bestScore = score; bestDist = d; bestX = cx; bestZ = cz;
        const inv = 1 / Math.sqrt(len2);
        bestUx = vx * inv; bestUz = vz * inv;
      }
    }
    return { x: bestX, z: bestZ, ux: bestUx, uz: bestUz, dist: bestDist };
  }

  _snapUnitToRoad(u, goalX, goalZ, staggerIdx = 0) {
    const rp = this.findNearestRoadPoint(u.x, u.z, goalX, goalZ);
    const toGx = goalX - rp.x, toGz = goalZ - rp.z;
    const dot = rp.ux * toGx + rp.uz * toGz;
    const fx = dot >= 0 ? rp.ux : -rp.ux;
    const fz = dot >= 0 ? rp.uz : -rp.uz;
    const rx = -fz, rz = fx;
    const side = ((staggerIdx % 2 === 0 ? -1 : 1) * 1.45);
    const along = (staggerIdx - 1) * 1.35;
    const rawX = rp.x + rx * side + fx * along;
    const rawZ = rp.z + rz * side + fz * along;
    const [nx, nz] = this._resolveUnitCol(rawX, rawZ, getWalkHeight(rawX, rawZ));
    u.x = nx; u.z = nz;
    u.y = getWalkHeight(nx, nz);
    u.stuckTimer = 0; u.stuckCount = 0; u.avoidTimer = 0; u.snapCd = 3.0;
    u.anchorX = nx; u.anchorZ = nz; u.prevCheckX = nx; u.prevCheckZ = nz;
    if (u.root) u.root.position.set(u.x, u.y, u.z);
    if (u.squadId) {
      const sq = this._squadById.get(u.squadId);
      if (sq) sq.recoverTimer = 2.4;
    }
    return true;
  }

  snapSquadToRoad(squadId) {
    const sq = this._squadById.get(squadId);
    if (!sq || sq.aliveCount === 0) return false;
    if ((sq.kind === 'tank' || sq.kind === 'apc') && sq.veh && !sq.veh.destroyed && this.vehicles && this.vehicles.snapVehicleToRoad) {
      const ok = this.vehicles.snapVehicleToRoad(sq.veh);
      if (ok) sq.recoverTimer = 2.4;
      return ok;
    }
    if (sq.veh && !sq.veh.destroyed && sq.veh.aiCarrySquadId === sq.id && this.vehicles && this.vehicles.snapVehicleToRoad) {
      const ok = this.vehicles.snapVehicleToRoad(sq.veh);
      if (ok) sq.recoverTimer = 2.4;
      return ok;
    }
    let idx = 0, snapped = 0;
    for (let i = 0; i < sq.memberIds.length; i++) {
      const u = this._unitById.get(sq.memberIds[i]);
      if (!u || !u.alive || u.inVehicle || u.isRoof) continue;
      this._snapUnitToRoad(u, sq.targetX, sq.targetZ, idx++);
      snapped++;
    }
    if (snapped > 0) {
      sq.recoverTimer = 2.4;
      this.cb.onToast(`${sq.code} SNAPPED TO ROAD`);
      return true;
    }
    return false;
  }

  unstuckAll() {
    let count = 0;
    for (let i = 0; i < this.squads.length; i++) {
      const sq = this.squads[i];
      if (sq.aliveCount === 0) continue;
      if (this.snapSquadToRoad(sq.id)) count++;
    }
    if (this.vehicles && this.vehicles.active && this.vehicles.snapVehicleToRoad && this.vehicles.isAiDrivingActive()) {
      if (this.vehicles.snapVehicleToRoad(this.vehicles.active)) count++;
    }
    if (count > 0) this.cb.onToast(`RECOVERED ${count} UNIT(S) TO NEAREST ROAD`);
    else this.cb.onToast('NO GROUND UNITS TO RECOVER');
    return count;
  }

  // ===== BF6-STYLE BODY DRAG + MANUAL REVIVE/HEAL =====
  findNearestDowned(px, pz) {
    let best = null, bd = 3.6;
    for (let i = 0; i < this._downedFriendly.length; i++) {
      const u = this._downedFriendly[i];
      if (!u || !u.downed || u.alive) continue;
      const d = Math.hypot(u.x - px, u.z - pz);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }

  isDragging() {
    return !!(this.dragTarget && this.dragTarget.downed && !this.dragTarget.alive);
  }

  releaseDragBody(silent = false) {
    if (this.dragTarget) {
      const u = this.dragTarget;
      this.dragTarget = null;
      u.beingDragged = false;
      if (!silent) this.cb.onToast(`DROPPED ${u.name} — HOLD [H] / REVIVE TO HEAL`);
    }
  }

  toggleDragBody(px, pz) {
    if (this.isDragging()) {
      this.releaseDragBody(false);
      return false;
    }
    const u = this.findNearestDowned(px, pz);
    if (!u) return false;
    this.dragTarget = u;
    u.beingDragged = true;
    this.cb.onToast(`DRAGGING ${u.name} TO COVER — [U] DROP`);
    return true;
  }

  updateDraggedBody(player, dt) {
    if (!this.dragTarget) return;
    const u = this.dragTarget;
    if (!u.downed || u.alive || !player.alive) {
      this.dragTarget = null;
      u.beingDragged = false;
      return;
    }
    // Pull wounded soldier smoothly just in front/beside player behind cover
    const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
    const tx = player.x - sinY * 1.05 + cosY * 0.25;
    const tz = player.z - cosY * 1.05 - sinY * 0.25;
    const [nx, nz] = this._resolveUnitCol(tx, tz, player.y);
    u.x += (nx - u.x) * Math.min(1, dt * 14);
    u.z += (nz - u.z) * Math.min(1, dt * 14);
    u.y = getWalkHeight(u.x, u.z);
    u.yaw = player.yaw;
    if (u.root) {
      u.root.position.set(u.x, u.y, u.z);
      u.root.rotation.y = u.yaw;
    }
  }

  reviveDowned(u, dt, instantMedkit = false) {
    if (!u || !u.downed || u.alive) return null;
    if (instantMedkit) {
      if (this.dragTarget === u) this.releaseDragBody(true);
      this._reviveUnit(u, '');
      return 'done';
    }
    u.reviveProg += dt;
    if (u.reviveProg >= 1.6) {
      if (this.dragTarget === u) this.releaseDragBody(true);
      this._reviveUnit(u, '');
      return 'done';
    }
    return 'progress';
  }

  // ===== TACTICAL COVER FINDER (CARS, SANDBAGS, HESCO, BUILDING CORNERS) =====
  _assignCoverSpotsForSquad(sq, anchorX, anchorZ, threatX, threatZ) {
    if (!sq || sq.kind === 'tank' || sq.kind === 'apc') return;
    const cols = this.world.queryColliders ? this.world.queryColliders(anchorX, anchorZ, 28) : (this.world.colliders || []);
    const cands = [];
    const dirToTgtX = threatX - anchorX, dirToTgtZ = threatZ - anchorZ;
    const dLen = Math.hypot(dirToTgtX, dirToTgtZ) || 1;
    const tx = dirToTgtX / dLen, tz = dirToTgtZ / dLen;

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const cw = c.maxX - c.minX, cd = c.maxZ - c.minZ;
      const ch = c.maxY - c.minY;
      if (ch < 0.65 || c.minY > 2.2) continue;
      const cx = (c.minX + c.maxX) * 0.5, cz = (c.minZ + c.maxZ) * 0.5;
      const dAnchor = Math.hypot(cx - anchorX, cz - anchorZ);
      if (dAnchor > 26) continue;

      if (c.maxY <= 2.9 && cw < 8 && cd < 8) {
        // Low/medium cover (parked cars, sandbags, hesco, dumpsters, Jersey barriers!) -> stand on side away from threat
        const sx = cx - tx * (cw * 0.5 + 0.95);
        const sz = cz - tz * (cd * 0.5 + 0.95);
        cands.push({ x: sx, z: sz, kind: 'low', peek: 0, score: dAnchor, key: Math.round(sx) + '_' + Math.round(sz) });
      } else if (cw >= 3.2 || cd >= 3.2) {
        // Building corners -> pick the 2 corners facing/flanking the threat!
        const corners = [
          [c.minX - 0.85, c.minZ - 0.85, -1],
          [c.maxX + 0.85, c.minZ - 0.85, 1],
          [c.minX - 0.85, c.maxZ + 0.85, -1],
          [c.maxX + 0.85, c.maxZ + 0.85, 1]
        ];
        for (let k = 0; k < corners.length; k++) {
          const [px, pz, side] = corners[k];
          const dc = Math.hypot(px - anchorX, pz - anchorZ);
          if (dc > 26) continue;
          cands.push({ x: px, z: pz, kind: 'corner', peek: side, score: dc + 2.5, key: Math.round(px) + '_' + Math.round(pz) });
        }
      }
    }

    cands.sort((a, b) => a.score - b.score);
    const picked = [];
    for (let mi = 0; mi < sq.memberIds.length; mi++) {
      const u = this._unitById.get(sq.memberIds[mi]);
      if (!u || !u.alive || u.inVehicle) continue;
      let chosen = null;
      for (let ci = 0; ci < cands.length; ci++) {
        const cand = cands[ci];
        let clash = false;
        for (let pi = 0; pi < picked.length; pi++) {
          if (Math.hypot(cand.x - picked[pi].x, cand.z - picked[pi].z) < 2.4) { clash = true; break; }
        }
        if (!clash) { chosen = cand; break; }
      }
      if (chosen) {
        picked.push(chosen);
        const [rx, rz] = this._resolveUnitCol(chosen.x, chosen.z, getWalkHeight(chosen.x, chosen.z));
        u.coverX = rx; u.coverZ = rz; u.coverKind = chosen.kind; u.peekSide = chosen.peek;
        u.goalX = rx; u.goalZ = rz; u.holdX = rx; u.holdZ = rz;
      } else {
        const offX = (mi % 2 === 0 ? -1 : 1) * (3.2 + Math.floor(mi / 2) * 2.0);
        const offZ = (mi < 2 ? -2.8 : 2.8);
        u.coverX = anchorX + offX; u.coverZ = anchorZ + offZ; u.coverKind = null; u.peekSide = 0;
        u.goalX = u.coverX; u.goalZ = u.coverZ; u.holdX = u.coverX; u.holdZ = u.coverZ;
      }
    }
  }
  _makeUnit(opts) {
    const role = opts.role || 'rifleman';
    const rs = ROLE_STATS[role] || ROLE_STATS.rifleman;
    const meshTeam = opts.team === 0 ? 0 : 1;
    const parts = createSoldierMesh(meshTeam, opts.slot, this.shared);
    const y = opts.y !== undefined ? opts.y : getWalkHeight(opts.x, opts.z);
    parts.root.position.set(opts.x, y, opts.z);
    if (parts.ao) parts.ao.visible = false;
    if (opts.recruitable && parts.tag) parts.tag.material = this._recruitTagMat;
    else if (opts.team === 2 && parts.tag) parts.tag.material = this._resTagMat;
    this.scene.add(parts.root);
    const uid = this._uidSeq++;
    const u = {
      uid,
      team: opts.team, name: opts.name, slot: opts.slot, role, roleStats: rs,
      squadId: opts.squadId || null,
      recruitable: !!opts.recruitable,
      baseTask: opts.baseTask || null,
      basePts: opts.basePts || null,
      baseIdx: 0, taskClock: Math.random() * 4,
      inVehicle: null, ...parts,
      x: opts.x, y, z: opts.z, yaw: opts.yaw || 0, hp: rs.hp, maxHp: rs.hp, alive: true,
      downed: false, beingDragged: false, bleedTimer: 0, downTimer: 0, reviveProg: 0,
      deathT: 0, deathDir: -1, deathRoll: 0, wpnDropped: false, wpnVy: 0, wpnVx: 0, wpnVz: 0,
      formX: opts.formX || 0, formZ: opts.formZ || -3.6,
      goalX: opts.x, goalZ: opts.z, holdX: opts.x, holdZ: opts.z,
      coverX: null, coverZ: null, coverKind: null, peekSide: 0,
      patrol: opts.patrol || null, pIdx: opts.pIdx || 0, sec: opts.sec || 0,
      isRoof: !!opts.isRoof, isElevated: !!opts.isElevated,
      target: null, vehTarget: null, sup: 0, crouch: 0, smokeCd: 0, rpgCd: Math.random() * 2.0,
      aiTimer: Math.random() * 0.4, fireCd: 0.6 + Math.random() * 0.8,
      burst: 0, flashTimer: 0, walkPhase: Math.random() * 6.28, pingTimer: 0, lastCall: -10,
      animSeed: (uid * 1.618) % 6.283, recoilAnim: 0,
      stuckClock: 0, stuckCount: 0, stuckTimer: 0, snapCd: 0,
      anchorX: opts.x, anchorZ: opts.z, prevCheckX: opts.x, prevCheckZ: opts.z,
      avoidTimer: 0, avoidSide: (uid % 2 === 0 ? 1 : -1)
    };
    if (role === 'rpg') this._attachRpgVisual(u);
    this.units.push(u);
    this._unitById.set(u.uid, u);
    return u;
  }

  _createSquad(order = 'FOLLOW', tx = SUPERBASE.spawnX, tz = SUPERBASE.spawnZ, opts = {}) {
    const idx = this.squads.length;
    const kind = opts.kind || 'inf';
    let code, name, color;
    if (kind === 'tank') {
      const n = this.squads.filter(s => s.kind === 'tank').length + 1;
      code = `TNK-${n}`; name = `ABRAMS ${n}`; color = '#ffbe58';
    } else if (kind === 'apc') {
      const n = this.squads.filter(s => s.kind === 'apc').length + 1;
      code = `IFV-${n}`; name = `LAV-25 ${n}`; color = '#f59f4d';
    } else if (kind === 'mech') {
      const n = this.squads.filter(s => s.kind === 'mech').length + 1;
      code = `MCH-${n}`; name = `MECH ${n}`; color = '#6ef0dc';
    } else {
      const cs = SQ_CALLSIGNS[idx % SQ_CALLSIGNS.length];
      code = idx < SQ_CALLSIGNS.length ? cs.code : `S-${idx + 1}`;
      name = idx < SQ_CALLSIGNS.length ? cs.name : `SQUAD ${idx + 1}`;
      color = cs.color;
    }
    const sq = {
      id: 'sq_' + (idx + 1),
      kind, veh: opts.veh || null,
      code, name, color, order, targetX: tx, targetZ: tz,
      route: [], routeIdx: 0, leaderId: null, memberIds: [],
      centerX: tx, centerZ: tz, aliveCount: 0, totalCount: 0, healthPct: 100,
      underFire: false, recoverTimer: 0, _coverRefreshTimer: 0
    };
    this.squads.push(sq);
    this._squadById.set(sq.id, sq);
    return sq;
  }

  _spawnInitialSquad() {
    const alpha = this._createSquad('FOLLOW', SUPERBASE.spawnX, SUPERBASE.spawnZ);
    const offsets = [
      { name: 'SGT CARTER', role: 'rifleman', sx: -3.2, sz: -3.2, fx: -4.0, fz: -3.8 },
      { name: 'CPL MILLER', role: 'gunner',   sx: -3.2, sz: 3.2,  fx: 4.0,  fz: -3.8 },
      { name: 'PVT REYES',  role: 'medic',    sx: -5.4, sz: 0.0,  fx: 0.0,  fz: -6.2 }
    ];
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i];
      const u = this._makeUnit({
        team: 0, name: o.name, role: o.role, slot: i, squadId: alpha.id,
        x: SUPERBASE.spawnX + o.sx, z: SUPERBASE.spawnZ + o.sz,
        yaw: -Math.PI / 2, formX: o.fx, formZ: o.fz
      });
      alpha.memberIds.push(u.uid);
      if (i === 0) alpha.leaderId = u.uid;
    }
  }

  _spawnBasePersonnel() {
    const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
    const npcs = [
      { name: 'PVT BARNES', task: 'patrol', pts: [[SUPERBASE.gateX - 18, SUPERBASE.gateZ - 14], [SUPERBASE.gateX - 18, SUPERBASE.gateZ + 14]] },
      { name: 'CPL ORTIZ',  task: 'patrol', pts: [[SUPERBASE.gateX - 32, SUPERBASE.gateZ - 8],  [SUPERBASE.gateX - 32, SUPERBASE.gateZ + 12]] },
      { name: 'SPC KELLY',  task: 'work',   pts: [[SUPERBASE.garageX - 14, SUPERBASE.garageZ - 6]] },
      { name: 'PVT CHEN',   task: 'work',   pts: [[SUPERBASE.repairX - 5, SUPERBASE.repairZ + 4]] },
      { name: 'CPL PATEL',  task: 'work',   pts: [[bx - 76, bz - 72]] },
      { name: 'PVT GOMEZ',  task: 'patrol', pts: [[SUPERBASE.helipadX - 12, SUPERBASE.helipadZ + 12], [SUPERBASE.helipadX + 8, SUPERBASE.helipadZ + 12]] },
      { name: 'PVT HARPER', task: 'patrol', pts: [[bx - 74, bz + 34], [bx - 74, bz + 54]] },
      { name: 'SPC FOSTER', task: 'work',   pts: [[bx - 126, bz + 86]] }
    ];
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      this._makeUnit({
        team: 0, name: n.name, slot: i + 3,
        recruitable: true, baseTask: n.task, basePts: n.pts,
        x: n.pts[0][0], z: n.pts[0][1], yaw: Math.random() * Math.PI * 2
      });
    }
  }

  _spawnAllEnemies() {
    for (let i = 0; i < CITY_GARRISONS.length; i++) {
      const p = CITY_GARRISONS[i], pt = p.pts[0], sx = pt[0], sz = pt[1];
      if (isInSuperbase(sx, sz, 24)) continue;
      const isStationed = pt[2] !== undefined;
      const sy = isStationed ? pt[2] : getWalkHeight(sx, sz);
      // ~22% of enemy city defenders carry RPG-7 anti-armor rockets!
      const isRpg = (i % 4 === 1);
      this._makeUnit({
        team: 1, name: (isRpg ? 'EDF-RPG-' : 'EDF-') + (i + 1),
        role: isRpg ? 'rpg' : (i % 5 === 0 ? 'gunner' : 'rifleman'),
        slot: i, sec: p.sec,
        x: sx, y: sy, z: sz, yaw: (i * 1.3) % (Math.PI * 2),
        patrol: p.pts, pIdx: 1 % p.pts.length,
        isRoof: isStationed, isElevated: isStationed && sy > 5.0
      });
    }
  }

  _spawnResistanceFaction() {
    const s6 = SECTORS[5];
    if (!s6) return;
    const spots = [
      [s6.x - 18, s6.z - 22, undefined], [s6.x + 20, s6.z - 18, undefined],
      [s6.x - 24, s6.z + 20, undefined], [s6.x + 22, s6.z + 24, undefined],
      [s6.x - 6,  s6.z + 8,  undefined], [s6.x + 10, s6.z - 4,  undefined],
      [s6.x - 36, s6.z - 32, undefined], [s6.x + 38, s6.z + 18, undefined],
      [s6.x + 11, s6.z + 7,  getWalkHeight(s6.x, s6.z) + 5.6],
      [s6.x - 10, s6.z - 7,  getWalkHeight(s6.x, s6.z) + 5.6]
    ];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i], isRoof = sp[2] !== undefined;
      this._makeUnit({
        team: 2, name: 'RES-' + (i + 1), role: i % 4 === 1 ? 'rpg' : 'rifleman', slot: i, sec: 5,
        x: sp[0], y: sp[2], z: sp[1], yaw: (i * 1.1) % (Math.PI * 2),
        patrol: isRoof ? [[sp[0], sp[1], sp[2]]] : [[sp[0], sp[1]], [sp[0] + 10, sp[1] - 8]],
        isRoof, isElevated: isRoof
      });
    }
  }

  spawnPurchasedUnit(role = 'rifleman', px = SUPERBASE.spawnX, pz = SUPERBASE.spawnZ) {
    let sq = this.squads.find(s => s.kind !== 'tank' && s.kind !== 'apc' && s.aliveCount > 0 && s.aliveCount < 4);
    if (!sq) sq = this._createSquad('FOLLOW', px, pz);
    const slotInSq = sq.memberIds.length, rs = ROLE_STATS[role] || ROLE_STATS.rifleman, ang = Math.random() * Math.PI * 2;
    const u = this._makeUnit({
      team: 0, role, name: `${rs.tag} ${this._nextName(this._uidSeq).split(' ').pop()}`,
      slot: slotInSq, squadId: sq.id,
      x: px + Math.cos(ang) * 3.0, z: pz + Math.sin(ang) * 3.0, yaw: 0,
      formX: [-4.0, 4.0, 0.0, -2.5][slotInSq % 4], formZ: [-3.8, -3.8, -6.2, -7.2][slotInSq % 4]
    });
    sq.memberIds.push(u.uid); if (!sq.leaderId) sq.leaderId = u.uid;
    this._recomputeStats(); this._playRadio(true);
    this.cb.onToast(`DEPLOYED ${u.name} → ${sq.code} ${sq.name}`);
    return u;
  }

  findNearestRecruit(px, pz) {
    let best = null, bd = 4.5;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i]; if (!u.alive || !u.recruitable) continue;
      if (Math.abs(u.x - px) > bd || Math.abs(u.z - pz) > bd) continue;
      const d = Math.hypot(u.x - px, u.z - pz); if (d < bd) { bd = d; best = u; }
    }
    return best;
  }

  recruitSoldier(u, preferredSquadId = null) {
    if (!u || !u.recruitable || !u.alive) return false;
    let sq = preferredSquadId ? this.squads.find(s => s.id === preferredSquadId && s.kind !== 'tank' && s.kind !== 'apc' && s.aliveCount < 4) : null;
    if (!sq) sq = this.squads.find(s => s.kind !== 'tank' && s.kind !== 'apc' && s.aliveCount > 0 && s.aliveCount < 4);
    if (!sq) sq = this._createSquad('FOLLOW', this.playerX || SUPERBASE.spawnX, this.playerZ || SUPERBASE.spawnZ);
    u.recruitable = false; u.baseTask = null; u.basePts = null; u.squadId = sq.id;
    const slotInSq = sq.memberIds.length;
    u.formX = [-4.0, 4.0, 0.0, -2.5][slotInSq % 4]; u.formZ = [-3.8, -3.8, -6.2, -7.2][slotInSq % 4];
    sq.memberIds.push(u.uid); if (!sq.leaderId) sq.leaderId = u.uid;
    if (u.tag) u.tag.material = this.shared.sharedSoldierAssets.materials.blue;
    this._recomputeStats(); this._playRadio(true);
    this.cb.onToast(`RECRUITED ${u.name} → ${sq.code} ${sq.name}`);
    return true;
  }

  setRallyPoint(x, z) { this.rallyPoint = { x, z }; this.cb.onToast(`RALLY POINT SET: ${Math.round(x)}, ${Math.round(-z)}`); }

  _boardSquadIntoVehicle(sq, v, tx, tz, ord) {
    if (!sq || !v || v.destroyed || !this.vehicles) return false;
    let boarded = 0;
    for (let i = 0; i < sq.memberIds.length; i++) {
      const u = this._unitById.get(sq.memberIds[i]);
      if (!u || !u.alive) continue;
      if (u.inVehicle === v) { boarded++; continue; }
      const sIdx = v.occupants.findIndex((o, idx) => o === null && idx > 0);
      const useIdx = sIdx >= 0 ? sIdx : v.occupants.indexOf(null);
      if (useIdx >= 0) {
        v.occupants[useIdx] = u;
        u.inVehicle = v; u.stuckTimer = 0; u.coverX = null;
        u.root.visible = (v.type === 'jeep' || (v.type === 'truck' && useIdx >= 2));
        boarded++;
      }
    }
    if (boarded === 0) return false;
    v.aiSquadId = sq.id;
    v.aiCarrySquadId = sq.id;
    sq.veh = v;
    sq.route = this.vehicles.setAiSquadDestination(v, tx, tz, ord, 24);
    sq.routeIdx = 0;
    return true;
  }
  onVehicleArrived(v, tx, tz, ord) {
    const sq = v && v.aiCarrySquadId ? this._squadById.get(v.aiCarrySquadId) : null;
    v.aiCarrySquadId = null;
    if (!sq) return;
    if (this.vehicles) this.vehicles.dismountSquad(v);
    sq.order = (ord === 'MOVE' || ord === 'REGROUP') ? 'DEFEND' : ord;
    sq.targetX = tx; sq.targetZ = tz;
    sq.route = [[tx, tz]]; sq.routeIdx = 0;
    this._assignCoverSpotsForSquad(sq, tx, tz, tx, tz);
    for (let i = 0; i < sq.memberIds.length; i++) {
      const u = this._unitById.get(sq.memberIds[i]);
      if (u && u.alive) { u.stuckTimer = 0; u.anchorX = u.x; u.anchorZ = u.z; }
    }
    this._playRadio(true);
    this.cb.onToast(`${sq.code} PULLED UP IN ${v.spec.name} — TAKING COVER!`);
  }

  mountNearestVehicle(squadId) {
    const sq = this._squadById.get(squadId);
    if (!sq || !this.vehicles) return false;
    if (sq.kind === 'tank' || sq.kind === 'apc') { this.cb.onToast(`${sq.code} IS ALREADY ARMORED`); return false; }
    let bestV = (sq.veh && !sq.veh.destroyed) ? sq.veh : null;
    if (!bestV) {
      let bd = 85;
      for (let i = 0; i < this.vehicles.list.length; i++) {
        const v = this.vehicles.list[i];
        if (v.destroyed || v === this.vehicles.active || (v.aiSquadId && v.aiSquadId !== sq.id)) continue;
        if (v.type === 'tank') continue;
        const d = Math.hypot(v.x - sq.centerX, v.z - sq.centerZ);
        if (d < bd) { bd = d; bestV = v; }
      }
    }
    if (!bestV) { this.cb.onToast('NO EMPTY HUMVEE/TRUCK/IFV NEAR SQUAD'); return false; }
    if (this._boardSquadIntoVehicle(sq, bestV, sq.targetX, sq.targetZ, sq.order)) {
      this._playRadio(true);
      this.cb.onToast(`${sq.code} MOUNTED ${bestV.spec.name}!`);
      return true;
    }
    return false;
  }

  issueSquadOrder(squadId, ord, tx, tz) {
    const sq = this._squadById.get(squadId);
    if (!sq || sq.aliveCount === 0) return false;
    sq.order = ord;
    sq._coverRefreshTimer = 0;

    if ((sq.kind === 'tank' || sq.kind === 'apc') && sq.veh && !sq.veh.destroyed && this.vehicles) {
      if (tx !== undefined && tz !== undefined) {
        sq.targetX = tx; sq.targetZ = tz;
        sq.route = this.vehicles.setAiSquadDestination(sq.veh, tx, tz, ord, 18);
        sq.routeIdx = 0;
        this.orderRing.position.set(tx, getWalkHeight(tx, tz) + 0.14, tz);
        this.orderRing.visible = true; this.ringTimer = 4.0;
      } else if (ord === 'HOLD') {
        sq.targetX = sq.veh.x; sq.targetZ = sq.veh.z; sq.route = [];
        if (sq.veh.aiRoute) sq.veh.aiRoute.arrived = true;
      } else if (ord === 'FOLLOW') {
        sq.route = [];
      }
      this.cb.onToast(`${sq.code} ${sq.name}: ${ord}`);
      return true;
    }

    if (tx !== undefined && tz !== undefined) {
      sq.targetX = tx; sq.targetZ = tz;
      const dist = Math.hypot(tx - sq.centerX, tz - sq.centerZ);

      if (sq.veh && !sq.veh.destroyed && dist > 105 && this.vehicles) {
        const vehDist = Math.hypot(sq.veh.x - sq.centerX, sq.veh.z - sq.centerZ);
        if (vehDist < 48 || sq.veh.aiCarrySquadId === sq.id) {
          this._boardSquadIntoVehicle(sq, sq.veh, tx, tz, ord);
          this.orderRing.position.set(tx, getWalkHeight(tx, tz) + 0.14, tz);
          this.orderRing.visible = true; this.ringTimer = 4.0;
          this.cb.onToast(`${sq.code} ROLLING OUT IN ${sq.veh.spec.name}!`);
          return true;
        }
      }

      if (dist > 65) {
        const steps = Math.max(2, Math.min(6, Math.ceil(dist / 90)));
        const pts = [];
        for (let i = 1; i <= steps; i++) {
          const f = i / steps;
          pts.push([sq.centerX + (tx - sq.centerX) * f, sq.centerZ + (tz - sq.centerZ) * f]);
        }
        sq.route = pts;
      } else {
        sq.route = [[tx, tz]];
      }
      sq.routeIdx = 0;

      for (let i = 0; i < sq.memberIds.length; i++) {
        const u = this._unitById.get(sq.memberIds[i]);
        if (u && u.alive && !u.inVehicle) {
          u.coverX = null; u.coverZ = null; u.coverKind = null;
          u.goalX = sq.route[0][0] + (i % 2 === 0 ? -2.6 : 2.6);
          u.goalZ = sq.route[0][1] + (i < 2 ? -2.6 : 2.6);
          u.stuckTimer = 0; u.anchorX = u.x; u.anchorZ = u.z; u.aiTimer = 0;
        }
      }
      if (dist <= 26 && (ord === 'DEFEND' || ord === 'SECURE')) {
        this._assignCoverSpotsForSquad(sq, tx, tz, tx, tz);
      }

      this.orderRing.position.set(tx, getWalkHeight(tx, tz) + 0.14, tz);
      this.orderRing.visible = true; this.ringTimer = 4.0;
    } else if (ord === 'HOLD') {
      sq.targetX = sq.centerX; sq.targetZ = sq.centerZ; sq.route = [];
      this._assignCoverSpotsForSquad(sq, sq.centerX, sq.centerZ, this.playerX, this.playerZ);
      for (const uid of sq.memberIds) {
        const u = this._unitById.get(uid);
        if (u && u.alive) u.stuckTimer = 0;
      }
    } else if (ord === 'FOLLOW') {
      for (const uid of sq.memberIds) {
        const u = this._unitById.get(uid);
        if (u && u.alive) { u.coverX = null; u.coverZ = null; u.coverKind = null; }
      }
    }
    this.cb.onToast(`${sq.code} ${sq.name}: ${ord}`);
    return true;
  }
  requestReinforcements(targetSquadId, px, pz) {
    if (this.reinforceCd > 0) { this.cb.onToast(`REINFORCEMENTS ON COOLDOWN (${Math.ceil(this.reinforceCd)}s)`); return { ok: false }; }
    if (this.economy) { if (!this.economy.spend(this.reinforceCost, 'SQUAD REINFORCEMENTS')) return { ok: false }; }
    else if (this.credits < 60) { this.cb.onToast(`NEED 60 PTS (HAVE ${this.credits})`); return { ok: false }; }
    else this.credits -= 60;
    this.reinforceCd = this.reinforceCdMax;

    const rPt = this.rallyPoint || { x: px, z: pz };
    let sq = targetSquadId ? this.squads.find(s => s.id === targetSquadId && s.kind !== 'tank' && s.kind !== 'apc' && s.aliveCount > 0 && s.aliveCount < 4) : null;
    const isNew = !sq; if (!sq) sq = this._createSquad('MOVE', rPt.x, rPt.z);
    const needed = Math.min(4 - sq.aliveCount, 4), spX = SUPERBASE.gateX - 18, spZ = SUPERBASE.gateZ;
    const roles = ['rifleman', 'gunner', 'medic', 'at'];
    for (let i = 0; i < needed; i++) {
      const ang = (i / Math.max(1, needed)) * Math.PI * 2;
      const u = this._makeUnit({
        team: 0, role: roles[i % 4], name: this._nextName(this._uidSeq), slot: i, squadId: sq.id,
        x: spX + Math.cos(ang) * 2.5, z: spZ + Math.sin(ang) * 2.5, yaw: -Math.PI / 2,
        formX: [-4, 4, 0, -2.5][i % 4], formZ: [-3.8, -3.8, -6.2, -7.2][i % 4]
      });
      sq.memberIds.push(u.uid); if (!sq.leaderId) sq.leaderId = u.uid;
    }
    this.issueSquadOrder(sq.id, 'MOVE', rPt.x, rPt.z);
    this._recomputeStats();
    this.cb.onToast(isNew ? `NEW SQUAD ${sq.code} ${sq.name} DISPATCHED!` : `+${needed} REINFORCEMENTS → ${sq.code}`);
    return { ok: true, squadId: sq.id };
  }

  requestArmorSquad(kind = 'tank', px = SUPERBASE.spawnX, pz = SUPERBASE.spawnZ) {
    if (!this.vehicles || !this.vehicles.spawnCommanderVehicle) return { ok: false };
    const cfg = kind === 'tank'
      ? { veh: 'tank', cash: 14000, pts: 120, label: 'M1A2 ABRAMS' }
      : (kind === 'apc'
        ? { veh: 'apc', cash: 7500, pts: 80, label: 'LAV-25 IFV' }
        : { veh: 'jeep', cash: 4500, pts: 65, label: 'GUN HUMVEE + SQUAD' });

    if (this.economy) { if (!this.economy.spend(cfg.cash, cfg.label)) return { ok: false }; }
    else if (this.credits < cfg.pts) { this.cb.onToast(`NEED ${cfg.pts} PTS (HAVE ${this.credits})`); return { ok: false }; }
    else this.credits -= cfg.pts;

    const rPt = this.rallyPoint || { x: px, z: pz };
    const offZ = (Math.random() - 0.5) * 16;
    const spX = SUPERBASE.gateX - 16, spZ = SUPERBASE.gateZ + offZ;
    const sq = this._createSquad('MOVE', rPt.x, rPt.z, { kind });
    const v = this.vehicles.spawnCommanderVehicle(cfg.veh, spX, spZ, -Math.PI / 2, sq.id);
    sq.veh = v;

    if (kind === 'mech') {
      const roles = ['rifleman', 'gunner', 'medic'];
      for (let i = 0; i < 3; i++) {
        const u = this._makeUnit({
          team: 0, role: roles[i], name: this._nextName(this._uidSeq), slot: i, squadId: sq.id,
          x: spX, z: spZ, yaw: -Math.PI / 2,
          formX: [-3.8, 3.8, 0][i], formZ: [-3.6, -3.6, -6.0][i]
        });
        sq.memberIds.push(u.uid); if (i === 0) sq.leaderId = u.uid;
      }
      this._boardSquadIntoVehicle(sq, v, rPt.x, rPt.z, 'MOVE');
    } else {
      sq.route = this.vehicles.setAiSquadDestination(v, rPt.x, rPt.z, 'MOVE', 18);
    }

    this._recomputeStats();
    this._playRadio(true);
    this.cb.onToast(`DISPATCHED ${sq.code} (${cfg.label})!`);
    return { ok: true, squadId: sq.id };
  }

  getCommandSummary() {
    return { activeSquads: this._cachedActiveSquads, totalAlive: this._cachedTotalFriendly, credits: this.economy ? this.economy.money : this.credits, reinforceCd: this.reinforceCd };
  }

  isCapturedFobNear(x, z, radius = 18) {
    const r2 = radius * radius;
    for (let i = 0; i < this.secStates.length; i++) {
      const s = this.secStates[i];
      if (s.owner !== 1) continue;
      const dx = x - s.x, dz = z - s.z;
      if (dx * dx + dz * dz < r2) return true;
    }
    return false;
  }

  applyAreaDamage(x, y, z, radius, dmg, px, pz) {
    let kills = 0;
    const r2 = radius * radius;
    for (let i = 0; i < this._enemyAlive.length; i++) {
      const u = this._enemyAlive[i]; if (!u.alive || u.inVehicle) continue;
      const dx = u.x - x, dz = u.z - z;
      if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 <= r2 && Math.abs(u.y - y) < radius * 0.85) {
        const d = Math.sqrt(d2);
        u.hp -= dmg * (1 - d / (radius + 0.8)); u.sup = 1.0;
        if (u.hp <= 0) { this._triggerDeath(u); kills++; if (this.economy) this.economy.addMoney(250, ''); else this.credits += 10; }
      }
    }
    if (kills > 0) {
      this.cb.onToast(this.economy ? `SPLASH ×${kills} (+$${kills * 250}) — ${Math.round(Math.hypot(x - px, z - pz))}m` : `SPLASH ×${kills}`);
      if (this.onFeed) this.onFeed(`ELIMINATED ×${kills} (+$${kills * 250})`, '#ffaa44');
    }
    return kills;
  }

  _triggerDeath(u) {
    u.alive = false; u.hp = 0; u.deathT = 0;
    u.deathDir = Math.random() < 0.55 ? -1 : 1;
    u.deathRoll = (Math.random() - 0.5) * 0.35;
    u.target = null; u.vehTarget = null; u.flash.visible = false; u.stuckTimer = 0;

    if (u.team === 0) {
      u.downed = true; u.beingDragged = false; u.bleedTimer = 75.0; u.downTimer = 0;
      this._playRadio(false);
      this.cb.onToast(`${u.name} DOWNED (75s)! DRAG [U] OR REVIVE [H]`);
      if (this.onFeed) this.onFeed(`${u.name} DOWNED — NEEDS EVAC/REVIVE`, '#ff6a5a');
      return;
    }

    u.downed = false; u.downTimer = 24;
    if (u.weapon && !u.wpnDropped) {
      u.wpnDropped = true; u.body.remove(u.weapon); u.root.add(u.weapon);
      const side = Math.random() < 0.5 ? -1 : 1;
      u.weapon.position.set(side * 0.26, 0.96, 0.25);
      u.weapon.rotation.set(0.2, (Math.random() - 0.5) * 1.6, side * 0.5);
      u.wpnVx = side * (0.9 + Math.random() * 0.6); u.wpnVy = 1.6 + Math.random() * 0.9; u.wpnVz = 0.5 + (Math.random() - 0.5) * 0.8;
    }
  }

  _reviveUnit(u, healerName = '') {
    u.alive = true; u.downed = false; u.beingDragged = false; u.bleedTimer = 0;
    u.hp = Math.round(u.maxHp * 0.82); u.reviveProg = 0; u.sup = 0; u.stuckTimer = 0;
    u.anchorX = u.x; u.anchorZ = u.z;
    this._resetUnitPose(u);
    this._playRadio(true);
    this.cb.onToast(healerName ? `${healerName} REVIVED ${u.name}!` : `${u.name} REVIVED & BACK IN FIGHT!`);
    if (this.onFeed) this.onFeed(`${u.name} REVIVED`, '#78f090');
  }

  _resetUnitPose(u) {
    u.deathT = 0; u.wpnDropped = false;
    u.body.visible = true;
    if (u.lodMesh) u.lodMesh.visible = false;
    u.body.rotation.set(0, 0, 0); u.body.position.set(0, 0, 0);
    if (u.head) u.head.rotation.set(0, 0, 0);
    u.legL.rotation.set(0, 0, 0); u.legR.rotation.set(0, 0, 0);
    if (u.weapon) {
      if (u.weapon.parent !== u.body) { u.root.remove(u.weapon); u.body.add(u.weapon); }
      u.weapon.position.set(-0.20, 1.34, 0.35); u.weapon.rotation.set(0, 0, 0);
      if (u.role === 'rpg') u.weapon.visible = false;
    }
    if (u.ao) u.ao.visible = false;
    if (u.tag) u.tag.visible = true;
  }

  _respawnReinforcements(targetSecIdx) {
    const s = SECTORS[targetSecIdx]; if (!s) return;
    let count = 0;
    for (let i = 0; i < this.units.length && count < 4; i++) {
      const u = this.units[i];
      if (u.team !== 1 || u.alive || u.isRoof) continue;
      const ang = (count / 4) * Math.PI * 2;
      const rx = s.fx + Math.cos(ang) * 95, rz = s.fz - Math.abs(Math.sin(ang)) * 85;
      if (isInSuperbase(rx, rz, 28)) continue;
      u.x = rx; u.z = rz; u.y = getWalkHeight(u.x, u.z);
      u.goalX = s.fx + (count - 2) * 4; u.goalZ = s.fz;
      u.hp = u.maxHp; u.alive = true; u.downTimer = 0; u.sup = 0; u.crouch = 0; u.sec = targetSecIdx;
      u.stuckTimer = 0; u.anchorX = rx; u.anchorZ = rz;
      this._resetUnitPose(u); u.root.visible = true; u.root.position.set(u.x, u.y, u.z); count++;
    }
  }

  setOrder(ord, tx, tz, px, pz) {
    this.order = ord;
    const sq = this.squads.find(s => s.aliveCount > 0 && s.kind !== 'tank' && s.kind !== 'apc')
      || this.squads.find(s => s.aliveCount > 0);
    if (!sq) { this.cb.onToast('NO SQUAD — OPEN COMMANDER → REINFORCE'); return; }
    if (ord === 'ATTACK') {
      let best = 0, bd = 99999;
      for (let i = 0; i < this.secStates.length; i++) {
        if (this.secStates[i].owner === 1) continue;
        const d = Math.hypot(this.secStates[i].x - (px || 0), this.secStates[i].z - (pz || 0));
        if (d < bd) { bd = d; best = i; }
      }
      this.attackSectorIdx = best;
      this.issueSquadOrder(sq.id, 'SECURE', this.secStates[best].x, this.secStates[best].z);
      this._playRadio(true);
      return;
    }
    this.issueSquadOrder(sq.id, ord, tx, tz);
    this._playRadio(true);
  }

  respawnPlayerSupport(px, pz) {
    if (this.dragTarget) this.releaseDragBody(true);
    const alpha = this.squads[0];
    if (alpha) {
      alpha.order = 'FOLLOW';
      for (let i = 0; i < alpha.memberIds.length; i++) {
        const u = this._unitById.get(alpha.memberIds[i]); if (!u) continue;
        if (!u.alive || (!u.inVehicle && Math.hypot(u.x - px, u.z - pz) > 90)) {
          u.inVehicle = null; u.x = px - 3.0; u.z = pz + (u.slot - 1) * 2.5;
          u.y = getWalkHeight(u.x, u.z); u.hp = u.maxHp; u.alive = true; u.downed = false; u.beingDragged = false; u.downTimer = 0; u.reviveProg = 0;
          u.stuckTimer = 0; u.anchorX = u.x; u.anchorZ = u.z; u.coverX = null;
          this._resetUnitPose(u); u.root.visible = true; u.root.position.set(u.x, u.y, u.z);
        }
      }
    }
    this.order = 'FOLLOW'; this._recomputeStats();
  }

  _playRadio(high) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(high ? 920 : 620, t); o.frequency.setValueAtTime(high ? 1180 : 520, t + 0.055);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.15);
  }

  _playAiShot(dist) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || dist > 200) return;
    const now = performance.now(); if (now - this._lastAiShotSfx < 95) return; this._lastAiShotSfx = now;
    const vol = Math.max(0.02, 0.22 / (1 + dist * 0.045)), t = ctx.currentTime + Math.min(0.45, dist / 340);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.max(240, 820 - dist * 2.8); bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.15);
  }

  _playRpgLaunch(dist) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || dist > 260) return;
    const t = ctx.currentTime, att = Math.max(0.08, 1 - dist / 260);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.35 * att, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    s.connect(lp); lp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.45);
  }

  _playSnap(prox = 0.5) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime, p = Math.max(0.15, Math.min(1, prox)), dur = 0.11 + p * 0.05;
    const ws = ctx.createBufferSource(); ws.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5.5;
    bp.frequency.setValueAtTime(2350 + Math.random() * 750, t); bp.frequency.exponentialRampToValueAtTime(680, t + dur);
    const wg = ctx.createGain(); wg.gain.setValueAtTime(0.0001, t); wg.gain.linearRampToValueAtTime(0.026 + p * 0.04, t + dur * 0.28); wg.gain.exponentialRampToValueAtTime(0.0003, t + dur);
    ws.connect(bp); bp.connect(wg); wg.connect(ctx.destination); ws.start(t, Math.random() * 0.3, dur + 0.02);
  }

  _hasLOS(x1, y1, z1, x2, y2, z2) {
    if (Math.abs(x2 - x1) < 1.5 && Math.abs(z2 - z1) < 1.5) return true;
    const minYRay = Math.min(y1, y2) - 0.15;
    const maxYRay = Math.max(y1, y2) + 0.15;
    const cols = this.world.queryColliders ? this.world.queryColliders(x1, z1, x2, z2) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY < minYRay || c.minY > maxYRay || (c.maxX - c.minX < 0.65 && c.maxZ - c.minZ < 0.65)) continue;
      if (intersectRayAABB(x1, y1, z1, x2, y2, z2, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ)) return false;
    }
    return true;
  }

  _resolveUnitCol(x, z, footY) {
    let nx = Math.max(-2920, Math.min(2920, x)), nz = Math.max(-2920, Math.min(2920, z));
    const rad = 0.45, cols = this.world.queryColliders ? this.world.queryColliders(nx - 1.5, nz - 1.5, nx + 1.5, nz + 1.5) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i]; if (footY > c.maxY - 0.1 || footY + 1.4 < c.minY) continue;
      if (nx + rad < c.minX || nx - rad > c.maxX || nz + rad < c.minZ || nz - rad > c.maxZ) continue;
      const cx = Math.max(c.minX, Math.min(nx, c.maxX)), cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
      const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) { const d = Math.sqrt(d2); if (d > 0.001) { nx += (dx / d) * (rad - d); nz += (dz / d) * (rad - d); } else nz = c.maxZ + rad; }
    }
    return [nx, nz];
  }

  _fireAiBullet(u, tx, ty, tz, px, pz) {
    const b = this.bullets.find(o => !o.active); if (!b) return;
    const rs = u.roleStats || ROLE_STATS.rifleman;
    const ox = u.x, oy = u.y + (u.crouch > 0.4 ? 0.92 : 1.32), oz = u.z;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz, d = Math.hypot(dx, dy, dz) || 1;
    const spread = (u.team === 0 ? rs.spread : 0.036) + u.sup * 0.04;
    const vx = (dx / d + (Math.random() - 0.5) * spread) * 210, vy = (dy / d + (Math.random() - 0.5) * spread) * 210, vz = (dz / d + (Math.random() - 0.5) * spread) * 210;
    b.active = true; this._activeBulletCount++;
    b.team = u.team; b.dmg = u.team === 0 ? rs.dmg : 52; b.suppressed = false; b.life = 1.1;
    b.pos.set(ox, oy, oz); b.vel.set(vx, vy, vz);
    b.mesh.material = u.team === 0 ? b.fMat : (u.team === 2 ? b.rMat : b.eMat);
    b.mesh.position.copy(b.pos); this._tmpLook.set(ox + vx, oy + vy, oz + vz); b.mesh.lookAt(this._tmpLook); b.mesh.visible = true;
    u.flash.visible = true; u.flashTimer = 0.05; u.recoilAnim = 1.0; if (u.team !== 0) u.pingTimer = 4.0;
    this._playAiShot(Math.hypot(u.x - px, u.z - pz));
  }

  _fireEnemyRpg(u, tx, ty, tz, px, pz) {
    const r = this.rockets.find(o => !o.active); if (!r) return;
    const ox = u.x, oy = u.y + 1.45, oz = u.z;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz, d = Math.hypot(dx, dy, dz) || 1;
    const spr = 0.018;
    const vx = (dx / d + (Math.random() - 0.5) * spr) * 86;
    const vy = (dy / d + (Math.random() - 0.5) * spr + 0.012) * 86;
    const vz = (dz / d + (Math.random() - 0.5) * spr) * 86;
    r.active = true; this._activeRocketCount++;
    r.team = u.team; r.life = 3.2; r.smokeCd = 0;
    r.pos.set(ox + (dx / d) * 0.9, oy, oz + (dz / d) * 0.9);
    r.vel.set(vx, vy, vz);
    r.mesh.position.copy(r.pos); this._tmpLook.set(ox + vx * 2, oy + vy * 2, oz + vz * 2); r.mesh.lookAt(this._tmpLook); r.mesh.visible = true;
    u.rpgCd = 6.5 + Math.random() * 2.5;
    u.pingTimer = 5.0;
    const distP = Math.hypot(u.x - px, u.z - pz);
    this._playRpgLaunch(distP);
    if (distP < 180) this.cb.onToast('RPG LAUNCH DETECTED!');
  }

  checkPlayerBulletHit(x0, y0, z0, x1, y1, z1, px, pz, dmg = 100) {
    if (this._nearEdf.length === 0 && this._nearRes.length === 0) return null;
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, segLen2 = sx * sx + sy * sy + sz * sz;
    const minX = Math.min(x0, x1) - 1, maxX = Math.max(x0, x1) + 1, minZ = Math.min(z0, z1) - 1, maxZ = Math.max(z0, z1) + 1;
    let best = null, bestT = 2.0;
    const checkOne = (u) => {
      if (!u.alive || u.inVehicle || u.x < minX || u.x > maxX || u.z < minZ || u.z > maxZ) return;
      const hMax = u.crouch > 0.4 ? 1.38 : 1.92, midY = u.y + hMax * 0.5;
      const t = segLen2 > 1e-6 ? Math.max(0, Math.min(1, ((u.x - x0) * sx + (midY - y0) * sy + (u.z - z0) * sz) / segLen2)) : 0;
      if (t >= bestT) return;
      const cx = x0 + sx * t, cy = y0 + sy * t, cz = z0 + sz * t;
      if (Math.hypot(cx - u.x, cz - u.z) < 0.56 && cy >= u.y - 0.12 && cy <= u.y + hMax) {
        bestT = t; best = { u, head: cy > u.y + (u.crouch > 0.4 ? 0.96 : 1.42), x: cx, y: cy, z: cz };
      }
    };
    for (let i = 0; i < this._nearEdf.length; i++) checkOne(this._nearEdf[i]);
    for (let i = 0; i < this._nearRes.length; i++) checkOne(this._nearRes[i]);
    if (!best) return null;
    const { u, head, x, y, z } = best;
    u.hp -= head ? dmg * 2.2 : dmg;
    const kill = u.hp <= 0;
    if (kill) { this._triggerDeath(u); this.credits += 10; }
    return { hit: true, kill, head, dist: Math.round(Math.hypot(u.x - px, u.z - pz)), x, y, z };
  }

  _updateFlagVisual(idx) {
    const fl = this.world.sectorFlags[idx], st = this.secStates[idx]; if (!fl || !st) return;
    fl.mesh.position.y = fl.baseY + 2.2 + Math.abs(st.capture) * 5.0;
    if (st.capture > 0.18) fl.mesh.material.color.setHex(0x3b5873);
    else if (st.capture < -0.18) fl.mesh.material.color.setHex(0x7d3830);
    else fl.mesh.material.color.setHex(0x9a947c);
  }
 _recomputeStats() {
    let eCnt = 0, fCnt = 0, held = 0;
    const px = this.playerX, pz = this.playerZ;
    this._cachedContacts.length = 0; this._cachedFriendsMap.length = 0;
    this._friendlyAlive.length = 0; this._downedFriendly.length = 0;
    this._enemyAlive.length = 0; this._edfAlive.length = 0; this._resAlive.length = 0;
    this._nearEdf.length = 0; this._nearRes.length = 0; this._nearFriendly.length = 0;

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (!u.alive) {
        if (u.team === 0 && u.downed) this._downedFriendly.push(u);
        continue;
      }
      const isNear = Math.abs(u.x - px) < 330 && Math.abs(u.z - pz) < 330;
      if (u.team === 1) {
        eCnt++; this._enemyAlive.push(u); this._edfAlive.push(u);
        if (isNear) this._nearEdf.push(u);
        if (u.pingTimer > 0) this._cachedContacts.push({ x: u.x, z: u.z });
      } else if (u.team === 2) {
        eCnt++; this._enemyAlive.push(u); this._resAlive.push(u);
        if (isNear) this._nearRes.push(u);
        if (u.pingTimer > 0) this._cachedContacts.push({ x: u.x, z: u.z });
      } else if (!u.recruitable) {
        fCnt++; this._friendlyAlive.push(u);
        if (isNear) this._nearFriendly.push(u);
        this._cachedFriendsMap.push({ x: u.x, z: u.z, alive: true });
      }
    }
    for (let i = 0; i < this.secStates.length; i++) if (this.secStates[i].owner === 1) held++;
    let actSq = 0;
    for (let si = 0; si < this.squads.length; si++) {
      const sq = this.squads[si];
      if (sq.kind === 'tank' || sq.kind === 'apc') {
        if (sq.veh && !sq.veh.destroyed) {
          sq.aliveCount = 1; sq.totalCount = 1;
          sq.healthPct = Math.round((sq.veh.hullHp / sq.veh.spec.hullMax) * 100);
          sq.centerX = sq.veh.x; sq.centerZ = sq.veh.z;
          sq.underFire = !!(sq.veh.aiTarget || sq.veh.hullHp < sq.veh.spec.hullMax * 0.78);
          actSq++; fCnt++;
          this._cachedFriendsMap.push({ x: sq.veh.x, z: sq.veh.z, alive: true });
        } else {
          sq.aliveCount = 0; sq.totalCount = 1; sq.healthPct = 0; sq.underFire = false;
        }
        continue;
      }

      let alive = 0, hpSum = 0, sx = 0, sz = 0, under = false;
      for (let mi = 0; mi < sq.memberIds.length; mi++) {
        const u = this._unitById.get(sq.memberIds[mi]); if (!u || !u.alive) continue;
        alive++; hpSum += (u.hp / u.maxHp) * 100; sx += u.x; sz += u.z;
        if (u.sup > 0.25 || u.target) under = true;
      }
      sq.aliveCount = alive; sq.totalCount = sq.memberIds.length;
      sq.healthPct = alive > 0 ? Math.round(hpSum / alive) : 0; sq.underFire = under;
      if (alive > 0) {
        if (sq.veh && !sq.veh.destroyed && sq.veh.aiCarrySquadId === sq.id) {
          sq.centerX = sq.veh.x; sq.centerZ = sq.veh.z;
        } else {
          sq.centerX = sx / alive; sq.centerZ = sz / alive;
        }
        actSq++;
      }
    }
    this._cachedEnemies = eCnt; this._cachedTotalFriendly = fCnt; this._cachedHeld = held; this._cachedActiveSquads = actSq;
  }

  _scanEnemyList(u, list, myEye, bestObj) {
    let bestD2 = bestObj.d * bestObj.d;
    for (let j = 0; j < list.length; j++) {
      const o = list[j];
      if (!o.alive || o.team === u.team || o.inVehicle) continue;
      const dx = o.x - u.x, dz = o.z - u.z;
      if (Math.abs(dx) > bestObj.d || Math.abs(dz) > bestObj.d) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 >= bestD2) continue;
      if (o.team === 0 && isInSuperbase(o.x, o.z, 0)) continue;
      if (this._hasLOS(u.x, myEye, u.z, o.x, o.y + 1.35, o.z)) {
        bestD2 = d2;
        bestObj.d = Math.sqrt(d2);
        bestObj.tgt = { isPlayer: false, x: o.x, y: o.y + 1.05, z: o.z };
      }
    }
  }

  _scanVehicleTarget(u, myEye) {
    if (!this.vehicles || !Array.isArray(this.vehicles.list)) return null;
    let best = null, bestD2 = 165 * 165;
    for (let i = 0; i < this.vehicles.list.length; i++) {
      const v = this.vehicles.list[i];
      if (!v || v.destroyed || isInSuperbase(v.x, v.z, 10)) continue;
      const isFriendlyVeh = (v === this.vehicles.active) || !!v.aiSquadId || !!v.aiCarrySquadId;
      if (!isFriendlyVeh) continue;
      const dx = v.x - u.x, dz = v.z - u.z;
      if (Math.abs(dx) > 165 || Math.abs(dz) > 165) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 >= bestD2) continue;
      if (this._hasLOS(u.x, myEye, u.z, v.x, v.y + 1.4, v.z)) {
        bestD2 = d2;
        best = { x: v.x, y: v.y + 1.15, z: v.z };
      }
    }
    return best;
  }

  _hitBulletList(b, list, px0, py0, pz0) {
    const sx = b.pos.x - px0, sy = b.pos.y - py0, sz = b.pos.z - pz0;
    const segLen2 = sx * sx + sy * sy + sz * sz;
    const minX = Math.min(px0, b.pos.x) - 0.8, maxX = Math.max(px0, b.pos.x) + 0.8;
    const minZ = Math.min(pz0, b.pos.z) - 0.8, maxZ = Math.max(pz0, b.pos.z) + 0.8;
    for (let j = 0; j < list.length; j++) {
      const u = list[j];
      if (!u.alive || u.team === b.team || u.inVehicle) continue;
      if (u.x < minX || u.x > maxX || u.z < minZ || u.z > maxZ) continue;
      if (u.team === 0 && isInSuperbase(u.x, u.z, 0)) continue;
      const hMax = u.crouch > 0.4 ? 1.42 : 1.92, midY = u.y + hMax * 0.5;
      const t = segLen2 > 1e-6 ? Math.max(0, Math.min(1, ((u.x - px0) * sx + (midY - py0) * sy + (u.z - pz0) * sz) / segLen2)) : 0;
      const cx = px0 + sx * t, cy = py0 + sy * t, cz = pz0 + sz * t;
      const dx = cx - u.x, dz = cz - u.z;
      if (cy >= u.y - 0.1 && cy <= u.y + hMax && (dx * dx + dz * dz) < 0.34) {
        const head = cy > u.y + (u.crouch > 0.4 ? 0.96 : 1.42);
        u.hp -= head ? b.dmg * 1.9 : b.dmg;
        u.sup = 0.88;
        if (u.hp <= 0) {
          this._triggerDeath(u);
          if (u.team !== 0) { if (this.economy) this.economy.addMoney(250, ''); else this.credits += 10; }
        }
        return true;
      }
    }
    return false;
  }

  getHudSummary(px, pz) {
    let squadDots = ''; const alpha = this.squads[0];
    if (alpha) for (let i = 0; i < alpha.memberIds.length; i++) {
      const u = this._unitById.get(alpha.memberIds[i]);
      if (u) squadDots += u.alive ? (u.inVehicle ? '◆ ' : '● ') : (u.downed ? '✚ ' : '○ ');
    }
    let focus = this.secStates[0], bestD = 99999;
    for (let i = 0; i < this.secStates.length; i++) { const d = Math.hypot(px - this.secStates[i].x, pz - this.secStates[i].z); if (d < bestD) { bestD = d; focus = this.secStates[i]; } }
    return { squadDots: squadDots.trim() || 'NONE', enemies: this._cachedEnemies, held: this._cachedHeld, totalSec: this.secStates.length, focusId: focus.id, focusName: focus.name, focusDist: Math.round(bestD), capture: focus.capture, owner: focus.owner, contested: focus.contested, inBase: isInSuperbase(px, pz, 0) };
  }

  getMapState() { return { sectors: this.secStates, friends: this._cachedFriendsMap, contacts: this._cachedContacts }; }

  update(dt, simTime, player, combatActive, playerInVeh) {
    this.playerX = player.x; this.playerZ = player.z;
    if (this.reinforceCd > 0) this.reinforceCd = Math.max(0, this.reinforceCd - dt);
    if (this.ringTimer > 0) { this.ringTimer -= dt; if (this.ringTimer <= 0) this.orderRing.visible = false; else this.orderRing.material.opacity = Math.min(0.75, this.ringTimer * 0.4); }
    const playerSafeInBase = isInSuperbase(player.x, player.z, 0);

    if (this.dragTarget) this.updateDraggedBody(player, dt);

    for (let si = 0; si < this.squads.length; si++) {
      const sq = this.squads[si];
      if (sq.recoverTimer > 0) sq.recoverTimer = Math.max(0, sq.recoverTimer - dt);
      if (sq.aliveCount === 0) continue;
      if (sq.kind === 'tank' || sq.kind === 'apc') continue;
      if (sq.veh && sq.veh.aiCarrySquadId === sq.id) continue;

      if (sq.route && sq.route.length > 0 && sq.routeIdx < sq.route.length) {
        const pt = sq.route[sq.routeIdx];
        let bestD = Math.hypot(pt[0] - sq.centerX, pt[1] - sq.centerZ);
        for (let mi = 0; mi < sq.memberIds.length; mi++) {
          const mu = this._unitById.get(sq.memberIds[mi]);
          if (mu && mu.alive && !mu.inVehicle) {
            const d = Math.hypot(pt[0] - mu.x, pt[1] - mu.z);
            if (d < bestD) bestD = d;
          }
        }
        if (bestD < 20) {
          sq.routeIdx++;
          if (sq.routeIdx >= sq.route.length) {
            if (sq.order === 'MOVE') sq.order = 'DEFEND';
            this._assignCoverSpotsForSquad(sq, sq.targetX, sq.targetZ, sq.targetX, sq.targetZ);
          }
        }
      } else if (sq.order === 'DEFEND' || sq.order === 'SECURE' || sq.order === 'HOLD') {
        sq._coverRefreshTimer = (sq._coverRefreshTimer || 0) - dt;
        if (sq._coverRefreshTimer <= 0) {
          sq._coverRefreshTimer = 9.0;
          let threatX = sq.targetX, threatZ = sq.targetZ;
          for (let mi = 0; mi < sq.memberIds.length; mi++) {
            const mu = this._unitById.get(sq.memberIds[mi]);
            if (mu && mu.alive && mu.target) { threatX = mu.target.x; threatZ = mu.target.z; break; }
          }
          if (Math.hypot(sq.centerX - sq.targetX, sq.centerZ - sq.targetZ) < 28) {
            this._assignCoverSpotsForSquad(sq, sq.targetX, sq.targetZ, threatX, threatZ);
          }
        }
      }
    }

    const bestObj = { d: 0, tgt: null };
    let scanBudget = 6;

    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      if (u.flashTimer > 0) { u.flashTimer -= dt; if (u.flashTimer <= 0) u.flash.visible = false; }
      if (u.recoilAnim > 0) u.recoilAnim = Math.max(0, u.recoilAnim - dt * 9.0);
      if (u.pingTimer > 0) u.pingTimer -= dt;
      if (u.smokeCd > 0) u.smokeCd -= dt;
      if (u.snapCd > 0) u.snapCd -= dt;
      if (u.rpgCd > 0) u.rpgCd -= dt;
      if (u.inVehicle) {
        u.body.visible = true;
        if (u.lodMesh) u.lodMesh.visible = false;
        u.legL.rotation.x = -1.25; u.legR.rotation.x = -1.25;
        if (u.head) u.head.rotation.y = Math.sin(simTime * 0.9 + u.animSeed) * 0.35;
        continue;
      }

      if (!u.alive) {
        if (!u.root.visible) continue;
        u.body.visible = true;
        if (u.lodMesh) u.lodMesh.visible = false;
        if (u.tag) u.tag.visible = false;
        u.deathT = Math.min(1, u.deathT + dt * 2.1);
        const fall = u.deathT * u.deathT;
        u.body.rotation.x = fall * (u.deathDir * 1.54); u.body.rotation.z = fall * u.deathRoll; u.body.position.y = fall * 0.14;
        u.legL.rotation.x = fall * 0.18; u.legR.rotation.x = fall * -0.14;
        if (u.weapon && u.wpnDropped && (u.weapon.position.y > 0.065 || u.wpnVy > 0.1)) {
          u.wpnVy -= 9.81 * dt; u.weapon.position.x += u.wpnVx * dt; u.weapon.position.z += u.wpnVz * dt; u.weapon.position.y += u.wpnVy * dt;
          if (u.weapon.position.y <= 0.06) { u.weapon.position.y = 0.06; u.wpnVy = 0; u.wpnVx = 0; u.wpnVz = 0; }
        }
        if (u.team !== 0) { u.downTimer -= dt; if (u.downTimer <= 0) u.root.visible = false; }
        else if (u.downed) {
          u.bleedTimer -= dt * (u.beingDragged ? 0.25 : 1.0);
          if (u.bleedTimer <= 0) {
            if (this.dragTarget === u) this.releaseDragBody(true);
            u.downed = false; u.root.visible = false;
            const sq = u.squadId ? this._squadById.get(u.squadId) : null;
            if (sq && sq.leaderId === u.uid) {
              const nl = sq.memberIds.map(id => this._unitById.get(id)).find(x => x && x.alive);
              sq.leaderId = nl ? nl.uid : null;
            }
          }
        }
        continue;
      }

      const adx = Math.abs(u.x - player.x), adz = Math.abs(u.z - player.z);
      if (u.team !== 0 && (adx > 185 || adz > 185)) { u.root.visible = false; continue; }
      const distToPlayer = Math.hypot(adx, adz);
      if (u.team !== 0 && distToPlayer > 185) { u.root.visible = false; continue; }

      if (u.recruitable) {
        u.root.visible = distToPlayer < 175; if (!u.root.visible) continue;
        const useLod = !!(u.lodMesh && distToPlayer >= 30);
        u.body.visible = !useLod;
        if (u.lodMesh) u.lodMesh.visible = useLod;
        u.taskClock += dt;
        if (u.baseTask === 'patrol' && u.basePts && u.basePts.length > 1) {
          const pt = u.basePts[u.baseIdx], dx = pt[0] - u.x, dz = pt[1] - u.z, d = Math.hypot(dx, dz);
          if (d < 1.2) u.baseIdx = (u.baseIdx + 1) % u.basePts.length;
          else {
            u.x += (dx / d) * 1.8 * dt; u.z += (dz / d) * 1.8 * dt; u.y = getWalkHeight(u.x, u.z); u.yaw = Math.atan2(dx, dz);
            if (!useLod) { u.walkPhase += dt * 5.2; u.legL.rotation.x = Math.sin(u.walkPhase) * 0.44; u.legR.rotation.x = -Math.sin(u.walkPhase) * 0.44; }
          }
          if (!useLod && u.head) u.head.rotation.y = Math.sin(simTime * 0.9 + u.animSeed) * 0.25;
        } else {
          u.crouch = (Math.sin(u.taskClock * 0.9 + u.animSeed) > 0.35) ? 0.85 : 0.0;
          u.yaw += Math.sin(u.taskClock * 0.5) * 0.25 * dt;
          if (!useLod) {
            u.body.position.y = -u.crouch * 0.30 + Math.sin(simTime * 2.0 + u.animSeed) * 0.01;
            if (u.head) u.head.rotation.y = Math.sin(simTime * 0.75 + u.animSeed) * 0.45;
            u.legL.rotation.x = 0; u.legR.rotation.x = 0;
          }
        }
        u.root.position.set(u.x, u.y, u.z); u.root.rotation.y = u.yaw; continue;
      }

      if (u.tag) u.tag.visible = distToPlayer < 160;
      u.root.visible = distToPlayer < 175;
      u.sup = Math.max(0, u.sup - dt * 0.28); if (u.fireCd > 0) u.fireCd -= dt;
      if (!combatActive) { u.root.position.set(u.x, u.y, u.z); u.root.rotation.y = u.yaw; continue; }

      let medicTarget = null;
      if (u.team === 0 && u.role === 'medic' && distToPlayer < 220) {
        if (this._downedFriendly.length > 0) {
          let bestM = 36 * 36;
          for (let k = 0; k < this._downedFriendly.length; k++) {
            const m = this._downedFriendly[k];
            const mdx = m.x - u.x, mdz = m.z - u.z;
            const d2 = mdx * mdx + mdz * mdz;
            if (d2 < bestM) { bestM = d2; medicTarget = m; }
          }
          if (medicTarget && bestM < 2.6 * 2.6 && !medicTarget.beingDragged) {
            medicTarget.reviveProg += dt * 1.4;
            if (medicTarget.reviveProg >= 2.2) this._reviveUnit(medicTarget, u.name);
          }
        }
        for (let k = 0; k < this._nearFriendly.length; k++) {
          const f = this._nearFriendly[k];
          if (f !== u && f.hp < f.maxHp) {
            const fdx = f.x - u.x, fdz = f.z - u.z;
            if (Math.abs(fdx) < 10 && Math.abs(fdz) < 10 && (fdx * fdx + fdz * fdz) < 100) f.hp = Math.min(f.maxHp, f.hp + 4.5 * dt);
          }
        }
      }

      const sq = u.team === 0 && u.squadId ? this._squadById.get(u.squadId) : null;
      const farFriendly = u.team === 0 && distToPlayer > 265;
      const rs = u.roleStats || ROLE_STATS.rifleman;

      u.aiTimer -= dt;
      if (u.aiTimer <= 0 && (scanBudget > 0 || distToPlayer < 24)) {
        if (distToPlayer >= 24) scanBudget--;
        u.aiTimer = farFriendly ? 0.55 : (distToPlayer > 110 ? (0.72 + Math.random() * 0.25) : (0.48 + Math.random() * 0.22));
        bestObj.d = u.isElevated ? 125 : (u.team === 0 ? rs.range : 96);
        bestObj.tgt = null;
        const myEye = u.y + 1.45, unitInSafeBase = isInSuperbase(u.x, u.z, 0);

        if (!farFriendly) {
          if (u.team !== 0 && u.role === 'rpg' && u.rpgCd <= 0) {
            u.vehTarget = this._scanVehicleTarget(u, myEye);
          } else {
            u.vehTarget = null;
          }

          if (u.team !== 0 && player.alive && !playerSafeInBase && distToPlayer < bestObj.d && this._hasLOS(u.x, myEye, u.z, player.x, player.y + (playerInVeh ? 1.5 : player.curEye), player.z)) {
            bestObj.d = distToPlayer;
            bestObj.tgt = { isPlayer: true, x: player.x, y: player.y + (playerInVeh ? 1.2 : player.curEye * 0.78), z: player.z };
          }
          if (!(u.team === 0 && unitInSafeBase)) {
            if (u.team === 0) {
              this._scanEnemyList(u, this._nearEdf, myEye, bestObj);
              if (this._nearRes.length > 0) this._scanEnemyList(u, this._nearRes, myEye, bestObj);
            } else if (u.team === 1) {
              this._scanEnemyList(u, this._nearFriendly, myEye, bestObj);
              if (this._nearRes.length > 0) this._scanEnemyList(u, this._nearRes, myEye, bestObj);
            } else {
              this._scanEnemyList(u, this._nearFriendly, myEye, bestObj);
              this._scanEnemyList(u, this._nearEdf, myEye, bestObj);
            }
          }
        }
        u.target = bestObj.tgt;

        if (u.team === 0 && medicTarget) {
          u.goalX = medicTarget.x; u.goalZ = medicTarget.z;
        } else if (u.team === 0 && sq) {
          const slotOffX = (u.slot % 2 === 0 ? -1 : 1) * (2.8 + Math.floor(u.slot / 2) * 1.8);
          const slotOffZ = (u.slot < 2 ? -2.2 : 2.8);
          if (sq.order === 'FOLLOW') {
            const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
            u.goalX = player.x + c * u.formX + s * (-u.formZ); u.goalZ = player.z - s * u.formX + c * (-u.formZ);
          } else if (u.coverX !== null && (sq.order === 'HOLD' || sq.order === 'DEFEND' || sq.order === 'SECURE')) {
            u.goalX = u.coverX; u.goalZ = u.coverZ;
          } else if (sq.order === 'HOLD') { u.goalX = u.holdX; u.goalZ = u.holdZ; }
          else if (sq.route && sq.routeIdx < sq.route.length) { const wp = sq.route[sq.routeIdx]; u.goalX = wp[0] + slotOffX; u.goalZ = wp[1] + slotOffZ; }
          else { u.goalX = sq.targetX + slotOffX; u.goalZ = sq.targetZ + slotOffZ; }

          if (bestObj.tgt && simTime - u.lastCall > 20) {
            u.lastCall = simTime;
            const dx = bestObj.tgt.x - player.x, dz = bestObj.tgt.z - player.z;
            const brg = Math.round(((-Math.atan2(-dx, -dz) * 180 / Math.PI) % 360 + 360) % 360);
            const brgStr = String(brg).padStart(3, '0');
            const distM = Math.round(Math.hypot(dx, dz));
            this.cb.onToast(`${sq.code} ${u.name}: HOSTILE, ${brgStr}°, ${distM}m!`);
            if (this.onFeed) this.onFeed(`${sq.code}: CONTACT ${brgStr}° · ${distM}m`, '#82d4ff');
          }
        } else if (u.team !== 0 && !u.isRoof) {
          const home = SECTORS[u.sec || 0], st = this.secStates[u.sec || 0];
          if (isInSuperbase(u.x, u.z, 12) || isInSuperbase(u.goalX, u.goalZ, 12)) { u.goalX = home.fx; u.goalZ = home.fz; u.target = null; }
          else if (st && st.contested && !u.target && !u.vehTarget) {
            u.goalX = home.fx + ((u.uid % 5) - 2) * 8;
            u.goalZ = home.fz + (((u.uid >> 2) % 5) - 2) * 8;
          } else if (u.patrol && !u.target) {
            const pt = u.patrol[u.pIdx];
            if (Math.hypot(pt[0] - u.x, pt[1] - u.z) < 2.2) u.pIdx = (u.pIdx + 1) % u.patrol.length;
            u.goalX = pt[0]; u.goalZ = pt[1];
          }
        }
      }

      const gx = u.goalX - u.x, gz = u.goalZ - u.z, gDist = Math.hypot(gx, gz);
      const inLowCover = (u.coverKind === 'low' && gDist < 2.0 && u.fireCd > 0.25);
      const idleCrouch = !u.isRoof && gDist <= 1.4 && (u.coverKind === 'low' || (u.uid % 3 === 1 && Math.sin(simTime * 0.35 + u.animSeed) > 0.25));
      const wantCrouch = inLowCover || (u.sup > 0.38) || (sq && sq.order === 'DEFEND' && gDist < 2.5) || (!u.isRoof && u.target && gDist < 1.8) || idleCrouch;
      u.crouch += ((wantCrouch ? 1 : 0) - u.crouch) * Math.min(1, dt * 7);

      if (u.team === 0 && gDist > 9 && u.sup > 0.35 && u.smokeCd <= 0 && this.jets && this.jets._spawnPuff) {
        u.smokeCd = 16.0;
        this.jets._spawnPuff(u.x, u.y + 0.8, u.z, 0xe8ece8, 0xbec6be, 1.5, 5.0, 4.5, 0.3, 0.8, -0.2, 0.72, true);
      }

      let moveSpd = 0;
      if (!u.isRoof && gDist > 1.2) {
        moveSpd = gDist > 16 ? 5.6 : (u.crouch > 0.55 ? 2.6 : 4.2);
        let dirX = gx / gDist, dirZ = gz / gDist;

        const isHolding = sq && sq.order === 'HOLD';
        const closeFight = u.target && gDist < 8.0;
        if (!farFriendly && !isHolding && !closeFight && gDist > 2.5) {
          const movedFromAnchor = Math.hypot(u.x - u.anchorX, u.z - u.anchorZ);
          if (movedFromAnchor >= 2.0) {
            u.anchorX = u.x; u.anchorZ = u.z;
            u.stuckTimer = 0;
          } else {
            u.stuckTimer += dt;
            if (u.stuckTimer >= 5.0 && u.snapCd <= 0) {
              this._snapUnitToRoad(u, u.goalX, u.goalZ, u.slot);
            }
          }

          u.stuckClock += dt;
          if (u.stuckClock >= 0.50) {
            u.stuckClock = 0;
            const moved = Math.hypot(u.x - u.prevCheckX, u.z - u.prevCheckZ);
            u.prevCheckX = u.x; u.prevCheckZ = u.z;
            if (moved < 0.45) {
              u.stuckCount++;
              u.avoidTimer = 1.35;
              if (u.stuckCount % 2 === 0) u.avoidSide = -u.avoidSide;
            } else {
              u.stuckCount = Math.max(0, u.stuckCount - 1);
            }
          }
          if (u.avoidTimer > 0) {
            u.avoidTimer -= dt;
            const tx = -dirZ * u.avoidSide, tz = dirX * u.avoidSide;
            dirX = dirX * 0.35 + tx * 0.94;
            dirZ = dirZ * 0.35 + tz * 0.94;
            const nL = Math.hypot(dirX, dirZ) || 1;
            dirX /= nL; dirZ /= nL;
          }
        } else {
          u.stuckTimer = 0;
          u.anchorX = u.x; u.anchorZ = u.z;
        }

        let vx = dirX * moveSpd, vz = dirZ * moveSpd;
        if (u.team === 0 && !farFriendly) {
          for (let k = 0; k < this._nearFriendly.length; k++) {
            const o = this._nearFriendly[k]; if (o === u || o.inVehicle) continue;
            const sdx = u.x - o.x, sdz = u.z - o.z;
            if (Math.abs(sdx) > 1.75 || Math.abs(sdz) > 1.75) continue;
            const sd = Math.hypot(sdx, sdz);
            if (sd > 0.01 && sd < 1.75) { vx += (sdx / sd) * 2.0; vz += (sdz / sd) * 2.0; }
          }
        }
        const [nx, nz] = farFriendly ? [u.x + vx * dt, u.z + vz * dt] : this._resolveUnitCol(u.x + vx * dt, u.z + vz * dt, u.y);
        if (u.team !== 0 && isInSuperbase(nx, nz, 8)) { const home = SECTORS[u.sec || 0]; u.goalX = home.fx; u.goalZ = home.fz; }
        else { u.x = nx; u.z = nz; }
        u.y = this.world.getFloorHeight ? Math.max(getWalkHeight(u.x, u.z), this.world.getFloorHeight(u.x, u.z, u.y)) : getWalkHeight(u.x, u.z);
        u.walkPhase += dt * (moveSpd * 3.0);
      } else {
        u.stuckTimer = 0; u.anchorX = u.x; u.anchorZ = u.z;
      }

      const aimTgt = u.vehTarget || u.target;
      let wantYaw = aimTgt ? Math.atan2(aimTgt.x - u.x, aimTgt.z - u.z) : (gDist > 1.2 ? Math.atan2(gx, gz) : u.yaw);
      let diff = wantYaw - u.yaw; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      u.yaw += diff * Math.min(1, dt * 8);

      if (!farFriendly && u.vehTarget && u.role === 'rpg' && u.rpgCd <= 0 && Math.abs(diff) < 0.35) {
        this._fireEnemyRpg(u, u.vehTarget.x, u.vehTarget.y, u.vehTarget.z, player.x, player.z);
      } else if (!farFriendly && u.target && Math.abs(diff) < 0.38 && u.fireCd <= 0) {
        this._fireAiBullet(u, u.target.x, u.target.y, u.target.z, player.x, player.z);
        u.burst++;
        if (u.burst >= (u.team === 0 ? rs.burst : 2 + (u.slot % 2))) { u.burst = 0; u.fireCd = (u.team === 0 ? 0.85 : 1.15) + Math.random() * 0.9 + u.sup * 0.45; }
        else u.fireCd = 0.12 + Math.random() * 0.06;
      }

      if (u.root.visible) {
        u.root.position.set(u.x, u.y, u.z);
        u.root.rotation.y = u.yaw;
        const useLod = !!(u.lodMesh && distToPlayer >= 30 && u.role !== 'rpg');
        u.body.visible = !useLod;
        if (u.lodMesh) {
          u.lodMesh.visible = useLod;
          if (useLod) u.lodMesh.position.y = -u.crouch * 0.25;
        }
        if (!useLod && distToPlayer < 160) {
          const isMoving = moveSpd > 0.2;
          const swing = isMoving ? Math.sin(u.walkPhase) * (moveSpd > 4.4 ? 0.58 : 0.46) : 0;
          u.legL.rotation.x = swing;
          u.legR.rotation.x = -swing;
          if (distToPlayer < 95) {
            const strideBounce = isMoving ? Math.abs(Math.sin(u.walkPhase)) * 0.045 : Math.sin(simTime * 2.1 + u.animSeed) * 0.012;
            u.body.position.y = -u.crouch * 0.30 + strideBounce;
            const leanX = isMoving ? (moveSpd > 4.4 ? 0.16 : 0.07) : (u.target ? 0.06 : 0);
            const twistY = isMoving ? Math.cos(u.walkPhase) * 0.07 : (u.target ? 0.20 : Math.sin(simTime * 0.45 + u.animSeed) * 0.09);
            const cornerLean = (!isMoving && u.coverKind === 'corner' && u.target) ? u.peekSide * 0.16 : 0;
            const swayZ = !isMoving ? (cornerLean + Math.sin(simTime * 0.85 + u.animSeed) * 0.020) : 0;
            u.body.rotation.set(leanX, twistY, swayZ);
            if (u.head) {
              u.head.rotation.y = u.target
                ? -twistY * 0.85
                : (isMoving ? Math.sin(simTime * 1.1 + u.animSeed) * 0.15 : Math.sin(simTime * 0.72 + u.animSeed) * 0.46);
              u.head.rotation.x = u.sup > 0.45 ? 0.18 : (isMoving ? -leanX * 0.5 : Math.sin(simTime * 0.55 + u.animSeed) * 0.07);
            }
            if (u.weapon && u.weapon.visible) {
              u.weapon.position.z = 0.35 - u.recoilAnim * 0.065;
              u.weapon.rotation.x = -u.recoilAnim * 0.16;
            }
          } else {
            u.body.position.y = -u.crouch * 0.30;
          }
        }
      }
    }

    if (this._activeRocketCount > 0) {
      let aliveR = 0;
      for (let ri = 0; ri < this.rockets.length; ri++) {
        const r = this.rockets[ri];
        if (!r.active) continue;
        r.life -= dt; if (r.life <= 0) { r.active = false; r.mesh.visible = false; continue; }
        const rx0 = r.pos.x, ry0 = r.pos.y, rz0 = r.pos.z;
        r.vel.y -= 2.4 * dt; r.pos.addScaledVector(r.vel, dt);
        r.mesh.position.copy(r.pos); this._tmpLook.copy(r.pos).add(r.vel); r.mesh.lookAt(this._tmpLook);
        r.smokeCd += dt;
        if (r.smokeCd > 0.05 && this.jets && this.jets._spawnPuff) {
          r.smokeCd = 0;
          this.jets._spawnPuff(r.pos.x, r.pos.y, r.pos.z, 0xe8e4dc, 0x625e56, 0.45, 2.2, 0.55, 0, 0.6, 0, 0.52, true);
        }

        let boom = false, bx = r.pos.x, by = r.pos.y, bz = r.pos.z;
        if (this.vehicles && this.vehicles.checkBulletHit(r.pos.x, r.pos.y, r.pos.z, 4800, true)) {
          boom = true;
        }
        if (!boom) {
          const cols = this.world.queryColliders ? this.world.queryColliders(rx0, rz0, r.pos.x, r.pos.z) : this.world.colliders;
          let bestT = 2.0;
          for (let i = 0; i < cols.length; i++) {
            const c = cols[i], res = intersectRayAABB(rx0, ry0, rz0, r.pos.x, r.pos.y, r.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
            if (res && res.t < bestT) { bestT = res.t; bx = res.x; by = res.y; bz = res.z; boom = true; }
          }
        }
        const gy = getTerrainHeight(r.pos.x, r.pos.z);
        if (!boom && r.pos.y <= gy + 0.15) { boom = true; bx = r.pos.x; by = gy + 0.2; bz = r.pos.z; }

        if (boom) {
          r.active = false; r.mesh.visible = false;
          if (this.jets && this.jets.spawnExplosion) this.jets.spawnExplosion(bx, by, bz, 1.15);
          if (this.world.damageStructure) this.world.damageStructure(bx, by, bz, 6.5, 180);
          if (player.alive && !playerSafeInBase) {
            const dp = Math.hypot(bx - player.x, bz - player.z);
            if (dp < 7.5 && Math.abs(by - player.y) < 4.5) this.cb.onPlayerHit(Math.round(75 * (1 - dp / 8.0)));
          }
          for (let fi = 0; fi < this._friendlyAlive.length; fi++) {
            const f = this._friendlyAlive[fi]; if (!f.alive || f.inVehicle) continue;
            const df = Math.hypot(bx - f.x, bz - f.z);
            if (df < 7.5 && Math.abs(by - f.y) < 4.5) {
              f.hp -= 120 * (1 - df / 8.0);
              if (f.hp <= 0) this._triggerDeath(f);
            }
          }
        } else {
          aliveR++;
        }
      }
      this._activeRocketCount = aliveR;
    }

    if (this._activeBulletCount > 0) {
      let aliveB = 0;
      for (let bi = 0; bi < this.bullets.length; bi++) {
        const b = this.bullets[bi];
        if (!b.active) continue;
        b.life -= dt; if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
        const px0 = b.pos.x, py0 = b.pos.y, pz0 = b.pos.z;
        b.vel.y -= 9.81 * dt; b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
        let hit = false, hitT = 1.0;
        if (this.vehicles && this.vehicles.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, 14, b.team !== 0)) hit = true;
        if (!hit && this.blackhawk && this.blackhawk.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, 14, b.team !== 0)) hit = true;
        if (!hit && b.team !== 0 && player.alive && !playerInVeh && !playerSafeInBase) {
          const sx = b.pos.x - px0, sy = b.pos.y - py0, sz = b.pos.z - pz0, segLen2 = sx * sx + sy * sy + sz * sz || 1, headY = player.y + player.curEye;
          const t = Math.max(0, Math.min(1, ((player.x - px0) * sx + (headY - py0) * sy + (player.z - pz0) * sz) / segLen2));
          const cx = px0 + sx * t, cy = py0 + sy * t, cz = pz0 + sz * t, dFlat = Math.hypot(cx - player.x, cz - player.z), dHead = Math.hypot(cx - player.x, cy - headY, cz - player.z);
          if (dFlat < 0.46 && cy >= player.y && cy <= headY + 0.22) { this.cb.onPlayerHit(22); hit = true; }
          else if (!b.suppressed && dHead < 5.0) { b.suppressed = true; const prox = 1 - dHead / 5.0; this._playSnap(prox); this.cb.onPlayerSuppress(0.14 + prox * 0.24); }
        }
        if (!hit) {
          if (b.team === 0) {
            hit = this._hitBulletList(b, this._nearEdf, px0, py0, pz0) || (this._nearRes.length > 0 && this._hitBulletList(b, this._nearRes, px0, py0, pz0));
          } else if (b.team === 1) {
            hit = this._hitBulletList(b, this._nearFriendly, px0, py0, pz0) || (this._nearRes.length > 0 && this._hitBulletList(b, this._nearRes, px0, py0, pz0));
          } else {
            hit = this._hitBulletList(b, this._nearFriendly, px0, py0, pz0) || this._hitBulletList(b, this._nearEdf, px0, py0, pz0);
          }
        }
        if (!hit) {
          const cols = this.world.queryColliders ? this.world.queryColliders(px0, pz0, b.pos.x, b.pos.z) : this.world.colliders;
          for (let i = 0; i < cols.length; i++) {
            const c = cols[i], res = intersectRayAABB(px0, py0, pz0, b.pos.x, b.pos.y, b.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
            if (res && res.t < hitT) { hitT = res.t; hit = true; }
          }
        }
        if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) hit = true;
        if (hit) { b.active = false; b.mesh.visible = false; }
        else aliveB++;
      }
      this._activeBulletCount = aliveB;
    }

    this._statsTimer += dt;
    if (this._statsTimer >= 0.30) {
      const sDt = this._statsTimer; this._statsTimer = 0;
      if (combatActive) {
        for (let i = 0; i < this.secStates.length; i++) {
          const st = this.secStates[i], r2 = st.capR * st.capR;
          let blue = 0, red = 0;
          if (player.alive && Math.abs(player.x - st.x) < st.capR && Math.abs(player.z - st.z) < st.capR) {
            const dx = player.x - st.x, dz = player.z - st.z;
            if (dx * dx + dz * dz < r2) blue++;
          }
          for (let j = 0; j < this._friendlyAlive.length; j++) {
            const f = this._friendlyAlive[j];
            const dx = f.x - st.x, dz = f.z - st.z;
            if (Math.abs(dx) < st.capR && Math.abs(dz) < st.capR && (dx * dx + dz * dz) < r2) blue++;
          }
          for (let j = 0; j < this._enemyAlive.length; j++) {
            const e = this._enemyAlive[j];
            const dx = e.x - st.x, dz = e.z - st.z;
            if (Math.abs(dx) < st.capR && Math.abs(dz) < st.capR && (dx * dx + dz * dz) < r2) red++;
          }
          st.contested = blue > 0 && red > 0;
          if (!st.contested && blue !== red) {
            const prev = st.owner; st.capture = Math.max(-1, Math.min(1, st.capture + (blue - red) * 0.042 * sDt));
            if (st.capture >= 0.99) { st.owner = 1; if (prev !== 1) { this._playRadio(true); this.cb.onToast(`SEC ${st.id} ${st.name} CAPTURED!`); } }
            else if (st.capture <= -0.99) st.owner = -1;
            else if (Math.abs(st.capture) < 0.15) st.owner = 0;
            this._updateFlagVisual(i);
          }
        }
        this.reinforceTimer += sDt;
        if (this.reinforceTimer > 55) {
          this.reinforceTimer = 0;
          let candIdx = -1, bestD = 99999;
          for (let i = 0; i < this.secStates.length; i++) {
            if (this.secStates[i].owner === 1) {
              const d = Math.hypot(this.secStates[i].x - player.x, this.secStates[i].z - player.z);
              if (d > 260 && d < bestD) { bestD = d; candIdx = i; }
            }
          }
          if (candIdx >= 0) { this._respawnReinforcements(candIdx); this.wave++; }
        }
      }
      this._recomputeStats();
    }
  }
}
