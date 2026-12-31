import * as THREE from 'three';

function makeRng(seed = 1) {
  let s = seed | 0;
  if (s === 0) s = 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function parseHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Seamless periodic value noise (basePeriod MUST be power of 2)
function noise2T(u, v, period, seed) {
  const mask = period - 1;
  const x = u * period;
  const y = v * period;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const x0 = xi & mask;
  const y0 = yi & mask;
  const x1 = (xi + 1) & mask;
  const y1 = (yi + 1) & mask;
  const sx = smooth(x - xi);
  const sy = smooth(y - yi);

  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x1, y0, seed);
  const n01 = hash2(x0, y1, seed);
  const n11 = hash2(x1, y1, seed);

  return lerp(lerp(n00, n10, sx), lerp(n01, n11, sx), sy);
}

function fbmT(u, v, basePeriod, octaves, seed, lacunarity = 2, gain = 0.5) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += noise2T(u, v, p, seed + i * 31) * amp;
    norm += amp;
    amp *= gain;
    p *= lacunarity;
  }
  return sum / norm;
}

function mk(w, h, fn, repeat = 1, isColor = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  fn(ctx, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat > 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  }
  t.anisotropy = 4;
  return t;
}

function mkPixels(w, h, fn, repeat = 1, isColor = true) {
  return mk(w, h, (ctx) => {
    const img = ctx.createImageData(w, h);
    fn(img.data, w, h);
    ctx.putImageData(img, 0, 0);
  }, repeat, isColor);
}

function addFineGrain(ctx, w, h, count, minA, maxA, rMax, lightCol, darkCol, seed = 1) {
  const rnd = makeRng(seed);
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = minA + rnd() * (maxA - minA);
    ctx.fillStyle = rnd() > 0.5 ? lightCol : darkCol;
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 0.5 + rnd() * rMax;
    ctx.fillRect(x, y, r, r * (0.5 + rnd() * 0.9));
  }
  ctx.globalAlpha = 1;
}

// Draws organic cracks/scratches wrapped across edges
function drawWrappedCrack(ctx, w, h, x0, y0, angle, steps, stepLen, width, alpha, col, rnd) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  let x = x0, y = y0, a = angle;
  for (let i = 0; i < steps; i++) {
    a += (rnd() - 0.5) * 0.85;
    const nx = x + Math.cos(a) * stepLen;
    const ny = y + Math.sin(a) * stepLen;
    for (const ox of [-w, 0, w]) {
      for (const oy of [-h, 0, h]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(nx + ox, ny + oy);
        ctx.stroke();
      }
    }
    x = ((nx % w) + w) % w;
    y = ((ny % h) + h) % h;
  }
  ctx.restore();
}

