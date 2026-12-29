import * as THREE from 'three';

const MAX_MPS = 110 / 1.943844; // 110 KTS (~56.59 m/s)

export const JET_SPECS = {
  f16: {
    id: 'f16', name: 'F-16 FIGHTING FALCON', short: 'F-16', role: 'MULTIROLE FIGHTER',
    desc: 'Agile single-engine fighter. Tight turns, fast 4s takeoff, 110 KTS max.',
    maxSpd: MAX_MPS, cruiseSpd: 44, stallSpd: 15.5, accel: 12.2, abMult: 1.0,
    turnRate: 1.1, pitchRate: 1.25, rollRate: 2.0, hpMax: 340, fuelMax: 100,
    foldableWings: false, hasHook: false, twinEngine: false,
    cockpitEye: [0, 2.02, -2.5], chaseDist: 14.5, chaseH: 3.8,
    statSpeed: 100, statAgility: 96, statArmor: 52, statCas: 78,
    weapons: [
      { id: 'gun', name: '20MM M61 VULCAN', kind: 'gun', ammo: 420, cd: 0.055, speed: 320, dmg: 75, splash: 0 },
      { id: 'bomb', name: 'MK-82 JDAM', kind: 'bomb', ammo: 4, cd: 0.65, speed: 0, dmg: 320, splash: 15 },
      { id: 'msl', name: 'AGM-65 MAVERICK', kind: 'missile', ammo: 4, cd: 0.75, speed: 185, dmg: 360, splash: 12 }
    ]
  },
  f18: {
    id: 'f18', name: 'F/A-18 SUPER HORNET', short: 'F/A-18', role: 'CARRIER MULTIROLE',
    desc: 'Twin-engine naval fighter. Stable handling, dual tails, heavy payload.',
    maxSpd: MAX_MPS, cruiseSpd: 42, stallSpd: 15.0, accel: 11.4, abMult: 1.0,
    turnRate: 1.0, pitchRate: 1.15, rollRate: 1.75, hpMax: 460, fuelMax: 115,
    foldableWings: true, hasHook: true, twinEngine: true,
    cockpitEye: [0, 2.12, -2.7], chaseDist: 16.0, chaseH: 4.1,
    statSpeed: 96, statAgility: 86, statArmor: 68, statCas: 88,
    weapons: [
      { id: 'gun', name: '20MM M61 VULCAN', kind: 'gun', ammo: 460, cd: 0.055, speed: 320, dmg: 75, splash: 0 },
      { id: 'bomb', name: 'GBU-12 PAVEWAY', kind: 'bomb', ammo: 6, cd: 0.55, speed: 0, dmg: 340, splash: 16 },
      { id: 'msl', name: 'AGM-65 MAVERICK', kind: 'missile', ammo: 4, cd: 0.75, speed: 185, dmg: 380, splash: 13 }
    ]
  },
  a10: {
    id: 'a10', name: 'A-10 THUNDERBOLT II', short: 'A-10', role: 'CLOSE AIR SUPPORT',
    desc: 'Armored twin-turbofan tank buster. Rugged CAS beast with 30mm GAU-8.',
    maxSpd: MAX_MPS, cruiseSpd: 38, stallSpd: 13.5, accel: 10.2, abMult: 1.0,
    turnRate: 0.92, pitchRate: 1.05, rollRate: 1.35, hpMax: 800, fuelMax: 140,
    foldableWings: false, hasHook: false, twinEngine: true,
    cockpitEye: [0, 2.22, -2.5], chaseDist: 17.5, chaseH: 4.5,
    statSpeed: 88, statAgility: 72, statArmor: 98, statCas: 100,
    weapons: [
      { id: 'gun', name: '30MM GAU-8 BRRRT', kind: 'gun', ammo: 1150, cd: 0.036, speed: 300, dmg: 120, splash: 2.2 },
      { id: 'rocket', name: 'HYDRA 70 ROCKET', kind: 'rocket', ammo: 16, cd: 0.16, speed: 170, dmg: 190, splash: 8.5 },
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
    for (let i = 0; i < 18; i++) {
      ctx.globalAlpha = 0.18;
      ctx.beginPath(); ctx.ellipse((i * 53) % s, (i * 79) % s, 32, 16, i * 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#1b2024'; ctx.lineWidth = 1.5;
    for (let p = 0; p < s; p += 64) {
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
    }
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#121518' : '#f2f4f6';
      ctx.fillRect((i * 41) % s, (i * 67) % s, 2, 1);
    }
    ctx.globalAlpha = 1;
  });
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x626b73, shininess: shin });
}

