import * as THREE from 'three';

export const WORLD_HALF = 500;
export const CHUNK_SIZE = 200; // 5x5 chunks covering -500..+500

export function roadCenterX(z) {
  return 6 + Math.sin(z * 0.016) * 12;
}

// Winds W->E around z=-195, separating South (Sec 04/05/06) & North (Sec 07/08/09)
export function riverCenterZ(x) {
  return -195 + Math.sin(x * 0.008) * 38;
}

// Road network segments [ax, az, bx, bz, halfWidth, type: 1=paved, 0=dirt/trail]
const ROADS = [
  [-12, riverCenterZ(-12), -45, -355, 4.4, 1],  // Center bridge -> Sec 08 Base
  [-45, -355, -285, -340, 4.2, 1],              // Base -> Sec 09 Airfield
  [-45, -355, 210, -315, 4.4, 1],               // Base -> Sec 07 Industrial
  [-12, -30, -235, -125, 3.0, 0],               // Sec 04 -> Sec 05 Forest trail
  [-235, -125, -255, riverCenterZ(-255), 3.0, 0],
  [-255, riverCenterZ(-255), -285, -340, 3.4, 0], // West bridge -> Airfield
  [12, -28, 255, -75, 3.6, 0],                  // Sec 04 -> Sec 06 Village
  [255, -75, 228, riverCenterZ(228), 3.6, 0],
  [228, riverCenterZ(228), 210, -315, 4.0, 1]   // East bridge -> Industrial
];

// Three North-South river bridges
export const BRIDGES = [
  { name: 'West Timber', x: -255, z: riverCenterZ(-255), halfW: 3.1, halfL: 18, deckY: 1.35, paved: false },
  { name: 'Main Hwy', x: -12, z: riverCenterZ(-12), halfW: 3.6, halfL: 19, deckY: 1.45, paved: true },
  { name: 'East Ind.', x: 228, z: riverCenterZ(228), halfW: 3.6, halfL: 19, deckY: 1.45, paved: true }
];

// All 6 strategic sectors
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
  // Original Sector 04 road preserved north only up to the river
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

// Analytical terrain height shared by chunk builder, props, player & bullets
export function getTerrainHeight(x, z) {
  let h =
    Math.sin(x * 0.019) * Math.cos(z * 0.017) * 5.2 +
    Math.sin((x + z) * 0.009) * 4.5 +
    Math.cos(x * 0.045 - z * 0.038) * 1.1;

  // Basin rim moved out from 130 -> 410 so Sector 04 (r<130) is 100% preserved
  const dist = Math.hypot(x, z);
  if (dist > 410) {
    const rim = (dist - 410) / 90;
    h += rim * rim * 40;
  }

  // Exact original Sector 04 & spawn flattening
  h = flattenPad(h, x, z, 0, -28, 14, 28, 1.2);
  h = flattenPad(h, x, z, 0, 0, 6, 14, 0.5);

  // New sector pads (05..09)
  h = flattenPad(h, x, z, -235, -125, 14, 26, 3.6);
  h = flattenPad(h, x, z, 255, -75, 28, 46, 1.8);
  h = flattenPad(h, x, z, 210, -315, 34, 54, 2.1);
  h = flattenPad(h, x, z, -45, -355, 34, 54, 3.0);

  // Flat rectangular runway & hangar apron for Sector 09 Airfield
  const dxA = Math.max(0, Math.abs(x + 285) - 108);
  const dzA = Math.max(0, Math.abs(z + 332) - 34);
  const dAir = Math.hypot(dxA, dzA);
  if (dAir < 26) {
    const t = Math.max(0, Math.min(1, (26 - dAir) / 26));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + 2.4 * s;
  }

  // Carve Kestrel River bed (below water surface y=-0.35)
  const rDist = Math.abs(z - riverCenterZ(x));
  if (rDist < 24) {
    const t = Math.max(0, Math.min(1, (24 - rDist) / 14));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + (-1.85) * s;
  }

  // Southern meadow pond
  const pDist = Math.hypot(x - 135, z - 65);
  if (pDist < 40) {
    const t = Math.max(0, Math.min(1, (40 - pDist) / 18));
    const s = t * t * (3 - 2 * t);
    h = h * (1 - s) + (-1.6) * s;
  }

  // Subtle roadbed recess on original Sec 04 road
  if (z > -190 && z < 230) {
    const rd = Math.abs(x - roadCenterX(z));
    if (rd < 4.5) h -= (1 - rd / 4.5) * 0.18;
  }
  return h;
}

