import * as THREE from 'three';
import { createArchitecture, GROUND_Y } from './architecture.js';
import { populateCityGround } from './cityProps.js';

export const WORLD_HALF = 2000;
export const CHUNK_SIZE = 200;

export const SUPERBASE = {
  cx: -1350, cz: 1250,
  minX: -1520, maxX: -1180, minZ: 1140, maxZ: 1360,
  spawnX: -1435, spawnZ: 1292,
  helipadX: -1260, helipadZ: 1176,
  gateX: -1180, gateZ: 1265,
  repairX: -1250, repairZ: 1280
};

export function isInSuperbase(x, z, pad = 0) {
  return x >= SUPERBASE.minX - pad && x <= SUPERBASE.maxX + pad && z >= SUPERBASE.minZ - pad && z <= SUPERBASE.maxZ + pad;
}

export function roadCenterX() { return 36; }
export function riverCenterZ(x) { return -210 + Math.sin(x * 0.0025) * 95; }

export const BRIDGES = [
  { name: 'West Valley', x: -1280, z: riverCenterZ(-1280), halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Samarra',     x: -480,  z: riverCenterZ(-480),  halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Baqubah Hwy', x: 420,   z: riverCenterZ(420),   halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Khanaqin',    x: 1380,  z: riverCenterZ(1380),  halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true }
];

const SECTOR_SPECS = [
  { id: '01', name: 'QALAT GATE',   biome: 'desert',   x: -720,  z: 1180,  gateSide: 'S', gold: false, major: false },
  { id: '02', name: 'AL-SHATRA',    biome: 'desert',   x: -120,  z: 1220,  gateSide: 'S', gold: false, major: false },
  { id: '03', name: 'UMM QASR',     biome: 'desert',   x: 560,   z: 1280,  gateSide: 'W', gold: true,  major: false },
  { id: '04', name: 'JABAL PASS',   biome: 'mountain', x: 1280,  z: 1150,  gateSide: 'W', gold: false, major: false },
  { id: '05', name: 'AL-KUT',       biome: 'desert',   x: -1360, z: 480,   gateSide: 'S', gold: false, major: false },
  { id: '06', name: 'AL-FALLUJAH',  biome: 'desert',   x: -620,  z: 440,   gateSide: 'S', gold: false, major: false },
  { id: '07', name: 'AL-KESTREL',   biome: 'desert',   x: 260,   z: 360,   gateSide: 'S', gold: true,  major: true  },
  { id: '08', name: 'DARBAND PASS', biome: 'mountain', x: 1160,  z: 380,   gateSide: 'S', gold: false, major: false },
  { id: '09', name: 'AL-RAMADI',    biome: 'river',    x: -1280, z: -390,  gateSide: 'S', gold: false, major: false },
  { id: '10', name: 'SAMARRA',      biome: 'river',    x: -480,  z: -490,  gateSide: 'S', gold: true,  major: false },
  { id: '11', name: 'BAQUBAH',      biome: 'river',    x: 420,   z: -340,  gateSide: 'S', gold: false, major: false },
  { id: '12', name: 'KHANAQIN',     biome: 'river',    x: 1380,  z: -430,  gateSide: 'S', gold: false, major: false },
  { id: '13', name: 'SINJAR',       biome: 'mountain', x: -1180, z: -1080, gateSide: 'S', gold: false, major: false },
  { id: '14', name: 'TIKRIT',       biome: 'mountain', x: -140,  z: -1140, gateSide: 'S', gold: true,  major: true  },
  { id: '15', name: 'MOSUL NORTH',  biome: 'mountain', x: 1120,  z: -1180, gateSide: 'S', gold: false, major: false }
];

export const SECTORS = SECTOR_SPECS.map((s) => {
  const gx = s.gateSide === 'W' ? s.x - 112 : s.x;
  const gz = s.gateSide === 'S' ? s.z + 106 : s.z;
  return {
    id: s.id, name: s.name, biome: s.biome, isMajor: s.major, gold: s.gold,
    x: s.x, z: s.z, fx: s.x + 12, fz: s.z - 12,
    capR: s.major ? 92 : 76, flatR: s.major ? 175 : 148,
    initCap: -1.0, initOwner: -1,
    crate: [s.x - 12, s.z + 12],
    gateNodeId: 'SEC_' + s.id, gateX: gx, gateZ: gz,
    lz: { x: s.x + 37, z: s.z + 18, y: GROUND_Y + 6.76 },
    covers: [
      [s.x - 11, s.z - 11], [s.x + 11, s.z + 11],
      [s.x - 42, s.z + 14], [s.x + 42, s.z - 14],
      [s.x - 14, s.z - 42], [s.x + 14, s.z + 42]
    ]
  };
});

export const ROAD_NODES = {
  SB_POOL:  { x: -1285, z: 1275, internal: true },
  SB_APRON: { x: -1225, z: 1265, internal: true },
  SB_GATE:  { x: -1145, z: 1265 },
  J_SW:     { x: -1010, z: 1265 },
  J_S1:     { x: -420,  z: 1295 },
  J_S2:     { x: 240,   z: 1280 },
  J_SE:     { x: 930,   z: 1220 },
  J_W1:     { x: -1340, z: 880 },
  J_W2:     { x: -1320, z: 120 },
  J_CW1:    { x: -580,  z: 860 },
  J_CW2:    { x: -540,  z: 80 },
  J_CE1:    { x: 250,   z: 840 },
  J_CE2:    { x: 360,   z: 40 },
  J_E1:     { x: 1220,  z: 800 },
  J_E2:     { x: 1320,  z: 40 },
  J_MID_W:  { x: -990,  z: 460 },
  J_MID_C:  { x: -180,  z: 400 },
  J_MID_E:  { x: 720,   z: 370 },
  J_RV_W:   { x: -880,  z: -440 },
  J_RV_E:   { x: 900,   z: -380 },
  J_NW1:    { x: -1230, z: -740 },
  J_N1:     { x: -320,  z: -820 },
  J_N2:     { x: 140,   z: -740 },
  J_NE1:    { x: 1260,  z: -800 },
  J_N_W:    { x: -660,  z: -1120 },
  J_N_E:    { x: 490,   z: -1160 },
  BR0_S:    { x: -1280, z: riverCenterZ(-1280) + 34 },
  BR0_N:    { x: -1280, z: riverCenterZ(-1280) - 34 },
  BR1_S:    { x: -480,  z: riverCenterZ(-480) + 34 },
  BR1_N:    { x: -480,  z: riverCenterZ(-480) - 34 },
  BR2_S:    { x: 420,   z: riverCenterZ(420) + 34 },
  BR2_N:    { x: 420,   z: riverCenterZ(420) - 34 },
  BR3_S:    { x: 1380,  z: riverCenterZ(1380) + 34 },
  BR3_N:    { x: 1380,  z: riverCenterZ(1380) - 34 }
};
for (const s of SECTORS) {
  ROAD_NODES[s.gateNodeId] = { x: s.gateX, z: s.gateZ };
  ROAD_NODES['CTR_' + s.id] = { x: s.x, z: s.z, internal: true };
}

export const ROAD_EDGES = [
  ['SB_POOL', 'SB_APRON', 4.5, 1], ['SB_APRON', 'SB_GATE', 5.0, 1],
  ['SB_GATE', 'J_SW', 5.0, 1], ['J_SW', 'SEC_01', 5.0, 1],
  ['SEC_01', 'J_S1', 5.0, 1], ['J_S1', 'SEC_02', 5.0, 1],
  ['SEC_02', 'J_S2', 5.0, 1], ['J_S2', 'SEC_03', 5.0, 1],
  ['SEC_03', 'J_SE', 4.8, 1], ['J_SE', 'SEC_04', 4.6, 1],

  ['J_SW', 'J_W1', 4.6, 1], ['J_W1', 'SEC_05', 4.6, 1],
  ['SEC_05', 'J_W2', 4.4, 1], ['J_W2', 'BR0_S', 4.4, 1],
  ['BR0_S', 'BR0_N', 4.2, 1], ['BR0_N', 'SEC_09', 4.4, 1],
  ['SEC_09', 'J_NW1', 4.2, 1], ['J_NW1', 'SEC_13', 4.2, 1],

  ['J_S1', 'J_CW1', 4.4, 1], ['J_CW1', 'SEC_06', 4.4, 1],
  ['SEC_06', 'J_CW2', 4.4, 1], ['J_CW2', 'BR1_S', 4.4, 1],
  ['BR1_S', 'BR1_N', 4.2, 1], ['BR1_N', 'SEC_10', 4.4, 1],
  ['SEC_10', 'J_N1', 4.4, 1], ['J_N1', 'SEC_14', 4.6, 1],

  ['J_S2', 'J_CE1', 5.0, 1], ['J_CE1', 'SEC_07', 5.0, 1],
  ['SEC_07', 'J_CE2', 4.8, 1], ['J_CE2', 'BR2_S', 4.6, 1],
  ['BR2_S', 'BR2_N', 4.2, 1], ['BR2_N', 'SEC_11', 4.6, 1],
  ['SEC_11', 'J_N2', 4.4, 1], ['J_N2', 'SEC_14', 4.6, 1],

  ['SEC_04', 'J_E1', 4.4, 1], ['J_E1', 'SEC_08', 4.4, 1],
  ['SEC_08', 'J_E2', 4.2, 1], ['J_E2', 'BR3_S', 4.2, 1],
  ['BR3_S', 'BR3_N', 4.2, 1], ['BR3_N', 'SEC_12', 4.2, 1],
  ['SEC_12', 'J_NE1', 4.2, 1], ['J_NE1', 'SEC_15', 4.2, 1],

  ['SEC_05', 'J_MID_W', 4.2, 1], ['J_MID_W', 'SEC_06', 4.2, 1],
  ['SEC_06', 'J_MID_C', 4.4, 1], ['J_MID_C', 'SEC_07', 4.6, 1],
  ['SEC_07', 'J_MID_E', 4.4, 1], ['J_MID_E', 'SEC_08', 4.2, 1],

  ['SEC_09', 'J_RV_W', 4.0, 0], ['J_RV_W', 'SEC_10', 4.0, 0],
  ['SEC_11', 'J_RV_E', 4.0, 0], ['J_RV_E', 'SEC_12', 4.0, 0],
  ['SEC_13', 'J_N_W', 4.2, 1], ['J_N_W', 'SEC_14', 4.4, 1],
  ['SEC_14', 'J_N_E', 4.4, 1], ['J_N_E', 'SEC_15', 4.2, 1]
];

export const ROADS = [];
const ROAD_ADJ = new Map();
function addAdj(u, v, cost) {
  let a = ROAD_ADJ.get(u); if (!a) { a = []; ROAD_ADJ.set(u, a); } a.push([v, cost]);
}
for (const [idA, idB, hw, paved] of ROAD_EDGES) {
  const a = ROAD_NODES[idA], b = ROAD_NODES[idB];
  ROADS.push([a.x, a.z, b.x, b.z, hw, paved]);
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  addAdj(idA, idB, dist);
  addAdj(idB, idA, dist);
}

// Multi-block 4x4 street grid inside every one of the 15 cities (streets at +-106, +-54, 0 along X and +-98, +-50, 0 along Z)
for (const s of SECTORS) {
  for (const dz of [-98, -50, 0, 50, 98]) ROADS.push([s.x - 108, s.z + dz, s.x + 108, s.z + dz, dz === 0 ? 4.4 : 3.6, 1]);
  for (const dx of [-106, -54, 0, 54, 106]) ROADS.push([s.x + dx, s.z - 100, s.x + dx, s.z + 100, dx === 0 ? 4.4 : 3.6, 1]);
  ROADS.push([s.gateX, s.gateZ, s.x, s.z, 4.4, 1]);
}

export function findRoadPath(startX, startZ, targetSector) {
  if (!targetSector) return [];
  const prefix = [];
  let startId = null;

  if (isInSuperbase(startX, startZ, 10)) {
    if (startX < -1235) prefix.push([-1235, 1270]);
    prefix.push([-1194, 1258], [-1166, 1272], [-1145, 1265]);
    startId = 'SB_GATE';
  } else {
    let bestD = 1e9;
    for (const id of Object.keys(ROAD_NODES)) {
      const n = ROAD_NODES[id];
      if (n.internal) continue;
      const d = Math.hypot(n.x - startX, n.z - startZ);
      if (d < bestD) { bestD = d; startId = id; }
    }
  }

  const endId = targetSector.gateNodeId;
  const dist = new Map(), prev = new Map(), visited = new Set();
  for (const id of Object.keys(ROAD_NODES)) dist.set(id, 1e9);
  dist.set(startId, 0);
  const queue = [startId];

  while (queue.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < queue.length; i++) if (dist.get(queue[i]) < dist.get(queue[bestIdx])) bestIdx = i;
    const u = queue.splice(bestIdx, 1)[0];
    if (u === endId) break;
    if (visited.has(u)) continue;
    visited.add(u);
    const nbrs = ROAD_ADJ.get(u);
    if (!nbrs) continue;
    for (let i = 0; i < nbrs.length; i++) {
      const [v, w] = nbrs[i];
      if (visited.has(v)) continue;
      const alt = dist.get(u) + w;
      if (alt < dist.get(v)) { dist.set(v, alt); prev.set(v, u); queue.push(v); }
    }
  }

  const chain = [];
  let cur = endId;
  while (cur) {
    const n = ROAD_NODES[cur];
    chain.unshift([n.x, n.z]);
    if (cur === startId) break;
    cur = prev.get(cur);
  }
  const out = [...prefix];
  for (const pt of chain) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 2.5) out.push(pt);
  }
  if (out.length === 0) out.push([targetSector.gateX, targetSector.gateZ]);
  return out;
}

function projSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  const cx = ax + vx * t, cz = az + vz * t;
  return [Math.hypot(px - cx, pz - cz), cx, cz];
}

export function getRoadInfo(x, z) {
  let bestD = 999, paved = 0, hw = 4.0;
  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    if (x < Math.min(r[0], r[2]) - 12 || x > Math.max(r[0], r[2]) + 12 || z < Math.min(r[1], r[3]) - 12 || z > Math.max(r[1], r[3]) + 12) continue;
    const [d] = projSeg(x, z, r[0], r[1], r[2], r[3]);
    if (d < r[4] + 2.8 && d < bestD) { bestD = d; paved = r[5]; hw = r[4]; }
  }
  return [bestD, paved, hw];
}

const RIDGES = [
  [-1550, -900, 280, 220, 44], [-860, -1080, 220, 200, 46], [-480, -1120, 190, 220, 42],
  [220, -1140, 210, 200, 48],  [780, -1120, 240, 220, 52],  [1520, -1020, 250, 260, 54],
  [1480, 740, 240, 280, 44],   [860, 760, 220, 200, 34],    [1560, 20, 220, 260, 42],
  [-860, 760, 220, 180, 24],   [-180, 820, 220, 180, 26],   [-1580, 20, 200, 240, 30]
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getTerrainHeight(x, z) {
  let h = GROUND_Y;
  let relief = (Math.sin(x * 0.0065) * Math.cos(z * 0.0058) + 1) * 1.4;
  for (let i = 0; i < RIDGES.length; i++) {
    const [rx, rz, rw, rd, rh] = RIDGES[i];
    const dx = (x - rx) / rw, dz = (z - rz) / rd;
    const d2 = dx * dx + dz * dz;
    if (d2 < 1.0) {
      const m = 1.0 - d2;
      const crag = 0.85 + 0.15 * Math.sin(x * 0.032 + z * 0.028);
      relief = Math.max(relief, m * m * rh * crag);
    }
  }

  let flatKeep = 1.0;
  if (x > SUPERBASE.minX - 90 && x < SUPERBASE.maxX + 90 && z > SUPERBASE.minZ - 90 && z < SUPERBASE.maxZ + 90) {
    const dx = Math.max(0, Math.max(SUPERBASE.minX - 24 - x, x - (SUPERBASE.maxX + 24)));
    const dz = Math.max(0, Math.max(SUPERBASE.minZ - 24 - z, z - (SUPERBASE.maxZ + 24)));
    flatKeep = Math.min(flatKeep, smoothstep(0, 65, Math.hypot(dx, dz)));
  }
  if (flatKeep > 0.001) {
    for (let i = 0; i < SECTORS.length; i++) {
      const s = SECTORS[i];
      if (Math.abs(x - s.x) > s.flatR + 60 || Math.abs(z - s.z) > s.flatR + 60) continue;
      const d = Math.hypot(x - s.x, z - s.z);
      if (d < s.flatR + 55) flatKeep = Math.min(flatKeep, smoothstep(s.flatR, s.flatR + 55, d));
    }
  }
  if (flatKeep > 0.001) {
    for (let i = 0; i < ROADS.length; i++) {
      const r = ROADS[i];
      if (x < Math.min(r[0], r[2]) - 58 || x > Math.max(r[0], r[2]) + 58 || z < Math.min(r[1], r[3]) - 58 || z > Math.max(r[1], r[3]) + 58) continue;
      const [d] = projSeg(x, z, r[0], r[1], r[2], r[3]);
      const pad = r[4] + 10;
      if (d < pad + 44) flatKeep = Math.min(flatKeep, smoothstep(pad, pad + 44, d));
    }
  }
  h += relief * flatKeep;

  const rDist = Math.abs(z - riverCenterZ(x));
  if (rDist < 22) {
    const t = smoothstep(22, 12, rDist);
    h = h * (1 - t) + (-1.85) * t;
  }

  const edgeD = Math.max(Math.abs(x), Math.abs(z));
  if (edgeD > 1830) {
    const rim = (edgeD - 1830) / 170;
    h += rim * rim * 48 + Math.sin(x * 0.015 + z * 0.012) * 7 * Math.min(1, rim);
  }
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

export const CITY_GARRISONS = [];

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
    if (Math.abs(cz - riverCenterZ(cx)) < 19.5) { openStrip = false; continue; }
    pos.push(cx - nx * halfW, GROUND_Y + yOff, cz - nz * halfW, cx + nx * halfW, GROUND_Y + yOff, cz + nz * halfW);
    const vCoord = d / 14; uvs.push(0, vCoord, 1, vCoord);
    if (openStrip) idx.push(vIdx - 2, vIdx, vIdx - 1, vIdx - 1, vIdx, vIdx + 1);
    vIdx += 2; openStrip = true;
  }
  if (idx.length === 0) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx); geo.computeVertexNormals(); parent.add(new THREE.Mesh(geo, mat));
}

