import * as THREE from 'three';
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

// Detailed multi-part abandoned sedan geometries (chassis + tinted window cabin, NOT a rusty tin can!)
function makeCarChassisGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(-1.92, 0.24); sh.lineTo(1.92, 0.24); sh.lineTo(1.96, 0.66); sh.lineTo(1.18, 0.78);
  sh.lineTo(0.80, 0.80); sh.lineTo(-1.05, 0.80); sh.lineTo(-1.42, 0.78); sh.lineTo(-1.96, 0.68); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.56, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  geo.translate(0, 0, -0.78); geo.rotateY(Math.PI / 2); geo.computeVertexNormals(); return geo;
}
function makeCarCabinGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(-1.12, 0.78); sh.lineTo(1.06, 0.78); sh.lineTo(0.68, 1.24); sh.lineTo(-0.76, 1.24); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.34, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  geo.translate(0, 0, -0.67); geo.rotateY(Math.PI / 2); geo.computeVertexNormals(); return geo;
}
function makeJerseyGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(-0.34, 0); sh.lineTo(0.34, 0); sh.lineTo(0.28, 0.25); sh.lineTo(0.14, 0.96); sh.lineTo(-0.14, 0.96); sh.lineTo(-0.28, 0.25); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 2.5, bevelEnabled: false }); geo.translate(0, 0, -1.25); geo.computeVertexNormals(); return geo;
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
  const matFlame = new THREE.MeshBasicMaterial({ color: 0xff8f2b, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });

  const roadGroup = new THREE.Group();
  for (const r of ROADS) {
    addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4] + 2.0, matShoulder, 0.04);
    addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4], r[5] ? matRoadPaved : matRoadDirt, 0.085);
  }
  scene.add(roadGroup);

  // Flagpole ALWAYS sits on a real concrete plinth base (never sticks straight out of bare dirt!)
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
    const h = new THREE.Mesh(makeCarChassisGeo(), M.rust);
    const c = new THREE.Mesh(makeCarCabinGeo(), M.cabGlass);
    g.add(h, c); g.userData.dynamic = true; p.add(g); arch.addAO(p, x, z, 3.4, 4.8);
    colliders.push({ minX: x - 1.3, maxX: x + 1.3, minY: GROUND_Y, maxY: GROUND_Y + 1.4, minZ: z - 1.8, maxZ: z + 1.8, hard: true });
  }

  const smokePuffs = [], fireFlames = [];
  const smkGeo = new THREE.DodecahedronGeometry(1.4, 0), sMat = new THREE.MeshBasicMaterial({ color: 0x262421, transparent: true, opacity: 0.42, depthWrite: false });
  const flameGeo = new THREE.ConeGeometry(0.28, 0.72, 5);
  function addSmokeSource(sx, sz, y0 = GROUND_Y + 1.6, scale = 1.0) {
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(smkGeo, sMat.clone()); scene.add(m); smokePuffs.push({ mesh: m, sx, sz, y0, scale, phase: i * 0.25 }); }
  }
  for (const [sx, sz] of [[-34, -46], [282, 32], [435, -52], [-18, -280], [238, -328], [60, 440]]) addSmokeSource(sx, sz);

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

  // --- FARMSTEAD ---
  const gFarm = new THREE.Group();
  arch.addIraqiHouse(gFarm, -112, -52, 8.6, 7.2, { stories: 1, doorSouth: true, wallMat: M.barn });
  arch.addIraqiHouse(gFarm, -96, -54, 6.8, 5.4, { stories: 1, doorSouth: false, wallMat: M.sandB });
  arch.addDistrict(gFarm, null, -104, -53, 320);

  // --- SECTOR 05 ---
  const g05 = new THREE.Group();
  arch.addIraqiHouse(g05, -242, -129, 6.4, 5.4, { stories: 1, doorSouth: true, wallMat: M.sandB, signIdx: 5 });
  arch.addDestructibleBox(g05, 4.2, 1.0, 0.7, -231, GROUND_Y, -118, M.sandbag, 100);
  arch.addDestructibleBox(g05, 3.6, 1.0, 0.7, -239, GROUND_Y, -135, M.sandbag, 100);
  arch.addBox(g05, 1.4, 0.95, 1.1, -229, GROUND_Y, -121, M.crate, false, true);
  addFlag(g05, -235, -125, 0x7d3830); supplySpots.push([-229, -121]);
  const l05 = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 9), M.sandB); l05.position.set(-235, GROUND_Y + 2.5, -125);
  arch.addDistrict(g05, l05, -235, -125, 220);

  // --- DENSE CORNER-TO-CORNER AL-KESTREL IRAQ MEGA-CITY (Tracked exact blocks for zero out-of-city clutter!) ---
  const builtBoxes = [];
  const cityBlocks = []; // tracks exact populated block bounds [x0, z0, x1, z1]
  const laundrySpans = []; // real building-to-building laundry spans!

  function addBlockSub(xMin, zMin, xMax, zMax, seed, special = null) {
    const bg = new THREE.Group(), cx = (xMin + xMax) * 0.5, cz = (zMin + zMax) * 0.5;
    const bw = xMax - xMin, bd = zMax - zMin;
    cityBlocks.push([xMin - 4, zMin - 4, xMax + 4, zMax + 4]);

    if (special === 'coreNW') {
      arch.addIraqiCompound(bg, 232, -96, 18, 15, 2, true, 0, M.sandA, seed);
      arch.addIraqiHouse(bg, 218, -89, 7.0, 6.2, { stories: 1, doorSouth: true, awning: true, signIdx: 4, wallMat: M.sandB, seed: seed + 1 });
      builtBoxes.push([214, 243, -105, -83]);
    } else if (special === 'coreSW') {
      arch.addIraqiCompound(bg, 228, -55, 16, 14, 1, false, 1, M.sandB, seed);
      arch.addIraqiHouse(bg, 220, -61, 6.8, 5.8, { stories: 2, doorSouth: false, awning: true, signIdx: 0, wallMat: M.sandA, seed: seed + 2 });
      builtBoxes.push([215, 239, -67, -45]);
    } else if (special === 'coreNE') {
      arch.addMosque(bg, 281, -99, false);
      arch.addIraqiHouse(bg, 267, -102, 7.2, 6.0, { stories: 1, doorSouth: true, signIdx: 5, wallMat: M.sandB, seed });
      builtBoxes.push([263, 294, -106, -92]);
    } else if (special === 'coreSE') {
      arch.addIraqiCompound(bg, 278, -55, 18, 15, 2, false, 4, M.sandA, seed);
      arch.addIraqiHouse(bg, 266, -49, 6.8, 5.8, { stories: 1, doorSouth: true, awning: true, signIdx: 2, wallMat: M.sandB, seed: seed + 1 });
      builtBoxes.push([262, 289, -65, -44]);
    } else if (special === 'mosque') {
      arch.addMosque(bg, cx, cz, seed % 2 === 0);
      builtBoxes.push([cx - 8, cx + 10, cz - 7, cz + 7]);
    } else if (special === 'gas') {
      arch.addGasStation(bg, cx, cz, 2);
      arch.addIraqiHouse(bg, cx - 12, cz, 7.4, 6.2, { stories: 1, doorSouth: true, signIdx: 2, wallMat: M.sandB, seed });
      builtBoxes.push([cx - 17, cx + 8, cz - 7, cz + 7]);
    } else {
      const wallMats = [M.sandA, M.sandB, M.sandDmg];
      const hw = Math.min(9.2, (bw - 4.2) * 0.5), hd = Math.min(7.6, (bd - 4.2) * 0.5);
      const cols = bw > 22 ? [-1, 1] : [0], rows = bd > 19 ? [-1, 1] : [0];
      let idx = 0;
      const hCenters = [];
      for (const rx of cols) for (const rz of rows) {
        const hx = cx + rx * (bw * 0.25 + 0.6), hz = cz + rz * (bd * 0.25 + 0.6), s = seed + idx * 3;
        const isTwo = (s % 4 === 0) && hw >= 8.0 && hd >= 6.8, isDmg = (s % 7 === 3), dSouth = rz >= 0 ? false : true;
        const wm = isDmg ? M.sandDmg : wallMats[s % 2];
        if (idx === 0 && bw > 24 && bd > 20) {
          const cw = Math.min(14, bw * 0.46), cd = Math.min(12.5, bd * 0.46);
          arch.addIraqiCompound(bg, hx, hz, cw, cd, isTwo ? 2 : 1, dSouth, s % 5 === 0 ? (s % 6) : -1, wm, s);
          builtBoxes.push([hx - cw * 0.55, hx + cw * 0.55, hz - cd * 0.55, hz + cd * 0.55]);
        } else {
          arch.addIraqiHouse(bg, hx, hz, hw, hd, { stories: isTwo ? 2 : 1, doorSouth: dSouth, damaged: isDmg, awning: !isDmg && (s % 3 === 0), signIdx: (!isDmg && s % 2 === 0) ? (s % 6) : -1, wallMat: wm, seed: s });
          builtBoxes.push([hx - hw * 0.58, hx + hw * 0.58, hz - hd * 0.58, hz + hd * 0.58]);
        }
        hCenters.push([hx, hz, hw, hd]); idx++;
      }
      // Hang laundry ONLY between two real opposite houses inside the same block!
      if (hCenters.length >= 2 && seed % 2 === 0) {
        const a = hCenters[0], b = hCenters[1];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 22) laundrySpans.push([[a[0], a[1]], [b[0], b[1]]]);
      }
      if (cols.length > 1) {
        arch.addDestructibleBox(bg, 3.0, 1.9, 0.32, cx, GROUND_Y, cz - bd * 0.44, M.sandB, 110);
        arch.addDestructibleBox(bg, 3.0, 1.9, 0.32, cx, GROUND_Y, cz + bd * 0.44, M.sandB, 110);
      }
    }

    const lod = new THREE.Group();
    const lMain = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.84, special === 'mosque' ? 9.5 : 5.4, bd * 0.84), M.sandA);
    lMain.position.set(cx, GROUND_Y + 2.7, cz); lod.add(lMain);
    if (special === 'mosque' || special === 'coreNE') { const lm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 19, 2.6), M.sandA); lm.position.set(cx + 6, GROUND_Y + 9.5, cz - 3); lod.add(lm); }
    arch.addDistrict(bg, lod, cx, cz, 165);
  }

  addBlockSub(183, -107, 203, -83, 1); addBlockSub(218, -107, 247, -83, 2, 'coreNW'); addBlockSub(263, -107, 293, -83, 3, 'coreNE');
  addBlockSub(308, -107, 339, -83, 4); addBlockSub(343, -107, 373, -83, 5);
  addBlockSub(388, -107, 419, -83, 6, 'mosque'); addBlockSub(423, -107, 453, -83, 7);
  addBlockSub(468, -107, 499, -83, 8); addBlockSub(503, -107, 533, -83, 9, 'gas');
  addBlockSub(183, -67, 203, -43, 10); addBlockSub(218, -67, 247, -43, 11, 'coreSW'); addBlockSub(263, -67, 293, -43, 12, 'coreSE');
  addBlockSub(308, -67, 339, -43, 13); addBlockSub(343, -67, 373, -43, 14);
  addBlockSub(388, -67, 419, -43, 15); addBlockSub(423, -67, 453, -43, 16);
  addBlockSub(468, -67, 499, -43, 17); addBlockSub(503, -67, 533, -43, 18);
  addBlockSub(218, -27, 247, -2, 19); addBlockSub(263, -27, 293, -2, 20);
  addBlockSub(308, -27, 339, -2, 21); addBlockSub(343, -27, 373, -2, 22);
  addBlockSub(388, -27, 419, -2, 23); addBlockSub(423, -27, 453, -2, 24);
  addBlockSub(218, 12, 247, 37, 25);  addBlockSub(263, 12, 293, 37, 26);
  addBlockSub(308, 12, 339, 37, 27);  addBlockSub(343, 12, 373, 37, 28);
  addBlockSub(388, 12, 419, 37, 29);  addBlockSub(423, 12, 453, 37, 30);
  addBlockSub(218, 53, 247, 78, 31);  addBlockSub(263, 53, 293, 78, 32);
  addBlockSub(308, 53, 339, 78, 33);  addBlockSub(343, 53, 373, 78, 34);
  addBlockSub(388, 53, 419, 78, 35);  addBlockSub(423, 53, 453, 78, 36);
  addBlockSub(218, 92, 247, 117, 37); addBlockSub(263, 92, 293, 117, 38);
  addBlockSub(308, 92, 339, 117, 39); addBlockSub(343, 92, 373, 117, 40);
  addBlockSub(218, 133, 247, 163, 41); addBlockSub(263, 133, 293, 163, 42);
  addBlockSub(308, 133, 339, 163, 43); addBlockSub(343, 133, 373, 163, 44, 'mosque');
  addBlockSub(218, 169, 247, 197, 45); addBlockSub(263, 169, 293, 197, 46);

  // --- CLEAN, WALK-THROUGH, INSIDE-CITY CLUTTER (ZERO Black Slabs, ZERO Outside-City Scatter!) ---
  const cityFiller = new THREE.Group();
  const dmy = new THREE.Object3D();
  function inBuildingBox(x, z) {
    for (let i = 0; i < builtBoxes.length; i++) {
      const b = builtBoxes[i];
      if (x > b[0] - 0.8 && x < b[1] + 0.8 && z > b[2] - 0.8 && z < b[3] + 0.8) return true;
    }
    return false;
  }
  function insidePopulatedCity(x, z) {
    for (let i = 0; i < cityBlocks.length; i++) {
      const b = cityBlocks[i];
      if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return true;
    }
    return false;
  }

  const carsTan = [], carsBlue = [], carsWhite = [], jerseys = [], sandbags = [];
  const barrelsOlive = [], barrelsRed = [], fireBarrels = [], dumpsters = [], tables = [], pallets = [], rubble = [], pipes = [], tires = [];

  for (let gx = 180; gx <= 532; gx += 10) {
    for (let gz = -112; gz <= 198; gz += 10) {
      const jx = gx + (hash2(gx, gz) - 0.5) * 4.0, jz = gz + (hash2(gz, gx) - 0.5) * 4.0;
      // STRICTLY inside populated city blocks/sidewalks (NEVER outside in empty desert!)
      if (!insidePopulatedCity(jx, jz)) continue;
      if (Math.hypot(jx - 268, jz + 88) < 9 || Math.hypot(jx - 242, jz + 62) < 7) continue;
      if (inBuildingBox(jx, jz)) continue;
      const [rd, , hw] = getRoadInfo(jx, jz);
      if (rd < hw + 0.7) continue; // keep driving lanes wide open for Cars & Tanks!

      const r = hash2(jx * 1.3, jz * 2.1);
      const isSidewalk = rd < hw + 3.0;
      if (isSidewalk) {
        const rot = (Math.abs(jx - 255) < 10 || Math.abs(jx - 210) < 10 || Math.abs(jx - 300) < 10 || Math.abs(jx - 380) < 10 || Math.abs(jx - 460) < 10) ? 0 : Math.PI / 2;
        if (r < 0.14) carsTan.push([jx, jz, rot]);
        else if (r < 0.25) carsBlue.push([jx, jz, rot]);
        else if (r < 0.33) carsWhite.push([jx, jz, rot]);
        else if (r < 0.45) jerseys.push([jx, jz, rot + Math.PI / 2]);
        else if (r < 0.56) dumpsters.push([jx, jz, rot]);
        else if (r < 0.68) tables.push([jx, jz, rot]);
        else if (r < 0.79) barrelsOlive.push([jx, jz, 0]);
        else if (r < 0.87) {
          barrelsRed.push([jx, jz, 0]);
          if (fireBarrels.length < 8 && r > 0.83) fireBarrels.push([jx, jz]);
        } else pallets.push([jx, jz, rot]);
      } else {
        // Walk-through alley & courtyard details (ZERO black scaffold walls!)
        if (r < 0.22) rubble.push([jx, jz, r * 6]);
        else if (r < 0.38) barrelsOlive.push([jx, jz, 0]);
        else if (r < 0.48) { barrelsRed.push([jx, jz, 0]); if (fireBarrels.length < 8 && r > 0.44) fireBarrels.push([jx, jz]); }
        else if (r < 0.64) pallets.push([jx, jz, r * 3]);
        else if (r < 0.76) sandbags.push([jx, jz, (r * 4 > 2 ? 0 : Math.PI / 2)]);
        else if (r < 0.88) pipes.push([jx, jz, r * 3]);
        else tires.push([jx, jz, r * 6]);
      }
    }
  }

  // Clean L-bracket streetlights strictly along built boulevards (avoiding road intersections!)
  const lightSpots = [];
  for (let lx = 190; lx <= 520; lx += 32) {
    if (Math.abs(lx - 210) < 9 || Math.abs(lx - 255) < 9 || Math.abs(lx - 300) < 9 || Math.abs(lx - 380) < 9 || Math.abs(lx - 460) < 9) continue;
    lightSpots.push([lx, -68.8, 1]);
    lightSpots.push([lx, -81.2, -1]);
  }
  for (let lz = -100; lz <= 185; lz += 32) {
    if (Math.abs(lz + 75) < 10 || Math.abs(lz + 35) < 9 || Math.abs(lz - 45) < 9 || Math.abs(lz - 125) < 9) continue;
    lightSpots.push([248.8, lz, 2]);
    lightSpots.push([261.2, lz, -2]);
  }
  if (lightSpots.length > 0) {
    const pIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 6.0, 6), M.metal, lightSpots.length);
    const armIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), M.metal, lightSpots.length);
    const headIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.12, 0.24), M.lamp, lightSpots.length);
    for (let i = 0; i < lightSpots.length; i++) {
      const [x, z, dir] = lightSpots[i];
      dmy.position.set(x, GROUND_Y + 3.0, z); dmy.rotation.set(0, 0, 0); dmy.scale.setScalar(1); dmy.updateMatrix(); pIM.setMatrixAt(i, dmy.matrix);
      const ax = dir === 2 ? 0.65 : (dir === -2 ? -0.65 : 0), az = dir === 1 ? -0.65 : (dir === -1 ? 0.65 : 0);
      dmy.position.set(x + ax, GROUND_Y + 5.95, z + az); dmy.rotation.set(0, Math.abs(dir) === 1 ? Math.PI / 2 : 0, 0); dmy.updateMatrix(); armIM.setMatrixAt(i, dmy.matrix);
      dmy.position.set(x + ax * 1.8, GROUND_Y + 5.88, z + az * 1.8); dmy.updateMatrix(); headIM.setMatrixAt(i, dmy.matrix);
    }
    cityFiller.add(pIM, armIM, headIM);
  }

  function addInst(geo, m, arr, yOff, sx = 1, sy = 1, sz = 1) {
    if (arr.length === 0) return;
    const im = new THREE.InstancedMesh(geo, m, arr.length);
    for (let i = 0; i < arr.length; i++) {
      dmy.position.set(arr[i][0], GROUND_Y + yOff, arr[i][1]);
      dmy.rotation.set(0, arr[i][2] || 0, 0); dmy.scale.set(sx, sy, sz); dmy.updateMatrix(); im.setMatrixAt(i, dmy.matrix);
    }
    cityFiller.add(im);
  }

  // Real 3-part abandoned sedans (body + contrasting tinted cabin windows + 4 wheels!)
  const carChGeo = makeCarChassisGeo(), carCabGeo = makeCarCabinGeo();
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10); wheelGeo.rotateZ(Math.PI / 2);
  function addCars(arr, bodyMat) {
    if (arr.length === 0) return;
    addInst(carChGeo, bodyMat, arr, 0.04);
    addInst(carCabGeo, M.cabGlass, arr, 0.04);
    const wIM = new THREE.InstancedMesh(wheelGeo, M.carDark, arr.length * 4); let wi = 0;
    for (const [cx, cz, ry] of arr) {
      const s = Math.sin(ry), c = Math.cos(ry);
      for (const [lx, lz] of [[-0.82, -1.18], [0.82, -1.18], [-0.82, 1.18], [0.82, 1.18]]) {
        dmy.position.set(cx + c * lx + s * lz, GROUND_Y + 0.32, cz - s * lx + c * lz);
        dmy.rotation.set(0, ry, 0); dmy.scale.setScalar(1); dmy.updateMatrix(); wIM.setMatrixAt(wi++, dmy.matrix);
      }
    }
    cityFiller.add(wIM);
  }
  addCars(carsTan, M.carTan); addCars(carsBlue, M.carBlue); addCars(carsWhite, M.carWhite);

  // Ribbed painted oil drums + burning fire barrels (with flames & rising smoke!)
  addInst(new THREE.CylinderGeometry(0.33, 0.33, 0.94, 10), M.barrelOlive, barrelsOlive, 0.47);
  addInst(new THREE.CylinderGeometry(0.33, 0.33, 0.94, 10), M.barrelRed, barrelsRed, 0.47);
  for (const [fx, fz] of fireBarrels) {
    const fl = new THREE.Mesh(flameGeo, matFlame);
    fl.position.set(fx, GROUND_Y + 1.15, fz); cityFiller.add(fl);
    fireFlames.push(fl);
    addSmokeSource(fx, fz, GROUND_Y + 1.35, 0.42);
  }

  addInst(makeJerseyGeo(), M.conc, jerseys, 0);
  addInst(new THREE.BoxGeometry(2.4, 0.85, 0.6), M.sandbag, sandbags, 0.42);
  addInst(new THREE.BoxGeometry(1.6, 1.1, 1.1), M.steel, dumpsters, 0.55);
  addInst(new THREE.BoxGeometry(1.8, 0.82, 0.9), M.wood, tables, 0.41);
  addInst(new THREE.BoxGeometry(1.25, 0.72, 1.1), M.crate, pallets, 0.36);
  addInst(new THREE.BoxGeometry(1.8, 0.22, 1.3), M.sandDmg, rubble, 0.11); // flat low rubble never blocks shots!
  const pipeGeo = new THREE.CylinderGeometry(0.30, 0.30, 2.4, 8); pipeGeo.rotateZ(Math.PI / 2);
  addInst(pipeGeo, M.conc, pipes, 0.30);
  const tireGeo = new THREE.TorusGeometry(0.32, 0.12, 6, 10); tireGeo.rotateX(Math.PI / 2);
  addInst(tireGeo, M.carDark, tires, 0.14);

  // Laundry hung strictly between opposite house walls inside blocks!
  const clothCols = [0xc9be9e, 0x7c4536, 0x4b6373, 0xb59c67];
  for (let i = 0; i < laundrySpans.length; i++) {
    const [a, b] = laundrySpans[i];
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], GROUND_Y + 4.9, a[1]), new THREE.Vector3((a[0] + b[0]) * 0.5, GROUND_Y + 4.2, (a[1] + b[1]) * 0.5), new THREE.Vector3(b[0], GROUND_Y + 4.9, b[1]));
    cityFiller.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(5)), matWire));
    for (let k = 1; k <= 3; k++) {
      const pt = curve.getPoint(k * 0.25);
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.72), new THREE.MeshLambertMaterial({ color: clothCols[(i + k) & 3], side: THREE.DoubleSide }));
      cl.position.set(pt.x, pt.y - 0.35, pt.z); cityFiller.add(cl);
    }
  }
  scene.add(cityFiller);

  // Sequential unbroken power line running straight down x=246.5 sidewalk!
  const g06Core = new THREE.Group();
  arch.addDestructibleBox(g06Core, 2.8, 0.96, 0.65, 241, GROUND_Y, -66, M.conc, 150);
  arch.addDestructibleBox(g06Core, 2.8, 0.96, 0.65, 270, GROUND_Y, -84, M.conc, 150);
  arch.addBox(g06Core, 1.4, 0.95, 1.1, 242, GROUND_Y, -62, M.crate, false, true);
  addPoleLine(g06Core, [[246.5, -148], [246.5, -120], [246.5, -86], [246.5, -42], [246.5, -6], [246.5, 38], [246.5, 80], [246.5, 122], [246.5, 166]]);
  // Fortified sandbag perimeter around Sector 06 Flag Plinth (268, -88)
  arch.addDestructibleBox(g06Core, 3.6, 0.85, 0.6, 268, GROUND_Y, -91.5, M.sandbag, 90);
  arch.addDestructibleBox(g06Core, 3.6, 0.85, 0.6, 268, GROUND_Y, -84.5, M.sandbag, 90);
  addFlag(g06Core, 268, -88, 0x9a947c); supplySpots.push([242, -62]);
  arch.addDistrict(g06Core, null, 255, -75, 420);

  // --- 3 SATELLITE IRAQI TOWNS + OUTER FUEL STATIONS ---
  function addTownCluster(cx, cz, gold = false) {
    const tg = new THREE.Group();
    arch.addIraqiCompound(tg, cx - 22, cz - 18, 17, 14, 2, true, 0, M.sandA, 1);
    arch.addIraqiCompound(tg, cx + 22, cz - 18, 17, 14, 1, true, 1, M.sandB, 2);
    arch.addIraqiCompound(tg, cx - 22, cz + 18, 17, 14, 1, false, 4, M.sandB, 3);
    arch.addMosque(tg, cx + 24, cz + 20, gold);
    arch.addGasStation(tg, cx, cz - 24, 2);
    const lod = new THREE.Mesh(new THREE.BoxGeometry(58, 6.5, 52), M.sandB); lod.position.set(cx, GROUND_Y + 3.2, cz);
    arch.addDistrict(tg, lod, cx, cz, 240);
  }
  addTownCluster(36, 440, false); addTownCluster(-620, -55, true); addTownCluster(36, -660, false);
  const gFuelFar = new THREE.Group(); arch.addGasStation(gFuelFar, 920, -90, 2); arch.addGasStation(gFuelFar, 52, 980, 2);
  arch.addDistrict(gFuelFar, null, 500, 400, 2000);

  // --- SECTOR 07: INDUSTRIAL ---
  const g07 = new THREE.Group();
  arch.addWarehouse(g07, 192, -315, 13, 17, 5.8); arch.addWarehouse(g07, 229, -315, 13, 17, 5.8);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 22, 8), M.conc); stack.position.set(232, GROUND_Y + 11, -338); g07.add(stack);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 1.4, 8), matWarnRed); band.position.set(232, GROUND_Y + 19.6, -338); g07.add(band);
  colliders.push({ minX: 230.2, maxX: 233.8, minY: GROUND_Y, maxY: GROUND_Y + 22, minZ: -339.8, maxZ: -336.2, hard: true });
  arch.addBox(g07, 2.5, 2.6, 6.0, 207, GROUND_Y, -327, M.rust, true, true); addWreck(g07, 238, -328, 1.1);
  arch.addBox(g07, 1.4, 0.95, 1.1, 204, GROUND_Y, -305, M.crate, false, true);
  addFlag(g07, 210, -315, 0x7d3830); supplySpots.push([204, -305]);
  const l07 = new THREE.Mesh(new THREE.BoxGeometry(30, 6, 20), M.steel); l07.position.set(210, GROUND_Y + 3, -315);
  arch.addDistrict(g07, l07, 210, -315, 260);

  // --- SECTOR 08: MILITARY BASE ---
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
  arch.addDistrict(g08, l08, -45, -355, 260);

  // --- SECTOR 09: AIRFIELD ---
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
    if (x > 160 && x < 565 && z > -140 && z < 230) return true;
    if (Math.hypot(x - 36, z - 440) < 62 || Math.hypot(x + 620, z + 55) < 62 || Math.hypot(x - 36, z + 660) < 62) return true;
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

  for (let cx = -1; cx <= 2; cx++) for (let cz = -1; cz <= 0; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

  function updateChunks(px, pz) {
    skyDome.position.set(px, 0, pz); dustPts.position.set(px, 0, pz);
    cityFiller.visible = Math.hypot(px - 340, pz - 35) < 420;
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
  }

  function updateWorld(time, dt) {
    uTime.value = time; arch.updateDoors(dt);
    for (let i = 0; i < fireFlames.length; i++) {
      const f = fireFlames[i], sc = 0.8 + Math.sin(time * 14 + i * 2.1) * 0.25;
      f.scale.set(sc, 0.85 + Math.cos(time * 18 + i) * 0.35, sc);
    }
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
