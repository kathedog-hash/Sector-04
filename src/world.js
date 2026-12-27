import * as THREE from 'three';

export const WORLD_HALF = 500;
export const CHUNK_SIZE = 200; // 5x5 chunks covering -500..+500

export function roadCenterX(z) {
  return 6 + Math.sin(z * 0.016) * 12;
}

export function riverCenterZ(x) {
  return -195 + Math.sin(x * 0.008) * 38;
}

const ROADS = [
  [-12, riverCenterZ(-12), -45, -355, 4.4, 1],
  [-45, -355, -285, -340, 4.2, 1],
  [-45, -355, 210, -315, 4.4, 1],
  [-12, -30, -235, -125, 3.0, 0],
  [-235, -125, -255, riverCenterZ(-255), 3.0, 0],
  [-255, riverCenterZ(-255), -285, -340, 3.4, 0],
  [12, -28, 255, -75, 3.6, 0],
  [255, -75, 228, riverCenterZ(228), 3.6, 0],
  [228, riverCenterZ(228), 210, -315, 4.0, 1]
];

export const BRIDGES = [
  { name: 'West Timber', x: -255, z: riverCenterZ(-255), halfW: 3.1, halfL: 18, deckY: 1.35, paved: false },
  { name: 'Main Hwy', x: -12, z: riverCenterZ(-12), halfW: 3.6, halfL: 19, deckY: 1.45, paved: true },
  { name: 'East Ind.', x: 228, z: riverCenterZ(228), halfW: 3.6, halfL: 19, deckY: 1.45, paved: true }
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
    id: '06', name: 'VILLAGE', x: 255, z: -75, fx: 255, fz: -75, capR: 22,
    initCap: 0.0, initOwner: 0, crate: [249, -76],
    covers: [[245, -75], [262, -73], [255, -86], [247, -64], [266, -82]]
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

function distToSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

function getRoadInfo(x, z) {
  let bestD = 999, paved = 0;
  if (z > -205 && z < 260) {
    const rd = Math.abs(x - roadCenterX(z));
    if (rd < 4.4) { bestD = rd; paved = 0; }
  }
  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    const d = distToSeg(x, z, r[0], r[1], r[2], r[3]);
    if (d < r[4] + 1.4 && d < bestD) { bestD = d; paved = r[5]; }
  }
  return [bestD, paved];
}

function flattenPad(h, x, z, cx, cz, rFull, rFade, targetY) {
  const d = Math.hypot(x - cx, z - cz);
  if (d >= rFade) return h;
  const t = Math.max(0, Math.min(1, (rFade - d) / Math.max(0.01, rFade - rFull)));
  const s = t * t * (3 - 2 * t);
  return h * (1 - s) + targetY * s;
}

