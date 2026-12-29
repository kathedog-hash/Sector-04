import * as THREE from 'three';

export const JET_SPECS = {
  f16: {
    id: 'f16', name: 'F-16 FIGHTING FALCON', short: 'F-16', role: 'MULTIROLE FIGHTER',
    desc: 'Agile single-engine fighter. Tight turns, fast climb, high afterburner speed.',
    maxSpd: 182, cruiseSpd: 112, stallSpd: 34, accel: 34, abMult: 1.48,
    turnRate: 1.85, pitchRate: 1.95, rollRate: 2.85, hpMax: 320, fuelMax: 100,
    foldableWings: false, hasHook: false, twinEngine: false,
    cockpitEye: [0, 1.96, -2.55], chaseDist: 16.5, chaseH: 4.4,
    statSpeed: 96, statAgility: 95, statArmor: 52, statCas: 74,
    weapons: [
      { id: 'gun', name: '20MM M61 VULCAN', kind: 'gun', ammo: 420, cd: 0.055, speed: 460, dmg: 75, splash: 0 },
      { id: 'bomb', name: 'MK-82 JDAM', kind: 'bomb', ammo: 4, cd: 0.65, speed: 0, dmg: 320, splash: 15 },
      { id: 'msl', name: 'AGM-65 MAVERICK', kind: 'missile', ammo: 4, cd: 0.75, speed: 240, dmg: 360, splash: 12 }
    ]
  },
  f18: {
    id: 'f18', name: 'F/A-18 SUPER HORNET', short: 'F/A-18', role: 'CARRIER MULTIROLE',
    desc: 'Twin-engine naval fighter. Stable low-speed handling, folding wings, arrestor hook.',
    maxSpd: 168, cruiseSpd: 102, stallSpd: 30, accel: 30, abMult: 1.44,
    turnRate: 1.64, pitchRate: 1.72, rollRate: 2.40, hpMax: 440, fuelMax: 115,
    foldableWings: true, hasHook: true, twinEngine: true,
    cockpitEye: [0, 2.08, -2.85], chaseDist: 18.5, chaseH: 4.8,
    statSpeed: 88, statAgility: 84, statArmor: 68, statCas: 86,
    weapons: [
      { id: 'gun', name: '20MM M61 VULCAN', kind: 'gun', ammo: 460, cd: 0.055, speed: 460, dmg: 75, splash: 0 },
      { id: 'bomb', name: 'GBU-12 PAVEWAY', kind: 'bomb', ammo: 6, cd: 0.55, speed: 0, dmg: 340, splash: 16 },
      { id: 'msl', name: 'AGM-65 MAVERICK', kind: 'missile', ammo: 4, cd: 0.75, speed: 240, dmg: 380, splash: 13 }
    ]
  },
  a10: {
    id: 'a10', name: 'A-10 THUNDERBOLT II', short: 'A-10', role: 'CLOSE AIR SUPPORT',
    desc: 'Armored twin-turbofan tank buster. Slow, rugged, massive GAU-8 30mm & rocket load.',
    maxSpd: 118, cruiseSpd: 78, stallSpd: 21, accel: 20, abMult: 1.15,
    turnRate: 1.42, pitchRate: 1.48, rollRate: 1.68, hpMax: 780, fuelMax: 140,
    foldableWings: false, hasHook: false, twinEngine: true,
    cockpitEye: [0, 2.15, -2.55], chaseDist: 19.5, chaseH: 5.2,
    statSpeed: 56, statAgility: 68, statArmor: 96, statCas: 100,
    weapons: [
      { id: 'gun', name: '30MM GAU-8 BRRRT', kind: 'gun', ammo: 1150, cd: 0.036, speed: 440, dmg: 120, splash: 2.2 },
      { id: 'rocket', name: 'HYDRA 70 ROCKET', kind: 'rocket', ammo: 16, cd: 0.16, speed: 210, dmg: 190, splash: 8.5 },
      { id: 'bomb', name: 'MK-82 BOMB', kind: 'bomb', ammo: 6, cd: 0.55, speed: 0, dmg: 360, splash: 17 }
    ]
  }
};

