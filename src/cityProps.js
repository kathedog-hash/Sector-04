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
      ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.72;
      const x = 12 + h2(i * 2.1, 4.3) * 104, y = 12 + h2(i * 5.7, 1.8) * 104;
      ctx.save(); ctx.translate(x, y); ctx.rotate(i * 0.7); ctx.fillRect(-3, -2, 4 + (i % 6), 2 + (i % 4)); ctx.restore();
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
  const mat4 = new THREE.Matrix4(), pos3 = new THREE.Vector3(), quat = new THREE.Quaternion(), scl3 = new THREE.Vector3(), eul = new THREE.Euler(), c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.clone();
    eul.set(p.rx || 0, p.ry || 0, p.rz || 0); quat.setFromEuler(eul);
    pos3.set(p.x || 0, p.y || 0, p.z || 0); scl3.set(p.sx || 1, p.sy || 1, p.sz || 1);
    mat4.compose(pos3, quat, scl3); g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
    c.setHex(p.col);
    const colArr = new Float32Array(cnt * 3);
    for (let k = 0; k < cnt; k++) { colArr[k * 3] = c.r; colArr[k * 3 + 1] = c.g; colArr[k * 3 + 2] = c.b; }
    geos.push({ g, cnt, idx, colArr }); vTotal += cnt; iTotal += idx ? idx.length : cnt;
  }
  const pos = new Float32Array(vTotal * 3), norm = new Float32Array(vTotal * 3), uv = new Float32Array(vTotal * 2), col = new Float32Array(vTotal * 3);
  const idxOut = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
  let vOff = 0, iOff = 0;
  for (const it of geos) {
    const { g, cnt, idx, colArr } = it;
    pos.set(g.attributes.position.array, vOff * 3); norm.set(g.attributes.normal.array, vOff * 3); col.set(colArr, vOff * 3);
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
  const b1 = new THREE.BoxGeometry(1, 1, 1), c1 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), p1 = new THREE.PlaneGeometry(1, 1);
  const wG = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10); wG.rotateZ(Math.PI / 2);
  const tG = new THREE.TorusGeometry(0.34, 0.13, 6, 12); tG.rotateX(Math.PI / 2);
  const dG1 = new THREE.DodecahedronGeometry(0.32, 0), dG2 = new THREE.DodecahedronGeometry(0.40, 0);

  const sedan = mergeColoredParts([
    { geo: b1, col: 0xf0eee8, y: 0.62, sx: 1.82, sy: 0.58, sz: 4.15 },
    { geo: b1, col: 0xe6e3dc, y: 1.12, z: 0.12, sx: 1.56, sy: 0.48, sz: 2.05 },
    { geo: b1, col: 0x263236, y: 1.11, z: -0.92, rx: 0.45, sx: 1.46, sy: 0.44, sz: 0.06 },
    { geo: b1, col: 0x263236, y: 1.11, z: 1.16, rx: -0.45, sx: 1.44, sy: 0.42, sz: 0.06 },
    { geo: b1, col: 0x2b3438, y: 1.12, z: 0.12, sx: 1.59, sy: 0.32, sz: 1.65 },
    { geo: b1, col: 0x282926, y: 0.40, z: -2.08, sx: 1.86, sy: 0.18, sz: 0.16 },
    { geo: b1, col: 0x282926, y: 0.40, z: 2.08, sx: 1.86, sy: 0.18, sz: 0.16 },
    { geo: wG, col: 0x222220, x: -0.88, y: 0.36, z: -1.32 }, { geo: wG, col: 0x222220, x: 0.88, y: 0.36, z: -1.32 },
    { geo: wG, col: 0x222220, x: -0.88, y: 0.36, z: 1.32 }, { geo: wG, col: 0x222220, x: 0.88, y: 0.36, z: 1.32 }
  ]);
  const vanBus = mergeColoredParts([
    { geo: b1, col: 0xf0eee8, y: 1.25, sx: 2.25, sy: 1.75, sz: 6.2 },
    { geo: b1, col: 0xd8d5cc, y: 2.22, z: -0.2, sx: 1.85, sy: 0.22, sz: 4.6 },
    { geo: b1, col: 0x273338, y: 1.56, z: -3.11, sx: 2.0, sy: 0.72, sz: 0.06 },
    { geo: b1, col: 0x273338, y: 1.58, z: 0.2, sx: 2.28, sy: 0.56, sz: 5.1 },
    { geo: b1, col: 0x262724, y: 0.45, z: -3.14, sx: 2.32, sy: 0.24, sz: 0.18 },
    { geo: b1, col: 0x262724, y: 0.45, z: 3.14, sx: 2.32, sy: 0.24, sz: 0.18 },
    { geo: wG, col: 0x20201e, x: -1.06, y: 0.44, z: -1.85, sx: 1.2, sy: 1.2, sz: 1.2 }, { geo: wG, col: 0x20201e, x: 1.06, y: 0.44, z: -1.85, sx: 1.2, sy: 1.2, sz: 1.2 },
    { geo: wG, col: 0x20201e, x: -1.06, y: 0.44, z: 1.85, sx: 1.2, sy: 1.2, sz: 1.2 }, { geo: wG, col: 0x20201e, x: 1.06, y: 0.44, z: 1.85, sx: 1.2, sy: 1.2, sz: 1.2 }
  ]);
  const wreck = mergeColoredParts([
    { geo: b1, col: 0x6e4733, y: 0.56, rz: 0.08, sx: 1.86, sy: 0.62, sz: 4.1 },
    { geo: b1, col: 0x3b3530, x: 0.05, y: 1.04, z: 0.2, rz: 0.11, sx: 1.54, sy: 0.44, sz: 1.85 },
    { geo: b1, col: 0x5c3c2c, x: -0.04, y: 0.96, z: -1.25, rx: -0.35, rz: 0.18, sx: 1.55, sy: 0.08, sz: 1.15 },
    { geo: wG, col: 0x1c1b19, x: -0.9, y: 0.32, z: 1.3 }, { geo: wG, col: 0x1c1b19, x: 0.9, y: 0.32, z: 1.3 }, { geo: wG, col: 0x1c1b19, x: 0.9, y: 0.32, z: -1.3 }
  ]);
  const jersey = mergeColoredParts([
    { geo: b1, col: 0x9e9582, y: 0.14, sx: 2.6, sy: 0.28, sz: 0.72 },
    { geo: b1, col: 0xa89f8b, y: 0.62, sx: 2.6, sy: 0.70, sz: 0.36 },
    { geo: b1, col: 0x8f3d30, x: -0.65, y: 0.88, sx: 0.55, sy: 0.16, sz: 0.38 },
    { geo: b1, col: 0xdfd8c6, x: 0.65, y: 0.88, sx: 0.55, sy: 0.16, sz: 0.38 }
  ]);
  const sandbag = mergeColoredParts([
    { geo: b1, col: 0xa89672, x: -0.85, y: 0.16, sx: 0.92, sy: 0.32, sz: 0.55 },
    { geo: b1, col: 0x9c8b68, y: 0.16, z: 0.04, sx: 0.92, sy: 0.32, sz: 0.55 },
    { geo: b1, col: 0xa89672, x: 0.85, y: 0.16, sx: 0.92, sy: 0.32, sz: 0.55 },
    { geo: b1, col: 0x998864, x: -0.45, y: 0.46, z: 0.02, sx: 0.92, sy: 0.30, sz: 0.50 },
    { geo: b1, col: 0xa4926e, x: 0.45, y: 0.46, z: -0.02, sx: 0.92, sy: 0.30, sz: 0.50 },
    { geo: b1, col: 0x968562, y: 0.74, sx: 0.96, sy: 0.28, sz: 0.46 }
  ]);
  const container = mergeColoredParts([
    { geo: b1, col: 0xd9d4c8, y: 1.32, sx: 2.45, sy: 2.64, sz: 6.05 },
    { geo: b1, col: 0x625a4e, y: 1.32, z: 3.04, sx: 2.32, sy: 2.48, sz: 0.06 },
    { geo: b1, col: 0x45423c, x: -1.16, y: 1.32, z: -2.98, sx: 0.18, sy: 2.66, sz: 0.18 },
    { geo: b1, col: 0x45423c, x: 1.16, y: 1.32, z: -2.98, sx: 0.18, sy: 2.66, sz: 0.18 }
  ]);
  const dumpster = mergeColoredParts([
    { geo: b1, col: 0x8b9484, y: 0.62, sx: 1.85, sy: 1.12, sz: 1.35 },
    { geo: b1, col: 0x262824, x: -0.42, y: 1.24, z: -0.1, rx: -0.18, sx: 0.92, sy: 0.10, sz: 1.38 },
    { geo: b1, col: 0x262824, x: 0.45, y: 1.38, z: -0.45, rx: -1.05, sx: 0.88, sy: 0.10, sz: 1.32 }
  ]);
  const crateStack = mergeColoredParts([
    { geo: b1, col: 0x7a6242, x: -0.32, y: 0.48, sx: 1.05, sy: 0.96, sz: 1.05 },
    { geo: b1, col: 0x5c6340, x: 0.52, y: 0.36, z: 0.18, ry: 0.32, sx: 0.78, sy: 0.72, sz: 0.78 },
    { geo: b1, col: 0x913b30, x: -0.22, y: 1.10, z: -0.05, ry: -0.25, sx: 0.56, sy: 0.28, sz: 0.32 }
  ]);
  const streetlight = mergeColoredParts([
    { geo: c1, col: 0x525650, y: 3.1, sx: 0.16, sy: 6.2, sz: 0.16 },
    { geo: b1, col: 0x525650, x: 0.65, y: 6.25, rz: 0.22, sx: 1.45, sy: 0.09, sz: 0.09 },
    { geo: b1, col: 0x3d403c, x: 1.38, y: 6.38, sx: 0.46, sy: 0.12, sz: 0.24 },
    { geo: b1, col: 0xebe0be, x: 1.38, y: 6.30, sx: 0.32, sy: 0.04, sz: 0.16 }
  ]);
  const utilityPole = mergeColoredParts([
    { geo: c1, col: 0x5c4732, y: 3.4, sx: 0.22, sy: 6.8, sz: 0.22 },
    { geo: b1, col: 0x5c4732, y: 6.3, sx: 1.65, sy: 0.14, sz: 0.14 },
    { geo: b1, col: 0x4b524c, y: 0.62, z: 0.34, sx: 0.72, sy: 1.24, sz: 0.46 }
  ]);
  const sign = mergeColoredParts([
    { geo: c1, col: 0x5d615c, y: 1.25, sx: 0.07, sy: 2.5, sz: 0.07 },
    { geo: c1, col: 0xa83a2e, y: 2.48, z: 0.04, rx: Math.PI / 2, sx: 0.68, sy: 0.04, sz: 0.68 },
    { geo: b1, col: 0xe6dec6, y: 2.48, z: 0.065, sx: 0.44, sy: 0.12, sz: 0.02 }
  ]);
  const stall = mergeColoredParts([
    { geo: b1, col: 0x624a30, x: -1.35, y: 1.15, z: -0.85, sx: 0.1, sy: 2.3, sz: 0.1 },
    { geo: b1, col: 0x624a30, x: 1.35, y: 1.15, z: -0.85, sx: 0.1, sy: 2.3, sz: 0.1 },
    { geo: b1, col: 0x624a30, x: -1.35, y: 1.05, z: 0.85, sx: 0.1, sy: 2.1, sz: 0.1 },
    { geo: b1, col: 0x624a30, x: 1.35, y: 1.05, z: 0.85, sx: 0.1, sy: 2.1, sz: 0.1 },
    { geo: b1, col: 0xb39468, y: 2.25, rx: 0.12, sx: 3.0, sy: 0.06, sz: 2.1 },
    { geo: b1, col: 0x734232, x: -0.65, y: 2.26, rx: 0.12, sx: 0.52, sy: 0.07, sz: 2.12 },
    { geo: b1, col: 0x734232, x: 0.65, y: 2.26, rx: 0.12, sx: 0.52, sy: 0.07, sz: 2.12 },
    { geo: b1, col: 0x73583a, y: 0.78, z: 0.25, sx: 2.6, sy: 0.12, sz: 0.95 },
    { geo: b1, col: 0x8a4830, x: -0.6, y: 0.94, z: 0.25, sx: 0.62, sy: 0.22, sz: 0.48 },
    { geo: b1, col: 0x5c723e, x: 0.45, y: 0.94, z: 0.25, sx: 0.62, sy: 0.22, sz: 0.48 }
  ]);
  const cart = mergeColoredParts([
    { geo: b1, col: 0x6e5438, y: 0.64, sx: 1.15, sy: 0.28, sz: 1.65 },
    { geo: b1, col: 0x5c442c, x: -0.45, y: 0.66, z: 1.1, rx: -0.2, sx: 0.08, sy: 0.08, sz: 0.75 },
    { geo: b1, col: 0x5c442c, x: 0.45, y: 0.66, z: 1.1, rx: -0.2, sx: 0.08, sy: 0.08, sz: 0.75 },
    { geo: wG, col: 0x262522, x: -0.64, y: 0.36, z: -0.1 }, { geo: wG, col: 0x262522, x: 0.64, y: 0.36, z: -0.1 }
  ]);
  const barrel = mergeColoredParts([
    { geo: c1, col: 0xd8d2c6, y: 0.46, sx: 0.60, sy: 0.92, sz: 0.60 },
    { geo: c1, col: 0x3b3a36, y: 0.30, sx: 0.63, sy: 0.05, sz: 0.63 },
    { geo: c1, col: 0x3b3a36, y: 0.64, sx: 0.63, sy: 0.05, sz: 0.63 }
  ]);
  const tire = mergeColoredParts([{ geo: tG, col: 0x222320, y: 0.13 }]);
  const pallet = mergeColoredParts([
    { geo: b1, col: 0x735b3c, y: 0.05, z: -0.45, sx: 1.2, sy: 0.1, sz: 0.14 },
    { geo: b1, col: 0x735b3c, y: 0.05, sx: 1.2, sy: 0.1, sz: 0.14 },
    { geo: b1, col: 0x735b3c, y: 0.05, z: 0.45, sx: 1.2, sy: 0.1, sz: 0.14 },
    { geo: b1, col: 0x856a46, x: -0.42, y: 0.12, sx: 0.22, sy: 0.04, sz: 1.15 },
    { geo: b1, col: 0x856a46, x: 0.42, y: 0.12, sx: 0.22, sy: 0.04, sz: 1.15 }
  ]);
  const trashBag = mergeColoredParts([
    { geo: dG1, col: 0x242624, x: -0.22, y: 0.24, z: 0.12, sx: 1.1, sy: 0.85, sz: 1.0 },
    { geo: dG1, col: 0x333632, x: 0.24, y: 0.22, z: -0.08, sx: 1.0, sy: 0.9, sz: 1.1 },
    { geo: dG1, col: 0x2c2e2a, x: 0.02, y: 0.44, z: 0.04, sx: 0.85, sy: 0.8, sz: 0.85 },
    { geo: b1, col: 0x8f7450, x: 0.42, y: 0.12, z: 0.24, ry: 0.6, sx: 0.46, sy: 0.24, sz: 0.36 }
  ]);
  const cardboard = mergeColoredParts([
    { geo: b1, col: 0x9c7c54, x: -0.2, y: 0.18, ry: 0.2, sx: 0.56, sy: 0.36, sz: 0.46 },
    { geo: b1, col: 0x8a6c48, x: 0.32, y: 0.14, z: 0.15, ry: -0.5, sx: 0.48, sy: 0.28, sz: 0.42 },
    { geo: b1, col: 0x5c442c, x: -0.52, y: 0.24, z: -0.25, rx: 0.4, rz: 0.9, sx: 0.44, sy: 0.06, sz: 0.44 }
  ]);
  const rubble = mergeColoredParts([
    { geo: dG2, col: 0xa69478, x: -0.28, y: 0.18, z: 0.12, sx: 1.4, sy: 0.55, sz: 1.2 },
    { geo: dG2, col: 0x91826a, x: 0.32, y: 0.16, z: -0.15, ry: 0.7, sx: 1.2, sy: 0.62, sz: 1.1 },
    { geo: b1, col: 0x854a36, x: 0.05, y: 0.14, z: 0.34, ry: 0.4, sx: 0.26, sy: 0.12, sz: 0.14 }
  ]);
  const slab = mergeColoredParts([{ geo: b1, col: 0x9c927e, y: 0.10, rx: 0.08, rz: -0.06, sx: 1.65, sy: 0.18, sz: 1.25 }]);
  const pipes = mergeColoredParts([
    { geo: c1, col: 0x8c877c, y: 0.16, z: -0.18, rx: Math.PI / 2, sx: 0.32, sy: 2.6, sz: 0.32 },
    { geo: c1, col: 0x8c877c, y: 0.16, z: 0.18, rx: Math.PI / 2, sx: 0.32, sy: 2.6, sz: 0.32 },
    { geo: c1, col: 0x7d786e, y: 0.44, rx: Math.PI / 2, sx: 0.32, sy: 2.6, sz: 0.32 },
    { geo: b1, col: 0xb8a684, x: 0.85, y: 0.12, z: 0.52, ry: 0.3, sx: 0.65, sy: 0.22, sz: 0.42 }
  ]);
  const scaffold = mergeColoredParts([
    { geo: c1, col: 0x734a36, x: -0.85, y: 1.05, z: -0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: c1, col: 0x734a36, x: 0.85, y: 1.05, z: -0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: c1, col: 0x734a36, x: -0.85, y: 1.05, z: 0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: c1, col: 0x734a36, x: 0.85, y: 1.05, z: 0.35, sx: 0.06, sy: 2.1, sz: 0.06 },
    { geo: b1, col: 0x7a5c3c, y: 1.82, sx: 1.95, sy: 0.08, sz: 0.62 }
  ]);
  const vehPart = mergeColoredParts([
    { geo: b1, col: 0x454642, x: -0.35, y: 0.26, sx: 0.55, sy: 0.52, sz: 0.62 },
    { geo: b1, col: 0x857558, x: 0.35, y: 0.38, z: 0.1, rx: 0.45, ry: 0.3, sx: 0.92, sy: 0.08, sz: 0.88 }
  ]);
  const moto = mergeColoredParts([
    { geo: wG, col: 0x1e1f1c, y: 0.30, z: -0.58, ry: Math.PI / 2, sx: 0.85, sy: 0.65, sz: 0.85 },
    { geo: wG, col: 0x1e1f1c, y: 0.30, z: 0.58, ry: Math.PI / 2, sx: 0.85, sy: 0.65, sz: 0.85 },
    { geo: b1, col: 0x75382e, y: 0.66, sx: 0.26, sy: 0.32, sz: 1.15 },
    { geo: b1, col: 0x262826, y: 0.88, z: -0.45, sx: 0.64, sy: 0.06, sz: 0.06 }
  ]);
  const misc = mergeColoredParts([
    { geo: c1, col: 0x728a94, x: -0.18, y: 0.32, sx: 0.32, sy: 0.64, sz: 0.32 },
    { geo: b1, col: 0x4b573b, x: 0.22, y: 0.24, z: 0.1, ry: 0.4, sx: 0.18, sy: 0.48, sz: 0.34 }
  ]);
  const cable = mergeColoredParts([
    { geo: b1, col: 0x1d1e1c, x: -0.9, y: 0.02, z: 0.12, ry: 0.15, sx: 1.9, sy: 0.04, sz: 0.06 },
    { geo: b1, col: 0x1d1e1c, x: 0.9, y: 0.02, z: -0.12, ry: -0.18, sx: 1.9, sy: 0.04, sz: 0.06 }
  ]);
  const planter = mergeColoredParts([
    { geo: b1, col: 0x9c8e74, y: 0.32, sx: 1.6, sy: 0.64, sz: 1.6 },
    { geo: b1, col: 0x4a3b28, y: 0.62, sx: 1.32, sy: 0.08, sz: 1.32 }
  ]);
  const treeTrunk = mergeColoredParts([
    { geo: c1, col: 0x5c4a35, y: 1.35, sx: 0.22, sy: 2.7, sz: 0.22 },
    { geo: c1, col: 0x5c4a35, x: 0.22, y: 2.4, z: 0.1, rz: -0.45, sx: 0.12, sy: 1.1, sz: 0.12 }
  ]);
  const treeCrown = mergeColoredParts([
    { geo: p1, col: 0xffffff, y: 2.6, sx: 2.6, sy: 2.2 },
    { geo: p1, col: 0xffffff, y: 2.6, ry: Math.PI / 2, sx: 2.6, sy: 2.2 }
  ]);
  const weedCross = mergeColoredParts([
    { geo: p1, col: 0xffffff, y: 0.38, sx: 1.15, sy: 0.78 },
    { geo: p1, col: 0xffffff, y: 0.38, ry: 1.05, sx: 1.15, sy: 0.78 }
  ]);
  const sidewalk = mergeColoredParts([
    { geo: b1, col: 0xc2b59c, y: 0.07, sx: 2.8, sy: 0.14, sz: 5.4 },
    { geo: b1, col: 0xa6987e, x: -1.34, y: 0.08, sx: 0.14, sy: 0.16, sz: 5.4 }
  ]);
  const decalQuad = p1.clone(); decalQuad.rotateX(-Math.PI / 2);
  b1.dispose(); c1.dispose(); p1.dispose(); wG.dispose(); tG.dispose(); dG1.dispose(); dG2.dispose();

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
  sedan: [0.95, 2.08, 1.45], vanBus: [1.16, 3.12, 2.25], wreck: [0.96, 2.06, 1.35],
  jersey: [1.32, 0.42, 0.96], sandbag: [1.32, 0.34, 0.88], container: [1.26, 3.05, 2.62],
  dumpster: [0.95, 0.72, 1.32], crateStack: [0.92, 0.72, 1.15]
};

function projSegDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

export function populateCityGround(scene, arch, colliders, roads, sectors, dayNight = null, superbase = null) {
  const geos = buildPropGeometries();
  const mats = {
    solid: new THREE.MeshLambertMaterial({ vertexColors: true, map: makeDetailTex() }),
    tree: new THREE.MeshLambertMaterial({ map: makeShrubTex(false), alphaTest: 0.38, side: THREE.DoubleSide }),
    weed: new THREE.MeshLambertMaterial({ map: makeShrubTex(true), alphaTest: 0.35, side: THREE.DoubleSide }),
    asphalt: new THREE.MeshLambertMaterial({ map: makeAsphaltPatchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    sand: new THREE.MeshLambertMaterial({ map: makeSandDriftTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    scorch: new THREE.MeshLambertMaterial({ map: makeOilScorchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    puddle: new THREE.MeshPhongMaterial({ map: makePuddleTex(), specular: 0xd0e4ee, shininess: 92, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    drain: new THREE.MeshLambertMaterial({ map: makeDrainTex(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    litter: new THREE.MeshLambertMaterial({ map: makeLitterTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  };

  const CAR_COLORS = [0xd8ccb4, 0x8ea3b0, 0xdedad0, 0x9c7b6b, 0x565952, 0xc7a86b];
  const CONT_COLORS = [0xb39c76, 0x6b7c85, 0x7d4c3b, 0x5e664b, 0x8f8776];
  const BARREL_COLORS = [0x4c593c, 0x8f3a2e, 0x694d3b, 0x455a66];
  const SIDEWALK_COLORS = [0xd4cab4, 0xc7bca4, 0xbfb298];
  const MAT_MAP = { asphalt: mats.asphalt, sand: mats.sand, scorch: mats.scorch, puddle: mats.puddle, drain: mats.drain, litter: mats.litter, treeCrown: mats.tree, weed: mats.weed };
  const GEO_MAP = { asphalt: geos.decalQuad, sand: geos.decalQuad, scorch: geos.decalQuad, puddle: geos.decalQuad, drain: geos.decalQuad, litter: geos.decalQuad, weed: geos.weedCross };
  const dummy = new THREE.Object3D(), cTmp = new THREE.Color();

  let seedCounter = 1;
  const rnd = (a, b) => { seedCounter++; return h2(a * 1.37 + seedCounter * 0.13, b * 2.19 + seedCounter * 0.07); };

  const zones = [];
  const solidCols = [];
  function overlapsSolid(x, z, r) {
    for (let i = 0; i < solidCols.length; i++) {
      const c = solidCols[i];
      if (x + r >= c.minX && x - r <= c.maxX && z + r >= c.minZ && z - r <= c.maxZ) return true;
    }
    return false;
  }

  function inBuilding(x, z, pad = 0.6) {
    const cols = arch.queryColliders(x, z, pad + 3.0);
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.minY > GROUND_Y + 2.0 || c.maxY < GROUND_Y + 0.25) continue;
      if (x + pad >= c.minX && x - pad <= c.maxX && z + pad >= c.minZ && z - pad <= c.maxZ) return true;
    }
    return false;
  }

  function onRoadDistLocal(x, z, localRoads) {
    let best = 999, hw = 0;
    for (let i = 0; i < localRoads.length; i++) {
      const r = localRoads[i];
      const d = projSegDist(x, z, r[0], r[1], r[2], r[3]);
      if (d < best) { best = d; hw = r[4]; }
    }
    return [best, hw];
  }

  const protectedPts = [];
  for (const d of arch.doors) protectedPts.push([d.x, d.z, 3.8]);

  function isProtected(x, z, extraPts, pad = 0) {
    for (let i = 0; i < extraPts.length; i++) {
      const p = extraPts[i];
      if (Math.hypot(x - p[0], z - p[1]) < p[2] + pad) return true;
    }
    for (let i = 0; i < protectedPts.length; i++) {
      const p = protectedPts[i];
      if (Math.abs(x - p[0]) > 14 || Math.abs(z - p[1]) > 14) continue;
      if (Math.hypot(x - p[0], z - p[1]) < p[2] + pad) return true;
    }
    return false;
  }

  function makePusher(buckets, localRoads, extraProtected) {
    return function pushProp(type, x, y, z, ry, sx = 1, sy = 1, sz = 1, colorHex = 0xffffff, rx = 0, rz = 0, allowRoad = false) {
      const isCol = !!COLLIDE_DIMS[type];
      if (isProtected(x, z, extraProtected, isCol ? 1.2 : 0.2)) return false;
      if (isCol) {
        const dim = COLLIDE_DIMS[type];
        const rad = Math.max(dim[0], dim[1]) * Math.max(sx, sz);
        if (inBuilding(x, z, rad * 0.72) || overlapsSolid(x, z, rad * 0.85)) return false;
        if (!allowRoad) {
          const [rd, hw] = onRoadDistLocal(x, z, localRoads);
          if (hw > 0 && rd < hw + 0.55) return false;
        }
        const cCos = Math.abs(Math.cos(ry)), cSin = Math.abs(Math.sin(ry));
        const hx = dim[0] * sx * cCos + dim[1] * sz * cSin, hz = dim[0] * sx * cSin + dim[1] * sz * cCos;
        const col = { minX: x - hx, maxX: x + hx, minY: y, maxY: y + dim[2] * sy, origMinY: y, origMaxY: y + dim[2] * sy, minZ: z - hz, maxZ: z + hz, hard: type !== 'sandbag' && type !== 'crateStack' };
        solidCols.push(col); colliders.push(col);
        arch.registerCol(col);
      } else if (type !== 'asphalt' && type !== 'sand' && type !== 'scorch' && type !== 'puddle' && type !== 'drain' && type !== 'litter' && type !== 'cable' && type !== 'sidewalk') {
        if (inBuilding(x, z, 0.35)) return false;
      }
      let list = buckets.get(type);
      if (!list) { list = []; buckets.set(type, list); }
      list.push({ x, y, z, rx, ry, rz, sx, sy, sz, col: colorHex });
      return true;
    };
  }

  function finalizeBuckets(group, buckets) {
    for (const [type, list] of buckets.entries()) {
      if (list.length === 0) continue;
      const geo = GEO_MAP[type] || geos[type], mat = MAT_MAP[type] || mats.solid;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      im.userData.noShadow = !PROP_SHADOW[type];
      const usesColor = (mat === mats.solid);
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(it.rx, it.ry, it.rz); dummy.scale.set(it.sx, it.sy, it.sz); dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (usesColor) { cTmp.setHex(it.col); im.setColorAt(i, cTmp); }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      if (typeof im.computeBoundingSphere === 'function') im.computeBoundingSphere();
      else im.frustumCulled = false;
      group.add(im);
    }
    buckets.clear();
  }

  // --- POPULATE ALL 15 CITIES ---
  for (let si = 0; si < sectors.length; si++) {
    const s = sectors[si];
    const span = s.isMajor ? 115 : 85;
    const grp = new THREE.Group();
    scene.add(grp);
    const buckets = new Map();

    const localRoads = [];
    for (let ri = 0; ri < roads.length; ri++) {
      const r = roads[ri];
      if (projSegDist(s.x, s.z, r[0], r[1], r[2], r[3]) < span + 30) localRoads.push(r);
    }

    const extraProt = [
      [s.fx, s.fz, 4.8],
      [s.gateX, s.gateZ, 9.5]
    ];
    if (s.crate) extraProt.push([s.crate[0], s.crate[1], 3.8]);
    if (s.lz) extraProt.push([s.lz.x, s.lz.z, 7.5]);
    for (const cv of s.covers) extraProt.push([cv[0], cv[1], 3.0]);

    const pushProp = makePusher(buckets, localRoads, extraProt);

    // Street weathering, sidewalks, streetlights along road segments inside city radius
    for (let ri = 0; ri < localRoads.length; ri++) {
      const r = localRoads[ri], [ax, az, bx, bz, hw] = r;
      const len = Math.hypot(bx - ax, bz - az) || 1;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      const nx = -uz, nz = ux;
      const yawAlong = Math.atan2(ux, uz);
      let poleAccum = 0;
      const step = 7.2;

      for (let d = 4; d <= len - 4; d += step) {
        const px = ax + ux * d, pz = az + uz * d;
        if (Math.hypot(px - s.x, pz - s.z) > span) continue;
        const rv = h2(px * 0.31, pz * 0.47);
        if (rv < 0.34) pushProp('asphalt', px + nx * (rv - 0.17) * hw, GROUND_Y + 0.102, pz + nz * (rv - 0.17) * hw, rv * 6.2, 2.6 + rv * 2.0, 1, 2.2 + rv * 1.8);
        else if (rv < 0.50) pushProp('scorch', px + (rv - 0.42) * 3.0, GROUND_Y + 0.103, pz + (rv - 0.42) * 3.0, rv * 5.0, 2.4 + rv * 1.6, 1, 1.8 + rv * 1.4);
        else if (rv < 0.62) pushProp('puddle', px + nx * 0.8, GROUND_Y + 0.104, pz + nz * 0.8, rv * 6.2, 2.0 + rv * 1.5, 1, 1.6 + rv * 1.3);
        else if (rv < 0.74) pushProp('litter', px, GROUND_Y + 0.105, pz, rv * 6.2, 2.2, 1, 2.2);

        for (const sgn of [-1, 1]) {
          const sx = px + nx * sgn * (hw + 1.5), sz = pz + nz * sgn * (hw + 1.5);
          const swRot = yawAlong + (sgn > 0 ? 0 : Math.PI);
          const br = h2(sx * 0.7, sz * 0.7);
          if (br > 0.25 && !inBuilding(sx, sz, 0.8)) pushProp('sidewalk', sx, GROUND_Y + 0.04, sz, swRot, 1, 1, 1, SIDEWALK_COLORS[Math.floor(br * 9) % 3]);
          if (h2(sx * 0.41, sz * 0.29) > 0.52) pushProp('sand', sx - nx * sgn * 0.8, GROUND_Y + 0.102, sz - nz * sgn * 0.8, swRot, 2.6, 1, 3.4);
          if (h2(sx * 0.63, sz * 0.17) > 0.66) pushProp('weed', sx, GROUND_Y + 0.14, sz, br * 6.2, 0.9, 0.85, 0.9);
        }

        poleAccum += step;
        if (poleAccum >= 26) {
          poleAccum = 0;
          const sgn = h2(px, pz) > 0.5 ? 1 : -1;
          const lx = px + nx * sgn * (hw + 1.15), lz = pz + nz * sgn * (hw + 1.15);
          if (!inBuilding(lx, lz, 0.6)) {
            const faceIn = Math.atan2(-nx * sgn, -nz * sgn) - Math.PI / 2;
            const tilt = h2(lx, lz) > 0.76 ? (h2(lz, lx) - 0.5) * 0.24 : 0;
            if (h2(lx * 0.2, lz * 0.2) > 0.28) {
              pushProp('streetlight', lx, GROUND_Y + 0.08, lz, faceIn, 1, 1, 1, 0xffffff, tilt, tilt * 0.4);
              if (dayNight && h2(lx * 0.82, lz * 0.82) < 0.48) {
                const headX = lx - nx * sgn * 1.25, headZ = lz - nz * sgn * 1.25;
                dayNight.registerLight(headX, GROUND_Y + 6.30, headZ, GROUND_Y, false);
              }
            } else {
              pushProp('utilityPole', lx, GROUND_Y + 0.08, lz, faceIn, 1, 1, 1, 0xffffff, tilt * 0.5, 0);
            }
          }
        }

        // Parked vehicles & roadside rubble
        const roll = rnd(px, pz);
        if (roll < 0.22) {
          const side = roll > 0.11 ? 1 : -1;
          const vx = px + nx * side * (hw + 0.75), vz = pz + nz * side * (hw + 0.75);
          pushProp(roll < 0.12 ? 'sedan' : 'wreck', vx, GROUND_Y + 0.08, vz, yawAlong + (roll - 0.1) * 1.2, 1, 1, 1, CAR_COLORS[Math.floor(roll * 60) % CAR_COLORS.length]);
        } else if (roll < 0.32) {
          const side = roll > 0.27 ? 1 : -1;
          pushProp('sandbag', px + nx * side * (hw + 0.5), GROUND_Y + 0.08, pz + nz * side * (hw + 0.5), yawAlong);
        }
      }
    }

    // Wall-huggers: market stalls (+ warm shop lamps), dumpsters, carts, barrels, planters
    const wallCols = arch.queryColliders(s.x, s.z, span);
    for (let wi = 0; wi < wallCols.length; wi++) {
      const c = wallCols[wi];
      if (c.minY > GROUND_Y + 1.8 || c.maxY < GROUND_Y + 0.4) continue;
      const w = c.maxX - c.minX, d = c.maxZ - c.minZ;
      if (w < 3.4 && d < 3.4) continue;
      const spots = [];
      if (w >= 4.2) { spots.push([c.minX + w * 0.5, c.minZ - 1.45, Math.PI]); spots.push([c.minX + w * 0.5, c.maxZ + 1.45, 0]); }
      if (d >= 4.2) { spots.push([c.minX - 1.45, c.minZ + d * 0.5, -Math.PI / 2]); spots.push([c.maxX + 1.45, c.minZ + d * 0.5, Math.PI / 2]); }

      for (let k = 0; k < spots.length; k++) {
        const [sx, sz, faceOut] = spots[k];
        if (Math.hypot(sx - s.x, sz - s.z) > span) continue;
        if (inBuilding(sx, sz, 0.5)) continue;
        const [rd, hw] = onRoadDistLocal(sx, sz, localRoads);
        if (hw > 0 && rd < hw + 0.7) continue;
        const rv = rnd(sx, sz);
        if (rv > 0.78) continue;
        pushProp('sand', sx, GROUND_Y + 0.06, sz, faceOut, 2.1, 1, 2.1);
        if (rv < 0.16) {
          if (pushProp('stall', sx, GROUND_Y + 0.08, sz, faceOut) && dayNight && rv < 0.12) {
            dayNight.registerLight(sx, GROUND_Y + 2.25, sz, GROUND_Y, true);
          }
        } else if (rv < 0.25) {
          pushProp('dumpster', sx, GROUND_Y + 0.08, sz, faceOut, 1, 1, 1, rv < 0.20 ? 0x525e4a : 0x594b3e);
        } else if (rv < 0.34) {
          pushProp('crateStack', sx, GROUND_Y + 0.08, sz, faceOut + (rv - 0.3) * 2.0);
        } else if (rv < 0.43) {
          pushProp('cart', sx, GROUND_Y + 0.08, sz, faceOut + 0.3);
        } else if (rv < 0.53) {
          pushProp('barrel', sx, GROUND_Y + 0.08, sz, 0, 1, 1, 1, BARREL_COLORS[Math.floor(rv * 50) % BARREL_COLORS.length]);
        } else if (rv < 0.62) {
          pushProp('trashBag', sx, GROUND_Y + 0.08, sz, rv * 6.2);
          pushProp('cardboard', sx + 0.6, GROUND_Y + 0.08, sz - 0.4, rv * 4.0);
        } else if (rv < 0.70) {
          pushProp('rubble', sx, GROUND_Y + 0.08, sz, rv * 6.2, 1.2, 1.0, 1.2);
        } else {
          pushProp('planter', sx, GROUND_Y + 0.08, sz, faceOut);
          pushProp('treeTrunk', sx, GROUND_Y + 0.62, sz, rv * 6.2, 0.85, 0.85, 0.85);
          pushProp('treeCrown', sx, GROUND_Y + 0.62, sz, rv * 6.2, 0.85, 0.85, 0.85);
        }
      }
    }

    // Town entrance checkpoint jersey barriers (leaving center lane clear!)
    pushProp('jersey', s.gateX - 5.2, GROUND_Y + 0.08, s.gateZ - 5.2, 0.4, 1, 1, 1, 0xffffff, 0, 0, true);
    pushProp('jersey', s.gateX + 5.2, GROUND_Y + 0.08, s.gateZ + 5.2, 0.4, 1, 1, 1, 0xffffff, 0, 0, true);
    pushProp('barrel', s.gateX - 5.8, GROUND_Y + 0.08, s.gateZ - 3.8, 0, 1, 1, 1, BARREL_COLORS[1]);

    finalizeBuckets(grp, buckets);
    zones.push({ group: grp, x: s.x, z: s.z, cullR: s.isMajor ? 265 : 235 });
  }

  // --- POPULATE CONSOLIDATED SUPERBASE PROPS & LIGHTS ---
  if (superbase) {
    const bGrp = new THREE.Group();
    scene.add(bGrp);
    const bBuckets = new Map();
    const baseProt = [
      [superbase.spawnX, superbase.spawnZ, 12],
      [superbase.helipadX, superbase.helipadZ, 18],
      [superbase.repairX, superbase.repairZ, 14],
      [superbase.gateX, superbase.gateZ, 16],
      [-1365, 1208, 135], // Runway keep-clear
      [-1435, 1338, 65]   // Firing range keep-clear
    ];
    const pushB = makePusher(bBuckets, [], baseProt);

    // Shipping containers & supply pallets near Supply Depot (-1412, 1300) and Motor Pool perimeter
    pushB('container', -1402, GROUND_Y + 0.05, 1312, 0, 1, 1, 1, CONT_COLORS[3], 0, 0, true);
    pushB('container', -1397, GROUND_Y + 0.05, 1312, 0, 1, 1, 1, CONT_COLORS[0], 0, 0, true);
    pushB('crateStack', -1422, GROUND_Y + 0.08, 1304, 0.4, 1, 1, 1, 0xffffff, 0, 0, true);
    pushB('crateStack', -1240, GROUND_Y + 0.08, 1298, -0.3, 1, 1, 1, 0xffffff, 0, 0, true);
    pushB('barrel', -1238, GROUND_Y + 0.08, 1286, 0, 1, 1, 1, BARREL_COLORS[0], 0, 0, true);
    pushB('barrel', -1237, GROUND_Y + 0.08, 1288, 0, 1, 1, 1, BARREL_COLORS[1], 0, 0, true);
    pushB('pallet', -1408, GROUND_Y + 0.08, 1290, 0.2, 1, 1, 1, 0xffffff, 0, 0, true);

    // Base street/flood lights along Apron, Motor Pool, and HQ Courtyard
    const baseLights = [
      [-1460, 1185, 0], [-1410, 1185, 0], [-1340, 1185, 0], [-1285, 1185, 0],
      [-1325, 1255, Math.PI], [-1265, 1255, Math.PI], [-1220, 1255, Math.PI],
      [-1445, 1292, Math.PI / 2], [-1415, 1292, -Math.PI / 2]
    ];
    for (const [lx, lz, rot] of baseLights) {
      pushB('streetlight', lx, GROUND_Y + 0.08, lz, rot, 1, 1, 1, 0xffffff, 0, 0, true);
      if (dayNight) dayNight.registerLight(lx, GROUND_Y + 6.30, lz, GROUND_Y, false);
    }

    finalizeBuckets(bGrp, bBuckets);
    zones.push({ group: bGrp, x: superbase.cx, z: superbase.cz, cullR: 380 });
  }

  return {
    update(px, pz) {
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        z.group.visible = Math.abs(px - z.x) < z.cullR && Math.abs(pz - z.z) < z.cullR && Math.hypot(px - z.x, pz - z.z) < z.cullR;
      }
    }
  };
}
