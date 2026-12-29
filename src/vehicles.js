import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, BRIDGES } from './world.js';

// Continuous Ray-AABB Slab algorithm (prevents shells from tunnelling through walls)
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

function mergeStaticGroup(group, disposeSrc = true, bakeSingle = false) {
  const byMat = new Map(), toRemove = [];
  for (const ch of group.children) {
    if (!ch.isMesh || ch.userData.dynamic || ch.material.transparent || Array.isArray(ch.material)) continue;
    let list = byMat.get(ch.material.uuid);
    if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
    list.items.push(ch); toRemove.push(ch);
  }
  for (const m of toRemove) group.remove(m);
  for (const { mat, items } of byMat.values()) {
    if (!bakeSingle && items.length === 1) { group.add(items[0]); continue; }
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
    group.add(new THREE.Mesh(merged, mat));
    if (disposeSrc) for (const it of items) it.geometry.dispose();
  }
}

function makeArmorBundle(baseHex, streakHex, dirtHex = '#4b3e2e', shin = 14) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const bcv = document.createElement('canvas'); bcv.width = 128; bcv.height = 128;
  const bctx = bcv.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = streakHex;
  for (let i = 0; i < 28; i++) {
    ctx.globalAlpha = 0.20 + (i % 4) * 0.05;
    ctx.beginPath();
    ctx.ellipse((i * 45) % 256, (i * 69) % 256, 31 + (i % 24), 14 + (i % 13), i * 0.61, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.14;
  for (let i = 0; i < 900; i++) {
    const x = (i * 49) % 256, y = (i * 33) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#111410' : (i % 3 === 1 ? '#d8d0ba' : '#2e3026');
    ctx.fillRect(x, y, i % 13 === 0 ? 4 : 2, i % 17 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 0.42; ctx.strokeStyle = '#121510'; ctx.lineWidth = 2;
  bctx.strokeStyle = '#282828'; bctx.lineWidth = 1.5;
  for (const p of [2, 128]) {
    ctx.strokeRect(p, p, 124, 124); ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
    bctx.strokeRect(p / 2, p / 2, 62, 62); bctx.beginPath(); bctx.moveTo(0, p / 2); bctx.lineTo(128, p / 2); bctx.moveTo(p / 2, 0); bctx.lineTo(p / 2, 128); bctx.stroke();
  }
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#181a15'; bctx.fillStyle = '#e0e0e0';
  for (let p = 10; p < 256; p += 16) for (const ry of [7, 122, 134, 249]) { ctx.fillRect(p, ry, 2, 2); bctx.fillRect(p * 0.5, ry * 0.5, 1.5, 1.5); }
  ctx.globalAlpha = 1;
  const mg = ctx.createLinearGradient(0, 155, 0, 256);
  mg.addColorStop(0, 'rgba(75,62,46,0)'); mg.addColorStop(0.65, dirtHex + '40'); mg.addColorStop(1, dirtHex + '88');
  ctx.fillStyle = mg; ctx.fillRect(0, 155, 256, 101);
  ctx.fillStyle = 'rgba(18,20,16,0.16)';
  for (let i = 0; i < 14; i++) ctx.fillRect((i * 37) % 256, (i * 29) % 120, 2, 14 + (i % 22));
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: new THREE.CanvasTexture(bcv), bumpScale: 0.042, specular: 0x3b3f36, shininess: shin });
}

function makeStencilDecal(text) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = 'rgba(218,214,196,0.72)'; ctx.font = 'bold 34px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 34);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 65; i++) ctx.fillRect((i * 29) % 128, (i * 19) % 64, 3, 2);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
}

function makeTireMat() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#1b1c19'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#473e31'; ctx.fillRect(0, y + 10, 128, 6);
    ctx.fillStyle = '#242522';
    ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(58, y + 6); ctx.lineTo(58, y + 12); ctx.lineTo(2, y + 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(126, y + 3); ctx.lineTo(70, y + 9); ctx.lineTo(70, y + 15); ctx.lineTo(126, y + 10); ctx.fill();
  }
  const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 2); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 0.065, specular: 0x181816, shininess: 5 });
}

function makeTrackTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#1c1b18'; ctx.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) { ctx.fillStyle = '#454036'; ctx.fillRect(x + 1, 2, 5, 60); ctx.fillStyle = '#161614'; ctx.fillRect(x + 2, 16, 4, 9); ctx.fillRect(x + 2, 39, 4, 9); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(7, 1); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDashTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#1d211c'; ctx.fillRect(0, 0, 128, 48);
  for (const gx of [22, 52, 82]) { ctx.fillStyle = '#0b0e0b'; ctx.beginPath(); ctx.arc(gx, 24, 11, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#7e9074'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = '#e0ae5c'; ctx.beginPath(); ctx.moveTo(gx, 24); ctx.lineTo(gx + 6, 17); ctx.stroke(); }
  ctx.fillStyle = '#3f7c42'; ctx.fillRect(104, 14, 10, 6); ctx.fillStyle = '#a83c30'; ctx.fillRect(104, 24, 10, 6); ctx.fillStyle = '#c49b3f'; ctx.fillRect(104, 34, 10, 5);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAOTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 8, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(8,10,7,0.72)'); g.addColorStop(0.6, 'rgba(10,12,8,0.36)'); g.addColorStop(1.0, 'rgba(10,12,8,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

function makeGrilleTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#121511'; ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#353a2f'; for (let x = 2; x < 64; x += 8) ctx.fillRect(x, 2, 3, 28);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCanvasTarpMat() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#535840'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < 64; y += 16) ctx.fillRect(0, y, 64, 2);
  ctx.fillStyle = 'rgba(255,250,220,0.06)'; for (let y = 6; y < 64; y += 16) ctx.fillRect(0, y, 64, 4);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
}

function makeFlashGroup(size) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); p2.rotation.y = Math.PI / 2;
  const p3 = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.78, size * 0.78), mat); p3.rotation.x = Math.PI / 2;
  g.add(p1, p2, p3); g.visible = false; return g;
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