function extrudeFlat(pts, thick, bev = 0.015) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  g.translate(0, 0, -thick * 0.5);
  g.rotateX(Math.PI / 2); // (x, y) -> (x, 0, +y)
  g.computeVertexNormals();
  return g;
}

function extrudeFin(pts, thick, bev = 0.015) {
  // Fixed! rotateY(-Math.PI/2) maps +x -> +z (tail rear), +y -> +y (up)
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  g.translate(0, 0, -thick * 0.5);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function mergeStaticGroup(group) {
  try {
    const byMat = new Map(), toRemove = [];
    for (let i = 0; i < group.children.length; i++) {
      const ch = group.children[i];
      if (!ch.isMesh || ch.userData.dynamic || ch.material.transparent || Array.isArray(ch.material)) continue;
      if (!ch.geometry || !ch.geometry.isBufferGeometry || !ch.geometry.attributes.position) continue;
      let list = byMat.get(ch.material.uuid);
      if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
      list.items.push(ch);
      toRemove.push(ch);
    }
    for (const m of toRemove) group.remove(m);
    for (const { mat, items } of byMat.values()) {
      if (items.length <= 1) {
        for (const it of items) group.add(it);
        continue;
      }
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
        pos.set(g.attributes.position.array, vOff * 3);
        if (g.attributes.normal) norm.set(g.attributes.normal.array, vOff * 3);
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
  } catch (err) {
    console.warn('mergeStaticGroup skipped:', err);
  }
}

export function createJetSharedMaterials() {
  return {
    f16Top: makeAirframeMat('#7b858e', '#586169', 30),
    f16Bot: makeAirframeMat('#adb4ba', '#8d959b', 22),
    f18Hull: makeAirframeMat('#8b959e', '#69727a', 28),
    f18Dark: makeAirframeMat('#535c63', '#3d454b', 24),
    a10Hull: makeAirframeMat('#6a7268', '#4c534a', 16),
    a10Dark: makeAirframeMat('#464d45', '#343932', 16),
    radome: new THREE.MeshPhongMaterial({ color: 0x363c42, specular: 0x555e66, shininess: 28 }),
    metal: new THREE.MeshPhongMaterial({ color: 0x262a2e, specular: 0x7a828a, shininess: 58 }),
    nozzle: new THREE.MeshPhongMaterial({ color: 0x3b3732, specular: 0x908678, shininess: 52 }),
    intakeDark: new THREE.MeshBasicMaterial({ color: 0x101315 }),
    tire: new THREE.MeshLambertMaterial({ color: 0x181918 }),
    strut: new THREE.MeshPhongMaterial({ color: 0xc8ccd0, specular: 0x9098a0, shininess: 40 }),
    canopy: new THREE.MeshPhongMaterial({ color: 0x2b5e72, specular: 0xd0eeff, shininess: 110, transparent: true, opacity: 0.46, depthWrite: false }),
    canopyGold: new THREE.MeshPhongMaterial({ color: 0x997c38, specular: 0xffe49e, shininess: 115, transparent: true, opacity: 0.48, depthWrite: false }),
    cockpitInt: new THREE.MeshLambertMaterial({ color: 0x1f2326 }),
    helmet: new THREE.MeshPhongMaterial({ color: 0x424a3e, specular: 0x808878, shininess: 40 }),
    visor: new THREE.MeshBasicMaterial({ color: 0x111518 }),
    bomb: new THREE.MeshLambertMaterial({ color: 0x4a5539 }),
    bombTip: new THREE.MeshBasicMaterial({ color: 0xf0cc48 }),
    missile: new THREE.MeshLambertMaterial({ color: 0xdde1e5 }),
    tank: new THREE.MeshPhongMaterial({ color: 0x9ba2a8, specular: 0x50565c, shininess: 24 }),
    accentRed: new THREE.MeshBasicMaterial({ color: 0xd9382e }),
    flameInner: new THREE.MeshBasicMaterial({ color: 0xd4f4ff, transparent: true, opacity: 0.9, depthWrite: false }),
    flameOuter: new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.68, depthWrite: false }),
    navRed: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
    navGrn: new THREE.MeshBasicMaterial({ color: 0x35e060 }),
    beaconW: new THREE.MeshBasicMaterial({ color: 0xffffff })
  };
}

