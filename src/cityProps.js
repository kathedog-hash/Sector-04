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
    ctx.fillStyle = '#e8e5de'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1100; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(26,22,16,0.14)' : (i % 3 === 1 ? 'rgba(255,250,238,0.14)' : 'rgba(95,82,62,0.12)');
      ctx.fillRect(h2(i * 1.9, 3.7) * s, h2(i * 3.1, 7.2) * s, 2 + (i % 3), 2 + (i % 2));
    }
    const g = ctx.createLinearGradient(0, s - 32, 0, s);
    g.addColorStop(0, 'rgba(72,60,44,0)');
    g.addColorStop(1, 'rgba(64,52,36,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, s - 32, s, 32);
  }, true);
}

function makeAsphaltPatchTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
    g.addColorStop(0, 'rgba(28,26,23,0.92)'); g.addColorStop(0.65, 'rgba(52,48,42,0.62)'); g.addColorStop(1, 'rgba(52,48,42,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(14,12,10,0.84)'; ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
      ctx.lineTo(64 + Math.cos(a + 0.3) * 56, 64 + Math.sin(a + 0.3) * 56); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(128,110,82,0.68)';
    ctx.beginPath(); ctx.ellipse(64, 64, 18, 13, 0.4, 0, Math.PI * 2); ctx.fill();
  });
}

function makeSandDriftTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(194,170,126,0.82)'); g.addColorStop(0.6, 'rgba(182,158,118,0.44)'); g.addColorStop(1, 'rgba(182,158,118,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(226,204,162,0.32)' : 'rgba(124,104,74,0.26)';
      ctx.fillRect(20 + h2(i, 1.3) * 88, 20 + h2(i, 5.8) * 88, 3, 2);
    }
  });
}

function makeOilScorchTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    g.addColorStop(0, 'rgba(12,11,10,0.92)'); g.addColorStop(0.45, 'rgba(26,22,18,0.62)'); g.addColorStop(1, 'rgba(26,22,18,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(16,14,12,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, 46); ctx.lineTo(114, 52); ctx.moveTo(14, 78); ctx.lineTo(114, 82); ctx.stroke();
  });
}

function makePuddleTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const rim = ctx.createRadialGradient(64, 64, 18, 64, 64, 58);
    rim.addColorStop(0, 'rgba(38,50,54,0.90)');
    rim.addColorStop(0.68, 'rgba(66,76,78,0.78)');
    rim.addColorStop(0.86, 'rgba(92,82,62,0.42)');
    rim.addColorStop(1, 'rgba(84,74,56,0)');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.ellipse(64, 64, 58, 44, 0.25, 0, Math.PI * 2); ctx.fill();
    const sky = ctx.createLinearGradient(34, 40, 88, 86);
    sky.addColorStop(0.0, 'rgba(162,196,214,0.42)');
    sky.addColorStop(0.5, 'rgba(128,162,182,0.22)');
    sky.addColorStop(1.0, 'rgba(72,90,98,0.06)');
    ctx.fillStyle = sky;
    ctx.beginPath(); ctx.ellipse(58, 56, 40, 26, 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(218,236,246,0.34)';
    ctx.beginPath(); ctx.ellipse(50, 50, 20, 9, -0.18, 0, Math.PI * 2); ctx.fill();
  });
}

function makeDrainTex() {
  return makeTex(64, 64, (ctx) => {
    ctx.fillStyle = '#333430'; ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#686459'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#141412';
    for (let y = 14; y <= 46; y += 8) ctx.fillRect(16, y, 32, 4);
  });
}

function makeLitterTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const cols = ['#dcd4be', '#914635', '#4f717d', '#917f59', '#34322d', '#c29a48'];
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.76;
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
      ctx.strokeStyle = i % 3 === 0 ? '#858048' : (i % 2 === 0 ? '#4e6131' : '#394822');
      ctx.lineWidth = isWeed ? 2.2 : 3.2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + ang * 14, y0 - len * 0.5, x0 + ang * 26, y0 - len); ctx.stroke();
    }
  });
}

