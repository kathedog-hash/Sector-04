import * as THREE from 'three';

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

function makeCamoGrainTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#efefef'; ctx.fillRect(0, 0, 128, 128);
  const cols = ['#c6c6c0', '#dcdcd4', '#f8f8f2', '#b8b8b0'];
  for (let i = 0; i < 65; i++) {
    const x = h2(i * 3.1, 1.9) * 128, y = h2(i * 1.7, 8.3) * 128;
    const rx = 5 + h2(i, 2.2) * 14, ry = 4 + h2(i, 5.5) * 10;
    ctx.save(); ctx.translate(x, y); ctx.rotate(h2(i, 9.1) * Math.PI);
    ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 0.14; ctx.fillStyle = '#000';
  for (let i = 0; i < 450; i++) ctx.fillRect(h2(i * 1.3, 4.1) * 128, h2(i * 2.9, 7.7) * 128, 2, 1);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d'), g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.4, 'rgba(0,0,0,0.36)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

export function buildSharedAssets(sh) {
  const target = sh || {};
  if (target.sharedSoldierAssets) return target;

  const unifiedMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: makeCamoGrainTex()
  });

  const aoGeo = new THREE.PlaneGeometry(1.0, 0.72);
  aoGeo.rotateX(-Math.PI / 2);

  const assets = {
    unifiedMat,
    tagGeo: new THREE.OctahedronGeometry(0.055, 0),
    flashGeo: new THREE.OctahedronGeometry(0.08, 0),
    aoGeo,
    fabric: [{ color: 0x827d5c }, { color: 0x45493b }],
    gear: [{ color: 0x5c5e48 }, { color: 0x3b3a2e }],
    materials: {
      skin: { color: 0xa88569 },
      skinDark: { color: 0x6b5342 },
      boots: { color: 0x2a2923 },
      bootLeather: { color: 0x3c382d },
      sole: { color: 0x1a1b18 },
      helmet: [{ color: 0x565c41 }, { color: 0x3a3e30 }],
      helmetTrim: { color: 0x252a22 },
      strap: { color: 0x2f3026 },
      pouch: { color: 0x524f3c },
      enemyPouch: { color: 0x3f3c2f },
      canvas: { color: 0x6e6045 },
      metal: { color: 0x3b3f3a },
      gunmetal: { color: 0x282b28 },
      black: { color: 0x1c1f1d },
      wood: { color: 0x734b2e },
      bakelite: { color: 0x543726 },
      lens: { color: 0x243b42 },
      rubber: { color: 0x2a2c25 },
      buckle: { color: 0x78725a },
      blue: new THREE.MeshBasicMaterial({ color: 0x6794b8, transparent: true, opacity: 0.78 }),
      shadow: new THREE.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, depthWrite: false }),
      flash: new THREE.MeshBasicMaterial({ color: 0xffd58a })
    }
  };

  target.legCache = {};
  target.bodyCache = {};
  target.headCache = {};
  target.weaponCache = {};
  target.lodCache = {};
  target.sharedSoldierAssets = assets;
  return target;
}

const ROT_Y_PI = new THREE.Matrix4().makeRotationY(Math.PI);

function mergePartsSingle(parts, unifiedMat, preOffset = null) {
  const list = [];
  const tmpM = new THREE.Matrix4(), offM = new THREE.Matrix4(), cTmp = new THREE.Color();
  if (preOffset) offM.makeTranslation(preOffset[0], preOffset[1], preOffset[2]);

  let vTotal = 0;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part || !part.geometry || !part.material) continue;
    const raw = part.geometry;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    tmpM.copy(part.matrix || new THREE.Matrix4());
    if (preOffset) tmpM.premultiply(offM);
    tmpM.premultiply(ROT_Y_PI);
    g.applyMatrix4(tmpM);
    if (!g.attributes.normal) g.computeVertexNormals();
    cTmp.setHex(typeof part.material.color === 'number' ? part.material.color : 0x808080);
    list.push({ g, cnt: g.attributes.position.count, r: cTmp.r, gr: cTmp.g, b: cTmp.b });
    vTotal += g.attributes.position.count;
    raw.dispose();
  }

  const posArr = new Float32Array(vTotal * 3);
  const normArr = new Float32Array(vTotal * 3);
  const uvArr = new Float32Array(vTotal * 2);
  const colArr = new Float32Array(vTotal * 3);

  let vOff = 0;
  for (let i = 0; i < list.length; i++) {
    const { g, cnt, r, gr, b } = list[i];
    posArr.set(g.attributes.position.array, vOff * 3);
    normArr.set(g.attributes.normal.array, vOff * 3);
    if (g.attributes.uv) uvArr.set(g.attributes.uv.array, vOff * 2);
    for (let k = 0; k < cnt; k++) {
      const ci = (vOff + k) * 3;
      colArr[ci] = r; colArr[ci + 1] = gr; colArr[ci + 2] = b;
    }
    vOff += cnt;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  merged.computeBoundingSphere();
  return { geometry: merged, material: unifiedMat };
}