function extrudeSide(pts, width, bev = 0.045) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

function makeWheel(radius, width, matTire, matSidewall, matRim, matMetal, cache) {
  const key = radius + '_' + width;
  let parts = cache ? cache.get(key) : null;
  if (!parts) {
    const tmp = new THREE.Group();
    const tube = Math.min(radius * 0.145, width * 0.22), treadW = Math.max(0.1, width - tube * 1.45);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, treadW, 18), matTire); tire.rotation.z = Math.PI / 2; tmp.add(tire);
    const torGeo = new THREE.TorusGeometry(radius - tube, tube, 7, 18); torGeo.rotateY(Math.PI / 2);
    for (const sgn of [-1, 1]) { const sh = new THREE.Mesh(torGeo, matSidewall); sh.position.x = sgn * (width * 0.5 - tube); tmp.add(sh); }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 0.78, 12), matRim); rim.rotation.z = Math.PI / 2; tmp.add(rim);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.51, radius * 0.045, 5, 12), matMetal); lip.rotation.y = Math.PI / 2;
    for (const sgn of [-1, 1]) { const lr = lip.clone(); lr.position.x = sgn * (width * 0.41); tmp.add(lr); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.23, radius * 0.26, width * 0.9, 8), matMetal); hub.rotation.z = Math.PI / 2; tmp.add(hub);
    const lugGeo = new THREE.BoxGeometry(0.03, radius * 0.075, radius * 0.075);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, ly = Math.sin(a) * radius * 0.36, lz = Math.cos(a) * radius * 0.36;
      for (const sgn of [-1, 1]) { const l = new THREE.Mesh(lugGeo, matMetal); l.position.set(sgn * (width * 0.41), ly, lz); tmp.add(l); }
    }
    mergeStaticGroup(tmp, true, true);
    parts = tmp.children.map(m => ({ geo: m.geometry, mat: m.material }));
    if (cache) cache.set(key, parts);
  }
  const grp = new THREE.Group();
  for (const p of parts) grp.add(new THREE.Mesh(p.geo, p.mat));
  return grp;
}

function addHeadlights(root, positions, beamLen, shared, cage = true) {
  const bulbs = [], beams = [];
  const bezelGeo = new THREE.CylinderGeometry(0.115, 0.125, 0.09, 10); bezelGeo.rotateX(Math.PI / 2);
  const bGeo = new THREE.CylinderGeometry(0.082, 0.092, 0.07, 10); bGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(beamLen * 0.28, beamLen, 10, 1, true);
  coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -beamLen * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, y, z] of positions) {
    const bez = new THREE.Mesh(bezelGeo, shared.metal); bez.position.set(x, y, z + 0.02); root.add(bez);
    const bm = new THREE.Mesh(bGeo, shared.lampOff.clone()); bm.position.set(x, y, z - 0.01); bm.userData.dynamic = true; root.add(bm); bulbs.push(bm);
    if (cage) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.11), shared.metal); hood.position.set(x, y + 0.11, z - 0.05); root.add(hood);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.06), shared.metal); bot.position.set(x, y - 0.10, z - 0.06); root.add(bot);
    }
    const cone = new THREE.Mesh(coneGeo, beamMat); cone.position.set(x, y - 0.1, z - 0.1); cone.rotation.x = 0.08; cone.visible = false; cone.userData.dynamic = true; root.add(cone); beams.push(cone);
  }
  return { bulbs, beams };
}

function addDecal(parent, text, x, y, z, ry, w = 0.72, h = 0.36) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), makeStencilDecal(text));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
}

