import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SECTORS } from './world.js';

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

const PATROLS = [
  { sec: 0, pts: [[-6.2, -36.0], [1.5, -42.0]] },
  { sec: 0, pts: [[11.2, -34.0], [5.8, -44.0]] },
  { sec: 0, pts: [[-4.2, -45.5], [-16.0, -46.5]] },
  { sec: 0, pts: [[16.5, -52.0], [11.2, -36.0]] },
  { sec: 0, pts: [[4.5, -36.5], [-6.2, -38.0]] },
  { sec: 1, pts: [[-228, -118], [-248, -114], [-244, -138]] },
  { sec: 1, pts: [[-242, -136], [-222, -134], [-235, -120]] },
  { sec: 1, pts: [[-214, -112], [-232, -126]] },
  { sec: 2, pts: [[245, -75], [262, -73], [255, -86]] },
  { sec: 2, pts: [[266, -82], [247, -64]] },
  { sec: 2, pts: [[210, 5], [310, 5]] },
  { sec: 2, pts: [[210, 85], [310, 85]] },
  { sec: 2, pts: [[320, -75], [395, -75]] },
  { sec: 2, pts: [[231.2, -96.2, 7.96]] },
  { sec: 2, pts: [[277.2, -51.2, 7.96]] },
  { sec: 3, pts: [[199, -310], [199, -326], [216, -324]] },
  { sec: 3, pts: [[221, -304], [220, -322]] },
  { sec: 3, pts: [[204, -300], [216, -302]] },
  { sec: 4, pts: [[-52, -342], [-38, -342]] },
  { sec: 4, pts: [[-60, -348], [-60, -365]] },
  { sec: 4, pts: [[-30, -348], [-30, -365]] },
  { sec: 4, pts: [[-45, -368], [-45, -348]] },
  { sec: 5, pts: [[-320, -345], [-250, -345]] },
  { sec: 5, pts: [[-276, -326], [-254, -326]] }
];

const SAFE_BASE_R = 19;

function makeCamoTex(base, c1, c2, c3) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, 64, 64);
  const colors = [c1, c2, c3];
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = colors[i % 3]; ctx.globalAlpha = 0.78;
    ctx.beginPath(); ctx.ellipse((i * 23) % 64, (i * 37) % 64, 8 + (i % 7), 3 + (i % 5), (i * 0.6) % Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.14; ctx.fillStyle = '#000'; for (let y = 0; y < 64; y += 4) ctx.fillRect(0, y, 64, 1);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGearTex(base) {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32;
  const ctx = cv.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let i = 0; i < 32; i += 4) { ctx.fillRect(i, 0, 1, 32); ctx.fillRect(0, i, 32, 1); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTex() {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 14);
  g.addColorStop(0, 'rgba(8,10,7,0.48)'); g.addColorStop(1, 'rgba(8,10,7,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(cv);
}

function buildSharedAssets() {
  const shGeo = new THREE.PlaneGeometry(1.1, 1.1); shGeo.rotateX(-Math.PI / 2);
  return {
    uniFriend: new THREE.MeshLambertMaterial({ map: makeCamoTex('#6e5f45', '#524632', '#8a7958', '#3c3426') }),
    uniEnemy: new THREE.MeshLambertMaterial({ map: makeCamoTex('#3a3e37', '#2b2e29', '#4a4337', '#252724') }),
    vestFriend: new THREE.MeshLambertMaterial({ map: makeGearTex('#59503a') }),
    vestEnemy: new THREE.MeshLambertMaterial({ map: makeGearTex('#473b34') }),
    packFriend: new THREE.MeshLambertMaterial({ map: makeGearTex('#4f4936') }),
    packEnemy: new THREE.MeshLambertMaterial({ map: makeGearTex('#3d3830') }),
    helmetFriend: new THREE.MeshPhongMaterial({ map: makeCamoTex('#6b5c42', '#4f4330', '#877656', '#3a3224'), specular: 0x22251e, shininess: 10 }),
    helmetEnemy: new THREE.MeshPhongMaterial({ map: makeGearTex('#353934'), specular: 0x282b27, shininess: 16 }),
    goggles: new THREE.MeshPhongMaterial({ color: 0x1c2224, specular: 0x627074, shininess: 50 }),
    boot: new THREE.MeshLambertMaterial({ color: 0x2c261e }),
    skin: new THREE.MeshLambertMaterial({ color: 0xb18e71 }),
    glove: new THREE.MeshLambertMaterial({ color: 0x2d2a23 }),
    gunMetal: new THREE.MeshPhongMaterial({ color: 0x1f2221, specular: 0x454a46, shininess: 35 }),
    woodStock: new THREE.MeshLambertMaterial({ color: 0x5c3e26 }),
    tab: new THREE.MeshBasicMaterial({ color: 0x6794b8, transparent: true, opacity: 0.72 }),
    flash: new THREE.MeshBasicMaterial({ color: 0xffd584 }),
    aoMat: new THREE.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, depthWrite: false }),
    aoGeo: shGeo,
    thighGeo: new THREE.CylinderGeometry(0.088, 0.074, 0.42, 7),
    calfGeo: new THREE.CylinderGeometry(0.070, 0.058, 0.36, 7),
    bootGeo: new THREE.BoxGeometry(0.115, 0.11, 0.23),
    pelvisGeo: new THREE.BoxGeometry(0.35, 0.16, 0.22),
    torsoGeo: new THREE.CylinderGeometry(0.195, 0.175, 0.48, 8),
    vestGeo: new THREE.BoxGeometry(0.39, 0.38, 0.27),
    pouchGeo: new THREE.BoxGeometry(0.085, 0.14, 0.07),
    packGeo: new THREE.BoxGeometry(0.30, 0.40, 0.19),
    sidePouchGeo: new THREE.BoxGeometry(0.09, 0.24, 0.13),
    neckGeo: new THREE.CylinderGeometry(0.055, 0.068, 0.11, 6),
    headGeo: new THREE.SphereGeometry(0.105, 8, 7),
    helmDomeGeo: new THREE.SphereGeometry(0.125, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62),
    helmRimGeo: new THREE.CylinderGeometry(0.138, 0.144, 0.032, 9, 1, true),
    boonieGeo: new THREE.CylinderGeometry(0.12, 0.21, 0.085, 9),
    goggleGeo: new THREE.BoxGeometry(0.17, 0.06, 0.05),
    armGeo: new THREE.CylinderGeometry(0.058, 0.048, 0.42, 6),
    handGeo: new THREE.BoxGeometry(0.065, 0.07, 0.08),
    flashGeo: new THREE.OctahedronGeometry(0.11, 0),
    tabGeo: new THREE.OctahedronGeometry(0.058, 0),
    legCache: new Map(),
    bodyCache: new Map()
  };
}

