import * as THREE from 'three';
import { createArchitecture, GROUND_Y } from './architecture.js';
import { populateCityGround } from './cityProps.js';

export const WORLD_HALF = 3000;
export const CHUNK_SIZE = 200;

export const SUPERBASE = {
  cx: -2250, cz: 2150,
  minX: -2420, maxX: -2080, minZ: 2040, maxZ: 2260,
  spawnX: -2335, spawnZ: 2192,
  garageX: -2288, garageZ: 2192,
  garageTermX: -2304, garageTermZ: 2196,
  helipadX: -2160, helipadZ: 2076,
  heliTermX: -2176, heliTermZ: 2076,
  gateX: -2080, gateZ: 2165,
  repairX: -2150, repairZ: 2180
};

export function isInSuperbase(x, z, pad = 0) {
  return x >= SUPERBASE.minX - pad && x <= SUPERBASE.maxX + pad && z >= SUPERBASE.minZ - pad && z <= SUPERBASE.maxZ + pad;
}

export function roadCenterX() { return 0; }
export function riverCenterZ(x) { return -260 + Math.sin(x * 0.0018) * 145; }

export const BRIDGES = [
  { name: 'West Valley', x: -2180, z: riverCenterZ(-2180), halfW: 4.8, halfL: 24, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Samarra',     x: -780,  z: riverCenterZ(-780),  halfW: 4.8, halfL: 24, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Baqubah Hwy', x: 660,   z: riverCenterZ(660),   halfW: 4.8, halfL: 24, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Khanaqin',    x: 2160,  z: riverCenterZ(2160),  halfW: 4.8, halfL: 24, deckY: GROUND_Y + 0.24, paved: true }
];

// 25 Cities Across the 6KM Theater (3 Expanded Major Skylines + 12 Full + 10 Compact)
const SECTOR_SPECS = [
  { id: '01', name: 'QALAT GATE',   biome: 'desert',   x: -1150, z: 2120,  gateSide: 'S', gold: false, major: false, compact: false },
  { id: '02', name: 'AL-SHATRA',    biome: 'desert',   x: 120,   z: 2160,  gateSide: 'S', gold: false, major: false, compact: false },
  { id: '03', name: 'UMM QASR',     biome: 'desert',   x: 1380,  z: 2100,  gateSide: 'W', gold: true,  major: false, compact: false },
  { id: '04', name: 'JABAL PASS',   biome: 'mountain', x: 2400,  z: 1850,  gateSide: 'W', gold: false, major: false, compact: false },
  { id: '05', name: 'AL-KUT',       biome: 'desert',   x: -2220, z: 920,   gateSide: 'S', gold: false, major: false, compact: false },
  { id: '06', name: 'AL-FALLUJAH',  biome: 'desert',   x: -1020, z: 880,   gateSide: 'S', gold: false, major: false, compact: false },
  { id: '07', name: 'AL-KESTREL',   biome: 'desert',   x: 280,   z: 820,   gateSide: 'S', gold: true,  major: true,  compact: false },
  { id: '08', name: 'DARBAND PASS', biome: 'mountain', x: 1760,  z: 760,   gateSide: 'S', gold: false, major: false, compact: false },
  { id: '09', name: 'AL-RAMADI',    biome: 'river',    x: -2180, z: -680,  gateSide: 'S', gold: false, major: false, compact: false },
  { id: '10', name: 'SAMARRA',      biome: 'river',    x: -780,  z: -760,  gateSide: 'S', gold: true,  major: false, compact: false },
  { id: '11', name: 'BAQUBAH',      biome: 'river',    x: 660,   z: -620,  gateSide: 'S', gold: false, major: false, compact: false },
  { id: '12', name: 'KHANAQIN',     biome: 'river',    x: 2160,  z: -720,  gateSide: 'S', gold: false, major: false, compact: false },
  { id: '13', name: 'SINJAR',       biome: 'mountain', x: -2080, z: -2100, gateSide: 'S', gold: false, major: false, compact: false },
  { id: '14', name: 'TIKRIT',       biome: 'mountain', x: -160,  z: -2160, gateSide: 'S', gold: true,  major: true,  compact: false },
  { id: '15', name: 'MOSUL NORTH',  biome: 'mountain', x: 1860,  z: -2180, gateSide: 'S', gold: false, major: false, compact: false },
  { id: '16', name: 'AL-ZUBAYR',    biome: 'desert',   x: -540,  z: 2240,  gateSide: 'S', gold: false, major: false, compact: true },
  { id: '17', name: 'AL-AMARAH',    biome: 'desert',   x: 780,   z: 2180,  gateSide: 'S', gold: false, major: false, compact: true },
  { id: '18', name: 'RUTBAH',       biome: 'desert',   x: -1620, z: 1480,  gateSide: 'S', gold: false, major: false, compact: true },
  { id: '19', name: 'HADITHA',      biome: 'desert',   x: -420,  z: 1500,  gateSide: 'S', gold: true,  major: false, compact: true },
  { id: '20', name: 'AL-HAWIJA',    biome: 'desert',   x: 1080,  z: 1480,  gateSide: 'S', gold: false, major: false, compact: true },
  { id: '21', name: 'QAIM WEST',    biome: 'desert',   x: -1620, z: 240,   gateSide: 'S', gold: false, major: false, compact: true },
  { id: '22', name: 'TUZ KHURMATO', biome: 'desert',   x: 1060,  z: 180,   gateSide: 'S', gold: false, major: false, compact: true },
  { id: '23', name: 'TAL AFAR',     biome: 'mountain', x: -1180, z: -1480, gateSide: 'S', gold: false, major: false, compact: true },
  { id: '24', name: 'KIRKUK',       biome: 'mountain', x: 780,   z: -1460, gateSide: 'S', gold: true,  major: true,  compact: false },
  { id: '25', name: 'DUHOK',        biome: 'mountain', x: 1880,  z: -1460, gateSide: 'S', gold: false, major: false, compact: true }
];

export const SMALL_TOWNS = [
  { name: 'ABU GHRAIB',  x: -1580, z: 2140 },
  { name: 'WAQAS',       x: -520,  z: 880  },
  { name: 'SALAH',       x: 980,   z: 800  },
  { name: 'AL-NAJAF',    x: -2180, z: 1520 },
  { name: 'KARBALA',     x: 2160,  z: 1340 },
  { name: 'RIVERBED',    x: -1460, z: -720 },
  { name: 'EAST FORK',   x: 1420,  z: -680 },
  { name: 'NORTH OASIS', x: -500,  z: -1520 },
  { name: 'SHIRQAT',     x: -1100, z: -2120 },
  { name: 'ARBAT',       x: 880,   z: -2160 }
];

export const SECTORS = SECTOR_SPECS.map((s) => {
  const gx = s.gateSide === 'W' ? s.x - (s.major ? 156 : (s.compact ? 82 : 112)) : s.x;
  const gz = s.gateSide === 'S' ? s.z + (s.major ? 152 : (s.compact ? 78 : 106)) : s.z;
  const flatR = s.major ? 228 : (s.compact ? 128 : 168);
  return {
    id: s.id, name: s.name, biome: s.biome, isMajor: s.major, gold: s.gold, compact: s.compact,
    x: s.x, z: s.z, fx: s.x + 12, fz: s.z - 12,
    capR: s.major ? 126 : (s.compact ? 72 : 88),
    flatR,
    flatOuter: flatR + 58,
    flatOuterSq: (flatR + 58) * (flatR + 58),
    flatRSq: flatR * flatR,
    initCap: -1.0, initOwner: -1,
    crate: [s.x - 12, s.z + 12],
    gateNodeId: 'SEC_' + s.id, gateX: gx, gateZ: gz,
    lz: { x: s.x + 37, z: s.z + 18, y: GROUND_Y + 6.76 },
    covers: [
      [s.x - 11, s.z - 11], [s.x + 11, s.z + 11],
      [s.x - 36, s.z + 12], [s.x + 36, s.z - 12],
      [s.x - 12, s.z - 36], [s.x + 12, s.z + 36]
    ]
  };
});

export const ROAD_NODES = {
  SB_POOL:  { x: -2210, z: 2175, internal: true },
  SB_APRON: { x: -2125, z: 2165, internal: true },
  SB_GATE:  { x: -2045, z: 2165 },
  J_SW:     { x: -1780, z: 2165 },
  J_S1:     { x: -520,  z: 2260 },
  J_S2:     { x: 760,   z: 2180 },
  J_SE:     { x: 1960,  z: 2040 },
  J_W1:     { x: -2150, z: 1520 },
  J_W2:     { x: -2180, z: 280 },
  J_CW1:    { x: -940,  z: 1520 },
  J_CW2:    { x: -820,  z: 160 },
  J_CE1:    { x: 320,   z: 1540 },
  J_CE2:    { x: 540,   z: 160 },
  J_E1:     { x: 2120,  z: 1320 },
  J_E2:     { x: 2080,  z: 120 },
  J_MID_W:  { x: -1620, z: 900 },
  J_MID_C:  { x: -380,  z: 860 },
  J_MID_E:  { x: 1020,  z: 790 },
  J_RV_W:   { x: -1480, z: -720 },
  J_RV_E:   { x: 1410,  z: -680 },
  J_NW1:    { x: -2130, z: -1380 },
  J_N1:     { x: -520,  z: -1480 },
  J_N2:     { x: 320,   z: -1380 },
  J_NE1:    { x: 2040,  z: -1450 },
  J_N_W:    { x: -1120, z: -2120 },
  J_N_E:    { x: 860,   z: -2170 },
  BR0_S:    { x: -2180, z: riverCenterZ(-2180) + 38 },
  BR0_N:    { x: -2180, z: riverCenterZ(-2180) - 38 },
  BR1_S:    { x: -780,  z: riverCenterZ(-780) + 38 },
  BR1_N:    { x: -780,  z: riverCenterZ(-780) - 38 },
  BR2_S:    { x: 660,   z: riverCenterZ(660) + 38 },
  BR2_N:    { x: 660,   z: riverCenterZ(660) - 38 },
  BR3_S:    { x: 2160,  z: riverCenterZ(2160) + 38 },
  BR3_N:    { x: 2160,  z: riverCenterZ(2160) - 38 }
};
for (const s of SECTORS) {
  ROAD_NODES[s.gateNodeId] = { x: s.gateX, z: s.gateZ };
  ROAD_NODES['CTR_' + s.id] = { x: s.x, z: s.z, internal: true };
}

export const ROAD_EDGES = [
  ['SB_POOL', 'SB_APRON', 4.6, 1], ['SB_APRON', 'SB_GATE', 5.2, 1],
  ['SB_GATE', 'J_SW', 5.2, 1], ['J_SW', 'SEC_01', 5.2, 1],
  ['SEC_01', 'J_S1', 5.0, 1], ['J_S1', 'SEC_02', 5.0, 1],
  ['SEC_02', 'J_S2', 5.0, 1], ['J_S2', 'SEC_03', 5.0, 1],
  ['SEC_03', 'J_SE', 4.8, 1], ['J_SE', 'SEC_04', 4.6, 1],

  ['J_SW', 'J_W1', 4.6, 1], ['J_W1', 'SEC_05', 4.6, 1],
  ['SEC_05', 'J_W2', 4.4, 1], ['J_W2', 'BR0_S', 4.4, 1],
  ['BR0_S', 'BR0_N', 4.5, 1], ['BR0_N', 'SEC_09', 4.4, 1],
  ['SEC_09', 'J_NW1', 4.2, 1], ['J_NW1', 'SEC_13', 4.2, 1],

  ['J_S1', 'J_CW1', 4.4, 1], ['J_CW1', 'SEC_06', 4.4, 1],
  ['SEC_06', 'J_CW2', 4.4, 1], ['J_CW2', 'BR1_S', 4.4, 1],
  ['BR1_S', 'BR1_N', 4.5, 1], ['BR1_N', 'SEC_10', 4.4, 1],
  ['SEC_10', 'J_N1', 4.4, 1], ['J_N1', 'SEC_14', 4.6, 1],

  ['J_S2', 'J_CE1', 5.0, 1], ['J_CE1', 'SEC_07', 5.0, 1],
  ['SEC_07', 'J_CE2', 4.8, 1], ['J_CE2', 'BR2_S', 4.6, 1],
  ['BR2_S', 'BR2_N', 4.5, 1], ['BR2_N', 'SEC_11', 4.6, 1],
  ['SEC_11', 'J_N2', 4.4, 1], ['J_N2', 'SEC_14', 4.6, 1],

  ['SEC_04', 'J_E1', 4.4, 1], ['J_E1', 'SEC_08', 4.4, 1],
  ['SEC_08', 'J_E2', 4.2, 1], ['J_E2', 'BR3_S', 4.2, 1],
  ['BR3_S', 'BR3_N', 4.5, 1], ['BR3_N', 'SEC_12', 4.2, 1],
  ['SEC_12', 'J_NE1', 4.2, 1], ['J_NE1', 'SEC_15', 4.2, 1],

  ['SEC_05', 'J_MID_W', 4.2, 1], ['J_MID_W', 'SEC_06', 4.2, 1],
  ['SEC_06', 'J_MID_C', 4.4, 1], ['J_MID_C', 'SEC_07', 4.6, 1],
  ['SEC_07', 'J_MID_E', 4.4, 1], ['J_MID_E', 'SEC_08', 4.2, 1],

  ['SEC_09', 'J_RV_W', 4.0, 0], ['J_RV_W', 'SEC_10', 4.0, 0],
  ['SEC_11', 'J_RV_E', 4.0, 0], ['J_RV_E', 'SEC_12', 4.0, 0],
  ['SEC_13', 'J_N_W', 4.2, 1], ['J_N_W', 'SEC_14', 4.4, 1],
  ['SEC_14', 'J_N_E', 4.4, 1], ['J_N_E', 'SEC_15', 4.2, 1],

  ['SEC_16', 'J_S1', 4.4, 1], ['SEC_17', 'J_S2', 4.4, 1],
  ['SEC_18', 'J_W1', 4.0, 1], ['SEC_18', 'J_MID_W', 4.0, 0],
  ['SEC_19', 'J_CW1', 4.0, 1], ['SEC_19', 'J_MID_C', 4.0, 0],
  ['SEC_20', 'J_CE1', 4.0, 1], ['SEC_20', 'J_MID_E', 4.0, 0],
  ['SEC_21', 'J_W2', 4.0, 1], ['SEC_21', 'J_CW2', 4.0, 0],
  ['SEC_22', 'J_CE2', 4.0, 1], ['SEC_22', 'J_E2', 4.0, 0],
  ['SEC_23', 'J_NW1', 4.0, 1], ['SEC_23', 'J_N1', 4.0, 1],
  ['SEC_24', 'J_N2', 4.4, 1], ['SEC_24', 'SEC_25', 4.2, 1],
  ['SEC_25', 'J_NE1', 4.2, 1]
];

function makeSegCache(r, extraPad) {
  const vx = r[2] - r[0], vz = r[3] - r[1];
  const l2 = vx * vx + vz * vz || 1;
  const pad = r[4] + extraPad;
  return {
    ax: r[0], az: r[1], bx: r[2], bz: r[3], vx, vz, invL2: 1 / l2,
    hw: r[4], paved: r[5], pad, padSq: pad * pad,
    minX: Math.min(r[0], r[2]) - pad, maxX: Math.max(r[0], r[2]) + pad,
    minZ: Math.min(r[1], r[3]) - pad, maxZ: Math.max(r[1], r[3]) + pad
  };
}

const HIGHWAY_ROADS = [];
const HW_CACHE = [];
export const ROADS = [];
const ROAD_CACHE = [];
const ROAD_GRID = new Map();
const RCELL = 100;
const ROAD_ADJ = new Map();

function addRoadToGrid(seg) {
  const x0 = Math.floor(seg.minX / RCELL), x1 = Math.floor(seg.maxX / RCELL);
  const z0 = Math.floor(seg.minZ / RCELL), z1 = Math.floor(seg.maxZ / RCELL);
  for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
    const k = gx + ',' + gz;
    let arr = ROAD_GRID.get(k);
    if (!arr) { arr = []; ROAD_GRID.set(k, arr); }
    arr.push(seg);
  }
}