function mergeColoredParts(parts, bakeAO = true) {
  const geos = []; let vTotal = 0, iTotal = 0;
  const mat4 = new THREE.Matrix4(), pos3 = new THREE.Vector3(), quat = new THREE.Quaternion(), scl3 = new THREE.Vector3(), eul = new THREE.Euler(), c = new THREE.Color();
  for (const p of parts) {
    const g = p.geo.clone();
    eul.set(p.rx || 0, p.ry || 0, p.rz || 0); quat.setFromEuler(eul);
    pos3.set(p.x || 0, p.y || 0, p.z || 0); scl3.set(p.sx || 1, p.sy || 1, p.sz || 1);
    mat4.compose(pos3, quat, scl3); g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pArr = g.attributes.position.array;
    const nArr = g.attributes.normal.array;
    const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
    c.setHex(p.col);
    const colArr = new Float32Array(cnt * 3);
    for (let k = 0; k < cnt; k++) {
      let ao = 1.0;
      if (bakeAO) {
        const vy = pArr[k * 3 + 1];
        const ny = nArr[k * 3 + 1];
        ao = 0.78 + 0.22 * Math.max(0, Math.min(1, vy / 0.58));
        if (ny > 0.55) ao *= 1.04;
        else if (ny < -0.55) ao *= 0.80;
      }
      colArr[k * 3] = Math.min(1, c.r * ao);
      colArr[k * 3 + 1] = Math.min(1, c.g * ao);
      colArr[k * 3 + 2] = Math.min(1, c.b * ao);
    }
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
  const b1 = new THREE.BoxGeometry(1, 1, 1), c1 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), p1 = new THREE.PlaneGeometry(1, 1);
  const wG = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 7); wG.rotateZ(Math.PI / 2);
  const tG = new THREE.TorusGeometry(0.34, 0.13, 5, 9); tG.rotateX(Math.PI / 2);
  const dG1 = new THREE.OctahedronGeometry(0.32, 0), dG2 = new THREE.OctahedronGeometry(0.42, 0);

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
  const hesco = mergeColoredParts([
    { geo: b1, col: 0xa8956f, x: -0.75, y: 0.78, sx: 1.38, sy: 1.56, sz: 1.38 },
    { geo: b1, col: 0x9e8c66, x: 0.75, y: 0.78, sx: 1.38, sy: 1.56, sz: 1.38 },
    { geo: b1, col: 0x706c64, x: -0.75, y: 0.08, sx: 1.44, sy: 0.12, sz: 1.44 },
    { geo: b1, col: 0x706c64, x: 0.75, y: 0.08, sx: 1.44, sy: 0.12, sz: 1.44 },
    { geo: b1, col: 0x857f74, y: 1.58, sx: 2.9, sy: 0.08, sz: 1.42 }
  ]);
  const bollard = mergeColoredParts([
    { geo: c1, col: 0x998e7a, x: -1.1, y: 0.42, sx: 0.28, sy: 0.84, sz: 0.28 },
    { geo: c1, col: 0xd0a846, x: -1.1, y: 0.68, sx: 0.30, sy: 0.12, sz: 0.30 },
    { geo: c1, col: 0x998e7a, x: 0, y: 0.42, sx: 0.28, sy: 0.84, sz: 0.28 },
    { geo: c1, col: 0xd0a846, x: 0, y: 0.68, sx: 0.30, sy: 0.12, sz: 0.30 },
    { geo: c1, col: 0x998e7a, x: 1.1, y: 0.42, sx: 0.28, sy: 0.84, sz: 0.28 },
    { geo: c1, col: 0xd0a846, x: 1.1, y: 0.68, sx: 0.30, sy: 0.12, sz: 0.30 }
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
    { geo: b1, col: 0xf0e4c8, y: 2.25, rx: 0.12, sx: 3.0, sy: 0.06, sz: 2.1 },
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
    { geo: b1, col: 0x8a6c48, x: 0.32, y: 0.14, z: 0.15, ry: -0.5, sx: 0.48, sy: 0.28, sz: 0.42 }
  ]);
  const rubble = mergeColoredParts([
    { geo: dG2, col: 0xa69478, x: -0.28, y: 0.18, z: 0.12, sx: 1.4, sy: 0.55, sz: 1.2 },
    { geo: dG2, col: 0x91826a, x: 0.32, y: 0.16, z: -0.15, ry: 0.7, sx: 1.2, sy: 0.62, sz: 1.1 },
    { geo: b1, col: 0x854a36, x: 0.05, y: 0.14, z: 0.34, ry: 0.4, sx: 0.26, sy: 0.12, sz: 0.14 }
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
  ], false);
  const weedCross = mergeColoredParts([
    { geo: p1, col: 0xffffff, y: 0.38, sx: 1.15, sy: 0.78 },
    { geo: p1, col: 0xffffff, y: 0.38, ry: 1.05, sx: 1.15, sy: 0.78 }
  ], false);
  const sidewalk = mergeColoredParts([
    { geo: b1, col: 0xc2b59c, y: 0.07, sx: 2.8, sy: 0.14, sz: 5.4 },
    { geo: b1, col: 0xa6987e, x: -1.34, y: 0.08, sx: 0.14, sy: 0.16, sz: 5.4 }
  ]);
  const decalQuad = p1.clone(); decalQuad.rotateX(-Math.PI / 2);
  b1.dispose(); c1.dispose(); p1.dispose(); wG.dispose(); tG.dispose(); dG1.dispose(); dG2.dispose();

  return {
    sedan, vanBus, wreck, jersey, hesco, bollard, sandbag, container, dumpster, crateStack,
    streetlight, utilityPole, sign, stall, cart, barrel, tire, pallet,
    trashBag, cardboard, rubble, planter, treeTrunk, treeCrown, weedCross, sidewalk, decalQuad
  };
}
const COLLIDE_DIMS = {
  sedan: [0.95, 2.08, 1.45], vanBus: [1.16, 3.12, 2.25], wreck: [0.96, 2.06, 1.35],
  jersey: [1.32, 0.42, 0.96], hesco: [1.46, 0.74, 1.62], sandbag: [1.32, 0.34, 0.88],
  container: [1.26, 3.05, 2.62], dumpster: [0.95, 0.72, 1.32], crateStack: [0.92, 0.72, 1.15]
};

