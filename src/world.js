import * as THREE from 'three';

export const WORLD_HALF = 500;
export const CHUNK_SIZE = 200;

export function roadCenterX(z) {
  return 6 + Math.sin(z * 0.016) * 12;
}

export function riverCenterZ(x) {
  return -195 + Math.sin(x * 0.008) * 38;
}

// Logical 90° MSR Highway + City Street Grid + Rural Forest Trails
// [ax, az, bx, bz, halfWidth, type: 1=paved, 0=dirt]
const ROADS = [
  // Main South-North Supply Route (MSR) at x=36 (clears Sec 04 & all 4 range targets!)
  [36, 320, 36, -75, 4.8, 1],
  [36, -75, 36, -292, 4.8, 1],
  // Sec 04 Outpost feeder spur onto MSR
  [12, -28, 36, -28, 3.4, 0],

  // East-West City Boulevard & Sector 06 (Future Big Iraq-style City Grid, flat y=1.8m!)
  [36, -75, 345, -75, 4.6, 1],     // Main Blvd
  [195, -115, 315, -115, 3.8, 1],  // North City St
  [195, -35, 315, -35, 3.8, 1],    // South City St
  [210, -35, 210, -115, 3.8, 1],   // West City Ave
  [300, -35, 300, -115, 3.8, 1],   // East City Ave
  [255, -18, 255, -292, 4.4, 1],   // Main City Ave straight across East Bridge to Industrial!

  // Industrial / Base South Connector (z=-292 clears both warehouses cleanly!)
  [-45, -292, 255, -292, 4.6, 1],
  [-45, -292, -45, -332, 4.2, 1],  // Straight into Sec 08 Base South Gate

  // North Highway (clears runway cleanly at z=-392!)
  [-285, -392, 255, -392, 4.4, 1],
  [255, -292, 255, -392, 4.2, 1],  // East connector
  [-45, -378, -45, -392, 4.0, 1],  // Sec 08 North Gate spur
  [-285, -355, -285, -392, 4.2, 1],// Sec 09 Airfield spur

  // West Rural Forest Dirt Backroad (Sec 04 -> Sec 05 -> West Bridge -> Airfield)
  [-18, -28, -140, -90, 3.0, 0],
  [-140, -90, -235, -125, 3.0, 0],
  [-235, -125, -255, -200, 3.0, 0],
  [-255, -200, -255, -314, 3.4, 0]
];

// Three perpendicular 90° North-South river bridges aligned straight with roads
export const BRIDGES = [
  { name: 'West Timber', x: -255, z: riverCenterZ(-255), halfW: 3.3, halfL: 18, deckY: 1.35, paved: false },
  { name: 'MSR Hwy',     x: 36,   z: riverCenterZ(36),   halfW: 4.2, halfL: 19, deckY: 1.45, paved: true },
  { name: 'East City',   x: 255,  z: riverCenterZ(255),  halfW: 4.0, halfL: 19, deckY: 1.45, paved: true }
];

export const SECTORS = [
  {
    id: '04', name: 'OUTPOST', x: 0, z: -28, fx: 6.2, fz: -31.5, capR: 16,
    initCap: -1.0, initOwner: -1, crate: [6.6, -25.0],
    covers: [[-6.4, -27.2], [-2.4, -21.3], [4.4, -21.8], [6.8, -26.8], [-4.2, -42.8], [5.8, -40.8], [11.2, -30.5], [15.5, -35.0]]
  },
  {
    id: '05', name: 'FOREST', x: -235, z: -125, fx: -235, fz: -125, capR: 18,
    initCap: -1.0, initOwner: -1, crate: [-229, -121],
    covers: [[-242, -120], [-227, -130], [-240, -135], [-224, -116], [-234, -141]]
  },
  {
    id: '06', name: 'CITY', x: 255, z: -75, fx: 268, fz: -88, capR: 26,
    initCap: 0.0, initOwner: 0, crate: [242, -62],
    covers: [[241, -64], [269, -64], [242, -88], [269, -86], [234, -96]]
  },
  {
    id: '07', name: 'INDUSTRIAL', x: 210, z: -315, fx: 210, fz: -315, capR: 24,
    initCap: -1.0, initOwner: -1, crate: [204, -305],
    covers: [[199, -310], [220, -314], [212, -326], [202, -324], [224, -299]]
  },
  {
    id: '08', name: 'BASE', x: -45, z: -355, fx: -45, fz: -355, capR: 25,
    initCap: -1.0, initOwner: -1, crate: [-45, -346],
    covers: [[-54, -350], [-36, -350], [-52, -365], [-35, -364], [-45, -337]]
  },
  {
    id: '09', name: 'AIRFIELD', x: -285, z: -340, fx: -285, fz: -340, capR: 26,
    initCap: 0.0, initOwner: 0, crate: [-279, -326],
    covers: [[-294, -335], [-274, -335], [-286, -354], [-302, -346], [-268, -322]]
  }
];

function projSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  const cx = ax + vx * t, cz = az + vz * t;
  return [Math.hypot(px - cx, pz - cz), cx, cz];
}

function getRoadInfo(x, z) {
  let bestD = 999, paved = 0, hw = 4.0;
  if (z > -188 && z < 260) {
    const rd = Math.abs(x - roadCenterX(z));
    if (rd < 4.4) { bestD = rd; paved = 0; hw = 3.2; }
  }
  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    const [d] = projSeg(x, z, r[0], r[1], r[2], r[3]);
    if (d < r[4] + 2.0 && d < bestD) { bestD = d; paved = r[5]; hw = r[4]; }
  }
  return [bestD, paved, hw];
}

function flattenPad(h, x, z, cx, cz, rFull, rFade, targetY) {
  const d = Math.hypot(x - cx, z - cz);
  if (d >= rFade) return h;
  const t = Math.max(0, Math.min(1, (rFade - d) / Math.max(0.01, rFade - rFull)));
  const s = t * t * (3 - 2 * t);
  return h * (1 - s) + targetY * s;
}

function flattenRect(h, x, z, cx, cz, hx, hz, fade, targetY) {
  const dx = Math.max(0, Math.abs(x - cx) - hx);
  const dz = Math.max(0, Math.abs(z - cz) - hz);
  const d = Math.hypot(dx, dz);
  if (d >= fade) return h;
  const t = Math.max(0, Math.min(1, (fade - d) / fade));
  const s = t * t * (3 - 2 * t);
  return h * (1 - s) + targetY * s;
}