function pushRoadSeg(r) {
  ROADS.push(r);
  const sc = makeSegCache(r, 2.8);
  ROAD_CACHE.push(sc);
  addRoadToGrid(sc);
}

function addAdj(u, v, cost) {
  let a = ROAD_ADJ.get(u); if (!a) { a = []; ROAD_ADJ.set(u, a); } a.push([v, cost]);
}

for (const [idA, idB, hw, paved] of ROAD_EDGES) {
  const a = ROAD_NODES[idA], b = ROAD_NODES[idB];
  const r = [a.x, a.z, b.x, b.z, hw, paved];
  pushRoadSeg(r);
  HIGHWAY_ROADS.push(r);
  HW_CACHE.push(makeSegCache(r, 32 + 48));
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  addAdj(idA, idB, dist);
  addAdj(idB, idA, dist);
}

for (const s of SECTORS) {
  if (s.compact) {
    for (const dz of [-50, 0, 50]) pushRoadSeg([s.x - 62, s.z + dz, s.x + 62, s.z + dz, dz === 0 ? 4.2 : 3.4, 1]);
    for (const dx of [-54, 0, 54]) pushRoadSeg([s.x + dx, s.z - 56, s.x + dx, s.z + 56, dx === 0 ? 4.2 : 3.4, 1]);
  } else if (s.isMajor) {
    for (const dz of [-146, -98, -50, 0, 50, 98, 146]) pushRoadSeg([s.x - 156, s.z + dz, s.x + 156, s.z + dz, (dz === 0 || Math.abs(dz) === 146) ? 4.8 : 3.8, 1]);
    for (const dx of [-152, -106, -54, 0, 54, 106, 152]) pushRoadSeg([s.x + dx, s.z - 148, s.x + dx, s.z + 148, (dx === 0 || Math.abs(dx) === 152) ? 4.8 : 3.8, 1]);
  } else {
    for (const dz of [-98, -50, 0, 50, 98]) pushRoadSeg([s.x - 108, s.z + dz, s.x + 108, s.z + dz, dz === 0 ? 4.4 : 3.6, 1]);
    for (const dx of [-106, -54, 0, 54, 106]) pushRoadSeg([s.x + dx, s.z - 100, s.x + dx, s.z + 100, dx === 0 ? 4.4 : 3.6, 1]);
  }
  pushRoadSeg([s.gateX, s.gateZ, s.x, s.z, 4.6, 1]);
}

// ===== STRICT ROAD-CLEARANCE & ALLEYWAY OVERLAP CHECKERS (0 buildings on roads!) =====
function segHitsBox(ax, az, bx, bz, minX, maxX, minZ, maxZ) {
  const dx = bx - ax, dz = bz - az;
  let t0 = 0, t1 = 1;
  if (Math.abs(dx) < 1e-8) {
    if (ax < minX || ax > maxX) return false;
  } else {
    let u0 = (minX - ax) / dx, u1 = (maxX - ax) / dx;
    if (u0 > u1) { const tmp = u0; u0 = u1; u1 = tmp; }
    if (u0 > t0) t0 = u0;
    if (u1 < t1) t1 = u1;
    if (t0 > t1) return false;
  }
  if (Math.abs(dz) < 1e-8) {
    if (az < minZ || az > maxZ) return false;
  } else {
    let u0 = (minZ - az) / dz, u1 = (maxZ - az) / dz;
    if (u0 > u1) { const tmp = u0; u0 = u1; u1 = tmp; }
    if (u0 > t0) t0 = u0;
    if (u1 < t1) t1 = u1;
    if (t0 > t1) return false;
  }
  return true;
}

function isRectClearOfRoads(cx, cz, w, d, pad = 2.6) {
  const hw = w * 0.5, hd = d * 0.5;
  // Keep out of river channel too
  if (Math.abs(cz - riverCenterZ(cx)) - hd < 24) return false;
  const search = Math.max(hw, hd) + pad + 10;
  const gx0 = Math.floor((cx - search) / RCELL), gx1 = Math.floor((cx + search) / RCELL);
  const gz0 = Math.floor((cz - search) / RCELL), gz1 = Math.floor((cz + search) / RCELL);
  for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
    const arr = ROAD_GRID.get(gx + ',' + gz);
    if (!arr) continue;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const r = s.hw + pad;
      if (segHitsBox(s.ax, s.az, s.bx, s.bz, cx - hw - r, cx + hw + r, cz - hd - r, cz + hd + r)) {
        return false;
      }
    }
  }
  return true;
}

function rectOverlapsAny(placed, cx, cz, w, d, gap = 2.2) {
  const hw = w * 0.5 + gap, hd = d * 0.5 + gap;
  for (let i = 0; i < placed.length; i++) {
    const p = placed[i];
    if (Math.abs(cx - p.cx) < hw + p.hw && Math.abs(cz - p.cz) < hd + p.hd) return true;
  }
  return false;
}

function chunkHasRoad(ox, oz) {
  const half = CHUNK_SIZE * 0.5 + 8;
  const gx0 = Math.floor((ox - half) / RCELL), gx1 = Math.floor((ox + half) / RCELL);
  const gz0 = Math.floor((oz - half) / RCELL), gz1 = Math.floor((oz + half) / RCELL);
  for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
    const arr = ROAD_GRID.get(gx + ',' + gz);
    if (!arr) continue;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.maxX >= ox - half && s.minX <= ox + half && s.maxZ >= oz - half && s.minZ <= oz + half) return true;
    }
  }
  return false;
}

function projSegSq(px, pz, s) {
  let t = ((px - s.ax) * s.vx + (pz - s.az) * s.vz) * s.invL2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const dx = px - (s.ax + s.vx * t), dz = pz - (s.az + s.vz * t);
  return dx * dx + dz * dz;
}

function projSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  const cx = ax + vx * t, cz = az + vz * t;
  return [Math.hypot(px - cx, pz - cz), cx, cz, t];
}

function subdividePath(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (out.length === 0) { out.push(p); continue; }
    const prev = out[out.length - 1];
    const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    if (d < 2.5) continue;
    const steps = Math.max(1, Math.ceil(d / 28));
    for (let s = 1; s <= steps; s++) out.push([prev[0] + (p[0] - prev[0]) * (s / steps), prev[1] + (p[1] - prev[1]) * (s / steps)]);
  }
  return out;
}

