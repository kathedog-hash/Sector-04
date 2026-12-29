import * as THREE from 'three';
import { createArchitecture, GROUND_Y } from './architecture.js';
import { populateCityGround } from './cityProps.js';

export const WORLD_HALF = 3000; // 6km x 6km Theater
export const CHUNK_SIZE = 200;

export const SUPERBASE = {
  cx: -2250, cz: 2150,
  minX: -2420, maxX: -2080, minZ: 2040, maxZ: 2260,
  spawnX: -2345, spawnZ: 2192,
  garageX: -2296, garageZ: 2180,
  garageTermX: -2314, garageTermZ: 2184,
  helipadX: -2160, helipadZ: 2076,
  heliTermX: -2184, heliTermZ: 2076,
  gateX: -2080, gateZ: 2165,
  repairX: -2150, repairZ: 2180
};

export function isInSuperbase(x, z, pad = 0) {
  return x >= SUPERBASE.minX - pad && x <= SUPERBASE.maxX + pad && z >= SUPERBASE.minZ - pad && z <= SUPERBASE.maxZ + pad;
}

export function roadCenterX() { return 0; }
export function riverCenterZ(x) { return -260 + Math.sin(x * 0.0018) * 140; }

export const BRIDGES = [
  { name: 'West Valley', x: -2150, z: riverCenterZ(-2150), halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Samarra',     x: -780,  z: riverCenterZ(-780),  halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Baqubah Hwy', x: 680,   z: riverCenterZ(680),   halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true },
  { name: 'Khanaqin',    x: 2180,  z: riverCenterZ(2180),  halfW: 4.5, halfL: 22, deckY: GROUND_Y + 0.24, paved: true }
];

// 15 Spaced-Out Cities Across the 6KM Map (~1.1km - 1.8km apart)
const SECTOR_SPECS = [
  { id: '01', name: 'QALAT GATE',   biome: 'desert',   x: -1180, z: 2080,  gateSide: 'S', gold: false, major: false },
  { id: '02', name: 'AL-SHATRA',    biome: 'desert',   x: 120,   z: 2120,  gateSide: 'S', gold: false, major: false },
  { id: '03', name: 'UMM QASR',     biome: 'desert',   x: 1320,  z: 2140,  gateSide: 'W', gold: true,  major: false },
  { id: '04', name: 'JABAL PASS',   biome: 'mountain', x: 2320,  z: 1920,  gateSide: 'W', gold: false, major: false },
  { id: '05', name: 'AL-KUT',       biome: 'desert',   x: -2220, z: 760,   gateSide: 'S', gold: false, major: false },
  { id: '06', name: 'AL-FALLUJAH',  biome: 'desert',   x: -880,  z: 680,   gateSide: 'S', gold: false, major: false },
  { id: '07', name: 'AL-KESTREL',   biome: 'desert',   x: 480,   z: 620,   gateSide: 'S', gold: true,  major: true  },
  { id: '08', name: 'DARBAND PASS', biome: 'mountain', x: 1980,  z: 680,   gateSide: 'S', gold: false, major: false },
  { id: '09', name: 'AL-RAMADI',    biome: 'river',    x: -2150, z: -520,  gateSide: 'S', gold: false, major: false },
  { id: '10', name: 'SAMARRA',      biome: 'river',    x: -780,  z: -720,  gateSide: 'S', gold: true,  major: false },
  { id: '11', name: 'BAQUBAH',      biome: 'river',    x: 680,   z: -480,  gateSide: 'S', gold: false, major: false },
  { id: '12', name: 'KHANAQIN',     biome: 'river',    x: 2180,  z: -680,  gateSide: 'S', gold: false, major: false },
  { id: '13', name: 'SINJAR',       biome: 'mountain', x: -1980, z: -1860, gateSide: 'S', gold: false, major: false },
  { id: '14', name: 'TIKRIT',       biome: 'mountain', x: -120,  z: -1960, gateSide: 'S', gold: true,  major: true  },
  { id: '15', name: 'MOSUL NORTH',  biome: 'mountain', x: 1940,  z: -1980, gateSide: 'S', gold: false, major: false }
];

