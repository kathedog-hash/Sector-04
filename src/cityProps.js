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
const PROP_SHADOW = {
  sedan: true, vanBus: true, wreck: true, jersey: true, sandbag: true,
  container: true, dumpster: true, crateStack: true, streetlight: true,
  utilityPole: true, stall: true, treeTrunk: true, treeCrown: true
};

const COLLIDE_DIMS = {
  sedan: [0.95, 2.08, 1.45],
  vanBus: [1.16, 3.12, 2.25],
  wreck: [0.96, 2.06, 1.35],
  jersey: [1.32, 0.42, 0.96],
  sandbag: [1.32, 0.34, 0.88],
  container: [1.26, 3.05, 2.62],
  dumpster: [0.95, 0.72, 1.32],
  crateStack: [0.92, 0.72, 1.15]
};

export function populateCityGround(scene, arch, colliders, roads, sectors) {
  const geos = buildPropGeometries();
  const detailTex = makeDetailTex();
  const mats = {
    solid: new THREE.MeshLambertMaterial({ vertexColors: true, map: detailTex }),
    tree: new THREE.MeshLambertMaterial({ map: makeShrubTex(false), alphaTest: 0.38, side: THREE.DoubleSide }),
    weed: new THREE.MeshLambertMaterial({ map: makeShrubTex(true), alphaTest: 0.35, side: THREE.DoubleSide }),
    asphalt: new THREE.MeshLambertMaterial({ map: makeAsphaltPatchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    sand: new THREE.MeshLambertMaterial({ map: makeSandDriftTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    scorch: new THREE.MeshLambertMaterial({ map: makeOilScorchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    puddle: new THREE.MeshPhongMaterial({ map: makePuddleTex(), specular: 0xd0e4ee, shininess: 92, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    drain: new THREE.MeshLambertMaterial({ map: makeDrainTex(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    litter: new THREE.MeshLambertMaterial({ map: makeLitterTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  };

  // Spatial filters from existing city walls, roofs, doors, and roads
  const cityWalls = [], cityRoofs = [];
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.maxX < 152 || c.minX > 588 || c.maxZ < -142 || c.minZ > 220) continue;
    if (c.minY <= GROUND_Y + 1.8 && c.maxY >= GROUND_Y + 0.2) cityWalls.push(c);
    else if (c.minY > GROUND_Y + 2.0 && c.minY < GROUND_Y + 6.0) cityRoofs.push(c);
  }

  const cityRoads = [];
  for (let i = 0; i < roads.length; i++) {
    const [ax, az, bx, bz, hw, paved] = roads[i];
    if (Math.abs(az - bz) < 0.5) {
      if (az < -134 || az > 212) continue;
      const x0 = Math.max(160, Math.min(ax, bx)), x1 = Math.min(565, Math.max(ax, bx));
      if (x1 - x0 > 6) cityRoads.push({ axis: 'x', pos: az, min: x0, max: x1, hw, paved });
    } else if (Math.abs(ax - bx) < 0.5) {
      if (ax < 160 || ax > 565) continue;
      const z0 = Math.max(-134, Math.min(az, bz)), z1 = Math.min(212, Math.max(az, bz));
      if (z1 - z0 > 6) cityRoads.push({ axis: 'z', pos: ax, min: z0, max: z1, hw, paved });
    }
  }

  const protectedPts = [];
  for (const d of arch.doors) {
    if (d.x > 150 && d.x < 590 && d.z > -145 && d.z < 225) protectedPts.push([d.x, d.z, 3.8]);
  }
  const sec06 = sectors[2];
  if (sec06) {
    protectedPts.push([sec06.fx, sec06.fz, 4.8]);
    if (sec06.crate) protectedPts.push([sec06.crate[0], sec06.crate[1], 3.8]);
    for (const cv of sec06.covers) protectedPts.push([cv[0], cv[1], 3.2]);
  }
  // Gas station pumps at (524, -95)
  protectedPts.push([522.2, -95, 3.6], [525.8, -95, 3.6], [524, -97.6, 3.2]);

  function inProtected(x, z, pad = 0) {
    if (x < 156 || x > 578 || z < -134 || z > 212) return true;
    if (Math.hypot(x - 140, z - 80) < 38 + pad) return true;
    for (let i = 0; i < protectedPts.length; i++) {
      const p = protectedPts[i];
      if (Math.hypot(x - p[0], z - p[1]) < p[2] + pad) return true;
    }
    return false;
  }

  function inBuilding(x, z, pad = 0.6) {
    for (let i = 0; i < cityWalls.length; i++) {
      const c = cityWalls[i];
      if (x + pad >= c.minX && x - pad <= c.maxX && z + pad >= c.minZ && z - pad <= c.maxZ) return true;
    }
    for (let i = 0; i < cityRoofs.length; i++) {
      const c = cityRoofs[i];
      if (x + pad >= c.minX && x - pad <= c.maxX && z + pad >= c.minZ && z - pad <= c.maxZ) return true;
    }
    return false;
  }

  function onRoadDist(x, z) {
    let best = 999, hw = 0;
    for (let i = 0; i < cityRoads.length; i++) {
      const r = cityRoads[i];
      const d = r.axis === 'x'
        ? (x >= r.min && x <= r.max ? Math.abs(z - r.pos) : 999)
        : (z >= r.min && z <= r.max ? Math.abs(x - r.pos) : 999);
      if (d < best) { best = d; hw = r.hw; }
    }
    return [best, hw];
  }

  function onIntersection(x, z) {
    let hits = 0;
    for (let i = 0; i < cityRoads.length; i++) {
      const r = cityRoads[i];
      const d = r.axis === 'x'
        ? (x >= r.min - 4 && x <= r.max + 4 ? Math.abs(z - r.pos) : 999)
        : (z >= r.min - 4 && z <= r.max + 4 ? Math.abs(x - r.pos) : 999);
      if (d < r.hw + 3.4) hits++;
    }
    return hits >= 2;
  }

  // 4 Quadrant buckets around Al-Kestrel center (365, 35)
  const quadrants = [
    { cx: 265, cz: -45, group: new THREE.Group(), buckets: new Map() },
    { cx: 465, cz: -45, group: new THREE.Group(), buckets: new Map() },
    { cx: 265, cz: 115, group: new THREE.Group(), buckets: new Map() },
    { cx: 465, cz: 115, group: new THREE.Group(), buckets: new Map() }
  ];
  for (const q of quadrants) scene.add(q.group);

  const solidCols = [];
  function overlapsSolid(x, z, r) {
    for (let i = 0; i < solidCols.length; i++) {
      const c = solidCols[i];
      if (x + r >= c.minX && x - r <= c.maxX && z + r >= c.minZ && z - r <= c.maxZ) return true;
    }
    return false;
  }

  function pushProp(type, x, y, z, ry, sx = 1, sy = 1, sz = 1, colorHex = 0xffffff, rx = 0, rz = 0, allowRoadCenter = false) {
    if (inProtected(x, z, COLLIDE_DIMS[type] ? 1.2 : 0.2)) return false;
    const dim = COLLIDE_DIMS[type];
    if (dim) {
      const rad = Math.max(dim[0], dim[1]) * Math.max(sx, sz);
      if (inBuilding(x, z, rad * 0.72) || overlapsSolid(x, z, rad * 0.85)) return false;
      if (!allowRoadCenter) {
        const [rd, hw] = onRoadDist(x, z);
        if (hw > 0 && rd < Math.max(1.8, hw - 1.9)) return false;
      }
      const cCos = Math.abs(Math.cos(ry)), cSin = Math.abs(Math.sin(ry));
      const hx = (dim[0] * sx * cCos + dim[1] * sz * cSin);
      const hz = (dim[0] * sx * cSin + dim[1] * sz * cCos);
      const col = {
        minX: x - hx, maxX: x + hx,
        minY: y, maxY: y + dim[2] * sy,
        origMinY: y, origMaxY: y + dim[2] * sy,
        minZ: z - hz, maxZ: z + hz,
        hard: type !== 'sandbag' && type !== 'crateStack'
      };
      solidCols.push(col);
      colliders.push(col);
      if (arch.registerCol) arch.registerCol(col);
    } else if (type !== 'asphalt' && type !== 'sand' && type !== 'scorch' && type !== 'puddle' && type !== 'drain' && type !== 'litter' && type !== 'cable' && type !== 'sidewalk') {
      if (inBuilding(x, z, 0.35)) return false;
    }

    const qIdx = (x >= 365 ? 1 : 0) + (z >= 35 ? 2 : 0);
    const bMap = quadrants[qIdx].buckets;
    let list = bMap.get(type);
    if (!list) { list = []; bMap.set(type, list); }
    list.push({ x, y, z, rx, ry, rz, sx, sy, sz, col: colorHex });
    return true;
  }

  const CAR_COLORS = [0xd8ccb4, 0x8ea3b0, 0xdedad0, 0x9c7b6b, 0x565952, 0xc7a86b];
  const CONT_COLORS = [0xb39c76, 0x6b7c85, 0x7d4c3b, 0x5e664b, 0x8f8776];
  const BARREL_COLORS = [0x4c593c, 0x8f3a2e, 0x694d3b, 0x455a66];
  const SIDEWALK_COLORS = [0xd4cab4, 0xc7bca4, 0xbfb298];

  let seedCounter = 1;
  const rnd = (a, b) => { seedCounter++; return h2(a * 1.37 + seedCounter * 0.13, b * 2.19 + seedCounter * 0.07); };

  // =========================================================================
  // PASS 1: SIDEWALKS, CURBS, DRAINS, ROAD WEATHERING & AVENUE POLES
  // =========================================================================
  for (let ri = 0; ri < cityRoads.length; ri++) {
    const r = cityRoads[ri];
    const isAlley = r.hw < 2.6;
    const curbOff = r.hw + 1.55;
    let poleDist = 0;

    for (let t = r.min + 3; t <= r.max - 3; t += 5.8) {
      const px = r.axis === 'x' ? t : r.pos;
      const pz = r.axis === 'x' ? r.pos : t;
      const yawAlong = r.axis === 'x' ? Math.PI / 2 : 0;

      // Road surface weathering (cracks, potholes, oil, puddles, drains, litter)
      const rv = h2(px * 0.31, pz * 0.47);
      if (rv < 0.38) {
        const jx = px + (h2(pz, px) - 0.5) * r.hw * 1.2, jz = pz + (h2(px, pz) - 0.5) * r.hw * 1.2;
        pushProp('asphalt', jx, GROUND_Y + 0.102, jz, rv * 6.2, 2.8 + rv * 2.5, 1, 2.2 + rv * 2.0);
      } else if (rv < 0.56) {
        pushProp('scorch', px + (rv - 0.45) * 3.0, GROUND_Y + 0.103, pz + (rv - 0.45) * 3.0, rv * 5.0, 2.4 + rv * 1.8, 1, 1.8 + rv * 1.4);
      } else if (rv < 0.68) {
        pushProp('puddle', px + (h2(px, 9) - 0.5) * r.hw, GROUND_Y + 0.104, pz + (h2(pz, 9) - 0.5) * r.hw, rv * 6.2, 2.2 + rv * 1.8, 1, 1.6 + rv * 1.4);
      } else if (rv < 0.78) {
        pushProp('litter', px + (h2(px, 3) - 0.5) * r.hw * 1.4, GROUND_Y + 0.105, pz + (h2(pz, 3) - 0.5) * r.hw * 1.4, rv * 6.2, 2.2, 1, 2.2);
      }
      if (h2(px * 0.19, pz * 0.83) > 0.84) {
        pushProp('drain', px + (r.axis === 'x' ? 0 : (rv > 0.5 ? r.hw - 0.6 : -r.hw + 0.6)), GROUND_Y + 0.104, pz + (r.axis === 'x' ? (rv > 0.5 ? r.hw - 0.6 : -r.hw + 0.6) : 0), 0, 0.85, 1, 0.85);
      }

      if (onIntersection(px, pz)) continue;

      // Sidewalk curbs & sand accumulation on both sides
      for (const sgn of [-1, 1]) {
        const sx = r.axis === 'x' ? px : r.pos + sgn * curbOff;
        const sz = r.axis === 'x' ? r.pos + sgn * curbOff : pz;
        const swRot = r.axis === 'x' ? (sgn > 0 ? -Math.PI / 2 : Math.PI / 2) : (sgn > 0 ? 0 : Math.PI);
        const brokenRoll = h2(sx * 0.7, sz * 0.7);
        if (!isAlley && brokenRoll > 0.14 && !inBuilding(sx, sz, 0.8)) {
          if (brokenRoll > 0.28) {
            pushProp('sidewalk', sx, GROUND_Y + 0.04, sz, swRot, 1, 1, 1, SIDEWALK_COLORS[Math.floor(brokenRoll * 9) % 3]);
          } else {
            pushProp('slab', sx, GROUND_Y + 0.05, sz, swRot + (brokenRoll - 0.2) * 1.5, 1.3, 1.1, 1.4);
          }
        }
        if (h2(sx * 0.41, sz * 0.29) > 0.48) {
          pushProp('sand', sx - sgn * (r.axis === 'z' ? 1.0 : 0), GROUND_Y + 0.102, sz - sgn * (r.axis === 'x' ? 1.0 : 0), swRot, 2.8, 1, 3.8);
        }
        if (h2(sx * 0.63, sz * 0.17) > 0.62) {
          pushProp('weed', sx + (h2(sz, sx) - 0.5) * 1.4, GROUND_Y + 0.14, sz + (h2(sx, sz) - 0.5) * 1.4, brokenRoll * 6.2, 0.9, 0.85, 0.9);
        }
      }

      // Streetlights, utility poles, signs & cables along major streets
      poleDist += 5.8;
      if (!isAlley && poleDist >= 26) {
        poleDist = 0;
        const sgn = h2(px, pz) > 0.5 ? 1 : -1;
        const lx = r.axis === 'x' ? px : r.pos + sgn * (r.hw + 1.15);
        const lz = r.axis === 'x' ? r.pos + sgn * (r.hw + 1.15) : pz;
        const faceIn = r.axis === 'x' ? (sgn > 0 ? Math.PI / 2 : -Math.PI / 2) : (sgn > 0 ? Math.PI : 0);
        if (!inBuilding(lx, lz, 0.5)) {
          const tilt = h2(lx, lz) > 0.72 ? (h2(lz, lx) - 0.5) * 0.28 : 0;
          if (h2(lx * 0.2, lz * 0.2) > 0.35) {
            pushProp('streetlight', lx, GROUND_Y + 0.08, lz, faceIn, 1, 1, 1, 0xffffff, tilt, tilt * 0.5);
          } else {
            pushProp('utilityPole', lx, GROUND_Y + 0.08, lz, faceIn, 1, 1, 1, 0xffffff, tilt * 0.6, 0);
            if (h2(lz, lx) > 0.45) pushProp('cable', px, GROUND_Y + 0.10, pz, yawAlong + 0.4, 1.4, 1, 1.4);
          }
          if (h2(lx * 0.9, lz * 0.4) > 0.6) {
            pushProp('sign', lx + 0.9, GROUND_Y + 0.08, lz - 0.9, yawAlong + (h2(lx, lz) - 0.5) * 0.5, 1, 1, 1, 0xffffff, 0.12, 0);
          }
        }
      }
    }
  }

  // =========================================================================
  // PASS 2: INTERSECTIONS (CHICANE BARRICADES, WRECKS, CRATERS, SIGNS)
  // =========================================================================
  const nsX = [175, 210, 255, 300, 380, 460, 540];
  const ewZ = [-115, -75, -35, 45, 125, 205];
  for (let ix = 0; ix < nsX.length; ix++) {
    for (let iz = 0; iz < ewZ.length; iz++) {
      const x = nsX[ix], z = ewZ[iz];
      if (x === 460 && z > 145) continue;
      if (x === 540 && z > 55) continue;
      if (x >= 460 && z === 205) continue;

      const style = (ix * 7 + iz * 11) % 4;
      pushProp('scorch', x + (style - 1.5) * 1.1, GROUND_Y + 0.104, z - (style - 1.5) * 0.9, style * 1.1, 4.4, 1, 3.8);
      pushProp('asphalt', x - 1.5, GROUND_Y + 0.102, z + 1.5, style * 0.9, 4.2, 1, 4.2);
      pushProp('puddle', x + 2.2, GROUND_Y + 0.105, z - 1.8, style * 0.7, 2.8, 1, 2.2);
      pushProp('drain', x + 3.2, GROUND_Y + 0.105, z + 3.2, 0, 0.9, 1, 0.9);
      pushProp('litter', x - 2.6, GROUND_Y + 0.106, z + 2.4, style, 2.8, 1, 2.8);

      // Corner defenses & wrecks (placed on corners so center turning radius remains wide open)
      const cOff = 5.4;
      if (style === 0) {
        pushProp('jersey', x - cOff, GROUND_Y + 0.08, z - cOff, 0.65);
        pushProp('sandbag', x + cOff, GROUND_Y + 0.08, z + cOff, -0.75);
        pushProp('barrel', x + cOff + 1.2, GROUND_Y + 0.08, z + cOff - 0.8, 0.3, 1, 1, 1, BARREL_COLORS[0]);
        pushProp('sign', x - cOff - 1.1, GROUND_Y + 0.08, z + cOff, 0.4, 1, 1, 1, 0xffffff, 0.18, 0.1);
      } else if (style === 1) {
        pushProp('wreck', x + cOff + 0.4, GROUND_Y + 0.08, z - cOff + 0.6, 2.4);
        pushProp('tire', x + cOff - 1.4, GROUND_Y + 0.08, z - cOff + 1.8, 0);
        pushProp('rubble', x - cOff, GROUND_Y + 0.08, z + cOff, 0.8, 1.3, 1.2, 1.3);
        pushProp('cable', x, GROUND_Y + 0.10, z + cOff * 0.7, 0.3, 1.5, 1, 1.5);
      } else if (style === 2) {
        pushProp('sedan', x - cOff - 0.3, GROUND_Y + 0.08, z + cOff - 0.4, -0.55, 1, 1, 1, CAR_COLORS[(ix + iz) % CAR_COLORS.length]);
        pushProp('jersey', x + cOff, GROUND_Y + 0.08, z + cOff, 0.8);
        pushProp('trashBag', x - cOff + 1.4, GROUND_Y + 0.08, z - cOff, 1.2);
        pushProp('vehPart', x + cOff - 1.6, GROUND_Y + 0.08, z - cOff + 0.6, 0.5);
      } else {
        pushProp('pipes', x + cOff, GROUND_Y + 0.08, z + cOff, 0.4);
        pushProp('slab', x - cOff, GROUND_Y + 0.08, z - cOff, 0.9, 1.4, 1, 1.4);
        pushProp('sandbag', x - cOff + 0.4, GROUND_Y + 0.08, z + cOff, 0.7);
        pushProp('barrel', x + cOff - 0.8, GROUND_Y + 0.08, z - cOff, 0.2, 1, 1, 1, BARREL_COLORS[1], 1.55, 0);
      }
    }
  }

  // =========================================================================
  // PASS 3: STREET-SIDE ABANDONED VEHICLES, CHICANES & ALLEY CLUTTER
  // =========================================================================
  for (let ri = 0; ri < cityRoads.length; ri++) {
    const r = cityRoads[ri];
    const isAlley = r.hw < 2.6;
    const step = isAlley ? 10 : 14;

    for (let t = r.min + 10; t <= r.max - 10; t += step) {
      const px = r.axis === 'x' ? t : r.pos;
      const pz = r.axis === 'x' ? r.pos : t;
      if (onIntersection(px, pz)) continue;

      const roll = rnd(px, pz);
      const side = roll > 0.5 ? 1 : -1;
      const curbPark = isAlley ? r.hw + 0.9 : r.hw - 0.55;
      const vx = r.axis === 'x' ? px : r.pos + side * curbPark;
      const vz = r.axis === 'x' ? r.pos + side * curbPark : pz;
      const dir = (r.axis === 'x' ? Math.PI / 2 : 0) + (roll > 0.75 ? Math.PI : 0) + (roll - 0.5) * 0.35;

      if (!isAlley) {
        if (roll < 0.26) {
          pushProp('sedan', vx, GROUND_Y + 0.08, vz, dir, 1, 1, 1, CAR_COLORS[Math.floor(roll * 40) % CAR_COLORS.length]);
          pushProp('scorch', vx, GROUND_Y + 0.104, vz, dir, 2.2, 1, 3.8);
          if (roll < 0.14) pushProp('tire', vx - side * 1.4, GROUND_Y + 0.08, vz + 1.2, 0);
        } else if (roll < 0.36 && r.hw >= 4.0) {
          pushProp('vanBus', vx, GROUND_Y + 0.08, vz, dir, 1, 1, 1, CAR_COLORS[Math.floor(roll * 30) % 4]);
          pushProp('puddle', vx + side * 1.5, GROUND_Y + 0.104, vz, 0.2, 2.4, 1, 2.0);
        } else if (roll < 0.48) {
          pushProp('wreck', vx, GROUND_Y + 0.08, vz, dir + 0.28);
          pushProp('vehPart', vx - side * 1.5, GROUND_Y + 0.08, vz - 1.3, roll * 6.0);
          pushProp('scorch', vx, GROUND_Y + 0.104, vz, dir, 3.2, 1, 4.4);
        } else if (roll < 0.64) {
          // Staggered street chicane barricade (always leaves >4.5m clear road width)
          const bOff = side * (r.hw - 1.3);
          const bx = r.axis === 'x' ? px : r.pos + bOff;
          const bz = r.axis === 'x' ? r.pos + bOff : pz;
          pushProp(roll < 0.56 ? 'jersey' : 'sandbag', bx, GROUND_Y + 0.08, bz, (r.axis === 'x' ? Math.PI / 2 : 0) + (roll - 0.55) * 0.6);
          pushProp('barrel', bx + (r.axis === 'x' ? 1.5 : 0), GROUND_Y + 0.08, bz + (r.axis === 'x' ? 0 : 1.5), 0, 1, 1, 1, BARREL_COLORS[Math.floor(roll * 20) % BARREL_COLORS.length]);
        } else if (roll < 0.80) {
          pushProp('rubble', vx, GROUND_Y + 0.08, vz, roll * 6.2, 1.3, 1.1, 1.3);
          pushProp('trashBag', vx + 1.1, GROUND_Y + 0.08, vz - 0.8, roll * 4.0);
        }
      } else {
        // Tight Iraqi alley clutter (non-blocking or hugging wall edge)
        if (roll < 0.24) pushProp('moto', vx, GROUND_Y + 0.08, vz, dir, 1, 1, 1, 0xffffff, 0.22, 0);
        else if (roll < 0.44) pushProp('cart', vx, GROUND_Y + 0.08, vz, dir + 0.3);
        else if (roll < 0.64) pushProp('trashBag', vx, GROUND_Y + 0.08, vz, roll * 6.2);
        else if (roll < 0.82) pushProp('cardboard', vx, GROUND_Y + 0.08, vz, roll * 6.2);
        else pushProp('rubble', vx, GROUND_Y + 0.08, vz, roll * 6.2, 1.1, 1.0, 1.1);
        pushProp('litter', px, GROUND_Y + 0.105, pz, roll * 6.2, 2.5, 1, 2.5);
      }
    }
  }

  // =========================================================================
  // PASS 4: WALL-HUGGERS, MARKET STALLS, DUMPSTERS, PLANTERS & TREES
  // =========================================================================
  for (let wi = 0; wi < cityWalls.length; wi++) {
    const c = cityWalls[wi];
    const w = c.maxX - c.minX, d = c.maxZ - c.minZ;
    if (w < 1.2 && d < 1.2) continue;

    // Sample perimeter spots 1.45m outside each wall face
    const spots = [];
    if (w >= 4.0) {
      for (let x = c.minX + 2.2; x <= c.maxX - 2.2; x += 5.2) {
        spots.push([x, c.minZ - 1.45, Math.PI]);
        spots.push([x, c.maxZ + 1.45, 0]);
      }
    }
    if (d >= 4.0) {
      for (let z = c.minZ + 2.2; z <= c.maxZ - 2.2; z += 5.2) {
        spots.push([c.minX - 1.45, z, -Math.PI / 2]);
        spots.push([c.maxX + 1.45, z, Math.PI / 2]);
      }
    }

    for (let si = 0; si < spots.length; si++) {
      const [sx, sz, faceOut] = spots[si];
      if (inBuilding(sx, sz, 0.5) || inProtected(sx, sz, 0.6)) continue;
      const [rd, hw] = onRoadDist(sx, sz);
      if (hw > 0 && rd < hw + 0.4) continue;

      const rv = rnd(sx, sz);
      if (rv > 0.72) continue; // ~72% wall density

      pushProp('sand', sx, GROUND_Y + 0.06, sz, faceOut, 2.2, 1, 2.2);
      if (rv < 0.08) {
        pushProp('stall', sx, GROUND_Y + 0.08, sz, faceOut);
      } else if (rv < 0.14) {
        pushProp('dumpster', sx, GROUND_Y + 0.08, sz, faceOut, 1, 1, 1, rv < 0.11 ? 0x525e4a : 0x594b3e);
      } else if (rv < 0.21) {
        pushProp('crateStack', sx, GROUND_Y + 0.08, sz, faceOut + (rv - 0.17) * 2.0);
      } else if (rv < 0.28) {
        pushProp('cart', sx, GROUND_Y + 0.08, sz, faceOut + 0.35);
      } else if (rv < 0.36) {
        pushProp('barrel', sx, GROUND_Y + 0.08, sz, 0, 1, 1, 1, BARREL_COLORS[Math.floor(rv * 50) % BARREL_COLORS.length]);
        if (rv < 0.32) pushProp('pallet', sx + 0.85, GROUND_Y + 0.08, sz, faceOut);
      } else if (rv < 0.44) {
        pushProp('trashBag', sx, GROUND_Y + 0.08, sz, rv * 6.2);
        pushProp('cardboard', sx + 0.7, GROUND_Y + 0.08, sz - 0.5, rv * 4.0);
      } else if (rv < 0.51) {
        pushProp('misc', sx, GROUND_Y + 0.08, sz, faceOut);
        pushProp('tire', sx - 0.6, GROUND_Y + 0.08, sz + 0.5, 0);
      } else if (rv < 0.57) {
        pushProp('rubble', sx, GROUND_Y + 0.08, sz, rv * 6.2, 1.2, 1.0, 1.2);
      } else if (rv < 0.62) {
        pushProp('scaffold', sx, GROUND_Y + 0.08, sz, faceOut);
      } else if (rv < 0.66) {
        pushProp('pipes', sx, GROUND_Y + 0.08, sz, faceOut);
      } else {
        pushProp('planter', sx, GROUND_Y + 0.08, sz, faceOut);
        pushProp('treeTrunk', sx, GROUND_Y + 0.62, sz, rv * 6.2, 0.85, 0.85, 0.85);
        pushProp('treeCrown', sx, GROUND_Y + 0.62, sz, rv * 6.2, 0.85, 0.85, 0.85);
      }
      if (rv < 0.40 && h2(sx * 0.9, sz * 0.9) > 0.45) {
        pushProp('litter', sx, GROUND_Y + 0.105, sz, rv * 6.2, 2.0, 1, 2.0);
      }
    }
  }

  // =========================================================================
  // PASS 5: PARKING LOTS, FORECOURTS, CONTAINERS & URBAN VEGETATION
  // =========================================================================
  const lots = [
    { x: 524, z: -95, w: 14, d: 12, kind: 'gas' },
    { x: 281, z: -87, w: 16, d: 10, kind: 'plaza' },
    { x: 420, z: -86, w: 20, d: 10, kind: 'plaza' },
    { x: 342, z: 148, w: 18, d: 10, kind: 'plaza' },
    { x: 440, z: 6,   w: 18, d: 16, kind: 'lot' },
    { x: 432, z: 168, w: 24, d: 24, kind: 'lot' },
    { x: 495, z: 162, w: 26, d: 26, kind: 'lot' },
    { x: 524, z: 68,  w: 16, d: 18, kind: 'lot' },
    { x: 200, z: -129, w: 26, d: 8, kind: 'lot' },
    { x: 335, z: -129, w: 36, d: 8, kind: 'lot' },
    { x: 420, z: -129, w: 36, d: 8, kind: 'lot' },
    { x: 500, z: -129, w: 34, d: 8, kind: 'lot' }
  ];
  for (let li = 0; li < lots.length; li++) {
    const lt = lots[li];
    pushProp('asphalt', lt.x, GROUND_Y + 0.095, lt.z, li * 0.5, lt.w * 0.55, 1, lt.d * 0.55);
    pushProp('oilScorch' in geos ? 'oilScorch' : 'scorch', lt.x + 2, GROUND_Y + 0.098, lt.z - 1, li, 3.5, 1, 3.5);
    if (lt.kind === 'lot') {
      pushProp('container', lt.x - lt.w * 0.25, GROUND_Y + 0.05, lt.z - lt.d * 0.18, (li % 2) * 1.57, 1, 1, 1, CONT_COLORS[li % CONT_COLORS.length]);
      pushProp('sedan', lt.x + lt.w * 0.2, GROUND_Y + 0.08, lt.z + lt.d * 0.15, 0.2 + li * 0.4, 1, 1, 1, CAR_COLORS[(li + 1) % CAR_COLORS.length]);
      pushProp('vanBus', lt.x + lt.w * 0.18, GROUND_Y + 0.08, lt.z - lt.d * 0.22, 1.57, 1, 1, 1, CAR_COLORS[(li + 2) % 4]);
      pushProp('crateStack', lt.x - lt.w * 0.12, GROUND_Y + 0.08, lt.z + lt.d * 0.24, 0.4);
      pushProp('dumpster', lt.x + lt.w * 0.34, GROUND_Y + 0.08, lt.z + lt.d * 0.28, 0.9, 1, 1, 1, 0x5c6654);
      pushProp('tire', lt.x - 1.5, GROUND_Y + 0.08, lt.z + 1.5, 0);
      pushProp('puddle', lt.x + 1.0, GROUND_Y + 0.10, lt.z + 2.2, 0.4, 3.0, 1, 2.4);
    } else if (lt.kind === 'plaza') {
      pushProp('stall', lt.x - 4.8, GROUND_Y + 0.08, lt.z, 0);
      pushProp('cart', lt.x + 4.4, GROUND_Y + 0.08, lt.z + 1.2, -0.5);
      pushProp('treeTrunk', lt.x + 5.8, GROUND_Y + 0.08, lt.z - 1.5, li, 1.05, 1.05, 1.05);
      pushProp('treeCrown', lt.x + 5.8, GROUND_Y + 0.08, lt.z - 1.5, li, 1.05, 1.05, 1.05);
      pushProp('trashBag', lt.x - 1.5, GROUND_Y + 0.08, lt.z + 2.2, 0.8);
    } else if (lt.kind === 'gas') {
      pushProp('sedan', lt.x - 4.2, GROUND_Y + 0.08, lt.z + 2.8, 1.52, 1, 1, 1, CAR_COLORS[2]);
      pushProp('barrel', lt.x + 4.2, GROUND_Y + 0.08, lt.z + 2.4, 0, 1, 1, 1, BARREL_COLORS[1]);
      pushProp('barrel', lt.x + 4.9, GROUND_Y + 0.08, lt.z + 2.9, 0, 1, 1, 1, BARREL_COLORS[0]);
      pushProp('tire', lt.x - 4.6, GROUND_Y + 0.08, lt.z - 2.6, 0);
    }
  }

  // =========================================================================
  // PASS 6: CITY ENTRANCE CHECKPOINTS (WIDE 6M+ TANK/TRUCK PASSAGE)
  // =========================================================================
  const gates = [
    { x: 164, z: -75, axis: 'x' },
    { x: 164, z: -115, axis: 'x' },
    { x: 164, z: -35, axis: 'x' },
    { x: 255, z: -130, axis: 'z' }
  ];
  for (let gi = 0; gi < gates.length; gi++) {
    const g = gates[gi];
    if (g.axis === 'x') {
      pushProp('jersey', g.x - 3, GROUND_Y + 0.08, g.z - 4.2, 1.35, 1, 1, 1, 0xffffff, 0, 0, true);
      pushProp('jersey', g.x + 5, GROUND_Y + 0.08, g.z + 4.2, 1.35, 1, 1, 1, 0xffffff, 0, 0, true);
      pushProp('sandbag', g.x - 3, GROUND_Y + 0.08, g.z + 5.8, 0.2);
      pushProp('container', g.x + 1, GROUND_Y + 0.05, g.z - 8.2, 0.0, 1, 1, 1, CONT_COLORS[3]);
      pushProp('barrel', g.x + 4, GROUND_Y + 0.08, g.z - 5.2, 0, 1, 1, 1, BARREL_COLORS[1]);
      pushProp('sign', g.x - 5.2, GROUND_Y + 0.08, g.z + 4.6, -Math.PI / 2);
    } else {
      pushProp('jersey', g.x - 4.0, GROUND_Y + 0.08, g.z - 2, 0.22, 1, 1, 1, 0xffffff, 0, 0, true);
      pushProp('jersey', g.x + 4.0, GROUND_Y + 0.08, g.z + 6, 0.22, 1, 1, 1, 0xffffff, 0, 0, true);
      pushProp('sandbag', g.x + 6.2, GROUND_Y + 0.08, g.z - 2, 1.4);
      pushProp('barrel', g.x - 5.4, GROUND_Y + 0.08, g.z + 3, 0, 1, 1, 1, BARREL_COLORS[0]);
    }
  }

  // =========================================================================
  // BUILD INSTANCED MESHES PER QUADRANT (ZERO FLOAT / ZERO SHADOW BLOAT)
  // =========================================================================
  const MAT_MAP = {
    asphalt: mats.asphalt, sand: mats.sand, scorch: mats.scorch,
    puddle: mats.puddle, drain: mats.drain, litter: mats.litter,
    treeCrown: mats.tree, weed: mats.weed
  };
  const GEO_MAP = {
    asphalt: geos.decalQuad, sand: geos.decalQuad, scorch: geos.decalQuad,
    puddle: geos.decalQuad, drain: geos.decalQuad, litter: geos.decalQuad,
    weed: geos.weedCross
  };

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let qi = 0; qi < quadrants.length; qi++) {
    const q = quadrants[qi];
    for (const [type, list] of q.buckets.entries()) {
      if (list.length === 0) continue;
      const geo = GEO_MAP[type] || geos[type];
      const mat = MAT_MAP[type] || mats.solid;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.userData.noShadow = !PROP_SHADOW[type];

      const usesColor = (mat === mats.solid);
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (usesColor) { cTmp.setHex(it.col); im.setColorAt(i, cTmp); }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      if (typeof im.computeBoundingSphere === 'function') im.computeBoundingSphere();
      else im.frustumCulled = false;
      q.group.add(im);
    }
    q.buckets.clear();
  }

  return {
    update(px, pz) {
      for (let i = 0; i < quadrants.length; i++) {
        const q = quadrants[i];
        q.group.visible = Math.hypot(px - q.cx, pz - q.cz) < 310;
      }
    }
  };
}
