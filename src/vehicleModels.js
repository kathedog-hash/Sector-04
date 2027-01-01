import * as THREE from 'three';
import { buildHumveeMesh } from './humveeMesh.js';

function hasSkipDescendant(node) {
  for (let i = 0; i < node.children.length; i++) {
    const c = node.children[i];
    if ((c.userData && (c.userData.dynamic || c.userData.skipMerge)) || hasSkipDescendant(c)) return true;
  }
  return false;
}

// Deep recursive merger: flattens nested static sub-groups & glass, skips animated pivots!
function mergeStaticGroup(group, disposeSrc = true, bakeSingle = false) {
  group.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
  const removeMeshes = [];
  const removeEmpty = [];

  function collect(node) {
    for (let i = 0; i < node.children.length; i++) {
      const ch = node.children[i];
      if (ch.userData && (ch.userData.dynamic || ch.userData.skipMerge)) continue;
      if (ch.isMesh && ch.material && !Array.isArray(ch.material) && ch.geometry) {
        if (ch.material.transparent && !ch.material.userData.canMerge) continue;
        let list = byMat.get(ch.material.uuid);
        if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
        list.items.push(ch);
        removeMeshes.push(ch);
      } else {
        collect(ch);
        if (!hasSkipDescendant(ch)) removeEmpty.push(ch);
      }
    }
  }
  collect(group);

  const relMat = new THREE.Matrix4();
  for (const { mat, items } of byMat.values()) {
    if (!bakeSingle && items.length === 1 && items[0].parent === group) continue;
    const geos = []; let vTotal = 0, iTotal = 0;
    for (const m of items) {
      relMat.multiplyMatrices(rootInv, m.matrixWorld);
      const g = m.geometry.clone();
      g.applyMatrix4(relMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
      geos.push({ g, cnt, idx }); vTotal += cnt; iTotal += idx ? idx.length : cnt;
      if (m.parent) m.parent.remove(m);
      if (disposeSrc) m.geometry.dispose();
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
  }

  for (const n of removeEmpty) if (n.parent) n.parent.remove(n);
}

// Lambert armor without bumpMap saves big per-pixel GPU work while keeping identical painted panel seams & grime!
function makeArmorBundle(baseHex, streakHex, dirtHex = '#6c5a3e', emissiveHex = 0x16120c) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = streakHex;
  for (let i = 0; i < 34; i++) {
    ctx.globalAlpha = 0.18 + (i % 4) * 0.04;
    ctx.beginPath(); ctx.ellipse((i * 45) % 256, (i * 69) % 256, 28 + (i % 24), 12 + (i % 12), i * 0.61, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.13;
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#1f1a12' : (i % 3 === 1 ? '#ebe0c8' : '#4f4636');
    ctx.fillRect((i * 49) % 256, (i * 33) % 256, i % 11 === 0 ? 4 : 2, 1 + (i % 2));
  }
  ctx.globalAlpha = 0.42; ctx.strokeStyle = '#1f1b14'; ctx.lineWidth = 2;
  for (const p of [2, 128]) {
    ctx.strokeRect(p, p, 124, 124); ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
  }
  ctx.globalAlpha = 0.48; ctx.fillStyle = '#221e17';
  for (let p = 10; p < 256; p += 16) for (const ry of [7, 122, 134, 249]) ctx.fillRect(p, ry, 2, 2);
  ctx.globalAlpha = 1;
  const mg = ctx.createLinearGradient(0, 150, 0, 256);
  mg.addColorStop(0, 'rgba(96,80,56,0)'); mg.addColorStop(0.65, dirtHex + '42'); mg.addColorStop(1, dirtHex + '82');
  ctx.fillStyle = mg; ctx.fillRect(0, 150, 256, 106);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, emissive: emissiveHex });
}

function makeStencilDecal(text, chevron = false) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = 'rgba(22,20,16,0.88)';
  if (chevron) {
    ctx.beginPath(); ctx.moveTo(14, 48); ctx.lineTo(34, 14); ctx.lineTo(54, 48); ctx.lineTo(44, 48); ctx.lineTo(34, 28); ctx.lineTo(24, 48); ctx.closePath(); ctx.fill();
  }
  ctx.font = 'bold 28px monospace'; ctx.textAlign = chevron ? 'left' : 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, chevron ? 60 : 64, 34);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
}

function getCachedDecalMat(text, chevron, shared) {
  const key = text + (chevron ? '_1' : '_0');
  if (shared && shared.decalCache) {
    let mat = shared.decalCache.get(key);
    if (!mat) { mat = makeStencilDecal(text, chevron); shared.decalCache.set(key, mat); }
    return mat;
  }
  return makeStencilDecal(text, chevron);
}

function makeTireMat() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#242522'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#6c5d46'; ctx.fillRect(0, y + 10, 128, 6);
    ctx.fillStyle = '#333430';
    ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(58, y + 6); ctx.lineTo(58, y + 12); ctx.lineTo(2, y + 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(126, y + 3); ctx.lineTo(70, y + 9); ctx.lineTo(70, y + 15); ctx.lineTo(126, y + 10); ctx.fill();
  }
  const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 2); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, emissive: 0x090907 });
}

function makeTrackTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#24221e'; ctx.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) {
    ctx.fillStyle = '#3f3a31'; ctx.fillRect(x + 1, 3, 6, 58);
    ctx.fillStyle = '#181715'; ctx.fillRect(x + 2, 10, 4, 18); ctx.fillRect(x + 2, 36, 4, 18);
  }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 1); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDashTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#4f5547'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#232620'; ctx.fillRect(8, 12, 36, 40);
  ctx.fillStyle = '#c8ccc2'; ctx.fillRect(14, 22, 9, 14); ctx.fillRect(29, 25, 7, 10);
  ctx.fillStyle = '#b03429'; ctx.fillRect(48, 12, 36, 15);
  ctx.fillStyle = '#f2ead8'; ctx.fillRect(52, 17, 28, 2); ctx.fillRect(52, 21, 22, 2);
  ctx.fillStyle = '#252a23'; ctx.fillRect(88, 10, 98, 44);
  for (const [gx, gy, r] of [[112, 32, 16], [141, 24, 9], [166, 24, 9], [141, 44, 9], [166, 44, 9]]) {
    ctx.fillStyle = '#0e110e'; ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b0bba8'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = '#f0c064'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + r * 0.5, gy - r * 0.45); ctx.stroke();
  }
  ctx.fillStyle = '#222620'; for (let x = 194; x < 248; x += 8) ctx.fillRect(x, 18, 4, 28);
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

function makeGroundBeamTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0.0, 'rgba(255,244,196,0.52)');
  g.addColorStop(0.45, 'rgba(255,234,174,0.28)');
  g.addColorStop(1.0, 'rgba(255,224,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(48, 256); ctx.lineTo(80, 256);
  ctx.lineTo(126, 0); ctx.lineTo(2, 0);
  ctx.closePath(); ctx.fill();
  return new THREE.CanvasTexture(cv);
}

function makeLouverTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#22201c'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#786b54'; for (let y = 4; y < 64; y += 8) ctx.fillRect(2, y, 60, 4);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCanvasTarpMat() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#ac9870'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < 64; y += 16) ctx.fillRect(0, y, 64, 2);
  ctx.fillStyle = 'rgba(255,250,220,0.08)'; for (let y = 6; y < 64; y += 16) ctx.fillRect(0, y, 64, 4);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: tex, emissive: 0x16120b, side: THREE.DoubleSide });
}