export const SECTORS = SECTOR_SPECS.map((s) => {
  const gx = s.gateSide === 'W' ? s.x - 112 : s.x;
  const gz = s.gateSide === 'S' ? s.z + 106 : s.z;
  return {
    id: s.id, name: s.name, biome: s.biome, isMajor: s.major, gold: s.gold,
    x: s.x, z: s.z, fx: s.x + 12, fz: s.z - 12,
    capR: s.major ? 92 : 76, flatR: s.major ? 180 : 150,
    initCap: -1.0, initOwner: -1, captured: false,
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
  SB_POOL:  { x: -2220, z: 2175, internal: true },
  SB_APRON: { x: -2120, z: 2165, internal: true },
  SB_GATE:  { x: -2045, z: 2165 },
  J_SW:     { x: -1760, z: 2165 },
  J_S1:     { x: -560,  z: 2210 },
  J_S2:     { x: 640,   z: 2180 },
  J_SE:     { x: 1840,  z: 2040 },
  J_W1:     { x: -2180, z: 1460 },
  J_W2:     { x: -2180, z: 220 },
  J_CW1:    { x: -840,  z: 1460 },
  J_CW2:    { x: -820,  z: 120 },
  J_CE1:    { x: 540,   z: 1420 },
  J_CE2:    { x: 600,   z: 140 },
  J_E1:     { x: 2120,  z: 1360 },
  J_E2:     { x: 2120,  z: 140 },
  J_MID_W:  { x: -1550, z: 720 },
  J_MID_C:  { x: -200,  z: 650 },
  J_MID_E:  { x: 1220,  z: 650 },
  J_RV_W:   { x: -1460, z: -660 },
  J_RV_E:   { x: 1440,  z: -600 },
  J_NW1:    { x: -2080, z: -1200 },
  J_N1:     { x: -440,  z: -1340 },
  J_N2:     { x: 280,   z: -1220 },
  J_NE1:    { x: 2060,  z: -1320 },
  J_N_W:    { x: -1060, z: -1910 },
  J_N_E:    { x: 900,   z: -1970 },
  BR0_S:    { x: -2150, z: riverCenterZ(-2150) + 34 },
  BR0_N:    { x: -2150, z: riverCenterZ(-2150) - 34 },
  BR1_S:    { x: -780,  z: riverCenterZ(-780) + 34 },
  BR1_N:    { x: -780,  z: riverCenterZ(-780) - 34 },
  BR2_S:    { x: 680,   z: riverCenterZ(680) + 34 },
  BR2_N:    { x: 680,   z: riverCenterZ(680) - 34 },
  BR3_S:    { x: 2180,  z: riverCenterZ(2180) + 34 },
  BR3_N:    { x: 2180,  z: riverCenterZ(2180) - 34 }
};
for (const s of SECTORS) {
  ROAD_NODES[s.gateNodeId] = { x: s.gateX, z: s.gateZ };
  ROAD_NODES['CTR_' + s.id] = { x: s.x, z: s.z, internal: true };
}

export const ROAD_EDGES = [
  ['SB_POOL', 'SB_APRON', 4.6, 1], ['SB_APRON', 'SB_GATE', 5.0, 1],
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

for (const s of SECTORS) {
  for (const dz of [-98, -50, 0, 50, 98]) ROADS.push([s.x - 108, s.z + dz, s.x + 108, s.z + dz, dz === 0 ? 4.4 : 3.6, 1]);
  for (const dx of [-106, -54, 0, 54, 106]) ROADS.push([s.x + dx, s.z - 100, s.x + dx, s.z + 100, dx === 0 ? 4.4 : 3.6, 1]);
  ROADS.push([s.gateX, s.gateZ, s.x, s.z, 4.4, 1]);
}

function projSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2));
  const cx = ax + vx * t, cz = az + vz * t;
  return [Math.hypot(px - cx, pz - cz), cx, cz, t];
}

function runDijkstra(startId, endId) {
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
    chain.unshift(cur);
    if (cur === startId) break;
    cur = prev.get(cur);
  }
  return { chain, totalCost: dist.get(endId) };
}