export function buildWorld(scene, dayNight = null) {
  const colliders = [], targets = [], sectorFlags = [], supplySpots = [];
  const uTime = { value: 0 };

  scene.background = new THREE.Color(0xd2c8b0);
  scene.fog = new THREE.FogExp2(0xd2c8b0, 0.0020);

  // Sphere radius 480 stays strictly inside camera.far (620/700/820) so it never clips around the crosshair!
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(480, 22, 12), new THREE.MeshBasicMaterial({ map: makeIraqSkyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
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
  const matPadPaint = new THREE.MeshBasicMaterial({ color: 0xb89c4a });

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
  function addWreck(p, x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, GROUND_Y, z); g.rotation.y = ry;
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 3.8), M.rust); h.position.y = 0.42;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 1.8), M.carDark); cab.position.set(0, 1.02, 0.1);
    g.add(h, cab); g.userData.dynamic = true; p.add(g); arch.addAO(p, x, z, 3.4, 4.8);
    colliders.push({ minX: x - 1.3, maxX: x + 1.3, minY: GROUND_Y, maxY: GROUND_Y + 1.4, minZ: z - 1.8, maxZ: z + 1.8, hard: true });
  }
  function addGroundPad(p, cx, cz, w, d, mat) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    pl.rotation.x = -Math.PI / 2; pl.position.set(cx, GROUND_Y + 0.05, cz);
    p.add(pl);
  }

  const smokePuffs = [], smkGeo = new THREE.DodecahedronGeometry(1.6, 0), sMat = new THREE.MeshBasicMaterial({ color: 0x262421, transparent: true, opacity: 0.42, depthWrite: false });
  for (let i = 0; i < SECTORS.length; i += 2) {
    const s = SECTORS[i];
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(smkGeo, sMat.clone()); scene.add(m);
      smokePuffs.push({ mesh: m, sx: s.x + 28, sz: s.z - 28, y0: GROUND_Y + 1.6, scale: 1.0, phase: k * 0.33 });
    }
  }

  const dCnt = 72, dPos = new Float32Array(dCnt * 3);
  for (let i = 0; i < dCnt; i++) { dPos[i * 3] = (hash2(i, 1.1) - 0.5) * 60; dPos[i * 3 + 1] = GROUND_Y + 0.6 + hash2(i, 5.2) * 10; dPos[i * 3 + 2] = (hash2(i, 8.7) - 0.5) * 60; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xebdcb8, size: 0.24, transparent: true, opacity: 0.48, depthWrite: false }));
  scene.add(dustPts);

  // =========================================================================
  // 1. CONSOLIDATED SOUTHWEST SUPERBASE (X: -1350, Z: +1250)
  // =========================================================================
  const gBase = new THREE.Group();
  const bx0 = SUPERBASE.minX, bx1 = SUPERBASE.maxX, bz0 = SUPERBASE.minZ, bz1 = SUPERBASE.maxZ;

  addGroundPad(gBase, -1365, 1208, 260, 20, M.concDark);
  addGroundPad(gBase, -1350, 1184, 270, 28, M.conc);
  addGroundPad(gBase, -1275, 1282, 125, 62, M.concDark);
  addGroundPad(gBase, -1435, 1292, 66,  42, M.conc);

  for (let rx = -1488; rx <= -1242; rx += 16) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.6), matStripe);
    dash.rotation.x = -Math.PI / 2; dash.position.set(rx, GROUND_Y + 0.08, 1208); gBase.add(dash);
  }
  for (const endX of [-1492, -1238]) {
    for (let kz = 1201; kz <= 1215; kz += 2.8) {
      const pk = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.1), matStripe);
      pk.rotation.x = -Math.PI / 2; pk.position.set(endX, GROUND_Y + 0.08, kz); gBase.add(pk);
    }
  }
  if (dayNight) {
    for (let rx = -1490; rx <= -1240; rx += 35) {
      dayNight.registerLight(rx, GROUND_Y + 0.45, 1198.5, GROUND_Y, true);
      dayNight.registerLight(rx, GROUND_Y + 0.45, 1217.5, GROUND_Y, true);
    }
  }

  arch.addHangar(gBase, -1455, 1164, 15.5, 16, 6.8, false);
  arch.addHangar(gBase, -1425, 1164, 15.5, 16, 6.8, false);
  arch.addControlTower(gBase, -1392, 1166, false);
  arch.addGasStation(gBase, -1345, 1166, 2, false);
  supplySpots.push([-1345, 1170]);

  for (const [px, pz] of [[-1310, 1270], [-1310, 1290], [-1285, 1270], [-1285, 1290]]) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 5.2), matPadPaint);
    pad.rotation.x = -Math.PI / 2; pad.position.set(px, GROUND_Y + 0.075, pz); gBase.add(pad);
  }
  arch.addGasStation(gBase, SUPERBASE.repairX, SUPERBASE.repairZ, 4, false);
  arch.addWarehouse(gBase, -1248, 1304, 12, 14, 5.4, false);
  supplySpots.push([SUPERBASE.repairX, SUPERBASE.repairZ], [SUPERBASE.repairX + 4, SUPERBASE.repairZ]);
  if (dayNight) dayNight.registerLight(SUPERBASE.repairX, GROUND_Y + 4.2, SUPERBASE.repairZ, GROUND_Y, true);

  arch.addTwoStoryCommandBunker(gBase, -1435, 1275);
  arch.addBarracks(gBase, -1470, 1274, 6.4, 10.6, 3.7, false);
  arch.addBarracks(gBase, -1470, 1300, 6.4, 10.6, 3.7, false);
  arch.addWarehouse(gBase, -1412, 1304, 11, 13, 5.0, false);
  arch.addBox(gBase, 1.5, 0.95, 1.2, -1425, GROUND_Y, 1296, M.crate, false, true);
  supplySpots.push([-1425, 1296], [-1412, 1292]);
  if (dayNight) {
    dayNight.registerLight(-1435, GROUND_Y + 3.0, 1281, GROUND_Y, true);
    dayNight.registerLight(-1412, GROUND_Y + 4.2, 1296, GROUND_Y, true);
  }
  addFlag(gBase, -1435, 1286, 0x3b5873);

  arch.addDestructibleBox(gBase, 1.0, 1.05, 8.0, -1482, GROUND_Y, 1338, M.sandbag, 200);
  arch.addBox(gBase, 2.2, 4.2, 14.0, -1370, GROUND_Y, 1338, M.concDark, true, true);
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2c302e, shininess: 30, specular: 0x454a46 });
  for (const [tx, tz] of [[-1457, 1335], [-1432, 1339], [-1407, 1336], [-1382, 1340]]) {
    const pv = new THREE.Group(); pv.position.set(tx, GROUND_Y, tz);
    const po = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), M.wood); po.position.y = 0.47;
    const mat = tMatBase.clone();
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); tr.position.y = 1.25;
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); hd.position.y = 1.82;
    pv.add(po, tr, hd); pv.userData.dynamic = true; gBase.add(pv);
    targets.push({ group: pv, mat, x: tx, y: GROUND_Y, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }

  const hw = 3.2, ht = 1.6;
  arch.addHescoWall(gBase, bx1 - bx0, hw, ht, (bx0 + bx1) * 0.5, GROUND_Y, bz0);
  arch.addHescoWall(gBase, bx1 - bx0, hw, ht, (bx0 + bx1) * 0.5, GROUND_Y, bz1);
  arch.addHescoWall(gBase, ht, hw, bz1 - bz0, bx0, GROUND_Y, (bz0 + bz1) * 0.5);
  arch.addHescoWall(gBase, ht, hw, 1250 - bz0, bx1, GROUND_Y, (bz0 + 1250) * 0.5);
  arch.addHescoWall(gBase, ht, hw, bz1 - 1280, bx1, GROUND_Y, (1280 + bz1) * 0.5);
  arch.addHescoWall(gBase, 2.0, hw, 13, -1194, GROUND_Y, 1275.5);
  arch.addHescoWall(gBase, 2.0, hw, 13, -1166, GROUND_Y, 1254.5);
  arch.addBox(gBase, 2.8, 2.6, 2.8, -1180, GROUND_Y, 1247.5, M.concDark, true, true);

  const baseTowers = [
    [bx0 + 10, bz0 + 10, bx0 - 22, bz0 - 22], [bx1 - 10, bz0 + 10, bx1 + 22, bz0 - 22],
    [bx0 + 10, bz1 - 10, bx0 - 22, bz1 + 22], [bx1 - 10, bz1 - 10, bx1 + 22, bz1 + 22],
    [bx1 - 6,  1245,     bx1 + 28, 1265],     [bx1 - 6,  1285,     bx1 + 28, 1265]
  ];
  for (const [tx, tz, lx, lz] of baseTowers) {
    arch.addGuardTower(gBase, tx, tz);
    if (dayNight) dayNight.registerSearchlight(tx, GROUND_Y + 5.1, tz, lx, GROUND_Y, lz);
  }
  arch.addDistrict(gBase, null, SUPERBASE.cx, SUPERBASE.cz, 9999);

  // =========================================================================
  // 2. 15 EXPANDED MULTI-BLOCK CITIES (HOUSE-BY-HOUSE CLEARABLE URBAN ZONES)
  // =========================================================================
  // Street grid leaves +-106, +-54, 0 (X) and +-98, +-50, 0 (Z) clear.
  // Block centers sit cleanly at cols [-80, -27, +27, +80] x rows [-74, -25, +25, +74]
  const STD_BLOCKS = [
    [-27, -25], [27, -25], [-27, 25], [27, 25],
    [-80, -25], [80, -25], [-80, 25], [80, 25],
    [-27, -74], [27, -74], [-27, 74], [27, 74]
  ];
  const MAJOR_BLOCKS = [
    ...STD_BLOCKS,
    [-80, -74], [80, -74], [-80, 74], [80, 74]
  ];

  for (let idx = 0; idx < SECTORS.length; idx++) {
    const s = SECTORS[idx];
    const blocks = s.isMajor ? MAJOR_BLOCKS : STD_BLOCKS;
    const gCore = new THREE.Group();
    const cityLod = new THREE.Group();
    const roofLookouts = [];
    const indoorGuards = [];
    const compoundGuards = [];

    for (let bi = 0; bi < blocks.length; bi++) {
      const [ox, oz] = blocks[bi];
      const bx = s.x + ox, bz = s.z + oz;
      const bg = new THREE.Group();
      const wm1 = (idx + bi) % 3 === 0 ? M.sandA : ((idx + bi) % 3 === 1 ? M.sandB : M.sandDmg);
      const wm2 = (idx + bi) % 2 === 0 ? M.sandB : M.sandA;
      const role = (bi + idx) % 6;

      if (bi === 1) {
        // NE Center Block: Grand Mosque + Adjacent 2-story Cleric House
        arch.addMosque(bg, bx - 8, bz - 6, s.gold);
        arch.addIraqiHouse(bg, bx + 11, bz + 7, 9.4, 7.2, { stories: 2, doorSouth: false, awning: true, signIdx: 0, wallMat: wm1, seed: bi + idx });
        arch.addBox(cityLod, 14, 5.5, 11, bx - 8, GROUND_Y, bz - 6, M.sandA, false, false);
        arch.addBox(cityLod, 2.8, 19.5, 2.8, bx, GROUND_Y, bz - 9, M.sandA, false, false);
        indoorGuards.push([bx + 12.2, bz + 7, GROUND_Y + 0.14], [bx + 9.8, bz + 7, GROUND_Y + 3.45]);
        roofLookouts.push([bx + 11, bz + 7, GROUND_Y + 6.76]);
      } else if (bi === 3) {
        // SE Center Block: 2-Story House (Verified LZ) + 2nd House + Compound
        arch.addIraqiHouse(bg, bx + 10, bz - 7, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 1, wallMat: wm1, seed: bi });
        arch.addIraqiHouse(bg, bx + 10, bz + 8, 8.8, 6.8, { stories: 1, doorSouth: false, awning: true, signIdx: 3, wallMat: wm2, seed: bi + 1 });
        arch.addIraqiCompound(bg, bx - 10, bz, 15, 14, 1, true, 4, wm2, bi + 2);
        arch.addBox(cityLod, 34, 6.8, 22, bx, GROUND_Y, bz, wm1, false, false);
        indoorGuards.push([bx + 11.2, bz - 7, GROUND_Y + 0.14], [bx + 8.8, bz - 7, GROUND_Y + 3.45]);
        roofLookouts.push([bx + 10, bz - 7, GROUND_Y + 6.76]);
      } else if (role === 0) {
        // Compound + Two Houses
        arch.addIraqiCompound(bg, bx - 9, bz - 5, 16, 14, 2, true, (bi + idx) % 6, wm1, bi);
        arch.addIraqiHouse(bg, bx + 10, bz - 7, 9.0, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: (bi + 2) % 6, wallMat: wm2, seed: bi + 1 });
        arch.addIraqiHouse(bg, bx + 10, bz + 8, 9.4, 7.0, { stories: 2, doorSouth: false, awning: false, signIdx: -1, wallMat: wm1, seed: bi + 2 });
        arch.addBox(cityLod, 32, 6.4, 24, bx, GROUND_Y, bz, wm1, false, false);
        compoundGuards.push([bx - 7, bz + 1]);
        indoorGuards.push([bx + 11.2, bz + 8, GROUND_Y + 0.14], [bx + 8.8, bz + 8, GROUND_Y + 3.45]);
      } else if (role === 1) {
        // 3 Houses Dense Block (1x 2-story + 2x 1-story)
        arch.addIraqiHouse(bg, bx - 10, bz - 7, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 0, wallMat: wm1, seed: bi });
        arch.addIraqiHouse(bg, bx + 10, bz - 7, 8.8, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: 5, wallMat: wm2, seed: bi + 1 });
        arch.addIraqiHouse(bg, bx - 10, bz + 8, 9.0, 6.8, { stories: 1, doorSouth: false, awning: true, signIdx: 3, wallMat: wm2, seed: bi + 2 });
        arch.addIraqiHouse(bg, bx + 10, bz + 8, 8.6, 6.6, { stories: 1, doorSouth: false, damaged: bi % 2 === 1, wallMat: M.sandDmg, seed: bi + 3 });
        arch.addBox(cityLod, 34, 5.8, 24, bx, GROUND_Y, bz, wm2, false, false);
        indoorGuards.push([bx - 8.8, bz - 7, GROUND_Y + 0.14], [bx + 11.2, bz - 7, GROUND_Y + 0.14]);
      } else if (role === 2) {
        // Two Walled Compounds Side-by-Side
        arch.addIraqiCompound(bg, bx - 10, bz, 16, 22, 1, true, (bi + 1) % 6, wm1, bi);
        arch.addIraqiCompound(bg, bx + 10, bz, 16, 22, 2, false, (bi + 4) % 6, wm2, bi + 1);
        arch.addBox(cityLod, 34, 6.0, 22, bx, GROUND_Y, bz, wm1, false, false);
        compoundGuards.push([bx - 8, bz + 6], [bx + 12, bz - 6]);
      } else if (role === 3) {
        // Warehouse / Fuel Depot + Guard House
        arch.addWarehouse(bg, bx - 9, bz, 13, 17, 5.6, true);
        if (bi === 5 || bi === 10) arch.addGasStation(bg, bx + 10, bz - 5, 2, true);
        else arch.addIraqiHouse(bg, bx + 10, bz + 4, 9.2, 7.0, { stories: 2, doorSouth: true, awning: true, signIdx: 4, wallMat: wm1, seed: bi });
        arch.addBox(cityLod, 32, 5.8, 20, bx, GROUND_Y, bz, M.steel, false, false);
        indoorGuards.push([bx - 9, bz + 2, GROUND_Y + 0.14]);
      } else if (role === 4) {
        // Military Command Bunker + Garrison Compound
        if (s.biome === 'mountain' || bi === 0) arch.addCommandBunker(bg, bx - 9, bz - 5);
        else arch.addIraqiHouse(bg, bx - 9, bz - 5, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 2, wallMat: wm1, seed: bi });
        arch.addIraqiCompound(bg, bx + 10, bz + 3, 16, 15, 1, false, 0, wm2, bi + 1);
        arch.addBox(cityLod, 32, 5.6, 22, bx, GROUND_Y, bz, wm2, false, false);
        indoorGuards.push([bx + 11.2, bz + 5, GROUND_Y + 0.14]);
      } else {
        // Corner Market Block + Mosque (in Major Cities) or Wreck + 2-Story House
        if (s.isMajor && bi === 12) arch.addMosque(bg, bx - 8, bz, !s.gold);
        else arch.addIraqiHouse(bg, bx - 10, bz - 5, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 0, wallMat: wm1, seed: bi });
        arch.addIraqiHouse(bg, bx + 10, bz - 6, 8.8, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: 1, wallMat: wm2, seed: bi + 1 });
        addWreck(bg, bx + 8, bz + 10, 0.4 + bi * 0.5);
        arch.addBox(cityLod, 32, 6.4, 22, bx, GROUND_Y, bz, wm1, false, false);
        indoorGuards.push([bx - 8.8, bz - 5, GROUND_Y + 0.14], [bx - 11.2, bz - 5, GROUND_Y + 3.45]);
      }

      if (dayNight && bi % 3 === 0) dayNight.registerLight(bx, GROUND_Y + 4.4, bz + 16, GROUND_Y, true);
      arch.addDistrict(bg, null, bx, bz, 250);
    }

    // Central Plaza Flag, Supply Crate, Covers & City-Level Low-Poly Skyline LOD
    for (const [cx, cz] of s.covers) {
      arch.addDestructibleBox(gCore, 3.2, 1.0, 0.68, cx, GROUND_Y, cz, (cx + cz) % 2 === 0 ? M.sandbag : M.conc, 130);
    }
    arch.addBox(gCore, 1.4, 0.95, 1.1, s.crate[0], GROUND_Y, s.crate[1], M.crate, false, true);
    supplySpots.push(s.crate);
    addFlag(gCore, s.fx, s.fz, 0x7d3830);
    arch.addDistrict(gCore, cityLod, s.x, s.z, 260);

    // Rich Multi-Block Garrisons: Street Patrols + Indoor House Defenders + Compound Guards + Rooftop Lookouts
    CITY_GARRISONS.push(
      { sec: idx, pts: [[s.x - 2, s.z - 65], [s.x - 2, s.z + 65], [s.x + 2, s.z + 20]] },
      { sec: idx, pts: [[s.x - 65, s.z + 2], [s.x + 65, s.z + 2], [s.x + 20, s.z - 2]] },
      { sec: idx, pts: [[s.x - 54, s.z - 45], [s.x - 54, s.z + 45]] },
      { sec: idx, pts: [[s.x + 54, s.z - 45], [s.x + 54, s.z + 45]] }
    );
    // Pick up to 2 rooftop lookouts, 5 indoor house guards, and 2 compound courtyard defenders
    for (let r = 0; r < Math.min(2, roofLookouts.length); r++) {
      CITY_GARRISONS.push({ sec: idx, pts: [roofLookouts[r]] });
    }
    const maxIndoor = s.isMajor ? 7 : 5;
    for (let g = 0; g < Math.min(maxIndoor, indoorGuards.length); g++) {
      CITY_GARRISONS.push({ sec: idx, pts: [indoorGuards[g]] });
    }
    for (let c = 0; c < Math.min(2, compoundGuards.length); c++) {
      const [cgx, cgz] = compoundGuards[c];
      CITY_GARRISONS.push({ sec: idx, pts: [[cgx - 1.5, cgz], [cgx + 1.5, cgz]] });
    }
  }

  // =========================================================================
  // 3. WATER & BRIDGES
  // =========================================================================
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x3b5c62, specular: 0xb0c2bc, shininess: 48, transparent: true, opacity: 0.86 });
  const rGeo = new THREE.PlaneGeometry(4000, 28, 96, 1); rGeo.rotateX(-Math.PI / 2);
  const rPos = rGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) { const wx = rPos.getX(i); rPos.setZ(i, rPos.getZ(i) + riverCenterZ(wx)); rPos.setY(i, -0.2); }
  rGeo.computeVertexNormals(); scene.add(new THREE.Mesh(rGeo, riverMat));

  for (const b of BRIDGES) {
    const bm = b.paved ? M.conc : M.wood, dl = (b.halfL - 6) * 2;
    arch.addBox(scene, b.halfW * 2, 0.35, dl, b.x, b.deckY - 0.35, b.z, bm, b.paved, false);
    for (const sgn of [-1, 1]) {
      const rm = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2, 0.25, 7.6), bm);
      rm.position.set(b.x, (b.deckY + GROUND_Y) * 0.5 - 0.12, b.z + sgn * (b.halfL - 2.5));
      rm.rotation.x = sgn * 0.032; scene.add(rm);
    }
    arch.addBox(scene, 0.35, 0.72, dl, b.x - b.halfW + 0.15, b.deckY, b.z, b.paved ? M.concDark : M.wood, true, false);
    arch.addBox(scene, 0.35, 0.72, dl, b.x + b.halfW - 0.15, b.deckY, b.z, b.paved ? M.concDark : M.wood, true, false);
  }

  const cityGround = populateCityGround(scene, arch, colliders, ROADS, SECTORS, dayNight, SUPERBASE);

  // =========================================================================
  // 4. CHUNK STREAMING (TERRAIN, DESERT PALMS, SCRUB, ROCKS)
  // =========================================================================
  const chunks = new Map(), dummy = new THREE.Object3D();
  const scrubGeo = new THREE.PlaneGeometry(1.15, 0.72); scrubGeo.translate(0, 0.34, 0);
  const rockGeo = new THREE.DodecahedronGeometry(1.05, 1);

  function inCityOrBase(x, z) {
    if (isInSuperbase(x, z, 20)) return true;
    for (let i = 0; i < SECTORS.length; i++) {
      const s = SECTORS[i];
      if (Math.hypot(x - s.x, z - s.z) < s.flatR) return true;
    }
    return false;
  }

  function buildChunk(cx, cz) {
    const grp = new THREE.Group(), ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const hSample = getTerrainHeight(ox, oz);
    const nearEdge = Math.max(Math.abs(ox), Math.abs(oz)) > 1650;
    const nearWater = Math.abs(oz - riverCenterZ(ox)) < 150;
    const nearMtn = hSample > GROUND_Y + 2.5 || getTerrainHeight(ox + 90, oz) > GROUND_Y + 4 || getTerrainHeight(ox, oz + 90) > GROUND_Y + 4;
    const segs = (nearEdge || nearWater || nearMtn) ? 14 : 5;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz, h = getTerrainHeight(wx, wz), n = (hash2(wx * 0.07, wz * 0.07) - 0.5) * 0.05;
      pos.setY(i, h);
      const nearRiv = Math.max(0, 1 - Math.abs(wz - riverCenterZ(wx)) / 65);
      c.setRGB(0.66 + n, 0.58 + n, 0.43 + n).lerp(new THREE.Color(0x555c3c), nearRiv * 0.65);
      if (h < -0.4) c.setRGB(0.36 + n, 0.30 + n, 0.22 + n);
      else if (h > 8) {
        const mt = Math.min(1, (h - 8) / 30);
        c.lerp(new THREE.Color(0x7a654a), mt * 0.72);
      }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.position.set(ox, 0, oz); grp.add(mesh);

    const palms = [], maxPalms = nearWater ? 44 : 16;
    for (let i = 0; i < maxPalms * 4 && palms.length < maxPalms; i++) {
      const wx = ox + (hash2(cx * 29 + i * 1.9, cz * 17 + 3.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx * 13 + i * 2.7, cz * 31 + 7.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wx) > WORLD_HALF - 180 || Math.abs(wz) > WORLD_HALF - 180) continue;
      if (Math.abs(wz - riverCenterZ(wx)) < 17) continue;
      const th = getTerrainHeight(wx, wz);
      if (th > GROUND_Y + 4.5 || th < GROUND_Y - 0.2) continue;
      if (inCityOrBase(wx, wz) || getRoadInfo(wx, wz)[0] < 9.5) continue;
      palms.push([wx, th, wz, 0.78 + hash2(wx, wz) * 0.55]);
    }
    if (palms.length > 0) {
      const pt = new THREE.InstancedMesh(arch.palmGeos.trunk, M.palmBark, palms.length), pf = new THREE.InstancedMesh(arch.palmGeos.fronds, M.palmFrond, palms.length);
      for (let i = 0; i < palms.length; i++) {
        const [wx, wy, wz, s] = palms[i], rot = hash2(wx, wz) * Math.PI * 2, lean = (hash2(wz, wx) - 0.5) * 0.14;
        dummy.position.set(wx, wy, wz); dummy.rotation.set(lean, rot, lean * 0.6); dummy.scale.setScalar(s); dummy.updateMatrix();
        pt.setMatrixAt(i, dummy.matrix); pf.setMatrixAt(i, dummy.matrix);
      }
      grp.add(pt, pf);
    }

    const sIM = new THREE.InstancedMesh(scrubGeo, scrubMat, 24);
    for (let i = 0; i < 24; i++) {
      const wx = ox + (hash2(cx * 11 + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 3.7, cz * 9 + 9.4) - 0.5) * CHUNK_SIZE;
      const th = getTerrainHeight(wx, wz);
      if (Math.abs(wz - riverCenterZ(wx)) < 18 || th < GROUND_Y - 0.2 || th > GROUND_Y + 12 || getRoadInfo(wx, wz)[0] < 6.5 || inCityOrBase(wx, wz)) {
        dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01);
      } else {
        const s = 0.8 + hash2(wx, wz) * 1.1; dummy.position.set(wx, th, wz); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.setScalar(s);
      }
      dummy.updateMatrix(); sIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(sIM);

    const rIM = new THREE.InstancedMesh(rockGeo, M.sandDmg, 6);
    for (let i = 0; i < 6; i++) {
      const wx = ox + (hash2(cx * 7 + i * 4.1, cz + 6.3) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 8.2, cz * 5 + 1.9) - 0.5) * CHUNK_SIZE;
      const th = getTerrainHeight(wx, wz);
      if (Math.abs(wz - riverCenterZ(wx)) < 20 || th < GROUND_Y - 0.2 || getRoadInfo(wx, wz)[0] < 7.5 || inCityOrBase(wx, wz)) {
        dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.01);
      } else {
        const s = 0.7 + hash2(wx, wz) * 1.4; dummy.position.set(wx, th + 0.3 * s, wz); dummy.rotation.set(i * 0.4, i * 0.9, 0); dummy.scale.set(s * 1.2, s * 0.65, s);
      }
      dummy.updateMatrix(); rIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(rIM);

    scene.add(grp); return { group: grp, terrainGeo: geo, ox, oz };
  }

  for (let cx = -9; cx <= -5; cx++) for (let cz = 4; cz <= 8; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

  function updateChunks(px, pz) {
    skyDome.position.set(px, 0, pz); dustPts.position.set(px, 0, pz);
    const pcx = Math.round(px / CHUNK_SIZE), pcz = Math.round(pz / CHUNK_SIZE);
    let builtThisFrame = 0;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const cx = pcx + dx, cz = pcz + dz; if (Math.abs(cx) > 10 || Math.abs(cz) > 10) continue;
      const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE, d = Math.hypot(px - ox, pz - oz), k = cx + ',' + cz;
      let ch = chunks.get(k);
      if (!ch && d < 560 && builtThisFrame < 2) { ch = buildChunk(cx, cz); chunks.set(k, ch); builtThisFrame++; }
      if (ch) ch.group.visible = d < 620;
    }
    if (chunks.size > 36) for (const [k, ch] of chunks) if (Math.hypot(px - ch.ox, pz - ch.oz) > 1100) { scene.remove(ch.group); ch.terrainGeo.dispose(); chunks.delete(k); }
    arch.updateDistrictLOD(px, pz);
    if (cityGround && cityGround.update) cityGround.update(px, pz);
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
    flagMesh: sectorFlags[0] ? sectorFlags[0].mesh : null,
    flagPos: { x: SECTORS[0].fx, z: SECTORS[0].fz, baseY: GROUND_Y + 0.25 },
    sectorFlags, supplySpots, sectors: SECTORS, bridges: BRIDGES, roads: ROADS, roadNodes: ROAD_NODES, roadEdges: ROAD_EDGES,
    riverCenterZ, roadCenterX, findRoadPath, getRoadInfo, superbase: SUPERBASE, isInSuperbase,
    doors: arch.doors, windows: arch.windows, destructibles: arch.destructibles,
    walkSurfaces: arch.walkSurfaces, ladders: arch.ladders,
    findNearestDoor: arch.findNearestDoor, toggleDoor: arch.toggleDoor,
    hitWindow: arch.hitWindow, damageStructure: arch.damageStructure,
    getFloorHeight: arch.getFloorHeight, getRoofHeight: arch.getRoofHeight, arch,
    skyDome, dustPts, cityGround
  };
}
