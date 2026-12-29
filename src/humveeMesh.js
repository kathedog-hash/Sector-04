import * as THREE from 'three';

function mergeStaticGroup(group) {
  const byMat = new Map(), toRemove = [];
  for (const ch of group.children) {
    if (!ch.isMesh || ch.userData.dynamic || ch.material.transparent || Array.isArray(ch.material)) continue;
    let list = byMat.get(ch.material.uuid);
    if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
    list.items.push(ch); toRemove.push(ch);
  }
  for (const m of toRemove) group.remove(m);
  for (const { mat, items } of byMat.values()) {
    if (items.length === 1) { group.add(items[0]); continue; }
    const geos = []; let vTotal = 0, iTotal = 0;
    for (const m of items) {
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
    group.add(new THREE.Mesh(merged, mat));
    for (const it of items) it.geometry.dispose();
  }
}

function extrudeSide(pts, width, bev = 0.02) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -width * 0.5); geo.rotateY(Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

function extrudeFront(pts, length, bev = 0.02) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: length, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  geo.translate(0, 0, -length * 0.5); geo.computeVertexNormals();
  return geo;
}

function addGlassShieldPanel(parent, cx, cy, cz, w, h, ry, tiltX, shared) {
  const g = new THREE.Group();
  g.position.set(cx, cy, cz);
  g.rotation.set(tiltX, ry, 0, 'YXZ');
  parent.add(g);
  const addF = (sx, sy, sz, x, y, z, mat = shared.tan) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z); g.add(m);
  };
  addF(w, 0.05, 0.05, 0, h * 0.5, 0, shared.tanDark);
  addF(w, 0.05, 0.05, 0, -h * 0.5, 0, shared.tanDark);
  addF(0.05, h, 0.05, -w * 0.5 + 0.025, 0, 0);
  addF(0.05, h, 0.05, w * 0.5 - 0.025, 0, 0);
  addF(w - 0.08, h - 0.08, 0.025, 0, 0, 0, shared.glass);
}

