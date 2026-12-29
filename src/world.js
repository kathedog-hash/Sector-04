import { populateCityGround } from './cityProps.js';import * as THREE from 'three';
import { createArchitecture, GROUND_Y } from './architecture.js';

export const WORLD_HALF = 2000;
export const CHUNK_SIZE = 200;

export function roadCenterX(z) { return 6 + Math.sin(z * 0.016) * 12; }
export function riverCenterZ(x) { return -195 + Math.sin(x * 0.004) * 38; }

const ROADS = [
  [36, 1750, 36, -75, 5.2, 1], [36, -75, 36, -1750, 5.2, 1], [12, -28, 36, -28, 3.4, 0],
  [-1750, -75, 36, -75, 4.8, 1], [36, -75, 1750, -75, 4.8, 1],
  [160, -115, 560, -115, 3.8, 1], [160, -35, 560, -35, 3.8, 1], [160, 45, 520, 45, 3.8, 1],
  [160, 125, 460, 125, 3.8, 1], [160, 205, 420, 205, 3.6, 0],
  [175, -135, 175, 215, 3.8, 1], [210, -135, 210, 215, 3.8, 1], [255, -292, 255, 215, 4.4, 1],
  [300, -135, 300, 215, 3.8, 1], [380, -135, 380, 145, 4.0, 1], [460, -135, 460, 145, 4.0, 1], [540, -135, 540, 55, 3.8, 0],
  [210, 5, 380, 5, 2.2, 0], [210, 85, 380, 85, 2.2, 0],
  [-45, -292, 255, -292, 4.6, 1], [-45, -292, -45, -332, 4.2, 1],
  [-285, -392, 255, -392, 4.4, 1], [255, -292, 255, -392, 4.2, 1], [-45, -378, -45, -392, 4.0, 1], [-285, -355, -285, -392, 4.2, 1],
  [-18, -28, -140, -90, 3.2, 0], [-140, -90, -235, -125, 3.2, 0], [-235, -125, -255, -200, 3.2, 0], [-255, -200, -255, -314, 3.4, 0],
  [-60, 420, 140, 420, 3.8, 1], [-680, -25, -540, -25, 3.6, 0], [-40, -640, 130, -640, 3.8, 1]
];

export const BRIDGES = [
  { name: 'West Timber', x: -255, z: riverCenterZ(-255), halfW: 3.3, halfL: 19, deckY: GROUND_Y + 0.22, paved: false },
  { name: 'MSR Hwy',     x: 36,   z: riverCenterZ(36),   halfW: 4.4, halfL: 20, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'East City',   x: 255,  z: riverCenterZ(255),  halfW: 4.2, halfL: 20, deckY: GROUND_Y + 0.24, paved: true }
];

export const SECTORS = [
  { id: '04', name: 'OUTPOST', x: 0, z: -28, fx: 6.2, fz: -31.5, capR: 16, initCap: -1.0, initOwner: -1, crate: [6.6, -25.0],
    covers: [[-6.4, -27.2], [-2.4, -21.3], [4.4, -21.8], [6.8, -26.8], [-4.2, -42.8], [5.8, -40.8], [11.2, -30.5], [15.5, -35.0]] },
  { id: '05', name: 'FOREST', x: -235, z: -125, fx: -235, fz: -125, capR: 18, initCap: -1.0, initOwner: -1, crate: [-229, -121],
    covers: [[-242, -120], [-227, -130], [-240, -135], [-224, -116], [-234, -141]] },
  { id: '06', name: 'AL-KESTREL', x: 255, z: -75, fx: 268, fz: -88, capR: 30, initCap: 0.0, initOwner: 0, crate: [242, -62],
    covers: [[241, -64], [269, -64], [242, -88], [269, -86], [234, -96]] },
  { id: '07', name: 'INDUSTRIAL', x: 210, z: -315, fx: 210, fz: -315, capR: 24, initCap: -1.0, initOwner: -1, crate: [204, -305],
    covers: [[199, -310], [220, -314], [212, -326], [202, -324], [224, -299]] },
  { id: '08', name: 'BASE', x: -45, z: -355, fx: -45, fz: -355, capR: 25, initCap: -1.0, initOwner: -1, crate: [-45, -346],
    covers: [[-54, -350], [-36, -350], [-52, -365], [-35, -364], [-45, -337]] },
  { id: '09', name: 'AIRFIELD', x: -285, z: -340, fx: -285, fz: -340, capR: 26, initCap: 0.0, initOwner: 0, crate: [-279, -326],
    covers: [[-294, -335], [-274, -335], [-286, -354], [-302, -346], [-268, -322]] }
];

function projSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  const cx = ax + vx * t, cz = az + vz * t;
  return [Math.hypot(px - cx, pz - cz), cx, cz];
}
function getRoadInfo(x, z) {
  let bestD = 999, paved = 0, hw = 4.0;
  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    if (x < Math.min(r[0], r[2]) - 10 || x > Math.max(r[0], r[2]) + 10 || z < Math.min(r[1], r[3]) - 10 || z > Math.max(r[1], r[3]) + 10) continue;
    const [d] = projSeg(x, z, r[0], r[1], r[2], r[3]);
    if (d < r[4] + 2.8 && d < bestD) { bestD = d; paved = r[5]; hw = r[4]; }
  }
  return [bestD, paved, hw];
}
export function getTerrainHeight(x, z) {
  let h = GROUND_Y;
  const dist = Math.hypot(x, z);
  if (dist > 1800) { const rim = (dist - 1800) / 200; h += rim * rim * 48 + Math.sin(x * 0.015 + z * 0.012) * 8 * Math.min(1, rim); }
  const rDist = Math.abs(z - riverCenterZ(x));
  if (rDist < 22) { const t = Math.max(0, Math.min(1, (22 - rDist) / 10)); h = h * (1 - t * t * (3 - 2 * t)) + (-1.85) * (t * t * (3 - 2 * t)); }
  const pDist = Math.hypot(x - 140, z - 80);
  if (pDist < 36) { const t = Math.max(0, Math.min(1, (36 - pDist) / 14)); h = h * (1 - t * t * (3 - 2 * t)) + (-1.5) * (t * t * (3 - 2 * t)); }
  return h;
}
export function getWalkHeight(x, z) {
  const th = getTerrainHeight(x, z);
  for (let i = 0; i < BRIDGES.length; i++) {
    const b = BRIDGES[i];
    if (Math.abs(x - b.x) <= b.halfW) {
      const dz = Math.abs(z - b.z);
      if (dz <= b.halfL - 6) return Math.max(th, b.deckY);
      if (dz <= b.halfL + 1) { const t = Math.max(0, Math.min(1, (b.halfL + 1 - dz) / 7)); return Math.max(th, GROUND_Y * (1 - t) + b.deckY * t); }
    }
  }
  return th;
}
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