export function createTexturePack() {
  // ---- TERRAIN (seamless muted soil / dry grass / gravel) ----
  const tDry = parseHex('#b7b49e');
  const tOlive = parseHex('#8d907a');
  const tSoil = parseHex('#6d6958');
  const terrainHeightData = new Float32Array(512 * 512);

  const terrain = mkPixels(512, 512, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const nMacro = fbmT(u, v, 4, 4, 11);
        const nMid = fbmT(u, v, 16, 3, 47);
        const nFine = noise2T(u, v, 64, 93) * 0.65 + noise2T(u, v, 128, 127) * 0.35;
        const ht = clamp01(nMacro * 0.5 + nMid * 0.32 + nFine * 0.18);
        terrainHeightData[y * w + x] = ht;

        // Blend soil -> muted olive -> dusty dry earth (kept light so vertex/material tinting works)
        let r, g, b;
        if (nMacro < 0.45) {
          const t = smooth(nMacro / 0.45);
          r = lerp(tSoil[0], tOlive[0], t);
          g = lerp(tSoil[1], tOlive[1], t);
          b = lerp(tSoil[2], tOlive[2], t);
        } else {
          const t = smooth((nMacro - 0.45) / 0.55);
          r = lerp(tOlive[0], tDry[0], t);
          g = lerp(tOlive[1], tDry[1], t);
          b = lerp(tOlive[2], tDry[2], t);
        }

        const mod = 0.78 + nMid * 0.24 + (nFine - 0.5) * 0.22;
        const idx = (y * w + x) * 4;
        d[idx] = clamp01((r * mod + 28) / 255) * 255;
        d[idx + 1] = clamp01((g * mod + 28) / 255) * 255;
        d[idx + 2] = clamp01((b * mod + 26) / 255) * 255;
        d[idx + 3] = 255;
      }
    }
  }, 14, true);

  const terrainBump = mkPixels(512, 512, (d, w, h) => {
    for (let i = 0; i < w * h; i++) {
      const val = Math.floor(clamp01(terrainHeightData[i] * 1.15 - 0.06) * 255);
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }, 14, false);

  const terrainRough = mkPixels(512, 512, (d, w, h) => {
    for (let i = 0; i < w * h; i++) {
      // Dirt/dry grass stays very matte (0.82 - 0.98), slight dampness in low dips
      const val = Math.floor(lerp(200, 252, terrainHeightData[i]));
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }, 14, false);

  // ---- CONCRETE (weathered poured panels, grime streaks, aggregate, cracks) ----
  const cHeight = new Float32Array(512 * 512);
  const concrete = mk(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const nL = fbmT(u, v, 4, 4, 203);
        const nF = fbmT(u, v, 32, 3, 241);
        const streak = fbmT(u, v * 0.25, 16, 3, 277);
        const edgeY = Math.min(y % 256, 256 - (y % 256));
        const edgeX = Math.min(x % 256, 256 - (x % 256));
        const seam = (edgeY < 3 || edgeX < 3) ? 0.52 : (edgeY < 7 || edgeX < 7 ? 0.86 : 1);

        // Water runoff grime stronger near top of each poured slab
        const localV = (y % 256) / 256;
        const stain = (1 - smooth(clamp01(localV / 0.55))) * clamp01((streak - 0.44) * 2.2) * 0.34;
        const base = (0.37 + nL * 0.14 + (nF - 0.5) * 0.12 - stain) * seam;

        cHeight[y * w + x] = clamp01((0.48 + nF * 0.34 + (nL - 0.5) * 0.2) * (seam < 0.7 ? 0.25 : 1));
        const idx = (y * w + x) * 4;
        d[idx] = clamp01(base * 1.03) * 255;
        d[idx + 1] = clamp01(base * 1.02) * 255;
        d[idx + 2] = clamp01(base * 0.94) * 255;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle form-tie recesses
    ctx.fillStyle = 'rgba(22,22,19,0.58)';
    for (const py of [56, 200, 312, 456]) {
      for (const px of [56, 200, 312, 456]) {
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(35,34,29,0.22)';
        ctx.fillRect(px - 2, py + 2, 4, 24);
        ctx.fillStyle = 'rgba(22,22,19,0.58)';
      }
    }

    const rnd = makeRng(281);
    for (let i = 0; i < 6; i++) {
      drawWrappedCrack(ctx, w, h, rnd() * w, rnd() * h, rnd() * Math.PI * 2, 12 + Math.floor(rnd() * 14), 7, 0.9 + rnd() * 0.7, 0.42, '#242420', rnd);
    }
    addFineGrain(ctx, w, h, 2600, 0.04, 0.14, 1.8, '#9e9c90', '#383832', 293);
  }, 2, true);

  const concreteBump = mkPixels(512, 512, (d, w, h) => {
    for (let i = 0; i < w * h; i++) {
      const val = Math.floor(cHeight[i] * 255);
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }, 2, false);

  const concreteRough = mkPixels(512, 512, (d, w, h) => {
    for (let i = 0; i < w * h; i++) {
      const val = Math.floor(lerp(185, 248, cHeight[i]));
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }, 2, false);

  // ---- PLASTER (aged stucco with exposed worn brick pockets) ----
  const plaster = mk(256, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const n = fbmT(u, v, 4, 4, 307);
        const nf = fbmT(u, v, 32, 2, 313);
        const damp = Math.pow(v, 2.1) * (0.28 + n * 0.25);
        const exposed = smooth(clamp01((n - 0.67) * 9.5));

        // Brick underlay in damaged spots
        const row = Math.floor(y / 11);
        const bx = (x + (row % 2) * 14) % 28;
        const by = y % 11;
        const mortar = (bx < 2 || by < 2);
        const br = mortar ? 115 : (104 + hash2(row, Math.floor((x + (row % 2) * 14) / 28), 331) * 32);
        const bg = mortar ? 110 : br * 0.62;
        const bb = mortar ? 99 : br * 0.48;

        const pr = (146 + (n - 0.5) * 34 + (nf - 0.5) * 20) * (1 - damp);
        const pg = (139 + (n - 0.5) * 32 + (nf - 0.5) * 18) * (1 - damp);
        const pb = (122 + (n - 0.5) * 28 + (nf - 0.5) * 16) * (1 - damp);

        const idx = (y * w + x) * 4;
        d[idx] = clamp01(lerp(pr, br, exposed) / 255) * 255;
        d[idx + 1] = clamp01(lerp(pg, bg, exposed) / 255) * 255;
        d[idx + 2] = clamp01(lerp(pb, bb, exposed) / 255) * 255;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const rnd = makeRng(337);
    for (let i = 0; i < 4; i++) {
      drawWrappedCrack(ctx, w, h, rnd() * w, rnd() * h, rnd() * 6.28, 10, 6, 0.8, 0.32, '#3d372c', rnd);
    }
    addFineGrain(ctx, w, h, 900, 0.04, 0.14, 1.5, '#bab29f', '#574f3f', 347);
  }, 1, true);

  // ---- STEEL (realistic diamond tread plate with oil grime & subtle rust) ----
  const sHeight = new Float32Array(512 * 512);
  const steel = mk(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const cell = 32;
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const n = fbmT(u, v, 8, 4, 401);
        const brushed = noise2T(u, v, 128, 409) * 0.4 + fbmT(u * 0.5, v * 2, 16, 2, 419) * 0.6;
        const rust = smooth(clamp01((fbmT(u, v, 8, 3, 431) - 0.64) * 5.2));

        // Alternating 45° / -45° diamond tread lugs
        const gx = Math.floor(x / cell);
        const gy = Math.floor(y / cell);
        const lx = ((x % cell) / cell) - 0.5;
        const ly = ((y % cell) / cell) - 0.5;
        const flip = (gx + gy) & 1;
        const rx = (lx + (flip ? -ly : ly)) * 0.7071;
        const ry = ((flip ? lx : -lx) + ly) * 0.7071;
        const dist = Math.hypot(rx * 1.15, ry * 3.15);
        const lug = clamp01(1 - (dist - 0.22) * 11);
        // Subtle bevel shading across each raised diamond lug
        const lugShade = lug > 0 ? clamp01(0.18 - rx * 0.7 - ry * 0.65) : 0;

        const base = 0.29 + n * 0.14 + (brushed - 0.5) * 0.08 + lug * 0.09 + (lugShade - 0.05) * lug;
        const r = lerp(base * 0.96, 0.42, rust * 0.72);
        const g = lerp(base * 1.01, 0.25, rust * 0.72);
        const b = lerp(base * 1.05, 0.16, rust * 0.72);

        sHeight[y * w + x] = clamp01(0.32 + lug * 0.58 + n * 0.1);
        const idx = (y * w + x) * 4;
        d[idx] = clamp01(r) * 255;
        d[idx + 1] = clamp01(g) * 255;
        d[idx + 2] = clamp01(b) * 255;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    addFineGrain(ctx, w, h, 800, 0.04, 0.14, 1.5, '#b6bec2', '#1d2123', 439);
  }, 2, true);

  const steelRough = mkPixels(512, 512, (d, w, h) => {
    for (let i = 0; i < w * h; i++) {
      // Raised tread tops slightly shinier from wear, recesses duller
      const val = Math.floor(lerp(185, 88, sHeight[i]));
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }, 2, false);

  // ---- WOOD (weathered timber planks with organic grain & nails) ----
  const wHeight = new Float32Array(512 * 512);
  const wood = mk(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const planks = 6;
    const ph = h / planks;
    for (let y = 0; y < h; y++) {
      const pIdx = Math.floor(y / ph);
      const localY = y - pIdx * ph;
      const plankSeam = (localY < 2.2 || localY > ph - 1.8) ? 0.35 : 1;
      const pTone = 0.84 + hash2(pIdx, 3, 503) * 0.32;
      const pShift = hash2(pIdx, 9, 509);
      for (let x = 0; x < w; x++) {
        const u = (x / w + pShift) % 1;
        const v = (localY / ph);
        const warp = fbmT(u, v * 0.5, 4, 3, 521 + pIdx * 17) * 2.4;
        const rings = Math.sin((v * 14 + warp * 5.2) * Math.PI) * 0.5 + 0.5;
        const grain = fbmT(u, v, 8, 2, 541 + pIdx) * 0.5 + noise2T(u * 0.5, v * 2, 64, 547) * 0.5;
        const tone = (0.76 + rings * 0.19 + grain * 0.22) * pTone * plankSeam;

        wHeight[y * w + x] = clamp01((0.35 + rings * 0.32 + grain * 0.25) * (plankSeam < 0.6 ? 0.2 : 1));
        const idx = (y * w + x) * 4;
        d[idx] = clamp01((96 * tone) / 255) * 255;
        d[idx + 1] = clamp01((77 * tone) / 255) * 255;
        d[idx + 2] = clamp01((55 * tone) / 255) * 255;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle rusted nail heads near plank ends
    for (let p = 0; p < planks; p++) {
      const cy = (p + 0.5) * ph;
      for (const nx of [18, w - 18]) {
        for (const oy of [-ph * 0.22, ph * 0.22]) {
          ctx.fillStyle = '#261f18';
          ctx.beginPath(); ctx.arc(nx, cy + oy, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(130,84,54,0.35)';
          ctx.beginPath(); ctx.arc(nx, cy + oy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }, 1, true);

  const woodRough = mkPixels(512, 512, (d, w, h) => {
    for (let i = 0; i < w * h; i++) {
      const val = Math.floor(lerp(205, 245, 1 - wHeight[i] * 0.6));
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }, 1, false);

  // ---- SANDBAG (woven burlap fiber + stuffed soft creases) ----
  const sandbag = mkPixels(256, 256, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const row = Math.floor(y / 64);
      const ly = (y % 64) / 64;
      const off = (row & 1) ? 64 : 0;
      for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h;
        const lx = ((x + off) % 128) / 128;
        const bx = Math.sin(lx * Math.PI);
        const by = Math.sin(ly * Math.PI);
        const pillow = Math.pow(clamp01(bx * by), 0.34);

        const weave = ((Math.sin(x * 1.9) * Math.sin(y * 1.9)) * 0.5 + 0.5) * 0.14;
        const grime = fbmT(u, v, 8, 3, 601);
        const crease = Math.pow(1 - pillow, 2.2) * 0.56;
        const shade = (0.76 + pillow * 0.28 + weave - crease) * (0.86 + grime * 0.28);

        const idx = (y * w + x) * 4;
        d[idx] = clamp01((142 * shade) / 255) * 255;
        d[idx + 1] = clamp01((128 * shade) / 255) * 255;
        d[idx + 2] = clamp01((99 * shade) / 255) * 255;
        d[idx + 3] = 255;
      }
    }
  }, 1, true);

  // ---- BARK (deep fissured vertical bark + faint lichen) ----
  const bark = mkPixels(256, 512, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const ridge = fbmT(u * 2 % 1, v * 0.25, 16, 4, 701);
        const fine = fbmT(u, v, 32, 2, 719);
        const groove = smooth(clamp01((ridge - 0.28) * 2.4));
        const lichen = smooth(clamp01((fbmT(u, v, 8, 3, 733) - 0.72) * 8));

        const r = lerp(lerp(28, 78, groove) * (0.85 + fine * 0.3), 108, lichen * 0.45);
        const g = lerp(lerp(23, 64, groove) * (0.85 + fine * 0.3), 116, lichen * 0.45);
        const b = lerp(lerp(17, 49, groove) * (0.85 + fine * 0.3), 90, lichen * 0.45);

        const idx = (y * w + x) * 4;
        d[idx] = clamp01(r / 255) * 255;
        d[idx + 1] = clamp01(g / 255) * 255;
        d[idx + 2] = clamp01(b / 255) * 255;
        d[idx + 3] = 255;
      }
    }
  }, 1, true);

  // ---- PINE CARD (crisp organic evergreen bough) ----
  const pineCard = mk(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const rnd = makeRng(811);
    const cx = w * 0.5;

    ctx.strokeStyle = '#33271c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, h - 6);
    ctx.quadraticCurveTo(cx + 3, h * 0.5, cx, 14);
    ctx.stroke();

    for (let row = 0; row < 20; row++) {
      const tRow = row / 19;
      const y = h - 18 - tRow * (h - 38);
      const span = Math.pow(1 - tRow, 0.85) * 102 + 12;
      for (const sgn of [-1, 1]) {
        const bx1 = cx + sgn * span * (0.78 + rnd() * 0.25);
        const by1 = y - 10 + rnd() * 24;
        ctx.strokeStyle = row > 12 ? '#2c3d22' : '#1e2c18';
        ctx.lineWidth = lerp(5, 2.2, tRow);
        ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(bx1, by1); ctx.stroke();

        const needles = Math.floor(lerp(28, 12, tRow));
        for (let k = 0; k < needles; k++) {
          const tk = 0.08 + rnd() * 0.92;
          const sx = lerp(cx, bx1, tk);
          const sy = lerp(y, by1, tk);
          const len = (11 + rnd() * 17) * lerp(1.1, 0.65, tRow);
          const ang = (sgn > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 1.45 - sgn * 0.3;
          const shade = rnd();
          ctx.strokeStyle = shade > 0.68 ? '#3e522f' : (shade > 0.3 ? '#293a20' : '#1b2815');
          ctx.lineWidth = 1.6 + rnd() * 1.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
          ctx.stroke();
        }
      }
    }
  }, 1, true);

  // ---- GRASS CARD (tapering dried olive tufts) ----
  const grassCard = mk(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const rnd = makeRng(829);
    const cols = ['#2e3b20', '#3d4b29', '#4f5732', '#615d39', '#25311a'];
    for (let i = 0; i < 40; i++) {
      const bx = 18 + rnd() * 92;
      const tipX = bx + (bx - 64) * 0.55 + (rnd() - 0.5) * 26;
      const tipY = 8 + rnd() * 64;
      const bw = 2 + rnd() * 3;
      const midX = (bx + tipX) * 0.5 + (rnd() - 0.5) * 10;
      const midY = (h + tipY) * 0.5;
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      ctx.beginPath();
      ctx.moveTo(bx - bw, h);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.quadraticCurveTo(midX + bw * 0.45, midY, bx + bw, h);
      ctx.closePath();
      ctx.fill();
    }
  }, 1, true);

  // ---- SOFT CONTACT SHADOW DISC ----
  const aoDisc = mk(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, 'rgba(0,0,0,0.58)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.34)');
    g.addColorStop(0.75, 'rgba(0,0,0,0.12)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1, true);

  // ---- WARPED ORGANIC CAMO ----
  function makeCamo(baseHex, c1Hex, c2Hex, c3Hex, seed) {
    const base = parseHex(baseHex);
    const c1 = parseHex(c1Hex);
    const c2 = parseHex(c2Hex);
    const c3 = parseHex(c3Hex);
    return mkPixels(256, 256, (d, w, h) => {
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const wx = (fbmT(u, v, 4, 2, seed + 5) - 0.5) * 0.28;
          const wy = (fbmT(u, v, 4, 2, seed + 13) - 0.5) * 0.28;
          const n1 = fbmT((u + wx + 1) % 1, (v + wy + 1) % 1, 4, 3, seed);
          const n2 = fbmT((u - wy + 1) % 1, (v + wx + 1) % 1, 8, 2, seed + 29);
          const weave = ((x ^ y) & 1) ? 0.97 : 1.03;
          const grit = 0.9 + noise2T(u, v, 64, seed + 41) * 0.18;

          let c = base;
          if (n1 < 0.39) c = c1;
          else if (n1 > 0.61) c = c2;
          if (n2 > 0.68) c = c3;

          const idx = (y * w + x) * 4;
          d[idx] = clamp01((c[0] * weave * grit) / 255) * 255;
          d[idx + 1] = clamp01((c[1] * weave * grit) / 255) * 255;
          d[idx + 2] = clamp01((c[2] * weave * grit) / 255) * 255;
          d[idx + 3] = 255;
        }
      }
    }, 1, true);
  }

  const camoWest = makeCamo('#4a543a', '#2e3523', '#685c42', '#20221b', 101);
  const camoEast = makeCamo('#3c4037', '#262922', '#4f4238', '#2a2e27', 211);

  // ---- ROLLED STEEL ARMOR (scratches, grime, rivets, mud splatter, stenciling) ----
  const aHeight = new Float32Array(512 * 512);
  function makeArmor(baseHex, patchHex, numTxt, seed) {
    const base = parseHex(baseHex);
    const patch = parseHex(patchHex);
    return mk(512, 512, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const n = fbmT(u, v, 4, 4, seed);
          const nf = fbmT(u, v, 32, 2, seed + 17);
          const patchM = smooth(clamp01((fbmT(u, v, 4, 3, seed + 53) - 0.56) * 7.5));
          const mud = Math.pow(clamp01((v - 0.58) / 0.42), 1.65) * clamp01(0.45 + fbmT(u, v, 16, 3, seed + 71) * 0.9);
          const rust = smooth(clamp01((fbmT(u, v, 16, 2, seed + 89) - 0.78) * 10));

          let r = lerp(base[0], patch[0], patchM * 0.72);
          let g = lerp(base[1], patch[1], patchM * 0.72);
          let b = lerp(base[2], patch[2], patchM * 0.72);

          const mod = 0.84 + n * 0.24 + (nf - 0.5) * 0.14;
          r = lerp(r * mod, 94, rust * 0.55);
          g = lerp(g * mod, 58, rust * 0.55);
          b = lerp(b * mod, 36, rust * 0.55);

          // Mud & road dust coating toward bottom
          r = lerp(r, 82, mud * 0.62);
          g = lerp(g, 70, mud * 0.62);
          b = lerp(b, 50, mud * 0.62);

          const idx = (y * w + x) * 4;
          d[idx] = clamp01(r / 255) * 255;
          d[idx + 1] = clamp01(g / 255) * 255;
          d[idx + 2] = clamp01(b / 255) * 255;
          d[idx + 3] = 255;

          if (seed === 301) aHeight[y * w + x] = clamp01(0.46 + nf * 0.26 + n * 0.12);
        }
      }
      ctx.putImageData(img, 0, 0);

      // Weld seams + subtle ambient occlusion along panel edges
      ctx.strokeStyle = 'rgba(14,16,13,0.52)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.beginPath();
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(180,186,170,0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(6, 6, w - 12, h - 12);

      // Rivets with soft shadow + worn rim
      for (let i = 20; i < w - 12; i += 32) {
        for (const ry of [18, h / 2 - 14, h / 2 + 14, h - 18]) {
          ctx.fillStyle = 'rgba(12,14,11,0.65)';
          ctx.beginPath(); ctx.arc(i + 1, ry + 1.5, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(105,112,96,0.5)';
          ctx.beginPath(); ctx.arc(i, ry, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Metallic edge scratches & chipped paint
      const rnd = makeRng(seed + 19);
      for (let i = 0; i < 42; i++) {
        const sx = rnd() * w;
        const sy = rnd() * h;
        const len = 8 + rnd() * 34;
        const ang = (rnd() - 0.5) * 0.7 + (rnd() > 0.7 ? 1.57 : 0);
        ctx.strokeStyle = rnd() > 0.35 ? 'rgba(176,184,172,0.28)' : 'rgba(22,24,20,0.34)';
        ctx.lineWidth = 0.8 + rnd() * 1.1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        ctx.stroke();
      }

      if (numTxt) {
        ctx.save();
        ctx.fillStyle = 'rgba(228,229,212,0.7)';
        ctx.font = 'bold 58px monospace';
        ctx.fillText(numTxt, 32, 86);
        // Paint wear over stencil
        addFineGrain(ctx, 130, 96, 220, 0.25, 0.55, 2.2, baseHex, baseHex, seed + 99);
        ctx.restore();
      }
      addFineGrain(ctx, w, h, 1400, 0.03, 0.11, 1.8, '#b6bca8', '#1b1d18', seed + 9);
    }, 1, true);
  }

  const armorOlive = makeArmor('#4c573d', '#333b28', '', 301);
  const armorDark = makeArmor('#343a2e', '#22261e', '', 317);
  const armorCamo = makeArmor('#4a533d', '#62543a', '04', 331);

  const armorBump = mk(512, 512, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < w * h; i++) {
      const val = Math.floor(aHeight[i] * 255);
      const idx = i * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = '#242424';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.beginPath();
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.fillStyle = '#e0e0e0';
    for (let i = 20; i < w - 12; i += 32) {
      for (const ry of [18, h / 2 - 14, h / 2 + 14, h - 18]) {
        ctx.beginPath(); ctx.arc(i, ry, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, 1, false);

  const armorRough = mkPixels(512, 512, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const n = fbmT(u, v, 8, 3, 353);
        const mud = Math.pow(clamp01((v - 0.58) / 0.42), 1.65);
        // Painted armor satin-matte (~0.58-0.78), mud very matte (~0.95)
        const val = Math.floor(clamp01(lerp(0.55 + n * 0.24, 0.96, mud)) * 255);
        const idx = (y * w + x) * 4;
        d[idx] = d[idx + 1] = d[idx + 2] = val;
        d[idx + 3] = 255;
      }
    }
  }, 1, false);

  // ---- TIRE (heavy off-road chevron tread + packed dust in grooves) ----
  const tire = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4e4334'; // dusty mud in deep grooves
    ctx.fillRect(0, 0, w, h);
    for (let y = -16; y < h + 16; y += 28) {
      ctx.fillStyle = '#20211e';
      ctx.beginPath();
      ctx.moveTo(4, y + 6); ctx.lineTo(w * 0.47, y - 5); ctx.lineTo(w * 0.47, y + 11); ctx.lineTo(4, y + 22);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w - 4, y + 20); ctx.lineTo(w * 0.53, y + 9); ctx.lineTo(w * 0.53, y + 25); ctx.lineTo(w - 4, y + 36);
      ctx.closePath(); ctx.fill();
      // Slight worn highlight on tread blocks
      ctx.strokeStyle = 'rgba(92,86,74,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(8, y + 8); ctx.lineTo(w * 0.46, y - 2); ctx.stroke();
    }
    addFineGrain(ctx, w, h, 900, 0.05, 0.16, 2.2, '#78664d', '#141513', 359);
  }, 1, true);

  // ---- TRACK (steel tank links + rubber pads + dust) ----
  const track = mk(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1b1a17';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 24) {
      ctx.fillStyle = '#3f3d36';
      ctx.fillRect(x + 2, 4, 18, h - 8);
      ctx.fillStyle = '#222220';
      ctx.fillRect(x + 4, 12, 14, 38);
      ctx.fillRect(x + 4, 78, 14, 38);
      ctx.fillStyle = '#6c5c46';
      ctx.fillRect(x + 1, 56, 20, 16);
      ctx.fillStyle = '#121210';
      ctx.fillRect(x + 20, 0, 4, h);
    }
    addFineGrain(ctx, w, h, 650, 0.05, 0.18, 2, '#7e6c53', '#151412', 367);
  }, 1, true);

  // ---- GRILLE (armored engine louver vents) ----
  const grille = mk(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#101210';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      const g = ctx.createLinearGradient(0, y, 0, y + 10);
      g.addColorStop(0, '#444b3e');
      g.addColorStop(0.35, '#2d3229');
      g.addColorStop(1, '#0e100d');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, 9);
    }
    ctx.fillStyle = '#252922';
    for (let x = 22; x < w; x += 42) ctx.fillRect(x, 0, 4, h);
    addFineGrain(ctx, w, h, 260, 0.04, 0.14, 1.5, '#686e60', '#0a0b09', 373);
  }, 1, true);

  // ---- DASHBOARD (military olive gauges & switches) ----
  const dash = mk(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#1f241d';
    ctx.fillRect(0, 0, w, h);
    addFineGrain(ctx, w, h, 300, 0.04, 0.1, 1.5, '#464d42', '#10120f', 383);
    for (const gx of [46, 108, 170]) {
      ctx.fillStyle = '#0c0f0c';
      ctx.beginPath(); ctx.arc(gx, 48, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6f7968'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#c9d1bd'; ctx.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) {
        const a = -Math.PI * 0.5 + i * 0.6;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(a) * 14, 48 + Math.sin(a) * 14);
        ctx.lineTo(gx + Math.cos(a) * 18, 48 + Math.sin(a) * 18);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e0a957'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, 48); ctx.lineTo(gx + 10, 35); ctx.stroke();
    }
    ctx.fillStyle = '#4e8a4a'; ctx.fillRect(210, 26, 18, 12);
    ctx.fillStyle = '#a83c30'; ctx.fillRect(210, 46, 18, 12);
    ctx.fillStyle = '#8b8f82'; ctx.fillRect(216, 66, 6, 14);
  }, 1, true);

  // ---- GUN METAL (parkerized brushed steel) ----
  const gunMetal = mkPixels(256, 256, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const brush = fbmT(u, v * 0.25, 16, 3, 401);
        const pit = noise2T(u, v, 64, 409);
        const base = 0.14 + brush * 0.08 + (pit - 0.5) * 0.06;
        const idx = (y * w + x) * 4;
        d[idx] = clamp01(base * 0.98) * 255;
        d[idx + 1] = clamp01(base * 1.03) * 255;
        d[idx + 2] = clamp01(base * 1.05) * 255;
        d[idx + 3] = 255;
      }
    }
  }, 1, true);

  // ---- POLYMER (stippled matte tactical grip) ----
  const polymer = mkPixels(256, 256, (d, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const stipple = noise2T(u, v, 128, 421);
        const rib = ((y % 16) < 3) ? 0.025 : 0;
        const base = 0.1 + stipple * 0.06 + rib;
        const idx = (y * w + x) * 4;
        d[idx] = clamp01(base * 1.02) * 255;
        d[idx + 1] = clamp01(base * 1.04) * 255;
        d[idx + 2] = clamp01(base * 0.97) * 255;
        d[idx + 3] = 255;
      }
    }
  }, 1, true);

  // ---- WINDOW PANE (NO cartoon diagonal glare — recessed dusty dark glass) ----
  const windowPane = mk(128, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#1f282c');
    g.addColorStop(0.55, '#161c1f');
    g.addColorStop(1.0, '#0e1315');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle interior soot/dust along frame edges
    const vg = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, 74);
    vg.addColorStop(0, 'rgba(65,78,84,0.0)');
    vg.addColorStop(1, 'rgba(65,64,54,0.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical grime streaks
    const rnd = makeRng(443);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(130,132,118,0.05)';
      ctx.fillRect(rnd() * w, 0, 2 + rnd() * 5, h * (0.3 + rnd() * 0.7));
    }

    // Beveled dark frame & mullions
    ctx.strokeStyle = '#1b1f1c';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(92,98,90,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, w - 20, h - 20);
  }, 1, true);

  // ---- SKY ENVIRONMENT MAP (512x256 overcast sky + cloud bands + earth bounce) ----
  const skyEnv = mk(512, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        let r, g, b;
        if (v < 0.5) {
          const t = v / 0.5;
          const cl = fbmT(u, v * 2.0, 4, 4, 907);
          const cloud = smooth(clamp01((cl - 0.36) * 2.1)) * (1 - t * 0.35);
          r = lerp(lerp(94, 178, Math.pow(t, 1.35)), 208, cloud * 0.62);
          g = lerp(lerp(114, 184, Math.pow(t, 1.35)), 210, cloud * 0.62);
          b = lerp(lerp(132, 178, Math.pow(t, 1.35)), 204, cloud * 0.62);

          // Soft hazy sun glow
          const dx = Math.min(Math.abs(u - 0.25), 1 - Math.abs(u - 0.25)) * 2;
          const dy = (v - 0.34) * 1.4;
          const dist = Math.hypot(dx, dy);
          const sun = Math.pow(clamp01(1 - dist / 0.26), 3.0);
          r += sun * 72;
          g += sun * 64;
          b += sun * 46;
        } else {
          // Ground bounce light (olive/earth)
          const t = (v - 0.5) / 0.5;
          const gn = fbmT(u, (v - 0.5) * 2, 8, 2, 919);
          r = lerp(132, 34, Math.pow(t, 0.55)) * (0.9 + gn * 0.2);
          g = lerp(136, 39, Math.pow(t, 0.55)) * (0.9 + gn * 0.2);
          b = lerp(120, 29, Math.pow(t, 0.55)) * (0.9 + gn * 0.2);
        }
        const idx = (y * w + x) * 4;
        d[idx] = clamp01(r / 255) * 255;
        d[idx + 1] = clamp01(g / 255) * 255;
        d[idx + 2] = clamp01(b / 255) * 255;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, 1, true);
  skyEnv.mapping = THREE.EquirectangularReflectionMapping;

  return {
    terrain, terrainBump, concrete, concreteBump, plaster, steel, wood, sandbag,
    bark, pineCard, grassCard, aoDisc, camoWest, camoEast,
    armorOlive, armorDark, armorCamo, armorBump, tire, track, grille, dash,
    gunMetal, polymer, windowPane, skyEnv,
    // Bonus optional PBR roughness maps (ready whenever you want to hook them up)
    terrainRough, concreteRough, steelRough, armorRough, woodRough
  };
}
