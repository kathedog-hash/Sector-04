import * as THREE from 'three';

function makeTex(w, h, fn, repeat = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeHullTex() {
  return makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = '#474c41'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(26,28,22,0.20)' : 'rgba(110,114,96,0.18)';
      ctx.beginPath(); ctx.ellipse((i * 47) % s, (i * 73) % s, 32 + (i % 24), 14 + (i % 12), i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(16,18,14,0.16)' : 'rgba(195,188,164,0.10)';
      ctx.fillRect((i * 53) % s, (i * 37) % s, i % 11 === 0 ? 4 : 2, 1 + (i % 2));
    }
    ctx.strokeStyle = 'rgba(16,18,14,0.48)'; ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 124, 124); ctx.strokeRect(130, 2, 124, 124);
    ctx.strokeRect(2, 130, 124, 124); ctx.strokeRect(130, 130, 124, 124);
    ctx.fillStyle = 'rgba(22,24,18,0.5)';
    for (let p = 10; p < s; p += 16) for (const ry of [6, 122, 134, 249]) ctx.fillRect(p, ry, 2, 2);
  }, true);
}

function makeCabinFloorTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#6c706a'; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 16) {
      ctx.fillStyle = '#525650'; ctx.fillRect(x, 0, 4, s);
      ctx.fillStyle = '#858982'; ctx.fillRect(x + 4, 0, 2, s);
    }
    for (let y = 16; y < s; y += 32) {
      ctx.fillStyle = '#2a2c29'; ctx.beginPath(); ctx.arc(32, y, 4, 0, Math.PI * 2); ctx.arc(96, y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }, true);
}

function makeArmyTailDecal() {
  const tex = makeTex(256, 64, (ctx) => {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = 'rgba(22,22,18,0.88)';
    ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('UNITED STATES ARMY', 128, 32);
  });
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
}

function makeRotorBlurTex() {
  return makeTex(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(24,25,22,0.48)');
    g.addColorStop(0.75, 'rgba(30,32,28,0.30)');
    g.addColorStop(0.94, 'rgba(215,212,198,0.22)');
    g.addColorStop(1.0, 'rgba(24,25,22,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
  });
}

function makeHelipadTex() {
  return makeTex(256, 256, (ctx) => {
    ctx.fillStyle = '#4f4e46'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(28,28,24,0.18)' : 'rgba(180,168,142,0.12)';
      ctx.fillRect((i * 47) % 256, (i * 83) % 256, 3, 2);
    }
    ctx.strokeStyle = '#e0c256'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#eae5d4';
    ctx.fillRect(88, 72, 18, 112); ctx.fillRect(150, 72, 18, 112); ctx.fillRect(88, 119, 80, 18);
  });
}

function extrudeSide(pts, width, bev = 0.02) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

function hasSkipDescendant(node) {
  for (let i = 0; i < node.children.length; i++) {
    const c = node.children[i];
    if ((c.userData && (c.userData.dynamic || c.userData.skipMerge)) || hasSkipDescendant(c)) return true;
  }
  return false;
}

