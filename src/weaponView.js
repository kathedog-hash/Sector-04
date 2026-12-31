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

function makeGunMetalMat(base = '#232626', shin = 54, specHex = 0x7b827e) {
  const tex = makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    // Fine horizontal brushed anodized grain
    for (let i = 0; i < 1600; i++) {
      const x = (i * 47) % s, y = (i * 89) % s;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(182,190,184,0.10)' : 'rgba(6,8,8,0.22)';
      ctx.fillRect(x, y, i % 5 === 0 ? 12 : 4, 1);
    }
    // Subtle desert dust wear flecks
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = 'rgba(156,138,104,0.08)';
      ctx.fillRect((i * 71) % s, (i * 113) % s, 2 + (i % 4), 2);
    }
    // Crisp metallic edge-wear border for close-up readability
    ctx.strokeStyle = 'rgba(195,202,196,0.22)'; ctx.lineWidth = 2.5; ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.strokeStyle = 'rgba(8,10,10,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(5, 5, s - 10, s - 10);
  });
  return new THREE.MeshPhongMaterial({ map: tex, specular: specHex, shininess: shin });
}

function makeMlokMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#1b1d1d'; ctx.fillRect(0, 0, 128, 128);
    for (let y = 10; y < 120; y += 22) {
      ctx.fillStyle = '#090b0b'; ctx.fillRect(14, y, 42, 10); ctx.fillRect(72, y, 42, 10);
      ctx.fillStyle = '#3c4140'; ctx.fillRect(14, y + 10, 42, 2); ctx.fillRect(72, y + 10, 42, 2);
      ctx.fillStyle = 'rgba(180,185,180,0.14)'; ctx.fillRect(14, y - 1, 42, 1); ctx.fillRect(72, y - 1, 42, 1);
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(155,136,102,0.07)';
      ctx.fillRect((i * 37) % 128, (i * 61) % 128, 3, 2);
    }
  }, true);
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x454a48, shininess: 32 });
}

function makeRailToothMat() {
  const tex = makeTex(32, 128, ctx => {
    ctx.fillStyle = '#262927'; ctx.fillRect(0, 0, 32, 128);
    for (let y = 0; y < 128; y += 12) {
      ctx.fillStyle = '#0b0d0c'; ctx.fillRect(0, y, 32, 5);
      ctx.fillStyle = '#535956'; ctx.fillRect(0, y + 5, 32, 2);
      ctx.fillStyle = 'rgba(205,212,208,0.16)'; ctx.fillRect(0, y + 5, 32, 1);
    }
  }, true);
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x5c6260, shininess: 42 });
}

function makePmagMat() {
  const tex = makeTex(64, 128, ctx => {
    ctx.fillStyle = '#7b6c54'; ctx.fillRect(0, 0, 64, 128);
    for (let y = 10; y < 118; y += 16) {
      ctx.fillStyle = '#564b39'; ctx.fillRect(4, y, 56, 6);
      ctx.fillStyle = '#97866b'; ctx.fillRect(4, y + 6, 56, 3);
    }
    ctx.fillStyle = '#3f372a'; ctx.fillRect(0, 118, 64, 10);
    // Subtle stipple grip dots
    ctx.fillStyle = 'rgba(30,24,18,0.16)';
    for (let i = 0; i < 120; i++) ctx.fillRect((i * 19) % 64, (i * 31) % 116, 1, 1);
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeTopDialMat() {
  const tex = makeTex(256, 64, ctx => {
    ctx.fillStyle = '#191b1c'; ctx.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = '#0c0e0e'; ctx.fillRect(x, 4, 3, 56);
      ctx.fillStyle = '#404647'; ctx.fillRect(x + 3, 4, 2, 56);
    }
    ctx.fillStyle = '#e5e9e4'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const labels = ['1', '2', '3', '4', '5', '6', '·', '·'];
    for (let i = 0; i < labels.length; i++) ctx.fillText(labels[i], 16 + i * 32, 34);
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeSideTurretMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#191b1c'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#dde1dc'; ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 34 : 42, r2 = 54;
      ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); ctx.lineTo(64 + Math.cos(a) * r2, 64 + Math.sin(a) * r2); ctx.stroke();
    }
    ctx.strokeStyle = '#4d5354'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(64, 64, 24, 0, Math.PI * 2); ctx.stroke();
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeSleeveMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#625840'; ctx.fillRect(0, 0, 128, 128);
    const cols = ['#3e3929', '#857456', '#2e2c21', '#70654a', '#4f4b34'];
    for (let i = 0; i < 58; i++) {
      ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.80;
      ctx.beginPath(); ctx.ellipse((i * 37) % 128, (i * 59) % 128, 16, 6, i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // Crisp ripstop fabric crosshatch
    ctx.globalAlpha = 0.14; ctx.fillStyle = '#000';
    for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 1);
    for (let x = 0; x < 128; x += 6) ctx.fillRect(x, 0, 1, 128);
    ctx.globalAlpha = 1;
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeWoodMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#73492b'; ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 5) {
      ctx.fillStyle = y % 10 === 0 ? 'rgba(62,36,18,0.48)' : 'rgba(155,104,60,0.22)';
      ctx.fillRect(0, y, 128, 2);
    }
    ctx.fillStyle = 'rgba(42,24,12,0.25)';
    for (let i = 0; i < 65; i++) ctx.fillRect((i * 29) % 128, (i * 47) % 128, 18, 1);
  }, true);
  return new THREE.MeshLambertMaterial({ map: tex });
}