function makeTex(w, h, fn, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAirframeMat(baseHex, accentHex, shin = 26) {
  const tex = makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 24; i++) {
      ctx.globalAlpha = 0.16;
      ctx.beginPath(); ctx.ellipse((i * 53) % s, (i * 79) % s, 30, 14, i * 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.22; ctx.strokeStyle = '#1b2024'; ctx.lineWidth = 1.5;
    for (let p = 0; p < s; p += 64) {
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
    }
    ctx.globalAlpha = 0.10;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#121518' : '#f2f4f6';
      ctx.fillRect((i * 41) % s, (i * 67) % s, 2, 1);
    }
    ctx.globalAlpha = 1;
  });
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x555d66, shininess: shin });
}

function extrudeFlat(pts, thick, bev = 0.015) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  g.translate(0, 0, -thick * 0.5); g.rotateX(Math.PI / 2); g.computeVertexNormals();
  return g;
}

function extrudeFin(pts, thick, bev = 0.015) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  g.translate(0, 0, -thick * 0.5); g.rotateY(Math.PI / 2); g.computeVertexNormals();
  return g;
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

export function createJetSharedMaterials() {
  return {
    f16Top: makeAirframeMat('#7f8890', '#636c74', 28),
    f16Bot: makeAirframeMat('#a6adb2', '#8a9298', 22),
    f18Hull: makeAirframeMat('#8e979e', '#6f7880', 26),
    f18Dark: makeAirframeMat('#5a6269', '#444b52', 24),
    a10Hull: makeAirframeMat('#6f756e', '#525852', 16),
    a10Dark: makeAirframeMat('#4c524b', '#383d37', 16),
    radome: new THREE.MeshPhongMaterial({ color: 0x3b4046, specular: 0x4f565e, shininess: 22 }),
    metal: new THREE.MeshPhongMaterial({ color: 0x2c3034, specular: 0x6a727a, shininess: 52 }),
    nozzle: new THREE.MeshPhongMaterial({ color: 0x3a3733, specular: 0x80786c, shininess: 48 }),
    tire: new THREE.MeshLambertMaterial({ color: 0x1b1c1a }),
    strut: new THREE.MeshPhongMaterial({ color: 0xc2c6c8, specular: 0x808890, shininess: 35 }),
    canopy: new THREE.MeshPhongMaterial({ color: 0x2c5664, specular: 0xc8e4f0, shininess: 105, transparent: true, opacity: 0.42, depthWrite: false }),
    canopyGold: new THREE.MeshPhongMaterial({ color: 0x806a34, specular: 0xf0d894, shininess: 105, transparent: true, opacity: 0.42, depthWrite: false }),
    cockpitInt: new THREE.MeshLambertMaterial({ color: 0x24282b }),
    bomb: new THREE.MeshLambertMaterial({ color: 0x4c573c }),
    bombTip: new THREE.MeshBasicMaterial({ color: 0xe6c852 }),
    missile: new THREE.MeshLambertMaterial({ color: 0xd8dce0 }),
    flameInner: new THREE.MeshBasicMaterial({ color: 0xcceeff, transparent: true, opacity: 0.88, depthWrite: false }),
    flameOuter: new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.65, depthWrite: false }),
    navRed: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
    navGrn: new THREE.MeshBasicMaterial({ color: 0x35e060 })
  };
}

function makeGearLeg(x, z, topY, wheelR, shared) {
  const g = new THREE.Group();
  g.position.set(x, topY, z);
  const strutLen = Math.max(0.4, topY - wheelR);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, strutLen, 7), shared.strut);
  s.position.y = -strutLen * 0.5;
  const w = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.22, 12), shared.tire);
  w.rotation.z = Math.PI / 2;
  w.position.y = -(topY - wheelR);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.48, wheelR * 0.48, 0.24, 8), shared.strut);
  rim.rotation.z = Math.PI / 2;
  rim.position.y = w.position.y;
  g.add(s, w, rim);
  g.userData.dynamic = true;
  return g;
}

