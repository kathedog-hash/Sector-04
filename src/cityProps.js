import * as THREE from 'three';

const GROUND_Y = 1.2;

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

function makeTex(w, h, fn, repeat = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDetailTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#e6e4de'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(30,26,20,0.12)' : (i % 3 === 1 ? 'rgba(255,250,238,0.12)' : 'rgba(95,82,62,0.10)');
      ctx.fillRect(h2(i * 1.9, 3.7) * s, h2(i * 3.1, 7.2) * s, 2 + (i % 3), 2 + (i % 2));
    }
    ctx.fillStyle = 'rgba(72,60,44,0.16)'; ctx.fillRect(0, s - 22, s, 22);
  }, true);
}

function makeAsphaltPatchTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
    g.addColorStop(0, 'rgba(34,32,28,0.88)'); g.addColorStop(0.65, 'rgba(56,52,46,0.58)'); g.addColorStop(1, 'rgba(56,52,46,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(18,16,14,0.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
      ctx.lineTo(64 + Math.cos(a + 0.3) * 56, 64 + Math.sin(a + 0.3) * 56); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(116,100,76,0.65)';
    ctx.beginPath(); ctx.ellipse(64, 64, 18, 13, 0.4, 0, Math.PI * 2); ctx.fill();
  });
}

function makeSandDriftTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(186,164,124,0.78)'); g.addColorStop(0.6, 'rgba(176,154,116,0.42)'); g.addColorStop(1, 'rgba(176,154,116,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218,198,158,0.28)' : 'rgba(130,110,78,0.24)';
      ctx.fillRect(20 + h2(i, 1.3) * 88, 20 + h2(i, 5.8) * 88, 3, 2);
    }
  });
}

function makeOilScorchTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    g.addColorStop(0, 'rgba(14,13,12,0.88)'); g.addColorStop(0.45, 'rgba(28,24,20,0.58)'); g.addColorStop(1, 'rgba(28,24,20,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(18,16,14,0.48)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, 46); ctx.lineTo(114, 52); ctx.moveTo(14, 78); ctx.lineTo(114, 82); ctx.stroke();
  });
}

function makePuddleTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 56);
    g.addColorStop(0, 'rgba(54,68,70,0.86)'); g.addColorStop(0.72, 'rgba(72,78,68,0.68)'); g.addColorStop(1, 'rgba(84,78,62,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(64, 64, 58, 44, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(184,204,212,0.22)'; ctx.beginPath(); ctx.ellipse(52, 54, 24, 12, -0.2, 0, Math.PI * 2); ctx.fill();
  });
}

function makeDrainTex() {
  return makeTex(64, 64, (ctx) => {
    ctx.fillStyle = '#333430'; ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5c594f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#181816';
    for (let y = 14; y <= 46; y += 8) ctx.fillRect(16, y, 32, 4);
  });
}

function makeLitterTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const cols = ['#d8d0ba', '#8c4434', '#4e6c75', '#8a7a56', '#36342f', '#b89448'];
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.globalAlpha = 0.72;
      const x = 12 + h2(i * 2.1, 4.3) * 104, y = 12 + h2(i * 5.7, 1.8) * 104;
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * 0.7);
      ctx.fillRect(-3, -2, 4 + (i % 6), 2 + (i % 4));
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });
}

function makeShrubTex(isWeed) {
  return makeTex(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    for (let i = 0; i < (isWeed ? 18 : 26); i++) {
      const x0 = 14 + h2(i, 2.1) * 36, y0 = isWeed ? 64 : 58;
      const len = isWeed ? (18 + h2(i, 6.2) * 34) : (26 + h2(i, 6.2) * 26);
      const ang = (h2(i, 9.1) - 0.5) * (isWeed ? 1.2 : 1.7);
      ctx.strokeStyle = i % 3 === 0 ? '#7b7846' : (i % 2 === 0 ? '#4d5c32' : '#3a4725');
      ctx.lineWidth = isWeed ? 2.2 : 3.2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + ang * 14, y0 - len * 0.5, x0 + ang * 26, y0 - len); ctx.stroke();
    }
  });
}

