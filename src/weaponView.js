import * as THREE from 'three';

export const WEAPON_SPECS = {
  m4: {
    id: 'm4', name: 'M4A1 SOPMOD', short: 'M4A1', kind: 'bullet',
    magSize: 30, fireCd: 0.102, reloadTime: 1.65, auto: true,
    adsFov: 45, dmg: 100, splash: 0, speed: 340,
    recoil: 1.0, bloom: 0.024, adsBloom: 0.0018, hasScope: false
  },
  lmg: {
    id: 'lmg', name: 'M249 SAW (100)', short: 'M249', kind: 'bullet',
    magSize: 100, fireCd: 0.088, reloadTime: 2.55, auto: true,
    adsFov: 48, dmg: 105, splash: 0, speed: 345,
    recoil: 1.12, bloom: 0.030, adsBloom: 0.0038, hasScope: false
  },
  sniper: {
    id: 'sniper', name: 'M24 SNIPER', short: 'M24', kind: 'bullet',
    magSize: 10, fireCd: 0.88, reloadTime: 2.05, auto: false,
    adsFov: 20, dmg: 260, splash: 0, speed: 540,
    recoil: 2.05, bloom: 0.028, adsBloom: 0.0003, hasScope: true
  },
  rpg: {
    id: 'rpg', name: 'RPG-7 LAUNCHER', short: 'RPG7', kind: 'rocket',
    magSize: 1, fireCd: 0.55, reloadTime: 2.25, auto: false,
    adsFov: 50, dmg: 280, splash: 9.8, speed: 95,
    recoil: 2.15, bloom: 0.006, adsBloom: 0.0015, hasScope: false
  },
  fastar: {
    id: 'fastar', name: 'MK18 FAST AR', short: 'MK18', kind: 'bullet',
    magSize: 30, fireCd: 0.064, reloadTime: 1.25, auto: true,
    adsFov: 48, dmg: 88, splash: 0, speed: 325,
    recoil: 0.82, bloom: 0.022, adsBloom: 0.0022, hasScope: false
  }
};

function makeTex(w, h, fn, repeat = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Removed per-pixel bumpMap shaders for big Chromebook & mobile GPU win (same crisp painted textures!)
function makeGunMetalMat(base = '#212424', shin = 48) {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(155,162,158,0.12)' : 'rgba(8,10,10,0.24)';
      ctx.fillRect((i * 29) % 128, (i * 53) % 128, i % 7 === 0 ? 6 : 2, 1);
    }
    ctx.strokeStyle = 'rgba(160,165,158,0.14)'; ctx.lineWidth = 1.5; ctx.strokeRect(2, 2, 124, 124);
  });
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x6a706d, shininess: shin });
}

function makeMlokMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#1b1d1d'; ctx.fillRect(0, 0, 128, 128);
    for (let y = 10; y < 120; y += 22) {
      ctx.fillStyle = '#0c0e0e'; ctx.fillRect(14, y, 42, 10); ctx.fillRect(72, y, 42, 10);
      ctx.fillStyle = '#333736'; ctx.fillRect(14, y + 10, 42, 2); ctx.fillRect(72, y + 10, 42, 2);
    }
  }, true);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeRailToothMat() {
  const tex = makeTex(32, 128, ctx => {
    ctx.fillStyle = '#242725'; ctx.fillRect(0, 0, 32, 128);
    for (let y = 0; y < 128; y += 12) { ctx.fillStyle = '#0d0f0e'; ctx.fillRect(0, y, 32, 5); ctx.fillStyle = '#444946'; ctx.fillRect(0, y + 5, 32, 2); }
  }, true);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makePmagMat() {
  const tex = makeTex(64, 128, ctx => {
    ctx.fillStyle = '#756852'; ctx.fillRect(0, 0, 64, 128);
    for (let y = 10; y < 118; y += 16) {
      ctx.fillStyle = '#5c513e'; ctx.fillRect(4, y, 56, 6);
      ctx.fillStyle = '#8b7c63'; ctx.fillRect(4, y + 6, 56, 3);
    }
    ctx.fillStyle = '#473e30'; ctx.fillRect(0, 118, 64, 10);
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeTopDialMat() {
  const tex = makeTex(256, 64, ctx => {
    ctx.fillStyle = '#1b1d1e'; ctx.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 8) { ctx.fillStyle = '#0e1010'; ctx.fillRect(x, 4, 3, 56); ctx.fillStyle = '#383d3e'; ctx.fillRect(x + 3, 4, 2, 56); }
    ctx.fillStyle = '#d8dcd8'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const labels = ['1', '2', '3', '4', '5', '6', '·', '·'];
    for (let i = 0; i < labels.length; i++) ctx.fillText(labels[i], 16 + i * 32, 34);
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeSideTurretMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#1b1d1e'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#d2d6d2'; ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 34 : 42, r2 = 54;
      ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); ctx.lineTo(64 + Math.cos(a) * r2, 64 + Math.sin(a) * r2); ctx.stroke();
    }
    ctx.strokeStyle = '#404546'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(64, 64, 24, 0, Math.PI * 2); ctx.stroke();
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeSleeveMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#5c543e'; ctx.fillRect(0, 0, 128, 128);
    const cols = ['#3f3a2a', '#7c6d51', '#2e2c22', '#685e47'];
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.78;
      ctx.beginPath(); ctx.ellipse((i * 37) % 128, (i * 59) % 128, 16, 6, i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#000';
    for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 1);
    ctx.globalAlpha = 1;
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeWoodMat() {
  const tex = makeTex(64, 64, ctx => {
    ctx.fillStyle = '#6c4529'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#4c2f1b';
    for (let y = 0; y < 64; y += 6) ctx.fillRect(0, y, 64, 2);
  }, true);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function addFinger(parent, x, y, z, len1, len2, r, yaw, pitch1, pitch2, matMain, matPad) {
  const base = new THREE.Group();
  base.position.set(x, y, z);
  base.rotation.set(pitch1, yaw, 0, 'YXZ');
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, len1, 6), matMain);
  seg1.rotation.x = Math.PI / 2; seg1.position.z = -len1 * 0.5;
  const knuck = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 5, 4), matPad);
  knuck.position.z = -len1;
  const tipPivot = new THREE.Group();
  tipPivot.position.z = -len1; tipPivot.rotation.x = pitch2;
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.92, len2, 6), matMain);
  seg2.rotation.x = Math.PI / 2; seg2.position.z = -len2 * 0.5;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.78, 5, 4), matMain);
  tip.position.z = -len2;
  tipPivot.add(seg2, tip);
  base.add(seg1, knuck, tipPivot);
  parent.add(base);
}

