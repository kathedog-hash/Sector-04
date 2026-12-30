import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SECTORS, ROAD_NODES, ROAD_EDGES, isInSuperbase } from './world.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export class EnemyTheaterSystem {
  constructor(opts) {
    this.scene = opts.scene;
    this.world = opts.world;
    this.jets = opts.jets;
    this.squad = opts.squad;
    this.vehicles = opts.vehicles;
    this.audio = opts.audio;
    this.economy = opts.economy || null;
    this.onToast = opts.onToast || (() => {});
    this.onConcussion = opts.onConcussion || (() => {});

    this.enemyVehicles = [];
    this.aaSites = [];
    this.aaShots = [];
    this.craters = [];
    this.craterIdx = 0;
    this.feedItems = [];
    this.rwrWarning = false;
    this.rwrTimer = 0;
    this.flareCool = 0;
    this.baseAlertCd = 0;

    this._initAssets();
    this._spawnEnemyArmor();
    this._spawnAaSites();
    this._buildKillFeedHud();
  }

  _initAssets() {
    this.matTank = new THREE.MeshLambertMaterial({ color: 0x5c5342 });
    this.matApc = new THREE.MeshLambertMaterial({ color: 0x625a48 });
    this.matTech = new THREE.MeshLambertMaterial({ color: 0x76644a });
    this.matDark = new THREE.MeshLambertMaterial({ color: 0x222320 });
    this.matWreck = new THREE.MeshLambertMaterial({ color: 0x1b1918 });
    this.matGun = new THREE.MeshLambertMaterial({ color: 0x2e312e });

    // Pooled persistent ground craters / scorch marks (zero lag ring buffer)
    const cGeo = new THREE.CircleGeometry(1.0, 14);
    cGeo.rotateX(-Math.PI / 2);
    const cMat = new THREE.MeshBasicMaterial({
      color: 0x1c1814, transparent: true, opacity: 0.72,
      polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false
    });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(cGeo, cMat);
      m.visible = false;
      this.scene.add(m);
      this.craters.push(m);
    }

    // Pooled AAA tracers & SAM missiles
    const tGeo = new THREE.BoxGeometry(0.14, 0.14, 2.2);
    const tMat = new THREE.MeshBasicMaterial({ color: 0xff5a38 });
    const sGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.8, 6);
    sGeo.rotateX(Math.PI / 2);
    const sMat = new THREE.MeshBasicMaterial({ color: 0xf0ebe0 });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(tGeo, tMat);
      m.visible = false;
      this.scene.add(m);
      this.aaShots.push({
        active: false, kind: 'aaa', mesh: m, tGeo, sGeo, tMat, sMat,
        pos: new THREE.Vector3(), vel: new THREE.Vector3(),
        target: null, life: 0, decoyed: false, trailClock: 0
      });
    }

    // Single reusable Night Illumination Flare (1 PointLight = ultra fast!)
    const fGrp = new THREE.Group();
    const fOrb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
    const fChute = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8d0be, side: THREE.DoubleSide }));
    fChute.position.y = 2.4;
    const fLight = new THREE.PointLight(0xfff0c8, 3.6, 175, 1.4);
    fGrp.add(fOrb, fChute, fLight);
    fGrp.visible = false;
    this.scene.add(fGrp);
    this.illum = { active: false, group: fGrp, light: fLight, x: 0, y: 0, z: 0, life: 0 };
  }

  _buildEnemyMesh(type) {
    const root = new THREE.Group();
    let turret = null;
    if (type === 'tank') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 6.4), this.matTank);
      hull.position.y = 0.85;
      const tracks = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.72, 6.2), this.matDark);
      tracks.position.y = 0.36;
      turret = new THREE.Group(); turret.position.set(0, 1.72, 0.2);
      const tHead = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.78, 2.8), this.matTank);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.2, 8), this.matDark);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.05, 2.9);
      turret.add(tHead, barrel);
      root.add(hull, tracks, turret);
    } else if (type === 'apc') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.45, 5.6), this.matApc);
      hull.position.y = 1.05;
      for (const sx of [-1.42, 1.42]) {
        for (const wz of [-1.8, 0, 1.8]) {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.38, 10), this.matDark);
          w.rotation.z = Math.PI / 2; w.position.set(sx, 0.52, wz);
          root.add(w);
        }
      }
      turret = new THREE.Group(); turret.position.set(0, 1.92, -0.3);
      const tHead = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.58, 1.6), this.matApc);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.3, 7), this.matDark);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.05, 1.6);
      turret.add(tHead, barrel);
      root.add(hull, turret);
    } else {
      // Technical armed pickup truck
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.78, 4.4), this.matTech);
      bed.position.y = 0.85;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.78, 1.5), this.matTech);
      cab.position.set(0, 1.52, 0.55);
      for (const sx of [-0.95, 0.95]) {
        for (const wz of [-1.4, 1.4]) {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 8), this.matDark);
          w.rotation.z = Math.PI / 2; w.position.set(sx, 0.42, wz);
          root.add(w);
        }
      }
      turret = new THREE.Group(); turret.position.set(0, 1.65, -1.1);
      const mg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 1.4), this.matDark);
      mg.position.set(0, 0.22, 0.4);
      turret.add(mg);
      root.add(bed, cab, turret);
    }
    return { root, turret };
  }

  _spawnEnemyArmor() {
    const addVeh = (type, x, z, routePts = null, patrolSec = -1) => {
      const m = this._buildEnemyMesh(type);
      const y = getWalkHeight(x, z);
      m.root.position.set(x, y, z);
      this.scene.add(m.root);
      this.enemyVehicles.push({
        type, ...m,
        x, y, z, yaw: Math.random() * Math.PI * 2,
        hp: type === 'tank' ? 360 : (type === 'apc' ? 210 : 110),
        maxHp: type === 'tank' ? 360 : (type === 'apc' ? 210 : 110),
        rad: type === 'tank' ? 3.5 : (type === 'apc' ? 3.1 : 2.5),
        spd: type === 'tech' ? 12.5 : (type === 'apc' ? 9.5 : 7.0),
        route: routePts, rIdx: 0, patrolSec,
        destroyed: false, burnTimer: 0, smokeClock: 0, fireCd: 1.5
      });
    };

    // Active Highway Patrols rolling down the MSR to contest sectors!
    const hwyRouteS = [[-520, 2260], [120, 2160], [760, 2180], [280, 820], [-380, 860], [-1020, 880]];
    addVeh('apc', 120, 2120, hwyRouteS, -1);
    addVeh('tech', -540, 2220, hwyRouteS, -1);

    const hwyRouteN = [[-780, -760], [-520, -1480], [-160, -2160], [780, -1460], [660, -620]];
    addVeh('tank', -780, -700, hwyRouteN, -1);
    addVeh('tech', 660, -580, hwyRouteN, -1);

    // City Garrison Armor stationed inside key cities (targets for Air Strikes, Tanks, & RPGs!)
    const armorCities = [
      [1, 'tech'], [2, 'apc'], [5, 'tech'], [6, 'tank'],
      [9, 'apc'], [10, 'tech'], [13, 'tank'], [14, 'apc'],
      [18, 'tech'], [23, 'tank']
    ];
    for (const [sIdx, type] of armorCities) {
      const s = SECTORS[sIdx];
      if (!s) continue;
      const pts = [[s.x - 42, s.z], [s.x + 42, s.z], [s.x, s.z - 42], [s.x, s.z + 42]];
      addVeh(type, s.x - 36, s.z + 8, pts, sIdx);
    }
  }

  _spawnAaSites() {
    // Rooftop ZSU-23 AAA Guns & MANPADS teams on key cities (revealed on map within 450m!)
    const aaSectors = [2, 6, 9, 13, 23]; // Umm Qasr, Al-Kestrel, Samarra, Tikrit, Kirkuk
    for (let i = 0; i < aaSectors.length; i++) {
      const s = SECTORS[aaSectors[i]];
      if (!s) continue;
      const x = s.x + (i % 2 === 0 ? 22 : -22);
      const z = s.z + (i % 2 === 0 ? -18 : 18);
      const y = getWalkHeight(x, z);

      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 2.2), this.matGun);
      base.position.y = 0.45;
      const head = new THREE.Group(); head.position.y = 1.05;
      for (const sx of [-0.25, 0.25]) {
        const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), this.matDark);
        brl.rotation.x = Math.PI / 2; brl.position.set(sx, 0.2, 0.9);
        head.add(brl);
      }
      const dish = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.25), this.matApc);
      dish.position.set(0, 0.4, -0.5);
      head.add(dish);
      g.add(base, head);
      g.position.set(x, y, z);
      this.scene.add(g);

      this.aaSites.push({
        id: i + 1, secId: s.id, name: `AAA-${s.id}`,
        group: g, head, x, y, z,
        hp: 160, destroyed: false, discovered: false,
        fireCd: 1.0, samCd: 4.5, burst: 0
      });
    }
  }

  _buildKillFeedHud() {
    const feed = document.createElement('div');
    feed.id = 'kill-feed';
    feed.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));top:max(146px,calc(env(safe-area-inset-top) + 138px));display:flex;flex-direction:column;gap:3px;align-items:flex-end;z-index:15;pointer-events:none;font:bold 9px monospace;max-width:210px;';
    document.body.appendChild(feed);
    this.feedEl = feed;
  }

  pushFeed(text, col = '#e6eed8') {
    if (!this.feedEl) return;
    this.feedItems.unshift({ text, col, t: 5.5 });
    if (this.feedItems.length > 4) this.feedItems.length = 4;
    this._renderFeed();
  }

  _renderFeed() {
    if (!this.feedEl) return;
    this.feedEl.innerHTML = '';
    for (let i = 0; i < this.feedItems.length; i++) {
      const it = this.feedItems[i];
      const d = document.createElement('div');
      d.textContent = it.text;
      d.style.cssText = `background:rgba(12,16,14,0.72);border-right:2px solid ${it.col};padding:2px 6px;border-radius:3px;color:${it.col};opacity:${Math.min(1, it.t).toFixed(2)};`;
      this.feedEl.appendChild(d);
    }
  }
  addCrater(x, z, radius = 3.2) {
    const m = this.craters[this.craterIdx];
    this.craterIdx = (this.craterIdx + 1) % this.craters.length;
    const gy = getTerrainHeight(x, z);
    m.position.set(x, gy + 0.06, z);
    m.scale.setScalar(radius);
    m.visible = true;
  }

  launchIllumFlare(x, y, z) {
    if (this.flareCool > 0) {
      this.onToast(`ILLUM RECHARGING (${Math.ceil(this.flareCool)}s)`);
      return false;
    }
    this.flareCool = 14.0;
    this.illum.active = true;
    this.illum.x = x; this.illum.y = y + 68; this.illum.z = z;
    this.illum.life = 22.0;
    this.illum.group.position.set(this.illum.x, this.illum.y, this.illum.z);
    this.illum.group.visible = true;
    this.illum.light.intensity = 3.8;
    this.pushFeed('ILLUM FLARE DEPLOYED', '#fff0b8');
    this.onToast('ILLUMINATION FLARE OVERHEAD!');
    return true;
  }

  popJetFlares() {
    if (!this.jets || !this.jets.active) return;
    const jet = this.jets.active;
    for (let i = 0; i < 6; i++) {
      this.jets._spawnPuff(
        jet.x + (Math.random() - 0.5) * 4, jet.y - 1.2, jet.z + (Math.random() - 0.5) * 4,
        0xffffff, 0xffaa44, 0.9, 3.2, 1.4,
        (Math.random() - 0.5) * 14, -6 - Math.random() * 6, (Math.random() - 0.5) * 14,
        0.95, true
      );
    }
    let spoofed = 0;
    for (let i = 0; i < this.aaShots.length; i++) {
      const s = this.aaShots[i];
      if (s.active && s.kind === 'sam' && !s.decoyed) {
        s.decoyed = true;
        s.vel.x += (Math.random() - 0.5) * 70;
        s.vel.y += 28;
        s.vel.z += (Math.random() - 0.5) * 70;
        spoofed++;
      }
    }
    this.rwrWarning = false;
    this.onToast(spoofed > 0 ? 'CHAFF / FLARES — MISSILE SPOOFED!' : 'FLARES DEPLOYED!');
  }

  checkAreaDamage(x, y, z, radius, dmg, px, pz) {
    let killed = 0;
    for (let i = 0; i < this.enemyVehicles.length; i++) {
      const v = this.enemyVehicles[i];
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d <= radius + v.rad) {
        v.hp -= dmg * Math.max(0.25, 1 - d / (radius + v.rad + 1));
        if (v.hp <= 0) { this._destroyVehicle(v); killed++; }
      }
    }
    for (let i = 0; i < this.aaSites.length; i++) {
      const aa = this.aaSites[i];
      if (aa.destroyed) continue;
      const d = Math.hypot(aa.x - x, aa.z - z);
      if (d <= radius + 2.5) {
        aa.hp -= dmg;
        if (aa.hp <= 0) this._destroyAa(aa);
      }
    }
    if (radius >= 5.5) this.addCrater(x, z, Math.min(7.5, radius * 0.45));
    const pd = Math.hypot(x - px, z - pz);
    if (pd < 24 && radius >= 5.0) this.onConcussion(1 - pd / 24);
    return killed;
  }

  checkBulletHit(x, y, z, dmg = 20) {
    for (let i = 0; i < this.enemyVehicles.length; i++) {
      const v = this.enemyVehicles[i];
      if (v.destroyed) continue;
      if (Math.hypot(x - v.x, z - v.z) < v.rad && y >= v.y && y <= v.y + 3.2) {
        v.hp -= dmg;
        if (this.jets && this.jets.spawnBulletDust) this.jets.spawnBulletDust(x, y, z);
        if (v.hp <= 0) this._destroyVehicle(v);
        return true;
      }
    }
    for (let i = 0; i < this.aaSites.length; i++) {
      const aa = this.aaSites[i];
      if (aa.destroyed) continue;
      if (Math.hypot(x - aa.x, z - aa.z) < 2.2 && y >= aa.y && y <= aa.y + 2.6) {
        aa.hp -= dmg;
        if (this.jets && this.jets.spawnBulletDust) this.jets.spawnBulletDust(x, y, z);
        if (aa.hp <= 0) this._destroyAa(aa);
        return true;
      }
    }
    return false;
  }

  _destroyVehicle(v) {
    v.destroyed = true; v.hp = 0; v.burnTimer = 14.0;
    v.root.traverse(ch => { if (ch.isMesh) ch.material = this.matWreck; });
    if (v.turret) { v.turret.rotation.z = 0.25; v.turret.position.y += 0.25; }
    if (this.jets && this.jets.spawnExplosion) this.jets.spawnExplosion(v.x, v.y, v.z, 1.85);
    this.addCrater(v.x, v.z, 4.4);
    if (this.economy) this.economy.rewardKill(false, true);
    this.pushFeed(`DESTROYED ENEMY ${v.type.toUpperCase()} +$600`, '#ffbe4d');
  }

  _destroyAa(aa) {
    aa.destroyed = true; aa.hp = 0;
    aa.group.traverse(ch => { if (ch.isMesh) ch.material = this.matWreck; });
    aa.head.rotation.x = 0.45;
    if (this.jets && this.jets.spawnExplosion) this.jets.spawnExplosion(aa.x, aa.y, aa.z, 1.35);
    this.addCrater(aa.x, aa.z, 3.0);
    if (this.economy) this.economy.addMoney(500, `${aa.name} DESTROYED`);
    this.pushFeed(`CLEARED ${aa.name} +$500`, '#78f090');
  }

  _fireEnemyShot(ox, oy, oz, tx, ty, tz, kind, speed, targetObj) {
    const s = this.aaShots.find(o => !o.active);
    if (!s) return;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz, d = Math.hypot(dx, dy, dz) || 1;
    s.active = true; s.kind = kind; s.decoyed = false; s.trailClock = 0;
    s.target = targetObj || null;
    s.life = kind === 'sam' ? 5.5 : 2.6;
    s.mesh.geometry = kind === 'sam' ? s.sGeo : s.tGeo;
    s.mesh.material = kind === 'sam' ? s.sMat : s.tMat;
    s.pos.set(ox, oy, oz);
    s.vel.set((dx / d) * speed, (dy / d) * speed, (dz / d) * speed);
    s.mesh.position.copy(s.pos);
    _v1.copy(s.pos).add(s.vel);
    s.mesh.lookAt(_v1);
    s.mesh.visible = true;
  }

  drawOnMap(ctx, toMapX, toMapZ, px, pz) {
    // Draw discovered AA (<450m revealed) & nearby enemy armor
    for (let i = 0; i < this.aaSites.length; i++) {
      const aa = this.aaSites[i];
      if (aa.destroyed || !aa.discovered) continue;
      const ax = toMapX(aa.x), az = toMapZ(aa.z);
      ctx.strokeStyle = '#ff44cc'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ax, az, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff77dd'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
      ctx.fillText('AAA', ax, az - 8);
    }
    for (let i = 0; i < this.enemyVehicles.length; i++) {
      const v = this.enemyVehicles[i];
      if (v.destroyed) continue;
      if (Math.hypot(v.x - px, v.z - pz) > 650) continue;
      const vx = toMapX(v.x), vz = toMapZ(v.z);
      ctx.fillStyle = '#ff6a42';
      ctx.fillRect(vx - 3, vz - 3, 6, 6);
    }
  }

  update(dt, player, playerHitFn) {
    if (this.flareCool > 0) this.flareCool = Math.max(0, this.flareCool - dt);
    if (this.baseAlertCd > 0) this.baseAlertCd = Math.max(0, this.baseAlertCd - dt);

    // Update Kill Feed fade
    let dirtyFeed = false;
    for (let i = this.feedItems.length - 1; i >= 0; i--) {
      this.feedItems[i].t -= dt;
      if (this.feedItems[i].t <= 0) { this.feedItems.splice(i, 1); dirtyFeed = true; }
    }
    if (dirtyFeed) this._renderFeed();

    // Update Illumination Flare
    if (this.illum.active) {
      this.illum.life -= dt;
      this.illum.y -= 2.8 * dt;
      this.illum.group.position.set(this.illum.x, this.illum.y, this.illum.z);
      if (this.illum.life < 4) this.illum.light.intensity = Math.max(0, (this.illum.life / 4) * 3.6);
      if (this.illum.life <= 0) {
        this.illum.active = false;
        this.illum.group.visible = false;
      }
    }

    // Check Base Alert (if enemies close to a captured FOB)
    if (this.baseAlertCd <= 0 && this.squad && this.squad.secStates) {
      for (let i = 0; i < this.squad.secStates.length; i++) {
        const st = this.squad.secStates[i];
        if (st.owner === 1 && st.contested) {
          this.baseAlertCd = 18.0;
          this.pushFeed(`ALERT: SEC ${st.id} CONTESTED!`, '#ff5844');
          this.onToast(`BASE ALERT: SEC ${st.id} ${st.name} UNDER ATTACK!`);
          break;
        }
      }
    }

    // Update Enemy Vehicles
    for (let i = 0; i < this.enemyVehicles.length; i++) {
      const v = this.enemyVehicles[i];
      const distP = Math.hypot(v.x - player.x, v.z - player.z);
      if (v.destroyed) {
        if (v.burnTimer > 0) {
          v.burnTimer -= dt;
          v.smokeClock -= dt;
          if (v.smokeClock <= 0 && distP < 360 && this.jets && this.jets._spawnPuff) {
            v.smokeClock = 0.25;
            this.jets._spawnPuff(v.x, v.y + 1.4, v.z, 0x3b3530, 0x1a1816, 1.3, 4.5, 1.8, 0.8, 5.2, -0.5, 0.72, true);
          }
        }
        v.root.visible = distP < 320;
        continue;
      }

      v.root.visible = distP < 360;
      if (distP > 520) continue; // cheap far cull

      if (v.route && v.route.length > 0) {
        const pt = v.route[v.rIdx], dx = pt[0] - v.x, dz = pt[1] - v.z, d = Math.hypot(dx, dz);
        if (d < 6) v.rIdx = (v.rIdx + 1) % v.route.length;
        else if (distP > 36 || v.type !== 'tank') {
          const nx = v.x + (dx / d) * v.spd * dt, nz = v.z + (dz / d) * v.spd * dt;
          if (!isInSuperbase(nx, nz, 18)) {
            v.x = nx; v.z = nz; v.y = getWalkHeight(v.x, v.z);
            v.yaw = Math.atan2(dx, dz);
          } else {
            v.rIdx = (v.rIdx + 1) % v.route.length;
          }
        }
      }
      v.root.position.set(v.x, v.y, v.z);
      v.root.rotation.y = v.yaw;

      // Shoot at nearby player or player's vehicle!
      v.fireCd -= dt;
      if (v.fireCd <= 0 && player.alive && !isInSuperbase(player.x, player.z, 0) && distP < (v.type === 'tank' ? 145 : 105)) {
        v.fireCd = v.type === 'tank' ? 3.2 : (v.type === 'apc' ? 0.9 : 0.45);
        if (v.turret) v.turret.rotation.y = Math.atan2(player.x - v.x, player.z - v.z) - v.yaw;
        const hitAcc = this.vehicles && this.vehicles.active ? 0.45 : 0.25;
        this._fireEnemyShot(v.x, v.y + 2.0, v.z, player.x + (Math.random() - 0.5) * 6, player.y + 1.2, player.z + (Math.random() - 0.5) * 6, 'aaa', 140, null);
        if (Math.random() < hitAcc) {
          if (this.vehicles && this.vehicles.active) {
            this.vehicles.checkBulletHit(this.vehicles.active.x, this.vehicles.active.y + 1.2, this.vehicles.active.z, v.type === 'tank' ? 38 : 14, true);
          } else if (playerHitFn) {
            playerHitFn(v.type === 'tank' ? 22 : 10);
          }
        }
      }
    }

    // Update Rooftop AAA & MANPADS (map discovery at <450m + anti-air fire!)
    let lockedNow = false;
    for (let i = 0; i < this.aaSites.length; i++) {
      const aa = this.aaSites[i];
      if (aa.destroyed) continue;
      const distP = Math.hypot(aa.x - player.x, aa.z - player.z);
      if (!aa.discovered && distP <= 450) {
        aa.discovered = true;
        this.pushFeed(`SPOTTED ${aa.name} ON MAP!`, '#ff77dd');
      }
      aa.root && (aa.root.visible = distP < 360);
      aa.group.visible = distP < 380;

      // Target any active airborne jet (player or AI air strike!)
      let airTgt = null, bestD = 360;
      if (this.jets && this.jets.fleet) {
        for (let ji = 0; ji < this.jets.fleet.length; ji++) {
          const j = this.jets.fleet[ji];
          if (j.grounded || j.crashed) continue;
          if (j !== this.jets.active && !j.missionLocked) continue;
          const d = Math.hypot(j.x - aa.x, j.z - aa.z);
          if (d < bestD) { bestD = d; airTgt = j; }
        }
      }

      if (airTgt) {
        aa.head.rotation.y = Math.atan2(airTgt.x - aa.x, airTgt.z - aa.z);
        if (airTgt === this.jets.active) lockedNow = true;
        aa.fireCd -= dt; aa.samCd -= dt;
        if (aa.fireCd <= 0) {
          aa.fireCd = 0.28;
          this._fireEnemyShot(aa.x, aa.y + 1.5, aa.z, airTgt.x + (Math.random() - 0.5) * 18, airTgt.y, airTgt.z + (Math.random() - 0.5) * 18, 'aaa', 175, null);
        }
        if (aa.samCd <= 0 && bestD < 320) {
          aa.samCd = 6.5;
          this._fireEnemyShot(aa.x, aa.y + 1.8, aa.z, airTgt.x, airTgt.y, airTgt.z, 'sam', 95, airTgt);
          if (airTgt === this.jets.active) this.onToast('RWR: MISSILE LAUNCH! POP FLARES!');
        }
      }
    }
    this.rwrWarning = lockedNow;

    // Update AAA / SAM projectiles
    for (let i = 0; i < this.aaShots.length; i++) {
      const s = this.aaShots[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) { s.active = false; s.mesh.visible = false; continue; }

      if (s.kind === 'sam' && s.target && !s.decoyed && !s.target.grounded) {
        _v1.set(s.target.x - s.pos.x, s.target.y - s.pos.y, s.target.z - s.pos.z).normalize();
        s.vel.lerp(_v1.multiplyScalar(96), Math.min(1, dt * 3.2));
        s.trailClock += dt;
        if (s.trailClock > 0.06 && this.jets && this.jets._spawnPuff) {
          s.trailClock = 0;
          this.jets._spawnPuff(s.pos.x, s.pos.y, s.pos.z, 0xf2ece0, 0x77736c, 0.5, 1.8, 0.65, 0, 0.4, 0, 0.5, true);
        }
        if (Math.hypot(s.pos.x - s.target.x, s.pos.y - s.target.y, s.pos.z - s.target.z) < 5.5) {
          s.active = false; s.mesh.visible = false;
          if (this.jets && this.jets.spawnExplosion) this.jets.spawnExplosion(s.pos.x, s.pos.y, s.pos.z, 1.1);
          if (s.target === this.jets.active) {
            s.target.hp -= 120;
            this.onToast('SAM HIT! DEPLOYING EMERGENCY CHAFF');
            if (s.target.hp <= 0 && this.jets._triggerCrash) this.jets._triggerCrash(s.target, 'SHOT DOWN BY ENEMY SAM');
          }
          continue;
        }
      }

      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      _v2.copy(s.pos).add(s.vel);
      s.mesh.lookAt(_v2);
      if (s.pos.y <= getTerrainHeight(s.pos.x, s.pos.z)) {
        s.active = false; s.mesh.visible = false;
      }
    }
  }
}