function buildVehicleMesh(type, shared) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wheels = []; let steerWheel = null, turret = null, gunPivot = null, barrelRecoil = null, muzzleFlash = null, trackTex = null;
  let lights = { bulbs: [], beams: [] };
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const addAO = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shared.aoMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; root.add(m); };

  if (type === 'jeep') {
    addAO(3.0, 5.2); add(new THREE.BoxGeometry(1.94, 0.28, 4.0), shared.oliveDark, 0, 0.60, 0);
    for (const az of [-1.32, 1.32]) {
      add(new THREE.CylinderGeometry(0.068, 0.068, 1.98, 6), shared.metal, 0, 0.45, az, root).rotation.z = Math.PI / 2;
      add(new THREE.SphereGeometry(0.12, 6, 6), shared.metal, 0, 0.45, az, root);
      for (const sgn of [-1, 1]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 5), shared.metal, sgn * 0.72, 0.64, az, root);
    }
    add(extrudeSide([[0.22, 0.76], [1.96, 0.76], [1.96, 1.18], [0.22, 1.28]], 1.96), shared.olive, 0, 0, 0);
    add(new THREE.BoxGeometry(0.95, 0.05, 0.68), shared.grille, 0, 1.25, -1.20);
    add(new THREE.BoxGeometry(1.16, 0.30, 0.07), shared.grille, 0, 1.00, -2.01);
    add(new THREE.BoxGeometry(2.14, 0.22, 0.28), shared.metal, 0, 0.68, -2.06);
    add(new THREE.BoxGeometry(0.46, 0.18, 0.22), shared.metal, 0, 0.82, -2.14);
    for (const tx of [-0.62, 0.62]) add(new THREE.BoxGeometry(0.08, 0.14, 0.18), shared.edge, tx, 0.68, -2.22);
    for (const bx of [-1.02, -0.44, 0.44, 1.02]) add(new THREE.BoxGeometry(0.05, 0.56, 0.05), shared.metal, bx, 0.99, -2.16);
    add(new THREE.BoxGeometry(2.10, 0.05, 0.05), shared.metal, 0, 1.26, -2.16);
    add(new THREE.BoxGeometry(2.10, 0.05, 0.05), shared.metal, 0, 0.86, -2.16);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.24, 0.58, 2.38), shared.olive, sgn * 0.92, 0.99, 0.82);
      add(new THREE.BoxGeometry(0.045, 0.06, 0.78), shared.oliveDark, sgn * 1.05, 1.02, 0.46).rotation.x = 0.54;
      add(new THREE.BoxGeometry(0.045, 0.06, 0.78), shared.oliveDark, sgn * 1.05, 1.02, 0.46).rotation.x = -0.54;
      add(new THREE.BoxGeometry(0.055, 0.05, 0.16), shared.metal, sgn * 1.06, 1.15, 0.78);
      add(new THREE.BoxGeometry(0.32, 0.12, 1.04), shared.oliveDark, sgn * 0.96, 0.95, -1.32);
      add(new THREE.BoxGeometry(0.22, 0.42, 0.05), shared.rubber, sgn * 0.96, 0.44, 1.88);
      add(new THREE.BoxGeometry(0.06, 0.05, 0.08), shared.metal, sgn * 0.78, 1.23, -1.82);
      add(new THREE.BoxGeometry(0.18, 0.28, 0.06), shared.metal, sgn * 1.14, 1.48, -0.44);
      add(new THREE.BoxGeometry(0.22, 0.03, 0.03), shared.metal, sgn * 1.02, 1.56, -0.44);
      add(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 6), shared.metal, sgn * 0.88, 1.58, 0.35);
      add(new THREE.CylinderGeometry(0.038, 0.038, 0.72, 6), shared.metal, sgn * 0.88, 1.58, 1.72);
      add(new THREE.CylinderGeometry(0.038, 0.038, 1.42, 6), shared.metal, sgn * 0.88, 1.92, 1.03).rotation.x = Math.PI / 2;
      addDecal(body, 'J-14', sgn * 1.05, 1.02, 1.42, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.62, 0.28);
    }
    add(new THREE.CylinderGeometry(0.038, 0.038, 1.78, 6), shared.metal, 0, 1.92, 0.65).rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.038, 0.038, 1.78, 6), shared.metal, 0, 1.92, 1.72).rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.3, 4), shared.metal, 0.88, 2.52, 1.72);
    add(new THREE.BoxGeometry(1.88, 0.09, 0.1), shared.oliveDark, 0, 1.29, -0.25);
    add(new THREE.BoxGeometry(1.88, 0.09, 0.1), shared.oliveDark, 0, 1.80, -0.06);
    add(new THREE.BoxGeometry(0.08, 0.52, 0.09), shared.oliveDark, 0, 1.55, -0.15).rotation.x = -0.34;
    add(new THREE.BoxGeometry(1.76, 0.48, 0.035), shared.glass, 0, 1.55, -0.15).rotation.x = -0.34;
    for (const wx of [-0.46, 0.40]) add(new THREE.BoxGeometry(0.36, 0.026, 0.03), shared.metal, wx, 1.38, -0.24).rotation.z = 0.25;
    add(new THREE.BoxGeometry(1.7, 0.3, 0.34), shared.dash, 0, 1.12, -0.22);
    steerWheel = new THREE.Group(); steerWheel.position.set(-0.42, 1.16, 0.04); steerWheel.rotation.x = -0.5;
    steerWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), shared.metal));
    steerWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.026, 0.02), shared.metal)); body.add(steerWheel);
    add(new THREE.CylinderGeometry(0.015, 0.02, 0.36, 5), shared.metal, 0, 0.96, 0.25).rotation.x = -0.25;
    for (const sx of [-0.42, 0.42]) { add(new THREE.BoxGeometry(0.48, 0.14, 0.46), shared.seat, sx, 0.84, 0.5); add(new THREE.BoxGeometry(0.46, 0.58, 0.11), shared.seat, sx, 1.15, 0.72); }
    add(new THREE.BoxGeometry(1.56, 0.14, 0.48), shared.seat, 0, 0.88, 1.50);
    const spare = makeWheel(0.42, 0.28, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); spare.rotation.y = Math.PI / 2; spare.position.set(0.32, 1.06, 2.08); body.add(spare);
    add(new THREE.BoxGeometry(0.24, 0.36, 0.16), shared.rust, -0.56, 1.06, 2.04);
    for (const rx of [-0.82, 0.82]) add(new THREE.BoxGeometry(0.16, 0.10, 0.06), shared.tailRed, rx, 0.92, 2.02);
    turret = new THREE.Group(); turret.position.set(0, 1.94, 0.65); body.add(turret);
    add(new THREE.TorusGeometry(0.42, 0.04, 6, 16), shared.metal, 0, 0.0, 0, turret).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.045, 0.06, 0.32, 6), shared.metal, 0, 0.16, 0, turret);
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.32, 0); turret.add(gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.BoxGeometry(0.14, 0.16, 0.58), shared.gunMetal, 0, 0, -0.1, barrelRecoil);
    add(new THREE.BoxGeometry(0.12, 0.16, 0.20), shared.oliveDark, -0.13, -0.02, -0.08, barrelRecoil);
    add(new THREE.BoxGeometry(0.48, 0.32, 0.035), shared.oliveDark, 0, 0.06, -0.34, barrelRecoil);
    add(new THREE.CylinderGeometry(0.036, 0.04, 0.32, 8), shared.gunMetal, 0, 0.01, -0.52, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.022, 0.028, 0.68, 8), shared.gunMetal, 0, 0.01, -0.96, barrelRecoil).rotation.x = Math.PI / 2;
    muzzleFlash = makeFlashGroup(0.46); muzzleFlash.position.set(0, 0.01, -1.35); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-0.68, 1.0, -2.01], [0.68, 1.0, -2.01]], 16, shared, false);
    for (const [wx, wz, front] of [[-1.0, -1.32, true], [1.0, -1.32, true], [-1.0, 1.32, false], [1.0, 1.32, false]]) {
      const w = makeWheel(0.45, 0.34, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(wx, 0.45, wz); root.add(w); wheels.push({ mesh: w, r: 0.45, steer: front });
    }
  } else if (type === 'truck') {
    addAO(3.4, 7.8); add(new THREE.BoxGeometry(2.04, 0.34, 6.6), shared.metal, 0, 0.78, 0);
    for (const az of [-2.2, 0.85, 2.15]) { add(new THREE.CylinderGeometry(0.09, 0.09, 2.30, 6), shared.metal, 0, 0.56, az, root).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(0.16, 6, 6), shared.metal, 0, 0.56, az, root); }
    add(extrudeSide([[1.1, 0.95], [3.22, 0.95], [3.22, 1.62], [2.2, 1.72], [2.05, 2.58], [0.85, 2.58], [0.85, 0.95]], 2.26), shared.olive, 0, 0, 0);
    add(new THREE.BoxGeometry(1.9, 0.5, 0.06), shared.grille, 0, 1.32, -3.24);
    add(new THREE.BoxGeometry(2.44, 0.30, 0.32), shared.metal, 0, 0.85, -3.32);
    for (const tx of [-0.58, 0.58]) add(new THREE.BoxGeometry(0.08, 0.14, 0.16), shared.edge, tx, 0.84, -3.50);
    add(new THREE.BoxGeometry(2.02, 0.62, 0.06), shared.metal, 0, 2.14, -2.14).rotation.x = -0.22;
    add(new THREE.BoxGeometry(1.92, 0.52, 0.065), shared.glass, 0, 2.14, -2.14).rotation.x = -0.22;
    add(new THREE.BoxGeometry(0.07, 0.62, 0.09), shared.oliveDark, 0, 2.14, -2.14).rotation.x = -0.22;
    for (const wx of [-0.5, 0.48]) add(new THREE.BoxGeometry(0.4, 0.03, 0.03), shared.metal, wx, 1.92, -2.21).rotation.z = 0.22;
    for (const mx of [-0.72, -0.36, 0, 0.36, 0.72]) add(new THREE.BoxGeometry(0.11, 0.06, 0.08), shared.amber, mx, 2.63, -1.96);
    add(new THREE.BoxGeometry(1.88, 0.32, 0.34), shared.dash, 0, 1.66, -2.02);
    steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 12), shared.metal); steerWheel.position.set(-0.56, 1.76, -1.78); steerWheel.rotation.x = -0.55; steerWheel.userData.dynamic = true; body.add(steerWheel);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.24, 0.36, 0.07), shared.metal, sgn * 1.30, 2.10, -2.05);
      add(new THREE.BoxGeometry(0.24, 0.03, 0.03), shared.metal, sgn * 1.18, 2.24, -2.05);
      add(new THREE.BoxGeometry(0.24, 0.03, 0.03), shared.metal, sgn * 1.18, 1.96, -2.05);
      add(new THREE.BoxGeometry(0.24, 0.06, 0.62), shared.metal, sgn * 1.14, 0.72, -1.4);
      add(new THREE.BoxGeometry(0.05, 0.05, 0.16), shared.metal, sgn * 1.15, 1.72, -1.25);
      add(new THREE.BoxGeometry(0.26, 0.56, 0.06), shared.rubber, sgn * 1.12, 0.52, 2.95);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.06), shared.tailRed, sgn * 0.92, 0.98, 3.30);
      addDecal(body, 'K-65', sgn * 1.15, 1.56, -1.48, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.7, 0.32);
    }
    add(new THREE.CylinderGeometry(0.26, 0.26, 1.15, 10), shared.oliveDark, -1.04, 0.86, 0.0).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.065, 0.065, 2.25, 8), shared.metal, 1.18, 2.12, -0.82);
    add(new THREE.BoxGeometry(2.38, 0.2, 4.08), shared.wood, 0, 1.05, 1.22);
    for (const sgn of [-1, 1]) { add(new THREE.BoxGeometry(0.14, 0.84, 4.08), shared.olive, sgn * 1.12, 1.54, 1.22); add(new THREE.BoxGeometry(0.36, 0.1, 3.8), shared.wood, sgn * 0.86, 1.48, 1.22); }
    add(new THREE.BoxGeometry(2.34, 0.76, 0.14), shared.olive, 0, 1.52, 3.24);
    for (const bz of [-0.6, 0.6, 1.8, 3.0]) { add(new THREE.CylinderGeometry(0.04, 0.04, 2.28, 6), shared.oliveDark, 0, 2.75, bz).rotation.z = Math.PI / 2; for (const sgn of [-1, 1]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 6), shared.oliveDark, sgn * 1.1, 2.34, bz); }
    const tarp = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 1.6, 10, 1, true, 0, Math.PI), shared.tarp);
    tarp.rotation.z = Math.PI / 2; tarp.rotation.y = Math.PI / 2; tarp.scale.set(1, 0.56, 1); tarp.position.set(0, 2.24, 0.18); tarp.userData.dynamic = true; body.add(tarp);
    lights = addHeadlights(body, [[-0.82, 1.24, -3.24], [0.82, 1.24, -3.24]], 20, shared, true);
    for (const [wx, wz, front] of [[-1.12, -2.2, true], [1.12, -2.2, true], [-1.12, 0.85, false], [1.12, 0.85, false], [-1.12, 2.15, false], [1.12, 2.15, false]]) {
      const w = makeWheel(0.56, 0.40, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(wx, 0.56, wz); root.add(w); wheels.push({ mesh: w, r: 0.56, steer: front });
    }
  } else if (type === 'apc') {
    addAO(3.8, 8.1);
    for (const az of [-2.25, -0.78, 0.78, 2.25]) add(new THREE.CylinderGeometry(0.085, 0.085, 2.52, 6), shared.metal, 0, 0.58, az, root).rotation.z = Math.PI / 2;
    add(extrudeSide([[-3.42, 0.62], [2.45, 0.62], [3.48, 1.24], [2.05, 1.88], [-2.88, 1.90], [-3.44, 1.46]], 2.56), shared.camo, 0, 0, 0);
    add(new THREE.BoxGeometry(2.38, 0.44, 0.1), shared.oliveDark, 0, 1.15, -3.38).rotation.x = 0.45;
    add(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 6), shared.metal, 0, 1.48, -3.02).rotation.z = Math.PI / 2;
    for (const tx of [-0.72, 0.72]) add(new THREE.BoxGeometry(0.09, 0.14, 0.2), shared.edge, tx, 1.0, -3.50);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.18, 0.3, 6.2), shared.oliveDark, sgn * 1.34, 1.12, 0);
      add(new THREE.BoxGeometry(0.09, 0.54, 0.88), shared.metal, sgn * 1.33, 1.50, 1.35);
      add(new THREE.BoxGeometry(0.04, 0.05, 0.26), shared.edge, sgn * 1.39, 1.56, 1.35);
      add(new THREE.BoxGeometry(0.08, 0.08, 1.7), shared.wood, sgn * 1.33, 1.68, -0.45);
      add(new THREE.BoxGeometry(0.09, 0.16, 0.38), shared.metal, sgn * 1.33, 1.68, -1.25);
      add(new THREE.BoxGeometry(0.18, 0.36, 0.06), shared.rubber, sgn * 1.24, 0.52, 2.95);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.06), shared.tailRed, sgn * 0.92, 1.48, 3.44);
      addDecal(body, '171', sgn * 1.34, 1.46, 0.15, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.82, 0.40);
    }
    add(new THREE.BoxGeometry(1.55, 0.14, 1.24), shared.grille, 0, 1.94, 2.2);
    for (const rx of [-0.5, 0.5]) add(new THREE.CylinderGeometry(0.22, 0.25, 0.28, 8), shared.metal, rx, 1.05, 3.48).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.66, 0.17, 0.06), shared.glass, -0.5, 1.58, -2.84).rotation.x = 0.92;
    add(new THREE.BoxGeometry(0.66, 0.17, 0.06), shared.glass, 0.5, 1.58, -2.84).rotation.x = 0.92;
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.3, 4), shared.metal, 0.95, 2.95, 1.9);
    turret = new THREE.Group(); turret.position.set(0, 1.94, -0.55); body.add(turret);
    add(extrudeSide([[-0.94, 0], [0.74, 0], [0.46, 0.64], [-0.68, 0.66]], 1.50), shared.camo, 0, 0, 0, turret);
    add(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 10), shared.oliveDark, 0.25, 0.70, 0.2, turret);
    add(new THREE.BoxGeometry(0.24, 0.22, 0.26), shared.metal, 0.72, 0.38, -0.45, turret);
    for (const sgn of [-1, 1]) for (let g = 0; g < 3; g++) { const smk = add(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 6), shared.metal, sgn * 0.80, 0.34, -0.05 + g * 0.18, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.36, -0.62); turret.add(gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.058, 0.066, 0.52, 8), shared.gunMetal, 0, 0, -0.38, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.040, 0.054, 1.5, 8), shared.gunMetal, 0, 0, -1.22, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.068, 0.060, 0.24, 8), shared.edge, 0, 0, -1.96, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.24, 0.24, 0.34), shared.oliveDark, 0, 0, -0.1, barrelRecoil);
    muzzleFlash = makeFlashGroup(0.75); muzzleFlash.position.set(0, 0, -2.18); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-0.92, 1.38, -3.28], [0.92, 1.38, -3.28]], 22, shared, true);
    for (const wz of [-2.25, -0.78, 0.78, 2.25]) { const front = wz < 0; for (const sgn of [-1, 1]) { const w = makeWheel(0.58, 0.44, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(sgn * 1.24, 0.58, wz); root.add(w); wheels.push({ mesh: w, r: 0.58, steer: front }); } }
  } else if (type === 'tank') {
    addAO(4.5, 8.6); trackTex = makeTrackTex();
    const trkMat = new THREE.MeshPhongMaterial({ map: trackTex, bumpMap: trackTex, bumpScale: 0.05, specular: 0x201f1b, shininess: 6 });
    add(extrudeSide([[-3.48, 0.48], [2.42, 0.48], [3.55, 1.06], [1.92, 1.40], [-3.18, 1.42], [-3.54, 1.08]], 2.30), shared.camo, 0, 0, 0);
    for (const tx of [-0.72, 0.72]) add(new THREE.BoxGeometry(0.14, 0.14, 0.26), shared.edge, tx, 0.96, -3.56);
    add(new THREE.CylinderGeometry(0.032, 0.032, 1.48, 6), shared.metal, 0, 1.02, -3.44).rotation.z = Math.PI / 2;
    for (const ex of [-0.76, -0.26, 0.26, 0.76]) add(new THREE.BoxGeometry(0.45, 0.14, 0.58), shared.oliveDark, ex, 1.29, -2.42).rotation.x = 0.36;
    add(new THREE.BoxGeometry(1.94, 0.12, 1.38), shared.grille, 0, 1.46, 2.25);
    for (const dx of [-0.62, 0.62]) { add(new THREE.CylinderGeometry(0.26, 0.26, 0.94, 10), shared.oliveDark, dx, 1.38, 3.58).rotation.z = Math.PI / 2; add(new THREE.BoxGeometry(0.12, 0.30, 0.58), shared.metal, dx, 1.38, 3.45); }
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.64, 0.78, 6.45), trkMat, sgn * 1.38, 0.52, 0);
      add(new THREE.BoxGeometry(0.16, 0.56, 6.62), shared.camo, sgn * 1.72, 0.98, 0);
      add(new THREE.BoxGeometry(0.70, 0.26, 6.78), shared.olive, sgn * 1.38, 1.25, 0);
      add(new THREE.BoxGeometry(0.48, 0.32, 1.18), shared.oliveDark, sgn * 1.42, 1.50, 1.35);
      add(new THREE.BoxGeometry(0.38, 0.44, 0.06), shared.rubber, sgn * 1.38, 0.46, 3.22);
      for (const hz of [-0.65, -0.15, 0.35]) add(new THREE.BoxGeometry(0.04, 0.12, 0.22), shared.edge, sgn * 1.82, 1.18, hz);
      addDecal(body, '04-94', sgn * 1.81, 0.98, -1.65, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.88, 0.34);
      for (let i = 0; i < 6; i++) { const w = makeWheel(0.36, 0.68, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(sgn * 1.38, 0.38, -2.25 + i * 0.90); root.add(w); wheels.push({ mesh: w, r: 0.36, steer: false }); }
      for (const iz of [-2.95, 2.95]) { const id = makeWheel(0.28, 0.62, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); id.position.set(sgn * 1.38, 0.62, iz); root.add(id); wheels.push({ mesh: id, r: 0.28, steer: false }); }
    }
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.55, 4), shared.metal, -1.05, 3.18, 1.4);
    turret = new THREE.Group(); turret.position.set(0, 1.44, -0.3); body.add(turret);
    add(extrudeSide([[-1.78, 0], [1.15, 0], [1.75, 0.24], [1.18, 0.78], [-1.52, 0.8], [-1.85, 0.42]], 2.54), shared.camo, 0, 0, 0, turret);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.56, 0.46, 0.90), shared.oliveDark, sgn * 1.14, 0.38, -1.16, turret).rotation.y = sgn * -0.38;
      add(new THREE.BoxGeometry(0.28, 0.18, 0.20), shared.metal, sgn * 0.64, 0.62, -1.18, turret);
      add(new THREE.BoxGeometry(0.18, 0.12, 0.03), shared.glass, sgn * 0.64, 0.62, -1.29, turret);
      for (let g = 0; g < 3; g++) { const smk = add(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 6), shared.metal, sgn * 1.34, 0.48, -0.25 + g * 0.22, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    }
    add(new THREE.BoxGeometry(1.78, 0.38, 0.64), shared.metal, 0, 0.56, 1.76, turret);
    add(new THREE.CylinderGeometry(0.34, 0.38, 0.22, 12), shared.oliveDark, 0.58, 0.88, 0.15, turret);
    add(new THREE.BoxGeometry(0.28, 0.04, 0.06), shared.edge, 0.58, 1.02, 0.15, turret);
    add(new THREE.BoxGeometry(0.38, 0.30, 0.40), shared.metal, -0.58, 0.94, -0.35, turret);
    add(new THREE.CylinderGeometry(0.025, 0.032, 0.98, 6), shared.gunMetal, 0.58, 1.07, -0.44, turret).rotation.x = Math.PI / 2;
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.44, -1.45); turret.add(gunPivot);
    add(new THREE.BoxGeometry(0.70, 0.46, 0.56), shared.oliveDark, 0, 0, 0.08, gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.095, 0.12, 2.3, 12), shared.camo, 0, 0, -1.25, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.148, 0.148, 0.72, 12), shared.oliveDark, 0, 0, -2.55, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.078, 0.09, 2.2, 12), shared.camo, 0, 0, -3.95, barrelRecoil).rotation.x = Math.PI / 2;
    for (const bz of [-0.72, -1.85, -3.22, -4.45]) add(new THREE.CylinderGeometry(0.132, 0.132, 0.09, 12), shared.edge, 0, 0, bz, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.28, 0.22, 0.36), shared.edge, 0, 0, -5.12, barrelRecoil);
    add(new THREE.BoxGeometry(0.07, 0.14, 0.22), shared.metal, 0, 0.14, -5.05, barrelRecoil);
    muzzleFlash = makeFlashGroup(1.85); muzzleFlash.position.set(0, 0, -5.6); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-1.08, 1.32, -2.92], [1.08, 1.32, -2.92]], 26, shared, true);
  }

  mergeStaticGroup(body);
  if (turret) mergeStaticGroup(turret);
  if (gunPivot) mergeStaticGroup(gunPivot);
  if (barrelRecoil) mergeStaticGroup(barrelRecoil);

  return { root, body, wheels, steerWheel, turret, gunPivot, barrelRecoil, muzzleFlash, trackTex, lights };
}