function makeGearLeg(x, z, topY, wheelR, shared, twin = false) {
  const g = new THREE.Group();
  g.position.set(x, topY, z);
  const strutLen = Math.max(0.4, topY - wheelR);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, strutLen, 7), shared.strut);
  s.position.y = -strutLen * 0.5;
  g.add(s);
  const offsets = twin ? [-0.15, 0.15] : [0];
  for (const ox of offsets) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.2, 12), shared.tire);
    w.rotation.z = Math.PI / 2;
    w.position.set(ox, -(topY - wheelR), 0);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.48, wheelR * 0.48, 0.22, 8), shared.strut);
    rim.rotation.z = Math.PI / 2;
    rim.position.copy(w.position);
    g.add(w, rim);
  }
  g.userData.dynamic = true;
  return g;
}

function makeAfterburner(x, y, z, r, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const outer = new THREE.Mesh(new THREE.ConeGeometry(r * 0.95, 4.0, 10, 1, true), shared.flameOuter);
  outer.rotation.x = Math.PI / 2; outer.position.z = 2.0;
  const inner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 2.3, 8, 1, true), shared.flameInner);
  inner.rotation.x = Math.PI / 2; inner.position.z = 1.15;
  g.add(outer, inner); g.visible = false; g.userData.dynamic = true;
  return g;
}

function makePilot(x, y, z, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.34), shared.metal);
  seat.position.set(0, -0.05, 0.16); seat.rotation.x = -0.22;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), shared.helmet);
  head.position.set(0, 0.22, -0.02);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.12), shared.visor);
  vis.position.set(0, 0.22, -0.14);
  g.add(seat, head, vis);
  g.userData.dynamic = true;
  return g;
}

function makeDropTank(x, y, z, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.36, 1.05), shared.metal); pylon.position.y = 0.22;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.4, 10), shared.tank); body.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 10), shared.tank); nose.rotation.x = -Math.PI / 2; nose.position.z = -1.6;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.8, 10), shared.tank); tail.rotation.x = Math.PI / 2; tail.position.z = 1.6;
  g.add(pylon, body, nose, tail);
  return g;
}

function makeBombPod(x, y, z, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.82), shared.metal); pylon.position.y = 0.20;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.55, 8), shared.bomb); body.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.40, 8), shared.bomb); nose.rotation.x = -Math.PI / 2; nose.position.z = -0.97;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.34), shared.bomb); tail.position.z = 0.65;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.08, 8), shared.bombTip); band.rotation.x = Math.PI / 2; band.position.z = -0.62;
  g.add(pylon, body, nose, tail, band);
  return g;
}

function makeMissilePod(x, y, z, shared, small = false) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const r = small ? 0.068 : 0.11, l = small ? 2.15 : 2.5;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), shared.missile); body.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(r, 0.36, 8), shared.radome); tip.rotation.x = -Math.PI / 2; tip.position.z = -l * 0.5 - 0.18;
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(r * 4.2, 0.03, 0.32), shared.metal); f1.position.z = l * 0.42;
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, r * 4.2, 0.32), shared.metal); f2.position.z = l * 0.42;
  const f3 = new THREE.Mesh(new THREE.BoxGeometry(r * 3.0, 0.025, 0.2), shared.accentRed); f3.position.z = -l * 0.32;
  g.add(body, tip, f1, f2, f3);
  return g;
}

