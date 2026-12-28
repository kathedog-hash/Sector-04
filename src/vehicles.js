import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, BRIDGES } from './world.js';

function makeArmorBundle(baseHex, streakHex, dirtHex = '#4b4031') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const bcv = document.createElement('canvas'); bcv.width = 128; bcv.height = 128;
  const bctx = bcv.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = streakHex;
  for (let i = 0; i < 20; i++) {
    ctx.globalAlpha = 0.22 + (i % 3) * 0.06;
    ctx.beginPath(); ctx.ellipse((i * 59) % 256, (i * 83) % 256, 38 + (i % 24), 18 + (i % 15), i * 0.65, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256, y = (i * 41) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#111410' : '#d8d4c4'; ctx.fillRect(x, y, i % 11 === 0 ? 5 : 2, 1);
  }
  ctx.globalAlpha = 0.34; ctx.strokeStyle = '#141712'; ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, 250, 250);
  ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(256, 128); ctx.moveTo(128, 0); ctx.lineTo(128, 256); ctx.stroke();
  bctx.strokeStyle = '#303030'; bctx.lineWidth = 2;
  bctx.strokeRect(1, 1, 126, 126);
  bctx.beginPath(); bctx.moveTo(0, 64); bctx.lineTo(128, 64); bctx.moveTo(64, 0); bctx.lineTo(64, 128); bctx.stroke();
  ctx.globalAlpha = 0.42; ctx.fillStyle = '#1c1f19'; bctx.fillStyle = '#d8d8d8';
  for (let p = 14; p < 256; p += 32) {
    ctx.fillRect(p, 10, 3, 3); ctx.fillRect(p, 242, 3, 3); ctx.fillRect(p, 134, 3, 3);
    bctx.fillRect(p * 0.5, 5, 2, 2); bctx.fillRect(p * 0.5, 121, 2, 2);
  }
  ctx.globalAlpha = 1;
  const mg = ctx.createLinearGradient(0, 165, 0, 256);
  mg.addColorStop(0, 'rgba(75,64,49,0)'); mg.addColorStop(1, dirtHex + '66');
  ctx.fillStyle = mg; ctx.fillRect(0, 165, 256, 91);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: new THREE.CanvasTexture(bcv), bumpScale: 0.032, specular: 0x3b3f36, shininess: 14 });
}

function makeTireMat() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#1f201d'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#40382d'; ctx.fillRect(0, y + 11, 128, 5);
    ctx.fillStyle = '#262724';
    ctx.beginPath(); ctx.moveTo(4, y); ctx.lineTo(58, y + 6); ctx.lineTo(58, y + 12); ctx.lineTo(4, y + 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(124, y + 3); ctx.lineTo(70, y + 9); ctx.lineTo(70, y + 15); ctx.lineTo(124, y + 10); ctx.fill();
  }
  const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 2); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 0.06, specular: 0x1a1a18, shininess: 6 });
}

function makeTrackTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#201f1b'; ctx.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 8) {
    ctx.fillStyle = '#3f3b32'; ctx.fillRect(x + 1, 2, 5, 60);
    ctx.fillStyle = '#181816'; ctx.fillRect(x + 2, 16, 4, 9); ctx.fillRect(x + 2, 39, 4, 9);
  }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 1); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDashTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#20241f'; ctx.fillRect(0, 0, 128, 48);
  for (const gx of [22, 52, 82]) {
    ctx.fillStyle = '#0c0f0c'; ctx.beginPath(); ctx.arc(gx, 24, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7e9074'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#e0ae5c'; ctx.beginPath(); ctx.moveTo(gx, 24); ctx.lineTo(gx + 6, 17); ctx.stroke();
  }
  ctx.fillStyle = '#3f7c42'; ctx.fillRect(104, 14, 10, 6);
  ctx.fillStyle = '#a83c30'; ctx.fillRect(104, 24, 10, 6);
  ctx.fillStyle = '#c49b3f'; ctx.fillRect(104, 34, 10, 5);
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

function makeGrilleTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#151814'; ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#363b30'; for (let x = 3; x < 64; x += 8) ctx.fillRect(x, 2, 3, 28);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fast paved-road check for lighter tire haze vs thick dirt plumes
function isOnPavedRoad(x, z) {
  if (Math.abs(x - 36) < 6.0) return true;
  if (Math.abs(z + 75) < 5.6) return true;
  if (Math.abs(x - 255) < 5.2 && z > -400 && z < -15) return true;
  if (Math.abs(z + 292) < 5.4 && x > -52 && x < 262) return true;
  if (Math.abs(z + 392) < 5.2 && x > -292 && x < 262) return true;
  if (x > 190 && x < 320 && (Math.abs(z + 35) < 4.5 || Math.abs(z + 115) < 4.5)) return true;
  if (z > -120 && z < -30 && (Math.abs(x - 210) < 4.5 || Math.abs(x - 300) < 4.5)) return true;
  if (x > -392 && x < -178 && Math.abs(z + 345) < 10) return true;
  return false;
}

function extrudeSide(pts, width) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

function makeWheel(radius, width, matTire, matRim, matMetal) {
  const grp = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), matTire); tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width + 0.04, 12), matRim); rim.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.09, 8), matMetal); hub.rotation.z = Math.PI / 2;
  grp.add(tire, rim, hub); return grp;
}

