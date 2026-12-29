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
    ctx.fillStyle = '#42473c'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(24,26,20,0.20)' : 'rgba(104,108,90,0.16)';
      ctx.beginPath(); ctx.ellipse((i * 47) % s, (i * 73) % s, 32 + (i % 24), 14 + (i % 12), i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(14,16,12,0.16)' : 'rgba(190,184,160,0.09)';
      ctx.fillRect((i * 53) % s, (i * 37) % s, i % 11 === 0 ? 4 : 2, 1 + (i % 2));
    }
    ctx.strokeStyle = 'rgba(14,16,12,0.48)'; ctx.lineWidth = 2;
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
    ctx.fillStyle = 'rgba(22,22,18,0.90)';
    ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('UNITED STATES ARMY', 128, 32);
  });
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
}

function makeRotorBlurTex() {
  return makeTex(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(24,25,22,0.48)'); g.addColorStop(0.75, 'rgba(30,32,28,0.30)');
    g.addColorStop(0.94, 'rgba(215,212,198,0.22)'); g.addColorStop(1.0, 'rgba(24,25,22,0)');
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
    ctx.strokeStyle = '#e0c256'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#eae5d4'; ctx.fillRect(88, 72, 18, 112); ctx.fillRect(150, 72, 18, 112); ctx.fillRect(88, 119, 80, 18);
  });
}

function extrudeSide(pts, width, bev = 0.015) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

function mergeStaticGroup(group) {
  const byMat = new Map(), toRemove = [];
  for (const ch of group.children) {
    if (!ch.isMesh || ch.userData.dynamic || ch.material.transparent || Array.isArray(ch.material)) continue;
    let list = byMat.get(ch.material.uuid);
    if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
    list.items.push(ch); toRemove.push(ch);
  }
  for (const m of toRemove) group.remove(m);
  for (const { mat, items } of byMat.values()) {
    if (items.length === 1) { group.add(items[0]); continue; }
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
    for (const it of items) it.geometry.dispose();
  }
}

export function buildHelipad(scene, x, y, z) {
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 17),
    new THREE.MeshLambertMaterial({ map: makeHelipadTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  );
  pad.rotation.x = -Math.PI / 2; pad.position.set(x, y + 0.06, z); pad.userData.noShadow = true;
  scene.add(pad); return pad;
}

