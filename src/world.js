import * as THREE from 'three';

export const WORLD_HALF = 2000;
export const CHUNK_SIZE = 200;
const GROUND_Y = 1.2;

export function roadCenterX(z) { return 6 + Math.sin(z * 0.016) * 12; }
export function riverCenterZ(x) { return -195 + Math.sin(x * 0.004) * 38; }

const ROADS = [
  [36, 1750, 36, -75, 5.2, 1], [36, -75, 36, -1750, 5.2, 1],
  [12, -28, 36, -28, 3.4, 0],
  [-1750, -75, 36, -75, 4.8, 1], [36, -75, 1750, -75, 4.8, 1],
  [195, -115, 315, -115, 3.8, 1], [195, -35, 315, -35, 3.8, 1],
  [210, -35, 210, -115, 3.8, 1], [300, -35, 300, -115, 3.8, 1],
  [255, -18, 255, -292, 4.4, 1],
  [-45, -292, 255, -292, 4.6, 1], [-45, -292, -45, -332, 4.2, 1],
  [-285, -392, 255, -392, 4.4, 1], [255, -292, 255, -392, 4.2, 1],
  [-45, -378, -45, -392, 4.0, 1], [-285, -355, -285, -392, 4.2, 1],
  [-18, -28, -140, -90, 3.2, 0], [-140, -90, -235, -125, 3.2, 0],
  [-235, -125, -255, -200, 3.2, 0], [-255, -200, -255, -314, 3.4, 0]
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
  { id: '06', name: 'CITY', x: 255, z: -75, fx: 268, fz: -88, capR: 26, initCap: 0.0, initOwner: 0, crate: [242, -62],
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

function makeTex(w, h, drawFn, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  drawFn(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyTexture() {
  return makeTex(512, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#3a5d80'); g.addColorStop(0.28, '#6e92ad'); g.addColorStop(0.46, '#aebbc1');
    g.addColorStop(0.51, '#d1d4c6'); g.addColorStop(0.56, '#b7c1b8'); g.addColorStop(1.0, '#5a6354');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    const sg = ctx.createRadialGradient(135, 114, 4, 135, 114, 96);
    sg.addColorStop(0.0, 'rgba(255,248,224,0.95)'); sg.addColorStop(0.22, 'rgba(255,232,186,0.48)'); sg.addColorStop(1.0, 'rgba(255,220,165,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 56; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(235,238,232,0.36)' : 'rgba(176,188,196,0.24)';
      ctx.beginPath(); ctx.ellipse(hash2(i * 3.7, 1.9) * 512, 20 + hash2(i * 2.1, 7.3) * 88, 30 + hash2(i, 4.4) * 60, 4 + hash2(i, 9.1) * 12, 0, 0, Math.PI * 2); ctx.fill();
    }
  }, false);
}
function makeGroundDetailTex() {
  return makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = '#e6e5de'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(175,168,142,0.24)' : 'rgba(202,208,180,0.22)';
      ctx.beginPath(); ctx.ellipse(hash2(i * 4.1, 2.2) * s, hash2(i * 1.9, 6.7) * s, 26 + (i % 20), 18 + (i % 14), i, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 4200; i++) {
      const x = hash2(i * 1.3, 4.1) * s, y = hash2(i * 2.9, 8.7) * s, v = 160 + Math.floor(hash2(x, y) * 88);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 10})`; ctx.fillRect(x, y, i % 7 === 0 ? 3 : 2, i % 5 === 0 ? 2 : 1);
    }
    ctx.fillStyle = 'rgba(110,104,88,0.34)';
    for (let i = 0; i < 95; i++) ctx.fillRect(hash2(i * 8.1, 3.2) * s, hash2(i * 2.4, 9.7) * s, 2, 2);
  });
}
function makeAsphaltTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#3b3e3c'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(18,20,18,0.34)'; ctx.fillRect(20, 0, 24, s); ctx.fillRect(84, 0, 24, s);
    for (let i = 0; i < 2000; i++) { const v = 38 + Math.floor(hash2(i * 2.3, 4.9) * 42); ctx.fillStyle = `rgb(${v},${v},${v - 2})`; ctx.fillRect(hash2(i * 1.9, 7.1) * s, hash2(i * 3.4, 2.2) * s, 2, 2); }
    ctx.strokeStyle = 'rgba(16,17,15,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, 22); ctx.lineTo(42, 34); ctx.lineTo(54, 52); ctx.moveTo(112, 74); ctx.lineTo(88, 92); ctx.stroke();
    ctx.fillStyle = 'rgba(205,204,190,0.42)'; ctx.fillRect(4, 0, 3, s); ctx.fillRect(s - 7, 0, 3, s);
    ctx.fillStyle = 'rgba(218,194,116,0.68)'; ctx.fillRect(s / 2 - 2, 14, 4, 44); ctx.fillRect(s / 2 - 2, 84, 4, 34);
  });
}
function makeDirtTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#7e6c4e'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(72,56,36,0.5)'; ctx.fillRect(20, 0, 26, s); ctx.fillRect(82, 0, 26, s);
    ctx.fillStyle = 'rgba(156,140,104,0.32)'; ctx.fillRect(50, 0, 28, s);
    for (let i = 0; i < 1800; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(56,44,28,0.22)' : 'rgba(208,190,152,0.16)'; ctx.fillRect(hash2(i * 3.1, 1.8) * s, hash2(i * 1.4, 7.2) * s, 2, 2); }
  });
}
function makeGravelShoulderTex() {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = '#5a5241'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(30,28,22,0.55)'; ctx.fillRect(0, 0, 5, s); ctx.fillRect(s - 5, 0, 5, s);
    for (let i = 0; i < 650; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(135,126,104,0.32)' : 'rgba(42,38,30,0.28)'; ctx.fillRect(hash2(i * 2.1, 5.2) * s, hash2(i * 4.4, 1.3) * s, 2, 2); }
  });
}
function makeConcreteTex(base, grime) {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) { ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,252,240,0.06)'; ctx.fillRect(hash2(i * 3.1, 2.2) * s, hash2(i * 1.7, 9.3) * s, 2, 2); }
    ctx.strokeStyle = 'rgba(28,30,26,0.28)'; ctx.lineWidth = 1.5; ctx.strokeRect(1, 1, s - 2, s - 2);
    const g = ctx.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.05)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, grime);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  });
}
function makeMetalTex(base) {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 8) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, 0, 3, s); ctx.fillStyle = 'rgba(255,255,245,0.08)'; ctx.fillRect(x + 3, 0, 2, s); }
    for (let i = 0; i < 65; i++) { ctx.fillStyle = i % 3 === 0 ? 'rgba(105,62,40,0.24)' : 'rgba(20,22,20,0.16)'; ctx.fillRect(hash2(i * 4.2, 2.3) * s, hash2(i, 7.1) * s, 4 + (i % 8), 8 + (i % 18)); }
  });
}
function makeWoodTex(base, dark) {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) { ctx.fillStyle = x % 12 === 0 ? dark : 'rgba(0,0,0,0.1)'; ctx.fillRect(x, 0, 1.5, s); }
    for (let i = 0; i < 240; i++) { ctx.fillStyle = 'rgba(25,18,12,0.22)'; ctx.fillRect(hash2(i * 2.1, 3.3) * s, hash2(i * 5.7, 1.1) * s, 2, 10 + (i % 14)); }
  });
}
function makeBirchBarkTex() {
  return makeTex(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c4c0b4'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) { ctx.fillStyle = i % 3 === 0 ? '#2f2d28' : '#736f63'; ctx.fillRect(hash2(i * 3.1, 1.2) * w, hash2(i * 2.3, 4.1) * h, 8 + (i % 18), 2 + (i % 4)); }
    const g = ctx.createLinearGradient(0, h - 38, 0, h); g.addColorStop(0, 'rgba(42,38,32,0)'); g.addColorStop(1, 'rgba(34,30,24,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, h - 38, w, 38);
  });
}
function makeAwningTex() {
  return makeTex(64, 64, (ctx, s) => {
    for (let x = 0; x < s; x += 16) { ctx.fillStyle = (x / 16) % 2 === 0 ? '#9e8867' : '#6c4939'; ctx.fillRect(x, 0, 16, s); }
  });
}
function makeSandbagTex() {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = '#8b7e62'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) { ctx.fillStyle = '#6f634b'; ctx.fillRect(0, y + 13, s, 3); ctx.fillStyle = '#9c8f73'; ctx.fillRect(0, y, s, 3); const off = (y / 16) % 2 === 0 ? 0 : 16; ctx.fillStyle = '#5e533e'; ctx.fillRect(off + 15, y, 2, 16); ctx.fillRect(off + 47, y, 2, 16); }
  });
}
function makePineBranchCardTex() {
  return makeTex(128, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#382c20'; ctx.fillRect(w / 2 - 2, 14, 4, h - 42);
    for (let row = 0; row < 11; row++) {
      const yBase = 16 + row * 12.2, spread = 16 + Math.pow(row / 10, 0.72) * 44;
      for (const sgn of [-1, 1]) {
        const bLen = spread * (0.68 + hash2(row * 3.1, sgn + 2) * 0.44), droop = 4 + (row / 10) * 9 + hash2(row, sgn * 7) * 5;
        ctx.strokeStyle = '#3b2e21'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(w / 2, yBase); ctx.quadraticCurveTo(w / 2 + sgn * bLen * 0.55, yBase + droop * 0.45, w / 2 + sgn * bLen, yBase + droop); ctx.stroke();
        const clusters = 5 + (row % 4);
        for (let k = 0; k < clusters; k++) {
          const t = (k + 0.5) / clusters, cx = w / 2 + sgn * bLen * t, cy = yBase + droop * t + (hash2(k * 2.1, row * 1.7 + sgn) - 0.5) * 7;
          const lit = hash2(row * 4.2 + k, sgn + 5);
          ctx.fillStyle = lit > 0.65 ? '#3d5230' : (lit > 0.3 ? '#2c3d22' : '#1e2c18');
          ctx.beginPath(); ctx.ellipse(cx, cy, 5 + hash2(row, k * 5.2) * 7, 3 + hash2(k, row * 3.4) * 5, sgn * 0.28, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 === 0 ? '#36492a' : '#24341c'; ctx.beginPath(); ctx.ellipse(w / 2 + (hash2(i, 9) - 0.5) * 14, 10 + i * 3, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  }, false);
}
function makeBirchCrownTex() {
  return makeTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.strokeStyle = '#5c584e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w / 2, h - 8); ctx.lineTo(w / 2 - 6, 48); ctx.moveTo(w / 2, 74); ctx.lineTo(w / 2 + 28, 42); ctx.moveTo(w / 2 - 2, 66); ctx.lineTo(w / 2 - 30, 38); ctx.stroke();
    for (let i = 0; i < 55; i++) {
      const ang = hash2(i * 3.1, 2.2) * Math.PI * 2, rad = 10 + hash2(i * 1.9, 7.1) * 38, sh = hash2(i, 5.4);
      ctx.fillStyle = sh > 0.72 ? '#7f7844' : (sh > 0.42 ? '#4d5d33' : '#354524');
      ctx.beginPath(); ctx.ellipse(w / 2 + Math.cos(ang) * rad * 1.1, 54 + Math.sin(ang) * rad * 0.85, 7 + (i % 7), 5 + (i % 5), ang, 0, Math.PI * 2); ctx.fill();
    }
  }, false);
}
function makeShrubCardTex() {
  return makeTex(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) { ctx.fillStyle = i % 3 === 0 ? '#4d5932' : (i % 2 === 0 ? '#374525' : '#28341b'); ctx.beginPath(); ctx.ellipse(14 + hash2(i * 2.1, 3.3) * 36, 18 + hash2(i * 1.4, 7.8) * 38, 6 + (i % 5), 4 + (i % 4), i, 0, Math.PI * 2); ctx.fill(); }
  }, false);
}
function makeFernTex() {
  return makeTex(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 18; i++) {
      const x0 = 14 + (i / 18) * 36, h = 22 + hash2(i, 4.2) * 38, lean = (i - 9) * 2.1 + (hash2(i, 1.3) - 0.5) * 6;
      ctx.strokeStyle = i % 4 === 0 ? '#787042' : (i % 2 === 0 ? '#42522d' : '#324222'); ctx.lineWidth = i % 3 === 0 ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(x0, 64); ctx.quadraticCurveTo(x0 + lean * 0.45, 64 - h * 0.6, x0 + lean, 64 - h); ctx.stroke();
    }
  }, false);
}
function makeAOTex() {
  return makeTex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(10,12,8,0.52)'); g.addColorStop(0.55, 'rgba(12,14,10,0.26)'); g.addColorStop(1.0, 'rgba(12,14,10,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  }, false);
}
function makeCrossCardGeo(width, height, yOffset = 0, planes = 3) {
  const parts = [];
  for (let i = 0; i < planes; i++) { const g = new THREE.PlaneGeometry(width, height); g.rotateY((i / planes) * Math.PI); g.translate(0, height * 0.5 + yOffset, 0); parts.push(g); }
  let vTotal = 0, iTotal = 0; for (const g of parts) { vTotal += g.attributes.position.count; iTotal += g.index.count; }
  const pos = new Float32Array(vTotal * 3), uv = new Float32Array(vTotal * 2), idx = new Uint16Array(iTotal);
  let vOff = 0, iOff = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, vOff * 3); uv.set(g.attributes.uv.array, vOff * 2);
    const ia = g.index.array; for (let k = 0; k < ia.length; k++) idx[iOff + k] = ia[k] + vOff;
    vOff += g.attributes.position.count; iOff += ia.length; g.dispose();
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); return geo;
}
function addWindSway(mat, uTime, amp) {
  mat.customProgramCacheKey = () => 's04_wind_' + amp;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTime; shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wPh = uTime * 1.4 + instanceMatrix[3].x * 0.14 + instanceMatrix[3].z * 0.11;
        float wAm = max(0.0, transformed.y - 1.5) * ${amp.toFixed(4)};
        transformed.x += sin(wPh) * wAm; transformed.z += cos(wPh * 0.78) * wAm * 0.5;
      #endif`);
  };
}
function addRoadRibbon(parent, ax, az, bx, bz, halfW, mat, yOff) {
  const len = Math.hypot(bx - ax, bz - az), segs = Math.max(2, Math.ceil(len / 45));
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
  const colliders = [], targets = [], sectorGroups = [], sectorFlags = [], supplySpots = [];
  const uTime = { value: 0 };

  scene.background = new THREE.Color(0xbac5be);
  scene.fog = new THREE.FogExp2(0xbac5be, 0.0029);
  for (const ch of scene.children) {
    if (ch.isHemisphereLight) { ch.color.setHex(0x95b6d2); ch.groundColor.setHex(0x3f4330); ch.intensity = 0.96; }
    else if (ch.isDirectionalLight) { ch.color.setHex(0xfff0d2); ch.intensity = 1.42; ch.position.set(-140, 68, 70); }
  }

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(540, 22, 12), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(skyDome);

  const concreteTex = makeConcreteTex('#73736b', 'rgba(28,30,24,0.38)');
  const concreteDarkTex = makeConcreteTex('#4c4e47', 'rgba(18,20,16,0.48)');
  const steelTex = makeMetalTex('#545a5a');
  const rustTex = makeMetalTex('#684638');
  const woodTex = makeWoodTex('#5c4a35', '#3c2f20');
  const barkTex = makeWoodTex('#423426', '#261d14');
  const plasterTex = makeConcreteTex('#b09f80', 'rgba(72,58,40,0.36)');
  const plasterAltTex = makeConcreteTex('#99886e', 'rgba(60,48,32,0.4)');
  const barnTex = makeWoodTex('#6b382c', '#3d2018');
  const terrainTex = makeGroundDetailTex(); terrainTex.repeat.set(12, 12);
  const aoTex = makeAOTex();

  const matShoulder = new THREE.MeshLambertMaterial({ map: makeGravelShoulderTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const matRoadPaved = new THREE.MeshLambertMaterial({ map: makeAsphaltTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matRoadDirt = new THREE.MeshLambertMaterial({ map: makeDirtTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matConcrete = new THREE.MeshPhongMaterial({ map: concreteTex, bumpMap: concreteTex, bumpScale: 0.04, specular: 0x20221e, shininess: 6 });
  const matConcreteDark = new THREE.MeshPhongMaterial({ map: concreteDarkTex, bumpMap: concreteDarkTex, bumpScale: 0.04, specular: 0x1a1c19, shininess: 5 });
  const matSandbag = new THREE.MeshLambertMaterial({ map: makeSandbagTex() });
  const matWood = new THREE.MeshPhongMaterial({ map: woodTex, specular: 0x161411, shininess: 4 });
  const matBarn = new THREE.MeshLambertMaterial({ map: barnTex });
  const matCrate = new THREE.MeshLambertMaterial({ map: makeConcreteTex('#495239', 'rgba(20,24,16,0.4)') });
  const matMetal = new THREE.MeshPhongMaterial({ map: makeMetalTex('#353a38'), specular: 0x3b3f3d, shininess: 18 });
  const matSteel = new THREE.MeshPhongMaterial({ map: steelTex, bumpMap: steelTex, bumpScale: 0.05, specular: 0x3b3f3d, shininess: 16 });
  const matRust = new THREE.MeshPhongMaterial({ map: rustTex, specular: 0x2c2420, shininess: 8 });
  const matPlaster = new THREE.MeshPhongMaterial({ map: plasterTex, bumpMap: plasterTex, bumpScale: 0.03, specular: 0x1c1c19, shininess: 4 });
  const matPlasterAlt = new THREE.MeshPhongMaterial({ map: plasterAltTex, bumpMap: plasterAltTex, bumpScale: 0.03, specular: 0x1c1c19, shininess: 4 });
  const matAwning = new THREE.MeshLambertMaterial({ map: makeAwningTex(), side: THREE.DoubleSide });
  const matRoof = new THREE.MeshPhongMaterial({ map: makeMetalTex('#4c4138'), specular: 0x22201d, shininess: 6 });
  const matDome = new THREE.MeshPhongMaterial({ color: 0x5c736b, specular: 0x455a54, shininess: 22 });
  const matWindowDark = new THREE.MeshLambertMaterial({ color: 0x1d2324 });
  const matStripe = new THREE.MeshBasicMaterial({ color: 0xc2c2b6 });
  const matWarnRed = new THREE.MeshBasicMaterial({ color: 0x9c3e32 });
  const matSignGrn = new THREE.MeshLambertMaterial({ color: 0x3a543c });
  const matAO = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.8 });
  const matWire = new THREE.LineBasicMaterial({ color: 0x1c1f1c });

  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainTex });
  const pineBarkMat = new THREE.MeshLambertMaterial({ map: barkTex });
  const birchBarkMat = new THREE.MeshLambertMaterial({ map: makeBirchBarkTex() });
  const deadWoodMat = new THREE.MeshLambertMaterial({ color: 0x3c342b });
  const pineCrownMat = new THREE.MeshLambertMaterial({ map: makePineBranchCardTex(), alphaTest: 0.36, side: THREE.DoubleSide });
  const birchCrownMat = new THREE.MeshLambertMaterial({ map: makeBirchCrownTex(), alphaTest: 0.36, side: THREE.DoubleSide });
  const shrubMat = new THREE.MeshLambertMaterial({ map: makeShrubCardTex(), alphaTest: 0.38, side: THREE.DoubleSide });
  const fernMat = new THREE.MeshLambertMaterial({ map: makeFernTex(), alphaTest: 0.4, side: THREE.DoubleSide });
  const rockMat = new THREE.MeshPhongMaterial({ map: concreteDarkTex, bumpMap: concreteDarkTex, bumpScale: 0.06, specular: 0x20211e, shininess: 4 });
  addWindSway(pineCrownMat, uTime, 0.014); addWindSway(birchCrownMat, uTime, 0.022); addWindSway(shrubMat, uTime, 0.045);

  const pineTrunkGeo = new THREE.CylinderGeometry(0.08, 0.28, 12.8, 6); pineTrunkGeo.translate(0, 6.4, 0);
  const pineCrownGeo = makeCrossCardGeo(8.2, 13.8, 1.5, 3);
  const birchTrunkGeo = new THREE.CylinderGeometry(0.07, 0.20, 9.2, 6); birchTrunkGeo.translate(0, 4.6, 0);
  const birchCrownGeo = makeCrossCardGeo(6.8, 6.6, 3.8, 3);
  const snagGeo = new THREE.CylinderGeometry(0.07, 0.22, 8.6, 5); snagGeo.translate(0, 4.3, 0);
  const logGeo = new THREE.CylinderGeometry(0.18, 0.24, 5.2, 6); logGeo.rotateZ(Math.PI / 2); logGeo.translate(0, 0.16, 0);
  const shrubGeo = makeCrossCardGeo(2.0, 1.45, -0.08, 2);
  const tuftGeo = makeCrossCardGeo(1.15, 0.78, -0.04, 2);
  const aoGeo = new THREE.PlaneGeometry(5.6, 5.6); aoGeo.rotateX(-Math.PI / 2);
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 1), stoneGeo = new THREE.DodecahedronGeometry(0.28, 0);

  const roadGroup = new THREE.Group();
  for (const r of ROADS) {
    addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4] + 2.1, matShoulder, 0.04);
    addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4], r[5] ? matRoadPaved : matRoadDirt, 0.085);
  }
  scene.add(roadGroup);

  function addAO(parent, x, z, w, d) { const m = new THREE.Mesh(aoGeo, matAO); m.scale.set(w / 5.6, 1, d / 5.6); m.position.set(x, GROUND_Y + 0.05, z); parent.add(m); }
  function addBox(parent, w, h, d, x, yBottom, z, mat, hard = true, addCol = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, yBottom + h * 0.5, z); parent.add(m);
    if (addCol) colliders.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minY: yBottom, maxY: yBottom + h, minZ: z - d * 0.5, maxZ: z + d * 0.5, hard });
    return m;
  }
  // REAL hollow wall segment with shoot-through window or doorway!
  function addWallWithOpening(parent, cx, cz, len, h, thick, alongX, openW, openBot, openTop, mat, trimMat) {
    const segW = Math.max(0.25, (len - openW) * 0.5);
    if (alongX) {
      addBox(parent, segW, h, thick, cx - openW * 0.5 - segW * 0.5, GROUND_Y, cz, mat, true, true);
      addBox(parent, segW, h, thick, cx + openW * 0.5 + segW * 0.5, GROUND_Y, cz, mat, true, true);
      if (openBot > 0.05) addBox(parent, openW, openBot, thick, cx, GROUND_Y, cz, mat, true, true);
      if (h - openTop > 0.05) addBox(parent, openW, h - openTop, thick, cx, GROUND_Y + openTop, cz, mat, true, true);
      if (openBot > 0.05) addBox(parent, openW + 0.25, 0.1, thick + 0.18, cx, GROUND_Y + openBot - 0.05, cz, trimMat, true, false); // sill
      addBox(parent, openW + 0.28, 0.14, thick + 0.16, cx, GROUND_Y + openTop, cz, trimMat, true, false); // lintel
    } else {
      addBox(parent, thick, h, segW, cx, GROUND_Y, cz - openW * 0.5 - segW * 0.5, mat, true, true);
      addBox(parent, thick, h, segW, cx, GROUND_Y, cz + openW * 0.5 + segW * 0.5, mat, true, true);
      if (openBot > 0.05) addBox(parent, thick, openBot, openW, cx, GROUND_Y, cz, mat, true, true);
      if (h - openTop > 0.05) addBox(parent, thick, h - openTop, openW, cx, GROUND_Y + openTop, cz, mat, true, true);
      if (openBot > 0.05) addBox(parent, thick + 0.18, 0.1, openW + 0.25, cx, GROUND_Y + openBot - 0.05, cz, trimMat, true, false);
      addBox(parent, thick + 0.16, 0.14, openW + 0.28, cx, GROUND_Y + openTop, cz, trimMat, true, false);
    }
  }
  // Detailed building with REAL hollow doorways & shoot-through windows!
  function addBuilding(parent, cx, cz, w, d, h, wallMat, roofMat, opts = {}) {
    const { doorSouth = true, parapet = false, gable = false, damaged = false, waterTank = false } = opts;
    addAO(parent, cx, cz, w + 4.4, d + 4.4);
    addBox(parent, w, 0.2, d, cx, GROUND_Y - 0.08, cz, matConcreteDark, true, false);
    const t = 0.38;
    // Front/back walls: doorway on one side, hollow window on back
    if (doorSouth) {
      addWallWithOpening(parent, cx, cz + d * 0.5 - t * 0.5, w, h, t, true, 1.9, 0, 2.25, wallMat, matWood);
      addWallWithOpening(parent, cx, cz - d * 0.5 + t * 0.5, w, h, t, true, 1.6, 1.05, 2.15, wallMat, matConcreteDark);
    } else {
      addWallWithOpening(parent, cx, cz - d * 0.5 + t * 0.5, w, h, t, true, 1.9, 0, 2.25, wallMat, matWood);
      addWallWithOpening(parent, cx, cz + d * 0.5 - t * 0.5, w, h, t, true, 1.6, 1.05, 2.15, wallMat, matConcreteDark);
    }
    // Side walls: REAL hollow shoot-through windows!
    addWallWithOpening(parent, cx - w * 0.5 + t * 0.5, cz, d - t * 2, h, t, false, 1.5, 1.05, 2.15, wallMat, matConcreteDark);
    addWallWithOpening(parent, cx + w * 0.5 - t * 0.5, cz, d - t * 2, h, t, false, 1.5, 1.05, 2.15, wallMat, matConcreteDark);
    // Roof options: Iraq flat parapet, European gable, or damaged partial roof!
    if (damaged) {
      addBox(parent, w * 0.62, 0.28, d + 0.3, cx - w * 0.19, GROUND_Y + h, cz, roofMat, true, false);
      addBox(parent, w, 0.55, 0.32, cx, GROUND_Y + h + 0.28, cz - d * 0.5 + 0.16, wallMat, true, false);
    } else {
      addBox(parent, w + (parapet ? 0.2 : 0.9), 0.32, d + (parapet ? 0.2 : 0.9), cx, GROUND_Y + h, cz, roofMat, true, true);
      if (parapet) {
        for (const sgn of [-1, 1]) {
          addBox(parent, w + 0.2, 0.78, 0.28, cx, GROUND_Y + h + 0.32, cz + sgn * (d * 0.5 - 0.1), wallMat, true, false);
          addBox(parent, 0.28, 0.78, d + 0.2, cx + sgn * (w * 0.5 - 0.1), GROUND_Y + h + 0.32, cz, wallMat, true, false);
        }
        if (waterTank) {
          addBox(parent, 0.14, 0.65, 0.14, cx - w * 0.25, GROUND_Y + h + 0.32, cz - d * 0.2, matMetal, false, false);
          const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 10), matSteel);
          tk.position.set(cx - w * 0.25, GROUND_Y + h + 1.45, cz - d * 0.2); parent.add(tk);
        }
      } else if (gable) {
        const slopeL = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.18, d * 0.58), roofMat);
        slopeL.position.set(cx, GROUND_Y + h + 0.92, cz - d * 0.25); slopeL.rotation.x = -0.34;
        const slopeR = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.18, d * 0.58), roofMat);
        slopeR.position.set(cx, GROUND_Y + h + 0.92, cz + d * 0.25); slopeR.rotation.x = 0.34;
        parent.add(slopeL, slopeR);
      }
    }
  }
  // Iraq-style sandstone walled courtyard compound!
  function addIraqCompound(parent, cx, cz, cw, cd, stories, gateSouth = true) {
    const wh = 2.05, t = 0.34, gz = gateSouth ? cd * 0.5 : -cd * 0.5, bz = gateSouth ? -cd * 0.5 : cd * 0.5;
    addBox(parent, cw, wh, t, cx, GROUND_Y, cz + bz, matPlasterAlt, true, true);
    addBox(parent, t, wh, cd, cx - cw * 0.5, GROUND_Y, cz, matPlasterAlt, true, true);
    addBox(parent, t, wh, cd, cx + cw * 0.5, GROUND_Y, cz, matPlasterAlt, true, true);
    const gateW = 3.8, seg = (cw - gateW) * 0.5;
    addBox(parent, seg, wh, t, cx - gateW * 0.5 - seg * 0.5, GROUND_Y, cz + gz, matPlasterAlt, true, true);
    addBox(parent, seg, wh, t, cx + gateW * 0.5 + seg * 0.5, GROUND_Y, cz + gz, matPlasterAlt, true, true);
    // Corner concrete caps
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(parent, 0.62, wh + 0.28, 0.62, cx + sx * cw * 0.5, GROUND_Y, cz + sz * cd * 0.5, matConcrete, true, false);
    const bh = stories === 2 ? 6.2 : 3.4;
    addBuilding(parent, cx - cw * 0.12, cz + (gateSouth ? -cd * 0.14 : cd * 0.14), cw * 0.52, cd * 0.44, bh, stories === 2 ? matPlaster : matPlasterAlt, matConcreteDark, { doorSouth: gateSouth, parapet: true, waterTank: true });
    // Upper floor shuttered window band for 2-story buildings
    if (stories === 2) {
      for (const ox of [-cw * 0.24, 0]) addBox(parent, 1.3, 0.95, 0.14, cx + ox, GROUND_Y + 4.1, cz + (gateSouth ? cd * 0.08 : -cd * 0.08), matWindowDark, false, false);
    }
    addBox(parent, 1.1, 0.9, 1.1, cx + cw * 0.28, GROUND_Y, cz, matCrate, false, true);
  }
  // Arched corrugated-steel Quonset barracks / hangar roof
  function addQuonset(parent, cx, cz, w, l, h) {
    addAO(parent, cx, cz, w + 4, l + 4);
    addBox(parent, w, 0.2, l, cx, GROUND_Y - 0.08, cz, matConcreteDark, true, false);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, l, 12, 1, true, 0, Math.PI), matSteel);
    arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.scale.set(1, h / (w * 0.5), 1);
    arch.position.set(cx, GROUND_Y + 0.1, cz); arch.material = matSteel.clone(); arch.material.side = THREE.DoubleSide;
    parent.add(arch);
    addBox(parent, 0.35, h * 0.75, l, cx - w * 0.5, GROUND_Y, cz, matSteel, true, true);
    addBox(parent, 0.35, h * 0.75, l, cx + w * 0.5, GROUND_Y, cz, matSteel, true, true);
    addWallWithOpening(parent, cx, cz + l * 0.5 - 0.18, w, h * 0.78, 0.32, true, 2.6, 0, 2.35, matConcreteDark, matMetal);
    addBox(parent, w, h * 0.78, 0.32, cx, GROUND_Y, cz - l * 0.5 + 0.18, matConcreteDark, true, true);
  }
  function addFuelDepot(parent, cx, cz) {
    addAO(parent, cx, cz, 8.5, 6.2);
    addBox(parent, 7.6, 0.18, 5.2, cx, GROUND_Y - 0.04, cz, matConcreteDark, true, false);
    // Low spill containment curb
    addBox(parent, 7.6, 0.36, 0.22, cx, GROUND_Y, cz + 2.5, matConcrete, true, false);
    addBox(parent, 7.6, 0.36, 0.22, cx, GROUND_Y, cz - 2.5, matConcrete, true, false);
    for (const tz of [-1.25, 1.25]) {
      const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 5.4, 12), matSteel);
      tk.rotation.z = Math.PI / 2; tk.position.set(cx, GROUND_Y + 1.38, cz + tz); parent.add(tk);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.97, 0.97, 0.35, 12), matWarnRed);
      stripe.rotation.z = Math.PI / 2; stripe.position.set(cx + 1.4, GROUND_Y + 1.38, cz + tz); parent.add(stripe);
      for (const sx of [-1.6, 1.6]) addBox(parent, 0.45, 0.95, 1.65, cx + sx, GROUND_Y, cz + tz, matConcrete, true, true);
    }
    addBox(parent, 0.12, 1.8, 2.8, cx - 3.1, GROUND_Y + 0.2, cz, matRust, true, false); // fuel manifold pipe
  }
  function addGuardTower(parent, x, z) {
    addAO(parent, x, z, 5.4, 5.4);
    for (const dx of [-1.25, 1.25]) for (const dz of [-1.25, 1.25]) addBox(parent, 0.24, 5.2, 0.24, x + dx, GROUND_Y, z + dz, matWood, false, true);
    // Diagonal X-bracing legs & access ladder rungs!
    for (const sgn of [-1, 1]) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), matWood); br.position.set(x + sgn * 1.25, GROUND_Y + 1.6, z); br.rotation.x = 0.65; parent.add(br);
      const br2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), matWood); br2.position.set(x + sgn * 1.25, GROUND_Y + 1.6, z); br2.rotation.x = -0.65; parent.add(br2);
    }
    for (let ly = 0.45; ly < 3.2; ly += 0.45) addBox(parent, 0.65, 0.06, 0.06, x, GROUND_Y + ly, z + 1.28, matMetal, false, false);
    addBox(parent, 3.1, 0.22, 3.1, x, GROUND_Y + 3.2, z, matWood, false, false);
    addBox(parent, 3.1, 0.95, 0.18, x, GROUND_Y + 3.42, z - 1.48, matSandbag, false, false);
    addBox(parent, 3.1, 0.95, 0.18, x, GROUND_Y + 3.42, z + 1.48, matSandbag, false, false);
    addBox(parent, 0.18, 0.95, 3.1, x - 1.48, GROUND_Y + 3.42, z, matSandbag, false, false);
    addBox(parent, 0.18, 0.95, 3.1, x + 1.48, GROUND_Y + 3.42, z, matSandbag, false, false);
    addBox(parent, 3.65, 0.18, 3.65, x, GROUND_Y + 5.2, z, matRoof, true, false);
  }
  function addFlag(parent, fx, fz, initColor) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 8.2, 6), matMetal); pole.position.set(fx, GROUND_Y + 4.1, fz); parent.add(pole);
    const flagGeom = new THREE.PlaneGeometry(2.1, 1.25, 4, 1); flagGeom.translate(1.05, 0, 0);
    const flagMesh = new THREE.Mesh(flagGeom, new THREE.MeshLambertMaterial({ color: initColor, side: THREE.DoubleSide }));
    flagMesh.position.set(fx, GROUND_Y + 7.2, fz); parent.add(flagMesh);
    const baseX = [], fp = flagGeom.attributes.position; for (let i = 0; i < fp.count; i++) baseX.push(fp.getX(i));
    sectorFlags.push({ mesh: flagMesh, geom: flagGeom, baseX, baseY: GROUND_Y, x: fx, z: fz }); return flagMesh;
  }
  function addUtilityPoleLine(parent, coords) {
    for (let i = 0; i < coords.length; i++) {
      const [x, z] = coords[i], pGrp = new THREE.Group(); pGrp.position.set(x, GROUND_Y, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.2, 6), matWood); post.position.y = 4.1; pGrp.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.14), matWood); arm.position.y = 7.45; pGrp.add(arm); parent.add(pGrp);
      colliders.push({ minX: x - 0.18, maxX: x + 0.18, minY: GROUND_Y, maxY: GROUND_Y + 8, minZ: z - 0.18, maxZ: z + 0.18, hard: false });
      if (i > 0) {
        const [px, pz] = coords[i - 1];
        for (const ox of [-0.82, 0.82]) {
          const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(px + ox, GROUND_Y + 7.48, pz), new THREE.Vector3((px + x) * 0.5 + ox, GROUND_Y + 6.55, (pz + z) * 0.5), new THREE.Vector3(x + ox, GROUND_Y + 7.48, z));
          parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(6)), matWire));
        }
      }
    }
  }
  function addFenceRun(parent, ax, az, bx, bz, barbed = false) {
    const len = Math.hypot(bx - ax, bz - az), posts = Math.max(2, Math.floor(len / 4)), ux = (bx - ax) / len, uz = (bz - az) / len, rotY = Math.atan2(ux, uz);
    for (let i = 0; i <= posts; i++) addBox(parent, 0.12, barbed ? 1.05 : 1.15, 0.12, ax + ux * (i / posts) * len, GROUND_Y, az + uz * (i / posts) * len, barbed ? matMetal : matWood, false, false);
    if (barbed) {
      for (const wy of [0.35, 0.65, 0.95]) parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax, GROUND_Y + wy, az), new THREE.Vector3(bx, GROUND_Y + wy, bz)]), matWire));
    } else {
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, len), matWood); r1.position.set((ax + bx) * 0.5, GROUND_Y + 0.88, (az + bz) * 0.5); r1.rotation.y = rotY;
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, len), matWood); r2.position.set((ax + bx) * 0.5, GROUND_Y + 0.48, (az + bz) * 0.5); r2.rotation.y = rotY;
      parent.add(r1, r2);
    }
  }
  function addRoadSign(parent, x, z, rotY, warn = true) {
    const g = new THREE.Group(); g.position.set(x, GROUND_Y, z); g.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.5, 5), matMetal); post.position.y = 1.25; g.add(post);
    const board = new THREE.Mesh(warn ? new THREE.BoxGeometry(0.68, 0.68, 0.05) : new THREE.BoxGeometry(1.15, 0.48, 0.05), warn ? matWarnRed : matSignGrn);
    board.position.y = 2.35; if (warn) board.rotation.z = Math.PI / 4; g.add(board); parent.add(g);
  }
  function addJerseyBarrier(parent, x, z, rotY = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.92, 0.65), matConcrete); m.position.set(x, GROUND_Y + 0.46, z); m.rotation.y = rotY; parent.add(m);
    if (Math.abs(Math.sin(rotY)) < 0.5) colliders.push({ minX: x - 1.3, maxX: x + 1.3, minY: GROUND_Y, maxY: GROUND_Y + 0.92, minZ: z - 0.35, maxZ: z + 0.35, hard: true });
    else colliders.push({ minX: x - 0.35, maxX: x + 0.35, minY: GROUND_Y, maxY: GROUND_Y + 0.92, minZ: z - 1.3, maxZ: z + 1.3, hard: true });
  }
  function addWreck(parent, x, z, rotY) {
    const g = new THREE.Group(); g.position.set(x, GROUND_Y, z); g.rotation.y = rotY;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 3.8), matRust); hull.position.y = 0.55; hull.rotation.z = 0.09;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 1.55), matMetal); cab.position.set(0, 1.15, -0.35);
    g.add(hull, cab); parent.add(g); addAO(parent, x, z, 3.2, 4.8);
    colliders.push({ minX: x - 1.3, maxX: x + 1.3, minY: GROUND_Y, maxY: GROUND_Y + 1.5, minZ: z - 1.8, maxZ: z + 1.8, hard: true });
  }

  // Rising dark warzone smoke columns + drifting dust motes
  const smokePuffs = [], smkGeo = new THREE.DodecahedronGeometry(1.6, 0);
  const smokeMatBase = new THREE.MeshBasicMaterial({ color: 0x262624, transparent: true, opacity: 0.45, depthWrite: false });
  for (const [sx, sz] of [[-34, -46], [-18, -280], [238, -328], [282, -55]]) {
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(smkGeo, smokeMatBase.clone()); scene.add(m); smokePuffs.push({ mesh: m, sx, sz, phase: i * 0.2 }); }
  }
  const dustCount = 96, dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) { dustPos[i * 3] = (hash2(i, 1.1) - 0.5) * 60; dustPos[i * 3 + 1] = GROUND_Y + 0.6 + hash2(i, 5.2) * 10; dustPos[i * 3 + 2] = (hash2(i, 8.7) - 0.5) * 60; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xe6dec2, size: 0.22, transparent: true, opacity: 0.45, depthWrite: false }));
  scene.add(dustPts);

  // --- SECTOR 04: UPGRADED MILITARY OUTPOST (original core preserved!) ---
  const g04 = new THREE.Group(); scene.add(g04);
  const bx = -11.5, bz = -30; addAO(g04, bx, bz, 11.2, 9.2);
  addBox(g04, 7.0, 0.25, 5.2, bx, GROUND_Y - 0.1, bz, matConcreteDark, true, false);
  addBox(g04, 7.5, 0.36, 5.7, bx, GROUND_Y + 2.8, bz, matConcreteDark, true, true);
  addBox(g04, 7.0, 2.85, 0.45, bx, GROUND_Y, bz - 2.38, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 5.2, bx - 3.28, GROUND_Y, bz, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 1.8, bx + 3.28, GROUND_Y, bz - 1.7, matConcrete, true, true);
  addBox(g04, 0.45, 1.2, 1.6, bx + 3.28, GROUND_Y, bz, matConcrete, true, true);
  addBox(g04, 0.45, 0.8, 1.6, bx + 3.28, GROUND_Y + 2.05, bz, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 1.8, bx + 3.28, GROUND_Y, bz + 1.7, matConcrete, true, true);
  addBox(g04, 2.4, 2.85, 0.45, bx - 2.3, GROUND_Y, bz + 2.38, matConcrete, true, true);
  addBox(g04, 2.4, 2.85, 0.45, bx + 2.3, GROUND_Y, bz + 2.38, matConcrete, true, true);
  addBox(g04, 7.5, 0.28, 0.3, bx, GROUND_Y + 3.16, bz - 2.7, matConcrete, true, false);
  addBox(g04, 0.06, 4.2, 0.06, bx - 2.8, GROUND_Y + 3.16, bz - 2.0, matMetal, false, false);
  addBox(g04, 2.6, 0.95, 0.65, bx + 5.1, GROUND_Y, bz + 2.5, matSandbag, false, true);

  addGuardTower(g04, 11.2, -26.5);
  // New flanking outpost barracks, storage shed, fuel depot & barbed wire!
  addQuonset(g04, -22, -39, 6.2, 9.5, 3.6);
  addBuilding(g04, -23.5, -23, 5.2, 4.8, 2.8, matSteel, matRoof, { doorSouth: true, gable: true });
  addFuelDepot(g04, 20, -37);
  addFenceRun(g04, -28, -14, -28, -46, true); addFenceRun(g04, 26, -15, 26, -45, true);

  for (const [x, z, w, h, d] of [[-2.4, -20, 3.6, 1.0, 0.65], [4.4, -20.5, 3.8, 1.0, 0.65], [-4.2, -41.5, 4.2, 1.05, 0.7], [5.8, -39.5, 3.8, 1.05, 0.7]]) {
    addBox(g04, w, h, d, x, GROUND_Y, z, matSandbag, false, true); addAO(g04, x, z, w + 1.8, 2.2);
  }
  for (const [x, z, w, h, d] of [[6.6, -25.0, 1.3, 0.95, 1.0], [7.9, -25.3, 0.9, 0.75, 0.9], [-6.6, -34.2, 1.4, 1.0, 1.1], [-12.2, -30.5, 1.1, 0.85, 0.95]]) {
    addBox(g04, w, h, d, x, GROUND_Y, z, matCrate, false, true);
  }
  addUtilityPoleLine(g04, [[43.5, 12], [43.5, -24], [43.5, -60], [43.5, -96], [43.5, -132], [43.5, -162]]);
  addRoadSign(g04, 29.2, -22, 0, false); addRoadSign(g04, 42.6, -68, -Math.PI / 2, true); addRoadSign(g04, 29.2, -162, 0, true);
  addJerseyBarrier(g04, 28, -33, 0); addJerseyBarrier(g04, 28, -23, 0);
  addWreck(g04, -34, -46, 0.52);

  const flagMesh04 = addFlag(g04, 6.2, -31.5, 0x7d3830); supplySpots.push([6.6, -25.0]);
  const sightTargets = [[0, -39], [15, -64], [-18, -102], [24, -148]];
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2c302e, shininess: 30, specular: 0x454a46 });
  for (const [tx, tz] of sightTargets) {
    const pivot = new THREE.Group(); pivot.position.set(tx, GROUND_Y, tz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), matWood); post.position.y = 0.47;
    const mat = tMatBase.clone();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); head.position.y = 1.82;
    pivot.add(post, torso, head); g04.add(pivot);
    targets.push({ group: pivot, mat, x: tx, y: GROUND_Y, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }
  sectorGroups.push({ group: g04, lod: null, x: 0, z: -28 });

  // --- RURAL FARMSTEAD (along West trail between Sec 04 & Sec 05!) ---
  const gFarm = new THREE.Group(); scene.add(gFarm);
  addBuilding(gFarm, -112, -52, 8.6, 12.2, 4.2, matBarn, matRoof, { doorSouth: true, gable: true });
  addBuilding(gFarm, -96, -54, 6.8, 5.2, 2.9, matPlasterAlt, matRoof, { doorSouth: false, gable: true });
  addFenceRun(gFarm, -124, -40, -88, -40, false); addFenceRun(gFarm, -124, -40, -124, -66, false);
  sectorGroups.push({ group: gFarm, lod: null, x: -104, z: -53 });

  // --- SECTOR 05: FOREST CHECKPOINT ---
  const g05 = new THREE.Group(); scene.add(g05);
  addBuilding(g05, -242, -129, 5.6, 4.6, 2.7, matWood, matRoof, { doorSouth: true, gable: true });
  addBox(g05, 4.2, 1.0, 0.7, -231, GROUND_Y, -118, matSandbag, false, true);
  addBox(g05, 3.6, 1.0, 0.7, -239, GROUND_Y, -135, matSandbag, false, true);
  addBox(g05, 1.4, 0.95, 1.1, -229, GROUND_Y, -121, matCrate, false, true);
  addFlag(g05, -235, -125, 0x7d3830); supplySpots.push([-229, -121]);
  const lod05 = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 7), matWood); lod05.position.set(-235, GROUND_Y + 2.5, -125); scene.add(lod05);
  sectorGroups.push({ group: g05, lod: lod05, x: -235, z: -125 });

  // --- SECTOR 06: BIG IRAQ-STYLE URBAN CITY (6+ Flat Blocks, Courtyards, Market & Mosque!) ---
  const g06 = new THREE.Group(); scene.add(g06);
  // Core 4 walled courtyard blocks (cleanly off z=-75 Blvd & x=255 Ave!)
  addIraqCompound(g06, 232, -96, 18, 15, 2, true);   // NW 2-story courtyard
  addIraqCompound(g06, 232, -55, 18, 15, 1, false);  // SW market courtyard
  addIraqCompound(g06, 278, -55, 18, 15, 2, false);  // SE 2-story corner block
  // NE Mosque + Dome + 18m Minaret landmark (leaves flag 268,-88 wide open!)
  addBuilding(g06, 281, -99, 10.5, 8.8, 4.6, matPlaster, matConcreteDark, { doorSouth: true, parapet: true });
  const mDome = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), matDome);
  mDome.position.set(281, GROUND_Y + 4.9, -99); g06.add(mDome);
  addBox(g06, 2.4, 18.0, 2.4, 289, GROUND_Y, -104, matPlaster, true, true); // minaret tower
  addBox(g06, 3.0, 0.55, 3.0, 289, GROUND_Y + 14.2, -104, matConcrete, true, false); // balcony
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.8, 8), matDome); spire.position.set(289, GROUND_Y + 19.4, -104); g06.add(spire);
  // Striped market awning stalls facing Main Blvd
  for (const sx of [226, 237]) {
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.8), matAwning);
    aw.position.set(sx, GROUND_Y + 2.55, -64.5); aw.rotation.x = -Math.PI * 0.44; g06.add(aw);
    addBox(g06, 0.1, 2.4, 0.1, sx - 2.1, GROUND_Y, -65.7, matWood, false, false);
    addBox(g06, 0.1, 2.4, 0.1, sx + 2.1, GROUND_Y, -65.7, matWood, false, false);
  }
  // West gatehouses & East abandoned/damaged mud-brick shells!
  addBuilding(g06, 194, -55, 7.2, 6.2, 3.2, matPlasterAlt, matConcreteDark, { doorSouth: false, parapet: true });
  addBuilding(g06, 194, -95, 7.2, 6.2, 3.4, matPlaster, matConcreteDark, { doorSouth: true, damaged: true });
  addBuilding(g06, 316, -55, 8.2, 6.8, 3.5, matPlasterAlt, matConcreteDark, { doorSouth: false, damaged: true });
  addBuilding(g06, 316, -95, 8.0, 6.4, 3.8, matPlaster, matConcreteDark, { doorSouth: true, parapet: true, waterTank: true });

  addJerseyBarrier(g06, 241, -66, 0); addJerseyBarrier(g06, 270, -84, 0); addWreck(g06, 282, -55, 0.35);
  addBox(g06, 1.4, 0.95, 1.1, 242, GROUND_Y, -62, matCrate, false, true);
  addUtilityPoleLine(g06, [[246, -42], [246, -82], [246, -122], [246, -148]]);
  addRoadSign(g06, 198, -68, -Math.PI / 2, false);
  addFlag(g06, 268, -88, 0x9a947c); supplySpots.push([242, -62]);
  const lod06 = new THREE.Group();
  const l6a = new THREE.Mesh(new THREE.BoxGeometry(64, 5.2, 52), matPlaster); l6a.position.set(255, GROUND_Y + 2.6, -75);
  const l6m = new THREE.Mesh(new THREE.BoxGeometry(2.8, 19, 2.8), matPlaster); l6m.position.set(289, GROUND_Y + 9.5, -104);
  lod06.add(l6a, l6m); scene.add(lod06);
  sectorGroups.push({ group: g06, lod: lod06, x: 255, z: -75 });

  // --- SECTOR 07: INDUSTRIAL COMPLEX + FUEL TANK FARM ---
  const g07 = new THREE.Group(); scene.add(g07);
  function addWarehouse(cx, cz) {
    const w = 11.5, d = 15.5, h = 5.2; addAO(g07, cx, cz, w + 5, d + 5);
    addBox(g07, w, 0.2, d, cx, GROUND_Y - 0.08, cz, matConcreteDark, true, false);
    addBox(g07, w + 0.8, 0.35, d + 0.8, cx, GROUND_Y + h, cz, matMetal, true, true);
    addWallWithOpening(g07, cx - w * 0.5 + 0.2, cz, d, h, 0.36, false, 3.2, 3.1, 4.3, matSteel, matMetal);
    addWallWithOpening(g07, cx + w * 0.5 - 0.2, cz, d, h, 0.36, false, 3.2, 3.1, 4.3, matSteel, matMetal);
    addWallWithOpening(g07, cx, cz + d * 0.5 - 0.2, w, h, 0.38, true, 4.6, 0, 3.9, matSteel, matMetal);
    addWallWithOpening(g07, cx, cz - d * 0.5 + 0.2, w, h, 0.38, true, 4.6, 0, 3.9, matSteel, matMetal);
  }
  addWarehouse(192, -315); addWarehouse(229, -315);
  addFuelDepot(g07, 208, -338);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 22, 8), matConcrete); stack.position.set(232, GROUND_Y + 11, -338); g07.add(stack);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.24, 1.4, 8), matWarnRed); band.position.set(232, GROUND_Y + 19.6, -338); g07.add(band);
  colliders.push({ minX: 230.2, maxX: 233.8, minY: GROUND_Y, maxY: GROUND_Y + 22, minZ: -339.8, maxZ: -336.2, hard: true });
  addBox(g07, 2.5, 2.6, 6.0, 207, GROUND_Y, -327, matRust, true, true);
  addWreck(g07, 238, -328, 1.1);
  addBox(g07, 1.4, 0.95, 1.1, 204, GROUND_Y, -305, matCrate, false, true);
  addFlag(g07, 210, -315, 0x7d3830); supplySpots.push([204, -305]);
  const lod07 = new THREE.Group();
  const l7a = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 16), matSteel); l7a.position.set(210, GROUND_Y + 3, -315);
  const l7b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 22, 6), matConcrete); l7b.position.set(232, GROUND_Y + 11, -338);
  lod07.add(l7a, l7b); scene.add(lod07);
  sectorGroups.push({ group: g07, lod: lod07, x: 210, z: -315 });

  // --- SECTOR 08: MILITARY BASE (Guard Towers + Quonset Barracks + Radar Dish!) ---
  const g08 = new THREE.Group(); scene.add(g08);
  addBox(g08, 18, 2.4, 0.65, -62, GROUND_Y, -332, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -28, GROUND_Y, -332, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -62, GROUND_Y, -378, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -28, GROUND_Y, -378, matConcrete, true, true);
  addBox(g08, 0.65, 2.4, 46, -71, GROUND_Y, -355, matConcrete, true, true);
  addBox(g08, 0.65, 2.4, 46, -19, GROUND_Y, -355, matConcrete, true, true);
  addGuardTower(g08, -68, -335); addGuardTower(g08, -22, -375);
  addBuilding(g08, -60, -356, 7.6, 5.4, 3.0, matConcrete, matConcreteDark, { doorSouth: true, parapet: true });
  addBuilding(g08, -30, -356, 7.6, 5.4, 3.0, matConcrete, matConcreteDark, { doorSouth: true, parapet: true });
  addQuonset(g08, -45, -369, 6.8, 11.2, 3.8);
  addBox(g08, 1.8, 17, 1.8, -56, GROUND_Y, -371, matMetal, true, true);
  addBox(g08, 5.2, 0.5, 1.4, -56, GROUND_Y + 17.2, -371, matSteel, true, false);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.4, 0.7, 10), matConcrete); dish.rotation.x = 1.1; dish.position.set(-56, GROUND_Y + 18.2, -370); g08.add(dish);
  addBox(g08, 4.0, 1.0, 0.7, -51, GROUND_Y, -342, matSandbag, false, true);
  addBox(g08, 4.0, 1.0, 0.7, -39, GROUND_Y, -342, matSandbag, false, true);
  addWreck(g08, -18, -280, -0.4);
  addBox(g08, 1.5, 0.95, 1.1, -45, GROUND_Y, -346, matCrate, false, true);
  addFlag(g08, -45, -355, 0x7d3830); supplySpots.push([-45, -346]);
  const lod08 = new THREE.Group();
  const l8a = new THREE.Mesh(new THREE.BoxGeometry(44, 4, 38), matConcrete); l8a.position.set(-45, GROUND_Y + 2, -355);
  const l8b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 18, 2.2), matMetal); l8b.position.set(-56, GROUND_Y + 9, -371);
  lod08.add(l8a, l8b); scene.add(lod08);
  sectorGroups.push({ group: g08, lod: lod08, x: -45, z: -355 });

  // --- SECTOR 09: AIRFIELD (Hangar + Control Tower + Fuel Depot + Piano Keys!) ---
  const g09 = new THREE.Group(); scene.add(g09);
  const rwPlane = new THREE.Mesh(new THREE.PlaneGeometry(210, 18), matConcreteDark); rwPlane.rotation.x = -Math.PI / 2; rwPlane.position.set(-285, GROUND_Y + 0.06, -345); g09.add(rwPlane);
  for (let rx = -380; rx <= -190; rx += 18) { const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.55), matStripe); dash.rotation.x = -Math.PI / 2; dash.position.set(rx, GROUND_Y + 0.09, -345); g09.add(dash); }
  for (const endX of [-386, -184]) for (let kz = -351; kz <= -339; kz += 3) { const pk = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.2), matStripe); pk.rotation.x = -Math.PI / 2; pk.position.set(endX, GROUND_Y + 0.09, kz); g09.add(pk); }
  addQuonset(g09, -276, -314, 14.5, 14.0, 6.2);
  addFuelDepot(g09, -304, -314);
  addBox(g09, 4.2, 12.5, 4.2, -248, GROUND_Y, -314, matConcrete, true, true);
  addBox(g09, 5.4, 2.2, 5.4, -248, GROUND_Y + 12.5, -314, matSteel, true, true);
  addBox(g09, 5.6, 1.0, 5.6, -248, GROUND_Y + 13.0, -314, matWindowDark, false, false);
  addBox(g09, 0.12, 3.6, 0.12, -248, GROUND_Y + 14.7, -314, matMetal, false, false);
  addBox(g09, 1.6, 0.95, 1.2, -279, GROUND_Y, -326, matCrate, false, true);
  addFlag(g09, -285, -340, 0x9a947c); supplySpots.push([-279, -326]);
  const lod09 = new THREE.Group();
  const l9a = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 14), matSteel); l9a.position.set(-276, GROUND_Y + 3.2, -314);
  const l9b = new THREE.Mesh(new THREE.BoxGeometry(4.5, 14, 4.5), matConcrete); l9b.position.set(-248, GROUND_Y + 7, -314);
  lod09.add(l9a, l9b); scene.add(lod09);
  sectorGroups.push({ group: g09, lod: lod09, x: -285, z: -340 });

  // --- WATER ---
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x38525b, specular: 0x9ab0b8, shininess: 48, transparent: true, opacity: 0.86 });
  const rGeo = new THREE.PlaneGeometry(4000, 28, 96, 1); rGeo.rotateX(-Math.PI / 2);
  const rPos = rGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) { const wx = rPos.getX(i); rPos.setZ(i, rPos.getZ(i) + riverCenterZ(wx)); rPos.setY(i, -0.2); }
  rGeo.computeVertexNormals(); scene.add(new THREE.Mesh(rGeo, riverMat));
  const pond = new THREE.Mesh(new THREE.CircleGeometry(32, 20), riverMat); pond.rotation.x = -Math.PI / 2; pond.position.set(140, -0.2, 80); scene.add(pond);

  // --- BRIDGES ---
  for (const b of BRIDGES) {
    const bm = b.paved ? matConcrete : matWood, deckLen = (b.halfL - 6) * 2;
    addBox(scene, b.halfW * 2, 0.35, deckLen, b.x, b.deckY - 0.35, b.z, bm, b.paved, false);
    for (const sgn of [-1, 1]) { const ramp = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2, 0.25, 7.6), bm); ramp.position.set(b.x, (b.deckY + GROUND_Y) * 0.5 - 0.12, b.z + sgn * (b.halfL - 2.5)); ramp.rotation.x = sgn * 0.032; scene.add(ramp); }
    addBox(scene, 0.35, 0.72, deckLen, b.x - b.halfW + 0.15, b.deckY, b.z, b.paved ? matConcreteDark : matWood, true, false);
    addBox(scene, 0.35, 0.72, deckLen, b.x + b.halfW - 0.15, b.deckY, b.z, b.paved ? matConcreteDark : matWood, true, false);
  }

  // --- CHUNK STREAMING ---
  const chunks = new Map(), dummy = new THREE.Object3D();
  function nearSightline(tx, tz) { for (const [sx, sz] of sightTargets) { const l2 = sx * sx + sz * sz, t = Math.max(0, Math.min(1, (tx * sx + tz * sz) / l2)); if (Math.hypot(tx - sx * t, tz - sz * t) < 6.5) return true; } return false; }
  function inClearedZone(x, z) {
    if (x > 180 && x < 332 && z > -142 && z < -8) return true;
    if (x > -128 && x < -84 && z > -68 && z < -36) return true; // farmstead
    if (Math.abs(x + 285) < 118 && Math.abs(z + 342) < 56) return true;
    for (const s of SECTORS) { if (s.id === '05') { if (Math.hypot(x - s.x, z - s.z) < 12) return true; continue; } if (Math.hypot(x - s.x, z - s.z) < (s.capR + 14)) return true; }
    return Math.hypot(x, z) < 16;
  }

  function buildChunk(cx, cz) {
    const grp = new THREE.Group(), ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const isForest = Math.hypot(ox - (-235), oz - (-125)) < 180;
    const nearEdge = Math.hypot(ox, oz) > 1650;
    const nearWater = Math.abs(oz - riverCenterZ(ox)) < 150 || Math.hypot(ox - 140, oz - 80) < 160;
    const segs = (nearEdge || nearWater) ? 16 : 4;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz, h = getTerrainHeight(wx, wz), n = (hash2(wx * 0.08, wz * 0.08) - 0.5) * 0.05;
      pos.setY(i, h);
      const arid = Math.max(0, Math.min(1, (wx - 70) / 140 + (Math.hypot(wx, wz) - 520) / 420));
      c.setRGB(0.34 + n, 0.39 + n, 0.25 + n).lerp(new THREE.Color(0x8a7959), arid * 0.78);
      if (isForest) c.lerp(new THREE.Color(0x413a2c), 0.38);
      if (h < -0.4) c.setRGB(0.28 + n, 0.25 + n, 0.19 + n);
      else if (h > 10) c.setRGB(0.54 + n, 0.49 + n, 0.39 + n);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.position.set(ox, 0, oz); grp.add(mesh);

    const isArid = ox > 180 || Math.hypot(ox, oz) > 650, maxTrees = isForest ? 74 : (isArid ? 8 : 28);
    const pines = [], birches = [], snags = [];
    for (let i = 0; i < maxTrees * 4 && (pines.length + birches.length) < maxTrees; i++) {
      const wx = ox + (hash2(cx * 31 + i * 1.9, cz * 17 + 3.1) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx * 13 + i * 2.7, cz * 29 + 7.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wx) > WORLD_HALF - 180 || Math.abs(wz) > WORLD_HALF - 180) continue;
      if (Math.abs(wz - riverCenterZ(wx)) < 24 || Math.hypot(wx - 140, wz - 80) < 40) continue;
      if (inClearedZone(wx, wz) || getRoadInfo(wx, wz)[0] < 9.5) continue;
      if (cx === 0 && cz === 0 && nearSightline(wx, wz)) continue;
      const r = hash2(wx * 0.7, wz * 0.9), scale = 0.8 + hash2(wx, wz) * 0.65;
      if (r < 0.06) snags.push([wx, wz, scale]); else if (r < 0.24 && !isArid) birches.push([wx, wz, scale]); else pines.push([wx, wz, scale]);
    }
    if (pines.length > 0) {
      const tr = new THREE.InstancedMesh(pineTrunkGeo, pineBarkMat, pines.length), cr = new THREE.InstancedMesh(pineCrownGeo, pineCrownMat, pines.length), ao = new THREE.InstancedMesh(aoGeo, matAO, pines.length);
      for (let i = 0; i < pines.length; i++) {
        const [wx, wz, s] = pines[i], rot = hash2(wx, wz) * Math.PI * 2, lean = (hash2(wz, wx) - 0.5) * 0.08;
        dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set(lean, rot, lean * 0.6); dummy.scale.set(s, s * (0.9 + hash2(i, wx) * 0.35), s); dummy.updateMatrix(); tr.setMatrixAt(i, dummy.matrix); cr.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, GROUND_Y + 0.06, wz); dummy.rotation.set(0, 0, 0); dummy.scale.set(s * 0.95, 1, s * 0.95); dummy.updateMatrix(); ao.setMatrixAt(i, dummy.matrix);
      }
      grp.add(ao, tr, cr);
    }
    if (birches.length > 0) {
      const btr = new THREE.InstancedMesh(birchTrunkGeo, birchBarkMat, birches.length), bcr = new THREE.InstancedMesh(birchCrownGeo, birchCrownMat, birches.length);
      for (let i = 0; i < birches.length; i++) { const [wx, wz, s] = birches[i]; dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set(0, hash2(wx, wz) * Math.PI * 2, (hash2(wx, i) - 0.5) * 0.09); dummy.scale.setScalar(s); dummy.updateMatrix(); btr.setMatrixAt(i, dummy.matrix); bcr.setMatrixAt(i, dummy.matrix); }
      grp.add(btr, bcr);
    }
    if (snags.length > 0) {
      const sIM = new THREE.InstancedMesh(snagGeo, deadWoodMat, snags.length), lIM = new THREE.InstancedMesh(logGeo, deadWoodMat, snags.length);
      for (let i = 0; i < snags.length; i++) {
        const [wx, wz, s] = snags[i];
        dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set((hash2(i, 3) - 0.5) * 0.14, i * 2.1, 0); dummy.scale.setScalar(s * 0.85); dummy.updateMatrix(); sIM.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx + 2.2, GROUND_Y, wz + 1.4); dummy.rotation.set(0, i * 1.4, 0); dummy.scale.setScalar(0.85); dummy.updateMatrix(); lIM.setMatrixAt(i, dummy.matrix);
      }
      grp.add(sIM, lIM);
    }
    const fCnt = isForest ? 62 : (isArid ? 20 : 40), fIM = new THREE.InstancedMesh(tuftGeo, fernMat, fCnt);
    for (let i = 0; i < fCnt; i++) {
      const wx = ox + (hash2(cx * 11 + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 3.7, cz * 9 + 9.4) - 0.5) * CHUNK_SIZE, [rd, , hw] = getRoadInfo(wx, wz);
      if (Math.abs(wz - riverCenterZ(wx)) < 22 || Math.hypot(wx - 140, wz - 80) < 38 || rd < hw + 2.5) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.85 + hash2(wx, wz) * 1.15; dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.set(s, s * 0.9, s); }
      dummy.updateMatrix(); fIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(fIM);
    const bIM = new THREE.InstancedMesh(shrubGeo, shrubMat, isForest ? 22 : 14);
    for (let i = 0; i < (isForest ? 22 : 14); i++) {
      const wx = ox + (hash2(cx * 4 + i * 6.1, cz + 8.3) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 2.9, cz * 3 + 4.7) - 0.5) * CHUNK_SIZE, [rd, , hw] = getRoadInfo(wx, wz);
      if (Math.abs(wz - riverCenterZ(wx)) < 22 || rd < hw + 3.2 || inClearedZone(wx, wz)) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.8 + hash2(wx, wz) * 0.8; dummy.position.set(wx, GROUND_Y, wz); dummy.rotation.set(0, i * 1.2, 0); dummy.scale.setScalar(s); }
      dummy.updateMatrix(); bIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(bIM);
    const rIM = new THREE.InstancedMesh(rockGeo, rockMat, 6);
    for (let i = 0; i < 6; i++) {
      const wx = ox + (hash2(cx * 7 + i * 4.1, cz + 6.3) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 8.2, cz * 5 + 1.9) - 0.5) * CHUNK_SIZE, [rd, , hw] = getRoadInfo(wx, wz);
      if (Math.abs(wz - riverCenterZ(wx)) < 22 || rd < hw + 3.4 || inClearedZone(wx, wz)) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.7 + hash2(wx, wz) * 1.3; dummy.position.set(wx, GROUND_Y + 0.32 * s, wz); dummy.rotation.set(i * 0.4, i * 0.9, 0); dummy.scale.set(s * 1.2, s * 0.65, s); }
      dummy.updateMatrix(); rIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(rIM);
    const stIM = new THREE.InstancedMesh(stoneGeo, rockMat, 14);
    for (let i = 0; i < 14; i++) {
      const wx = ox + (hash2(cx * 5 + i * 2.8, cz * 3 + 7.2) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx * 2 + i * 4.7, cz * 8 + 3.1) - 0.5) * CHUNK_SIZE;
      if (getRoadInfo(wx, wz)[0] < 4.5 || Math.abs(wz - riverCenterZ(wx)) < 20) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { dummy.position.set(wx, GROUND_Y + 0.08, wz); dummy.rotation.set(i, i * 0.6, 0); dummy.scale.set(1.2, 0.55, 1.0); }
      dummy.updateMatrix(); stIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(stIM);
    scene.add(grp); return { group: grp, terrainGeo: geo, ox, oz };
  }

  for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 0; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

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
    for (const s of sectorGroups) { const d = Math.hypot(px - s.x, pz - s.z); if (s.lod) { const far = d > 380; s.group.visible = !far; s.lod.visible = far; } }
  }

  function updateWorld(time, dt) {
    uTime.value = time;
    for (const sm of smokePuffs) {
      const t = (time * 0.14 + sm.phase) % 1;
      sm.mesh.position.set(sm.sx + t * 14, GROUND_Y + 1.6 + t * 28, sm.sz - t * 6);
      sm.mesh.scale.setScalar(0.8 + t * 4.4); sm.mesh.material.opacity = (1 - t) * 0.44;
    }
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) { let dx = dArr[i * 3] + dt * 0.9; if (dx > 30) dx = -30; dArr[i * 3] = dx; }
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
    colliders, targets, updateWorld, updateChunks, getTerrainHeight, getWalkHeight,
    flagMesh: flagMesh04, flagPos: { x: 6.2, z: -31.5, baseY: GROUND_Y },
    sectorFlags, supplySpots, sectors: SECTORS, bridges: BRIDGES, roads: ROADS,
    riverCenterZ, roadCenterX
  };
}