function addHeadlights(root, positions, beamLen, shared, cage = true) {
  const bulbs = [], beams = [];
  const bGeo = new THREE.CylinderGeometry(0.085, 0.11, 0.08, 10); bGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(beamLen * 0.28, beamLen, 10, 1, true);
  coneGeo.rotateX(-Math.PI / 2); coneGeo.translate(0, 0, -beamLen * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, y, z] of positions) {
    const bm = new THREE.Mesh(bGeo, shared.lampOff.clone()); bm.position.set(x, y, z); root.add(bm); bulbs.push(bm);
    if (cage) {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.06), shared.metal); c1.position.set(x, y + 0.09, z - 0.06); root.add(c1);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.06), shared.metal); c2.position.set(x, y - 0.09, z - 0.06); root.add(c2);
    }
    const cone = new THREE.Mesh(coneGeo, beamMat); cone.position.set(x, y - 0.1, z - 0.1); cone.rotation.x = 0.08; cone.visible = false; root.add(cone); beams.push(cone);
  }
  return { bulbs, beams };
}

function buildVehicleMesh(type, shared) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const wheels = []; let steerWheel = null, turret = null, gunPivot = null, barrelRecoil = null, muzzleFlash = null, trackTex = null;
  let lights = { bulbs: [], beams: [] };
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const addAO = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shared.aoMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; root.add(m); };

  if (type === 'jeep') {
    addAO(2.7, 4.9);
    add(new THREE.BoxGeometry(1.74, 0.28, 3.8), shared.oliveDark, 0, 0.62, 0);
    for (const az of [-1.25, 1.25]) {
      add(new THREE.CylinderGeometry(0.065, 0.065, 1.78, 6), shared.metal, 0, 0.42, az, root).rotation.z = Math.PI / 2;
      add(new THREE.SphereGeometry(0.11, 6, 6), shared.metal, 0, 0.42, az, root);
    }
    add(extrudeSide([[0.25, 0.78], [1.9, 0.78], [1.9, 1.18], [0.25, 1.26]], 1.48), shared.olive, 0, 0, 0);
    add(new THREE.BoxGeometry(0.82, 0.04, 0.62), shared.grille, 0, 1.23, -1.18);
    add(new THREE.BoxGeometry(1.36, 0.28, 0.06), shared.grille, 0, 0.99, -1.94);
    add(new THREE.BoxGeometry(1.96, 0.19, 0.26), shared.metal, 0, 0.66, -1.99);
    add(new THREE.BoxGeometry(0.45, 0.18, 0.22), shared.metal, 0, 0.79, -2.06);
    for (const bx of [-0.9, -0.35, 0.35, 0.9]) add(new THREE.BoxGeometry(0.045, 0.56, 0.05), shared.metal, bx, 0.97, -2.08);
    add(new THREE.BoxGeometry(1.88, 0.045, 0.05), shared.metal, 0, 1.24, -2.08);
    add(new THREE.BoxGeometry(1.88, 0.045, 0.05), shared.metal, 0, 0.86, -2.08);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.22, 0.52, 2.2), shared.olive, sgn * 0.82, 0.98, 0.82);
      add(new THREE.BoxGeometry(0.04, 0.06, 0.72), shared.oliveDark, sgn * 0.94, 1.0, 0.48).rotation.x = 0.55;
      add(new THREE.BoxGeometry(0.04, 0.06, 0.72), shared.oliveDark, sgn * 0.94, 1.0, 0.48).rotation.x = -0.55;
      add(new THREE.BoxGeometry(0.05, 0.05, 0.14), shared.metal, sgn * 0.95, 1.12, 0.78);
      add(new THREE.BoxGeometry(0.32, 0.1, 0.95), shared.oliveDark, sgn * 0.85, 0.92, -1.25);
      add(new THREE.BoxGeometry(0.06, 0.05, 0.08), shared.metal, sgn * 0.68, 1.21, -1.75);
      add(new THREE.BoxGeometry(0.18, 0.2, 0.06), shared.metal, sgn * 1.0, 1.44, -0.45);
      add(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 6), shared.metal, sgn * 0.78, 1.56, 0.35);
      add(new THREE.CylinderGeometry(0.036, 0.036, 0.72, 6), shared.metal, sgn * 0.78, 1.56, 1.68);
      add(new THREE.CylinderGeometry(0.036, 0.036, 1.38, 6), shared.metal, sgn * 0.78, 1.9, 1.01).rotation.x = Math.PI / 2;
    }
    add(new THREE.CylinderGeometry(0.036, 0.036, 1.58, 6), shared.metal, 0, 1.9, 0.65).rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.036, 0.036, 1.58, 6), shared.metal, 0, 1.9, 1.68).rotation.z = Math.PI / 2;
    add(new THREE.BoxGeometry(1.66, 0.08, 0.08), shared.oliveDark, 0, 1.28, -0.25);
    add(new THREE.BoxGeometry(1.66, 0.08, 0.08), shared.oliveDark, 0, 1.78, -0.06);
    add(new THREE.BoxGeometry(0.06, 0.52, 0.06), shared.oliveDark, 0, 1.53, -0.15).rotation.x = -0.34;
    add(new THREE.BoxGeometry(1.56, 0.5, 0.03), shared.glass, 0, 1.53, -0.15).rotation.x = -0.34;
    for (const wx of [-0.42, 0.36]) add(new THREE.BoxGeometry(0.32, 0.025, 0.03), shared.metal, wx, 1.36, -0.24).rotation.z = 0.25;
    add(new THREE.BoxGeometry(1.48, 0.28, 0.3), shared.dash, 0, 1.12, -0.22);
    steerWheel = new THREE.Group(); steerWheel.position.set(-0.38, 1.16, 0.02); steerWheel.rotation.x = -0.5;
    steerWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), shared.metal));
    steerWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.026, 0.02), shared.metal)); body.add(steerWheel);
    add(new THREE.CylinderGeometry(0.015, 0.02, 0.34, 5), shared.metal, 0, 0.96, 0.25).rotation.x = -0.25;
    for (const sx of [-0.38, 0.38]) { add(new THREE.BoxGeometry(0.46, 0.14, 0.44), shared.seat, sx, 0.84, 0.5); add(new THREE.BoxGeometry(0.44, 0.56, 0.1), shared.seat, sx, 1.14, 0.72); }
    add(new THREE.BoxGeometry(1.38, 0.14, 0.46), shared.seat, 0, 0.88, 1.48);
    const spare = makeWheel(0.39, 0.24, shared.tire, shared.rim, shared.metal); spare.rotation.y = Math.PI / 2; spare.position.set(0.28, 1.05, 1.98); body.add(spare);
    add(new THREE.BoxGeometry(0.24, 0.36, 0.16), shared.rust, -0.52, 1.04, 1.95);
    turret = new THREE.Group(); turret.position.set(0, 1.92, 0.65); body.add(turret);
    add(new THREE.CylinderGeometry(0.04, 0.055, 0.32, 6), shared.metal, 0, 0.14, 0, turret);
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.3, 0); turret.add(gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.BoxGeometry(0.14, 0.16, 0.56), shared.metal, 0, 0, -0.1, barrelRecoil);
    add(new THREE.BoxGeometry(0.12, 0.16, 0.20), shared.oliveDark, -0.13, -0.02, -0.08, barrelRecoil);
    add(new THREE.BoxGeometry(0.44, 0.28, 0.03), shared.oliveDark, 0, 0.06, -0.34, barrelRecoil);
    add(new THREE.CylinderGeometry(0.024, 0.034, 0.96, 8), shared.metal, 0, 0.01, -0.80, barrelRecoil).rotation.x = Math.PI / 2;
    muzzleFlash = add(new THREE.OctahedronGeometry(0.18, 0), shared.flash, 0, 0.01, -1.32, barrelRecoil); muzzleFlash.visible = false;
    lights = addHeadlights(body, [[-0.58, 0.98, -1.94], [0.58, 0.98, -1.94]], 16, shared, false);
    for (const [wx, wz, front] of [[-0.9, -1.25, true], [0.9, -1.25, true], [-0.9, 1.25, false], [0.9, 1.25, false]]) {
      const w = makeWheel(0.42, 0.28, shared.tire, shared.rim, shared.metal); w.position.set(wx, 0.42, wz); root.add(w); wheels.push({ mesh: w, r: 0.42, steer: front });
    }
  } else if (type === 'truck') {
    addAO(3.2, 7.6);
    add(new THREE.BoxGeometry(2.04, 0.34, 6.5), shared.metal, 0, 0.78, 0);
    for (const az of [-2.2, 0.85, 2.15]) add(new THREE.CylinderGeometry(0.09, 0.09, 2.25, 6), shared.metal, 0, 0.54, az, root).rotation.z = Math.PI / 2;
    add(extrudeSide([[1.1, 0.95], [3.2, 0.95], [3.2, 1.62], [2.2, 1.72], [2.05, 2.54], [0.85, 2.54], [0.85, 0.95]], 2.26), shared.olive, 0, 0, 0);
    add(new THREE.BoxGeometry(1.9, 0.5, 0.06), shared.grille, 0, 1.32, -3.22);
    add(new THREE.BoxGeometry(2.4, 0.28, 0.32), shared.metal, 0, 0.85, -3.29);
    for (const tx of [-0.55, 0.55]) add(new THREE.BoxGeometry(0.08, 0.14, 0.12), shared.metal, tx, 0.84, -3.46);
    add(new THREE.BoxGeometry(1.96, 0.58, 0.05), shared.glass, 0, 2.12, -2.14).rotation.x = -0.22;
    add(new THREE.BoxGeometry(0.06, 0.62, 0.08), shared.oliveDark, 0, 2.12, -2.14).rotation.x = -0.22;
    for (const wx of [-0.5, 0.48]) add(new THREE.BoxGeometry(0.38, 0.03, 0.03), shared.metal, wx, 1.9, -2.21).rotation.z = 0.22;
    for (const mx of [-0.72, -0.36, 0, 0.36, 0.72]) add(new THREE.BoxGeometry(0.11, 0.06, 0.08), shared.amber, mx, 2.59, -1.96);
    add(new THREE.BoxGeometry(1.88, 0.32, 0.34), shared.dash, 0, 1.66, -2.02);
    steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 12), shared.metal); steerWheel.position.set(-0.56, 1.76, -1.78); steerWheel.rotation.x = -0.55; body.add(steerWheel);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.22, 0.32, 0.07), shared.metal, sgn * 1.28, 2.08, -2.05);
      add(new THREE.BoxGeometry(0.22, 0.03, 0.03), shared.metal, sgn * 1.18, 2.2, -2.05);
      add(new THREE.BoxGeometry(0.22, 0.03, 0.03), shared.metal, sgn * 1.18, 1.96, -2.05);
      add(new THREE.BoxGeometry(0.22, 0.06, 0.55), shared.metal, sgn * 1.12, 0.72, -1.4);
    }
    add(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 8), shared.oliveDark, -1.04, 0.86, 0.0).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.065, 0.065, 2.2, 6), shared.metal, 1.18, 2.1, -0.82);
    add(new THREE.BoxGeometry(2.36, 0.2, 4.05), shared.wood, 0, 1.05, 1.22);
    for (const sgn of [-1, 1]) { add(new THREE.BoxGeometry(0.14, 0.82, 4.05), shared.olive, sgn * 1.12, 1.54, 1.22); add(new THREE.BoxGeometry(0.36, 0.1, 3.8), shared.wood, sgn * 0.86, 1.48, 1.22); }
    add(new THREE.BoxGeometry(2.32, 0.72, 0.14), shared.olive, 0, 1.5, 3.22);
    for (const bz of [-0.6, 0.6, 1.8, 3.0]) { add(new THREE.CylinderGeometry(0.04, 0.04, 2.28, 6), shared.oliveDark, 0, 2.75, bz).rotation.z = Math.PI / 2; for (const sgn of [-1, 1]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 6), shared.oliveDark, sgn * 1.1, 2.34, bz); }
    lights = addHeadlights(body, [[-0.82, 1.24, -3.22], [0.82, 1.24, -3.22]], 20, shared, true);
    for (const [wx, wz, front] of [[-1.12, -2.2, true], [1.12, -2.2, true], [-1.12, 0.85, false], [1.12, 0.85, false], [-1.12, 2.15, false], [1.12, 2.15, false]]) {
      const w = makeWheel(0.54, 0.36, shared.tire, shared.rim, shared.metal); w.position.set(wx, 0.54, wz); root.add(w); wheels.push({ mesh: w, r: 0.54, steer: front });
    }
  } else if (type === 'apc') {
    addAO(3.6, 7.9);
    for (const az of [-2.25, -0.78, 0.78, 2.25]) add(new THREE.CylinderGeometry(0.08, 0.08, 2.48, 6), shared.metal, 0, 0.56, az, root).rotation.z = Math.PI / 2;
    add(extrudeSide([[-3.35, 0.62], [2.45, 0.62], [3.42, 1.22], [2.05, 1.86], [-2.85, 1.88], [-3.38, 1.45]], 2.52), shared.camo, 0, 0, 0);
    add(new THREE.BoxGeometry(2.35, 0.42, 0.1), shared.oliveDark, 0, 1.14, -3.32).rotation.x = 0.45;
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.18, 0.3, 6.2), shared.oliveDark, sgn * 1.32, 1.12, 0);
      add(new THREE.BoxGeometry(0.08, 0.52, 0.85), shared.metal, sgn * 1.31, 1.5, 1.4);
      add(new THREE.BoxGeometry(0.08, 0.08, 1.65), shared.wood, sgn * 1.31, 1.68, -0.45);
      add(new THREE.BoxGeometry(0.09, 0.16, 0.38), shared.metal, sgn * 1.31, 1.68, -1.25);
    }
    add(new THREE.BoxGeometry(1.5, 0.14, 1.2), shared.grille, 0, 1.92, 2.2);
    add(new THREE.BoxGeometry(0.65, 0.16, 0.06), shared.glass, -0.5, 1.55, -2.8).rotation.x = 0.92;
    add(new THREE.BoxGeometry(0.65, 0.16, 0.06), shared.glass, 0.5, 1.55, -2.8).rotation.x = 0.92;
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.2, 4), shared.metal, 0.95, 2.9, 1.9);
    turret = new THREE.Group(); turret.position.set(0, 1.92, -0.55); body.add(turret);
    add(extrudeSide([[-0.92, 0], [0.72, 0], [0.46, 0.62], [-0.66, 0.64]], 1.46), shared.camo, 0, 0, 0, turret);
    add(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 8), shared.oliveDark, 0.25, 0.68, 0.2, turret);
    add(new THREE.BoxGeometry(0.24, 0.22, 0.26), shared.metal, 0.72, 0.36, -0.45, turret);
    for (const sgn of [-1, 1]) for (let g = 0; g < 3; g++) { const smk = add(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 6), shared.metal, sgn * 0.78, 0.32, -0.05 + g * 0.18, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.36, -0.62); turret.add(gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.042, 0.062, 1.95, 8), shared.metal, 0, 0, -0.95, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.068, 0.062, 0.22, 8), shared.metal, 0, 0, -1.92, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.24, 0.24, 0.34), shared.oliveDark, 0, 0, -0.1, barrelRecoil);
    muzzleFlash = add(new THREE.OctahedronGeometry(0.28, 0), shared.flash, 0, 0, -2.08, barrelRecoil); muzzleFlash.visible = false;
    lights = addHeadlights(body, [[-0.92, 1.38, -3.22], [0.92, 1.38, -3.22]], 22, shared, true);
    for (const wz of [-2.25, -0.78, 0.78, 2.25]) { const front = wz < 0; for (const sgn of [-1, 1]) { const w = makeWheel(0.56, 0.42, shared.tire, shared.rim, shared.metal); w.position.set(sgn * 1.24, 0.56, wz); root.add(w); wheels.push({ mesh: w, r: 0.56, steer: front }); } }
  } else if (type === 'tank') {
    addAO(4.3, 8.2);
    trackTex = makeTrackTex();
    const trkMat = new THREE.MeshPhongMaterial({ map: trackTex, bumpMap: trackTex, bumpScale: 0.05, specular: 0x201f1b, shininess: 6 });
    add(extrudeSide([[-3.45, 0.48], [2.4, 0.48], [3.5, 1.05], [1.9, 1.38], [-3.15, 1.4], [-3.5, 1.08]], 2.28), shared.camo, 0, 0, 0);
    for (const tx of [-0.65, 0.65]) add(new THREE.BoxGeometry(0.14, 0.14, 0.24), shared.metal, tx, 0.96, -3.52);
    for (const ex of [-0.72, -0.24, 0.24, 0.72]) add(new THREE.BoxGeometry(0.42, 0.14, 0.55), shared.oliveDark, ex, 1.28, -2.42).rotation.x = 0.36;
    add(new THREE.BoxGeometry(1.9, 0.12, 1.35), shared.grille, 0, 1.44, 2.25);
    for (const dx of [-0.62, 0.62]) add(new THREE.CylinderGeometry(0.26, 0.26, 0.92, 10), shared.oliveDark, dx, 1.36, 3.55).rotation.z = Math.PI / 2;
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.62, 0.78, 6.45), trkMat, sgn * 1.38, 0.52, 0);
      add(new THREE.BoxGeometry(0.14, 0.54, 6.6), shared.camo, sgn * 1.72, 0.98, 0);
      add(new THREE.BoxGeometry(0.68, 0.26, 6.75), shared.olive, sgn * 1.38, 1.24, 0);
      add(new THREE.BoxGeometry(0.48, 0.28, 1.15), shared.oliveDark, sgn * 1.38, 1.48, 1.35);
      for (let i = 0; i < 6; i++) { const w = makeWheel(0.36, 0.68, shared.tire, shared.rim, shared.metal); w.position.set(sgn * 1.38, 0.38, -2.3 + i * 0.92); root.add(w); wheels.push({ mesh: w, r: 0.36, steer: false }); }
    }
    add(new THREE.CylinderGeometry(0.015, 0.025, 2.5, 4), shared.metal, -1.05, 3.15, 1.4);
    turret = new THREE.Group(); turret.position.set(0, 1.42, -0.3); body.add(turret);
    add(extrudeSide([[-1.78, 0], [1.15, 0], [1.75, 0.24], [1.18, 0.78], [-1.52, 0.8], [-1.85, 0.42]], 2.52), shared.camo, 0, 0, 0, turret);
    for (const sgn of [-1, 1]) {
      add(new THREE.BoxGeometry(0.55, 0.46, 0.88), shared.oliveDark, sgn * 1.12, 0.38, -1.15, turret).rotation.y = sgn * -0.38;
      for (let g = 0; g < 3; g++) { const smk = add(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 6), shared.metal, sgn * 1.32, 0.48, -0.25 + g * 0.22, turret); smk.rotation.x = 0.85; smk.rotation.z = sgn * -0.35; }
    }
    add(new THREE.BoxGeometry(1.75, 0.38, 0.62), shared.metal, 0, 0.56, 1.75, turret);
    add(new THREE.CylinderGeometry(0.34, 0.38, 0.22, 10), shared.oliveDark, 0.58, 0.88, 0.15, turret);
    add(new THREE.BoxGeometry(0.38, 0.30, 0.40), shared.metal, -0.58, 0.92, -0.35, turret);
    add(new THREE.CylinderGeometry(0.025, 0.032, 0.95, 6), shared.metal, 0.58, 1.05, -0.42, turret).rotation.x = Math.PI / 2;
    gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.44, -1.45); turret.add(gunPivot);
    add(new THREE.BoxGeometry(0.68, 0.42, 0.55), shared.oliveDark, 0, 0, 0.08, gunPivot);
    barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
    add(new THREE.CylinderGeometry(0.09, 0.115, 2.3, 10), shared.camo, 0, 0, -1.25, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.145, 0.145, 0.72, 10), shared.oliveDark, 0, 0, -2.55, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.075, 0.088, 2.2, 10), shared.camo, 0, 0, -3.95, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.105, 0.095, 0.35, 10), shared.metal, 0, 0, -5.05, barrelRecoil).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.07, 0.14, 0.22), shared.metal, 0, 0.13, -5.05, barrelRecoil);
    muzzleFlash = add(new THREE.OctahedronGeometry(0.75, 0), shared.flash, 0, 0, -5.5, barrelRecoil); muzzleFlash.visible = false;
    lights = addHeadlights(body, [[-1.08, 1.32, -2.9], [1.08, 1.32, -2.9]], 26, shared, true);
  }
  return { root, body, wheels, steerWheel, turret, gunPivot, barrelRecoil, muzzleFlash, trackTex, lights };
}

