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

  const top = new THREE.Mesh(new THREE.BoxGeometry(w + frameT * 2, frameT, 0.075), shared.tanDark);
  top.position.y = (h + frameT) * 0.5;
  const bot = top.clone();
  bot.position.y = -(h + frameT) * 0.5;
  const left = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, 0.075), shared.tanDark);
  left.position.x = -(w + frameT) * 0.5;
  const right = left.clone();
  right.position.x = (w + frameT) * 0.5;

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
  // 1. SOLID CHASSIS, PORTAL AXLES & DIFFS (unsprung, on root)
  // ------------------------------------------------------------------
  for (const az of [-1.66, 1.62]) {
    add(new THREE.CylinderGeometry(0.075, 0.075, 1.98, 6), shared.metal, 0, 0.48, az, root, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.32, 0.24, 0.28), shared.metal, 0, 0.48, az, root);
  }
  // Low belly skid pan under cab (stays below interior floor)
  add(new THREE.BoxGeometry(1.56, 0.12, 4.00), shared.darkWell, 0, 0.49, -0.02, body);
  // Sloped front skid plate under grille
  add(new THREE.BoxGeometry(1.26, 0.08, 0.62), shared.metal, 0, 0.57, -2.06, body, -0.44, 0, 0);

  // ------------------------------------------------------------------
  // 2. FRONT ENGINE BAY TUB (stops at firewall z = -0.82 so cab is hollow!)
  // ------------------------------------------------------------------
  const frontTubGeo = extrudeSide([
    [2.26, 0.64],   // nose lower
    [2.26, 1.07],   // grille top
    [0.82, 1.24],   // firewall top / cowl
    [0.82, 0.54],   // firewall bottom
    [1.14, 0.45],   // behind front wheel arch
    [1.29, 1.02],   // front arch rear-top
    [2.03, 1.02],   // front arch front-top
    [2.18, 0.54]    // front arch front-low
  ], 1.78, 0.02);
  add(frontTubGeo, shared.tan, 0, 0, 0, body);

  // ------------------------------------------------------------------
  // 3. SEAMLESS REAR SLANTBACK & WHEEL-ARCH BODY (z = +1.02 to +2.22)
  //    Matches real M1151 slantback: smooth tan walls, high tail lip (1.40m)
  //    and crisp rear departure angle behind the back tire!
  // ------------------------------------------------------------------
  const rearSlantGeo = extrudeSide([
    [-1.02, 0.45],  // cab rear sill bottom
    [-1.10, 0.45],  // rear arch front-low
    [-1.25, 1.02],  // rear arch front-top
    [-1.99, 1.02],  // rear arch rear-top
    [-2.14, 0.68],  // rear arch rear-low (raised departure angle!)
    [-2.22, 0.72],  // rear lower corner
    [-2.22, 1.40],  // high rear transom lip (real slantback proportion!)
    [-1.02, 1.90]   // meets flat armored cab roof cleanly
  ], 1.94, 0.02);
  add(rearSlantGeo, shared.tan, 0, 0, 0, body);

  // Subtle recessed slantback hatch seams & louver detail (all flush with tan slope)
  // Slope: dz = 1.20 (1.02 -> 2.22), dy = -0.50 (1.90 -> 1.40) => angle = +0.3948 rad
  const slantAngle = Math.atan2(0.50, 1.20);
  add(new THREE.BoxGeometry(1.18, 0.025, 1.08), shared.tanDark, 0, 1.66, 1.62, body, slantAngle, 0, 0);
  add(new THREE.BoxGeometry(1.06, 0.028, 0.96), shared.tan, 0, 1.668, 1.62, body, slantAngle, 0, 0);
  // Subtle roof hatch hinges near top edge
  for (const hx of [-0.42, 0.42]) {
    add(new THREE.BoxGeometry(0.08, 0.04, 0.10), shared.metal, hx, 1.88, 1.12, body, slantAngle, 0, 0);
  }
  // Low-profile recessed rear cooling louvers near bottom of hatch
  add(new THREE.BoxGeometry(0.84, 0.032, 0.24), shared.grille, 0, 1.50, 1.98, body, slantAngle, 0, 0);

  // Dark inner wheel well liners & side flares
  for (const sgn of [-1, 1]) {
    // Inner dark wheel wells tucked cleanly inside body width
    add(new THREE.BoxGeometry(0.36, 0.50, 0.94), shared.darkWell, sgn * 0.87, 0.78, -1.66);
    add(new THREE.BoxGeometry(0.36, 0.50, 0.94), shared.darkWell, sgn * 0.87, 0.78, 1.62);

    // Armored rocker sills / rock sliders (between axles, outer sides only)
    add(new THREE.BoxGeometry(0.22, 0.16, 2.24), shared.tanDark, sgn * 0.97, 0.52, 0.02);

    // Front flared armored fender wing (tightly hugging front 37" tire)
    add(new THREE.BoxGeometry(0.32, 0.10, 0.86), shared.olive, sgn * 0.98, 1.07, -1.66, body, 0.04, 0, sgn * -0.08);
    add(new THREE.BoxGeometry(0.28, 0.08, 0.28), shared.tanDark, sgn * 0.99, 0.96, -2.14, body, -0.68, 0, 0);
    add(new THREE.BoxGeometry(0.28, 0.08, 0.28), shared.tanDark, sgn * 0.99, 0.96, -1.16, body, 0.68, 0, 0);
    add(new THREE.BoxGeometry(0.22, 0.42, 0.22), shared.tan, sgn * 0.96, 0.72, -1.06);

    // Rear subtle fender lip framing back tire cleanly (flush with slantback!)
    add(new THREE.BoxGeometry(0.10, 0.07, 0.82), shared.tanDark, sgn * 1.00, 1.04, 1.62);
    add(new THREE.BoxGeometry(0.09, 0.06, 0.24), shared.tanDark, sgn * 1.00, 0.95, 1.16, body, -0.68, 0, 0);
    add(new THREE.BoxGeometry(0.09, 0.06, 0.24), shared.tanDark, sgn * 1.00, 0.95, 2.08, body, 0.68, 0, 0);
    // Subtle rear mudflap tucked close behind wheel
    add(new THREE.BoxGeometry(0.26, 0.22, 0.035), shared.rubber, sgn * 0.92, 0.57, 2.15);

    // Front corner amber markers
    add(new THREE.BoxGeometry(0.08, 0.09, 0.06), shared.amber, sgn * 0.97, 0.97, -2.26);
    add(new THREE.BoxGeometry(0.05, 0.06, 0.09), shared.amber, sgn * 1.09, 0.98, -2.08);
  }

  // ------------------------------------------------------------------
  // 4. CLEAN SLANTBACK TAILGATE, ROUND MILITARY LIGHTS & TUBE BUMPER
  // ------------------------------------------------------------------
  // Upper rear hatch fascia molding (horizontal lip at y = 1.24..1.40)
  add(new THREE.BoxGeometry(1.94, 0.16, 0.06), shared.tan, 0, 1.32, 2.24);
  add(new THREE.BoxGeometry(1.90, 0.03, 0.08), shared.tanDark, 0, 1.23, 2.24);
  // Center black hatch latch handle
  add(new THREE.BoxGeometry(0.09, 0.10, 0.05), shared.metal, 0, 1.31, 2.275);
  // Recessed center tailgate panel
  add(new THREE.BoxGeometry(1.18, 0.38, 0.045), shared.tanDark, 0, 0.99, 2.23);
  add(new THREE.BoxGeometry(1.06, 0.28, 0.052), shared.tan, 0, 0.99, 2.235);
  // Horizontal tailgate step trim strip
  add(new THREE.BoxGeometry(1.88, 0.04, 0.06), shared.tanDark, 0, 0.78, 2.24);
  // Classic twin black vertical tailgate hinge/latches (matching reference photo!)
  for (const lx of [-0.52, 0.52]) {
    add(new THREE.BoxGeometry(0.075, 0.22, 0.065), shared.metal, lx, 0.80, 2.265);
  }
  // Round recessed military brake/taillights + outer side markers
  for (const sgn of [-1, 1]) {
    // Dark recessed light bucket bezel
    add(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 10), shared.darkWell, sgn * 0.76, 1.00, 2.235, body, Math.PI / 2, 0, 0);
    // Red taillight lens
    add(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 10), shared.tailRed, sgn * 0.76, 1.00, 2.245, body, Math.PI / 2, 0, 0);
    // Outer small round amber reflector/marker
    add(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 8), shared.amber, sgn * 0.91, 0.94, 2.245, body, Math.PI / 2, 0, 0);
    // Small side-facing red marker on rear corner
    add(new THREE.BoxGeometry(0.04, 0.05, 0.07), shared.tailRed, sgn * 0.99, 0.88, 2.18);
  }

  // Sleek tubular steel off-road rear bumper (matching clean departure angle in photo!)
  add(new THREE.BoxGeometry(1.94, 0.055, 0.065), shared.metal, 0, 0.67, 2.34);
  add(new THREE.BoxGeometry(1.52, 0.055, 0.065), shared.metal, 0, 0.52, 2.32);
  for (const sgn of [-1, 1]) {
    // Angled side wrap bars
    add(new THREE.BoxGeometry(0.055, 0.20, 0.055), shared.metal, sgn * 0.86, 0.59, 2.33, body, 0, 0, sgn * -0.58);
    // Frame tie-in struts
    add(new THREE.BoxGeometry(0.07, 0.06, 0.22), shared.metal, sgn * 0.54, 0.62, 2.23);
    add(new THREE.BoxGeometry(0.07, 0.06, 0.22), shared.metal, sgn * 0.54, 0.54, 2.22);
  }
  // Center hitch receiver
  add(new THREE.BoxGeometry(0.16, 0.10, 0.14), shared.darkWell, 0, 0.59, 2.34);

  // Thin tactical whip antenna on right rear corner
  add(new THREE.CylinderGeometry(0.011, 0.017, 1.35, 5), shared.metal, 0.94, 2.02, 2.08);

  // ------------------------------------------------------------------
  // 5. OD-GREEN CLAMSHELL HOOD, 7-SLOT GRILLE & HEAVY FRONT BUMPER
  // ------------------------------------------------------------------
  const hoodGeo = extrudeSide([
    [2.26, 1.06],
    [2.22, 1.13],
    [0.82, 1.28],
    [0.82, 1.18]
  ], 1.72, 0.025);
  add(hoodGeo, shared.olive, 0, 0, 0, body);

  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.10, 0.14, 1.38), shared.olive, sgn * 0.84, 1.12, -1.56, body, 0.10, 0, 0);
    add(new THREE.BoxGeometry(0.06, 0.12, 0.06), shared.metal, sgn * 0.87, 1.06, -1.04);
    add(new THREE.BoxGeometry(0.08, 0.04, 0.12), shared.edge, sgn * 0.82, 1.19, -2.14, body, 0.10, 0, 0);
  }

  // Slanted tan louvered hood intake grille
  add(new THREE.BoxGeometry(0.96, 0.035, 0.66), shared.tanDark, 0, 1.205, -1.68, body, 0.105, 0, 0);
  add(new THREE.BoxGeometry(0.84, 0.042, 0.56), shared.grille, 0, 1.21, -1.68, body, 0.105, 0, 0);

  // Armored tan grille face + iconic 7 vertical recessed slots
  add(new THREE.BoxGeometry(1.56, 0.36, 0.10), shared.tan, 0, 0.90, -2.26);
  for (let i = 0; i < 7; i++) {
    add(new THREE.BoxGeometry(0.072, 0.27, 0.06), shared.darkWell, -0.36 + i * 0.12, 0.90, -2.295);
  }

  // Working headlights via vehicleModels helper
  const lights = addHeadlights(body, [[-0.59, 0.90, -2.28], [0.59, 0.90, -2.28]], 26, shared, true);

  // Heavy steel front bumper + winch box + D-ring tow shackles
  add(new THREE.BoxGeometry(2.14, 0.19, 0.20), shared.metal, 0, 0.68, -2.35);
  add(new THREE.BoxGeometry(0.68, 0.32, 0.24), shared.darkWell, 0, 0.64, -2.36);
  add(new THREE.BoxGeometry(0.56, 0.06, 0.28), shared.metal, 0, 0.78, -2.38);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.07, 0.14, 0.16), shared.edge, sgn * 0.42, 0.68, -2.44);
    add(new THREE.TorusGeometry(0.055, 0.018, 5, 8), shared.metal, sgn * 0.42, 0.62, -2.48, body, 0, Math.PI / 2, 0);
  }

  // ------------------------------------------------------------------
  // 6. HOLLOW CAB INTERIOR (fully visible from driver/passenger seats!)
  // ------------------------------------------------------------------
  // Floor pan low at y = 0.58 (top at y = 0.62)
  add(new THREE.BoxGeometry(1.94, 0.08, 1.88), shared.darkWell, 0, 0.58, 0.10);

  // Iconic wide center HMMWV engine doghouse / transmission tunnel
  add(new THREE.BoxGeometry(0.54, 0.44, 1.76), shared.tanDark, 0, 0.84, 0.06);
  add(new THREE.BoxGeometry(0.46, 0.04, 1.56), shared.darkWell, 0, 1.07, 0.06);
  // Gear selector + transfer-case levers on doghouse
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 5), shared.metal, -0.14, 1.18, -0.26, body, 0.18, 0, 0);
  add(new THREE.SphereGeometry(0.025, 6, 6), shared.rubber, -0.14, 1.30, -0.24);
  add(new THREE.CylinderGeometry(0.010, 0.010, 0.18, 5), shared.metal, 0.06, 1.15, -0.22, body, -0.12, 0, 0);
  add(new THREE.SphereGeometry(0.022, 6, 6), shared.rubber, 0.06, 1.24, -0.23);

  // Interior dashboard & gauge cluster (completely clear above floor!)
  add(new THREE.BoxGeometry(1.88, 0.28, 0.18), shared.dash, 0, 1.16, -0.73);
  // Anti-glare dash cowl top ledge
  add(new THREE.BoxGeometry(1.90, 0.05, 0.24), shared.tanDark, 0, 1.31, -0.74);

  // Steering column shaft running cleanly into the dash (static)
  add(new THREE.CylinderGeometry(0.032, 0.038, 0.30, 7), shared.metal, -0.60, 1.20, -0.58, body, 1.28, 0, 0);

  // Dynamic 3-spoke military steering wheel (centered cleanly in front of DRV seat -0.62, 1.54, 0.06)
  const steerWheel = new THREE.Group();
  steerWheel.position.set(-0.60, 1.25, -0.44);
  steerWheel.rotation.x = -0.42;
  steerWheel.userData.dynamic = true;
  body.add(steerWheel);
  steerWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 6, 14), shared.rubber));
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 8), shared.metal);
  swHub.rotation.x = Math.PI / 2;
  steerWheel.add(swHub);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.15, 0.018), shared.metal);
    sp.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0);
    sp.rotation.z = a - Math.PI / 2;
    steerWheel.add(sp);
  }

  // 4 high-back bucket seats sitting cleanly on the hollow floor
  for (const [sx, sz] of [[-0.58, 0.04], [0.58, 0.04], [-0.58, 0.70], [0.58, 0.70]]) {
    add(new THREE.BoxGeometry(0.42, 0.10, 0.42), shared.seat, sx, 0.78, sz);
    add(new THREE.BoxGeometry(0.40, 0.48, 0.09), shared.seat, sx, 1.07, sz + 0.18);
    // Simple metal seat pedestal base
    add(new THREE.BoxGeometry(0.32, 0.14, 0.30), shared.metal, sx, 0.68, sz);
  }

  // ------------------------------------------------------------------
  // 7. CAB ROOF, SPLIT WINDSHIELD, FRAG-5 DOORS & MIRRORS
  // ------------------------------------------------------------------
  add(new THREE.BoxGeometry(1.94, 0.10, 1.72), shared.tan, 0, 1.87, 0.22);
  add(new THREE.CylinderGeometry(0.64, 0.68, 0.08, 12), shared.tanDark, 0, 1.93, 0.20);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.08, 0.06, 1.68), shared.tanDark, sgn * 0.96, 1.90, 0.22);
  }

  // Raked two-piece split armored windshield
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.56, -0.71);
  wsGroup.rotation.x = -0.32;
  body.add(wsGroup);
  add(new THREE.BoxGeometry(1.96, 0.10, 0.10), shared.tan, 0, 0.30, 0, wsGroup);
  add(new THREE.BoxGeometry(1.98, 0.10, 0.10), shared.tan, 0, -0.30, 0, wsGroup);
  add(new THREE.BoxGeometry(0.11, 0.62, 0.10), shared.tan, 0, 0, 0, wsGroup);
  for (const sgn of [-1, 1]) {
    add(new THREE.BoxGeometry(0.13, 0.62, 0.11), shared.tan, sgn * 0.94, 0, 0, wsGroup);
    add(new THREE.BoxGeometry(0.84, 0.52, 0.03), shared.glass, sgn * 0.47, 0, 0, wsGroup);
    add(new THREE.BoxGeometry(0.025, 0.36, 0.025), shared.metal, sgn * 0.42, 0.02, -0.04, wsGroup, 0, 0, -0.32);
  }

  // Hollow side door walls (x = ±0.98 — leaves the entire cab interior wide open!)
  for (const sgn of [-1, 1]) {
    const outX = sgn * 0.97;
    const faceRy = sgn > 0 ? Math.PI / 2 : -Math.PI / 2;

    // Thick side pillars
    add(new THREE.BoxGeometry(0.10, 0.64, 0.12), shared.tan, outX, 1.55, -0.58);
    add(new THREE.BoxGeometry(0.10, 0.64, 0.14), shared.tan, outX, 1.55, 0.24);
    add(new THREE.BoxGeometry(0.12, 0.64, 0.16), shared.tan, outX, 1.55, 0.98);

    // Lower solid door walls (front + rear) enclosing cab sides only
    add(new THREE.BoxGeometry(0.14, 0.68, 1.88), shared.tan, sgn * 0.96, 0.91, 0.10);

    // Raised outer Frag-5 door armor plates, hinges, D-ring handles & armored glass
    add(new THREE.BoxGeometry(0.06, 0.58, 0.68), shared.tan, sgn * 1.03, 0.96, -0.22);
    addArmoredWindow(body, 0.50, 0.36, 0.065, sgn * 0.99, 1.54, -0.22, faceRy, shared);
    add(new THREE.BoxGeometry(0.09, 0.10, 0.72), shared.tan, sgn * 1.01, 1.29, -0.22);
    add(new THREE.BoxGeometry(0.09, 0.08, 0.72), shared.tan, sgn * 1.01, 1.81, -0.22);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 1.12, -0.50);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 0.78, -0.50);
    add(new THREE.TorusGeometry(0.048, 0.014, 5, 8), shared.tanDark, sgn * 1.085, 1.02, 0.04, body, 0, Math.PI / 2, 0);

    add(new THREE.BoxGeometry(0.06, 0.58, 0.66), shared.tan, sgn * 1.03, 0.96, 0.62);
    addArmoredWindow(body, 0.44, 0.36, 0.065, sgn * 0.99, 1.54, 0.62, faceRy, shared);
    add(new THREE.BoxGeometry(0.09, 0.10, 0.70), shared.tan, sgn * 1.01, 1.29, 0.62);
    add(new THREE.BoxGeometry(0.09, 0.08, 0.70), shared.tan, sgn * 1.01, 1.81, 0.62);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 1.12, 0.34);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.10), shared.metal, sgn * 1.08, 0.78, 0.34);
    add(new THREE.TorusGeometry(0.048, 0.014, 5, 8), shared.tanDark, sgn * 1.085, 1.02, 0.86, body, 0, Math.PI / 2, 0);

    // West Coast side mirrors
    add(new THREE.BoxGeometry(0.04, 0.30, 0.11), shared.metal, sgn * 1.14, 1.52, -0.74);
    add(new THREE.BoxGeometry(0.16, 0.025, 0.025), shared.metal, sgn * 1.06, 1.64, -0.74);
    add(new THREE.BoxGeometry(0.16, 0.025, 0.025), shared.metal, sgn * 1.06, 1.40, -0.74);

    // Tactical stencil decal
    addDecal(body, 'HQ-1', sgn * 1.075, 0.96, 0.62, faceRy, 0.62, 0.28, true);
  }

  // Right-side A-pillar air intake / snorkel
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.64, 7), shared.metal, 1.04, 1.54, -0.82);
  add(new THREE.CylinderGeometry(0.085, 0.065, 0.10, 7), shared.metal, 1.04, 1.88, -0.82);

  // ------------------------------------------------------------------
  // 8. OGPK UP-ARMORED TURRET CUPOLA & M2HB .50 CAL
  // ------------------------------------------------------------------
  const turret = new THREE.Group();
  turret.position.set(0, 1.93, 0.20);
  turret.userData.skipMerge = true;
  body.add(turret);

  add(new THREE.CylinderGeometry(0.56, 0.60, 0.12, 12), shared.tanDark, 0, 0.04, 0, turret);

  const wallR = 0.56;
  const wallH = 0.44;
  add(new THREE.BoxGeometry(0.30, wallH, 0.075), shared.tan, -0.34, 0.30, -wallR, turret);
  add(new THREE.BoxGeometry(0.30, wallH, 0.075), shared.tan, 0.34, 0.30, -wallR, turret);
  add(new THREE.BoxGeometry(0.40, 0.15, 0.075), shared.tan, 0, 0.16, -wallR, turret);

  for (const sgn of [-1, 1]) {
    const faceRy = sgn > 0 ? Math.PI / 2 : -Math.PI / 2;
    add(new THREE.BoxGeometry(0.075, wallH, 0.72), shared.tan, sgn * wallR, 0.30, 0, turret);
    addArmoredWindow(turret, 0.28, 0.22, 0.048, sgn * (wallR + 0.025), 0.34, -0.02, faceRy, shared);

    const gusset = new THREE.Group();
    gusset.position.set(sgn * 0.46, 0.30, -0.44);
    gusset.rotation.y = sgn * -Math.PI / 4;
    turret.add(gusset);
    add(new THREE.BoxGeometry(0.30, wallH, 0.07), shared.tan, 0, 0, 0, gusset);
    addArmoredWindow(gusset, 0.14, 0.18, 0.04, 0, 0.04, -0.025, 0, shared);

    const rg = new THREE.Group();
    rg.position.set(sgn * 0.46, 0.30, 0.44);
    rg.rotation.y = sgn * Math.PI / 4;
    turret.add(rg);
    add(new THREE.BoxGeometry(0.30, wallH, 0.07), shared.tan, 0, 0, 0, rg);
  }

  add(new THREE.BoxGeometry(0.76, wallH, 0.075), shared.tan, 0, 0.30, wallR, turret);
  add(new THREE.BoxGeometry(0.62, 0.06, 0.36), shared.tanDark, 0, 0.56, 0.48, turret, 0.28, 0, 0);
  add(new THREE.BoxGeometry(0.14, 0.025, 0.025), shared.metal, 0.62, 0.38, -0.46, turret);
  add(new THREE.BoxGeometry(0.12, 0.18, 0.035), shared.metal, 0.70, 0.38, -0.46, turret);

  // Gun pivot & M2HB .50 Cal
  // vehicles.js puts first-person gunner eye at gunPivot local (0, 0.16, 0.26) looking down -Z.
  const gunPivot = new THREE.Group();
  gunPivot.position.set(0, 0.52, -0.50);
  gunPivot.userData.skipMerge = true;
  turret.add(gunPivot);

  add(new THREE.BoxGeometry(0.14, 0.16, 0.22), shared.metal, 0, -0.10, -0.02, gunPivot);
  add(new THREE.BoxGeometry(0.15, 0.19, 0.28), shared.olive, -0.22, -0.02, -0.04, gunPivot);

  const barrelRecoil = new THREE.Group();
  barrelRecoil.userData.skipMerge = true;
  gunPivot.add(barrelRecoil);

  add(new THREE.BoxGeometry(0.13, 0.14, 0.56), shared.gunMetal, 0, 0.01, -0.06, barrelRecoil);
  add(new THREE.BoxGeometry(0.22, 0.03, 0.03), shared.metal, 0, 0.02, 0.24, barrelRecoil);
  for (const sgn of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), shared.rubber, sgn * 0.10, 0.01, 0.25, barrelRecoil);
  }
  add(new THREE.CylinderGeometry(0.042, 0.046, 0.44, 8), shared.metal, 0, 0.02, -0.54, barrelRecoil, Math.PI / 2, 0, 0);
  add(new THREE.CylinderGeometry(0.022, 0.028, 0.86, 8), shared.gunMetal, 0, 0.02, -1.16, barrelRecoil, Math.PI / 2, 0, 0);
  add(new THREE.CylinderGeometry(0.030, 0.024, 0.08, 7), shared.edge, 0, 0.02, -1.58, barrelRecoil, Math.PI / 2, 0, 0);

  if (addMountedRoundScope) addMountedRoundScope(gunPivot, 0, 0.145, -0.08, shared);

  const muzzleFlash = makeFlashGroup(0.72);
  muzzleFlash.position.set(0, 0.02, -1.68);
  barrelRecoil.add(muzzleFlash);

  // ------------------------------------------------------------------
  // 9. CHUNKY 37" HMMWV TIRES AT ALL 4 CORNERS
  // ------------------------------------------------------------------
  const wheels = [];
  for (const [wx, wz, front] of [
    [-0.96, -1.66, true],
    [0.96, -1.66, true],
    [-0.96, 1.62, false],
    [0.96, 1.62, false]
  ]) {
    const w = makeWheel(0.48, 0.38, shared.tire, shared.rubber, shared.rim, shared.metal, shared.wheelCache);
    w.position.set(wx, 0.48, wz);
    root.add(w);
    wheels.push({ mesh: w, r: 0.48, steer: front });
  }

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