function subdividePath(pts, step = 28) {
  if (pts.length < 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = out[out.length - 1], b = pts[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 2.5) continue;
    const n = Math.ceil(d / step);
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

export function findRoadPath(startX, startZ, targetObj) {
  if (!targetObj) return [];
  const destX = targetObj.gateX !== undefined ? targetObj.gateX : targetObj.x;
  const destZ = targetObj.gateZ !== undefined ? targetObj.gateZ : targetObj.z;

  // Target node (either sector gate node, or nearest road node to a custom waypoint)
  let endId = targetObj.gateNodeId || null;
  if (!endId || !ROAD_NODES[endId]) {
    let bestD = 1e9;
    for (const id of Object.keys(ROAD_NODES)) {
      const n = ROAD_NODES[id];
      if (n.internal) continue;
      const d = Math.hypot(n.x - destX, n.z - destZ);
      if (d < bestD) { bestD = d; endId = id; }
    }
  }

  const rawPts = [];
  if (isInSuperbase(startX, startZ, 12)) {
    // Only prepend Superbase exit waypoints strictly EAST of vehicle's current X so it never U-turns!
    const gateWps = [
      [SUPERBASE.cx + 120, SUPERBASE.gateZ + 5],
      [SUPERBASE.gateX - 14, SUPERBASE.gateZ - 7],
      [SUPERBASE.gateX + 14, SUPERBASE.gateZ + 7],
      [ROAD_NODES.SB_GATE.x, ROAD_NODES.SB_GATE.z]
    ];
    for (const pt of gateWps) {
      if (pt[0] > startX + 3) rawPts.push(pt);
    }
    const { chain } = runDijkstra('SB_GATE', endId);
    for (const id of chain) rawPts.push([ROAD_NODES[id].x, ROAD_NODES[id].z]);
  } else {
    // Find nearest road edge so we pick the FORWARD endpoint along the road (prevents 180° turn-around!)
    let bestEdge = null, bestEdDist = 1e9, bestT = 0;
    for (const [idA, idB] of ROAD_EDGES) {
      const a = ROAD_NODES[idA], b = ROAD_NODES[idB];
      if (a.internal || b.internal) continue;
      const [d, , , t] = projSeg(startX, startZ, a.x, a.z, b.x, b.z);
      if (d < bestEdDist) { bestEdDist = d; bestEdge = [idA, idB]; bestT = t; }
    }
    if (bestEdge) {
      const [idA, idB] = bestEdge;
      const a = ROAD_NODES[idA], b = ROAD_NODES[idB];
      const dA = Math.hypot(a.x - startX, a.z - startZ), dB = Math.hypot(b.x - startX, b.z - startZ);
      const resA = runDijkstra(idA, endId), resB = runDijkstra(idB, endId);
      const costA = dA + resA.totalCost, costB = dB + resB.totalCost;
      const chosen = (bestT > 0.15 && bestT < 0.85 && resA.chain[1] === idB) ? resB
        : ((bestT > 0.15 && bestT < 0.85 && resB.chain[1] === idA) ? resA
          : (costA < costB ? resA : resB));
      for (const id of chosen.chain) rawPts.push([ROAD_NODES[id].x, ROAD_NODES[id].z]);
    }
  }

  // Append final destination coords if custom waypoint
  if (!targetObj.gateNodeId) {
    const last = rawPts[rawPts.length - 1];
    if (!last || Math.hypot(destX - last[0], destZ - last[1]) > 5) rawPts.push([destX, destZ]);
  }
  if (rawPts.length === 0) rawPts.push([destX, destZ]);
  return subdividePath(rawPts, 28);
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

// Mountain massifs flanking the passes & open desert ridges across 6KM
const RIDGES = [
  [-2450, -1350, 380, 320, 48], [-1450, -1820, 340, 320, 50], [-820, -1900, 320, 320, 48],
  [540, -1920, 340, 320, 52],   [1280, -1900, 380, 340, 54],  [2520, -1450, 360, 380, 56],
  [2520, 1280, 360, 420, 48],   [1420, 1340, 340, 300, 38],   [2560, 60, 340, 380, 46],
  [-1420, 1340, 340, 280, 28],  [-260, 1380, 340, 280, 32],   [-2540, 40, 300, 360, 34]
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getTerrainHeight(x, z) {
  let h = GROUND_Y;
  let relief = (Math.sin(x * 0.005) * Math.cos(z * 0.0046) + 1) * 1.6;
  for (let i = 0; i < RIDGES.length; i++) {
    const [rx, rz, rw, rd, rh] = RIDGES[i];
    const dx = (x - rx) / rw, dz = (z - rz) / rd;
    const d2 = dx * dx + dz * dz;
    if (d2 < 1.0) {
      const m = 1.0 - d2;
      const crag = 0.85 + 0.15 * Math.sin(x * 0.030 + z * 0.026);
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
  if (edgeD > 2820) {
    const rim = (edgeD - 2820) / 180;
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
  scene.fog = new THREE.FogExp2(0xd2c8b0, 0.0018);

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
  // 1. CONSOLIDATED SOUTHWEST SUPERBASE (X: -2250, Z: +2150)
  // =========================================================================
  const gBase = new THREE.Group();
  const sbx = SUPERBASE.cx, sbz = SUPERBASE.cz;
  const bx0 = SUPERBASE.minX, bx1 = SUPERBASE.maxX, bz0 = SUPERBASE.minZ, bz1 = SUPERBASE.maxZ;

  addGroundPad(gBase, sbx - 15, sbz - 42, 260, 20, M.concDark); // 260m Paved Runway
  addGroundPad(gBase, sbx, sbz - 66, 270, 28, M.conc);          // Flight Line Apron
  addGroundPad(gBase, sbx + 75, sbz + 32, 135, 68, M.concDark); // Motor Pool & Staging
  addGroundPad(gBase, sbx - 90, sbz + 42, 80,  46, M.conc);     // HQ Courtyard & Garage Approach

  for (let rx = sbx - 138; rx <= sbx + 108; rx += 16) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.6), matStripe);
    dash.rotation.x = -Math.PI / 2; dash.position.set(rx, GROUND_Y + 0.08, sbz - 42); gBase.add(dash);
  }
  for (const endX of [sbx - 142, sbx + 112]) {
    for (let kz = sbz - 49; kz <= sbz - 35; kz += 2.8) {
      const pk = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.1), matStripe);
      pk.rotation.x = -Math.PI / 2; pk.position.set(endX, GROUND_Y + 0.08, kz); gBase.add(pk);
    }
  }
  if (dayNight) {
    for (let rx = sbx - 140; rx <= sbx + 110; rx += 35) {
      dayNight.registerLight(rx, GROUND_Y + 0.45, sbz - 51.5, GROUND_Y, true);
      dayNight.registerLight(rx, GROUND_Y + 0.45, sbz - 32.5, GROUND_Y, true);
    }
  }

  // Flight Line: 2 Wide Hangars (20x20, open 16.8m doors), Control Tower, AvGas, Helipad + Spawner Terminal
  arch.addHangar(gBase, sbx - 108, sbz - 88, 20, 20, 7.6, false, true);
  arch.addHangar(gBase, sbx - 76,  sbz - 88, 20, 20, 7.6, false, true);
  arch.addControlTower(gBase, sbx - 42, sbz - 84, false);
  arch.addGasStation(gBase, sbx + 5, sbz - 84, 2, false);
  supplySpots.push([sbx + 5, sbz - 80]);
  arch.addBox(gBase, 1.1, 1.4, 0.9, SUPERBASE.heliTermX, GROUND_Y, SUPERBASE.heliTermZ, M.metal, true, true);
  arch.addBox(gBase, 0.9, 0.5, 0.6, SUPERBASE.heliTermX, GROUND_Y + 1.4, SUPERBASE.heliTermZ, M.lamp, false, false);

  // Spacious Drive-Through Vehicle Garage right next to HQ Spawn + Spawner Terminal!
  arch.addVehicleGarage(gBase, SUPERBASE.garageX, SUPERBASE.garageZ, 24, 22, 6.6);
  arch.addBox(gBase, 1.1, 1.4, 0.9, SUPERBASE.garageTermX, GROUND_Y, SUPERBASE.garageTermZ, M.metal, true, true);
  arch.addBox(gBase, 0.9, 0.5, 0.6, SUPERBASE.garageTermX, GROUND_Y + 1.4, SUPERBASE.garageTermZ, M.lamp, false, false);

  // Motor Pool Pads + Repair/Refuel Depot + Wide Warehouse
  for (const [px, pz] of [[sbx + 30, sbz + 20], [sbx + 30, sbz + 40], [sbx + 55, sbz + 20], [sbx + 55, sbz + 40]]) {
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 5.4), matPadPaint);
    pad.rotation.x = -Math.PI / 2; pad.position.set(px, GROUND_Y + 0.075, pz); gBase.add(pad);
  }
  arch.addGasStation(gBase, SUPERBASE.repairX, SUPERBASE.repairZ, 4, false);
  arch.addWarehouse(gBase, SUPERBASE.repairX + 2, sbz + 56, 15, 18, 6.0, false, true);
  supplySpots.push([SUPERBASE.repairX, SUPERBASE.repairZ], [SUPERBASE.repairX + 5, SUPERBASE.repairZ]);
  if (dayNight) dayNight.registerLight(SUPERBASE.repairX, GROUND_Y + 4.2, SUPERBASE.repairZ, GROUND_Y, true);

  // HQ & Barracks Compound
  arch.addTwoStoryCommandBunker(gBase, sbx - 95, sbz + 24);
  arch.addBarracks(gBase, sbx - 130, sbz + 24, 6.4, 10.6, 3.7, false);
  arch.addBarracks(gBase, sbx - 130, sbz + 50, 6.4, 10.6, 3.7, false);
  arch.addWarehouse(gBase, sbx - 95, sbz + 64, 13, 14, 5.4, false, true);
  arch.addBox(gBase, 1.5, 0.95, 1.2, sbx - 82, GROUND_Y, sbz + 48, M.crate, false, true);
  supplySpots.push([sbx - 82, sbz + 48], [sbx - 95, sbz + 52]);
  if (dayNight) {
    dayNight.registerLight(sbx - 95, GROUND_Y + 3.0, sbz + 31, GROUND_Y, true);
    dayNight.registerLight(sbx - 82, GROUND_Y + 4.2, sbz + 48, GROUND_Y, true);
  }
  addFlag(gBase, sbx - 95, sbz + 36, 0x3b5873);

  // 100m Firing Range
  arch.addDestructibleBox(gBase, 1.0, 1.05, 8.0, sbx - 132, GROUND_Y, sbz + 88, M.sandbag, 200);
  arch.addBox(gBase, 2.2, 4.2, 14.0, sbx - 20, GROUND_Y, sbz + 88, M.concDark, true, true);
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2c302e, shininess: 30, specular: 0x454a46 });
  for (const [tx, tz] of [[sbx - 107, sbz + 85], [sbx - 82, sbz + 89], [sbx - 57, sbz + 86], [sbx - 32, sbz + 90]]) {
    const pv = new THREE.Group(); pv.position.set(tx, GROUND_Y, tz);
    const po = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), M.wood); po.position.y = 0.47;
    const mat = tMatBase.clone();
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat); tr.position.y = 1.25;
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat); hd.position.y = 1.82;
    pv.add(po, tr, hd); pv.userData.dynamic = true; gBase.add(pv);
    targets.push({ group: pv, mat, x: tx, y: GROUND_Y, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }

  // Hesco / Blast Wall Perimeter + Wide Guarded Chicane Gate
  const hw = 3.2, ht = 1.6;
  arch.addHescoWall(gBase, bx1 - bx0, hw, ht, (bx0 + bx1) * 0.5, GROUND_Y, bz0);
  arch.addHescoWall(gBase, bx1 - bx0, hw, ht, (bx0 + bx1) * 0.5, GROUND_Y, bz1);
  arch.addHescoWall(gBase, ht, hw, bz1 - bz0, bx0, GROUND_Y, (bz0 + bz1) * 0.5);
  arch.addHescoWall(gBase, ht, hw, (SUPERBASE.gateZ - 15) - bz0, bx1, GROUND_Y, (bz0 + (SUPERBASE.gateZ - 15)) * 0.5);
  arch.addHescoWall(gBase, ht, hw, bz1 - (SUPERBASE.gateZ + 15), bx1, GROUND_Y, ((SUPERBASE.gateZ + 15) + bz1) * 0.5);
  arch.addHescoWall(gBase, 2.0, hw, 13, bx1 - 14, GROUND_Y, SUPERBASE.gateZ + 10.5);
  arch.addHescoWall(gBase, 2.0, hw, 13, bx1 + 14, GROUND_Y, SUPERBASE.gateZ - 10.5);
  arch.addBox(gBase, 2.8, 2.6, 2.8, bx1, GROUND_Y, SUPERBASE.gateZ - 17.5, M.concDark, true, true);

  const baseTowers = [
    [bx0 + 10, bz0 + 10, bx0 - 22, bz0 - 22], [bx1 - 10, bz0 + 10, bx1 + 22, bz0 - 22],
    [bx0 + 10, bz1 - 10, bx0 - 22, bz1 + 22], [bx1 - 10, bz1 - 10, bx1 + 22, bz1 + 22],
    [bx1 - 6, SUPERBASE.gateZ - 20, bx1 + 28, SUPERBASE.gateZ],
    [bx1 - 6, SUPERBASE.gateZ + 20, bx1 + 28, SUPERBASE.gateZ]
  ];
  for (const [tx, tz, lx, lz] of baseTowers) {
    arch.addGuardTower(gBase, tx, tz);
    if (dayNight) dayNight.registerSearchlight(tx, GROUND_Y + 5.1, tz, lx, GROUND_Y, lz);
  }
  arch.addDistrict(gBase, null, sbx, sbz, 9999);

  // =========================================================================
  // 2. 15 EXPANDED MULTI-BLOCK CITIES + INDOOR, ROOFTOP & TREE GARRISONS
  // =========================================================================
  const STD_BLOCKS = [
    [-27, -25], [27, -25], [-27, 25], [27, 25],
    [-80, -25], [80, -25], [-80, 25], [80, 25],
    [-27, -74], [27, -74], [-27, 74], [27, 74]
  ];
  const MAJOR_BLOCKS = [...STD_BLOCKS, [-80, -74], [80, -74], [-80, 74], [80, 74]];

  for (let idx = 0; idx < SECTORS.length; idx++) {
    const s = SECTORS[idx];
    const blocks = s.isMajor ? MAJOR_BLOCKS : STD_BLOCKS;
    const gCore = new THREE.Group();
    const cityLod = new THREE.Group();
    const roofLookouts = [], indoorGuards = [], compoundGuards = [];

    for (let bi = 0; bi < blocks.length; bi++) {
      const [ox, oz] = blocks[bi];
      const bx = s.x + ox, bz = s.z + oz;
      const bg = new THREE.Group();
      const wm1 = (idx + bi) % 3 === 0 ? M.sandA : ((idx + bi) % 3 === 1 ? M.sandB : M.sandDmg);
      const wm2 = (idx + bi) % 2 === 0 ? M.sandB : M.sandA;
      const role = (bi + idx) % 6;

      if (bi === 1) {
        arch.addMosque(bg, bx - 8, bz - 6, s.gold);
        arch.addIraqiHouse(bg, bx + 11, bz + 7, 9.4, 7.2, { stories: 2, doorSouth: false, awning: true, signIdx: 0, wallMat: wm1, seed: bi + idx });
        arch.addBox(cityLod, 14, 5.5, 11, bx - 8, GROUND_Y, bz - 6, M.sandA, false, false);
        arch.addBox(cityLod, 2.8, 19.5, 2.8, bx, GROUND_Y, bz - 9, M.sandA, false, false);
        indoorGuards.push([bx + 12.2, bz + 7, GROUND_Y + 0.14, true], [bx + 9.8, bz + 7, GROUND_Y + 3.45, true]);
        roofLookouts.push([bx + 11, bz + 7, GROUND_Y + 6.76, true]);
      } else if (bi === 3) {
        arch.addIraqiHouse(bg, bx + 10, bz - 7, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 1, wallMat: wm1, seed: bi });
        arch.addIraqiHouse(bg, bx + 10, bz + 8, 8.8, 6.8, { stories: 1, doorSouth: false, awning: true, signIdx: 3, wallMat: wm2, seed: bi + 1 });
        arch.addIraqiCompound(bg, bx - 10, bz, 15, 14, 1, true, 4, wm2, bi + 2);
        arch.addBox(cityLod, 34, 6.8, 22, bx, GROUND_Y, bz, wm1, false, false);
        indoorGuards.push([bx + 11.2, bz - 7, GROUND_Y + 0.14, true], [bx + 8.8, bz - 7, GROUND_Y + 3.45, true]);
        roofLookouts.push([bx + 10, bz - 7, GROUND_Y + 6.76, true]);
      } else if (role === 0) {
        arch.addIraqiCompound(bg, bx - 9, bz - 5, 16, 14, 2, true, (bi + idx) % 6, wm1, bi);
        arch.addIraqiHouse(bg, bx + 10, bz - 7, 9.0, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: (bi + 2) % 6, wallMat: wm2, seed: bi + 1 });
        arch.addIraqiHouse(bg, bx + 10, bz + 8, 9.4, 7.0, { stories: 2, doorSouth: false, awning: false, signIdx: -1, wallMat: wm1, seed: bi + 2 });
        arch.addBox(cityLod, 32, 6.4, 24, bx, GROUND_Y, bz, wm1, false, false);
        compoundGuards.push([bx - 7, bz + 1]);
        indoorGuards.push([bx + 11.2, bz + 8, GROUND_Y + 0.14, true], [bx + 8.8, bz + 8, GROUND_Y + 3.45, true]);
      } else if (role === 1) {
        arch.addIraqiHouse(bg, bx - 10, bz - 7, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 0, wallMat: wm1, seed: bi });
        arch.addIraqiHouse(bg, bx + 10, bz - 7, 8.8, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: 5, wallMat: wm2, seed: bi + 1 });
        arch.addIraqiHouse(bg, bx - 10, bz + 8, 9.0, 6.8, { stories: 1, doorSouth: false, awning: true, signIdx: 3, wallMat: wm2, seed: bi + 2 });
        arch.addIraqiHouse(bg, bx + 10, bz + 8, 8.6, 6.6, { stories: 1, doorSouth: false, damaged: bi % 2 === 1, wallMat: M.sandDmg, seed: bi + 3 });
        arch.addBox(cityLod, 34, 5.8, 24, bx, GROUND_Y, bz, wm2, false, false);
        indoorGuards.push([bx - 8.8, bz - 7, GROUND_Y + 0.14, true], [bx + 11.2, bz - 7, GROUND_Y + 0.14, true]);
      } else if (role === 2) {
        arch.addIraqiCompound(bg, bx - 10, bz, 16, 22, 1, true, (bi + 1) % 6, wm1, bi);
        arch.addIraqiCompound(bg, bx + 10, bz, 16, 22, 2, false, (bi + 4) % 6, wm2, bi + 1);
        arch.addBox(cityLod, 34, 6.0, 22, bx, GROUND_Y, bz, wm1, false, false);
        compoundGuards.push([bx - 8, bz + 6], [bx + 12, bz - 6]);
      } else if (role === 3) {
        arch.addWarehouse(bg, bx - 9, bz, 14, 17, 5.6, true, true);
        if (bi === 5 || bi === 10) arch.addGasStation(bg, bx + 10, bz - 5, 2, true);
        else arch.addIraqiHouse(bg, bx + 10, bz + 4, 9.2, 7.0, { stories: 2, doorSouth: true, awning: true, signIdx: 4, wallMat: wm1, seed: bi });
        arch.addBox(cityLod, 32, 5.8, 20, bx, GROUND_Y, bz, M.steel, false, false);
        indoorGuards.push([bx - 9, bz + 2, GROUND_Y + 0.14, true]);
      } else if (role === 4) {
        if (s.biome === 'mountain' || bi === 0) arch.addCommandBunker(bg, bx - 9, bz - 5);
        else arch.addIraqiHouse(bg, bx - 9, bz - 5, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 2, wallMat: wm1, seed: bi });
        arch.addIraqiCompound(bg, bx + 10, bz + 3, 16, 15, 1, false, 0, wm2, bi + 1);
        arch.addBox(cityLod, 32, 5.6, 22, bx, GROUND_Y, bz, wm2, false, false);
        indoorGuards.push([bx + 11.2, bz + 5, GROUND_Y + 0.14, true]);
      } else {
        if (s.isMajor && bi === 12) arch.addMosque(bg, bx - 8, bz, !s.gold);
        else arch.addIraqiHouse(bg, bx - 10, bz - 5, 9.4, 7.2, { stories: 2, doorSouth: true, awning: true, signIdx: 0, wallMat: wm1, seed: bi });
        arch.addIraqiHouse(bg, bx + 10, bz - 6, 8.8, 6.8, { stories: 1, doorSouth: true, awning: true, signIdx: 1, wallMat: wm2, seed: bi + 1 });
        addWreck(bg, bx + 8, bz + 10, 0.4 + bi * 0.5);
        arch.addBox(cityLod, 32, 6.4, 22, bx, GROUND_Y, bz, wm1, false, false);
        indoorGuards.push([bx - 8.8, bz - 5, GROUND_Y + 0.14, true], [bx - 11.2, bz - 5, GROUND_Y + 3.45, true]);
      }

      if (dayNight && bi % 3 === 0) dayNight.registerLight(bx, GROUND_Y + 4.4, bz + 16, GROUND_Y, true);
      arch.addDistrict(bg, null, bx, bz, 260);
    }

    for (const [cx, cz] of s.covers) {
      arch.addDestructibleBox(gCore, 3.2, 1.0, 0.68, cx, GROUND_Y, cz, (cx + cz) % 2 === 0 ? M.sandbag : M.conc, 130);
    }
    arch.addBox(gCore, 1.4, 0.95, 1.1, s.crate[0], GROUND_Y, s.crate[1], M.crate, false, true);
    supplySpots.push(s.crate);
    addFlag(gCore, s.fx, s.fz, 0x7d3830);
    arch.addDistrict(gCore, cityLod, s.x, s.z, 270);

    // Street patrols + stationed indoor defenders (stay inside!) + rooftop lookouts + tree ambushers
    CITY_GARRISONS.push(
      { sec: idx, pts: [[s.x - 2, s.z - 65], [s.x - 2, s.z + 65], [s.x + 2, s.z + 20]] },
      { sec: idx, pts: [[s.x - 65, s.z + 2], [s.x + 65, s.z + 2], [s.x + 20, s.z - 2]] },
      { sec: idx, pts: [[s.x - 54, s.z - 45], [s.x - 54, s.z + 45]] },
      { sec: idx, pts: [[s.x + 54, s.z - 45], [s.x + 54, s.z + 45]] }
    );
    for (let r = 0; r < Math.min(2, roofLookouts.length); r++) CITY_GARRISONS.push({ sec: idx, pts: [roofLookouts[r]] });
    const maxIndoor = s.isMajor ? 7 : 5;
    for (let g = 0; g < Math.min(maxIndoor, indoorGuards.length); g++) CITY_GARRISONS.push({ sec: idx, pts: [indoorGuards[g]] });
    for (let c = 0; c < Math.min(2, compoundGuards.length); c++) {
      const [cgx, cgz] = compoundGuards[c];
      CITY_GARRISONS.push({ sec: idx, pts: [[cgx, cgz, GROUND_Y + 0.05, true]] });
    }
    // Roadside palm/tree ambushers outside city approach
    CITY_GARRISONS.push(
      { sec: idx, pts: [[s.gateX - 18, s.gateZ + 24, GROUND_Y, true]] },
      { sec: idx, pts: [[s.gateX + 18, s.gateZ + 28, GROUND_Y, true]] }
    );
  }

  // =========================================================================
  // 3. WATER & BRIDGES (spanning 6KM)
  // =========================================================================
  const riverMat = new THREE.MeshPhongMaterial({ color: 0x3b5c62, specular: 0xb0c2bc, shininess: 48, transparent: true, opacity: 0.86 });
  const rGeo = new THREE.PlaneGeometry(6000, 28, 128, 1); rGeo.rotateX(-Math.PI / 2);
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
  // 4. CHUNK STREAMING (6KM MAP, 36-CHUNK LRU)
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
    const nearEdge = Math.max(Math.abs(ox), Math.abs(oz)) > 2650;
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

  for (let cx = -13; cx <= -9; cx++) for (let cz = 9; cz <= 13; cz++) chunks.set(cx + ',' + cz, buildChunk(cx, cz));

  function updateChunks(px, pz) {
    skyDome.position.set(px, 0, pz); dustPts.position.set(px, 0, pz);
    const pcx = Math.round(px / CHUNK_SIZE), pcz = Math.round(pz / CHUNK_SIZE);
    let builtThisFrame = 0;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const cx = pcx + dx, cz = pcz + dz; if (Math.abs(cx) > 15 || Math.abs(cz) > 15) continue;
      const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE, d = Math.hypot(px - ox, pz - oz), k = cx + ',' + cz;
      let ch = chunks.get(k);
      if (!ch && d < 560 && builtThisFrame < 2) { ch = buildChunk(cx, cz); chunks.set(k, ch); builtThisFrame++; }
      if (ch) ch.group.visible = d < 620;
    }
    if (chunks.size > 36) for (const [k, ch] of chunks) if (Math.hypot(px - ch.ox, pz - ch.oz) > 1100) { scene.remove(ch.group); ch.terrainGeo.dispose(); chunks.delete(k); }
    arch.updateDistrictLOD(px, pz);
    if (cityGround && cityGround.update) cityGround.update(px, pz);
  }

  function updateWorld(time, dt, px = 0, pz = 0, inVeh = false) {
    uTime.value = time; arch.updateDoors(dt, px, pz, inVeh);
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