// Smooth underlying landscape before road grading (calmer hills for realistic driving!)
function getBaseHeight(x, z) {
  let h =
    Math.sin(x * 0.017) * Math.cos(z * 0.016) * 4.4 +
    Math.sin((x + z) * 0.009) * 3.8 +
    Math.cos(x * 0.042 - z * 0.036) * 0.45; // calmer micro-bumps

  const dist = Math.hypot(x, z);
  if (dist > 410) { const rim = (dist - 410) / 90; h += rim * rim * 38; }

  // Preserved Sector 04 & spawn pads
  h = flattenPad(h, x, z, 0, -28, 14, 28, 1.2);
  h = flattenPad(h, x, z, 0, 0, 6, 14, 0.5);
  h = flattenPad(h, x, z, -235, -125, 16, 28, 3.6);
  // Broad dead-flat 130x130m city plateau for Sector 06 (ready for big Iraq-style city!)
  h = flattenRect(h, x, z, 255, -75, 68, 65, 34, 1.8);
  // Industrial, Base & Airfield flat pads
  h = flattenRect(h, x, z, 210, -315, 58, 42, 28, 2.1);
  h = flattenRect(h, x, z, -45, -355, 48, 46, 28, 3.0);
  h = flattenRect(h, x, z, -285, -342, 112, 54, 28, 2.4);

  return h;
}

export function getTerrainHeight(x, z) {
  let h = getBaseHeight(x, z);

  // Automatic level road grading (flat left-to-right roadbed + smooth grassy shoulder!)
  const rDist = Math.abs(z - riverCenterZ(x));
  if (rDist > 21) {
    let bestBlend = 0, roadY = h;
    for (let i = 0; i < ROADS.length; i++) {
      const r = ROADS[i];
      const hw = r[4], shoulder = 10.5;
      // Fast bbox reject
      if (x < Math.min(r[0], r[2]) - hw - shoulder || x > Math.max(r[0], r[2]) + hw + shoulder ||
          z < Math.min(r[1], r[3]) - hw - shoulder || z > Math.max(r[1], r[3]) + hw + shoulder) continue;
      const [d, cx, cz] = projSeg(x, z, r[0], r[1], r[2], r[3]);
      if (d < hw + shoulder) {
        let w = d <= hw + 1.0 ? 1.0 : Math.max(0, 1 - (d - (hw + 1.0)) / (shoulder - 1.0));
        w = w * w * (3 - 2 * w);
        if (w > bestBlend) {
          bestBlend = w;
          const baseCenter = getBaseHeight(cx, cz);
          roadY = Math.max(0.65, baseCenter); // keep roads dry above water
        }
      }
    }
    if (bestBlend > 0) h = h * (1 - bestBlend) + roadY * bestBlend;
  }

  // Carve Kestrel River bed
  if (rDist < 24) {
    const t = Math.max(0, Math.min(1, (24 - rDist) / 14));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + (-1.85) * s;
  }
  // Southern meadow pond
  const pDist = Math.hypot(x - 140, z - 80);
  if (pDist < 38) {
    const t = Math.max(0, Math.min(1, (38 - pDist) / 16));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + (-1.6) * s;
  }
  return h;
}

export function getWalkHeight(x, z) {
  const th = getTerrainHeight(x, z);
  for (let i = 0; i < BRIDGES.length; i++) {
    const b = BRIDGES[i];
    if (Math.abs(x - b.x) <= b.halfW) {
      const dz = Math.abs(z - b.z);
      if (dz <= b.halfL - 7) return Math.max(th, b.deckY);
      if (dz <= b.halfL + 1) {
        const t = Math.max(0, Math.min(1, (b.halfL + 1 - dz) / 8));
        return Math.max(th, th * (1 - t) + b.deckY * t);
      }
    }
  }
  return th;
}

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// --- Offline Procedural Texture Library ---
function makeNoiseCanvas(size, drawFn) {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  drawFn(cv.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#3e6285'); g.addColorStop(0.28, '#6f92ad');
  g.addColorStop(0.46, '#aebcc2'); g.addColorStop(0.51, '#cfd3c7');
  g.addColorStop(0.56, '#b7c1b8'); g.addColorStop(1.0, '#5a6354');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
  const sg = ctx.createRadialGradient(135, 114, 4, 135, 114, 92);
  sg.addColorStop(0.0, 'rgba(255,248,224,0.92)'); sg.addColorStop(0.22, 'rgba(255,232,186,0.48)');
  sg.addColorStop(1.0, 'rgba(255,220,165,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(232,235,230,0.34)' : 'rgba(182,193,200,0.22)';
    ctx.beginPath();
    ctx.ellipse(hash2(i * 3.7, 1.9) * 512, 22 + hash2(i * 2.1, 7.3) * 86, 28 + hash2(i, 4.4) * 58, 4 + hash2(i, 9.1) * 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTerrainDetailTex() {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#e8e8e4'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) {
      const x = hash2(i * 1.3, 4.1) * s, y = hash2(i * 2.9, 8.7) * s;
      const v = 185 + Math.floor(hash2(x, y) * 65);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
      ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 4 === 0 ? 2 : 1);
    }
  });
}

function makeRoadAsphaltTex() {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#3d403e'; ctx.fillRect(0, 0, s, s);
    // Subtle dark wheel-track wear lanes
    ctx.fillStyle = 'rgba(22,24,22,0.28)';
    ctx.fillRect(22, 0, 22, s); ctx.fillRect(84, 0, 22, s);
    for (let i = 0; i < 1600; i++) {
      const v = 42 + Math.floor(hash2(i * 2.3, 4.9) * 38);
      ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
      ctx.fillRect(hash2(i * 1.9, 7.1) * s, hash2(i * 3.4, 2.2) * s, 2, 2);
    }
    // Faded white shoulder stripes & dashed centerline
    ctx.fillStyle = 'rgba(205,204,192,0.42)';
    ctx.fillRect(5, 0, 3, s); ctx.fillRect(s - 8, 0, 3, s);
    ctx.fillStyle = 'rgba(218,196,120,0.68)';
    ctx.fillRect(s / 2 - 2, 16, 4, 48); ctx.fillRect(s / 2 - 2, 86, 4, 34);
  });
}

function makeRoadDirtTex() {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#827153'; ctx.fillRect(0, 0, s, s);
    // Dual worn tire ruts & dusty gravel edge
    ctx.fillStyle = 'rgba(84,68,46,0.46)';
    ctx.fillRect(22, 0, 24, s); ctx.fillRect(82, 0, 24, s);
    ctx.fillStyle = 'rgba(148,132,96,0.28)';
    ctx.fillRect(50, 0, 28, s);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(60,48,32,0.16)' : 'rgba(200,185,150,0.14)';
      ctx.fillRect(hash2(i * 3.1, 1.8) * s, hash2(i * 1.4, 7.2) * s, 2, 2);
    }
  });
}

function makeConcreteTex(base, grime) {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,252,240,0.06)';
      ctx.fillRect(hash2(i * 3.1, 2.2) * s, hash2(i * 1.7, 9.3) * s, 2, 2);
    }
    ctx.strokeStyle = 'rgba(28,30,26,0.28)'; ctx.lineWidth = 1.5; ctx.strokeRect(1, 1, s - 2, s - 2);
    ctx.beginPath(); ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2); ctx.stroke();
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(0,0,0,0.05)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, grime);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  });
}

