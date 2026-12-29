import * as THREE from 'three';

function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

function makeCamoTex(team = 0) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const friendly = team === 0;
  const cols = friendly
    ? ['#303c28', '#4b5032', '#77704c', '#a19a73', '#252c20', '#62523c']
    : ['#292d24', '#414333', '#55503b', '#292a25', '#665c42', '#353b2c'];

  ctx.fillStyle = friendly ? '#626047' : '#393b30';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = h2(i * 1.3, 4.1) * 256, y = h2(i * 2.9, 7.7) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(220,210,175,0.05)';
    ctx.fillRect(x, y, 1 + (i % 2), 1);
    ctx.fillRect(x, y, 1, 1 + (i % 2));
  }

  for (let i = 0; i < 140; i++) {
    const x = h2(i * 3.1, 1.9) * 256, y = h2(i * 1.7, 8.3) * 256;
    const rx = 4 + h2(i, 2.2) * 18, ry = 3 + h2(i, 5.5) * 12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(h2(i, 9.1) * Math.PI);
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(-rx, -ry * 0.3);
    ctx.bezierCurveTo(-rx * 0.7, -ry * 1.3, rx * 0.4, -ry * 1.1, rx, -ry * 0.1);
    ctx.bezierCurveTo(rx * 1.2, ry * 0.5, rx * 0.4, ry * 1.2, -rx * 0.5, ry);
    ctx.bezierCurveTo(-rx * 1.2, ry * 0.5, -rx * 1.2, -ry * 0.1, -rx, -ry * 0.3);
    ctx.fill(); ctx.restore();
  }

  for (let i = 0; i < 45; i++) {
    const x = h2(i * 4.1, 2.7) * 256, y = h2(i * 5.3, 6.1) * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(210,200,165,0.12)';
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
  const base = friendly ? '#454738' : '#343329';
  const dark = friendly ? '#292e26' : '#22241f';
  const light = friendly ? '#66634a' : '#504a38';

  ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.09)' : 'rgba(220,205,165,0.055)';
    ctx.fillRect(h2(i * 2.1, 3.3) * 256, h2(i * 4.7, 1.8) * 256, 1 + (i % 2), 1);
  }
  ctx.globalAlpha = 0.2;
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = i % 2 === 0 ? dark : light;
    ctx.fillRect(h2(i, 7.1) * 256, h2(i, 2.4) * 256, 4 + (i % 18), 2 + (i % 7));
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(15,18,14,0.65)'; ctx.lineWidth = 1.5;
  for (let y = 18; y < 246; y += 13) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(248, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,165,125,0.16)'; ctx.lineWidth = 1;
  for (let x = 10; x < 248; x += 12) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 248); ctx.stroke(); }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShadowTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.4, 'rgba(0,0,0,0.36)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