function mergeParts(group) {
  const byMat = new Map();
  for (const ch of group.children) {
    if (!ch.isMesh) continue;
    let list = byMat.get(ch.material.uuid);
    if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
    list.items.push(ch);
  }
  const out = [];
  for (const { mat, items } of byMat.values()) {
    const geos = []; let vTotal = 0, iTotal = 0;
    for (const m of items) {
      m.updateMatrix();
      const g = m.geometry.clone(); g.applyMatrix4(m.matrix);
      if (!g.attributes.normal) g.computeVertexNormals();
      const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
      geos.push({ g, cnt, idx }); vTotal += cnt; iTotal += idx ? idx.length : cnt;
    }
    const pos = new Float32Array(vTotal * 3), norm = new Float32Array(vTotal * 3), uv = new Float32Array(vTotal * 2);
    const idxOut = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
    let vOff = 0, iOff = 0;
    for (const it of geos) {
      const { g, cnt, idx } = it;
      pos.set(g.attributes.position.array, vOff * 3); norm.set(g.attributes.normal.array, vOff * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, vOff * 2);
      if (idx) { for (let k = 0; k < idx.length; k++) idxOut[iOff + k] = idx[k] + vOff; iOff += idx.length; }
      else { for (let k = 0; k < cnt; k++) idxOut[iOff + k] = vOff + k; iOff += cnt; }
      vOff += cnt; g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(new THREE.BufferAttribute(idxOut, 1));
    out.push({ geo: merged, mat });
  }
  return out;
}

function createSoldierMesh(team, roleIdx, sh) {
  const isFriend = team === 0;
  const uni = isFriend ? sh.uniFriend : sh.uniEnemy, vest = isFriend ? sh.vestFriend : sh.vestEnemy;
  const pack = isFriend ? sh.packFriend : sh.packEnemy, helm = isFriend ? sh.helmetFriend : sh.helmetEnemy;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const ao = new THREE.Mesh(sh.aoGeo, sh.aoMat); ao.position.y = 0.04; root.add(ao);

  const legKey = isFriend ? 'F' : 'E';
  let legParts = sh.legCache.get(legKey);
  if (!legParts) {
    const tmpLeg = new THREE.Group();
    const thigh = new THREE.Mesh(sh.thighGeo, uni); thigh.position.set(0, -0.20, 0);
    const calf = new THREE.Mesh(sh.calfGeo, uni); calf.position.set(0, -0.54, -0.01);
    const boot = new THREE.Mesh(sh.bootGeo, sh.boot); boot.position.set(0, -0.74, 0.045);
    tmpLeg.add(thigh, calf, boot);
    legParts = mergeParts(tmpLeg);
    sh.legCache.set(legKey, legParts);
  }
  function makeLeg(side) {
    const hip = new THREE.Group(); hip.position.set(side * 0.105, 0.84, 0);
    for (const p of legParts) hip.add(new THREE.Mesh(p.geo, p.mat));
    return hip;
  }
  const legL = makeLeg(-1), legR = makeLeg(1);

  const bodyKey = isFriend ? ('F' + (roleIdx === 0 ? 0 : (roleIdx === 2 ? 2 : 1))) : 'E';
  let bodyParts = sh.bodyCache.get(bodyKey);
  if (!bodyParts) {
    const tmp = new THREE.Group(), tmpGeos = [];
    const addTmp = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, track = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
      tmp.add(m); if (track) tmpGeos.push(geo);
    };
    addTmp(sh.pelvisGeo, uni, 0, 0.86, 0);
    addTmp(sh.torsoGeo, uni, 0, 1.15, 0, 0, 0, 0, 1.06, 1, 0.72);
    addTmp(sh.vestGeo, vest, 0, 1.14, 0.015);
    for (const px of [-0.11, 0, 0.11]) addTmp(sh.pouchGeo, pack, px, 1.03, 0.155);
    addTmp(sh.sidePouchGeo, pack, -0.21, 0.90, -0.04);
    addTmp(sh.packGeo, pack, 0, 1.18, -0.20);
    addTmp(sh.sidePouchGeo, vest, -0.18, 1.13, -0.20);
    addTmp(sh.sidePouchGeo, vest, 0.18, 1.13, -0.20);
    if (isFriend && roleIdx === 0) addTmp(new THREE.CylinderGeometry(0.008, 0.012, 0.85, 4), sh.gunMetal, -0.10, 1.66, -0.22, -0.18, 0, 0, 1, 1, 1, true);
    addTmp(sh.neckGeo, sh.skin, 0, 1.42, 0);
    addTmp(sh.headGeo, sh.skin, 0, 1.52, 0.01, 0, 0, 0, 0.95, 1.08, 1.0);
    if (isFriend && roleIdx === 2) {
      addTmp(sh.boonieGeo, uni, 0, 1.59, 0.01);
      addTmp(new THREE.CylinderGeometry(0.105, 0.115, 0.09, 8), uni, 0, 1.64, 0.01, 0, 0, 0, 1, 1, 1, true);
    } else {
      addTmp(sh.helmDomeGeo, helm, 0, 1.55, 0.005, 0, 0, 0, 1.0, 1.04, 1.06);
      addTmp(sh.helmRimGeo, helm, 0, 1.56, 0.005);
      if (isFriend) addTmp(sh.goggleGeo, sh.goggles, 0, 1.59, 0.125, -0.18);
    }
    addTmp(sh.armGeo, uni, 0.23, 1.21, 0.13, 1.18, 0, -0.18);
    addTmp(sh.armGeo, uni, -0.10, 1.20, 0.24, 1.22, -0.45, 0.22);
    addTmp(sh.handGeo, sh.glove, 0.19, 1.15, 0.30);
    addTmp(sh.handGeo, sh.glove, 0.10, 1.15, 0.44);

    // Weapon parts baked in body space (gun offset 0.18, 1.16, 0.30)
    addTmp(new THREE.BoxGeometry(0.048, 0.068, 0.28), sh.gunMetal, 0.18, 1.16, 0.30, 0, 0, 0, 1, 1, 1, true);
    addTmp(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), isFriend ? sh.glove : sh.woodStock, 0.18, 1.17, 0.54, Math.PI / 2, 0, 0, 1, 1, 1, true);
    addTmp(new THREE.CylinderGeometry(0.01, 0.011, 0.28, 5), sh.gunMetal, 0.18, 1.172, 0.72, Math.PI / 2, 0, 0, 1, 1, 1, true);
    addTmp(new THREE.BoxGeometry(0.04, 0.08, 0.22), isFriend ? sh.glove : sh.woodStock, 0.18, 1.145, 0.08, 0, 0, 0, 1, 1, 1, true);
    addTmp(new THREE.BoxGeometry(0.028, 0.13, 0.05), sh.gunMetal, 0.18, 1.08, 0.37, isFriend ? -0.15 : -0.35, 0, 0, 1, 1, 1, true);
    if (isFriend) addTmp(new THREE.BoxGeometry(0.032, 0.035, 0.14), sh.gunMetal, 0.18, 1.21, 0.30, 0, 0, 0, 1, 1, 1, true);

    bodyParts = mergeParts(tmp);
    for (const g of tmpGeos) g.dispose();
    sh.bodyCache.set(bodyKey, bodyParts);
  }
  for (const p of bodyParts) body.add(new THREE.Mesh(p.geo, p.mat));

  const flash = new THREE.Mesh(sh.flashGeo, sh.flash); flash.position.set(0.18, 1.172, 0.88); flash.visible = false; body.add(flash);
  let tag = null;
  if (isFriend) { tag = new THREE.Mesh(sh.tabGeo, sh.tab); tag.position.set(0, 1.94, 0); body.add(tag); }
  body.add(legL, legR);
  return { root, body, legL, legR, flash, tag, ao };
}