function makeFlashGroup(size) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); p2.rotation.y = Math.PI / 2;
  const p3 = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.78, size * 0.78), mat); p3.rotation.x = Math.PI / 2;
  g.add(p1, p2, p3); g.visible = false; g.userData.skipMerge = true; return g;
}

function extrudeSide(pts, width, bev = 0.025) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

function extrudeFront(pts, length, bev = 0.025) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: length, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -length * 0.5); geo.computeVertexNormals();
  return geo;
}

function addWireBasket(parent, cx, cy, cz, w, h, d, mat) {
  const t = 0.032, addB = (sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(cx + x, cy + y, cz + z); parent.add(m); };
  for (const sgnX of [-1, 1]) for (const sgnZ of [-1, 1]) addB(t, h, t, sgnX * w * 0.5, 0, sgnZ * d * 0.5);
  for (const py of [-h * 0.5, h * 0.05, h * 0.5]) {
    addB(w + t, t, t, 0, py, -d * 0.5); addB(w + t, t, t, 0, py, d * 0.5);
    addB(t, t, d + t, -w * 0.5, py, 0); addB(t, t, d + t, w * 0.5, py, 0);
  }
  for (let bx = -w * 0.3; bx <= w * 0.31; bx += w * 0.3) addB(t, t, d, bx, -h * 0.5, 0);
  addB(w, 0.02, d, 0, -h * 0.5, 0);
}

function makeWheel(radius, width, matTire, matSidewall, matRim, matMetal, cache) {
  const key = radius + '_' + width;
  let parts = cache ? cache.get(key) : null;
  if (!parts) {
    const tmp = new THREE.Group();
    const tube = Math.min(radius * 0.145, width * 0.22), treadW = Math.max(0.1, width - tube * 1.45);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, treadW, 14), matTire); tire.rotation.z = Math.PI / 2; tmp.add(tire);
    const torGeo = new THREE.TorusGeometry(radius - tube, tube, 6, 14); torGeo.rotateY(Math.PI / 2);
    for (const sgn of [-1, 1]) { const sh = new THREE.Mesh(torGeo, matSidewall); sh.position.x = sgn * (width * 0.5 - tube); tmp.add(sh); }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width * 0.80, 10), matRim); rim.rotation.z = Math.PI / 2; tmp.add(rim);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.52, radius * 0.045, 5, 10), matMetal); lip.rotation.y = Math.PI / 2;
    for (const sgn of [-1, 1]) { const lr = lip.clone(); lr.position.x = sgn * (width * 0.42); tmp.add(lr); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.27, width * 0.92, 6), matMetal); hub.rotation.z = Math.PI / 2; tmp.add(hub);
    const lugGeo = new THREE.BoxGeometry(0.03, radius * 0.075, radius * 0.075);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, ly = Math.sin(a) * radius * 0.37, lz = Math.cos(a) * radius * 0.37;
      for (const sgn of [-1, 1]) { const l = new THREE.Mesh(lugGeo, matMetal); l.position.set(sgn * (width * 0.42), ly, lz); tmp.add(l); }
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
  const len = Math.max(36, beamLen * 1.6);
  const bezelGeo = new THREE.CylinderGeometry(0.10, 0.11, 0.08, 10); bezelGeo.rotateX(Math.PI / 2);
  const bGeo = new THREE.CylinderGeometry(0.078, 0.085, 0.07, 10); bGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(len * 0.22, len, 8, 1, true);
  coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -len * 0.5);
  // Shared beam material across ALL vehicles (fewer shader switches at night!)
  const beamMat = shared.beamMat;

  let minZ = 0;
  for (const [x, y, z] of positions) {
    if (z < minZ) minZ = z;
    const bez = new THREE.Mesh(bezelGeo, shared.metal); bez.position.set(x, y, z + 0.02); root.add(bez);
    const bm = new THREE.Mesh(bGeo, shared.lampOff.clone()); bm.position.set(x, y, z - 0.01); bm.userData.dynamic = true; root.add(bm); bulbs.push(bm);
    if (cage) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.10), shared.metal); hood.position.set(x, y + 0.095, z - 0.05); root.add(hood);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.06), shared.metal); bot.position.set(x, y - 0.09, z - 0.06); root.add(bot);
    }
    const cone = new THREE.Mesh(coneGeo, beamMat);
    cone.position.set(x, y - 0.08, z - 0.12);
    cone.rotation.x = -0.055;
    cone.visible = false; cone.userData.dynamic = true; root.add(cone); beams.push(cone);
  }

  const poolGeo = new THREE.PlaneGeometry(16, len * 1.15);
  poolGeo.rotateX(-Math.PI / 2);
  const gPool = new THREE.Mesh(poolGeo, shared.groundBeamMat);
  gPool.position.set(0, 0.12, minZ - len * 0.56);
  gPool.visible = false; gPool.userData.dynamic = true;
  root.add(gPool);
  beams.push(gPool);

  return { bulbs, beams };
}

function addDecal(parent, text, x, y, z, ry, w = 0.78, h = 0.36, chevron = true, shared = null) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), getCachedDecalMat(text, chevron, shared));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
}

function addMountedRoundScope(parent, x, y, z, shared) {
  const s = new THREE.Group(); s.position.set(x, y, z); parent.add(s);
  const addS = (geo, mat, lx, ly, lz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(lx, ly, lz); m.rotation.set(rx, ry, rz); s.add(m); return m; };
  addS(new THREE.BoxGeometry(0.050, 0.032, 0.085), shared.metal, 0, -0.082, 0);
  const prof = [
    new THREE.Vector2(0.052, -0.065), new THREE.Vector2(0.065, -0.065), new THREE.Vector2(0.067, -0.035),
    new THREE.Vector2(0.056, -0.006), new THREE.Vector2(0.056, 0.055), new THREE.Vector2(0.050, 0.065),
    new THREE.Vector2(0.043, 0.065), new THREE.Vector2(0.044, 0.010), new THREE.Vector2(0.052, -0.065)
  ];
  const tubeGeo = new THREE.LatheGeometry(prof, 16); tubeGeo.rotateX(Math.PI / 2);
  addS(tubeGeo, shared.gunMetal, 0, 0, 0);
  addS(new THREE.CylinderGeometry(0.028, 0.032, 0.030, 10), shared.metal, 0, 0.062, -0.005);
  addS(new THREE.CylinderGeometry(0.022, 0.024, 0.022, 10), shared.metal, 0.054, 0, -0.005, 0, 0, -Math.PI / 2);
  addS(new THREE.CircleGeometry(0.049, 14), shared.glass, 0, 0, -0.045);
  addS(new THREE.CircleGeometry(0.0022, 8), new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.96, depthWrite: false }), 0, 0, 0.012);
}