export function buildHumveeMesh(shared, fns) {
  const { makeWheel, addHeadlights, addDecal, addMountedRoundScope, makeFlashGroup } = fns;
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const wheels = [];
  const add = (geo, mat, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  const ao = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.2), shared.aoMat);
  ao.rotation.x = -Math.PI / 2; ao.position.y = 0.05; root.add(ao);

  // --- Chassis Frame, Diffs, Coil Springs & Diagonal Rear A-Arms (Photos 1 & 2!) ---
  add(new THREE.BoxGeometry(1.18, 0.22, 4.70), shared.darkWell, 0, 0.64, 0);
  add(new THREE.BoxGeometry(2.22, 0.08, 4.72), shared.oliveDark, 0, 0.74, 0);
  for (const az of [-1.66, 1.66]) {
    add(new THREE.SphereGeometry(0.16, 7, 6), shared.metal, 0, 0.54, az, root);
    for (const sx of [-1, 1]) {
      // Exposed diagonal lower A-arms sloping from center diff (0, 0.56) down to wheel hubs (sx*0.92, 0.46)
      add(new THREE.BoxGeometry(0.76, 0.09, 0.16), shared.metal, sx * 0.46, 0.50, az).rotation.z = sx * -0.14;
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.76, 6), shared.metal, sx * 0.46, 0.56, az).rotation.z = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 7), shared.metal, sx * 0.74, 0.70, az);
    }
  }

  // --- Sculpted Contoured Clam-Shell Hood ---
  const hoodGeo = extrudeFront([
    [-1.13, 1.00], [-1.13, 1.08], [-1.06, 1.21], [-0.66, 1.27], [-0.60, 1.33],
    [0.60, 1.33], [0.66, 1.27], [1.06, 1.21], [1.13, 1.08], [1.13, 1.00]
  ], 1.84, 0.025);
  add(hoodGeo, shared.tan, 0, 0.01, -1.52).rotation.x = -0.055;
  add(new THREE.BoxGeometry(0.98, 0.035, 0.78), shared.grille, 0, 1.34, -1.54).rotation.x = -0.055;
  for (const hx of [-0.52, 0.52]) add(new THREE.BoxGeometry(0.10, 0.04, 0.04), shared.metal, hx, 1.26, -2.36);

  // --- Recessed 7-Slot Front Grille + Inset Round Headlights + Amber Pods + Winch Bumper ---
  add(new THREE.BoxGeometry(2.26, 0.12, 0.22), shared.tan, 0, 1.17, -2.38);
  add(new THREE.BoxGeometry(1.66, 0.36, 0.16), shared.tanDark, 0, 0.99, -2.38);
  add(new THREE.BoxGeometry(1.56, 0.28, 0.10), shared.darkWell, 0, 0.99, -2.43);
  for (let sx = -0.36; sx <= 0.37; sx += 0.12) add(new THREE.BoxGeometry(0.052, 0.28, 0.11), shared.tan, sx, 0.99, -2.44);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.24, 0.14, 0.12), shared.tanDark, sgn * 0.98, 1.04, -2.38);
    add(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), shared.amber, sgn * 0.98, 1.04, -2.43).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.26, 0.03, 0.10), shared.metal, sgn * 0.98, 1.12, -2.42);
    add(new THREE.BoxGeometry(0.32, 0.32, 0.28), shared.tan, sgn * 0.97, 0.92, -2.30);
  }
  add(new THREE.BoxGeometry(0.96, 0.30, 0.24), shared.darkWell, 0, 0.72, -2.44);
  add(new THREE.BoxGeometry(2.30, 0.12, 0.22), shared.metal, 0, 0.66, -2.42);
  add(new THREE.BoxGeometry(0.32, 0.06, 0.05), shared.metal, 0, 0.74, -2.56);
  for (const tx of [-0.34, 0.34]) add(new THREE.TorusGeometry(0.055, 0.016, 6, 12), shared.metal, tx, 0.70, -2.58).rotation.y = Math.PI / 2;

  // --- Molded Continuous Wheel Arch Flares + Recessed Wheel Wells ---
  for (const sgn of [-1, 1]) {
    for (const wz of [-1.66, 1.66]) {
      add(extrudeSide([
        [-wz - 0.62, 0.76], [-wz - 0.44, 1.08], [-wz + 0.44, 1.08], [-wz + 0.62, 0.76],
        [-wz + 0.50, 0.76], [-wz + 0.36, 0.99], [-wz - 0.36, 0.99], [-wz - 0.50, 0.76]
      ], 0.30, 0.018), shared.tanDark, sgn * 1.08, 0, 0);
      add(new THREE.BoxGeometry(0.28, 0.44, 1.02), shared.darkWell, sgn * 0.86, 0.82, wz);
    }
    add(new THREE.BoxGeometry(0.22, 0.18, 2.08), shared.tanDark, sgn * 1.08, 0.81, 0);
  }

  // --- Split Armored Windshield + Overhanging Brow + Wipers ---
  add(new THREE.BoxGeometry(2.18, 0.10, 0.12), shared.tanDark, 0, 1.40, -0.60);
  add(new THREE.BoxGeometry(2.22, 0.12, 0.24), shared.tan, 0, 1.94, -0.48);
  add(new THREE.BoxGeometry(0.11, 0.56, 0.10), shared.tanDark, 0, 1.66, -0.52).rotation.x = 0.28;
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.12, 0.56, 0.10), shared.tanDark, sgn * 1.02, 1.66, -0.52).rotation.x = 0.28;
    add(new THREE.BoxGeometry(0.90, 0.46, 0.03), shared.glass, sgn * 0.51, 1.66, -0.52).rotation.x = 0.28;
    add(new THREE.BoxGeometry(0.022, 0.36, 0.022), shared.metal, sgn * 0.48, 1.58, -0.56).rotation.z = -0.38;
    add(new THREE.TorusGeometry(0.035, 0.009, 5, 10, Math.PI), shared.metal, sgn * 0.82, 2.00, -0.50);
  }

  // --- Roof + 4 Tumblehome Doors ---
  add(new THREE.BoxGeometry(1.94, 0.10, 0.58), shared.tan, 0, 1.98, -0.15);
  add(new THREE.BoxGeometry(1.94, 0.10, 0.38), shared.tan, 0, 1.98, 0.78);
  for (const sgn of [-1, 1]) add(new THREE.BoxGeometry(0.46, 0.10, 0.50), shared.tan, sgn * 0.74, 1.98, 0.36);

  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.15, 0.62, 1.56), shared.tan, sgn * 1.08, 1.06, 0.18);
    add(new THREE.BoxGeometry(0.05, 0.52, 1.46), shared.oliveDark, sgn * 0.98, 1.06, 0.18);
    const upDoor = new THREE.Group();
    upDoor.position.set(sgn * 1.08, 1.37, 0.18); upDoor.rotation.z = sgn * 0.10; body.add(upDoor);
    add(new THREE.BoxGeometry(0.13, 0.60, 0.14), shared.tan, 0, 0.30, -0.62, upDoor);
    add(new THREE.BoxGeometry(0.13, 0.60, 0.16), shared.tan, 0, 0.30, 0.04, upDoor);
    add(new THREE.BoxGeometry(0.13, 0.60, 0.16), shared.tan, 0, 0.30, 0.72, upDoor);
    for (const wz of [-0.29, 0.38]) {
      add(new THREE.BoxGeometry(0.15, 0.08, 0.54), shared.tanDark, 0, 0.56, wz, upDoor);
      add(new THREE.BoxGeometry(0.15, 0.08, 0.54), shared.tanDark, 0, 0.04, wz, upDoor);
      add(new THREE.BoxGeometry(0.03, 0.44, 0.44), shared.glass, 0, 0.30, wz, upDoor);
    }
    add(new THREE.BoxGeometry(0.06, 0.05, 0.14), shared.metal, sgn * 1.17, 1.18, 0.04);
    add(new THREE.BoxGeometry(0.06, 0.05, 0.14), shared.metal, sgn * 1.17, 1.18, 0.70);
    add(new THREE.BoxGeometry(0.05, 0.10, 0.08), shared.tanDark, sgn * 1.16, 1.24, -0.44);
    add(new THREE.BoxGeometry(0.05, 0.10, 0.08), shared.tanDark, sgn * 1.16, 0.92, -0.44);
    add(new THREE.BoxGeometry(0.10, 0.28, 0.16), shared.darkWell, sgn * 1.32, 1.54, -0.52);
    add(new THREE.BoxGeometry(0.24, 0.025, 0.025), shared.metal, sgn * 1.20, 1.66, -0.52);
    add(new THREE.BoxGeometry(0.24, 0.025, 0.025), shared.metal, sgn * 1.20, 1.42, -0.52);
    addDecal(body, 'HQ-14', sgn * 1.17, 1.08, 0.38, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0.80, 0.34, true);
  }

  // --- REAL SCULPTED 3-SECTION M1151 SLANTBACK REAR (Photos 1 & 2 Replica!) ---
  // 1) Upper Slantback Hatch (y=1.98 @ z=+0.96 -> beltline shelf y=1.38 @ z=+2.16, rx=+0.464)
  add(new THREE.BoxGeometry(1.48, 0.07, 1.34), shared.tan, 0, 1.68, 1.56).rotation.x = 0.464;
  // Dark rubber hatch seal seams + recessed center T-handle latch
  for (const sx of [-0.75, 0.75]) add(new THREE.BoxGeometry(0.04, 0.08, 1.34), shared.darkWell, sx, 1.68, 1.56).rotation.x = 0.464;
  add(new THREE.BoxGeometry(1.52, 0.08, 0.04), shared.darkWell, 0, 1.41, 2.11).rotation.x = 0.464;
  add(new THREE.BoxGeometry(0.26, 0.16, 0.06), shared.tanDark, 0, 1.47, 2.02).rotation.x = 0.464;
  add(new THREE.BoxGeometry(0.14, 0.08, 0.08), shared.metal, 0, 1.47, 2.04).rotation.x = 0.464;

  // 2) Inward-Tapered Slantback Side Sails + Stepped Rear C-Pillar Side Walls
  for (const sgn of [-1, 1]) {
    // Tapered upper corner sail sloping both down (+0.464) and inward (sgn * 0.28)
    const sail = add(new THREE.BoxGeometry(0.42, 0.07, 1.34), shared.tanDark, sgn * 0.94, 1.68, 1.56);
    sail.rotation.order = 'YXZ'; sail.rotation.x = 0.464; sail.rotation.z = sgn * 0.28;
    // Side quarter wall with clean rear wheel-arch cutout + horizontal beltline shelf (y=1.38, z=2.16..2.38)
    add(extrudeSide([
      [-0.96, 1.98], [-2.14, 1.38], [-2.38, 1.38], [-2.38, 0.78], [-2.20, 0.78],
      [-2.06, 1.04], [-1.24, 1.04], [-1.10, 0.78], [-0.96, 0.78]
    ], 0.14, 0.02), shared.tan, sgn * 1.06, 0, 0);
    // Mud flaps neatly behind rear tires
    add(new THREE.BoxGeometry(0.32, 0.36, 0.05), shared.rubber, sgn * 1.06, 0.42, 2.24);
  }

  // 3) Stepped Horizontal Shelf + Vertical Recessed Tailgate + Dual Round Tail-Light Bezels + D-Rings!
  add(new THREE.BoxGeometry(2.26, 0.08, 0.30), shared.tanDark, 0, 1.36, 2.24);
  add(new THREE.BoxGeometry(2.26, 0.58, 0.10), shared.tan, 0, 1.08, 2.34);
  // Recessed center tailgate panel + 2 heavy bottom hinges + corner tie-down latches
  add(new THREE.BoxGeometry(1.32, 0.38, 0.05), shared.tanDark, 0, 1.08, 2.38);
  for (const hx of [-0.46, 0.46]) add(new THREE.BoxGeometry(0.14, 0.10, 0.06), shared.tanDark, hx, 0.82, 2.40);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.12, 0.12, 0.06), shared.metal, sgn * 0.76, 1.28, 2.39);
    // Iconic raised round tail-light bezel + large brake lamp + outer marker lamp (Photos 1 & 2!)
    const pod = add(new THREE.CylinderGeometry(0.12, 0.13, 0.05, 12), shared.tanDark, sgn * 0.88, 1.06, 2.39);
    pod.rotation.x = Math.PI / 2; pod.scale.set(0.85, 1, 1.15);
    add(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 12), shared.tailRed, sgn * 0.88, 1.08, 2.41).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), shared.tailRed, sgn * 1.06, 0.96, 2.40).rotation.x = Math.PI / 2;
  }

  // 4) Open Steel Crossmember Rear Bumper (between tires) + Pintle Hitch + Dangling D-Rings!
  add(new THREE.BoxGeometry(1.34, 0.16, 0.18), shared.metal, 0, 0.68, 2.34);
  add(new THREE.BoxGeometry(0.12, 0.12, 0.12), shared.metal, 0, 0.66, 2.45);
  for (const tx of [-0.52, 0.52]) {
    add(new THREE.BoxGeometry(0.16, 0.14, 0.10), shared.tanDark, tx, 0.68, 2.41);
    add(new THREE.TorusGeometry(0.065, 0.018, 6, 12), shared.edge, tx, 0.56, 2.43);
  }

  // --- Snorkel (Passenger), Curved Exhaust Stack (Driver) & Right-Rear Whip Antenna ---
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 8), shared.tanDark, 1.12, 1.62, -0.74);
  add(new THREE.CylinderGeometry(0.12, 0.10, 0.09, 10), shared.darkWell, 1.12, 2.00, -0.74);
  add(new THREE.BoxGeometry(0.24, 0.08, 0.10), shared.tanDark, -1.04, 0.74, 0.94);
  add(new THREE.CylinderGeometry(0.058, 0.058, 1.56, 8), shared.tan, -1.16, 1.50, 0.94);
  add(new THREE.CylinderGeometry(0.048, 0.052, 0.24, 8), shared.tanDark, -1.16, 2.34, 1.00).rotation.x = 0.55;
  add(new THREE.CylinderGeometry(0.014, 0.022, 2.15, 4), shared.metal, 0.96, 2.46, 2.22);

  // --- Clean Bright Interior ---
  add(new THREE.BoxGeometry(2.02, 0.07, 0.28), shared.oliveDark, 0, 1.34, -0.44);
  add(new THREE.BoxGeometry(2.02, 0.34, 0.14), shared.dash, 0, 1.15, -0.50);
  for (const dx of [-0.62, -0.14]) add(new THREE.TorusGeometry(0.030, 0.008, 5, 10, Math.PI), shared.metal, dx, 1.38, -0.48);
  add(new THREE.CylinderGeometry(0.04, 0.045, 0.28, 8), shared.metal, -0.62, 1.14, -0.36).rotation.x = 1.05;
  const steerWheel = new THREE.Group(); steerWheel.position.set(-0.62, 1.21, -0.22); steerWheel.rotation.x = -0.52;
  steerWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 6, 16), shared.metal));
  steerWheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10), shared.metal)).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.165, 0.012), shared.metal), a = (i * Math.PI * 2) / 3;
    spk.position.set(Math.sin(a) * 0.085, Math.cos(a) * 0.085, 0); spk.rotation.z = -a; steerWheel.add(spk);
  }
  body.add(steerWheel);
  add(extrudeSide([[-0.96, 0.72], [-0.16, 0.72], [0.54, 1.20], [0.54, 0.72]], 0.56, 0.02), shared.oliveDark, 0, 0, 0);
  add(new THREE.BoxGeometry(0.50, 0.28, 0.86), shared.oliveDark, 0, 0.88, 0.54);
  add(new THREE.BoxGeometry(0.18, 0.04, 0.34), shared.darkWell, 0.06, 1.04, 0.14);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 6), shared.metal, 0.06, 1.13, 0.08).rotation.x = 0.25;
  add(new THREE.SphereGeometry(0.026, 6, 6), shared.rubber, 0.06, 1.22, 0.11);
  for (const sx of [-0.62, 0.62]) for (const sz of [0.06, 0.70]) {
    add(new THREE.BoxGeometry(0.44, 0.12, 0.44), shared.seat, sx, 0.84, sz);
    add(new THREE.BoxGeometry(0.42, 0.52, 0.10), shared.seat, sx, 1.12, sz + 0.19);
    add(new THREE.BoxGeometry(0.24, 0.15, 0.08), shared.seat, sx, 1.44, sz + 0.20);
  }

  // --- Photo-Matched OGPK Armored Turret with Framed Ballistic Glass Shields + Scoped M2 .50 Cal ---
  const turret = new THREE.Group(); turret.position.set(0, 2.00, 0.18); body.add(turret);
  add(new THREE.CylinderGeometry(0.58, 0.60, 0.10, 16, 1, true), shared.tanDark, 0, 0.05, 0, turret);
  for (let i = 0; i < 6; i++) {
    if (i === 0) continue;
    const a = (i * Math.PI) / 3;
    const p = add(new THREE.BoxGeometry(0.64, 0.34, 0.06), shared.tan, Math.sin(a) * 0.56, 0.22, -Math.cos(a) * 0.56, turret);
    p.rotation.y = -a; p.rotation.x = -0.14;
  }
  add(new THREE.BoxGeometry(0.28, 0.36, 0.06), shared.tan, -0.26, 0.22, -0.56, turret).rotation.y = 0.22;
  add(new THREE.BoxGeometry(0.28, 0.36, 0.06), shared.tan, 0.26, 0.22, -0.56, turret).rotation.y = -0.22;
  add(new THREE.BoxGeometry(0.26, 0.14, 0.06), shared.tanDark, 0, 0.10, -0.59, turret);
  addGlassShieldPanel(turret, -0.26, 0.52, -0.54, 0.28, 0.28, 0.22, -0.12, shared);
  addGlassShieldPanel(turret, 0.26, 0.52, -0.54, 0.28, 0.28, -0.22, -0.12, shared);
  addGlassShieldPanel(turret, -0.54, 0.52, -0.22, 0.34, 0.28, 0.85, -0.12, shared);
  addGlassShieldPanel(turret, 0.54, 0.52, -0.22, 0.34, 0.28, -0.85, -0.12, shared);
  add(new THREE.CylinderGeometry(0.04, 0.055, 0.30, 6), shared.metal, 0, 0.16, -0.12, turret);

  const gunPivot = new THREE.Group(); gunPivot.position.set(0, 0.34, -0.12); turret.add(gunPivot);
  addMountedRoundScope(gunPivot, 0, 0.16, -0.06, shared);
  const barrelRecoil = new THREE.Group(); gunPivot.add(barrelRecoil);
  add(new THREE.BoxGeometry(0.14, 0.14, 0.58), shared.gunMetal, 0, -0.01, -0.10, barrelRecoil);
  add(new THREE.BoxGeometry(0.14, 0.18, 0.24), shared.oliveDark, -0.15, -0.02, -0.08, barrelRecoil);
  add(new THREE.CylinderGeometry(0.038, 0.042, 0.34, 8), shared.gunMetal, 0, 0.0, -0.52, barrelRecoil).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 8), shared.gunMetal, 0, 0.0, -1.00, barrelRecoil).rotation.x = Math.PI / 2;
  for (const gx of [-0.06, 0.06]) add(new THREE.BoxGeometry(0.025, 0.10, 0.03), shared.metal, gx, -0.01, 0.22, barrelRecoil);
  const muzzleFlash = makeFlashGroup(0.46); muzzleFlash.position.set(0, 0.0, -1.40); barrelRecoil.add(muzzleFlash);

  const lights = addHeadlights(body, [[-0.56, 0.99, -2.41], [0.56, 0.99, -2.41]], 18, shared, false);
  for (const [wx, wz, front] of [[-1.06, -1.66, true], [1.06, -1.66, true], [-1.06, 1.66, false], [1.06, 1.66, false]]) {
    const w = makeWheel(0.48, 0.36, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
    w.position.set(wx, 0.48, wz); root.add(w); wheels.push({ mesh: w, r: 0.48, steer: front });
  }

  mergeStaticGroup(body);
  mergeStaticGroup(turret);
  mergeStaticGroup(gunPivot);
  mergeStaticGroup(barrelRecoil);

  return { root, body, wheels, steerWheel, turret, gunPivot, barrelRecoil, muzzleFlash, trackTex: null, lights };
}
