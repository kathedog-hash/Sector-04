import * as THREE from 'three';

function makeCamoTex(team = 0) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const friendly = team === 0;
  const colors = friendly
    ? ['#303c28', '#4b5032', '#77704c', '#a19a73', '#252c20', '#62523c']
    : ['#292d24', '#414333', '#55503b', '#292a25', '#665c42', '#353b2c'];

  ctx.fillStyle = friendly ? '#626047' : '#393b30';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(220,210,175,0.05)';
    ctx.fillRect(x, y, 2, 1); ctx.fillRect(x, y, 1, 2);
  }

  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const rx = 4 + Math.random() * 18, ry = 3 + Math.random() * 12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.random() * Math.PI);
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.beginPath();
    ctx.moveTo(-rx, -ry * 0.3);
    ctx.bezierCurveTo(-rx * 0.7, -ry * 1.3, rx * 0.4, -ry * 1.1, rx, -ry * 0.1);
    ctx.bezierCurveTo(rx * 1.2, ry * 0.5, rx * 0.4, ry * 1.2, -rx * 0.5, ry);
    ctx.bezierCurveTo(-rx * 1.2, ry * 0.5, -rx * 1.2, -ry * 0.1, -rx, -ry * 0.3);
    ctx.fill(); ctx.restore();
  }

  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(210,200,165,0.12)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 3, y + 4, x - 3, y + 8, x + 2, y + 12); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGearTex(team = 0) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const friendly = team === 0;
  ctx.fillStyle = friendly ? '#454738' : '#343329';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(220,205,165,0.055)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 1);
  }
  const dark = friendly ? '#292e26' : '#22241f', light = friendly ? '#66634a' : '#504a38';
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? dark : light;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 18, 2 + Math.random() * 7);
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(15,18,14,0.65)'; ctx.lineWidth = 1.5;
  for (let y = 18; y < 245; y += 14) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(248, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,165,125,0.16)'; ctx.lineWidth = 1;
  for (let x = 10; x < 248; x += 14) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 248); ctx.stroke(); }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

export function buildSharedAssets() {
  const makeMat = (color, options = {}) => new THREE.MeshPhongMaterial({
    color, shininess: 8, specular: 0x181816, transparent: false, ...options
  });

  const bcv = document.createElement('canvas'); bcv.width = 128; bcv.height = 128;
  const bctx = bcv.getContext('2d');
  bctx.fillStyle = '#888888'; bctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1200; i++) {
    const v = Math.floor(90 + Math.random() * 85);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const bump = new THREE.CanvasTexture(bcv);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  const friendlyCamo = makeCamoTex(0), enemyCamo = makeCamoTex(1);
  const friendlyGear = makeGearTex(0), enemyGear = makeGearTex(1);

  const fabric = [
    makeMat('#ffffff', { map: friendlyCamo, bumpMap: bump, bumpScale: 0.032, shininess: 8 }),
    makeMat('#ffffff', { map: enemyCamo, bumpMap: bump, bumpScale: 0.036, shininess: 8 })
  ];
  const gear = [
    makeMat('#ffffff', { map: friendlyGear, bumpMap: bump, bumpScale: 0.04, shininess: 7 }),
    makeMat('#ffffff', { map: enemyGear, bumpMap: bump, bumpScale: 0.045, shininess: 7 })
  ];

  const aoGeo = new THREE.PlaneGeometry(0.95, 0.72);
  aoGeo.rotateX(-Math.PI / 2);

  return {
    fabric,
    gear,
    bump,
    aoGeo,
    flashGeo: new THREE.OctahedronGeometry(0.068, 0),
    tagGeo: new THREE.OctahedronGeometry(0.045, 0),
    legCache: {},
    bodyCache: {},
    materials: {
      skin: makeMat('#92745b', { shininess: 6 }),
      skinDark: makeMat('#594638', { shininess: 5 }),
      boots: makeMat('#25251f', { shininess: 10 }),
      bootLeather: makeMat('#39352b', { shininess: 12 }),
      sole: makeMat('#171815', { shininess: 4 }),
      helmet: [makeMat('#464a35', { shininess: 16 }), makeMat('#34382c', { shininess: 16 })],
      helmetTrim: makeMat('#22271f', { shininess: 10 }),
      strap: makeMat('#292a21', { shininess: 6 }),
      pouch: makeMat('#494735', { shininess: 7 }),
      enemyPouch: makeMat('#39372b', { shininess: 7 }),
      canvas: makeMat('#62563d', { shininess: 5 }),
      metal: makeMat('#30332f', { specular: 0x525753, shininess: 42 }),
      gunmetal: makeMat('#242724', { specular: 0x5c625e, shininess: 48 }),
      black: makeMat('#171a18', { specular: 0x3b3e3b, shininess: 35 }),
      wood: makeMat('#68452a', { shininess: 10 }),
      bakelite: makeMat('#382b20', { shininess: 14 }),
      lens: makeMat('#151e20', { specular: 0x7c9ca6, shininess: 52 }),
      rubber: makeMat('#252721', { shininess: 5 }),
      buckle: makeMat('#68634e', { specular: 0x625e4a, shininess: 32 }),
      blue: new THREE.MeshBasicMaterial({ color: 0x428bc5, transparent: true, opacity: 0.8 }),
      shadow: new THREE.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, depthWrite: false }),
      flash: new THREE.MeshBasicMaterial({ color: 0xffd58a })
    }
  };
}

