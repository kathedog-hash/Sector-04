import * as THREE from 'three';

export const GROUND_Y = 1.2;

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

function makeTex(w, h, fn, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeStuccoTex(base, stain, crackCol = '#5c4b37', grainAlpha = 0.09) {
  return makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,72,48,0.12)' : 'rgba(248,236,208,0.09)';
      ctx.beginPath(); ctx.ellipse(h2(i * 3.1, 1.4) * s, h2(i * 1.9, 5.2) * s, 26 + (i % 28), 14 + (i % 18), i, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 2 === 0 ? `rgba(40,30,18,${grainAlpha})` : `rgba(255,244,218,${grainAlpha * 0.8})`;
      ctx.fillRect(h2(i * 1.7, 3.2) * s, h2(i * 2.9, 7.1) * s, 2, 2);
    }
    for (let x = 14; x < s; x += 28) {
      const vg = ctx.createLinearGradient(0, 0, 0, 74);
      vg.addColorStop(0, 'rgba(42,34,24,0.18)'); vg.addColorStop(1, 'rgba(42,34,24,0)');
      ctx.fillStyle = vg; ctx.fillRect(x, 0, 7 + (x % 5), 74);
    }
    ctx.strokeStyle = crackCol; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) {
      const x = 24 + (i * 41) % 198, y = 22 + (i * 53) % 180;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y + 17); ctx.lineTo(x + 5, y + 36); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, 152, 0, s);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, stain);
    ctx.fillStyle = g; ctx.fillRect(0, 152, s, s - 152);
  });
}

function makeSteelRibTex(base) {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, 0, 3, s);
      ctx.fillStyle = 'rgba(255,244,220,0.08)'; ctx.fillRect(x + 3, 0, 2, s);
    }
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(112,64,38,0.28)' : 'rgba(24,22,18,0.18)';
      ctx.fillRect(h2(i * 4.1, 2.3) * s, h2(i, 6.7) * s, 5 + (i % 9), 10 + (i % 20));
    }
  });
}

function makeBarrelTex(bodyCol, bandCol) {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = bodyCol; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = bandCol; ctx.fillRect(0, 20, s, 14);
    for (const y of [16, 36, 52]) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(0, y, s, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, y + 3, s, 2);
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(72,38,20,0.28)'; ctx.fillRect((i * 19) % s, (i * 29) % s, 3, 7);
    }
  });
}

function makeDoorTex(base, panelCol) {
  return makeTex(64, 128, (ctx, w) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, 128); ctx.fillStyle = panelCol;
    ctx.fillRect(8, 10, 48, 46); ctx.fillRect(8, 66, 48, 50);
    ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 2; ctx.strokeRect(8, 10, 48, 46); ctx.strokeRect(8, 66, 48, 50);
    ctx.fillStyle = '#c8b688'; ctx.fillRect(50, 62, 6, 8);
  }, false);
}

function makeShutterTex() {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = '#5c605a'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 6) {
      ctx.fillStyle = 'rgba(18,20,18,0.42)'; ctx.fillRect(0, y, s, 2);
      ctx.fillStyle = 'rgba(220,214,196,0.12)'; ctx.fillRect(0, y + 2, s, 2);
    }
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = 'rgba(92,58,36,0.22)';
      ctx.fillRect(h2(i, 1.3) * s, h2(i, 4.7) * s, 5, 4);
    }
  }, false);
}

function makeTileTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#9c8b6e'; ctx.fillRect(0, 0, s, s); ctx.strokeStyle = 'rgba(62,50,36,0.36)'; ctx.lineWidth = 2;
    for (let p = 0; p <= s; p += 32) { ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke(); }
  });
}

function makeRugTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#6c2f28'; ctx.fillRect(0, 0, s, s); ctx.strokeStyle = '#c2a673'; ctx.lineWidth = 5; ctx.strokeRect(6, 6, s - 12, s - 12);
    ctx.strokeStyle = '#384f44'; ctx.lineWidth = 3; for (let y = 24; y < s - 16; y += 28) ctx.strokeRect(18, y, s - 36, 18);
  });
}

function makeSolarTex() {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = '#1e2c42'; ctx.fillRect(0, 0, s, s); ctx.strokeStyle = '#7087a6'; ctx.lineWidth = 1.5;
    for (let p = 8; p < s; p += 16) { ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke(); }
  }, false);
}

function makeBulletHoleTex() {
  return makeTex(32, 32, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 14);
    g.addColorStop(0, '#101010'); g.addColorStop(0.35, '#222220');
    g.addColorStop(0.65, '#5a4f40'); g.addColorStop(1, 'rgba(90,79,64,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  }, false);
}

function makeSignMat(ar, en, bg, fg) {
  const tex = makeTex(256, 96, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = fg; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 42px sans-serif'; ctx.fillText(ar, w / 2, 42);
    if (en) { ctx.font = 'bold 16px monospace'; ctx.fillText(en, w / 2, 76); }
    ctx.fillStyle = 'rgba(130,112,82,0.22)'; ctx.fillRect(0, h - 22, w, 22);
  }, false);
  return new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
}

function makePalmBarkTex() {
  return makeTex(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6c5840'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) {
      ctx.fillStyle = '#473726'; ctx.fillRect(0, y, w, 4); ctx.fillStyle = '#856e51'; ctx.fillRect(0, y + 4, w, 2);
      const off = (y / 10) % 2 === 0 ? 0 : 8; ctx.fillStyle = '#36291b'; for (let x = off; x < w; x += 16) ctx.fillRect(x, y + 2, 3, 6);
    }
  });
}

function makePalmFrondTex() {
  return makeTex(128, 64, (ctx, w) => {
    ctx.clearRect(0, 0, w, 64); ctx.strokeStyle = '#69663e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 36); ctx.quadraticCurveTo(64, 12, w - 4, 46); ctx.stroke();
    for (let i = 1; i < 24; i++) {
      const t = i / 24, rx = t * w, ry = (1 - t) * (1 - t) * 36 + 2 * (1 - t) * t * 12 + t * t * 46, len = (1 - Math.abs(t - 0.45) * 1.45) * 26;
      if (len < 4) continue; ctx.strokeStyle = i % 3 === 0 ? '#5c6b36' : (i % 2 === 0 ? '#445429' : '#354220'); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 6, ry - len * 0.72); ctx.moveTo(rx, ry); ctx.lineTo(rx + 4, ry + len * 0.85); ctx.stroke();
    }
  }, false);
}

function makeTarpTex(base, stripe) {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = stripe;
    for (let y = 0; y < s; y += 16) ctx.fillRect(0, y, s, 4);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(28,22,14,0.14)' : 'rgba(255,244,218,0.08)';
      ctx.fillRect(h2(i * 1.7, 2.9) * s, h2(i * 3.3, 5.1) * s, 3, 2);
    }
  });
}