function buildLodGeometry(entries) {
  let vTotal = 0;
  for (let i = 0; i < entries.length; i++) vTotal += entries[i].geo.attributes.position.count;
  const posArr = new Float32Array(vTotal * 3);
  const normArr = new Float32Array(vTotal * 3);
  const uvArr = new Float32Array(vTotal * 2);
  const colArr = new Float32Array(vTotal * 3);

  let vOff = 0;
  for (let i = 0; i < entries.length; i++) {
    const { geo, ox, oy, oz } = entries[i];
    const p = geo.attributes.position.array;
    const n = geo.attributes.normal.array;
    const u = geo.attributes.uv.array;
    const c = geo.attributes.color.array;
    const cnt = geo.attributes.position.count;

    for (let k = 0; k < cnt; k++) {
      const si = k * 3, di = (vOff + k) * 3;
      posArr[di] = p[si] + ox;
      posArr[di + 1] = p[si + 1] + oy;
      posArr[di + 2] = p[si + 2] + oz;
    }
    normArr.set(n, vOff * 3);
    uvArr.set(u, vOff * 2);
    colArr.set(c, vOff * 3);
    vOff += cnt;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  merged.computeBoundingSphere();
  return merged;
}

export function createSoldierMesh(team, roleIdx, sh) {
  const store = buildSharedAssets(sh);
  const friendly = team === 0, variant = roleIdx % 3;
  const cacheKey = `${friendly ? 'friendly' : 'enemy'}_${variant}`;
  const assets = store.sharedSoldierAssets, M = assets.materials, U = assets.unifiedMat;

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);

  const sphere = (w, h, d, material, x, y, z, sx = 6, sy = 4) => ({ geometry: new THREE.SphereGeometry(1, sx, sy), material, matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d)) });
  const box = (w, h, d, material, x, y, z, rotation = null) => ({ geometry: new THREE.BoxGeometry(w, h, d), material, matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), rotation || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)) });
  const cylinder = (r1, r2, length, material, x, y, z, segments = 6, rotation = null) => ({ geometry: new THREE.CylinderGeometry(r1, r2, length, segments), material, matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), rotation || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)) });
  const qX = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
  const qZ = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);

  const legKey = friendly ? 'F' : 'E';
  if (!store.legCache[legKey]) {
    const leg = [], uniform = assets.fabric[team], sy = 0.94;
    leg.push(
      cylinder(0.105, 0.125, 0.36 * sy, uniform, 0, -0.205 * sy, 0, 6),
      sphere(0.105, 0.18, 0.105, uniform, 0, -0.17 * sy, 0, 6, 4),
      sphere(0.095, 0.10, 0.105, uniform, 0, -0.42 * sy, 0.005),
      box(0.17, 0.15, 0.045, M.rubber, 0, -0.425 * sy, -0.085),
      box(0.135, 0.10, 0.025, M.pouch, 0, -0.42 * sy, -0.115),
      cylinder(0.072, 0.09, 0.29 * sy, uniform, 0, -0.59 * sy, 0, 6),
      cylinder(0.075, 0.09, 0.17 * sy, M.bootLeather, 0, -0.79 * sy, -0.005, 6),
      sphere(0.095, 0.062, 0.145, M.boots, 0, -0.835 * sy, -0.065),
      box(0.17, 0.035, 0.29, M.sole, 0, -0.875 * sy, -0.055),
      box(0.155, 0.042, 0.07, M.rubber, 0, -0.85 * sy, 0.045)
    );
    store.legCache[legKey] = mergePartsSingle(leg, U);
  }
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.105, 0.84, 0); legR.position.set(0.105, 0.84, 0);
  legL.add(new THREE.Mesh(store.legCache[legKey].geometry, store.legCache[legKey].material));
  legR.add(new THREE.Mesh(store.legCache[legKey].geometry, store.legCache[legKey].material));
  body.add(legL, legR);

  if (!store.bodyCache[cacheKey]) {
    const parts = [], uniform = assets.fabric[team], equipment = assets.gear[team], enemy = !friendly;
    parts.push(
      cylinder(0.185, 0.235, 0.38, uniform, 0, 1.035, 0, 7), sphere(0.19, 0.12, 0.115, uniform, 0, 0.86, 0, 6, 4),
      cylinder(0.225, 0.185, 0.36, uniform, 0, 1.285, 0, 7), sphere(0.245, 0.12, 0.12, uniform, 0, 1.41, 0, 6, 4),
      cylinder(0.065, 0.072, 0.13, M.skin, 0, 1.49, 0, 6), cylinder(0.085, 0.09, 0.055, M.pouch, 0, 1.475, 0, 6),
      cylinder(0.195, 0.195, 0.065, M.strap, 0, 0.91, 0, 7), box(0.065, 0.055, 0.035, M.buckle, 0, 0.91, -0.195),
      box(0.37, 0.38, 0.105, enemy ? M.enemyPouch : equipment, 0, 1.24, -0.105),
      box(0.32, 0.29, 0.025, M.strap, 0, 1.24, -0.168)
    );
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.105;
      parts.push(box(0.092, 0.145, 0.075, enemy ? M.canvas : equipment, x, 1.19, -0.195), box(0.09, 0.025, 0.08, M.strap, x, 1.27, -0.195));
    }
    parts.push(
      box(0.095, 0.16, 0.075, M.strap, -0.22, 1.22, 0), box(0.12, 0.13, 0.075, M.pouch, 0.22, 1.12, 0.005),
      box(0.30, 0.39, 0.17, M.strap, 0, 1.28, 0.15), box(0.28, 0.34, 0.16, enemy ? M.canvas : equipment, 0, 1.30, 0.20),
      box(0.27, 0.10, 0.17, M.pouch, 0, 1.49, 0.20), box(0.29, 0.08, 0.16, M.strap, 0, 1.10, 0.20)
    );
    for (const side of [-1, 1]) {
      parts.push(box(0.09, 0.12, 0.09, equipment, side * 0.23, 1.01, 0), box(0.055, 0.36, 0.035, M.strap, side * 0.135, 1.37, 0.035, qZ(side * -0.18)));
    }
    if (friendly) parts.push(cylinder(0.06, 0.06, 0.31, M.rubber, 0, 1.55, 0.20, 6, qZ(Math.PI / 2)));
    else for (let i = 0; i < 4; i++) parts.push(box(0.065, 0.12, 0.045, M.canvas, -0.16 + i * 0.105, 1.34, -0.19));

    for (const side of [-1, 1]) {
      const upperStart = new THREE.Vector3(side * 0.25, 1.34, -0.015), elbow = new THREE.Vector3(side * 0.22, 1.20, -0.18), hand = new THREE.Vector3(side * 0.075, 1.28, -0.42);
      const upperMid = upperStart.clone().add(elbow).multiplyScalar(0.5), upperDir = elbow.clone().sub(upperStart);
      const foreMid = elbow.clone().add(hand).multiplyScalar(0.5), foreDir = hand.clone().sub(elbow);
      const upperQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), upperDir.clone().normalize());
      const foreQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), foreDir.clone().normalize());
      parts.push(
        sphere(0.105, 0.12, 0.11, uniform, side * 0.235, 1.36, -0.015, 6, 4),
        cylinder(0.075, 0.085, upperDir.length(), uniform, upperMid.x, upperMid.y, upperMid.z, 6, upperQ),
        sphere(0.065, 0.065, 0.065, uniform, elbow.x, elbow.y, elbow.z, 5, 4),
        cylinder(0.058, 0.068, foreDir.length(), uniform, foreMid.x, foreMid.y, foreMid.z, 6, foreQ),
        sphere(0.055, 0.048, 0.062, M.rubber, hand.x, hand.y, hand.z - 0.01, 5, 4)
      );
    }
    store.bodyCache[cacheKey] = mergePartsSingle(parts, U);
  }
  body.add(new THREE.Mesh(store.bodyCache[cacheKey].geometry, store.bodyCache[cacheKey].material));

  if (!store.headCache[cacheKey]) {
    const hParts = [], equipment = assets.gear[team];
    hParts.push(
      sphere(0.105, 0.14, 0.105, M.skin, 0, 1.615, 0, 7, 5),
      sphere(0.088, 0.065, 0.095, M.skinDark, 0, 1.55, -0.005, 6, 4),
      box(0.17, 0.025, 0.045, M.skinDark, 0, 1.66, -0.085)
    );
    if (friendly && variant !== 2) {
      hParts.push(
        sphere(0.135, 0.105, 0.14, M.helmet[0], 0, 1.72, 0.015, 8, 5), box(0.25, 0.025, 0.19, M.helmetTrim, 0, 1.67, 0.015),
        box(0.24, 0.027, 0.16, M.strap, 0, 1.735, 0.005), box(0.18, 0.045, 0.035, M.black, 0, 1.67, -0.105),
        box(0.075, 0.038, 0.012, M.lens, -0.045, 1.67, -0.128), box(0.075, 0.038, 0.012, M.lens, 0.045, 1.67, -0.128)
      );
      if (variant === 0) hParts.push(box(0.07, 0.07, 0.045, M.metal, 0, 1.72, -0.13), cylinder(0.006, 0.002, 0.62, M.black, -0.13, 1.86, 0.20, 4, qZ(-0.12)));
    } else if (friendly) {
      hParts.push(cylinder(0.20, 0.19, 0.035, equipment, 0, 1.695, 0.01, 8), sphere(0.115, 0.065, 0.12, equipment, 0, 1.745, 0.01, 7, 4), cylinder(0.125, 0.125, 0.025, M.strap, 0, 1.73, 0.01, 8));
    } else if (variant === 0) {
      hParts.push(sphere(0.135, 0.105, 0.14, M.helmet[1], 0, 1.72, 0.01, 8, 5), box(0.25, 0.025, 0.18, M.helmetTrim, 0, 1.675, 0.01));
    } else if (variant === 1) {
      hParts.push(box(0.205, 0.065, 0.19, M.helmet[1], 0, 1.72, 0.015), box(0.22, 0.025, 0.10, M.helmetTrim, 0, 1.69, -0.055));
    } else {
      hParts.push(sphere(0.135, 0.11, 0.14, M.canvas, 0, 1.71, 0.015, 7, 5), box(0.21, 0.10, 0.06, M.canvas, 0, 1.61, 0.08), box(0.19, 0.11, 0.045, M.canvas, 0.10, 1.62, 0.035));
    }
    store.headCache[cacheKey] = mergePartsSingle(hParts, U, [0, -1.50, 0]);
  }
  const head = new THREE.Group();
  head.position.set(0, 1.50, 0);
  head.add(new THREE.Mesh(store.headCache[cacheKey].geometry, store.headCache[cacheKey].material));
  body.add(head);

  const wpnKey = friendly ? (variant === 0 ? 'M4_OPT' : 'M4') : 'AK';
  if (!store.weaponCache[wpnKey]) {
    const wp = [];
    if (friendly) {
      wp.push(
        box(0.075, 0.085, 0.24, M.black, 0.20, 1.34, 0.04), box(0.09, 0.105, 0.12, M.black, 0.20, 1.34, 0.14),
        cylinder(0.035, 0.035, 0.20, M.metal, 0.20, 1.34, -0.09, 6, qX(Math.PI / 2)),
        box(0.085, 0.085, 0.28, M.gunmetal, 0.20, 1.34, -0.27),
        box(0.065, 0.15, 0.075, M.black, 0.20, 1.245, -0.22, qZ(-0.25)),
        cylinder(0.052, 0.052, 0.36, M.black, 0.20, 1.34, -0.56, 6, qX(Math.PI / 2)),
        cylinder(0.018, 0.018, 0.31, M.gunmetal, 0.20, 1.34, -0.91, 5, qX(Math.PI / 2)),
        cylinder(0.025, 0.025, 0.07, M.black, 0.20, 1.34, -1.08, 5, qX(Math.PI / 2)),
        box(0.065, 0.095, 0.055, M.gunmetal, 0.20, 1.40, -0.84),
        box(0.075, 0.16, 0.075, M.metal, 0.20, 1.22, -0.32, qX(-0.12))
      );
      if (variant === 0) wp.push(box(0.08, 0.055, 0.21, M.black, 0.20, 1.445, -0.30));
      else wp.push(box(0.065, 0.055, 0.25, M.metal, 0.20, 1.43, -0.30));
    } else {
      wp.push(
        box(0.075, 0.09, 0.29, M.wood, 0.20, 1.34, 0.035), box(0.085, 0.10, 0.32, M.gunmetal, 0.20, 1.34, -0.27),
        cylinder(0.05, 0.05, 0.34, M.wood, 0.20, 1.35, -0.58, 6, qX(Math.PI / 2)),
        cylinder(0.025, 0.025, 0.35, M.gunmetal, 0.20, 1.41, -0.57, 5, qX(Math.PI / 2)),
        cylinder(0.018, 0.018, 0.36, M.gunmetal, 0.20, 1.35, -1.00, 5, qX(Math.PI / 2)),
        cylinder(0.027, 0.027, 0.09, M.black, 0.20, 1.35, -1.20, 5, qX(Math.PI / 2)),
        box(0.065, 0.15, 0.08, M.bakelite, 0.20, 1.245, -0.24, qZ(-0.22)),
        box(0.075, 0.17, 0.085, M.bakelite, 0.20, 1.21, -0.34, qX(-0.14))
      );
    }
    store.weaponCache[wpnKey] = mergePartsSingle(wp, U, [-0.20, -1.34, 0.35]);
  }
  const weapon = new THREE.Group();
  weapon.add(new THREE.Mesh(store.weaponCache[wpnKey].geometry, store.weaponCache[wpnKey].material));
  weapon.position.set(-0.20, 1.34, 0.35);
  body.add(weapon);

  // Cached 1-draw-call LOD mesh for distant soldiers (>45m)
  if (!store.lodCache[cacheKey]) {
    store.lodCache[cacheKey] = buildLodGeometry([
      { geo: store.bodyCache[cacheKey].geometry, ox: 0, oy: 0, oz: 0 },
      { geo: store.headCache[cacheKey].geometry, ox: 0, oy: 1.50, oz: 0 },
      { geo: store.legCache[legKey].geometry, ox: -0.105, oy: 0.84, oz: 0 },
      { geo: store.legCache[legKey].geometry, ox: 0.105, oy: 0.84, oz: 0 },
      { geo: store.weaponCache[wpnKey].geometry, ox: -0.20, oy: 1.34, oz: 0.35 }
    ]);
  }
  const lodMesh = new THREE.Mesh(store.lodCache[cacheKey], U);
  lodMesh.visible = false;
  root.add(lodMesh);

  let tag = null;
  if (friendly) {
    tag = new THREE.Mesh(assets.tagGeo, M.blue);
    tag.position.set(0, 1.98, 0); root.add(tag);
  }
  const flash = new THREE.Mesh(assets.flashGeo, M.flash);
  flash.position.set(-0.20, 1.35, friendly ? 1.20 : 1.29); flash.visible = false; root.add(flash);

  const ao = new THREE.Mesh(assets.aoGeo, M.shadow);
  ao.position.set(0, 0.04, 0); root.add(ao);

  return { root, body, lodMesh, head, legL, legR, weapon, flash, tag, ao };
}