function makeMetalTex(base) {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, 0, 3, s);
      ctx.fillStyle = 'rgba(255,255,245,0.08)'; ctx.fillRect(x + 3, 0, 2, s);
    }
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(105,62,40,0.22)' : 'rgba(20,22,20,0.16)';
      ctx.fillRect(hash2(i * 4.2, 2.3) * s, hash2(i, 7.1) * s, 4 + (i % 8), 8 + (i % 18));
    }
  });
}

function makeWoodTex(base, dark) {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) { ctx.fillStyle = x % 12 === 0 ? dark : 'rgba(0,0,0,0.1)'; ctx.fillRect(x, 0, 1.5, s); }
    for (let i = 0; i < 220; i++) { ctx.fillStyle = 'rgba(25,18,12,0.18)'; ctx.fillRect(hash2(i * 2.1, 3.3) * s, hash2(i * 5.7, 1.1) * s, 2, 10 + (i % 14)); }
  });
}

function makeSandbagTex() {
  return makeNoiseCanvas(64, (ctx, s) => {
    ctx.fillStyle = '#8b7e62'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = '#6f634b'; ctx.fillRect(0, y + 13, s, 3);
      ctx.fillStyle = '#9c8f73'; ctx.fillRect(0, y, s, 3);
      const off = (y / 16) % 2 === 0 ? 0 : 16;
      ctx.fillStyle = '#5e533e'; ctx.fillRect(off + 15, y, 2, 16); ctx.fillRect(off + 47, y, 2, 16);
    }
  });
}

function makeSpruceSkirtTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 24; i++) {
    const bx = (i / 24) * 128 + (hash2(i, 2.1) - 0.5) * 6;
    const drop = 68 + hash2(i * 3.1, 5.4) * 58, w = 10 + hash2(i, 8.2) * 8;
    for (const ox of [-128, 0, 128]) {
      const cx = bx + ox, shade = hash2(i * 1.7, 3.3);
      ctx.fillStyle = shade > 0.5 ? '#2f4126' : (shade > 0.25 ? '#24341e' : '#3a4c2d');
      ctx.beginPath(); ctx.moveTo(cx - w * 0.65, 0); ctx.lineTo(cx + w * 0.65, 0);
      ctx.lineTo(cx + w * 0.42, drop * 0.55); ctx.lineTo(cx + (hash2(i, 4.1) - 0.5) * 4, drop);
      ctx.lineTo(cx - w * 0.42, drop * 0.58); ctx.closePath(); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFernTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 18; i++) {
    const x0 = 14 + (i / 18) * 36, h = 22 + hash2(i, 4.2) * 38;
    const lean = (i - 9) * 2.1 + (hash2(i, 1.3) - 0.5) * 6;
    ctx.strokeStyle = i % 4 === 0 ? '#6e6a42' : (i % 2 === 0 ? '#42522d' : '#354424');
    ctx.lineWidth = i % 3 === 0 ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(x0, 64); ctx.quadraticCurveTo(x0 + lean * 0.45, 64 - h * 0.6, x0 + lean, 64 - h); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAOTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(10,12,8,0.52)'); g.addColorStop(0.55, 'rgba(12,14,10,0.26)'); g.addColorStop(1.0, 'rgba(12,14,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

function makeTuftGeo() {
  const a = new THREE.PlaneGeometry(1.15, 0.78); a.translate(0, 0.34, 0);
  const b = new THREE.PlaneGeometry(1.15, 0.78); b.rotateY(Math.PI / 2); b.translate(0, 0.34, 0);
  const pa = a.attributes.position.array, pb = b.attributes.position.array;
  const ua = a.attributes.uv.array, ub = b.attributes.uv.array;
  const ia = a.index.array, ib = b.index.array;
  const pos = new Float32Array(pa.length + pb.length); pos.set(pa, 0); pos.set(pb, pa.length);
  const uv = new Float32Array(ua.length + ub.length); uv.set(ua, 0); uv.set(ub, ua.length);
  const idx = new Uint16Array(ia.length + ib.length); idx.set(ia, 0);
  const vertOff = pa.length / 3;
  for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + vertOff;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  return geo;
}

// Build crisp terrain-hugging 3D road ribbon mesh (skips river bridge span!)
function addRoadRibbon(parent, ax, az, bx, bz, halfW, mat) {
  const len = Math.hypot(bx - ax, bz - az);
  const segs = Math.max(4, Math.ceil(len / 8));
  const ux = (bx - ax) / len, uz = (bz - az) / len;
  const nx = -uz, nz = ux;
  const pos = [], uvs = [], idx = [];
  let vIdx = 0, openStrip = false;

  for (let i = 0; i <= segs; i++) {
    const d = (i / segs) * len;
    const cx = ax + ux * d, cz = az + uz * d;
    const skipBridge = Math.abs(cz - riverCenterZ(cx)) < 17.5;
    if (skipBridge) { openStrip = false; continue; }

    const lx = cx - nx * halfW, lz = cz - nz * halfW;
    const rx = cx + nx * halfW, rz = cz + nz * halfW;
    const yL = getTerrainHeight(lx, lz) + 0.09;
    const yR = getTerrainHeight(rx, rz) + 0.09;
    pos.push(lx, yL, lz, rx, yR, rz);
    const vCoord = d / 14;
    uvs.push(0, vCoord, 1, vCoord);
    if (openStrip) {
      idx.push(vIdx - 2, vIdx, vIdx - 1, vIdx - 1, vIdx, vIdx + 1);
    }
    vIdx += 2;
    openStrip = true;
  }
  if (idx.length === 0) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  parent.add(new THREE.Mesh(geo, mat));
}

export function buildWorld(scene) {
  const colliders = [], targets = [], sectorGroups = [], sectorFlags = [], supplySpots = [];

  scene.background = new THREE.Color(0xbac5be);
  scene.fog = new THREE.FogExp2(0xbac5be, 0.0029);
  for (const ch of scene.children) {
    if (ch.isHemisphereLight) { ch.color.setHex(0x95b6d2); ch.groundColor.setHex(0x3f4330); ch.intensity = 0.96; }
    else if (ch.isDirectionalLight) { ch.color.setHex(0xfff0d2); ch.intensity = 1.42; ch.position.set(-140, 68, 70); }
  }

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(540, 22, 12),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(skyDome);

  const concreteTex = makeConcreteTex('#73736b', 'rgba(28,30,24,0.38)');
  const concreteDarkTex = makeConcreteTex('#4c4e47', 'rgba(18,20,16,0.48)');
  const steelTex = makeMetalTex('#545a5a');
  const rustTex = makeMetalTex('#684638');
  const woodTex = makeWoodTex('#5c4a35', '#3c2f20');
  const barkTex = makeWoodTex('#45372a', '#2a2017');
  const plasterTex = makeConcreteTex('#9f927a', 'rgba(66,54,38,0.34)'); // warm sandstone/Iraq stucco tone!
  const terrainTex = makeTerrainDetailTex(); terrainTex.repeat.set(16, 16);
  const aoTex = makeAOTex();

  const matRoadPaved = new THREE.MeshLambertMaterial({
    map: makeRoadAsphaltTex(), side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  const matRoadDirt = new THREE.MeshLambertMaterial({
    map: makeRoadDirtTex(), side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  const matConcrete = new THREE.MeshPhongMaterial({ map: concreteTex, bumpMap: concreteTex, bumpScale: 0.04, specular: 0x20221e, shininess: 6 });
  const matConcreteDark = new THREE.MeshPhongMaterial({ map: concreteDarkTex, bumpMap: concreteDarkTex, bumpScale: 0.04, specular: 0x1a1c19, shininess: 5 });
  const matSandbag = new THREE.MeshLambertMaterial({ map: makeSandbagTex() });
  const matWood = new THREE.MeshPhongMaterial({ map: woodTex, specular: 0x161411, shininess: 4 });
  const matCrate = new THREE.MeshLambertMaterial({ map: makeConcreteTex('#495239', 'rgba(20,24,16,0.4)') });
  const matMetal = new THREE.MeshPhongMaterial({ map: makeMetalTex('#353a38'), specular: 0x3b3f3d, shininess: 18 });
  const matSteel = new THREE.MeshPhongMaterial({ map: steelTex, bumpMap: steelTex, bumpScale: 0.05, specular: 0x3b3f3d, shininess: 16 });
  const matRust = new THREE.MeshPhongMaterial({ map: rustTex, specular: 0x2c2420, shininess: 8 });
  const matPlaster = new THREE.MeshPhongMaterial({ map: plasterTex, bumpMap: plasterTex, bumpScale: 0.03, specular: 0x1c1c19, shininess: 4 });
  const matRoof = new THREE.MeshPhongMaterial({ map: makeMetalTex('#4c4138'), specular: 0x22201d, shininess: 6 });
  const matWindowDark = new THREE.MeshLambertMaterial({ color: 0x1d2324 });
  const matRunway = new THREE.MeshLambertMaterial({ map: makeRoadAsphaltTex() });
  const matStripe = new THREE.MeshBasicMaterial({ color: 0xc2c2b6 });
  const matAO = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.8 });
  const matWire = new THREE.LineBasicMaterial({ color: 0x1c1f1c });

  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainTex });
  const trunkMat = new THREE.MeshLambertMaterial({ map: barkTex });
  const spruceMat = new THREE.MeshLambertMaterial({ map: makeSpruceSkirtTex(), alphaTest: 0.4, side: THREE.DoubleSide });
  const fernMat = new THREE.MeshLambertMaterial({ map: makeFernTex(), alphaTest: 0.4, side: THREE.DoubleSide });
  const bushMat = new THREE.MeshLambertMaterial({ map: makeSpruceSkirtTex(), alphaTest: 0.42, color: 0x8ea077, side: THREE.DoubleSide });
  const rockMat = new THREE.MeshPhongMaterial({ map: concreteDarkTex, bumpMap: concreteDarkTex, bumpScale: 0.06, specular: 0x20211e, shininess: 4 });

  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.30, 12.6, 6);
  const tier1Geo = new THREE.ConeGeometry(3.2, 4.4, 7, 1, true);
  const tier2Geo = new THREE.ConeGeometry(2.65, 3.8, 7, 1, true);
  const tier3Geo = new THREE.ConeGeometry(2.05, 3.2, 7, 1, true);
  const tier4Geo = new THREE.ConeGeometry(1.35, 2.8, 6, 1, true);
  const tuftGeo = makeTuftGeo();
  const aoGeo = new THREE.PlaneGeometry(5.6, 5.6); aoGeo.rotateX(-Math.PI / 2);
  const rockGeo = new THREE.DodecahedronGeometry(1.15, 1);

  // Lay ALL crisp terrain-hugging road ribbons right on top of the graded roadbeds!
  const roadGroup = new THREE.Group();
  for (const r of ROADS) addRoadRibbon(roadGroup, r[0], r[1], r[2], r[3], r[4], r[5] ? matRoadPaved : matRoadDirt);
  scene.add(roadGroup);

  function addAO(parent, x, z, w, d) {
    const m = new THREE.Mesh(aoGeo, matAO); m.scale.set(w / 5.6, 1, d / 5.6);
    m.position.set(x, getTerrainHeight(x, z) + 0.07, z); parent.add(m);
  }

  function addBox(parent, w, h, d, x, yBottom, z, mat, hard = true, addCol = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, yBottom + h * 0.5, z); parent.add(m);
    if (addCol) colliders.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minY: yBottom, maxY: yBottom + h, minZ: z - d * 0.5, maxZ: z + d * 0.5, hard });
    return m;
  }

  function addFlag(parent, fx, fz, initColor) {
    const fy = getTerrainHeight(fx, fz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 8.2, 6), matMetal);
    pole.position.set(fx, fy + 4.1, fz); parent.add(pole);
    const flagGeom = new THREE.PlaneGeometry(2.1, 1.25, 4, 1); flagGeom.translate(1.05, 0, 0);
    const flagMesh = new THREE.Mesh(flagGeom, new THREE.MeshLambertMaterial({ color: initColor, side: THREE.DoubleSide }));
    flagMesh.position.set(fx, fy + 7.2, fz); parent.add(flagMesh);
    const baseX = []; const fp = flagGeom.attributes.position;
    for (let i = 0; i < fp.count; i++) baseX.push(fp.getX(i));
    sectorFlags.push({ mesh: flagMesh, geom: flagGeom, baseX, baseY: fy, x: fx, z: fz });
    return flagMesh;
  }

  function addHouse(parent, cx, cz, w, d, h, wallMat, roofMat, doorSouth = true) {
    const y = getTerrainHeight(cx, cz);
    addAO(parent, cx, cz, w + 4.2, d + 4.2);
    const dz = doorSouth ? d * 0.5 - 0.2 : -d * 0.5 + 0.2;
    const bz = doorSouth ? -d * 0.5 + 0.2 : d * 0.5 - 0.2;
    addBox(parent, w, 0.22, d, cx, y - 0.08, cz, matConcreteDark, true, false);
    addBox(parent, w + 0.9, 0.32, d + 0.9, cx, y + h, cz, roofMat, true, true);
    addBox(parent, w + 0.3, 0.38, d * 0.58, cx, y + h + 0.32, cz, roofMat, true, false);
    addBox(parent, w, h, 0.38, cx, y, cz + bz, wallMat, true, true);
    addBox(parent, 0.38, h, d, cx - w * 0.5 + 0.19, y, cz, wallMat, true, true);
    addBox(parent, 0.38, h, d, cx + w * 0.5 - 0.19, y, cz, wallMat, true, true);
    const sideW = (w - 2.1) * 0.5;
    addBox(parent, sideW, h, 0.38, cx - w * 0.5 + sideW * 0.5, y, cz + dz, wallMat, true, true);
    addBox(parent, sideW, h, 0.38, cx + w * 0.5 - sideW * 0.5, y, cz + dz, wallMat, true, true);
    addBox(parent, 2.35, 0.18, 0.52, cx, y + 2.2, cz + dz, matWood, false, false);
    for (const sgn of [-1, 1]) {
      const wx = cx + sgn * (w * 0.5 + 0.02);
      addBox(parent, 0.12, 0.95, 1.1, wx, y + 1.15, cz, matWindowDark, false, false);
      addBox(parent, 0.18, 0.12, 1.28, wx, y + 1.06, cz, matWood, false, false);
    }
  }

  function addUtilityPoleLine(parent, coords) {
    for (let i = 0; i < coords.length; i++) {
      const [x, z] = coords[i], y = getTerrainHeight(x, z);
      const pGrp = new THREE.Group(); pGrp.position.set(x, y, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.2, 6), matWood);
      post.position.y = 4.1; pGrp.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.14), matWood);
      arm.position.y = 7.45; pGrp.add(arm);
      parent.add(pGrp);
      colliders.push({ minX: x - 0.18, maxX: x + 0.18, minY: y, maxY: y + 8, minZ: z - 0.18, maxZ: z + 0.18, hard: false });
      if (i > 0) {
        const [px, pz] = coords[i - 1], py = getTerrainHeight(px, pz);
        for (const ox of [-0.82, 0.82]) {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(px + ox, py + 7.48, pz),
            new THREE.Vector3((px + x) * 0.5 + ox, (py + y) * 0.5 + 6.55, (pz + z) * 0.5),
            new THREE.Vector3(x + ox, y + 7.48, z)
          );
          parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(6)), matWire));
        }
      }
    }
  }

  // --- SECTOR 04: ORIGINAL FORWARD OUTPOST (Preserved!) ---
  const g04 = new THREE.Group(); scene.add(g04);
  const bx = -11.5, bz = -30, by = getTerrainHeight(bx, bz);
  addAO(g04, bx, bz, 11.2, 9.2);
  addBox(g04, 7.0, 0.25, 5.2, bx, by - 0.1, bz, matConcreteDark, true, false);
  addBox(g04, 7.5, 0.36, 5.7, bx, by + 2.8, bz, matConcreteDark, true, true);
  addBox(g04, 7.0, 2.85, 0.45, bx, by, bz - 2.38, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 5.2, bx - 3.28, by, bz, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 1.8, bx + 3.28, by, bz - 1.7, matConcrete, true, true);
  addBox(g04, 0.45, 1.2, 1.6, bx + 3.28, by, bz, matConcrete, true, true);
  addBox(g04, 0.45, 0.8, 1.6, bx + 3.28, by + 2.05, bz, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 1.8, bx + 3.28, by, bz + 1.7, matConcrete, true, true);
  addBox(g04, 2.4, 2.85, 0.45, bx - 2.3, by, bz + 2.38, matConcrete, true, true);
  addBox(g04, 2.4, 2.85, 0.45, bx + 2.3, by, bz + 2.38, matConcrete, true, true);
  addBox(g04, 7.5, 0.28, 0.3, bx, by + 3.16, bz - 2.7, matConcrete, true, false);
  addBox(g04, 0.06, 4.2, 0.06, bx - 2.8, by + 3.16, bz - 2.0, matMetal, false, false);
  addBox(g04, 2.6, 0.95, 0.65, bx + 5.1, getTerrainHeight(bx + 5.1, bz + 2.5), bz + 2.5, matSandbag, false, true);

  const wx = 11.2, wz = -26.5, wy = getTerrainHeight(wx, wz);
  addAO(g04, wx, wz, 5.2, 5.2);
  for (const dx of [-1.25, 1.25]) for (const dz of [-1.25, 1.25]) addBox(g04, 0.24, 5.2, 0.24, wx + dx, wy, wz + dz, matWood, false, true);
  addBox(g04, 3.1, 0.22, 3.1, wx, wy + 3.2, wz, matWood, false, false);
  addBox(g04, 3.1, 0.95, 0.16, wx, wy + 3.42, wz - 1.48, matWood, false, false);
  addBox(g04, 3.1, 0.95, 0.16, wx, wy + 3.42, wz + 1.48, matWood, false, false);
  addBox(g04, 0.16, 0.95, 3.1, wx - 1.48, wy + 3.42, wz, matWood, false, false);
  addBox(g04, 0.16, 0.95, 3.1, wx + 1.48, wy + 3.42, wz, matWood, false, false);
  addBox(g04, 3.6, 0.18, 3.6, wx, wy + 5.2, wz, matRoof, true, false);

  for (const [x, z, w, h, d] of [[-2.4, -20, 3.6, 1.0, 0.65], [4.4, -20.5, 3.8, 1.0, 0.65], [-4.2, -41.5, 4.2, 1.05, 0.7], [5.8, -39.5, 3.8, 1.05, 0.7]]) {
    addBox(g04, w, h, d, x, getTerrainHeight(x, z), z, matSandbag, false, true);
    addAO(g04, x, z, w + 1.8, 2.2);
  }
  for (const [x, z, w, h, d] of [[6.6, -25.0, 1.3, 0.95, 1.0], [7.9, -25.3, 0.9, 0.75, 0.9], [-6.6, -34.2, 1.4, 1.0, 1.1], [-12.2, -30.5, 1.1, 0.85, 0.95]]) {
    addBox(g04, w, h, d, x, getTerrainHeight(x, z), z, matCrate, false, true);
  }
  // Utility pole line with real sagging wires along the MSR Highway!
  addUtilityPoleLine(g04, [[43.5, 12], [43.5, -24], [43.5, -60], [43.5, -96], [43.5, -132], [43.5, -162]]);

  const flagMesh04 = addFlag(g04, 6.2, -31.5, 0x7d3830);
  supplySpots.push([6.6, -25.0]);

  const sightTargets = [[0, -39], [15, -64], [-18, -102], [24, -148]];
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2c302e, shininess: 30, specular: 0x454a46 });
  for (const [tx, tz] of sightTargets) {
    const ty = getTerrainHeight(tx, tz);
    const pivot = new THREE.Group(); pivot.position.set(tx, ty, tz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), matWood); post.position.y = 0.47;
    const mat = tMatBase.clone();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); head.position.y = 1.82;
    pivot.add(post, torso, head); g04.add(pivot);
    targets.push({ group: pivot, mat, x: tx, y: ty, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }
  sectorGroups.push({ group: g04, lod: null, x: 0, z: -28 });

  // --- SECTOR 05: DENSE FOREST ---
  const g05 = new THREE.Group(); scene.add(g05);
  addHouse(g05, -242, -129, 5.4, 4.2, 2.6, matWood, matRoof, true);
  addBox(g05, 4.2, 1.0, 0.7, -231, getTerrainHeight(-231, -118), -118, matSandbag, false, true);
  addBox(g05, 3.6, 1.0, 0.7, -239, getTerrainHeight(-239, -135), -135, matSandbag, false, true);
  addBox(g05, 1.4, 0.95, 1.1, -229, getTerrainHeight(-229, -121), -121, matCrate, false, true);
  addFlag(g05, -235, -125, 0x7d3830);
  supplySpots.push([-229, -121]);
  const lod05 = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 7), matWood);
  lod05.position.set(-235, getTerrainHeight(-235, -125) + 2.5, -125); scene.add(lod05);
  sectorGroups.push({ group: g05, lod: lod05, x: -235, z: -125 });

  // --- SECTOR 06: PRE-GRADED 6-BLOCK CITY GRID (Buildings aligned off streets, ready for Big City expansion!) ---
  const g06 = new THREE.Group(); scene.add(g06);
  // Corner buildings sitting cleanly on the flat sidewalks along z=-75 Blvd & x=255 Ave!
  addHouse(g06, 232, -57, 7.6, 5.6, 3.2, matPlaster, matRoof, false);
  addHouse(g06, 278, -57, 8.2, 5.8, 3.4, matPlaster, matRoof, false);
  addHouse(g06, 232, -96, 7.8, 5.8, 3.4, matPlaster, matRoof, true);
  addHouse(g06, 278, -96, 7.4, 5.6, 3.2, matPlaster, matRoof, true);
  addBox(g06, 5.6, 0.95, 0.55, 241, getTerrainHeight(241, -66), -66, matConcrete, true, true);
  addBox(g06, 5.6, 0.95, 0.55, 270, getTerrainHeight(270, -84), -84, matConcrete, true, true);
  addBox(g06, 1.4, 0.95, 1.1, 242, getTerrainHeight(242, -62), -62, matCrate, false, true);
  addUtilityPoleLine(g06, [[246, -42], [246, -82], [246, -122], [246, -148]]);
  addFlag(g06, 268, -88, 0x9a947c);
  supplySpots.push([242, -62]);
  const lod06 = new THREE.Mesh(new THREE.BoxGeometry(56, 4.5, 48), matPlaster);
  lod06.position.set(255, 4.0, -75); scene.add(lod06);
  sectorGroups.push({ group: g06, lod: lod06, x: 255, z: -75 });

  // --- SECTOR 07: INDUSTRIAL AREA ---
  const g07 = new THREE.Group(); scene.add(g07);
  function addWarehouse(cx, cz) {
    const y = getTerrainHeight(cx, cz), w = 11.5, d = 15.5, h = 5.0;
    addAO(g07, cx, cz, w + 5, d + 5);
    addBox(g07, w, 0.2, d, cx, y - 0.08, cz, matConcreteDark, true, false);
    addBox(g07, w + 0.8, 0.35, d + 0.8, cx, y + h, cz, matMetal, true, true);
    addBox(g07, 0.4, h, d, cx - w * 0.5 + 0.2, y, cz, matSteel, true, true);
    addBox(g07, 0.4, h, d, cx + w * 0.5 - 0.2, y, cz, matSteel, true, true);
    const seg = (w - 4.4) * 0.5;
    addBox(g07, seg, h, 0.4, cx - w * 0.5 + seg * 0.5, y, cz + d * 0.5, matSteel, true, true);
    addBox(g07, seg, h, 0.4, cx + w * 0.5 - seg * 0.5, y, cz + d * 0.5, matSteel, true, true);
    addBox(g07, seg, h, 0.4, cx - w * 0.5 + seg * 0.5, y, cz - d * 0.5, matSteel, true, true);
    addBox(g07, seg, h, 0.4, cx + w * 0.5 - seg * 0.5, y, cz - d * 0.5, matSteel, true, true);
    addBox(g07, 0.14, 0.8, d * 0.72, cx - w * 0.5 - 0.02, y + 3.6, cz, matWindowDark, false, false);
    addBox(g07, 0.14, 0.8, d * 0.72, cx + w * 0.5 + 0.02, y + 3.6, cz, matWindowDark, false, false);
  }
  addWarehouse(192, -315); addWarehouse(229, -315);
  const smkY = getTerrainHeight(232, -338);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 22, 8), matConcrete);
  stack.position.set(232, smkY + 11, -338); g07.add(stack);
  colliders.push({ minX: 230.2, maxX: 233.8, minY: smkY, maxY: smkY + 22, minZ: -339.8, maxZ: -336.2, hard: true });
  addBox(g07, 2.5, 2.6, 6.0, 207, getTerrainHeight(207, -336), -336, matRust, true, true);
  addBox(g07, 1.4, 0.95, 1.1, 204, getTerrainHeight(204, -305), -305, matCrate, false, true);
  addFlag(g07, 210, -315, 0x7d3830);
  supplySpots.push([204, -305]);
  const lod07 = new THREE.Group();
  const l7a = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 16), matSteel); l7a.position.set(210, 5.1, -315);
  const l7b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 22, 6), matConcrete); l7b.position.set(232, smkY + 11, -338);
  lod07.add(l7a, l7b); scene.add(lod07);
  sectorGroups.push({ group: g07, lod: lod07, x: 210, z: -315 });

  // --- SECTOR 08: ENEMY MILITARY BASE ---
  const g08 = new THREE.Group(); scene.add(g08);
  const b8y = getTerrainHeight(-45, -355);
  addBox(g08, 18, 2.4, 0.65, -62, b8y, -332, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -28, b8y, -332, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -62, b8y, -378, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -28, b8y, -378, matConcrete, true, true);
  addBox(g08, 0.65, 2.4, 46, -71, b8y, -355, matConcrete, true, true);
  addBox(g08, 0.65, 2.4, 46, -19, b8y, -355, matConcrete, true, true);
  addHouse(g08, -60, -356, 7.6, 5.4, 3.0, matConcrete, matConcreteDark, true);
  addHouse(g08, -30, -356, 7.6, 5.4, 3.0, matConcrete, matConcreteDark, true);
  addBox(g08, 2.0, 17, 2.0, -56, b8y, -371, matMetal, true, true);
  addBox(g08, 5.2, 0.5, 1.4, -56, b8y + 17.2, -371, matSteel, true, false);
  addBox(g08, 4.0, 1.0, 0.7, -51, b8y, -342, matSandbag, false, true);
  addBox(g08, 4.0, 1.0, 0.7, -39, b8y, -342, matSandbag, false, true);
  addBox(g08, 1.5, 0.95, 1.1, -45, b8y, -346, matCrate, false, true);
  addFlag(g08, -45, -355, 0x7d3830);
  supplySpots.push([-45, -346]);
  const lod08 = new THREE.Group();
  const l8a = new THREE.Mesh(new THREE.BoxGeometry(44, 4, 38), matConcrete); l8a.position.set(-45, b8y + 2, -355);
  const l8b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 18, 2.2), matMetal); l8b.position.set(-56, b8y + 9, -371);
  lod08.add(l8a, l8b); scene.add(lod08);
  sectorGroups.push({ group: g08, lod: lod08, x: -45, z: -355 });

  // --- SECTOR 09: REMOTE AIRFIELD ---
  const g09 = new THREE.Group(); scene.add(g09);
  const ry9 = 2.48;
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(210, 18), matRunway);
  runway.rotation.x = -Math.PI / 2; runway.rotation.z = Math.PI / 2;
  // Re-orient stripes East-West cleanly
  const rwPlane = new THREE.Mesh(new THREE.PlaneGeometry(210, 18), matConcreteDark);
  rwPlane.rotation.x = -Math.PI / 2; rwPlane.position.set(-285, ry9, -345); g09.add(rwPlane);
  void runway;
  for (let rx = -380; rx <= -190; rx += 18) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.55), matStripe);
    dash.rotation.x = -Math.PI / 2; dash.position.set(rx, ry9 + 0.03, -345); g09.add(dash);
  }
  const hy = getTerrainHeight(-276, -314);
  addAO(g09, -276, -314, 21, 19);
  addBox(g09, 16, 0.2, 14, -276, hy - 0.06, -314, matConcreteDark, true, false);
  addBox(g09, 17.0, 0.48, 15.0, -276, hy + 6.2, -314, matMetal, true, true);
  addBox(g09, 0.45, 6.2, 14, -284, hy, -314, matSteel, true, true);
  addBox(g09, 0.45, 6.2, 14, -268, hy, -314, matSteel, true, true);
  addBox(g09, 4.2, 12.5, 4.2, -248, hy, -314, matConcrete, true, true);
  addBox(g09, 5.4, 2.2, 5.4, -248, hy + 12.5, -314, matSteel, true, true);
  addBox(g09, 5.6, 1.0, 5.6, -248, hy + 13.0, -314, matWindowDark, false, false);
  addBox(g09, 1.6, 0.95, 1.2, -279, hy, -326, matCrate, false, true);
  addFlag(g09, -285, -340, 0x9a947c);
  supplySpots.push([-279, -326]);
  const lod09 = new THREE.Group();
  const l9a = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 14), matSteel); l9a.position.set(-276, hy + 3.2, -314);
  const l9b = new THREE.Mesh(new THREE.BoxGeometry(4.5, 14, 4.5), matConcrete); l9b.position.set(-248, hy + 7, -314);
  lod09.add(l9a, l9b); scene.add(lod09);
  sectorGroups.push({ group: g09, lod: lod09, x: -285, z: -340 });

  // --- WATER ---
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x38525b, specular: 0x9ab0b8, shininess: 48, transparent: true, opacity: 0.86 });
  const rGeo = new THREE.PlaneGeometry(1000, 26, 48, 1); rGeo.rotateX(-Math.PI / 2);
  const rPos = rGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) { const wx = rPos.getX(i); rPos.setZ(i, rPos.getZ(i) + riverCenterZ(wx)); rPos.setY(i, -0.35); }
  rGeo.computeVertexNormals(); scene.add(new THREE.Mesh(rGeo, riverMat));
  const pond = new THREE.Mesh(new THREE.CircleGeometry(33, 20), riverMat);
  pond.rotation.x = -Math.PI / 2; pond.position.set(140, -0.35, 80); scene.add(pond);

  // --- THREE PERPENDICULAR BRIDGES ---
  for (const b of BRIDGES) {
    const bm = b.paved ? matConcrete : matWood, deckLen = (b.halfL - 6) * 2;
    addBox(scene, b.halfW * 2, 0.35, deckLen, b.x, b.deckY - 0.35, b.z, bm, b.paved, false);
    for (const sgn of [-1, 1]) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2, 0.32, 8.6), bm);
      ramp.position.set(b.x, b.deckY * 0.5, b.z + sgn * (b.halfL - 2.5));
      ramp.rotation.x = sgn * 0.16; scene.add(ramp);
    }
    addBox(scene, 0.35, 0.72, deckLen, b.x - b.halfW + 0.15, b.deckY, b.z, b.paved ? matConcreteDark : matWood, true, false);
    addBox(scene, 0.35, 0.72, deckLen, b.x + b.halfW - 0.15, b.deckY, b.z, b.paved ? matConcreteDark : matWood, true, false);
  }

  // --- CHUNK STREAMING ---
  const chunks = new Map(), dummy = new THREE.Object3D();

  function nearSightline(tx, tz) {
    for (const [sx, sz] of sightTargets) {
      const lenSq = sx * sx + sz * sz, t = Math.max(0, Math.min(1, (tx * sx + tz * sz) / lenSq));
      if (Math.hypot(tx - sx * t, tz - sz * t) < 6.5) return true;
    }
    return false;
  }

  function inClearedZone(x, z) {
    // Keep Sector 06 City Plateau clear for big city expansion!
    if (x > 186 && x < 326 && z > -142 && z < -8) return true;
    if (Math.abs(x + 285) < 118 && Math.abs(z + 342) < 56) return true;
    for (const s of SECTORS) {
      if (s.id === '05') { if (Math.hypot(x - s.x, z - s.z) < 12) return true; continue; }
      if (Math.hypot(x - s.x, z - s.z) < (s.capR + 12)) return true;
    }
    return Math.hypot(x, z) < 15;
  }

  function buildChunk(cx, cz) {
    const grp = new THREE.Group(), ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const isForest = Math.hypot(ox - (-235), oz - (-125)) < 180;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, 16, 16); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz, h = getTerrainHeight(wx, wz);
      pos.setY(i, h);
      const n = (hash2(wx * 0.14, wz * 0.14) - 0.5) * 0.08;
      if (h < -0.45) c.setRGB(0.32 + n, 0.29 + n, 0.22 + n);
      else if (h > 14) c.setRGB(0.41 + n, 0.40 + n, 0.35 + n);
      else if (h > 6) c.setRGB(0.43 + n, 0.43 + n, 0.29 + n);
      else c.setRGB(0.34 + n, 0.39 + n, 0.25 + n);
      // Warm dusty earth tint across the graded Sector 06 City Plateau
      if (wx > 192 && wx < 318 && wz > -135 && wz < -15) c.lerp(new THREE.Color(0x88795d), 0.55);
      else if (Math.hypot(wx, wz + 28) < 22) c.lerp(new THREE.Color(0x6d6757), 0.72);
      else if (Math.hypot(wx + 45, wz + 355) < 38) c.lerp(new THREE.Color(0x646258), 0.68);
      else if (Math.hypot(wx - 210, wz + 315) < 42) c.lerp(new THREE.Color(0x5b5a52), 0.72);
      const [rd, , hw] = getRoadInfo(wx, wz);
      if (rd < hw + 2.6) c.lerp(new THREE.Color(0x6f634f), Math.min(1, (hw + 2.6 - rd) / 3.0) * 0.6);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.position.set(ox, 0, oz); grp.add(mesh);

    const maxTrees = isForest ? 72 : 28, trees = [];
    for (let i = 0; i < maxTrees * 4 && trees.length < maxTrees; i++) {
      const wx = ox + (hash2(cx * 31 + i * 1.9, cz * 17 + 3.1) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx * 13 + i * 2.7, cz * 29 + 7.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wx) > WORLD_HALF - 18 || Math.abs(wz) > WORLD_HALF - 18) continue;
      if (Math.abs(wz - riverCenterZ(wx)) < 19) continue;
      if (Math.hypot(wx - 140, wz - 80) < 40) continue;
      if (inClearedZone(wx, wz)) continue;
      const [rd, , hw] = getRoadInfo(wx, wz); if (rd < hw + 4.5) continue;
      if (cx === 0 && cz === 0 && nearSightline(wx, wz)) continue;
      trees.push([wx, wz, 0.85 + hash2(wx, wz) * 0.65]);
    }
    if (trees.length > 0) {
      const tr = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
      const t1 = new THREE.InstancedMesh(tier1Geo, spruceMat, trees.length);
      const t2 = new THREE.InstancedMesh(tier2Geo, spruceMat, trees.length);
      const t3 = new THREE.InstancedMesh(tier3Geo, spruceMat, trees.length);
      const t4 = new THREE.InstancedMesh(tier4Geo, spruceMat, trees.length);
      const tao = new THREE.InstancedMesh(aoGeo, matAO, trees.length);
      for (let i = 0; i < trees.length; i++) {
        const [wx, wz, s] = trees[i], y = getTerrainHeight(wx, wz), rot = hash2(wx, wz) * Math.PI * 2;
        dummy.position.set(wx, y + 6.1 * s, wz); dummy.rotation.set(0, rot, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); tr.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 6.2 * s, wz); dummy.rotation.set(0, rot + 0.5, 0); dummy.updateMatrix(); t1.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 8.6 * s, wz); dummy.rotation.set(0, rot + 1.4, 0); dummy.updateMatrix(); t2.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 10.9 * s, wz); dummy.rotation.set(0, rot + 2.3, 0); dummy.updateMatrix(); t3.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 12.9 * s, wz); dummy.rotation.set(0, rot + 0.9, 0); dummy.updateMatrix(); t4.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 0.08, wz); dummy.rotation.set(0, 0, 0); dummy.scale.set(s * 0.95, 1, s * 0.95); dummy.updateMatrix(); tao.setMatrixAt(i, dummy.matrix);
      }
      grp.add(tao, tr, t1, t2, t3, t4);
    }

    const fCnt = isForest ? 58 : 38, fIM = new THREE.InstancedMesh(tuftGeo, fernMat, fCnt);
    for (let i = 0; i < fCnt; i++) {
      const wx = ox + (hash2(cx * 11 + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 3.7, cz * 9 + 9.4) - 0.5) * CHUNK_SIZE;
      const y = getTerrainHeight(wx, wz), [rd, , hw] = getRoadInfo(wx, wz);
      if (y < -0.1 || rd < hw + 1.8) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.8 + hash2(wx, wz) * 1.1; dummy.position.set(wx, y, wz); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.set(s, s * 0.9, s); }
      dummy.updateMatrix(); fIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(fIM);

    const bIM = new THREE.InstancedMesh(tier4Geo, bushMat, 14);
    for (let i = 0; i < 14; i++) {
      const wx = ox + (hash2(cx * 4 + i * 6.1, cz + 8.3) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 2.9, cz * 3 + 4.7) - 0.5) * CHUNK_SIZE;
      const y = getTerrainHeight(wx, wz), [rd, , hw] = getRoadInfo(wx, wz);
      if (y < -0.1 || rd < hw + 3.0 || inClearedZone(wx, wz)) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const s = 0.65 + hash2(wx, wz) * 0.6; dummy.position.set(wx, y + 0.45 * s, wz); dummy.rotation.set(0, i * 1.2, 0); dummy.scale.set(s * 1.25, s * 0.55, s * 1.25); }
      dummy.updateMatrix(); bIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(bIM);

    const rIM = new THREE.InstancedMesh(rockGeo, rockMat, 8);
    for (let i = 0; i < 8; i++) {
      const wx = ox + (hash2(cx * 7 + i * 4.1, cz + 6.3) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 8.2, cz * 5 + 1.9) - 0.5) * CHUNK_SIZE;
      const [rd, , hw] = getRoadInfo(wx, wz);
      if (rd < hw + 3.0 || inClearedZone(wx, wz)) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else { const y = getTerrainHeight(wx, wz), s = 0.7 + hash2(wx, wz) * 1.3; dummy.position.set(wx, y + 0.35 * s, wz); dummy.rotation.set(i * 0.4, i * 0.9, 0); dummy.scale.set(s * 1.2, s * 0.72, s); }
      dummy.updateMatrix(); rIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(rIM);

    scene.add(grp);
    return { group: grp, ox, oz };
  }

  for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 0; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

  function updateChunks(px, pz) {
    skyDome.position.set(px, 0, pz);
    let builtThisFrame = 0;
    for (let cx = -2; cx <= 2; cx++) {
      for (let cz = -2; cz <= 2; cz++) {
        const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
        const d = Math.hypot(px - ox, pz - oz), k = cx + ',' + cz;
        let ch = chunks.get(k);
        if (!ch && d < 460 && builtThisFrame < 1) { ch = buildChunk(cx, cz); chunks.set(k, ch); builtThisFrame++; }
        if (ch) ch.group.visible = d < 490;
      }
    }
    for (const s of sectorGroups) {
      const d = Math.hypot(px - s.x, pz - s.z);
      if (s.lod) { const far = d > 380; s.group.visible = !far; s.lod.visible = far; }
    }
  }

  function updateWorld(time, dt) {
    for (const fl of sectorFlags) {
      const fp = fl.geom.attributes.position;
      for (let i = 0; i < fp.count; i++) { const fx0 = fl.baseX[i]; fp.setZ(i, Math.sin(time * 3.8 + fx0 * 2.1) * 0.14 * (fx0 / 2.1)); }
      fp.needsUpdate = true;
    }
    for (const tg of targets) {
      if (tg.downTimer > 0) {
        tg.downTimer -= dt; tg.group.rotation.x += (-1.38 - tg.group.rotation.x) * Math.min(1, dt * 14);
        tg.mat.color.setHex(0x8e5c33);
      } else {
        tg.group.rotation.x += (0 - tg.group.rotation.x) * Math.min(1, dt * 6);
        tg.mat.color.setHex(0x2c302e);
      }
    }
  }

  return {
    colliders, targets, updateWorld, updateChunks, getTerrainHeight, getWalkHeight,
    flagMesh: flagMesh04, flagPos: { x: 6.2, z: -31.5, baseY: getTerrainHeight(6.2, -31.5) },
    sectorFlags, supplySpots, sectors: SECTORS, bridges: BRIDGES, roads: ROADS,
    riverCenterZ, roadCenterX
  };
}