export function findRoadPath(startX, startZ, target) {
  if (!target) return [];
  const endX = target.gateX !== undefined ? target.gateX : target.x;
  const endZ = target.gateZ !== undefined ? target.gateZ : target.z;
  let endId = target.gateNodeId || null;
  if (!endId) {
    let bestE = 1e9;
    for (const id of Object.keys(ROAD_NODES)) {
      const n = ROAD_NODES[id]; if (n.internal) continue;
      const d = Math.hypot(n.x - endX, n.z - endZ);
      if (d < bestE) { bestE = d; endId = id; }
    }
  }
  const prefix = [];
  let startId = null;
  if (isInSuperbase(startX, startZ, 12)) {
    const gatePts = [[SUPERBASE.cx + 125, SUPERBASE.cz + 20], [SUPERBASE.gateX - 14, SUPERBASE.gateZ - 7], [SUPERBASE.gateX + 14, SUPERBASE.gateZ + 7], [ROAD_NODES.SB_GATE.x, ROAD_NODES.SB_GATE.z]];
    for (const gp of gatePts) if (gp[0] > startX + 2.5) prefix.push(gp);
    startId = 'SB_GATE';
  } else {
    let bestScore = 1e9;
    for (const [idA, idB] of ROAD_EDGES) {
      if (idA.startsWith('SB_') && idA !== 'SB_GATE') continue;
      if (idB.startsWith('SB_') && idB !== 'SB_GATE') continue;
      const a = ROAD_NODES[idA], b = ROAD_NODES[idB];
      const [d] = projSeg(startX, startZ, a.x, a.z, b.x, b.z);
      const dA = Math.hypot(a.x - endX, a.z - endZ), dB = Math.hypot(b.x - endX, b.z - endZ);
      if (d < bestScore) { bestScore = d; startId = dA < dB ? idA : idB; }
    }
    if (!startId) startId = 'SB_GATE';
  }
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
    const nbrs = ROAD_ADJ.get(u); if (!nbrs) continue;
    for (let i = 0; i < nbrs.length; i++) {
      const [v, w] = nbrs[i]; if (visited.has(v)) continue;
      const alt = dist.get(u) + w;
      if (alt < dist.get(v)) { dist.set(v, alt); prev.set(v, u); queue.push(v); }
    }
  }
  const chain = []; let cur = endId;
  while (cur) { const n = ROAD_NODES[cur]; chain.unshift([n.x, n.z]); if (cur === startId) break; cur = prev.get(cur); }
  const raw = [...prefix, ...chain];
  if (raw.length > 0 && target.gateX === undefined && Math.hypot(endX - raw[raw.length - 1][0], endZ - raw[raw.length - 1][1]) > 15) raw.push([endX, endZ]);
  return subdividePath(raw.length > 0 ? raw : [[endX, endZ]]);
}

export function getRoadInfo(x, z) {
  const arr = ROAD_GRID.get(Math.floor(x / RCELL) + ',' + Math.floor(z / RCELL));
  if (!arr) return [999, 0, 4.0];
  let bestD2 = 999 * 999, paved = 0, hw = 4.0;
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    const d2 = projSegSq(x, z, s);
    if (d2 < s.padSq && d2 < bestD2) { bestD2 = d2; paved = s.paved; hw = s.hw; }
  }
  return [bestD2 < 998000 ? Math.sqrt(bestD2) : 999, paved, hw];
}

const RIDGES = [
  [-2500, -1650, 340, 260, 52], [-1450, -1980, 300, 260, 54], [-720, -2100, 260, 280, 48],
  [580, -2120, 300, 260, 56],   [1280, -2060, 300, 260, 58],  [2520, -1820, 340, 300, 62],
  [2560, 1280, 300, 320, 50],   [1460, 1340, 280, 240, 38],   [2580, 40, 280, 320, 46],
  [-1360, 1420, 280, 220, 30],  [-260, 1480, 280, 220, 32],   [-2580, 40, 260, 280, 36]
];
function smoothstep(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

export function getTerrainHeight(x, z) {
  let h = GROUND_Y;
  let relief = (Math.sin(x * 0.0055) * Math.cos(z * 0.0050) + 1) * 1.6;
  for (let i = 0; i < RIDGES.length; i++) {
    const r = RIDGES[i], dx = (x - r[0]) / r[2], dz = (z - r[1]) / r[3], d2 = dx * dx + dz * dz;
    if (d2 < 1.0) { const m = 1.0 - d2; const mh = m * m * r[4] * (0.85 + 0.15 * Math.sin(x * 0.028 + z * 0.025)); if (mh > relief) relief = mh; }
  }
  let flatKeep = 1.0;
  if (x > SUPERBASE.minX - 95 && x < SUPERBASE.maxX + 95 && z > SUPERBASE.minZ - 95 && z < SUPERBASE.maxZ + 95) {
    const dx = Math.max(0, Math.max(SUPERBASE.minX - 24 - x, x - (SUPERBASE.maxX + 24)));
    const dz = Math.max(0, Math.max(SUPERBASE.minZ - 24 - z, z - (SUPERBASE.maxZ + 24)));
    flatKeep = Math.min(flatKeep, smoothstep(0, 68, Math.hypot(dx, dz)));
  }
  if (flatKeep > 0.001) {
    for (let i = 0; i < SECTORS.length; i++) {
      const s = SECTORS[i], dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz;
      if (d2 < s.flatOuterSq) flatKeep = Math.min(flatKeep, smoothstep(s.flatR, s.flatOuter, Math.sqrt(d2)));
    }
  }
  if (flatKeep > 0.001) {
    for (let i = 0; i < SMALL_TOWNS.length; i++) {
      const t = SMALL_TOWNS[i], dx = x - t.x, dz = z - t.z, d2 = dx * dx + dz * dz;
      if (d2 < 102 * 102) flatKeep = Math.min(flatKeep, smoothstep(62, 102, Math.sqrt(d2)));
    }
  }
  if (flatKeep > 0.001) {
    for (let i = 0; i < HW_CACHE.length; i++) {
      const s = HW_CACHE[i];
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      const d2 = projSegSq(x, z, s);
      if (d2 < s.padSq) flatKeep = Math.min(flatKeep, smoothstep(s.hw + 32, s.pad, Math.sqrt(d2)));
    }
  }
  h += relief * flatKeep;
  const rDist = Math.abs(z - riverCenterZ(x));
  if (rDist < 22) { const t = smoothstep(22, 12, rDist); h = h * (1 - t) + (-1.85) * t; }
  const edgeD = Math.max(Math.abs(x), Math.abs(z));
  if (edgeD > 2820) { const rim = (edgeD - 2820) / 180; h += rim * rim * 52 + Math.sin(x * 0.015 + z * 0.012) * 7 * Math.min(1, rim); }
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
export const MAP_BUILDINGS = [];
function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

function makeTex(w, h, fn, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildCrossedQuadGeo(w, h, yOff = 0) {
  const hw = w * 0.5, y0 = yOff, y1 = yOff + h;
  const pos = new Float32Array([
    -hw, y0, 0,   hw, y0, 0,   hw, y1, 0,  -hw, y1, 0,
      0, y0, -hw,  0, y0, hw,   0, y1, hw,  0, y1, -hw
  ]);
  const norm = new Float32Array([
    0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
    1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0
  ]);
  const uv = new Float32Array([
    0, 0,  1, 0,  1, 1,  0, 1,
    0, 0,  1, 0,  1, 1,  0, 1
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return geo;
}

function makeCitySmokeTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const lobes = [
      [64, 66, 48, 0.72], [46, 56, 32, 0.54], [82, 58, 30, 0.52],
      [54, 82, 28, 0.50], [78, 80, 28, 0.46], [62, 42, 26, 0.44]
    ];
    for (let i = 0; i < lobes.length; i++) {
      const [x, y, r, a] = lobes[i];
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0.0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.50, `rgba(240,238,232,${a * 0.56})`);
      g.addColorStop(1.0, 'rgba(225,220,214,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    }
  }, false);
}

function makeIraqSkyTex() {
  return makeTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#3c6790');
    g.addColorStop(0.24, '#7094b2');
    g.addColorStop(0.41, '#b8b8a8');
    g.addColorStop(0.49, '#d6c29d');
    g.addColorStop(0.55, '#cbb58d');
    g.addColorStop(0.72, '#9e8965');
    g.addColorStop(1.0, '#6e5c40');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    const sg = ctx.createRadialGradient(132, 114, 4, 132, 114, 118);
    sg.addColorStop(0.0, 'rgba(255,252,232,0.98)');
    sg.addColorStop(0.14, 'rgba(255,234,182,0.68)');
    sg.addColorStop(0.42, 'rgba(248,214,152,0.22)');
    sg.addColorStop(1.0, 'rgba(240,198,136,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 42; i++) {
      const cx = hash2(i * 3.7, 1.9) * w;
      const cy = 22 + hash2(i * 2.1, 7.3) * 84;
      const rx = 28 + hash2(i, 4.4) * 62;
      const ry = 3 + hash2(i, 9.1) * 9;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,244,218,0.20)' : (i % 2 === 0 ? 'rgba(242,236,222,0.16)' : 'rgba(196,184,162,0.15)');
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, (hash2(i, 2.2) - 0.5) * 0.14, 0, Math.PI * 2); ctx.fill();
    }

    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,230,0.025)' : 'rgba(24,20,14,0.025)';
      ctx.fillRect(hash2(i * 1.3, 6.1) * w, hash2(i * 2.9, 3.4) * h, 2, 2);
    }
  }, false);
}

function makeDesertGroundTex() {
  return makeTex(256, 256, (ctx, s) => {
    ctx.fillStyle = '#e7dec9'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? 'rgba(202,182,144,0.12)' : 'rgba(244,234,210,0.10)';
      ctx.fillRect(0, y, s, 8);
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(178,156,118,0.30)' : 'rgba(218,204,172,0.26)';
      ctx.beginPath(); ctx.ellipse(hash2(i * 4.1, 2.2) * s, hash2(i * 1.9, 6.7) * s, 28 + (i % 22), 18 + (i % 16), i, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 1100; i++) {
      const x = hash2(i * 1.3, 4.1) * s, y = hash2(i * 2.9, 8.7) * s, v = 158 + Math.floor(hash2(x, y) * 86);
      ctx.fillStyle = `rgb(${v},${v - 9},${v - 26})`; ctx.fillRect(x, y, 3, 2);
    }
  });
}

function makeAsphaltTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#413f39'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(22,20,17,0.40)'; ctx.fillRect(20, 0, 24, s); ctx.fillRect(84, 0, 24, s);
    for (let i = 0; i < 650; i++) {
      const v = 44 + Math.floor(hash2(i * 2.3, 4.9) * 48);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 7})`;
      ctx.fillRect(hash2(i * 1.9, 7.1) * s, hash2(i * 3.4, 2.2) * s, 2, 2);
    }
    ctx.fillStyle = 'rgba(196,174,128,0.28)'; ctx.fillRect(0, 0, 12, s); ctx.fillRect(s - 12, 0, 12, s);
    ctx.fillStyle = 'rgba(232,208,124,0.72)'; ctx.fillRect(s / 2 - 2, 12, 4, 46); ctx.fillRect(s / 2 - 2, 82, 4, 36);
  });
}

function makeDirtTex() {
  return makeTex(128, 128, (ctx, s) => {
    ctx.fillStyle = '#9c845c'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(92,72,44,0.48)'; ctx.fillRect(20, 0, 26, s); ctx.fillRect(82, 0, 26, s);
    for (let i = 0; i < 540; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(78,60,36,0.22)' : 'rgba(232,212,172,0.18)';
      ctx.fillRect(hash2(i * 3.1, 1.8) * s, hash2(i * 1.4, 7.2) * s, 2, 2);
    }
  });
}

function makeGravelTex() {
  return makeTex(64, 64, (ctx, s) => {
    ctx.fillStyle = '#847050'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(48,38,24,0.46)'; ctx.fillRect(0, 0, 5, s); ctx.fillRect(s - 5, 0, 5, s);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(170,152,118,0.32)' : 'rgba(54,44,30,0.28)';
      ctx.fillRect(hash2(i * 2.1, 5.2) * s, hash2(i * 4.4, 1.3) * s, 2, 2);
    }
  });
}

function makeScrubTex() {
  return makeTex(64, 64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 26; i++) {
      const x0 = 10 + (i / 26) * 44;
      const h = 16 + hash2(i, 4.2) * 38;
      const lean = (i - 13) * 1.85;
      ctx.strokeStyle = i % 4 === 0 ? '#b29b5e' : (i % 3 === 0 ? '#8c7d48' : (i % 2 === 0 ? '#5b6636' : '#404a26'));
      ctx.lineWidth = i % 3 === 0 ? 2.8 : 2.2;
      ctx.beginPath(); ctx.moveTo(x0, 64); ctx.quadraticCurveTo(x0 + lean * 0.45, 64 - h * 0.62, x0 + lean, 64 - h); ctx.stroke();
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

function addRoadRibbonToBucket(bucket, ax, az, bx, bz, halfW, yOff) {
  const len = Math.hypot(bx - ax, bz - az); if (len < 0.01) return;
  const segs = Math.max(2, Math.ceil(len / 36));
  const ux = (bx - ax) / len, uz = (bz - az) / len, nx = -uz, nz = ux;
  const pos = bucket.pos, uvs = bucket.uvs, idx = bucket.idx;
  let vIdx = bucket.vCount, openStrip = false;
  for (let i = 0; i <= segs; i++) {
    const d = (i / segs) * len, cx = ax + ux * d, cz = az + uz * d;
    if (Math.abs(cz - riverCenterZ(cx)) < 20.5) { openStrip = false; continue; }
    pos.push(cx - nx * halfW, GROUND_Y + yOff, cz - nz * halfW, cx + nx * halfW, GROUND_Y + yOff, cz + nz * halfW);
    const vCoord = d / 14; uvs.push(0, vCoord, 1, vCoord);
    if (openStrip) idx.push(vIdx - 2, vIdx, vIdx - 1, vIdx - 1, vIdx, vIdx + 1);
    vIdx += 2; openStrip = true;
  }
  bucket.vCount = vIdx;
}

function finishRoadBucket(bucket, mat) {
  if (bucket.idx.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(bucket.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uvs, 2));
  geo.setIndex(bucket.idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

export function buildWorld(scene, dayNight = null) {
  const colliders = [], targets = [], sectorFlags = [], supplySpots = [];
  const uTime = { value: 0 };
  CITY_GARRISONS.length = 0;
  MAP_BUILDINGS.length = 0;

  scene.background = new THREE.Color(0xd6c29d);
  scene.fog = new THREE.FogExp2(0xd6c29d, 0.0019);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(2100, 20, 12),
    new THREE.MeshBasicMaterial({ map: makeIraqSkyTex(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(skyDome);

  const farDesert = new THREE.Mesh(
    new THREE.PlaneGeometry(7200, 7200),
    new THREE.MeshBasicMaterial({ color: 0xb89e74 })
  );
  farDesert.rotation.x = -Math.PI / 2;
  farDesert.position.y = -0.42;
  farDesert.visible = false;
  scene.add(farDesert);

  const arch = createArchitecture(scene, colliders, supplySpots);
  const M = arch.mat;
  addWindSway(M.palmFrond, uTime, 0.018);

  const shoulderTex = makeGravelTex();
  const pavedTex = makeAsphaltTex();
  const dirtTex = makeDirtTex();
  const terrainTex = makeDesertGroundTex(); terrainTex.repeat.set(12, 12);

  const matShoulder = new THREE.MeshLambertMaterial({ map: shoulderTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const matRoadPaved = new THREE.MeshLambertMaterial({ map: pavedTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const matRoadDirt = new THREE.MeshLambertMaterial({ map: dirtTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: terrainTex });
  const scrubMat = new THREE.MeshLambertMaterial({ map: makeScrubTex(), alphaTest: 0.34, side: THREE.DoubleSide });
  const matStripe = new THREE.MeshBasicMaterial({ color: 0xd8d1bc });
  const matPadPaint = new THREE.MeshBasicMaterial({ color: 0xc9a84a });

  const anisoTextures = [terrainTex, shoulderTex, pavedTex, dirtTex, ...(arch.anisoTextures || [])];

  const shoulderB = { pos: [], uvs: [], idx: [], vCount: 0 };
  const pavedB = { pos: [], uvs: [], idx: [], vCount: 0 };
  const dirtB = { pos: [], uvs: [], idx: [], vCount: 0 };

  for (let i = 0; i < ROADS.length; i++) {
    const r = ROADS[i];
    const isNorthSouth = Math.abs(r[3] - r[1]) > Math.abs(r[2] - r[0]);
    const shY = isNorthSouth ? 0.065 : 0.075;
    const rdY = isNorthSouth ? 0.115 : 0.135;
    addRoadRibbonToBucket(shoulderB, r[0], r[1], r[2], r[3], r[4] + 2.0, shY);
    addRoadRibbonToBucket(r[5] ? pavedB : dirtB, r[0], r[1], r[2], r[3], r[4], rdY);
  }
  const mSh = finishRoadBucket(shoulderB, matShoulder); if (mSh) scene.add(mSh);
  const mPv = finishRoadBucket(pavedB, matRoadPaved); if (mPv) scene.add(mPv);
  const mDr = finishRoadBucket(dirtB, matRoadDirt); if (mDr) scene.add(mDr);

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
    arch.registerCol({ minX: x - 1.3, maxX: x + 1.3, minY: GROUND_Y, maxY: GROUND_Y + 1.4, minZ: z - 1.8, maxZ: z + 1.8, hard: true });
  }
  function addGroundPad(p, cx, cz, w, d, mat) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    pl.rotation.x = -Math.PI / 2; pl.position.set(cx, GROUND_Y + 0.05, cz); p.add(pl);
  }
  function recBld(x, z, w, d, kind = 0) { MAP_BUILDINGS.push({ x, z, w, d, kind }); }

  function makePlacer(placed, defaultPad = 2.6, defaultGap = 2.2) {
    return (cx, cz, w, d, fn, pad = defaultPad, gap = defaultGap) => {
      if (!isRectClearOfRoads(cx, cz, w, d, pad)) return false;
      if (rectOverlapsAny(placed, cx, cz, w, d, gap)) return false;
      placed.push({ cx, cz, hw: w * 0.5, hd: d * 0.5 });
      fn();
      return true;
    };
  }

  // Group each alley block into ONE destructible bGrp (keeps every house enterable & destructible while slashing draw calls 4-6x!)
  function addAlleyCluster(cityGrp, tryAdd, bxC, bzC, seed, wallMats) {
    const wm1 = wallMats[Math.abs(seed) % wallMats.length];
    const wm2 = wallMats[Math.abs(seed + 1) % wallMats.length];
    const wm3 = wallMats[Math.abs(seed + 2) % wallMats.length];
    const layout = Math.abs(seed) % 3;
    const blkCtx = arch.beginBuilding(cityGrp, bxC, bzC, 32, 26, 7.2, 950);
    const blkGrp = blkCtx.bGrp;

    if (layout === 0) {
      if (tryAdd(bxC - 9.4, bzC - 8.2, 10.2, 8.0, () => {
        arch.addIraqiHouse(blkGrp, bxC - 9.4, bzC - 8.2, 10.2, 8.0, { stories: 2, doorSide: 'S', awning: true, awningLen: 1.5, signIdx: seed % 6, wallMat: wm1, seed, canDestroy: false, balcony: true });
        recBld(bxC - 9.4, bzC - 8.2, 10.2, 8.0);
      })) {
        arch.addAlleyCanopy(blkGrp, bxC - 9.4, bzC, GROUND_Y + 3.05, 8.4, 3.6, seed);
      }
      tryAdd(bxC + 9.2, bzC - 7.8, 9.6, 7.6, () => {
        arch.addIraqiHouse(blkGrp, bxC + 9.2, bzC - 7.8, 9.6, 7.6, { stories: seed % 2 === 0 ? 1 : 2, doorSide: 'S', awning: true, awningLen: 1.35, signIdx: (seed + 2) % 6, wallMat: wm2, balcony: true, seed: seed + 1, canDestroy: false });
        recBld(bxC + 9.2, bzC - 7.8, 9.6, 7.6);
      });
      tryAdd(bxC - 9.0, bzC + 8.0, 9.4, 7.6, () => {
        arch.addIraqiHouse(blkGrp, bxC - 9.0, bzC + 8.0, 9.4, 7.6, { stories: 1, doorSide: 'N', awning: true, awningLen: 1.35, wallMat: wm3, seed: seed + 2, canDestroy: false });
        recBld(bxC - 9.0, bzC + 8.0, 9.4, 7.6);
      });
      tryAdd(bxC + 9.2, bzC + 8.2, 9.8, 7.8, () => {
        arch.addIraqiHouse(blkGrp, bxC + 9.2, bzC + 8.2, 9.8, 7.8, { stories: 2, doorSide: 'N', awning: false, signIdx: (seed + 4) % 6, wallMat: wm1, balcony: seed % 2 === 1, seed: seed + 3, canDestroy: false });
        recBld(bxC + 9.2, bzC + 8.2, 9.8, 7.8);
      });
      if (isRectClearOfRoads(bxC, bzC, 3.6, 16, 2.2)) {
        arch.addAlleyCanopy(blkGrp, bxC, bzC, GROUND_Y + 3.0, 3.4, 8.5, seed + 2);
      }
    } else if (layout === 1) {
      let placedAny = 0;
      for (let i = -1; i <= 1; i++) {
        const sx = bxC + i * 10.6;
        const stN = (i === 0 ? 2 : 1);
        const stS = (i === 1 ? 2 : 1);
        if (tryAdd(sx, bzC - 7.4, stN === 2 ? 8.2 : 7.8, stN === 2 ? 7.2 : 7.0, () => {
          arch.addIraqiHouse(blkGrp, sx, bzC - 7.4, stN === 2 ? 8.2 : 7.8, stN === 2 ? 7.2 : 7.0, { stories: stN, doorSide: 'S', awning: true, awningLen: 1.4, signIdx: (seed + i + 3) % 6, wallMat: wallMats[(Math.abs(seed + i)) % wallMats.length], balcony: stN === 2, seed: seed + i * 3, canDestroy: false });
          recBld(sx, bzC - 7.4, stN === 2 ? 8.2 : 7.8, stN === 2 ? 7.2 : 7.0);
        }, 2.6, 2.0)) placedAny++;
        if (tryAdd(sx, bzC + 7.4, stS === 2 ? 8.2 : 7.8, stS === 2 ? 7.2 : 7.0, () => {
          arch.addIraqiHouse(blkGrp, sx, bzC + 7.4, stS === 2 ? 8.2 : 7.8, stS === 2 ? 7.2 : 7.0, { stories: stS, doorSide: 'N', awning: true, awningLen: 1.4, signIdx: (seed + i + 5) % 6, wallMat: wallMats[(Math.abs(seed + i + 2)) % wallMats.length], balcony: stS === 2, seed: seed + i * 5 + 1, canDestroy: false });
          recBld(sx, bzC + 7.4, stS === 2 ? 8.2 : 7.8, stS === 2 ? 7.2 : 7.0);
        }, 2.6, 2.0)) placedAny++;
      }
      if (placedAny >= 4 && isRectClearOfRoads(bxC, bzC, 22, 4.0, 2.2)) {
        arch.addAlleyCanopy(blkGrp, bxC - 6.5, bzC, GROUND_Y + 3.05, 8.6, 4.2, seed);
        arch.addAlleyCanopy(blkGrp, bxC + 6.5, bzC, GROUND_Y + 3.08, 8.6, 4.2, seed + 1);
      }
    } else {
      tryAdd(bxC - 8.2, bzC - 4.8, 13.8, 12.6, () => {
        arch.addIraqiCompound(blkGrp, bxC - 8.2, bzC - 4.8, 13.8, 12.6, seed % 2 === 0 ? 2 : 1, true, seed % 6, wm1, seed, false);
        recBld(bxC - 8.2, bzC - 4.8, 13.8, 12.6);
      }, 2.7, 2.4);
      tryAdd(bxC + 9.2, bzC - 7.8, 9.2, 7.6, () => {
        arch.addIraqiHouse(blkGrp, bxC + 9.2, bzC - 7.8, 9.2, 7.6, { stories: 2, doorSide: 'W', awning: true, awningLen: 1.35, signIdx: (seed + 1) % 6, wallMat: wm2, balcony: true, seed: seed + 4, canDestroy: false });
        recBld(bxC + 9.2, bzC - 7.8, 9.2, 7.6);
      });
      tryAdd(bxC + 9.0, bzC + 4.8, 9.0, 7.8, () => {
        arch.addIraqiHouse(blkGrp, bxC + 9.0, bzC + 4.8, 9.0, 7.8, { stories: 1, doorSide: 'W', awning: true, awningLen: 1.35, wallMat: wm3, seed: seed + 6, canDestroy: false });
        recBld(bxC + 9.0, bzC + 4.8, 9.0, 7.8);
      });
      tryAdd(bxC - 7.4, bzC + 8.6, 10.6, 6.8, () => {
        arch.addIraqiHouse(blkGrp, bxC - 7.4, bzC + 8.6, 10.6, 6.8, { stories: 1, doorSide: 'N', awning: false, signIdx: (seed + 3) % 6, wallMat: wm2, seed: seed + 7, canDestroy: false });
        recBld(bxC - 7.4, bzC + 8.6, 10.6, 6.8);
      });
      if (isRectClearOfRoads(bxC + 2.0, bzC - 2.0, 4.0, 12.0, 2.2)) {
        arch.addAlleyCanopy(blkGrp, bxC + 2.2, bzC - 2.0, GROUND_Y + 2.95, 3.6, 7.2, seed + 2);
      }
    }

    if (blkGrp.children.length === 0) {
      arch.endBuilding(blkCtx, false);
      cityGrp.remove(blkGrp);
    } else {
      arch.endBuilding(blkCtx, true);
    }
  }

  const smokePuffs = [];
  const smkGeo = buildCrossedQuadGeo(3.8, 3.8, -1.9);
  const sMat = new THREE.MeshBasicMaterial({ map: makeCitySmokeTex(), color: 0x2a2723, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < SECTORS.length; i += 3) {
    const s = SECTORS[i];
    if (!s.isMajor && i % 4 !== 0) continue;
    for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(smkGeo, sMat); scene.add(m);
      smokePuffs.push({ mesh: m, sx: s.x + (s.isMajor ? 34 : 26), sz: s.z - (s.isMajor ? 24 : 26), y0: GROUND_Y + (s.isMajor ? 3.5 : 1.6), scale: s.isMajor ? 1.45 : 1.0, phase: k * 0.5, rotOff: k * 1.4 + i });
    }
  }

  const dCnt = 48, dPos = new Float32Array(dCnt * 3);
  for (let i = 0; i < dCnt; i++) { dPos[i * 3] = (hash2(i, 1.1) - 0.5) * 60; dPos[i * 3 + 1] = GROUND_Y + 0.6 + hash2(i, 5.2) * 10; dPos[i * 3 + 2] = (hash2(i, 8.7) - 0.5) * 60; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustPts = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf2e0b6, size: 0.24, transparent: true, opacity: 0.44, depthWrite: false }));
  scene.add(dustPts);

  // 1. CONSOLIDATED SOUTHWEST SUPERBASE (Protected from accidental friendly bombing)
  const bx = SUPERBASE.cx, bz = SUPERBASE.cz;
  const gBase = new THREE.Group();
  const bx0 = SUPERBASE.minX, bx1 = SUPERBASE.maxX, bz0 = SUPERBASE.minZ, bz1 = SUPERBASE.maxZ;

  addGroundPad(gBase, bx - 15, bz - 42, 260, 20, M.concDark);
  addGroundPad(gBase, bx,      bz - 66, 270, 28, M.conc);
  addGroundPad(gBase, bx + 48, bz + 32, 175, 68, M.concDark);
  addGroundPad(gBase, bx - 85, bz + 42, 66,  42, M.conc);

  for (let rx = bx - 138; rx <= bx + 108; rx += 16) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.6), matStripe);
    dash.rotation.x = -Math.PI / 2; dash.position.set(rx, GROUND_Y + 0.08, bz - 42); gBase.add(dash);
  }
  for (const endX of [bx - 142, bx + 112]) {
    for (let kz = bz - 49; kz <= bz - 35; kz += 2.8) {
      const pk = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.1), matStripe);
      pk.rotation.x = -Math.PI / 2; pk.position.set(endX, GROUND_Y + 0.08, kz); gBase.add(pk);
    }
  }
  if (dayNight) {
    for (let rx = bx - 140; rx <= bx + 110; rx += 35) {
      dayNight.registerLight(rx, GROUND_Y + 0.45, bz - 51.5, GROUND_Y, true);
      dayNight.registerLight(rx, GROUND_Y + 0.45, bz - 32.5, GROUND_Y, true);
    }
  }
  arch.addHangar(gBase, bx - 110, bz - 88, 20, 20, 7.6, false, true); recBld(bx - 110, bz - 88, 20, 20, 1);
  arch.addHangar(gBase, bx - 76,  bz - 88, 20, 20, 7.6, false, true); recBld(bx - 76,  bz - 88, 20, 20, 1);
  arch.addControlTower(gBase, bx - 42, bz - 84, false); recBld(bx - 42, bz - 84, 6, 6, 1);
  arch.addGasStation(gBase, bx + 5, bz - 84, 2, false);
  supplySpots.push([bx + 5, bz - 80]);
  arch.addBox(gBase, 1.0, 1.4, 0.8, SUPERBASE.heliTermX, GROUND_Y, SUPERBASE.heliTermZ, M.metal, true, true);
  arch.addVehicleGarage(gBase, SUPERBASE.garageX, SUPERBASE.garageZ, 24, 22, 6.6);
  recBld(SUPERBASE.garageX, SUPERBASE.garageZ, 24, 22, 1);
  arch.addBox(gBase, 1.0, 1.4, 0.8, SUPERBASE.garageTermX, GROUND_Y, SUPERBASE.garageTermZ, M.metal, true, true);
  if (dayNight) {
    dayNight.registerLight(SUPERBASE.garageX, GROUND_Y + 5.8, SUPERBASE.garageZ, GROUND_Y, false);
    dayNight.registerLight(SUPERBASE.garageTermX, GROUND_Y + 2.8, SUPERBASE.garageTermZ, GROUND_Y, true);
  }
  for (const [px, pz] of [[bx + 40, bz + 20], [bx + 40, bz + 40], [bx + 65, bz + 20], [bx + 65, bz + 40]]) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 5.2), matPadPaint);
    pad.rotation.x = -Math.PI / 2; pad.position.set(px, GROUND_Y + 0.075, pz); gBase.add(pad);
  }
  arch.addGasStation(gBase, SUPERBASE.repairX, SUPERBASE.repairZ, 4, false);
  arch.addWarehouse(gBase, bx + 102, bz + 58, 15, 18, 6.0, false, true); recBld(bx + 102, bz + 58, 15, 18, 1);
  supplySpots.push([SUPERBASE.repairX, SUPERBASE.repairZ], [SUPERBASE.repairX + 4, SUPERBASE.repairZ]);
  if (dayNight) dayNight.registerLight(SUPERBASE.repairX, GROUND_Y + 4.2, SUPERBASE.repairZ, GROUND_Y, true);

  arch.addTwoStoryCommandBunker(gBase, bx - 85, bz + 25); recBld(bx - 85, bz + 25, 10.6, 8.4, 1);
  arch.addBarracks(gBase, bx - 120, bz + 24, 6.4, 10.6, 3.7, false); recBld(bx - 120, bz + 24, 6.4, 10.6, 1);
  arch.addBarracks(gBase, bx - 120, bz + 50, 6.4, 10.6, 3.7, false); recBld(bx - 120, bz + 50, 6.4, 10.6, 1);
  arch.addWarehouse(gBase, bx - 78, bz + 68, 14, 15, 5.4, false, true); recBld(bx - 78, bz + 68, 14, 15, 1);
  arch.addBox(gBase, 1.5, 0.95, 1.2, bx - 75, GROUND_Y, bz + 46, M.crate, false, true);
  supplySpots.push([bx - 75, bz + 46], [bx - 78, bz + 56]);
  if (dayNight) { dayNight.registerLight(bx - 85, GROUND_Y + 3.0, bz + 31, GROUND_Y, true); dayNight.registerLight(bx - 78, GROUND_Y + 4.2, bz + 58, GROUND_Y, true); }
  addFlag(gBase, bx - 85, bz + 36, 0x3b5873);

  arch.addDestructibleBox(gBase, 1.0, 1.05, 8.0, bx - 132, GROUND_Y, bz + 88, M.sandbag, 200);
  arch.addBox(gBase, 2.2, 4.2, 14.0, bx - 20, GROUND_Y, bz + 88, M.concDark, true, true);
  const tMatBase = new THREE.MeshLambertMaterial({ color: 0x2c302e });
  for (const [tx, tz] of [[bx - 107, bz + 85], [bx - 82, bz + 89], [bx - 57, bz + 86], [bx - 32, bz + 90]]) {
    const pv = new THREE.Group(); pv.position.set(tx, GROUND_Y, tz);
    const po = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), M.wood); po.position.y = 0.47;
    const mat = tMatBase.clone();
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); tr.position.y = 1.25;
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); hd.position.y = 1.82;
    pv.add(po, tr, hd); pv.userData.dynamic = true; gBase.add(pv);
    targets.push({ group: pv, mat, x: tx, y: GROUND_Y, z: tz, radius: 0.48, height: 2.0, downTimer: 0, wasDown: false });
  }

  const hw = 3.2, ht = 1.6;
  arch.addHescoWall(gBase, bx1 - bx0, hw, ht, (bx0 + bx1) * 0.5, GROUND_Y, bz0);
  arch.addHescoWall(gBase, bx1 - bx0, hw, ht, (bx0 + bx1) * 0.5, GROUND_Y, bz1);
  arch.addHescoWall(gBase, ht, hw, bz1 - bz0, bx0, GROUND_Y, (bz0 + bz1) * 0.5);
  arch.addHescoWall(gBase, ht, hw, (SUPERBASE.gateZ - 15) - bz0, bx1, GROUND_Y, (bz0 + SUPERBASE.gateZ - 15) * 0.5);
  arch.addHescoWall(gBase, ht, hw, bz1 - (SUPERBASE.gateZ + 15), bx1, GROUND_Y, (SUPERBASE.gateZ + 15 + bz1) * 0.5);
  arch.addHescoWall(gBase, 2.0, hw, 13, SUPERBASE.gateX - 14, GROUND_Y, SUPERBASE.gateZ + 10.5);
  arch.addHescoWall(gBase, 2.0, hw, 13, SUPERBASE.gateX + 14, GROUND_Y, SUPERBASE.gateZ - 10.5);
  arch.addBox(gBase, 2.8, 2.6, 2.8, SUPERBASE.gateX, GROUND_Y, SUPERBASE.gateZ - 17.5, M.concDark, true, true);

  for (const [tx, tz, lx, lz] of [
    [bx0 + 10, bz0 + 10, bx0 - 24, bz0 - 24], [bx1 - 10, bz0 + 10, bx1 + 24, bz0 - 24],
    [bx0 + 10, bz1 - 10, bx0 - 24, bz1 + 24], [bx1 - 10, bz1 - 10, bx1 + 24, bz1 + 24],
    [bx1 - 6, SUPERBASE.gateZ - 20, bx1 + 28, SUPERBASE.gateZ], [bx1 - 6, SUPERBASE.gateZ + 20, bx1 + 28, SUPERBASE.gateZ]
  ]) {
    arch.addGuardTower(gBase, tx, tz);
    if (dayNight) dayNight.registerSearchlight(tx, GROUND_Y + 5.1, tz, lx, GROUND_Y, lz);
  }
  arch.addDistrict(gBase, null, bx, bz, 460);
  // 2. 25 IRAQI CITIES — ALL DESTRUCTIBLE, WORKING DOORS, OPEN STAIRS, ZERO ON ROADS!
  const WALL_MATS = [M.sandA, M.sandB, M.sandC, M.sandCream, M.sandBlue];

  const STD_BLOCKS = [];
  for (const oz of [-74, -25, 25, 74]) for (const ox of [-80, -27, 27, 80]) STD_BLOCKS.push([ox, oz]);

  const MAJOR_BLOCKS = [];
  for (const oz of [-122, -74, -25, 25, 74, 122]) for (const ox of [-129, -80, -27, 27, 80, 129]) MAJOR_BLOCKS.push([ox, oz]);

  const COMPACT_BLOCKS = [
    [-27, -25], [27, -25], [-27, 25], [27, 25],
    [-76, -25], [76, -25], [-76, 25], [76, 25],
    [-27, -72], [27, -72], [-27, 72], [27, 72]
  ];

  for (let idx = 0; idx < SECTORS.length; idx++) {
    const s = SECTORS[idx];
    const blocks = s.isMajor ? MAJOR_BLOCKS : (s.compact ? COMPACT_BLOCKS : STD_BLOCKS);
    const cityGrp = new THREE.Group();
    const cityLod = new THREE.Group();
    const roofLookouts = [], indoorGuards = [], compoundGuards = [];
    const placed = [
      { cx: s.fx, cz: s.fz, hw: 4.5, hd: 4.5 },
      { cx: s.crate[0], cz: s.crate[1], hw: 3.5, hd: 3.5 },
      { cx: s.gateX, cz: s.gateZ, hw: 8.5, hd: 8.5 }
    ];
    for (const cv of s.covers) placed.push({ cx: cv[0], cz: cv[1], hw: 3.0, hd: 2.0 });
    const tryAdd = makePlacer(placed, 2.7, 2.2);
    let lightsAdded = 0;
    const maxLights = s.isMajor ? 8 : (s.compact ? 4 : 5);

    if (!s.compact) arch.addCityGateArch(cityGrp, s.gateX, s.gateZ, 13.5, s.gateX === s.x);

    for (let bi = 0; bi < blocks.length; bi++) {
      const [ox, oz] = blocks[bi];
      const bxC = s.x + ox, bzC = s.z + oz;
      const wm1 = WALL_MATS[(idx + bi) % WALL_MATS.length];
      const wm2 = WALL_MATS[(idx * 2 + bi + 1) % WALL_MATS.length];

      if (s.isMajor && ox === -27 && oz === -25) {
        if (tryAdd(bxC, bzC, 18, 18, () => arch.addPlazaFountain(cityGrp, bxC, bzC))) {
          tryAdd(bxC - 13.5, bzC + 12.0, 9.2, 7.4, () => {
            arch.addIraqiHouse(cityGrp, bxC - 13.5, bzC + 12.0, 9.2, 7.4, { stories: 2, doorSide: 'E', awning: true, awningLen: 1.45, signIdx: 3, wallMat: wm1, balcony: true, seed: bi + idx, canDestroy: true });
            recBld(bxC - 13.5, bzC + 12.0, 9.2, 7.4);
          });
        }
      } else if (ox === 27 && oz === -25) {
        tryAdd(bxC - 8, bzC - 5, 16, 12, () => {
          arch.addMosque(cityGrp, bxC - 8, bzC - 5, s.gold); recBld(bxC - 8, bzC - 5, 12, 10, 2);
          arch.addBox(cityLod, 14, 5.5, 11, bxC - 8, GROUND_Y, bzC - 5, M.sandA, false, false);
          arch.addBox(cityLod, 2.8, 20.5, 2.8, bxC, GROUND_Y, bzC - 8, s.gold ? M.domeGold : M.sandA, false, false);
        });
        tryAdd(bxC + 10.5, bzC + 7.5, 9.2, 7.4, () => {
          arch.addIraqiHouse(cityGrp, bxC + 10.5, bzC + 7.5, 9.2, 7.4, { stories: 2, doorSide: 'N', awning: true, awningLen: 1.5, signIdx: 0, wallMat: wm1, seed: bi + idx, balcony: true, canDestroy: true });
          recBld(bxC + 10.5, bzC + 7.5, 9.2, 7.4);
          indoorGuards.push([bxC + 11.5, bzC + 7.5, GROUND_Y + 0.16]);
          roofLookouts.push([bxC + 10.5, bzC + 7.5, GROUND_Y + 6.76]);
        });
        tryAdd(bxC - 9.0, bzC + 8.5, 10.0, 7.2, () => {
          arch.addIraqiHouse(cityGrp, bxC - 9.0, bzC + 8.5, 10.0, 7.2, { stories: 1, doorSide: 'N', awning: true, awningLen: 1.4, signIdx: 1, wallMat: wm2, seed: bi + 9, canDestroy: true });
          recBld(bxC - 9.0, bzC + 8.5, 10.0, 7.2);
        });
      } else if (s.isMajor && ox === -27 && oz === 25) {
        tryAdd(bxC, bzC, 14.2, 12.4, () => {
          arch.addMidRiseTower(cityGrp, bxC, bzC, 14.2, 12.4, 5, { wallMat: M.sandBlue, trimMat: M.conc, helipad: true, signIdx: 5, doorSouth: true, seed: bi + idx, canDestroy: true });
          recBld(bxC, bzC, 14.2, 12.4, 1);
          arch.addBox(cityLod, 15, 15.6, 13, bxC, GROUND_Y, bzC, M.sandBlue, false, false);
          arch.addBeacon(cityLod, bxC, GROUND_Y + 16.4, bzC, M.beaconAmber, 0.72);
          roofLookouts.push([bxC + 2, bzC, GROUND_Y + 15.55]);
        });
      } else if (s.isMajor && ox === 27 && oz === 25) {
        tryAdd(bxC - 6, bzC - 4, 6.8, 6.8, () => {
          arch.addTelecomTower(cityGrp, bxC - 6, bzC - 4);
          arch.addBox(cityLod, 3.2, 34, 3.2, bxC - 6, GROUND_Y, bzC - 4, M.rust, false, false);
          arch.addBeacon(cityLod, bxC - 6, GROUND_Y + 35.4, bzC - 4, M.beaconRed, 0.95);
        });
        tryAdd(bxC + 8.5, bzC + 6.5, 10.0, 8.4, () => {
          arch.addBombedShell(cityGrp, bxC + 8.5, bzC + 6.5, 10.0, 8.4, bi + idx); recBld(bxC + 8.5, bzC + 6.5, 10.0, 8.4);
        });
        tryAdd(bxC - 9.0, bzC + 8.5, 8.6, 7.4, () => {
          arch.addIraqiHouse(cityGrp, bxC - 9.0, bzC + 8.5, 8.6, 7.4, { stories: 2, doorSide: 'N', awning: false, wallMat: wm2, seed: bi + 2, canDestroy: true });
          recBld(bxC - 9.0, bzC + 8.5, 8.6, 7.4);
        });
      } else if (s.isMajor && ox === -80 && oz === -25) {
        tryAdd(bxC, bzC, 14.5, 11.5, () => {
          arch.addClinicBuilding(cityGrp, bxC, bzC, 14.5, 11.5, bi + idx); recBld(bxC, bzC, 14.5, 11.5, 1);
          arch.addBox(cityLod, 15, 7.2, 12, bxC, GROUND_Y, bzC, M.clinicWhite, false, false);
          supplySpots.push([bxC, bzC]);
        });
      } else if ((s.isMajor && (bi === 9 || bi === 19 || bi === 28)) || (!s.compact && bi === 5)) {
        const horiz = (bi % 2 === 0);
        tryAdd(bxC, bzC - (horiz ? 4.5 : 0), horiz ? 24.0 : 8.4, horiz ? 8.4 : 24.0, () => {
          arch.addMarketRow(cityGrp, bxC, bzC - (horiz ? 4.5 : 0), horiz, bi + idx);
          recBld(bxC, bzC - (horiz ? 4.5 : 0), horiz ? 24 : 8.4, horiz ? 8.4 : 24, 0);
          arch.addBox(cityLod, horiz ? 24 : 9, 3.6, horiz ? 9 : 24, bxC, GROUND_Y, bzC - (horiz ? 4.5 : 0), M.sandC, false, false);
          indoorGuards.push([bxC, bzC - (horiz ? 4.5 : 0), GROUND_Y + 0.16]);
        });
        if (horiz) {
          tryAdd(bxC - 7.5, bzC + 7.5, 9.2, 7.4, () => {
            arch.addIraqiHouse(cityGrp, bxC - 7.5, bzC + 7.5, 9.2, 7.4, { stories: 2, doorSide: 'N', awning: true, awningLen: 1.4, signIdx: 3, wallMat: wm1, balcony: true, seed: bi, canDestroy: true });
            recBld(bxC - 7.5, bzC + 7.5, 9.2, 7.4);
          });
          tryAdd(bxC + 7.5, bzC + 7.5, 9.2, 7.0, () => {
            arch.addIraqiHouse(cityGrp, bxC + 7.5, bzC + 7.5, 9.2, 7.0, { stories: 1, doorSide: 'N', awning: true, awningLen: 1.4, signIdx: 1, wallMat: wm2, seed: bi + 1, canDestroy: true });
            recBld(bxC + 7.5, bzC + 7.5, 9.2, 7.0);
          });
        }
      } else if ((s.isMajor && (bi === 14 || bi === 22 || bi === 31)) || (!s.compact && (bi === 7 || bi === 13))) {
        const stories = s.isMajor ? (bi % 2 === 0 ? 4 : 3) : 3;
        const tw = s.isMajor ? 12.6 : 11.2, td = s.isMajor ? 10.2 : 9.2;
        tryAdd(bxC - 6.0, bzC - 4.0, tw, td, () => {
          arch.addMidRiseTower(cityGrp, bxC - 6.0, bzC - 4.0, tw, td, stories, { wallMat: wm1, trimMat: M.conc, helipad: false, signIdx: (bi + idx) % 6, doorSouth: true, seed: bi + idx, canDestroy: true });
          recBld(bxC - 6.0, bzC - 4.0, tw, td, 0);
          arch.addBox(cityLod, tw + 2, stories * 3.1, td + 2, bxC - 6.0, GROUND_Y, bzC - 4.0, wm1, false, false);
        });
        tryAdd(bxC + 9.0, bzC + 6.5, 9.0, 7.4, () => {
          arch.addIraqiHouse(cityGrp, bxC + 9.0, bzC + 6.5, 9.0, 7.4, { stories: 2, doorSide: 'N', awning: true, awningLen: 1.4, signIdx: (bi + 2) % 6, wallMat: wm2, balcony: true, seed: bi + 5, canDestroy: true });
          recBld(bxC + 9.0, bzC + 6.5, 9.0, 7.4);
        });
        tryAdd(bxC - 7.5, bzC + 8.0, 9.2, 7.0, () => {
          arch.addIraqiHouse(cityGrp, bxC - 7.5, bzC + 8.0, 9.2, 7.0, { stories: 1, doorSide: 'N', awning: false, wallMat: M.sandCream, seed: bi + 8, canDestroy: true });
          recBld(bxC - 7.5, bzC + 8.0, 9.2, 7.0);
        });
      } else if ((bi + idx) % 9 === 3 && !s.compact) {
        tryAdd(bxC - 5.5, bzC, 14.5, 15.5, () => {
          arch.addWarehouse(cityGrp, bxC - 5.5, bzC, 14.5, 15.5, 5.8, true, true); recBld(bxC - 5.5, bzC, 14.5, 15.5);
          arch.addBox(cityLod, 22, 5.6, 17, bxC, GROUND_Y, bzC, M.steel, false, false);
          indoorGuards.push([bxC - 5.5, bzC + 2, GROUND_Y + 0.16]);
        });
        tryAdd(bxC + 9.5, bzC + 4.5, 8.8, 7.0, () => {
          arch.addIraqiHouse(cityGrp, bxC + 9.5, bzC + 4.5, 8.8, 7.0, { stories: 1, doorSide: 'W', awning: true, awningLen: 1.4, signIdx: 4, wallMat: wm1, seed: bi, canDestroy: true });
          recBld(bxC + 9.5, bzC + 4.5, 8.8, 7.0);
        });
      } else if ((bi + idx) % 9 === 5 && !s.compact) {
        tryAdd(bxC - 4.0, bzC, 13.8, 9.6, () => {
          arch.addGasStation(cityGrp, bxC - 4.0, bzC, 2, true); recBld(bxC - 4.0, bzC, 13.8, 9.6, 1);
          arch.addBox(cityLod, 14, 4.8, 10, bxC - 4.0, GROUND_Y, bzC, M.conc, false, false);
        });
        if (isRectClearOfRoads(bxC + 8.5, bzC + 5.5, 3.0, 4.4, 2.2)) addWreck(cityGrp, bxC + 8.5, bzC + 5.5, 0.7 + bi * 0.4);
      } else if ((bi + idx) % 9 === 4) {
        tryAdd(bxC - 7.5, bzC - 5.5, 9.8, 8.2, () => {
          arch.addBombedShell(cityGrp, bxC - 7.5, bzC - 5.5, 9.8, 8.2, bi + idx); recBld(bxC - 7.5, bzC - 5.5, 9.8, 8.2);
        });
        tryAdd(bxC + 8.5, bzC + 6.5, 9.4, 7.4, () => {
          arch.addIraqiHouse(cityGrp, bxC + 8.5, bzC + 6.5, 9.4, 7.4, { stories: 2, doorSide: 'N', awning: true, awningLen: 1.4, signIdx: 5, wallMat: wm2, balcony: true, seed: bi + 4, canDestroy: true });
          recBld(bxC + 8.5, bzC + 6.5, 9.4, 7.4);
        });
        tryAdd(bxC - 7.8, bzC + 7.6, 9.2, 7.0, () => {
          arch.addIraqiHouse(cityGrp, bxC - 7.8, bzC + 7.6, 9.2, 7.0, { stories: 1, doorSide: 'E', awning: false, wallMat: wm1, seed: bi + 6, canDestroy: true });
          recBld(bxC - 7.8, bzC + 7.6, 9.2, 7.0);
        });
        arch.addBox(cityLod, 24, 6.0, 18, bxC, GROUND_Y, bzC, M.sandDmg, false, false);
      } else {
        addAlleyCluster(cityGrp, tryAdd, bxC, bzC, bi * 7 + idx * 3, WALL_MATS);
        if (bi % 2 === 0) arch.addBox(cityLod, 26, (bi % 3 === 0 ? 6.6 : 4.2), 20, bxC, GROUND_Y, bzC, wm1, false, false);
        if (bi % 3 === 1) compoundGuards.push([bxC - 2, bzC]);
      }

      if (dayNight && lightsAdded < maxLights && bi % 3 === 0) {
        if (isRectClearOfRoads(bxC, bzC + 14, 1.5, 1.5, 0.8)) {
          dayNight.registerLight(bxC, GROUND_Y + 4.4, bzC + 14, GROUND_Y, true);
          lightsAdded++;
        }
      }
    }

    for (const [cx, cz] of s.covers) arch.addDestructibleBox(cityGrp, 3.2, 1.0, 0.68, cx, GROUND_Y, cz, (cx + cz) % 2 === 0 ? M.sandbag : M.conc, 130);
    arch.addBox(cityGrp, 1.4, 0.95, 1.1, s.crate[0], GROUND_Y, s.crate[1], M.crate, false, true);
    supplySpots.push(s.crate);
    addFlag(cityGrp, s.fx, s.fz, 0x7d3830);

    arch.addDistrict(cityGrp, cityLod, s.x, s.z, s.isMajor ? 285 : (s.compact ? 225 : 255));

    CITY_GARRISONS.push(
      { sec: idx, pts: [[s.x - 2, s.z - 45], [s.x - 2, s.z + 45]] },
      { sec: idx, pts: [[s.x - 45, s.z + 2], [s.x + 45, s.z + 2]] }
    );
    if (!s.compact) {
      CITY_GARRISONS.push(
        { sec: idx, pts: [[s.x - 54, s.z - 45], [s.x - 54, s.z + 45]] },
        { sec: idx, pts: [[s.x + 54, s.z - 45], [s.x + 54, s.z + 45]] }
      );
    }
    if (s.isMajor) {
      CITY_GARRISONS.push(
        { sec: idx, pts: [[s.x - 106, s.z - 60], [s.x - 106, s.z + 60]] },
        { sec: idx, pts: [[s.x + 106, s.z - 60], [s.x + 106, s.z + 60]] }
      );
    }
    for (let r = 0; r < Math.min(3, roofLookouts.length); r++) CITY_GARRISONS.push({ sec: idx, pts: [roofLookouts[r]] });
    const maxIndoor = s.isMajor ? 7 : (s.compact ? 3 : 4);
    for (let g = 0; g < Math.min(maxIndoor, indoorGuards.length); g++) CITY_GARRISONS.push({ sec: idx, pts: [indoorGuards[g]] });
    for (let c = 0; c < Math.min(2, compoundGuards.length); c++) CITY_GARRISONS.push({ sec: idx, pts: [[compoundGuards[c][0] - 1.5, compoundGuards[c][1]], [compoundGuards[c][0] + 1.5, compoundGuards[c][1]]] });
  }

  // 2B. 10 EXPANDED SMALL TOWNS / IRAQI VILLAGES (ALL destructible + working hinged doors!)
  const VILLAGE_SLOTS = [
    [-28, -24], [0, -24], [28, -24],
    [-28, 24],  [0, 24],  [28, 24],
    [-44, -10], [44, -10], [-44, 14], [44, 14],
    [-16, -40], [16, -40], [-16, 40], [16, 40],
    [-38, -36], [38, 36]
  ];
  for (let ti = 0; ti < SMALL_TOWNS.length; ti++) {
    const t = SMALL_TOWNS[ti];
    const tg = new THREE.Group();
    const tLod = new THREE.Group();
    const tPlaced = [{ cx: t.x, cz: t.z, hw: 4.0, hd: 4.0 }];
    const tryV = makePlacer(tPlaced, 3.8, 2.5);
    let builtCount = 0;
    let specialPlaced = false;

    for (let si = 0; si < VILLAGE_SLOTS.length && builtCount < 13; si++) {
      const [ox, oz] = VILLAGE_SLOTS[si];
      const vx = t.x + ox, vz = t.z + oz;
      const wm = WALL_MATS[(ti + si) % WALL_MATS.length];
      const faceS = oz < 0;

      if (!specialPlaced && si % 3 === 0) {
        if (ti % 3 === 0 && tryV(vx, vz, 13.8, 9.6, () => {
          arch.addGasStation(tg, vx, vz, 1, true); recBld(vx, vz, 13.8, 9.6, 1);
          specialPlaced = true; builtCount++;
        })) continue;
        if (ti % 3 === 1 && tryV(vx, vz, 6.2, 6.2, () => {
          arch.addWaterTower(tg, vx, vz);
          specialPlaced = true; builtCount++;
        })) continue;
        if (ti % 3 === 2 && tryV(vx, vz, 13.6, 12.6, () => {
          arch.addIraqiCompound(tg, vx, vz, 13.6, 12.6, 2, faceS, (ti + si) % 6, M.sandB, ti + si + 80, true);
          recBld(vx, vz, 13.6, 12.6);
          specialPlaced = true; builtCount++;
        })) continue;
      }

      if (si % 5 === 4 && tryV(vx, vz, 9.6, 8.0, () => {
        arch.addBombedShell(tg, vx, vz, 9.6, 8.0, ti + si); recBld(vx, vz, 9.6, 8.0); builtCount++;
      })) continue;

      const is2 = (ti + si) % 3 === 0;
      const bw = is2 ? 9.0 : (8.0 + ((ti + si) % 2) * 1.0);
      const bd = is2 ? 7.4 : 6.8;
      tryV(vx, vz, bw, bd, () => {
        arch.addIraqiHouse(tg, vx, vz, bw, bd, {
          stories: is2 ? 2 : 1,
          doorSide: faceS ? 'S' : 'N',
          awning: si % 2 === 0,
          awningLen: 1.4,
          signIdx: si % 3 === 0 ? (ti + si) % 6 : -1,
          wallMat: wm,
          balcony: is2,
          seed: ti * 17 + si,
          canDestroy: true
        });
        recBld(vx, vz, bw, bd);
        builtCount++;
      });
    }

    let crateX = t.x - 6, crateZ = t.z;
    if (!isRectClearOfRoads(crateX, crateZ, 2.2, 2.2, 2.8)) {
      crateX = t.x; crateZ = t.z - 12;
      if (!isRectClearOfRoads(crateX, crateZ, 2.2, 2.2, 2.8)) { crateX = t.x; crateZ = t.z + 12; }
    }
    arch.addBox(tg, 1.4, 0.95, 1.1, crateX, GROUND_Y, crateZ, M.crate, false, true);
    supplySpots.push([crateX, crateZ]);

    if (dayNight && isRectClearOfRoads(t.x, t.z - 14, 1.2, 1.2, 0.8)) {
      dayNight.registerLight(t.x, GROUND_Y + 4.4, t.z - 14, GROUND_Y, true);
    }
    arch.addBox(tLod, 54, 5.4, 46, t.x, GROUND_Y, t.z, M.sandA, false, false);
    arch.addDistrict(tg, tLod, t.x, t.z, 215);
  }

  // 3. WATER & BRIDGES
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x355c66, specular: 0xc2d8d4, shininess: 56, transparent: true, opacity: 0.88 });
  const rGeo = new THREE.PlaneGeometry(WORLD_HALF * 2, 28, 96, 1); rGeo.rotateX(-Math.PI / 2);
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
  if (cityGround && cityGround.clearPropsNear && arch.setOnDestroy) {
    arch.setOnDestroy((x, z, r) => cityGround.clearPropsNear(x, z, r));
  }

  // 4. SMOOTH 1-CHUNK/FRAME STREAMING
  const chunks = new Map(), dummy = new THREE.Object3D();
  const scrubGeo = buildCrossedQuadGeo(1.32, 0.86, -0.02);
  const rockGeo = new THREE.OctahedronGeometry(1.05, 0);
  const cRivCol = new THREE.Color(0x4c5933);
  const cMtnCol = new THREE.Color(0x826044);
  const cRdDirt = new THREE.Color(0x6c5a40);

  function inCityOrBase(x, z) {
    if (isInSuperbase(x, z, 20)) return true;
    for (let i = 0; i < SECTORS.length; i++) {
      const s = SECTORS[i], dx = x - s.x, dz = z - s.z;
      if (dx * dx + dz * dz < s.flatRSq) return true;
    }
    for (let i = 0; i < SMALL_TOWNS.length; i++) {
      const t = SMALL_TOWNS[i], dx = x - t.x, dz = z - t.z;
      if (dx * dx + dz * dz < 64 * 64) return true;
    }
    return false;
  }

  function buildChunk(cx, cz) {
    const grp = new THREE.Group(), ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const hSample = getTerrainHeight(ox, oz);
    const nearEdge = Math.max(Math.abs(ox), Math.abs(oz)) > 2650;
    const nearWater = Math.abs(oz - riverCenterZ(ox)) < 150;
    const nearMtn = hSample > GROUND_Y + 2.5 || getTerrainHeight(ox + 90, oz) > GROUND_Y + 4 || getTerrainHeight(ox, oz + 90) > GROUND_Y + 4;
    const hasRoad = chunkHasRoad(ox, oz);
    const segs = (nearEdge || nearWater || nearMtn || hasRoad) ? 8 : 4;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz;
      let h = getTerrainHeight(wx, wz);
      const n = (hash2(wx * 0.07, wz * 0.07) - 0.5) * 0.07;
      const dune = Math.sin(wx * 0.014 + wz * 0.010) * 0.035;
      const rd = getRoadInfo(wx, wz)[0];

      if (rd < 28 && Math.abs(wz - riverCenterZ(wx)) >= 24) {
        const roadDrop = 1 - smoothstep(14, 28, rd);
        h = h * (1 - roadDrop) + Math.min(h, GROUND_Y - 0.05) * roadDrop;
      }
      pos.setY(i, h);

      c.setRGB(0.68 + n + dune, 0.58 + n + dune * 0.7, 0.42 + n * 0.8);

      const nearRiv = Math.max(0, 1 - Math.abs(wz - riverCenterZ(wx)) / 68);
      if (nearRiv > 0) c.lerp(cRivCol, nearRiv * 0.72);

      if (rd < 16) c.lerp(cRdDirt, (1 - rd / 16) * 0.42);

      if (h < -0.4) c.setRGB(0.34 + n, 0.28 + n, 0.20 + n);
      else if (h > 6) c.lerp(cMtnCol, Math.min(1, (h - 6) / 28) * 0.76);

      cols[i * 3] = Math.max(0, Math.min(1, c.r));
      cols[i * 3 + 1] = Math.max(0, Math.min(1, c.g));
      cols[i * 3 + 2] = Math.max(0, Math.min(1, c.b));
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat); mesh.position.set(ox, 0, oz); grp.add(mesh);

    const instMeshes = [];
    const palms = [], maxPalms = nearWater ? 24 : 8;
    for (let i = 0; i < maxPalms * 3 && palms.length < maxPalms; i++) {
      const wx = ox + (hash2(cx * 29 + i * 1.9, cz * 17 + 3.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx * 13 + i * 2.7, cz * 31 + 7.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wx) > WORLD_HALF - 180 || Math.abs(wz) > WORLD_HALF - 180 || Math.abs(wz - riverCenterZ(wx)) < 17) continue;
      if (inCityOrBase(wx, wz) || getRoadInfo(wx, wz)[0] < 9.5) continue;
      const th = getTerrainHeight(wx, wz);
      if (th > GROUND_Y + 4.5 || th < GROUND_Y - 0.2) continue;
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
      instMeshes.push(pt, pf);
    }

    const sPts = [];
    for (let i = 0; i < 18; i++) {
      const wx = ox + (hash2(cx * 11 + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 3.7, cz * 9 + 9.4) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wz - riverCenterZ(wx)) < 18 || inCityOrBase(wx, wz) || getRoadInfo(wx, wz)[0] < 6.5) continue;
      const th = getTerrainHeight(wx, wz);
      if (th < GROUND_Y - 0.2 || th > GROUND_Y + 12) continue;
      sPts.push([wx, th, wz, i * 1.7, 0.82 + hash2(wx, wz) * 1.05]);
    }
    if (sPts.length > 0) {
      const sIM = new THREE.InstancedMesh(scrubGeo, scrubMat, sPts.length);
      for (let i = 0; i < sPts.length; i++) {
        const [wx, wy, wz, ry, s] = sPts[i];
        dummy.position.set(wx, wy, wz); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
        sIM.setMatrixAt(i, dummy.matrix);
      }
      grp.add(sIM); instMeshes.push(sIM);
    }

    const rPts = [];
    for (let i = 0; i < 4; i++) {
      const wx = ox + (hash2(cx * 7 + i * 4.1, cz + 6.3) - 0.5) * CHUNK_SIZE, wz = oz + (hash2(cx + i * 8.2, cz * 5 + 1.9) - 0.5) * CHUNK_SIZE;
      if (Math.abs(wz - riverCenterZ(wx)) < 20 || inCityOrBase(wx, wz) || getRoadInfo(wx, wz)[0] < 7.5) continue;
      const th = getTerrainHeight(wx, wz);
      if (th < GROUND_Y - 0.2) continue;
      rPts.push([wx, th, wz, i * 0.4, i * 0.9, 0.7 + hash2(wx, wz) * 1.4]);
    }
    if (rPts.length > 0) {
      const rIM = new THREE.InstancedMesh(rockGeo, M.sandDmg, rPts.length);
      for (let i = 0; i < rPts.length; i++) {
        const [wx, wy, wz, rx, ry, s] = rPts[i];
        dummy.position.set(wx, wy + 0.3 * s, wz); dummy.rotation.set(rx, ry, 0); dummy.scale.set(s * 1.2, s * 0.65, s); dummy.updateMatrix();
        rIM.setMatrixAt(i, dummy.matrix);
      }
      grp.add(rIM); instMeshes.push(rIM);
    }

    scene.add(grp);
    return { group: grp, terrainGeo: geo, instMeshes, ox, oz };
  }

  for (let cx = -12; cx <= -10; cx++) for (let cz = 10; cz <= 12; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

  function updateChunks(px, pz, inAir = false) {
    skyDome.position.set(px, 0, pz);
    dustPts.position.set(px, 0, pz);
    farDesert.visible = !!inAir;

    const pcx = Math.round(px / CHUNK_SIZE), pcz = Math.round(pz / CHUNK_SIZE);
    const buildR = inAir ? 920 : 480;
    const visR = inAir ? 1180 : 500;
    const gridSpan = inAir ? 5 : 3;
    let builtThisFrame = 0;

    for (let dx = -gridSpan; dx <= gridSpan; dx++) for (let dz = -gridSpan; dz <= gridSpan; dz++) {
      const cx = pcx + dx, cz = pcz + dz; if (Math.abs(cx) > 15 || Math.abs(cz) > 15) continue;
      const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE, d = Math.hypot(px - ox, pz - oz), k = cx + ',' + cz;
      let ch = chunks.get(k);
      if (!ch && d < buildR && builtThisFrame < 1) { ch = buildChunk(cx, cz); chunks.set(k, ch); builtThisFrame++; }
      if (ch) ch.group.visible = d < visR;
    }

    const maxChunks = inAir ? 58 : 32;
    const unloadR = inAir ? 1550 : 960;
    if (chunks.size > maxChunks) {
      for (const [k, ch] of chunks) {
        if (Math.hypot(px - ch.ox, pz - ch.oz) > unloadR) {
          scene.remove(ch.group);
          ch.terrainGeo.dispose();
          if (ch.instMeshes) for (const im of ch.instMeshes) if (im.dispose) im.dispose();
          chunks.delete(k);
        }
      }
    }

    arch.updateDistrictLOD(px, pz, inAir);
    if (cityGround && cityGround.update) cityGround.update(px, pz, inAir);
  }

  let flagParity = 0;
  function updateWorld(time, dt, px = 0, pz = 0, inVeh = false) {
    uTime.value = time; arch.updateDoors(dt, px, pz, inVeh);

    for (let i = 0; i < smokePuffs.length; i++) {
      const sm = smokePuffs[i];
      const near = Math.abs(sm.sx - px) < 950 && Math.abs(sm.sz - pz) < 950;
      sm.mesh.visible = near;
      if (!near) continue;
      const t = (time * 0.14 + sm.phase) % 1;
      sm.mesh.position.set(sm.sx + t * 14 * sm.scale, sm.y0 + t * 30 * sm.scale, sm.sz - t * 6 * sm.scale);
      sm.mesh.scale.setScalar((0.8 + t * 4.4) * sm.scale);
      sm.mesh.rotation.y = sm.rotOff + time * 0.18;
    }

    if (arch.beacons && arch.beacons.length > 0) {
      for (let i = 0; i < arch.beacons.length; i++) {
        const b = arch.beacons[i];
        if (b.disabled) continue;
        b.mesh.visible = Math.sin(time * 3.4 + b.phase) > 0.25;
      }
    }

    flagParity ^= 1;
    if (flagParity === 0) {
      const dArr = dustGeo.attributes.position.array;
      for (let i = 0; i < dCnt; i++) { let dx = dArr[i * 3] + dt * 2.2; if (dx > 30) dx = -30; dArr[i * 3] = dx; }
      dustGeo.attributes.position.needsUpdate = true;

      for (let fi = 0; fi < sectorFlags.length; fi++) {
        const fl = sectorFlags[fi];
        if (Math.abs(fl.x - px) > 360 || Math.abs(fl.z - pz) > 360) continue;
        const fp = fl.geom.attributes.position;
        for (let i = 0; i < fp.count; i++) { const fx0 = fl.baseX[i]; fp.setZ(i, Math.sin(time * 3.8 + fx0 * 2.1) * 0.14 * (fx0 / 2.1)); }
        fp.needsUpdate = true;
      }
    }

    for (let i = 0; i < targets.length; i++) {
      const tg = targets[i];
      if (tg.downTimer > 0) {
        tg.downTimer -= dt;
        tg.group.rotation.x += (-1.38 - tg.group.rotation.x) * Math.min(1, dt * 14);
        if (!tg.wasDown) { tg.wasDown = true; tg.mat.color.setHex(0x8e5c33); }
      } else {
        if (tg.group.rotation.x < -0.005) tg.group.rotation.x += (0 - tg.group.rotation.x) * Math.min(1, dt * 6);
        if (tg.wasDown) { tg.wasDown = false; tg.mat.color.setHex(0x2c302e); }
      }
    }
  }

  return {
    colliders, queryColliders: arch.queryColliders, targets, updateWorld, updateChunks, getTerrainHeight, getWalkHeight,
    flagMesh: sectorFlags[0] ? sectorFlags[0].mesh : null,
    flagPos: { x: SECTORS[0].fx, z: SECTORS[0].fz, baseY: GROUND_Y + 0.25 },
    sectorFlags, supplySpots, sectors: SECTORS, smallTowns: SMALL_TOWNS, bridges: BRIDGES, roads: ROADS, roadNodes: ROAD_NODES, roadEdges: ROAD_EDGES,
    mapBuildings: MAP_BUILDINGS, anisoTextures,
    riverCenterZ, roadCenterX, findRoadPath, getRoadInfo, superbase: SUPERBASE, isInSuperbase,
    doors: arch.doors, windows: arch.windows, destructibles: arch.destructibles,
    walkSurfaces: arch.walkSurfaces, ladders: arch.ladders, beacons: arch.beacons,
    findNearestDoor: arch.findNearestDoor, toggleDoor: arch.toggleDoor,
    hitWindow: arch.hitWindow, damageStructure: arch.damageStructure,
    getFloorHeight: arch.getFloorHeight, getRoofHeight: arch.getRoofHeight, arch,
    skyDome, dustPts, farDesert, cityGround
  };
}