function mergeColoredParts(parts) {
  const geos = []; let vTotal = 0, iTotal = 0;
  const mat4 = new THREE.Matrix4(), pos3 = new THREE.Vector3(), quat = new THREE.Quaternion(), scl3 = new THREE.Vector3(), eul = new THREE.Euler();
  const c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.clone();
    eul.set(p.rx || 0, p.ry || 0, p.rz || 0);
    quat.setFromEuler(eul);
    pos3.set(p.x || 0, p.y || 0, p.z || 0);
    scl3.set(p.sx || 1, p.sy || 1, p.sz || 1);
    mat4.compose(pos3, quat, scl3);
    g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
    c.setHex(p.col);
    const colArr = new Float32Array(cnt * 3);
    for (let k = 0; k < cnt; k++) { colArr[k * 3] = c.r; colArr[k * 3 + 1] = c.g; colArr[k * 3 + 2] = c.b; }
    geos.push({ g, cnt, idx, colArr });
    vTotal += cnt; iTotal += idx ? idx.length : cnt;
  }
  const pos = new Float32Array(vTotal * 3), norm = new Float32Array(vTotal * 3), uv = new Float32Array(vTotal * 2), col = new Float32Array(vTotal * 3);
  const idxOut = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
  let vOff = 0, iOff = 0;
  for (const it of geos) {
    const { g, cnt, idx, colArr } = it;
    pos.set(g.attributes.position.array, vOff * 3);
    norm.set(g.attributes.normal.array, vOff * 3);
    col.set(colArr, vOff * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vOff * 2);
    if (idx) { for (let k = 0; k < idx.length; k++) idxOut[iOff + k] = idx[k] + vOff; iOff += idx.length; }
    else { for (let k = 0; k < cnt; k++) idxOut[iOff + k] = vOff + k; iOff += cnt; }
    vOff += cnt; g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  merged.setIndex(new THREE.BufferAttribute(idxOut, 1));
  return merged;
}