function makeFabricBump() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1600; i++) {
    const v = 96 + Math.floor(h2(i * 1.9, 6.2) * 70);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(h2(i * 3.3, 1.1) * 128, h2(i * 1.7, 9.4) * 128, 1 + (i % 2), 1 + (i % 2));
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildSharedAssets(sh) {
  const target = sh || {};
  if (target.sharedSoldierAssets) return target;

  const friendlyCamo = makeCamoTex(0);
  const enemyCamo = makeCamoTex(1);
  const friendlyGear = makeGearTex(0);
  const enemyGear = makeGearTex(1);
  const bump = makeFabricBump();

  const fabric = [
    new THREE.MeshPhongMaterial({ map: friendlyCamo, bumpMap: bump, bumpScale: 0.03, specular: 0x1a1a16, shininess: 8 }),
    new THREE.MeshPhongMaterial({ map: enemyCamo, bumpMap: bump, bumpScale: 0.035, specular: 0x181814, shininess: 8 })
  ];
  const gear = [
    new THREE.MeshPhongMaterial({ map: friendlyGear, bumpMap: bump, bumpScale: 0.04, specular: 0x1c1c18, shininess: 7 }),
    new THREE.MeshPhongMaterial({ map: enemyGear, bumpMap: bump, bumpScale: 0.045, specular: 0x181814, shininess: 7 })
  ];

  const assets = {
    fabric,
    gear,
    materials: {
      skin: new THREE.MeshLambertMaterial({ color: 0xa48267 }),
      skinDark: new THREE.MeshLambertMaterial({ color: 0x6b5342 }),
      boots: new THREE.MeshLambertMaterial({ color: 0x25251f }),
      bootLeather: new THREE.MeshPhongMaterial({ color: 0x39352b, specular: 0x28251e, shininess: 14 }),
      sole: new THREE.MeshLambertMaterial({ color: 0x171815 }),
      helmet: [
        new THREE.MeshPhongMaterial({ color: 0x4b5039, specular: 0x22251e, shininess: 16 }),
        new THREE.MeshPhongMaterial({ color: 0x34382c, specular: 0x242822, shininess: 16 })
      ],
      helmetTrim: new THREE.MeshLambertMaterial({ color: 0x22271f }),
      strap: new THREE.MeshLambertMaterial({ color: 0x292a21 }),
      pouch: new THREE.MeshLambertMaterial({ color: 0x494735 }),
      enemyPouch: new THREE.MeshLambertMaterial({ color: 0x39372b }),
      canvas: new THREE.MeshLambertMaterial({ color: 0x62563d }),
      metal: new THREE.MeshPhongMaterial({ color: 0x30332f, specular: 0x555b54, shininess: 42 }),
      gunmetal: new THREE.MeshPhongMaterial({ color: 0x222522, specular: 0x606660, shininess: 48 }),
      black: new THREE.MeshPhongMaterial({ color: 0x181b19, specular: 0x363a38, shininess: 32 }),
      wood: new THREE.MeshLambertMaterial({ color: 0x68452a }),
      bakelite: new THREE.MeshPhongMaterial({ color: 0x4a3122, specular: 0x2e231c, shininess: 14 }),
      lens: new THREE.MeshPhongMaterial({ color: 0x152226, specular: 0x8fb0bc, shininess: 55 }),
      rubber: new THREE.MeshLambertMaterial({ color: 0x252721 }),
      buckle: new THREE.MeshPhongMaterial({ color: 0x68634e, specular: 0x504c3b, shininess: 28 }),
      blue: new THREE.MeshBasicMaterial({ color: 0x6794b8, transparent: true, opacity: 0.78 }),
      shadow: new THREE.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, depthWrite: false }),
      flash: new THREE.MeshBasicMaterial({ color: 0xffd58a })
    }
  };

  target.legCache = target.legCache || {};
  target.bodyCache = target.bodyCache || {};
  target.sharedSoldierAssets = assets;
  return target;
}

const ROT_Y_PI = new THREE.Matrix4().makeRotationY(Math.PI);

function mergeParts(parts) {
  const groups = new Map();
  const tmpM = new THREE.Matrix4();

  for (const part of parts) {
    if (!part || !part.geometry || !part.material) continue;
    if (!groups.has(part.material)) groups.set(part.material, []);

    const geometry = part.geometry.clone();
    tmpM.multiplyMatrices(ROT_Y_PI, part.matrix || new THREE.Matrix4());
    geometry.applyMatrix4(tmpM);
    const converted = geometry.index ? geometry.toNonIndexed() : geometry;
    groups.get(part.material).push(converted);
    if (converted !== geometry) geometry.dispose();
    part.geometry.dispose();
  }

  const meshes = [];
  for (const [material, list] of groups) {
    const posArr = [], normArr = [], uvArr = [];
    for (const g of list) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.array.length; i++) posArr.push(p.array[i]);
      if (n) for (let i = 0; i < n.array.length; i++) normArr.push(n.array[i]);
      else for (let i = 0; i < p.count * 3; i++) normArr.push(0);
      if (u) for (let i = 0; i < u.array.length; i++) uvArr.push(u.array[i]);
      else for (let i = 0; i < p.count * 2; i++) uvArr.push(0);
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normArr), 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvArr), 2));
    merged.computeBoundingSphere();
    meshes.push({ geometry: merged, material });
  }
  return meshes;
}