// Walkable surface height (includes all 3 river bridge decks & ramps)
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

export function buildWorld(scene) {
  const colliders = [];
  const targets = [];
  const sectorGroups = [];
  const sectorFlags = [];
  const supplySpots = [];

  // Shared muted military materials (Lambert = fast on Mali-G57)
  const matConcrete = new THREE.MeshLambertMaterial({ color: 0x6f7068 });
  const matConcreteDark = new THREE.MeshLambertMaterial({ color: 0x4b4d46 });
  const matSandbag = new THREE.MeshLambertMaterial({ color: 0x867a5e });
  const matWood = new THREE.MeshLambertMaterial({ color: 0x5c4b37 });
  const matCrate = new THREE.MeshLambertMaterial({ color: 0x4b533b });
  const matMetal = new THREE.MeshLambertMaterial({ color: 0x3a3f3d });
  const matSteel = new THREE.MeshLambertMaterial({ color: 0x565c5e });
  const matRust = new THREE.MeshLambertMaterial({ color: 0x6a4d3f });
  const matPlaster = new THREE.MeshLambertMaterial({ color: 0x8d8878 });
  const matRoof = new THREE.MeshLambertMaterial({ color: 0x4d433a });
  const matRunway = new THREE.MeshLambertMaterial({ color: 0x383a39 });
  const matStripe = new THREE.MeshBasicMaterial({ color: 0xc2c2b6 });

  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3e3226 });
  const cone1Mat = new THREE.MeshLambertMaterial({ color: 0x263421 });
  const cone2Mat = new THREE.MeshLambertMaterial({ color: 0x2f4027 });
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x354229 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x5d5e56 });

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.25, 3.2, 5);
  const cone1Geo = new THREE.ConeGeometry(2.3, 4.8, 6);
  const cone2Geo = new THREE.ConeGeometry(1.75, 4.1, 6);
  const bushGeo = new THREE.DodecahedronGeometry(0.9, 0);
  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);

  function addBox(parent, w, h, d, x, yBottom, z, mat, hard = true, addCol = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, yBottom + h * 0.5, z);
    parent.add(m);
    if (addCol) {
      colliders.push({
        minX: x - w * 0.5, maxX: x + w * 0.5,
        minY: yBottom, maxY: yBottom + h,
        minZ: z - d * 0.5, maxZ: z + d * 0.5,
        hard
      });
    }
    return m;
  }

  function addFlag(parent, fx, fz, initColor) {
    const fy = getTerrainHeight(fx, fz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8.2, 6), matMetal);
    pole.position.set(fx, fy + 4.1, fz);
    parent.add(pole);
    const flagGeom = new THREE.PlaneGeometry(2.1, 1.25, 4, 1);
    flagGeom.translate(1.05, 0, 0);
    const flagMesh = new THREE.Mesh(
      flagGeom,
      new THREE.MeshLambertMaterial({ color: initColor, side: THREE.DoubleSide })
    );
    flagMesh.position.set(fx, fy + 7.2, fz);
    parent.add(flagMesh);
    const baseX = [];
    const fp = flagGeom.attributes.position;
    for (let i = 0; i < fp.count; i++) baseX.push(fp.getX(i));
    sectorFlags.push({ mesh: flagMesh, geom: flagGeom, baseX, baseY: fy, x: fx, z: fz });
    return flagMesh;
  }

  // Helper: small enterable building (door facing +Z or -Z)
  function addHouse(parent, cx, cz, w, d, h, wallMat, roofMat, doorSouth = true) {
    const y = getTerrainHeight(cx, cz);
    const dz = doorSouth ? d * 0.5 - 0.2 : -d * 0.5 + 0.2;
    const bz = doorSouth ? -d * 0.5 + 0.2 : d * 0.5 - 0.2;
    addBox(parent, w, 0.22, d, cx, y - 0.08, cz, matConcreteDark, true, false); // floor
    addBox(parent, w + 0.5, 0.35, d + 0.5, cx, y + h, cz, roofMat, true, true);  // roof
    addBox(parent, w, h, 0.36, cx, y, cz + bz, wallMat, true, true);             // back wall
    addBox(parent, 0.36, h, d, cx - w * 0.5 + 0.18, y, cz, wallMat, true, true); // west
    addBox(parent, 0.36, h, d, cx + w * 0.5 - 0.18, y, cz, wallMat, true, true); // east
    const sideW = (w - 2.1) * 0.5;
    addBox(parent, sideW, h, 0.36, cx - w * 0.5 + sideW * 0.5, y, cz + dz, wallMat, true, true);
    addBox(parent, sideW, h, 0.36, cx + w * 0.5 - sideW * 0.5, y, cz + dz, wallMat, true, true);
  }

  // --- SECTOR 04: ORIGINAL FORWARD OUTPOST (Preserved Identically!) ---
  const g04 = new THREE.Group();
  scene.add(g04);
  const bx = -11.5, bz = -30, by = getTerrainHeight(bx, bz);
  addBox(g04, 7.0, 0.25, 5.2, bx, by - 0.1, bz, matConcreteDark, true, false);
  addBox(g04, 7.4, 0.35, 5.6, bx, by + 2.8, bz, matConcreteDark, true, true);
  addBox(g04, 7.0, 2.85, 0.45, bx, by, bz - 2.38, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 5.2, bx - 3.28, by, bz, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 1.8, bx + 3.28, by, bz - 1.7, matConcrete, true, true);
  addBox(g04, 0.45, 1.2, 1.6, bx + 3.28, by, bz, matConcrete, true, true);
  addBox(g04, 0.45, 0.8, 1.6, bx + 3.28, by + 2.05, bz, matConcrete, true, true);
  addBox(g04, 0.45, 2.85, 1.8, bx + 3.28, by, bz + 1.7, matConcrete, true, true);
  addBox(g04, 2.4, 2.85, 0.45, bx - 2.3, by, bz + 2.38, matConcrete, true, true);
  addBox(g04, 2.4, 2.85, 0.45, bx + 2.3, by, bz + 2.38, matConcrete, true, true);
  addBox(g04, 2.6, 0.95, 0.65, bx + 5.1, getTerrainHeight(bx + 5.1, bz + 2.5), bz + 2.5, matSandbag, false, true);

  const wx = 11.2, wz = -26.5, wy = getTerrainHeight(wx, wz);
  for (const dx of [-1.25, 1.25]) for (const dz of [-1.25, 1.25]) addBox(g04, 0.24, 5.2, 0.24, wx + dx, wy, wz + dz, matWood, false, true);
  addBox(g04, 3.1, 0.22, 3.1, wx, wy + 3.2, wz, matWood, false, false);
  addBox(g04, 3.1, 0.95, 0.16, wx, wy + 3.42, wz - 1.48, matWood, false, false);
  addBox(g04, 3.1, 0.95, 0.16, wx, wy + 3.42, wz + 1.48, matWood, false, false);
  addBox(g04, 0.16, 0.95, 3.1, wx - 1.48, wy + 3.42, wz, matWood, false, false);
  addBox(g04, 0.16, 0.95, 3.1, wx + 1.48, wy + 3.42, wz, matWood, false, false);
  addBox(g04, 3.4, 0.16, 3.4, wx, wy + 5.2, wz, matCrate, true, false);

  for (const [x, z, w, h, d] of [[-2.4, -20, 3.6, 1.0, 0.65], [4.4, -20.5, 3.8, 1.0, 0.65], [-4.2, -41.5, 4.2, 1.05, 0.7], [5.8, -39.5, 3.8, 1.05, 0.7]]) {
    addBox(g04, w, h, d, x, getTerrainHeight(x, z), z, matSandbag, false, true);
  }
  for (const [x, z, w, h, d] of [[6.6, -25.0, 1.3, 0.95, 1.0], [7.9, -25.3, 0.9, 0.75, 0.9], [-6.6, -34.2, 1.4, 1.0, 1.1], [-12.2, -30.5, 1.1, 0.85, 0.95]]) {
    addBox(g04, w, h, d, x, getTerrainHeight(x, z), z, matCrate, false, true);
  }
  const flagMesh04 = addFlag(g04, 6.2, -31.5, 0x7d3830);
  supplySpots.push([6.6, -25.0]);

  // Exact 4 Steel Range Targets (sightlines preserved!)
  const sightTargets = [[0, -39], [15, -64], [-18, -102], [24, -148]];
  const tMatBase = new THREE.MeshPhongMaterial({ color: 0x2f3331, shininess: 40 });
  const tPostMat = new THREE.MeshLambertMaterial({ color: 0x4b483d });
  for (const [tx, tz] of sightTargets) {
    const ty = getTerrainHeight(tx, tz);
    const pivot = new THREE.Group();
    pivot.position.set(tx, ty, tz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), tPostMat);
    post.position.y = 0.47;
    const mat = tMatBase.clone();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), mat);
    torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), mat);
    head.position.y = 1.82;
    pivot.add(post, torso, head);
    g04.add(pivot);
    targets.push({ group: pivot, mat, x: tx, y: ty, z: tz, radius: 0.48, height: 2.0, downTimer: 0 });
  }
  sectorGroups.push({ group: g04, lod: null, x: 0, z: -28 });

  // --- SECTOR 05: DENSE FOREST OUTPOST ---
  const g05 = new THREE.Group(); scene.add(g05);
  addHouse(g05, -242, -129, 5.2, 4.0, 2.5, matWood, matCrate, true);
  addBox(g05, 4.2, 1.0, 0.7, -231, getTerrainHeight(-231, -118), -118, matSandbag, false, true);
  addBox(g05, 3.6, 1.0, 0.7, -239, getTerrainHeight(-239, -135), -135, matSandbag, false, true);
  addBox(g05, 1.4, 0.95, 1.1, -229, getTerrainHeight(-229, -121), -121, matCrate, false, true);
  addFlag(g05, -235, -125, 0x7d3830);
  supplySpots.push([-229, -121]);
  const lod05 = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 7), matWood);
  lod05.position.set(-235, getTerrainHeight(-235, -125) + 2.5, -125);
  scene.add(lod05);
  sectorGroups.push({ group: g05, lod: lod05, x: -235, z: -125 });

  // --- SECTOR 06: RURAL VILLAGE (3 enterable cottages) ---
  const g06 = new THREE.Group(); scene.add(g06);
  addHouse(g06, 243, -67, 6.8, 5.2, 3.0, matPlaster, matRoof, false);
  addHouse(g06, 267, -70, 6.4, 5.0, 3.0, matPlaster, matRoof, true);
  addHouse(g06, 253, -90, 7.2, 5.4, 3.2, matPlaster, matRoof, true);
  addBox(g06, 6.0, 0.95, 0.55, 255, getTerrainHeight(255, -62), -62, matConcrete, true, true);
  addBox(g06, 0.55, 0.95, 5.5, 242, getTerrainHeight(242, -80), -80, matConcrete, true, true);
  addBox(g06, 1.4, 0.95, 1.1, 249, getTerrainHeight(249, -76), -76, matCrate, false, true);
  addFlag(g06, 255, -75, 0x9a947c);
  supplySpots.push([249, -76]);
  const lod06 = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 16), matPlaster);
  lod06.position.set(255, getTerrainHeight(255, -75) + 2.2, -75);
  scene.add(lod06);
  sectorGroups.push({ group: g06, lod: lod06, x: 255, z: -75 });

  // --- SECTOR 07: INDUSTRIAL AREA (2 open warehouses + smokestack) ---
  const g07 = new THREE.Group(); scene.add(g07);
  function addWarehouse(cx, cz) {
    const y = getTerrainHeight(cx, cz);
    const w = 11.5, d = 15.5, h = 5.0;
    addBox(g07, w, 0.2, d, cx, y - 0.08, cz, matConcreteDark, true, false);
    addBox(g07, w + 0.6, 0.35, d + 0.6, cx, y + h, cz, matMetal, true, true);
    addBox(g07, 0.4, h, d, cx - w * 0.5 + 0.2, y, cz, matSteel, true, true);
    addBox(g07, 0.4, h, d, cx + w * 0.5 - 0.2, y, cz, matSteel, true, true);
    const seg = (w - 4.4) * 0.5;
    addBox(g07, seg, h, 0.4, cx - w * 0.5 + seg * 0.5, y, cz + d * 0.5, matSteel, true, true);
    addBox(g07, seg, h, 0.4, cx + w * 0.5 - seg * 0.5, y, cz + d * 0.5, matSteel, true, true);
    addBox(g07, seg, h, 0.4, cx - w * 0.5 + seg * 0.5, y, cz - d * 0.5, matSteel, true, true);
    addBox(g07, seg, h, 0.4, cx + w * 0.5 - seg * 0.5, y, cz - d * 0.5, matSteel, true, true);
  }
  addWarehouse(192, -315);
  addWarehouse(229, -308);
  // Tall smokestack landmark
  const smkY = getTerrainHeight(232, -334);
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 22, 8), matConcrete);
  stack.position.set(232, smkY + 11, -334);
  g07.add(stack);
  colliders.push({ minX: 230.2, maxX: 233.8, minY: smkY, maxY: smkY + 22, minZ: -335.8, maxZ: -332.2, hard: true });
  // Shipping containers & supply crates
  addBox(g07, 2.5, 2.6, 6.0, 207, getTerrainHeight(207, -332), -332, matRust, true, true);
  addBox(g07, 6.0, 2.6, 2.5, 214, getTerrainHeight(214, -296), -296, matCrate, true, true);
  addBox(g07, 1.4, 0.95, 1.1, 204, getTerrainHeight(204, -305), -305, matCrate, false, true);
  addFlag(g07, 210, -315, 0x7d3830);
  supplySpots.push([204, -305]);
  const lod07 = new THREE.Group();
  const l7a = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 16), matSteel);
  l7a.position.set(210, getTerrainHeight(210, -315) + 3, -315);
  const l7b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 22, 6), matConcrete);
  l7b.position.set(232, smkY + 11, -334);
  lod07.add(l7a, l7b); scene.add(lod07);
  sectorGroups.push({ group: g07, lod: lod07, x: 210, z: -315 });

  // --- SECTOR 08: ENEMY MILITARY INSTALLATION ---
  const g08 = new THREE.Group(); scene.add(g08);
  const b8y = getTerrainHeight(-45, -355);
  // Perimeter walls with South & North wide gates
  addBox(g08, 18, 2.4, 0.65, -62, b8y, -332, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -28, b8y, -332, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -62, b8y, -378, matConcrete, true, true);
  addBox(g08, 18, 2.4, 0.65, -28, b8y, -378, matConcrete, true, true);
  addBox(g08, 0.65, 2.4, 46, -71, b8y, -355, matConcrete, true, true);
  addBox(g08, 0.65, 2.4, 46, -19, b8y, -355, matConcrete, true, true);
  addHouse(g08, -60, -356, 7.6, 5.4, 3.0, matConcrete, matConcreteDark, true);
  addHouse(g08, -30, -356, 7.6, 5.4, 3.0, matConcrete, matConcreteDark, true);
  // Radar/comms tower landmark
  addBox(g08, 2.0, 17, 2.0, -56, b8y, -371, matMetal, true, true);
  addBox(g08, 5.2, 0.5, 1.4, -56, b8y + 17.2, -371, matSteel, true, false);
  addBox(g08, 4.0, 1.0, 0.7, -51, b8y, -342, matSandbag, false, true);
  addBox(g08, 4.0, 1.0, 0.7, -39, b8y, -342, matSandbag, false, true);
  addBox(g08, 1.5, 0.95, 1.1, -45, b8y, -346, matCrate, false, true);
  addFlag(g08, -45, -355, 0x7d3830);
  supplySpots.push([-45, -346]);
  const lod08 = new THREE.Group();
  const l8a = new THREE.Mesh(new THREE.BoxGeometry(44, 4, 38), matConcrete);
  l8a.position.set(-45, b8y + 2, -355);
  const l8b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 18, 2.2), matMetal);
  l8b.position.set(-56, b8y + 9, -371);
  lod08.add(l8a, l8b); scene.add(lod08);
  sectorGroups.push({ group: g08, lod: lod08, x: -45, z: -355 });

  // --- SECTOR 09: REMOTE AIRFIELD & STAGING AREA ---
  const g09 = new THREE.Group(); scene.add(g09);
  const ry9 = 2.48;
  // 210m paved runway + centerline dashes
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(210, 18), matRunway);
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(-285, ry9, -345);
  g09.add(runway);
  for (let rx = -380; rx <= -190; rx += 18) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(8, 0.55), matStripe);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(rx, ry9 + 0.03, -345);
    g09.add(dash);
  }
  // Open-through aircraft hangar
  const hy = getTerrainHeight(-276, -314);
  addBox(g09, 16, 0.2, 14, -276, hy - 0.06, -314, matConcreteDark, true, false);
  addBox(g09, 16.8, 0.45, 14.8, -276, hy + 6.2, -314, matMetal, true, true);
  addBox(g09, 0.45, 6.2, 14, -284, hy, -314, matSteel, true, true);
  addBox(g09, 0.45, 6.2, 14, -268, hy, -314, matSteel, true, true);
  // Airfield control tower landmark
  addBox(g09, 4.2, 12.5, 4.2, -248, hy, -314, matConcrete, true, true);
  addBox(g09, 5.4, 2.2, 5.4, -248, hy + 12.5, -314, matSteel, true, true);
  addBox(g09, 1.6, 0.95, 1.2, -279, hy, -326, matCrate, false, true);
  addFlag(g09, -285, -340, 0x9a947c);
  supplySpots.push([-279, -326]);
  const lod09 = new THREE.Group();
  const l9a = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 14), matSteel);
  l9a.position.set(-276, hy + 3.2, -314);
  const l9b = new THREE.Mesh(new THREE.BoxGeometry(4.5, 14, 4.5), matConcrete);
  l9b.position.set(-248, hy + 7, -314);
  lod09.add(l9a, l9b); scene.add(lod09);
  sectorGroups.push({ group: g09, lod: lod09, x: -285, z: -340 });

  // --- WATER: Kestrel River ribbon & Southern Pond ---
  const riverMat = new THREE.MeshLambertMaterial({ color: 0x3b535c, transparent: true, opacity: 0.84 });
  const rGeo = new THREE.PlaneGeometry(1000, 26, 48, 1);
  rGeo.rotateX(-Math.PI / 2);
  const rPos = rGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const wx = rPos.getX(i);
    rPos.setZ(i, rPos.getZ(i) + riverCenterZ(wx));
    rPos.setY(i, -0.35);
  }
  rGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(rGeo, riverMat));

  const pond = new THREE.Mesh(new THREE.CircleGeometry(33, 20), riverMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(135, -0.35, 65);
  scene.add(pond);

  // --- THREE PHYSICAL BRIDGES ---
  for (const b of BRIDGES) {
    const bm = b.paved ? matConcrete : matWood;
    const deckLen = (b.halfL - 6) * 2;
    addBox(scene, b.halfW * 2, 0.35, deckLen, b.x, b.deckY - 0.35, b.z, bm, b.paved, false);
    // Angled approach ramps (visual only; physics handled by getWalkHeight)
    for (const sgn of [-1, 1]) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(b.halfW * 2, 0.32, 8.6), bm);
      ramp.position.set(b.x, b.deckY * 0.5, b.z + sgn * (b.halfL - 2.5));
      ramp.rotation.x = sgn * 0.16;
      scene.add(ramp);
    }
    // Side curbs
    addBox(scene, 0.35, 0.72, deckLen, b.x - b.halfW + 0.15, b.deckY, b.z, b.paved ? matConcreteDark : matWood, true, false);
    addBox(scene, 0.35, 0.72, deckLen, b.x + b.halfW - 0.15, b.deckY, b.z, b.paved ? matConcreteDark : matWood, true, false);
  }

  // --- LAZY 5x5 CHUNK STREAMING (200x200m chunks, zero seams!) ---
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

    // 16x16 vertex-colored chunk terrain (512 tris/chunk)
    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, 16, 16);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox;
      const wz = pos.getZ(i) + oz;
      const h = getTerrainHeight(wx, wz);
      pos.setY(i, h);

      const n = (hash2(wx * 0.14, wz * 0.14) - 0.5) * 0.08;
      if (h < -0.5) c.setRGB(0.30 + n, 0.28 + n, 0.22 + n);      // wet bank/bed
      else if (h > 14) c.setRGB(0.35 + n, 0.35 + n, 0.31 + n);   // rocky ridge
      else if (h > 6) c.setRGB(0.36 + n, 0.37 + n, 0.25 + n);    // dry highland
      else c.setRGB(0.28 + n, 0.33 + n, 0.22 + n);               // valley grass

      // Sector gravel pads
      if (Math.hypot(wx, wz + 28) < 22) c.lerp(new THREE.Color(0x5d5a4e), 0.7);
      else if (Math.hypot(wx + 45, wz + 355) < 34) c.lerp(new THREE.Color(0x59574f), 0.65);
      else if (Math.hypot(wx - 210, wz + 315) < 38) c.lerp(new THREE.Color(0x53524d), 0.72);

      // Roads (paved asphalt vs dirt/trail)
      const [rd, isPaved] = getRoadInfo(wx, wz);
      if (rd < 4.5) {
        const w = Math.min(1, (4.5 - rd) / 1.8) * 0.92;
        c.lerp(new THREE.Color(isPaved ? 0x3f4240 : 0x635540), w);
      }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, terrainMat);
    mesh.position.set(ox, 0, oz);
    grp.add(mesh);

    // Instanced trees per chunk (dense in Sec 05 Forest!)
    const maxTrees = isForest ? 88 : 34;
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
      trees.push([wx, wz, 0.8 + hash2(wx, wz) * 0.65]);
    }
    if (trees.length > 0) {
      const tr = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
      const c1 = new THREE.InstancedMesh(cone1Geo, cone1Mat, trees.length);
      const c2 = new THREE.InstancedMesh(cone2Geo, cone2Mat, trees.length);
      for (let i = 0; i < trees.length; i++) {
        const [wx, wz, s] = trees[i];
        const y = getTerrainHeight(wx, wz);
        dummy.position.set(wx, y + 1.5 * s, wz);
        dummy.rotation.set(0, hash2(wx, wz) * Math.PI * 2, 0);
        dummy.scale.setScalar(s); dummy.updateMatrix(); tr.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 4.4 * s, wz); dummy.updateMatrix(); c1.setMatrixAt(i, dummy.matrix);
        dummy.position.set(wx, y + 6.9 * s, wz); dummy.updateMatrix(); c2.setMatrixAt(i, dummy.matrix);
      }
      grp.add(tr, c1, c2);
    }

    // Instanced shrubs & rocks per chunk
    const bIM = new THREE.InstancedMesh(bushGeo, bushMat, 14);
    for (let i = 0; i < 14; i++) {
      const wx = ox + (hash2(cx + i * 5.3, cz + 2.1) - 0.5) * CHUNK_SIZE;
      const wz = oz + (hash2(cx + i * 3.7, cz + 9.4) - 0.5) * CHUNK_SIZE;
      const y = getTerrainHeight(wx, wz);
      const s = 0.6 + hash2(wx, wz) * 0.7;
      dummy.position.set(wx, Math.max(y, -50) + 0.28 * s, wz);
      dummy.rotation.set(0, i, 0); dummy.scale.set(s * 1.3, s * 0.7, s * 1.2);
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
        const y = getTerrainHeight(wx, wz);
        const s = 0.7 + hash2(wx, wz) * 1.35;
        dummy.position.set(wx, y + 0.35 * s, wz);
        dummy.rotation.set(i * 0.4, i * 0.9, 0); dummy.scale.set(s * 1.2, s * 0.75, s);
      }
      dummy.updateMatrix(); rIM.setMatrixAt(i, dummy.matrix);
    }
    grp.add(rIM);

    scene.add(grp);
    return { group: grp, ox, oz };
  }

  // Pre-warm chunks around spawn immediately
  for (let cx = -1; cx <= 1; cx++) {
    for (let cz = -1; cz <= 0; cz++) {
      const k = cx + ',' + cz;
      chunks.set(k, buildChunk(cx, cz));
    }
  }

  function updateChunks(px, pz) {
    let builtThisFrame = 0;
    for (let cx = -2; cx <= 2; cx++) {
      for (let cz = -2; cz <= 2; cz++) {
        const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
        const d = Math.hypot(px - ox, pz - oz);
        const k = cx + ',' + cz;
        let ch = chunks.get(k);
        if (!ch && d < 460 && builtThisFrame < 1) {
          ch = buildChunk(cx, cz);
          chunks.set(k, ch);
          builtThisFrame++;
        }
        if (ch) ch.group.visible = d < 490;
      }
    }
    // Distance LOD swap for sectors 05..09
    for (const s of sectorGroups) {
      const d = Math.hypot(px - s.x, pz - s.z);
      if (s.lod) {
        const far = d > 380;
        s.group.visible = !far;
        s.lod.visible = far;
      }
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
        tg.mat.color.setHex(0x2f3331);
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