export function buildBlackHawkMesh() {
  const hullTex = makeHullTex();
  const mats = {
    hull: new THREE.MeshPhongMaterial({ map: hullTex, bumpMap: hullTex, bumpScale: 0.025, emissive: 0x151712, specular: 0x45493f, shininess: 18 }),
    dark: new THREE.MeshPhongMaterial({ color: 0x2c302b, emissive: 0x0e100d, specular: 0x525750, shininess: 22 }),
    interior: new THREE.MeshLambertMaterial({ color: 0x4d5148, emissive: 0x161813 }),
    metal: new THREE.MeshPhongMaterial({ color: 0x585c56, emissive: 0x141513, specular: 0x858a82, shininess: 48 }),
    floor: new THREE.MeshLambertMaterial({ map: makeCabinFloorTex(), emissive: 0x151614 }),
    seat: new THREE.MeshLambertMaterial({ color: 0x82857a, emissive: 0x181916 }),
    seatFrame: new THREE.MeshPhongMaterial({ color: 0x3b3e38, specular: 0x565a52, shininess: 22 }),
    blade: new THREE.MeshPhongMaterial({ color: 0x262824, specular: 0x40443d, shininess: 16 }),
    tip: new THREE.MeshBasicMaterial({ color: 0xece8d6 }),
    glass: new THREE.MeshPhongMaterial({ color: 0x385866, specular: 0xb0cad6, shininess: 88, transparent: true, opacity: 0.24, depthWrite: false }),
    navRed: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
    navGrn: new THREE.MeshBasicMaterial({ color: 0x35d65c }),
    strobe: new THREE.MeshBasicMaterial({ color: 0xffb84a }),
    cabinLight: new THREE.MeshBasicMaterial({ color: 0x8ad68a }),
    searchBulb: new THREE.MeshBasicMaterial({ color: 0xfff4cf }),
    blur: new THREE.MeshBasicMaterial({ map: makeRotorBlurTex(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    cargo: new THREE.MeshLambertMaterial({ color: 0x696e4c })
  };

  const gaugeCv = document.createElement('canvas'); gaugeCv.width = 256; gaugeCv.height = 128;
  const gaugeCtx = gaugeCv.getContext('2d');
  const gaugeTex = new THREE.CanvasTexture(gaugeCv); gaugeTex.colorSpace = THREE.SRGBColorSpace;
  const gaugeMat = new THREE.MeshBasicMaterial({ map: gaugeTex });

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  // --- Tightly Sealed Fuselage Floor, Roof & Bulkhead ---
  add(new THREE.BoxGeometry(2.32, 0.14, 4.46), mats.hull, 0, 0.68, -0.15);
  add(new THREE.BoxGeometry(2.18, 0.04, 4.24), mats.floor, 0, 0.76, -0.12);
  add(new THREE.BoxGeometry(2.32, 0.16, 3.86), mats.hull, 0, 2.12, 0.12);
  add(new THREE.BoxGeometry(2.16, 0.18, 1.35), mats.hull, 0, 2.02, 2.12, -0.14);
  add(new THREE.BoxGeometry(2.28, 1.44, 0.16), mats.hull, 0, 1.40, 2.00);

  // --- Sealed Tapered Nose Cone (strictly in front of firewall z=-2.38!) ---
  add(new THREE.BoxGeometry(2.28, 0.66, 0.10), mats.interior, 0, 1.02, -2.38);
  add(new THREE.BoxGeometry(2.12, 0.10, 1.02), mats.hull, 0, 1.14, -2.86, -0.36);
  add(new THREE.BoxGeometry(2.04, 0.34, 0.92), mats.hull, 0, 0.84, -2.84);
  add(new THREE.SphereGeometry(0.46, 10, 7), mats.dark, 0, 0.88, -3.28).scale.set(1.75, 0.56, 0.48);
  for (const sx of [-1, 1]) {
    // Side nose cheeks sealed flush to lower side walls (zero holes!)
    add(extrudeSide([[2.36, 0.68], [3.30, 0.68], [3.30, 0.96], [2.36, 1.34]], 0.16, 0.01), mats.hull, sx * 1.04, 0, 0);
    // Triangular cheek seal connecting sloped A-pillar (2.38,1.32 -> 1.78,2.08) to side wall!
    add(extrudeSide([[2.38, 1.32], [1.78, 2.08], [1.78, 1.32]], 0.14, 0.01), mats.hull, sx * 1.08, 0, 0);
    // Lower chin glass
    add(new THREE.BoxGeometry(0.42, 0.20, 0.04), mats.glass, sx * 0.60, 0.96, -2.96, 0.35, sx < 0 ? 0.35 : -0.35);
  }

  // --- Sealed Sloped Windshield (rx = +0.67 leans TOP BACK onto roof z=-1.78!) ---
  add(new THREE.BoxGeometry(2.30, 0.10, 0.14), mats.dark, 0, 1.32, -2.38);
  add(new THREE.BoxGeometry(2.30, 0.10, 0.16), mats.dark, 0, 2.08, -1.78);
  add(new THREE.BoxGeometry(0.11, 1.00, 0.12), mats.dark, 0, 1.70, -2.08, 0.67);
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.14, 1.02, 0.14), mats.dark, sx * 1.08, 1.70, -2.08, 0.67);
    add(new THREE.BoxGeometry(0.98, 0.88, 0.03), mats.glass, sx * 0.54, 1.70, -2.08, 0.67);
    // Wiper firmly anchored to bottom windshield cowl!
    add(new THREE.BoxGeometry(0.025, 0.42, 0.025), mats.dark, sx * 0.52, 1.50, -2.26, 0.67, 0, sx * 0.22);
    // Overhead brow glass
    add(new THREE.BoxGeometry(0.76, 0.04, 0.34), mats.glass, sx * 0.52, 2.13, -1.62);
    // Sealed continuous lower & upper side walls + cockpit window frame (zero gaps to street!)
    add(new THREE.BoxGeometry(0.14, 0.66, 2.16), mats.hull, sx * 1.10, 1.02, -1.32);
    add(new THREE.BoxGeometry(0.14, 0.10, 1.72), mats.hull, sx * 1.10, 2.04, -1.04);
    add(new THREE.BoxGeometry(0.14, 0.78, 0.18), mats.hull, sx * 1.10, 1.66, -1.24);
    add(new THREE.BoxGeometry(0.04, 0.68, 0.52), mats.glass, sx * 1.10, 1.66, -1.54);
    add(new THREE.BoxGeometry(0.14, 1.44, 0.98), mats.hull, sx * 1.10, 1.40, -0.74);
    add(new THREE.BoxGeometry(0.14, 1.44, 0.76), mats.hull, sx * 1.10, 1.40, 1.64);
    add(new THREE.BoxGeometry(0.04, 0.46, 0.44), mats.glass, sx * 1.12, 1.58, 1.60);
  }

  // --- Twin T700 Turbines ---
  add(new THREE.BoxGeometry(1.78, 0.54, 2.58), mats.hull, 0, 2.40, 0.15);
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.32, 0.36, 2.18, 10), mats.hull, sx * 0.74, 2.42, 0.65, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10), mats.dark, sx * 0.74, 2.42, -0.44, Math.PI / 2);
    add(new THREE.SphereGeometry(0.11, 7, 5), mats.metal, sx * 0.74, 2.42, -0.44);
    add(new THREE.BoxGeometry(0.38, 0.26, 0.56), mats.dark, sx * 0.86, 2.40, 1.72, 0, sx * 0.24);
  }

  // --- Tail Boom, Stabilator, Attached Canted Tail Fin & Solidly Mounted Tailwheel! ---
  add(new THREE.CylinderGeometry(0.28, 0.78, 5.55, 8), mats.hull, 0, 1.62, 4.62, Math.PI / 2 - 0.10);
  // Collar connecting boom seamlessly into cabin rear bulkhead
  add(new THREE.BoxGeometry(1.68, 1.12, 0.65), mats.hull, 0, 1.44, 2.18);
  add(new THREE.BoxGeometry(3.85, 0.08, 0.78), mats.hull, 0, 1.62, 6.72);

  // Canted Black Hawk tail fin seated firmly INSIDE tail boom top!
  const finGrp = new THREE.Group(); finGrp.position.set(0.06, 1.62, 7.02); finGrp.rotation.z = -0.28; body.add(finGrp);
  add(new THREE.BoxGeometry(0.20, 2.10, 0.96), mats.hull, 0, 0.92, 0.12, -0.30, 0, 0, finGrp);
  add(new THREE.CylinderGeometry(0.14, 0.16, 0.36, 8), mats.dark, -0.18, 1.62, 0.34, 0, 0, Math.PI / 2, finGrp);

  const armyDecal = makeArmyTailDecal();
  for (const sx of [-1, 1]) {
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.42), armyDecal);
    dm.position.set(sx * 0.49, 1.64, 4.45); dm.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    dm.userData.dynamic = true; body.add(dm);
  }

  // --- Solidly Attached Main Landing Gear Sponsons + Connected Tailwheel Strut! ---
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.32, 0.34, 0.92), mats.hull, sx * 1.12, 0.88, -0.92);
    add(new THREE.CylinderGeometry(0.068, 0.078, 0.96, 7), mats.dark, sx * 1.24, 0.62, -0.95, 0, 0, sx * -0.32);
    add(new THREE.CylinderGeometry(0.048, 0.055, 0.72, 6), mats.metal, sx * 1.18, 0.70, -0.68, -0.58);
    add(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), mats.dark, sx * 1.38, 0.36, -0.95, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10), mats.metal, sx * 1.38, 0.36, -0.95, 0, 0, Math.PI / 2);
  }
  // Tailwheel strut embedded cleanly INSIDE tail boom (top = 1.78, bottom = 0.22!)
  add(new THREE.CylinderGeometry(0.065, 0.085, 0.28, 7), mats.hull, 0, 1.68, 6.66);
  add(new THREE.CylinderGeometry(0.048, 0.058, 1.54, 7), mats.dark, 0, 0.98, 6.72, 0.10);
  add(new THREE.BoxGeometry(0.20, 0.08, 0.34), mats.metal, 0, 0.24, 6.84);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), mats.dark, 0, 0.22, 6.94, 0, 0, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.10, 0.10, 0.16, 8), mats.metal, 0, 0.22, 6.94, 0, 0, Math.PI / 2);

  add(new THREE.BoxGeometry(0.03, 0.28, 0.08), mats.metal, 0, 2.26, -1.72);
  add(new THREE.BoxGeometry(0.03, 0.24, 0.08), mats.metal, 0, 0.56, -2.18);
  add(new THREE.CylinderGeometry(0.012, 0.018, 0.95, 4), mats.dark, 0, 3.02, 6.95);

  // --- Unobstructed Live Interactive Cockpit (shallow glare shield reveals 100% of gauges!) ---
  add(new THREE.BoxGeometry(2.12, 0.07, 0.20), mats.interior, 0, 1.32, -2.29);
  add(new THREE.BoxGeometry(2.12, 0.58, 0.14), mats.dark, 0, 1.00, -2.30);
  const gaugeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.36), gaugeMat);
  gaugeMesh.position.set(0, 1.12, -2.18); gaugeMesh.rotation.x = -0.14; gaugeMesh.userData.dynamic = true; body.add(gaugeMesh);
  add(new THREE.BoxGeometry(0.42, 0.22, 0.68), mats.interior, 0, 0.88, -1.92);
  add(new THREE.BoxGeometry(0.76, 0.05, 0.36), mats.interior, 0, 2.02, -1.68);
  for (const sx of [-0.54, 0.54]) {
    add(new THREE.BoxGeometry(0.46, 0.10, 0.44), mats.seat, sx, 0.84, -1.56);
    add(new THREE.BoxGeometry(0.44, 0.62, 0.10), mats.seat, sx, 1.16, -1.36);
  }
  const cyclic = new THREE.Group(); cyclic.position.set(0.54, 0.78, -1.86); body.add(cyclic);
  add(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 6), mats.metal, 0, 0.21, 0, 0, 0, 0, cyclic);
  add(new THREE.BoxGeometry(0.05, 0.08, 0.06), mats.dark, 0, 0.42, 0, 0, 0, 0, cyclic);
  const collective = new THREE.Group(); collective.position.set(0.24, 0.82, -1.58); body.add(collective);
  add(new THREE.CylinderGeometry(0.018, 0.020, 0.46, 6), mats.metal, 0, 0.04, -0.22, Math.PI / 2, 0, 0, collective);
  add(new THREE.BoxGeometry(0.06, 0.06, 0.12), mats.dark, 0, 0.04, -0.44, 0, 0, 0, collective);
  const pedals = new THREE.Group(); pedals.position.set(0.54, 0.82, -2.18); body.add(pedals);
  for (const px of [-0.14, 0.14]) add(new THREE.BoxGeometry(0.09, 0.14, 0.03), mats.metal, px, 0, 0, 0, 0, 0, pedals);

  // --- Troop Cabin Canvas Seats ---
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
    const g = new THREE.Group(); g.position.set(side * 1.18, 1.40, 0.48);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.30, 1.44), mats.hull);
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.44), mats.glass); w1.position.set(0, 0.16, -0.32);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.44), mats.glass); w2.position.set(0, 0.16, 0.32);
    g.add(panel, w1, w2); body.add(g); return g;
  }
  const doorL = makeSlidingDoor(-1), doorR = makeSlidingDoor(1);

  const mainRotor = new THREE.Group(); mainRotor.position.set(0, 2.98, -0.15); body.add(mainRotor);
  add(new THREE.CylinderGeometry(0.16, 0.18, 0.65, 10), mats.metal, 0, -0.25, 0, 0, 0, 0, mainRotor);
  add(new THREE.CylinderGeometry(0.46, 0.42, 0.16, 12), mats.dark, 0, 0.05, 0, 0, 0, 0, mainRotor);
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.Group(); bg.rotation.y = (i * Math.PI) / 2;
    add(new THREE.BoxGeometry(6.1, 0.06, 0.38), mats.blade, 3.15, 0.04, 0, 0, 0, -0.02, bg);
    add(new THREE.BoxGeometry(0.55, 0.065, 0.39), mats.tip, 5.95, -0.015, 0, 0, 0, -0.05, bg);
    add(new THREE.BoxGeometry(0.65, 0.06, 0.36), mats.blade, 6.45, -0.06, 0, 0, -0.16, -0.10, bg);
    mainRotor.add(bg);
  }
  const rotorBlur = new THREE.Mesh(new THREE.CircleGeometry(6.6, 24), mats.blur);
  rotorBlur.rotation.x = -Math.PI / 2; rotorBlur.position.y = 0.08; rotorBlur.userData.dynamic = true;
  mainRotor.add(rotorBlur);

  const tailRotor = new THREE.Group(); tailRotor.position.set(-0.34, 1.62, 0.34); finGrp.add(tailRotor);
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8), mats.metal, 0, 0, 0, 0, 0, Math.PI / 2, tailRotor);
  for (let i = 0; i < 4; i++) {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.32, 0.16), mats.blade);
    tb.rotation.x = (i * Math.PI) / 2;
    tb.position.set(0, Math.cos(tb.rotation.x) * 0.68, Math.sin(tb.rotation.x) * 0.68);
    tailRotor.add(tb);
  }

  const navL = add(new THREE.SphereGeometry(0.07, 6, 5), mats.navRed, -1.18, 1.12, -1.25); navL.userData.dynamic = true;
  const navR = add(new THREE.SphereGeometry(0.07, 6, 5), mats.navGrn, 1.18, 1.12, -1.25); navR.userData.dynamic = true;
  const strobe = add(new THREE.SphereGeometry(0.09, 6, 5), mats.strobe, 0.06, 3.75, 7.36); strobe.userData.dynamic = true;
  const searchBulb = add(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), mats.searchBulb, 0, 0.62, -2.85, Math.PI / 2); searchBulb.userData.dynamic = true;
  const coneGeo = new THREE.ConeGeometry(5.5, 28, 12, 1, true); coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -14);
  const searchCone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  searchCone.position.set(0, 0.62, -2.90); searchCone.rotation.x = -0.35; searchCone.visible = false; searchCone.userData.dynamic = true; body.add(searchCone);

  add(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 6), mats.metal, 1.32, 2.02, 0.45, 0, 0, Math.PI / 2);
  const hoistCable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 5), mats.dark);
  hoistCable.position.set(1.68, 1.5, 0.45); hoistCable.visible = false; hoistCable.userData.dynamic = true; body.add(hoistCable);
  const stretcher = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.95), mats.seat);
  stretcher.position.set(1.68, 0.8, 0.45); stretcher.visible = false; stretcher.userData.dynamic = true; body.add(stretcher);

  const slingPivot = new THREE.Group(); slingPivot.position.set(0, 0.58, 0.0); slingPivot.visible = false; body.add(slingPivot);
  const slingLine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.2, 5), mats.dark); slingLine.position.y = -2.1; slingPivot.add(slingLine);
  const slingCrate = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.25, 1.85), mats.cargo); slingCrate.position.y = -4.6; slingPivot.add(slingCrate);

  mergeStaticGroup(body);

  return {
    root, body, mainRotor, rotorBlur, tailRotor, doorL, doorR,
    cyclic, collective, pedals, navL, navR, strobe, cabLamp, searchBulb, searchCone,
    hoistCable, stretcher, slingPivot, gaugeCv, gaugeCtx, gaugeTex, mats
  };
}