// Collapses all static descendant meshes into 1 draw call per material (cuts ~76 calls -> ~14!)
function mergeGroupDeep(root) {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const byMat = new Map();
  const removeNodes = [];

  function collect(node) {
    for (let i = 0; i < node.children.length; i++) {
      const ch = node.children[i];
      if (ch.userData && ch.userData.skipMerge) continue;
      if (ch.isMesh && ch.material && !Array.isArray(ch.material) && ch.geometry) {
        let bucket = byMat.get(ch.material.uuid);
        if (!bucket) { bucket = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, bucket); }
        bucket.items.push(ch);
      } else {
        collect(ch);
        if (ch.children.length === 0 || !hasSkipChild(ch)) removeNodes.push(ch);
      }
    }
  }
  function hasSkipChild(node) {
    for (let i = 0; i < node.children.length; i++) {
      const c = node.children[i];
      if ((c.userData && c.userData.skipMerge) || hasSkipChild(c)) return true;
    }
    return false;
  }

  collect(root);

  const relMat = new THREE.Matrix4();
  for (const { mat, items } of byMat.values()) {
    const geos = [];
    let vTot = 0;
    for (let j = 0; j < items.length; j++) {
      const m = items[j];
      relMat.multiplyMatrices(rootInv, m.matrixWorld);
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(relMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const cnt = g.attributes.position.count;
      geos.push({ g, cnt });
      vTot += cnt;
      if (m.parent) m.parent.remove(m);
      m.geometry.dispose();
    }
    const pos = new Float32Array(vTot * 3);
    const norm = new Float32Array(vTot * 3);
    const uv = new Float32Array(vTot * 2);
    let vOff = 0;
    for (let j = 0; j < geos.length; j++) {
      const { g, cnt } = geos[j];
      pos.set(g.attributes.position.array, vOff * 3);
      norm.set(g.attributes.normal.array, vOff * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, vOff * 2);
      vOff += cnt;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    root.add(new THREE.Mesh(merged, mat));
  }

  for (let i = 0; i < removeNodes.length; i++) {
    const n = removeNodes[i];
    if (n.parent) n.parent.remove(n);
  }
}

export function createWeaponView() {
  const rifle = new THREE.Group();
  const rGun = makeGunMetalMat('#202323', 48);
  const rDark = makeGunMetalMat('#161818', 34);
  const rSteel = makeGunMetalMat('#545a5c', 64);
  const rMlok = makeMlokMat();
  const rRail = makeRailToothMat();
  const rPmag = makePmagMat();
  const rDial = makeTopDialMat();
  const rTurret = makeSideTurretMat();
  const rSleeve = makeSleeveMat();
  const rWood = makeWoodMat();
  const rPoly = new THREE.MeshLambertMaterial({ color: 0x222421 });
  const rOlive = new THREE.MeshLambertMaterial({ color: 0x454e38 });
  const rFde = new THREE.MeshLambertMaterial({ color: 0x7e7058 });
  const rFdeDark = new THREE.MeshLambertMaterial({ color: 0x615643 });
  const rBrass = new THREE.MeshBasicMaterial({ color: 0xb89c52 });
  const rGlove = new THREE.MeshLambertMaterial({ color: 0x2f2b24 });
  const rGlovePad = new THREE.MeshLambertMaterial({ color: 0x4a4337 });
  const rOpticGlass = new THREE.MeshPhongMaterial({ color: 0x264452, specular: 0xa2cce0, shininess: 95, transparent: true, opacity: 0.14, depthWrite: false });
  const rDotRed = new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.94, depthWrite: false });
  const rDotGrn = new THREE.MeshBasicMaterial({ color: 0x68ff72, transparent: true, opacity: 0.94, depthWrite: false });

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = rifle) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  function addHoloOptic(parent, yCenter = 0.068, zCenter = 0.005, tint = rDotRed) {
    add(new THREE.BoxGeometry(0.026, 0.008, 0.056), rDark, 0, yCenter - 0.028, zCenter, 0, 0, 0, parent);
    add(new THREE.BoxGeometry(0.028, 0.006, 0.048), rGun, 0, yCenter - 0.021, zCenter, 0, 0, 0, parent);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.004, 0.036, 0.044), rDark, sx * 0.017, yCenter, zCenter, 0, 0, 0, parent);
    add(new THREE.BoxGeometry(0.038, 0.004, 0.044), rDark, 0, yCenter + 0.019, zCenter, 0, 0, 0, parent);
    add(new THREE.PlaneGeometry(0.026, 0.026), rOpticGlass, 0, yCenter, zCenter - 0.014, 0, 0, 0, parent);
    add(new THREE.CircleGeometry(0.00065, 10), tint, 0, yCenter, zCenter, 0, 0, 0, parent);
  }

  function addMroOptic(parent, yCenter = 0.068, zCenter = 0.005) {
    add(new THREE.BoxGeometry(0.025, 0.009, 0.044), rDark, 0, yCenter - 0.030, zCenter, 0, 0, 0, parent);
    add(new THREE.BoxGeometry(0.023, 0.016, 0.010), rDark, 0, yCenter - 0.021, zCenter - 0.014, -0.45, 0, 0, parent);
    add(new THREE.BoxGeometry(0.023, 0.016, 0.010), rDark, 0, yCenter - 0.021, zCenter + 0.014, 0.45, 0, 0, parent);
    const prof = [
      new THREE.Vector2(0.0188, -0.025), new THREE.Vector2(0.0226, -0.025), new THREE.Vector2(0.0232, -0.014),
      new THREE.Vector2(0.0196, -0.003), new THREE.Vector2(0.0196, 0.021), new THREE.Vector2(0.0182, 0.025),
      new THREE.Vector2(0.0158, 0.025), new THREE.Vector2(0.0160, 0.004), new THREE.Vector2(0.0188, -0.025)
    ];
    const mroGeo = new THREE.LatheGeometry(prof, 18); mroGeo.rotateX(Math.PI / 2);
    add(mroGeo, rGun, 0, yCenter, zCenter, 0, 0, 0, parent);
    add(new THREE.TorusGeometry(0.0208, 0.0014, 6, 18), rDark, 0, yCenter, zCenter - 0.025, 0, 0, 0, parent);
    add(new THREE.CylinderGeometry(0.0102, 0.0112, 0.010, 12), rGun, 0, yCenter + 0.018, zCenter - 0.002, 0, 0, 0, parent);
    add(new THREE.CylinderGeometry(0.0108, 0.0108, 0.008, 12), rDial, 0, yCenter + 0.024, zCenter - 0.002, 0, 0, 0, parent);
    add(new THREE.CylinderGeometry(0.0076, 0.0084, 0.008, 12), rTurret, 0.019, yCenter, zCenter - 0.002, 0, 0, -Math.PI / 2, parent);
    add(new THREE.CircleGeometry(0.0180, 16), rOpticGlass, 0, yCenter, zCenter - 0.021, 0, 0, 0, parent);
    add(new THREE.CircleGeometry(0.00058, 10), rDotRed, 0, yCenter, zCenter + 0.003, 0, 0, 0, parent);
  }

  // --- MODEL 1: M4A1 SOPMOD ---
  const m4Grp = new THREE.Group();
  add(new THREE.BoxGeometry(0.038, 0.042, 0.215), rGun, 0, -0.008, 0.005, 0, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.0185, 0.019, 0.215, 10), rGun, 0, 0.013, 0.005, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.040, 0.034, 0.068), rGun, 0, -0.030, -0.055, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.008, 0.018, 0.062), rBrass, 0.020, 0.010, -0.01, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.015, 0.020, 0.022), rGun, 0.022, 0.011, 0.052, 0, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.006, 0.007, 0.034, 6), rGun, 0.022, 0.011, 0.088, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.026, 0.010, 0.024), rDark, 0, 0.024, 0.112, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.007, 0.005, 0.034), rDark, 0, -0.042, 0.036, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.004, 0.018, 0.005), rDark, 0, -0.030, 0.036, 0.34, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.026, 0.076, 0.036), rPoly, 0, -0.060, 0.068, -0.34, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.023, 0.022, 0.022, 10), rDark, 0, 0.011, -0.112, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.020, 0.021, 0.285, 8), rMlok, 0, 0.011, -0.268, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.018, 0.007, 0.285), rRail, 0, 0.031, -0.268, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.016, 0.006, 0.11), rRail, 0, -0.011, -0.265, 0, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.0135, 0.0125, 0.082, 8), rPoly, 0, -0.052, -0.265, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.032, 0.017, 0.058), rFde, 0.004, 0.041, -0.355, 0, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.008, 0.009, 0.045, 8), rGun, 0, 0.011, -0.432, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.145, 12), rFde, 0, 0.011, -0.525, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.CylinderGeometry(0.0155, 0.0155, 0.21, 8), rDark, 0, 0.010, 0.195, Math.PI / 2, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.038, 0.056, 0.155), rPoly, 0, 0.002, 0.245, 0, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.032, 0.068, 0.115), rPoly, 0, -0.024, 0.268, 0.18, 0, 0, m4Grp);
  add(new THREE.BoxGeometry(0.020, 0.007, 0.205), rRail, 0, 0.032, 0.005, 0, 0, 0, m4Grp);
  addMroOptic(m4Grp, 0.068, 0.005);
  const m4Mag = new THREE.Group(); m4Mag.userData.skipMerge = true; m4Mag.position.set(0, -0.032, -0.055); m4Grp.add(m4Mag);
  add(new THREE.BoxGeometry(0.025, 0.145, 0.054), rPmag, 0, -0.070, 0.005, 0.19, 0, 0, m4Mag);

  // --- MODEL 2: M249 SAW ---
  const lmgGrp = new THREE.Group();
  add(new THREE.BoxGeometry(0.058, 0.056, 0.25), rGun, 0, -0.006, 0.00, 0, 0, 0, lmgGrp);
  add(new THREE.BoxGeometry(0.056, 0.024, 0.22), rDark, 0, 0.026, -0.01, 0, 0, 0, lmgGrp);
  add(new THREE.BoxGeometry(0.022, 0.008, 0.20), rRail, 0, 0.041, -0.01, 0, 0, 0, lmgGrp);
  add(new THREE.BoxGeometry(0.026, 0.076, 0.036), rPoly, 0, -0.060, 0.068, -0.34, 0, 0, lmgGrp);
  add(new THREE.BoxGeometry(0.054, 0.044, 0.28), rMlok, 0, -0.006, -0.255, 0, 0, 0, lmgGrp);
  add(new THREE.CylinderGeometry(0.020, 0.020, 0.24, 10), rDark, 0, 0.022, -0.235, Math.PI / 2, 0, 0, lmgGrp);
  add(new THREE.CylinderGeometry(0.010, 0.011, 0.34, 8), rSteel, 0, 0.012, -0.45, Math.PI / 2, 0, 0, lmgGrp);
  add(new THREE.CylinderGeometry(0.013, 0.013, 0.16, 8), rDark, 0, -0.006, -0.38, Math.PI / 2, 0, 0, lmgGrp);
  add(new THREE.CylinderGeometry(0.014, 0.011, 0.045, 8), rDark, 0, 0.012, -0.62, Math.PI / 2, 0, 0, lmgGrp);
  add(new THREE.CylinderGeometry(0.014, 0.013, 0.08, 8), rPoly, 0, -0.054, -0.265, 0, 0, 0, lmgGrp);
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.007, 0.007, 0.20, 6), rGun, sx * 0.028, -0.022, -0.34, Math.PI / 2, sx * 0.06, 0, lmgGrp);
  add(new THREE.BoxGeometry(0.036, 0.058, 0.22), rPoly, 0, -0.006, 0.235, 0, 0, 0, lmgGrp);
  add(new THREE.BoxGeometry(0.038, 0.105, 0.020), rDark, 0, -0.024, 0.34, 0, 0, 0, lmgGrp);
  const lmgMag = new THREE.Group(); lmgMag.userData.skipMerge = true; lmgMag.position.set(0, -0.042, -0.065); lmgGrp.add(lmgMag);
  add(new THREE.BoxGeometry(0.082, 0.125, 0.105), rOlive, 0.010, -0.065, 0, 0, 0, 0, lmgMag);
  add(new THREE.BoxGeometry(0.086, 0.016, 0.109), rDark, 0.010, -0.005, 0, 0, 0, 0, lmgMag);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.0038, 0.0042, 0.036, 5), rBrass, -0.022 + i * 0.005, 0.014 + i * 0.006, -0.015 + (i % 2) * 0.004, Math.PI / 2, 0, 0, lmgMag);
  addHoloOptic(lmgGrp, 0.068, 0.005, rDotRed);

  // --- MODEL 3: M24 SNIPER ---
  const sniperGrp = new THREE.Group();
  add(new THREE.BoxGeometry(0.040, 0.046, 0.24), rFdeDark, 0, -0.010, 0.01, 0, 0, 0, sniperGrp);
  add(new THREE.CylinderGeometry(0.017, 0.017, 0.22, 10), rGun, 0, 0.014, 0.005, Math.PI / 2, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.016, 0.016, 0.042), rSteel, 0.022, 0.015, 0.03, 0, 0, 0, sniperGrp);
  add(new THREE.SphereGeometry(0.009, 6, 5), rDark, 0.035, 0.006, 0.03, 0, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.026, 0.076, 0.036), rPoly, 0, -0.060, 0.068, -0.34, 0, 0, sniperGrp);
  add(new THREE.CylinderGeometry(0.021, 0.022, 0.34, 8), rFde, 0, 0.008, -0.28, Math.PI / 2, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.018, 0.006, 0.34), rRail, 0, 0.029, -0.28, 0, 0, 0, sniperGrp);
  add(new THREE.CylinderGeometry(0.010, 0.012, 0.36, 8), rSteel, 0, 0.012, -0.60, Math.PI / 2, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.032, 0.024, 0.048), rDark, 0, 0.012, -0.78, 0, 0, 0, sniperGrp);
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 6), rDark, sx * 0.026, -0.020, -0.36, Math.PI / 2, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.036, 0.064, 0.21), rFde, 0, -0.008, 0.23, 0, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.032, 0.022, 0.12), rPoly, 0, 0.028, 0.21, 0, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.024, 0.024, 0.018), rDark, 0, 0.044, -0.05, 0, 0, 0, sniperGrp);
  add(new THREE.BoxGeometry(0.024, 0.024, 0.018), rDark, 0, 0.044, 0.05, 0, 0, 0, sniperGrp);
  const snpProf = [
    new THREE.Vector2(0.021, -0.095), new THREE.Vector2(0.026, -0.095), new THREE.Vector2(0.026, -0.045),
    new THREE.Vector2(0.017, -0.020), new THREE.Vector2(0.017, 0.060), new THREE.Vector2(0.022, 0.075),
    new THREE.Vector2(0.022, 0.105), new THREE.Vector2(0.018, 0.105), new THREE.Vector2(0.015, 0.040),
    new THREE.Vector2(0.021, -0.095)
  ];
  const snpGeo = new THREE.LatheGeometry(snpProf, 18); snpGeo.rotateX(Math.PI / 2);
  add(snpGeo, rGun, 0, 0.068, -0.01, 0, 0, 0, sniperGrp);
  add(new THREE.CylinderGeometry(0.010, 0.011, 0.016, 12), rDial, 0, 0.088, 0.0, 0, 0, 0, sniperGrp);
  add(new THREE.CylinderGeometry(0.008, 0.009, 0.012, 12), rTurret, 0.020, 0.068, 0.0, 0, 0, -Math.PI / 2, sniperGrp);
  add(new THREE.CircleGeometry(0.020, 16), rOpticGlass, 0, 0.068, -0.09, 0, 0, 0, sniperGrp);
  const sniperMag = new THREE.Group(); sniperMag.userData.skipMerge = true; sniperMag.position.set(0, -0.032, -0.055); sniperGrp.add(sniperMag);
  add(new THREE.BoxGeometry(0.024, 0.095, 0.066), rPmag, 0, -0.045, 0.005, 0.08, 0, 0, sniperMag);

  // --- MODEL 4: RPG-7 ---
  const rpgGrp = new THREE.Group();
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 10), rOlive, 0, 0.025, -0.08, Math.PI / 2, 0, 0, rpgGrp);
  add(new THREE.CylinderGeometry(0.035, 0.032, 0.24, 10), rWood, 0, 0.025, 0.02, Math.PI / 2, 0, 0, rpgGrp);
  add(new THREE.CylinderGeometry(0.046, 0.026, 0.16, 10), rDark, 0, 0.025, 0.34, Math.PI / 2, 0, 0, rpgGrp);
  add(new THREE.BoxGeometry(0.024, 0.072, 0.034), rWood, 0, -0.045, 0.068, -0.25, 0, 0, rpgGrp);
  add(new THREE.BoxGeometry(0.024, 0.072, 0.034), rWood, 0, -0.045, -0.265, -0.10, 0, 0, rpgGrp);
  add(new THREE.BoxGeometry(0.008, 0.032, 0.014), rDark, 0, 0.058, 0.02, 0, 0, 0, rpgGrp);
  add(new THREE.BoxGeometry(0.004, 0.028, 0.006), rDark, 0, 0.058, -0.34, 0, 0, 0, rpgGrp);
  add(new THREE.CircleGeometry(0.0012, 8), rDotRed, 0, 0.068, -0.34, 0, 0, 0, rpgGrp);
  const rpgMag = new THREE.Group(); rpgMag.userData.skipMerge = true; rpgMag.position.set(0, 0.025, -0.44); rpgGrp.add(rpgMag);
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), rDark, 0, 0, 0.02, Math.PI / 2, 0, 0, rpgMag);
  add(new THREE.CylinderGeometry(0.052, 0.024, 0.12, 10), rOlive, 0, 0, -0.08, Math.PI / 2, 0, 0, rpgMag);
  add(new THREE.CylinderGeometry(0.014, 0.052, 0.14, 10), rOlive, 0, 0, -0.21, Math.PI / 2, 0, 0, rpgMag);
  add(new THREE.CylinderGeometry(0.012, 0.014, 0.03, 8), rSteel, 0, 0, -0.29, Math.PI / 2, 0, 0, rpgMag);

  // --- MODEL 5: MK18 FAST AR ---
  const fastGrp = new THREE.Group();
  add(new THREE.BoxGeometry(0.038, 0.042, 0.20), rDark, 0, -0.008, 0.005, 0, 0, 0, fastGrp);
  add(new THREE.CylinderGeometry(0.0185, 0.019, 0.20, 10), rGun, 0, 0.013, 0.005, Math.PI / 2, 0, 0, fastGrp);
  add(new THREE.BoxGeometry(0.040, 0.034, 0.068), rGun, 0, -0.030, -0.055, 0, 0, 0, fastGrp);
  add(new THREE.BoxGeometry(0.026, 0.076, 0.036), rPoly, 0, -0.060, 0.068, -0.34, 0, 0, fastGrp);
  add(new THREE.CylinderGeometry(0.020, 0.021, 0.21, 8), rMlok, 0, 0.011, -0.215, Math.PI / 2, 0, 0, fastGrp);
  add(new THREE.BoxGeometry(0.018, 0.007, 0.21), rRail, 0, 0.031, -0.215, 0, 0, 0, fastGrp);
  add(new THREE.CylinderGeometry(0.0135, 0.0125, 0.072, 8), rFdeDark, 0, -0.048, -0.265, 0, 0, 0, fastGrp);
  add(new THREE.CylinderGeometry(0.009, 0.010, 0.09, 8), rSteel, 0, 0.011, -0.36, Math.PI / 2, 0, 0, fastGrp);
  add(new THREE.CylinderGeometry(0.014, 0.012, 0.045, 8), rDark, 0, 0.011, -0.415, Math.PI / 2, 0, 0, fastGrp);
  add(new THREE.BoxGeometry(0.030, 0.015, 0.046), rDark, 0.022, 0.014, -0.24, 0, 0, 0, fastGrp);
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), rDark, 0, 0.010, 0.17, Math.PI / 2, 0, 0, fastGrp);
  add(new THREE.BoxGeometry(0.034, 0.060, 0.09), rPoly, 0, -0.006, 0.22, 0, 0, 0, fastGrp);
  addHoloOptic(fastGrp, 0.068, 0.005, rDotGrn);
  const fastMag = new THREE.Group(); fastMag.userData.skipMerge = true; fastMag.position.set(0, -0.032, -0.055); fastGrp.add(fastMag);
  add(new THREE.BoxGeometry(0.024, 0.165, 0.046), rDark, 0, -0.080, 0.005, 0.22, 0, 0, fastMag);

  // Merge every gun & mag down to minimal draw calls!
  mergeGroupDeep(m4Grp);
  mergeGroupDeep(lmgGrp); mergeGroupDeep(lmgMag);
  mergeGroupDeep(sniperGrp);
  mergeGroupDeep(rpgGrp); mergeGroupDeep(rpgMag);
  mergeGroupDeep(fastGrp);

  const MODELS = { m4: m4Grp, lmg: lmgGrp, sniper: sniperGrp, rpg: rpgGrp, fastar: fastGrp };
  const MAGS = { m4: m4Mag, lmg: lmgMag, sniper: sniperMag, rpg: rpgMag, fastar: fastMag };
  for (const id of Object.keys(MODELS)) {
    MODELS[id].visible = (id === 'm4');
    rifle.add(MODELS[id]);
  }

  let curId = 'm4';
  let magGroup = m4Mag;

  // --- Articulated Right Firing Hand (merged down from ~24 draw calls -> 3!) ---
  const rightHand = new THREE.Group();
  rifle.add(rightHand);
  add(new THREE.CylinderGeometry(0.033, 0.048, 0.28, 7), rSleeve, 0.105, -0.165, 0.205, 1.08, -0.35, 0.30, rightHand);
  add(new THREE.CylinderGeometry(0.034, 0.036, 0.024, 7), rGlovePad, 0.034, -0.095, 0.116, 1.08, -0.35, 0.30, rightHand);
  add(new THREE.BoxGeometry(0.036, 0.046, 0.052), rGlove, 0.014, -0.062, 0.072, -0.32, 0, 0, rightHand);
  add(new THREE.BoxGeometry(0.018, 0.038, 0.026), rGlovePad, 0.026, -0.058, 0.062, -0.32, 0, 0, rightHand);
  addFinger(rightHand, -0.012, -0.042, 0.066, 0.024, 0.020, 0.0068, 0.18, 0.25, 0.25, rGlove, rGlovePad);
  addFinger(rightHand, 0.016, -0.040, 0.054, 0.024, 0.020, 0.0056, 0.34, 0.14, 0.72, rGlove, rGlovePad);
  addFinger(rightHand, 0.016, -0.055, 0.056, 0.022, 0.020, 0.0058, 1.15, -0.15, 0.95, rGlove, rGlovePad);
  addFinger(rightHand, 0.016, -0.070, 0.060, 0.021, 0.018, 0.0055, 1.18, -0.15, 0.95, rGlove, rGlovePad);
  addFinger(rightHand, 0.015, -0.084, 0.064, 0.019, 0.016, 0.0050, 1.20, -0.15, 0.95, rGlove, rGlovePad);
  mergeGroupDeep(rightHand);

  // --- Articulated Left Support Hand (merged down from ~24 draw calls -> 3!) ---
  const leftArm = new THREE.Group();
  rifle.add(leftArm);
  add(new THREE.CylinderGeometry(0.034, 0.050, 0.34, 7), rSleeve, -0.118, -0.135, -0.105, 1.02, 0.56, -0.45, leftArm);
  add(new THREE.CylinderGeometry(0.035, 0.037, 0.024, 7), rGlovePad, -0.042, -0.074, -0.215, 1.02, 0.56, -0.45, leftArm);
  add(new THREE.BoxGeometry(0.030, 0.046, 0.044), rGlove, -0.018, -0.056, -0.264, 0.06, 0.14, 0.18, leftArm);
  add(new THREE.BoxGeometry(0.012, 0.036, 0.034), rGlovePad, -0.030, -0.054, -0.264, 0.06, 0.14, 0.18, leftArm);
  addFinger(leftArm, -0.024, -0.030, -0.260, 0.026, 0.022, 0.0072, 0.18, 0.42, 0.25, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.038, -0.278, 0.024, 0.022, 0.0062, -1.28, 0.05, 0.95, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.051, -0.278, 0.025, 0.022, 0.0062, -1.30, 0.05, 0.98, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.064, -0.277, 0.023, 0.020, 0.0058, -1.32, 0.05, 0.98, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.076, -0.275, 0.020, 0.018, 0.0053, -1.34, 0.05, 0.95, rGlove, rGlovePad);
  mergeGroupDeep(leftArm);

  const flashMesh = add(new THREE.OctahedronGeometry(0.062, 0), new THREE.MeshBasicMaterial({ color: 0xffd584, transparent: true, opacity: 0.78 }), 0, 0.011, -0.62);
  flashMesh.visible = false;

  function setWeapon(id) {
    if (!MODELS[id]) return;
    curId = id;
    for (const k of Object.keys(MODELS)) MODELS[k].visible = (k === id);
    magGroup = MAGS[id];
    flashMesh.position.set(0, id === 'rpg' ? 0.025 : 0.011, id === 'sniper' ? -0.82 : (id === 'fastar' ? -0.45 : -0.64));
  }

  function getSpec() { return WEAPON_SPECS[curId] || WEAPON_SPECS.m4; }

  function update(dt, simTime, player, moving, recoilKick) {
    const spec = getSpec();
    const exh = (100 - player.stamina) / 100 + player.suppression * 0.8;
    const swayMul = (player.stance === 2 ? 0.22 : (player.stance === 1 ? 0.50 : 1.0)) * (1 + exh * 1.4);

    if (curId === 'rpg') {
      rpgMag.visible = player.ammo > 0 || (player.reloadTimer > 0 && player.reloadTimer < spec.reloadTime * 0.55);
    }

    let rX = recoilKick * 0.14 - (player.sprint ? 0.22 : 0);
    let rY = (player.sprint ? 0.28 : 0) + (Math.random() - 0.5) * recoilKick * 0.03;
    let rZ = 0;

    if (player.reloadTimer > 0) {
      const p = Math.max(0, Math.min(1, 1 - player.reloadTimer / spec.reloadTime));
      if (p < 0.24) {
        const k = p / 0.24;
        rX += k * 0.26; rZ += k * 0.42;
        leftArm.position.set(k * 0.012, -k * 0.055, k * 0.20);
        leftArm.rotation.set(k * 0.18, -k * 0.22, 0);
        magGroup.position.y = (curId === 'rpg' ? 0.025 : -0.032) - Math.max(0, k - 0.35) * 0.18;
      } else if (p < 0.56) {
        const k = (p - 0.24) / 0.32;
        rX += 0.26; rZ += 0.42;
        const dip = Math.sin(k * Math.PI);
        leftArm.position.set(0.012, -0.055 - dip * 0.16, 0.20);
        leftArm.rotation.set(0.18 + dip * 0.25, -0.22, 0);
        magGroup.position.y = (curId === 'rpg' ? 0.025 : -0.032) - dip * 0.22;
        if (k > 0.82) rX -= (k - 0.82) * 0.18;
      } else if (p < 0.80) {
        const k = (p - 0.56) / 0.24;
        const slap = Math.sin(k * Math.PI);
        rX += 0.26 - slap * 0.10; rZ += 0.42 * (1 - k * 0.45);
        leftArm.position.set(-slap * 0.015, -0.055 + slap * 0.115, 0.20 + slap * 0.05);
        leftArm.rotation.set(0.18 - slap * 0.22, -0.22 * (1 - k), 0);
        magGroup.position.y = (curId === 'rpg' ? 0.025 : -0.032);
      } else {
        const k = (p - 0.80) / 0.20;
        rX += 0.26 * (1 - k); rZ += 0.23 * (1 - k);
        leftArm.position.set(0.012 * (1 - k), -0.055 * (1 - k), 0.20 * (1 - k));
        leftArm.rotation.set(0.18 * (1 - k), 0, 0);
        magGroup.position.y = (curId === 'rpg' ? 0.025 : -0.032);
      }
    } else {
      leftArm.position.set(0, 0, 0);
      leftArm.rotation.set(0, 0, 0);
      magGroup.position.y = (curId === 'rpg' ? 0.025 : -0.032);
    }

    rifle.position.set(
      THREE.MathUtils.lerp(0.19, 0.0, player.adsAmt) + Math.sin(simTime * 1.35) * 0.0022 * swayMul * (player.ads ? 0.45 : 1),
      THREE.MathUtils.lerp(-0.185, -0.068, player.adsAmt) + Math.cos(simTime * 2.1) * 0.0028 * swayMul * (player.ads ? 0.45 : 1) - (player.sprint ? 0.045 : 0) + recoilKick * 0.012,
      THREE.MathUtils.lerp(-0.34, -0.235, player.adsAmt) + recoilKick * 0.055
    );
    rifle.rotation.set(rX, rY, rZ);
    void moving;
  }

  return { rifle, magGroup, flashMesh, update, setWeapon, getSpec, MODELS };
}