function makeTex(w, h, fn, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeIraqSignMat(ar, en, bg, fg) {
  const tex = makeTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = fg; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px sans-serif'; ctx.fillText(ar, w / 2, 42);
    if (en) { ctx.font = 'bold 16px monospace'; ctx.fillText(en, w / 2, 76); }
    ctx.fillStyle = 'rgba(130,112,82,0.22)'; ctx.fillRect(0, h - 22, w, 22);
  }, false);
  return new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
}
function makeIraqSkyTex() {
  return makeTex(512, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#4f7391'); g.addColorStop(0.28, '#8fa6b5');
    g.addColorStop(0.46, '#ccc6b5'); g.addColorStop(0.51, '#ded4be');
    g.addColorStop(0.58, '#c8bfa8'); g.addColorStop(1.0, '#786c54');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    const sg = ctx.createRadialGradient(135, 114, 6, 135, 114, 110);
    sg.addColorStop(0.0, 'rgba(255,248,224,0.96)'); sg.addColorStop(0.28, 'rgba(255,230,178,0.45)'); sg.addColorStop(1.0, 'rgba(255,215,150,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(244,238,224,0.22)' : 'rgba(198,190,174,0.18)'; ctx.beginPath(); ctx.ellipse(hash2(i * 3.7, 1.9) * 512, 24 + hash2(i * 2.1, 7.3) * 80, 34 + hash2(i, 4.4) * 58, 4 + hash2(i, 9.1) * 10, 0, 0, Math.PI * 2); ctx.fill(); }
  }, false);
}
function makeDesertGroundTex() {
  return makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = '#e5dcc8'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 32; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(182,162,126,0.28)' : 'rgba(214,200,170,0.26)'; ctx.beginPath(); ctx.ellipse(hash2(i * 4.1, 2.2) * s, hash2(i * 1.9, 6.7) * s, 28 + (i % 22), 18 + (i % 16), i, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 3600; i++) { const x = hash2(i * 1.3, 4.1) * s, y = hash2(i * 2.9, 8.7) * s, v = 165 + Math.floor(hash2(x, y) * 82); ctx.fillStyle = `rgb(${v},${v - 8},${v - 24})`; ctx.fillRect(x, y, i % 7 === 0 ? 3 : 2, i % 5 === 0 ? 2 : 1); }
  });
}
function makeAsphaltTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#4a4740'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(28,26,22,0.34)'; ctx.fillRect(20, 0, 24, s); ctx.fillRect(84, 0, 24, s);
    for (let i = 0; i < 1600; i++) { const v = 50 + Math.floor(hash2(i * 2.3, 4.9) * 44); ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`; ctx.fillRect(hash2(i * 1.9, 7.1) * s, hash2(i * 3.4, 2.2) * s, 2, 2); }
    ctx.fillStyle = 'rgba(196,178,136,0.22)'; ctx.fillRect(0, 0, 12, s); ctx.fillRect(s - 12, 0, 12, s);
    ctx.fillStyle = 'rgba(222,202,130,0.62)'; ctx.fillRect(s / 2 - 2, 14, 4, 44); ctx.fillRect(s / 2 - 2, 84, 4, 34);
  });
}
function makeDirtTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#9c8662'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(98,80,52,0.44)'; ctx.fillRect(20, 0, 26, s); ctx.fillRect(82, 0, 26, s);
    for (let i = 0; i < 1400; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(84,66,42,0.18)' : 'rgba(228,210,170,0.16)'; ctx.fillRect(hash2(i * 3.1, 1.8) * s, hash2(i * 1.4, 7.2) * s, 2, 2); }
  });
}
function makeGravelTex() {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = '#857355'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(54,44,30,0.42)'; ctx.fillRect(0, 0, 5, s); ctx.fillRect(s - 5, 0, 5, s);
    for (let i = 0; i < 500; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(165,148,118,0.28)' : 'rgba(58,48,34,0.24)'; ctx.fillRect(hash2(i * 2.1, 5.2) * s, hash2(i * 4.4, 1.3) * s, 2, 2); }
  });
}
function makeScrubTex() {
  return makeTex(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 16; i++) {
      const x0 = 14 + (i / 16) * 36, h = 16 + hash2(i, 4.2) * 30, lean = (i - 8) * 2.4;
      ctx.strokeStyle = i % 3 === 0 ? '#9c8b5a' : '#5e6238'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x0, 64); ctx.quadraticCurveTo(x0 + lean * 0.4, 64 - h * 0.6, x0 + lean, 64 - h); ctx.stroke();
    }
  }, false);
}
function addWindSway(mat, uTime, amp) {
  mat.customProgramCacheKey = () => 'iq_wind_' + amp;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTime; shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wPh = uTime * 1.25 + instanceMatrix[3].x * 0.14 + instanceMatrix[3].z * 0.11;
        float wAm = max(0.0, transformed.y - 2.0) * ${amp.toFixed(4)};
        transformed.x += sin(wPh) * wAm;
      #endif`);
  };
}
function addRoadRibbon(parent, ax, az, bx, bz, halfW, mat, yOff) {
  const len = Math.hypot(bx - ax, bz - az), segs = Math.max(2, Math.ceil(len / 48));
  const ux = (bx - ax) / len, uz = (bz - az) / len, nx = -uz, nz = ux;
  const pos = [], uvs = [], idx = []; let vIdx = 0, openStrip = false;
  for (let i = 0; i <= segs; i++) {
    const d = (i / segs) * len, cx = ax + ux * d, cz = az + uz * d;
    if (Math.abs(cz - riverCenterZ(cx)) < 18.5) { openStrip = false; continue; }
    pos.push(cx - nx * halfW, GROUND_Y + yOff, cz - nz * halfW, cx + nx * halfW, GROUND_Y + yOff, cz + nz * halfW);
    const vCoord = d / 14; uvs.push(0, vCoord, 1, vCoord);
    if (openStrip) idx.push(vIdx - 2, vIdx, vIdx - 1, vIdx - 1, vIdx, vIdx + 1);
    vIdx += 2; openStrip = true;
  }
  if (idx.length === 0) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals(); parent.add(new THREE.Mesh(geo, mat));
}

