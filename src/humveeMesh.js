import * as THREE from 'three';

function hasSkipDescendant(node) {
  for (let i = 0; i < node.children.length; i++) {
    const c = node.children[i];
    if ((c.userData && (c.userData.dynamic || c.userData.skipMerge)) || hasSkipDescendant(c)) return true;
  }
  return false;
}

// Merges static sub-meshes per material to keep draw calls tiny & FPS high.
function mergeStaticGroup(group, disposeSrc = true) {
  group.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
  const removeEmpty = [];

  function collect(node) {
    for (let i = 0; i < node.children.length; i++) {
      const ch = node.children[i];
      if (ch.userData && (ch.userData.dynamic || ch.userData.skipMerge)) continue;
      if (ch.isMesh && ch.material && !Array.isArray(ch.material) && ch.geometry) {
        if (ch.material.transparent && !ch.material.userData.canMerge) continue;
        let list = byMat.get(ch.material.uuid);
        if (!list) { list = { mat: ch.material, items: [] }; byMat.set(ch.material.uuid, list); }
        list.items.push(ch);
      } else {
        collect(ch);
        if (!hasSkipDescendant(ch)) removeEmpty.push(ch);
      }
    }
  }
  collect(group);

  const relMat = new THREE.Matrix4();
  for (const { mat, items } of byMat.values()) {
    if (items.length === 1 && items[0].parent === group) continue;
    const geos = [];
    let vTotal = 0, iTotal = 0;
    for (const m of items) {
      relMat.multiplyMatrices(rootInv, m.matrixWorld);
      const g = m.geometry.clone();
      g.applyMatrix4(relMat);
      if (!g.attributes.normal) g.computeVertexNormals();
      const cnt = g.attributes.position.count;
      const idx = g.index ? g.index.array : null;
      geos.push({ g, cnt, idx });
      vTotal += cnt;
      iTotal += idx ? idx.length : cnt;
      if (m.parent) m.parent.remove(m);
      if (disposeSrc) m.geometry.dispose();
    }
    const pos = new Float32Array(vTotal * 3);
    const norm = new Float32Array(vTotal * 3);
    const uv = new Float32Array(vTotal * 2);
    const idxOut = vTotal > 65535 ? new Uint32Array(iTotal) : new Uint16Array(iTotal);
    let vOff = 0, iOff = 0;
    for (const it of geos) {
      const { g, cnt, idx } = it;
      pos.set(g.attributes.position.array, vOff * 3);
      norm.set(g.attributes.normal.array, vOff * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, vOff * 2);
      if (idx) {
        for (let k = 0; k < idx.length; k++) idxOut[iOff + k] = idx[k] + vOff;
        iOff += idx.length;
      } else {
        for (let k = 0; k < cnt; k++) idxOut[iOff + k] = vOff + k;
        iOff += cnt;
      }
      vOff += cnt;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(new THREE.BufferAttribute(idxOut, 1));
    group.add(new THREE.Mesh(merged, mat));
  }

  for (const n of removeEmpty) if (n.parent) n.parent.remove(n);
}

// Note: rotateY(+PI/2) maps shape +X -> -Z (FRONT) and shape +Y -> +Y (UP).
function extrudeSide(pts, width, bev = 0.02) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: width,
    bevelEnabled: bev > 0,
    bevelSize: bev,
    bevelThickness: bev,
    bevelSegments: 1
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function addArmoredWindow(parent, w, h, frameT, x, y, z, ry, shared) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);

  // Outer thick armored frame surround
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + frameT * 2, frameT, 0.075), shared.tanDark);
  top.position.y = (h + frameT) * 0.5;
  const bot = top.clone();
  bot.position.y = -(h + frameT) * 0.5;
  const left = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, 0.075), shared.tanDark);
  left.position.x = -(w + frameT) * 0.5;
  const right = left.clone();
  right.position.x = (w + frameT) * 0.5;

  // Bulletproof tinted glass pane
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.028), shared.glass);
  g.add(top, bot, left, right, pane);
}