function mergeMeshList(meshes, material) {
  const geos = []; let vTotal = 0, iTotal = 0;
  for (const m of meshes) {
    m.updateMatrix();
    const g = m.geometry.clone(); g.applyMatrix4(m.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
    geos.push({ g, cnt, idx }); vTotal += cnt; iTotal += idx ? idx.length : cnt;
  }
  const pos = new Float32Array(vTotal * 3), norm = new Float32Array(vTotal * 3), uv = new Float32Array(vTotal * 2);
  const idxOut = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
  let vOff = 0, iOff = 0;
  for (const it of geos) {
    const { g, cnt, idx } = it;
    pos.set(g.attributes.position.array, vOff * 3); norm.set(g.attributes.normal.array, vOff * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, vOff * 2);
    if (idx) { for (let k = 0; k < idx.length; k++) idxOut[iOff + k] = idx[k] + vOff; iOff += idx.length; }
    else { for (let k = 0; k < cnt; k++) idxOut[iOff + k] = vOff + k; iOff += cnt; }
    vOff += cnt; g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setIndex(new THREE.BufferAttribute(idxOut, 1));
  return new THREE.Mesh(merged, material);
}

function mergeUnifiedMeshes(meshes, unifiedMat) {
  const geos = []; let vTotal = 0;
  const cTmp = new THREE.Color();
  const UV_SCALE = 1 / 3.8;
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i];
    m.updateMatrix();
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    cTmp.setHex(m.material.userData.bakeColor);
    const cnt = g.attributes.position.count;
    geos.push({ g, cnt, r: cTmp.r, gr: cTmp.g, b: cTmp.b });
    vTotal += cnt;
  }
  const pos = new Float32Array(vTotal * 3);
  const norm = new Float32Array(vTotal * 3);
  const uv = new Float32Array(vTotal * 2);
  const col = new Float32Array(vTotal * 3);
  let vOff = 0;
  for (let i = 0; i < geos.length; i++) {
    const { g, cnt, r, gr, b } = geos[i];
    const pArr = g.attributes.position.array;
    const nArr = g.attributes.normal.array;
    pos.set(pArr, vOff * 3);
    norm.set(nArr, vOff * 3);
    for (let k = 0; k < cnt; k++) {
      const pi = k * 3;
      const px = pArr[pi], py = pArr[pi + 1], pz = pArr[pi + 2];
      const nx = nArr[pi], ny = nArr[pi + 1], nz = nArr[pi + 2];
      const anx = Math.abs(nx), any = Math.abs(ny), anz = Math.abs(nz);

      const ui = (vOff + k) * 2;
      if (any > anx && any > anz) { uv[ui] = px * UV_SCALE; uv[ui + 1] = pz * UV_SCALE; }
      else if (anx > anz) { uv[ui] = pz * UV_SCALE; uv[ui + 1] = py * UV_SCALE; }
      else { uv[ui] = px * UV_SCALE; uv[ui + 1] = py * UV_SCALE; }

      const hAbove = Math.max(0, Math.min(1, (py - GROUND_Y) / 2.6));
      let shade = 0.74 + 0.26 * hAbove;
      if (ny > 0.55) shade *= 1.04;
      else if (ny < -0.55) shade *= 0.76;
      else if (anx > anz) shade *= 0.95;
      else shade *= 1.02;

      const ci = (vOff + k) * 3;
      col[ci] = Math.min(1, r * shade);
      col[ci + 1] = Math.min(1, gr * shade);
      col[ci + 2] = Math.min(1, b * shade);
    }
    vOff += cnt; g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Mesh(merged, unifiedMat);
}

const _winMat4 = new THREE.Matrix4();
const _winPos = new THREE.Vector3();
const _winQuat = new THREE.Quaternion();
const _winScl = new THREE.Vector3();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

// Properly oriented overhead awning helper (YXZ order so E/W awnings NEVER turn into sideways flags!)
function createOverheadAwning(w, len, mat, side) {
  const aw = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
  aw.rotation.order = 'YXZ';
  aw.rotation.x = -Math.PI * 0.44;
  if (side === 'S') aw.rotation.y = 0;
  else if (side === 'N') aw.rotation.y = Math.PI;
  else if (side === 'E') aw.rotation.y = Math.PI * 0.5;
  else aw.rotation.y = -Math.PI * 0.5;
  return aw;
}

export function createArchitecture(scene, colliders, supplySpots) {
  const doors = [], windows = [], destructibles = [], walkSurfaces = [], ladders = [], districts = [], beacons = [];
  const CELL = 32, SCELL = 64, DCELL = 64, DOOR_CELL = 64;
  const colGrid = new Map(), winGrid = new Map(), surfGrid = new Map(), destrGrid = new Map(), doorGrid = new Map();
  const activeDoors = new Set();

  let curRec = null;
  let curDistrictWindows = [];
  let queryStamp = 0;
  let destrStamp = 0;
  let doorStamp = 0;
  let lastLodX = -99999, lastLodZ = -99999, lastLodAir = null;

  function addToGrid(grid, c, step = CELL) {
    const x0 = Math.floor(c.minX / step), x1 = Math.floor(c.maxX / step);
    const z0 = Math.floor(c.minZ / step), z1 = Math.floor(c.maxZ / step);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const k = gx + ',' + gz; let arr = grid.get(k); if (!arr) { arr = []; grid.set(k, arr); } arr.push(c);
    }
  }
  function addDoorToGrid(d) {
    const k = Math.floor(d.x / DOOR_CELL) + ',' + Math.floor(d.z / DOOR_CELL);
    let arr = doorGrid.get(k); if (!arr) { arr = []; doorGrid.set(k, arr); } arr.push(d);
  }
  function addDestrToGrid(d) {
    const r = d.radius + 1;
    const x0 = Math.floor((d.x - r) / DCELL), x1 = Math.floor((d.x + r) / DCELL);
    const z0 = Math.floor((d.z - r) / DCELL), z1 = Math.floor((d.z + r) / DCELL);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const k = gx + ',' + gz; let arr = destrGrid.get(k); if (!arr) { arr = []; destrGrid.set(k, arr); } arr.push(d);
    }
  }

  function registerCol(c) {
    colliders.push(c);
    addToGrid(colGrid, c, CELL);
    if (curRec) curRec.cols.push(c);
  }

  const _qOut = [];
  function queryColliders(x0, z0, arg1 = 2, arg2 = null) {
    _qOut.length = 0;
    queryStamp++;
    let minX, maxX, minZ, maxZ;
    if (arg2 !== null) {
      minX = Math.min(x0, arg1) - 1.5; maxX = Math.max(x0, arg1) + 1.5;
      minZ = Math.min(z0, arg2) - 1.5; maxZ = Math.max(z0, arg2) + 1.5;
    } else {
      const r = arg1;
      minX = x0 - r; maxX = x0 + r; minZ = z0 - r; maxZ = z0 + r;
    }
    const gx0 = Math.floor(minX / CELL), gx1 = Math.floor(maxX / CELL);
    const gz0 = Math.floor(minZ / CELL), gz1 = Math.floor(maxZ / CELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const arr = colGrid.get(gx + ',' + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const c = arr[i];
        if (c._q !== queryStamp && c.maxX >= minX && c.minX <= maxX && c.maxZ >= minZ && c.minZ <= maxZ) {
          c._q = queryStamp;
          _qOut.push(c);
        }
      }
    }
    return _qOut;
  }

  const sandA = makeStuccoTex('#cdb792', 'rgba(104,84,54,0.46)');
  const sandB = makeStuccoTex('#bca27b', 'rgba(88,70,44,0.50)');
  const sandC = makeStuccoTex('#b3967c', 'rgba(72,54,38,0.48)');
  const sandBlue = makeStuccoTex('#9ba3a6', 'rgba(42,50,56,0.46)');
  const sandDmg = makeStuccoTex('#a69274', 'rgba(42,36,28,0.58)');
  const conc = makeStuccoTex('#8d8676', 'rgba(48,42,32,0.44)');
  const concDark = makeStuccoTex('#5d584d', 'rgba(28,24,18,0.52)');
  const stuccoGrain = makeStuccoTex('#f2efe8', 'rgba(196,186,166,0.18)', '#a89c88', 0.12);
  const steel = makeSteelRibTex('#5f5e56'), hangSteel = makeSteelRibTex('#696658'), rust = makeSteelRibTex('#6b4532');
  const awningCv = makeTex(64, 64, (ctx, s) => { for (let x = 0; x < s; x += 16) { ctx.fillStyle = (x / 16) % 2 === 0 ? '#d8c5a0' : '#8c3f30'; ctx.fillRect(x, 0, 16, s); } });
  const awningBlueCv = makeTex(64, 64, (ctx, s) => { for (let x = 0; x < s; x += 16) { ctx.fillStyle = (x / 16) % 2 === 0 ? '#dfd6bf' : '#2f5f7a'; ctx.fillRect(x, 0, 16, s); } });
  const awningGreenCv = makeTex(64, 64, (ctx, s) => { for (let x = 0; x < s; x += 16) { ctx.fillStyle = (x / 16) % 2 === 0 ? '#dcd4be' : '#3a6646'; ctx.fillRect(x, 0, 16, s); } });
  const aoTex = makeTex(64, 64, (ctx) => { const g = ctx.createRadialGradient(32, 32, 6, 32, 32, 30); g.addColorStop(0, 'rgba(14,10,6,0.58)'); g.addColorStop(1, 'rgba(14,10,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); }, false);
  const sandbagTex = makeTex(64, 64, (ctx, s) => { ctx.fillStyle = '#9c8a66'; ctx.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 16) { ctx.fillStyle = '#756648'; ctx.fillRect(0, y + 13, s, 3); ctx.fillStyle = '#b09d78'; ctx.fillRect(0, y, s, 3); const o = (y / 16) % 2 === 0 ? 0 : 16; ctx.fillStyle = '#63553b'; ctx.fillRect(o + 15, y, 2, 16); ctx.fillRect(o + 47, y, 2, 16); } });

  const bakeMat = (m, hex) => { m.userData.bakeColor = hex; return m; };

  const mat = {
    unifiedWall: new THREE.MeshLambertMaterial({ vertexColors: true, map: stuccoGrain }),
    sandA: bakeMat(new THREE.MeshLambertMaterial({ map: sandA }), 0xdcc59b),
    sandB: bakeMat(new THREE.MeshLambertMaterial({ map: sandB }), 0xc8a978),
    sandC: bakeMat(new THREE.MeshLambertMaterial({ map: sandC }), 0xc48a6c),
    sandCream: bakeMat(new THREE.MeshLambertMaterial({ color: 0xe6dbc2 }), 0xe6dbc2),
    clinicWhite: bakeMat(new THREE.MeshLambertMaterial({ color: 0xedeae0 }), 0xedeae0),
    trimTeal: bakeMat(new THREE.MeshLambertMaterial({ color: 0x357570 }), 0x357570),
    medRed: new THREE.MeshBasicMaterial({ color: 0xd62e2e }),
    sandBlue: bakeMat(new THREE.MeshLambertMaterial({ map: sandBlue }), 0x95a8b3),
    sandDmg: bakeMat(new THREE.MeshLambertMaterial({ map: sandDmg }), 0xa68e70),
    conc: bakeMat(new THREE.MeshLambertMaterial({ map: conc }), 0x98907e),
    concDark: bakeMat(new THREE.MeshLambertMaterial({ map: concDark }), 0x5f594d),
    steel: bakeMat(new THREE.MeshLambertMaterial({ map: steel }), 0x6c6b62),
    steelDouble: new THREE.MeshLambertMaterial({ map: steel, side: THREE.DoubleSide }),
    hangDoor: new THREE.MeshLambertMaterial({ map: hangSteel }),
    rust: bakeMat(new THREE.MeshLambertMaterial({ map: rust }), 0x855038),
    barrelOlive: new THREE.MeshLambertMaterial({ map: makeBarrelTex('#4b543b', '#877d56') }),
    barrelRed: new THREE.MeshLambertMaterial({ map: makeBarrelTex('#6c362c', '#b59862') }),
    wood: bakeMat(new THREE.MeshLambertMaterial({ color: 0x624d34 }), 0x6e5538),
    barn: bakeMat(new THREE.MeshLambertMaterial({ color: 0x734131 }), 0x8c4632),
    woodDoor: new THREE.MeshLambertMaterial({ map: makeDoorTex('#5b4129', '#422e1b') }),
    metalDoor: new THREE.MeshLambertMaterial({ map: makeDoorTex('#434740', '#2e322c') }),
    shutter: new THREE.MeshLambertMaterial({ map: makeShutterTex() }),
    crate: bakeMat(new THREE.MeshLambertMaterial({ color: 0x52573b }), 0x5c6342),
    sandbag: bakeMat(new THREE.MeshLambertMaterial({ map: sandbagTex }), 0xa8946c),
    tile: bakeMat(new THREE.MeshLambertMaterial({ map: makeTileTex() }), 0xa89576),
    rug: bakeMat(new THREE.MeshLambertMaterial({ map: makeRugTex() }), 0x85342c),
    solar: new THREE.MeshPhongMaterial({ map: makeSolarTex(), specular: 0x6e85a8, shininess: 55 }),
    carTan: bakeMat(new THREE.MeshLambertMaterial({ color: 0xa69473 }), 0xa69473),
    carBlue: bakeMat(new THREE.MeshLambertMaterial({ color: 0x4d606c }), 0x4d606c),
    carWhite: bakeMat(new THREE.MeshLambertMaterial({ color: 0xc2b9a5 }), 0xc2b9a5),
    carDark: bakeMat(new THREE.MeshLambertMaterial({ color: 0x242422 }), 0x242422),
    metal: bakeMat(new THREE.MeshLambertMaterial({ color: 0x363834 }), 0x3e423d),
    roof: bakeMat(new THREE.MeshLambertMaterial({ map: makeSteelRibTex('#584b3e') }), 0x635546),
    dome: new THREE.MeshPhongMaterial({ color: 0x38857d, specular: 0x7ab8b0, shininess: 36 }),
    domeGold: new THREE.MeshPhongMaterial({ color: 0xc29c40, specular: 0xf0d67e, shininess: 52 }),
    glass: new THREE.MeshLambertMaterial({ color: 0x4a6f7d, transparent: true, opacity: 0.38 }),
    cabGlass: bakeMat(new THREE.MeshLambertMaterial({ color: 0x263942 }), 0x233842),
    awning: new THREE.MeshLambertMaterial({ map: awningCv, side: THREE.DoubleSide }),
    awningBlue: new THREE.MeshLambertMaterial({ map: awningBlueCv, side: THREE.DoubleSide }),
    awningGreen: new THREE.MeshLambertMaterial({ map: awningGreenCv, side: THREE.DoubleSide }),
    canopyTan: new THREE.MeshLambertMaterial({ map: makeTarpTex('#a89370', '#8b7755'), side: THREE.DoubleSide }),
    canopyBlue: new THREE.MeshLambertMaterial({ map: makeTarpTex('#48687a', '#354f5e'), side: THREE.DoubleSide }),
    canopyRust: new THREE.MeshLambertMaterial({ map: makeTarpTex('#8c563f', '#6e402e'), side: THREE.DoubleSide }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff0c4 }),
    winLit: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    helipadYellow: new THREE.MeshBasicMaterial({ color: 0xf2c949, side: THREE.DoubleSide }),
    beaconRed: new THREE.MeshBasicMaterial({ color: 0xff2e2e, fog: false }),
    beaconAmber: new THREE.MeshBasicMaterial({ color: 0xffb830, fog: false }),
    ao: new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.80 }),
    scorch: new THREE.MeshBasicMaterial({ color: 0x241e18, transparent: true, opacity: 0.65, depthWrite: false }),
    palmBark: new THREE.MeshLambertMaterial({ map: makePalmBarkTex() }),
    palmFrond: new THREE.MeshLambertMaterial({ map: makePalmFrondTex(), alphaTest: 0.35, side: THREE.DoubleSide }),
    bulletHole: new THREE.MeshBasicMaterial({ map: makeBulletHoleTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    signs: [
      makeSignMat('سوق', 'MARKET', '#3c352a', '#e8dcc0'),
      makeSignMat('مخبز', 'BAKERY', '#4a3a2c', '#f0e4ca'),
      makeSignMat('وقود', 'FUEL', '#2c4238', '#e6dfc2'),
      makeSignMat('مقهى', 'CAFE', '#3a2d28', '#eedfbe'),
      makeSignMat('إصلاح', 'REPAIR', '#333b3f', '#e5dec6'),
      makeSignMat('صيدلية', 'PHARMACY', '#294036', '#e8f0e4')
    ]
  };
  mat.ao.userData.canMerge = true;
  mat.awning.userData.canMerge = true;
  mat.awningBlue.userData.canMerge = true;
  mat.awningGreen.userData.canMerge = true;
  mat.canopyTan.userData.canMerge = true;
  mat.canopyBlue.userData.canMerge = true;
  mat.canopyRust.userData.canMerge = true;
  mat.mosqueSign = makeSignMat('مسجد', 'MOSQUE', '#2c4a3e', '#e9dec0');
  mat.garageSign = makeSignMat('مرآب', 'MOTOR POOL GARAGE', '#2f3d2c', '#f0e6c8');
  mat.gateSign = makeSignMat('نقطة تفتيش', 'SECTOR CHECKPOINT', '#2a3430', '#efe4c6');
  mat.clinicSign = makeSignMat('عيادة', 'MEDICAL CLINIC', '#f2f0ea', '#b82828');

  const anisoTextures = [stuccoGrain];
  const winBoxGeo = new THREE.BoxGeometry(1, 1, 1);

  function optimizeBlock(group) {
    const unified = [];
    const byMat = new Map(), toRemove = [];
    for (let i = 0; i < group.children.length; i++) {
      const ch = group.children[i];
      if (!ch.isMesh || ch.userData.dynamic || Array.isArray(ch.material)) continue;
      if (ch.material.transparent && !ch.material.userData.canMerge) continue;
      toRemove.push(ch);
      if (ch.material.userData && ch.material.userData.bakeColor !== undefined) {
        unified.push(ch);
      } else {
        let list = byMat.get(ch.material.uuid);
        if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
        list.items.push(ch);
      }
    }
    for (let i = 0; i < toRemove.length; i++) group.remove(toRemove[i]);
    if (unified.length > 0) {
      group.add(mergeUnifiedMeshes(unified, mat.unifiedWall));
      for (let i = 0; i < unified.length; i++) unified[i].geometry.dispose();
    }
    for (const { mat: m, items } of byMat.values()) {
      if (items.length === 1) { group.add(items[0]); continue; }
      group.add(mergeMeshList(items, m));
      for (let i = 0; i < items.length; i++) items[i].geometry.dispose();
    }
  }

  function beginBuilding(parent, cx, cz, w, d, h, hp) {
    const bGrp = new THREE.Group(); parent.add(bGrp);
    curRec = { cols: [], surfs: [], lads: [], wins: [], doors: [], beacons: [] };
    return { bGrp, cx, cz, w, d, h, hp };
  }

  function endBuilding(ctx, canDestroy = true) {
    const rec = curRec; curRec = null;
    optimizeBlock(ctx.bGrp);
    if (!canDestroy) return;
    ctx.bGrp.userData.dynamic = true;
    const parent = ctx.bGrp.parent;
    const crackMesh = new THREE.Mesh(new THREE.BoxGeometry(ctx.w * 0.94, Math.min(ctx.h * 0.5, 1.8), ctx.d * 0.94), mat.scorch);
    crackMesh.position.set(ctx.cx, GROUND_Y + Math.min(ctx.h * 0.35, 1.4), ctx.cz); crackMesh.visible = false; crackMesh.userData.dynamic = true;
    const ruinMesh = new THREE.Group();
    const slab = new THREE.Mesh(new THREE.BoxGeometry(ctx.w * 0.96, 0.24, ctx.d * 0.96), mat.concDark);
    slab.position.set(ctx.cx, GROUND_Y + 0.12, ctx.cz); ruinMesh.add(slab);
    for (const sgn of [-1, 1]) {
      const stub = new THREE.Mesh(new THREE.BoxGeometry(ctx.w * 0.42, 0.34, 0.32), mat.sandDmg);
      stub.position.set(ctx.cx + sgn * ctx.w * 0.22, GROUND_Y + 0.22, ctx.cz + sgn * ctx.d * 0.42); ruinMesh.add(stub);
    }
    ruinMesh.visible = false; ruinMesh.userData.dynamic = true;
    parent.add(crackMesh, ruinMesh);
    const dObj = {
      kind: 'building', group: ctx.bGrp, crackMesh, rubbleMesh: ruinMesh,
      cols: rec.cols, surfs: rec.surfs, lads: rec.lads, wins: rec.wins, doors: rec.doors, beacons: rec.beacons,
      x: ctx.cx, y: GROUND_Y + ctx.h * 0.4, z: ctx.cz,
      radius: Math.max(ctx.w, ctx.d) * 0.55, hp: ctx.hp, maxHp: ctx.hp, stage: 0, baseY: GROUND_Y
    };
    destructibles.push(dObj);
    addDestrToGrid(dObj);
  }

  function addAO(p, x, z, w, d) {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat.ao);
    m.position.set(x, GROUND_Y + 0.04, z);
    p.add(m);
  }
  function addBox(p, w, h, d, x, yBot, z, m, hard = true, addCol = true, isDyn = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, yBot + h * 0.5, z); if (isDyn) mesh.userData.dynamic = true; p.add(mesh);
    if (addCol) {
      const col = { minX: x - w * 0.5, maxX: x + w * 0.5, minY: yBot, maxY: yBot + h, origMinY: yBot, origMaxY: yBot + h, minZ: z - d * 0.5, maxZ: z + d * 0.5, hard };
      registerCol(col); return { mesh, col };
    }
    return { mesh, col: null };
  }

  function addDestructibleBox(p, w, h, d, x, yBot, z, m, hp = 140) {
    const { mesh, col } = addBox(p, w, h, d, x, yBot, z, m, true, true, true);
    const crackMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, Math.min(h * 0.7, 1.1), d + 0.05), mat.scorch);
    crackMesh.position.set(x, yBot + h * 0.48, z); crackMesh.visible = false; crackMesh.userData.dynamic = true; p.add(crackMesh);
    const rubbleMesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.8, w * 0.94), 0.22, Math.min(1.6, d + 0.7)), mat.sandDmg);
    rubbleMesh.position.set(x, yBot + 0.11, z); rubbleMesh.visible = false; rubbleMesh.userData.dynamic = true; p.add(rubbleMesh);
    const dObj = { kind: 'wall', mesh, crackMesh, rubbleMesh, col, x, y: yBot + h * 0.5, z, radius: Math.max(w, d) * 0.55, hp, maxHp: hp, stage: 0, baseY: yBot };
    destructibles.push(dObj);
    addDestrToGrid(dObj);
  }

  function addHescoWall(p, w, h, d, x, yBot, z) {
    addBox(p, w, h * 0.85, d, x, yBot, z, mat.sandbag, true, true);
    addBox(p, w + 0.08, h * 0.16, d + 0.08, x, yBot + h * 0.85, z, mat.conc, true, true);
  }

  function addFlatSurface(minX, maxX, minZ, maxZ, y) {
    const s = { minX, maxX, minZ, maxZ, y0: y, y1: y, axis: 'flat', disabled: false };
    walkSurfaces.push(s); addToGrid(surfGrid, s, SCELL); if (curRec) curRec.surfs.push(s);
  }

  function addParapetWithGap(p, cx, cz, len, yBot, h, thick, alongX, wallMat, gapCenter = 0, gapW = 1.4, addCol = true) {
    if (gapW <= 0.1) {
      addBox(p, alongX ? len : thick, h, alongX ? thick : len, cx, yBot, cz, wallMat, true, addCol);
      return;
    }
    const leftLen = Math.max(0.1, (len * 0.5 + gapCenter) - gapW * 0.5);
    const rightLen = Math.max(0.1, (len * 0.5 - gapCenter) - gapW * 0.5);
    if (alongX) {
      if (leftLen > 0.2) addBox(p, leftLen, h, thick, cx - len * 0.5 + leftLen * 0.5, yBot, cz, wallMat, true, addCol);
      if (rightLen > 0.2) addBox(p, rightLen, h, thick, cx + len * 0.5 - rightLen * 0.5, yBot, cz, wallMat, true, addCol);
    } else {
      if (leftLen > 0.2) addBox(p, thick, h, leftLen, cx, yBot, cz - len * 0.5 + leftLen * 0.5, wallMat, true, addCol);
      if (rightLen > 0.2) addBox(p, thick, h, rightLen, cx, yBot, cz + len * 0.5 - rightLen * 0.5, wallMat, true, addCol);
    }
  }

  function addWindowPane(p, cx, yBot, yTop, cz, openW, alongX) {
    const h = yTop - yBot;
    addBox(p, alongX ? 0.05 : 0.08, h, alongX ? 0.08 : 0.05, cx, yBot, cz, mat.wood, false, false);
    const wObj = {
      im: null, idx: -1, broken: false, x: cx, y: yBot + h * 0.5, z: cz,
      sx: alongX ? openW - 0.06 : 0.04, sy: h - 0.06, sz: alongX ? 0.04 : openW - 0.06,
      minX: cx - (alongX ? openW * 0.5 : 0.25), maxX: cx + (alongX ? openW * 0.5 : 0.25),
      minY: yBot, maxY: yTop,
      minZ: cz - (alongX ? 0.25 : openW * 0.5), maxZ: cz + (alongX ? 0.25 : openW * 0.5)
    };
    windows.push(wObj); addToGrid(winGrid, wObj, CELL); curDistrictWindows.push(wObj);
    if (curRec) curRec.wins.push(wObj);
  }

  function addWallOpen(p, cx, cz, len, h, thick, yBase, alongX, openW, openBot, openTop, wallM, trimM, addGlass = true) {
    const segW = Math.max(0.2, (len - openW) * 0.5);
    if (alongX) {
      addBox(p, segW, h, thick, cx - openW * 0.5 - segW * 0.5, yBase, cz, wallM);
      addBox(p, segW, h, thick, cx + openW * 0.5 + segW * 0.5, yBase, cz, wallM);
      if (openBot > 0.05) addBox(p, openW, openBot, thick, cx, yBase, cz, wallM);
      if (h - openTop > 0.05) addBox(p, openW, h - openTop, thick, cx, yBase + openTop, cz, wallM);
      if (openBot > 0.05) addBox(p, openW + 0.24, 0.1, thick + 0.16, cx, yBase + openBot - 0.05, cz, trimM, true, false);
      addBox(p, openW + 0.26, 0.13, thick + 0.14, cx, yBase + openTop, cz, trimM, true, false);
    } else {
      addBox(p, thick, h, segW, cx, yBase, cz - openW * 0.5 - segW * 0.5, wallM);
      addBox(p, thick, h, segW, cx, yBase, cz + openW * 0.5 + segW * 0.5, wallM);
      if (openBot > 0.05) addBox(p, thick, openBot, openW, cx, yBase, cz, wallM);
      if (h - openTop > 0.05) addBox(p, thick, h - openTop, openW, cx, yBase + openTop, cz, wallM);
      if (openBot > 0.05) addBox(p, thick + 0.16, 0.1, openW + 0.24, cx, yBase + openBot - 0.05, cz, trimM, true, false);
      addBox(p, thick + 0.14, 0.13, openW + 0.26, cx, yBase + openTop, cz, trimM, true, false);
    }
    if (addGlass && openBot > 0.25) addWindowPane(p, cx, yBase + openBot, yBase + openTop, cz, openW, alongX);
  }

  function addHingedDoor(p, x, yBase, z, w, h, alongX, isMetal = false, swingDir = 1) {
    const pivot = new THREE.Group(); pivot.position.set(alongX ? x - w * 0.5 : x, yBase, alongX ? z : z - w * 0.5);
    const panel = new THREE.Mesh(alongX ? new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.09) : new THREE.BoxGeometry(0.09, h - 0.04, w - 0.04), isMetal ? mat.metalDoor : mat.woodDoor);
    panel.position.set(alongX ? w * 0.5 : 0, h * 0.5, alongX ? 0 : w * 0.5); panel.userData.dynamic = true; pivot.add(panel); p.add(pivot);
    const col = { minX: alongX ? x - w * 0.5 : x - 0.12, maxX: alongX ? x + w * 0.5 : x + 0.12, minY: yBase, maxY: yBase + h, origMinY: yBase, origMaxY: yBase + h, minZ: alongX ? z - 0.12 : z - w * 0.5, maxZ: alongX ? z + 0.12 : z + w * 0.5, hard: isMetal };
    registerCol(col);
    const dObj = { kind: 'hinge', label: 'DOOR', pivot, x, y: yBase + h * 0.5, z, open: false, openAmt: 0, maxAng: swingDir * 1.52, col, speed: 5.2, disabled: false, autoOpen: false };
    doors.push(dObj); addDoorToGrid(dObj); if (curRec) curRec.doors.push(dObj);
  }

  function addSlidingDoor(p, x, yBase, z, w, h, alongX, isHangar = false, startOpen = false) {
    if (isHangar) {
      const half = w * 0.5, gL = new THREE.Group(), gR = new THREE.Group();
      const slide = half * 0.94;
      gL.position.set(x - half * 0.5 - (startOpen ? slide : 0), yBase, z);
      gR.position.set(x + half * 0.5 + (startOpen ? slide : 0), yBase, z);
      const pGeo = new THREE.BoxGeometry(half - 0.04, h - 0.08, 0.22), barGeo = new THREE.BoxGeometry(half - 0.04, 0.28, 0.26);
      const mL = new THREE.Mesh(pGeo, mat.hangDoor); mL.position.y = h * 0.5; mL.userData.dynamic = true;
      const mR = new THREE.Mesh(pGeo, mat.hangDoor); mR.position.y = h * 0.5; mR.userData.dynamic = true;
      const bL = new THREE.Mesh(barGeo, mat.rust); bL.position.y = 0.22; bL.userData.dynamic = true;
      const bR = new THREE.Mesh(barGeo, mat.rust); bR.position.y = 0.22; bR.userData.dynamic = true;
      gL.add(mL, bL); gR.add(mR, bR); p.add(gL, gR);
      addBox(p, w * 2.0 + 0.8, 0.34, 0.38, x, yBase + h - 0.05, z, mat.metal, true, false);
      const col = { minX: x - half, maxX: x + half, minY: startOpen ? -1000 : yBase, maxY: startOpen ? -999 : yBase + h, origMinY: yBase, origMaxY: yBase + h, minZ: z - 0.2, maxZ: z + 0.2, hard: true };
      registerCol(col);
      const dObj = { kind: 'hangar', label: 'HANGAR DOOR', gL, gR, baseLX: x - half * 0.5, baseRX: x + half * 0.5, slideDist: slide, x, y: yBase + 1.5, z, open: startOpen, openAmt: startOpen ? 1 : 0, col, speed: 1.65, disabled: false, autoOpen: true };
      doors.push(dObj); addDoorToGrid(dObj); if (curRec) curRec.doors.push(dObj);
    } else {
      const grp = new THREE.Group();
      const slide = w * 0.92;
      grp.position.set(x + (startOpen && alongX ? slide : 0), yBase, z + (startOpen && !alongX ? slide : 0));
      const m = new THREE.Mesh(alongX ? new THREE.BoxGeometry(w - 0.04, h - 0.06, 0.14) : new THREE.BoxGeometry(0.14, h - 0.06, w - 0.04), mat.steel);
      m.position.y = h * 0.5; m.userData.dynamic = true; grp.add(m); p.add(grp);
      addBox(p, alongX ? w * 1.9 : 0.28, 0.22, alongX ? 0.28 : w * 1.9, x, yBase + h - 0.02, z, mat.metal, true, false);
      const col = { minX: alongX ? x - w * 0.5 : x - 0.14, maxX: alongX ? x + w * 0.5 : x + 0.14, minY: startOpen ? -1000 : yBase, maxY: startOpen ? -999 : yBase + h, origMinY: yBase, origMaxY: yBase + h, minZ: alongX ? z - 0.14 : z - w * 0.5, maxZ: alongX ? z + 0.14 : z + w * 0.5, hard: true };
      registerCol(col);
      const dObj = { kind: 'slide', label: 'BAY DOOR', grp, baseX: x, baseZ: z, alongX, slideDist: slide, x, y: yBase + 1.5, z, open: startOpen, openAmt: startOpen ? 1 : 0, col, speed: 2.5, disabled: false, autoOpen: true };
      doors.push(dObj); addDoorToGrid(dObj); if (curRec) curRec.doors.push(dObj);
    }
  }
  function addStaircase(p, x0, z0, y0, y1, width, length, axis = 'z', dir = 1) {
    const steps = Math.max(10, Math.round((y1 - y0) / 0.22)), stepH = (y1 - y0) / steps, stepD = length / steps;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) * stepD * dir;
      if (axis === 'z') addBox(p, width, stepH, stepD * 1.08, x0, y0 + i * stepH, z0 + t, mat.conc, true, false);
      else addBox(p, stepD * 1.08, stepH, width, x0 + t, y0 + i * stepH, z0, mat.conc, true, false);
    }
    const slopeAng = Math.atan2(y1 - y0, length);
    const railLen = Math.hypot(length * 0.85, (y1 - y0) * 0.85);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, railLen), mat.metal);
    let sObj;
    if (axis === 'z') {
      rail.position.set(x0 - width * 0.46, (y0 + y1) * 0.46 + 0.88, z0 + length * 0.45 * dir);
      rail.rotation.x = -slopeAng * dir;
      const minZ = Math.min(z0, z0 + length * dir) - (dir < 0 ? 0.35 : 0.0);
      const maxZ = Math.max(z0, z0 + length * dir) + (dir < 0 ? 0.25 : 0.35);
      sObj = { minX: x0 - width * 0.56, maxX: x0 + width * 0.56, minZ, maxZ, y0: dir > 0 ? y0 : y1, y1: dir > 0 ? y1 : y0, axis: 'z', disabled: false };
    } else {
      rail.rotation.y = Math.PI / 2; rail.rotation.z = slopeAng * dir;
      rail.position.set(x0 + length * 0.45 * dir, (y0 + y1) * 0.46 + 0.88, z0 - width * 0.46);
      const minX = Math.min(x0, x0 + length * dir) - (dir < 0 ? 0.35 : 0.0);
      const maxX = Math.max(x0, x0 + length * dir) + (dir < 0 ? 0.25 : 0.35);
      sObj = { minX, maxX, minZ: z0 - width * 0.56, maxZ: z0 + width * 0.56, y0: dir > 0 ? y0 : y1, y1: dir > 0 ? y1 : y0, axis: 'x', disabled: false };
    }
    p.add(rail);
    walkSurfaces.push(sObj); addToGrid(surfGrid, sObj, SCELL); if (curRec) curRec.surfs.push(sObj);
  }

  function addLadder(p, x, y0, y1, z, alongX = true, bracketDir = 0) {
    const h = y1 - y0;
    if (alongX) {
      for (const sx of [-0.28, 0.28]) addBox(p, 0.06, h, 0.06, x + sx, y0, z, mat.metal, false, false);
      for (let ly = y0 + 0.35; ly < y1; ly += 0.42) addBox(p, 0.58, 0.05, 0.05, x, ly, z, mat.metal, false, false);
      if (bracketDir !== 0) {
        for (const by of [y0 + 0.8, y0 + h * 0.5, y1 - 0.6]) {
          for (const sx of [-0.28, 0.28]) addBox(p, 0.05, 0.05, 0.16, x + sx, by, z + bracketDir * 0.08, mat.metal, false, false);
        }
      }
    } else {
      for (const sz of [-0.28, 0.28]) addBox(p, 0.06, h, 0.06, x, y0, z + sz, mat.metal, false, false);
      for (let ly = y0 + 0.35; ly < y1; ly += 0.42) addBox(p, 0.05, 0.05, 0.58, x, ly, z, mat.metal, false, false);
      if (bracketDir !== 0) {
        for (const by of [y0 + 0.8, y0 + h * 0.5, y1 - 0.6]) {
          for (const sz of [-0.28, 0.28]) addBox(p, 0.16, 0.05, 0.05, x + bracketDir * 0.08, by, z + sz, mat.metal, false, false);
        }
      }
    }
    const lObj = { x, z, minY: y0, maxY: y1 + 0.25, rad: 1.55, disabled: false };
    ladders.push(lObj); if (curRec) curRec.lads.push(lObj);
  }

  function addBeacon(parent, x, y, z, colorMat = mat.beaconRed, size = 0.42) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 6, 4), colorMat);
    m.position.set(x, y, z); m.userData.dynamic = true; parent.add(m);
    const bObj = { mesh: m, phase: h2(x, z) * 6.28, x, z, disabled: false };
    beacons.push(bObj); if (curRec) curRec.beacons.push(bObj);
    return bObj;
  }

  function addRoofClutter(p, cx, cz, yR, w, d, seed) {
    const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.02, 6), mat.steel);
    wt.position.set(cx + w * 0.24, yR + 0.82, cz - d * 0.2); p.add(wt);
    addBox(p, 0.86, 0.52, 0.52, cx + w * 0.22, yR, cz + d * 0.2, mat.conc, false, false);
    if (seed % 3 === 0) {
      const sol = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.0), mat.solar);
      sol.position.set(cx - w * 0.16, yR + 0.4, cz + d * 0.16); sol.rotation.x = 0.38; p.add(sol);
    } else if (seed % 3 === 1) {
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.22, 6, 1, true), mat.conc);
      dish.position.set(cx - w * 0.22, yR + 0.55, cz + d * 0.18); dish.rotation.x = -0.8; dish.rotation.z = 0.35; p.add(dish);
    } else {
      addBox(p, 0.72, 0.42, 0.72, cx - w * 0.22, yR, cz - d * 0.16, mat.metal, false, false);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.88, 6), mat.sandBlue);
      tank.position.set(cx - w * 0.22, yR + 0.86, cz - d * 0.16); p.add(tank);
    }
  }

  function pickAwning(seed) {
    const r = Math.abs(seed) % 3;
    return r === 0 ? mat.awning : (r === 1 ? mat.awningBlue : mat.awningGreen);
  }

  function addAlleyCanopy(p, cx, cz, y, w, d, seed = 0) {
    const mats = [mat.canopyTan, mat.canopyBlue, mat.canopyRust];
    const m = mats[Math.abs(seed) % 3];
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    plane.rotation.x = -Math.PI / 2 + ((seed % 2 === 0 ? 1 : -1) * 0.08);
    plane.position.set(cx, y, cz);
    p.add(plane);
    if (w < d) {
      addBox(p, w + 0.3, 0.05, 0.05, cx, y - 0.04, cz - d * 0.46, mat.wood, false, false);
      addBox(p, w + 0.3, 0.05, 0.05, cx, y - 0.04, cz + d * 0.46, mat.wood, false, false);
    } else {
      addBox(p, 0.05, 0.05, d + 0.3, cx - w * 0.46, y - 0.04, cz, mat.wood, false, false);
      addBox(p, 0.05, 0.05, d + 0.3, cx + w * 0.46, y - 0.04, cz, mat.wood, false, false);
    }
  }

  function addCourtyardWall(p, x, z, len, alongX = true, h = 1.9, wallMat = mat.sandB) {
    if (alongX) {
      addBox(p, len, h, 0.30, x, GROUND_Y, z, wallMat, true, true);
      addBox(p, len + 0.08, 0.14, 0.36, x, GROUND_Y + h, z, mat.conc, true, false);
    } else {
      addBox(p, 0.30, h, len, x, GROUND_Y, z, wallMat, true, true);
      addBox(p, 0.36, 0.14, len + 0.08, x, GROUND_Y + h, z, mat.conc, true, false);
    }
  }

  // Kept exported for compatibility (now with FIXED YXZ awnings!)
  function addAlleyHouse(p, cx, cz, w, d, opts = {}) {
    const {
      stories = 1, doorSide = 'S', awning = false, awningLen = 1.55,
      signIdx = -1, wallMat = mat.sandA, trimMat = mat.conc,
      balcony = false, seed = 0
    } = opts;
    const flH = stories === 2 ? 3.15 : 3.2;
    const H = stories * flH;
    addAO(p, cx, cz, w + 1.8, d + 1.8);
    addBox(p, w, H, d, cx, GROUND_Y, cz, wallMat, true, true);
    addBox(p, w + 0.14, 0.24, d + 0.14, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);

    const yR = GROUND_Y + H;
    addBox(p, w + 0.22, 0.22, d + 0.22, cx, yR, cz, mat.concDark, true, false);
    addBox(p, w + 0.16, 0.72, 0.22, cx, yR + 0.22, cz + d * 0.5 - 0.06, wallMat, true, false);
    addBox(p, w + 0.16, 0.72, 0.22, cx, yR + 0.22, cz - d * 0.5 + 0.06, wallMat, true, false);
    addBox(p, 0.22, 0.72, d + 0.16, cx - w * 0.5 + 0.06, yR + 0.22, cz, wallMat, true, false);
    addBox(p, 0.22, 0.72, d + 0.16, cx + w * 0.5 - 0.06, yR + 0.22, cz, wallMat, true, false);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, yR + 0.22);

    if (stories === 2) {
      addBox(p, w + 0.22, 0.18, d + 0.22, cx, GROUND_Y + flH - 0.08, cz, trimMat, true, false);
      if (balcony) {
        const bW = Math.min(w * 0.58, 4.2), by = GROUND_Y + flH;
        if (doorSide === 'S' || doorSide === 'N') {
          const sgn = doorSide === 'S' ? 1 : -1;
          addBox(p, bW, 0.14, 0.85, cx, by, cz + sgn * (d * 0.5 + 0.42), trimMat, true, false);
          addBox(p, bW, 0.78, 0.08, cx, by + 0.14, cz + sgn * (d * 0.5 + 0.82), mat.metal, false, false);
        } else {
          const sgn = doorSide === 'E' ? 1 : -1;
          addBox(p, 0.85, 0.14, bW, cx + sgn * (w * 0.5 + 0.42), by, cz, trimMat, true, false);
          addBox(p, 0.08, 0.78, bW, cx + sgn * (w * 0.5 + 0.82), by + 0.14, cz, mat.metal, false, false);
        }
      }
    }

    const alongX = (doorSide === 'S' || doorSide === 'N');
    const faceSgn = (doorSide === 'S' || doorSide === 'E') ? 1 : -1;
    if (alongX) {
      const fz = cz + faceSgn * (d * 0.5 + 0.03);
      addBox(p, 1.4, 2.2, 0.08, cx, GROUND_Y + 0.08, fz, mat.woodDoor, false, false);
      if (awning) {
        const aw = createOverheadAwning(Math.min(w * 0.72, 4.4), awningLen, pickAwning(seed), doorSide);
        aw.position.set(cx, GROUND_Y + 2.52, cz + faceSgn * (d * 0.5 + awningLen * 0.48));
        p.add(aw);
      }
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.56, 2.5), 0.78), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(cx, GROUND_Y + 2.82, cz + faceSgn * (d * 0.5 + 0.09));
        if (faceSgn < 0) sm.rotation.y = Math.PI;
        p.add(sm);
      }
    } else {
      const fx = cx + faceSgn * (w * 0.5 + 0.03);
      addBox(p, 0.08, 2.2, 1.4, fx, GROUND_Y + 0.08, cz, mat.woodDoor, false, false);
      if (awning) {
        const aw = createOverheadAwning(Math.min(d * 0.72, 4.4), awningLen, pickAwning(seed), doorSide);
        aw.position.set(cx + faceSgn * (w * 0.5 + awningLen * 0.48), GROUND_Y + 2.52, cz);
        p.add(aw);
      }
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(d * 0.56, 2.5), 0.78), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(cx + faceSgn * (w * 0.5 + 0.09), GROUND_Y + 2.82, cz);
        sm.rotation.y = faceSgn > 0 ? Math.PI / 2 : -Math.PI / 2;
        p.add(sm);
      }
    }
    addRoofClutter(p, cx, cz, yR + 0.22, w, d, seed);
  }

  // Real ENTERABLE Iraqi house with WORKING hinged door on S/N/E/W, OPEN stairwell, and YXZ overhead awnings!
  function addIraqiHouse(parent, cx, cz, w, d, opts = {}) {
    const {
      stories = 1, doorSouth = true, doorSide = null, awning = false, awningLen = 1.9,
      signIdx = -1, wallMat = mat.sandA, seed = 0, canDestroy = true,
      allowLadder = true, balcony = false
    } = opts;
    const dSide = doorSide || (doorSouth ? 'S' : 'N');
    const doorAlongX = (dSide === 'S' || dSide === 'N');
    const doorSgn = (dSide === 'S' || dSide === 'E') ? 1 : -1;

    const flH = 3.25;
    const W = stories === 2 ? Math.max(w, 8.2) : Math.max(w, 6.2);
    const D = stories === 2 ? Math.max(d, 7.2) : Math.max(d, 5.8);
    const bCtx = canDestroy ? beginBuilding(parent, cx, cz, W, D, stories * flH, stories === 2 ? 480 : 320) : null;
    const p = bCtx ? bCtx.bGrp : parent;

    addAO(parent, cx, cz, W + 2.8, D + 2.8);
    addBox(p, W + 0.26, 0.16, D + 0.26, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, W - 0.2, 0.08, D - 0.2, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - W * 0.5 + 0.1, cx + W * 0.5 - 0.1, cz - D * 0.5 + 0.1, cz + D * 0.5 - 0.1, GROUND_Y + 0.16);

    // 4 walls with REAL working hinged door on dSide + breakable windows on the other 3 walls
    const zS = cz + D * 0.5 - 0.18, zN = cz - D * 0.5 + 0.18;
    const xW = cx - W * 0.5 + 0.17, xE = cx + W * 0.5 - 0.17;

    if (dSide === 'S') {
      addBox(p, 2.1, 0.14, 0.78, cx, GROUND_Y, zS + 0.48, mat.conc, true, false);
      addWallOpen(p, cx, zS, W, flH, 0.34, GROUND_Y, true, 1.55, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, cx, GROUND_Y + 0.08, zS, 1.50, 2.22, true, false, -1);
    } else addWallOpen(p, cx, zS, W, flH, 0.34, GROUND_Y, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);

    if (dSide === 'N') {
      addBox(p, 2.1, 0.14, 0.78, cx, GROUND_Y, zN - 0.48, mat.conc, true, false);
      addWallOpen(p, cx, zN, W, flH, 0.34, GROUND_Y, true, 1.55, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, cx, GROUND_Y + 0.08, zN, 1.50, 2.22, true, false, 1);
    } else addWallOpen(p, cx, zN, W, flH, 0.34, GROUND_Y, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);

    if (dSide === 'W') {
      addBox(p, 0.78, 0.14, 2.1, xW - 0.48, GROUND_Y, cz, mat.conc, true, false);
      addWallOpen(p, xW, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.50, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, xW, GROUND_Y + 0.08, cz, 1.46, 2.22, false, false, 1);
    } else addWallOpen(p, xW, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);

    if (dSide === 'E') {
      addBox(p, 0.78, 0.14, 2.1, xE + 0.48, GROUND_Y, cz, mat.conc, true, false);
      addWallOpen(p, xE, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.50, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, xE, GROUND_Y + 0.08, cz, 1.46, 2.22, false, false, -1);
    } else addWallOpen(p, xE, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);

    // Interior furniture kept clear of center doorway & stairs
    const stOnWest = (dSide === 'E');
    const furnX = stOnWest ? cx + W * 0.22 : cx - W * 0.28;
    addBox(p, 1.35, 0.76, 0.8, furnX, GROUND_Y + 0.16, cz - D * 0.24, mat.wood, false, true);
    addBox(p, 1.05, 0.5, 1.65, furnX, GROUND_Y + 0.16, cz + D * 0.22, mat.sandB, false, true);
    addBox(p, 1.2, 0.08, 0.25, cx, GROUND_Y + flH - 0.16, cz, mat.lamp, false, false);

    if (stories === 2) {
      const y2 = GROUND_Y + flH;
      const stW = 1.65;
      const stX = stOnWest ? (cx - W * 0.5 + 0.42 + stW * 0.5) : (cx + W * 0.5 - 0.42 - stW * 0.5);
      const stStartZ = cz + D * 0.5 - 1.55;
      const stLen = D - 3.35;
      addStaircase(p, stX, stStartZ, GROUND_Y + 0.16, y2 + 0.12, stW, stLen, 'z', -1);

      const mainW = W - stW - 0.46;
      const mainCX = stOnWest ? (cx + (stW + 0.46) * 0.5) : (cx - (stW + 0.46) * 0.5);
      addBox(p, mainW, 0.24, D - 0.2, mainCX, y2 - 0.12, cz, mat.concDark, true, true);
      addFlatSurface(mainCX - mainW * 0.5, mainCX + mainW * 0.5, cz - D * 0.5, cz + D * 0.5, y2 + 0.12);

      const landD = 1.85;
      addBox(p, stW + 0.35, 0.24, landD, stX, y2 - 0.12, cz - D * 0.5 + landD * 0.5, mat.concDark, true, true);
      addFlatSurface(stX - stW * 0.5 - 0.18, stX + stW * 0.5 + 0.18, cz - D * 0.5, cz - D * 0.5 + landD, y2 + 0.12);
      addBox(p, 1.3, 0.5, 1.8, mainCX + (stOnWest ? mainW * 0.2 : -mainW * 0.2), y2 + 0.12, cz - D * 0.22, mat.sandB, false, true);

      // FIXED: Exterior belt-course trim ONLY around the 4 outer walls — NEVER covers the stairwell!
      addBox(p, W + 0.34, 0.22, 0.36, cx, y2 - 0.08, cz + D * 0.5 - 0.04, mat.conc, true, false);
      addBox(p, W + 0.34, 0.22, 0.36, cx, y2 - 0.08, cz - D * 0.5 + 0.04, mat.conc, true, false);
      addBox(p, 0.36, 0.22, D + 0.34, cx - W * 0.5 + 0.04, y2 - 0.08, cz, mat.conc, true, false);
      addBox(p, 0.36, 0.22, D + 0.34, cx + W * 0.5 - 0.04, y2 - 0.08, cz, mat.conc, true, false);

      if (balcony) {
        const bW = Math.min((doorAlongX ? W : D) * 0.52, 4.0);
        if (doorAlongX) {
          addBox(p, bW, 0.14, 0.85, cx, y2, cz + doorSgn * (D * 0.5 + 0.42), mat.conc, true, false);
          addBox(p, bW, 0.78, 0.08, cx, y2 + 0.14, cz + doorSgn * (D * 0.5 + 0.82), mat.metal, false, false);
        } else {
          addBox(p, 0.85, 0.14, bW, cx + doorSgn * (W * 0.5 + 0.42), y2, cz, mat.conc, true, false);
          addBox(p, 0.08, 0.78, bW, cx + doorSgn * (W * 0.5 + 0.82), y2 + 0.14, cz, mat.metal, false, false);
        }
      }

      addWallOpen(p, cx, cz + D * 0.5 - 0.17, W, flH, 0.32, y2, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);
      addWallOpen(p, cx, cz - D * 0.5 + 0.17, W, flH, 0.32, y2, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);
      addWallOpen(p, cx - W * 0.5 + 0.16, cz, D - 0.64, flH, 0.32, y2, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);
      addWallOpen(p, cx + W * 0.5 - 0.16, cz, D - 0.64, flH, 0.32, y2, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);

      const yR = y2 + flH;
      addBox(p, W + 0.26, 0.26, D + 0.26, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      const ladEast = (dSide !== 'E');
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.82, 0.26, true, wallMat, 0, 0, true);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.82, 0.26, true, wallMat, 0, 0, true);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.82, 0.26, false, wallMat, 0, (!ladEast && allowLadder) ? 1.45 : 0, true);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.82, 0.26, false, wallMat, 0, (ladEast && allowLadder) ? 1.45 : 0, true);
      if (allowLadder) addLadder(p, ladEast ? (cx + W * 0.5 + 0.14) : (cx - W * 0.5 - 0.14), GROUND_Y, yR + 0.30, cz, false, ladEast ? -1 : 1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    } else {
      const yR = GROUND_Y + flH;
      addBox(p, W + 0.26, 0.26, D + 0.26, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      const ladEast = (dSide !== 'E');
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.76, 0.26, true, wallMat, 0, 0, false);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.76, 0.26, true, wallMat, 0, 0, false);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.76, 0.26, false, wallMat, 0, (!ladEast && allowLadder) ? 1.45 : 0, false);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.76, 0.26, false, wallMat, 0, (ladEast && allowLadder) ? 1.45 : 0, false);
      if (allowLadder) addLadder(p, ladEast ? (cx + W * 0.5 + 0.14) : (cx - W * 0.5 - 0.14), GROUND_Y, yR + 0.30, cz, false, ladEast ? -1 : 1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    }

    // Properly oriented sign & overhead YXZ awning on ALL 4 sides (no sideways flags!)
    if (doorAlongX) {
      const fz = dSide === 'S' ? zS : zN;
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.88), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(cx, GROUND_Y + 2.75, fz + doorSgn * 0.22);
        if (doorSgn < 0) sm.rotation.y = Math.PI;
        parent.add(sm);
      }
      if (awning) {
        const az = fz + doorSgn * (awningLen * 0.56 + 0.12);
        const aw = createOverheadAwning(Math.min(W * 0.62, 4.8), awningLen, pickAwning(seed), dSide);
        aw.position.set(cx, GROUND_Y + 2.52, az);
        parent.add(aw);
        for (const sx of [-Math.min(W * 0.28, 2.2), Math.min(W * 0.28, 2.2)]) {
          addBox(p, 0.09, 2.34, 0.09, cx + sx, GROUND_Y, az + doorSgn * (awningLen * 0.45), mat.wood, false, false);
        }
      }
    } else {
      const fx = dSide === 'E' ? xE : xW;
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.88), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(fx + doorSgn * 0.22, GROUND_Y + 2.75, cz);
        sm.rotation.y = doorSgn > 0 ? Math.PI / 2 : -Math.PI / 2;
        parent.add(sm);
      }
      if (awning) {
        const ax = fx + doorSgn * (awningLen * 0.56 + 0.12);
        const aw = createOverheadAwning(Math.min(D * 0.62, 4.8), awningLen, pickAwning(seed), dSide);
        aw.position.set(ax, GROUND_Y + 2.52, cz);
        parent.add(aw);
        for (const sz of [-Math.min(D * 0.28, 2.2), Math.min(D * 0.28, 2.2)]) {
          addBox(p, 0.09, 2.34, 0.09, ax + doorSgn * (awningLen * 0.45), GROUND_Y, cz + sz, mat.wood, false, false);
        }
      }
    }
    if (bCtx) endBuilding(bCtx);
  }

  function addIraqiCompound(p, cx, cz, cw, cd, stories = 1, gateSouth = true, signIdx = -1, wallMat = mat.sandA, seed = 0, canDestroy = true) {
    const wh = 2.05, t = 0.34, gz = gateSouth ? cd * 0.5 : -cd * 0.5, bz = gateSouth ? -cd * 0.5 : cd * 0.5;
    if (canDestroy) {
      addDestructibleBox(p, cw, wh, t, cx, GROUND_Y, cz + bz, mat.sandB, 140);
      addDestructibleBox(p, t, wh, cd, cx - cw * 0.5, GROUND_Y, cz, mat.sandB, 140);
      addDestructibleBox(p, t, wh, cd, cx + cw * 0.5, GROUND_Y, cz, mat.sandB, 140);
      const gateW = 3.4, seg = Math.max(0.5, (cw - gateW) * 0.5);
      addDestructibleBox(p, seg, wh, t, cx - gateW * 0.5 - seg * 0.5, GROUND_Y, cz + gz, mat.sandB, 120);
      addDestructibleBox(p, seg, wh, t, cx + gateW * 0.5 + seg * 0.5, GROUND_Y, cz + gz, mat.sandB, 120);
    } else {
      addCourtyardWall(p, cx, cz + bz, cw, true, wh, mat.sandB);
      addCourtyardWall(p, cx - cw * 0.5, cz, cd, false, wh, mat.sandB);
      addCourtyardWall(p, cx + cw * 0.5, cz, cd, false, wh, mat.sandB);
      const gateW = 3.4, seg = Math.max(0.5, (cw - gateW) * 0.5);
      addCourtyardWall(p, cx - gateW * 0.5 - seg * 0.5, cz + gz, seg, true, wh, mat.sandB);
      addCourtyardWall(p, cx + gateW * 0.5 + seg * 0.5, cz + gz, seg, true, wh, mat.sandB);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(p, 0.56, wh + 0.25, 0.56, cx + sx * cw * 0.5, GROUND_Y, cz + sz * cd * 0.5, mat.conc, true, false);
    addIraqiHouse(p, cx - 0.5, cz + (gateSouth ? -cd * 0.14 : cd * 0.14), Math.max(6.8, cw * 0.54), Math.max(5.8, cd * 0.45), {
      stories, doorSouth: gateSouth, awning: signIdx >= 0, awningLen: 1.65, signIdx, wallMat, seed, canDestroy
    });
    addBox(p, 1.1, 0.85, 1.0, cx + cw * 0.30, GROUND_Y, cz + (gateSouth ? cd * 0.26 : -cd * 0.26), mat.crate, false, true);
  }

  function addMidRiseTower(parent, cx, cz, w = 13, d = 11, stories = 4, opts = {}) {
    const {
      wallMat = mat.sandA, trimMat = mat.conc, awning = true, signIdx = 0,
      doorSouth = true, helipad = false, litWindows = true, seed = 0, canDestroy = true
    } = opts;
    const flH = 3.05, H = stories * flH;
    const bCtx = canDestroy ? beginBuilding(parent, cx, cz, w, d, H + 1.0, 260 * stories) : null;
    const p = bCtx ? bCtx.bGrp : parent;
    addAO(parent, cx, cz, w + 4.0, d + 4.0);
    addBox(p, w + 0.36, 0.2, d + 0.36, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, w - 0.2, 0.08, d - 0.2, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - w * 0.5 + 0.1, cx + w * 0.5 - 0.1, cz - d * 0.5 + 0.1, cz + d * 0.5 - 0.1, GROUND_Y + 0.16);

    const doorZ = doorSouth ? cz + d * 0.5 - 0.2 : cz - d * 0.5 + 0.2;
    const backZ = doorSouth ? cz - d * 0.5 + 0.2 : cz + d * 0.5 - 0.2;

    addWallOpen(p, cx, doorZ, w, flH, 0.38, GROUND_Y, true, 1.85, 0, 2.35, wallMat, trimMat, false);
    addHingedDoor(p, cx, GROUND_Y + 0.08, doorZ, 1.8, 2.28, true, true, doorSouth ? -1 : 1);
    addWallOpen(p, cx, backZ, w, flH, 0.38, GROUND_Y, true, 2.0, 1.05, 2.2, wallMat, trimMat, true);
    addWallOpen(p, cx - w * 0.5 + 0.19, cz, d - 0.76, flH, 0.38, GROUND_Y, false, 1.8, 1.05, 2.2, wallMat, trimMat, true);
    addWallOpen(p, cx + w * 0.5 - 0.19, cz, d - 0.76, flH, 0.38, GROUND_Y, false, 1.8, 1.05, 2.2, wallMat, trimMat, true);
    addBox(p, 1.6, 0.1, 0.3, cx, GROUND_Y + flH - 0.16, cz, mat.lamp, false, false);

    const upperY = GROUND_Y + flH, upperH = (stories - 1) * flH;
    addBox(p, w, upperH, d, cx, upperY, cz, wallMat, true, true);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addBox(p, 0.58, H + 0.4, 0.58, cx + sx * (w * 0.5 - 0.1), GROUND_Y, cz + sz * (d * 0.5 - 0.1), trimMat, true, false);
    }

    for (let fl = 1; fl < stories; fl++) {
      const fy = GROUND_Y + fl * flH;
      addBox(p, w + 0.32, 0.22, d + 0.32, cx, fy - 0.08, cz, trimMat, true, false);
      const isLit = litWindows && ((fl + seed) % 3 === 0);
      const winM = isLit ? mat.winLit : mat.cabGlass;
      for (const sgn of [-1, 1]) {
        for (const wx of [-w * 0.28, 0, w * 0.28]) {
          addBox(p, 1.6, 1.15, 0.08, cx + wx, fy + 1.05, cz + sgn * (d * 0.5 + 0.02), (isLit && wx === 0) ? winM : mat.cabGlass, false, false);
        }
        for (const wz of [-d * 0.25, d * 0.25]) {
          addBox(p, 0.08, 1.15, 1.5, cx + sgn * (w * 0.5 + 0.02), fy + 1.05, cz + wz, (isLit && wz > 0) ? winM : mat.cabGlass, false, false);
        }
      }
      if (fl === 1 || fl === 3 || fl === stories - 1) {
        const bSide = (fl + seed) % 2 === 0 ? -1 : 1;
        const bx = cx + bSide * (w * 0.26), bz = cz + (doorSouth ? d * 0.5 + 0.62 : -d * 0.5 - 0.62);
        addBox(p, 3.6, 0.16, 1.2, bx, fy, bz, trimMat, true, false);
        addBox(p, 3.6, 0.88, 0.1, bx, fy + 0.16, bz + (doorSouth ? 0.55 : -0.55), mat.metal, false, false);
      }
    }

    const yR = GROUND_Y + H;
    addBox(p, w + 0.36, 0.28, d + 0.36, cx, yR, cz, mat.concDark, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, yR + 0.28);

    addParapetWithGap(p, cx, cz + d * 0.5 - 0.08, w + 0.3, yR + 0.28, 0.82, 0.26, true, trimMat, 0, 0, true);
    addParapetWithGap(p, cx, cz - d * 0.5 + 0.08, w + 0.3, yR + 0.28, 0.82, 0.26, true, trimMat, 0, 0, true);
    addParapetWithGap(p, cx - w * 0.5 + 0.08, cz, d + 0.3, yR + 0.28, 0.82, 0.26, false, trimMat, 0, 0, true);
    addParapetWithGap(p, cx + w * 0.5 - 0.08, cz, d + 0.3, yR + 0.28, 0.82, 0.26, false, trimMat, 0, 1.5, true);
    addLadder(p, cx + w * 0.5 + 0.14, GROUND_Y, yR + 0.32, cz, false, -1);

    if (helipad) {
      const padSz = Math.min(w, d) - 1.8;
      const ring = new THREE.Mesh(new THREE.RingGeometry(padSz * 0.36, padSz * 0.43, 16), mat.helipadYellow);
      ring.rotation.x = -Math.PI / 2; ring.position.set(cx, yR + 0.31, cz); p.add(ring);
      const hOff = padSz * 0.13, hLen = padSz * 0.30, hTh = padSz * 0.065;
      addBox(p, hTh, 0.04, hLen, cx - hOff, yR + 0.28, cz, mat.helipadYellow, false, false);
      addBox(p, hTh, 0.04, hLen, cx + hOff, yR + 0.28, cz, mat.helipadYellow, false, false);
      addBox(p, hOff * 2, 0.04, hTh, cx, yR + 0.28, cz, mat.helipadYellow, false, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        addBeacon(p, cx + sx * (w * 0.46), yR + 1.12, cz + sz * (d * 0.46), mat.beaconAmber, 0.28);
      }
    } else {
      addRoofClutter(p, cx, cz, yR + 0.28, w, d, seed);
      addBox(p, 2.8, 2.1, 2.6, cx - w * 0.26, yR + 0.28, cz - d * 0.22, wallMat, true, true);
    }

    if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.98), mat.signs[signIdx % mat.signs.length]);
      sm.position.set(cx, GROUND_Y + 2.65, doorZ + (doorSouth ? 0.24 : -0.24));
      if (!doorSouth) sm.rotation.y = Math.PI;
      parent.add(sm);
    }
    if (awning) {
      const az = doorZ + (doorSouth ? 1.25 : -1.25);
      const aw = createOverheadAwning(w * 0.58, 1.9, pickAwning(seed), doorSouth ? 'S' : 'N');
      aw.position.set(cx, GROUND_Y + 2.52, az);
      parent.add(aw);
      for (const sx of [-w * 0.26, w * 0.26]) addBox(p, 0.1, 2.34, 0.1, cx + sx, GROUND_Y, az + (doorSouth ? 0.85 : -0.85), mat.wood, false, false);
    }
    if (bCtx) endBuilding(bCtx);
  }

  function addMarketRow(parent, cx, cz, alongX = true, seed = 0) {
    const W = alongX ? 24.0 : 8.4, D = alongX ? 8.4 : 24.0;
    const bCtx = beginBuilding(parent, cx, cz, W, D, 3.8, 520);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, W + 3.4, D + 3.4);
    addBox(p, W + 0.3, 0.18, D + 0.3, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, W, 0.08, D, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - W * 0.5 + 0.1, cx + W * 0.5 - 0.1, cz - D * 0.5 + 0.1, cz + D * 0.5 - 0.1, GROUND_Y + 0.16);

    const flH = 3.25;
    const colors = [mat.sandA, mat.sandC, mat.sandCream];
    const awnings = [mat.awning, mat.awningBlue, mat.awningGreen];

    if (alongX) {
      const shopW = 7.5;
      for (let i = 0; i < 3; i++) {
        const sx = cx + (i - 1) * 7.8, sz = cz;
        const wMat = colors[(i + seed) % colors.length];
        addWallOpen(p, sx, sz + D * 0.5 - 0.18, shopW, flH, 0.32, GROUND_Y, true, 2.2, 0, 2.25, wMat, mat.conc, false);
        addHingedDoor(p, sx, GROUND_Y + 0.08, sz + D * 0.5 - 0.18, 1.45, 2.2, true, false, i % 2 === 0 ? 1 : -1);
        addWallOpen(p, sx, sz - D * 0.5 + 0.18, shopW, flH, 0.32, GROUND_Y, true, 1.6, 1.1, 2.15, wMat, mat.wood, true);
        if (i === 0) addBox(p, 0.32, flH, D - 0.4, sx - shopW * 0.5 + 0.16, GROUND_Y, sz, wMat);
        if (i === 2) addBox(p, 0.32, flH, D - 0.4, sx + shopW * 0.5 - 0.16, GROUND_Y, sz, wMat);
        if (i < 2) addBox(p, 0.22, flH, D - 0.5, sx + 3.9, GROUND_Y, sz, mat.conc);

        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.85), mat.signs[(i + seed) % mat.signs.length]);
        sign.position.set(sx, GROUND_Y + 2.7, sz + D * 0.5 + 0.08); parent.add(sign);
        const aw = createOverheadAwning(shopW * 0.86, 2.0, awnings[(i + seed) % awnings.length], 'S');
        aw.position.set(sx, GROUND_Y + 2.48, sz + D * 0.5 + 1.05); parent.add(aw);
        for (const px of [-shopW * 0.38, shopW * 0.38]) addBox(p, 0.09, 2.3, 0.09, sx + px, GROUND_Y, sz + D * 0.5 + 1.85, mat.wood, false, false);
      }
      const yR = GROUND_Y + flH;
      addBox(p, W + 0.2, 0.26, D + 0.2, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 1.45, false);
      addLadder(p, cx + W * 0.5 + 0.14, GROUND_Y, yR + 0.3, cz, false, -1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    } else {
      const shopD = 7.5;
      for (let i = 0; i < 3; i++) {
        const sx = cx, sz = cz + (i - 1) * 7.8;
        const wMat = colors[(i + seed) % colors.length];
        addWallOpen(p, sx + W * 0.5 - 0.18, sz, shopD, flH, 0.32, GROUND_Y, false, 2.2, 0, 2.25, wMat, mat.conc, false);
        addHingedDoor(p, sx + W * 0.5 - 0.18, GROUND_Y + 0.08, sz, 1.45, 2.2, false, false, i % 2 === 0 ? 1 : -1);
        addWallOpen(p, sx - W * 0.5 + 0.18, sz, shopD, flH, 0.32, GROUND_Y, false, 1.6, 1.1, 2.15, wMat, mat.wood, true);
        if (i === 0) addBox(p, W - 0.4, flH, 0.32, sx, GROUND_Y, sz - shopD * 0.5 + 0.16, wMat);
        if (i === 2) addBox(p, W - 0.4, flH, 0.32, sx, GROUND_Y, sz + shopD * 0.5 - 0.16, wMat);
        if (i < 2) addBox(p, W - 0.5, flH, 0.22, sx, GROUND_Y, sz + 3.9, mat.conc);

        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.85), mat.signs[(i + seed) % mat.signs.length]);
        sign.position.set(sx + W * 0.5 + 0.08, GROUND_Y + 2.7, sz); sign.rotation.y = Math.PI / 2; parent.add(sign);
        // FIXED: YXZ order stops E/W awnings from turning into sideways flags blocking the doors!
        const aw = createOverheadAwning(shopD * 0.86, 2.0, awnings[(i + seed) % awnings.length], 'E');
        aw.position.set(sx + W * 0.5 + 1.05, GROUND_Y + 2.48, sz); parent.add(aw);
        for (const pz of [-shopD * 0.38, shopD * 0.38]) addBox(p, 0.09, 2.3, 0.09, sx + W * 0.5 + 1.85, GROUND_Y, sz + pz, mat.wood, false, false);
      }
      const yR = GROUND_Y + flH;
      addBox(p, W + 0.2, 0.26, D + 0.2, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 1.45, false);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 0, false);
      addLadder(p, cx, GROUND_Y, yR + 0.3, cz - D * 0.5 - 0.14, true, 1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    }
    endBuilding(bCtx);
  }

  function addClinicBuilding(parent, cx, cz, w = 14.5, d = 11.5, seed = 0) {
    const flH = 3.25, H = flH * 2;
    const bCtx = beginBuilding(parent, cx, cz, w, d, H + 1.0, 780);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 4, d + 4);
    addBox(p, w + 0.4, 0.2, d + 0.4, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, w - 0.2, 0.08, d - 0.2, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - w * 0.5 + 0.1, cx + w * 0.5 - 0.1, cz - d * 0.5 + 0.1, cz + d * 0.5 - 0.1, GROUND_Y + 0.16);

    const doorZ = cz + d * 0.5 - 0.2;
    addWallOpen(p, cx, doorZ, w, flH, 0.36, GROUND_Y, true, 2.2, 0, 2.35, mat.clinicWhite, mat.trimTeal, false);
    addHingedDoor(p, cx - 0.55, GROUND_Y + 0.08, doorZ, 1.1, 2.28, true, true, -1);
    addHingedDoor(p, cx + 0.55, GROUND_Y + 0.08, doorZ, 1.1, 2.28, true, true, 1);
    addWallOpen(p, cx, cz - d * 0.5 + 0.2, w, flH, 0.36, GROUND_Y, true, 2.4, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx - w * 0.5 + 0.18, cz, d - 0.72, flH, 0.36, GROUND_Y, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx + w * 0.5 - 0.18, cz, d - 0.72, flH, 0.36, GROUND_Y, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);

    addBox(p, 0.5, 1.5, 0.06, cx, GROUND_Y + 2.75, doorZ + 0.22, mat.medRed, false, false);
    addBox(p, 1.5, 0.5, 0.06, cx, GROUND_Y + 2.75, doorZ + 0.22, mat.medRed, false, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.95), mat.clinicSign);
    sign.position.set(cx, GROUND_Y + 3.8, doorZ + 0.22); parent.add(sign);

    const y2 = GROUND_Y + flH;
    addBox(p, w + 0.3, 0.24, d + 0.3, cx, y2 - 0.1, cz, mat.trimTeal, true, false);
    addBox(p, w, 0.24, d - 0.2, cx, y2 - 0.12, cz, mat.concDark, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, y2 + 0.12);

    addWallOpen(p, cx, cz + d * 0.5 - 0.18, w, flH, 0.34, y2, true, 2.4, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx, cz - d * 0.5 + 0.18, w, flH, 0.34, y2, true, 2.4, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx - w * 0.5 + 0.18, cz, d - 0.72, flH, 0.34, y2, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx + w * 0.5 - 0.18, cz, d - 0.72, flH, 0.34, y2, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);

    const yR = y2 + flH;
    addBox(p, w + 0.32, 0.26, d + 0.32, cx, yR, cz, mat.concDark, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, yR + 0.26);
    addParapetWithGap(p, cx, cz + d * 0.5 - 0.08, w + 0.2, yR + 0.26, 0.8, 0.26, true, mat.clinicWhite, 0, 0, false);
    addParapetWithGap(p, cx, cz - d * 0.5 + 0.08, w + 0.2, yR + 0.26, 0.8, 0.26, true, mat.clinicWhite, 0, 0, false);
    addParapetWithGap(p, cx - w * 0.5 + 0.08, cz, d + 0.2, yR + 0.26, 0.8, 0.26, false, mat.clinicWhite, 0, 0, false);
    addParapetWithGap(p, cx + w * 0.5 - 0.08, cz, d + 0.2, yR + 0.26, 0.8, 0.26, false, mat.clinicWhite, 0, 1.5, false);
    addLadder(p, cx + w * 0.5 + 0.14, GROUND_Y, yR + 0.3, cz, false, -1);
    addRoofClutter(p, cx, cz, yR + 0.26, w, d, seed);
    endBuilding(bCtx);
  }

  function addTelecomTower(parent, cx, cz) {
    const bCtx = beginBuilding(parent, cx, cz, 6.4, 6.4, 34, 900);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, 8.2, 8.2);
    addBox(p, 5.2, 0.4, 5.2, cx, GROUND_Y - 0.1, cz, mat.concDark, true, true);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.18, 28, 5), mat.rust);
      leg.position.set(cx + sx * 1.45, GROUND_Y + 14.2, cz + sz * 1.45);
      leg.rotation.z = sx * 0.068; leg.rotation.x = -sz * 0.068;
      p.add(leg);
    }
    for (const ty of [6, 12, 18, 24]) {
      const span = Math.max(1.2, 4.0 - ty * 0.11);
      addBox(p, span, 0.18, 0.18, cx, GROUND_Y + ty, cz + span * 0.5, mat.steel, false, false);
      addBox(p, span, 0.18, 0.18, cx, GROUND_Y + ty, cz - span * 0.5, mat.steel, false, false);
      addBox(p, 0.18, 0.18, span, cx + span * 0.5, GROUND_Y + ty, cz, mat.steel, false, false);
      addBox(p, 0.18, 0.18, span, cx - span * 0.5, GROUND_Y + ty, cz, mat.steel, false, false);
    }
    addBox(p, 2.2, 0.35, 2.2, cx, GROUND_Y + 27.6, cz, mat.metal, false, false);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 7.2, 5), mat.steel);
    mast.position.set(cx, GROUND_Y + 31.4, cz); p.add(mast);
    addLadder(p, cx, GROUND_Y, GROUND_Y + 27.6, cz - 1.5, true, 1);
    addBeacon(p, cx, GROUND_Y + 35.1, cz, mat.beaconRed, 0.65);
    addBeacon(p, cx + 1.0, GROUND_Y + 18.2, cz, mat.beaconRed, 0.36);
    endBuilding(bCtx);
  }

  function addWaterTower(parent, cx, cz) {
    const bCtx = beginBuilding(parent, cx, cz, 6.0, 6.0, 17, 620);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, 7.2, 7.2);
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.8, 1.8]) {
      addBox(p, 0.36, 11.2, 0.36, cx + sx, GROUND_Y, cz + sz, mat.steel, true, true);
    }
    for (const ly of [3.8, 7.6]) {
      addBox(p, 3.8, 0.18, 0.18, cx, GROUND_Y + ly, cz + 1.8, mat.metal, false, false);
      addBox(p, 3.8, 0.18, 0.18, cx, GROUND_Y + ly, cz - 1.8, mat.metal, false, false);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 4.4, 8), mat.sandBlue);
    tank.position.set(cx, GROUND_Y + 13.4, cz); p.add(tank);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.05, 1.9, 8), mat.rust);
    cap.position.set(cx, GROUND_Y + 16.5, cz); p.add(cap);
    addLadder(p, cx + 1.8, GROUND_Y, GROUND_Y + 11.4, cz - 0.22, false, 1);
    endBuilding(bCtx);
  }

  function addBombedShell(parent, cx, cz, w = 10, d = 8.4, seed = 0) {
    const bCtx = beginBuilding(parent, cx, cz, w, d, 7.2, 260);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 4, d + 4);
    addBox(p, w + 0.2, 0.18, d + 0.2, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + 0.14);
    const hL = 6.4, hR = 3.2;
    addBox(p, w * 0.62, hL, 0.36, cx - w * 0.19, GROUND_Y, cz - d * 0.5 + 0.18, mat.sandDmg);
    addBox(p, 0.36, hL, d, cx - w * 0.5 + 0.18, GROUND_Y, cz, mat.sandDmg);
    addBox(p, 0.36, hR, d * 0.6, cx + w * 0.5 - 0.18, GROUND_Y, cz + d * 0.2, mat.sandDmg);
    addBox(p, w * 0.42, 2.2, 0.36, cx + w * 0.29, GROUND_Y, cz + d * 0.5 - 0.18, mat.concDark);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.26, d * 0.72), mat.concDark);
    slab.position.set(cx - w * 0.18, GROUND_Y + 3.2, cz - d * 0.12);
    slab.rotation.z = (seed % 2 === 0 ? -0.14 : 0.12);
    p.add(slab);
    addBox(p, 3.2, 0.75, 2.6, cx + w * 0.2, GROUND_Y, cz - d * 0.18, mat.concDark, true, true);
    addBox(p, 2.4, 0.42, 2.2, cx + w * 0.12, GROUND_Y + 0.65, cz - d * 0.2, mat.sandDmg, false, false);
    endBuilding(bCtx);
  }

  function addCityGateArch(parent, cx, cz, spanW = 13.5, alongX = true) {
    const h = 6.2, pW = 1.6;
    if (alongX) {
      addBox(parent, pW, h, 1.8, cx - spanW * 0.5, GROUND_Y, cz, mat.concDark, true, true);
      addBox(parent, pW, h, 1.8, cx + spanW * 0.5, GROUND_Y, cz, mat.concDark, true, true);
      addBox(parent, spanW + pW, 1.25, 1.4, cx, GROUND_Y + h - 0.2, cz, mat.conc, true, false);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), mat.gateSign);
      sg.position.set(cx, GROUND_Y + h + 0.42, cz + 0.74); parent.add(sg);
      const sg2 = sg.clone(); sg2.position.z = cz - 0.74; sg2.rotation.y = Math.PI; parent.add(sg2);
    } else {
      addBox(parent, 1.8, h, pW, cx, GROUND_Y, cz - spanW * 0.5, mat.concDark, true, true);
      addBox(parent, 1.8, h, pW, cx, GROUND_Y, cz + spanW * 0.5, mat.concDark, true, true);
      addBox(parent, 1.4, 1.25, spanW + pW, cx, GROUND_Y + h - 0.2, cz, mat.conc, true, false);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), mat.gateSign);
      sg.position.set(cx + 0.74, GROUND_Y + h + 0.42, cz); sg.rotation.y = Math.PI / 2; parent.add(sg);
      const sg2 = sg.clone(); sg2.position.x = cx - 0.74; sg2.rotation.y = -Math.PI / 2; parent.add(sg2);
    }
  }

  function addPlazaFountain(parent, cx, cz) {
    addBox(parent, 18, 0.16, 18, cx, GROUND_Y - 0.04, cz, mat.conc, true, false);
    addFlatSurface(cx - 9, cx + 9, cz - 9, cz + 9, GROUND_Y + 0.12);
    addBox(parent, 6.2, 0.72, 0.52, cx, GROUND_Y + 0.12, cz + 2.85, mat.sandA, true, true);
    addBox(parent, 6.2, 0.72, 0.52, cx, GROUND_Y + 0.12, cz - 2.85, mat.sandA, true, true);
    addBox(parent, 0.52, 0.72, 5.2, cx + 2.85, GROUND_Y + 0.12, cz, mat.sandA, true, true);
    addBox(parent, 0.52, 0.72, 5.2, cx - 2.85, GROUND_Y + 0.12, cz, mat.sandA, true, true);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 5.3), mat.dome);
    pool.rotation.x = -Math.PI / 2; pool.position.set(cx, GROUND_Y + 0.52, cz); parent.add(pool);
    addBox(parent, 1.35, 2.5, 1.35, cx, GROUND_Y + 0.12, cz, mat.sandB, true, true);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.55, 0.7, 7), mat.conc);
    urn.position.set(cx, GROUND_Y + 2.95, cz); parent.add(urn);
  }

  function addMosque(parent, cx, cz, goldDome = false) {
    const w = 12, d = 10, h = 5.0;
    const bCtx = beginBuilding(parent, cx, cz, w + 4, d + 2, 12, 720);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 6, d + 6);
    addBox(p, w + 0.4, 0.2, d + 0.4, cx, GROUND_Y - 0.08, cz, mat.conc, true, false);
    addBox(p, w - 1.6, 0.06, d - 1.8, cx, GROUND_Y + 0.12, cz, mat.rug, false, false);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + 0.16);
    addWallOpen(p, cx, cz + d * 0.5 - 0.2, w, h, 0.42, GROUND_Y, true, 2.4, 0, 2.9, mat.sandA, mat.conc, false);
    addHingedDoor(p, cx - 0.6, GROUND_Y + 0.12, cz + d * 0.5 - 0.2, 1.18, 2.85, true, false, -1);
    addHingedDoor(p, cx + 0.6, GROUND_Y + 0.12, cz + d * 0.5 - 0.2, 1.18, 2.85, true, false, 1);
    addWallOpen(p, cx, cz - d * 0.5 + 0.2, w, h, 0.42, GROUND_Y, true, 2.2, 1.4, 3.3, mat.sandA, mat.conc, true);
    addWallOpen(p, cx - w * 0.5 + 0.2, cz, d - 0.8, h, 0.42, GROUND_Y, false, 2.0, 1.4, 3.3, mat.sandA, mat.conc, true);
    addWallOpen(p, cx + w * 0.5 - 0.2, cz, d - 0.8, h, 0.42, GROUND_Y, false, 2.0, 1.4, 3.3, mat.sandA, mat.conc, true);
    for (const px of [-2.8, 2.8]) for (const pz of [-2.0, 2.0]) addBox(p, 0.48, h, 0.48, cx + px, GROUND_Y, cz + pz, mat.conc);
    addBox(p, w + 0.3, 0.34, d + 0.3, cx, GROUND_Y + h, cz, mat.concDark, true, true);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), goldDome ? mat.domeGold : mat.dome);
    dome.position.set(cx, GROUND_Y + h + 0.3, cz); p.add(dome);
    const mx = cx + w * 0.5 + 1.8, mz = cz - d * 0.32;
    addBox(p, 2.6, 18.5, 2.6, mx, GROUND_Y, mz, mat.sandA);
    addBox(p, 3.5, 0.55, 3.5, mx, GROUND_Y + 14.5, mz, mat.conc, true, false);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.0, 8), goldDome ? mat.domeGold : mat.dome);
    spire.position.set(mx, GROUND_Y + 20.0, mz); p.add(spire);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), mat.mosqueSign);
    sign.position.set(cx, GROUND_Y + 3.85, cz + d * 0.5 + 0.08); parent.add(sign);
    endBuilding(bCtx);
  }

  function addWarehouse(parent, cx, cz, w = 15, d = 18, h = 6.0, canDestroy = true, startOpen = false) {
    const bCtx = beginBuilding(parent, cx, cz, w, d, h, 640), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 5, d + 5);
    addBox(p, w + 0.6, 0.2, d + 0.6, cx, GROUND_Y - 0.08, cz, mat.concDark, true, false);
    addBox(p, w + 0.8, 0.36, d + 0.8, cx, GROUND_Y + h, cz, mat.metal, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + h + 0.36);
    addWallOpen(p, cx - w * 0.5 + 0.2, cz, d, h, 0.36, GROUND_Y, false, 3.6, 3.2, 4.6, mat.steel, mat.metal, true);
    addWallOpen(p, cx + w * 0.5 - 0.2, cz, d, h, 0.36, GROUND_Y, false, 3.6, 3.2, 4.6, mat.steel, mat.metal, true);
    const doorW = Math.min(w - 2.4, 8.6);
    addWallOpen(p, cx, cz + d * 0.5 - 0.2, w, h, 0.38, GROUND_Y, true, doorW, 0, 4.8, mat.steel, mat.metal, false);
    addWallOpen(p, cx, cz - d * 0.5 + 0.2, w, h, 0.38, GROUND_Y, true, doorW, 0, 4.8, mat.steel, mat.metal, false);
    addSlidingDoor(p, cx, GROUND_Y, cz + d * 0.5 + 0.14, doorW, 4.75, true, false, startOpen);
    addSlidingDoor(p, cx, GROUND_Y, cz - d * 0.5 - 0.14, doorW, 4.75, true, false, startOpen);
    for (const tz of [-d * 0.28, 0, d * 0.28]) { addBox(p, w - 0.6, 0.32, 0.28, cx, GROUND_Y + h - 0.38, cz + tz, mat.metal, true, false); addBox(p, 1.4, 0.1, 0.26, cx, GROUND_Y + h - 0.48, cz + tz, mat.lamp, false, false); }
    addBox(p, 1.2, 2.4, 5.2, cx - w * 0.42, GROUND_Y + 0.12, cz, mat.rust, true, true);
    endBuilding(bCtx, canDestroy);
  }

  function addVehicleGarage(parent, cx, cz, w = 24, d = 22, h = 6.6) {
    const bCtx = beginBuilding(parent, cx, cz, w, d, h, 1400), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 6, d + 6);
    addBox(p, w + 1.0, 0.18, d + 1.0, cx, GROUND_Y - 0.06, cz, mat.concDark, true, false);
    addBox(p, w + 0.8, 0.38, d + 0.8, cx, GROUND_Y + h, cz, mat.metal, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + h + 0.38);
    addWallOpen(p, cx, cz - d * 0.5 + 0.22, w, h, 0.42, GROUND_Y, true, 6.0, 3.4, 5.0, mat.steel, mat.metal, true);
    addWallOpen(p, cx, cz + d * 0.5 - 0.22, w, h, 0.42, GROUND_Y, true, 6.0, 3.4, 5.0, mat.steel, mat.metal, true);
    const bayW = 14.0;
    addWallOpen(p, cx - w * 0.5 + 0.22, cz, d, h, 0.42, GROUND_Y, false, bayW, 0, 5.2, mat.concDark, mat.metal, false);
    addWallOpen(p, cx + w * 0.5 - 0.22, cz, d, h, 0.42, GROUND_Y, false, bayW, 0, 5.2, mat.concDark, mat.metal, false);
    for (const lx of [-w * 0.25, 0, w * 0.25]) addBox(p, 0.32, 0.12, 3.2, cx + lx, GROUND_Y + h - 0.22, cz, mat.lamp, false, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.25), mat.garageSign);
    sign.position.set(cx - w * 0.5 - 0.1, GROUND_Y + 5.75, cz); sign.rotation.y = -Math.PI / 2; parent.add(sign);
    const signE = sign.clone();
    signE.position.set(cx + w * 0.5 + 0.1, GROUND_Y + 5.75, cz); signE.rotation.y = Math.PI / 2; parent.add(signE);
    endBuilding(bCtx, false);
  }

  function addHangar(parent, cx, cz, w = 20, l = 20, h = 7.6, canDestroy = false, startOpen = true) {
    const bCtx = beginBuilding(parent, cx, cz, w, l, h, 760), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 5, l + 5);
    addBox(p, w + 0.6, 0.2, l + 0.6, cx, GROUND_Y - 0.08, cz, mat.concDark, true, false);
    const archM = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, l, 12, 1, true, 0, Math.PI), mat.steelDouble);
    archM.rotation.z = Math.PI / 2; archM.rotation.y = Math.PI / 2;
    archM.scale.set(1, h / (w * 0.5), 1); archM.position.set(cx, GROUND_Y + 0.1, cz); archM.userData.dynamic = true; p.add(archM);
    addBox(p, 0.42, h * 0.72, l, cx - w * 0.5, GROUND_Y, cz, mat.steel);
    addBox(p, 0.42, h * 0.72, l, cx + w * 0.5, GROUND_Y, cz, mat.steel);
    addBox(p, w, h * 0.74, 0.36, cx, GROUND_Y, cz - l * 0.5 + 0.18, mat.concDark);
    const doorW = w - 3.2;
    addWallOpen(p, cx, cz + l * 0.5 - 0.18, w, h * 0.78, 0.36, GROUND_Y, true, doorW, 0, 5.8, mat.concDark, mat.metal, false);
    addSlidingDoor(p, cx, GROUND_Y, cz + l * 0.5 + 0.12, doorW, 5.75, true, true, startOpen);
    for (const lz of [-l * 0.28, l * 0.22]) addBox(p, 2.2, 0.12, 0.32, cx, GROUND_Y + h * 0.85, cz + lz, mat.lamp, false, false);
    addBox(p, 1.1, 0.9, 4.2, cx - w * 0.40, GROUND_Y + 0.12, cz - 1.5, mat.wood, false, true);
    endBuilding(bCtx, canDestroy);
  }

  function addBarracks(parent, cx, cz, w = 6.4, l = 10.2, h = 3.7, canDestroy = false) {
    const bCtx = beginBuilding(parent, cx, cz, w, l, h, 380), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 4, l + 4);
    addBox(p, w, 0.2, l, cx, GROUND_Y - 0.08, cz, mat.concDark, true, false);
    const archM = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, l, 10, 1, true, 0, Math.PI), mat.steelDouble);
    archM.rotation.z = Math.PI / 2; archM.rotation.y = Math.PI / 2;
    archM.scale.set(1, h / (w * 0.5), 1); archM.position.set(cx, GROUND_Y + 0.1, cz); archM.userData.dynamic = true; p.add(archM);
    addBox(p, 0.35, h * 0.75, l, cx - w * 0.5, GROUND_Y, cz, mat.steel);
    addBox(p, 0.35, h * 0.75, l, cx + w * 0.5, GROUND_Y, cz, mat.steel);
    addWallOpen(p, cx, cz + l * 0.5 - 0.18, w, h * 0.78, 0.32, GROUND_Y, true, 1.65, 0, 2.28, mat.concDark, mat.metal, false);
    addHingedDoor(p, cx, GROUND_Y + 0.08, cz + l * 0.5 - 0.18, 1.6, 2.22, true, true, -1);
    addBox(p, w, h * 0.78, 0.32, cx, GROUND_Y, cz - l * 0.5 + 0.18, mat.concDark);
    for (const bz of [-2.4, 0.6, 2.8]) { addBox(p, 1.9, 0.45, 0.9, cx - w * 0.3, GROUND_Y + 0.1, cz + bz, mat.crate, false, true); addBox(p, 1.9, 0.45, 0.9, cx + w * 0.3, GROUND_Y + 0.1, cz + bz, mat.crate, false, true); }
    addBox(p, 0.25, 0.1, 3.2, cx, GROUND_Y + h * 0.78, cz, mat.lamp, false, false);
    endBuilding(bCtx, canDestroy);
  }

  function addCommandBunker(parent, bx, bz) {
    const bCtx = beginBuilding(parent, bx, bz, 7.6, 5.8, 3.4, 650), p = bCtx.bGrp;
    addAO(parent, bx, bz, 11.4, 9.4);
    addBox(p, 7.0, 0.24, 5.2, bx, GROUND_Y - 0.1, bz, mat.concDark, true, false);
    addBox(p, 7.5, 0.36, 5.7, bx, GROUND_Y + 2.8, bz, mat.concDark, true, true);
    addFlatSurface(bx - 3.7, bx + 3.7, bz - 2.8, bz + 2.8, GROUND_Y + 3.16);
    addBox(p, 7.0, 2.85, 0.45, bx, GROUND_Y, bz - 2.38, mat.conc);
    addBox(p, 0.45, 2.85, 5.2, bx - 3.28, GROUND_Y, bz, mat.conc);
    addWallOpen(p, bx + 3.28, bz, 5.2, 2.85, 0.45, GROUND_Y, false, 1.8, 1.15, 2.05, mat.conc, mat.concDark, true);
    addWallOpen(p, bx, bz + 2.38, 7.0, 2.85, 0.45, GROUND_Y, true, 1.85, 0, 2.25, mat.conc, mat.metal, false);
    addHingedDoor(p, bx, GROUND_Y + 0.1, bz + 2.38, 1.8, 2.18, true, true, -1);
    addBox(p, 7.5, 0.34, 0.3, bx, GROUND_Y + 3.16, bz - 2.7, mat.conc, true, false);
    addBox(p, 0.06, 4.4, 0.06, bx - 2.8, GROUND_Y + 3.16, bz - 2.0, mat.metal, false, false);
    addLadder(p, bx - 3.65, GROUND_Y, GROUND_Y + 3.22, bz, false, 1);
    addBox(p, 2.2, 0.85, 0.9, bx - 1.2, GROUND_Y + 0.1, bz - 1.5, mat.metal, false, true);
    addBox(p, 1.1, 0.85, 0.95, bx + 1.4, GROUND_Y + 0.1, bz - 1.4, mat.crate, false, true);
    endBuilding(bCtx);
    addDestructibleBox(parent, 2.6, 0.95, 0.65, bx + 5.1, GROUND_Y, bz + 2.5, mat.sandbag, 100);
  }

  function addTwoStoryCommandBunker(parent, bx, bz) {
    const W = 10.6, D = 8.4, flH = 3.25;
    const bCtx = beginBuilding(parent, bx, bz, W, D, flH * 2, 1200), p = bCtx.bGrp;
    addAO(parent, bx, bz, W + 4, D + 4);
    addBox(p, W + 0.4, 0.24, D + 0.4, bx, GROUND_Y - 0.1, bz, mat.concDark, true, false);
    addBox(p, W, 0.08, D, bx, GROUND_Y + 0.1, bz, mat.conc, true, false);
    addFlatSurface(bx - W * 0.5, bx + W * 0.5, bz - D * 0.5, bz + D * 0.5, GROUND_Y + 0.18);

    addWallOpen(p, bx, bz + D * 0.5 - 0.22, W, flH, 0.44, GROUND_Y, true, 1.9, 0, 2.28, mat.conc, mat.metal, false);
    addHingedDoor(p, bx, GROUND_Y + 0.1, bz + D * 0.5 - 0.22, 1.84, 2.22, true, true, -1);
    addWallOpen(p, bx, bz - D * 0.5 + 0.22, W, flH, 0.44, GROUND_Y, true, 2.0, 1.1, 2.15, mat.conc, mat.concDark, true);
    addWallOpen(p, bx - W * 0.5 + 0.22, bz, D - 0.88, flH, 0.44, GROUND_Y, false, 1.8, 1.1, 2.15, mat.conc, mat.concDark, true);
    addWallOpen(p, bx + W * 0.5 - 0.22, bz, D - 0.88, flH, 0.44, GROUND_Y, false, 1.8, 1.1, 2.15, mat.conc, mat.concDark, true);
    addBox(p, 2.6, 0.88, 1.1, bx - 2.0, GROUND_Y + 0.1, bz - 1.8, mat.metal, false, true);
    addBox(p, 1.4, 0.9, 1.1, bx - 2.6, GROUND_Y + 0.1, bz + 1.8, mat.crate, false, true);
    addBox(p, 1.8, 0.1, 0.3, bx - 1.2, GROUND_Y + flH - 0.18, bz, mat.lamp, false, false);

    const y2 = GROUND_Y + flH, stW = 1.6, stX = bx + W * 0.5 - 0.45 - stW * 0.5, stLen = D - 2.6;
    addStaircase(p, stX, bz + D * 0.5 - 0.6, GROUND_Y + 0.18, y2 + 0.12, stW, stLen, 'z', -1);
    const westW = W - stW - 0.48, westCX = bx - (stW + 0.48) * 0.5;
    addBox(p, westW, 0.26, D - 0.2, westCX, y2 - 0.13, bz, mat.concDark, true, true);
    addFlatSurface(westCX - westW * 0.5, westCX + westW * 0.5, bz - D * 0.5, bz + D * 0.5, y2 + 0.13);
    const landD = 1.85;
    addBox(p, stW + 0.24, 0.26, landD, stX, y2 - 0.13, bz - D * 0.5 + landD * 0.5, mat.concDark, true, true);
    addFlatSurface(stX - stW * 0.5 - 0.12, stX + stW * 0.5 + 0.12, bz - D * 0.5, bz - D * 0.5 + landD, y2 + 0.13);
    addBox(p, 0.1, 0.92, D - landD - 0.4, stX - stW * 0.5 - 0.05, y2 + 0.13, bz + landD * 0.5, mat.metal, false, true);

    addWallOpen(p, bx, bz + D * 0.5 - 0.2, W, flH, 0.38, y2, true, 2.4, 1.05, 2.2, mat.conc, mat.concDark, true);
    addWallOpen(p, bx, bz - D * 0.5 + 0.2, W, flH, 0.38, y2, true, 2.4, 1.05, 2.2, mat.conc, mat.concDark, true);
    addWallOpen(p, bx - W * 0.5 + 0.2, bz, D - 0.8, flH, 0.38, y2, false, 2.2, 1.05, 2.2, mat.conc, mat.concDark, true);
    addWallOpen(p, bx + W * 0.5 - 0.2, bz, D - 0.8, flH, 0.38, y2, false, 2.2, 1.05, 2.2, mat.conc, mat.concDark, true);
    addBox(p, 2.8, 0.88, 1.4, westCX, y2 + 0.13, bz, mat.wood, false, true);
    addBox(p, 1.8, 0.1, 0.3, westCX, y2 + flH - 0.18, bz, mat.lamp, false, false);

    const yR = y2 + flH;
    addBox(p, W + 0.5, 0.32, D + 0.5, bx, yR, bz, mat.concDark, true, true);
    addFlatSurface(bx - W * 0.5, bx + W * 0.5, bz - D * 0.5, bz + D * 0.5, yR + 0.32);
    for (const sgn of [-1, 1]) {
      addBox(p, W + 0.3, 0.9, 0.32, bx, yR + 0.32, bz + sgn * (D * 0.5 - 0.05), mat.conc, true, true);
      addBox(p, 0.32, 0.9, D + 0.3, bx + sgn * (W * 0.5 - 0.05), yR + 0.32, bz, mat.conc, true, true);
    }
    addBox(p, 0.16, 7.5, 0.16, bx - W * 0.32, yR + 0.32, bz - D * 0.3, mat.metal, false, false);
    addBox(p, 2.2, 0.12, 0.12, bx - W * 0.32, yR + 6.4, bz - D * 0.3, mat.metal, false, false);
    addLadder(p, bx - W * 0.5 - 0.18, GROUND_Y, yR + 0.38, bz, false, 1);
    endBuilding(bCtx, false);
  }

  function addGuardTower(p, x, z) {
    addAO(p, x, z, 5.4, 5.4);
    for (const dx of [-1.25, 1.25]) for (const dz of [-1.25, 1.25]) addBox(p, 0.24, 5.2, 0.24, x + dx, GROUND_Y, z + dz, mat.wood, false, true);
    for (const sgn of [-1, 1]) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), mat.wood); br.position.set(x + sgn * 1.25, GROUND_Y + 1.6, z); br.rotation.x = 0.65; p.add(br);
      const br2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), mat.wood); br2.position.set(x + sgn * 1.25, GROUND_Y + 1.6, z); br2.rotation.x = -0.65; p.add(br2);
    }
    addBox(p, 3.1, 0.22, 3.1, x, GROUND_Y + 3.2, z, mat.wood, false, false);
    addFlatSurface(x - 1.55, x + 1.55, z - 1.55, z + 1.55, GROUND_Y + 3.42);
    addLadder(p, x, GROUND_Y, GROUND_Y + 3.46, z + 1.42, true, -1);
    addBox(p, 3.1, 0.95, 0.18, x, GROUND_Y + 3.42, z - 1.48, mat.sandbag, false, false);
    addBox(p, 0.18, 0.95, 3.1, x - 1.48, GROUND_Y + 3.42, z, mat.sandbag, false, false);
    addBox(p, 0.18, 0.95, 3.1, x + 1.48, GROUND_Y + 3.42, z, mat.sandbag, false, false);
    addBox(p, 3.65, 0.18, 3.65, x, GROUND_Y + 5.2, z, mat.roof, true, false);
  }

  function addControlTower(parent, x, z, canDestroy = false) {
    const bCtx = beginBuilding(parent, x, z, 6.2, 6.2, 13.5, 800), p = bCtx.bGrp;
    addAO(parent, x, z, 7.6, 7.6);
    addWallOpen(p, x, z + 2.0, 4.4, 10.5, 0.36, GROUND_Y, true, 1.5, 0, 2.25, mat.conc, mat.metal, false);
    addHingedDoor(p, x, GROUND_Y, z + 2.0, 1.45, 2.22, true, true, -1);
    addBox(p, 4.4, 10.5, 0.36, x, GROUND_Y, z - 2.0, mat.conc);
    addBox(p, 0.36, 10.5, 4.4, x - 2.0, GROUND_Y, z, mat.conc);
    addBox(p, 0.36, 10.5, 4.4, x + 2.0, GROUND_Y, z, mat.conc);
    const dy = GROUND_Y + 10.5;
    addBox(p, 3.2, 0.28, 5.8, x + 1.3, dy, z, mat.concDark, true, false);
    addBox(p, 2.6, 0.28, 3.5, x - 1.6, dy, z + 1.15, mat.concDark, true, false);
    addFlatSurface(x - 2.8, x + 2.8, z - 2.8, z + 2.8, dy + 0.28);
    addLadder(p, x - 1.2, GROUND_Y, dy + 0.32, z - 1.25, true, 1);
    for (const sgn of [-1, 1]) { addBox(p, 5.8, 0.95, 0.18, x, dy + 0.28, z + sgn * 2.8, mat.steel, true, true); addBox(p, 0.18, 0.95, 5.8, x + sgn * 2.8, dy + 0.28, z, mat.steel, true, true); }
    addBox(p, 5.6, 1.35, 5.6, x, dy + 1.23, z, mat.glass, false, false, true);
    addBox(p, 6.2, 0.32, 6.2, x, dy + 2.58, z, mat.steel, true, false);
    addBox(p, 0.14, 4.2, 0.14, x, dy + 2.9, z, mat.metal, false, false);
    addBeacon(p, x, dy + 7.2, z, mat.beaconRed, 0.42);
    endBuilding(bCtx, canDestroy);
  }

  function addGasStation(parent, cx, cz, signIdx = 2, canDestroy = true) {
    const bCtx = beginBuilding(parent, cx, cz, 13.8, 9.6, 4.8, 540), p = bCtx.bGrp;
    addAO(parent, cx, cz, 15.0, 11.0);
    addBox(p, 13.8, 0.16, 9.6, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);

    for (const px of [-4.6, 4.6]) for (const pz of [1.6, 3.8]) addBox(p, 0.36, 4.2, 0.36, cx + px, GROUND_Y, cz + pz, mat.steel);
    addBox(p, 12.8, 0.44, 4.4, cx, GROUND_Y + 4.2, cz + 2.7, mat.sandA, true, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), mat.signs[signIdx % mat.signs.length]);
    sign.position.set(cx, GROUND_Y + 4.42, cz + 4.92); parent.add(sign);
    for (const px of [-2.2, 2.2]) {
      addBox(p, 0.85, 1.45, 0.65, cx + px, GROUND_Y + 0.12, cz + 2.7, mat.rust, true, true);
      addBox(p, 1.4, 0.12, 1.2, cx + px, GROUND_Y + 0.08, cz + 2.7, mat.conc, false, false);
    }

    const kx = cx, kz = cz - 2.4, kw = 7.4, kd = 4.2, kh = 3.25;
    addWallOpen(p, kx, kz + kd * 0.5 - 0.16, kw, kh, 0.30, GROUND_Y, true, 1.4, 0, 2.2, mat.conc, mat.metal, false);
    addHingedDoor(p, kx, GROUND_Y + 0.08, kz + kd * 0.5 - 0.16, 1.35, 2.15, true, false, -1);
    addWallOpen(p, kx, kz - kd * 0.5 + 0.16, kw, kh, 0.30, GROUND_Y, true, 1.6, 1.1, 2.1, mat.conc, mat.metal, true);
    addBox(p, 0.30, kh, kd - 0.4, kx - kw * 0.5 + 0.15, GROUND_Y, kz, mat.conc);
    addBox(p, 0.30, kh, kd - 0.4, kx + kw * 0.5 - 0.15, GROUND_Y, kz, mat.conc);
    addBox(p, kw + 0.2, 0.24, kd + 0.2, kx, GROUND_Y + kh, kz, mat.concDark, true, true);
    addFlatSurface(kx - kw * 0.5, kx + kw * 0.5, kz - kd * 0.5, kz + kd * 0.5, GROUND_Y + kh + 0.24);
    addFlatSurface(kx - kw * 0.5 + 0.1, kx + kw * 0.5 - 0.1, kz - kd * 0.5 + 0.1, kz + kd * 0.5 - 0.1, GROUND_Y + 0.16);

    addBox(p, 1.3, 0.95, 1.1, kx - kw * 0.25, GROUND_Y + 0.12, kz - 0.4, mat.crate, false, true);
    supplySpots.push([kx - kw * 0.25, kz - 0.4]);
    endBuilding(bCtx, canDestroy);
  }

  function buildDatePalmGeos() {
    const trunk = new THREE.CylinderGeometry(0.14, 0.28, 10.5, 5); trunk.translate(0, 5.25, 0);
    const parts = [];
    for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(4.4, 1.85); g.translate(2.1, 0, 0); g.rotateZ(-0.34 - (i % 3) * 0.12); g.rotateY((i / 8) * Math.PI * 2); g.translate(0, 10.2, 0); parts.push(g); }
    let vT = 0, iT = 0; for (const g of parts) { vT += g.attributes.position.count; iT += g.index.count; }
    const pos = new Float32Array(vT * 3), uv = new Float32Array(vT * 2), idx = new Uint16Array(iT);
    let vO = 0, iO = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, vO * 3); uv.set(g.attributes.uv.array, vO * 2); const ia = g.index.array; for (let k = 0; k < ia.length; k++) idx[iO + k] = ia[k] + vO; vO += g.attributes.position.count; iO += ia.length; g.dispose(); }
    const fronds = new THREE.BufferGeometry(); fronds.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fronds.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    fronds.setIndex(new THREE.BufferAttribute(idx, 1)); fronds.computeVertexNormals();
    return { trunk, fronds };
  }
  const palmGeos = buildDatePalmGeos();

  function addDistrict(group, lod, x, z, cullDist = 280) {
    optimizeBlock(group);
    if (curDistrictWindows.length > 0) {
      const winIM = new THREE.InstancedMesh(winBoxGeo, mat.glass, curDistrictWindows.length);
      for (let i = 0; i < curDistrictWindows.length; i++) {
        const w = curDistrictWindows[i];
        _winPos.set(w.x, w.y, w.z);
        _winScl.set(w.sx, w.sy, w.sz);
        _winMat4.compose(_winPos, _winQuat, _winScl);
        winIM.setMatrixAt(i, _winMat4);
        w.im = winIM; w.idx = i;
      }
      winIM.instanceMatrix.needsUpdate = true;
      winIM.computeBoundingSphere();
      group.add(winIM);
      curDistrictWindows.length = 0;
    }
    scene.add(group);
    if (lod) {
      if (lod.isGroup) optimizeBlock(lod);
      scene.add(lod);
    }
    districts.push({ group, lod, x, z, cullDist });
    lastLodAir = null;
  }

  function findNearestDoor(px, py, pz) {
    let best = null, bd = 3.2;
    const gx = Math.floor(px / DOOR_CELL), gz = Math.floor(pz / DOOR_CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = doorGrid.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (d.disabled || Math.abs(px - d.x) > 9 || Math.abs(pz - d.z) > 9) continue;
        const dist = Math.hypot(px - d.x, pz - d.z);
        if (dist < (d.kind === 'hangar' ? 7.5 : bd) && Math.abs(py + 1.0 - d.y) < 3.2) { bd = dist; best = d; }
      }
    }
    return best;
  }

  function toggleDoor(d) {
    if (!d || d.disabled) return false;
    d.open = !d.open;
    activeDoors.add(d);
    return true;
  }

  function stepDoor(d, dt, px, pz, inVeh, checkNear) {
    if (d.disabled) { activeDoors.delete(d); return; }
    if (checkNear) {
      const near = Math.abs(px - d.x) < 85 && Math.abs(pz - d.z) < 85;
      if (d.kind === 'hinge') d.pivot.visible = near;
      else if (d.kind === 'slide') d.grp.visible = near;
      else if (d.kind === 'hangar') { d.gL.visible = near; d.gR.visible = near; }
      if (d.autoOpen && inVeh && !d.open && Math.abs(px - d.x) < 16 && Math.abs(pz - d.z) < 16 && Math.hypot(px - d.x, pz - d.z) < 16) {
        d.open = true;
        activeDoors.add(d);
      }
    }
    const tgt = d.open ? 1 : 0;
    if (Math.abs(d.openAmt - tgt) < 0.002) { activeDoors.delete(d); return; }
    d.openAmt += (tgt - d.openAmt) * Math.min(1, dt * d.speed);
    if (d.kind === 'hinge') d.pivot.rotation.y = d.openAmt * d.maxAng;
    else if (d.kind === 'slide') { if (d.alongX) d.grp.position.x = d.baseX + d.openAmt * d.slideDist; else d.grp.position.z = d.baseZ + d.openAmt * d.slideDist; }
    else if (d.kind === 'hangar') { d.gL.position.x = d.baseLX - d.openAmt * d.slideDist; d.gR.position.x = d.baseRX + d.openAmt * d.slideDist; }
    if (d.openAmt > 0.55) { d.col.minY = -1000; d.col.maxY = -999; } else { d.col.minY = d.col.origMinY; d.col.maxY = d.col.origMaxY; }
    activeDoors.add(d);
  }

  function updateDoors(dt, px = 0, pz = 0, inVeh = false) {
    doorStamp++;
    const gx = Math.floor(px / DOOR_CELL), gz = Math.floor(pz / DOOR_CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = doorGrid.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        d._ds2 = doorStamp;
        stepDoor(d, dt, px, pz, inVeh, true);
      }
    }
    if (activeDoors.size > 0) {
      for (const d of activeDoors) {
        if (d._ds2 === doorStamp) continue;
        stepDoor(d, dt, px, pz, inVeh, false);
      }
    }
  }

  function hitWindow(x0, y0, z0, x1, y1, z1) {
    const gx0 = Math.floor(Math.min(x0, x1) / CELL), gx1 = Math.floor(Math.max(x0, x1) / CELL);
    const gz0 = Math.floor(Math.min(z0, z1) / CELL), gz1 = Math.floor(Math.max(z0, z1) / CELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const arr = winGrid.get(gx + ',' + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const w = arr[i];
        if (w.broken) continue;
        if (Math.max(x0, x1) < w.minX || Math.min(x0, x1) > w.maxX || Math.max(z0, z1) < w.minZ || Math.min(z0, z1) > w.maxZ || Math.max(y0, y1) < w.minY || Math.min(y0, y1) > w.maxY) continue;
        w.broken = true;
        if (w.im) { w.im.setMatrixAt(w.idx, _zeroMat); w.im.instanceMatrix.needsUpdate = true; }
        return { x: w.x, y: w.y, z: w.z };
      }
    }
    return null;
  }

  function damageStructure(x, y, z, radius, dmg) {
    let any = false;
    destrStamp++;
    const gx0 = Math.floor((x - radius - 2) / DCELL), gx1 = Math.floor((x + radius + 2) / DCELL);
    const gz0 = Math.floor((z - radius - 2) / DCELL), gz1 = Math.floor((z + radius + 2) / DCELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const arr = destrGrid.get(gx + ',' + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (d._ds === destrStamp || d.stage >= 2) continue;
        d._ds = destrStamp;
        if (Math.abs(d.x - x) > radius + d.radius || Math.abs(d.z - z) > radius + d.radius) continue;
        const dist = Math.hypot(d.x - x, d.z - z);
        if (dist <= radius + d.radius) {
          d.hp -= dmg * (1 - Math.min(0.85, dist / (radius + d.radius + 1)));
          if (d.hp <= 0) {
            d.stage = 2;
            if (d.kind === 'building') {
              d.group.visible = false; d.crackMesh.visible = false; d.rubbleMesh.visible = true;
              for (const c of d.cols) { c.minY = -1000; c.maxY = -999; }
              for (const s of d.surfs) s.disabled = true;
              for (const l of d.lads) l.disabled = true;
              for (const w of d.wins) {
                w.broken = true;
                if (w.im) { w.im.setMatrixAt(w.idx, _zeroMat); w.im.instanceMatrix.needsUpdate = true; }
              }
              for (const dr of d.doors) dr.disabled = true;
              if (d.beacons) for (const b of d.beacons) { b.disabled = true; b.mesh.visible = false; }
            } else {
              d.mesh.visible = false; d.crackMesh.visible = false; d.rubbleMesh.visible = true;
              d.col.maxY = d.baseY + 0.26;
            }
            any = true;
          } else if (d.stage === 0 && d.hp <= d.maxHp * 0.65) { d.stage = 1; d.crackMesh.visible = true; any = true; }
        }
      }
    }
    return any;
  }

  function updateDistrictLOD(px, pz, inAir = false) {
    if (inAir === lastLodAir && Math.abs(px - lastLodX) < 8 && Math.abs(pz - lastLodZ) < 8) return;
    lastLodX = px; lastLodZ = pz; lastLodAir = inAir;
    const maxLodDist = inAir ? 2400 : 1000;
    const cullBoost = inAir ? 140 : 0;
    for (let i = 0; i < districts.length; i++) {
      const dt = districts[i];
      const d = Math.hypot(px - dt.x, pz - dt.z);
      const far = d > (dt.cullDist + cullBoost);
      dt.group.visible = !far;
      if (dt.lod) dt.lod.visible = far && d < maxLodDist;
    }
  }

  function getFloorHeight(x, z, curFootY) {
    let best = GROUND_Y;
    const arr = surfGrid.get(Math.floor(x / SCELL) + ',' + Math.floor(z / SCELL));
    if (!arr) return best;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.disabled || x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      let sy = s.y0;
      if (s.axis === 'z') sy = s.y0 + ((z - s.minZ) / Math.max(0.01, s.maxZ - s.minZ)) * (s.y1 - s.y0);
      else if (s.axis === 'x') sy = s.y0 + ((x - s.minX) / Math.max(0.01, s.maxX - s.minX)) * (s.y1 - s.y0);
      if (sy <= curFootY + 1.15 && sy > best) best = sy;
    }
    return best;
  }

  function getRoofHeight(x, z, curY) {
    let best = -999;
    const arr = surfGrid.get(Math.floor(x / SCELL) + ',' + Math.floor(z / SCELL));
    if (!arr) return best;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.disabled || s.axis !== 'flat' || x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      if (s.y0 <= curY + 1.6 && s.y0 > best) best = s.y0;
    }
    return best;
  }

  return {
    mat, anisoTextures, palmGeos, doors, windows, destructibles, walkSurfaces, ladders, districts, beacons,
    queryColliders, registerCol, addAO, addBox, addDestructibleBox, addHescoWall,
    addWallOpen, addHingedDoor, addSlidingDoor, addBeacon,
    addAlleyCanopy, addCourtyardWall, addAlleyHouse,
    addIraqiHouse, addIraqiCompound, addMidRiseTower, addMarketRow, addClinicBuilding,
    addTelecomTower, addWaterTower, addBombedShell, addCityGateArch, addPlazaFountain,
    addMosque, addWarehouse, addVehicleGarage, addHangar,
    addBarracks, addCommandBunker, addTwoStoryCommandBunker, addGuardTower, addControlTower, addGasStation,
    addDistrict, findNearestDoor, toggleDoor, updateDoors, hitWindow, damageStructure,
    updateDistrictLOD, getFloorHeight, getRoofHeight
  };
}