export function getTerrainHeight(x, z) {
  let h =
    Math.sin(x * 0.019) * Math.cos(z * 0.017) * 5.2 +
    Math.sin((x + z) * 0.009) * 4.5 +
    Math.cos(x * 0.045 - z * 0.038) * 1.1;

  const dist = Math.hypot(x, z);
  if (dist > 410) {
    const rim = (dist - 410) / 90;
    h += rim * rim * 40;
  }

  h = flattenPad(h, x, z, 0, -28, 14, 28, 1.2);
  h = flattenPad(h, x, z, 0, 0, 6, 14, 0.5);
  h = flattenPad(h, x, z, -235, -125, 14, 26, 3.6);
  h = flattenPad(h, x, z, 255, -75, 28, 46, 1.8);
  h = flattenPad(h, x, z, 210, -315, 34, 54, 2.1);
  h = flattenPad(h, x, z, -45, -355, 34, 54, 3.0);

  const dxA = Math.max(0, Math.abs(x + 285) - 108);
  const dzA = Math.max(0, Math.abs(z + 332) - 34);
  const dAir = Math.hypot(dxA, dzA);
  if (dAir < 26) {
    const t = Math.max(0, Math.min(1, (26 - dAir) / 26));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + 2.4 * s;
  }

  const rDist = Math.abs(z - riverCenterZ(x));
  if (rDist < 24) {
    const t = Math.max(0, Math.min(1, (24 - rDist) / 14));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + (-1.85) * s;
  }

  const pDist = Math.hypot(x - 135, z - 65);
  if (pDist < 40) {
    const t = Math.max(0, Math.min(1, (40 - pDist) / 18));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + (-1.6) * s;
  }

  if (z > -190 && z < 230) {
    const rd = Math.abs(x - roadCenterX(z));
    if (rd < 4.5) h -= (1 - rd / 4.5) * 0.18;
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

// --- Offline Procedural Texture Generators (crisp, realistic, tiny RAM!) ---
function makeNoiseCanvas(size, drawFn) {
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  drawFn(cv.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const ctx = cv.getContext('2d');
  // Crisp late-afternoon sunlit sky gradient
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#3e6285');
  g.addColorStop(0.28, '#6f92ad');
  g.addColorStop(0.46, '#aebcc2');
  g.addColorStop(0.51, '#cfd3c7'); // warm hazy horizon matching fog
  g.addColorStop(0.56, '#b7c1b8');
  g.addColorStop(1.0, '#5a6354');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle low late-afternoon sun glow toward West-Southwest
  const sg = ctx.createRadialGradient(135, 114, 4, 135, 114, 92);
  sg.addColorStop(0.0, 'rgba(255, 248, 224, 0.92)');
  sg.addColorStop(0.22, 'rgba(255, 232, 186, 0.48)');
  sg.addColorStop(1.0, 'rgba(255, 220, 165, 0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 256);

  // Soft realistic cloud strata (drifting fair-weather late-day clouds)
  for (let i = 0; i < 48; i++) {
    const cx = hash2(i * 3.7, 1.9) * 512;
    const cy = 22 + hash2(i * 2.1, 7.3) * 86;
    const rw = 28 + hash2(i, 4.4) * 58;
    const rh = 4 + hash2(i, 9.1) * 11;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(232,235,230,0.34)' : 'rgba(182,193,200,0.22)';
    ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTerrainDetailTex() {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#e8e8e4'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2400; i++) {
      const x = hash2(i * 1.3, 4.1) * s;
      const y = hash2(i * 2.9, 8.7) * s;
      const v = 185 + Math.floor(hash2(x, y) * 65);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 8})`;
      ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, i % 4 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#9e9c8c';
    for (let i = 0; i < 80; i++) {
      const x = hash2(i * 6.2, 3.1) * s, y = hash2(i * 4.4, 1.7) * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
}

function makeConcreteTex(base, grime) {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) {
      const x = hash2(i * 3.1, 2.2) * s, y = hash2(i * 1.7, 9.3) * s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,252,240,0.06)';
      ctx.fillRect(x, y, 2, 2);
    }
    // Formwork panel joints & weathered vertical streaks
    ctx.strokeStyle = 'rgba(28,30,26,0.28)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    ctx.beginPath(); ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2); ctx.stroke();
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(0,0,0,0.05)');
    g.addColorStop(0.7, 'rgba(0,0,0,0)');
    g.addColorStop(1, grime);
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
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = x % 12 === 0 ? dark : 'rgba(0,0,0,0.1)';
      ctx.fillRect(x, 0, 1.5, s);
    }
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = 'rgba(25,18,12,0.18)';
      ctx.fillRect(hash2(i * 2.1, 3.3) * s, hash2(i * 5.7, 1.1) * s, 2, 10 + (i % 14));
    }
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
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(hash2(i * 3.1, 1.2) * s, hash2(i * 1.4, 5.2) * s, 2, 1);
    }
  });
}

function makeAsphaltTex() {
  return makeNoiseCanvas(128, (ctx, s) => {
    ctx.fillStyle = '#3c3e3c'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1800; i++) {
      const v = 42 + Math.floor(hash2(i * 2.3, 4.9) * 38);
      ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
      ctx.fillRect(hash2(i * 1.9, 7.1) * s, hash2(i * 3.4, 2.2) * s, 2, 2);
    }
  });
}

// Jagged spruce branch skirt texture (alpha-cutout for real sunlit pine silhouettes!)
function makeSpruceSkirtTex() {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  // Paint dense overlapping drooping pine needle fingers from top (crown) down to jagged rim
  for (let i = 0; i < 24; i++) {
    const bx = (i / 24) * 128 + (hash2(i, 2.1) - 0.5) * 6;
    const drop = 68 + hash2(i * 3.1, 5.4) * 58;
    const w = 10 + hash2(i, 8.2) * 8;
    // Wrap seam seamlessly
    for (const ox of [-128, 0, 128]) {
      const cx = bx + ox;
      const shade = hash2(i * 1.7, 3.3);
      ctx.fillStyle = shade > 0.5 ? '#2f4126' : (shade > 0.25 ? '#24341e' : '#3a4c2d');
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.65, 0);
      ctx.lineTo(cx + w * 0.65, 0);
      ctx.lineTo(cx + w * 0.42, drop * 0.55);
      ctx.lineTo(cx + (hash2(i, 4.1) - 0.5) * 4, drop);
      ctx.lineTo(cx - w * 0.42, drop * 0.58);
      ctx.closePath(); ctx.fill();
      // Needle tufts along edges
      ctx.fillStyle = shade > 0.45 ? '#3e5230' : '#1f2d1a';
      for (let t = 8; t < drop - 8; t += 9) {
        const sp = w * (1 - t / (drop * 1.15)) * 0.72;
        ctx.fillRect(cx - sp - 2, t, 5, 3);
        ctx.fillRect(cx + sp - 3, t + 2, 5, 3);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ground grass/fern cross-tuft texture (alpha-cutout)
function makeFernTex() {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 18; i++) {
    const x0 = 14 + (i / 18) * 36;
    const h = 22 + hash2(i, 4.2) * 38;
    const lean = (i - 9) * 2.1 + (hash2(i, 1.3) - 0.5) * 6;
    ctx.strokeStyle = i % 4 === 0 ? '#6e6a42' : (i % 2 === 0 ? '#42522d' : '#354424');
    ctx.lineWidth = i % 3 === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(x0, 64);
    ctx.quadraticCurveTo(x0 + lean * 0.45, 64 - h * 0.6, x0 + lean, 64 - h);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAOTex() {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(10,12,8,0.52)');
  g.addColorStop(0.55, 'rgba(12,14,10,0.26)');
  g.addColorStop(1.0, 'rgba(12,14,10,0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

// Crossed vertical tuft geometry (4 tris total per grass/fern clump!)
function makeTuftGeo() {
  const a = new THREE.PlaneGeometry(1.15, 0.78); a.translate(0, 0.34, 0);
  const b = new THREE.PlaneGeometry(1.15, 0.78); b.rotateY(Math.PI / 2); b.translate(0, 0.34, 0);
  const pa = a.attributes.position.array, pb = b.attributes.position.array;
  const ua = a.attributes.uv.array, ub = b.attributes.uv.array;
  const ia = a.index.array, ib = b.index.array;
  const pos = new Float32Array(pa.length + pb.length);
  pos.set(pa, 0); pos.set(pb, pa.length);
  const uv = new Float32Array(ua.length + ub.length);
  uv.set(ua, 0); uv.set(ub, ua.length);
  const idx = new Uint16Array(ia.length + ib.length);
  idx.set(ia, 0);
  const vertOff = pa.length / 3;
  for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + vertOff;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  return geo;
}

export function buildWorld(scene) {
  const colliders = [], targets = [], sectorGroups = [], sectorFlags = [], supplySpots = [];

  // Upgrade scene lighting & haze to crisp late-afternoon Arma Reforger daylight!
  scene.background = new THREE.Color(0xbac5be);
  scene.fog = new THREE.FogExp2(0xbac5be, 0.0029);
  for (const ch of scene.children) {
    if (ch.isHemisphereLight) {
      ch.color.setHex(0x95b6d2);
      ch.groundColor.setHex(0x3f4330);
      ch.intensity = 0.96;
    } else if (ch.isDirectionalLight) {
      ch.color.setHex(0xfff0d2);
      ch.intensity = 1.42;
      ch.position.set(-140, 68, 70);
    }
  }

  // Sky Dome following player infinitely
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(540, 22, 12),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(skyDome);

  // Shared weathered military materials (matte non-plastic speculars!)
  const concreteTex = makeConcreteTex('#73736b', 'rgba(28,30,24,0.38)');
  const concreteDarkTex = makeConcreteTex('#4c4e47', 'rgba(18,20,16,0.48)');
  const steelTex = makeMetalTex('#545a5a');
  const rustTex = makeMetalTex('#684638');
  const woodTex = makeWoodTex('#5c4a35', '#3c2f20');
  const barkTex = makeWoodTex('#45372a', '#2a2017');
  const plasterTex = makeConcreteTex('#8f8978', 'rgba(52,48,38,0.34)');
  const asphaltTex = makeAsphaltTex();
  const terrainTex = makeTerrainDetailTex();
  terrainTex.repeat.set(16, 16);
  const aoTex = makeAOTex();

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
  const matRunway = new THREE.MeshLambertMaterial({ map: asphaltTex });
  const matStripe = new THREE.MeshBasicMaterial({ color: 0xc2c2b6 });
  const matAO = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.8 });

  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainTex });
  const trunkMat = new THREE.MeshLambertMaterial({ map: barkTex });
  const spruceMat = new THREE.MeshLambertMaterial({ map: makeSpruceSkirtTex(), alphaTest: 0.4, side: THREE.DoubleSide });
  const fernMat = new THREE.MeshLambertMaterial({ map: makeFernTex(), alphaTest: 0.4, side: THREE.DoubleSide });
  const bushMat = new THREE.MeshLambertMaterial({ map: makeSpruceSkirtTex(), alphaTest: 0.42, color: 0x8ea077, side: THREE.DoubleSide });
  const rockMat = new THREE.MeshPhongMaterial({ map: concreteDarkTex, bumpMap: concreteDarkTex, bumpScale: 0.06, specular: 0x20211e, shininess: 4 });

  // Tall realistic spruce geometry (bare lower trunk + 4 ragged drooping tiers!)
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.30, 12.6, 6);
  const tier1Geo = new THREE.ConeGeometry(3.2, 4.4, 7, 1, true);
  const tier2Geo = new THREE.ConeGeometry(2.65, 3.8, 7, 1, true);
  const tier3Geo = new THREE.ConeGeometry(2.05, 3.2, 7, 1, true);
  const tier4Geo = new THREE.ConeGeometry(1.35, 2.8, 6, 1, true);
  const tuftGeo = makeTuftGeo();
  const aoGeo = new THREE.PlaneGeometry(5.6, 5.6); aoGeo.rotateX(-Math.PI / 2);
  const rockGeo = new THREE.DodecahedronGeometry(1.15, 1); // slightly smoother natural rock

  function addAO(parent, x, z, w, d) {
    const m = new THREE.Mesh(aoGeo, matAO);
    m.scale.set(w / 5.6, 1, d / 5.6);
    m.position.set(x, getTerrainHeight(x, z) + 0.07, z);
    parent.add(m);
  }

  function addBox(parent, w, h, d, x, yBottom, z, mat, hard = true, addCol = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, yBottom + h * 0.5, z);
    parent.add(m);
    if (addCol) {
      colliders.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minY: yBottom, maxY: yBottom + h, minZ: z - d * 0.5, maxZ: z + d * 0.5, hard });
    }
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

  // Detailed enterable building (roof overhang, timber trim, recessed window frames!)
  function addHouse(parent, cx, cz, w, d, h, wallMat, roofMat, doorSouth = true) {
    const y = getTerrainHeight(cx, cz);
    addAO(parent, cx, cz, w + 4.2, d + 4.2);
    const dz = doorSouth ? d * 0.5 - 0.2 : -d * 0.5 + 0.2;
    const bz = doorSouth ? -d * 0.5 + 0.2 : d * 0.5 - 0.2;
    addBox(parent, w, 0.22, d, cx, y - 0.08, cz, matConcreteDark, true, false);
    // Overhanging roof slab + pitched cap trim
    addBox(parent, w + 0.9, 0.32, d + 0.9, cx, y + h, cz, roofMat, true, true);
    addBox(parent, w + 0.3, 0.38, d * 0.58, cx, y + h + 0.32, cz, roofMat, true, false);
    addBox(parent, w, h, 0.38, cx, y, cz + bz, wallMat, true, true);
    addBox(parent, 0.38, h, d, cx - w * 0.5 + 0.19, y, cz, wallMat, true, true);
    addBox(parent, 0.38, h, d, cx + w * 0.5 - 0.19, y, cz, wallMat, true, true);
    const sideW = (w - 2.1) * 0.5;
    addBox(parent, sideW, h, 0.38, cx - w * 0.5 + sideW * 0.5, y, cz + dz, wallMat, true, true);
    addBox(parent, sideW, h, 0.38, cx + w * 0.5 - sideW * 0.5, y, cz + dz, wallMat, true, true);
    // Door lintel & framed dark exterior windows
    addBox(parent, 2.35, 0.18, 0.52, cx, y + 2.2, cz + dz, matWood, false, false);
    for (const sgn of [-1, 1]) {
      const wx = cx + sgn * (w * 0.5 + 0.02);
      addBox(parent, 0.12, 0.95, 1.1, wx, y + 1.15, cz, matWindowDark, false, false);
      addBox(parent, 0.18, 0.12, 1.28, wx, y + 1.06, cz, matWood, false, false); // sill
    }
  }

  // Roadside weathered wooden utility/telegraph poles (iconic Arma Reforger detail!)
  function addUtilityPole(parent, x, z, rotY = 0) {
    const y = getTerrainHeight(x, z);
    const pGrp = new THREE.Group(); pGrp.position.set(x, y, z); pGrp.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 8.2, 6), matWood);
    post.position.y = 4.1; pGrp.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.14), matWood);
    arm.position.y = 7.45; pGrp.add(arm);
    for (const ix of [-0.85, 0, 0.85]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 5), matSteel);
      ins.position.set(ix, 7.58, 0); pGrp.add(ins);
    }
    parent.add(pGrp);
    colliders.push({ minX: x - 0.18, maxX: x + 0.18, minY: y, maxY: y + 8, minZ: z - 0.18, maxZ: z + 0.18, hard: false });
  }

  // --- SECTOR 04: ORIGINAL FORWARD OUTPOST (Preserved coordinates, upgraded visuals!) ---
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
  // Roof parapet & bunker antenna mast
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
  // Utility poles lining the original Sector 04 road
  for (let pz = -18; pz >= -184; pz -= 28) addUtilityPole(g04, roadCenterX(pz) + 5.8, pz, 0);

  const flagMesh04 = addFlag(g04, 6.2, -31.5, 0x7d3830);
  supplySpots.push([6.6, -25.0]);

  const sightTargets = [[0, -39], [15, -64], [-18, -102], [24, -148]];
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2c302e, shininess: 30, specular: 0x454a46 });
  const tPostMat = matWood;
  for (const [tx, tz] of sightTargets) {
    const ty = getTerrainHeight(tx, tz);
    const pivot = new THREE.Group(); pivot.position.set(tx, ty, tz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), tPostMat); post.position.y = 0.47;
    const mat = tMatBase.clone();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); head.position.y = 1.82;
    pivot.add(post, torso, head); g04.add(pivot);
    targets.push({ group: pivot, mat, x: tx, y: ty, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }
  sectorGroups.push({ group: g04, lod: null, x: 0, z: -28 });

  // --- SECTOR 05: DENSE FOREST OUTPOST ---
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

  // --- SECTOR 06: RURAL VILLAGE ---
  const g06 = new THREE.Group(); scene.add(g06);
  addHouse(g06, 243, -67, 6.8, 5.2, 3.0, matPlaster, matRoof, false);
  addHouse(g06, 267, -70, 6.4, 5.0, 3.0, matPlaster, matRoof, true);
  addHouse(g06, 253, -90, 7.2, 5.4, 3.2, matPlaster, matRoof, true);
  addBox(g06, 6.0, 0.95, 0.55, 255, getTerrainHeight(255, -62), -62, matConcrete, true, true);
  addBox(g06, 0.55, 0.95, 5.5, 242, getTerrainHeight(242, -80), -80, matConcrete, true, true);
  addBox(g06, 1.4, 0.95, 1.1, 249, getTerrainHeight(249, -76), -76, matCrate, false, true);
  addUtilityPole(g06, 248, -56, 0.2); addUtilityPole(g06, 236, -110, 0.2);
  addFlag(g06, 255, -75, 0x9a947c);
  supplySpots.push([249, -76]);
  const lod06 = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 16), matPlaster);
  lod06.position.set(255, getTerrainHeight(255, -75) + 2.2, -75); scene.add(lod06);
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
    // Clerestory windows along upper side walls
    addBox(g07, 0.14, 0.8, d * 0.72, cx - w * 0.5 - 0.02, y + 3.6, cz, matWindowDark, false, false);
    addBox(g07, 0.14, 0.8, d * 0.72, cx + w * 0.5 + 0.02, y + 3.6, cz, matWindowDark, false, false);
  }
  addWarehouse(192, -315); addWarehouse(229, -308);
  const smkY = getTerrainHeight(232, -334);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 22, 8), matConcrete);
  stack.position.set(232, smkY + 11, -334); g07.add(stack);
  colliders.push({ minX: 230.2, maxX: 233.8, minY: smkY, maxY: smkY + 22, minZ: -335.8, maxZ: -332.2, hard: true });
  addBox(g07, 2.5, 2.6, 6.0, 207, getTerrainHeight(207, -332), -332, matRust, true, true);
  addBox(g07, 6.0, 2.6, 2.5, 214, getTerrainHeight(214, -296), -296, matCrate, true, true);
  addBox(g07, 1.4, 0.95, 1.1, 204, getTerrainHeight(204, -305), -305, matCrate, false, true);
  addFlag(g07, 210, -315, 0x7d3830);
  supplySpots.push([204, -305]);
  const lod07 = new THREE.Group();
  const l7a = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 16), matSteel); l7a.position.set(210, getTerrainHeight(210, -315) + 3, -315);
  const l7b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 22, 6), matConcrete); l7b.position.set(232, smkY + 11, -334);
  lod07.add(l7a, l7b); scene.add(lod07);
  sectorGroups.push({ group: g07, lod: lod07, x: 210, z: -315 });

  // --- SECTOR 08: ENEMY MILITARY INSTALLATION ---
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
  addUtilityPole(g08, -28, -295, 0.15); addUtilityPole(g08, -20, -255, 0.15);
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
  runway.rotation.x = -Math.PI / 2; runway.position.set(-285, ry9, -345); g09.add(runway);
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

  // --- WATER: Kestrel River & Pond ---
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x38525b, specular: 0x9ab0b8, shininess: 48, transparent: true, opacity: 0.86 });
  const rGeo = new THREE.PlaneGeometry(1000, 26, 48, 1); rGeo.rotateX(-Math.PI / 2);
  const rPos = rGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const wx = rPos.getX(i); rPos.setZ(i, rPos.getZ(i) + riverCenterZ(wx)); rPos.setY(i, -0.35);
  }
  rGeo.computeVertexNormals(); scene.add(new THREE.Mesh(rGeo, riverMat));
  const pond = new THREE.Mesh(new THREE.CircleGeometry(33, 20), riverMat);
  pond.rotation.x = -Math.PI / 2; pond.position.set(135, -0.35, 65); scene.add(pond);

  // --- THREE PHYSICAL BRIDGES ---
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

  // --- LAZY 5x5 CHUNK STREAMING (Tall Layered Spruce + Ground Ferns + AO!) ---
  const chunks = new Map();
  const dummy = new THREE.Object3D();

  function nearSightline(tx, tz) {
    for (const [sx, sz] of sightTargets) {
      const lenSq = sx * sx + sz * sz;
      const t = Math.max(0, Math.min(1, (tx * sx + tz * sz) / lenSq));
      if (Math.hypot(tx - sx * t, tz - sz * t) < 6.5) return true;
    }
    return false;
  }

  function inAnySectorPad(x, z) {
    for (const s of SECTORS) {
      if (s.id === '05') { if (Math.hypot(x - s.x, z - s.z) < 12) return true; continue; }
      if (s.id === '09') { if (Math.abs(x + 285) < 118 && Math.abs(z + 332) < 42) return true; continue; }
      if (Math.hypot(x - s.x, z - s.z) < (s.capR + 12)) return true;
    }
    return Math.hypot(x, z) < 15;
  }

  function buildChunk(cx, cz) {
    const grp = new THREE.Group();
    const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const isForest = Math.hypot(ox - (-235), oz - (-125)) < 180;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, 16, 16); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz, h = getTerrainHeight(wx, wz);
      pos.setY(i, h);
      const n = (hash2(wx * 0.14, wz * 0.14) - 0.5) * 0.08;
      // Muted sunlit military terrain tones (multiplied with fine soil/grass grain)
      if (h < -0.45) c.setRGB(0.32 + n, 0.29 + n, 0.22 + n);
      else if (h > 14) c.setRGB(0.41 + n, 0.40 + n, 0.35 + n);
      else if (h > 6) c.setRGB(0.43 + n, 0.43 + n, 0.29 + n);
      else c.setRGB(0.34 + n, 0.39 + n, 0.25 + n);

      if (Math.hypot(wx, wz + 28) < 22) c.lerp(new THREE.Color(0x6d6757), 0.72);
      else if (Math.hypot(wx + 45, wz + 355) < 34) c.lerp(new THREE.Color(0x646258), 0.68);
      else if (Math.hypot(wx - 210, wz + 315) < 38) c.lerp(new THREE.Color(0x5b5a52), 0.72);

      const [rd, isPaved] = getRoadInfo(wx, wz);
      if (rd < 4.5) {
        const w = Math.min(1, (4.5 - rd) / 1.8) * 0.92;
        c.lerp(new THREE.Color(isPaved ? 0x454846 : 0x7a684e), w);
      }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.position.set(ox, 0, oz); grp.add(mesh);

    // Tall layered spruce trees (alpha-cutout bough tiers + contact AO)
    const maxTrees = isForest ? 72 : 28;
    const trees = [];
    for (let i = 0; i < maxTrees * 4 && trees.length < maxTrees; i++) {
      const wx = ox + (hash2(cx * 31 + i * 1.9, cz * 17 + 3.1) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx * 13 + i * 2.7, cz * 29 + 7.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wx) > WORLD_HALF - 18 || Math.abs(wz) > WORLD_HALF - 18) continue;
      if (Math.abs(wz - riverCenterZ(wx)) < 18) continue;
      if (Math.hypot(wx - 135, wz - 65) < 39) continue;
      if (inAnySectorPad(wx, wz)) continue;
      if (getRoadInfo(wx, wz)[0] < 7.2) continue;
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

    // Instanced ground fern & grass tufts (gives rich natural floor cover!)
    const fCnt = isForest ? 58 : 38;
    const fIM = new THREE.InstancedMesh(tuftGeo, fernMat, fCnt);
    for (let i = 0; i < fCnt; i++) {
      const wx = ox + (hash2(cx * 11 + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 3.7, cz * 9 + 9.4) - 0.5) * CHUNK_SIZE;
      const y = getTerrainHeight(wx, wz);
      if (y < -0.1 || getRoadInfo(wx, wz)[0] < 4.8) {
        dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01);
      } else {
        const s = 0.8 + hash2(wx, wz) * 1.1;
        dummy.position.set(wx, y, wz); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.set(s, s * 0.9, s);
      }
      dummy.updateMatrix(); fIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(fIM);

    // Low organic shrubs (uses branch alpha texture!)
    const bIM = new THREE.InstancedMesh(tier4Geo, bushMat, 14);
    for (let i = 0; i < 14; i++) {
      const wx = ox + (hash2(cx * 4 + i * 6.1, cz + 8.3) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 2.9, cz * 3 + 4.7) - 0.5) * CHUNK_SIZE;
      const y = getTerrainHeight(wx, wz);
      if (y < -0.1 || getRoadInfo(wx, wz)[0] < 5.5) { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01); }
      else {
        const s = 0.65 + hash2(wx, wz) * 0.6;
        dummy.position.set(wx, y + 0.45 * s, wz); dummy.rotation.set(0, i * 1.2, 0); dummy.scale.set(s * 1.25, s * 0.55, s * 1.25);
      }
      dummy.updateMatrix(); bIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(bIM);

    const rIM = new THREE.InstancedMesh(rockGeo, rockMat, 8);
    for (let i = 0; i < 8; i++) {
      const wx = ox + (hash2(cx * 7 + i * 4.1, cz + 6.3) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 8.2, cz * 5 + 1.9) - 0.5) * CHUNK_SIZE;
      if (getRoadInfo(wx, wz)[0] < 6 || inAnySectorPad(wx, wz)) {
        dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01);
      } else {
        const y = getTerrainHeight(wx, wz), s = 0.7 + hash2(wx, wz) * 1.3;
        dummy.position.set(wx, y + 0.35 * s, wz); dummy.rotation.set(i * 0.4, i * 0.9, 0); dummy.scale.set(s * 1.2, s * 0.72, s);
      }
      dummy.updateMatrix(); rIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(rIM);

    scene.add(grp);
    return { group: grp, ox, oz };
  }

  for (let cx = -1; cx <= 1; cx++) {
    for (let cz = -1; cz <= 0; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));
  }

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
      for (let i = 0; i < fp.count; i++) {
        const fx0 = fl.baseX[i];
        fp.setZ(i, Math.sin(time * 3.8 + fx0 * 2.1) * 0.14 * (fx0 / 2.1));
      }
      fp.needsUpdate = true;
    }
    for (const tg of targets) {
      if (tg.downTimer > 0) {
        tg.downTimer -= dt;
        tg.group.rotation.x += (-1.38 - tg.group.rotation.x) * Math.min(1, dt * 14);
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