export function buildHumveeMesh(shared, helpers) {
  const { makeWheel, addHeadlights, addDecal, addMountedRoundScope, makeFlashGroup } = helpers;

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const add = (geo, mat, x, y, z, parent = body, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };

  // Ground contact AO shadow
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 5.75), shared.aoMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.045;
  root.add(ao);

  // ------------------------------------------------------------------
  // 1. SOLID CHASSIS, PORTAL AXLES & DIFFS (mounted on root, unsprung)
  // ------------------------------------------------------------------
  const axleZ = [-1.66, 1.62];
  for (const az of axleZ) {
    add(new THREE.CylinderGeometry(0.075, 0.075, 1.98, 6), shared.metal, 0, 0.48, az, root, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.32, 0.24, 0.28), shared.metal, 0, 0.48, az, root);
  }
  // Undercarriage belly skid plate + suspension arms
  add(new THREE.BoxGeometry(1.56, 0.16, 4.10), shared.darkWell, 0, 0.48, -0.02, body);
  // Sloped front skid plate visible beneath the grille
  add(new THREE.BoxGeometry(1.26, 0.08, 0.62), shared.metal, 0, 0.57, -2.06, body, -0.44, 0, 0);

  // ------------------------------------------------------------------
  // 2. LOWER ARMORED TUB (iconic HMMWV profile with tight wheel arches)
  // ------------------------------------------------------------------
  // Shape coords: +X = FRONT (-Z), -X = REAR (+Z), +Y = UP
  const tubGeo = extrudeSide([
    [2.26, 0.64],   // nose lower
    [2.26, 1.07],   // grille top edge
    [0.84, 1.24],   // windshield cowl
    [-2.22, 1.22],  // rear deck lip
    [-2.22, 0.64],  // rear lower tail
    [-2.14, 0.56],  // rear arch rear-low
    [-1.99, 1.02],  // rear arch rear-top (tight above 0.96m tire!)
    [-1.25, 1.02],  // rear arch front-top
    [-1.10, 0.45],  // rear end of rocker sill
    [1.14, 0.45],   // front end of rocker sill
    [1.29, 1.02],   // front arch rear-top
    [2.03, 1.02],   // front arch front-top
    [2.18, 0.54]    // front arch front-low
  ], 1.78, 0.02);
  add(tubGeo, shared.tan, 0, 0, 0, body);

  // Dark recessed wheel well inner liners so you never see through under the fenders
  for (const sgn of [-1, 1]) {
    // Front wheel well back/top liner
    add(new THREE.BoxGeometry(0.42, 0.50, 0.96), shared.darkWell, sgn * 0.93, 0.78, -1.66);
    // Rear wheel well back/top liner
    add(new THREE.BoxGeometry(0.42, 0.50, 0.96), shared.darkWell, sgn * 0.93, 0.78, 1.62);

    // Armored lower rocker sills / rock sliders (between axles)
    add(new THREE.BoxGeometry(0.24, 0.16, 2.26), shared.tanDark, sgn * 0.97, 0.51, -0.02);
    add(new THREE.BoxGeometry(0.20, 0.72, 2.24), shared.tan, sgn * 0.96, 0.88, -0.02);

    // Front flared armored fender wing (tightly hugging front tire)
    add(new THREE.BoxGeometry(0.32, 0.10, 0.86), shared.olive, sgn * 0.98, 1.07, -1.66, body, 0.04, 0, sgn * -0.08);
    // Angled front & rear lips of front fender flare
    add(new THREE.BoxGeometry(0.28, 0.08, 0.28), shared.tanDark, sgn * 0.99, 0.96, -2.14, body, -0.68, 0, 0);
    add(new THREE.BoxGeometry(0.28, 0.08, 0.28), shared.tanDark, sgn * 0.99, 0.96, -1.16, body, 0.68, 0, 0);
    // Rear corner fender filler behind front wheel
    add(new THREE.BoxGeometry(0.24, 0.36, 0.22), shared.tan, sgn * 0.96, 0.68, -1.06);

    // Rear flared armored fender wing (tightly hugging rear tire)
    add(new THREE.BoxGeometry(0.30, 0.12, 0.86), shared.tan, sgn * 0.98, 1.06, 1.62, body, -0.02, 0, sgn * -0.05);
    add(new THREE.BoxGeometry(0.26, 0.08, 0.26), shared.tanDark, sgn * 0.99, 0.96, 1.15, body, -0.68, 0, 0);
    add(new THREE.BoxGeometry(0.26, 0.08, 0.26), shared.tanDark, sgn * 0.99, 0.96, 2.09, body, 0.68, 0, 0);
    // Solid tan rear quarter corners
    add(new THREE.BoxGeometry(0.22, 0.56, 0.26), shared.tan, sgn * 0.96, 0.92, 2.13);
    add(new THREE.BoxGeometry(0.22, 0.42, 0.24), shared.tan, sgn * 0.96, 0.68, 1.05);
    // Rear mudflap
    add(new THREE.BoxGeometry(0.30, 0.26, 0.04), shared.rubber, sgn * 0.97, 0.45, 2.14);

    // Front corner amber marker / turn signal
    add(new THREE.BoxGeometry(0.08, 0.09, 0.06), shared.amber, sgn * 0.97, 0.97, -2.26);
    add(new THREE.BoxGeometry(0.05, 0.06, 0.09), shared.amber, sgn * 1.09, 0.98, -2.08);
    // Rear brake/taillight cluster
    add(new THREE.BoxGeometry(0.18, 0.12, 0.05), shared.tailRed, sgn * 0.86, 0.82, 2.24);
    add(new THREE.BoxGeometry(0.09, 0.07, 0.05), shared.amber, sgn * 1.00, 0.82, 2.24);
  }

  // ------------------------------------------------------------------
  // 3. OD-GREEN CLAMSHELL HOOD, 7-SLOT GRILLE & HEAVY FRONT BUMPER
  // ------------------------------------------------------------------
  // Main green clamshell hood sloping smoothly from cowl to grille
  const hoodGeo = extrudeSide([
    [2.26, 1.06],
    [2.22, 1.13],
    [0.82, 1.28],
    [0.82, 1.18]
  ], 1.72, 0.025);
  add(hoodGeo, shared.olive, 0, 0, 0, body);

  // Subtle green side hood skirts over nose
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.10, 0.14, 1.38), shared.olive, sgn * 0.84, 1.12, -1.56, body, 0.10, 0, 0);
    // Black rubber hood latch clamps
    add(new THREE.BoxGeometry(0.06, 0.12, 0.06), shared.metal, sgn * 0.87, 1.06, -1.04);
    add(new THREE.BoxGeometry(0.08, 0.04, 0.12), shared.edge, sgn * 0.82, 1.19, -2.14, body, 0.10, 0, 0);
  }

  // Iconic slanted tan louvered engine intake grille centered on hood
  add(new THREE.BoxGeometry(0.96, 0.035, 0.66), shared.tanDark, 0, 1.205, -1.68, body, 0.105, 0, 0);
  add(new THREE.BoxGeometry(0.84, 0.042, 0.56), shared.grille, 0, 1.21, -1.68, body, 0.105, 0, 0);

  // Armored tan grille face plate
  add(new THREE.BoxGeometry(1.56, 0.36, 0.10), shared.tan, 0, 0.90, -2.26);
  // Iconic 7 vertical recessed HMMWV grille slots
  for (let i = 0; i < 7; i++) {
    const sx = -0.36 + i * 0.12;
    add(new THREE.BoxGeometry(0.072, 0.27, 0.06), shared.darkWell, sx, 0.90, -2.295);
  }

  // Headlight bezels + real working headlights (via vehicleModels helper)
  const lights = addHeadlights(body, [[-0.59, 0.90, -2.28], [0.59, 0.90, -2.28]], 26, shared, true);

  // Heavy steel front bumper + winch box + D-ring tow shackles
  add(new THREE.BoxGeometry(2.14, 0.19, 0.20), shared.metal, 0, 0.68, -2.35);
  // Winch / heavy center armor mount (matching photo!)
  add(new THREE.BoxGeometry(0.68, 0.32, 0.24), shared.darkWell, 0, 0.64, -2.36);
  add(new THREE.BoxGeometry(0.56, 0.06, 0.28), shared.metal, 0, 0.78, -2.38);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.07, 0.14, 0.16), shared.edge, sgn * 0.42, 0.68, -2.44);
    add(new THREE.TorusGeometry(0.055, 0.018, 5, 8), shared.metal, sgn * 0.42, 0.62, -2.48, body, 0, Math.PI / 2, 0);
  }

  // Rear heavy bumper + pintle hitch + twin tow shackles
  add(new THREE.BoxGeometry(2.12, 0.18, 0.20), shared.metal, 0, 0.64, 2.28);
  add(new THREE.BoxGeometry(0.18, 0.14, 0.16), shared.metal, 0, 0.66, 2.40);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.07, 0.12, 0.14), shared.edge, sgn * 0.56, 0.64, 2.38);
  }

  // ------------------------------------------------------------------
  // 4. INTERIOR (visible through armored glass; aligns with SPECS.jeep)
  // ------------------------------------------------------------------
  add(new THREE.BoxGeometry(1.78, 0.10, 1.92), shared.darkWell, 0, 0.62, 0.10);
  // Iconic wide center HMMWV engine doghouse / transmission tunnel
  add(new THREE.BoxGeometry(0.60, 0.48, 1.76), shared.tanDark, 0, 0.88, -0.02);
  // Dashboard & gauge cluster
  add(new THREE.BoxGeometry(1.78, 0.24, 0.26), shared.dash, 0, 1.18, -0.68);
  // Dynamic steering wheel at driver seat (lx = -0.62)
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.022, 6, 12), shared.metal);
  steerWheel.position.set(-0.56, 1.24, -0.44);
  steerWheel.rotation.x = -0.52;
  steerWheel.userData.dynamic = true;
  body.add(steerWheel);
  // 4 bucket seats
  for (const [sx, sz] of [[-0.58, 0.06], [0.58, 0.06], [-0.58, 0.72], [0.58, 0.72]]) {
    add(new THREE.BoxGeometry(0.42, 0.10, 0.42), shared.seat, sx, 0.88, sz);
    add(new THREE.BoxGeometry(0.40, 0.48, 0.09), shared.seat, sx, 1.16, sz + 0.18);
  }

  // ------------------------------------------------------------------
  // 5. ARMORED CAB, SPLIT WINDSHIELD, FRAG-5 DOORS & SLANTBACK DECK
  // ------------------------------------------------------------------
  // Flat armored roof (low, wide, unmistakable HMMWV roofline at y = 1.88!)
  add(new THREE.BoxGeometry(1.88, 0.10, 1.72), shared.tan, 0, 1.86, 0.22);
  // Raised turret mounting collar ring
  add(new THREE.CylinderGeometry(0.64, 0.68, 0.08, 12), shared.tanDark, 0, 1.92, 0.20);
  // Slight side roof tumblehome drip rails
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.08, 0.06, 1.68), shared.tanDark, sgn * 0.94, 1.89, 0.22);
  }

  // Raked two-piece split armored windshield (classic HMMWV face!)
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.54, -0.71);
  wsGroup.rotation.x = -0.32; // rake top backward toward cab
  body.add(wsGroup);
  // Top & bottom armored frame bars + thick center mullion + outer A-pillars
  add(new THREE.BoxGeometry(1.94, 0.10, 0.10), shared.tan, 0, 0.30, 0, wsGroup);
  add(new THREE.BoxGeometry(1.98, 0.10, 0.10), shared.tan, 0, -0.30, 0, wsGroup);
  add(new THREE.BoxGeometry(0.11, 0.62, 0.10), shared.tan, 0, 0, 0, wsGroup);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.13, 0.62, 0.11), shared.tan, sgn * 0.94, 0, 0, wsGroup);
    // Split flat armored glass pane
    add(new THREE.BoxGeometry(0.84, 0.52, 0.03), shared.glass, sgn * 0.47, 0, 0, wsGroup);
    // Resting armored windshield wiper blade
    add(new THREE.BoxGeometry(0.025, 0.36, 0.025), shared.metal, sgn * 0.42, 0.02, -0.04, wsGroup, 0, 0, -0.32);
  }

  // Side cab armor: B/C pillars, raised Frag-5 doors, hinges, D-ring latches, armored glass
  for (const sgn of [-1, 1]) {
    const outX = sgn * 0.98;
    const faceRy = sgn > 0 ? Math.PI / 2 : -Math.PI / 2;

    // Thick A-pillar lower gusset, center B-pillar, rear C-pillar
    add(new THREE.BoxGeometry(0.10, 0.64, 0.12), shared.tan, outX, 1.54, -0.58);
    add(new THREE.BoxGeometry(0.10, 0.64, 0.14), shared.tan, outX, 1.54, 0.24);
    add(new THREE.BoxGeometry(0.12, 0.64, 0.18), shared.tan, outX, 1.54, 1.00);

    // Front armored door panel (raised outer armor plate!)
    add(new THREE.BoxGeometry(0.08, 0.58, 0.68), shared.tan, sgn * 1.03, 0.96, -0.22);
    // Front door small framed armored glass window
    addArmoredWindow(body, 0.50, 0.36, 0.065, sgn * 1.00, 1.53, -0.22, faceRy, shared);
    // Lower solid steel window sill bar on front door
    add(new THREE.BoxGeometry(0.09, 0.10, 0.72), shared.tan, sgn * 1.02, 1.28, -0.22);
    // Top window lintel bar
    add(new THREE.BoxGeometry(0.09, 0.08, 0.72), shared.tan, sgn * 1.02, 1.80, -0.22);
    // Heavy door hinges & recessed D-ring handle (iconic Frag-5 detail!)
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 1.12, -0.50);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 0.78, -0.50);
    add(new THREE.TorusGeometry(0.048, 0.014, 5, 8), shared.tanDark, sgn * 1.085, 1.02, 0.04, body, 0, Math.PI / 2, 0);

    // Rear armored door panel (raised outer armor plate!)
    add(new THREE.BoxGeometry(0.08, 0.58, 0.66), shared.tan, sgn * 1.03, 0.96, 0.62);
    // Rear door small framed armored glass window
    addArmoredWindow(body, 0.44, 0.36, 0.065, sgn * 1.00, 1.53, 0.62, faceRy, shared);
    add(new THREE.BoxGeometry(0.09, 0.10, 0.70), shared.tan, sgn * 1.02, 1.28, 0.62);
    add(new THREE.BoxGeometry(0.09, 0.08, 0.70), shared.tan, sgn * 1.02, 1.80, 0.62);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 1.12, 0.34);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 0.78, 0.34);
    add(new THREE.TorusGeometry(0.048, 0.014, 5, 8), shared.tanDark, sgn * 1.085, 1.02, 0.86, body, 0, Math.PI / 2, 0);

    // Heavy rectangular West Coast side mirrors on steel brackets
    add(new THREE.BoxGeometry(0.04, 0.30, 0.11), shared.metal, sgn * 1.14, 1.52, -0.74);
    add(new THREE.BoxGeometry(0.16, 0.025, 0.025), shared.metal, sgn * 1.06, 1.64, -0.74);
    add(new THREE.BoxGeometry(0.16, 0.025, 0.025), shared.metal, sgn * 1.06, 1.40, -0.74);

    // Side tactical stencil decal
    addDecal(body, 'HQ-1', sgn * 1.08, 0.90, 0.62, faceRy, 0.62, 0.28, true);
  }

  // Right-side A-pillar air intake / snorkel (tucked neatly to roofline — no weird spike!)
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.64, 7), shared.metal, 1.04, 1.54, -0.82);
  add(new THREE.CylinderGeometry(0.085, 0.065, 0.10, 7), shared.metal, 1.04, 1.88, -0.82);

  // Iconic SLANTBACK rear armored deck (smooth slope from roof down to rear tail — NO vertical spike!)
  const slantGeo = extrudeSide([
    [-1.02, 1.88],
    [-1.02, 1.22],
    [-2.22, 1.22],
    [-2.22, 1.18]
  ], 1.88, 0.02);
  add(slantGeo, shared.tan, 0, 0, 0, body);
  // Slantback hatch structural reinforcement panel + vents
  add(new THREE.BoxGeometry(1.18, 0.06, 1.18), shared.tanDark, 0, 1.58, 1.62, body, 0.51, 0, 0);
  add(new THREE.BoxGeometry(0.92, 0.075, 0.30), shared.grille, 0, 1.48, 1.82, body, 0.51, 0, 0);

  // Rear vertical bulkhead plate under slantback (clean closed tail)
  add(new THREE.BoxGeometry(1.88, 0.60, 0.10), shared.tan, 0, 0.92, 2.20);

  // Rear-mounted spare tire carrier (angled cleanly against the slantback, matching reference photo!)
  const spareCarrier = new THREE.Group();
  spareCarrier.position.set(0, 1.28, 2.24);
  spareCarrier.rotation.x = -0.32;
  spareCarrier.userData.skipMerge = true; // protect shared.wheelCache geometries!
  body.add(spareCarrier);
  const swingBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.12), shared.metal);
  swingBar.position.set(0, -0.10, 0.06);
  spareCarrier.add(swingBar);
  const spareTire = makeWheel(0.46, 0.34, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
  spareTire.rotation.y = Math.PI / 2; // axle points straight backward (+Z)
  spareTire.position.set(0, 0.10, 0.24);
  spareCarrier.add(spareTire);

  // Thin tactical whip antenna on right rear quarter
  add(new THREE.CylinderGeometry(0.012, 0.018, 1.45, 5), shared.metal, 0.92, 1.94, 2.02);

  // ------------------------------------------------------------------
  // 6. OGPK UP-ARMORED TURRET CUPOLA & M2HB .50 CAL (matching photo!)
  // ------------------------------------------------------------------
  const turret = new THREE.Group();
  turret.position.set(0, 1.92, 0.20);
  turret.userData.skipMerge = true;
  body.add(turret);

  // Heavy bolted circular turret base ring
  add(new THREE.CylinderGeometry(0.56, 0.60, 0.12, 12), shared.tanDark, 0, 0.04, 0, turret);

  // 8-sided OGPK armored cupola walls with real bulletproof vision blocks
  const wallR = 0.56;
  const wallH = 0.44;
  // Front gun shield left/right cheeks (leaves clean firing/sight slot at center for M2 + camera!)
  add(new THREE.BoxGeometry(0.30, wallH, 0.075), shared.tan, -0.34, 0.30, -wallR, turret);
  add(new THREE.BoxGeometry(0.30, wallH, 0.075), shared.tan, 0.34, 0.30, -wallR, turret);
  add(new THREE.BoxGeometry(0.40, 0.15, 0.075), shared.tan, 0, 0.16, -wallR, turret);

  // Side armored panels with framed armored glass vision windows (just like the reference photo!)
  for (const sgn of [-1, 1]) {
    const faceRy = sgn > 0 ? Math.PI / 2 : -Math.PI / 2;
    add(new THREE.BoxGeometry(0.075, wallH, 0.72), shared.tan, sgn * wallR, 0.30, 0, turret);
    addArmoredWindow(turret, 0.28, 0.22, 0.048, sgn * (wallR + 0.025), 0.34, -0.02, faceRy, shared);
    // Front angled corner armor gussets with small vision glass
    const gx = sgn * 0.46, gz = -0.44;
    const gusset = new THREE.Group();
    gusset.position.set(gx, 0.30, gz);
    gusset.rotation.y = sgn * -Math.PI / 4;
    turret.add(gusset);
    add(new THREE.BoxGeometry(0.30, wallH, 0.07), shared.tan, 0, 0, 0, gusset);
    addArmoredWindow(gusset, 0.14, 0.18, 0.04, 0, 0.04, -0.025, 0, shared);
    // Rear angled corner armor gussets
    const rg = new THREE.Group();
    rg.position.set(sgn * 0.46, 0.30, 0.44);
    rg.rotation.y = sgn * Math.PI / 4;
    turret.add(rg);
    add(new THREE.BoxGeometry(0.30, wallH, 0.07), shared.tan, 0, 0, 0, rg);
  }

  // Rear armored wall + slightly raised rear blast hatch cover
  add(new THREE.BoxGeometry(0.76, wallH, 0.075), shared.tan, 0, 0.30, wallR, turret);
  add(new THREE.BoxGeometry(0.62, 0.06, 0.36), shared.tanDark, 0, 0.56, 0.48, turret, 0.28, 0, 0);
  // Iconic turret-mounted gunner blind-spot mirror (front-right corner in the photo!)
  add(new THREE.BoxGeometry(0.14, 0.025, 0.025), shared.metal, 0.62, 0.38, -0.46, turret);
  add(new THREE.BoxGeometry(0.12, 0.18, 0.035), shared.metal, 0.70, 0.38, -0.46, turret);

  // Gun pivot & M2HB .50 Cal heavy machine gun
  // NOTE: vehicles.js puts first-person gunner eye at gunPivot local (0, 0.16, 0.26) looking down -Z.
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.52, -0.50);
  gunPivot.userData.skipMerge = true;
  turret.add(gunPivot);

  // Pintle cradle & left-side .50 cal ammo box
  add(new THREE.BoxGeometry(0.14, 0.16, 0.22), shared.metal, 0, -0.10, -0.02, gunPivot);
  add(new THREE.BoxGeometry(0.15, 0.19, 0.28), shared.olive, -0.22, -0.02, -0.04, gunPivot);

  // Recoiling barrel + receiver assembly
  const barrelRecoil = new THREE.Group();
  barrelRecoil.userData.skipMerge = true;
  gunPivot.add(barrelRecoil);

  // M2 receiver box
  add(new THREE.BoxGeometry(0.13, 0.14, 0.56), shared.gunMetal, 0, 0.01, -0.06, barrelRecoil);
  // Rear spade grips
  add(new THREE.BoxGeometry(0.22, 0.03, 0.03), shared.metal, 0, 0.02, 0.24, barrelRecoil);
  for (const sgn of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), shared.rubber, sgn * 0.10, 0.01, 0.25, barrelRecoil);
  }
  // Stepped perforated barrel cooling jacket + heavy .50 cal barrel + muzzle
  add(new THREE.CylinderGeometry(0.042, 0.046, 0.44, 8), shared.metal, 0, 0.02, -0.54, barrelRecoil, Math.PI / 2, 0, 0);
  add(new THREE.CylinderGeometry(0.022, 0.028, 0.86, 8), shared.gunMetal, 0, 0.02, -1.16, barrelRecoil, Math.PI / 2, 0, 0);
  add(new THREE.CylinderGeometry(0.030, 0.024, 0.08, 7), shared.edge, 0, 0.02, -1.58, barrelRecoil, Math.PI / 2, 0, 0);

  // Optional mounted optic sight for crisp gunner ADS view
  if (addMountedRoundScope) addMountedRoundScope(gunPivot, 0, 0.145, -0.08, shared);

  const muzzleFlash = makeFlashGroup(0.72);
  muzzleFlash.position.set(0, 0.02, -1.68);
  barrelRecoil.add(muzzleFlash);

  // ------------------------------------------------------------------
  // 7. CHUNKY 37" HMMWV TIRES AT ALL 4 CORNERS (r = 0.48, w = 0.38)
  // ------------------------------------------------------------------
  const wheels = [];
  const wheelCoords = [
    [-0.96, -1.66, true],
    [0.96, -1.66, true],
    [-0.96, 1.62, false],
    [0.96, 1.62, false]
  ];
  for (const [wx, wz, front] of wheelCoords) {
    const w = makeWheel(0.48, 0.38, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
    w.position.set(wx, 0.48, wz);
    root.add(w);
    wheels.push({ mesh: w, r: 0.48, steer: front });
  }

  // Merge all static sub-parts into minimal draw calls
  mergeStaticGroup(body);
  mergeStaticGroup(turret);
  mergeStaticGroup(gunPivot);
  mergeStaticGroup(barrelRecoil);

  return {
    root,
    body,
    wheels,
    steerWheel,
    turret,
    gunPivot,
    barrelRecoil,
    muzzleFlash,
    trackTex: null,
    lights
  };
}