export function buildWorld(scene) {
  const colliders = [], targets = [], sectorFlags = [], supplySpots = [];
  const uTime = { value: 0 };

  scene.background = new THREE.Color(0xd2c8b0);
  scene.fog = new THREE.FogExp2(0xd2c8b0, 0.0028);
  for (const ch of scene.children) {
    if (ch.isHemisphereLight) { ch.color.setHex(0xb8cbe0); ch.groundColor.setHex(0x6e5f47); ch.intensity = 1.02; }
    else if (ch.isDirectionalLight) { ch.color.setHex(0xfff0d0); ch.intensity = 1.50; ch.position.set(-140, 76, 65); }
  }

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(540, 22, 12), new THREE.MeshBasicMaterial({ map: makeIraqSkyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(skyDome);

  const arch = createArchitecture(scene, colliders, supplySpots);
  const M = arch.mat;
  M.signs = [
    makeIraqSignMat('سوق', 'MARKET', '#3c352a', '#e8dcc0'),
    makeIraqSignMat('مخبز', 'BAKERY', '#4a3a2c', '#f0e4ca'),
    makeIraqSignMat('وقود', 'FUEL', '#2c4238', '#e6dfc2'),
    makeIraqSignMat('مقهى', 'CAFE', '#3a2d28', '#eedfbe'),
    makeIraqSignMat('إصلاح', 'REPAIR', '#333b3f', '#e5dec6'),
    makeIraqSignMat('صيدلية', 'PHARMACY', '#294036', '#e8f0e4')
  ];
  addWindSway(M.palmFrond, uTime, 0.018);

  const matShoulder = new THREE.MeshLambertMaterial({ map: makeGravelTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const matRoadPaved = new THREE.MeshLambertMaterial({ map: makeAsphaltTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matRoadDirt = new THREE.MeshLambertMaterial({ map: makeDirtTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const terrainTex = makeDesertGroundTex(); terrainTex.repeat.set(12, 12);
  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainTex });
  const scrubMat = new THREE.MeshLambertMaterial({ map: makeScrubTex(), alphaTest: 0.36, side: THREE.DoubleSide });
  const matStripe = new THREE.MeshBasicMaterial({ color: 0xd0c9b6 });
  const matWarnRed = new THREE.MeshBasicMaterial({ color: 0x9c3e32 });
  const matWire = new THREE.LineBasicMaterial({ color: 0x26221c });

  const roadGroup = new THREE.Group();
  for (const r of ROADS) {
    addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4] + 2.0, matShoulder, 0.04);
    addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4], r[5] ? matRoadPaved : matRoadDirt, 0.085);
  }
  scene.add(roadGroup);

  function addFlag(p, fx, fz, col) {
    arch.addBox(p, 2.2, 0.28, 2.2, fx, GROUND_Y - 0.02, fz, M.concDark, true, true, true);
    arch.addBox(p, 1.2, 0.26, 1.2, fx, GROUND_Y + 0.26, fz, M.conc, true, false, true);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 8.2, 6), M.metal); pole.position.set(fx, GROUND_Y + 4.35, fz); pole.userData.dynamic = true; p.add(pole);
    const fg = new THREE.PlaneGeometry(2.1, 1.25, 4, 1); fg.translate(1.05, 0, 0);
    const fm = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })); fm.position.set(fx, GROUND_Y + 7.45, fz); fm.userData.dynamic = true; p.add(fm);
    const bx = [], fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) bx.push(fp.getX(i));
    sectorFlags.push({ mesh: fm, geom: fg, baseX: bx, baseY: GROUND_Y + 0.25, x: fx, z: fz }); return fm;
  }
  function addPoleLine(p, coords) {
    for (let i = 0; i < coords.length; i++) {
      const [x, z] = coords[i];
      arch.addBox(p, 0.22, 8.2, 0.22, x, GROUND_Y, z, M.wood, false, false);
      arch.addBox(p, 2.2, 0.14, 0.14, x, GROUND_Y + 7.45, z, M.wood, false, false);
      if (i > 0) {
        const [px, pz] = coords[i - 1];
        for (const ox of [-0.85, 0.85]) {
          const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(px + ox, GROUND_Y + 7.5, pz), new THREE.Vector3((px + x) * 0.5 + ox, GROUND_Y + 6.5, (pz + z) * 0.5), new THREE.Vector3(x + ox, GROUND_Y + 7.5, z));
          const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(6)), matWire); ln.userData.dynamic = true; p.add(ln);
        }
      }
    }
  }
  function addWreck(p, x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, GROUND_Y, z); g.rotation.y = ry;
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 3.8), M.rust); h.position.y = 0.42;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 1.8), M.carDark); cab.position.set(0, 1.02, 0.1);
    g.add(h, cab); g.userData.dynamic = true; p.add(g); arch.addAO(p, x, z, 3.4, 4.8);
    colliders.push({ minX: x - 1.3, maxX: x + 1.3, minY: GROUND_Y, maxY: GROUND_Y + 1.4, minZ: z - 1.8, maxZ: z + 1.8, hard: true });
  }

  const smokePuffs = [], smkGeo = new THREE.DodecahedronGeometry(1.6, 0), sMat = new THREE.MeshBasicMaterial({ color: 0x262421, transparent: true, opacity: 0.42, depthWrite: false });
  for (const [sx, sz] of [[-34, -46], [282, 32], [435, -52], [-18, -280], [238, -328], [60, 440]]) {
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(smkGeo, sMat.clone()); scene.add(m); smokePuffs.push({ mesh: m, sx, sz, y0: GROUND_Y + 1.6, scale: 1.0, phase: i * 0.25 }); }
  }

  const dCnt = 72, dPos = new Float32Array(dCnt * 3);
  for (let i = 0; i < dCnt; i++) { dPos[i * 3] = (hash2(i, 1.1) - 0.5) * 60; dPos[i * 3 + 1] = GROUND_Y + 0.6 + hash2(i, 5.2) * 10; dPos[i * 3 + 2] = (hash2(i, 8.7) - 0.5) * 60; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xebdcb8, size: 0.24, transparent: true, opacity: 0.48, depthWrite: false }));
  scene.add(dustPts);

  // --- SECTOR 04: OUTPOST ---
  const g04 = new THREE.Group();
  arch.addCommandBunker(g04, -11.5, -30);
  arch.addGuardTower(g04, 11.2, -26.5);
  arch.addBarracks(g04, -22, -39, 6.4, 10.2, 3.7);
  arch.addIraqiHouse(g04, -23.5, -23, 5.6, 5.0, { stories: 1, doorSouth: true, wallMat: M.steel });
  arch.addGasStation(g04, 22, -46, 2);
  for (const [x, z, w, h, d] of [[-2.4, -20, 3.6, 1.0, 0.65], [4.4, -20.5, 3.8, 1.0, 0.65], [-4.2, -41.5, 4.2, 1.05, 0.7], [5.8, -39.5, 3.8, 1.05, 0.7]]) {
    arch.addDestructibleBox(g04, w, h, d, x, GROUND_Y, z, M.sandbag, 90); arch.addAO(g04, x, z, w + 1.8, 2.2);
  }
  for (const [x, z, w, h, d] of [[6.6, -25.0, 1.3, 0.95, 1.0], [7.9, -25.3, 0.9, 0.75, 0.9], [-6.6, -34.2, 1.4, 1.0, 1.1]]) arch.addBox(g04, w, h, d, x, GROUND_Y, z, M.crate, false, true);
  addPoleLine(g04, [[43.5, 12], [43.5, -24], [43.5, -60], [43.5, -96], [43.5, -132], [43.5, -162]]);
  arch.addDestructibleBox(g04, 2.8, 0.96, 0.65, 28, GROUND_Y, -33, M.conc, 160);
  arch.addDestructibleBox(g04, 2.8, 0.96, 0.65, 28, GROUND_Y, -23, M.conc, 160);
  addWreck(g04, -34, -46, 0.52);
  const flagMesh04 = addFlag(g04, 6.2, -31.5, 0x7d3830); supplySpots.push([6.6, -25.0]);
  const sightTargets = [[0, -39], [15, -64], [-18, -102], [24, -148]];
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2c302e, shininess: 30, specular: 0x454a46 });
  for (const [tx, tz] of sightTargets) {
    const pv = new THREE.Group(); pv.position.set(tx, GROUND_Y, tz);
    const po = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), M.wood); po.position.y = 0.47;
    const mat = tMatBase.clone();
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); tr.position.y = 1.25;
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); hd.position.y = 1.82;
    pv.add(po, tr, hd); pv.userData.dynamic = true; g04.add(pv);
    targets.push({ group: pv, mat, x: tx, y: GROUND_Y, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }
  arch.addDistrict(g04, null, 0, -28, 9999);

  // --- FARMSTEAD & HIGHWAY APPROACH ---
  const gFarm = new THREE.Group();
  arch.addIraqiHouse(gFarm, -112, -52, 8.6, 7.2, { stories: 1, doorSouth: true, wallMat: M.barn });
  arch.addIraqiHouse(gFarm, -96, -54, 6.8, 5.4, { stories: 1, doorSouth: false, wallMat: M.sandB });
  arch.addIraqiCompound(gFarm, 88, -55, 16, 14, 1, false, 0, M.sandB, 1);
  arch.addIraqiHouse(gFarm, 114, -93, 9.2, 7.0, { stories: 2, doorSouth: true, awning: true, signIdx: 3, wallMat: M.sandA, seed: 2 });
  arch.addIraqiCompound(gFarm, 138, -56, 16, 14, 2, false, 1, M.sandA, 3);
  arch.addIraqiHouse(gFarm, 142, -93, 8.8, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: 4, wallMat: M.sandDmg, seed: 4 });
  arch.addDestructibleBox(gFarm, 2.8, 0.96, 0.65, 154, GROUND_Y, -69, M.conc, 160);
  arch.addDestructibleBox(gFarm, 2.8, 0.96, 0.65, 154, GROUND_Y, -81, M.conc, 160);
  arch.addDistrict(gFarm, null, 40, -65, 360);
  const cityGround = populateCityGround(scene, arch, colliders, ROADS, SECTORS);

  // --- SECTOR 05 ---
  const g05 = new THREE.Group();
  arch.addIraqiHouse(g05, -242, -129, 6.4, 5.4, { stories: 1, doorSouth: true, wallMat: M.sandB, signIdx: 5 });
  arch.addIraqiHouse(g05, -220, -135, 7.6, 6.2, { stories: 1, doorSouth: true, wallMat: M.sandA, signIdx: 0 });
  arch.addDestructibleBox(g05, 4.2, 1.0, 0.7, -231, GROUND_Y, -118, M.sandbag, 100);
  arch.addDestructibleBox(g05, 3.6, 1.0, 0.7, -239, GROUND_Y, -135, M.sandbag, 100);
  arch.addBox(g05, 1.4, 0.95, 1.1, -229, GROUND_Y, -121, M.crate, false, true);
  addFlag(g05, -235, -125, 0x7d3830); supplySpots.push([-229, -121]);
  const l05 = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 12), M.sandB); l05.position.set(-235, GROUND_Y + 2.5, -125);
  arch.addDistrict(g05, l05, -235, -125, 280);

  // --- AL-KESTREL MEGA-CITY (DENSE IRAQI NEIGHBORHOODS) ---
  const cDefs = [
    // Block A: West Strip (x = 192)
    { cx: 192, cz: -95, items: [
      ['house', 192, -101, 9.4, 6.8, 2, false, true, 0, M.sandA, 1],
      ['house', 192, -89, 8.8, 6.6, 1, true, true, 2, M.sandB, 2]
    ]},
    { cx: 192, cz: -55, items: [
      ['house', 192, -61, 8.6, 6.6, 1, false, true, 3, M.sandB, 3],
      ['house', 192, -49, 9.2, 6.8, 2, true, true, 1, M.sandA, 4]
    ]},
    { cx: 192, cz: -10, items: [
      ['house', 192, -21, 9.6, 7.0, 2, false, true, 4, M.sandA, 5],
      ['comp',  192, -2, 16, 15, 1, false, 0, M.sandB, 6]
    ]},
    { cx: 192, cz: 23, items: [
      ['house', 192, 16, 9.4, 7.0, 2, true, true, 1, M.sandDmg, 7],
      ['house', 192, 30, 9.0, 6.6, 1, true, true, 2, M.sandA, 8]
    ]},
    { cx: 192, cz: 68, items: [
      ['house', 192, 59, 9.4, 6.8, 2, false, true, 0, M.sandA, 9],
      ['comp',  192, 78, 16, 15, 2, true, 3, M.sandB, 10]
    ]},
    { cx: 192, cz: 104, items: [
      ['house', 192, 97, 8.8, 6.6, 1, false, false, -1, M.sandDmg, 11],
      ['house', 192, 111, 9.6, 6.8, 2, true, true, 4, M.sandA, 12]
    ]},
    { cx: 192, cz: 165, items: [
      ['comp',  192, 144, 16, 15, 1, false, 1, M.sandB, 13],
      ['house', 192, 166, 9.2, 7.0, 2, true, true, 0, M.sandA, 14],
      ['comp',  192, 188, 16, 15, 2, true, 2, M.sandDmg, 15]
    ]},

    // Block B: Central-West Core (x = 232)
    { cx: 232, cz: -96, items: [['comp', 232, -96, 18, 15, 2, true, 0, M.sandA, 1]] },
    { cx: 232, cz: -55, items: [['comp', 232, -55, 18, 15, 1, false, 1, M.sandB, 2]] },
    { cx: 232, cz: -14, items: [
      ['house', 225, -21, 9.4, 6.8, 2, false, true, 1, M.sandA, 16],
      ['house', 240, -21, 9.0, 6.6, 1, false, true, 3, M.sandB, 17],
      ['house', 232, -8, 10.2, 7.0, 2, true, true, 0, M.sandDmg, 18]
    ]},
    { cx: 232, cz: 23, items: [
      ['comp',  227, 23, 14, 14, 2, false, 4, M.sandB, 19],
      ['house', 242, 23, 7.2, 10.5, 1, true, true, 2, M.sandA, 20]
    ]},
    { cx: 232, cz: 66, items: [
      ['comp',  227, 66, 14, 14, 2, false, 3, M.sandA, 21],
      ['house', 242, 66, 7.0, 10.0, 1, true, false, -1, M.sandB, 22]
    ]},
    { cx: 232, cz: 104, items: [
      ['comp',  227, 104, 15, 15, 2, true, 2, M.sandA, 23],
      ['house', 242, 104, 7.4, 10.2, 1, false, true, 4, M.sandB, 24]
    ]},
    { cx: 232, cz: 162, items: [
      ['house', 232, 138, 10.2, 6.8, 1, false, true, 0, M.sandB, 25],
      ['comp',  232, 156, 18, 15, 2, true, 4, M.sandA, 26],
      ['comp',  232, 182, 18, 16, 1, true, 1, M.sandDmg, 27]
    ]},

    // Block C: Central-East Core (x = 278)
    { cx: 282, cz: -99, items: [['mosque', 281, -99, false]] },
    { cx: 278, cz: -55, items: [['comp', 278, -55, 18, 15, 2, false, 4, M.sandA, 3]] },
    { cx: 278, cz: -14, items: [
      ['comp',  277, -20, 18, 13, 2, false, 0, M.sandA, 28],
      ['house', 277, -6, 11.0, 6.4, 1, true, true, 2, M.sandB, 29]
    ]},
    { cx: 278, cz: 23, items: [
      ['house', 268, 22, 7.2, 10.0, 1, false, true, 3, M.sandDmg, 30],
      ['comp',  282, 22, 15, 14, 2, true, 1, M.sandA, 31],
      ['wreck', 282, 33, 0.4]
    ]},
    { cx: 278, cz: 66, items: [
      ['house', 268, 66, 7.0, 9.8, 2, true, false, -1, M.sandA, 32],
      ['comp',  282, 66, 15, 14, 1, false, 0, M.sandB, 33]
    ]},
    { cx: 278, cz: 104, items: [
      ['comp',  278, 104, 18, 15, 2, false, 1, M.sandB, 34]
    ]},
    { cx: 278, cz: 162, items: [
      ['house', 277, 138, 10.6, 7.0, 2, false, true, 4, M.sandA, 35],
      ['comp',  278, 156, 18, 15, 1, true, 2, M.sandB, 36],
      ['comp',  278, 182, 18, 16, 2, true, 0, M.sandA, 37]
    ]},

    // Block D: Mid-City District (x = 307..373)
    { cx: 340, cz: -95, items: [
      ['house', 315, -95, 7.8, 11.0, 2, true, true, 0, M.sandDmg, 38],
      ['comp',  334, -95, 16, 15, 1, true, 1, M.sandB, 8],
      ['comp',  359, -95, 16, 15, 2, true, 5, M.sandA, 9]
    ]},
    { cx: 340, cz: -55, items: [
      ['house', 315, -55, 7.8, 10.5, 1, false, true, 1, M.sandA, 39],
      ['comp',  334, -55, 16, 15, 2, false, 2, M.sandA, 6],
      ['comp',  359, -55, 16, 15, 1, false, 0, M.sandB, 7]
    ]},
    { cx: 340, cz: -14, items: [
      ['comp',  320, -15, 17, 15, 2, false, 3, M.sandB, 40],
      ['house', 340, -15, 10.0, 11.0, 1, true, true, 0, M.sandA, 41],
      ['comp',  360, -15, 17, 15, 2, false, 4, M.sandDmg, 42]
    ]},
    { cx: 340, cz: 22, items: [
      ['house', 315, 22, 7.6, 10.2, 2, true, true, 2, M.sandB, 43],
      ['comp',  334, 22, 15, 14, 1, false, 2, M.sandDmg, 18],
      ['comp',  359, 22, 15, 14, 2, false, -1, M.sandA, 19]
    ]},
    { cx: 340, cz: 66, items: [
      ['house', 316, 66, 8.2, 10.2, 2, false, true, 1, M.sandA, 44],
      ['comp',  338, 66, 14, 14, 2, true, 3, M.sandB, 45],
      ['house', 360, 66, 8.8, 6.8, 1, true, false, -1, M.sandDmg, 23]
    ]},
    { cx: 340, cz: 104, items: [
      ['comp',  321, 104, 16, 15, 1, false, 1, M.sandA, 46],
      ['comp',  344, 104, 14, 15, 2, true, 3, M.sandB, 47],
      ['house', 362, 104, 9.2, 11.0, 2, true, true, 0, M.sandDmg, 48]
    ]},
    { cx: 340, cz: 164, items: [
      ['comp',  319, 145, 15, 14, 2, false, 0, M.sandA, 49],
      ['comp',  361, 145, 15, 14, 1, false, 2, M.sandB, 50],
      ['mosque', 342, 162, false],
      ['comp',  319, 184, 15, 15, 1, true, 4, M.sandDmg, 51],
      ['comp',  361, 184, 15, 15, 2, true, 1, M.sandA, 52]
    ]},

    // Block E: East Quarter (x = 387..453)
    { cx: 420, cz: -96, items: [
      ['house', 397, -96, 9.4, 7.6, 2, true, true, 0, M.sandB, 53],
      ['mosque', 420, -98, true],
      ['house', 443, -96, 9.4, 7.6, 1, true, true, 1, M.sandA, 54]
    ]},
    { cx: 420, cz: -55, items: [
      ['house', 394, -55, 7.8, 10.5, 2, false, true, 2, M.sandB, 55],
      ['comp',  414, -55, 17, 15, 2, false, 3, M.sandA, 10],
      ['house', 441, -55, 9.2, 7.4, 1, false, true, 4, M.sandDmg, 11]
    ]},
    { cx: 420, cz: -14, items: [
      ['comp',  398, -15, 16, 15, 2, false, 1, M.sandA, 56],
      ['comp',  421, -15, 16, 15, 1, false, 3, M.sandB, 57],
      ['comp',  443, -15, 14, 15, 2, false, 0, M.sandDmg, 58]
    ]},
    { cx: 420, cz: 22, items: [
      ['house', 395, 22, 9.4, 11.0, 2, true, true, 4, M.sandB, 59],
      ['comp',  417, 22, 16, 15, 1, false, 0, M.sandA, 26],
      ['wreck', 435, 16, 1.1],
      ['house', 444, 24, 9.0, 10.5, 1, true, true, 2, M.sandB, 60]
    ]},
    { cx: 420, cz: 66, items: [
      ['comp',  399, 66, 16, 15, 2, false, 2, M.sandA, 61],
      ['comp',  421, 66, 15, 15, 1, false, 0, M.sandB, 62],
      ['house', 443, 66, 9.4, 11.0, 2, false, true, 1, M.sandDmg, 63]
    ]},
    { cx: 420, cz: 102, items: [
      ['house', 396, 102, 9.6, 10.6, 1, true, true, 3, M.sandB, 64],
      ['house', 418, 102, 9.0, 7.2, 2, true, true, 1, M.sandB, 27],
      ['comp',  440, 102, 15, 15, 2, true, 4, M.sandA, 65]
    ]},
    { cx: 410, cz: 164, items: [
      ['comp',  399, 148, 16, 15, 1, false, 0, M.sandA, 66],
      ['house', 422, 148, 9.6, 8.0, 2, true, true, 2, M.sandB, 67],
      ['comp',  399, 182, 16, 15, 2, true, 3, M.sandDmg, 68]
    ]},

    // Block F: Far East Quarter (x = 467..533)
    { cx: 500, cz: -95, items: [
      ['comp', 478, -95, 14, 14, 1, true, 0, M.sandB, 69],
      ['comp', 501, -95, 15, 15, 2, true, 1, M.sandA, 14],
      ['gas',  524, -95, 2]
    ]},
    { cx: 500, cz: -55, items: [
      ['house', 475, -55, 8.4, 10.0, 2, false, true, 1, M.sandA, 70],
      ['comp',  496, -55, 15, 14, 1, false, 0, M.sandB, 12],
      ['house', 520, -55, 8.8, 7.2, 2, false, false, -1, M.sandA, 13]
    ]},
    { cx: 500, cz: -14, items: [
      ['comp',  479, -15, 15, 15, 2, false, 2, M.sandB, 71],
      ['comp',  502, -15, 15, 15, 1, false, 0, M.sandA, 72],
      ['house', 523, -15, 9.4, 10.5, 2, false, true, 4, M.sandDmg, 73]
    ]},
    { cx: 500, cz: 22, items: [
      ['comp',  479, 22, 15, 15, 1, true, 1, M.sandA, 74],
      ['comp',  502, 22, 15, 15, 2, true, 3, M.sandB, 75],
      ['house', 523, 22, 9.4, 10.5, 1, true, true, 0, M.sandA, 76]
    ]},
    { cx: 492, cz: 84, items: [
      ['comp',  480, 68, 16, 15, 2, false, 0, M.sandA, 77],
      ['comp',  506, 68, 16, 15, 1, false, 2, M.sandB, 78],
      ['comp',  480, 102, 15, 15, 1, true, 3, M.sandDmg, 79],
      ['house', 505, 102, 9.6, 7.6, 2, true, true, 1, M.sandA, 80]
    ]},

    // East Town Edge (x = 562)
    { cx: 562, cz: -75, items: [
      ['comp',  562, -95, 16, 15, 2, true, 0, M.sandA, 81],
      ['comp',  562, -55, 16, 15, 1, false, 3, M.sandB, 82]
    ]},
    { cx: 562, cz: 4, items: [
      ['house', 562, -16, 9.4, 7.2, 2, true, true, 1, M.sandDmg, 83],
      ['house', 562, 18, 9.0, 6.8, 1, false, false, -1, M.sandA, 84]
    ]}
  ];
  for (const blk of cDefs) {
    const bg = new THREE.Group();
    for (const it of blk.items) {
      if (it[0] === 'comp') arch.addIraqiCompound(bg, it[1], it[2], it[3], it[4], it[5], it[6], it[7], it[8], it[9]);
      else if (it[0] === 'house') arch.addIraqiHouse(bg, it[1], it[2], it[3], it[4], { stories: it[5], doorSouth: it[6], awning: it[7], signIdx: it[8], wallMat: it[9], seed: it[10] });
      else if (it[0] === 'mosque') arch.addMosque(bg, it[1], it[2], it[3]);
      else if (it[0] === 'gas') arch.addGasStation(bg, it[1], it[2], it[3]);
      else if (it[0] === 'wreck') addWreck(bg, it[1], it[2], it[3]);
    }
    const hasMosque = blk.items.some(a => a[0] === 'mosque');
    const lod = new THREE.Mesh(new THREE.BoxGeometry(36, hasMosque ? 11 : 6.2, 28), M.sandA);
    lod.position.set(blk.cx, GROUND_Y + (hasMosque ? 5.5 : 3.1), blk.cz);
    arch.addDistrict(bg, lod, blk.cx, blk.cz, 280);
  }

  const g06Core = new THREE.Group();
  arch.addDestructibleBox(g06Core, 2.8, 0.96, 0.65, 241, GROUND_Y, -66, M.conc, 150);
  arch.addDestructibleBox(g06Core, 2.8, 0.96, 0.65, 270, GROUND_Y, -84, M.conc, 150);
  arch.addBox(g06Core, 1.4, 0.95, 1.1, 242, GROUND_Y, -62, M.crate, false, true);
  addPoleLine(g06Core, [[246, -42], [246, -82], [246, -122], [246, -148], [246, 8], [246, 55], [246, 115]]);
  addFlag(g06Core, 268, -88, 0x9a947c); supplySpots.push([242, -62]);
  arch.addDistrict(g06Core, null, 255, -75, 420);

  // --- SATELLITE IRAQI TOWNS ---
  function addTownCluster(cx, cz, gold = false) {
    const tg = new THREE.Group();
    arch.addIraqiCompound(tg, cx - 24, cz - 20, 17, 14, 2, true, 0, M.sandA, 1);
    arch.addIraqiCompound(tg, cx + 22, cz - 20, 17, 14, 1, true, 1, M.sandB, 2);
    arch.addIraqiCompound(tg, cx - 24, cz + 20, 17, 14, 1, false, 4, M.sandB, 3);
    arch.addIraqiHouse(tg, cx - 46, cz - 14, 9.2, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 3, wallMat: M.sandDmg, seed: 4 });
    arch.addIraqiHouse(tg, cx - 46, cz + 14, 8.8, 6.8, { stories: 1, doorSouth: false, awning: true, signIdx: 5, wallMat: M.sandA, seed: 5 });
    arch.addIraqiHouse(tg, cx + 44, cz - 16, 9.0, 7.0, { stories: 1, doorSouth: true, awning: true, signIdx: 2, wallMat: M.sandB, seed: 6 });
    arch.addIraqiHouse(tg, cx + 2, cz + 24, 9.6, 7.2, { stories: 2, doorSouth: false, awning: true, signIdx: 0, wallMat: M.sandA, seed: 7 });
    arch.addMosque(tg, cx + 24, cz + 22, gold);
    arch.addGasStation(tg, cx, cz - 26, 2);
    const lod = new THREE.Mesh(new THREE.BoxGeometry(82, 7.0, 62), M.sandB); lod.position.set(cx, GROUND_Y + 3.5, cz);
    arch.addDistrict(tg, lod, cx, cz, 280);
  }
  addTownCluster(36, 440, false); addTownCluster(-620, -55, true); addTownCluster(36, -660, false);

  // Roadside highway outposts & distant fuel stations
  const gRoadOut = new THREE.Group();
  arch.addIraqiCompound(gRoadOut, 54, 210, 15, 13, 1, false, 3, M.sandB, 1);
  arch.addIraqiHouse(gRoadOut, 18, 224, 8.6, 6.6, { stories: 2, doorSouth: true, awning: true, signIdx: 0, wallMat: M.sandA, seed: 2 });
  arch.addIraqiCompound(gRoadOut, 56, -246, 15, 13, 2, true, 1, M.sandA, 3);
  arch.addIraqiHouse(gRoadOut, 18, -460, 8.8, 6.8, { stories: 1, doorSouth: false, awning: true, signIdx: 4, wallMat: M.sandDmg, seed: 4 });
  arch.addDistrict(gRoadOut, null, 36, -60, 420);

  const gFuelFar = new THREE.Group(); arch.addGasStation(gFuelFar, 920, -90, 2); arch.addGasStation(gFuelFar, 52, 980, 2);
  arch.addDistrict(gFuelFar, null, 500, 400, 2000);

  // --- INDUSTRIAL ---
  const g07 = new THREE.Group();
  arch.addWarehouse(g07, 192, -315, 13, 17, 5.8); arch.addWarehouse(g07, 229, -315, 13, 17, 5.8);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 22, 8), M.conc); stack.position.set(232, GROUND_Y + 11, -338); g07.add(stack);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 1.4, 8), matWarnRed); band.position.set(232, GROUND_Y + 19.6, -338); g07.add(band);
  colliders.push({ minX: 230.2, maxX: 233.8, minY: GROUND_Y, maxY: GROUND_Y + 22, minZ: -339.8, maxZ: -336.2, hard: true });
  arch.addBox(g07, 2.5, 2.6, 6.0, 207, GROUND_Y, -327, M.rust, true, true); addWreck(g07, 238, -328, 1.1);
  arch.addBox(g07, 1.4, 0.95, 1.1, 204, GROUND_Y, -305, M.crate, false, true);
  addFlag(g07, 210, -315, 0x7d3830); supplySpots.push([204, -305]);
  const l07 = new THREE.Mesh(new THREE.BoxGeometry(30, 6, 20), M.steel); l07.position.set(210, GROUND_Y + 3, -315);
  arch.addDistrict(g07, l07, 210, -315, 280);

  // --- MILITARY BASE ---
  const g08 = new THREE.Group();
  arch.addDestructibleBox(g08, 18, 2.4, 0.65, -62, GROUND_Y, -332, M.conc, 220); arch.addDestructibleBox(g08, 18, 2.4, 0.65, -28, GROUND_Y, -332, M.conc, 220);
  arch.addDestructibleBox(g08, 18, 2.4, 0.65, -62, GROUND_Y, -378, M.conc, 220); arch.addDestructibleBox(g08, 18, 2.4, 0.65, -28, GROUND_Y, -378, M.conc, 220);
  arch.addBox(g08, 0.65, 2.4, 46, -71, GROUND_Y, -355, M.conc); arch.addBox(g08, 0.65, 2.4, 46, -19, GROUND_Y, -355, M.conc);
  arch.addGuardTower(g08, -68, -335); arch.addGuardTower(g08, -22, -375);
  arch.addCommandBunker(g08, -60, -356); arch.addCommandBunker(g08, -30, -356);
  arch.addBarracks(g08, -45, -369, 6.8, 11.2, 3.8);
  arch.addBox(g08, 1.8, 17, 1.8, -56, GROUND_Y, -371, M.metal);
  addWreck(g08, -18, -280, -0.4); arch.addBox(g08, 1.5, 0.95, 1.1, -45, GROUND_Y, -346, M.crate, false, true);
  addFlag(g08, -45, -355, 0x7d3830); supplySpots.push([-45, -346]);
  const l08 = new THREE.Mesh(new THREE.BoxGeometry(48, 4.5, 42), M.conc); l08.position.set(-45, GROUND_Y + 2.2, -355);
  arch.addDistrict(g08, l08, -45, -355, 280);

  // --- AIRFIELD ---
  const g09 = new THREE.Group();
  const rwPlane = new THREE.Mesh(new THREE.PlaneGeometry(210, 18), M.concDark); rwPlane.rotation.x = -Math.PI / 2; rwPlane.position.set(-285, GROUND_Y + 0.06, -345); g09.add(rwPlane);
  for (let rx = -380; rx <= -190; rx += 18) { const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.55), matStripe); dash.rotation.x = -Math.PI / 2; dash.position.set(rx, GROUND_Y + 0.09, -345); g09.add(dash); }
  for (const endX of [-386, -184]) for (let kz = -351; kz <= -339; kz += 3) { const pk = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.2), matStripe); pk.rotation.x = -Math.PI / 2; pk.position.set(endX, GROUND_Y + 0.09, kz); g09.add(pk); }
  arch.addHangar(g09, -276, -314, 15.5, 16, 6.8);
  arch.addControlTower(g09, -248, -314);
  arch.addGasStation(g09, -304, -314, 2);
  arch.addBox(g09, 1.6, 0.95, 1.2, -279, GROUND_Y, -326, M.crate, false, true);
  addFlag(g09, -285, -340, 0x9a947c); supplySpots.push([-279, -326]);
  const l09 = new THREE.Mesh(new THREE.BoxGeometry(26, 6.5, 18), M.steel); l09.position.set(-270, GROUND_Y + 3.2, -314);
  arch.addDistrict(g09, l09, -270, -314, 280);

  // --- WATER & BRIDGES ---
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x3b5c62, specular: 0xb0c2bc, shininess: 48, transparent: true, opacity: 0.86 });
  const rGeo = new THREE.PlaneGeometry(4000, 28, 96, 1); rGeo.rotateX(-Math.PI / 2);
  const rPos = rGeo.attributes.position; for (let i = 0; i < rPos.count; i++) { const wx = rPos.getX(i); rPos.setZ(i, rPos.getZ(i) + riverCenterZ(wx)); rPos.setY(i, -0.2); }
  rGeo.computeVertexNormals(); scene.add(new THREE.Mesh(rGeo, riverMat));
  const pond = new THREE.Mesh(new THREE.CircleGeometry(32, 20), riverMat); pond.rotation.x = -Math.PI / 2; pond.position.set(140, -0.2, 80); scene.add(pond);

  for (const b of BRIDGES) {
    const bm = b.paved ? M.conc : M.wood, dl = (b.halfL - 6) * 2;
    arch.addBox(scene, b.halfW * 2, 0.35, dl, b.x, b.deckY - 0.35, b.z, bm, b.paved, false);
    for (const sgn of [-1, 1]) { const rm = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2, 0.25, 7.6), bm); rm.position.set(b.x, (b.deckY + GROUND_Y) * 0.5 - 0.12, b.z + sgn * (b.halfL - 2.5)); rm.rotation.x = sgn * 0.032; scene.add(rm); }
    arch.addBox(scene, 0.35, 0.72, dl, b.x - b.halfW + 0.15, b.deckY, b.z, b.paved ? M.concDark : M.wood, true, false);
    arch.addBox(scene, 0.35, 0.72, dl, b.x + b.halfW - 0.15, b.deckY, b.z, b.paved ? M.concDark : M.wood, true, false);
  }

  // --- CHUNK STREAMING ---
  const chunks = new Map(), dummy = new THREE.Object3D();
  const scrubGeo = new THREE.PlaneGeometry(1.15, 0.72); scrubGeo.translate(0, 0.34, 0);
  const rockGeo = new THREE.DodecahedronGeometry(1.05, 1);

  function inCityOrPad(x, z) {
    if (x > 155 && x < 582 && z > -140 && z < 230) return true;
    if (x > 74 && x < 160 && z > -106 && z < -42) return true;
    if (Math.hypot(x - 36, z - 440) < 76 || Math.hypot(x + 620, z + 55) < 76 || Math.hypot(x - 36, z + 660) < 76) return true;
    if (x > -130 && x < -84 && z > -70 && z < -36) return true;
    if (Math.abs(x + 285) < 120 && Math.abs(z + 342) < 58) return true;
    for (const s of SECTORS) if (Math.hypot(x - s.x, z - s.z) < s.capR + 18) return true;
    return Math.hypot(x, z) < 20;
  }

  function buildChunk(cx, cz) {
    const grp = new THREE.Group(), ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const nearEdge = Math.hypot(ox, oz) > 1650;
    const nearWater = Math.abs(oz - riverCenterZ(ox)) < 150 || Math.hypot(ox - 140, oz - 80) < 160;
    const segs = (nearEdge || nearWater) ? 16 : 4;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz, h = getTerrainHeight(wx, wz), n = (hash2(wx * 0.07, wz * 0.07) - 0.5) * 0.05;
      pos.setY(i, h);
      const nearRiv = Math.max(0, 1 - Math.abs(wz - riverCenterZ(wx)) / 65);
      c.setRGB(0.66 + n, 0.58 + n, 0.43 + n).lerp(new THREE.Color(0x555c3c), nearRiv * 0.65);
      if (h < -0.4) c.setRGB(0.36 + n, 0.30 + n, 0.22 + n);
      else if (h > 10) c.setRGB(0.60 + n, 0.51 + n, 0.38 + n);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.position.set(ox, 0, oz); grp.add(mesh);

    const palms = [], maxPalms = nearWater ? 44 : 18;
    for (let i = 0; i < maxPalms * 4 && palms.length < maxPalms; i++) {
      const wx = ox + (hash2(cx * 29 + i * 1.9, cz * 17 + 3.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx * 13 + i * 2.7, cz * 31 + 7.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wx) > WORLD_HALF - 180 || Math.abs(wz) > WORLD_HALF - 180) continue;
      if (Math.abs(wz - riverCenterZ(wx)) < 17 || Math.hypot(wx - 140, wz - 80) < 35) continue;
      if (inCityOrPad(wx, wz) || getRoadInfo(wx, wz)[0] < 9.5) continue;
      palms.push([wx, wz, 0.78 + hash2(wx, wz) * 0.55]);
    }
    if (palms.length > 0) {
      const pt = new THREE.InstancedMesh(arch.palmGeos.trunk, M.palmBark, palms.length), pf = new THREE.InstancedMesh(arch.palmGeos.fronds, M.palmFrond, palms.length);
      for (let i = 0; i < palms.length; i++) {
        const [wx, wz, s] = palms[i], rot = hash2(wx, wz) * Math.PI * 2, lean = (hash2(wz, wx) - 0.5) * 0.14;
        dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set(lean, rot, lean * 0.6); dummy.scale.setScalar(s); dummy.updateMatrix();
        pt.setMatrixAt(i, dummy.matrix); pf.setMatrixAt(i, dummy.matrix);
      }
      grp.add(pt, pf);
    }

    const sIM = new THREE.InstancedMesh(scrubGeo, scrubMat, 26);
    for (let i = 0; i < 26; i++) {
      const wx = ox + (hash2(cx * 11 + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 3.7, cz * 9 + 9.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wz - riverCenterZ(wx)) < 18 || getRoadInfo(wx, wz)[0] < 6.5 || inCityOrPad(wx, wz)) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.8 + hash2(wx, wz) * 1.1; dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.setScalar(s); }
      dummy.updateMatrix(); sIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(sIM);

    const rIM = new THREE.InstancedMesh(rockGeo, M.sandDmg, 6);
    for (let i = 0; i < 6; i++) {
      const wx = ox + (hash2(cx * 7 + i * 4.1, cz + 6.3) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 8.2, cz * 5 + 1.9) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wz - riverCenterZ(wx)) < 20 || getRoadInfo(wx, wz)[0] < 7.5 || inCityOrPad(wx, wz)) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.7 + hash2(wx, wz) * 1.3; dummy.position.set(wx, GROUND_Y + 0.3 * s, wz); dummy.rotation.set(i * 0.4, i * 0.9, 0); dummy.scale.set(s * 1.2, s * 0.65, s); }
      dummy.updateMatrix(); rIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(rIM);

    scene.add(grp); return { group: grp, terrainGeo: geo, ox, oz };
  }

  for (let cx = -1; cx <= 2; cx++) for (let cz = -1; cz <= 1; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

  function updateChunks(px, pz) {
    skyDome.position.set(px, 0, pz); dustPts.position.set(px, 0, pz);
    const pcx = Math.round(px / CHUNK_SIZE), pcz = Math.round(pz / CHUNK_SIZE);
    let builtThisFrame = 0;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const cx = pcx + dx, cz = pcz + dz; if (Math.abs(cx) > 10 || Math.abs(cz) > 10) continue;
      const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE, d = Math.hypot(px - ox, pz - oz), k = cx + ',' + cz;
      let ch = chunks.get(k);
      if (!ch && d < 520 && builtThisFrame < 1) { ch = buildChunk(cx, cz); chunks.set(k, ch); builtThisFrame++; }
      if (ch) ch.group.visible = d < 540;
    }
    if (chunks.size > 32) for (const [k, ch] of chunks) if (Math.hypot(px - ch.ox, pz - ch.oz) > 1100) { scene.remove(ch.group); ch.terrainGeo.dispose(); chunks.delete(k); }
    arch.updateDistrictLOD(px, pz);
    cityGround.update(px, pz);
  }

  function updateWorld(time, dt) {
    uTime.value = time; arch.updateDoors(dt);
    for (const sm of smokePuffs) {
      const t = (time * 0.14 + sm.phase) % 1;
      sm.mesh.position.set(sm.sx + t * 14 * sm.scale, sm.y0 + t * 28 * sm.scale, sm.sz - t * 6 * sm.scale);
      sm.mesh.scale.setScalar((0.7 + t * 4.0) * sm.scale); sm.mesh.material.opacity = (1 - t) * 0.42;
    }
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dCnt; i++) { let dx = dArr[i * 3] + dt * 1.1; if (dx > 30) dx = -30; dArr[i * 3] = dx; }
    dustGeo.attributes.position.needsUpdate = true;
    for (const fl of sectorFlags) {
      const fp = fl.geom.attributes.position;
      for (let i = 0; i < fp.count; i++) { const fx0 = fl.baseX[i]; fp.setZ(i, Math.sin(time * 3.8 + fx0 * 2.1) * 0.14 * (fx0 / 2.1)); }
      fp.needsUpdate = true;
    }
    for (const tg of targets) {
      if (tg.downTimer > 0) { tg.downTimer -= dt; tg.group.rotation.x += (-1.38 - tg.group.rotation.x) * Math.min(1, dt * 14); tg.mat.color.setHex(0x8e5c33); }
      else { tg.group.rotation.x += (0 - tg.group.rotation.x) * Math.min(1, dt * 6); tg.mat.color.setHex(0x2c302e); }
    }
  }

  return {
    colliders, queryColliders: arch.queryColliders, targets, updateWorld, updateChunks, getTerrainHeight, getWalkHeight,
    flagMesh: flagMesh04, flagPos: { x: 6.2, z: -31.5, baseY: GROUND_Y + 0.25 },
    sectorFlags, supplySpots, sectors: SECTORS, bridges: BRIDGES, roads: ROADS, riverCenterZ, roadCenterX,
    doors: arch.doors, windows: arch.windows, destructibles: arch.destructibles,
    walkSurfaces: arch.walkSurfaces, ladders: arch.ladders,
    findNearestDoor: arch.findNearestDoor, toggleDoor: arch.toggleDoor,
    hitWindow: arch.hitWindow, damageStructure: arch.damageStructure,
    getFloorHeight: arch.getFloorHeight, arch
  };
}