function makeAfterburner(x, y, z, r, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const outer = new THREE.Mesh(new THREE.ConeGeometry(r * 0.92, 4.2, 10, 1, true), shared.flameOuter);
  outer.rotation.x = Math.PI / 2; outer.position.z = 2.1;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 2.5, 8, 1, true), shared.flameInner);
  inner.rotation.x = Math.PI / 2; inner.position.z = 1.25;
  g.add(outer, inner); g.visible = false; g.userData.dynamic = true;
  return g;
}

function makeBombPod(x, y, z, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.85), shared.metal); pylon.position.y = 0.20;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.65, 8), shared.bomb); body.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), shared.bomb); nose.rotation.x = -Math.PI / 2; nose.position.z = -1.03;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.166, 0.166, 0.08, 8), shared.bombTip); band.rotation.x = Math.PI / 2; band.position.z = -0.68;
  g.add(pylon, body, nose, band);
  return g;
}

function makeMissilePod(x, y, z, shared, small = false) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const r = small ? 0.065 : 0.11, l = small ? 2.1 : 2.5;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 7), shared.missile); body.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(r, 0.35, 7), shared.radome); tip.rotation.x = -Math.PI / 2; tip.position.z = -l * 0.5 - 0.17;
  const fin1 = new THREE.Mesh(new THREE.BoxGeometry(r * 4.2, 0.03, 0.32), shared.metal); fin1.position.z = l * 0.42;
  const fin2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, r * 4.2, 0.32), shared.metal); fin2.position.z = l * 0.42;
  g.add(body, tip, fin1, fin2);
  return g;
}

