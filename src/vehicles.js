import * as THREE from 'three';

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

function makeArmorBundle(baseHex, streakHex, dirtHex = '#6c5a3e', emissiveHex = 0x16120c, shin = 12) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const bcv = document.createElement('canvas'); bcv.width = 128; bcv.height = 128;
  const bctx = bcv.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 128, 128);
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
  bctx.strokeStyle = '#262626'; bctx.lineWidth = 1.5;
  for (const p of [2, 128]) {
    ctx.strokeRect(p, p, 124, 124); ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
    bctx.strokeRect(p / 2, p / 2, 62, 62); bctx.beginPath(); bctx.moveTo(0, p / 2); bctx.lineTo(128, p / 2); bctx.moveTo(p / 2, 0); bctx.lineTo(p / 2, 128); bctx.stroke();
  }
  ctx.globalAlpha = 0.48; ctx.fillStyle = '#221e17'; bctx.fillStyle = '#e0e0e0';
  for (let p = 10; p < 256; p += 16) for (const ry of [7, 122, 134, 249]) { ctx.fillRect(p, ry, 2, 2); bctx.fillRect(p * 0.5, ry * 0.5, 1.5, 1.5); }
  ctx.globalAlpha = 1;
  const mg = ctx.createLinearGradient(0, 150, 0, 256);
  mg.addColorStop(0, 'rgba(96,80,56,0)'); mg.addColorStop(0.65, dirtHex + '42'); mg.addColorStop(1, dirtHex + '82');
  ctx.fillStyle = mg; ctx.fillRect(0, 150, 256, 106);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: new THREE.CanvasTexture(bcv), bumpScale: 0.036, emissive: emissiveHex, specular: 0x3b362a, shininess: shin });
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
  return new THREE.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 0.06, emissive: 0x090907, specular: 0x1c1c18, shininess: 6 });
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
  g.add(p1, p2, p3); g.visible = false; return g;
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
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, treadW, 20), matTire); tire.rotation.z = Math.PI / 2; tmp.add(tire);
    const torGeo = new THREE.TorusGeometry(radius - tube, tube, 7, 20); torGeo.rotateY(Math.PI / 2);
    for (const sgn of [-1, 1]) { const sh = new THREE.Mesh(torGeo, matSidewall); sh.position.x = sgn * (width * 0.5 - tube); tmp.add(sh); }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width * 0.80, 12), matRim); rim.rotation.z = Math.PI / 2; tmp.add(rim);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.52, radius * 0.045, 5, 12), matMetal); lip.rotation.y = Math.PI / 2;
    for (const sgn of [-1, 1]) { const lr = lip.clone(); lr.position.x = sgn * (width * 0.42); tmp.add(lr); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.27, width * 0.92, 8), matMetal); hub.rotation.z = Math.PI / 2; tmp.add(hub);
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
  const bezelGeo = new THREE.CylinderGeometry(0.10, 0.11, 0.08, 12); bezelGeo.rotateX(Math.PI / 2);
  const bGeo = new THREE.CylinderGeometry(0.078, 0.085, 0.07, 12); bGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(beamLen * 0.28, beamLen, 10, 1, true);
  coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -beamLen * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, y, z] of positions) {
    const bez = new THREE.Mesh(bezelGeo, shared.metal); bez.position.set(x, y, z + 0.02); root.add(bez);
    const bm = new THREE.Mesh(bGeo, shared.lampOff.clone()); bm.position.set(x, y, z - 0.01); bm.userData.dynamic = true; root.add(bm); bulbs.push(bm);
    if (cage) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 0.10), shared.metal); hood.position.set(x, y + 0.095, z - 0.05); root.add(hood);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.06), shared.metal); bot.position.set(x, y - 0.09, z - 0.06); root.add(bot);
    }
    const cone = new THREE.Mesh(coneGeo, beamMat); cone.position.set(x, y - 0.1, z - 0.1); cone.rotation.x = 0.08; cone.visible = false; cone.userData.dynamic = true; root.add(cone); beams.push(cone);
  }
  return { bulbs, beams };
}

function addDecal(parent, text, x, y, z, ry, w = 0.78, h = 0.36, chevron = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), makeStencilDecal(text, chevron));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
}

// CLEAN HOLLOW ROUND MRO SCOPE — riser sits STRICTLY BELOW outer housing (-0.066), zero block inside glass!
function addMountedRoundScope(parent, x, y, z, shared) {
  const s = new THREE.Group(); s.position.set(x, y, z); parent.add(s);
  const addS = (geo, mat, lx, ly, lz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(lx, ly, lz); m.rotation.set(rx, ry, rz); s.add(m); return m; };
  // Riser mount strictly between M2 receiver top (-0.10) and scope outer bottom (-0.065)
  addS(new THREE.BoxGeometry(0.050, 0.032, 0.085), shared.metal, 0, -0.082, 0);
  const prof = [
    new THREE.Vector2(0.052, -0.065), new THREE.Vector2(0.065, -0.065), new THREE.Vector2(0.067, -0.035),
    new THREE.Vector2(0.056, -0.006), new THREE.Vector2(0.056, 0.055), new THREE.Vector2(0.050, 0.065),
    new THREE.Vector2(0.043, 0.065), new THREE.Vector2(0.044, 0.010), new THREE.Vector2(0.052, -0.065)
  ];
  const tubeGeo = new THREE.LatheGeometry(prof, 22); tubeGeo.rotateX(Math.PI / 2);
  addS(tubeGeo, shared.gunMetal, 0, 0, 0);
  addS(new THREE.CylinderGeometry(0.028, 0.032, 0.030, 14), shared.metal, 0, 0.062, -0.005);
  addS(new THREE.CylinderGeometry(0.022, 0.024, 0.022, 14), shared.metal, 0.054, 0, -0.005, 0, 0, -Math.PI / 2);
  addS(new THREE.CircleGeometry(0.049, 20), shared.glass, 0, 0, -0.045);
  addS(new THREE.CircleGeometry(0.0022, 12), new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.96, depthWrite: false }), 0, 0, 0.012);
}

