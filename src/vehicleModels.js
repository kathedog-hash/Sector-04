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

function makeArmorBundle(baseHex, streakHex, dirtHex = '#7c694a', emissiveHex = 0x1c1710, shin = 14) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const bcv = document.createElement('canvas'); bcv.width = 128; bcv.height = 128;
  const bctx = bcv.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = streakHex;
  for (let i = 0; i < 26; i++) {
    ctx.globalAlpha = 0.16 + (i % 4) * 0.04;
    ctx.beginPath(); ctx.ellipse((i * 45) % 256, (i * 69) % 256, 32 + (i % 24), 14 + (i % 12), i * 0.61, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.11;
  for (let i = 0; i < 850; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#241e16' : (i % 3 === 1 ? '#f2e8d2' : '#584e3c');
    ctx.fillRect((i * 49) % 256, (i * 33) % 256, i % 13 === 0 ? 4 : 2, i % 17 === 0 ? 2 : 1);
  }
  ctx.globalAlpha = 0.34; ctx.strokeStyle = '#262119'; ctx.lineWidth = 2;
  bctx.strokeStyle = '#303030'; bctx.lineWidth = 1.5;
  for (const p of [2, 128]) {
    ctx.strokeRect(p, p, 124, 124); ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
    bctx.strokeRect(p / 2, p / 2, 62, 62); bctx.beginPath(); bctx.moveTo(0, p / 2); bctx.lineTo(128, p / 2); bctx.moveTo(p / 2, 0); bctx.lineTo(p / 2, 128); bctx.stroke();
  }
  ctx.globalAlpha = 0.42; ctx.fillStyle = '#2a251c'; bctx.fillStyle = '#dedede';
  for (let p = 10; p < 256; p += 16) for (const ry of [7, 122, 134, 249]) { ctx.fillRect(p, ry, 2, 2); bctx.fillRect(p * 0.5, ry * 0.5, 1.5, 1.5); }
  ctx.globalAlpha = 1;
  const mg = ctx.createLinearGradient(0, 160, 0, 256);
  mg.addColorStop(0, 'rgba(108,92,66,0)'); mg.addColorStop(0.65, dirtHex + '30'); mg.addColorStop(1, dirtHex + '68');
  ctx.fillStyle = mg; ctx.fillRect(0, 160, 256, 96);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: new THREE.CanvasTexture(bcv), bumpScale: 0.032, emissive: emissiveHex, specular: 0x454032, shininess: shin });
}

function makeStencilDecal(text, chevron = false) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = 'rgba(24,22,18,0.86)';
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
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#262724'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#6c5d46'; ctx.fillRect(0, y + 10, 128, 6);
    ctx.fillStyle = '#32332f';
    ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(58, y + 6); ctx.lineTo(58, y + 12); ctx.lineTo(2, y + 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(126, y + 3); ctx.lineTo(70, y + 9); ctx.lineTo(70, y + 15); ctx.lineTo(126, y + 10); ctx.fill();
  }
  const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 2); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 0.06, emissive: 0x0a0a08, specular: 0x20201c, shininess: 6 });
}

function makeTrackTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#2c2924'; ctx.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) { ctx.fillStyle = '#5e5648'; ctx.fillRect(x + 1, 2, 5, 60); ctx.fillStyle = '#1b1a17'; ctx.fillRect(x + 2, 16, 4, 9); ctx.fillRect(x + 2, 39, 4, 9); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(7, 1); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDashTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#565c4e'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#252822'; ctx.fillRect(8, 12, 36, 40);
  ctx.fillStyle = '#c8ccc2'; ctx.fillRect(14, 22, 9, 14); ctx.fillRect(29, 25, 7, 10);
  ctx.fillStyle = '#b03429'; ctx.fillRect(48, 12, 36, 15);
  ctx.fillStyle = '#f2ead8'; ctx.fillRect(52, 17, 28, 2); ctx.fillRect(52, 21, 22, 2);
  ctx.fillStyle = '#2a2f28'; ctx.fillRect(88, 10, 98, 44);
  for (const [gx, gy, r] of [[112, 32, 16], [141, 24, 9], [166, 24, 9], [141, 44, 9], [166, 44, 9]]) {
    ctx.fillStyle = '#0e110e'; ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b0bba8'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = '#f0c064'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + r * 0.5, gy - r * 0.45); ctx.stroke();
  }
  ctx.fillStyle = '#242822'; for (let x = 194; x < 248; x += 8) ctx.fillRect(x, 18, 4, 28);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAOTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 8, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(8,10,7,0.68)'); g.addColorStop(0.6, 'rgba(10,12,8,0.34)'); g.addColorStop(1.0, 'rgba(10,12,8,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

function makeLouverTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#262420'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#85775f'; for (let y = 4; y < 64; y += 8) ctx.fillRect(2, y, 60, 4);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCanvasTarpMat() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#b4a178'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.14)'; for (let y = 0; y < 64; y += 16) ctx.fillRect(0, y, 64, 2);
  ctx.fillStyle = 'rgba(255,250,220,0.10)'; for (let y = 6; y < 64; y += 16) ctx.fillRect(0, y, 64, 4);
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

function extrudeSide(pts, width, bev = 0.035) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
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
  const bezelGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.08, 12); bezelGeo.rotateX(Math.PI / 2);
  const bGeo = new THREE.CylinderGeometry(0.085, 0.092, 0.07, 12); bGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(beamLen * 0.28, beamLen, 10, 1, true);
  coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -beamLen * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, y, z] of positions) {
    const bez = new THREE.Mesh(bezelGeo, shared.metal); bez.position.set(x, y, z + 0.02); root.add(bez);
    const bm = new THREE.Mesh(bGeo, shared.lampOff.clone()); bm.position.set(x, y, z - 0.01); bm.userData.dynamic = true; root.add(bm); bulbs.push(bm);
    if (cage) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.10), shared.metal); hood.position.set(x, y + 0.10, z - 0.05); root.add(hood);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.06), shared.metal); bot.position.set(x, y - 0.095, z - 0.06); root.add(bot);
    }
    const cone = new THREE.Mesh(coneGeo, beamMat); cone.position.set(x, y - 0.1, z - 0.1); cone.rotation.x = 0.08; cone.visible = false; cone.userData.dynamic = true; root.add(cone); beams.push(cone);
  }
  return { bulbs, beams };
}

function addDecal(parent, text, x, y, z, ry, w = 0.78, h = 0.36, chevron = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), makeStencilDecal(text, chevron));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
}

function addMountedRoundScope(parent, x, y, z, shared) {
  const s = new THREE.Group(); s.position.set(x, y, z); parent.add(s);
  const addS = (geo, mat, lx, ly, lz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(lx, ly, lz); m.rotation.set(rx, ry, rz); s.add(m); return m; };
  addS(new THREE.BoxGeometry(0.055, 0.045, 0.09), shared.metal, 0, -0.04, 0);
  const prof = [
    new THREE.Vector2(0.052, -0.065), new THREE.Vector2(0.065, -0.065), new THREE.Vector2(0.067, -0.035),
    new THREE.Vector2(0.056, -0.006), new THREE.Vector2(0.056, 0.055), new THREE.Vector2(0.050, 0.065),
    new THREE.Vector2(0.043, 0.065), new THREE.Vector2(0.044, 0.010), new THREE.Vector2(0.052, -0.065)
  ];
  const tubeGeo = new THREE.LatheGeometry(prof, 20); tubeGeo.rotateX(Math.PI / 2);
  addS(tubeGeo, shared.gunMetal, 0, 0, 0);
  addS(new THREE.CylinderGeometry(0.028, 0.032, 0.032, 14), shared.metal, 0, 0.058, -0.005);
  addS(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 14), shared.metal, 0.052, 0, -0.005, 0, 0, -Math.PI / 2);
  addS(new THREE.CircleGeometry(0.049, 18), shared.glass, 0, 0, -0.045);
  addS(new THREE.CircleGeometry(0.0022, 10), new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.94, depthWrite: false }), 0, 0, 0.012);
}