export function buildJetMesh(type, shared) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  // Live cockpit instrument canvas
  const gaugeCv = document.createElement('canvas'); gaugeCv.width = 256; gaugeCv.height = 128;
  const gaugeCtx = gaugeCv.getContext('2d');
  const gaugeTex = new THREE.CanvasTexture(gaugeCv); gaugeTex.colorSpace = THREE.SRGBColorSpace;
  const gaugeMat = new THREE.MeshBasicMaterial({ map: gaugeTex });

  const gearGroup = new THREE.Group(); body.add(gearGroup);
  const afterburners = [];
  const ordMeshes = [];
  let wingFoldL = null, wingFoldR = null, hookGroup = null, airBrake = null;
  let aileronL = null, aileronR = null, elevatorL = null, elevatorR = null, rudderL = null, rudderR = null;
  let canopyPivot = new THREE.Group(); body.add(canopyPivot);
  let muzzlePos = [0, 1.3, -4.5];

  if (type === 'f16') {
    // --- F-16 FIGHTING FALCON ---
    // Sleek fuselage & radome
    add(new THREE.CylinderGeometry(0.68, 0.72, 7.6, 12), shared.f16Top, 0, 1.32, 0.4, Math.PI / 2);
    add(new THREE.ConeGeometry(0.68, 3.2, 12), shared.f16Top, 0, 1.32, -5.0, -Math.PI / 2);
    add(new THREE.ConeGeometry(0.36, 1.4, 12), shared.radome, 0, 1.32, -6.5, -Math.PI / 2);
    // Ventral chin intake
    add(new THREE.BoxGeometry(0.95, 0.56, 4.4), shared.f16Bot, 0, 0.78, -1.6);
    add(new THREE.BoxGeometry(0.82, 0.42, 0.14), shared.metal, 0, 0.78, -3.8);
    // Single engine exhaust nozzle
    add(new THREE.CylinderGeometry(0.56, 0.48, 1.35, 12), shared.nozzle, 0, 1.32, 4.85, Math.PI / 2);
    const ab = makeAfterburner(0, 1.32, 5.5, 0.50, shared); body.add(ab); afterburners.push(ab);

    // Bubble canopy (gold-tinted!) + cockpit tub + instrument screen
    add(new THREE.BoxGeometry(0.96, 0.42, 2.2), shared.cockpitInt, 0, 1.62, -2.5);
    const gM = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.34), gaugeMat);
    gM.position.set(0, 1.78, -3.32); gM.rotation.x = -0.18; gM.userData.dynamic = true; body.add(gM);
    canopyPivot.position.set(0, 1.80, -1.25);
    const cShell = add(new THREE.SphereGeometry(0.52, 12, 8), shared.canopyGold, 0, 0.12, -1.25, 0, 0, 0, canopyPivot);
    cShell.scale.set(0.92, 0.85, 2.9); cShell.userData.dynamic = true;

    // Cropped delta main wings + wingtip AIM-9 missiles + nav lights
    add(extrudeFlat([[0.55, -2.1], [4.65, 1.4], [4.65, 2.45], [0.55, 2.8]], 0.12), shared.f16Top, 0, 1.24, 0.2);
    add(extrudeFlat([[-0.55, -2.1], [-4.65, 1.4], [-4.65, 2.45], [-0.55, 2.8]], 0.12), shared.f16Top, 0, 1.24, 0.2);
    add(makeMissilePod(4.78, 1.24, 1.9, shared, true), shared.missile, 0, 0, 0);
    add(makeMissilePod(-4.78, 1.24, 1.9, shared, true), shared.missile, 0, 0, 0);
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navGrn, 4.78, 1.32, 1.1).userData.dynamic = true;
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navRed, -4.78, 1.32, 1.1).userData.dynamic = true;

    // Animated ailerons, stabilators, single vertical tail + rudder & dorsal airbrake
    aileronL = add(new THREE.BoxGeometry(1.9, 0.08, 0.42), shared.f16Bot, -3.1, 1.24, 2.65); aileronL.userData.dynamic = true;
    aileronR = add(new THREE.BoxGeometry(1.9, 0.08, 0.42), shared.f16Bot, 3.1, 1.24, 2.65); aileronR.userData.dynamic = true;
    elevatorL = add(extrudeFlat([[-0.55, -0.55], [-2.7, 0.65], [-2.7, 1.35], [-0.55, 1.2]], 0.10), shared.f16Top, 0, 1.22, 4.15); elevatorL.userData.dynamic = true;
    elevatorR = add(extrudeFlat([[0.55, -0.55], [2.7, 0.65], [2.7, 1.35], [0.55, 1.2]], 0.10), shared.f16Top, 0, 1.22, 4.15); elevatorR.userData.dynamic = true;
    add(extrudeFin([[1.8, 1.75], [4.5, 1.75], [5.1, 4.5], [4.0, 4.5]], 0.16), shared.f16Top, 0, 0, 0);
    rudderL = add(new THREE.BoxGeometry(0.10, 2.2, 0.65), shared.f16Bot, 0, 3.15, 4.85); rudderL.userData.dynamic = true;
    airBrake = add(new THREE.BoxGeometry(0.55, 0.12, 1.15), shared.metal, 0, 1.92, 4.05); airBrake.userData.dynamic = true;

    // Underwing Bombs & Mavericks
    const o1 = makeBombPod(-1.95, 0.92, 0.85, shared); const o2 = makeBombPod(1.95, 0.92, 0.85, shared);
    const o3 = makeMissilePod(-3.05, 0.96, 1.35, shared); const o4 = makeMissilePod(3.05, 0.96, 1.35, shared);
    body.add(o1, o2, o3, o4); ordMeshes.push(o1, o2, o3, o4);

    gearGroup.add(makeGearLeg(0, -3.2, 0.80, 0.24, shared), makeGearLeg(-1.15, 1.15, 1.05, 0.30, shared), makeGearLeg(1.15, 1.15, 1.05, 0.30, shared));
    muzzlePos = [-0.62, 1.48, -3.6];
  } else if (type === 'f18') {
    // --- F/A-18 SUPER HORNET ---
    add(new THREE.BoxGeometry(1.75, 1.05, 7.8), shared.f18Hull, 0, 1.36, 0.5);
    add(new THREE.CylinderGeometry(0.76, 0.82, 3.2, 12), shared.f18Hull, 0, 1.38, -3.6, Math.PI / 2);
    add(new THREE.ConeGeometry(0.72, 2.8, 12), shared.f18Hull, 0, 1.38, -6.2, -Math.PI / 2);
    add(new THREE.ConeGeometry(0.36, 1.2, 12), shared.radome, 0, 1.38, -7.6, -Math.PI / 2);
    // Sweeping LERX leading edge strakes & cheek intakes
    add(extrudeFlat([[0.65, -4.4], [1.72, -1.6], [1.72, 0.2], [0.65, 0.2]], 0.14), shared.f18Hull, 0, 1.48, 0);
    add(extrudeFlat([[-0.65, -4.4], [-1.72, -1.6], [-1.72, 0.2], [-0.65, 0.2]], 0.14), shared.f18Hull, 0, 1.48, 0);
    for (const sx of [-1, 1]) {
      add(new THREE.BoxGeometry(0.78, 0.72, 4.6), shared.f18Dark, sx * 1.18, 1.24, 0.3);
      add(new THREE.BoxGeometry(0.66, 0.58, 0.18), shared.metal, sx * 1.18, 1.24, -2.02);
      add(new THREE.CylinderGeometry(0.46, 0.42, 1.45, 10), shared.nozzle, sx * 0.56, 1.34, 4.95, Math.PI / 2);
      const ab = makeAfterburner(sx * 0.56, 1.34, 5.65, 0.42, shared); body.add(ab); afterburners.push(ab);
    }

    // Canopy & Cockpit Instruments
    add(new THREE.BoxGeometry(1.06, 0.46, 2.7), shared.cockpitInt, 0, 1.78, -2.65);
    const gM = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.36), gaugeMat);
    gM.position.set(0, 1.94, -3.55); gM.rotation.x = -0.18; gM.userData.dynamic = true; body.add(gM);
    canopyPivot.position.set(0, 1.92, -1.15);
    const cShell = add(new THREE.SphereGeometry(0.56, 12, 8), shared.canopy, 0, 0.16, -1.5, 0, 0, 0, canopyPivot);
    cShell.scale.set(0.96, 0.86, 3.25); cShell.userData.dynamic = true;

    // Inner Wings + Hinged Folding Outer Wings!
    add(extrudeFlat([[0.85, -0.8], [3.35, 0.15], [3.35, 2.0], [0.85, 2.65]], 0.16), shared.f18Hull, 0, 1.42, 0.15);
    add(extrudeFlat([[-0.85, -0.8], [-3.35, 0.15], [-3.35, 2.0], [-0.85, 2.65]], 0.16), shared.f18Hull, 0, 1.42, 0.15);

    wingFoldL = new THREE.Group(); wingFoldL.position.set(-3.35, 1.42, 0.8); body.add(wingFoldL);
    add(extrudeFlat([[0, -0.6], [-2.55, 0.65], [-2.55, 1.45], [0, 1.3]], 0.12), shared.f18Hull, 0, 0, 0, 0, 0, 0, wingFoldL);
    add(makeMissilePod(-2.68, 0, 0.9, shared, true), shared.missile, 0, 0, 0, 0, 0, 0, wingFoldL);
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navRed, -2.68, 0.1, 0.15, 0, 0, 0, wingFoldL).userData.dynamic = true;
    aileronL = add(new THREE.BoxGeometry(1.4, 0.08, 0.36), shared.f18Dark, -1.2, 0, 1.42, 0, 0, 0, wingFoldL); aileronL.userData.dynamic = true;

    wingFoldR = new THREE.Group(); wingFoldR.position.set(3.35, 1.42, 0.8); body.add(wingFoldR);
    add(extrudeFlat([[0, -0.6], [2.55, 0.65], [2.55, 1.45], [0, 1.3]], 0.12), shared.f18Hull, 0, 0, 0, 0, 0, 0, wingFoldR);
    add(makeMissilePod(2.68, 0, 0.9, shared, true), shared.missile, 0, 0, 0, 0, 0, 0, wingFoldR);
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navGrn, 2.68, 0.1, 0.15, 0, 0, 0, wingFoldR).userData.dynamic = true;
    aileronR = add(new THREE.BoxGeometry(1.4, 0.08, 0.36), shared.f18Dark, 1.2, 0, 1.42, 0, 0, 0, wingFoldR); aileronR.userData.dynamic = true;

    // Twin Canted Vertical Stabilizers + Rudders + Horizontal Stabilators + Arrestor Hook!
    for (const sgn of [-1, 1]) {
      const fGrp = new THREE.Group(); fGrp.position.set(sgn * 1.15, 1.78, 3.2); fGrp.rotation.z = sgn * -0.34; body.add(fGrp);
      add(extrudeFin([[-1.0, 0], [1.4, 0], [1.95, 2.55], [0.65, 2.55]], 0.14), shared.f18Hull, 0, 0, 0, 0, 0, 0, fGrp);
      const rud = add(new THREE.BoxGeometry(0.10, 2.0, 0.56), shared.f18Dark, 0, 1.25, 1.75, 0, 0, 0, fGrp); rud.userData.dynamic = true;
      if (sgn < 0) rudderL = rud; else rudderR = rud;
    }
    elevatorL = add(extrudeFlat([[-0.85, -0.5], [-3.2, 0.55], [-3.2, 1.35], [-0.85, 1.2]], 0.11), shared.f18Hull, 0, 1.32, 4.35); elevatorL.userData.dynamic = true;
    elevatorR = add(extrudeFlat([[0.85, -0.5], [3.2, 0.55], [3.2, 1.35], [0.85, 1.2]], 0.11), shared.f18Hull, 0, 1.32, 4.35); elevatorR.userData.dynamic = true;
    airBrake = add(new THREE.BoxGeometry(0.95, 0.12, 1.45), shared.metal, 0, 1.98, 3.25); airBrake.userData.dynamic = true;

    hookGroup = new THREE.Group(); hookGroup.position.set(0, 0.88, 3.6); body.add(hookGroup);
    add(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 6), shared.metal, 0, 0, 1.1, Math.PI / 2, 0, 0, hookGroup);
    add(new THREE.BoxGeometry(0.24, 0.10, 0.24), shared.metal, 0, -0.05, 2.2, 0, 0, 0, hookGroup);

    // Underwing Bombs & Missiles
    const o1 = makeBombPod(-2.0, 1.04, 1.0, shared); const o2 = makeBombPod(2.0, 1.04, 1.0, shared);
    const o3 = makeMissilePod(-2.9, 1.06, 1.1, shared); const o4 = makeMissilePod(2.9, 1.06, 1.1, shared);
    const o5 = makeBombPod(0, 0.72, 0.5, shared);
    body.add(o1, o2, o3, o4, o5); ordMeshes.push(o1, o2, o3, o4, o5);

    gearGroup.add(makeGearLeg(0, -3.5, 1.05, 0.26, shared), makeGearLeg(-1.45, 1.25, 1.15, 0.34, shared), makeGearLeg(1.45, 1.25, 1.15, 0.34, shared));
    muzzlePos = [0, 1.56, -7.2];
  } else {
    // --- A-10 THUNDERBOLT II ("WARTHOG") ---
    add(new THREE.BoxGeometry(1.42, 1.24, 8.6), shared.a10Hull, 0, 1.48, 0.2);
    add(new THREE.CylinderGeometry(0.66, 0.72, 2.8, 10), shared.a10Hull, 0, 1.42, -4.6, Math.PI / 2);
    // Iconic GAU-8 Avenger 30mm Nose Cannon!
    add(new THREE.CylinderGeometry(0.20, 0.24, 1.85, 9), shared.metal, -0.10, 1.12, -6.15, Math.PI / 2);
    // Cockpit armored tub & canopy
    add(new THREE.BoxGeometry(1.12, 0.52, 2.4), shared.cockpitInt, 0, 1.92, -2.5);
    const gM = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.38), gaugeMat);
    gM.position.set(0, 2.08, -3.35); gM.rotation.x = -0.18; gM.userData.dynamic = true; body.add(gM);
    canopyPivot.position.set(0, 2.10, -1.2);
    const cShell = add(new THREE.SphereGeometry(0.56, 12, 8), shared.canopy, 0, 0.14, -1.35, 0, 0, 0, canopyPivot);
    cShell.scale.set(0.95, 0.85, 2.95); cShell.userData.dynamic = true;

    // Massive Straight High-Lift Ground-Attack Wings
    add(new THREE.BoxGeometry(14.8, 0.22, 2.45), shared.a10Hull, 0, 1.28, -0.1);
    add(new THREE.SphereGeometry(0.09, 6, 5), shared.navRed, -7.45, 1.38, -0.5).userData.dynamic = true;
    add(new THREE.SphereGeometry(0.09, 6, 5), shared.navGrn, 7.45, 1.38, -0.5).userData.dynamic = true;
    aileronL = add(new THREE.BoxGeometry(3.2, 0.10, 0.55), shared.a10Dark, -5.6, 1.28, 1.25); aileronL.userData.dynamic = true;
    aileronR = add(new THREE.BoxGeometry(3.2, 0.10, 0.55), shared.a10Dark, 5.6, 1.28, 1.25); aileronR.userData.dynamic = true;

    // Distinctive Twin High-Mounted Rear Turbofan Pods!
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.65, 0.34, 1.15), shared.a10Dark, sgn * 1.15, 2.18, 2.15, 0, 0, sgn * 0.45);
      add(new THREE.CylinderGeometry(0.76, 0.72, 3.6, 12), shared.a10Hull, sgn * 1.62, 2.52, 2.35, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.60, 0.60, 0.18, 10), shared.metal, sgn * 1.62, 2.52, 0.52, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.56, 0.48, 0.75, 10), shared.nozzle, sgn * 1.62, 2.52, 4.32, Math.PI / 2);
      const ab = makeAfterburner(sgn * 1.62, 2.52, 4.7, 0.42, shared); body.add(ab); afterburners.push(ab);
    }

    // Wide Horizontal Tailplane + Twin Vertical H-Tail Fins!
    add(new THREE.BoxGeometry(6.4, 0.18, 1.65), shared.a10Hull, 0, 1.68, 4.75);
    elevatorL = add(new THREE.BoxGeometry(2.8, 0.10, 0.48), shared.a10Dark, -1.5, 1.68, 5.65); elevatorL.userData.dynamic = true;
    elevatorR = add(new THREE.BoxGeometry(2.8, 0.10, 0.48), shared.a10Dark, 1.5, 1.68, 5.65); elevatorR.userData.dynamic = true;
    for (const sgn of [-1, 1]) {
      add(extrudeFin([[3.8, 0.95], [5.7, 0.95], [5.7, 3.45], [4.5, 3.45]], 0.16), shared.a10Hull, sgn * 3.12, 0, 0);
      const rud = add(new THREE.BoxGeometry(0.10, 2.1, 0.45), shared.a10Dark, sgn * 3.12, 2.2, 5.8); rud.userData.dynamic = true;
      if (sgn < 0) rudderL = rud; else rudderR = rud;
    }
    airBrake = add(new THREE.BoxGeometry(0.8, 0.12, 1.1), shared.metal, 0, 2.12, 3.85); airBrake.userData.dynamic = true;

    // Heavy Underwing Hardpoints (Bombs & Hydra Rocket Pods!)
    const o1 = makeBombPod(-2.8, 0.92, -0.05, shared); const o2 = makeBombPod(2.8, 0.92, -0.05, shared);
    const o3 = makeBombPod(-4.4, 0.92, 0.05, shared);  const o4 = makeBombPod(4.4, 0.92, 0.05, shared);
    const o5 = makeMissilePod(-5.9, 0.95, 0.1, shared); const o6 = makeMissilePod(5.9, 0.95, 0.1, shared);
    body.add(o1, o2, o3, o4, o5, o6); ordMeshes.push(o1, o2, o3, o4, o5, o6);

    gearGroup.add(makeGearLeg(0.28, -3.55, 0.92, 0.28, shared), makeGearLeg(-2.55, 0.12, 1.15, 0.36, shared), makeGearLeg(2.55, 0.12, 1.15, 0.36, shared));
    muzzlePos = [-0.10, 1.12, -7.1];
  }

  mergeStaticGroup(body);

  return {
    root, body, gearGroup, canopyPivot, afterburners, ordMeshes,
    wingFoldL, wingFoldR, hookGroup, airBrake,
    aileronL, aileronR, elevatorL, elevatorR, rudderL, rudderR,
    gaugeCv, gaugeCtx, gaugeTex, muzzlePos
  };
}
