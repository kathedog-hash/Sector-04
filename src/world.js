import * as THREE from 'three';

export function roadCenterX(z) {
  return 6 + Math.sin(z * 0.016) * 12;
}

// Single analytical height function shared by terrain, props, player & bullets
export function getTerrainHeight(x, z) {
  let h =
    Math.sin(x * 0.019) * Math.cos(z * 0.017) * 5.2 +
    Math.sin((x + z) * 0.009) * 4.5 +
    Math.cos(x * 0.045 - z * 0.038) * 1.1;

  // Natural valley basin rim so edges rise smoothly into fog
  const dist = Math.hypot(x, z);
  if (dist > 130) {
    const rim = (dist - 130) / 80;
    h += rim * rim * 34;
  }

  // Gently level the Sector 04 outpost ridge pad (centered at 0, -28)
  const padDist = Math.hypot(x, z + 28);
  if (padDist < 28) {
    const t = Math.max(0, Math.min(1, (28 - padDist) / 14));
    const smooth = t * t * (3 - 2 * t);
    h = h * (1 - smooth) + 1.2 * smooth;
  }

  // Gently level player spawn point (0, 0)
  const spawnDist = Math.hypot(x, z);
  if (spawnDist < 14) {
    const t = Math.max(0, Math.min(1, (14 - spawnDist) / 8));
    const smooth = t * t * (3 - 2 * t);
    h = h * (1 - smooth) + 0.5 * smooth;
  }

  // Carve subtle flat roadbed
  const rd = Math.abs(x - roadCenterX(z));
  if (rd < 4.5) {
    h -= (1 - rd / 4.5) * 0.18;
  }
  return h;
}

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function buildWorld(scene) {
  const colliders = []; // AABB boxes { minX, maxX, minY, maxY, minZ, maxZ, hard }
  const targets = [];

  // Shared muted military materials (Lambert = fast on Mali-G57)
  const matConcrete = new THREE.MeshLambertMaterial({ color: 0x6f7068 });
  const matConcreteDark = new THREE.MeshLambertMaterial({ color: 0x4b4d46 });
  const matSandbag = new THREE.MeshLambertMaterial({ color: 0x867a5e });
  const matWood = new THREE.MeshLambertMaterial({ color: 0x5c4b37 });
  const matCrate = new THREE.MeshLambertMaterial({ color: 0x4b533b });
  const matMetal = new THREE.MeshLambertMaterial({ color: 0x3a3f3d });

  // --- 1. Terrain mesh (vertex-colored, 420x420m) ---
  const segs = 84;
  const tGeom = new THREE.PlaneGeometry(420, 420, segs, segs);
  tGeom.rotateX(-Math.PI / 2);
  const pos = tGeom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = getTerrainHeight(x, z);
    pos.setY(i, h);

    const n = (hash2(x * 0.15, z * 0.15) - 0.5) * 0.08;
    const rd = Math.abs(x - roadCenterX(z));
    const padDist = Math.hypot(x, z + 28);

    // Muted grass / highland / rock base
    if (h > 13) col.setRGB(0.35 + n, 0.35 + n, 0.31 + n);
    else if (h > 5.5) col.setRGB(0.37 + n, 0.38 + n, 0.26 + n);
    else col.setRGB(0.28 + n, 0.33 + n, 0.22 + n);

    // Gravel outpost pad
    if (padDist < 22) {
      const w = Math.min(1, (22 - padDist) / 6) * 0.7;
      col.lerp(new THREE.Color(0x5d5a4e), w);
    }
    // Dirt supply road
    if (rd < 4.2) {
      const w = Math.min(1, (4.2 - rd) / 1.8) * 0.92;
      col.lerp(new THREE.Color(0x635540), w);
    }

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  tGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  tGeom.computeVertexNormals();
  const terrain = new THREE.Mesh(
    tGeom,
    new THREE.MeshLambertMaterial({ vertexColors: true })
  );
  scene.add(terrain);

  // Helper to place solid box props + matching collider
  function addBox(w, h, d, x, yBottom, z, mat, hard = true, addCol = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, yBottom + h * 0.5, z);
    scene.add(m);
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

  // --- 2. Enterable Concrete Bunker (west side of outpost, door faces South) ---
  const bx = -11.5, bz = -30;
  const by = getTerrainHeight(bx, bz);
  addBox(7.0, 0.25, 5.2, bx, by - 0.1, bz, matConcreteDark, true, false); // floor
  addBox(7.4, 0.35, 5.6, bx, by + 2.8, bz, matConcreteDark, true, true);   // roof
  addBox(7.0, 2.85, 0.45, bx, by, bz - 2.38, matConcrete, true, true);     // north back wall
  addBox(0.45, 2.85, 5.2, bx - 3.28, by, bz, matConcrete, true, true);     // west wall
  addBox(0.45, 2.85, 1.8, bx + 3.28, by, bz - 1.7, matConcrete, true, true); // east wall rear
  addBox(0.45, 1.2, 1.6, bx + 3.28, by, bz, matConcrete, true, true);      // east slit sill
  addBox(0.45, 0.8, 1.6, bx + 3.28, by + 2.05, bz, matConcrete, true, true); // east slit header
  addBox(0.45, 2.85, 1.8, bx + 3.28, by, bz + 1.7, matConcrete, true, true); // east wall front
  addBox(2.4, 2.85, 0.45, bx - 2.3, by, bz + 2.38, matConcrete, true, true); // south left of door
  addBox(2.4, 2.85, 0.45, bx + 2.3, by, bz + 2.38, matConcrete, true, true); // south right of door
  // Sandbag apron outside bunker
  addBox(2.6, 0.95, 0.65, bx + 5.1, getTerrainHeight(bx + 5.1, bz + 2.5), bz + 2.5, matSandbag, false, true);

  // --- 3. Watchtower (east side of outpost) ---
  const wx = 11.2, wz = -26.5;
  const wy = getTerrainHeight(wx, wz);
  for (const dx of [-1.25, 1.25]) {
    for (const dz of [-1.25, 1.25]) {
      addBox(0.24, 5.2, 0.24, wx + dx, wy, wz + dz, matWood, false, true);
    }
  }
  addBox(3.1, 0.22, 3.1, wx, wy + 3.2, wz, matWood, false, false);
  addBox(3.1, 0.95, 0.16, wx, wy + 3.42, wz - 1.48, matWood, false, false);
  addBox(3.1, 0.95, 0.16, wx, wy + 3.42, wz + 1.48, matWood, false, false);
  addBox(0.16, 0.95, 3.1, wx - 1.48, wy + 3.42, wz, matWood, false, false);
  addBox(0.16, 0.95, 3.1, wx + 1.48, wy + 3.42, wz, matWood, false, false);
  addBox(3.4, 0.16, 3.4, wx, wy + 5.2, wz, matCrate, true, false);

  // --- 4. Sandbag barricades & supply crates ---
  const bagSpots = [
    [-2.4, -20, 3.6, 1.0, 0.65],
    [4.4, -20.5, 3.8, 1.0, 0.65],
    [-4.2, -41.5, 4.2, 1.05, 0.7],
    [5.8, -39.5, 3.8, 1.05, 0.7]
  ];
  for (const [x, z, w, h, d] of bagSpots) {
    addBox(w, h, d, x, getTerrainHeight(x, z), z, matSandbag, false, true);
  }
  const crateSpots = [
    [6.6, -25.0, 1.3, 0.95, 1.0],
    [7.9, -25.3, 0.9, 0.75, 0.9],
    [-6.6, -34.2, 1.4, 1.0, 1.1],
    [-12.2, -30.5, 1.1, 0.85, 0.95] // inside bunker cover!
  ];
  for (const [x, z, w, h, d] of crateSpots) {
    addBox(w, h, d, x, getTerrainHeight(x, z), z, matCrate, false, true);
  }

  // --- 5. Sector 04 Flagpole (animated waving banner) ---
  const fx = 6.2, fz = -31.5;
  const fy = getTerrainHeight(fx, fz);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8.2, 6), matMetal);
  pole.position.set(fx, fy + 4.1, fz);
  scene.add(pole);
  const flagGeom = new THREE.PlaneGeometry(2.1, 1.25, 4, 1);
  flagGeom.translate(1.05, 0, 0);
  const flagMesh = new THREE.Mesh(
    flagGeom,
    new THREE.MeshLambertMaterial({ color: 0x3b5873, side: THREE.DoubleSide })
  );
  flagMesh.position.set(fx, fy + 7.2, fz);
  scene.add(flagMesh);

  // --- 6. Instanced Pine Trees (3 draw calls total for 180 trees!) ---
  const treePositions = [];
  const sightTargets = [
    [0, -39], [15, -64], [-18, -102], [24, -148]
  ];
  function nearSightline(tx, tz) {
    for (const [sx, sz] of sightTargets) {
      const lenSq = sx * sx + sz * sz;
      const t = Math.max(0, Math.min(1, (tx * sx + tz * sz) / lenSq));
      if (Math.hypot(tx - sx * t, tz - sz * t) < 6.5) return true;
    }
    return false;
  }

  for (let i = 0; i < 650 && treePositions.length < 180; i++) {
    const x = (hash2(i * 1.7, 3.1) - 0.5) * 350;
    const z = (hash2(i * 2.3, 8.7) - 0.5) * 350;
    if (Math.hypot(x, z) < 15) continue;
    if (Math.hypot(x, z + 28) < 25) continue;
    if (Math.abs(x - roadCenterX(z)) < 7.0) continue;
    if (nearSightline(x, z)) continue;
    treePositions.push([x, z, 0.8 + hash2(i, 19.3) * 0.65]);
  }

  const tc = treePositions.length;
  const trunkIM = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.25, 3.2, 5),
    new THREE.MeshLambertMaterial({ color: 0x3e3226 }),
    tc
  );
  const cone1IM = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.3, 4.8, 6),
    new THREE.MeshLambertMaterial({ color: 0x263421 }),
    tc
  );
  const cone2IM = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.75, 4.1, 6),
    new THREE.MeshLambertMaterial({ color: 0x2f4027 }),
    tc
  );

  const dummy = new THREE.Object3D();
  for (let i = 0; i < tc; i++) {
    const [x, z, s] = treePositions[i];
    const y = getTerrainHeight(x, z);
    const rot = hash2(x, z) * Math.PI * 2;

    dummy.position.set(x, y + 1.5 * s, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    trunkIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 4.4 * s, z);
    dummy.updateMatrix();
    cone1IM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 6.9 * s, z);
    dummy.updateMatrix();
    cone2IM.setMatrixAt(i, dummy.matrix);

    if (Math.hypot(x, z + 28) < 120) {
      colliders.push({
        minX: x - 0.35 * s, maxX: x + 0.35 * s,
        minY: y, maxY: y + 3.2 * s,
        minZ: z - 0.35 * s, maxZ: z + 0.35 * s,
        hard: false
      });
    }
  }
  scene.add(trunkIM, cone1IM, cone2IM);

  // --- 7. Instanced Shrubs & Rocks (2 draw calls total!) ---
  const bushIM = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.9, 0),
    new THREE.MeshLambertMaterial({ color: 0x354229 }),
    75
  );
  for (let i = 0; i < 75; i++) {
    const x = (hash2(i * 5.1, 1.4) - 0.5) * 260;
    const z = (hash2(i * 4.3, 9.2) - 0.5) * 260;
    const y = getTerrainHeight(x, z);
    const s = 0.65 + hash2(i, 4.4) * 0.7;
    dummy.position.set(x, y + 0.28 * s, z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(s * 1.35, s * 0.72, s * 1.2);
    dummy.updateMatrix();
    bushIM.setMatrixAt(i, dummy.matrix);
  }
  scene.add(bushIM);

  const rockIM = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.1, 0),
    new THREE.MeshLambertMaterial({ color: 0x5d5e56 }),
    50
  );
  for (let i = 0; i < 50; i++) {
    const x = (hash2(i * 9.1, 2.7) - 0.5) * 250;
    const z = (hash2(i * 3.7, 6.5) - 0.5) * 250;
    if (Math.hypot(x, z) < 12 || Math.abs(x - roadCenterX(z)) < 5.5) {
      dummy.position.set(999, -50, 999);
      dummy.scale.setScalar(0.01);
      dummy.updateMatrix();
      rockIM.setMatrixAt(i, dummy.matrix);
      continue;
    }
    const y = getTerrainHeight(x, z);
    const s = 0.7 + hash2(i, 12.1) * 1.4;
    dummy.position.set(x, y + 0.35 * s, z);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    dummy.scale.set(s * 1.2, s * 0.75, s);
    dummy.updateMatrix();
    rockIM.setMatrixAt(i, dummy.matrix);
    if (s > 1.2) {
      colliders.push({
        minX: x - 0.85 * s, maxX: x + 0.85 * s,
        minY: y, maxY: y + 1.1 * s,
        minZ: z - 0.85 * s, maxZ: z + 0.85 * s,
        hard: true
      });
    }
  }
  scene.add(rockIM);

  // --- 8. Four Tactical Steel Silhouette Targets (ballistics/drop test) ---
  const tMat = new THREE.MeshPhongMaterial({ color: 0x2f3331, shininess: 40 });
  const tPostMat = new THREE.MeshLambertMaterial({ color: 0x4b483d });
  for (const [tx, tz] of sightTargets) {
    const ty = getTerrainHeight(tx, tz);
    const pivot = new THREE.Group();
    pivot.position.set(tx, ty, tz);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), tPostMat);
    post.position.y = 0.47;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.08), tMat.clone());
    torso.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.08), torso.material);
    head.position.y = 1.82;
    pivot.add(post, torso, head);
    scene.add(pivot);

    targets.push({
      group: pivot,
      mat: torso.material,
      x: tx, y: ty, z: tz,
      radius: 0.48,
      height: 2.0,
      downTimer: 0
    });
  }

  // Flag wave update (minimal vertex motion)
  const baseFlagX = [];
  const fPos = flagGeom.attributes.position;
  for (let i = 0; i < fPos.count; i++) baseFlagX.push(fPos.getX(i));

  function updateWorld(time, dt) {
    for (let i = 0; i < fPos.count; i++) {
      const fx0 = baseFlagX[i];
      fPos.setZ(i, Math.sin(time * 3.8 + fx0 * 2.1) * 0.14 * (fx0 / 2.1));
    }
    fPos.needsUpdate = true;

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

  return { colliders, targets, updateWorld, getTerrainHeight, flagMesh, flagPos: { x: fx, z: fz, baseY: fy } };
}