const KEEP_ON_DESTROY = new Set(['asphalt', 'puddle', 'scorch', 'drain', 'litter', 'sidewalk', 'streetlight', 'utilityPole']);
const CLUTTER_TYPES = new Set(['asphalt', 'sand', 'scorch', 'puddle', 'drain', 'litter', 'weed', 'trashBag', 'cardboard', 'rubble', 'tire', 'pallet']);
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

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
    asphalt: new THREE.MeshLambertMaterial({ map: makeAsphaltPatchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    sand: new THREE.MeshLambertMaterial({ map: makeSandDriftTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    scorch: new THREE.MeshLambertMaterial({ map: makeOilScorchTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    puddle: new THREE.MeshLambertMaterial({ map: makePuddleTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    drain: new THREE.MeshLambertMaterial({ map: makeDrainTex(), polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    litter: new THREE.MeshLambertMaterial({ map: makeLitterTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })
  };

  const CAR_COLORS = [0xdfd2b8, 0x7e99ab, 0xe4dfd4, 0xa87660, 0x4f544c, 0xcfae66];
  const CONT_COLORS = [0xbd9f74, 0x5d7885, 0x8d4c38, 0x5c6948, 0x918874];
  const BARREL_COLORS = [0x4c5e3a, 0x993a2c, 0x6f4d36, 0x3d5c6c];
  const STALL_COLORS = [0xbd9b68, 0x447c8a, 0xa65336, 0x667f44, 0xc9b178];
  const SIDEWALK_COLORS = [0xd6cbb4, 0xc9bda4, 0xc0b296];
  const MAT_MAP = { asphalt: mats.asphalt, sand: mats.sand, scorch: mats.scorch, puddle: mats.puddle, drain: mats.drain, litter: mats.litter, treeCrown: mats.tree, weed: mats.weed };
  const GEO_MAP = { asphalt: geos.decalQuad, sand: geos.decalQuad, scorch: geos.decalQuad, puddle: geos.decalQuad, drain: geos.decalQuad, litter: geos.decalQuad, weed: geos.weedCross };
  const dummy = new THREE.Object3D(), cTmp = new THREE.Color();

  let seedCounter = 1;
  const rnd = (a, b) => { seedCounter++; return h2(a * 1.37 + seedCounter * 0.13, b * 2.19 + seedCounter * 0.07); };

  const zones = [];
  const protectedPts = [];
  for (const d of arch.doors) protectedPts.push([d.x, d.z, 3.8]);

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

  function makePusher(buckets, localRoads, extraProtected, solidCols) {
    function overlapsSolid(x, z, r) {
      for (let i = 0; i < solidCols.length; i++) {
        const c = solidCols[i];
        if (x + r >= c.minX && x - r <= c.maxX && z + r >= c.minZ && z - r <= c.maxZ) return true;
      }
      return false;
    }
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
        solidCols.push(col);
        arch.registerCol(col);
      } else if (type !== 'asphalt' && type !== 'sand' && type !== 'scorch' && type !== 'puddle' && type !== 'drain' && type !== 'litter' && type !== 'sidewalk') {
        if (inBuilding(x, z, 0.35)) return false;
      }
      let list = buckets.get(type);
      if (!list) { list = []; buckets.set(type, list); }
      list.push({ x, y, z, rx, ry, rz, sx, sy, sz, col: colorHex });
      return true;
    };
  }

  function finalizeBuckets(group, clutterGrp, buckets) {
    const meshes = [];
    for (const [type, list] of buckets.entries()) {
      if (list.length === 0) continue;
      const geo = GEO_MAP[type] || geos[type], mat = MAT_MAP[type] || mats.solid;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      const usesColor = (mat === mats.solid);
      const pts = [];
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z); dummy.rotation.set(it.rx, it.ry, it.rz); dummy.scale.set(it.sx, it.sy, it.sz); dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (usesColor) { cTmp.setHex(it.col); im.setColorAt(i, cTmp); }
        pts.push(it.x, it.z);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      if (clutterGrp && CLUTTER_TYPES.has(type)) clutterGrp.add(im);
      else group.add(im);
      if (!KEEP_ON_DESTROY.has(type)) meshes.push({ im, pts });
    }
    buckets.clear();
    return meshes;
  }

  for (let si = 0; si < sectors.length; si++) {
    const s = sectors[si];
    const span = s.isMajor ? 168 : (s.compact ? 94 : 124);
    const approachR = span + 68;
    const grp = new THREE.Group();
    const clutterGrp = new THREE.Group();
    grp.add(clutterGrp);
    scene.add(grp);
    const buckets = new Map();
    const localSolidCols = [];

    const localRoads = [];
    for (let ri = 0; ri < roads.length; ri++) {
      const r = roads[ri];
      if (projSegDist(s.x, s.z, r[0], r[1], r[2], r[3]) < approachR + 12) localRoads.push(r);
    }

    const extraProt = [
      [s.fx, s.fz, 4.8],
      [s.gateX, s.gateZ, 9.5]
    ];
    if (s.crate) extraProt.push([s.crate[0], s.crate[1], 3.8]);
    if (s.lz) extraProt.push([s.lz.x, s.lz.z, 7.5]);
    for (const cv of s.covers) extraProt.push([cv[0], cv[1], 3.0]);

    const pushProp = makePusher(buckets, localRoads, extraProt, localSolidCols);

    for (let ri = 0; ri < localRoads.length; ri++) {
      const r = localRoads[ri], [ax, az, bx, bz, hw] = r;
      const len = Math.hypot(bx - ax, bz - az) || 1;
      const ux = (bx - ax) / len, uz = (bz - az) / len;
      const nx = -uz, nz = ux;
      const yawAlong = Math.atan2(ux, uz);
      let poleAccum = 0;
      const step = s.isMajor ? 14.0 : 12.5;

      for (let d = 5; d <= len - 5; d += step) {
        const px = ax + ux * d, pz = az + uz * d;
        if (Math.hypot(px - s.x, pz - s.z) > approachR) continue;
        const rv = rnd(px, pz);

        if (rv < 0.24) pushProp('asphalt', px + nx * (rv - 0.12) * hw, GROUND_Y + 0.155, pz + nz * (rv - 0.12) * hw, rv * 6.2, 2.6 + rv * 1.8, 1, 2.2 + rv * 1.6);
        else if (rv < 0.36) pushProp('scorch', px + (rv - 0.30) * 3.0, GROUND_Y + 0.158, pz + (rv - 0.30) * 3.0, rv * 5.0, 2.5 + rv * 1.6, 1, 1.9 + rv * 1.4);
        else if (rv < 0.43) pushProp('puddle', px + nx * 0.8, GROUND_Y + 0.161, pz + nz * 0.8, rv * 6.2, 2.0 + rv * 1.3, 1, 1.6 + rv * 1.1);
        else if (rv < 0.51) pushProp('litter', px, GROUND_Y + 0.164, pz, rv * 6.2, 2.2, 1, 2.2);

        for (const sgn of [-1, 1]) {
          const sx = px + nx * sgn * (hw + 1.5), sz = pz + nz * sgn * (hw + 1.5);
          const swRot = yawAlong + (sgn > 0 ? 0 : Math.PI);
          const br = h2(sx * 0.7, sz * 0.7);
          if (br > 0.32 && !inBuilding(sx, sz, 0.8)) pushProp('sidewalk', sx, GROUND_Y + 0.08, sz, swRot, 1, 1, 1, SIDEWALK_COLORS[Math.floor(br * 9) % 3]);
          if (h2(sx * 0.41, sz * 0.29) > 0.78) pushProp('sand', sx - nx * sgn * 0.8, GROUND_Y + 0.152, sz - nz * sgn * 0.8, swRot, 2.5, 1, 3.1);
          if (h2(sx * 0.63, sz * 0.17) > 0.88) pushProp('weed', sx, GROUND_Y + 0.18, sz, br * 6.2, 0.9, 0.85, 0.9);
        }

        poleAccum += step;
        if (poleAccum >= 42) {
          poleAccum = 0;
          const sgn = h2(px, pz) > 0.5 ? 1 : -1;
          const lx = px + nx * sgn * (hw + 1.25), lz = pz + nz * sgn * (hw + 1.25);
          if (!inBuilding(lx, lz, 0.7) && d > 14 && d < len - 14) {
            const faceIn = Math.atan2(-nx * sgn, -nz * sgn) - Math.PI / 2;
            const tilt = h2(lx, lz) > 0.76 ? (h2(lz, lx) - 0.5) * 0.24 : 0;
            if (h2(lx * 0.2, lz * 0.2) > 0.32) {
              pushProp('streetlight', lx, GROUND_Y + 0.10, lz, faceIn, 1, 1, 1, 0xffffff, tilt, tilt * 0.4);
              if (dayNight && h2(lx * 0.82, lz * 0.82) < 0.28) {
                const headX = lx - nx * sgn * 1.25, headZ = lz - nz * sgn * 1.25;
                dayNight.registerLight(headX, GROUND_Y + 6.32, headZ, GROUND_Y, false);
              }
            } else {
              pushProp('utilityPole', lx, GROUND_Y + 0.10, lz, faceIn, 1, 1, 1, 0xffffff, tilt * 0.5, 0);
            }
          }
        }

        const roll = rnd(px, pz);
        if (roll < 0.15) {
          const side = roll > 0.075 ? 1 : -1;
          const vx = px + nx * side * (hw + 0.85), vz = pz + nz * side * (hw + 0.85);
          pushProp(roll < 0.085 ? 'sedan' : 'wreck', vx, GROUND_Y + 0.10, vz, yawAlong + (roll - 0.08) * 1.0, 1, 1, 1, CAR_COLORS[Math.floor(roll * 60) % CAR_COLORS.length]);
        } else if (roll < 0.22) {
          const side = roll > 0.185 ? 1 : -1;
          pushProp(roll < 0.19 ? 'hesco' : 'sandbag', px + nx * side * (hw + 0.65), GROUND_Y + 0.10, pz + nz * side * (hw + 0.65), yawAlong);
        } else if (s.isMajor && roll < 0.27) {
          pushProp('bollard', px + nx * (hw + 1.05), GROUND_Y + 0.10, pz + nz * (hw + 1.05), yawAlong);
        }
      }
    }

    const wallCols = arch.queryColliders(s.x, s.z, span).slice();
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
        if (rv > 0.44) continue;
        if (rv < 0.10) {
          if (pushProp('stall', sx, GROUND_Y + 0.10, sz, faceOut, 1, 1, 1, STALL_COLORS[Math.floor(rv * 50) % STALL_COLORS.length]) && dayNight && rv < 0.04) {
            dayNight.registerLight(sx, GROUND_Y + 2.25, sz, GROUND_Y, true);
          }
        } else if (rv < 0.16) {
          pushProp('dumpster', sx, GROUND_Y + 0.10, sz, faceOut, 1, 1, 1, rv < 0.13 ? 0x525e4a : 0x594b3e);
        } else if (rv < 0.22) {
          pushProp('crateStack', sx, GROUND_Y + 0.10, sz, faceOut + (rv - 0.19) * 2.0);
        } else if (rv < 0.27) {
          pushProp('cart', sx, GROUND_Y + 0.10, sz, faceOut + 0.3);
        } else if (rv < 0.32) {
          pushProp('barrel', sx, GROUND_Y + 0.10, sz, 0, 1, 1, 1, BARREL_COLORS[Math.floor(rv * 50) % BARREL_COLORS.length]);
        } else if (rv < 0.36) {
          pushProp('trashBag', sx, GROUND_Y + 0.10, sz, rv * 6.2);
          pushProp('cardboard', sx + 0.6, GROUND_Y + 0.10, sz - 0.4, rv * 4.0);
        } else if (rv < 0.40) {
          pushProp('rubble', sx, GROUND_Y + 0.10, sz, rv * 6.2, 1.2, 1.0, 1.2);
        } else {
          pushProp('planter', sx, GROUND_Y + 0.10, sz, faceOut);
          pushProp('treeTrunk', sx, GROUND_Y + 0.64, sz, rv * 6.2, 0.85, 0.85, 0.85);
          pushProp('treeCrown', sx, GROUND_Y + 0.64, sz, rv * 6.2, 0.85, 0.85, 0.85);
        }
      }
    }

    pushProp('hesco', s.gateX - 6.8, GROUND_Y + 0.10, s.gateZ - 4.2, 0.1, 1, 1, 1, 0xffffff, 0, 0, true);
    pushProp('hesco', s.gateX + 6.8, GROUND_Y + 0.10, s.gateZ + 4.2, 0.1, 1, 1, 1, 0xffffff, 0, 0, true);
    pushProp('jersey', s.gateX - 5.8, GROUND_Y + 0.10, s.gateZ - 5.8, 0.4, 1, 1, 1, 0xffffff, 0, 0, true);
    pushProp('jersey', s.gateX + 5.8, GROUND_Y + 0.10, s.gateZ + 5.8, 0.4, 1, 1, 1, 0xffffff, 0, 0, true);
    pushProp('barrel', s.gateX - 6.4, GROUND_Y + 0.10, s.gateZ - 2.4, 0, 1, 1, 1, BARREL_COLORS[1]);

    const clearMeshes = finalizeBuckets(grp, clutterGrp, buckets);
    zones.push({ group: grp, clutterGrp, x: s.x, z: s.z, cullR: approachR + 120, clutterR: span + 65, clearMeshes, solidCols: localSolidCols });
  }

  if (superbase) {
    const bx = superbase.cx, bz = superbase.cz;
    const bGrp = new THREE.Group();
    scene.add(bGrp);
    const bBuckets = new Map();
    const baseProt = [
      [superbase.spawnX, superbase.spawnZ, 12],
      [superbase.garageX, superbase.garageZ, 20],
      [superbase.helipadX, superbase.helipadZ, 18],
      [superbase.repairX, superbase.repairZ, 14],
      [superbase.gateX, superbase.gateZ, 16],
      [bx - 15, bz - 42, 135],
      [bx - 85, bz + 88, 65]
    ];
    const pushB = makePusher(bBuckets, [], baseProt, []);

    pushB('container', bx - 52, GROUND_Y + 0.08, bz + 62, 0, 1, 1, 1, CONT_COLORS[3], 0, 0, true);
    pushB('container', bx - 47, GROUND_Y + 0.08, bz + 62, 0, 1, 1, 1, CONT_COLORS[0], 0, 0, true);
    pushB('crateStack', bx - 72, GROUND_Y + 0.10, bz + 54, 0.4, 1, 1, 1, 0xffffff, 0, 0, true);
    pushB('crateStack', bx + 110, GROUND_Y + 0.10, bz + 48, -0.3, 1, 1, 1, 0xffffff, 0, 0, true);
    pushB('barrel', bx + 112, GROUND_Y + 0.10, bz + 36, 0, 1, 1, 1, BARREL_COLORS[0], 0, 0, true);
    pushB('barrel', bx + 113, GROUND_Y + 0.10, bz + 38, 0, 1, 1, 1, BARREL_COLORS[1], 0, 0, true);
    pushB('pallet', bx - 58, GROUND_Y + 0.10, bz + 40, 0.2, 1, 1, 1, 0xffffff, 0, 0, true);

    const baseLights = [
      [bx - 110, bz - 65, 0], [bx - 60, bz - 65, 0], [bx + 10, bz - 65, 0], [bx + 65, bz - 65, 0],
      [bx + 25, bz + 5, Math.PI], [bx + 85, bz + 5, Math.PI], [bx + 130, bz + 5, Math.PI],
      [bx - 95, bz + 42, Math.PI / 2], [bx - 65, bz + 42, -Math.PI / 2]
    ];
    for (const [lx, lz, rot] of baseLights) {
      pushB('streetlight', lx, GROUND_Y + 0.10, lz, rot, 1, 1, 1, 0xffffff, 0, 0, true);
      if (dayNight) dayNight.registerLight(lx, GROUND_Y + 6.32, lz, GROUND_Y, false);
    }

    finalizeBuckets(bGrp, null, bBuckets);
    zones.push({ group: bGrp, clutterGrp: null, x: bx, z: bz, cullR: 440, clutterR: 0, clearMeshes: [], solidCols: [] });
  }

  let lastX = -99999, lastZ = -99999, lastAir = null;
  return {
    update(px, pz, inAir = false) {
      if (inAir === lastAir && Math.abs(px - lastX) < 6 && Math.abs(pz - lastZ) < 6) return;
      lastX = px; lastZ = pz; lastAir = inAir;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const r = inAir ? Math.max(320, z.cullR * 0.80) : z.cullR;
        const d2 = (px - z.x) * (px - z.x) + (pz - z.z) * (pz - z.z);
        const vis = Math.abs(px - z.x) < r && Math.abs(pz - z.z) < r && d2 < r * r;
        z.group.visible = vis;
        if (z.clutterGrp) z.clutterGrp.visible = !inAir && vis && d2 < z.clutterR * z.clutterR;
      }
    },
    clearPropsNear(x, z, r = 10) {
      const r2 = r * r;
      for (let zi = 0; zi < zones.length; zi++) {
        const zn = zones[zi];
        if (!zn.clearMeshes || zn.clearMeshes.length === 0) continue;
        if (Math.hypot(x - zn.x, z - zn.z) > zn.cullR + r) continue;
        for (let mi = 0; mi < zn.clearMeshes.length; mi++) {
          const { im, pts } = zn.clearMeshes[mi];
          let changed = false;
          for (let i = 0; i < pts.length; i += 2) {
            const dx = pts[i] - x, dz = pts[i + 1] - z;
            if (Math.abs(dx) <= r && Math.abs(dz) <= r && (dx * dx + dz * dz) <= r2) {
              im.setMatrixAt(i >> 1, _zeroMat);
              changed = true;
            }
          }
          if (changed) im.instanceMatrix.needsUpdate = true;
        }
        for (let ci = 0; ci < zn.solidCols.length; ci++) {
          const c = zn.solidCols[ci];
          const cx = (c.minX + c.maxX) * 0.5, cz = (c.minZ + c.maxZ) * 0.5;
          if ((cx - x) * (cx - x) + (cz - z) * (cz - z) <= r2) {
            c.minY = -1000; c.maxY = -999;
          }
        }
      }
    }
  };
}