export function createVehicleSharedMaterials() {
  const glass = new THREE.MeshLambertMaterial({ color: 0x385866, transparent: true, opacity: 0.28, depthWrite: false });
  glass.userData.canMerge = true;
  return {
    tan: makeArmorBundle('#cab58d', '#b29d76', '#6e5c40', 0x1b160e),
    tanDark: makeArmorBundle('#a6926e', '#8e7a58', '#5c4c34', 0x14110b),
    olive: makeArmorBundle('#62674b', '#4b5038', '#4d432e', 0x131510),
    oliveDark: makeArmorBundle('#4b513e', '#3a3f2f', '#3d3626', 0x171a12),
    camo: makeArmorBundle('#c1ab82', '#94825c', '#66543b', 0x19140d),
    grille: new THREE.MeshLambertMaterial({ map: makeLouverTex(), emissive: 0x0e0d0a }),
    metal: new THREE.MeshPhongMaterial({ color: 0x353833, emissive: 0x0c0d0b, specular: 0x5c625a, shininess: 28 }),
    darkWell: new THREE.MeshLambertMaterial({ color: 0x1a1a17 }),
    gunMetal: new THREE.MeshPhongMaterial({ color: 0x242726, emissive: 0x0a0b0a, specular: 0x707875, shininess: 52 }),
    edge: new THREE.MeshLambertMaterial({ color: 0x827962 }),
    rim: new THREE.MeshLambertMaterial({ color: 0xc2ae88, emissive: 0x18140d }),
    tire: makeTireMat(), rubber: new THREE.MeshLambertMaterial({ color: 0x242521, emissive: 0x080807 }), tarp: makeCanvasTarpMat(),
    wood: new THREE.MeshLambertMaterial({ color: 0x6b553b }), rust: new THREE.MeshLambertMaterial({ color: 0x704635 }),
    seat: new THREE.MeshLambertMaterial({ color: 0x575344, emissive: 0x12110d }),
    dash: new THREE.MeshLambertMaterial({ map: makeDashTex(), emissive: 0x181a15 }),
    glass,
    amber: new THREE.MeshBasicMaterial({ color: 0xf29c35 }), tailRed: new THREE.MeshBasicMaterial({ color: 0xa82a20 }),
    lampOff: new THREE.MeshBasicMaterial({ color: 0x7a786c }), lampOn: new THREE.MeshBasicMaterial({ color: 0xfff5d4 }),
    aoMat: new THREE.MeshBasicMaterial({ map: makeAOTex(), transparent: true, depthWrite: false }),
    beamMat: new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
    groundBeamMat: new THREE.MeshBasicMaterial({ map: makeGroundBeamTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    wheelCache: new Map(),
    decalCache: new Map()
  };
}

export function buildVehicleMesh(type, shared) {
  const addDecalCached = (p, text, x, y, z, ry, w, h, chevron) => addDecal(p, text, x, y, z, ry, w, h, chevron, shared);
  if (type === 'jeep') {
    return buildHumveeMesh(shared, { makeWheel, addHeadlights, addDecal: addDecalCached, addMountedRoundScope, makeFlashGroup });
  }

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wheels = []; let steerWheel = null, turret = null, gunPivot = null, barrelRecoil = null, muzzleFlash = null, trackTex = null;
  let lights = { bulbs: [], beams: [] };
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const addAO = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shared.aoMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; root.add(m); };

 if (type === 'truck') {
    const addR = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      parent.add(m);
      return m;
    };

    addAO(3.6, 8.0);

    // ----------------------------------------------------------------
    // 1. HEAVY LADDER CHASSIS, 6x6 AXLES & UNDERBODY EQUIPMENT
    // ----------------------------------------------------------------
    add(new THREE.BoxGeometry(1.56, 0.30, 6.70), shared.darkWell, 0, 0.86, 0.02);
    for (const az of [-2.18, 0.86, 2.22]) {
      addR(new THREE.CylinderGeometry(0.095, 0.095, 2.34, 6), shared.metal, 0, 0.60, az, 0, 0, Math.PI / 2, root);
      add(new THREE.SphereGeometry(0.18, 6, 6), shared.metal, 0, 0.60, az, root);
    }
    // Underbody armored fuel tank & tool/battery boxes
    add(new THREE.BoxGeometry(0.56, 0.42, 1.18), shared.oliveDark, -1.04, 0.82, -0.36);
    add(new THREE.BoxGeometry(0.52, 0.38, 0.96), shared.oliveDark, 1.04, 0.82, -0.38);

    // ----------------------------------------------------------------
    // 2. OD-GREEN SQUARE HOOD, WIDE MESH GRILLE & HEAVY FRONT BUMPER
    // ----------------------------------------------------------------
    add(extrudeSide([
      [2.08, 1.00],
      [3.22, 1.00],
      [3.22, 1.66],
      [2.08, 1.80]
    ], 1.98, 0.03), shared.olive, 0, 0, 0);

    // Side engine louver strips on hood
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.05, 0.34, 0.82), shared.oliveDark, sgn * 1.01, 1.44, -2.58);
      // Heavy flared angled front wheel fenders hugging tall tires
      add(new THREE.BoxGeometry(0.46, 0.08, 1.12), shared.olive, sgn * 1.12, 1.32, -2.18);
      addR(new THREE.BoxGeometry(0.44, 0.07, 0.48), shared.olive, sgn * 1.12, 1.18, -2.86, -0.58, 0, 0);
      addR(new THREE.BoxGeometry(0.44, 0.07, 0.46), shared.olive, sgn * 1.12, 1.18, -1.52, 0.62, 0, 0);
      // Front fender amber marker lights
      add(new THREE.BoxGeometry(0.09, 0.09, 0.07), shared.amber, sgn * 1.18, 1.36, -2.78);
      // Black steel running board step below cab door
      add(new THREE.BoxGeometry(0.28, 0.07, 0.86), shared.metal, sgn * 1.16, 0.82, -1.42);
      // Heavy brush-guard grille bezel frames flanking radiator
      add(new THREE.BoxGeometry(0.38, 0.56, 0.14), shared.darkWell, sgn * 0.86, 1.38, -3.21);
    }

    // Wide center radiator mesh grille + iconic center circular emblem
    add(new THREE.BoxGeometry(1.18, 0.54, 0.08), shared.grille, 0, 1.38, -3.24);
    add(new THREE.BoxGeometry(1.24, 0.06, 0.10), shared.oliveDark, 0, 1.66, -3.24);
    add(new THREE.BoxGeometry(1.24, 0.06, 0.10), shared.oliveDark, 0, 1.10, -3.24);
    addR(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), shared.edge, 0, 1.38, -3.29, Math.PI / 2, 0, 0);

    // Massive flat steel channel front bumper + tow clevises + hanging chain hint
    add(new THREE.BoxGeometry(2.56, 0.34, 0.34), shared.metal, 0, 0.90, -3.32);
    for (const tx of [-0.66, 0.66]) {
      add(new THREE.BoxGeometry(0.10, 0.18, 0.18), shared.edge, tx, 0.92, -3.52);
      addR(new THREE.TorusGeometry(0.065, 0.02, 5, 8), shared.metal, tx, 0.84, -3.58, 0, Math.PI / 2, 0);
    }
    // Slight draped chain curve under bumper (matching photo!)
    for (let i = -3; i <= 3; i++) {
      const cx = i * 0.19;
      const cy = 0.72 - (1 - (i / 3) * (i / 3)) * 0.18;
      addR(new THREE.TorusGeometry(0.045, 0.014, 4, 6), shared.metal, cx, cy, -3.44, 0, (i % 2) * Math.PI * 0.5, 0);
    }

    // ----------------------------------------------------------------
    // 3. ARMORED OD-GREEN CAB, SPLIT WINDSHIELD, EXHAUST & INTERIOR
    // ----------------------------------------------------------------
    add(new THREE.BoxGeometry(2.26, 0.10, 1.28), shared.oliveDark, 0, 1.06, -1.48);
    add(new THREE.BoxGeometry(2.26, 0.10, 1.26), shared.olive, 0, 2.62, -1.46);
    add(new THREE.BoxGeometry(2.24, 0.76, 0.10), shared.olive, 0, 1.44, -2.12);
    add(new THREE.BoxGeometry(2.24, 1.62, 0.10), shared.olive, 0, 1.84, -0.84);

    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.10, 0.78, 1.24), shared.olive, sgn * 1.12, 1.44, -1.48);
      add(new THREE.BoxGeometry(0.10, 0.80, 0.14), shared.olive, sgn * 1.12, 2.20, -2.04);
      add(new THREE.BoxGeometry(0.10, 0.80, 0.18), shared.olive, sgn * 1.12, 2.20, -0.92);
      add(new THREE.BoxGeometry(0.03, 0.62, 0.92), shared.glass, sgn * 1.12, 2.20, -1.48);
      // Split front windshield panes + armored frame + wipers
      addR(new THREE.BoxGeometry(0.11, 0.80, 0.10), shared.oliveDark, sgn * 1.07, 2.20, -2.08, 0.16, 0, 0);
      addR(new THREE.BoxGeometry(0.96, 0.64, 0.03), shared.glass, sgn * 0.54, 2.20, -2.08, 0.16, 0, 0);
      addR(new THREE.BoxGeometry(0.028, 0.44, 0.028), shared.metal, sgn * 0.50, 2.04, -2.14, 0.16, 0, 0.22);
      // Heavy West Coast side mirrors on tubular steel cages
      add(new THREE.BoxGeometry(0.06, 0.42, 0.22), shared.metal, sgn * 1.34, 2.18, -1.96);
      add(new THREE.BoxGeometry(0.24, 0.03, 0.03), shared.metal, sgn * 1.22, 2.38, -1.96);
      add(new THREE.BoxGeometry(0.24, 0.03, 0.03), shared.metal, sgn * 1.22, 1.98, -1.96);
      addDecalCached(body, 'US-65', sgn * 1.18, 1.54, -1.48, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.82, 0.32, true);
    }
    // Split windshield center mullion
    addR(new THREE.BoxGeometry(0.09, 0.80, 0.10), shared.oliveDark, 0, 2.20, -2.08, 0.16, 0, 0);

    // Fat curved vertical exhaust stack hugging passenger rear door edge (matches photo!)
    add(new THREE.CylinderGeometry(0.09, 0.09, 1.82, 8), shared.oliveDark, 1.22, 1.92, -0.82);
    addR(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 8), shared.oliveDark, 1.14, 2.86, -0.82, 0, 0, 0.85);

    // Cab interior dashboard, steering wheel & seats
    add(new THREE.BoxGeometry(2.04, 0.32, 0.24), shared.dash, 0, 1.66, -2.00);
    steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.024, 6, 12), shared.metal);
    steerWheel.position.set(-0.56, 1.76, -1.78);
    steerWheel.rotation.x = -0.55;
    steerWheel.userData.dynamic = true;
    body.add(steerWheel);
    for (const sx of [-0.56, 0.56]) {
      add(new THREE.BoxGeometry(0.48, 0.12, 0.46), shared.seat, sx, 1.20, -1.42);
      add(new THREE.BoxGeometry(0.46, 0.56, 0.10), shared.seat, sx, 1.52, -1.20);
    }

    // ----------------------------------------------------------------
    // 4. ARMORED COMMAND BOX SHELTER, PORTHOLES & OVERHANGING BROW
    //    (exact silhouette from the M939 reference photo!)
    // ----------------------------------------------------------------
    // Heavy main armored rear shelter module
    add(new THREE.BoxGeometry(2.44, 2.18, 4.18), shared.olive, 0, 2.14, 1.26);
    // Slight sloped upper side roof bevel trim strips
    add(new THREE.BoxGeometry(2.48, 0.14, 4.22), shared.oliveDark, 0, 3.24, 1.26);

    // Iconic overhanging front armored intake/equipment brow perched above windshield!
    add(new THREE.BoxGeometry(2.44, 0.62, 1.48), shared.olive, 0, 2.98, -1.52);
    // 3 dark mesh radiator/vent bays across front face of overhang
    for (const bx of [-0.74, 0, 0.74]) {
      add(new THREE.BoxGeometry(0.66, 0.48, 0.06), shared.grille, bx, 2.98, -2.26);
      add(new THREE.BoxGeometry(0.68, 0.04, 0.09), shared.oliveDark, bx, 3.22, -2.27);
    }
    // Small roof brow floodlight pods hanging under left edge (matching photo!)
    for (const lx of [-1.02, -0.82, -0.62]) {
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 6), shared.edge, lx, 2.62, -2.20);
    }

    // 3 circular armored porthole windows on each side + side lockers + roof rail rack
    for (const sgn of [-1, 1]) {
      for (const pz of [0.22, 1.32, 2.42]) {
        // Dark thick circular steel porthole rim
        addR(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10), shared.oliveDark, sgn * 1.23, 2.46, pz, 0, 0, Math.PI / 2);
        // Bulletproof recessed circular glass
        addR(new THREE.CylinderGeometry(0.16, 0.16, 0.10, 10), shared.glass, sgn * 1.235, 2.46, pz, 0, 0, Math.PI / 2);
      }
      // Side lower riveted equipment locker panel
      add(new THREE.BoxGeometry(0.08, 0.56, 2.38), shared.oliveDark, sgn * 1.24, 1.34, 1.36);
      // Heavy rear tandem mudflaps & taillights
      add(new THREE.BoxGeometry(0.32, 0.58, 0.05), shared.rubber, sgn * 1.12, 0.56, 3.16);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.06), shared.tailRed, sgn * 0.94, 1.02, 3.36);
      // Roof top safety rail bars
      add(new THREE.BoxGeometry(0.04, 0.04, 5.56), shared.metal, sgn * 1.16, 3.42, 0.56);
      for (let rz = -2.10; rz <= 3.20; rz += 1.06) {
        add(new THREE.BoxGeometry(0.04, 0.18, 0.04), shared.metal, sgn * 1.16, 3.34, rz);
      }
    }
    // Rear armored shelter access door + center lock + boarding ladder
    add(new THREE.BoxGeometry(0.92, 1.62, 0.08), shared.oliveDark, 0, 1.98, 3.36);
    add(new THREE.BoxGeometry(0.05, 0.34, 0.09), shared.metal, 0.32, 1.94, 3.38);
    // Thin vertical whip antenna on left front fender
    add(new THREE.CylinderGeometry(0.014, 0.02, 1.85, 5), shared.metal, -1.18, 2.28, -2.72);

    lights = addHeadlights(body, [[-0.86, 1.38, -3.25], [0.86, 1.38, -3.25]], 24, shared, true);

    for (const [wx, wz, front] of [
      [-1.12, -2.18, true], [1.12, -2.18, true],
      [-1.12, 0.86, false], [1.12, 0.86, false],
      [-1.12, 2.22, false], [1.12, 2.22, false]
    ]) {
      const w = makeWheel(0.60, 0.44, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
      w.position.set(wx, 0.60, wz);
      root.add(w);
      wheels.push({ mesh: w, r: 0.60, steer: front });
    }
 } else if (type === 'apc') {
    const addR = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      parent.add(m);
      return m;
    };

    addAO(3.9, 8.2);

    // ----------------------------------------------------------------
    // 1. NARROW AMPHIBIOUS BOAT BELLY, AXLES & SUSPENSION (8x8 OO  OO)
    //    Authentic LAV-25 axle spacing: tighter front & rear pairs
    // ----------------------------------------------------------------
    const axleZ = [-1.96, -0.84, 0.58, 1.70];
    for (const az of axleZ) {
      addR(new THREE.CylinderGeometry(0.085, 0.085, 2.08, 6), shared.metal, 0, 0.56, az, 0, 0, Math.PI / 2, root);
      add(new THREE.BoxGeometry(0.32, 0.24, 0.28), shared.metal, 0, 0.56, az, root);
      // Visible vertical shock/spring struts above each axle pair
      for (const sgn of [-1, 1]) {
        add(new THREE.CylinderGeometry(0.05, 0.05, 0.46, 6), shared.darkWell, sgn * 0.78, 0.90, az, root);
      }
    }

    // Inner narrow boat hull tub (sits between wheels; sharp sloped amphibious bow!)
    // +X in extrudeSide = FRONT (-Z), -X = REAR (+Z)
    add(extrudeSide([
      [2.18, 0.62],   // front keel bottom ahead of wheel 1
      [3.28, 1.32],   // sharp shark-nose prow tip
      [1.30, 1.88],   // roof deck front edge
      [-2.58, 1.88],  // roof deck rear edge
      [-2.96, 1.38],  // rear upper transom edge
      [-2.88, 0.80],  // rear lower hull edge
      [-2.32, 0.62]   // rear boat kick-up for propellers
    ], 1.54, 0.02), shared.olive, 0, 0, 0);

    // Wide overhanging armored chine sponsons (creates real diamond/boat LAV cross-section!)
    add(extrudeSide([
      [2.44, 1.18],   // bottom lip ahead of wheel 1
      [3.28, 1.33],   // sharp front knife-edge prow
      [2.32, 1.58],   // lower front glacis shoulder
      [-2.74, 1.56],  // rear side shoulder
      [-2.94, 1.38],  // rear upper corner
      [-2.88, 1.18]   // rear bottom corner above prop
    ], 2.46, 0.025), shared.olive, 0, 0, 0);

    // Upper flat roof deck plate (narrower than chine so sides slope inward steeply)
    add(new THREE.BoxGeometry(1.96, 0.08, 3.88), shared.olive, 0, 1.86, -0.64);
    // Steeply sloped upper front glacis plate (matches prow -> roof deck)
    // dz = 1.98 (-3.28 -> -1.30), dy = 0.55 (1.33 -> 1.88) => angle = -0.271 rad
    addR(new THREE.BoxGeometry(2.00, 0.08, 2.08), shared.olive, 0, 1.59, -2.29, -0.271, 0, 0);

    // Angled armored side tumblehome walls bridging chine (±1.24) to roof (±0.98)
    // dx = -0.26, dy = 0.52 => length = 0.58, angle = 0.464 rad
    for (const sgn of [-1, 1]) {
      addR(new THREE.BoxGeometry(0.08, 0.58, 4.18), shared.olive, sgn * 1.12, 1.62, -0.46, 0, 0, sgn * 0.464);
      // Dark horizontal shadow strip / bolt lip under overhanging sponson edge
      add(new THREE.BoxGeometry(0.10, 0.07, 4.86), shared.oliveDark, sgn * 1.22, 1.17, -0.22);
      // Dark wheel-well ceiling recess directly over tires
      add(new THREE.BoxGeometry(0.56, 0.06, 4.78), shared.darkWell, sgn * 0.96, 1.16, -0.22);

      // Sloped front bow lower wedge cheeks (shark-nose corners ahead of wheel 1)
      addR(new THREE.BoxGeometry(0.42, 0.72, 0.88), shared.olive, sgn * 0.96, 1.00, -2.72, 0.58, 0, 0);
      addR(new THREE.BoxGeometry(0.32, 0.14, 0.52), shared.oliveDark, sgn * 1.06, 1.28, -3.02, 0.25, 0, 0);

      // Projecting rear corner sponson bumper pods flanking the twin infantry doors
      add(new THREE.BoxGeometry(0.48, 0.66, 0.66), shared.olive, sgn * 1.02, 1.05, 2.54);
      addR(new THREE.BoxGeometry(0.46, 0.12, 0.58), shared.oliveDark, sgn * 1.02, 0.72, 2.48, -0.18, 0, 0);

      // Rear twin shrouded marine propellers / water-jets tucked behind wheel 4!
      addR(new THREE.CylinderGeometry(0.19, 0.21, 0.26, 10), shared.metal, sgn * 0.88, 0.72, 2.38, Math.PI / 2, 0, 0);
      addR(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8), shared.darkWell, sgn * 0.88, 0.72, 2.40, Math.PI / 2, 0, 0);
      addR(new THREE.ConeGeometry(0.06, 0.14, 6), shared.edge, sgn * 0.88, 0.72, 2.52, Math.PI / 2, 0, 0);

      // Rear brake lights + amber side markers tucked cleanly on corner pods
      add(new THREE.BoxGeometry(0.16, 0.10, 0.05), shared.tailRed, sgn * 1.02, 1.02, 2.88);
      add(new THREE.BoxGeometry(0.08, 0.08, 0.05), shared.amber, sgn * 1.18, 1.02, 2.88);
      // Small front amber turn-signal lamps
      add(new THREE.BoxGeometry(0.08, 0.08, 0.05), shared.amber, sgn * 1.08, 1.38, -3.14);

      // Tactical hull stencil
      addDecalCached(body, '2-3', sgn * 1.26, 1.36, -0.45, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.82, 0.34, true);
    }

    // ----------------------------------------------------------------
    // 2. FRONT BOW TRIM VANE, TOW LUGS, ENGINE LOUVERS & DRIVER HATCH
    // ----------------------------------------------------------------
    // Folded amphibious trim vane (wave deflector board) right across front glacis nose
    addR(new THREE.BoxGeometry(1.94, 0.055, 0.44), shared.oliveDark, 0, 1.44, -3.02, -0.27, 0, 0);
    for (const tx of [-0.66, 0.66]) {
      add(new THREE.BoxGeometry(0.09, 0.14, 0.22), shared.metal, tx, 1.24, -3.18);
      addR(new THREE.TorusGeometry(0.06, 0.02, 5, 8), shared.edge, tx, 1.14, -3.12, 0, Math.PI / 2, 0);
    }
    // Heavy lower bow towing beam & clevis bar
    add(new THREE.BoxGeometry(1.60, 0.10, 0.14), shared.metal, 0, 0.82, -2.56);

    // Front-right armored engine radiator louver grille flush on upper glacis
    addR(new THREE.BoxGeometry(0.92, 0.06, 1.02), shared.grille, 0.42, 1.66, -2.06, -0.271, 0, 0);
    addR(new THREE.BoxGeometry(0.98, 0.04, 0.10), shared.oliveDark, 0.42, 1.62, -2.56, -0.271, 0, 0);

    // Front-left raised circular driver hatch + 3 glass vision periscope blocks
    add(new THREE.CylinderGeometry(0.26, 0.30, 0.09, 10), shared.oliveDark, -0.52, 1.72, -1.86);
    for (const px of [-0.68, -0.52, -0.36]) {
      add(new THREE.BoxGeometry(0.11, 0.09, 0.07), shared.metal, px, 1.76, -2.14);
      add(new THREE.BoxGeometry(0.08, 0.06, 0.03), shared.glass, px, 1.76, -2.18);
    }

    // Rear angled hull deck roof hatches
    for (const hx of [-0.46, 0.46]) {
      add(new THREE.BoxGeometry(0.62, 0.06, 0.72), shared.oliveDark, hx, 1.91, 1.65);
    }
    // Top roof rear grab rail & tie-down ribs
    for (let rz = 0.85; rz <= 2.35; rz += 0.5) {
      add(new THREE.BoxGeometry(1.90, 0.03, 0.05), shared.oliveDark, 0, 1.91, rz);
    }

    // ----------------------------------------------------------------
    // 3. SIDE EXHAUST MUFFLER, PIONEER GEAR, TARP ROLL & JERRY CANS
    // ----------------------------------------------------------------
    // Right side (+X): Iconic cylindrical armored muffler drum + heat shield!
    addR(new THREE.CylinderGeometry(0.16, 0.16, 1.48, 10), shared.metal, 1.24, 1.54, 0.18, Math.PI / 2, 0, 0);
    addR(new THREE.BoxGeometry(0.06, 0.24, 1.22), shared.oliveDark, 1.38, 1.54, 0.18, 0, 0, 0.25);
    // Right side wire stowage bin near rear corner
    addWireBasket(body, 1.18, 1.54, 1.78, 0.26, 0.28, 0.96, shared.metal);

    // Left side (-X): Rolled canvas tarp bedroll + external tool/jerry cans + stowage box
    addR(new THREE.CylinderGeometry(0.12, 0.12, 1.42, 8), shared.tarp, -1.24, 1.52, -0.58, Math.PI / 2, 0, 0);
    for (const sz of [-1.05, -0.10]) {
      add(new THREE.BoxGeometry(0.28, 0.04, 0.06), shared.metal, -1.23, 1.52, sz);
    }
    // Armored side pioneer tool box
    addR(new THREE.BoxGeometry(0.24, 0.28, 0.82), shared.oliveDark, -1.22, 1.56, 0.72, 0, 0, -0.35);
    // Twin jerry cans strapped at left rear quarter
    for (const cz of [1.56, 1.88]) {
      addR(new THREE.BoxGeometry(0.18, 0.34, 0.26), shared.olive, -1.22, 1.58, cz, 0, 0, -0.32);
    }

    // ----------------------------------------------------------------
    // 4. REAR TWIN INFANTRY DOORS (angled clean LAV-25 rear!)
    // ----------------------------------------------------------------
    // Recessed door frame angled slightly inward at top (dz/dy = rear transom slope)
    const rearSlope = -0.22;
    addR(new THREE.BoxGeometry(1.52, 1.02, 0.08), shared.darkWell, 0, 1.36, 2.74, rearSlope, 0, 0);
    for (const sgn of [-1, 1]) {
      addR(new THREE.BoxGeometry(0.70, 0.94, 0.08), shared.olive, sgn * 0.37, 1.36, 2.78, rearSlope, 0, 0);
      // Heavy vertical door hinges
      add(new THREE.BoxGeometry(0.08, 0.15, 0.12), shared.metal, sgn * 0.70, 1.62, 2.76);
      add(new THREE.BoxGeometry(0.08, 0.15, 0.12), shared.metal, sgn * 0.70, 1.12, 2.86);
      // Vision periscope block on each rear door
      add(new THREE.BoxGeometry(0.20, 0.10, 0.05), shared.metal, sgn * 0.37, 1.58, 2.77);
      add(new THREE.BoxGeometry(0.14, 0.06, 0.03), shared.glass, sgn * 0.37, 1.58, 2.80);
      // Lower boarding step & grab handle
      add(new THREE.BoxGeometry(0.26, 0.04, 0.10), shared.metal, sgn * 0.38, 0.86, 2.94);
    }
    // Center vertical locking bar + small rear tactical plate
    addR(new THREE.BoxGeometry(0.05, 0.38, 0.08), shared.metal, 0, 1.34, 2.82, rearSlope, 0, 0);
    addR(new THREE.BoxGeometry(0.26, 0.14, 0.04), shared.edge, 0, 1.12, 2.86, rearSlope, 0, 0);

    // ----------------------------------------------------------------
    // 5. LOW SLEEK WEDGE TURRET & 25MM M242 BUSHMASTER CHAIN GUN
    // ----------------------------------------------------------------
    turret = new THREE.Group();
    turret.position.set(0, 1.90, -0.45);
    turret.userData.skipMerge = true;
    body.add(turret);

    // Low sleek turret ring collar
    add(new THREE.CylinderGeometry(0.76, 0.82, 0.08, 12), shared.oliveDark, 0, 0.03, 0, turret);

    // Sharp low-profile sloped hexagonal wedge turret armor (iconic LAV-25 silhouette!)
    add(extrudeSide([
      [-1.02, 0.04],   // rear base
      [1.04, 0.04],    // front chin base
      [0.64, 0.44],    // crisp front sloped mantlet brow
      [-0.78, 0.46],   // flat low turret roof
      [-1.06, 0.22]    // sloped rear bustle undercut
    ], 1.56, 0.025), shared.olive, 0, 0, 0, turret);

    // Angled side armor cheek skirts flaring outward slightly
    for (const sgn of [-1, 1]) {
      addR(new THREE.BoxGeometry(0.10, 0.40, 1.38), shared.oliveDark, sgn * 0.80, 0.24, -0.02, 0, 0, sgn * 0.28, turret);
      // Iconic 4-tube smoke grenade launcher cluster angled forward on BOTH turret cheeks!
      for (let g = 0; g < 4; g++) {
        addR(
          new THREE.CylinderGeometry(0.038, 0.038, 0.26, 6),
          shared.metal,
          sgn * 0.86,
          0.26 + (g % 2) * 0.06,
          -0.56 + Math.floor(g / 2) * 0.14,
          0.88,
          0,
          sgn * -0.42,
          turret
        );
      }
      // Roof commander & gunner hatch rings + tiny armored vision blocks
      add(new THREE.CylinderGeometry(0.24, 0.28, 0.10, 8), shared.oliveDark, sgn * 0.34, 0.50, 0.12, turret);
    }

    // Large gunner day/thermal sight armored doghouse on right turret roof
    add(new THREE.BoxGeometry(0.28, 0.20, 0.36), shared.oliveDark, 0.48, 0.50, -0.44, turret);
    add(new THREE.BoxGeometry(0.20, 0.12, 0.04), shared.glass, 0.48, 0.50, -0.63, turret);

    // Wide rear wire bustle rack (exact LAV-25 look!)
    addWireBasket(turret, 0, 0.28, 1.24, 1.48, 0.34, 0.54, shared.metal);

    // Twin tall thin whip antennas on rear turret bustle corners
    add(new THREE.CylinderGeometry(0.012, 0.020, 2.35, 5), shared.metal, -0.68, 1.48, 1.22, turret);
    add(new THREE.CylinderGeometry(0.012, 0.020, 2.10, 5), shared.metal, 0.68, 1.36, 1.22, turret);

    // Gun pivot & 25mm M242 Bushmaster chain gun + coaxial stub
    gunPivot = new THREE.Group();
    gunPivot.position.set(0, 0.24, -0.82);
    gunPivot.userData.skipMerge = true;
    turret.add(gunPivot);

    barrelRecoil = new THREE.Group();
    barrelRecoil.userData.skipMerge = true;
    gunPivot.add(barrelRecoil);

    // Armored narrow mantlet rotor block
    add(new THREE.BoxGeometry(0.32, 0.22, 0.36), shared.oliveDark, 0, 0, -0.10, barrelRecoil);
    // Heavy fluted jacket sleeve
    addR(new THREE.CylinderGeometry(0.056, 0.068, 0.52, 8), shared.gunMetal, 0, 0, -0.42, Math.PI / 2, 0, 0, barrelRecoil);
    // Long thin 25mm chain gun barrel
    addR(new THREE.CylinderGeometry(0.032, 0.044, 1.62, 8), shared.gunMetal, 0, 0, -1.36, Math.PI / 2, 0, 0, barrelRecoil);
    // Flared iconic M242 flash suppressor muzzle brake
    addR(new THREE.CylinderGeometry(0.058, 0.048, 0.22, 8), shared.edge, 0, 0, -2.20, Math.PI / 2, 0, 0, barrelRecoil);
    // Subtle coaxial 7.62mm machine gun barrel right beside main gun
    addR(new THREE.CylinderGeometry(0.014, 0.016, 0.42, 6), shared.metal, 0.12, 0.02, -0.34, Math.PI / 2, 0, 0, barrelRecoil);

    muzzleFlash = makeFlashGroup(0.75);
    muzzleFlash.position.set(0, 0, -2.38);
    barrelRecoil.add(muzzleFlash);

    // Brush-guarded twin headlights mounted on the sharp front prow corners
    lights = addHeadlights(body, [[-0.96, 1.44, -3.02], [0.96, 1.44, -3.02]], 26, shared, true);

    // Authentic 8x8 paired wheel running gear (OO  OO)
    for (const wz of axleZ) {
      const front = wz < 0;
      for (const sgn of [-1, 1]) {
        const w = makeWheel(0.56, 0.40, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
        w.position.set(sgn * 1.02, 0.56, wz);
        root.add(w);
        wheels.push({ mesh: w, r: 0.56, steer: front });
      }
    }
 } else if (type === 'tank') {
    const addR = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      parent.add(m);
      return m;
    };

    addAO(4.6, 9.0);
    trackTex = makeTrackTex();
    const trkMat = new THREE.MeshLambertMaterial({ map: trackTex, emissive: 0x0b0a08 });

    // ----------------------------------------------------------------
    // 1. LOW WIDE COMPOSITE HULL, GLACIS, HEADLIGHTS & TURBINE EXHAUST
    // ----------------------------------------------------------------
    add(extrudeSide([
      [-3.68, 0.56],  // rear lower hull edge
      [2.52, 0.50],   // front lower hull keel
      [3.66, 1.00],   // sharp chisel bow nose
      [2.24, 1.32],   // upper glacis meets turret ring deck
      [-3.38, 1.38],  // raised rear turbine engine deck
      [-3.68, 0.94]   // rear turbine exhaust panel
    ], 2.38, 0.03), shared.tan, 0, 0, 0);

    // Front chisel glacis bolt strip, heavy tow lugs & driver's central hatch + 3 periscopes
    for (const tx of [-0.74, 0.74]) {
      add(new THREE.BoxGeometry(0.14, 0.16, 0.28), shared.edge, tx, 0.90, -3.72);
    }
    add(new THREE.BoxGeometry(0.68, 0.08, 0.44), shared.tanDark, 0, 1.33, -2.54);
    for (const px of [-0.20, 0, 0.20]) {
      add(new THREE.BoxGeometry(0.13, 0.07, 0.06), shared.metal, px, 1.38, -2.74);
      add(new THREE.BoxGeometry(0.10, 0.04, 0.03), shared.glass, px, 1.38, -2.78);
    }

    // Massive rear turbine exhaust louver grille deck + side armor exhaust bumperettes
    add(new THREE.BoxGeometry(2.16, 0.10, 1.56), shared.grille, 0, 1.40, 2.28);
    add(new THREE.BoxGeometry(2.38, 0.46, 0.10), shared.grille, 0, 1.06, 3.69);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.28, 0.42, 0.14), shared.tanDark, sgn * 1.18, 1.06, 3.70);
      add(new THREE.BoxGeometry(0.18, 0.10, 0.05), shared.tailRed, sgn * 1.18, 1.18, 3.78);
    }

    // ----------------------------------------------------------------
    // 2. SLOPED TRACKS, 7 ROAD WHEELS, RAISED SPROCKET & TUSK SKIRTS
    // ----------------------------------------------------------------
    for (const sgn of [-1, 1]) {
      // Track belt wraps (bottom run + top run + angled front idler & rear sprocket slopes)
      add(new THREE.BoxGeometry(0.64, 0.12, 5.10), trkMat, sgn * 1.46, 0.08, 0.00);
      add(new THREE.BoxGeometry(0.64, 0.12, 6.26), trkMat, sgn * 1.46, 0.90, 0.00);
      addR(new THREE.BoxGeometry(0.64, 0.12, 1.08), trkMat, sgn * 1.46, 0.44, -2.90, -0.76, 0, 0);
      addR(new THREE.BoxGeometry(0.64, 0.12, 1.08), trkMat, sgn * 1.46, 0.44, 2.90, 0.76, 0, 0);

      // Thick top armored fender deck overhanging tracks
      add(new THREE.BoxGeometry(0.84, 0.16, 7.26), shared.tanDark, sgn * 1.48, 1.24, 0.00);
      // Angled front mudguard brow lip over front idler (matches photos 1 & 2!)
      addR(new THREE.BoxGeometry(0.84, 0.10, 0.56), shared.tan, sgn * 1.48, 1.10, -3.52, -0.52, 0, 0);

      // 7 heavy armored side skirts + raised TUSK ARAT reactive armor blocks (matches photo 3!)
      for (let s = 0; s < 7; s++) {
        const sz = -2.84 + s * 0.94;
        const h = s === 0 ? 0.68 : 0.58;
        add(new THREE.BoxGeometry(0.14, h, 0.89), s === 0 ? shared.tanDark : shared.tan, sgn * 1.84, 0.92, sz);
        // Raised TUSK ERA tile blocks on middle 5 armored skirts
        if (s >= 1 && s <= 5) {
          add(new THREE.BoxGeometry(0.09, 0.36, 0.74), shared.tanDark, sgn * 1.94, 0.94, sz);
          add(new THREE.BoxGeometry(0.04, 0.34, 0.04), shared.metal, sgn * 1.98, 0.94, sz - 0.18);
          add(new THREE.BoxGeometry(0.04, 0.34, 0.04), shared.metal, sgn * 1.98, 0.94, sz + 0.18);
        }
      }

      // Rear armored mudflap
      add(new THREE.BoxGeometry(0.46, 0.44, 0.06), shared.rubber, sgn * 1.46, 0.52, 3.48);
      addDecalCached(body, 'A-12', sgn * 1.93, 0.98, -2.10, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.82, 0.32, true);

      // 7 road wheels + raised front idler + raised rear drive sprocket
      for (let i = 0; i < 7; i++) {
        const w = makeWheel(0.34, 0.66, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
        w.position.set(sgn * 1.46, 0.36, -2.40 + i * 0.80);
        root.add(w);
        wheels.push({ mesh: w, r: 0.34, steer: false });
      }
      const idler = makeWheel(0.28, 0.62, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
      idler.position.set(sgn * 1.46, 0.68, -3.16);
      root.add(idler);
      wheels.push({ mesh: idler, r: 0.28, steer: false });

      const sprocket = makeWheel(0.30, 0.64, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
      sprocket.position.set(sgn * 1.46, 0.66, 3.16);
      root.add(sprocket);
      wheels.push({ mesh: sprocket, r: 0.30, steer: false });
    }

    // ----------------------------------------------------------------
    // 3. M1A2 ARROWHEAD TURRET, CHEEK ARMOR, OPTICS, CROWS & BUSTLE
    // ----------------------------------------------------------------
    turret = new THREE.Group();
    turret.position.set(0, 1.38, -0.35);
    turret.userData.skipMerge = true;
    body.add(turret);

    // Core low bustle & turret body (wide flat rear bustle extending far back!)
    add(extrudeSide([
      [-2.16, 0.04],   // rear bustle bottom
      [1.36, 0.04],    // front chin base
      [1.56, 0.36],    // central mantlet recess brow
      [1.26, 0.70],    // roof front lip
      [-1.42, 0.74],   // long flat roof top
      [-2.20, 0.44]    // sloped rear bustle edge
    ], 2.58, 0.025), shared.tan, 0, 0, 0, turret);

    // SIGNATURE ABRAMS COMPOUND-ANGLED ARROWHEAD COMPOSITE CHEEKS!
    // Outer edges sweep sharply backward (-Z inner mantlet -> +Z outer cheek) & lean back!
    for (const sgn of [-1, 1]) {
      const cheek = new THREE.Group();
      cheek.position.set(sgn * 0.90, 0.36, -1.56);
      cheek.rotation.order = 'YXZ';
      cheek.rotation.y = sgn * -0.44;  // arrowhead V-sweep outward-back
      cheek.rotation.x = 0.40;         // composite armor vertical slope back
      turret.add(cheek);
      add(new THREE.BoxGeometry(1.18, 0.74, 0.56), shared.tan, 0, 0, 0, cheek);
      add(new THREE.BoxGeometry(1.10, 0.08, 0.60), shared.tanDark, 0, 0.38, 0, cheek);

      // Side armor bustle skirts + spare rack frame + 6-tube smoke grenade launcher cluster!
      add(new THREE.BoxGeometry(0.14, 0.54, 1.88), shared.tanDark, sgn * 1.32, 0.40, 0.86, turret);
      addWireBasket(turret, sgn * 1.48, 0.42, 0.96, 0.24, 0.42, 2.08, shared.metal);
      for (let g = 0; g < 6; g++) {
        addR(
          new THREE.CylinderGeometry(0.044, 0.044, 0.28, 6),
          shared.gunMetal,
          sgn * 1.44,
          0.34 + (g % 2) * 0.09,
          -0.98 + Math.floor(g / 2) * 0.14,
          0.86,
          0,
          sgn * -0.32,
          turret
        );
      }
    }

    // Wide rear wire bustle rack packed behind turret (matches photos 1 & 3!)
    addWireBasket(turret, 0, 0.44, 2.58, 2.48, 0.48, 0.78, shared.metal);

    // Gunner's Primary Sight (GPS thermal "doghouse" box on right turret roof)
    add(new THREE.BoxGeometry(0.46, 0.30, 0.58), shared.tanDark, 0.74, 0.86, -1.04, turret);
    add(new THREE.BoxGeometry(0.30, 0.18, 0.05), shared.glass, 0.74, 0.86, -1.34, turret);

    // Commander's Independent Thermal Viewer (CITV sensor pod on left roof)
    add(new THREE.CylinderGeometry(0.22, 0.24, 0.34, 8), shared.tanDark, -0.74, 0.88, -0.88, turret);
    add(new THREE.BoxGeometry(0.20, 0.12, 0.05), shared.glass, -0.74, 0.94, -1.10, turret);

    // Commander cupola + TUSK bulletproof shield glass panels + M2 .50 cal CROWS!
    add(new THREE.CylinderGeometry(0.38, 0.42, 0.20, 10), shared.tanDark, 0.56, 0.82, 0.12, turret);
    for (const ang of [-0.55, 0.55]) {
      const sh = new THREE.Group();
      sh.position.set(0.56 + Math.sin(ang) * 0.38, 1.06, 0.12 - Math.cos(ang) * 0.38);
      sh.rotation.y = -ang;
      turret.add(sh);
      add(new THREE.BoxGeometry(0.30, 0.28, 0.04), shared.tanDark, 0, 0, 0, sh);
      add(new THREE.BoxGeometry(0.20, 0.18, 0.05), shared.glass, 0, 0.02, 0, sh);
    }
    // Roof-mounted M2 .50 cal + sight box
    add(new THREE.BoxGeometry(0.16, 0.14, 0.42), shared.gunMetal, 0.56, 1.06, -0.18, turret);
    addR(new THREE.CylinderGeometry(0.022, 0.028, 0.86, 6), shared.gunMetal, 0.56, 1.08, -0.76, Math.PI / 2, 0, 0, turret);

    // Loader's hatch + flat spare road wheel strapped on turret roof (photo 1!)
    add(new THREE.CylinderGeometry(0.32, 0.34, 0.12, 8), shared.tanDark, -0.58, 0.79, 0.18, turret);
    const spareRw = makeWheel(0.30, 0.22, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
    spareRw.rotation.z = Math.PI / 2;
    spareRw.position.set(-0.62, 0.86, 1.12);
    spareRw.userData.skipMerge = true; // protect shared.wheelCache geometries
    turret.add(spareRw);

    // Twin tall whip antennas on rear turret bustle corners
    add(new THREE.CylinderGeometry(0.014, 0.024, 2.65, 5), shared.metal, -1.10, 1.98, 1.92, turret);
    add(new THREE.CylinderGeometry(0.014, 0.024, 2.40, 5), shared.metal, 1.10, 1.86, 1.92, turret);

    // ----------------------------------------------------------------
    // 4. 120MM M256 SMOOTHBORE CANNON (with offset bore evacuator & MRS!)
    // ----------------------------------------------------------------
    gunPivot = new THREE.Group();
    gunPivot.position.set(0, 0.40, -1.78);
    gunPivot.userData.skipMerge = true;
    turret.add(gunPivot);

    // Armored central gun mantlet block nestled between arrowhead cheeks
    add(new THREE.BoxGeometry(0.76, 0.46, 0.62), shared.tanDark, 0, 0, 0.04, gunPivot);

    barrelRecoil = new THREE.Group();
    barrelRecoil.userData.skipMerge = true;
    gunPivot.add(barrelRecoil);

    // Thermal-shrouded rear 120mm barrel segment
    addR(new THREE.CylinderGeometry(0.095, 0.118, 2.08, 10), shared.tan, 0, 0, -1.18, Math.PI / 2, 0, 0, barrelRecoil);
    // Signature offset cylindrical bore evacuator (fume extractor)
    addR(new THREE.CylinderGeometry(0.162, 0.162, 0.82, 10), shared.tanDark, 0, 0.028, -2.54, Math.PI / 2, 0, 0, barrelRecoil);
    // Long forward thermal sleeve segment
    addR(new THREE.CylinderGeometry(0.082, 0.095, 2.34, 10), shared.tan, 0, 0, -4.02, Math.PI / 2, 0, 0, barrelRecoil);
    // Muzzle ring collar + iconic Muzzle Reference Sensor (MRS) mast
    addR(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 10), shared.edge, 0, 0, -5.18, Math.PI / 2, 0, 0, barrelRecoil);
    add(new THREE.BoxGeometry(0.045, 0.16, 0.055), shared.metal, 0, 0.13, -5.16, barrelRecoil);

    muzzleFlash = makeFlashGroup(1.85);
    muzzleFlash.position.set(0, 0, -5.58);
    barrelRecoil.add(muzzleFlash);

    // Twin armored brow headlights on hull front shoulders (matches photos 1 & 2!)
    lights = addHeadlights(body, [[-1.06, 1.24, -3.12], [1.06, 1.24, -3.12]], 28, shared, true);
  }

  mergeStaticGroup(body);
  if (turret) mergeStaticGroup(turret);
  if (gunPivot) mergeStaticGroup(gunPivot);
  if (barrelRecoil) mergeStaticGroup(barrelRecoil);

  return { root, body, wheels, steerWheel, turret, gunPivot, barrelRecoil, muzzleFlash, trackTex, lights };
}