function makeOpticGlassMat() {
  const tex = makeTex(64, 64, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0.0, 'rgba(92,196,225,0.42)');
    g.addColorStop(0.42, 'rgba(32,76,94,0.16)');
    g.addColorStop(0.68, 'rgba(165,120,64,0.18)');
    g.addColorStop(1.0, 'rgba(92,196,225,0.34)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    // Subtle corner sheen streak
    ctx.strokeStyle = 'rgba(215,244,255,0.38)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(8, 22); ctx.lineTo(24, 6); ctx.stroke();
  });
  return new THREE.MeshPhongMaterial({
    map: tex, color: 0xffffff, specular: 0xc2e6f5, shininess: 115,
    transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide
  });
}

function makeFlashTex() {
  return makeTex(128, 128, (ctx, s) => {
    const c = s * 0.5;
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(c, c, 2, c, c, c * 0.92);
    g.addColorStop(0.0, 'rgba(255,252,235,1.0)');
    g.addColorStop(0.18, 'rgba(255,222,130,0.95)');
    g.addColorStop(0.46, 'rgba(255,138,38,0.46)');
    g.addColorStop(1.0, 'rgba(255,84,12,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.save(); ctx.translate(c, c);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const len = i % 2 === 0 ? c * 0.94 : c * 0.58;
      const w = i % 2 === 0 ? 11 : 6;
      ctx.save(); ctx.rotate(ang);
      const sg = ctx.createLinearGradient(0, 0, len, 0);
      sg.addColorStop(0.0, 'rgba(255,252,226,0.96)');
      sg.addColorStop(0.55, 'rgba(255,174,64,0.65)');
      sg.addColorStop(1.0, 'rgba(255,105,18,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(0, -w * 0.5); ctx.lineTo(len, 0); ctx.lineTo(0, w * 0.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });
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

function hasSkipChild(node) {
  for (let i = 0; i < node.children.length; i++) {
    const c = node.children[i];
    if ((c.userData && c.userData.skipMerge) || hasSkipChild(c)) return true;
  }
  return false;
}

function mergeGroupDeep(root) {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const byMat = new Map();
  const removeEmpty = [];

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
        if (!hasSkipChild(ch)) removeEmpty.push(ch);
      }
    }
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

  for (let i = 0; i < removeEmpty.length; i++) {
    const n = removeEmpty[i];
    if (n.parent) n.parent.remove(n);
  }
}

export function createWeaponView() {
  const rifle = new THREE.Group();
  const rGun = makeGunMetalMat('#222626', 56, 0x7c8480);
  const rDark = makeGunMetalMat('#161818', 38, 0x5c6260);
  const rSteel = makeGunMetalMat('#585f62', 74, 0xaab4b8);
  const rMlok = makeMlokMat();
  const rRail = makeRailToothMat();
  const rPmag = makePmagMat();
  const rDial = makeTopDialMat();
  const rTurret = makeSideTurretMat();
  const rSleeve = makeSleeveMat();
  const rWood = makeWoodMat();
  const rPoly = new THREE.MeshLambertMaterial({ color: 0x222421 });
  const rOlive = new THREE.MeshLambertMaterial({ color: 0x454e38 });
  const rFde = new THREE.MeshLambertMaterial({ color: 0x86765b });
  const rFdeDark = new THREE.MeshLambertMaterial({ color: 0x635743 });
  const rBrass = new THREE.MeshBasicMaterial({ color: 0xc9a959 });
  const rGlove = new THREE.MeshLambertMaterial({ color: 0x2f2b24 });
  const rGlovePad = new THREE.MeshLambertMaterial({ color: 0x4d4538 });
  const rOpticGlass = makeOpticGlassMat();
  const rDotRed = new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.96, depthWrite: false });
  const rDotGrn = new THREE.MeshBasicMaterial({ color: 0x68ff72, transparent: true, opacity: 0.96, depthWrite: false });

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

  // --- Articulated Right Firing Hand ---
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

  // --- Articulated Left Support Hand ---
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

  // Additive Starburst Muzzle Flash (6 tris total — sharper & lighter than octahedron)
  const flashMat = new THREE.MeshBasicMaterial({
    map: makeFlashTex(), transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const flashMesh = new THREE.Group();
  flashMesh.position.set(0, 0.011, -0.62);
  const fFront = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.19), flashMat);
  const fSideA = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.10), flashMat);
  fSideA.rotation.y = Math.PI / 2; fSideA.position.z = -0.08;
  const fSideB = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.10), flashMat);
  fSideB.rotation.set(Math.PI / 2, 0, Math.PI / 2); fSideB.position.z = -0.08;
  flashMesh.add(fFront, fSideA, fSideB);
  flashMesh.visible = false;
  rifle.add(flashMesh);

  function triggerFlash() {
    flashMesh.visible = true;
    flashMesh.rotation.z = Math.random() * Math.PI * 2;
    const s = curId === 'sniper' ? 1.25 : (curId === 'rpg' ? 1.45 : 0.85 + Math.random() * 0.42);
    flashMesh.scale.setScalar(s);
  }

  function setWeapon(id) {
    if (!MODELS[id]) return;
    curId = id;
    for (const k of Object.keys(MODELS)) MODELS[k].visible = (k === id);
    magGroup = MAGS[id];
    const mz = id === 'sniper' ? -0.83 : (id === 'fastar' ? -0.46 : (id === 'rpg' ? -0.75 : -0.62));
    flashMesh.position.set(0, id === 'rpg' ? 0.025 : 0.011, mz);
  }

  function getSpec() { return WEAPON_SPECS[curId] || WEAPON_SPECS.m4; }

  // Weapon feel state (zero per-frame allocations)
  let sprintAmt = 0, strafeAmt = 0, swayX = 0, swayY = 0;
  let lastYaw = null, lastPitch = null;

  function update(dt, simTime, player, moving, recoilKick, strafeInput = 0) {
    const spec = getSpec();
    const exh = (100 - player.stamina) / 100 + player.suppression * 0.8;
    const swayMul = (player.stance === 2 ? 0.22 : (player.stance === 1 ? 0.50 : 1.0)) * (1 + exh * 1.4);

    if (curId === 'rpg') {
      rpgMag.visible = player.ammo > 0 || (player.reloadTimer > 0 && player.reloadTimer < spec.reloadTime * 0.55);
    }

    // Smooth look inertia sway
    if (lastYaw === null) { lastYaw = player.yaw; lastPitch = player.pitch; }
    let dyaw = player.yaw - lastYaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    dyaw = Math.max(-0.22, Math.min(0.22, dyaw));
    const dpitch = Math.max(-0.18, Math.min(0.18, player.pitch - lastPitch));
    lastYaw = player.yaw; lastPitch = player.pitch;

    const adsDamp = THREE.MathUtils.lerp(1.0, 0.22, player.adsAmt);
    const kSway = Math.min(1, dt * 11);
    swayX += (Math.max(-0.028, Math.min(0.028, -dyaw * 0.55 * adsDamp)) - swayX) * kSway;
    swayY += (Math.max(-0.022, Math.min(0.022, -dpitch * 0.45 * adsDamp)) - swayY) * kSway;

    // Smooth sprint tuck & strafe lean
    sprintAmt += ((player.sprint ? 1 : 0) - sprintAmt) * Math.min(1, dt * 9.5);
    strafeAmt += (Math.max(-1, Math.min(1, strafeInput)) - strafeAmt) * Math.min(1, dt * 9.0);

    // Subtle figure-8 movement bob
    const bobAmp = moving && player.grounded ? (player.sprint ? 0.015 : 0.0075) * adsDamp : 0;
    const bobX = Math.cos(player.bobPhase * 0.5) * bobAmp * 1.15;
    const bobY = Math.abs(Math.sin(player.bobPhase * 0.5)) * bobAmp * -0.9;

    const kickJit = recoilKick > 0.02 ? (Math.random() - 0.5) * recoilKick * 0.022 : 0;
    let rX = recoilKick * 0.145 - sprintAmt * 0.22 + swayY * 1.1;
    let rY = sprintAmt * 0.30 + kickJit - swayX * 1.4;
    let rZ = -strafeAmt * 0.055 * adsDamp + sprintAmt * 0.08;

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
      THREE.MathUtils.lerp(0.19, 0.0, player.adsAmt) + Math.sin(simTime * 1.35) * 0.0022 * swayMul * adsDamp + bobX + swayX,
      THREE.MathUtils.lerp(-0.185, -0.068, player.adsAmt) + Math.cos(simTime * 2.1) * 0.0028 * swayMul * adsDamp + bobY + swayY - sprintAmt * 0.046 + recoilKick * 0.012,
      THREE.MathUtils.lerp(-0.34, -0.235, player.adsAmt) + recoilKick * 0.058 + sprintAmt * 0.035
    );
    rifle.rotation.set(rX, rY, rZ);
  }

  return { rifle, magGroup, flashMesh, triggerFlash, update, setWeapon, getSpec, MODELS };
}