const SPECS = {
  jeep: {
    name: 'M-14 JEEP', mapCode: 'J', radius: 2.2, halfW: 1.08, halfL: 2.1,
    maxSpeed: 22, revSpeed: 8.5, accel: 12.5, brake: 18, turnRate: 2.05, pivot: false,
    mass: 1.9, fuelMax: 100, fuelBurn: 0.75, hullMax: 140, engMax: 100, mobMax: 100, armor: 0.25,
    seats: [{ label: 'DRV', type: 'drive', lx: -0.42, ly: 1.56, lz: 0.5 }, { label: 'PSG', type: 'pass', lx: 0.42, ly: 1.56, lz: 0.5 }, { label: 'GNR', type: 'gun', lx: 0, ly: 2.40, lz: 0.95 }, { label: 'PSG', type: 'pass', lx: 0, ly: 1.54, lz: 1.50 }],
    wpn: { name: '.50 CAL MG', mag: 100, cd: 0.12, reload: 2.5, speed: 290, dmg: 55, splash: 0, kick: 0.08, auto: true }, chaseDist: 7.4, chaseH: 3.1
  },
  truck: {
    name: 'K-65 TRUCK', mapCode: 'T', radius: 3.1, halfW: 1.25, halfL: 3.3,
    maxSpeed: 16.5, revSpeed: 6.5, accel: 6.8, brake: 13.5, turnRate: 1.32, pivot: false,
    mass: 7.5, fuelMax: 160, fuelBurn: 1.15, hullMax: 240, engMax: 130, mobMax: 120, armor: 0.35,
    seats: [{ label: 'DRV', type: 'drive', lx: -0.56, ly: 2.18, lz: -1.55 }, { label: 'PSG', type: 'pass', lx: 0.56, ly: 2.18, lz: -1.55 }, { label: 'BED', type: 'pass', lx: -0.72, ly: 2.02, lz: 1.45 }, { label: 'BED', type: 'pass', lx: 0.72, ly: 2.02, lz: 1.45 }],
    wpn: null, chaseDist: 10.6, chaseH: 4.3
  },
  apc: {
    name: 'B-82 APC', mapCode: 'A', radius: 3.3, halfW: 1.45, halfL: 3.45,
    maxSpeed: 18, revSpeed: 7.0, accel: 8.2, brake: 14.5, turnRate: 1.38, pivot: false,
    mass: 14, fuelMax: 180, fuelBurn: 1.35, hullMax: 420, engMax: 180, mobMax: 160, armor: 0.72,
    seats: [{ label: 'DRV', type: 'drive', lx: -0.45, ly: 2.08, lz: -1.8 }, { label: 'GNR', type: 'gun', lx: 0, ly: 2.38, lz: -0.55 }, { label: 'PSG', type: 'pass', lx: -0.5, ly: 2.0, lz: 1.2 }, { label: 'PSG', type: 'pass', lx: 0.5, ly: 2.0, lz: 1.2 }],
    wpn: { name: '30MM AUTO', mag: 40, cd: 0.24, reload: 2.8, speed: 235, dmg: 85, splash: 3.8, kick: 0.24, auto: true }, chaseDist: 10.2, chaseH: 4.1
  },
  tank: {
    name: 'T-94 TANK', mapCode: 'M', radius: 3.6, halfW: 1.8, halfL: 3.6,
    maxSpeed: 13.0, revSpeed: 6.2, accel: 6.0, brake: 12.5, turnRate: 1.15, pivot: true,
    mass: 44, fuelMax: 220, fuelBurn: 1.8, hullMax: 720, engMax: 260, mobMax: 220, armor: 0.9,
    seats: [{ label: 'DRV', type: 'drive', lx: 0, ly: 2.08, lz: -1.5 }, { label: 'GNR', type: 'gun', lx: 0, ly: 2.15, lz: -0.6 }, { label: 'PSG', type: 'pass', lx: 0.58, ly: 2.55, lz: -0.2 }, { label: 'PSG', type: 'pass', lx: -0.58, ly: 2.4, lz: 0.5 }],
    wpn: { name: '125MM HE', mag: 24, cd: 3.2, reload: 3.2, speed: 190, dmg: 220, splash: 9.0, kick: 0.75, auto: false }, chaseDist: 11.4, chaseH: 4.4
  }
};