export function createVehicleSharedMaterials() {
  return {
    tan: makeArmorBundle('#cab58d', '#b29d76', '#6e5c40', 0x1b160e, 12),
    tanDark: makeArmorBundle('#a6926e', '#8e7a58', '#5c4c34', 0x14110b, 12),
    olive: makeArmorBundle('#62674b', '#4b5038', '#4d432e', 0x131510, 12),
    oliveDark: makeArmorBundle('#4b513e', '#3a3f2f', '#3d3626', 0x171a12, 12),
    camo: makeArmorBundle('#c1ab82', '#94825c', '#66543b', 0x19140d, 12),
    grille: new THREE.MeshLambertMaterial({ map: makeLouverTex(), emissive: 0x0e0d0a }),
    metal: new THREE.MeshPhongMaterial({ color: 0x353833, emissive: 0x0c0d0b, specular: 0x5c625a, shininess: 28 }),
    darkWell: new THREE.MeshLambertMaterial({ color: 0x1a1a17 }),
    gunMetal: new THREE.MeshPhongMaterial({ color: 0x242726, emissive: 0x0a0b0a, specular: 0x707875, shininess: 52 }),
    edge: new THREE.MeshPhongMaterial({ color: 0x827962, specular: 0x45483e, shininess: 18 }),
    rim: new THREE.MeshPhongMaterial({ color: 0xc2ae88, emissive: 0x18140d, specular: 0x423b2e, shininess: 14 }),
    tire: makeTireMat(), rubber: new THREE.MeshLambertMaterial({ color: 0x242521, emissive: 0x080807 }), tarp: makeCanvasTarpMat(),
    wood: new THREE.MeshLambertMaterial({ color: 0x6b553b }), rust: new THREE.MeshPhongMaterial({ color: 0x704635, specular: 0x2d221c, shininess: 8 }),
    seat: new THREE.MeshLambertMaterial({ color: 0x575344, emissive: 0x12110d }),
    dash: new THREE.MeshLambertMaterial({ map: makeDashTex(), emissive: 0x181a15 }),
    glass: new THREE.MeshPhongMaterial({ color: 0x34525e, specular: 0xb6d0dc, shininess: 88, transparent: true, opacity: 0.24, depthWrite: false }),
    amber: new THREE.MeshBasicMaterial({ color: 0xf29c35 }), tailRed: new THREE.MeshBasicMaterial({ color: 0xa82a20 }),
    lampOff: new THREE.MeshBasicMaterial({ color: 0x7a786c }), lampOn: new THREE.MeshBasicMaterial({ color: 0xfff3c8 }),
    aoMat: new THREE.MeshBasicMaterial({ map: makeAOTex(), transparent: true, depthWrite: false }),
    wheelCache: new Map()
  };
}