export class SquadManager {
  constructor(scene, world, audio, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.cb = callbacks;
    this.vehicles = null; this.shared = buildSharedAssets();
    this.units = []; this.order = 'FOLLOW'; this.attackSectorIdx = 0;
    this.moveTarget = { x: 0, z: -28 }; this.wave = 1; this.reinforceTimer = 0;
    this.baseAggroTimer = 0;

    this.secStates = SECTORS.map(s => ({
      id: s.id, name: s.name, x: s.fx, z: s.fz, capR: s.capR,
      capture: s.initCap, owner: s.initOwner, contested: false
    }));

    this.orderRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 16),
      new THREE.MeshBasicMaterial({ color: 0x9ec4e0, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    this.orderRing.rotation.x = -Math.PI / 2; this.orderRing.visible = false; this.ringTimer = 0;
    scene.add(this.orderRing);

    this.bullets = [];
    const bGeo = new THREE.BoxGeometry(0.028, 0.028, 0.85);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xd9ecff });
    const eMat = new THREE.MeshBasicMaterial({ color: 0xffc68a });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(bGeo, eMat); m.visible = false; scene.add(m);
      this.bullets.push({ active: false, team: 1, suppressed: false, mesh: m, fMat, eMat, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 });
    }

    this._spawnFireteam();
    this._spawnAllEnemies();
    for (let i = 0; i < this.secStates.length; i++) this._updateFlagVisual(i);
  }

  _spawnFireteam() {
    const offsets = [
      { name: '1-2', x: -3.2, z: -3.5, fx: -4.0, fz: -3.6 },
      { name: '1-3', x: 3.2, z: -3.5, fx: 4.0, fz: -3.6 },
      { name: '1-4', x: 0.2, z: -5.6, fx: 0.0, fz: -6.2 }
    ];
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i], parts = createSoldierMesh(0, i, this.shared), y = getWalkHeight(o.x, o.z);
      parts.root.position.set(o.x, y, o.z); this.scene.add(parts.root);
      this.units.push({
        team: 0, name: o.name, slot: i, inVehicle: null, ...parts,
        x: o.x, y, z: o.z, yaw: Math.PI, hp: 100, alive: true, downTimer: 0, reviveProg: 0,
        formX: o.fx, formZ: o.fz, goalX: o.x, goalZ: o.z, holdX: o.x, holdZ: o.z,
        target: null, sup: 0, crouch: 0, aiTimer: i * 0.08, fireCd: 0.5 + i * 0.2, burst: 0, flashTimer: 0, walkPhase: 0, lastCall: -10
      });
    }
  }

  _spawnAllEnemies() {
    for (let i = 0; i < PATROLS.length; i++) {
      const p = PATROLS[i], pt = p.pts[0], sx = pt[0], sz = pt[1];
      const sy = pt[2] !== undefined ? pt[2] : getWalkHeight(sx, sz);
      const parts = createSoldierMesh(1, i, this.shared);
      parts.root.position.set(sx, sy, sz); this.scene.add(parts.root);
      this.units.push({
        team: 1, name: 'EDF-' + (i + 1), slot: i, sec: p.sec, inVehicle: null,
        patrol: p.pts, pIdx: 1 % p.pts.length, isRoof: pt[2] !== undefined, ...parts,
        x: sx, y: sy, z: sz, yaw: 0, hp: 100, alive: true, downTimer: 0,
        goalX: sx, goalZ: sz, holdX: sx, holdZ: sz, target: null, sup: 0, crouch: 0,
        aiTimer: (i * 0.06) % 0.25, fireCd: 0.9 + Math.random() * 1.1, burst: 0, flashTimer: 0, walkPhase: 0, pingTimer: 0
      });
    }
  }

  _respawnReinforcements(targetSecIdx) {
    const s = SECTORS[targetSecIdx];
    const dead = this.units.filter(u => u.team === 1 && !u.alive && !u.isRoof).slice(0, 5);
    for (let i = 0; i < dead.length; i++) {
      const u = dead[i], ang = (i / Math.max(1, dead.length)) * Math.PI * 2;
      u.x = s.fx + Math.cos(ang) * 75; u.z = s.fz - Math.abs(Math.sin(ang)) * 65; u.y = getWalkHeight(u.x, u.z);
      u.goalX = s.fx + (i - 2) * 3; u.goalZ = s.fz;
      u.hp = 100; u.alive = true; u.downTimer = 0; u.sup = 0; u.crouch = 0; u.sec = targetSecIdx;
      u.root.visible = true; u.body.rotation.x = 0; u.body.position.y = 0; u.ao.visible = true;
      u.root.position.set(u.x, u.y, u.z);
    }
  }

  setOrder(ord, tx, tz, px, pz) {
    this.order = ord;
    if (ord === 'MOVE' && tx !== undefined) {
      this.moveTarget.x = tx; this.moveTarget.z = tz;
      this.orderRing.position.set(tx, getWalkHeight(tx, tz) + 0.14, tz);
      this.orderRing.visible = true; this.ringTimer = 4.0;
    } else if (ord === 'HOLD') {
      for (const u of this.units) if (u.team === 0 && u.alive && !u.inVehicle) { u.holdX = u.x; u.holdZ = u.z; }
    } else if (ord === 'ATTACK') {
      let best = 0, bd = 9999;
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
    this.baseAggroTimer = 0;
    if (this.units.filter(u => u.team === 0 && u.alive).length === 0) {
      for (const u of this.units) {
        if (u.team !== 0) continue;
        u.inVehicle = null; u.x = px + u.formX; u.z = pz + u.formZ; u.y = getWalkHeight(u.x, u.z);
        u.hp = 100; u.alive = true; u.downTimer = 0; u.reviveProg = 0;
        u.body.rotation.x = 0; u.body.position.y = 0; u.ao.visible = true; u.root.visible = true;
        u.root.position.set(u.x, u.y, u.z);
      }
    }
    this.order = 'FOLLOW';
  }

  _playRadio(high) {
    const ctx = this.audio.ctx; if (!ctx || this.audio.muted) return;
    const t = ctx.currentTime, osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(high ? 920 : 620, t); osc.frequency.setValueAtTime(high ? 1180 : 520, t + 0.055);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.15);
  }

  _playAiShot(dist) {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted || dist > 190) return;
    const vol = Math.max(0.02, 0.24 / (1 + dist * 0.045));
    const t = ctx.currentTime + Math.min(0.45, dist / 340);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.max(240, 820 - dist * 3.5); bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.15);
  }

  _playSnap() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.24, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    s.connect(hp); hp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.065);
  }

  _hasLOS(x1, y1, z1, x2, y2, z2) {
    const d = Math.hypot(x2 - x1, z2 - z1); if (d < 1.5) return true;
    const cols = this.world.queryColliders ? this.world.queryColliders(x1, z1, x2, z2) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (intersectRayAABB(x1, y1, z1, x2, y2, z2, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ)) return false;
    }
    return true;
  }

  _resolveUnitCol(x, z, footY) {
    let nx = Math.max(-1920, Math.min(1920, x)), nz = Math.max(-1920, Math.min(1920, z));
    const rad = 0.45;
    const cols = this.world.queryColliders ? this.world.queryColliders(nx, nz, 1.5) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (footY > c.maxY - 0.1 || footY + 1.4 < c.minY) continue;
      if (nx + rad < c.minX || nx - rad > c.maxX || nz + rad < c.minZ || nz - rad > c.maxZ) continue;
      const cx = Math.max(c.minX, Math.min(nx, c.maxX)), cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
      const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        const d = Math.sqrt(d2);
        if (d > 0.001) { nx += (dx / d) * (rad - d); nz += (dz / d) * (rad - d); }
        else nz = c.maxZ + rad;
      }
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
    const vx = (dx / d + (Math.random() - 0.5) * spread) * 210;
    const vy = (dy / d + (Math.random() - 0.5) * spread) * 210;
    const vz = (dz / d + (Math.random() - 0.5) * spread) * 210;
    b.active = true; b.team = u.team; b.suppressed = false; b.life = 1.1;
    b.pos.set(ox, oy, oz); b.vel.set(vx, vy, vz);
    b.mesh.material = u.team === 0 ? b.fMat : b.eMat;
    b.mesh.position.copy(b.pos); b.mesh.lookAt(ox + vx, oy + vy, oz + vz); b.mesh.visible = true;
    u.flash.visible = true; u.flashTimer = 0.05;
    if (u.team === 1) u.pingTimer = 4.0;
    this._playAiShot(Math.hypot(u.x - px, u.z - pz));
  }

  checkPlayerBulletHit(x0, y0, z0, x1, y1, z1, px, pz) {
    for (const u of this.units) {
      if (!u.alive || u.team === 0 || u.inVehicle) continue;
      if (Math.hypot(u.x - x0, u.z - z0) > 120 && Math.hypot(u.x - x1, u.z - z1) > 120) continue;
      const hMax = u.crouch > 0.4 ? 1.25 : 1.72;
      for (let s = 0.2; s <= 1.0; s += 0.2) {
        const sx = x0 + (x1 - x0) * s, sy = y0 + (y1 - y0) * s, sz = z0 + (z1 - z0) * s;
        if (Math.hypot(sx - u.x, sz - u.z) < 0.42 && sy >= u.y && sy <= u.y + hMax) {
          const head = sy > u.y + (u.crouch > 0.4 ? 0.92 : 1.32);
          u.hp -= head ? 100 : 38; u.sup = 1.0; this.baseAggroTimer = 8.0;
          const dist = Math.round(Math.hypot(u.x - px, u.z - pz));
          if (u.hp <= 0) { u.alive = false; u.downTimer = 20; return { hit: true, kill: true, head, dist, x: sx, y: sy, z: sz }; }
          return { hit: true, kill: false, head, dist, x: sx, y: sy, z: sz };
        }
      }
    }
    return null;
  }

  _updateFlagVisual(idx) {
    const fl = this.world.sectorFlags[idx], st = this.secStates[idx]; if (!fl || !st) return;
    fl.mesh.position.y = fl.baseY + 2.2 + Math.abs(st.capture) * 5.0;
    if (st.capture > 0.18) fl.mesh.material.color.setHex(0x3b5873);
    else if (st.capture < -0.18) fl.mesh.material.color.setHex(0x7d3830);
    else fl.mesh.material.color.setHex(0x9a947c);
  }

  getHudSummary(px, pz) {
    let squadDots = '';
    for (const u of this.units) if (u.team === 0) squadDots += u.alive ? (u.inVehicle ? '◆ ' : '● ') : '○ ';
    const enemies = this.units.filter(u => u.team === 1 && u.alive).length;
    const held = this.secStates.filter(s => s.owner === 1).length;
    let focus = this.secStates[0], bestD = 9999;
    for (const st of this.secStates) { const d = Math.hypot(px - st.x, pz - st.z); if (d < bestD) { bestD = d; focus = st; } }
    return {
      squadDots: squadDots.trim(), enemies, held, totalSec: this.secStates.length,
      focusId: focus.id, focusName: focus.name, focusDist: Math.round(bestD),
      capture: focus.capture, owner: focus.owner, contested: focus.contested
    };
  }

  getMapState() {
    return {
      sectors: this.secStates,
      friends: this.units.filter(u => u.team === 0).map(u => ({ x: u.x, z: u.z, alive: u.alive })),
      contacts: this.units.filter(u => u.team === 1 && u.alive && u.pingTimer > 0).map(u => ({ x: u.x, z: u.z }))
    };
  }

  update(dt, simTime, player, combatActive, playerInVeh) {
    if (this.ringTimer > 0) {
      this.ringTimer -= dt;
      if (this.ringTimer <= 0) this.orderRing.visible = false;
      else this.orderRing.material.opacity = Math.min(0.75, this.ringTimer * 0.4);
    }
    if (player.flashTimer > 0) this.baseAggroTimer = 8.0;
    else if (this.baseAggroTimer > 0) this.baseAggroTimer -= dt;
    const playerSafeInBase = Math.hypot(player.x, player.z) < SAFE_BASE_R && this.baseAggroTimer <= 0;

    for (const u of this.units) {
      if (u.flashTimer > 0) { u.flashTimer -= dt; if (u.flashTimer <= 0) u.flash.visible = false; }
      if (u.pingTimer > 0) u.pingTimer -= dt;
      if (u.inVehicle) { u.ao.visible = false; u.legL.rotation.x = -1.25; u.legR.rotation.x = -1.25; continue; }

      if (!u.alive) {
        u.ao.visible = false;
        u.body.rotation.x += (-1.52 - u.body.rotation.x) * Math.min(1, dt * 10);
        u.body.position.y += (0.14 - u.body.position.y) * Math.min(1, dt * 10);
        if (u.tag) u.tag.visible = false;
        if (u.team === 1) { u.downTimer -= dt; if (u.downTimer <= 0) u.root.visible = false; }
        else if (combatActive && !playerInVeh && Math.hypot(player.x - u.x, player.z - u.z) < 3.2) {
          u.reviveProg += dt;
          if (u.reviveProg > 2.2) {
            u.alive = true; u.hp = 75; u.reviveProg = 0; u.sup = 0;
            u.body.rotation.x = 0; u.body.position.y = 0; u.ao.visible = true; if (u.tag) u.tag.visible = true;
            this._playRadio(true); this.cb.onToast(u.name + ' BACK IN FIGHT');
          }
        }
        continue;
      }

      u.ao.visible = true; if (u.tag) u.tag.visible = true;
      u.sup = Math.max(0, u.sup - dt * 0.28); if (u.fireCd > 0) u.fireCd -= dt;
      const distToPlayer = Math.hypot(u.x - player.x, u.z - player.z);
      u.root.visible = distToPlayer < 260;

      if (!combatActive) { u.root.position.set(u.x, u.y, u.z); u.root.rotation.y = u.yaw; continue; }

      if (u.team === 1 && distToPlayer > 215 && u.patrol && !u.isRoof) {
        const pt = u.patrol[u.pIdx], gx = pt[0] - u.x, gz = pt[1] - u.z, gd = Math.hypot(gx, gz);
        if (gd < 2.2) u.pIdx = (u.pIdx + 1) % u.patrol.length;
        else { u.x += (gx / gd) * 1.9 * dt; u.z += (gz / gd) * 1.9 * dt; u.y = getWalkHeight(u.x, u.z); }
        continue;
      }

      u.aiTimer -= dt;
      if (u.aiTimer <= 0) {
        u.aiTimer = 0.26 + Math.random() * 0.08;
        let bestTgt = null, bestD = u.isRoof ? 115 : 88;
        const myEye = u.y + 1.45;
        const unitInSafeBase = Math.hypot(u.x, u.z) < SAFE_BASE_R && this.baseAggroTimer <= 0;

        if (u.team === 1 && player.alive && !playerSafeInBase && distToPlayer < bestD) {
          if (this._hasLOS(u.x, myEye, u.z, player.x, player.y + (playerInVeh ? 1.5 : player.curEye), player.z)) {
            bestD = distToPlayer;
            bestTgt = { isPlayer: true, x: player.x, y: player.y + (playerInVeh ? 1.2 : player.curEye * 0.78), z: player.z };
          }
        }
        if (!(u.team === 0 && unitInSafeBase)) {
          for (const o of this.units) {
            if (!o.alive || o.team === u.team || o.inVehicle) continue;
            if (o.team === 0 && Math.hypot(o.x, o.z) < SAFE_BASE_R && this.baseAggroTimer <= 0) continue;
            const d = Math.hypot(o.x - u.x, o.z - u.z);
            if (d < bestD && this._hasLOS(u.x, myEye, u.z, o.x, o.y + 1.35, o.z)) {
              bestD = d; bestTgt = { isPlayer: false, x: o.x, y: o.y + 1.05, z: o.z };
            }
          }
        }
        u.target = bestTgt;

        if (u.team === 0) {
          if (this.order === 'FOLLOW') {
            const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
            u.goalX = player.x + c * u.formX + s * (-u.formZ);
            u.goalZ = player.z - s * u.formX + c * (-u.formZ);
          } else if (this.order === 'HOLD') { u.goalX = u.holdX; u.goalZ = u.holdZ; }
          else if (this.order === 'MOVE') {
            u.goalX = this.moveTarget.x + (u.slot - 1) * 2.8;
            u.goalZ = this.moveTarget.z + (u.slot === 2 ? -2.2 : 0.8);
          } else if (this.order === 'ATTACK') {
            const st = SECTORS[this.attackSectorIdx];
            const cov = this._nearestCover(st.fx + (u.slot - 1) * 5, st.fz + 2, 16, this.attackSectorIdx);
            u.goalX = cov ? cov[0] : st.fx + (u.slot - 1) * 3.5;
            u.goalZ = cov ? cov[1] : st.fz;
          }
          if (bestTgt && simTime - u.lastCall > 18) { u.lastCall = simTime; this.cb.onToast(u.name + ': CONTACT!'); }
        } else if (!u.isRoof) {
          if (u.sup > 0.45) {
            const cov = this._nearestCover(u.x, u.z, 12, u.sec || 0);
            if (cov) { u.goalX = cov[0]; u.goalZ = cov[1]; }
          } else if (u.patrol && !u.target) {
            const pt = u.patrol[u.pIdx];
            if (Math.hypot(pt[0] - u.x, pt[1] - u.z) < 2.2) u.pIdx = (u.pIdx + 1) % u.patrol.length;
            u.goalX = pt[0]; u.goalZ = pt[1];
          }
        }
      }

      const gx = u.goalX - u.x, gz = u.goalZ - u.z, gDist = Math.hypot(gx, gz);
      const wantCrouch = (u.sup > 0.35) || (u.team === 0 && !playerInVeh && player.stance > 0 && this.order === 'FOLLOW' && gDist < 2.2) || (u.target && gDist < 1.2);
      u.crouch += ((wantCrouch ? 1 : 0) - u.crouch) * Math.min(1, dt * 7);

      let moveSpd = 0;
      if (!u.isRoof && gDist > 1.1) {
        moveSpd = gDist > 14 ? 4.4 : (u.crouch > 0.4 ? 1.8 : 2.8);
        [u.x, u.z] = this._resolveUnitCol(u.x + (gx / gDist) * moveSpd * dt, u.z + (gz / gDist) * moveSpd * dt, u.y);
        u.y = this.world.getFloorHeight ? Math.max(getWalkHeight(u.x, u.z), this.world.getFloorHeight(u.x, u.z, u.y)) : getWalkHeight(u.x, u.z);
        u.walkPhase += dt * (moveSpd * 3.1);
      }

      let wantYaw = u.target ? Math.atan2(u.target.x - u.x, u.target.z - u.z) : (gDist > 1.1 ? Math.atan2(gx, gz) : u.yaw);
      let diff = wantYaw - u.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      u.yaw += diff * Math.min(1, dt * 8);

      if (u.target && Math.abs(diff) < 0.38 && u.fireCd <= 0) {
        this._fireAiBullet(u, u.target.x, u.target.y, u.target.z, player.x, player.z);
        u.burst++;
        if (u.burst >= 2 + (u.slot % 2)) { u.burst = 0; u.fireCd = (u.team === 0 ? 1.05 : 1.35) + Math.random() * 1.1 + u.sup * 0.6; }
        else u.fireCd = 0.16 + Math.random() * 0.08;
      }

      u.root.position.set(u.x, u.y, u.z); u.root.rotation.y = u.yaw;
      u.body.position.y = -u.crouch * 0.30;
      const swing = moveSpd > 0.2 ? Math.sin(u.walkPhase) * 0.48 : 0;
      u.legL.rotation.x = swing; u.legR.rotation.x = -swing;
    }

    for (const b of this.bullets) {
      if (!b.active) continue;
      b.life -= dt; if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
      const px0 = b.pos.x, py0 = b.pos.y, pz0 = b.pos.z;
      b.vel.y -= 9.81 * dt; b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);

      if (this.world.hitWindow) this.world.hitWindow(px0, py0, pz0, b.pos.x, b.pos.y, b.pos.z);

      let hit = false;
      let hitT = 1.0;

      if (this.vehicles && this.vehicles.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, 14, b.team === 1)) hit = true;

      if (!hit && b.team === 1 && player.alive && !playerInVeh) {
        const sx = b.pos.x - px0, sy = b.pos.y - py0, sz = b.pos.z - pz0;
        const segLen2 = sx * sx + sy * sy + sz * sz || 1;
        const headY = player.y + player.curEye;
        const t = Math.max(0, Math.min(1, ((player.x - px0) * sx + (headY - py0) * sy + (player.z - pz0) * sz) / segLen2));
        const cx = px0 + sx * t, cy = py0 + sy * t, cz = pz0 + sz * t;
        const dFlat = Math.hypot(cx - player.x, cz - player.z);
        const dHead = Math.hypot(cx - player.x, cy - headY, cz - player.z);
        if (dFlat < 0.46 && cy >= player.y && cy <= headY + 0.22) { this.cb.onPlayerHit(19); hit = true; }
        else if (!b.suppressed && dHead < 4.5) { b.suppressed = true; this._playSnap(); this.cb.onPlayerSuppress(0.18 + (1 - dHead / 4.5) * 0.28); }
      }

      if (!hit) {
        for (const u of this.units) {
          if (!u.alive || u.team === b.team || u.inVehicle) continue;
          if (Math.hypot(b.pos.x - u.x, b.pos.z - u.z) < 0.52 && b.pos.y >= u.y && b.pos.y <= u.y + 1.7) {
            u.hp -= u.team === 0 ? 15 : 22; u.sup = 0.85;
            if (u.hp <= 0) {
              u.alive = false; u.downTimer = 20;
              if (u.team === 0) { this._playRadio(false); this.cb.onToast(u.name + ' DOWN! MOVE CLOSE TO REVIVE'); }
            }
            hit = true; break;
          }
        }
      }

      if (!hit) {
        const cols = this.world.queryColliders ? this.world.queryColliders(px0, pz0, b.pos.x, b.pos.z) : this.world.colliders;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          const res = intersectRayAABB(px0, py0, pz0, b.pos.x, b.pos.y, b.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
          if (res && res.t < hitT) { hitT = res.t; hit = true; }
        }
      }

      if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) hit = true;

      if (hit) {
        if (b.team === 1 && !b.suppressed && player.alive && !playerInVeh && Math.hypot(b.pos.x - player.x, b.pos.z - player.z) < 4.2) {
          this.cb.onPlayerSuppress(0.14);
        }
        b.active = false; b.mesh.visible = false;
      }
    }

    if (combatActive) {
      for (let i = 0; i < this.secStates.length; i++) {
        const st = this.secStates[i];
        let blue = 0, red = 0;
        if (player.alive && Math.hypot(player.x - st.x, player.z - st.z) < st.capR) blue++;
        for (const u of this.units) {
          if (!u.alive) continue;
          if (Math.hypot(u.x - st.x, u.z - st.z) < st.capR) { if (u.team === 0) blue++; else red++; }
        }
        st.contested = blue > 0 && red > 0;
        if (!st.contested && blue !== red) {
          const prev = st.owner;
          st.capture = Math.max(-1, Math.min(1, st.capture + (blue - red) * 0.055 * dt));
          if (st.capture >= 0.99) {
            st.owner = 1;
            if (prev !== 1) { this._playRadio(true); this.cb.onToast('SECTOR ' + st.id + ' ' + st.name + ' CAPTURED!'); }
          } else if (st.capture <= -0.99) st.owner = -1;
          else if (Math.abs(st.capture) < 0.15) st.owner = 0;
          this._updateFlagVisual(i);
        }
      }
      this.reinforceTimer += dt;
      if (this.reinforceTimer > 38) {
        this.reinforceTimer = 0;
        const ownedIdx = this.secStates.findIndex(s => s.owner === 1);
        if (ownedIdx >= 0) { this._respawnReinforcements(ownedIdx); this.wave++; }
      }
    }
  }
}
