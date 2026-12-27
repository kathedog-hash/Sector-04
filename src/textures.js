import * as THREE from 'three';

function mk(w, h, fn, repeat = 1, isColor = true) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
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

function noiseDots(ctx, w, h, count, minA, maxA, rMax, lightCol, darkCol, seed = 1) {
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = minA + rnd() * (maxA - minA);
    ctx.fillStyle = rnd() > 0.5 ? lightCol : darkCol;
    const x = rnd() * w, y = rnd() * h, r = 0.8 + rnd() * rMax;
    ctx.fillRect(x, y, r, r * (0.6 + rnd() * 0.8));
  }
  ctx.globalAlpha = 1;
}

export function createTexturePack() {
  // Neutral grayscale detail overlay multiplied by terrain vertex colors
  const terrain = mk(256, 256, (c, w, h) => {
    c.fillStyle = '#cfcfca'; c.fillRect(0, 0, w, h);
    noiseDots(c, w, h, 2600, 0.08, 0.28, 3.2, '#e8e8de', '#8a8c7e', 11);
    for (let i = 0; i < 420; i++) {
      c.globalAlpha = 0.14;
      c.fillStyle = i % 2 ? '#b8baac' : '#7c806f';
      const x = (i * 47) % w, y = (i * 73) % h;
      c.fillRect(x, y, 1.5, 4 + (i % 5));
    }
    c.globalAlpha = 1;
  }, 14, true);

  const terrainBump = mk(256, 256, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    noiseDots(c, w, h, 3000, 0.1, 0.35, 3, '#c8c8c8', '#383838', 29);
  }, 14, false);

  const concrete = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#75766e'; c.fillRect(0, 0, w, h);
    noiseDots(c, w, h, 900, 0.06, 0.22, 3.5, '#96968c', '#4b4c45', 43);
    c.strokeStyle = 'rgba(35,36,31,0.38)'; c.lineWidth = 2;
    c.strokeRect(1, 1, w - 2, h / 2 - 1); c.strokeRect(1, h / 2, w - 2, h / 2 - 1);
    // Rain grime drip streaks
    for (let x = 8; x < w; x += 19) {
      const g = c.createLinearGradient(0, 0, 0, 52);
      g.addColorStop(0, 'rgba(32,33,28,0.28)'); g.addColorStop(1, 'rgba(32,33,28,0)');
      c.fillStyle = g; c.fillRect(x, 0, 6, 52);
    }
  }, 2, true);

  const concreteBump = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    noiseDots(c, w, h, 1000, 0.1, 0.3, 2.5, '#c0c0c0', '#404040', 51);
  }, 2, false);

  const plaster = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#928c7b'; c.fillRect(0, 0, w, h);
    noiseDots(c, w, h, 700, 0.06, 0.2, 4, '#aba492', '#645c4c', 67);
    c.fillStyle = 'rgba(92,58,42,0.32)'; // exposed worn brick patch
    for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) c.fillRect(14 + col * 13 + (r % 2) * 5, 76 + r * 8, 11, 6);
    const g = c.createLinearGradient(0, h - 34, 0, h);
    g.addColorStop(0, 'rgba(48,44,34,0)'); g.addColorStop(1, 'rgba(48,44,34,0.42)');
    c.fillStyle = g; c.fillRect(0, h - 34, w, 34);
  }, 1, true);

  const steel = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#565d5f'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      c.fillStyle = 'rgba(20,24,26,0.28)'; c.fillRect(x, 0, 2, h);
      c.fillStyle = 'rgba(210,220,224,0.08)'; c.fillRect(x + 2, 0, 2, h);
    }
    noiseDots(c, w, h, 350, 0.08, 0.24, 5, '#7c533c', '#383d3f', 71);
  }, 2, true);

  const wood = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#5c4a36'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = y % 32 === 0 ? 'rgba(30,22,14,0.22)' : 'rgba(120,96,68,0.12)';
      c.fillRect(0, y, w, 15);
      c.fillStyle = 'rgba(20,14,8,0.5)'; c.fillRect(0, y + 15, w, 1);
    }
    noiseDots(c, w, h, 400, 0.06, 0.16, 6, '#766045', '#3c2e1f', 83);
  }, 1, true);

  const sandbag = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#8b7e62'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) {
      const y = r * 32;
      c.strokeStyle = 'rgba(35,30,22,0.52)'; c.lineWidth = 3;
      const off = (r % 2) * 32;
      for (let x = -32; x < w + 32; x += 64) {
        c.beginPath(); c.roundRect(x + off + 2, y + 2, 60, 28, 10); c.stroke();
      }
    }
    noiseDots(c, w, h, 500, 0.05, 0.18, 2.5, '#a89a7c', '#5b523d', 97);
  }, 1, true);

  const bark = mk(64, 128, (c, w, h) => {
    c.fillStyle = '#3a2e23'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 2 ? '#291f17' : '#524234';
      c.fillRect((i * 17) % w, (i * 23) % h, 3 + (i % 4), 18 + (i % 24));
    }
  }, 1, true);

  // Alpha-cutout jagged spruce/pine bough card (replaces cartoon cones!)
  const pineCard = mk(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    // Central woody twig
    c.strokeStyle = '#34281d'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(cx, h - 6); c.lineTo(cx, 10); c.stroke();
    // Layered needle clusters radiating organically
    let s = 13;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let row = 0; row < 15; row++) {
      const y = h - 14 - row * 7.2;
      const span = (1 - row / 17) * 52 + 8;
      for (const sgn of [-1, 1]) {
        c.strokeStyle = row > 9 ? '#2d4024' : (row % 2 ? '#20301b' : '#263820');
        c.lineWidth = 3.5;
        c.beginPath(); c.moveTo(cx, y);
        c.lineTo(cx + sgn * span * (0.7 + rnd() * 0.3), y - 6 + rnd() * 14);
        c.stroke();
        for (let k = 0; k < 10; k++) {
          const t = 0.15 + rnd() * 0.85;
          const bx = cx + sgn * span * t;
          const by = y + (rnd() - 0.3) * 8;
          c.strokeStyle = rnd() > 0.35 ? '#2b3e22' : '#3a4e2c';
          c.lineWidth = 2.2;
          c.beginPath(); c.moveTo(bx, by);
          c.lineTo(bx + sgn * (6 + rnd() * 9), by - 5 + rnd() * 14);
          c.stroke();
        }
      }
    }
  }, 1, true);

  // Alpha-cutout ground grass/fern tuft
  const grassCard = mk(64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    let s = 41;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 22; i++) {
      const bx = 10 + rnd() * 44;
      const tipX = bx + (bx - 32) * 0.55 + (rnd() - 0.5) * 14;
      const tipY = 6 + rnd() * 28;
      c.strokeStyle = rnd() > 0.3 ? '#3b4a2b' : (rnd() > 0.5 ? '#555835' : '#2a371e');
      c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(bx, h); c.quadraticCurveTo(bx, (h + tipY) * 0.5, tipX, tipY); c.stroke();
    }
  }, 1, true);

  // Soft radial AO contact shadow disc (grounds soldiers, vehicles & buildings!)
  const aoDisc = mk(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, 1, true);

  // Soldier woodland & eastern camo uniforms
  function makeCamo(base, c1, c2, c3, seed) {
    return mk(128, 128, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      let s = seed;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      const cols = [c1, c2, c3];
      for (let i = 0; i < 42; i++) {
        c.fillStyle = cols[i % 3];
        c.beginPath();
        c.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 20, 6 + rnd() * 11, rnd() * 3.14, 0, Math.PI * 2);
        c.fill();
      }
      noiseDots(c, w, h, 350, 0.06, 0.14, 2, '#9c9e8b', '#1a1c17', seed + 7);
    }, 1, true);
  }
  const camoWest = makeCamo('#454f36', '#2e3523', '#665b41', '#22241d', 101);
  const camoEast = makeCamo('#393d35', '#282b25', '#4b3f36', '#2c3029', 211);

  // Vehicle PBR armor (rivets, panel seams, scratches, lower mud fade)
  function makeArmor(base, patch, numTxt, seed) {
    return mk(256, 256, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      let s = seed;
      const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      c.fillStyle = patch;
      for (let i = 0; i < 24; i++) {
        c.globalAlpha = 0.2 + rnd() * 0.18;
        c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 24 + rnd() * 38, 12 + rnd() * 22, rnd() * 3, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 0.34; c.strokeStyle = '#171a15'; c.lineWidth = 3;
      c.strokeRect(3, 3, w - 6, h - 6);
      c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
      // Scratches & rivet lines
      c.globalAlpha = 0.26; c.fillStyle = '#141713';
      for (let x = 12; x < w; x += 24) {
        c.fillRect(x, 10, 3, 3); c.fillRect(x, h - 13, 3, 3);
        c.fillRect(x, h / 2 + 6, 3, 3);
      }
      c.globalAlpha = 0.18; c.strokeStyle = '#9aa092'; c.lineWidth = 1;
      for (let i = 0; i < 18; i++) {
        const sx = rnd() * w, sy = rnd() * h;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + rnd() * 22 - 11, sy + rnd() * 8 - 4); c.stroke();
      }
      // Subtle lower mud grime gradient
      c.globalAlpha = 1;
      const g = c.createLinearGradient(0, h * 0.68, 0, h);
      g.addColorStop(0, 'rgba(66,54,38,0)'); g.addColorStop(1, 'rgba(66,54,38,0.48)');
      c.fillStyle = g; c.fillRect(0, h * 0.68, w, h * 0.32);
      if (numTxt) {
        c.fillStyle = 'rgba(225,228,214,0.6)'; c.font = 'bold 26px monospace';
        c.fillText(numTxt, 18, 42);
      }
      noiseDots(c, w, h, 700, 0.04, 0.12, 2.5, '#b6baa6', '#1e201b', seed + 9);
    }, 1, true);
  }
  const armorOlive = makeArmor('#48523a', '#353c2a', '', 301);
  const armorDark = makeArmor('#33382c', '#25291f', '', 317);
  const armorCamo = makeArmor('#48503b', '#5d5139', '04', 331);
  const armorBump = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#383838'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4);
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    noiseDots(c, w, h, 500, 0.06, 0.22, 2, '#b0b0b0', '#505050', 347);
  }, 1, false);

  const tire = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#20211e'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = '#363228'; c.fillRect(2, y, 56, 8); c.fillRect(66, y + 6, 58, 8);
      c.fillStyle = '#141513'; c.fillRect(0, y + 9, w, 3);
    }
    noiseDots(c, w, h, 260, 0.08, 0.22, 3, '#685741', '#181816', 359);
  }, 1, true);

  const track = mk(64, 64, (c, w, h) => {
    c.fillStyle = '#1e1f1c'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      c.fillStyle = '#403e36'; c.fillRect(x + 1, 2, 5, 60);
      c.fillStyle = '#141512'; c.fillRect(x, 18, 8, 5); c.fillRect(x, 42, 8, 5);
    }
  }, 1, true);

  const grille = mk(64, 64, (c, w, h) => {
    c.fillStyle = '#151814'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#383e33';
    for (let y = 2; y < h; y += 8) c.fillRect(0, y, w, 3);
    for (let x = 10; x < w; x += 18) c.fillRect(x, 0, 2, h);
  }, 1, true);

  const dash = mk(128, 48, (c, w, h) => {
    c.fillStyle = '#1e231d'; c.fillRect(0, 0, w, h);
    for (const gx of [24, 54, 84]) {
      c.fillStyle = '#0c0f0c'; c.beginPath(); c.arc(gx, 24, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#9aa88c'; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = '#d9ad68'; c.beginPath(); c.moveTo(gx, 24); c.lineTo(gx + 5, 17); c.stroke();
    }
    c.fillStyle = '#4c7a48'; c.fillRect(106, 16, 8, 6);
    c.fillStyle = '#9c4236'; c.fillRect(106, 26, 8, 6);
  }, 1, true);

  const gunMetal = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#262928'; c.fillRect(0, 0, w, h);
    noiseDots(c, w, h, 450, 0.08, 0.22, 2, '#494e4c', '#151716', 401);
  }, 1, true);

  const polymer = mk(128, 128, (c, w, h) => {
    c.fillStyle = '#1e201d'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, y, w, 3); }
    noiseDots(c, w, h, 280, 0.04, 0.12, 1.5, '#3b3e39', '#121311', 421);
  }, 1, true);

  const windowPane = mk(64, 64, (c, w, h) => {
    c.fillStyle = '#1c2326'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#334045'; c.fillRect(4, 4, w - 8, h - 8);
    c.fillStyle = 'rgba(195,212,218,0.16)';
    c.beginPath(); c.moveTo(6, h - 8); c.lineTo(w - 14, 6); c.lineTo(w - 6, 6); c.lineTo(14, h - 8); c.fill();
    c.strokeStyle = '#1c201e'; c.lineWidth = 4;
    c.strokeRect(2, 2, w - 4, h - 4);
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  }, 1, true);

  // Tiny equirectangular overcast sky env map for PMREM metallic/glass reflections
  const skyEnv = mk(128, 64, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#627684');
    g.addColorStop(0.42, '#a7b0aa');
    g.addColorStop(0.52, '#8b9182');
    g.addColorStop(0.65, '#3f4733');
    g.addColorStop(1.0, '#22261c');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // Soft sun glow spot
    const sg = c.createRadialGradient(w * 0.25, h * 0.34, 1, w * 0.25, h * 0.34, 18);
    sg.addColorStop(0, 'rgba(255,244,214,0.85)'); sg.addColorStop(1, 'rgba(255,244,214,0)');
    c.fillStyle = sg; c.fillRect(0, 0, w, h);
  }, 1, true);
  skyEnv.mapping = THREE.EquirectangularReflectionMapping;

  return {
    terrain, terrainBump, concrete, concreteBump, plaster, steel, wood, sandbag,
    bark, pineCard, grassCard, aoDisc, camoWest, camoEast,
    armorOlive, armorDark, armorCamo, armorBump, tire, track, grille, dash,
    gunMetal, polymer, windowPane, skyEnv
  };
}