function mergeParts(parts) {
  const flipY = new THREE.Matrix4().makeRotationY(Math.PI);
  const groups = new Map();

  for (const part of parts) {
    if (!part || !part.geometry || !part.material) continue;
    const mat = part.material;
    if (!groups.has(mat)) groups.set(mat, []);
    const g = part.geometry.clone();
    const m = new THREE.Matrix4().multiplyMatrices(flipY, part.matrix || new THREE.Matrix4());
    g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    groups.get(mat).push(g);
    part.geometry.dispose();
  }

  const geometries = [], materials = [];
  for (const [material, list] of groups) {
    let vTotal = 0, iTotal = 0;
    for (const g of list) {
      vTotal += g.attributes.position.count;
      iTotal += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(vTotal * 3), norm = new Float32Array(vTotal * 3), uv = new Float32Array(vTotal * 2);
    const idxOut = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
    let vOff = 0, iOff = 0;
    for (const g of list) {
      const cnt = g.attributes.position.count, idx = g.index ? g.index.array : null;
      pos.set(g.attributes.position.array, vOff * 3);
      norm.set(g.attributes.normal.array, vOff * 3);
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
    merged.computeBoundingSphere();
    geometries.push(merged);
    materials.push(material);
  }
  return { geometries, materials };
}

export function createSoldierMesh(team, roleIdx, sh) {
  const friendly = team === 0;
  const variant = friendly ? (roleIdx % 3) : (roleIdx % 3);
  const legKey = friendly ? 'F' : 'E';
  const cacheKey = `${legKey}_${variant}`;
  const M = sh.materials;

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);

  const sphere = (w, h, d, material, x, y, z, sx = 8, sy = 6) => ({
    geometry: new THREE.SphereGeometry(1, sx, sy),
    material,
    matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d))
  });
  const box = (w, h, d, material, x, y, z, rotation = null) => ({
    geometry: new THREE.BoxGeometry(w, h, d),
    material,
    matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), rotation || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))
  });
  const cylinder = (r1, r2, length, material, x, y, z, segments = 7, rotation = null) => ({
    geometry: new THREE.CylinderGeometry(r1, r2, length, segments),
    material,
    matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), rotation || new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))
  });
  const qX = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
  const qZ = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);

  const addMerged = (parent, result) => {
    for (let i = 0; i < result.geometries.length; i++) parent.add(new THREE.Mesh(result.geometries[i], result.materials[i]));
  };

  // --- LEGS (soles aligned flush to y = 0, hip pivot at y = 0.84) ---
  if (!sh.legCache[legKey]) {
    const uniform = sh.fabric[team];
    const leg = [
      cylinder(0.10, 0.12, 0.36, uniform, 0, -0.18, 0, 8),
      sphere(0.10, 0.18, 0.10, uniform, 0, -0.15, 0, 8, 6),
      sphere(0.092, 0.10, 0.10, uniform, 0, -0.39, 0.005),
      box(0.16, 0.15, 0.045, M.rubber, 0, -0.395, -0.082),
      box(0.13, 0.10, 0.025, M.pouch, 0, -0.39, -0.11),
      box(0.11, 0.012, 0.012, M.strap, 0, -0.34, -0.126),
      cylinder(0.070, 0.088, 0.28, uniform, 0, -0.55, 0, 8),
      sphere(0.074, 0.11, 0.074, uniform, 0, -0.55, 0.01),
      cylinder(0.072, 0.086, 0.16, M.bootLeather, 0, -0.74, -0.005, 8),
      box(0.135, 0.024, 0.135, M.strap, 0, -0.71, -0.01),
      sphere(0.09, 0.062, 0.14, M.boots, 0, -0.785, -0.062),
      box(0.165, 0.032, 0.28, M.sole, 0, -0.822, -0.052),
      box(0.15, 0.042, 0.068, M.rubber, 0, -0.80, 0.042)
    ];
    for (let i = 0; i < 3; i++) leg.push(box(0.10, 0.009, 0.012, M.buckle, 0, -0.73 - i * 0.024, -0.072));
    sh.legCache[legKey] = mergeParts(leg);
  }

  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(0.105, 0.84, 0); legR.position.set(-0.105, 0.84, 0);
  body.add(legL, legR);
  addMerged(legL, sh.legCache[legKey]);
  addMerged(legR, sh.legCache[legKey]);

  // --- TORSO, EQUIPMENT, HEADGEAR, ARMS & WEAPON ---
  if (!sh.bodyCache[cacheKey]) {
    const parts = [];
    const uniform = sh.fabric[team], equipment = sh.gear[team], enemy = !friendly;

    parts.push(
      cylinder(0.185, 0.23, 0.38, uniform, 0, 1.035, 0, 9),
      sphere(0.188, 0.12, 0.115, uniform, 0, 0.86, 0, 8, 6),
      cylinder(0.222, 0.185, 0.36, uniform, 0, 1.285, 0, 9),
      sphere(0.24, 0.12, 0.12, uniform, 0, 1.41, 0, 8, 6),
      cylinder(0.064, 0.07, 0.13, M.skin, 0, 1.49, 0, 8),
      cylinder(0.085, 0.09, 0.055, M.pouch, 0, 1.475, 0, 8),
      cylinder(0.195, 0.195, 0.065, M.strap, 0, 0.91, 0, 10),
      box(0.065, 0.055, 0.035, M.buckle, 0, 0.91, -0.195),
      box(0.36, 0.37, 0.105, enemy ? M.enemyPouch : equipment, 0, 1.24, -0.105),
      box(0.31, 0.28, 0.025, M.strap, 0, 1.24, -0.168)
    );

    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.105;
      parts.push(
        box(0.09, 0.14, 0.072, enemy ? M.canvas : equipment, x, 1.19, -0.195),
        box(0.088, 0.024, 0.078, M.strap, x, 1.27, -0.195),
        box(0.068, 0.012, 0.008, M.buckle, x, 1.285, -0.238)
      );
    }

    parts.push(
      box(0.095, 0.16, 0.075, M.strap, -0.22, 1.22, 0),
      box(0.075, 0.12, 0.055, M.pouch, -0.22, 1.22, -0.045),
      cylinder(0.008, 0.008, 0.18, M.black, -0.23, 1.37, 0, 5),
      box(0.12, 0.13, 0.075, M.pouch, 0.22, 1.12, 0.005),
      box(0.08, 0.035, 0.012, M.strap, 0.22, 1.12, -0.04)
    );

    for (const side of [-1, 1]) {
      parts.push(
        box(0.09, 0.12, 0.09, equipment, side * 0.23, 1.01, 0),
        box(0.065, 0.085, 0.065, M.pouch, side * 0.24, 1.29, -0.01),
        cylinder(0.026, 0.026, 0.065, M.metal, side * 0.24, 1.30, -0.065, 6),
        box(0.055, 0.36, 0.035, M.strap, side * 0.135, 1.37, 0.035, qZ(side * -0.18)),
        box(0.065, 0.12, 0.04, M.buckle, side * 0.14, 1.40, -0.01)
      );
    }

    parts.push(
      box(0.30, 0.39, 0.17, M.strap, 0, 1.28, 0.15),
      box(0.28, 0.34, 0.16, enemy ? M.canvas : equipment, 0, 1.30, 0.20),
      box(0.27, 0.10, 0.17, M.pouch, 0, 1.49, 0.20),
      box(0.29, 0.08, 0.16, M.strap, 0, 1.10, 0.20)
    );

    if (friendly) {
      parts.push(
        cylinder(0.06, 0.06, 0.31, M.rubber, 0, 1.55, 0.20, 8, qZ(Math.PI / 2)),
        box(0.025, 0.18, 0.035, M.strap, -0.11, 1.55, 0.17),
        box(0.025, 0.18, 0.035, M.strap, 0.11, 1.55, 0.17)
      );
    } else {
      for (let i = 0; i < 4; i++) parts.push(box(0.065, 0.12, 0.045, M.canvas, -0.16 + i * 0.105, 1.34, -0.19));
    }

    parts.push(
      sphere(0.105, 0.14, 0.105, M.skin, 0, 1.615, 0, 10, 8),
      sphere(0.088, 0.065, 0.095, M.skinDark, 0, 1.55, -0.005, 8, 5),
      sphere(0.105, 0.035, 0.045, M.skinDark, 0, 1.69, -0.035, 8, 4),
      box(0.17, 0.025, 0.045, M.skinDark, 0, 1.66, -0.085),
      sphere(0.022, 0.018, 0.02, M.skinDark, -0.04, 1.655, -0.105, 5, 4),
      sphere(0.022, 0.018, 0.02, M.skinDark, 0.04, 1.655, -0.105, 5, 4)
    );

    if (friendly && variant !== 2) {
      parts.push(
        sphere(0.135, 0.105, 0.14, M.helmet[0], 0, 1.72, 0.015, 10, 7),
        box(0.25, 0.025, 0.19, M.helmetTrim, 0, 1.67, 0.015),
        box(0.26, 0.018, 0.055, equipment, 0, 1.73, 0.025),
        box(0.24, 0.027, 0.16, M.strap, 0, 1.735, 0.005),
        box(0.18, 0.045, 0.035, M.black, 0, 1.67, -0.105),
        box(0.075, 0.038, 0.012, M.lens, -0.045, 1.67, -0.128),
        box(0.075, 0.038, 0.012, M.lens, 0.045, 1.67, -0.128)
      );
      if (variant === 0) {
        parts.push(
          box(0.07, 0.07, 0.045, M.metal, 0, 1.72, -0.13),
          box(0.045, 0.045, 0.06, M.black, 0, 1.70, -0.16),
          sphere(0.035, 0.045, 0.035, M.black, -0.13, 1.62, 0, 7, 5),
          cylinder(0.009, 0.009, 0.10, M.black, -0.13, 1.58, -0.04, 5, qX(Math.PI / 2)),
          sphere(0.012, 0.012, 0.012, M.black, -0.13, 1.57, -0.09, 5, 4),
          cylinder(0.006, 0.002, 0.62, M.black, -0.13, 1.86, 0.20, 5, qZ(-0.12))
        );
      } else {
        for (let i = 0; i < 5; i++) parts.push(box(0.035, 0.08, 0.025, equipment, -0.10 + i * 0.05, 1.74, 0.10));
      }
    } else if (friendly) {
      parts.push(
        cylinder(0.20, 0.19, 0.035, equipment, 0, 1.695, 0.01, 12),
        sphere(0.115, 0.065, 0.12, equipment, 0, 1.745, 0.01, 9, 6),
        cylinder(0.105, 0.12, 0.055, equipment, 0, 1.73, 0.01, 10),
        cylinder(0.125, 0.125, 0.025, M.strap, 0, 1.73, 0.01, 10)
      );
      for (let i = 0; i < 6; i++) parts.push(box(0.045, 0.012, 0.018, equipment, -0.12 + i * 0.048, 1.745, 0.10));
    } else {
      if (variant === 0) {
        parts.push(sphere(0.135, 0.105, 0.14, M.helmet[1], 0, 1.72, 0.01, 10, 7), box(0.25, 0.025, 0.18, M.helmetTrim, 0, 1.675, 0.01));
      } else if (variant === 1) {
        parts.push(box(0.205, 0.065, 0.19, M.helmet[1], 0, 1.72, 0.015), box(0.22, 0.025, 0.10, M.helmetTrim, 0, 1.69, -0.055));
      } else {
        parts.push(
          sphere(0.135, 0.11, 0.14, M.canvas, 0, 1.71, 0.015, 9, 7),
          box(0.21, 0.10, 0.06, M.canvas, 0, 1.61, 0.08),
          box(0.19, 0.11, 0.045, M.canvas, 0.10, 1.62, 0.035)
        );
      }
    }

    // Arms gripping the rifle stock/pistol grip & handguard
    const armDefs = [
      { sh: [0.235, 1.36, -0.015], el: [0.26, 1.18, -0.10], ha: [0.20, 1.245, -0.22] },
      { sh: [-0.235, 1.36, -0.015], el: [-0.14, 1.17, -0.26], ha: [0.17, 1.31, -0.50] }
    ];
    for (const a of armDefs) {
      const sV = new THREE.Vector3(...a.sh), eV = new THREE.Vector3(...a.el), hV = new THREE.Vector3(...a.ha);
      const uMid = sV.clone().add(eV).multiplyScalar(0.5), uDir = eV.clone().sub(sV);
      const fMid = eV.clone().add(hV).multiplyScalar(0.5), fDir = hV.clone().sub(eV);
      const uQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), uDir.clone().normalize());
      const fQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fDir.clone().normalize());
      parts.push(
        sphere(0.10, 0.115, 0.105, uniform, sV.x, sV.y, sV.z, 8, 6),
        cylinder(0.072, 0.082, uDir.length(), uniform, uMid.x, uMid.y, uMid.z, 8, uQ),
        sphere(0.064, 0.064, 0.064, uniform, eV.x, eV.y, eV.z),
        cylinder(0.056, 0.066, fDir.length(), uniform, fMid.x, fMid.y, fMid.z, 8, fQ),
        sphere(0.054, 0.048, 0.062, M.rubber, hV.x, hV.y, hV.z, 7, 5)
      );
    }

    // Rifle (authored along -Z, automatically rotated to +Z forward by mergeParts)
    if (friendly) {
      parts.push(
        box(0.072, 0.085, 0.24, M.black, 0.20, 1.34, 0.04),
        box(0.085, 0.105, 0.12, M.black, 0.20, 1.34, 0.14),
        box(0.08, 0.12, 0.035, M.rubber, 0.20, 1.34, 0.18),
        cylinder(0.034, 0.034, 0.20, M.metal, 0.20, 1.34, -0.09, 7, qX(Math.PI / 2)),
        box(0.08, 0.085, 0.28, M.gunmetal, 0.20, 1.34, -0.27),
        box(0.078, 0.045, 0.17, M.metal, 0.20, 1.385, -0.28),
        box(0.06, 0.145, 0.07, M.black, 0.20, 1.245, -0.21, qX(0.32)),
        cylinder(0.05, 0.05, 0.36, M.black, 0.20, 1.34, -0.56, 8, qX(Math.PI / 2)),
        cylinder(0.018, 0.018, 0.31, M.gunmetal, 0.20, 1.34, -0.91, 7, qX(Math.PI / 2)),
        cylinder(0.025, 0.025, 0.07, M.black, 0.20, 1.34, -1.08, 7, qX(Math.PI / 2)),
        cylinder(0.014, 0.014, 0.055, M.metal, 0.20, 1.34, -1.13, 7, qX(Math.PI / 2)),
        box(0.062, 0.095, 0.055, M.gunmetal, 0.20, 1.40, -0.84),
        box(0.072, 0.15, 0.072, M.metal, 0.20, 1.23, -0.32, qX(-0.18)),
        cylinder(0.032, 0.036, 0.12, M.black, 0.20, 1.12, -0.35, 7, qX(-0.34))
      );
      for (let i = 0; i < 9; i++) parts.push(cylinder(0.052, 0.052, 0.009, M.metal, 0.20, 1.34, -0.40 - i * 0.036, 8, qX(Math.PI / 2)));
      if (variant === 0) parts.push(box(0.078, 0.055, 0.21, M.black, 0.20, 1.445, -0.30), box(0.058, 0.045, 0.10, M.lens, 0.20, 1.45, -0.32));
      else parts.push(box(0.062, 0.055, 0.25, M.metal, 0.20, 1.43, -0.30));
    } else {
      parts.push(
        box(0.072, 0.09, 0.29, M.wood, 0.20, 1.34, 0.035),
        box(0.078, 0.12, 0.07, M.wood, 0.20, 1.34, 0.17),
        box(0.074, 0.105, 0.025, M.black, 0.20, 1.34, 0.185),
        box(0.08, 0.10, 0.32, M.gunmetal, 0.20, 1.34, -0.27),
        box(0.082, 0.025, 0.30, M.metal, 0.20, 1.40, -0.27),
        cylinder(0.048, 0.048, 0.34, M.wood, 0.20, 1.35, -0.58, 8, qX(Math.PI / 2)),
        cylinder(0.024, 0.024, 0.35, M.gunmetal, 0.20, 1.41, -0.57, 7, qX(Math.PI / 2)),
        box(0.068, 0.075, 0.075, M.gunmetal, 0.20, 1.35, -0.82),
        cylinder(0.034, 0.034, 0.08, M.black, 0.20, 1.38, -0.91, 7, qX(Math.PI / 2)),
        cylinder(0.018, 0.018, 0.36, M.gunmetal, 0.20, 1.35, -1.00, 7, qX(Math.PI / 2)),
        cylinder(0.026, 0.026, 0.09, M.black, 0.20, 1.35, -1.20, 7, qX(Math.PI / 2)),
        cylinder(0.02, 0.02, 0.045, M.metal, 0.20, 1.35, -1.25, 7, qX(Math.PI / 2)),
        box(0.06, 0.145, 0.075, M.bakelite, 0.20, 1.245, -0.22, qX(0.30)),
        box(0.072, 0.16, 0.08, M.bakelite, 0.20, 1.22, -0.34, qX(-0.22)),
        cylinder(0.034, 0.038, 0.13, M.bakelite, 0.20, 1.11, -0.38, 7, qX(-0.42))
      );
      for (let i = 0; i < 6; i++) parts.push(box(0.086, 0.009, 0.012, M.black, 0.20, 1.365, -0.15 - i * 0.04));
    }

    sh.bodyCache[cacheKey] = mergeParts(parts);
  }

  addMerged(body, sh.bodyCache[cacheKey]);

  let tag = null;
  if (friendly) {
    tag = new THREE.Mesh(sh.tagGeo, M.blue);
    tag.scale.set(0.8, 1.3, 0.35);
    tag.position.set(0, 1.98, 0);
    body.add(tag);
  }

  const flash = new THREE.Mesh(sh.flashGeo, M.flash);
  flash.position.set(-0.20, 1.35, friendly ? 1.22 : 1.30);
  flash.visible = false;
  body.add(flash);

  const ao = new THREE.Mesh(sh.aoGeo, M.shadow);
  ao.position.set(0, 0.04, 0);
  root.add(ao);

  return { root, body, legL, legR, flash, tag, ao };
}
