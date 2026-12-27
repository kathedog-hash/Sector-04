import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

// Exterior tactical cover anchors around Sector 04 outpost
const COVER_POINTS = [
  [-6.4, -27.2], [-2.4, -21.3], [4.4, -21.8], [6.8, -26.8],
  [-4.2, -42.8], [5.8, -40.8], [11.2, -30.5], [15.5, -35.0],
  [-16.5, -36.5], [1.2, -34.0], [-9.2, -45.5], [14.5, -49.0]
];

const FLANK_SPOTS = [
  [-6.2, -27.8], [1.5, -38.0], [11.2, -31.2],
  [-4.2, -43.8], [16.5, -52.0], [-16.2, -44.5]
];

function createSoldierMesh(team) {
  const isFriend = team === 0;
  const matUni = new THREE.MeshLambertMaterial({ color: isFriend ? 0x4f5b42 : 0x363a35 });
  const matGear = new THREE.MeshLambertMaterial({ color: isFriend ? 0x7b7256 : 0x4e3e37 });
  const matSkin = new THREE.MeshLambertMaterial({ color: 0xb4957a });
  const matGun = new THREE.MeshLambertMaterial({ color: 0x202322 });
  const matTab = new THREE.MeshBasicMaterial({ color: isFriend ? 0x5c8fb8 : 0x994238 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const legGeo = new THREE.BoxGeometry(0.18, 0.72, 0.19);
  const legL = new THREE.Mesh(legGeo, matUni);
  legL.position.set(-0.12, 0.36, 0);
  const legR = new THREE.Mesh(legGeo, matUni);
  legR.position.set(0.12, 0.36, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.26), matUni);
  torso.position.set(0, 1.0, 0);
  const rig = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.36, 0.30), matGear);
  rig.position.set(0, 1.04, 0.01);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.24), matSkin);
  head.position.set(0, 1.43, 0);
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.17, 0.30), matGear);
  helmet.position.set(0, 1.52, -0.01);

  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.68), matGun);
  gun.position.set(0.24, 1.05, 0.28);

  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd584 })
  );
  flash.position.set(0.24, 1.06, 0.68);
  flash.visible = false;

  // Subtle ID tab only on friendly squadmates (never neon on enemies!)
  let tag = null;
  if (isFriend) {
    tag = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), matTab);
    tag.position.set(0, 1.92, 0);
    body.add(tag);
  }

  body.add(legL, legR, torso, rig, head, helmet, gun, flash);
  return { root, body, legL, legR, flash, tag };
}

export class SquadManager {
  constructor(scene, world, audio, callbacks) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.cb = callbacks; // onToast, onPlayerHit, onPlayerSuppress

    this.units = [];
    this.order = 'FOLLOW';
    this.moveTarget = { x: 0, z: -28 };
    this.wave = 1;
    this.respawnTimer = 0;

    // Sector 04 capture state: -1.0 = Eastern Red, 0 = Neutral, +1.0 = Western Blue
    this.capture = -1.0;
    this.owner = -1; // -1 red, 0 neutral, 1 blue
    this.contested = false;