function buildPropGeometries() {
  const b1 = new THREE.BoxGeometry(1, 1, 1);
  const c1 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10); wheelGeo.rotateZ(Math.PI / 2);
  const tireGeo = new THREE.TorusGeometry(0.34, 0.13, 6, 12); tireGeo.rotateX(Math.PI / 2);
  const plane1 = new THREE.PlaneGeometry(1, 1);

  const sedan = mergeColoredParts([
    { geo: b1, col: 0xf0eee8, x: 0, y: 0.62, z: 0, sx: 1.82, sy: 0.58, sz: 4.15 },
    { geo: b1, col: 0xe6e3dc, x: 0, y: 1.12, z: 0.12, sx: 1.56, sy: 0.48, sz: 2.05 },
    { geo: b1, col: 0x263236, x: 0, y: 1.11, z: -0.92, rx: 0.45, sx: 1.46, sy: 0.44, sz: 0.06 },
    { geo: b1, col: 0x263236, x: 0, y: 1.11, z: 1.16, rx: -0.45, sx: 1.44, sy: 0.42, sz: 0.06 },
    { geo: b1, col: 0x2b3438, x: 0, y: 1.12, z: 0.12, sx: 1.59, sy: 0.32, sz: 1.65 },
    { geo: b1, col: 0x282926, x: 0, y: 0.40, z: -2.08, sx: 1.86, sy: 0.18, sz: 0.16 },
    { geo: b1, col: 0x282926, x: 0, y: 0.40, z: 2.08, sx: 1.86, sy: 0.18, sz: 0.16 },
    { geo: b1, col: 0x222320, x: 0, y: 0.64, z: -2.08, sx: 1.25, sy: 0.22, sz: 0.05 },
    { geo: wheelGeo, col: 0x222220, x: -0.88, y: 0.36, z: -1.32 },
    { geo: wheelGeo, col: 0x222220, x: 0.88, y: 0.36, z: -1.32 },
    { geo: wheelGeo, col: 0x222220, x: -0.88, y: 0.36, z: 1.32 },
    { geo: wheelGeo, col: 0x222220, x: 0.88, y: 0.36, z: 1.32 }
  ]);

  const vanBus = mergeColoredParts([
    { geo: b1, col: 0xf0eee8, x: 0, y: 1.25, z: 0, sx: 2.25, sy: 1.75, sz: 6.2 },
    { geo: b1, col: 0xd8d5cc, x: 0, y: 2.22, z: -0.2, sx: 1.85, sy: 0.22, sz: 4.6 },
    { geo: b1, col: 0x273338, x: 0, y: 1.56, z: -3.11, sx: 2.0, sy: 0.72, sz: 0.06 },
    { geo: b1, col: 0x273338, x: 0, y: 1.58, z: 0.2, sx: 2.28, sy: 0.56, sz: 5.1 },
    { geo: b1, col: 0x262724, x: 0, y: 0.45, z: -3.14, sx: 2.32, sy: 0.24, sz: 0.18 },
    { geo: b1, col: 0x262724, x: 0, y: 0.45, z: 3.14, sx: 2.32, sy: 0.24, sz: 0.18 },
    { geo: wheelGeo, col: 0x20201e, x: -1.06, y: 0.44, z: -1.85, sx: 1.2, sy: 1.2, sz: 1.2 },
    { geo: wheelGeo, col: 0x20201e, x: 1.06, y: 0.44, z: -1.85, sx: 1.2, sy: 1.2, sz: 1.2 },
    { geo: wheelGeo, col: 0x20201e, x: -1.06, y: 0.44, z: 1.85, sx: 1.2, sy: 1.2, sz: 1.2 },
    { geo: wheelGeo, col: 0x20201e, x: 1.06, y: 0.44, z: 1.85, sx: 1.2, sy: 1.2, sz: 1.2 }
  ]);

  const wreck = mergeColoredParts([
    { geo: b1, col: 0x6e4733, x: 0, y: 0.56, z: 0, rz: 0.08, sx: 1.86, sy: 0.62, sz: 4.1 },
    { geo: b1, col: 0x3b3530, x: 0.05, y: 1.04, z: 0.2, rz: 0.11, sx: 1.54, sy: 0.44, sz: 1.85 },
    { geo: b1, col: 0x5c3c2c, x: -0.04, y: 0.96, z: -1.25, rx: -0.35, rz: 0.18, sx: 1.55, sy: 0.08, sz: 1.15 },
    { geo: b1, col: 0x22201e, x: 0, y: 0.34, z: -1.4, sx: 1.85, sy: 0.12, sz: 0.12 },
    { geo: wheelGeo, col: 0x1c1b19, x: -0.9, y: 0.32, z: 1.3 },
    { geo: wheelGeo, col: 0x1c1b19, x: 0.9, y: 0.32, z: 1.3 },
    { geo: wheelGeo, col: 0x1c1b19, x: 0.9, y: 0.32, z: -1.3 }
  ]);

  const jersey = mergeColoredParts([
    { geo: b1, col: 0x9e9582, x: 0, y: 0.14, z: 0, sx: 2.6, sy: 0.28, sz: 0.72 },
    { geo: b1, col: 0xa89f8b, x: 0, y: 0.62, z: 0, sx: 2.6, sy: 0.70, sz: 0.36 },
    { geo: b1, col: 0x8f3d30, x: -0.65, y: 0.88, z: 0, sx: 0.55, sy: 0.16, sz: 0.38 },
    { geo: b1, col: 0xdfd8c6, x: 0.65, y: 0.88, z: 0, sx: 0.55, sy: 0.16, sz: 0.38 }
  ]);

  const sandbag = mergeColoredParts([
    { geo: b1, col: 0xa89672, x: -0.85, y: 0.16, z: 0, sx: 0.92, sy: 0.32, sz: 0.55 },
    { geo: b1, col: 0x9c8b68, x: 0.0, y: 0.16, z: 0.04, sx: 0.92, sy: 0.32, sz: 0.55 },
    { geo: b1, col: 0xa89672, x: 0.85, y: 0.16, z: 0, sx: 0.92, sy: 0.32, sz: 0.55 },
    { geo: b1, col: 0x998864, x: -0.45, y: 0.46, z: 0.02, sx: 0.92, sy: 0.30, sz: 0.50 },
    { geo: b1, col: 0xa4926e, x: 0.45, y: 0.46, z: -0.02, sx: 0.92, sy: 0.30, sz: 0.50 },
    { geo: b1, col: 0x968562, x: 0, y: 0.74, z: 0, sx: 0.96, sy: 0.28, sz: 0.46 }
  ]);

  const container = mergeColoredParts([
    { geo: b1, col: 0xd9d4c8, x: 0, y: 1.32, z: 0, sx: 2.45, sy: 2.64, sz: 6.05 },
    { geo: b1, col: 0x625a4e, x: 0, y: 1.32, z: 3.04, sx: 2.32, sy: 2.48, sz: 0.06 },
    { geo: b1, col: 0x45423c, x: -1.16, y: 1.32, z: -2.98, sx: 0.18, sy: 2.66, sz: 0.18 },
    { geo: b1, col: 0x45423c, x: 1.16, y: 1.32, z: -2.98, sx: 0.18, sy: 2.66, sz: 0.18 }
  ]);

  const dumpster = mergeColoredParts([
    { geo: b1, col: 0x8b9484, x: 0, y: 0.62, z: 0, sx: 1.85, sy: 1.12, sz: 1.35 },
    { geo: b1, col: 0x262824, x: -0.42, y: 1.24, z: -0.1, rx: -0.18, sx: 0.92, sy: 0.10, sz: 1.38 },
    { geo: b1, col: 0x262824, x: 0.45, y: 1.38, z: -0.45, rx: -1.05, sx: 0.88, sy: 0.10, sz: 1.32 },
    { geo: b1, col: 0x333430, x: -0.98, y: 0.96, z: 0, sx: 0.14, sy: 0.14, sz: 0.28 },
    { geo: b1, col: 0x333430, x: 0.98, y: 0.96, z: 0, sx: 0.14, sy: 0.14, sz: 0.28 }
  ]);

  const crateStack = mergeColoredParts([
    { geo: b1, col: 0x7a6242, x: -0.32, y: 0.48, z: 0, sx: 1.05, sy: 0.96, sz: 1.05 },
    { geo: b1, col: 0x5c6340, x: 0.52, y: 0.36, z: 0.18, ry: 0.32, sx: 0.78, sy: 0.72, sz: 0.78 },
    { geo: b1, col: 0x913b30, x: -0.22, y: 1.10, z: -0.05, ry: -0.25, sx: 0.56, sy: 0.28, sz: 0.32 }
  ]);

  const streetlight = mergeColoredParts([
    { geo: c1, col: 0x525650, x: 0, y: 3.1, z: 0, sx: 0.16, sy: 6.2, sz: 0.16 },
    { geo: b1, col: 0x525650, x: 0.65, y: 6.25, z: 0, rz: 0.22, sx: 1.45, sy: 0.09, sz: 0.09 },
    { geo: b1, col: 0x3d403c, x: 1.38, y: 6.38, z: 0, sx: 0.46, sy: 0.12, sz: 0.24 },
    { geo: b1, col: 0xebe0be, x: 1.38, y: 6.30, z: 0, sx: 0.32, sy: 0.04, sz: 0.16 }
  ]);

  const utilityPole = mergeColoredParts([
    { geo: c1, col: 0x5c4732, x: 0, y: 3.4, z: 0, sx: 0.22, sy: 6.8, sz: 0.22 },
    { geo: b1, col: 0x5c4732, x: 0, y: 6.3, z: 0, sx: 1.65, sy: 0.14, sz: 0.14 },
    { geo: b1, col: 0x4b524c, x: 0, y: 0.62, z: 0.34, sx: 0.72, sy: 1.24, sz: 0.46 }
  ]);

  const sign = mergeColoredParts([
    { geo: c1, col: 0x5d615c, x: 0, y: 1.25, z: 0, sx: 0.07, sy: 2.5, sz: 0.07 },
    { geo: c1, col: 0xa83a2e, x: 0, y: 2.48, z: 0.04, rx: Math.PI / 2, sx: 0.68, sy: 0.04, sz: 0.68 },
    { geo: b1, col: 0xe6dec6, x: 0, y: 2.48, z: 0.065, sx: 0.44, sy: 0.12, sz: 0.02 }
  ]);

  const stall = mergeColoredParts([
    { geo: b1, col: 0x624a30, x: -1.35, y: 1.15, z: -0.85, sx: 0.1, sy: 2.3, sz: 0.1 },
    { geo: b1, col: 0x624a30, x: 1.35, y: 1.15, z: -0.85, sx: 0.1, sy: 2.3, sz: 0.1 },
    { geo: b1, col: 0x624a30, x: -1.35, y: 1.05, z: 0.85, sx: 0.1, sy: 2.1, sz: 0.1 },
    { geo: b1, col: 0x624a30, x: 1.35, y: 1.05, z: 0.85, sx: 0.1, sy: 2.1, sz: 0.1 },
    { geo: b1, col: 0xb39468, x: 0, y: 2.25, z: 0, rx: 0.12, sx: 3.0, sy: 0.06, sz: 2.1 },
    { geo: b1, col: 0x734232, x: -0.65, y: 2.26, z: 0, rx: 0.12, sx: 0.52, sy: 0.07, sz: 2.12 },
    { geo: b1, col: 0x734232, x: 0.65, y: 2.26, z: 0, rx: 0.12, sx: 0.52, sy: 0.07, sz: 2.12 },
    { geo: b1, col: 0x73583a, x: 0, y: 0.78, z: 0.25, sx: 2.6, sy: 0.12, sz: 0.95 },
    { geo: b1, col: 0x8a4830, x: -0.6, y: 0.94, z: 0.25, sx: 0.62, sy: 0.22, sz: 0.48 },
    { geo: b1, col: 0x5c723e, x: 0.45, y: 0.94, z: 0.25, sx: 0.62, sy: 0.22, sz: 0.48 }
  ]);

  const cart = mergeColoredParts([
    { geo: b1, col: 0x6e5438, x: 0, y: 0.64, z: 0, sx: 1.15, sy: 0.28, sz: 1.65 },
    { geo: b1, col: 0x5c442c, x: -0.45, y: 0.66, z: 1.1, rx: -0.2, sx: 0.08, sy: 0.08, sz: 0.75 },
    { geo: b1, col: 0x5c442c, x: 0.45, y: 0.66, z: 1.1, rx: -0.2, sx: 0.08, sy: 0.08, sz: 0.75 },
    { geo: wheelGeo, col: 0x262522, x: -0.64, y: 0.36, z: -0.1 },
    { geo: wheelGeo, col: 0x262522, x: 0.64, y: 0.36, z: -0.1 }
  ]);

  const barrel = mergeColoredParts([
    { geo: c1, col: 0xd8d2c6, x: 0, y: 0.46, z: 0, sx: 0.60, sy: 0.92, sz: 0.60 },
    { geo: c1, col: 0x3b3a36, x: 0, y: 0.30, z: 0, sx: 0.63, sy: 0.05, sz: 0.63 },
    { geo: c1, col: 0x3b3a36, x: 0, y: 0.64, z: 0, sx: 0.63, sy: 0.05, sz: 0.63 }
  ]);

  const tire = mergeColoredParts([
    { geo: tireGeo, col: 0x222320, x: 0, y: 0.13, z: 0 }
  ]);

  const pallet = mergeColoredParts([
    { geo: b1, col: 0x735b3c, x: 0, y: 0.05, z: -0.45, sx: 1.2, sy: 0.1, sz: 0.14 },
    { geo: b1, col: 0x735b3c, x: 0, y: 0.05, z: 0, sx: 1.2, sy: 0.1, sz: 0.14 },
    { geo: b1, col: 0x735b3c, x: 0, y: 0.05, z: 0.45, sx: 1.2, sy: 0.1, sz: 0.14 },
    { geo: b1, col: 0x856a46, x: -0.42, y: 0.12, z: 0, sx: 0.22, sy: 0.04, sz: 1.15 },
    { geo: b1, col: 0x856a46, x: 0, y: 0.12, z: 0, sx: 0.22, sy: 0.04, sz: 1.15 },
    { geo: b1, col: 0x856a46, x: 0.42, y: 0.12, z: 0, sx: 0.22, sy: 0.04, sz: 1.15 }
  ]);

  const trashBag = mergeColoredParts([
    { geo: new THREE.DodecahedronGeometry(0.32, 0), col: 0x242624, x: -0.22, y: 0.24, z: 0.12, sx: 1.1, sy: 0.85, sz: 1.0 },
    { geo: new THREE.DodecahedronGeometry(0.28, 0), col: 0x333632, x: 0.24, y: 0.22, z: -0.08, sx: 1.0, sy: 0.9, sz: 1.1 },
    { geo: new THREE.DodecahedronGeometry(0.24, 0), col: 0x2c2e2a, x: 0.02, y: 0.44, z: 0.04, sx: 0.9, sy: 0.8, sz: 0.9 },
    { geo: b1, col: 0x8f7450, x: 0.42, y: 0.12, z: 0.24, ry: 0.6, sx: 0.46, sy: 0.24, sz: 0.36 }
  ]);

  const cardboard = mergeColoredParts([
    { geo: b1, col: 0x9c7c54, x: -0.2, y: 0.18, z: 0, ry: 0.2, sx: 0.56, sy: 0.36, sz: 0.46 },
    { geo: b1, col: 0x8a6c48, x: 0.32, y: 0.14, z: 0.15, ry: -0.5, sx: 0.48, sy: 0.28, sz: 0.42 },
    { geo: b1, col: 0x5c442c, x: -0.52, y: 0.24, z: -0.25, rx: 0.4, rz: 0.9, sx: 0.44, sy: 0.06, sz: 0.44 }
  ]);

  const rubble = mergeColoredParts([
    { geo: new THREE.DodecahedronGeometry(0.42, 0), col: 0xa69478, x: -0.28, y: 0.18, z: 0.12, sx: 1.4, sy: 0.55, sz: 1.2 },
    { geo: new THREE.DodecahedronGeometry(0.36, 0), col: 0x91826a, x: 0.32, y: 0.16, z: -0.15, ry: 0.7, sx: 1.2, sy: 0.62, sz: 1.1 },
    { geo: b1, col: 0x854a36, x: 0.05, y: 0.14, z: 0.34, ry: 0.4, sx: 0.26, sy: 0.12, sz: 0.14 },
    { geo: b1, col: 0x854a36, x: -0.35, y: 0.22, z: -0.2, ry: -0.6, sx: 0.24, sy: 0.12, sz: 0.14 }
  ]);

  const slab = mergeColoredParts([
    { geo: b1, col: 0x9c927e, x: 0, y: 0.10, z: 0, rx: 0.08, rz: -0.06, sx: 1.65, sy: 0.18, sz: 1.25 }
  ]);

  const pipes = mergeColoredParts([
    { geo: c1, col: 0x8c877c, x: 0, y: 0.16, z: -0.18, rx: Math.PI / 2, sx: 0.32, sy: 2.6, sz: 0.32 },
    { geo: c1, col: 0x8c877c, x: 0, y: 0.16, z: 0.18, rx: Math.PI / 2, sx: 0.32, sy: 2.6, sz: 0.32 },
    { geo: c1, col: 0x7d786e, x: 0, y: 0.44, z: 0, rx: Math.PI / 2, sx: 0.32, sy: 2.6, sz: 0.32 },
    { geo: b1, col: 0xb8a684, x: 0.85, y: 0.12, z: 0.52, ry: 0.3, sx: 0.65, sy: 0.22, sz: 0.42 }
  ]);

  const scaffold = mergeColoredParts([
    { geo: c1, col: 0x734a36, x: -0.85, y: 1.05, z: -0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: c1, col: 0x734a36, x: 0.85, y: 1.05, z: -0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: c1, col: 0x734a36, x: -0.85, y: 1.05, z: 0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: c1, col: 0x734a36, x: 0.85, y: 1.05, z: 0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: b1, col: 0x7a5c3c, x: 0, y: 1.82, z: 0, sx: 1.95, sy: 0.08, sz: 0.62 }
  ]);

  const vehPart = mergeColoredParts([
    { geo: b1, col: 0x454642, x: -0.35, y: 0.26, z: 0, sx: 0.55, sy: 0.52, sz: 0.62 },
    { geo: b1, col: 0x857558, x: 0.35, y: 0.38, z: 0.1, rx: 0.45, ry: 0.3, sx: 0.92, sy: 0.08, sz: 0.88 }
  ]);

  const moto = mergeColoredParts([
    { geo: wheelGeo, col: 0x1e1f1c, x: 0, y: 0.30, z: -0.58, rx: 0, ry: Math.PI / 2, sx: 0.85, sy: 0.65, sz: 0.85 },
    { geo: wheelGeo, col: 0x1e1f1c, x: 0, y: 0.30, z: 0.58, rx: 0, ry: Math.PI / 2, sx: 0.85, sy: 0.65, sz: 0.85 },
    { geo: b1, col: 0x75382e, x: 0, y: 0.66, z: 0, sx: 0.26, sy: 0.32, sz: 1.15 },
    { geo: b1, col: 0x262826, x: 0, y: 0.88, z: -0.45, sx: 0.64, sy: 0.06, sz: 0.06 }
  ]);

  const misc = mergeColoredParts([
    { geo: c1, col: 0x728a94, x: -0.18, y: 0.32, z: 0, sx: 0.32, sy: 0.64, sz: 0.32 },
    { geo: b1, col: 0x4b573b, x: 0.22, y: 0.24, z: 0.1, ry: 0.4, sx: 0.18, sy: 0.48, sz: 0.34 }
  ]);

  const cable = mergeColoredParts([
    { geo: b1, col: 0x1d1e1c, x: -0.9, y: 0.02, z: 0.12, ry: 0.15, sx: 1.9, sy: 0.04, sz: 0.06 },
    { geo: b1, col: 0x1d1e1c, x: 0.9, y: 0.02, z: -0.12, ry: -0.18, sx: 1.9, sy: 0.04, sz: 0.06 }
  ]);

  const planter = mergeColoredParts([
    { geo: b1, col: 0x9c8e74, x: 0, y: 0.32, z: 0, sx: 1.6, sy: 0.64, sz: 1.6 },
    { geo: b1, col: 0x4a3b28, x: 0, y: 0.62, z: 0, sx: 1.32, sy: 0.08, sz: 1.32 }
  ]);

  const treeTrunk = mergeColoredParts([
    { geo: c1, col: 0x5c4a35, x: 0, y: 1.35, z: 0, sx: 0.22, sy: 2.7, sz: 0.22 },
    { geo: c1, col: 0x5c4a35, x: 0.22, y: 2.4, z: 0.1, rz: -0.45, sx: 0.12, sy: 1.1, sz: 0.12 }
  ]);

  const treeCrown = mergeColoredParts([
    { geo: plane1, col: 0xffffff, x: 0, y: 2.6, z: 0, sx: 2.6, sy: 2.2, sz: 1 },
    { geo: plane1, col: 0xffffff, x: 0, y: 2.6, z: 0, ry: Math.PI / 2, sx: 2.6, sy: 2.2, sz: 1 }
  ]);

  const weedCross = mergeColoredParts([
    { geo: plane1, col: 0xffffff, x: 0, y: 0.38, z: 0, sx: 1.15, sy: 0.78, sz: 1 },
    { geo: plane1, col: 0xffffff, x: 0, y: 0.38, z: 0, ry: 1.05, sx: 1.15, sy: 0.78, sz: 1 }
  ]);

  const sidewalk = mergeColoredParts([
    { geo: b1, col: 0xc2b59c, x: 0, y: 0.07, z: 0, sx: 2.8, sy: 0.14, sz: 5.4 },
    { geo: b1, col: 0xa6987e, x: -1.34, y: 0.08, z: 0, sx: 0.14, sy: 0.16, sz: 5.4 }
  ]);

  const decalQuad = plane1.clone();
  decalQuad.rotateX(-Math.PI / 2);

  b1.dispose(); c1.dispose(); wheelGeo.dispose(); tireGeo.dispose(); plane1.dispose();

  return {
    sedan, vanBus, wreck, jersey, sandbag, container, dumpster, crateStack,
    streetlight, utilityPole, sign, stall, cart, barrel, tire, pallet,
    trashBag, cardboard, rubble, slab, pipes, scaffold, vehPart, moto,
    misc, cable, planter, treeTrunk, treeCrown, weedCross, sidewalk, decalQuad
  };
}
