let _onDestroyCb = null;
  function setOnDestroy(fn) { _onDestroyCb = fn; }

  function addStaircase(p, x0, z0, y0, y1, width, length, axis = 'z', dir = 1) {
    const steps = Math.max(10, Math.round((y1 - y0) / 0.22)), stepH = (y1 - y0) / steps, stepD = length / steps;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) * stepD * dir;
      if (axis === 'z') addBox(p, width, stepH, stepD * 1.08, x0, y0 + i * stepH, z0 + t, mat.conc, true, false);
      else addBox(p, stepD * 1.08, stepH, width, x0 + t, y0 + i * stepH, z0, mat.conc, true, false);
    }
    const slopeAng = Math.atan2(y1 - y0, length);
    const railLen = Math.hypot(length * 0.85, (y1 - y0) * 0.85);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, railLen), mat.metal);
    let sObj;
    if (axis === 'z') {
      rail.position.set(x0 - width * 0.46, (y0 + y1) * 0.46 + 0.88, z0 + length * 0.45 * dir);
      rail.rotation.x = -slopeAng * dir;
      const minZ = Math.min(z0, z0 + length * dir) - (dir < 0 ? 0.35 : 0.0);
      const maxZ = Math.max(z0, z0 + length * dir) + (dir < 0 ? 0.25 : 0.35);
      sObj = { minX: x0 - width * 0.56, maxX: x0 + width * 0.56, minZ, maxZ, y0: dir > 0 ? y0 : y1, y1: dir > 0 ? y1 : y0, axis: 'z', disabled: false };
    } else {
      rail.rotation.y = Math.PI / 2; rail.rotation.z = slopeAng * dir;
      rail.position.set(x0 + length * 0.45 * dir, (y0 + y1) * 0.46 + 0.88, z0 - width * 0.46);
      const minX = Math.min(x0, x0 + length * dir) - (dir < 0 ? 0.35 : 0.0);
      const maxX = Math.max(x0, x0 + length * dir) + (dir < 0 ? 0.25 : 0.35);
      sObj = { minX, maxX, minZ: z0 - width * 0.56, maxZ: z0 + width * 0.56, y0: dir > 0 ? y0 : y1, y1: dir > 0 ? y1 : y0, axis: 'x', disabled: false };
    }
    p.add(rail);
    walkSurfaces.push(sObj); addToGrid(surfGrid, sObj, SCELL); if (curRec) curRec.surfs.push(sObj);
  }

  function addLadder(p, x, y0, y1, z, alongX = true, bracketDir = 0) {
    const h = y1 - y0;
    if (alongX) {
      for (const sx of [-0.28, 0.28]) addBox(p, 0.06, h, 0.06, x + sx, y0, z, mat.metal, false, false);
      for (let ly = y0 + 0.35; ly < y1; ly += 0.42) addBox(p, 0.58, 0.05, 0.05, x, ly, z, mat.metal, false, false);
      if (bracketDir !== 0) {
        for (const by of [y0 + 0.8, y0 + h * 0.5, y1 - 0.6]) {
          for (const sx of [-0.28, 0.28]) addBox(p, 0.05, 0.05, 0.16, x + sx, by, z + bracketDir * 0.08, mat.metal, false, false);
        }
      }
    } else {
      for (const sz of [-0.28, 0.28]) addBox(p, 0.06, h, 0.06, x, y0, z + sz, mat.metal, false, false);
      for (let ly = y0 + 0.35; ly < y1; ly += 0.42) addBox(p, 0.05, 0.05, 0.58, x, ly, z, mat.metal, false, false);
      if (bracketDir !== 0) {
        for (const by of [y0 + 0.8, y0 + h * 0.5, y1 - 0.6]) {
          for (const sz of [-0.28, 0.28]) addBox(p, 0.16, 0.05, 0.05, x + bracketDir * 0.08, by, z + sz, mat.metal, false, false);
        }
      }
    }
    const lObj = { x, z, minY: y0, maxY: y1 + 0.25, rad: 1.55, disabled: false };
    ladders.push(lObj); if (curRec) curRec.lads.push(lObj);
  }

  function addBeacon(parent, x, y, z, colorMat = mat.beaconRed, size = 0.42) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 6, 4), colorMat);
    m.position.set(x, y, z); m.userData.dynamic = true; parent.add(m);
    const bObj = { mesh: m, phase: h2(x, z) * 6.28, x, z, disabled: false };
    beacons.push(bObj); if (curRec) curRec.beacons.push(bObj);
    return bObj;
  }

  function addRoofClutter(p, cx, cz, yR, w, d, seed) {
    const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.02, 6), mat.steel);
    wt.position.set(cx + w * 0.24, yR + 0.82, cz - d * 0.2); p.add(wt);
    addBox(p, 0.86, 0.52, 0.52, cx + w * 0.22, yR, cz + d * 0.2, mat.conc, false, false);
    if (seed % 3 === 0) {
      const sol = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.0), mat.solar);
      sol.position.set(cx - w * 0.16, yR + 0.4, cz + d * 0.16); sol.rotation.x = 0.38; p.add(sol);
    } else if (seed % 3 === 1) {
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.22, 6, 1, true), mat.conc);
      dish.position.set(cx - w * 0.22, yR + 0.55, cz + d * 0.18); dish.rotation.x = -0.8; dish.rotation.z = 0.35; p.add(dish);
    } else {
      addBox(p, 0.72, 0.42, 0.72, cx - w * 0.22, yR, cz - d * 0.16, mat.metal, false, false);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.88, 6), mat.sandBlue);
      tank.position.set(cx - w * 0.22, yR + 0.86, cz - d * 0.16); p.add(tank);
    }
  }

  function pickAwning(seed) {
    const r = Math.abs(seed) % 3;
    return r === 0 ? mat.awning : (r === 1 ? mat.awningBlue : mat.awningGreen);
  }

  function addAlleyCanopy(p, cx, cz, y, w, d, seed = 0) {
    const mats = [mat.canopyTan, mat.canopyBlue, mat.canopyRust];
    const m = mats[Math.abs(seed) % 3];
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    plane.rotation.x = -Math.PI / 2 + ((seed % 2 === 0 ? 1 : -1) * 0.08);
    plane.position.set(cx, y, cz);
    p.add(plane);
    if (w < d) {
      addBox(p, w + 0.3, 0.05, 0.05, cx, y - 0.04, cz - d * 0.46, mat.wood, false, false);
      addBox(p, w + 0.3, 0.05, 0.05, cx, y - 0.04, cz + d * 0.46, mat.wood, false, false);
    } else {
      addBox(p, 0.05, 0.05, d + 0.3, cx - w * 0.46, y - 0.04, cz, mat.wood, false, false);
      addBox(p, 0.05, 0.05, d + 0.3, cx + w * 0.46, y - 0.04, cz, mat.wood, false, false);
    }
  }

  function addCourtyardWall(p, x, z, len, alongX = true, h = 1.9, wallMat = mat.sandB) {
    if (alongX) {
      addBox(p, len, h, 0.30, x, GROUND_Y, z, wallMat, true, true);
      addBox(p, len + 0.08, 0.14, 0.36, x, GROUND_Y + h, z, mat.conc, true, false);
    } else {
      addBox(p, 0.30, h, len, x, GROUND_Y, z, wallMat, true, true);
      addBox(p, 0.36, 0.14, len + 0.08, x, GROUND_Y + h, z, mat.conc, true, false);
    }
  }

  function addAlleyHouse(p, cx, cz, w, d, opts = {}) {
    const {
      stories = 1, doorSide = 'S', awning = false, awningLen = 1.55,
      signIdx = -1, wallMat = mat.sandA, trimMat = mat.conc,
      balcony = false, seed = 0
    } = opts;
    const flH = stories === 2 ? 3.15 : 3.2;
    const H = stories * flH;
    addAO(p, cx, cz, w + 1.8, d + 1.8);
    addBox(p, w, H, d, cx, GROUND_Y, cz, wallMat, true, true);
    addBox(p, w + 0.14, 0.24, d + 0.14, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);

    const yR = GROUND_Y + H;
    addBox(p, w + 0.22, 0.22, d + 0.22, cx, yR, cz, mat.concDark, true, false);
    addBox(p, w + 0.16, 0.72, 0.22, cx, yR + 0.22, cz + d * 0.5 - 0.06, wallMat, true, false);
    addBox(p, w + 0.16, 0.72, 0.22, cx, yR + 0.22, cz - d * 0.5 + 0.06, wallMat, true, false);
    addBox(p, 0.22, 0.72, d + 0.16, cx - w * 0.5 + 0.06, yR + 0.22, cz, wallMat, true, false);
    addBox(p, 0.22, 0.72, d + 0.16, cx + w * 0.5 - 0.06, yR + 0.22, cz, wallMat, true, false);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, yR + 0.22);

    if (stories === 2) {
      addBox(p, w + 0.22, 0.18, d + 0.22, cx, GROUND_Y + flH - 0.08, cz, trimMat, true, false);
      if (balcony) {
        const bW = Math.min(w * 0.58, 4.2), by = GROUND_Y + flH;
        if (doorSide === 'S' || doorSide === 'N') {
          const sgn = doorSide === 'S' ? 1 : -1;
          addBox(p, bW, 0.14, 0.85, cx, by, cz + sgn * (d * 0.5 + 0.42), trimMat, true, false);
          addBox(p, bW, 0.78, 0.08, cx, by + 0.14, cz + sgn * (d * 0.5 + 0.82), mat.metal, false, false);
        } else {
          const sgn = doorSide === 'E' ? 1 : -1;
          addBox(p, 0.85, 0.14, bW, cx + sgn * (w * 0.5 + 0.42), by, cz, trimMat, true, false);
          addBox(p, 0.08, 0.78, bW, cx + sgn * (w * 0.5 + 0.82), by + 0.14, cz, mat.metal, false, false);
        }
      }
    }

    const alongX = (doorSide === 'S' || doorSide === 'N');
    const faceSgn = (doorSide === 'S' || doorSide === 'E') ? 1 : -1;
    if (alongX) {
      const fz = cz + faceSgn * (d * 0.5 + 0.03);
      addBox(p, 1.4, 2.2, 0.08, cx, GROUND_Y + 0.08, fz, mat.woodDoor, false, false);
      if (awning) {
        const aw = createOverheadAwning(Math.min(w * 0.72, 4.4), awningLen, pickAwning(seed), doorSide);
        aw.position.set(cx, GROUND_Y + 2.52, cz + faceSgn * (d * 0.5 + awningLen * 0.48));
        p.add(aw);
      }
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.56, 2.5), 0.78), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(cx, GROUND_Y + 2.82, cz + faceSgn * (d * 0.5 + 0.09));
        if (faceSgn < 0) sm.rotation.y = Math.PI;
        p.add(sm);
      }
    } else {
      const fx = cx + faceSgn * (w * 0.5 + 0.03);
      addBox(p, 0.08, 2.2, 1.4, fx, GROUND_Y + 0.08, cz, mat.woodDoor, false, false);
      if (awning) {
        const aw = createOverheadAwning(Math.min(d * 0.72, 4.4), awningLen, pickAwning(seed), doorSide);
        aw.position.set(cx + faceSgn * (w * 0.5 + awningLen * 0.48), GROUND_Y + 2.52, cz);
        p.add(aw);
      }
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(d * 0.56, 2.5), 0.78), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(cx + faceSgn * (w * 0.5 + 0.09), GROUND_Y + 2.82, cz);
        sm.rotation.y = faceSgn > 0 ? Math.PI / 2 : -Math.PI / 2;
        p.add(sm);
      }
    }
    addRoofClutter(p, cx, cz, yR + 0.22, w, d, seed);
  }

  function addIraqiHouse(parent, cx, cz, w, d, opts = {}) {
    const {
      stories = 1, doorSouth = true, doorSide = null, awning = false, awningLen = 1.9,
      signIdx = -1, wallMat = mat.sandA, seed = 0, canDestroy = true,
      allowLadder = true, balcony = false
    } = opts;
    const dSide = doorSide || (doorSouth ? 'S' : 'N');
    const doorAlongX = (dSide === 'S' || dSide === 'N');
    const doorSgn = (dSide === 'S' || dSide === 'E') ? 1 : -1;

    const flH = 3.25;
    const W = stories === 2 ? Math.max(w, 8.2) : Math.max(w, 6.2);
    const D = stories === 2 ? Math.max(d, 7.2) : Math.max(d, 5.8);
    const bCtx = canDestroy ? beginBuilding(parent, cx, cz, W, D, stories * flH, stories === 2 ? 480 : 320) : null;
    const p = bCtx ? bCtx.bGrp : parent;

    addAO(parent, cx, cz, W + 2.8, D + 2.8);
    addBox(p, W + 0.26, 0.16, D + 0.26, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, W - 0.2, 0.08, D - 0.2, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - W * 0.5 + 0.1, cx + W * 0.5 - 0.1, cz - D * 0.5 + 0.1, cz + D * 0.5 - 0.1, GROUND_Y + 0.16);

    const zS = cz + D * 0.5 - 0.18, zN = cz - D * 0.5 + 0.18;
    const xW = cx - W * 0.5 + 0.17, xE = cx + W * 0.5 - 0.17;

    if (dSide === 'S') {
      addBox(p, 2.1, 0.14, 0.78, cx, GROUND_Y, zS + 0.48, mat.conc, true, false);
      addWallOpen(p, cx, zS, W, flH, 0.34, GROUND_Y, true, 1.55, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, cx, GROUND_Y + 0.08, zS, 1.50, 2.22, true, false, -1);
    } else addWallOpen(p, cx, zS, W, flH, 0.34, GROUND_Y, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);

    if (dSide === 'N') {
      addBox(p, 2.1, 0.14, 0.78, cx, GROUND_Y, zN - 0.48, mat.conc, true, false);
      addWallOpen(p, cx, zN, W, flH, 0.34, GROUND_Y, true, 1.55, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, cx, GROUND_Y + 0.08, zN, 1.50, 2.22, true, false, 1);
    } else addWallOpen(p, cx, zN, W, flH, 0.34, GROUND_Y, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);

    if (dSide === 'W') {
      addBox(p, 0.78, 0.14, 2.1, xW - 0.48, GROUND_Y, cz, mat.conc, true, false);
      addWallOpen(p, xW, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.50, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, xW, GROUND_Y + 0.08, cz, 1.46, 2.22, false, false, 1);
    } else addWallOpen(p, xW, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);

    if (dSide === 'E') {
      addBox(p, 0.78, 0.14, 2.1, xE + 0.48, GROUND_Y, cz, mat.conc, true, false);
      addWallOpen(p, xE, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.50, 0, 2.28, wallMat, mat.concDark, false);
      addHingedDoor(p, xE, GROUND_Y + 0.08, cz, 1.46, 2.22, false, false, -1);
    } else addWallOpen(p, xE, cz, D - 0.68, flH, 0.34, GROUND_Y, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);

    const stOnWest = (dSide === 'E');
    const furnX = stOnWest ? cx + W * 0.22 : cx - W * 0.28;
    addBox(p, 1.35, 0.76, 0.8, furnX, GROUND_Y + 0.16, cz - D * 0.24, mat.wood, false, true);
    addBox(p, 1.05, 0.5, 1.65, furnX, GROUND_Y + 0.16, cz + D * 0.22, mat.sandB, false, true);
    addBox(p, 1.2, 0.08, 0.25, cx, GROUND_Y + flH - 0.16, cz, mat.lamp, false, false);

    if (stories === 2) {
      const y2 = GROUND_Y + flH;
      const stW = 1.65;
      const stX = stOnWest ? (cx - W * 0.5 + 0.42 + stW * 0.5) : (cx + W * 0.5 - 0.42 - stW * 0.5);
      const stStartZ = cz + D * 0.5 - 1.55;
      const stLen = D - 3.35;
      addStaircase(p, stX, stStartZ, GROUND_Y + 0.16, y2 + 0.12, stW, stLen, 'z', -1);

      const mainW = W - stW - 0.46;
      const mainCX = stOnWest ? (cx + (stW + 0.46) * 0.5) : (cx - (stW + 0.46) * 0.5);
      addBox(p, mainW, 0.24, D - 0.2, mainCX, y2 - 0.12, cz, mat.concDark, true, true);
      addFlatSurface(mainCX - mainW * 0.5, mainCX + mainW * 0.5, cz - D * 0.5, cz + D * 0.5, y2 + 0.12);

      const landD = 1.85;
      addBox(p, stW + 0.35, 0.24, landD, stX, y2 - 0.12, cz - D * 0.5 + landD * 0.5, mat.concDark, true, true);
      addFlatSurface(stX - stW * 0.5 - 0.18, stX + stW * 0.5 + 0.18, cz - D * 0.5, cz - D * 0.5 + landD, y2 + 0.12);
      addBox(p, 1.3, 0.5, 1.8, mainCX + (stOnWest ? mainW * 0.2 : -mainW * 0.2), y2 + 0.12, cz - D * 0.22, mat.sandB, false, true);

      addBox(p, W + 0.34, 0.22, 0.36, cx, y2 - 0.08, cz + D * 0.5 - 0.04, mat.conc, true, false);
      addBox(p, W + 0.34, 0.22, 0.36, cx, y2 - 0.08, cz - D * 0.5 + 0.04, mat.conc, true, false);
      addBox(p, 0.36, 0.22, D + 0.34, cx - W * 0.5 + 0.04, y2 - 0.08, cz, mat.conc, true, false);
      addBox(p, 0.36, 0.22, D + 0.34, cx + W * 0.5 - 0.04, y2 - 0.08, cz, mat.conc, true, false);

      if (balcony) {
        const bW = Math.min((doorAlongX ? W : D) * 0.52, 4.0);
        if (doorAlongX) {
          addBox(p, bW, 0.14, 0.85, cx, y2, cz + doorSgn * (D * 0.5 + 0.42), mat.conc, true, false);
          addBox(p, bW, 0.78, 0.08, cx, y2 + 0.14, cz + doorSgn * (D * 0.5 + 0.82), mat.metal, false, false);
        } else {
          addBox(p, 0.85, 0.14, bW, cx + doorSgn * (W * 0.5 + 0.42), y2, cz, mat.conc, true, false);
          addBox(p, 0.08, 0.78, bW, cx + doorSgn * (W * 0.5 + 0.82), y2 + 0.14, cz, mat.metal, false, false);
        }
      }

      addWallOpen(p, cx, cz + D * 0.5 - 0.17, W, flH, 0.32, y2, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);
      addWallOpen(p, cx, cz - D * 0.5 + 0.17, W, flH, 0.32, y2, true, 1.55, 1.0, 2.15, wallMat, mat.wood, true);
      addWallOpen(p, cx - W * 0.5 + 0.16, cz, D - 0.64, flH, 0.32, y2, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);
      addWallOpen(p, cx + W * 0.5 - 0.16, cz, D - 0.64, flH, 0.32, y2, false, 1.45, 1.0, 2.15, wallMat, mat.wood, true);

      const yR = y2 + flH;
      addBox(p, W + 0.26, 0.26, D + 0.26, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      const ladEast = (dSide !== 'E');
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.82, 0.26, true, wallMat, 0, 0, true);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.82, 0.26, true, wallMat, 0, 0, true);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.82, 0.26, false, wallMat, 0, (!ladEast && allowLadder) ? 1.45 : 0, true);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.82, 0.26, false, wallMat, 0, (ladEast && allowLadder) ? 1.45 : 0, true);
      if (allowLadder) addLadder(p, ladEast ? (cx + W * 0.5 + 0.14) : (cx - W * 0.5 - 0.14), GROUND_Y, yR + 0.30, cz, false, ladEast ? -1 : 1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    } else {
      const yR = GROUND_Y + flH;
      addBox(p, W + 0.26, 0.26, D + 0.26, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      const ladEast = (dSide !== 'E');
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.76, 0.26, true, wallMat, 0, 0, false);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.76, 0.26, true, wallMat, 0, 0, false);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.76, 0.26, false, wallMat, 0, (!ladEast && allowLadder) ? 1.45 : 0, false);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.76, 0.26, false, wallMat, 0, (ladEast && allowLadder) ? 1.45 : 0, false);
      if (allowLadder) addLadder(p, ladEast ? (cx + W * 0.5 + 0.14) : (cx - W * 0.5 - 0.14), GROUND_Y, yR + 0.30, cz, false, ladEast ? -1 : 1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    }

    // Signs & awnings added to p (bGrp) so they vanish WITH the destroyed building!
    if (doorAlongX) {
      const fz = dSide === 'S' ? zS : zN;
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.88), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(cx, GROUND_Y + 2.75, fz + doorSgn * 0.22);
        if (doorSgn < 0) sm.rotation.y = Math.PI;
        p.add(sm);
      }
      if (awning) {
        const az = fz + doorSgn * (awningLen * 0.56 + 0.12);
        const aw = createOverheadAwning(Math.min(W * 0.62, 4.8), awningLen, pickAwning(seed), dSide);
        aw.position.set(cx, GROUND_Y + 2.52, az);
        p.add(aw);
        for (const sx of [-Math.min(W * 0.28, 2.2), Math.min(W * 0.28, 2.2)]) {
          addBox(p, 0.09, 2.34, 0.09, cx + sx, GROUND_Y, az + doorSgn * (awningLen * 0.45), mat.wood, false, false);
        }
      }
    } else {
      const fx = dSide === 'E' ? xE : xW;
      if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.88), mat.signs[signIdx % mat.signs.length]);
        sm.position.set(fx + doorSgn * 0.22, GROUND_Y + 2.75, cz);
        sm.rotation.y = doorSgn > 0 ? Math.PI / 2 : -Math.PI / 2;
        p.add(sm);
      }
      if (awning) {
        const ax = fx + doorSgn * (awningLen * 0.56 + 0.12);
        const aw = createOverheadAwning(Math.min(D * 0.62, 4.8), awningLen, pickAwning(seed), dSide);
        aw.position.set(ax, GROUND_Y + 2.52, cz);
        p.add(aw);
        for (const sz of [-Math.min(D * 0.28, 2.2), Math.min(D * 0.28, 2.2)]) {
          addBox(p, 0.09, 2.34, 0.09, ax + doorSgn * (awningLen * 0.45), GROUND_Y, cz + sz, mat.wood, false, false);
        }
      }
    }
    if (bCtx) endBuilding(bCtx);
  }

  function addIraqiCompound(p, cx, cz, cw, cd, stories = 1, gateSouth = true, signIdx = -1, wallMat = mat.sandA, seed = 0, canDestroy = true) {
    const wh = 2.05, t = 0.34, gz = gateSouth ? cd * 0.5 : -cd * 0.5, bz = gateSouth ? -cd * 0.5 : cd * 0.5;
    if (canDestroy) {
      addDestructibleBox(p, cw, wh, t, cx, GROUND_Y, cz + bz, mat.sandB, 140);
      addDestructibleBox(p, t, wh, cd, cx - cw * 0.5, GROUND_Y, cz, mat.sandB, 140);
      addDestructibleBox(p, t, wh, cd, cx + cw * 0.5, GROUND_Y, cz, mat.sandB, 140);
      const gateW = 3.4, seg = Math.max(0.5, (cw - gateW) * 0.5);
      addDestructibleBox(p, seg, wh, t, cx - gateW * 0.5 - seg * 0.5, GROUND_Y, cz + gz, mat.sandB, 120);
      addDestructibleBox(p, seg, wh, t, cx + gateW * 0.5 + seg * 0.5, GROUND_Y, cz + gz, mat.sandB, 120);
    } else {
      addCourtyardWall(p, cx, cz + bz, cw, true, wh, mat.sandB);
      addCourtyardWall(p, cx - cw * 0.5, cz, cd, false, wh, mat.sandB);
      addCourtyardWall(p, cx + cw * 0.5, cz, cd, false, wh, mat.sandB);
      const gateW = 3.4, seg = Math.max(0.5, (cw - gateW) * 0.5);
      addCourtyardWall(p, cx - gateW * 0.5 - seg * 0.5, cz + gz, seg, true, wh, mat.sandB);
      addCourtyardWall(p, cx + gateW * 0.5 + seg * 0.5, cz + gz, seg, true, wh, mat.sandB);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(p, 0.56, wh + 0.25, 0.56, cx + sx * cw * 0.5, GROUND_Y, cz + sz * cd * 0.5, mat.conc, true, false);
    addIraqiHouse(p, cx - 0.5, cz + (gateSouth ? -cd * 0.14 : cd * 0.14), Math.max(6.8, cw * 0.54), Math.max(5.8, cd * 0.45), {
      stories, doorSouth: gateSouth, awning: signIdx >= 0, awningLen: 1.65, signIdx, wallMat, seed, canDestroy
    });
    addBox(p, 1.1, 0.85, 1.0, cx + cw * 0.30, GROUND_Y, cz + (gateSouth ? cd * 0.26 : -cd * 0.26), mat.crate, false, true);
  }

  function addMidRiseTower(parent, cx, cz, w = 13, d = 11, stories = 4, opts = {}) {
    const {
      wallMat = mat.sandA, trimMat = mat.conc, awning = true, signIdx = 0,
      doorSouth = true, helipad = false, litWindows = true, seed = 0, canDestroy = true
    } = opts;
    const flH = 3.05, H = stories * flH;
    const bCtx = canDestroy ? beginBuilding(parent, cx, cz, w, d, H + 1.0, 220 * stories) : null;
    const p = bCtx ? bCtx.bGrp : parent;
    addAO(parent, cx, cz, w + 4.0, d + 4.0);
    addBox(p, w + 0.36, 0.2, d + 0.36, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, w - 0.2, 0.08, d - 0.2, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - w * 0.5 + 0.1, cx + w * 0.5 - 0.1, cz - d * 0.5 + 0.1, cz + d * 0.5 - 0.1, GROUND_Y + 0.16);

    const doorZ = doorSouth ? cz + d * 0.5 - 0.2 : cz - d * 0.5 + 0.2;
    const backZ = doorSouth ? cz - d * 0.5 + 0.2 : cz + d * 0.5 - 0.2;

    addWallOpen(p, cx, doorZ, w, flH, 0.38, GROUND_Y, true, 1.85, 0, 2.35, wallMat, trimMat, false);
    addHingedDoor(p, cx, GROUND_Y + 0.08, doorZ, 1.8, 2.28, true, true, doorSouth ? -1 : 1);
    addWallOpen(p, cx, backZ, w, flH, 0.38, GROUND_Y, true, 2.0, 1.05, 2.2, wallMat, trimMat, true);
    addWallOpen(p, cx - w * 0.5 + 0.19, cz, d - 0.76, flH, 0.38, GROUND_Y, false, 1.8, 1.05, 2.2, wallMat, trimMat, true);
    addWallOpen(p, cx + w * 0.5 - 0.19, cz, d - 0.76, flH, 0.38, GROUND_Y, false, 1.8, 1.05, 2.2, wallMat, trimMat, true);
    addBox(p, 1.6, 0.1, 0.3, cx, GROUND_Y + flH - 0.16, cz, mat.lamp, false, false);

    const upperY = GROUND_Y + flH, upperH = (stories - 1) * flH;
    addBox(p, w, upperH, d, cx, upperY, cz, wallMat, true, true);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addBox(p, 0.58, H + 0.4, 0.58, cx + sx * (w * 0.5 - 0.1), GROUND_Y, cz + sz * (d * 0.5 - 0.1), trimMat, true, false);
    }

    for (let fl = 1; fl < stories; fl++) {
      const fy = GROUND_Y + fl * flH;
      addBox(p, w + 0.32, 0.22, d + 0.32, cx, fy - 0.08, cz, trimMat, true, false);
      const isLit = litWindows && ((fl + seed) % 3 === 0);
      const winM = isLit ? mat.winLit : mat.cabGlass;
      for (const sgn of [-1, 1]) {
        for (const wx of [-w * 0.28, 0, w * 0.28]) {
          addBox(p, 1.6, 1.15, 0.08, cx + wx, fy + 1.05, cz + sgn * (d * 0.5 + 0.02), (isLit && wx === 0) ? winM : mat.cabGlass, false, false);
        }
        for (const wz of [-d * 0.25, d * 0.25]) {
          addBox(p, 0.08, 1.15, 1.5, cx + sgn * (w * 0.5 + 0.02), fy + 1.05, cz + wz, (isLit && wz > 0) ? winM : mat.cabGlass, false, false);
        }
      }
      if (fl === 1 || fl === 3 || fl === stories - 1) {
        const bSide = (fl + seed) % 2 === 0 ? -1 : 1;
        const bx = cx + bSide * (w * 0.26), bz = cz + (doorSouth ? d * 0.5 + 0.62 : -d * 0.5 - 0.62);
        addBox(p, 3.6, 0.16, 1.2, bx, fy, bz, trimMat, true, false);
        addBox(p, 3.6, 0.88, 0.1, bx, fy + 0.16, bz + (doorSouth ? 0.55 : -0.55), mat.metal, false, false);
      }
    }

    const yR = GROUND_Y + H;
    addBox(p, w + 0.36, 0.28, d + 0.36, cx, yR, cz, mat.concDark, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, yR + 0.28);

    addParapetWithGap(p, cx, cz + d * 0.5 - 0.08, w + 0.3, yR + 0.28, 0.82, 0.26, true, trimMat, 0, 0, true);
    addParapetWithGap(p, cx, cz - d * 0.5 + 0.08, w + 0.3, yR + 0.28, 0.82, 0.26, true, trimMat, 0, 0, true);
    addParapetWithGap(p, cx - w * 0.5 + 0.08, cz, d + 0.3, yR + 0.28, 0.82, 0.26, false, trimMat, 0, 0, true);
    addParapetWithGap(p, cx + w * 0.5 - 0.08, cz, d + 0.3, yR + 0.28, 0.82, 0.26, false, trimMat, 0, 1.5, true);
    addLadder(p, cx + w * 0.5 + 0.14, GROUND_Y, yR + 0.32, cz, false, -1);

    if (helipad) {
      const padSz = Math.min(w, d) - 1.8;
      const ring = new THREE.Mesh(new THREE.RingGeometry(padSz * 0.36, padSz * 0.43, 16), mat.helipadYellow);
      ring.rotation.x = -Math.PI / 2; ring.position.set(cx, yR + 0.31, cz); p.add(ring);
      const hOff = padSz * 0.13, hLen = padSz * 0.30, hTh = padSz * 0.065;
      addBox(p, hTh, 0.04, hLen, cx - hOff, yR + 0.28, cz, mat.helipadYellow, false, false);
      addBox(p, hTh, 0.04, hLen, cx + hOff, yR + 0.28, cz, mat.helipadYellow, false, false);
      addBox(p, hOff * 2, 0.04, hTh, cx, yR + 0.28, cz, mat.helipadYellow, false, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        addBeacon(p, cx + sx * (w * 0.46), yR + 1.12, cz + sz * (d * 0.46), mat.beaconAmber, 0.28);
      }
    } else {
      addRoofClutter(p, cx, cz, yR + 0.28, w, d, seed);
      addBox(p, 2.8, 2.1, 2.6, cx - w * 0.26, yR + 0.28, cz - d * 0.22, wallMat, true, true);
    }

    if (signIdx >= 0 && mat.signs && mat.signs.length > 0) {
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.98), mat.signs[signIdx % mat.signs.length]);
      sm.position.set(cx, GROUND_Y + 2.65, doorZ + (doorSouth ? 0.24 : -0.24));
      if (!doorSouth) sm.rotation.y = Math.PI;
      p.add(sm);
    }
    if (awning) {
      const az = doorZ + (doorSouth ? 1.25 : -1.25);
      const aw = createOverheadAwning(w * 0.58, 1.9, pickAwning(seed), doorSouth ? 'S' : 'N');
      aw.position.set(cx, GROUND_Y + 2.52, az);
      p.add(aw);
      for (const sx of [-w * 0.26, w * 0.26]) addBox(p, 0.1, 2.34, 0.1, cx + sx, GROUND_Y, az + (doorSouth ? 0.85 : -0.85), mat.wood, false, false);
    }
    if (bCtx) endBuilding(bCtx);
  }

  function addMarketRow(parent, cx, cz, alongX = true, seed = 0) {
    const W = alongX ? 24.0 : 8.4, D = alongX ? 8.4 : 24.0;
    const bCtx = beginBuilding(parent, cx, cz, W, D, 3.8, 520);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, W + 3.4, D + 3.4);
    addBox(p, W + 0.3, 0.18, D + 0.3, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, W, 0.08, D, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - W * 0.5 + 0.1, cx + W * 0.5 - 0.1, cz - D * 0.5 + 0.1, cz + D * 0.5 - 0.1, GROUND_Y + 0.16);

    const flH = 3.25;
    const colors = [mat.sandA, mat.sandC, mat.sandCream];
    const awnings = [mat.awning, mat.awningBlue, mat.awningGreen];

    if (alongX) {
      const shopW = 7.5;
      for (let i = 0; i < 3; i++) {
        const sx = cx + (i - 1) * 7.8, sz = cz;
        const wMat = colors[(i + seed) % colors.length];
        addWallOpen(p, sx, sz + D * 0.5 - 0.18, shopW, flH, 0.32, GROUND_Y, true, 2.2, 0, 2.25, wMat, mat.conc, false);
        addHingedDoor(p, sx, GROUND_Y + 0.08, sz + D * 0.5 - 0.18, 1.45, 2.2, true, false, i % 2 === 0 ? 1 : -1);
        addWallOpen(p, sx, sz - D * 0.5 + 0.18, shopW, flH, 0.32, GROUND_Y, true, 1.6, 1.1, 2.15, wMat, mat.wood, true);
        if (i === 0) addBox(p, 0.32, flH, D - 0.4, sx - shopW * 0.5 + 0.16, GROUND_Y, sz, wMat);
        if (i === 2) addBox(p, 0.32, flH, D - 0.4, sx + shopW * 0.5 - 0.16, GROUND_Y, sz, wMat);
        if (i < 2) addBox(p, 0.22, flH, D - 0.5, sx + 3.9, GROUND_Y, sz, mat.conc);

        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.85), mat.signs[(i + seed) % mat.signs.length]);
        sign.position.set(sx, GROUND_Y + 2.7, sz + D * 0.5 + 0.08); p.add(sign);
        const aw = createOverheadAwning(shopW * 0.86, 2.0, awnings[(i + seed) % awnings.length], 'S');
        aw.position.set(sx, GROUND_Y + 2.48, sz + D * 0.5 + 1.05); p.add(aw);
        for (const px of [-shopW * 0.38, shopW * 0.38]) addBox(p, 0.09, 2.3, 0.09, sx + px, GROUND_Y, sz + D * 0.5 + 1.85, mat.wood, false, false);
      }
      const yR = GROUND_Y + flH;
      addBox(p, W + 0.2, 0.26, D + 0.2, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 1.45, false);
      addLadder(p, cx + W * 0.5 + 0.14, GROUND_Y, yR + 0.3, cz, false, -1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    } else {
      const shopD = 7.5;
      for (let i = 0; i < 3; i++) {
        const sx = cx, sz = cz + (i - 1) * 7.8;
        const wMat = colors[(i + seed) % colors.length];
        addWallOpen(p, sx + W * 0.5 - 0.18, sz, shopD, flH, 0.32, GROUND_Y, false, 2.2, 0, 2.25, wMat, mat.conc, false);
        addHingedDoor(p, sx + W * 0.5 - 0.18, GROUND_Y + 0.08, sz, 1.45, 2.2, false, false, i % 2 === 0 ? 1 : -1);
        addWallOpen(p, sx - W * 0.5 + 0.18, sz, shopD, flH, 0.32, GROUND_Y, false, 1.6, 1.1, 2.15, wMat, mat.wood, true);
        if (i === 0) addBox(p, W - 0.4, flH, 0.32, sx, GROUND_Y, sz - shopD * 0.5 + 0.16, wMat);
        if (i === 2) addBox(p, W - 0.4, flH, 0.32, sx, GROUND_Y, sz + shopD * 0.5 - 0.16, wMat);
        if (i < 2) addBox(p, W - 0.5, flH, 0.22, sx, GROUND_Y, sz + 3.9, mat.conc);

        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.85), mat.signs[(i + seed) % mat.signs.length]);
        sign.position.set(sx + W * 0.5 + 0.08, GROUND_Y + 2.7, sz); sign.rotation.y = Math.PI / 2; p.add(sign);
        const aw = createOverheadAwning(shopD * 0.86, 2.0, awnings[(i + seed) % awnings.length], 'E');
        aw.position.set(sx + W * 0.5 + 1.05, GROUND_Y + 2.48, sz); p.add(aw);
        for (const pz of [-shopD * 0.38, shopD * 0.38]) addBox(p, 0.09, 2.3, 0.09, sx + W * 0.5 + 1.85, GROUND_Y, sz + pz, mat.wood, false, false);
      }
      const yR = GROUND_Y + flH;
      addBox(p, W + 0.2, 0.26, D + 0.2, cx, yR, cz, mat.concDark, true, true);
      addFlatSurface(cx - W * 0.5, cx + W * 0.5, cz - D * 0.5, cz + D * 0.5, yR + 0.26);
      addParapetWithGap(p, cx, cz + D * 0.5 - 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx, cz - D * 0.5 + 0.08, W + 0.2, yR + 0.26, 0.72, 0.24, true, mat.sandA, 0, 1.45, false);
      addParapetWithGap(p, cx - W * 0.5 + 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 0, false);
      addParapetWithGap(p, cx + W * 0.5 - 0.08, cz, D + 0.2, yR + 0.26, 0.72, 0.24, false, mat.sandA, 0, 0, false);
      addLadder(p, cx, GROUND_Y, yR + 0.3, cz - D * 0.5 - 0.14, true, 1);
      addRoofClutter(p, cx, cz, yR + 0.26, W, D, seed);
    }
    endBuilding(bCtx);
  }

  function addClinicBuilding(parent, cx, cz, w = 14.5, d = 11.5, seed = 0) {
    const flH = 3.25, H = flH * 2;
    const bCtx = beginBuilding(parent, cx, cz, w, d, H + 1.0, 780);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 4, d + 4);
    addBox(p, w + 0.4, 0.2, d + 0.4, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addBox(p, w - 0.2, 0.08, d - 0.2, cx, GROUND_Y + 0.08, cz, mat.tile, true, false);
    addFlatSurface(cx - w * 0.5 + 0.1, cx + w * 0.5 - 0.1, cz - d * 0.5 + 0.1, cz + d * 0.5 - 0.1, GROUND_Y + 0.16);

    const doorZ = cz + d * 0.5 - 0.2;
    addWallOpen(p, cx, doorZ, w, flH, 0.36, GROUND_Y, true, 2.2, 0, 2.35, mat.clinicWhite, mat.trimTeal, false);
    addHingedDoor(p, cx - 0.55, GROUND_Y + 0.08, doorZ, 1.1, 2.28, true, true, -1);
    addHingedDoor(p, cx + 0.55, GROUND_Y + 0.08, doorZ, 1.1, 2.28, true, true, 1);
    addWallOpen(p, cx, cz - d * 0.5 + 0.2, w, flH, 0.36, GROUND_Y, true, 2.4, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx - w * 0.5 + 0.18, cz, d - 0.72, flH, 0.36, GROUND_Y, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx + w * 0.5 - 0.18, cz, d - 0.72, flH, 0.36, GROUND_Y, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);

    addBox(p, 0.5, 1.5, 0.06, cx, GROUND_Y + 2.75, doorZ + 0.22, mat.medRed, false, false);
    addBox(p, 1.5, 0.5, 0.06, cx, GROUND_Y + 2.75, doorZ + 0.22, mat.medRed, false, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.95), mat.clinicSign);
    sign.position.set(cx, GROUND_Y + 3.8, doorZ + 0.22); p.add(sign);

    const y2 = GROUND_Y + flH;
    addBox(p, w + 0.3, 0.24, d + 0.3, cx, y2 - 0.1, cz, mat.trimTeal, true, false);
    addBox(p, w, 0.24, d - 0.2, cx, y2 - 0.12, cz, mat.concDark, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, y2 + 0.12);

    addWallOpen(p, cx, cz + d * 0.5 - 0.18, w, flH, 0.34, y2, true, 2.4, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx, cz - d * 0.5 + 0.18, w, flH, 0.34, y2, true, 2.4, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx - w * 0.5 + 0.18, cz, d - 0.72, flH, 0.34, y2, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);
    addWallOpen(p, cx + w * 0.5 - 0.18, cz, d - 0.72, flH, 0.34, y2, false, 2.2, 1.1, 2.2, mat.clinicWhite, mat.trimTeal, true);

    const yR = y2 + flH;
    addBox(p, w + 0.32, 0.26, d + 0.32, cx, yR, cz, mat.concDark, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, yR + 0.26);
    addParapetWithGap(p, cx, cz + d * 0.5 - 0.08, w + 0.2, yR + 0.26, 0.8, 0.26, true, mat.clinicWhite, 0, 0, false);
    addParapetWithGap(p, cx, cz - d * 0.5 + 0.08, w + 0.2, yR + 0.26, 0.8, 0.26, true, mat.clinicWhite, 0, 0, false);
    addParapetWithGap(p, cx - w * 0.5 + 0.08, cz, d + 0.2, yR + 0.26, 0.8, 0.26, false, mat.clinicWhite, 0, 0, false);
    addParapetWithGap(p, cx + w * 0.5 - 0.08, cz, d + 0.2, yR + 0.26, 0.8, 0.26, false, mat.clinicWhite, 0, 1.5, false);
    addLadder(p, cx + w * 0.5 + 0.14, GROUND_Y, yR + 0.3, cz, false, -1);
    addRoofClutter(p, cx, cz, yR + 0.26, w, d, seed);
    endBuilding(bCtx);
  }

  function addTelecomTower(parent, cx, cz) {
    const bCtx = beginBuilding(parent, cx, cz, 6.4, 6.4, 34, 900);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, 8.2, 8.2);
    addBox(p, 5.2, 0.4, 5.2, cx, GROUND_Y - 0.1, cz, mat.concDark, true, true);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.18, 28, 5), mat.rust);
      leg.position.set(cx + sx * 1.45, GROUND_Y + 14.2, cz + sz * 1.45);
      leg.rotation.z = sx * 0.068; leg.rotation.x = -sz * 0.068;
      p.add(leg);
    }
    for (const ty of [6, 12, 18, 24]) {
      const span = Math.max(1.2, 4.0 - ty * 0.11);
      addBox(p, span, 0.18, 0.18, cx, GROUND_Y + ty, cz + span * 0.5, mat.steel, false, false);
      addBox(p, span, 0.18, 0.18, cx, GROUND_Y + ty, cz - span * 0.5, mat.steel, false, false);
      addBox(p, 0.18, 0.18, span, cx + span * 0.5, GROUND_Y + ty, cz, mat.steel, false, false);
      addBox(p, 0.18, 0.18, span, cx - span * 0.5, GROUND_Y + ty, cz, mat.steel, false, false);
    }
    addBox(p, 2.2, 0.35, 2.2, cx, GROUND_Y + 27.6, cz, mat.metal, false, false);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 7.2, 5), mat.steel);
    mast.position.set(cx, GROUND_Y + 31.4, cz); p.add(mast);
    addLadder(p, cx, GROUND_Y, GROUND_Y + 27.6, cz - 1.5, true, 1);
    addBeacon(p, cx, GROUND_Y + 35.1, cz, mat.beaconRed, 0.65);
    addBeacon(p, cx + 1.0, GROUND_Y + 18.2, cz, mat.beaconRed, 0.36);
    endBuilding(bCtx);
  }

  function addWaterTower(parent, cx, cz) {
    const bCtx = beginBuilding(parent, cx, cz, 6.0, 6.0, 17, 620);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, 7.2, 7.2);
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.8, 1.8]) {
      addBox(p, 0.36, 11.2, 0.36, cx + sx, GROUND_Y, cz + sz, mat.steel, true, true);
    }
    for (const ly of [3.8, 7.6]) {
      addBox(p, 3.8, 0.18, 0.18, cx, GROUND_Y + ly, cz + 1.8, mat.metal, false, false);
      addBox(p, 3.8, 0.18, 0.18, cx, GROUND_Y + ly, cz - 1.8, mat.metal, false, false);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 4.4, 8), mat.sandBlue);
    tank.position.set(cx, GROUND_Y + 13.4, cz); p.add(tank);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.05, 1.9, 8), mat.rust);
    cap.position.set(cx, GROUND_Y + 16.5, cz); p.add(cap);
    addLadder(p, cx + 1.8, GROUND_Y, GROUND_Y + 11.4, cz - 0.22, false, 1);
    endBuilding(bCtx);
  }

  function addBombedShell(parent, cx, cz, w = 10, d = 8.4, seed = 0) {
    const bCtx = beginBuilding(parent, cx, cz, w, d, 7.2, 260);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 4, d + 4);
    addBox(p, w + 0.2, 0.18, d + 0.2, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + 0.14);
    const hL = 6.4, hR = 3.2;
    addBox(p, w * 0.62, hL, 0.36, cx - w * 0.19, GROUND_Y, cz - d * 0.5 + 0.18, mat.sandDmg);
    addBox(p, 0.36, hL, d, cx - w * 0.5 + 0.18, GROUND_Y, cz, mat.sandDmg);
    addBox(p, 0.36, hR, d * 0.6, cx + w * 0.5 - 0.18, GROUND_Y, cz + d * 0.2, mat.sandDmg);
    addBox(p, w * 0.42, 2.2, 0.36, cx + w * 0.29, GROUND_Y, cz + d * 0.5 - 0.18, mat.concDark);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 0.26, d * 0.72), mat.concDark);
    slab.position.set(cx - w * 0.18, GROUND_Y + 3.2, cz - d * 0.12);
    slab.rotation.z = (seed % 2 === 0 ? -0.14 : 0.12);
    p.add(slab);
    addBox(p, 3.2, 0.75, 2.6, cx + w * 0.2, GROUND_Y, cz - d * 0.18, mat.concDark, true, true);
    addBox(p, 2.4, 0.42, 2.2, cx + w * 0.12, GROUND_Y + 0.65, cz - d * 0.2, mat.sandDmg, false, false);
    endBuilding(bCtx);
  }

  function addCityGateArch(parent, cx, cz, spanW = 13.5, alongX = true) {
    const h = 6.2, pW = 1.6;
    if (alongX) {
      addBox(parent, pW, h, 1.8, cx - spanW * 0.5, GROUND_Y, cz, mat.concDark, true, true);
      addBox(parent, pW, h, 1.8, cx + spanW * 0.5, GROUND_Y, cz, mat.concDark, true, true);
      addBox(parent, spanW + pW, 1.25, 1.4, cx, GROUND_Y + h - 0.2, cz, mat.conc, true, false);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), mat.gateSign);
      sg.position.set(cx, GROUND_Y + h + 0.42, cz + 0.74); parent.add(sg);
      const sg2 = sg.clone(); sg2.position.z = cz - 0.74; sg2.rotation.y = Math.PI; parent.add(sg2);
    } else {
      addBox(parent, 1.8, h, pW, cx, GROUND_Y, cz - spanW * 0.5, mat.concDark, true, true);
      addBox(parent, 1.8, h, pW, cx, GROUND_Y, cz + spanW * 0.5, mat.concDark, true, true);
      addBox(parent, 1.4, 1.25, spanW + pW, cx, GROUND_Y + h - 0.2, cz, mat.conc, true, false);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), mat.gateSign);
      sg.position.set(cx + 0.74, GROUND_Y + h + 0.42, cz); sg.rotation.y = Math.PI / 2; parent.add(sg);
      const sg2 = sg.clone(); sg2.position.x = cx - 0.74; sg2.rotation.y = -Math.PI / 2; parent.add(sg2);
    }
  }

  function addPlazaFountain(parent, cx, cz) {
    addBox(parent, 18, 0.16, 18, cx, GROUND_Y - 0.04, cz, mat.conc, true, false);
    addFlatSurface(cx - 9, cx + 9, cz - 9, cz + 9, GROUND_Y + 0.12);
    addBox(parent, 6.2, 0.72, 0.52, cx, GROUND_Y + 0.12, cz + 2.85, mat.sandA, true, true);
    addBox(parent, 6.2, 0.72, 0.52, cx, GROUND_Y + 0.12, cz - 2.85, mat.sandA, true, true);
    addBox(parent, 0.52, 0.72, 5.2, cx + 2.85, GROUND_Y + 0.12, cz, mat.sandA, true, true);
    addBox(parent, 0.52, 0.72, 5.2, cx - 2.85, GROUND_Y + 0.12, cz, mat.sandA, true, true);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 5.3), mat.dome);
    pool.rotation.x = -Math.PI / 2; pool.position.set(cx, GROUND_Y + 0.52, cz); parent.add(pool);
    addBox(parent, 1.35, 2.5, 1.35, cx, GROUND_Y + 0.12, cz, mat.sandB, true, true);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.55, 0.7, 7), mat.conc);
    urn.position.set(cx, GROUND_Y + 2.95, cz); parent.add(urn);
  }

  function addMosque(parent, cx, cz, goldDome = false) {
    const w = 12, d = 10, h = 5.0;
    const bCtx = beginBuilding(parent, cx, cz, w + 4, d + 2, 12, 720);
    const p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 6, d + 6);
    addBox(p, w + 0.4, 0.2, d + 0.4, cx, GROUND_Y - 0.08, cz, mat.conc, true, false);
    addBox(p, w - 1.6, 0.06, d - 1.8, cx, GROUND_Y + 0.12, cz, mat.rug, false, false);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + 0.16);
    addWallOpen(p, cx, cz + d * 0.5 - 0.2, w, h, 0.42, GROUND_Y, true, 2.4, 0, 2.9, mat.sandA, mat.conc, false);
    addHingedDoor(p, cx - 0.6, GROUND_Y + 0.12, cz + d * 0.5 - 0.2, 1.18, 2.85, true, false, -1);
    addHingedDoor(p, cx + 0.6, GROUND_Y + 0.12, cz + d * 0.5 - 0.2, 1.18, 2.85, true, false, 1);
    addWallOpen(p, cx, cz - d * 0.5 + 0.2, w, h, 0.42, GROUND_Y, true, 2.2, 1.4, 3.3, mat.sandA, mat.conc, true);
    addWallOpen(p, cx - w * 0.5 + 0.2, cz, d - 0.8, h, 0.42, GROUND_Y, false, 2.0, 1.4, 3.3, mat.sandA, mat.conc, true);
    addWallOpen(p, cx + w * 0.5 - 0.2, cz, d - 0.8, h, 0.42, GROUND_Y, false, 2.0, 1.4, 3.3, mat.sandA, mat.conc, true);
    for (const px of [-2.8, 2.8]) for (const pz of [-2.0, 2.0]) addBox(p, 0.48, h, 0.48, cx + px, GROUND_Y, cz + pz, mat.conc);
    addBox(p, w + 0.3, 0.34, d + 0.3, cx, GROUND_Y + h, cz, mat.concDark, true, true);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), goldDome ? mat.domeGold : mat.dome);
    dome.position.set(cx, GROUND_Y + h + 0.3, cz); p.add(dome);
    const mx = cx + w * 0.5 + 1.8, mz = cz - d * 0.32;
    addBox(p, 2.6, 18.5, 2.6, mx, GROUND_Y, mz, mat.sandA);
    addBox(p, 3.5, 0.55, 3.5, mx, GROUND_Y + 14.5, mz, mat.conc, true, false);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.0, 8), goldDome ? mat.domeGold : mat.dome);
    spire.position.set(mx, GROUND_Y + 20.0, mz); p.add(spire);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), mat.mosqueSign);
    sign.position.set(cx, GROUND_Y + 3.85, cz + d * 0.5 + 0.08); p.add(sign);
    endBuilding(bCtx);
  }

  function addWarehouse(parent, cx, cz, w = 15, d = 18, h = 6.0, canDestroy = true, startOpen = false) {
    const bCtx = beginBuilding(parent, cx, cz, w, d, h, 640), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 5, d + 5);
    addBox(p, w + 0.6, 0.2, d + 0.6, cx, GROUND_Y - 0.08, cz, mat.concDark, true, false);
    addBox(p, w + 0.8, 0.36, d + 0.8, cx, GROUND_Y + h, cz, mat.metal, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + h + 0.36);
    addWallOpen(p, cx - w * 0.5 + 0.2, cz, d, h, 0.36, GROUND_Y, false, 3.6, 3.2, 4.6, mat.steel, mat.metal, true);
    addWallOpen(p, cx + w * 0.5 - 0.2, cz, d, h, 0.36, GROUND_Y, false, 3.6, 3.2, 4.6, mat.steel, mat.metal, true);
    const doorW = Math.min(w - 2.4, 8.6);
    addWallOpen(p, cx, cz + d * 0.5 - 0.2, w, h, 0.38, GROUND_Y, true, doorW, 0, 4.8, mat.steel, mat.metal, false);
    addWallOpen(p, cx, cz - d * 0.5 + 0.2, w, h, 0.38, GROUND_Y, true, doorW, 0, 4.8, mat.steel, mat.metal, false);
    addSlidingDoor(p, cx, GROUND_Y, cz + d * 0.5 + 0.14, doorW, 4.75, true, false, startOpen);
    addSlidingDoor(p, cx, GROUND_Y, cz - d * 0.5 - 0.14, doorW, 4.75, true, false, startOpen);
    for (const tz of [-d * 0.28, 0, d * 0.28]) { addBox(p, w - 0.6, 0.32, 0.28, cx, GROUND_Y + h - 0.38, cz + tz, mat.metal, true, false); addBox(p, 1.4, 0.1, 0.26, cx, GROUND_Y + h - 0.48, cz + tz, mat.lamp, false, false); }
    addBox(p, 1.2, 2.4, 5.2, cx - w * 0.42, GROUND_Y + 0.12, cz, mat.rust, true, true);
    endBuilding(bCtx, canDestroy);
  }

  function addVehicleGarage(parent, cx, cz, w = 24, d = 22, h = 6.6) {
    const bCtx = beginBuilding(parent, cx, cz, w, d, h, 1400), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 6, d + 6);
    addBox(p, w + 1.0, 0.18, d + 1.0, cx, GROUND_Y - 0.06, cz, mat.concDark, true, false);
    addBox(p, w + 0.8, 0.38, d + 0.8, cx, GROUND_Y + h, cz, mat.metal, true, true);
    addFlatSurface(cx - w * 0.5, cx + w * 0.5, cz - d * 0.5, cz + d * 0.5, GROUND_Y + h + 0.38);
    addWallOpen(p, cx, cz - d * 0.5 + 0.22, w, h, 0.42, GROUND_Y, true, 6.0, 3.4, 5.0, mat.steel, mat.metal, true);
    addWallOpen(p, cx, cz + d * 0.5 - 0.22, w, h, 0.42, GROUND_Y, true, 6.0, 3.4, 5.0, mat.steel, mat.metal, true);
    const bayW = 14.0;
    addWallOpen(p, cx - w * 0.5 + 0.22, cz, d, h, 0.42, GROUND_Y, false, bayW, 0, 5.2, mat.concDark, mat.metal, false);
    addWallOpen(p, cx + w * 0.5 - 0.22, cz, d, h, 0.42, GROUND_Y, false, bayW, 0, 5.2, mat.concDark, mat.metal, false);
    for (const lx of [-w * 0.25, 0, w * 0.25]) addBox(p, 0.32, 0.12, 3.2, cx + lx, GROUND_Y + h - 0.22, cz, mat.lamp, false, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.25), mat.garageSign);
    sign.position.set(cx - w * 0.5 - 0.1, GROUND_Y + 5.75, cz); sign.rotation.y = -Math.PI / 2; p.add(sign);
    const signE = sign.clone();
    signE.position.set(cx + w * 0.5 + 0.1, GROUND_Y + 5.75, cz); signE.rotation.y = Math.PI / 2; p.add(signE);
    endBuilding(bCtx, false);
  }

  function addHangar(parent, cx, cz, w = 20, l = 20, h = 7.6, canDestroy = false, startOpen = true) {
    const bCtx = beginBuilding(parent, cx, cz, w, l, h, 760), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 5, l + 5);
    addBox(p, w + 0.6, 0.2, l + 0.6, cx, GROUND_Y - 0.08, cz, mat.concDark, true, false);
    const archM = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, l, 12, 1, true, 0, Math.PI), mat.steelDouble);
    archM.rotation.z = Math.PI / 2; archM.rotation.y = Math.PI / 2;
    archM.scale.set(1, h / (w * 0.5), 1); archM.position.set(cx, GROUND_Y + 0.1, cz); archM.userData.dynamic = true; p.add(archM);
    addBox(p, 0.42, h * 0.72, l, cx - w * 0.5, GROUND_Y, cz, mat.steel);
    addBox(p, 0.42, h * 0.72, l, cx + w * 0.5, GROUND_Y, cz, mat.steel);
    addBox(p, w, h * 0.74, 0.36, cx, GROUND_Y, cz - l * 0.5 + 0.18, mat.concDark);
    const doorW = w - 3.2;
    addWallOpen(p, cx, cz + l * 0.5 - 0.18, w, h * 0.78, 0.36, GROUND_Y, true, doorW, 0, 5.8, mat.concDark, mat.metal, false);
    addSlidingDoor(p, cx, GROUND_Y, cz + l * 0.5 + 0.12, doorW, 5.75, true, true, startOpen);
    for (const lz of [-l * 0.28, l * 0.22]) addBox(p, 2.2, 0.12, 0.32, cx, GROUND_Y + h * 0.85, cz + lz, mat.lamp, false, false);
    addBox(p, 1.1, 0.9, 4.2, cx - w * 0.40, GROUND_Y + 0.12, cz - 1.5, mat.wood, false, true);
    endBuilding(bCtx, canDestroy);
  }

  function addBarracks(parent, cx, cz, w = 6.4, l = 10.2, h = 3.7, canDestroy = false) {
    const bCtx = beginBuilding(parent, cx, cz, w, l, h, 380), p = bCtx.bGrp;
    addAO(parent, cx, cz, w + 4, l + 4);
    addBox(p, w, 0.2, l, cx, GROUND_Y - 0.08, cz, mat.concDark, true, false);
    const archM = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, l, 10, 1, true, 0, Math.PI), mat.steelDouble);
    archM.rotation.z = Math.PI / 2; archM.rotation.y = Math.PI / 2;
    archM.scale.set(1, h / (w * 0.5), 1); archM.position.set(cx, GROUND_Y + 0.1, cz); archM.userData.dynamic = true; p.add(archM);
    addBox(p, 0.35, h * 0.75, l, cx - w * 0.5, GROUND_Y, cz, mat.steel);
    addBox(p, 0.35, h * 0.75, l, cx + w * 0.5, GROUND_Y, cz, mat.steel);
    addWallOpen(p, cx, cz + l * 0.5 - 0.18, w, h * 0.78, 0.32, GROUND_Y, true, 1.65, 0, 2.28, mat.concDark, mat.metal, false);
    addHingedDoor(p, cx, GROUND_Y + 0.08, cz + l * 0.5 - 0.18, 1.6, 2.22, true, true, -1);
    addBox(p, w, h * 0.78, 0.32, cx, GROUND_Y, cz - l * 0.5 + 0.18, mat.concDark);
    for (const bz of [-2.4, 0.6, 2.8]) { addBox(p, 1.9, 0.45, 0.9, cx - w * 0.3, GROUND_Y + 0.1, cz + bz, mat.crate, false, true); addBox(p, 1.9, 0.45, 0.9, cx + w * 0.3, GROUND_Y + 0.1, cz + bz, mat.crate, false, true); }
    addBox(p, 0.25, 0.1, 3.2, cx, GROUND_Y + h * 0.78, cz, mat.lamp, false, false);
    endBuilding(bCtx, canDestroy);
  }

  function addCommandBunker(parent, bx, bz) {
    const bCtx = beginBuilding(parent, bx, bz, 7.6, 5.8, 3.4, 650), p = bCtx.bGrp;
    addAO(parent, bx, bz, 11.4, 9.4);
    addBox(p, 7.0, 0.24, 5.2, bx, GROUND_Y - 0.1, bz, mat.concDark, true, false);
    addBox(p, 7.5, 0.36, 5.7, bx, GROUND_Y + 2.8, bz, mat.concDark, true, true);
    addFlatSurface(bx - 3.7, bx + 3.7, bz - 2.8, bz + 2.8, GROUND_Y + 3.16);
    addBox(p, 7.0, 2.85, 0.45, bx, GROUND_Y, bz - 2.38, mat.conc);
    addBox(p, 0.45, 2.85, 5.2, bx - 3.28, GROUND_Y, bz, mat.conc);
    addWallOpen(p, bx + 3.28, bz, 5.2, 2.85, 0.45, GROUND_Y, false, 1.8, 1.15, 2.05, mat.conc, mat.concDark, true);
    addWallOpen(p, bx, bz + 2.38, 7.0, 2.85, 0.45, GROUND_Y, true, 1.85, 0, 2.25, mat.conc, mat.metal, false);
    addHingedDoor(p, bx, GROUND_Y + 0.1, bz + 2.38, 1.8, 2.18, true, true, -1);
    addBox(p, 7.5, 0.34, 0.3, bx, GROUND_Y + 3.16, bz - 2.7, mat.conc, true, false);
    addBox(p, 0.06, 4.4, 0.06, bx - 2.8, GROUND_Y + 3.16, bz - 2.0, mat.metal, false, false);
    addLadder(p, bx - 3.65, GROUND_Y, GROUND_Y + 3.22, bz, false, 1);
    addBox(p, 2.2, 0.85, 0.9, bx - 1.2, GROUND_Y + 0.1, bz - 1.5, mat.metal, false, true);
    addBox(p, 1.1, 0.85, 0.95, bx + 1.4, GROUND_Y + 0.1, bz - 1.4, mat.crate, false, true);
    endBuilding(bCtx);
    addDestructibleBox(parent, 2.6, 0.95, 0.65, bx + 5.1, GROUND_Y, bz + 2.5, mat.sandbag, 100);
  }

  function addTwoStoryCommandBunker(parent, bx, bz) {
    const W = 10.6, D = 8.4, flH = 3.25;
    const bCtx = beginBuilding(parent, bx, bz, W, D, flH * 2, 1200), p = bCtx.bGrp;
    addAO(parent, bx, bz, W + 4, D + 4);
    addBox(p, W + 0.4, 0.24, D + 0.4, bx, GROUND_Y - 0.1, bz, mat.concDark, true, false);
    addBox(p, W, 0.08, D, bx, GROUND_Y + 0.1, bz, mat.conc, true, false);
    addFlatSurface(bx - W * 0.5, bx + W * 0.5, bz - D * 0.5, bz + D * 0.5, GROUND_Y + 0.18);

    addWallOpen(p, bx, bz + D * 0.5 - 0.22, W, flH, 0.44, GROUND_Y, true, 1.9, 0, 2.28, mat.conc, mat.metal, false);
    addHingedDoor(p, bx, GROUND_Y + 0.1, bz + D * 0.5 - 0.22, 1.84, 2.22, true, true, -1);
    addWallOpen(p, bx, bz - D * 0.5 + 0.22, W, flH, 0.44, GROUND_Y, true, 2.0, 1.1, 2.15, mat.conc, mat.concDark, true);
    addWallOpen(p, bx - W * 0.5 + 0.22, bz, D - 0.88, flH, 0.44, GROUND_Y, false, 1.8, 1.1, 2.15, mat.conc, mat.concDark, true);
    addWallOpen(p, bx + W * 0.5 - 0.22, bz, D - 0.88, flH, 0.44, GROUND_Y, false, 1.8, 1.1, 2.15, mat.conc, mat.concDark, true);
    addBox(p, 2.6, 0.88, 1.1, bx - 2.0, GROUND_Y + 0.1, bz - 1.8, mat.metal, false, true);
    addBox(p, 1.4, 0.9, 1.1, bx - 2.6, GROUND_Y + 0.1, bz + 1.8, mat.crate, false, true);
    addBox(p, 1.8, 0.1, 0.3, bx - 1.2, GROUND_Y + flH - 0.18, bz, mat.lamp, false, false);

    const y2 = GROUND_Y + flH, stW = 1.6, stX = bx + W * 0.5 - 0.45 - stW * 0.5, stLen = D - 2.6;
    addStaircase(p, stX, bz + D * 0.5 - 0.6, GROUND_Y + 0.18, y2 + 0.12, stW, stLen, 'z', -1);
    const westW = W - stW - 0.48, westCX = bx - (stW + 0.48) * 0.5;
    addBox(p, westW, 0.26, D - 0.2, westCX, y2 - 0.13, bz, mat.concDark, true, true);
    addFlatSurface(westCX - westW * 0.5, westCX + westW * 0.5, bz - D * 0.5, bz + D * 0.5, y2 + 0.13);
    const landD = 1.85;
    addBox(p, stW + 0.24, 0.26, landD, stX, y2 - 0.13, bz - D * 0.5 + landD * 0.5, mat.concDark, true, true);
    addFlatSurface(stX - stW * 0.5 - 0.12, stX + stW * 0.5 + 0.12, bz - D * 0.5, bz - D * 0.5 + landD, y2 + 0.13);
    addBox(p, 0.1, 0.92, D - landD - 0.4, stX - stW * 0.5 - 0.05, y2 + 0.13, bz + landD * 0.5, mat.metal, false, true);

    addWallOpen(p, bx, bz + D * 0.5 - 0.2, W, flH, 0.38, y2, true, 2.4, 1.05, 2.2, mat.conc, mat.concDark, true);
    addWallOpen(p, bx, bz - D * 0.5 + 0.2, W, flH, 0.38, y2, true, 2.4, 1.05, 2.2, mat.conc, mat.concDark, true);
    addWallOpen(p, bx - W * 0.5 + 0.2, bz, D - 0.8, flH, 0.38, y2, false, 2.2, 1.05, 2.2, mat.conc, mat.concDark, true);
    addWallOpen(p, bx + W * 0.5 - 0.2, bz, D - 0.8, flH, 0.38, y2, false, 2.2, 1.05, 2.2, mat.conc, mat.concDark, true);
    addBox(p, 2.8, 0.88, 1.4, westCX, y2 + 0.13, bz, mat.wood, false, true);
    addBox(p, 1.8, 0.1, 0.3, westCX, y2 + flH - 0.18, bz, mat.lamp, false, false);

    const yR = y2 + flH;
    addBox(p, W + 0.5, 0.32, D + 0.5, bx, yR, bz, mat.concDark, true, true);
    addFlatSurface(bx - W * 0.5, bx + W * 0.5, bz - D * 0.5, bz + D * 0.5, yR + 0.32);
    for (const sgn of [-1, 1]) {
      addBox(p, W + 0.3, 0.9, 0.32, bx, yR + 0.32, bz + sgn * (D * 0.5 - 0.05), mat.conc, true, true);
      addBox(p, 0.32, 0.9, D + 0.3, bx + sgn * (W * 0.5 - 0.05), yR + 0.32, bz, mat.conc, true, true);
    }
    addBox(p, 0.16, 7.5, 0.16, bx - W * 0.32, yR + 0.32, bz - D * 0.3, mat.metal, false, false);
    addBox(p, 2.2, 0.12, 0.12, bx - W * 0.32, yR + 6.4, bz - D * 0.3, mat.metal, false, false);
    addLadder(p, bx - W * 0.5 - 0.18, GROUND_Y, yR + 0.38, bz, false, 1);
    endBuilding(bCtx, false);
  }

  function addGuardTower(p, x, z) {
    addAO(p, x, z, 5.4, 5.4);
    for (const dx of [-1.25, 1.25]) for (const dz of [-1.25, 1.25]) addBox(p, 0.24, 5.2, 0.24, x + dx, GROUND_Y, z + dz, mat.wood, false, true);
    for (const sgn of [-1, 1]) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), mat.wood); br.position.set(x + sgn * 1.25, GROUND_Y + 1.6, z); br.rotation.x = 0.65; p.add(br);
      const br2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), mat.wood); br2.position.set(x + sgn * 1.25, GROUND_Y + 1.6, z); br2.rotation.x = -0.65; p.add(br2);
    }
    addBox(p, 3.1, 0.22, 3.1, x, GROUND_Y + 3.2, z, mat.wood, false, false);
    addFlatSurface(x - 1.55, x + 1.55, z - 1.55, z + 1.55, GROUND_Y + 3.42);
    addLadder(p, x, GROUND_Y, GROUND_Y + 3.46, z + 1.42, true, -1);
    addBox(p, 3.1, 0.95, 0.18, x, GROUND_Y + 3.42, z - 1.48, mat.sandbag, false, false);
    addBox(p, 0.18, 0.95, 3.1, x - 1.48, GROUND_Y + 3.42, z, mat.sandbag, false, false);
    addBox(p, 0.18, 0.95, 3.1, x + 1.48, GROUND_Y + 3.42, z, mat.sandbag, false, false);
    addBox(p, 3.65, 0.18, 3.65, x, GROUND_Y + 5.2, z, mat.roof, true, false);
  }

  function addControlTower(parent, x, z, canDestroy = false) {
    const bCtx = beginBuilding(parent, x, z, 6.2, 6.2, 13.5, 800), p = bCtx.bGrp;
    addAO(parent, x, z, 7.6, 7.6);
    addWallOpen(p, x, z + 2.0, 4.4, 10.5, 0.36, GROUND_Y, true, 1.5, 0, 2.25, mat.conc, mat.metal, false);
    addHingedDoor(p, x, GROUND_Y, z + 2.0, 1.45, 2.22, true, true, -1);
    addBox(p, 4.4, 10.5, 0.36, x, GROUND_Y, z - 2.0, mat.conc);
    addBox(p, 0.36, 10.5, 4.4, x - 2.0, GROUND_Y, z, mat.conc);
    addBox(p, 0.36, 10.5, 4.4, x + 2.0, GROUND_Y, z, mat.conc);
    const dy = GROUND_Y + 10.5;
    addBox(p, 3.2, 0.28, 5.8, x + 1.3, dy, z, mat.concDark, true, false);
    addBox(p, 2.6, 0.28, 3.5, x - 1.6, dy, z + 1.15, mat.concDark, true, false);
    addFlatSurface(x - 2.8, x + 2.8, z - 2.8, z + 2.8, dy + 0.28);
    addLadder(p, x - 1.2, GROUND_Y, dy + 0.32, z - 1.25, true, 1);
    for (const sgn of [-1, 1]) { addBox(p, 5.8, 0.95, 0.18, x, dy + 0.28, z + sgn * 2.8, mat.steel, true, true); addBox(p, 0.18, 0.95, 5.8, x + sgn * 2.8, dy + 0.28, z, mat.steel, true, true); }
    addBox(p, 5.6, 1.35, 5.6, x, dy + 1.23, z, mat.glass, false, false, true);
    addBox(p, 6.2, 0.32, 6.2, x, dy + 2.58, z, mat.steel, true, false);
    addBox(p, 0.14, 4.2, 0.14, x, dy + 2.9, z, mat.metal, false, false);
    addBeacon(p, x, dy + 7.2, z, mat.beaconRed, 0.42);
    endBuilding(bCtx, canDestroy);
  }

  function addGasStation(parent, cx, cz, signIdx = 2, canDestroy = true) {
    const bCtx = beginBuilding(parent, cx, cz, 13.8, 9.6, 4.8, 540), p = bCtx.bGrp;
    addAO(parent, cx, cz, 15.0, 11.0);
    addBox(p, 13.8, 0.16, 9.6, cx, GROUND_Y - 0.04, cz, mat.concDark, true, false);

    for (const px of [-4.6, 4.6]) for (const pz of [1.6, 3.8]) addBox(p, 0.36, 4.2, 0.36, cx + px, GROUND_Y, cz + pz, mat.steel);
    addBox(p, 12.8, 0.44, 4.4, cx, GROUND_Y + 4.2, cz + 2.7, mat.sandA, true, false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), mat.signs[signIdx % mat.signs.length]);
    sign.position.set(cx, GROUND_Y + 4.42, cz + 4.92); p.add(sign);
    for (const px of [-2.2, 2.2]) {
      addBox(p, 0.85, 1.45, 0.65, cx + px, GROUND_Y + 0.12, cz + 2.7, mat.rust, true, true);
      addBox(p, 1.4, 0.12, 1.2, cx + px, GROUND_Y + 0.08, cz + 2.7, mat.conc, false, false);
    }

    const kx = cx, kz = cz - 2.4, kw = 7.4, kd = 4.2, kh = 3.25;
    addWallOpen(p, kx, kz + kd * 0.5 - 0.16, kw, kh, 0.30, GROUND_Y, true, 1.4, 0, 2.2, mat.conc, mat.metal, false);
    addHingedDoor(p, kx, GROUND_Y + 0.08, kz + kd * 0.5 - 0.16, 1.35, 2.15, true, false, -1);
    addWallOpen(p, kx, kz - kd * 0.5 + 0.16, kw, kh, 0.30, GROUND_Y, true, 1.6, 1.1, 2.1, mat.conc, mat.metal, true);
    addBox(p, 0.30, kh, kd - 0.4, kx - kw * 0.5 + 0.15, GROUND_Y, kz, mat.conc);
    addBox(p, 0.30, kh, kd - 0.4, kx + kw * 0.5 - 0.15, GROUND_Y, kz, mat.conc);
    addBox(p, kw + 0.2, 0.24, kd + 0.2, kx, GROUND_Y + kh, kz, mat.concDark, true, true);
    addFlatSurface(kx - kw * 0.5, kx + kw * 0.5, kz - kd * 0.5, kz + kd * 0.5, GROUND_Y + kh + 0.24);
    addFlatSurface(kx - kw * 0.5 + 0.1, kx + kw * 0.5 - 0.1, kz - kd * 0.5 + 0.1, kz + kd * 0.5 - 0.1, GROUND_Y + 0.16);

    addBox(p, 1.3, 0.95, 1.1, kx - kw * 0.25, GROUND_Y + 0.12, kz - 0.4, mat.crate, false, true);
    supplySpots.push([kx - kw * 0.25, kz - 0.4]);
    endBuilding(bCtx, canDestroy);
  }

  function buildDatePalmGeos() {
    const trunk = new THREE.CylinderGeometry(0.14, 0.28, 10.5, 5); trunk.translate(0, 5.25, 0);
    const parts = [];
    for (let i = 0; i < 8; i++) { const g = new THREE.PlaneGeometry(4.4, 1.85); g.translate(2.1, 0, 0); g.rotateZ(-0.34 - (i % 3) * 0.12); g.rotateY((i / 8) * Math.PI * 2); g.translate(0, 10.2, 0); parts.push(g); }
    let vT = 0, iT = 0; for (const g of parts) { vT += g.attributes.position.count; iT += g.index.count; }
    const pos = new Float32Array(vT * 3), uv = new Float32Array(vT * 2), idx = new Uint16Array(iT);
    let vO = 0, iO = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, vO * 3); uv.set(g.attributes.uv.array, vO * 2); const ia = g.index.array; for (let k = 0; k < ia.length; k++) idx[iO + k] = ia[k] + vO; vO += g.attributes.position.count; iO += ia.length; g.dispose(); }
    const fronds = new THREE.BufferGeometry(); fronds.setAttribute('position', new THREE.BufferAttribute(pos, 3)); fronds.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    fronds.setIndex(new THREE.BufferAttribute(idx, 1)); fronds.computeVertexNormals();
    return { trunk, fronds };
  }
  const palmGeos = buildDatePalmGeos();

  function addDistrict(group, lod, x, z, cullDist = 280) {
    optimizeBlock(group);
    if (curDistrictWindows.length > 0) {
      const winIM = new THREE.InstancedMesh(winBoxGeo, mat.glass, curDistrictWindows.length);
      for (let i = 0; i < curDistrictWindows.length; i++) {
        const w = curDistrictWindows[i];
        _winPos.set(w.x, w.y, w.z);
        _winScl.set(w.sx, w.sy, w.sz);
        _winMat4.compose(_winPos, _winQuat, _winScl);
        winIM.setMatrixAt(i, _winMat4);
        w.im = winIM; w.idx = i;
      }
      winIM.instanceMatrix.needsUpdate = true;
      winIM.computeBoundingSphere();
      group.add(winIM);
      curDistrictWindows.length = 0;
    }
    scene.add(group);
    if (lod) {
      if (lod.isGroup) optimizeBlock(lod);
      scene.add(lod);
    }
    districts.push({ group, lod, x, z, cullDist });
    lastLodAir = null;
  }

  function findNearestDoor(px, py, pz) {
    let best = null, bd = 3.2;
    const gx = Math.floor(px / DOOR_CELL), gz = Math.floor(pz / DOOR_CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = doorGrid.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (d.disabled || Math.abs(px - d.x) > 9 || Math.abs(pz - d.z) > 9) continue;
        const dist = Math.hypot(px - d.x, pz - d.z);
        if (dist < (d.kind === 'hangar' ? 7.5 : bd) && Math.abs(py + 1.0 - d.y) < 3.2) { bd = dist; best = d; }
      }
    }
    return best;
  }

  function toggleDoor(d) {
    if (!d || d.disabled) return false;
    d.open = !d.open;
    activeDoors.add(d);
    return true;
  }

  function stepDoor(d, dt, px, pz, inVeh, checkNear) {
    if (d.disabled) { activeDoors.delete(d); return; }
    if (checkNear) {
      const near = Math.abs(px - d.x) < 85 && Math.abs(pz - d.z) < 85;
      if (d.kind === 'hinge') d.pivot.visible = near;
      else if (d.kind === 'slide') d.grp.visible = near;
      else if (d.kind === 'hangar') { d.gL.visible = near; d.gR.visible = near; }
      if (d.autoOpen && inVeh && !d.open && Math.abs(px - d.x) < 16 && Math.abs(pz - d.z) < 16 && Math.hypot(px - d.x, pz - d.z) < 16) {
        d.open = true;
        activeDoors.add(d);
      }
    }
    const tgt = d.open ? 1 : 0;
    if (Math.abs(d.openAmt - tgt) < 0.002) { activeDoors.delete(d); return; }
    d.openAmt += (tgt - d.openAmt) * Math.min(1, dt * d.speed);
    if (d.kind === 'hinge') d.pivot.rotation.y = d.openAmt * d.maxAng;
    else if (d.kind === 'slide') { if (d.alongX) d.grp.position.x = d.baseX + d.openAmt * d.slideDist; else d.grp.position.z = d.baseZ + d.openAmt * d.slideDist; }
    else if (d.kind === 'hangar') { d.gL.position.x = d.baseLX - d.openAmt * d.slideDist; d.gR.position.x = d.baseRX + d.openAmt * d.slideDist; }
    if (d.openAmt > 0.55) { d.col.minY = -1000; d.col.maxY = -999; } else { d.col.minY = d.col.origMinY; d.col.maxY = d.col.origMaxY; }
    activeDoors.add(d);
  }

  function updateDoors(dt, px = 0, pz = 0, inVeh = false) {
    doorStamp++;
    const gx = Math.floor(px / DOOR_CELL), gz = Math.floor(pz / DOOR_CELL);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const arr = doorGrid.get((gx + dx) + ',' + (gz + dz));
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        d._ds2 = doorStamp;
        stepDoor(d, dt, px, pz, inVeh, true);
      }
    }
    if (activeDoors.size > 0) {
      for (const d of activeDoors) {
        if (d._ds2 === doorStamp) continue;
        stepDoor(d, dt, px, pz, inVeh, false);
      }
    }
  }

  function hitWindow(x0, y0, z0, x1, y1, z1) {
    const gx0 = Math.floor(Math.min(x0, x1) / CELL), gx1 = Math.floor(Math.max(x0, x1) / CELL);
    const gz0 = Math.floor(Math.min(z0, z1) / CELL), gz1 = Math.floor(Math.max(z0, z1) / CELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const arr = winGrid.get(gx + ',' + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const w = arr[i];
        if (w.broken) continue;
        if (Math.max(x0, x1) < w.minX || Math.min(x0, x1) > w.maxX || Math.max(z0, z1) < w.minZ || Math.min(z0, z1) > w.maxZ || Math.max(y0, y1) < w.minY || Math.min(y0, y1) > w.maxY) continue;
        w.broken = true;
        if (w.im) { w.im.setMatrixAt(w.idx, _zeroMat); w.im.instanceMatrix.needsUpdate = true; }
        return { x: w.x, y: w.y, z: w.z };
      }
    }
    return null;
  }

  function damageStructure(x, y, z, radius, dmg) {
    let any = false;
    destrStamp++;
    const gx0 = Math.floor((x - radius - 14) / DCELL), gx1 = Math.floor((x + radius + 14) / DCELL);
    const gz0 = Math.floor((z - radius - 14) / DCELL), gz1 = Math.floor((z + radius + 14) / DCELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const arr = destrGrid.get(gx + ',' + gz);
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        if (d._ds === destrStamp || d.stage >= 2) continue;
        d._ds = destrStamp;
        if (Math.abs(d.x - x) > radius + d.radius || Math.abs(d.z - z) > radius + d.radius) continue;
        const dist = Math.hypot(d.x - x, d.z - z);
        if (dist <= radius + d.radius) {
          const factor = dist <= radius + d.radius * 0.45
            ? Math.max(0.68, 1 - dist / (radius + d.radius + 1))
            : (1 - Math.min(0.85, dist / (radius + d.radius + 1)));
          d.hp -= dmg * factor;
          if (d.hp <= 0) {
            d.stage = 2;
            if (d.kind === 'building') {
              d.group.visible = false; d.crackMesh.visible = false; d.rubbleMesh.visible = true;
              for (const c of d.cols) { c.minY = -1000; c.maxY = -999; }
              for (const s of d.surfs) s.disabled = true;
              for (const l of d.lads) l.disabled = true;
              for (const w of d.wins) {
                w.broken = true;
                if (w.im) { w.im.setMatrixAt(w.idx, _zeroMat); w.im.instanceMatrix.needsUpdate = true; }
              }
              for (const dr of d.doors) dr.disabled = true;
              if (d.beacons) for (const b of d.beacons) { b.disabled = true; b.mesh.visible = false; }
              if (_onDestroyCb) _onDestroyCb(d.x, d.z, d.radius + 4.5);
            } else {
              d.mesh.visible = false; d.crackMesh.visible = false; d.rubbleMesh.visible = true;
              d.col.maxY = d.baseY + 0.26;
            }
            any = true;
          } else if (d.stage === 0 && d.hp <= d.maxHp * 0.65) { d.stage = 1; d.crackMesh.visible = true; any = true; }
        }
      }
    }
    return any;
  }

  function updateDistrictLOD(px, pz, inAir = false) {
    if (inAir === lastLodAir && Math.abs(px - lastLodX) < 8 && Math.abs(pz - lastLodZ) < 8) return;
    lastLodX = px; lastLodZ = pz; lastLodAir = inAir;
    const maxLodDist = inAir ? 2400 : 1000;
    const cullBoost = inAir ? 140 : 0;
    for (let i = 0; i < districts.length; i++) {
      const dt = districts[i];
      const d = Math.hypot(px - dt.x, pz - dt.z);
      const far = d > (dt.cullDist + cullBoost);
      dt.group.visible = !far;
      if (dt.lod) dt.lod.visible = far && d < maxLodDist;
    }
  }

  function getFloorHeight(x, z, curFootY) {
    let best = GROUND_Y;
    const arr = surfGrid.get(Math.floor(x / SCELL) + ',' + Math.floor(z / SCELL));
    if (!arr) return best;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.disabled || x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      let sy = s.y0;
      if (s.axis === 'z') sy = s.y0 + ((z - s.minZ) / Math.max(0.01, s.maxZ - s.minZ)) * (s.y1 - s.y0);
      else if (s.axis === 'x') sy = s.y0 + ((x - s.minX) / Math.max(0.01, s.maxX - s.minX)) * (s.y1 - s.y0);
      if (sy <= curFootY + 1.15 && sy > best) best = sy;
    }
    return best;
  }

  function getRoofHeight(x, z, curY) {
    let best = -999;
    const arr = surfGrid.get(Math.floor(x / SCELL) + ',' + Math.floor(z / SCELL));
    if (!arr) return best;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.disabled || s.axis !== 'flat' || x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      if (s.y0 <= curY + 1.6 && s.y0 > best) best = s.y0;
    }
    return best;
  }

  return {
    mat, anisoTextures, palmGeos, doors, windows, destructibles, walkSurfaces, ladders, districts, beacons,
    queryColliders, registerCol, addAO, addBox, addDestructibleBox, addHescoWall,
    addWallOpen, addHingedDoor, addSlidingDoor, addBeacon,
    addAlleyCanopy, addCourtyardWall, addAlleyHouse,
    addIraqiHouse, addIraqiCompound, addMidRiseTower, addMarketRow, addClinicBuilding,
    addTelecomTower, addWaterTower, addBombedShell, addCityGateArch, addPlazaFountain,
    addMosque, addWarehouse, addVehicleGarage, addHangar,
    addBarracks, addCommandBunker, addTwoStoryCommandBunker, addGuardTower, addControlTower, addGasStation,
    addDistrict, findNearestDoor, toggleDoor, updateDoors, hitWindow, damageStructure, setOnDestroy,
    updateDistrictLOD, getFloorHeight, getRoofHeight
  };
}