    // Move order ground marker ring
    this.orderRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 16),
      new THREE.MeshBasicMaterial({ color: 0x9ec4e0, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    this.orderRing.rotation.x = -Math.PI / 2;
    this.orderRing.visible = false;
    this.ringTimer = 0;
    scene.add(this.orderRing);

    // Pooled AI tracers (separate from player's pool)
    this.bullets = [];
    const bGeo = new THREE.BoxGeometry(0.028, 0.028, 0.85);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xd9ecff });
    const eMat = new THREE.MeshBasicMaterial({ color: 0xffc68a });
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(bGeo, eMat);
      m.visible = false;
      scene.add(m);
      this.bullets.push({ active: false, team: 1, suppressed: false, mesh: m, fMat, eMat, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 });
    }

    this._spawnFireteam();
    this._spawnEnemyWave(false);
    this._updateFlagVisual();
  }

  _spawnFireteam() {
    const offsets = [
      { name: '1-2', x: -3.2, z: -3.5, fx: -4.0, fz: -3.6 },
      { name: '1-3', x: 3.2, z: -3.5, fx: 4.0, fz: -3.6 },
      { name: '1-4', x: 0.2, z: -5.6, fx: 0.0, fz: -6.2 }
    ];
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i];
      const parts = createSoldierMesh(0);
      const y = getTerrainHeight(o.x, o.z);
      parts.root.position.set(o.x, y, o.z);
      this.scene.add(parts.root);
      this.units.push({
        team: 0, name: o.name, slot: i,
        ...parts,
        x: o.x, y, z: o.z, yaw: Math.PI, // facing North (-Z)
        hp: 100, alive: true, downTimer: 0, reviveProg: 0,
        formX: o.fx, formZ: o.fz,
        goalX: o.x, goalZ: o.z,
        holdX: o.x, holdZ: o.z,
        target: null, sup: 0, crouch: 0,
        aiTimer: i * 0.08, fireCd: 0.5 + i * 0.2, burst: 0, flashTimer: 0, walkPhase: 0,
        lastCall: -10
      });
    }
  }

  _spawnEnemyWave(fromNorth) {
    // Reuse dead enemy slots if available
    const existingEnemies = this.units.filter(u => u.team === 1);
    const count = 6;
    for (let i = 0; i < count; i++) {
      const spot = FLANK_SPOTS[i];
      const sx = fromNorth ? (spot[0] * 1.4 + (Math.random() - 0.5) * 14) : spot[0];
      const sz = fromNorth ? (-112 - Math.random() * 26) : spot[1];
      const sy = getTerrainHeight(sx, sz);

      let u = existingEnemies[i];
      if (!u) {
        const parts = createSoldierMesh(1);
        this.scene.add(parts.root);
        u = { team: 1, name: 'EDF-' + (i + 1), slot: i, ...parts };
        this.units.push(u);
      }
      u.x = sx; u.y = sy; u.z = sz; u.yaw = 0;
      u.goalX = spot[0]; u.goalZ = spot[1];
      u.holdX = spot[0]; u.holdZ = spot[1];
      u.hp = 100; u.alive = true; u.downTimer = 0;
      u.target = null; u.sup = 0; u.crouch = 0;
      u.aiTimer = (i * 0.07) % 0.25;
      u.fireCd = 0.9 + Math.random() * 1.0;
      u.burst = 0; u.flashTimer = 0; u.walkPhase = 0;
      u.root.visible = true;
      u.body.rotation.x = 0;
      u.body.position.y = 0;
      u.root.position.set(sx, sy, sz);
    }
  }

  setOrder(ord, tx, tz) {
    this.order = ord;
    if (ord === 'MOVE' && tx !== undefined) {
      this.moveTarget.x = tx;
      this.moveTarget.z = tz;
      this.orderRing.position.set(tx, getTerrainHeight(tx, tz) + 0.14, tz);
      this.orderRing.visible = true;
      this.ringTimer = 4.0;
    } else if (ord === 'HOLD') {
      for (const u of this.units) {
        if (u.team === 0 && u.alive) { u.holdX = u.x; u.holdZ = u.z; }
      }
    }
    this._playRadio(true);
    const msgs = {
      FOLLOW: 'SQUAD: FORM ON LEAD',
      HOLD: 'SQUAD: HOLDING POSITION',
      MOVE: 'SQUAD: MOVING TO MARK',
      ATTACK: 'SQUAD: ASSAULT SECTOR 04!'
    };
    this.cb.onToast(msgs[ord] || 'ORDER SENT');
  }

  respawnPlayerSupport(px, pz) {
    // Patch up squadmates if all were wiped out so you redeploy with a fireteam
    const aliveFriends = this.units.filter(u => u.team === 0 && u.alive).length;
    if (aliveFriends === 0) {
      for (const u of this.units) {
        if (u.team !== 0) continue;
        u.x = px + u.formX; u.z = pz + u.formZ;
        u.y = getTerrainHeight(u.x, u.z);
        u.hp = 100; u.alive = true; u.downTimer = 0; u.reviveProg = 0;
        u.body.rotation.x = 0; u.root.visible = true;
        u.root.position.set(u.x, u.y, u.z);
      }
    }
    this.order = 'FOLLOW';
  }

  _playRadio(high) {
    const ctx = this.audio.ctx;
    if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 920 : 620, t);
    osc.frequency.setValueAtTime(high ? 1180 : 520, t + 0.055);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.15);
  }

  _playAiShot(dist) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || dist > 180) return;
    const vol = Math.max(0.02, 0.24 / (1 + dist * 0.045));
    const t = ctx.currentTime + Math.min(0.45, dist / 340);
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.max(240, 820 - dist * 3.5);
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination);
    s.start(t); s.stop(t + 0.15);
  }

  _playSnap() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    s.connect(hp); hp.connect(g); g.connect(ctx.destination);
    s.start(t); s.stop(t + 0.065);
  }

  _hasLOS(x1, y1, z1, x2, y2, z2) {
    const d = Math.hypot(x2 - x1, z2 - z1);
    if (d < 1.5) return true;
    const steps = Math.min(28, Math.ceil(d / 3.0));
    const cols = this.world.colliders;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const sz = z1 + (z2 - z1) * t;
      if (sy < getTerrainHeight(sx, sz) + 0.25) return false;
      for (let j = 0; j < cols.length; j++) {
        const c = cols[j];
        if (sx >= c.minX && sx <= c.maxX && sz >= c.minZ && sz <= c.maxZ && sy >= c.minY && sy <= c.maxY) {
          return false;
        }
      }
    }
    return true;
  }

  _resolveUnitCol(x, z, footY) {
    let nx = Math.max(-175, Math.min(175, x));
    let nz = Math.max(-175, Math.min(175, z));
    const rad = 0.45;
    const cols = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (footY > c.maxY - 0.1 || footY + 1.4 < c.minY) continue;
      const cx = Math.max(c.minX, Math.min(nx, c.maxX));
      const cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
      const dx = nx - cx, dz = nz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        const d = Math.sqrt(d2);
        if (d > 0.001) { nx += (dx / d) * (rad - d); nz += (dz / d) * (rad - d); }
        else nz = c.maxZ + rad;
      }
    }
    return [nx, nz];
  }

  _nearestCover(x, z, maxR) {
    let best = null, bd = maxR;
    for (const [cx, cz] of COVER_POINTS) {
      const d = Math.hypot(cx - x, cz - z);
      if (d < bd) { bd = d; best = [cx, cz]; }
    }
    return best;
  }

  _fireAiBullet(u, tx, ty, tz, px, pz) {
    const b = this.bullets.find(o => !o.active);
    if (!b) return;
    const ox = u.x, oy = u.y + (u.crouch > 0.4 ? 0.92 : 1.32), oz = u.z;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz;
    const d = Math.hypot(dx, dy, dz) || 1;
    // Realistic milsim inaccuracy (wider when suppressed or long range)
    const spread = (u.team === 0 ? 0.042 : 0.068) + u.sup * 0.055;
    const vx = (dx / d + (Math.random() - 0.5) * spread) * 210;
    const vy = (dy / d + (Math.random() - 0.5) * spread) * 210;
    const vz = (dz / d + (Math.random() - 0.5) * spread) * 210;

   b.active = true;
    b.team = u.team;
    b.suppressed = false;
    b.life = 1.1;
    b.pos.set(ox, oy, oz);
    b.vel.set(vx, vy, vz);
    b.mesh.material = u.team === 0 ? b.fMat : b.eMat;
    b.mesh.position.copy(b.pos);
    b.mesh.lookAt(ox + vx, oy + vy, oz + vz);
    b.mesh.visible = true;

    u.flash.visible = true;
    u.flashTimer = 0.05;
    this._playAiShot(Math.hypot(u.x - px, u.z - pz));
  }

  // Called by player bullet loop in main.js
  checkPlayerBulletHit(x0, y0, z0, x1, y1, z1, px, pz) {
    for (const u of this.units) {
      if (!u.alive || u.team === 0) continue; // friendly-fire safe
      const hMax = u.crouch > 0.4 ? 1.25 : 1.72;
      for (let s = 0.2; s <= 1.0; s += 0.2) {
        const sx = x0 + (x1 - x0) * s;
        const sy = y0 + (y1 - y0) * s;
        const sz = z0 + (z1 - z0) * s;
        if (Math.hypot(sx - u.x, sz - u.z) < 0.42 && sy >= u.y && sy <= u.y + hMax) {
          const head = sy > u.y + (u.crouch > 0.4 ? 0.92 : 1.32);
          u.hp -= head ? 100 : 38;
          u.sup = 1.0;
          const dist = Math.round(Math.hypot(u.x - px, u.z - pz));
          if (u.hp <= 0) {
            u.alive = false;
            u.downTimer = 18;
            return { hit: true, kill: true, head, dist, x: sx, y: sy, z: sz };
          }
          return { hit: true, kill: false, head, dist, x: sx, y: sy, z: sz };
        }
      }
    }
    return null;
  }

  _updateFlagVisual() {
    const fm = this.world.flagMesh, fp = this.world.flagPos;
    if (!fm || !fp) return;
    const hRatio = Math.abs(this.capture); // 1 at poles, 0 at bottom
    fm.position.y = fp.baseY + 2.2 + hRatio * 5.0;
    if (this.capture > 0.18) fm.material.color.setHex(0x3b5873);      // Western Blue
    else if (this.capture < -0.18) fm.material.color.setHex(0x7d3830); // Eastern Red
    else fm.material.color.setHex(0x9a947c);                           // Neutral Khaki
  }

  getHudSummary() {
    let squadDots = '';
    for (const u of this.units) {
      if (u.team !== 0) continue;
      squadDots += u.alive ? '● ' : '○ ';
    }
    const enemies = this.units.filter(u => u.team === 1 && u.alive).length;
    return {
      squadDots: squadDots.trim(),
      enemies,
      capture: this.capture,
      owner: this.owner,
      contested: this.contested,
      wave: this.wave
    };
  }

  update(dt, simTime, player, combatActive) {
    if (this.ringTimer > 0) {
      this.ringTimer -= dt;
      if (this.ringTimer <= 0) this.orderRing.visible = false;
      else this.orderRing.material.opacity = Math.min(0.75, this.ringTimer * 0.4);
    }

    const fp = this.world.flagPos;
    const fx = fp ? fp.x : 6.2, fz = fp ? fp.z : -31.5;

    // --- Update each AI unit ---
    for (const u of this.units) {
      if (u.flashTimer > 0) {
        u.flashTimer -= dt;
        if (u.flashTimer <= 0) u.flash.visible = false;
      }

      if (!u.alive) {
        u.body.rotation.x += (-1.52 - u.body.rotation.x) * Math.min(1, dt * 10);
        u.body.position.y += (0.12 - u.body.position.y) * Math.min(1, dt * 10);
        if (u.tag) u.tag.visible = false;
        if (u.team === 1) {
          u.downTimer -= dt;
          if (u.downTimer <= 0) u.root.visible = false;
        } else if (combatActive) {
          // Player revives downed squadmate by moving close (<3.2m)
          if (Math.hypot(player.x - u.x, player.z - u.z) < 3.2) {
            u.reviveProg += dt;
            if (u.reviveProg > 2.2) {
              u.alive = true; u.hp = 75; u.reviveProg = 0; u.sup = 0;
              u.body.rotation.x = 0; u.body.position.y = 0;
              if (u.tag) u.tag.visible = true;
              this._playRadio(true);
              this.cb.onToast(u.name + ' BACK IN FIGHT');
            }
          } else {
            u.reviveProg = Math.max(0, u.reviveProg - dt * 0.5);
          }
        }
        continue;
      }

      if (u.tag) u.tag.visible = true;
      u.sup = Math.max(0, u.sup - dt * 0.28);
      if (u.fireCd > 0) u.fireCd -= dt;

      if (!combatActive) {
        u.root.position.set(u.x, u.y, u.z);
        u.root.rotation.y = u.yaw;
        continue;
      }

      // Staggered tactical brain tick (every 0.25s per soldier)
      u.aiTimer -= dt;
      if (u.aiTimer <= 0) {
        u.aiTimer = 0.22 + Math.random() * 0.08;

        // 1. Acquire closest visible enemy
        let bestTgt = null, bestD = 95;
        const myEye = u.y + 1.45;
        if (u.team === 1 && player.alive) {
          const pd = Math.hypot(player.x - u.x, player.z - u.z);
          if (pd < bestD && this._hasLOS(u.x, myEye, u.z, player.x, player.y + player.curEye, player.z)) {
            bestD = pd;
            bestTgt = { isPlayer: true, x: player.x, y: player.y + player.curEye * 0.78, z: player.z };
          }
        }
        for (const o of this.units) {
          if (!o.alive || o.team === u.team) continue;
          const d = Math.hypot(o.x - u.x, o.z - u.z);
          if (d < bestD && this._hasLOS(u.x, myEye, u.z, o.x, o.y + 1.35, o.z)) {
            bestD = d;
            bestTgt = { isPlayer: false, unit: o, x: o.x, y: o.y + 1.05, z: o.z };
          }
        }
        u.target = bestTgt;

        // 2. Choose goal position
        if (u.team === 0) {
          if (this.order === 'FOLLOW') {
            const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
            u.goalX = player.x + c * u.formX + s * (-u.formZ);
            u.goalZ = player.z - s * u.formX + c * (-u.formZ);
          } else if (this.order === 'HOLD') {
            const cov = this._nearestCover(u.holdX, u.holdZ, 8);
            if (cov) { u.goalX = cov[0]; u.goalZ = cov[1]; }
            else { u.goalX = u.holdX; u.goalZ = u.holdZ; }
          } else if (this.order === 'MOVE') {
            u.goalX = this.moveTarget.x + (u.slot - 1) * 2.8;
            u.goalZ = this.moveTarget.z + (u.slot === 2 ? -2.2 : 0.8);
          } else if (this.order === 'ATTACK') {
            const cov = this._nearestCover(fx + (u.slot - 1) * 5, fz + 2, 11);
            u.goalX = cov ? cov[0] : fx + (u.slot - 1) * 3.5;
            u.goalZ = cov ? cov[1] : fz;
          }
          if (bestTgt && simTime - u.lastCall > 16) {
            u.lastCall = simTime;
            this.cb.onToast(u.name + ': CONTACT!');
          }
        } else {
          // Enemy defends/retakes Sector 04 or ducks to nearest cover when suppressed
          if (u.sup > 0.45) {
            const cov = this._nearestCover(u.x, u.z, 10);
            if (cov) { u.goalX = cov[0]; u.goalZ = cov[1]; }
          } else if (Math.hypot(u.x - u.holdX, u.z - u.holdZ) > 14 || this.capture > 0.2) {
            u.goalX = this.capture > 0.2 ? fx + (u.slot - 2.5) * 3.2 : u.holdX;
            u.goalZ = this.capture > 0.2 ? fz + (u.slot % 2 === 0 ? -4 : 4) : u.holdZ;
          }
        }
      }

      // Smooth movement toward goal
      const gx = u.goalX - u.x, gz = u.goalZ - u.z;
      const gDist = Math.hypot(gx, gz);
      const wantCrouch = (u.sup > 0.35) || (u.team === 0 && player.stance > 0 && this.order === 'FOLLOW' && gDist < 2.2) || (u.target && gDist < 1.2);
      u.crouch += ((wantCrouch ? 1 : 0) - u.crouch) * Math.min(1, dt * 7);

      let moveSpd = 0;
      if (gDist > 1.1) {
        moveSpd = gDist > 12 ? 4.3 : (u.crouch > 0.4 ? 1.8 : 2.9);
        const stepX = (gx / gDist) * moveSpd * dt;
        const stepZ = (gz / gDist) * moveSpd * dt;
        [u.x, u.z] = this._resolveUnitCol(u.x + stepX, u.z + stepZ, u.y);
        u.y = getTerrainHeight(u.x, u.z);
        u.walkPhase += dt * (moveSpd * 3.1);
      }

      // Soft separation so squadmates don't stack on the exact same pixel
      for (const o of this.units) {
        if (o === u || !o.alive) continue;
        const sx = u.x - o.x, sz = u.z - o.z;
        const sd = Math.hypot(sx, sz);
        if (sd > 0.01 && sd < 1.35) {
          u.x += (sx / sd) * (1.35 - sd) * dt * 2.5;
          u.z += (sz / sd) * (1.35 - sd) * dt * 2.5;
          u.y = getTerrainHeight(u.x, u.z);
        }
      }

      // Face target if engaging, else face movement dir
      let wantYaw = u.yaw;
      if (u.target) {
        wantYaw = Math.atan2(u.target.x - u.x, u.target.z - u.z);
      } else if (gDist > 1.1) {
        wantYaw = Math.atan2(gx, gz);
      }
      let diff = wantYaw - u.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      u.yaw += diff * Math.min(1, dt * 8);

      // Fire bursts at acquired target
      if (u.target && Math.abs(diff) < 0.38 && u.fireCd <= 0) {
        this._fireAiBullet(u, u.target.x, u.target.y, u.target.z, player.x, player.z);
        u.burst++;
        if (u.burst >= 2 + (u.slot % 2)) {
          u.burst = 0;
          u.fireCd = (u.team === 0 ? 1.05 : 1.35) + Math.random() * 1.1 + u.sup * 0.6;
        } else {
          u.fireCd = 0.16 + Math.random() * 0.08;
        }
      }

      // Apply pose
      u.root.position.set(u.x, u.y, u.z);
      u.root.rotation.y = u.yaw;
      u.body.position.y = -u.crouch * 0.32;
      const swing = moveSpd > 0.2 ? Math.sin(u.walkPhase) * 0.42 : 0;
      u.legL.rotation.x = swing;
      u.legR.rotation.x = -swing;
    }

    // --- Update AI bullets ---
    for (const b of this.bullets) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }

      const px0 = b.pos.x, py0 = b.pos.y, pz0 = b.pos.z;
      b.vel.y -= 9.81 * dt;
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.position.copy(b.pos);

      let hit = false;
     // 3D segment closest-point check (never skips player or whiz at 30 FPS)
      if (b.team === 1 && player.alive) {
        const sx = b.pos.x - px0, sy = b.pos.y - py0, sz = b.pos.z - pz0;
        const segLen2 = sx * sx + sy * sy + sz * sz || 1;
        const headY = player.y + player.curEye;
        const t = Math.max(0, Math.min(1, ((player.x - px0) * sx + (headY - py0) * sy + (player.z - pz0) * sz) / segLen2));
        const cx = px0 + sx * t, cy = py0 + sy * t, cz = pz0 + sz * t;
        const dFlat = Math.hypot(cx - player.x, cz - player.z);
        const dHead = Math.hypot(cx - player.x, cy - headY, cz - player.z);
        if (dFlat < 0.46 && cy >= player.y && cy <= headY + 0.22) {
          this.cb.onPlayerHit(19);
          hit = true;
        } else if (!b.suppressed && dHead < 4.5) {
          b.suppressed = true;
          const close = 1 - dHead / 4.5;
          this._playSnap();
          this.cb.onPlayerSuppress(0.18 + close * 0.28);
        }
      }

      // Check hit against opposing AI units
      if (!hit) {
        for (const u of this.units) {
          if (!u.alive || u.team === b.team) continue;
          if (Math.hypot(b.pos.x - u.x, b.pos.z - u.z) < 0.52 && b.pos.y >= u.y && b.pos.y <= u.y + 1.7) {
            u.hp -= u.team === 0 ? 15 : 22;
            u.sup = 0.85;
            if (u.hp <= 0) {
              u.alive = false;
              u.downTimer = 18;
              if (u.team === 0) {
                this._playRadio(false);
                this.cb.onToast(u.name + ' DOWN! MOVE CLOSE TO REVIVE');
              }
            }
            hit = true;
            break;
          }
        }
      }

      // Terrain / cover stop
      if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) hit = true;
      if (!hit) {
        for (const c of this.world.colliders) {
          if (b.pos.x >= c.minX && b.pos.x <= c.maxX && b.pos.z >= c.minZ && b.pos.z <= c.maxZ && b.pos.y >= c.minY && b.pos.y <= c.maxY) {
            hit = true; break;
          }
        }
      }
      if (hit) {
        if (b.team === 1 && !b.suppressed && player.alive && Math.hypot(b.pos.x - player.x, b.pos.z - player.z) < 4.2) {
          this.cb.onPlayerSuppress(0.14);
        }
        b.active = false; b.mesh.visible = false;
      }
    }

    // --- Sector 04 Capture Zone Logic (15m radius around flagpole) ---
    if (combatActive) {
      let blueCnt = 0, redCnt = 0;
      if (player.alive && Math.hypot(player.x - fx, player.z - fz) < 15.5) blueCnt += 1;
      for (const u of this.units) {
        if (!u.alive) continue;
        if (Math.hypot(u.x - fx, u.z - fz) < 15.5) {
          if (u.team === 0) blueCnt++; else redCnt++;
        }
      }
      this.contested = blueCnt > 0 && redCnt > 0;
      if (!this.contested && blueCnt !== redCnt) {
        const prevOwner = this.owner;
        this.capture = Math.max(-1, Math.min(1, this.capture + (blueCnt - redCnt) * 0.055 * dt));
        if (this.capture >= 0.99) {
          this.owner = 1;
          if (prevOwner !== 1) {
            this._playRadio(true);
            this.cb.onToast('SECTOR 04 CAPTURED — HOLD FOR COUNTER-ATTACK');
            this.respawnTimer = 14.0;
          }
        } else if (this.capture <= -0.99) {
          this.owner = -1;
          if (prevOwner !== -1) {
            this._playRadio(false);
            this.cb.onToast('WARNING: SECTOR 04 LOST!');
          }
        } else if (Math.abs(this.capture) < 0.15) {
          this.owner = 0;
        }
        this._updateFlagVisual();
      }

      // Enemy counter-attack wave once Sector 04 is taken or all enemies eliminated
      const aliveEnemies = this.units.filter(u => u.team === 1 && u.alive).length;
      if (aliveEnemies === 0 || (this.owner === 1 && this.respawnTimer > 0)) {
        if (this.respawnTimer <= 0) this.respawnTimer = 10.0;
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.wave++;
          this._spawnEnemyWave(true);
          this._playRadio(false);
          this.cb.onToast('ALERT: ENEMY WAVE ' + this.wave + ' APPROACHING NORTH');
        }
      }
    }
  }
}