export function createVehicleSharedMaterials() {
  return {
    tan: makeArmorBundle('#d6c29b', '#bda67e', '#7e6a4a', 0x241e14, 14),
    tanDark: makeArmorBundle('#b09b75', '#96815e', '#69573b', 0x1b160e, 14),
    olive: makeArmorBundle('#6b7052', '#52573e', '#584c35', 0x161812, 14),
    oliveDark: makeArmorBundle('#4f5542', '#3d4232', '#4a402e', 0x1a1d15, 14),
    camo: makeArmorBundle('#cbb58a', '#9c8a62', '#705d40', 0x221c12, 14),
    grille: new THREE.MeshLambertMaterial({ map: makeLouverTex(), emissive: 0x100f0c }),
    metal: new THREE.MeshPhongMaterial({ color: 0x3a3d38, emissive: 0x10110f, specular: 0x626860, shininess: 26 }),
    gunMetal: new THREE.MeshPhongMaterial({ color: 0x282b2a, emissive: 0x0c0d0c, specular: 0x707875, shininess: 50 }),
    edge: new THREE.MeshPhongMaterial({ color: 0x857d66, specular: 0x45483e, shininess: 18 }),
    rim: new THREE.MeshPhongMaterial({ color: 0xcab690, emissive: 0x1c1710, specular: 0x423b2e, shininess: 14 }),
    tire: makeTireMat(), rubber: new THREE.MeshLambertMaterial({ color: 0x272824, emissive: 0x090908 }), tarp: makeCanvasTarpMat(),
    wood: new THREE.MeshLambertMaterial({ color: 0x6e583e }), rust: new THREE.MeshPhongMaterial({ color: 0x784c3a, specular: 0x332620, shininess: 8 }),
    seat: new THREE.MeshLambertMaterial({ color: 0x5c5848, emissive: 0x14130f }),
    dash: new THREE.MeshLambertMaterial({ map: makeDashTex(), emissive: 0x1b1d17 }),
    glass: new THREE.MeshPhongMaterial({ color: 0x3c5864, specular: 0xb6d0dc, shininess: 85, transparent: true, opacity: 0.28, depthWrite: false }),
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
    // --- M1151 UP-ARMORED HUMVEE (Crisp Desert Tan + Exact Hollow Interior!) ---
    addAO(3.2, 5.5);
    add(new THREE.BoxGeometry(2.04, 0.14, 4.26), shared.metal, 0, 0.70, 0.02);
    for (const az of [-1.42, 1.42]) {
      add(new THREE.CylinderGeometry(0.072, 0.072, 2.08, 6), shared.metal, 0, 0.50, az, root).rotation.z = Math.PI / 2;
      add(new THREE.SphereGeometry(0.13, 6, 6), shared.metal, 0, 0.50, az, root);
    }
    // Engine bay strictly forward of firewall (z = -2.14 .. -0.54)
    add(extrudeSide([[0.54, 0.74], [2.14, 0.74], [2.14, 1.16], [0.58, 1.34]], 2.10), shared.tan, 0, 0, 0);
    add(new THREE.BoxGeometry(0.98, 0.04, 0.74), shared.grille, 0, 1.26, -1.36).rotation.x = 0.115;
    add(new THREE.BoxGeometry(1.18, 0.28, 0.08), shared.grille, 0, 0.98, -2.14);
    add(new THREE.BoxGeometry(2.26, 0.22, 0.28), shared.metal, 0, 0.70, -2.20);
    add(new THREE.BoxGeometry(0.56, 0.16, 0.22), shared.metal, 0, 0.84, -2.24);
    for (const tx of [-0.66, 0.66]) add(new THREE.BoxGeometry(0.08, 0.14, 0.18), shared.edge, tx, 0.70, -2.36);
    for (const bx of [-1.08, -0.44, -0.18, 0.18, 0.44, 1.08]) add(new THREE.BoxGeometry(0.045, 0.54, 0.045), shared.metal, bx, 0.99, -2.28);
    for (const gy of [0.86, 1.10, 1.26]) add(new THREE.BoxGeometry(2.20, 0.045, 0.045), shared.metal, 0, gy, -2.28);
    for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.22, 0.10, 0.10), shared.amber, sgn * 0.92, 0.98, -2.16);

    // Split windshield + wipers
    add(new THREE.BoxGeometry(2.12, 0.10, 0.10), shared.tanDark, 0, 1.36, -0.52);
    add(new THREE.BoxGeometry(2.12, 0.10, 0.10), shared.tanDark, 0, 1.91, -0.36);
    add(new THREE.BoxGeometry(0.11, 0.56, 0.10), shared.tanDark, 0, 1.63, -0.44).rotation.x = -0.28;
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.12, 0.56, 0.10), shared.tanDark, sgn * 0.98, 1.63, -0.44).rotation.x = -0.28;
      add(new THREE.BoxGeometry(0.86, 0.46, 0.03), shared.glass, sgn * 0.49, 1.63, -0.44).rotation.x = -0.28;
      add(new THREE.BoxGeometry(0.02, 0.34, 0.02), shared.metal, sgn * 0.46, 1.71, -0.42).rotation.z = -0.32;
    }

    // Hollow Cab Roof, Thin Rear Quarter Walls & Exact Slantback Hatch (no impaling!)
    add(new THREE.BoxGeometry(2.14, 0.10, 0.64), shared.tan, 0, 1.95, -0.08);
    add(new THREE.BoxGeometry(2.14, 0.10, 0.44), shared.tan, 0, 1.95, 0.84);
    for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.58, 0.10, 0.56), shared.tan, sgn * 0.78, 1.95, 0.38);
    add(new THREE.BoxGeometry(1.90, 0.08, 1.38), shared.tanDark, 0, 1.54, 1.59).rotation.x = 0.64;
    add(new THREE.BoxGeometry(2.04, 0.40, 0.10), shared.tan, 0, 0.94, 2.12);
    for (const sgn of [-1, 1]) {
      add(extrudeSide([[-1.04, 1.95], [-2.12, 1.13], [-2.12, 0.76], [-1.04, 0.76]], 0.14, 0.02), shared.tan, sgn * 0.98, 0, 0);
      add(new THREE.BoxGeometry(0.16, 0.62, 1.56), shared.tan, sgn * 1.04, 1.06, 0.28);
      // Inner door panels & armrests
      add(new THREE.BoxGeometry(0.05, 0.52, 1.48), shared.oliveDark, sgn * 0.95, 1.06, 0.28);
      add(new THREE.BoxGeometry(0.08, 0.06, 0.42), shared.metal, sgn * 0.91, 1.18, 0.02);
      add(new THREE.BoxGeometry(0.08, 0.06, 0.42), shared.metal, sgn * 0.91, 1.18, 0.66);
      add(new THREE.BoxGeometry(0.14, 0.58, 0.14), shared.tan, sgn * 1.04, 1.63, -0.34);
      add(new THREE.BoxGeometry(0.14, 0.58, 0.16), shared.tan, sgn * 1.04, 1.63, 0.30);
      add(new THREE.BoxGeometry(0.14, 0.58, 0.16), shared.tan, sgn * 1.04, 1.63, 0.96);
      for (const wz of [-0.02, 0.63]) {
        add(new THREE.BoxGeometry(0.16, 0.08, 0.54), shared.tanDark, sgn * 1.05, 1.89, wz);
        add(new THREE.BoxGeometry(0.16, 0.08, 0.54), shared.tanDark, sgn * 1.05, 1.39, wz);
        add(new THREE.BoxGeometry(0.03, 0.44, 0.44), shared.glass, sgn * 1.04, 1.64, wz);
      }
      add(new THREE.BoxGeometry(0.06, 0.05, 0.14), shared.metal, sgn * 1.13, 1.16, 0.12);
      add(new THREE.BoxGeometry(0.06, 0.05, 0.14), shared.metal, sgn * 1.13, 1.16, 0.76);
      add(new THREE.BoxGeometry(0.32, 0.14, 1.12), shared.tanDark, sgn * 1.06, 0.96, -1.42);
      add(new THREE.BoxGeometry(0.14, 0.24, 0.05), shared.metal, sgn * 1.22, 1.58, -0.52);
      add(new THREE.BoxGeometry(0.18, 0.03, 0.03), shared.metal, sgn * 1.12, 1.64, -0.52);
      add(new THREE.BoxGeometry(0.24, 0.36, 0.05), shared.rubber, sgn * 1.02, 0.46, 1.98);
      add(new THREE.CylinderGeometry(0.014, 0.022, 2.35, 4), shared.metal, sgn * 0.98, 2.52, 1.95);
      addDecal(body, 'HQ-14', sgn * 1.13, 1.04, 0.45, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.78, 0.32, true);
    }

    // Snorkel, Flush Rear Exhaust Stack, Jerrycans & Clean Rear Spare Tire
    add(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 8), shared.tanDark, 1.08, 1.58, -0.78);
    add(new THREE.CylinderGeometry(0.115, 0.095, 0.09, 10), shared.tanDark, 1.08, 1.94, -0.78);
    add(new THREE.CylinderGeometry(0.055, 0.055, 1.08, 8), shared.metal, -1.09, 1.38, 1.62).rotation.x = 0.06;
    add(new THREE.BoxGeometry(0.18, 0.44, 0.34), shared.olive, -1.08, 0.98, 1.25);
    add(new THREE.BoxGeometry(0.18, 0.44, 0.34), shared.olive, 1.08, 0.98, 1.25);
    const spare = makeWheel(0.44, 0.30, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
    spare.rotation.y = Math.PI / 2; spare.position.set(0.36, 1.08, 2.32); body.add(spare);
    for (const rx of [-0.86, 0.86]) add(new THREE.BoxGeometry(0.16, 0.10, 0.06), shared.tailRed, rx, 0.94, 2.18);

    // Bright Readable Humvee Interior (Images 4 & 5!)
    add(new THREE.BoxGeometry(1.94, 0.07, 0.28), shared.oliveDark, 0, 1.30, -0.38);
    add(new THREE.BoxGeometry(1.94, 0.34, 0.14), shared.dash, 0, 1.13, -0.44);
    for (const dx of [-0.58, -0.14]) add(new THREE.TorusGeometry(0.032, 0.008, 5, 10, Math.PI), shared.metal, dx, 1.34, -0.42);
    add(new THREE.BoxGeometry(0.08, 0.12, 0.02), shared.metal, -0.62, 0.82, -0.36).rotation.x = 0.45;
    add(new THREE.BoxGeometry(0.05, 0.14, 0.02), shared.metal, -0.48, 0.82, -0.36).rotation.x = 0.45;
    add(new THREE.CylinderGeometry(0.04, 0.045, 0.28, 8), shared.metal, -0.56, 1.13, -0.30).rotation.x = 1.05;
    add(new THREE.CylinderGeometry(0.010, 0.010, 0.14, 6), shared.metal, -0.64, 1.18, -0.24).rotation.z = 1.1;
    steerWheel = new THREE.Group(); steerWheel.position.set(-0.56, 1.20, -0.18); steerWheel.rotation.x = -0.52;
    steerWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 6, 16), shared.metal));
    steerWheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10), shared.metal)).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.165, 0.012), shared.metal), a = (i * Math.PI * 2) / 3;
      spk.position.set(Math.sin(a) * 0.085, Math.cos(a) * 0.085, 0); spk.rotation.z = -a; steerWheel.add(spk);
    }
    body.add(steerWheel);
    // Center Transmission Doghouse + Shifter + 4WD Lever
    add(new THREE.BoxGeometry(0.56, 0.42, 0.64), shared.oliveDark, 0, 0.98, -0.16);
    add(new THREE.BoxGeometry(0.50, 0.28, 0.88), shared.oliveDark, 0, 0.90, 0.56);
    add(new THREE.BoxGeometry(0.18, 0.04, 0.34), shared.metal, 0.06, 1.05, 0.14);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6), shared.metal, 0.06, 1.14, 0.08).rotation.x = 0.25;
    add(new THREE.SphereGeometry(0.026, 6, 6), shared.rubber, 0.06, 1.23, 0.11);
    add(new THREE.CylinderGeometry(0.010, 0.010, 0.18, 6), shared.metal, -0.08, 1.12, 0.02).rotation.x = -0.22;
    // 4 Bolstered Bucket Seats
    for (const sx of [-0.58, 0.58]) for (const sz of [0.06, 0.72]) {
      add(new THREE.BoxGeometry(0.46, 0.12, 0.44), shared.seat, sx, 0.84, sz);
      add(new THREE.BoxGeometry(0.44, 0.54, 0.10), shared.seat, sx, 1.12, sz + 0.19);
      add(new THREE.BoxGeometry(0.24, 0.16, 0.08), shared.seat, sx, 1.44, sz + 0.20);
    }

    // OGPK 5-Sided Turret + M2 .50 Cal + Mounted Round MRO Scope
    turret = new THREE.Group(); turret.position.set(0, 2.00, 0.26); body.add(turret);
    add(new THREE.TorusGeometry(0.46, 0.045, 6, 18), shared.metal, 0, 0.02, 0, turret).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.50, 0.52, 0.10, 14, 1, true), shared.tanDark, 0, 0.06, 0, turret);
    add(new THREE.BoxGeometry(0.06, 0.58, 0.72), shared.tan, -0.50, 0.32, 0.02, turret).rotation.z = -0.10;
    add(new THREE.BoxGeometry(0.06, 0.58, 0.72), shared.tan, 0.50, 0.32, 0.02, turret).rotation.z = 0.10;
    add(new THREE.BoxGeometry(0.44, 0.58, 0.06), shared.tan, -0.27, 0.32, 0.44, turret).rotation.y = -0.45;
    add(new THREE.BoxGeometry(0.44, 0.58, 0.06), shared.tan, 0.27, 0.32, 0.44, turret).rotation.y = 0.45;
    add(new THREE.BoxGeometry(0.32, 0.62, 0.06), shared.tan, -0.32, 0.34, -0.44, turret).rotation.y = 0.32;
    add(new THREE.BoxGeometry(0.32, 0.62, 0.06), shared.tan, 0.32, 0.34, -0.44, turret).rotation.y = -0.32;
    add(new THREE.BoxGeometry(0.28, 0.24, 0.06), shared.tanDark, 0, 0.15, -0.48, turret);
    add(new THREE.BoxGeometry(0.20, 0.22, 0.03), shared.glass, -0.30, 0.46, -0.43, turret).rotation.y = 0.32;
    add(new THREE.BoxGeometry(0.20, 0.22, 0.03), shared.glass, 0.30, 0.46, -0.43, turret).rotation.y = -0.32;
    add(new THREE.CylinderGeometry(0.04, 0.055, 0.32, 6), shared.metal, 0, 0.18, -0.08, turret);

    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.36, -0.08); turret.add(gunPivot);
    addMountedRoundScope(gunPivot, 0, 0.16, -0.06, shared);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.BoxGeometry(0.14, 0.15, 0.58), shared.gunMetal, 0, 0, -0.10, barrelRecoil);
    add(new THREE.BoxGeometry(0.14, 0.18, 0.24), shared.oliveDark, -0.15, -0.02, -0.08, barrelRecoil);
    add(new THREE.CylinderGeometry(0.038, 0.042, 0.34, 8), shared.gunMetal, 0, 0.01, -0.52, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 8), shared.gunMetal, 0, 0.01, -1.00, barrelRecoil).rotation.x = Math.PI / 2;
    for (const gx of [-0.06, 0.06]) add(new THREE.BoxGeometry(0.025, 0.10, 0.03), shared.metal, gx, 0.01, 0.22, barrelRecoil);
    muzzleFlash = makeFlashGroup(0.46); muzzleFlash.position.set(0, 0.01, -1.40); barrelRecoil.add(muzzleFlash);

    lights = addHeadlights(body, [[-0.68, 0.98, -2.14], [0.68, 0.98, -2.14]], 18, shared, false);
    for (const [wx, wz, front] of [[-1.08, -1.42, true], [1.08, -1.42, true], [-1.08, 1.42, false], [1.08, 1.42, false]]) {
      const w = makeWheel(0.46, 0.36, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(wx, 0.48, wz); root.add(w); wheels.push({ mesh: w, r: 0.46, steer: front });
    }
  } else if (type === 'truck') {
    // --- US ARMY M939 5-TON DESERT TAN CARGO TRUCK ---
    addAO(3.4, 7.8); add(new THREE.BoxGeometry(2.04, 0.34, 6.6), shared.metal, 0, 0.80, 0);
    for (const az of [-2.2, 0.85, 2.15]) { add(new THREE.CylinderGeometry(0.09, 0.09, 2.30, 6), shared.metal, 0, 0.58, az, root).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(0.16, 6, 6), shared.metal, 0, 0.58, az, root); }
    add(extrudeSide([[1.1, 0.96], [3.22, 0.96], [3.22, 1.62], [2.2, 1.72], [2.05, 2.58], [0.85, 2.58], [0.85, 0.96]], 2.26), shared.tan, 0, 0, 0);
    add(new THREE.BoxGeometry(1.9, 0.5, 0.06), shared.grille, 0, 1.32, -3.24);
    add(new THREE.BoxGeometry(2.44, 0.30, 0.32), shared.metal, 0, 0.86, -3.32);
    for (const tx of [-0.58, 0.58]) add(new THREE.BoxGeometry(0.08, 0.14, 0.16), shared.edge, tx, 0.85, -3.50);
    add(new THREE.BoxGeometry(2.02, 0.62, 0.06), shared.metal, 0, 2.14, -2.14).rotation.x = -0.22;
    add(new THREE.BoxGeometry(1.92, 0.52, 0.065), shared.glass, 0, 2.14, -2.14).rotation.x = -0.22;
    add(new THREE.BoxGeometry(0.07, 0.62, 0.09), shared.tanDark, 0, 2.14, -2.14).rotation.x = -0.22;
    for (const mx of [-0.72, -0.36, 0, 0.36, 0.72]) add(new THREE.BoxGeometry(0.11, 0.06, 0.08), shared.amber, mx, 2.63, -1.96);
    add(new THREE.BoxGeometry(1.88, 0.32, 0.34), shared.dash, 0, 1.66, -2.02);
    steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 12), shared.metal); steerWheel.position.set(-0.56, 1.76, -1.78); steerWheel.rotation.x = -0.55; steerWheel.userData.dynamic = true; body.add(steerWheel);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.24, 0.36, 0.07), shared.metal, sgn * 1.30, 2.10, -2.05);
      add(new THREE.BoxGeometry(0.24, 0.06, 0.62), shared.metal, sgn * 1.14, 0.72, -1.4);
      add(new THREE.BoxGeometry(0.26, 0.56, 0.06), shared.rubber, sgn * 1.12, 0.52, 2.95);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.06), shared.tailRed, sgn * 0.92, 0.98, 3.30);
      addDecal(body, 'US-65', sgn * 1.15, 1.56, -1.48, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.86, 0.34, true);
    }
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
    // --- LAV-25 DESERT TAN / 2-TONE 8x8 IFV (Bright Readable Hull + Detailed Turret!) ---
    addAO(3.8, 8.2);
    for (const az of [-2.25, -0.78, 0.78, 2.25]) add(new THREE.CylinderGeometry(0.085, 0.085, 2.52, 6), shared.metal, 0, 0.60, az, root).rotation.z = Math.PI / 2;
    add(extrudeSide([[-3.48, 0.72], [2.25, 0.72], [3.52, 1.32], [1.95, 1.90], [-2.78, 1.94], [-3.48, 1.48]], 2.54), shared.camo, 0, 0, 0);
    add(new THREE.BoxGeometry(2.38, 0.48, 0.14), shared.tanDark, 0, 1.06, -3.22).rotation.x = 0.42;
    for (const tx of [-0.62, 0.62]) add(new THREE.BoxGeometry(0.10, 0.14, 0.22), shared.edge, tx, 1.04, -3.48);
    // Side muffler cylinder + wheel arch fenders + stowage boxes + jerrycans
    add(new THREE.CylinderGeometry(0.19, 0.19, 1.32, 10), shared.metal, 1.38, 1.62, 0.25).rotation.x = Math.PI / 2;
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.24, 0.24, 6.2), shared.tan, sgn * 1.34, 1.24, 0);
      add(new THREE.BoxGeometry(0.18, 0.46, 1.15), shared.tanDark, sgn * 1.35, 1.58, 1.35);
      add(new THREE.BoxGeometry(0.14, 0.36, 0.86), shared.olive, sgn * 1.35, 1.58, -1.25);
      add(new THREE.BoxGeometry(0.18, 0.36, 0.06), shared.rubber, sgn * 1.24, 0.54, 2.95);
      add(new THREE.BoxGeometry(0.22, 0.12, 0.06), shared.tailRed, sgn * 0.92, 1.52, 3.46);
      addDecal(body, '2-3', sgn * 1.44, 1.52, -0.15, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.88, 0.40, true);
    }
    add(new THREE.BoxGeometry(1.55, 0.14, 1.24), shared.grille, 0, 1.96, 1.95);
    add(new THREE.BoxGeometry(0.68, 0.18, 0.06), shared.glass, -0.5, 1.64, -2.56).rotation.x = 0.92;
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.4, 4), shared.metal, 0.95, 3.05, 1.9);
    // Larger Angular 2-Man LAV-25 Turret + 25mm Bushmaster + Smoke Launchers + Bustle Basket
    turret = new THREE.Group(); turret.position.set(0, 1.94, -0.45); body.add(turret);
    add(extrudeSide([[-1.12, 0], [0.96, 0], [0.64, 0.68], [-0.82, 0.70]], 1.74), shared.tan, 0, 0, 0, turret);
    add(new THREE.BoxGeometry(1.52, 0.40, 0.58), shared.metal, 0, 0.38, 1.20, turret);
    add(new THREE.CylinderGeometry(0.28, 0.32, 0.18, 10), shared.tanDark, 0.36, 0.74, 0.15, turret);
    add(new THREE.CylinderGeometry(0.28, 0.32, 0.18, 10), shared.tanDark, -0.36, 0.74, 0.15, turret);
    add(new THREE.BoxGeometry(0.26, 0.24, 0.28), shared.metal, 0.74, 0.38, -0.48, turret);
    for (const sgn of [-1, 1]) for (let g = 0; g < 4; g++) {
      const smk = add(new THREE.CylinderGeometry(0.048, 0.048, 0.30, 6), shared.metal, sgn * 0.90, 0.36, -0.15 + g * 0.17, turret);
      smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35;
    }
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.38, -0.72); turret.add(gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.062, 0.072, 0.54, 8), shared.gunMetal, 0, 0, -0.38, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.044, 0.056, 1.6, 8), shared.gunMetal, 0, 0, -1.28, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.072, 0.064, 0.26, 8), shared.edge, 0, 0, -2.06, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.26, 0.26, 0.36), shared.tanDark, 0, 0, -0.1, barrelRecoil);
    muzzleFlash = makeFlashGroup(0.75); muzzleFlash.position.set(0, 0, -2.28); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-0.96, 1.46, -2.96], [0.96, 1.46, -2.96]], 22, shared, true);
    for (const wz of [-2.25, -0.78, 0.78, 2.25]) { const front = wz < 0; for (const sgn of [-1, 1]) { const w = makeWheel(0.58, 0.44, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(sgn * 1.24, 0.60, wz); root.add(w); wheels.push({ mesh: w, r: 0.58, steer: front }); } }
  } else if (type === 'tank') {
    // --- US ARMY M1A2 ABRAMS SEP (Bright Desert Tan CARC + 7 Road Wheels!) ---
    addAO(4.5, 8.8); trackTex = makeTrackTex();
    const trkMat = new THREE.MeshPhongMaterial({ map: trackTex, bumpMap: trackTex, bumpScale: 0.05, emissive: 0x0e0d0b, specular: 0x26241f, shininess: 6 });
    add(extrudeSide([[-3.68, 0.50], [2.42, 0.50], [3.62, 1.06], [2.32, 1.34], [-3.28, 1.38], [-3.68, 0.94]], 2.38), shared.tan, 0, 0, 0);
    for (const tx of [-0.74, 0.74]) add(new THREE.BoxGeometry(0.14, 0.14, 0.26), shared.edge, tx, 0.94, -3.66);
    add(new THREE.BoxGeometry(1.94, 0.12, 1.56), shared.grille, 0, 1.41, 2.22);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.64, 0.76, 6.65), trkMat, sgn * 1.42, 0.52, 0);
      add(new THREE.BoxGeometry(0.16, 0.62, 6.82), shared.tan, sgn * 1.78, 0.94, 0);
      add(new THREE.BoxGeometry(0.72, 0.22, 6.96), shared.tanDark, sgn * 1.42, 1.26, 0);
      add(new THREE.BoxGeometry(0.38, 0.42, 0.06), shared.rubber, sgn * 1.42, 0.48, 3.36);
      addDecal(body, 'A-12', sgn * 1.87, 0.94, -1.65, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.90, 0.36, true);
      for (let i = 0; i < 7; i++) { const w = makeWheel(0.34, 0.68, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); w.position.set(sgn * 1.42, 0.38, -2.46 + i * 0.82); root.add(w); wheels.push({ mesh: w, r: 0.34, steer: false }); }
      for (const iz of [-3.12, 3.12]) { const id = makeWheel(0.28, 0.62, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache); id.position.set(sgn * 1.42, 0.66, iz); root.add(id); wheels.push({ mesh: id, r: 0.28, steer: false }); }
    }
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.55, 4), shared.metal, -1.08, 3.14, 1.5);
    turret = new THREE.Group(); turret.position.set(0, 1.40, -0.25); body.add(turret);
    add(extrudeSide([[-1.92, 0], [1.65, 0], [2.15, 0.35], [2.15, 0.78], [-1.32, 0.82], [-1.92, 0.36]], 2.66), shared.tan, 0, 0, 0, turret);
    add(new THREE.BoxGeometry(2.58, 0.68, 1.32), shared.tanDark, 0, 0.44, 1.92, turret);
    add(new THREE.BoxGeometry(0.46, 0.34, 0.56), shared.tanDark, 0.68, 0.94, -0.92, turret);
    add(new THREE.BoxGeometry(0.28, 0.18, 0.04), shared.glass, 0.68, 0.96, -1.21, turret);
    add(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 10), shared.tanDark, -0.68, 0.96, -0.78, turret);
    add(new THREE.CylinderGeometry(0.36, 0.40, 0.22, 12), shared.tanDark, 0.58, 0.90, 0.18, turret);
    add(new THREE.CylinderGeometry(0.025, 0.032, 0.98, 6), shared.gunMetal, 0.58, 1.12, -0.44, turret).rotation.x = Math.PI / 2;
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.22, 0.52, 2.25), shared.metal, sgn * 1.44, 0.48, 0.95, turret);
      for (let g = 0; g < 4; g++) { const smk = add(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), shared.metal, sgn * 1.42, 0.46, -0.55 + g * 0.20, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    }
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.44, -1.65); turret.add(gunPivot);
    add(new THREE.BoxGeometry(0.68, 0.48, 0.56), shared.tanDark, 0, 0, 0.08, gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.095, 0.115, 2.2, 12), shared.tan, 0, 0, -1.20, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.155, 0.155, 0.78, 12), shared.tanDark, 0, 0, -2.52, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.082, 0.095, 2.3, 12), shared.tan, 0, 0, -3.95, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 12), shared.edge, 0, 0, -5.06, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.05, 0.14, 0.06), shared.metal, 0, 0.12, -5.05, barrelRecoil);
    muzzleFlash = makeFlashGroup(1.85); muzzleFlash.position.set(0, 0, -5.5); barrelRecoil.add(muzzleFlash);
    lights = addHeadlights(body, [[-1.08, 1.26, -3.02], [1.08, 1.26, -3.02]], 26, shared, true);
  }

  mergeStaticGroup(body);
  if (turret) mergeStaticGroup(turret);
  if (gunPivot) mergeStaticGroup(gunPivot);
  if (barrelRecoil) mergeStaticGroup(barrelRecoil);

  return { root, body, wheels, steerWheel, turret, gunPivot, barrelRecoil, muzzleFlash, trackTex, lights };
}