const SPECS = {
  jeep: {
    name: 'M-14 JEEP', mapCode: 'J', radius: 2.1, halfW: 1.0, halfL: 2.0,
    maxSpeed: 22, revSpeed: 8.5, accel: 12.5, brake: 18, turnRate: 2.05, pivot: false,
    mass: 1.9, fuelMax: 100, fuelBurn: 0.75, hullMax: 140, engMax: 100, mobMax: 100, armor: 0.25,
    seats: [{ label: 'DRV', type: 'drive', lx: -0.38, ly: 1.56, lz: 0.5 }, { label: 'PSG', type: 'pass', lx: 0.38, ly: 1.56, lz: 0.5 }, { label: 'GNR', type: 'gun', lx: 0, ly: 2.38, lz: 0.95 }, { label: 'PSG', type: 'pass', lx: 0, ly: 1.54, lz: 1.48 }],
    wpn: { name: '.50 CAL MG', mag: 100, cd: 0.12, reload: 2.5, speed: 290, dmg: 55, splash: 0, kick: 0.08, auto: true }, chaseDist: 7.4, chaseH: 3.1
  },
  truck: {
    name: 'K-65 TRUCK', mapCode: 'T', radius: 3.1, halfW: 1.25, halfL: 3.3,
    maxSpeed: 16.5, revSpeed: 6.5, accel: 6.8, brake: 13.5, turnRate: 1.32, pivot: false,
    mass: 7.5, fuelMax: 160, fuelBurn: 1.15, hullMax: 240, engMax: 130, mobMax: 120, armor: 0.35,
    seats: [{ label: 'DRV', type: 'drive', lx: -0.56, ly: 2.18, lz: -1.55 }, { label: 'PSG', type: 'pass', lx: 0.56, ly: 2.18, lz: -1.55 }, { label: 'BED', type: 'pass', lx: -0.72, ly: 2.02, lz: 1.15 }, { label: 'BED', type: 'pass', lx: 0.72, ly: 2.02, lz: 1.15 }],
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
      olive: makeArmorBundle('#4b553c', '#353d29'), oliveDark: makeArmorBundle('#343a2c', '#25291f'), camo: makeArmorBundle('#48503c', '#5a4e36'),
      grille: new THREE.MeshLambertMaterial({ map: makeGrilleTex() }),
      metal: new THREE.MeshPhongMaterial({ color: 0x262926, specular: 0x4b504b, shininess: 24 }),
      rim: new THREE.MeshPhongMaterial({ color: 0x3b4232, specular: 0x353930, shininess: 14 }),
      tire: makeTireMat(), wood: new THREE.MeshLambertMaterial({ color: 0x5c4a35 }),
      rust: new THREE.MeshPhongMaterial({ color: 0x674132, specular: 0x2a201b, shininess: 8 }),
      seat: new THREE.MeshLambertMaterial({ color: 0x373830 }), dash: new THREE.MeshLambertMaterial({ map: makeDashTex() }),
      glass: new THREE.MeshPhongMaterial({ color: 0x465c64, specular: 0xa6c0cb, shininess: 78, transparent: true, opacity: 0.56 }),
      amber: new THREE.MeshBasicMaterial({ color: 0xe69838 }), lampOff: new THREE.MeshBasicMaterial({ color: 0x6b6d62 }),
      lampOn: new THREE.MeshBasicMaterial({ color: 0xfff3c8 }), flash: new THREE.MeshBasicMaterial({ color: 0xffd578 }),
      aoMat: new THREE.MeshBasicMaterial({ map: makeAOTex(), transparent: true, depthWrite: false })
    };
    this.shells = [];
    const sGeo = new THREE.BoxGeometry(0.14, 0.14, 1.35), sMat = new THREE.MeshBasicMaterial({ color: 0xffd47d });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(sGeo, sMat); m.visible = false; scene.add(m); this.shells.push({ active: false, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, spec: null }); }

    // Expanded 40-puff FX pool for rolling tire dust, exhaust, cannon shock & smoke!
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
    const w = v.spec.wpn; v.ammo--; v.fireCd = w.cd; v.recoilAmt = 1.0; v.flashTimer = 0.08;
    if (v.muzzleFlash) { v.muzzleFlash.visible = true; v.muzzleFlash.rotation.z = Math.random() * Math.PI; }
    const muzzlePos = new THREE.Vector3(); v.muzzleFlash.getWorldPosition(muzzlePos);
    const dir = new THREE.Vector3(-Math.sin(v.turretYaw) * Math.cos(v.gunPitch), Math.sin(v.gunPitch), -Math.cos(v.turretYaw) * Math.cos(v.gunPitch)).normalize();
    const sh = this.shells.find(o => !o.active);
    if (sh) {
      sh.active = true; sh.life = 2.6; sh.spec = w; sh.pos.copy(muzzlePos);
      sh.vel.copy(dir).multiplyScalar(w.speed); sh.mesh.position.copy(sh.pos); sh.mesh.lookAt(muzzlePos.clone().add(sh.vel)); sh.mesh.visible = true;
    }
    // Squad-style tank cannon muzzle overpressure ground dust blast!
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
    for (const c of this.world.colliders) {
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
      if (!sh.active) continue; sh.life -= dt; if (sh.life <= 0) { sh.active = false; sh.mesh.visible = false; continue; }
      const p0x = sh.pos.x, p0z = sh.pos.z; sh.vel.y -= 9.81 * dt; sh.pos.addScaledVector(sh.vel, dt); sh.mesh.position.copy(sh.pos);
      let hit = false;
      for (const u of this.squad.units) { if (!u.alive || u.team === 0 || u.inVehicle) continue; if (Math.hypot(sh.pos.x - u.x, sh.pos.z - u.z) < 0.9 && sh.pos.y >= u.y && sh.pos.y <= u.y + 1.8) { hit = true; break; } }
      if (!hit && sh.pos.y <= getTerrainHeight(sh.pos.x, sh.pos.z)) hit = true;
      if (!hit) for (const c of this.world.colliders) { if (sh.pos.x >= c.minX && sh.pos.x <= c.maxX && sh.pos.z >= c.minZ && sh.pos.z <= c.maxZ && sh.pos.y >= c.minY && sh.pos.y <= c.maxY) { hit = true; break; } }
      if (hit) {
        if (sh.spec.splash > 0) this._detonate(sh.pos.x, sh.pos.y, sh.pos.z, sh.spec.splash, sh.spec.dmg, sh.spec.splash > 5);
        else {
          this._spawnFx(sh.pos.x, sh.pos.y, sh.pos.z, 0x998b73, 0.35, 1.8, 0.45, 0.9, 0.6);
          for (const u of this.squad.units) { if (!u.alive || u.team === 0 || u.inVehicle) continue; if (Math.hypot(p0x - u.x, p0z - u.z) < 1.2 || Math.hypot(sh.pos.x - u.x, sh.pos.z - u.z) < 1.2) { u.hp -= sh.spec.dmg; if (u.hp <= 0) { u.alive = false; u.downTimer = 20; this.cb.onToast('.50 CAL KILL'); } } }
        }
        sh.active = false; sh.mesh.visible = false;
      }
    }
    for (const p of this.fx) {
      if (!p.active) continue; p.life -= dt; if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
      const t = 1 - p.life / p.maxLife; p.mesh.position.y += p.vy * dt; p.mesh.scale.addScalar(p.grow * dt); p.mesh.material.opacity = (1 - t) * p.startOp;
    }

    this.smokeClock += dt; const emitSmoke = this.smokeClock > 0.28; if (emitSmoke) this.smokeClock = 0;
    this.dustClock += dt; const emitDust = this.dustClock > 0.095; if (emitDust) this.dustClock = 0;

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
      } else { v.speed *= Math.pow(0.12, dt); if (Math.abs(v.speed) < 0.08) v.speed = 0; v.steer *= Math.pow(0.05, dt); v.rollOff *= Math.pow(0.05, dt); v.pitchOff *= Math.pow(0.05, dt); }

      if (Math.abs(v.speed) > 0.01) [v.x, v.z] = this._vehCollide(v, v.x - Math.sin(v.yaw) * v.speed * dt, v.z - Math.cos(v.yaw) * v.speed * dt);
      v.root.visible = Math.hypot(v.x - player.x, v.z - player.z) < 380;
      if (!v.root.visible && !isPlayerVeh) continue;

      const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);

      // Squad-style rolling wheel/track dust trails & diesel exhaust puffs!
      if (emitDust && Math.abs(v.speed) > 3.0) {
        const paved = isOnPavedRoad(v.x, v.z);
        const op = paved ? 0.16 : Math.min(0.46, 0.22 + Math.abs(v.speed) * 0.015);
        const dustCol = paved ? 0x939188 : (v.x > 120 ? 0xa39069 : 0x8a7d63);
        const backZ = sp.halfL * 0.85, sideX = sp.halfW * 0.88;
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

      v.root.position.set(v.x, v.y, v.z); v.root.rotation.order = 'YXZ';
      v.root.rotation.y = v.yaw; v.root.rotation.x = v.pitch; v.root.rotation.z = v.roll;
      v.body.rotation.x = v.pitchOff; v.body.rotation.z = v.rollOff;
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