export function buildVehicleMesh(type, shared) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wheels = []; let steerWheel = null, turret = null, gunPivot = null, barrelRecoil = null, muzzleFlash = null, trackTex = null;
  let lights = { bulbs: [], beams: [] };
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const addAO = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shared.aoMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; root.add(m); };

  if (type === 'jeep') {
    // --- REAL AM GENERAL M1151 PROPORTIONS: 4.92m L x 2.30m W x 1.98m H, 3.30m Wheelbase (±1.65), 37" Tires (r=0.47)! ---
    addAO(3.6, 6.2);
    add(new THREE.BoxGeometry(1.48, 0.22, 4.78), shared.darkWell, 0, 0.62, 0);
    for (const az of [-1.65, 1.65]) {
      add(new THREE.CylinderGeometry(0.08, 0.08, 2.16, 6), shared.metal, 0, 0.49, az, root).rotation.z = Math.PI / 2;
      add(new THREE.SphereGeometry(0.15, 6, 6), shared.metal, 0, 0.49, az, root);
    }
    // Full-length wide cab floorpan
    add(new THREE.BoxGeometry(2.24, 0.10, 4.78), shared.oliveDark, 0, 0.72, 0);

    // Long wide flat HMMWV Clam-Shell Hood (z = -2.42 .. -0.60 = 1.82m!)
    add(extrudeSide([[0.60, 0.74], [2.42, 0.74], [2.42, 1.18], [2.26, 1.24], [0.60, 1.38]], 1.54, 0.03), shared.tan, 0, 0, 0);
    add(new THREE.BoxGeometry(2.24, 0.10, 1.82), shared.tan, 0, 1.27, -1.50).rotation.x = 0.08;
    add(new THREE.BoxGeometry(1.02, 0.04, 0.80), shared.grille, 0, 1.31, -1.52).rotation.x = 0.08;
    // Iconic 7-slot front grille + round inset headlights + amber signals + bull bar
    add(new THREE.BoxGeometry(2.22, 0.44, 0.16), shared.tan, 0, 0.96, -2.36);
    add(new THREE.BoxGeometry(1.06, 0.30, 0.08), shared.darkWell, 0, 0.96, -2.44);
    for (let sx = -0.42; sx <= 0.43; sx += 0.14) add(new THREE.BoxGeometry(0.055, 0.30, 0.09), shared.tan, sx, 0.96, -2.45);
    add(new THREE.BoxGeometry(2.36, 0.20, 0.26), shared.metal, 0, 0.70, -2.48);
    add(new THREE.BoxGeometry(0.58, 0.15, 0.20), shared.darkWell, 0, 0.82, -2.52);
    for (const tx of [-0.68, 0.68]) add(new THREE.BoxGeometry(0.08, 0.14, 0.18), shared.edge, tx, 0.70, -2.62);
    for (const bx of [-1.14, -0.48, -0.18, 0.18, 0.48, 1.14]) add(new THREE.BoxGeometry(0.044, 0.54, 0.044), shared.metal, bx, 0.99, -2.56);
    for (const gy of [0.85, 1.10, 1.26]) add(new THREE.BoxGeometry(2.30, 0.044, 0.044), shared.metal, 0, gy, -2.56);
    for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.20, 0.09, 0.08), shared.amber, sgn * 0.94, 0.98, -2.44);

    // Continuous Molded Trapezoidal Wheel Arches wrapping 37" tires (±1.65)
    for (const sgn of [-1, 1]) {
      for (const wz of [-1.65, 1.65]) {
        add(extrudeSide([[-wz - 0.62, 0.76], [-wz - 0.44, 1.07], [-wz + 0.44, 1.07], [-wz + 0.62, 0.76], [-wz + 0.50, 0.76], [-wz + 0.36, 0.98], [-wz - 0.36, 0.98], [-wz - 0.50, 0.76]], 0.30, 0.015), shared.tanDark, sgn * 1.08, 0, 0);
        add(new THREE.BoxGeometry(0.26, 0.42, 0.96), shared.darkWell, sgn * 0.88, 0.82, wz);
      }
      // Rocker panel armor between wheels
      add(new THREE.BoxGeometry(0.20, 0.18, 2.08), shared.tanDark, sgn * 1.10, 0.82, 0);
    }

    // Split Armored Windshield + Wipers
    add(new THREE.BoxGeometry(2.22, 0.10, 0.10), shared.tanDark, 0, 1.40, -0.60);
    add(new THREE.BoxGeometry(2.22, 0.10, 0.10), shared.tanDark, 0, 1.93, -0.44);
    add(new THREE.BoxGeometry(0.11, 0.56, 0.10), shared.tanDark, 0, 1.66, -0.52).rotation.x = -0.28;
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.12, 0.56, 0.10), shared.tanDark, sgn * 1.04, 1.66, -0.52).rotation.x = -0.28;
      add(new THREE.BoxGeometry(0.92, 0.46, 0.03), shared.glass, sgn * 0.52, 1.66, -0.52).rotation.x = -0.28;
      add(new THREE.BoxGeometry(0.022, 0.34, 0.022), shared.metal, sgn * 0.48, 1.56, -0.56).rotation.z = -0.35;
    }

    // Roof + Gentle 29° Real M1151 Slantback (z=+0.96 y=1.98 → z=+2.40 y=1.18, exact rx=+0.507!)
    add(new THREE.BoxGeometry(2.22, 0.10, 0.58), shared.tan, 0, 1.98, -0.15);
    add(new THREE.BoxGeometry(2.22, 0.10, 0.38), shared.tan, 0, 1.98, 0.78);
    for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.60, 0.10, 0.50), shared.tan, sgn * 0.81, 1.98, 0.36);
    add(new THREE.BoxGeometry(2.04, 0.08, 1.65), shared.tanDark, 0, 1.58, 1.68).rotation.x = 0.507;
    add(new THREE.BoxGeometry(2.14, 0.44, 0.12), shared.tan, 0, 0.96, 2.38);
    add(new THREE.BoxGeometry(0.84, 0.06, 0.06), shared.metal, 0, 1.24, 2.26);
    const spare = makeWheel(0.45, 0.30, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
    spare.rotation.y = Math.PI / 2; spare.position.set(0.32, 1.12, 2.60); body.add(spare);
    for (const rx of [-0.90, 0.90]) add(new THREE.BoxGeometry(0.18, 0.10, 0.06), shared.tailRed, rx, 0.96, 2.45);

    // 4 Up-Armored Doors + Inner Trim + Rear Slantback Quarter Panels (zero tire clipping!)
    for (const sgn of [-1, 1]) {
      add(extrudeSide([[-0.96, 1.98], [-2.40, 1.18], [-2.40, 0.74], [-0.96, 0.74]], 0.14, 0.02), shared.tan, sgn * 1.04, 0, 0);
      add(new THREE.BoxGeometry(0.15, 0.64, 1.56), shared.tan, sgn * 1.08, 1.06, 0.18);
      add(new THREE.BoxGeometry(0.05, 0.52, 1.46), shared.oliveDark, sgn * 0.98, 1.06, 0.18);
      add(new THREE.BoxGeometry(0.08, 0.06, 0.40), shared.metal, sgn * 0.94, 1.18, -0.06);
      add(new THREE.BoxGeometry(0.08, 0.06, 0.40), shared.metal, sgn * 0.94, 1.18, 0.58);
      add(new THREE.BoxGeometry(0.14, 0.58, 0.14), shared.tan, sgn * 1.08, 1.66, -0.44);
      add(new THREE.BoxGeometry(0.14, 0.58, 0.16), shared.tan, sgn * 1.08, 1.66, 0.22);
      add(new THREE.BoxGeometry(0.14, 0.58, 0.16), shared.tan, sgn * 1.08, 1.66, 0.90);
      for (const wz of [-0.11, 0.56]) {
        add(new THREE.BoxGeometry(0.16, 0.08, 0.54), shared.tanDark, sgn * 1.09, 1.92, wz);
        add(new THREE.BoxGeometry(0.16, 0.08, 0.54), shared.tanDark, sgn * 1.09, 1.40, wz);
        add(new THREE.BoxGeometry(0.03, 0.44, 0.44), shared.glass, sgn * 1.08, 1.66, wz);
      }
      add(new THREE.BoxGeometry(0.06, 0.05, 0.14), shared.metal, sgn * 1.17, 1.18, 0.04);
      add(new THREE.BoxGeometry(0.06, 0.05, 0.14), shared.metal, sgn * 1.17, 1.18, 0.70);
      add(new THREE.BoxGeometry(0.12, 0.24, 0.05), shared.metal, sgn * 1.28, 1.58, -0.58);
      add(new THREE.BoxGeometry(0.20, 0.028, 0.028), shared.metal, sgn * 1.18, 1.64, -0.58);
      add(new THREE.BoxGeometry(0.26, 0.34, 0.05), shared.rubber, sgn * 1.06, 0.46, 2.28);
      add(new THREE.CylinderGeometry(0.014, 0.020, 2.25, 4), shared.metal, sgn * 1.02, 2.50, 2.28);
      addDecal(body, 'HQ-14', sgn * 1.17, 1.08, 0.38, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.80, 0.34, true);
    }
    // Snorkel + Mushroom Cap, Jerrycans on Rear Bumper Deck & Tucked Under-Bumper Tailpipe
    add(new THREE.CylinderGeometry(0.055, 0.055, 0.66, 8), shared.tanDark, 1.14, 1.60, -0.82);
    add(new THREE.CylinderGeometry(0.115, 0.095, 0.09, 10), shared.tanDark, 1.14, 1.96, -0.82);
    add(new THREE.BoxGeometry(0.18, 0.38, 0.28), shared.olive, -0.82, 0.98, 2.34);
    add(new THREE.BoxGeometry(0.18, 0.38, 0.28), shared.olive, -0.56, 0.98, 2.34);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 8), shared.metal, -0.82, 0.60, 2.36).rotation.x = Math.PI / 2;

    // Bright Detailed Humvee Interior (Dash, Dials, 3-Spoke Wheel, Doghouse, Shifter, 4 Seats)
    add(new THREE.BoxGeometry(2.02, 0.07, 0.28), shared.oliveDark, 0, 1.34, -0.44);
    add(new THREE.BoxGeometry(2.02, 0.34, 0.14), shared.dash, 0, 1.15, -0.50);
    for (const dx of [-0.62, -0.14]) add(new THREE.TorusGeometry(0.030, 0.008, 5, 10, Math.PI), shared.metal, dx, 1.38, -0.48);
    add(new THREE.CylinderGeometry(0.04, 0.045, 0.28, 8), shared.metal, -0.62, 1.14, -0.36).rotation.x = 1.05;
    steerWheel = new THREE.Group(); steerWheel.position.set(-0.62, 1.21, -0.22); steerWheel.rotation.x = -0.52;
    steerWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 6, 16), shared.metal));
    steerWheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10), shared.metal)).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.165, 0.012), shared.metal), a = (i * Math.PI * 2) / 3;
      spk.position.set(Math.sin(a) * 0.085, Math.cos(a) * 0.085, 0); spk.rotation.z = -a; steerWheel.add(spk);
    }
    body.add(steerWheel);
    add(extrudeSide([[-0.96, 0.72], [-0.16, 0.72], [0.54, 1.20], [0.54, 0.72]], 0.56, 0.02), shared.oliveDark, 0, 0, 0);
    add(new THREE.BoxGeometry(0.50, 0.28, 0.86), shared.oliveDark, 0, 0.88, 0.54);
    add(new THREE.BoxGeometry(0.18, 0.04, 0.34), shared.darkWell, 0.06, 1.04, 0.14);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6), shared.metal, 0.06, 1.13, 0.08).rotation.x = 0.25;
    add(new THREE.SphereGeometry(0.026, 6, 6), shared.rubber, 0.06, 1.22, 0.11);
    for (const sx of [-0.62, 0.62]) for (const sz of [0.06, 0.70]) {
      add(new THREE.BoxGeometry(0.44, 0.12, 0.44), shared.seat, sx, 0.84, sz);
      add(new THREE.BoxGeometry(0.42, 0.52, 0.10), shared.seat, sx, 1.12, sz + 0.19);
      add(new THREE.BoxGeometry(0.24, 0.15, 0.08), shared.seat, sx, 1.44, sz + 0.20);
    }

    // Flared 6-Sided OGPK Armor Turret + M2 .50 Cal + CLEAR Unobstructed Round Scope!
    turret = new THREE.Group(); turret.position.set(0, 2.02, 0.20); body.add(turret);
    add(new THREE.CylinderGeometry(0.52, 0.54, 0.10, 16, 1, true), shared.tanDark, 0, 0.05, 0, turret);
    for (let i = 0; i < 6; i++) {
      if (i === 0) continue;
      const a = (i * Math.PI) / 3;
      const p = add(new THREE.BoxGeometry(0.58, 0.44, 0.06), shared.tan, Math.sin(a) * 0.52, 0.26, -Math.cos(a) * 0.52, turret);
      p.rotation.y = -a; p.rotation.x = -0.14;
    }
    add(new THREE.BoxGeometry(0.24, 0.48, 0.06), shared.tan, -0.24, 0.28, -0.52, turret).rotation.y = 0.24;
    add(new THREE.BoxGeometry(0.24, 0.48, 0.06), shared.tan, 0.24, 0.28, -0.52, turret).rotation.y = -0.24;
    add(new THREE.BoxGeometry(0.24, 0.16, 0.06), shared.tanDark, 0, 0.12, -0.55, turret);
    add(new THREE.BoxGeometry(0.16, 0.16, 0.03), shared.glass, -0.24, 0.36, -0.51, turret).rotation.y = 0.24;
    add(new THREE.BoxGeometry(0.16, 0.16, 0.03), shared.glass, 0.24, 0.36, -0.51, turret).rotation.y = -0.24;
    add(new THREE.CylinderGeometry(0.04, 0.055, 0.30, 6), shared.metal, 0, 0.16, -0.12, turret);

    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.34, -0.12); turret.add(gunPivot);
    addMountedRoundScope(gunPivot, 0, 0.16, -0.06, shared);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    // Receiver sits strictly at y=-0.01 (top=+0.060), completely below the round scope!
    add(new THREE.BoxGeometry(0.14, 0.14, 0.58), shared.gunMetal, 0, -0.01, -0.10, barrelRecoil);
    add(new THREE.BoxGeometry(0.14, 0.18, 0.24), shared.oliveDark, -0.15, -0.02, -0.08, barrelRecoil);
    add(new THREE.CylinderGeometry(0.038, 0.042, 0.34, 8), shared.gunMetal, 0, 0.0, -0.52, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 8), shared.gunMetal, 0, 0.0, -1.00, barrelRecoil).rotation.x = Math.PI / 2;
    for (const gx of [-0.06, 0.06]) add(new THREE.BoxGeometry(0.025, 0.10, 0.03), shared.metal, gx, -0.01, 0.22, barrelRecoil);
    muzzleFlash = makeFlashGroup(0.46); muzzleFlash.position.set(0, 0.0, -1.40); barrelRecoil.add(muzzleFlash);

    lights = addHeadlights(body, [[-0.68, 0.98, -2.42], [0.68, 0.98, -2.42]], 18, shared, false);
    for (const [wx, wz, front] of [[-1.08, -1.65, true], [1.08, -1.65, true], [-1.08, 1.65, false], [1.08, 1.65, false]]) {
      const w = makeWheel(0.47, 0.36, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(wx, 0.47, wz); root.add(w); wheels.push({ mesh: w, r: 0.47, steer: front });
    }
  } else if (type === 'truck') {
    // --- M939 5-TON DESERT TAN TRUCK (100% HOLLOW CAB, See-Through Windows & Full Interior!) ---
    addAO(3.4, 7.8); add(new THREE.BoxGeometry(1.64, 0.30, 6.6), shared.darkWell, 0, 0.80, 0);
    for (const az of [-2.2, 0.85, 2.15]) { add(new THREE.CylinderGeometry(0.09, 0.09, 2.30, 6), shared.metal, 0, 0.58, az, root).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(0.16, 6, 6), shared.metal, 0, 0.58, az, root); }
    // Engine Hood ONLY forward of firewall (z = -3.22 .. -2.10)
    add(extrudeSide([[2.10, 0.96], [3.22, 0.96], [3.22, 1.62], [2.10, 1.74]], 2.18, 0.03), shared.tan, 0, 0, 0);
    add(new THREE.BoxGeometry(1.9, 0.50, 0.06), shared.grille, 0, 1.32, -3.24);
    add(new THREE.BoxGeometry(2.44, 0.30, 0.32), shared.metal, 0, 0.86, -3.32);
    for (const tx of [-0.58, 0.58]) add(new THREE.BoxGeometry(0.08, 0.14, 0.16), shared.edge, tx, 0.85, -3.50);

    // HOLLOW CAB (z = -2.10 .. -0.84, clear see-through windshield, side windows & rear window!)
    add(new THREE.BoxGeometry(2.26, 0.10, 1.28), shared.oliveDark, 0, 1.00, -1.48); // floor
    add(new THREE.BoxGeometry(2.26, 0.10, 1.26), shared.tan, 0, 2.60, -1.46); // roof
    // Front firewall & lower dash
    add(new THREE.BoxGeometry(2.24, 0.72, 0.10), shared.tan, 0, 1.38, -2.12);
    // Rear cab wall with REAL open rear window!
    add(new THREE.BoxGeometry(2.24, 0.74, 0.10), shared.tan, 0, 1.40, -0.86);
    add(new THREE.BoxGeometry(2.24, 0.24, 0.10), shared.tan, 0, 2.46, -0.86);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.56, 0.62, 0.10), shared.tan, sgn * 0.84, 2.04, -0.86);
      // Hollow doors + framed transparent windows
      add(new THREE.BoxGeometry(0.10, 0.76, 1.24), shared.tan, sgn * 1.12, 1.40, -1.48);
      add(new THREE.BoxGeometry(0.10, 0.82, 0.14), shared.tan, sgn * 1.12, 2.16, -2.04);
      add(new THREE.BoxGeometry(0.10, 0.82, 0.18), shared.tan, sgn * 1.12, 2.16, -0.92);
      add(new THREE.BoxGeometry(0.03, 0.64, 0.92), shared.glass, sgn * 1.12, 2.16, -1.48);
      // Split windshield pillars & transparent glass + wipers
      add(new THREE.BoxGeometry(0.12, 0.82, 0.10), shared.tanDark, sgn * 1.07, 2.16, -2.08).rotation.x = -0.20;
      add(new THREE.BoxGeometry(0.96, 0.66, 0.03), shared.glass, sgn * 0.54, 2.16, -2.08).rotation.x = -0.20;
      add(new THREE.BoxGeometry(0.025, 0.40, 0.025), shared.metal, sgn * 0.50, 2.02, -2.14).rotation.z = 0.24;
      // Mirrors, steps, decals, fenders, tail lights
      add(new THREE.BoxGeometry(0.24, 0.36, 0.06), shared.metal, sgn * 1.32, 2.12, -2.04);
      add(new THREE.BoxGeometry(0.24, 0.06, 0.62), shared.metal, sgn * 1.16, 0.74, -1.4);
      add(new THREE.BoxGeometry(0.26, 0.56, 0.06), shared.rubber, sgn * 1.12, 0.52, 2.95);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.06), shared.tailRed, sgn * 0.92, 0.98, 3.30);
      addDecal(body, 'US-65', sgn * 1.18, 1.50, -1.48, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.86, 0.34, true);
    }
    add(new THREE.BoxGeometry(0.08, 0.82, 0.10), shared.tanDark, 0, 2.16, -2.08).rotation.x = -0.20;
    add(new THREE.BoxGeometry(0.94, 0.56, 0.03), shared.glass, 0, 2.04, -0.86);
    for (const mx of [-0.72, -0.36, 0, 0.36, 0.72]) add(new THREE.BoxGeometry(0.11, 0.06, 0.08), shared.amber, mx, 2.66, -1.96);

    // Visible Truck Cab Interior (Dash, 3-Spoke Wheel, Shifter, 2 Seats)
    add(new THREE.BoxGeometry(2.04, 0.32, 0.24), shared.dash, 0, 1.62, -2.00);
    steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.024, 6, 14), shared.metal);
    steerWheel.position.set(-0.56, 1.72, -1.78); steerWheel.rotation.x = -0.55; steerWheel.userData.dynamic = true; body.add(steerWheel);
    for (const sx of [-0.56, 0.56]) {
      add(new THREE.BoxGeometry(0.48, 0.12, 0.46), shared.seat, sx, 1.16, -1.42);
      add(new THREE.BoxGeometry(0.46, 0.56, 0.10), shared.seat, sx, 1.48, -1.20);
    }
    add(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), shared.metal, 0, 1.24, -1.62).rotation.x = 0.25;

    add(new THREE.CylinderGeometry(0.26, 0.26, 1.15, 10), shared.tanDark, -1.04, 0.86, 0.0).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.065, 0.065, 2.25, 8), shared.metal, 1.18, 2.12, -0.82);
    add(new THREE.BoxGeometry(2.38, 0.2, 4.08), shared.wood, 0, 1.05, 1.22);
    for (const sgn of [-1, 1]) { add(new THREE.BoxGeometry(0.14, 0.84, 4.08), shared.tan, sgn * 1.12, 1.54, 1.22); add(new THREE.BoxGeometry(0.36, 0.1, 3.8), shared.wood, sgn * 0.86, 1.48, 1.22); }
    add(new THREE.BoxGeometry(2.34, 0.76, 0.14), shared.tan, 0, 1.52, 3.24);
    for (const bz of [-0.6, 0.6, 1.8, 3.0]) { add(new THREE.CylinderGeometry(0.04, 0.04, 2.28, 6), shared.tanDark, 0, 2.75, bz).rotation.z = Math.PI / 2; for (const sgn of [-1, 1]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 6), shared.tanDark, sgn * 1.1, 2.34, bz); }
    const tarp = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 3.6, 10, 1, true, 0, Math.PI), shared.tarp);
    tarp.rotation.z = Math.PI / 2; tarp.rotation.y = Math.PI / 2; tarp.scale.set(1, 0.56, 1); tarp.position.set(0, 2.24, 1.2); tarp.userData.dynamic = true; body.add(tarp);
    lights = addHeadlights(body, [[-0.82, 1.24, -3.24], [0.82, 1.24, -3.24]], 20, shared, true);
    for (const [wx, wz, front] of [[-1.12, -2.2, true], [1.12, -2.2, true], [-1.12, 0.85, false], [1.12, 0.85, false], [-1.12, 2.15, false], [1.12, 2.15, false]]) {
      const w = makeWheel(0.56, 0.40, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(wx, 0.58, wz); root.add(w); wheels.push({ mesh: w, r: 0.56, steer: front });
    }
  } else if (type === 'apc') {
    // --- LAV-25 DESERT 8x8 IFV (Twin Rear Troop Doors + Tumblehome Sloped Hull + Wire Bustle!) ---
    addAO(3.8, 8.2);
    add(new THREE.BoxGeometry(1.88, 0.62, 6.20), shared.darkWell, 0, 0.90, 0);
    for (const az of [-2.25, -0.75, 0.75, 2.25]) add(new THREE.CylinderGeometry(0.085, 0.085, 2.52, 6), shared.metal, 0, 0.60, az, root).rotation.z = Math.PI / 2;
    add(extrudeSide([[-3.46, 0.76], [2.20, 0.76], [3.38, 1.32], [2.98, 1.56], [1.75, 1.92], [-3.22, 1.92], [-3.46, 1.48]], 2.38, 0.03), shared.camo, 0, 0, 0);
    add(extrudeFront([[-1.38, 1.18], [1.38, 1.18], [1.18, 1.92], [-1.18, 1.92]], 6.18, 0.02), shared.camo, 0, 0, -0.04);
    add(new THREE.BoxGeometry(2.34, 0.36, 0.08), shared.tanDark, 0, 1.24, -3.32).rotation.x = 0.52;
    for (const tx of [-0.66, 0.66]) add(new THREE.BoxGeometry(0.10, 0.14, 0.22), shared.edge, tx, 1.04, -3.44);
    // Twin Rear Armored Troop Doors + Hinges + Latches + Vision Slits + Water-Jet Nozzles
    add(new THREE.BoxGeometry(1.78, 1.02, 0.08), shared.darkWell, 0, 1.36, 3.44);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.82, 0.94, 0.09), shared.tan, sgn * 0.44, 1.36, 3.47);
      add(new THREE.BoxGeometry(0.08, 0.16, 0.12), shared.metal, sgn * 0.84, 1.62, 3.49);
      add(new THREE.BoxGeometry(0.08, 0.16, 0.12), shared.metal, sgn * 0.84, 1.12, 3.49);
      add(new THREE.BoxGeometry(0.05, 0.32, 0.06), shared.metal, sgn * 0.10, 1.38, 3.53);
      add(new THREE.BoxGeometry(0.24, 0.04, 0.06), shared.metal, sgn * 0.32, 1.38, 3.53);
      add(new THREE.BoxGeometry(0.26, 0.11, 0.05), shared.glass, sgn * 0.44, 1.64, 3.52);
      add(new THREE.CylinderGeometry(0.20, 0.22, 0.28, 10), shared.metal, sgn * 0.78, 0.78, 3.42).rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(0.22, 0.11, 0.06), shared.tailRed, sgn * 1.06, 1.56, 3.44);
      add(new THREE.BoxGeometry(0.28, 0.04, 0.10), shared.metal, sgn * 0.44, 0.84, 3.54);
      add(new THREE.BoxGeometry(0.22, 0.10, 6.26), shared.tanDark, sgn * 1.32, 1.24, -0.02);
      add(new THREE.BoxGeometry(0.22, 0.38, 1.10), shared.tanDark, sgn * 1.24, 1.60, 1.65);
      add(new THREE.BoxGeometry(0.16, 0.32, 0.72), shared.olive, sgn * 1.26, 1.58, -1.25);
      add(new THREE.BoxGeometry(0.18, 0.36, 0.06), shared.rubber, sgn * 1.24, 0.56, 2.95);
      addDecal(body, '2-3', sgn * 1.26, 1.58, -0.15, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.88, 0.40, true);
    }
    add(new THREE.CylinderGeometry(0.15, 0.15, 1.28, 10), shared.metal, 1.30, 1.62, 0.30).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(1.55, 0.12, 1.22), shared.grille, 0, 1.94, 2.02);
    for (const hx of [-0.52, 0.52]) { add(new THREE.BoxGeometry(0.56, 0.09, 0.56), shared.tanDark, hx, 1.96, -1.92); add(new THREE.BoxGeometry(0.24, 0.11, 0.08), shared.glass, hx, 1.98, -2.20); }
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.4, 4), shared.metal, 0.95, 3.05, 1.9);
    turret = new THREE.Group(); turret.position.set(0, 1.94, -0.45); body.add(turret);
    add(extrudeSide([[-1.12, 0], [0.98, 0], [0.68, 0.62], [-0.82, 0.64]], 1.66, 0.025), shared.tan, 0, 0, 0, turret);
    addWireBasket(turret, 0, 0.34, 1.30, 1.48, 0.38, 0.52, shared.metal);
    add(new THREE.CylinderGeometry(0.26, 0.30, 0.16, 10), shared.tanDark, 0.36, 0.69, 0.12, turret);
    add(new THREE.CylinderGeometry(0.26, 0.30, 0.16, 10), shared.tanDark, -0.36, 0.69, 0.12, turret);
    add(new THREE.BoxGeometry(0.26, 0.24, 0.28), shared.metal, 0.72, 0.36, -0.48, turret);
    for (const sgn of [-1, 1]) for (let g = 0; g < 4; g++) { const smk = add(new THREE.CylinderGeometry(0.046, 0.046, 0.28, 6), shared.metal, sgn * 0.88, 0.34, -0.18 + g * 0.16, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.36, -0.74); turret.add(gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.062, 0.072, 0.54, 8), shared.gunMetal, 0, 0, -0.38, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.044, 0.056, 1.6, 8), shared.gunMetal, 0, 0, -1.28, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.072, 0.064, 0.26, 8), shared.edge, 0, 0, -2.06, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.26, 0.26, 0.36), shared.tanDark, 0, 0, -0.1, barrelRecoil);
    muzzleFlash = makeFlashGroup(0.75); muzzleFlash.position.set(0, 0, -2.28); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-0.96, 1.48, -2.92], [0.96, 1.48, -2.92]], 22, shared, true);
    for (const wz of [-2.25, -0.75, 0.75, 2.25]) { const front = wz < 0; for (const sgn of [-1, 1]) { const w = makeWheel(0.58, 0.44, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(sgn * 1.24, 0.60, wz); root.add(w); wheels.push({ mesh: w, r: 0.58, steer: front }); } }
  } else if (type === 'tank') {
    // --- M1A2 ABRAMS SEP (Ultra-Low Wedge Turret + Segmented Skirts + Wire Bustle Rack!) ---
    addAO(4.6, 9.0); trackTex = makeTrackTex();
    const trkMat = new THREE.MeshPhongMaterial({ map: trackTex, bumpMap: trackTex, bumpScale: 0.05, emissive: 0x0b0a08, specular: 0x22201b, shininess: 6 });
    add(extrudeSide([[-3.72, 0.48], [2.42, 0.48], [3.68, 1.02], [2.36, 1.32], [-3.36, 1.36], [-3.72, 0.90]], 2.42, 0.03), shared.tan, 0, 0, 0);
    for (const tx of [-0.74, 0.74]) add(new THREE.BoxGeometry(0.14, 0.14, 0.26), shared.edge, tx, 0.92, -3.72);
    add(new THREE.BoxGeometry(2.14, 0.10, 1.56), shared.grille, 0, 1.39, 2.24);
    add(new THREE.BoxGeometry(2.42, 0.42, 0.10), shared.grille, 0, 1.02, 3.68);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.64, 0.68, 6.72), trkMat, sgn * 1.44, 0.48, 0);
      add(new THREE.BoxGeometry(0.76, 0.16, 7.22), shared.tanDark, sgn * 1.48, 1.24, 0);
      for (let s = 0; s < 7; s++) {
        const sz = -2.85 + s * 0.95;
        add(new THREE.BoxGeometry(0.14, s === 0 ? 0.68 : 0.56, 0.89), s === 0 ? shared.tanDark : shared.tan, sgn * 1.84, s === 0 ? 0.88 : 0.94, sz);
      }
      add(new THREE.BoxGeometry(0.38, 0.42, 0.06), shared.rubber, sgn * 1.44, 0.46, 3.42);
      addDecal(body, 'A-12', sgn * 1.92, 0.96, -1.90, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.86, 0.34, true);
      for (let i = 0; i < 7; i++) { const w = makeWheel(0.33, 0.66, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(sgn * 1.44, 0.35, -2.46 + i * 0.82); root.add(w); wheels.push({ mesh: w, r: 0.33, steer: false }); }
      for (const iz of [-3.18, 3.18]) { const id = makeWheel(0.28, 0.62, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); id.position.set(sgn * 1.44, 0.64, iz); root.add(id); wheels.push({ mesh: id, r: 0.28, steer: false }); }
    }
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.55, 4), shared.metal, -1.08, 3.04, 1.85);
    turret = new THREE.Group(); turret.position.set(0, 1.38, -0.35); body.add(turret);
    add(extrudeSide([[-2.18, 0], [1.72, 0], [2.42, 0.32], [2.42, 0.66], [-1.36, 0.72], [-2.18, 0.30]], 2.74, 0.025), shared.tan, 0, 0, 0, turret);
    addWireBasket(turret, 0, 0.42, 2.70, 2.48, 0.46, 0.76, shared.metal);
    for (const sgn of [-1, 1]) {
      addWireBasket(turret, sgn * 1.46, 0.40, 1.05, 0.22, 0.42, 2.15, shared.metal);
      for (let g = 0; g < 4; g++) { const smk = add(new THREE.CylinderGeometry(0.048, 0.048, 0.26, 6), shared.metal, sgn * 1.42, 0.42, -0.78 + g * 0.18, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    }
    add(new THREE.BoxGeometry(0.46, 0.30, 0.56), shared.tanDark, 0.72, 0.84, -1.10, turret);
    add(new THREE.BoxGeometry(0.30, 0.16, 0.04), shared.glass, 0.72, 0.86, -1.39, turret);
    add(new THREE.CylinderGeometry(0.22, 0.24, 0.32, 10), shared.tanDark, -0.72, 0.85, -0.92, turret);
    add(new THREE.CylinderGeometry(0.36, 0.40, 0.20, 12), shared.tanDark, 0.58, 0.80, 0.18, turret);
    add(new THREE.CylinderGeometry(0.025, 0.032, 0.98, 6), shared.gunMetal, 0.58, 1.02, -0.44, turret).rotation.x = Math.PI / 2;
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.40, -1.92); turret.add(gunPivot);
    add(new THREE.BoxGeometry(0.74, 0.44, 0.58), shared.tanDark, 0, 0, 0.10, gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.095, 0.118, 2.15, 12), shared.tan, 0, 0, -1.18, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.158, 0.158, 0.82, 12), shared.tanDark, 0, 0, -2.54, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.082, 0.095, 2.35, 12), shared.tan, 0, 0, -4.00, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 12), shared.edge, 0, 0, -5.16, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.045, 0.14, 0.05), shared.metal, 0, 0.12, -5.15, barrelRecoil);
    muzzleFlash = makeFlashGroup(1.85); muzzleFlash.position.set(0, 0, -5.6); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-1.08, 1.24, -3.02], [1.08, 1.24, -3.02]], 26, shared, true);
  }

  mergeStaticGroup(body);
  if (turret) mergeStaticGroup(turret);
  if (gunPivot) mergeStaticGroup(gunPivot);
  if (barrelRecoil) mergeStaticGroup(barrelRecoil);

  return { root, body, wheels, steerWheel, turret, gunPivot, barrelRecoil, muzzleFlash, trackTex, lights };
}