function mergeStaticGroup(group) {
  group.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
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
      } else if (!ch.isMesh) {
        collect(ch);
        if (!hasSkipDescendant(ch)) removeEmpty.push(ch);
      }
    }
  }
  collect(group);

  const relMat = new THREE.Matrix4();
  for (const { mat, items } of byMat.values()) {
    if (items.length === 1 && items[0].parent === group) continue;
    const geos = []; let vTotal = 0, iTotal = 0;
    for (const m of items) {
      relMat.multiplyMatrices(rootInv, m.matrixWorld);
      const g = m.geometry.clone();
      g.applyMatrix4(relMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
      geos.push({ g, cnt, idx }); vTotal += cnt; iTotal += idx ? idx.length : cnt;
      if (m.parent) m.parent.remove(m);
      m.geometry.dispose();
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

export function buildHelipad(scene, x, y, z) {
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 17),
    new THREE.MeshLambertMaterial({ map: makeHelipadTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(x, y + 0.06, z);
  pad.userData.noShadow = true;
  scene.add(pad);
  return pad;
}

export function buildBlackHawkMesh() {
  const hullTex = makeHullTex();
  const glass = new THREE.MeshLambertMaterial({ color: 0x385866, transparent: true, opacity: 0.28, depthWrite: false });
  glass.userData.canMerge = true;

  const mats = {
    hull: new THREE.MeshLambertMaterial({ map: hullTex, emissive: 0x151712 }),
    dark: new THREE.MeshLambertMaterial({ color: 0x2c302b, emissive: 0x0e100d }),
    interior: new THREE.MeshLambertMaterial({ color: 0x4e5248, emissive: 0x161813 }),
    metal: new THREE.MeshPhongMaterial({ color: 0x585c56, emissive: 0x141513, specular: 0x858a82, shininess: 44 }),
    floor: new THREE.MeshLambertMaterial({ map: makeCabinFloorTex(), emissive: 0x151614 }),
    seat: new THREE.MeshLambertMaterial({ color: 0x82857a, emissive: 0x181916 }),
    seatFrame: new THREE.MeshLambertMaterial({ color: 0x3b3e38 }),
    blade: new THREE.MeshLambertMaterial({ color: 0x2a2c28 }),
    tip: new THREE.MeshBasicMaterial({ color: 0xece8d6 }),
    glass,
    navRed: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
    navGrn: new THREE.MeshBasicMaterial({ color: 0x35d65c }),
    strobe: new THREE.MeshBasicMaterial({ color: 0xffb84a }),
    cabinLight: new THREE.MeshBasicMaterial({ color: 0x8ad68a }),
    searchBulb: new THREE.MeshBasicMaterial({ color: 0xfff6d8 }),
    blur: new THREE.MeshBasicMaterial({ map: makeRotorBlurTex(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    cargo: new THREE.MeshLambertMaterial({ color: 0x696e4c })
  };

  const gaugeCv = document.createElement('canvas'); gaugeCv.width = 256; gaugeCv.height = 128;
  const gaugeCtx = gaugeCv.getContext('2d');
  const gaugeTex = new THREE.CanvasTexture(gaugeCv); gaugeTex.colorSpace = THREE.SRGBColorSpace;
  const gaugeMat = new THREE.MeshBasicMaterial({ map: gaugeTex });

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  add(new THREE.BoxGeometry(2.26, 0.14, 4.46), mats.hull, 0, 0.68, -0.15);
  add(new THREE.BoxGeometry(2.14, 0.04, 3.60), mats.floor, 0, 0.76, 0.12);
  add(new THREE.BoxGeometry(2.22, 0.16, 3.65), mats.hull, 0, 2.12, 0.05);
  add(new THREE.BoxGeometry(2.04, 0.16, 1.35), mats.hull, 0, 2.02, 2.10, -0.14);

  add(new THREE.BoxGeometry(2.14, 0.62, 0.08), mats.interior, 0, 1.04, -2.38);
  add(new THREE.BoxGeometry(1.96, 0.10, 1.01), mats.hull, 0, 1.14, -2.85, -0.36);
  add(new THREE.BoxGeometry(1.88, 0.30, 0.86), mats.hull, 0, 0.84, -2.82);
  add(new THREE.SphereGeometry(0.46, 9, 6), mats.dark, 0, 0.88, -3.26).scale.set(1.65, 0.54, 0.48);
  for (const sx of [-1, 1]) {
    add(extrudeSide([[2.38, 0.68], [3.26, 0.68], [3.26, 0.96], [2.38, 1.32]], 0.12, 0.01), mats.hull, sx * 0.98, 0, 0);
    add(new THREE.BoxGeometry(0.42, 0.20, 0.04), mats.glass, sx * 0.60, 0.96, -2.96, 0.35, sx < 0 ? 0.35 : -0.35);
  }

  add(new THREE.BoxGeometry(2.16, 0.08, 0.10), mats.dark, 0, 1.32, -2.38);
  add(new THREE.BoxGeometry(2.16, 0.08, 0.12), mats.dark, 0, 2.08, -1.78);
  const wsPlane = new THREE.Group();
  wsPlane.position.set(0, 1.70, -2.08);
  wsPlane.rotation.x = 0.67;
  body.add(wsPlane);
  add(new THREE.BoxGeometry(0.065, 0.97, 0.08), mats.dark, 0, 0, 0, 0, 0, 0, wsPlane);
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.09, 0.97, 0.08), mats.dark, sx * 1.04, 0, 0, 0, 0, 0, wsPlane);
    add(new THREE.BoxGeometry(0.95, 0.86, 0.03), mats.glass, sx * 0.52, 0, 0, 0, 0, 0, wsPlane);
    add(new THREE.BoxGeometry(0.022, 0.44, 0.018), mats.dark, sx * 0.48, -0.22, -0.028, 0, 0, sx * -0.28, wsPlane);
    add(new THREE.BoxGeometry(0.76, 0.04, 0.34), mats.glass, sx * 0.52, 2.13, -1.62);
    add(new THREE.BoxGeometry(0.10, 0.62, 0.96), mats.hull, sx * 1.12, 1.02, -1.72);
    add(new THREE.BoxGeometry(0.04, 0.56, 0.68), mats.glass, sx * 1.12, 1.62, -1.62);
    add(new THREE.BoxGeometry(0.10, 0.72, 0.14), mats.hull, sx * 1.12, 1.68, -1.20);
    add(new THREE.BoxGeometry(0.12, 1.38, 1.02), mats.hull, sx * 1.12, 1.42, -0.78);
    add(new THREE.BoxGeometry(0.12, 1.38, 0.75), mats.hull, sx * 1.12, 1.42, 1.62);
    add(new THREE.BoxGeometry(0.04, 0.44, 0.42), mats.glass, sx * 1.14, 1.58, 1.58);
  }
  add(new THREE.BoxGeometry(2.14, 1.34, 0.14), mats.hull, 0, 1.42, 1.98);

  add(new THREE.BoxGeometry(1.75, 0.52, 2.55), mats.hull, 0, 2.38, 0.15);
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.32, 0.36, 2.15, 8), mats.hull, sx * 0.74, 2.40, 0.65, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 8), mats.dark, sx * 0.74, 2.40, -0.44, Math.PI / 2);
    add(new THREE.SphereGeometry(0.11, 6, 5), mats.metal, sx * 0.74, 2.40, -0.44);
    add(new THREE.BoxGeometry(0.38, 0.26, 0.56), mats.dark, sx * 0.86, 2.38, 1.72, 0, sx * 0.24);
  }

  add(new THREE.CylinderGeometry(0.26, 0.72, 5.4, 8), mats.hull, 0, 1.58, 4.65, Math.PI / 2 - 0.10);
  add(new THREE.BoxGeometry(3.85, 0.08, 0.78), mats.hull, 0, 1.58, 6.72);
  const finGrp = new THREE.Group(); finGrp.position.set(0.08, 1.88, 7.12); finGrp.rotation.z = -0.28; body.add(finGrp);
  add(new THREE.BoxGeometry(0.16, 1.85, 0.92), mats.hull, 0, 0.85, 0.12, -0.32, 0, 0, finGrp);
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 8), mats.dark, -0.18, 1.52, 0.35, 0, 0, Math.PI / 2, finGrp);
  const armyDecal = makeArmyTailDecal();
  for (const sx of [-1, 1]) {
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.42), armyDecal);
    dm.position.set(sx * 0.48, 1.62, 4.45); dm.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    dm.userData.dynamic = true; body.add(dm);
  }

  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.065, 0.075, 1.15, 6), mats.dark, sx * 1.12, 0.68, -0.95, 0, 0, sx * -0.45);
    add(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 6), mats.metal, sx * 1.02, 0.82, -0.62, -0.55);
    add(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10), mats.dark, sx * 1.38, 0.36, -0.95, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8), mats.metal, sx * 1.38, 0.36, -0.95, 0, 0, Math.PI / 2);
  }
  add(new THREE.CylinderGeometry(0.04, 0.05, 1.05, 6), mats.dark, 0, 0.72, 6.68, 0.32);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), mats.dark, 0, 0.22, 6.86, 0, 0, Math.PI / 2);
  add(new THREE.BoxGeometry(0.03, 0.28, 0.08), mats.metal, 0, 2.26, -1.72);
  add(new THREE.BoxGeometry(0.03, 0.24, 0.08), mats.metal, 0, 0.56, -2.18);
  add(new THREE.CylinderGeometry(0.012, 0.018, 0.95, 4), mats.dark, 0, 3.02, 6.95);

  add(new THREE.BoxGeometry(1.98, 0.06, 0.20), mats.interior, 0, 1.32, -2.30);
  add(new THREE.BoxGeometry(1.94, 0.42, 0.10), mats.dark, 0, 1.09, -2.24);
  const gaugeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.36), gaugeMat);
  gaugeMesh.position.set(0, 1.11, -2.17); gaugeMesh.rotation.x = -0.26; gaugeMesh.userData.dynamic = true; body.add(gaugeMesh);
  add(new THREE.BoxGeometry(0.46, 0.18, 0.62), mats.interior, 0, 0.94, -1.86);
  add(new THREE.BoxGeometry(0.76, 0.05, 0.36), mats.interior, 0, 2.02, -1.68);
  for (const sx of [-0.54, 0.54]) {
    add(new THREE.BoxGeometry(0.46, 0.10, 0.44), mats.seat, sx, 0.84, -1.56);
    add(new THREE.BoxGeometry(0.44, 0.62, 0.10), mats.seat, sx, 1.16, -1.36);
  }
  const cyclic = new THREE.Group(); cyclic.position.set(0.54, 0.78, -1.86); cyclic.userData.skipMerge = true; body.add(cyclic);
  add(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 6), mats.metal, 0, 0.21, 0, 0, 0, 0, cyclic);
  add(new THREE.BoxGeometry(0.05, 0.08, 0.06), mats.dark, 0, 0.42, 0, 0, 0, 0, cyclic);
  const collective = new THREE.Group(); collective.position.set(0.24, 0.82, -1.58); collective.userData.skipMerge = true; body.add(collective);
  add(new THREE.CylinderGeometry(0.018, 0.020, 0.46, 6), mats.metal, 0, 0.04, -0.22, Math.PI / 2, 0, 0, collective);
  add(new THREE.BoxGeometry(0.06, 0.06, 0.12), mats.dark, 0, 0.04, -0.44, 0, 0, 0, collective);
  const pedals = new THREE.Group(); pedals.position.set(0.54, 0.82, -2.18); pedals.userData.skipMerge = true; body.add(pedals);
  for (const px of [-0.14, 0.14]) add(new THREE.BoxGeometry(0.09, 0.14, 0.03), mats.metal, px, 0, 0, 0, 0, 0, pedals);

  for (const zSeat of [-0.20, 0.28, 0.76]) {
    for (const sx of [-0.66, 0.66]) {
      add(new THREE.BoxGeometry(0.42, 0.06, 0.36), mats.seat, sx, 1.04, zSeat);
      add(new THREE.BoxGeometry(0.40, 0.48, 0.06), mats.seat, sx + (sx > 0 ? 0.16 : -0.16), 1.32, zSeat, 0, Math.PI / 2);
      add(new THREE.BoxGeometry(0.03, 0.32, 0.03), mats.seatFrame, sx, 0.88, zSeat - 0.14);
    }
  }
  for (const bx of [-0.52, 0, 0.52]) {
    add(new THREE.BoxGeometry(0.40, 0.06, 0.36), mats.seat, bx, 1.04, 1.56);
    add(new THREE.BoxGeometry(0.38, 0.48, 0.06), mats.seat, bx, 1.32, 1.74);
  }
  const cabLamp = add(new THREE.BoxGeometry(0.36, 0.05, 0.14), mats.cabinLight, 0, 2.02, 0.45);
  cabLamp.userData.dynamic = true;

  function makeSlidingDoor(side) {
    const g = new THREE.Group(); g.position.set(side * 1.18, 1.40, 0.48); g.userData.skipMerge = true;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.30, 1.38), mats.hull);
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.44), mats.glass); w1.position.set(0, 0.16, -0.32);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.44), mats.glass); w2.position.set(0, 0.16, 0.32);
    g.add(panel, w1, w2); body.add(g);
    mergeStaticGroup(g);
    return g;
  }
  const doorL = makeSlidingDoor(-1), doorR = makeSlidingDoor(1);

  const mainRotor = new THREE.Group(); mainRotor.position.set(0, 2.98, -0.15); mainRotor.userData.skipMerge = true; body.add(mainRotor);
  add(new THREE.CylinderGeometry(0.16, 0.18, 0.65, 8), mats.metal, 0, -0.25, 0, 0, 0, 0, mainRotor);
  add(new THREE.CylinderGeometry(0.46, 0.42, 0.16, 10), mats.dark, 0, 0.05, 0, 0, 0, 0, mainRotor);
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group(); bg.rotation.y = (i * Math.PI) / 2;
    add(new THREE.BoxGeometry(6.1, 0.06, 0.38), mats.blade, 3.15, 0.04, 0, 0, 0, -0.02, bg);
    add(new THREE.BoxGeometry(0.55, 0.065, 0.39), mats.tip, 5.95, -0.015, 0, 0, 0, -0.05, bg);
    add(new THREE.BoxGeometry(0.65, 0.06, 0.36), mats.blade, 6.45, -0.06, 0, 0, -0.16, -0.10, bg);
    mainRotor.add(bg);
  }
  const rotorBlur = new THREE.Mesh(new THREE.CircleGeometry(6.6, 20), mats.blur);
  rotorBlur.rotation.x = -Math.PI / 2; rotorBlur.position.y = 0.08; rotorBlur.userData.dynamic = true;
  mainRotor.add(rotorBlur);

  const tailRotor = new THREE.Group(); tailRotor.position.set(-0.34, 1.52, 0.35); tailRotor.userData.skipMerge = true; finGrp.add(tailRotor);
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8), mats.metal, 0, 0, 0, 0, 0, Math.PI / 2, tailRotor);
  for (let i = 0; i < 4; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.32, 0.16), mats.blade);
    tb.rotation.x = (i * Math.PI) / 2;
    tb.position.set(0, Math.cos(tb.rotation.x) * 0.68, Math.sin(tb.rotation.x) * 0.68);
    tailRotor.add(tb);
  }

  const navL = add(new THREE.SphereGeometry(0.07, 6, 5), mats.navRed, -1.18, 1.12, -1.25); navL.userData.dynamic = true;
  const navR = add(new THREE.SphereGeometry(0.07, 6, 5), mats.navGrn, 1.18, 1.12, -1.25); navR.userData.dynamic = true;
  const strobe = add(new THREE.SphereGeometry(0.09, 6, 5), mats.strobe, 0.08, 3.85, 7.38); strobe.userData.dynamic = true;
  const searchBulb = add(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), mats.searchBulb, 0, 0.62, -2.85, Math.PI / 2); searchBulb.userData.dynamic = true;
  const coneGeo = new THREE.ConeGeometry(8.5, 52, 10, 1, true); coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -26);
  const searchCone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide }));
  searchCone.position.set(0, 0.62, -2.90); searchCone.rotation.x = -0.45; searchCone.visible = false; searchCone.userData.dynamic = true; body.add(searchCone);

  add(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 6), mats.metal, 1.32, 2.02, 0.45, 0, 0, Math.PI / 2);
  const hoistCable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 5), mats.dark);
  hoistCable.position.set(1.68, 1.5, 0.45); hoistCable.visible = false; hoistCable.userData.dynamic = true; body.add(hoistCable);
  const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.95), mats.seat);
  stretcher.position.set(1.68, 0.8, 0.45); stretcher.visible = false; stretcher.userData.dynamic = true; body.add(stretcher);

  const slingPivot = new THREE.Group(); slingPivot.position.set(0, 0.58, 0.0); slingPivot.visible = false; slingPivot.userData.skipMerge = true; body.add(slingPivot);
  const slingLine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.2, 5), mats.dark); slingLine.position.y = -2.1; slingPivot.add(slingLine);
  const slingCrate = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.25, 1.85), mats.cargo); slingCrate.position.y = -4.6; slingPivot.add(slingCrate);

  mergeStaticGroup(body);
  mergeStaticGroup(mainRotor);
  mergeStaticGroup(tailRotor);
  mergeStaticGroup(cyclic);
  mergeStaticGroup(collective);
  mergeStaticGroup(pedals);
  mergeStaticGroup(slingPivot);

  return {
    root, body, mainRotor, rotorBlur, tailRotor, doorL, doorR,
    cyclic, collective, pedals, navL, navR, strobe, cabLamp, searchBulb, searchCone,
    hoistCable, stretcher, slingPivot, gaugeCv, gaugeCtx, gaugeTex, mats
  };
}