function makeRocketPod(x, y, z, shared) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.34, 0.8), shared.metal); pylon.position.y = 0.2;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1.45, 10), shared.f18Dark); cyl.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.19, 10), shared.intakeDark); face.rotation.y = Math.PI; face.position.z = -0.73;
  g.add(pylon, cyl, face);
  return g;
}
export function buildJetMesh(type, shared) {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  const gaugeCv = document.createElement('canvas'); gaugeCv.width = 256; gaugeCv.height = 128;
  const gaugeCtx = gaugeCv.getContext('2d');
  const gaugeTex = new THREE.CanvasTexture(gaugeCv); gaugeTex.colorSpace = THREE.SRGBColorSpace;
  const gaugeMat = new THREE.MeshBasicMaterial({ map: gaugeTex });

  const gearGroup = new THREE.Group(); body.add(gearGroup);
  const afterburners = [];
  const ordMeshes = [];
  let wingFoldL = null, wingFoldR = null, hookGroup = null, airBrake = null;
  let aileronL = null, aileronR = null, elevatorL = null, elevatorR = null, rudderL = null, rudderR = null;
  const canopyPivot = new THREE.Group(); body.add(canopyPivot);
  let muzzlePos = [0, 1.3, -4.5];

  if (type === 'f16') {
    // Sleek tapered fuselage (cylinder +X/Z: radiusTop=rear, radiusBottom=front)
    add(new THREE.CylinderGeometry(0.72, 0.68, 7.6, 12), shared.f16Top, 0, 1.32, 0.4, Math.PI / 2);
    add(new THREE.ConeGeometry(0.68, 3.2, 12), shared.f16Top, 0, 1.32, -5.0, -Math.PI / 2);
    add(new THREE.ConeGeometry(0.35, 1.5, 12), shared.radome, 0, 1.32, -6.55, -Math.PI / 2);
    // Dorsal spine fairing running behind canopy to tail
    add(new THREE.BoxGeometry(0.56, 0.34, 5.2), shared.f16Top, 0, 1.88, 1.35);
    // Ventral chin air intake + dark opening
    add(new THREE.BoxGeometry(0.96, 0.56, 4.4), shared.f16Bot, 0, 0.78, -1.65);
    add(new THREE.BoxGeometry(0.84, 0.42, 0.14), shared.intakeDark, 0, 0.78, -3.86);
    // Rear nozzle + glowing afterburner
    add(new THREE.CylinderGeometry(0.56, 0.46, 1.4, 12), shared.nozzle, 0, 1.32, 4.82, Math.PI / 2);
    const ab = makeAfterburner(0, 1.32, 5.5, 0.50, shared); body.add(ab); afterburners.push(ab);

    // Cockpit tub, pilot, and gold-tinted bubble canopy
    add(new THREE.BoxGeometry(0.92, 0.38, 2.3), shared.cockpitInt, 0, 1.62, -2.5);
    body.add(makePilot(0, 1.78, -2.2, shared));
    const gM = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.32), gaugeMat);
    gM.position.set(0, 1.78, -3.32); gM.rotation.x = -0.18; gM.userData.dynamic = true; body.add(gM);
    canopyPivot.position.set(0, 1.80, -1.25);
    const cShell = add(new THREE.SphereGeometry(0.52, 12, 8), shared.canopyGold, 0, 0.12, -1.25, 0, 0, 0, canopyPivot);
    cShell.scale.set(0.90, 0.86, 2.95); cShell.userData.dynamic = true;
    const arch = add(new THREE.BoxGeometry(0.88, 0.08, 0.12), shared.metal, 0, 0.46, -1.5, 0, 0, 0, canopyPivot);
    arch.userData.dynamic = true;

    // Swept cropped-delta wings + tip missiles
    add(extrudeFlat([[0.55, -2.1], [4.75, 1.35], [4.75, 2.45], [0.55, 2.8]], 0.12), shared.f16Top, 0, 1.24, 0.2);
    add(extrudeFlat([[-0.55, -2.1], [-4.75, 1.35], [-4.75, 2.45], [-0.55, 2.8]], 0.12), shared.f16Top, 0, 1.24, 0.2);
    body.add(makeMissilePod(4.86, 1.24, 1.85, shared, true));
    body.add(makeMissilePod(-4.86, 1.24, 1.85, shared, true));
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navGrn, 4.86, 1.32, 1.05).userData.dynamic = true;
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navRed, -4.86, 1.32, 1.05).userData.dynamic = true;

    aileronL = add(new THREE.BoxGeometry(1.9, 0.08, 0.42), shared.f16Bot, -3.1, 1.24, 2.65); aileronL.userData.dynamic = true;
    aileronR = add(new THREE.BoxGeometry(1.9, 0.08, 0.42), shared.f16Bot, 3.1, 1.24, 2.65); aileronR.userData.dynamic = true;
    elevatorL = add(extrudeFlat([[-0.55, -0.55], [-2.75, 0.65], [-2.75, 1.35], [-0.55, 1.2]], 0.10), shared.f16Top, 0, 1.22, 4.15); elevatorL.userData.dynamic = true;
    elevatorR = add(extrudeFlat([[0.55, -0.55], [2.75, 0.65], [2.75, 1.35], [0.55, 1.2]], 0.10), shared.f16Top, 0, 1.22, 4.15); elevatorR.userData.dynamic = true;

    // Swept vertical tail fin (NOW CORRECTLY ON THE REAR!)
    add(extrudeFin([[1.6, 1.75], [4.55, 1.75], [5.15, 4.65], [3.85, 4.65]], 0.16), shared.f16Top, 0, 0, 0);
    add(new THREE.BoxGeometry(0.18, 0.24, 1.3), shared.accentRed, 0, 4.55, 4.5);
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.beaconW, 0, 4.72, 4.85).userData.dynamic = true;
    rudderL = add(new THREE.BoxGeometry(0.10, 2.2, 0.62), shared.f16Bot, 0, 3.15, 4.95); rudderL.userData.dynamic = true;
    // Ventral tail strakes
    for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.07, 0.45, 1.85), shared.f16Bot, sgn * 0.44, 0.85, 3.3, 0, 0, sgn * 0.35);
    airBrake = add(new THREE.BoxGeometry(0.55, 0.12, 1.15), shared.metal, 0, 1.92, 4.05); airBrake.userData.dynamic = true;

    const tank = makeDropTank(0, 0.44, 0.55, shared);
    const o1 = makeBombPod(-1.95, 0.90, 0.85, shared); const o2 = makeBombPod(1.95, 0.90, 0.85, shared);
    const o3 = makeMissilePod(-3.1, 0.95, 1.35, shared); const o4 = makeMissilePod(3.1, 0.95, 1.35, shared);
    body.add(tank, o1, o2, o3, o4); ordMeshes.push(o1, o2, o3, o4);

    gearGroup.add(makeGearLeg(0, -3.2, 0.80, 0.24, shared), makeGearLeg(-1.18, 1.15, 1.05, 0.30, shared), makeGearLeg(1.18, 1.15, 1.05, 0.30, shared));
    muzzlePos = [-0.62, 1.48, -3.6];
  } else if (type === 'f18') {
    add(new THREE.BoxGeometry(1.78, 1.05, 7.8), shared.f18Hull, 0, 1.36, 0.5);
    // Properly tapered nose section (rear 0.84, front 0.72)
    add(new THREE.CylinderGeometry(0.84, 0.72, 3.2, 12), shared.f18Hull, 0, 1.38, -3.6, Math.PI / 2);
    add(new THREE.ConeGeometry(0.72, 2.8, 12), shared.f18Hull, 0, 1.38, -6.2, -Math.PI / 2);
    add(new THREE.ConeGeometry(0.36, 1.3, 12), shared.radome, 0, 1.38, -7.65, -Math.PI / 2);
    // Iconic LERX leading-edge root extensions
    add(extrudeFlat([[0.65, -4.4], [1.76, -1.5], [1.76, 0.2], [0.65, 0.2]], 0.14), shared.f18Hull, 0, 1.48, 0);
    add(extrudeFlat([[-0.65, -4.4], [-1.76, -1.5], [-1.76, 0.2], [-0.65, 0.2]], 0.14), shared.f18Hull, 0, 1.48, 0);
    for (const sx of [-1, 1]) {
      add(new THREE.BoxGeometry(0.78, 0.72, 4.6), shared.f18Dark, sx * 1.18, 1.24, 0.3);
      add(new THREE.BoxGeometry(0.66, 0.58, 0.16), shared.intakeDark, sx * 1.18, 1.24, -2.02);
      add(new THREE.CylinderGeometry(0.46, 0.42, 1.45, 10), shared.nozzle, sx * 0.56, 1.34, 4.95, Math.PI / 2);
      const ab = makeAfterburner(sx * 0.56, 1.34, 5.65, 0.42, shared); body.add(ab); afterburners.push(ab);
    }

    add(new THREE.BoxGeometry(1.06, 0.46, 2.7), shared.cockpitInt, 0, 1.78, -2.65);
    body.add(makePilot(0, 1.92, -2.3, shared));
    const gM = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.36), gaugeMat);
    gM.position.set(0, 1.94, -3.55); gM.rotation.x = -0.18; gM.userData.dynamic = true; body.add(gM);
    canopyPivot.position.set(0, 1.92, -1.15);
    const cShell = add(new THREE.SphereGeometry(0.56, 12, 8), shared.canopy, 0, 0.16, -1.5, 0, 0, 0, canopyPivot);
    cShell.scale.set(0.96, 0.86, 3.25); cShell.userData.dynamic = true;
    add(new THREE.BoxGeometry(0.94, 0.08, 0.12), shared.metal, 0, 0.52, -1.75, 0, 0, 0, canopyPivot).userData.dynamic = true;

    add(extrudeFlat([[0.85, -0.8], [3.35, 0.15], [3.35, 2.0], [0.85, 2.65]], 0.16), shared.f18Hull, 0, 1.42, 0.15);
    add(extrudeFlat([[-0.85, -0.8], [-3.35, 0.15], [-3.35, 2.0], [-0.85, 2.65]], 0.16), shared.f18Hull, 0, 1.42, 0.15);

    wingFoldL = new THREE.Group(); wingFoldL.position.set(-3.35, 1.42, 0.8); body.add(wingFoldL);
    add(extrudeFlat([[0, -0.6], [-2.55, 0.65], [-2.55, 1.45], [0, 1.3]], 0.12), shared.f18Hull, 0, 0, 0, 0, 0, 0, wingFoldL);
    wingFoldL.add(makeMissilePod(-2.68, 0, 0.9, shared, true));
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navRed, -2.68, 0.1, 0.15, 0, 0, 0, wingFoldL).userData.dynamic = true;
    aileronL = add(new THREE.BoxGeometry(1.4, 0.08, 0.36), shared.f18Dark, -1.2, 0, 1.42, 0, 0, 0, wingFoldL); aileronL.userData.dynamic = true;

    wingFoldR = new THREE.Group(); wingFoldR.position.set(3.35, 1.42, 0.8); body.add(wingFoldR);
    add(extrudeFlat([[0, -0.6], [2.55, 0.65], [2.55, 1.45], [0, 1.3]], 0.12), shared.f18Hull, 0, 0, 0, 0, 0, 0, wingFoldR);
    wingFoldR.add(makeMissilePod(2.68, 0, 0.9, shared, true));
    add(new THREE.SphereGeometry(0.08, 6, 5), shared.navGrn, 2.68, 0.1, 0.15, 0, 0, 0, wingFoldR).userData.dynamic = true;
    aileronR = add(new THREE.BoxGeometry(1.4, 0.08, 0.36), shared.f18Dark, 1.2, 0, 1.42, 0, 0, 0, wingFoldR); aileronR.userData.dynamic = true;

    // Dual canted twin tails swept BACKWARD cleanly!
    for (const sgn of [-1, 1]) {
      const fGrp = new THREE.Group(); fGrp.position.set(sgn * 1.15, 1.78, 3.05); fGrp.rotation.z = sgn * -0.34; body.add(fGrp);
      add(extrudeFin([[-1.0, 0], [1.45, 0], [2.05, 2.65], [0.7, 2.65]], 0.14), shared.f18Hull, 0, 0, 0, 0, 0, 0, fGrp);
      add(new THREE.BoxGeometry(0.16, 0.22, 1.25), shared.f18Dark, 0, 2.58, 1.38, 0, 0, 0, fGrp);
      const rud = add(new THREE.BoxGeometry(0.10, 2.0, 0.52), shared.f18Dark, 0, 1.25, 1.78, 0, 0, 0, fGrp); rud.userData.dynamic = true;
      if (sgn < 0) rudderL = rud; else rudderR = rud;
    }
    elevatorL = add(extrudeFlat([[-0.85, -0.5], [-3.2, 0.55], [-3.2, 1.35], [-0.85, 1.2]], 0.11), shared.f18Hull, 0, 1.32, 4.35); elevatorL.userData.dynamic = true;
    elevatorR = add(extrudeFlat([[0.85, -0.5], [3.2, 0.55], [3.2, 1.35], [0.85, 1.2]], 0.11), shared.f18Hull, 0, 1.32, 4.35); elevatorR.userData.dynamic = true;
    airBrake = add(new THREE.BoxGeometry(0.95, 0.12, 1.45), shared.metal, 0, 1.98, 3.25); airBrake.userData.dynamic = true;

    hookGroup = new THREE.Group(); hookGroup.position.set(0, 0.88, 3.6); body.add(hookGroup);
    add(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 6), shared.metal, 0, 0, 1.1, Math.PI / 2, 0, 0, hookGroup);
    add(new THREE.BoxGeometry(0.24, 0.10, 0.24), shared.metal, 0, -0.05, 2.2, 0, 0, 0, hookGroup);

    const o1 = makeBombPod(-2.0, 1.04, 1.0, shared); const o2 = makeBombPod(2.0, 1.04, 1.0, shared);
    const o3 = makeMissilePod(-2.9, 1.06, 1.1, shared); const o4 = makeMissilePod(2.9, 1.06, 1.1, shared);
    const o5 = makeDropTank(0, 0.56, 0.5, shared);
    body.add(o1, o2, o3, o4, o5); ordMeshes.push(o1, o2, o3, o4);

    gearGroup.add(makeGearLeg(0, -3.5, 1.05, 0.24, shared, true), makeGearLeg(-1.45, 1.25, 1.15, 0.34, shared), makeGearLeg(1.45, 1.25, 1.15, 0.34, shared));
    muzzlePos = [0, 1.56, -7.2];
  } else {
    // A-10 Thunderbolt II "Warthog"
    add(new THREE.BoxGeometry(1.42, 1.24, 8.6), shared.a10Hull, 0, 1.48, 0.2);
    // Properly tapered nose cylinder + rounded blunt nose cap
    add(new THREE.CylinderGeometry(0.72, 0.62, 2.8, 12), shared.a10Hull, 0, 1.42, -4.6, Math.PI / 2);
    add(new THREE.SphereGeometry(0.62, 12, 8), shared.a10Dark, 0, 1.42, -6.0).scale.set(1.0, 0.92, 0.85);
    // Iconic protruding GAU-8 30mm rotary cannon barrel + muzzle cluster
    add(new THREE.CylinderGeometry(0.20, 0.24, 2.0, 10), shared.metal, -0.10, 1.10, -6.35, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 8), shared.intakeDark, -0.10, 1.10, -7.36, Math.PI / 2);

    add(new THREE.BoxGeometry(1.12, 0.52, 2.45), shared.cockpitInt, 0, 1.92, -2.5);
    body.add(makePilot(0, 2.08, -2.25, shared));
    const gM = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.38), gaugeMat);
    gM.position.set(0, 2.08, -3.35); gM.rotation.x = -0.18; gM.userData.dynamic = true; body.add(gM);
    canopyPivot.position.set(0, 2.10, -1.2);
    const cShell = add(new THREE.SphereGeometry(0.56, 12, 8), shared.canopy, 0, 0.14, -1.35, 0, 0, 0, canopyPivot);
    cShell.scale.set(0.95, 0.86, 2.95); cShell.userData.dynamic = true;
    add(new THREE.BoxGeometry(0.92, 0.08, 0.14), shared.metal, 0, 0.50, -1.65, 0, 0, 0, canopyPivot).userData.dynamic = true;

    // Massive straight high-aspect-ratio CAS wings
    add(new THREE.BoxGeometry(15.2, 0.24, 2.45), shared.a10Hull, 0, 1.28, -0.1);
    add(new THREE.BoxGeometry(1.1, 0.38, 2.65), shared.a10Dark, -7.6, 1.28, -0.1);
    add(new THREE.BoxGeometry(1.1, 0.38, 2.65), shared.a10Dark, 7.6, 1.28, -0.1);
    add(new THREE.SphereGeometry(0.10, 6, 5), shared.navRed, -8.2, 1.38, -0.5).userData.dynamic = true;
    add(new THREE.SphereGeometry(0.10, 6, 5), shared.navGrn, 8.2, 1.38, -0.5).userData.dynamic = true;
    aileronL = add(new THREE.BoxGeometry(3.2, 0.10, 0.55), shared.a10Dark, -5.6, 1.28, 1.25); aileronL.userData.dynamic = true;
    aileronR = add(new THREE.BoxGeometry(3.2, 0.10, 0.55), shared.a10Dark, 5.6, 1.28, 1.25); aileronR.userData.dynamic = true;

    // Twin high-mounted rear turbofan engine nacelles
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.65, 0.34, 1.15), shared.a10Dark, sgn * 1.15, 2.18, 2.15, 0, 0, sgn * 0.45);
      add(new THREE.CylinderGeometry(0.76, 0.72, 3.65, 12), shared.a10Hull, sgn * 1.62, 2.52, 2.35, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 12), shared.metal, sgn * 1.62, 2.52, 0.50, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 12), shared.intakeDark, sgn * 1.62, 2.52, 0.44, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.56, 0.48, 0.75, 10), shared.nozzle, sgn * 1.62, 2.52, 4.35, Math.PI / 2);
      const ab = makeAfterburner(sgn * 1.62, 2.52, 4.72, 0.42, shared); body.add(ab); afterburners.push(ab);
    }

    // Wide horizontal tailplane + twin outboard vertical fins (NOW ON THE REAR!)
    add(new THREE.BoxGeometry(6.5, 0.18, 1.65), shared.a10Hull, 0, 1.68, 4.65);
    elevatorL = add(new THREE.BoxGeometry(2.8, 0.10, 0.48), shared.a10Dark, -1.5, 1.68, 5.55); elevatorL.userData.dynamic = true;
    elevatorR = add(new THREE.BoxGeometry(2.8, 0.10, 0.48), shared.a10Dark, 1.5, 1.68, 5.55); elevatorR.userData.dynamic = true;
    for (const sgn of [-1, 1]) {
      add(extrudeFin([[3.6, 0.95], [5.55, 0.95], [5.55, 3.45], [4.35, 3.45]], 0.16), shared.a10Hull, sgn * 3.16, 0, 0);
      add(new THREE.BoxGeometry(0.18, 0.22, 1.15), shared.a10Dark, sgn * 3.16, 3.38, 4.95);
      const rud = add(new THREE.BoxGeometry(0.10, 2.1, 0.46), shared.a10Dark, sgn * 3.16, 2.2, 5.65); rud.userData.dynamic = true;
      if (sgn < 0) rudderL = rud; else rudderR = rud;
    }
    airBrake = add(new THREE.BoxGeometry(0.8, 0.12, 1.1), shared.metal, 0, 2.12, 3.85); airBrake.userData.dynamic = true;

    const o1 = makeBombPod(-2.8, 0.90, -0.05, shared); const o2 = makeBombPod(2.8, 0.90, -0.05, shared);
    const o3 = makeRocketPod(-4.4, 0.90, 0.05, shared); const o4 = makeRocketPod(4.4, 0.90, 0.05, shared);
    const o5 = makeMissilePod(-5.9, 0.95, 0.1, shared); const o6 = makeMissilePod(5.9, 0.95, 0.1, shared);
    body.add(o1, o2, o3, o4, o5, o6); ordMeshes.push(o1, o2, o3, o4, o5, o6);

    gearGroup.add(makeGearLeg(0.28, -3.55, 0.92, 0.28, shared), makeGearLeg(-2.55, 0.12, 1.15, 0.36, shared), makeGearLeg(2.55, 0.12, 1.15, 0.36, shared));
    muzzlePos = [-0.10, 1.10, -7.4];
  }

  mergeStaticGroup(body);

  return {
    root, body, gearGroup, canopyPivot, afterburners, ordMeshes,
    wingFoldL, wingFoldR, hookGroup, airBrake,
    aileronL, aileronR, elevatorL, elevatorR, rudderL, rudderR,
    gaugeCv, gaugeCtx, gaugeTex, muzzlePos
  };
}