export function createSoldierMesh(team, roleIdx, sh) {
  const store = buildSharedAssets(sh);
  const friendly = team === 0;
  const variant = friendly ? (roleIdx % 3) : (roleIdx % 3);
  const cacheKey = `${friendly ? 'friendly' : 'enemy'}_${variant}`;
  const assets = store.sharedSoldierAssets;
  const M = assets.materials;

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const sphere = (w, h, d, material, x, y, z, sx = 7, sy = 5) => ({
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

  const addMerged = (parent, list) => {
    for (let i = 0; i < list.length; i++) {
      parent.add(new THREE.Mesh(list[i].geometry, list[i].material));
    }
  };

  // --- LEGS (scaled slightly in Y so soles rest flush at y = 0) ---
  const legKey = friendly ? 'F' : 'E';
  if (!store.legCache[legKey]) {
    const leg = [];
    const uniform = assets.fabric[team];
    const sy = 0.94;
    leg.push(
      cylinder(0.105, 0.125, 0.36 * sy, uniform, 0, -0.205 * sy, 0, 7),
      sphere(0.105, 0.18, 0.105, uniform, 0, -0.17 * sy, 0, 7, 5),
      sphere(0.095, 0.10, 0.105, uniform, 0, -0.42 * sy, 0.005),
      box(0.17, 0.15, 0.045, M.rubber, 0, -0.425 * sy, -0.085),
      box(0.135, 0.10, 0.025, M.pouch, 0, -0.42 * sy, -0.115),
      box(0.12, 0.012, 0.012, M.strap, 0, -0.37 * sy, -0.132),
      cylinder(0.072, 0.09, 0.29 * sy, uniform, 0, -0.59 * sy, 0, 7),
      sphere(0.076, 0.11, 0.075, uniform, 0, -0.59 * sy, 0.01),
      cylinder(0.075, 0.09, 0.17 * sy, M.bootLeather, 0, -0.79 * sy, -0.005, 7),
      box(0.14, 0.025, 0.14, M.strap, 0, -0.76 * sy, -0.01),
      sphere(0.095, 0.062, 0.145, M.boots, 0, -0.835 * sy, -0.065),
      box(0.17, 0.035, 0.29, M.sole, 0, -0.875 * sy, -0.055),
      box(0.155, 0.042, 0.07, M.rubber, 0, -0.85 * sy, 0.045)
    );
    for (let i = 0; i < 3; i++) leg.push(box(0.105, 0.009, 0.012, M.buckle, 0, (-0.78 - i * 0.025) * sy, -0.075));
    store.legCache[legKey] = mergeParts(leg);
  }

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.105, 0.84, 0);
  legR.position.set(0.105, 0.84, 0);
  body.add(legL, legR);
  addMerged(legL, store.legCache[legKey]);
  addMerged(legR, store.legCache[legKey]);

  // --- BODY, RIG, HELMET & WEAPON ---
  if (!store.bodyCache[cacheKey]) {
    const parts = [];
    const uniform = assets.fabric[team];
    const equipment = assets.gear[team];
    const enemy = !friendly;

    parts.push(
      cylinder(0.185, 0.235, 0.38, uniform, 0, 1.035, 0, 8),
      sphere(0.19, 0.12, 0.115, uniform, 0, 0.86, 0, 7, 5),
      cylinder(0.225, 0.185, 0.36, uniform, 0, 1.285, 0, 8),
      sphere(0.245, 0.12, 0.12, uniform, 0, 1.41, 0, 7, 5),
      cylinder(0.065, 0.072, 0.13, M.skin, 0, 1.49, 0, 7),
      cylinder(0.085, 0.09, 0.055, M.pouch, 0, 1.475, 0, 7),
      cylinder(0.195, 0.195, 0.065, M.strap, 0, 0.91, 0, 9),
      box(0.065, 0.055, 0.035, M.buckle, 0, 0.91, -0.195),
      box(0.37, 0.38, 0.105, enemy ? M.enemyPouch : equipment, 0, 1.24, -0.105),
      box(0.32, 0.29, 0.025, M.strap, 0, 1.24, -0.168)
    );

    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.105;
      parts.push(
        box(0.092, 0.145, 0.075, enemy ? M.canvas : equipment, x, 1.19, -0.195),
        box(0.09, 0.025, 0.08, M.strap, x, 1.27, -0.195),
        box(0.07, 0.012, 0.008, M.buckle, x, 1.285, -0.24)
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
        cylinder(0.06, 0.06, 0.31, M.rubber, 0, 1.55, 0.20, 7, qZ(Math.PI / 2)),
        box(0.025, 0.18, 0.035, M.strap, -0.11, 1.55, 0.17),
        box(0.025, 0.18, 0.035, M.strap, 0.11, 1.55, 0.17)
      );
    } else {
      for (let i = 0; i < 4; i++) parts.push(box(0.065, 0.12, 0.045, M.canvas, -0.16 + i * 0.105, 1.34, -0.19));
    }

    parts.push(
      sphere(0.105, 0.14, 0.105, M.skin, 0, 1.615, 0, 8, 6),
      sphere(0.088, 0.065, 0.095, M.skinDark, 0, 1.55, -0.005, 7, 5),
      sphere(0.105, 0.035, 0.045, M.skinDark, 0, 1.69, -0.035, 7, 4),
      box(0.17, 0.025, 0.045, M.skinDark, 0, 1.66, -0.085),
      sphere(0.022, 0.018, 0.02, M.skinDark, -0.04, 1.655, -0.105, 5, 4),
      sphere(0.022, 0.018, 0.02, M.skinDark, 0.04, 1.655, -0.105, 5, 4)
    );

    if (friendly && variant !== 2) {
      parts.push(
        sphere(0.135, 0.105, 0.14, M.helmet[0], 0, 1.72, 0.015, 9, 6),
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
          sphere(0.035, 0.045, 0.035, M.black, -0.13, 1.62, 0, 6, 4),
          cylinder(0.009, 0.009, 0.10, M.black, -0.13, 1.58, -0.04, 5, qX(Math.PI / 2)),
          sphere(0.012, 0.012, 0.012, M.black, -0.13, 1.57, -0.09, 5, 4),
          cylinder(0.006, 0.002, 0.62, M.black, -0.13, 1.86, 0.20, 5, qZ(-0.12))
        );
      } else {
        for (let i = 0; i < 5; i++) parts.push(box(0.035, 0.08, 0.025, equipment, -0.10 + i * 0.05, 1.74, 0.10));
      }
    } else if (friendly) {
      parts.push(
        cylinder(0.20, 0.19, 0.035, equipment, 0, 1.695, 0.01, 10),
        sphere(0.115, 0.065, 0.12, equipment, 0, 1.745, 0.01, 8, 5),
        cylinder(0.105, 0.12, 0.055, equipment, 0, 1.73, 0.01, 9),
        cylinder(0.125, 0.125, 0.025, M.strap, 0, 1.73, 0.01, 9)
      );
      for (let i = 0; i < 6; i++) parts.push(box(0.045, 0.012, 0.018, equipment, -0.12 + i * 0.048, 1.745, 0.10));
    } else {
      if (variant === 0) {
        parts.push(sphere(0.135, 0.105, 0.14, M.helmet[1], 0, 1.72, 0.01, 9, 6), box(0.25, 0.025, 0.18, M.helmetTrim, 0, 1.675, 0.01));
      } else if (variant === 1) {
        parts.push(box(0.205, 0.065, 0.19, M.helmet[1], 0, 1.72, 0.015), box(0.22, 0.025, 0.10, M.helmetTrim, 0, 1.69, -0.055));
      } else {
        parts.push(sphere(0.135, 0.11, 0.14, M.canvas, 0, 1.71, 0.015, 8, 6), box(0.21, 0.10, 0.06, M.canvas, 0, 1.61, 0.08), box(0.19, 0.11, 0.045, M.canvas, 0.10, 1.62, 0.035));
      }
    }

    for (const side of [-1, 1]) {
      const upperStart = new THREE.Vector3(side * 0.25, 1.34, -0.015);
      const elbow = new THREE.Vector3(side * 0.22, 1.20, -0.18);
      const hand = new THREE.Vector3(side * 0.075, 1.28, -0.42);
      const upperMid = upperStart.clone().add(elbow).multiplyScalar(0.5), upperDir = elbow.clone().sub(upperStart);
      const foreMid = elbow.clone().add(hand).multiplyScalar(0.5), foreDir = hand.clone().sub(elbow);
      const upperQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), upperDir.clone().normalize());
      const foreQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), foreDir.clone().normalize());
      parts.push(
        sphere(0.105, 0.12, 0.11, uniform, side * 0.235, 1.36, -0.015, 7, 5),
        cylinder(0.075, 0.085, upperDir.length(), uniform, upperMid.x, upperMid.y, upperMid.z, 7, upperQ),
        sphere(0.065, 0.065, 0.065, uniform, elbow.x, elbow.y, elbow.z),
        cylinder(0.058, 0.068, foreDir.length(), uniform, foreMid.x, foreMid.y, foreMid.z, 7, foreQ),
        sphere(0.06, 0.055, 0.065, M.strap, hand.x, hand.y, hand.z),
        sphere(0.052, 0.045, 0.06, M.rubber, hand.x, hand.y, hand.z - 0.015, 6, 4)
      );
    }

    if (friendly) {
      parts.push(
        box(0.075, 0.085, 0.24, M.black, 0.20, 1.34, 0.04),
        box(0.09, 0.105, 0.12, M.black, 0.20, 1.34, 0.14),
        box(0.085, 0.12, 0.035, M.rubber, 0.20, 1.34, 0.18),
        cylinder(0.035, 0.035, 0.20, M.metal, 0.20, 1.34, -0.09, 7, qX(Math.PI / 2)),
        box(0.085, 0.085, 0.28, M.gunmetal, 0.20, 1.34, -0.27),
        box(0.082, 0.045, 0.17, M.metal, 0.20, 1.385, -0.28),
        box(0.065, 0.15, 0.075, M.black, 0.20, 1.245, -0.22, qZ(-0.25)),
        cylinder(0.052, 0.052, 0.36, M.black, 0.20, 1.34, -0.56, 8, qX(Math.PI / 2)),
        cylinder(0.018, 0.018, 0.31, M.gunmetal, 0.20, 1.34, -0.91, 7, qX(Math.PI / 2)),
        cylinder(0.025, 0.025, 0.07, M.black, 0.20, 1.34, -1.08, 7, qX(Math.PI / 2)),
        cylinder(0.014, 0.014, 0.055, M.metal, 0.20, 1.34, -1.13, 7, qX(Math.PI / 2)),
        box(0.065, 0.095, 0.055, M.gunmetal, 0.20, 1.40, -0.84),
        cylinder(0.009, 0.009, 0.08, M.metal, 0.20, 1.45, -0.84, 5),
        box(0.075, 0.15, 0.075, M.metal, 0.20, 1.23, -0.32, qX(-0.12)),
        cylinder(0.034, 0.038, 0.13, M.black, 0.20, 1.12, -0.34, 7, qZ(-0.12))
      );
      for (let i = 0; i < 8; i++) parts.push(cylinder(0.054, 0.054, 0.009, M.metal, 0.20, 1.34, -0.40 - i * 0.04, 7, qX(Math.PI / 2)));
      if (variant === 0) parts.push(box(0.08, 0.055, 0.21, M.black, 0.20, 1.445, -0.30), box(0.06, 0.045, 0.10, M.lens, 0.20, 1.45, -0.32));
      else parts.push(box(0.065, 0.055, 0.25, M.metal, 0.20, 1.43, -0.30));
    } else {
      parts.push(
        box(0.075, 0.09, 0.29, M.wood, 0.20, 1.34, 0.035),
        box(0.08, 0.12, 0.07, M.wood, 0.20, 1.34, 0.17),
        box(0.075, 0.105, 0.025, M.black, 0.20, 1.34, 0.185),
        box(0.085, 0.10, 0.32, M.gunmetal, 0.20, 1.34, -0.27),
        box(0.087, 0.025, 0.30, M.metal, 0.20, 1.40, -0.27),
        cylinder(0.05, 0.05, 0.34, M.wood, 0.20, 1.35, -0.58, 7, qX(Math.PI / 2)),
        cylinder(0.025, 0.025, 0.35, M.gunmetal, 0.20, 1.41, -0.57, 7, qX(Math.PI / 2)),
        box(0.07, 0.075, 0.075, M.gunmetal, 0.20, 1.35, -0.82),
        cylinder(0.035, 0.035, 0.08, M.black, 0.20, 1.38, -0.91, 7, qX(Math.PI / 2)),
        cylinder(0.012, 0.012, 0.065, M.metal, 0.20, 1.43, -0.91, 5),
        cylinder(0.018, 0.018, 0.36, M.gunmetal, 0.20, 1.35, -1.00, 7, qX(Math.PI / 2)),
        cylinder(0.027, 0.027, 0.09, M.black, 0.20, 1.35, -1.20, 7, qX(Math.PI / 2)),
        cylinder(0.021, 0.021, 0.045, M.metal, 0.20, 1.35, -1.25, 7, qX(Math.PI / 2)),
        box(0.065, 0.15, 0.08, M.bakelite, 0.20, 1.245, -0.24, qZ(-0.22)),
        box(0.075, 0.16, 0.085, M.bakelite, 0.20, 1.22, -0.34, qX(-0.14)),
        sphere(0.038, 0.09, 0.045, M.bakelite, 0.20, 1.12, -0.36, 6, 5),
        box(0.078, 0.018, 0.08, M.metal, 0.20, 1.13, -0.34)
      );
      for (let i = 0; i < 6; i++) parts.push(box(0.09, 0.009, 0.012, M.black, 0.20, 1.365, -0.15 - i * 0.04));
    }

    store.bodyCache[cacheKey] = mergeParts(parts);
  }

  addMerged(body, store.bodyCache[cacheKey]);

  let tag = null;
  if (friendly) {
    tag = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), M.blue);
    tag.position.set(0, 1.98, 0);
    body.add(tag);
  }

  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), M.flash);
  flash.position.set(-0.20, 1.35, friendly ? 1.20 : 1.29);
  flash.visible = false;
  body.add(flash);

  const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.72), M.shadow);
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(0, 0.04, 0);
  root.add(ao);

  return { root, body, legL, legR, flash, tag, ao };
}