export class VehicleManager {
  constructor(scene, world, audio, squad, callbacks) {
    this.scene = scene; this.world = world; this.audio = audio; this.squad = squad; this.cb = callbacks;
    this.shared = {
      olive: makeArmorBundle('#4b553c', '#353d29', '#4b3e2e', 14),
      oliveDark: makeArmorBundle('#343a2c', '#25291f', '#3d3326', 14),
      camo: makeArmorBundle('#48503c', '#5a4e36', '#4d4131', 14),
      grille: new THREE.MeshLambertMaterial({ map: makeGrilleTex() }),
      metal: new THREE.MeshPhongMaterial({ color: 0x262926, specular: 0x4b504b, shininess: 24 }),
      gunMetal: new THREE.MeshPhongMaterial({ color: 0x1e2120, specular: 0x5c6361, shininess: 46 }),
      edge: new THREE.MeshPhongMaterial({ color: 0x6c6954, specular: 0x3b3e36, shininess: 18 }),
      rim: new THREE.MeshPhongMaterial({ color: 0x3b4232, specular: 0x353930, shininess: 14 }),
      tire: makeTireMat(), rubber: new THREE.MeshLambertMaterial({ color: 0x1d1e1b }), tarp: makeCanvasTarpMat(),
      wood: new THREE.MeshLambertMaterial({ color: 0x5c4a35 }), rust: new THREE.MeshPhongMaterial({ color: 0x674132, specular: 0x2a201b, shininess: 8 }),
      seat: new THREE.MeshLambertMaterial({ color: 0x373830 }), dash: new THREE.MeshLambertMaterial({ map: makeDashTex() }),
      glass: new THREE.MeshPhongMaterial({ color: 0x3b525a, specular: 0xa6c0cb, shininess: 78, transparent: true, opacity: 0.56 }),
      amber: new THREE.MeshBasicMaterial({ color: 0xe69838 }), tailRed: new THREE.MeshBasicMaterial({ color: 0x8f241c }),
      lampOff: new THREE.MeshBasicMaterial({ color: 0x595b50 }), lampOn: new THREE.MeshBasicMaterial({ color: 0xfff3c8 }),
      aoMat: new THREE.MeshBasicMaterial({ map: makeAOTex(), transparent: true, depthWrite: false }),
      wheelCache: new Map()
    };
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
      sh.active = true; sh.life = 2.6; sh.spec = w; sh.pos.copy(muzzlePos);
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
      if (d <= radius) { u.hp -= dmg * (1 - d / (radius + 0.8)); u.sup = 1.0; if (u.hp <= 0) { u.alive = false; u.downTimer = 20; this.cb.onToast('VEHICLE KILL — ' + Math.round(d) + 'm'); } }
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

  _vehCollide(v, nx, nz) {
    const x = Math.max(-1910, Math.min(1910, nx)), z = Math.max(-1910, Math.min(1910, nz)), r = v.spec.halfW;
    const cols = this.world.queryColliders ? this.world.queryColliders(x, z, v.spec.radius + 1) : this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (v.y > c.maxY - 0.3 || v.y + 1.8 < c.minY) continue;
      if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
      v.speed *= -0.18;
      if (Math.abs(v.speed) > 2) { v.hullHp = Math.max(10, v.hullHp - 6); v.engHp = Math.max(0, v.engHp - 4); }
      return [v.x, v.z];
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
      sh.life -= dt;
      if (sh.life <= 0) { sh.active = false; sh.mesh.visible = false; continue; }
      const p0x = sh.pos.x, p0y = sh.pos.y, p0z = sh.pos.z;
      sh.vel.y -= 9.81 * dt;
      sh.pos.addScaledVector(sh.vel, dt);
      sh.mesh.position.copy(sh.pos);

      if (this.world.hitWindow) this.world.hitWindow(p0x, p0y, p0z, sh.pos.x, sh.pos.y, sh.pos.z);

      let hit = false;
      let hitT = 1.0, hitX = sh.pos.x, hitY = sh.pos.y, hitZ = sh.pos.z;

      for (const u of this.squad.units) {
        if (!u.alive || u.team === 0 || u.inVehicle) continue;
        if (Math.hypot(sh.pos.x - u.x, sh.pos.z - u.z) < 1.1 && sh.pos.y >= u.y && sh.pos.y <= u.y + 1.8) {
          hit = true; hitX = u.x; hitY = u.y + 0.8; hitZ = u.z; break;
        }
      }

      if (!hit) {
        const cols = this.world.queryColliders ? this.world.queryColliders(p0x, p0z, sh.pos.x, sh.pos.z) : this.world.colliders;
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          const res = intersectRayAABB(p0x, p0y, p0z, sh.pos.x, sh.pos.y, sh.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
          if (res && res.t < hitT) {
            hitT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z;
            hit = true;
          }
        }
      }

      if (!hit && sh.pos.y <= getTerrainHeight(sh.pos.x, sh.pos.z)) {
        hit = true; hitX = sh.pos.x; hitY = getTerrainHeight(sh.pos.x, sh.pos.z) + 0.08; hitZ = sh.pos.z;
      }

      if (hit) {
        if (sh.spec.splash > 0) this._detonate(hitX, hitY, hitZ, sh.spec.splash, sh.spec.dmg, sh.spec.splash > 5);
        else {
          this._spawnFx(hitX, hitY, hitZ, 0x998b73, 0.35, 1.8, 0.45, 0.9, 0.6);
        }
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
      v.root.rotation.order = 'YXZ';
      v.root.rotation.y = v.yaw;
      v.root.rotation.x = v.pitch;
      v.root.rotation.z = v.roll;
      v.body.rotation.x = v.pitchOff;
      v.body.rotation.z = v.rollOff;
      v.body.position.y = Math.sin(performance.now() * 0.015) * (Math.abs(v.speed) > 0.5 ? 0.025 : 0.004);

      for (const w of v.wheels) { w.mesh.rotation.order = 'YXZ'; if (w.steer) w.mesh.rotation.y = -v.steer * 0.42; w.mesh.rotation.x -= (v.speed * dt) / w.r; }
      if (v.steerWheel) v.steerWheel.rotation.z = -v.steer * 1.4;
      if (v.trackTex && Math.abs(v.speed) > 0.02) v.trackTex.offset.x += v.speed * dt * 0.45;
      if (v.turret) v.turret.rotation.y = v.turretYaw - v.yaw;
      if (v.gunPivot) v.gunPivot.rotation.x = v.gunPitch;

      for (let i = 0; i < v.occupants.length; i++) {
        const occ = v.occupants[i]; if (!occ || occ === 'player') continue;
        const st = sp.seats[i]; occ.x = v.x + cy * st.lx + sy * st.lz; occ.z = v.z - sy * st.lx + cy * st.lz; occ.y = v.y;
        if (occ.root.visible) { occ.root.position.set(occ.x, v.y + st.ly - 1.25, occ.z); occ.root.rotation.y = v.yaw + Math.PI; }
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
          const st = sp.seats[this.seatIdx], wx = v.x + cy * st.lx + sy * st.lz, wz = v.z - sy * st.lx + cy * st.lz;
          const isOptic = st.type === 'gun' && (v.type === 'tank' || v.type === 'apc');
          camera.position.set(wx, v.y + st.ly + (isOptic ? 0.22 : 0), wz);
          camera.rotation.order = 'YXZ'; camera.rotation.y = aimYaw;
          camera.rotation.x = v.turret ? v.gunPitch : player.pitch * 0.35; camera.rotation.z = v.roll * 0.45;
          const tgtFov = isOptic ? 32 : 68;
          if (Math.abs(camera.fov - tgtFov) > 0.2) { camera.fov = tgtFov; camera.updateProjectionMatrix(); }
        }
      }
    }
    void BRIDGES;
  }
}
