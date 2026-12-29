import * as THREE from 'three';

function makeTex(w, h, fn, repeat = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGunMetalMat(base = '#212424', shin = 52) {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(155,162,158,0.12)' : 'rgba(8,10,10,0.24)';
      ctx.fillRect((i * 29) % 128, (i * 53) % 128, i % 7 === 0 ? 6 : 2, 1);
    }
    ctx.strokeStyle = 'rgba(160,165,158,0.14)'; ctx.lineWidth = 1.5; ctx.strokeRect(2, 2, 124, 124);
  });
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.008, specular: 0x6a706d, shininess: shin });
}

function makeMlokMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#1b1d1d'; ctx.fillRect(0, 0, 128, 128);
    for (let y = 10; y < 120; y += 22) {
      ctx.fillStyle = '#0c0e0e'; ctx.fillRect(14, y, 42, 10); ctx.fillRect(72, y, 42, 10);
      ctx.fillStyle = '#333736'; ctx.fillRect(14, y + 10, 42, 2); ctx.fillRect(72, y + 10, 42, 2);
    }
  }, true);
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.015, specular: 0x454a48, shininess: 28 });
}

function makeRailToothMat() {
  const tex = makeTex(32, 128, ctx => {
    ctx.fillStyle = '#242725'; ctx.fillRect(0, 0, 32, 128);
    for (let y = 0; y < 128; y += 12) { ctx.fillStyle = '#0d0f0e'; ctx.fillRect(0, y, 32, 5); ctx.fillStyle = '#444946'; ctx.fillRect(0, y + 5, 32, 2); }
  }, true);
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.02, specular: 0x555a57, shininess: 40 });
}

function makePmagMat() {
  const tex = makeTex(64, 128, ctx => {
    ctx.fillStyle = '#756852'; ctx.fillRect(0, 0, 64, 128);
    for (let y = 10; y < 118; y += 16) {
      ctx.fillStyle = '#5c513e'; ctx.fillRect(4, y, 56, 6);
      ctx.fillStyle = '#8b7c63'; ctx.fillRect(4, y + 6, 56, 3);
    }
    ctx.fillStyle = '#473e30'; ctx.fillRect(0, 118, 64, 10);
  });
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.014, specular: 0x383226, shininess: 14 });
}

function makeTopDialMat() {
  const tex = makeTex(256, 64, ctx => {
    ctx.fillStyle = '#1b1d1e'; ctx.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 8) { ctx.fillStyle = '#0e1010'; ctx.fillRect(x, 4, 3, 56); ctx.fillStyle = '#383d3e'; ctx.fillRect(x + 3, 4, 2, 56); }
    ctx.fillStyle = '#d8dcd8'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const labels = ['1', '2', '3', '4', '5', '6', '·', '·'];
    for (let i = 0; i < labels.length; i++) ctx.fillText(labels[i], 16 + i * 32, 34);
  });
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x454a4b, shininess: 35 });
}

function makeSideTurretMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#1b1d1e'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#d2d6d2'; ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r1 = i % 3 === 0 ? 34 : 42, r2 = 54;
      ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); ctx.lineTo(64 + Math.cos(a) * r2, 64 + Math.sin(a) * r2); ctx.stroke();
    }
    ctx.strokeStyle = '#404546'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(64, 64, 24, 0, Math.PI * 2); ctx.stroke();
  });
  return new THREE.MeshPhongMaterial({ map: tex, specular: 0x525859, shininess: 40 });
}

function makeSleeveMat() {
  const tex = makeTex(128, 128, ctx => {
    ctx.fillStyle = '#5c543e'; ctx.fillRect(0, 0, 128, 128);
    const cols = ['#3f3a2a', '#7c6d51', '#2e2c22', '#685e47'];
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.78;
      ctx.beginPath(); ctx.ellipse((i * 37) % 128, (i * 59) % 128, 16, 6, i * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#000';
    for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 1);
    ctx.globalAlpha = 1;
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

// Builds a finger with proximal + distal phalanx knuckles
function addFinger(parent, x, y, z, len1, len2, r, yaw, pitch1, pitch2, matMain, matPad) {
  const base = new THREE.Group();
  base.position.set(x, y, z);
  base.rotation.set(pitch1, yaw, 0, 'YXZ');
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, len1, 7), matMain);
  seg1.rotation.x = Math.PI / 2; seg1.position.z = -len1 * 0.5;
  const knuck = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 6, 5), matPad);
  knuck.position.z = -len1;
  const tipPivot = new THREE.Group();
  tipPivot.position.z = -len1; tipPivot.rotation.x = pitch2;
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.92, len2, 7), matMain);
  seg2.rotation.x = Math.PI / 2; seg2.position.z = -len2 * 0.5;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.78, 6, 5), matMain);
  tip.position.z = -len2;
  tipPivot.add(seg2, tip);
  base.add(seg1, knuck, tipPivot);
  parent.add(base);
}

export function createWeaponView() {
  const rifle = new THREE.Group();
  const rGun = makeGunMetalMat('#202323', 52);
  const rDark = makeGunMetalMat('#161818', 36);
  const rMlok = makeMlokMat();
  const rRail = makeRailToothMat();
  const rPmag = makePmagMat();
  const rDial = makeTopDialMat();
  const rTurret = makeSideTurretMat();
  const rSleeve = makeSleeveMat();
  const rPoly = new THREE.MeshPhongMaterial({ color: 0x222421, specular: 0x30332e, shininess: 14 });
  const rFde = new THREE.MeshPhongMaterial({ color: 0x7e7058, specular: 0x423b2e, shininess: 18 });
  const rFdeDark = new THREE.MeshPhongMaterial({ color: 0x615643, specular: 0x332d22, shininess: 16 });
  const rBrass = new THREE.MeshBasicMaterial({ color: 0x8e7c4e });
  const rGlove = new THREE.MeshLambertMaterial({ color: 0x2f2b24 });
  const rGlovePad = new THREE.MeshLambertMaterial({ color: 0x4a4337 });
  const rOpticGlass = new THREE.MeshPhongMaterial({ color: 0x264452, specular: 0xa2cce0, shininess: 95, transparent: true, opacity: 0.14, depthWrite: false });

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = rifle) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
  };

  // --- Upper & Lower Forged Receivers ---
  add(new THREE.BoxGeometry(0.038, 0.042, 0.215), rGun, 0, -0.008, 0.005);
  add(new THREE.CylinderGeometry(0.0185, 0.019, 0.215, 10), rGun, 0, 0.013, 0.005, Math.PI / 2);
  add(new THREE.BoxGeometry(0.040, 0.034, 0.068), rGun, 0, -0.030, -0.055);
  add(new THREE.BoxGeometry(0.008, 0.018, 0.062), rBrass, 0.020, 0.010, -0.01);
  add(new THREE.BoxGeometry(0.015, 0.020, 0.022), rGun, 0.022, 0.011, 0.052);
  add(new THREE.CylinderGeometry(0.006, 0.007, 0.034, 6), rGun, 0.022, 0.011, 0.088, Math.PI / 2);
  add(new THREE.BoxGeometry(0.026, 0.010, 0.024), rDark, 0, 0.024, 0.112);
  add(new THREE.BoxGeometry(0.007, 0.005, 0.034), rDark, 0, -0.042, 0.036);
  add(new THREE.BoxGeometry(0.004, 0.018, 0.005), rDark, 0, -0.030, 0.036, 0.34);
  add(new THREE.BoxGeometry(0.026, 0.076, 0.036), rPoly, 0, -0.060, 0.068, -0.34);

  // --- Slim M-LOK Handguard, Rails, Vertical Foregrip, PEQ-15 & FDE Suppressor ---
  add(new THREE.CylinderGeometry(0.023, 0.022, 0.022, 10), rDark, 0, 0.011, -0.112, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.020, 0.021, 0.285, 8), rMlok, 0, 0.011, -0.268, Math.PI / 2);
  add(new THREE.BoxGeometry(0.018, 0.007, 0.285), rRail, 0, 0.031, -0.268);
  add(new THREE.BoxGeometry(0.016, 0.006, 0.11), rRail, 0, -0.011, -0.265);
  // Vertical Foregrip & Handstop (like Image 3)
  add(new THREE.CylinderGeometry(0.0135, 0.0125, 0.082, 10), rPoly, 0, -0.052, -0.265);
  add(new THREE.BoxGeometry(0.018, 0.010, 0.026), rDark, 0, -0.014, -0.375);
  add(new THREE.BoxGeometry(0.014, 0.022, 0.016), rDark, 0, -0.022, -0.386, 0.35);
  // PEQ-15 FDE Tactical Laser Box on front top rail
  add(new THREE.BoxGeometry(0.032, 0.017, 0.058), rFde, 0.004, 0.041, -0.355);
  add(new THREE.BoxGeometry(0.018, 0.008, 0.040), rFdeDark, 0, 0.036, -0.295);
  add(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 8), rDark, -0.006, 0.041, -0.386, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 8), rDark, 0.010, 0.041, -0.386, Math.PI / 2);
  // Barrel & FDE Suppressor (like Image 3)
  add(new THREE.CylinderGeometry(0.008, 0.009, 0.045, 8), rGun, 0, 0.011, -0.432, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0165, 0.0165, 0.145, 14), rFde, 0, 0.011, -0.525, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0172, 0.0172, 0.018, 14), rDark, 0, 0.011, -0.460, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0145, 0.0165, 0.012, 14), rFdeDark, 0, 0.011, -0.598, Math.PI / 2);

  // --- B5 / Crane SOPMOD Buttstock ---
  add(new THREE.CylinderGeometry(0.0155, 0.0155, 0.21, 10), rDark, 0, 0.010, 0.195, Math.PI / 2);
  add(new THREE.BoxGeometry(0.038, 0.056, 0.155), rPoly, 0, 0.002, 0.245);
  add(new THREE.BoxGeometry(0.032, 0.068, 0.115), rPoly, 0, -0.024, 0.268, 0.18);
  add(new THREE.BoxGeometry(0.036, 0.102, 0.018), rDark, 0, -0.024, 0.326);

  // --- Curved FDE Tan PMAG (pivoted inside magGroup for reload animation) ---
  const magGroup = new THREE.Group();
  magGroup.position.set(0, -0.032, -0.055);
  rifle.add(magGroup);
  add(new THREE.BoxGeometry(0.025, 0.145, 0.054), rPmag, 0, -0.070, 0.005, 0.19, 0, 0, magGroup);

  // --- Top Picatinny Rail + ROUND Trijicon MRO Red-Dot Optic (Image 2 Replica!) ---
  add(new THREE.BoxGeometry(0.020, 0.007, 0.205), rRail, 0, 0.032, 0.005);
  // Skeletonized Riser Mount (angled strut legs + rail clamp)
  add(new THREE.BoxGeometry(0.025, 0.009, 0.044), rDark, 0, 0.038, 0.005);
  add(new THREE.BoxGeometry(0.023, 0.016, 0.010), rDark, 0, 0.047, -0.009, -0.45);
  add(new THREE.BoxGeometry(0.023, 0.016, 0.010), rDark, 0, 0.047, 0.019, 0.45);
  add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.030, 8), rGun, 0, 0.038, 0.005, 0, 0, Math.PI / 2);

  // Hollow Round MRO Housing via LatheGeometry (revolves around Y, rotated -PI/2 around X to aim -Z)
  const mroProfile = [
    new THREE.Vector2(0.0188, -0.025),
    new THREE.Vector2(0.0226, -0.025),
    new THREE.Vector2(0.0232, -0.014),
    new THREE.Vector2(0.0196, -0.003),
    new THREE.Vector2(0.0196, 0.021),
    new THREE.Vector2(0.0182, 0.025),
    new THREE.Vector2(0.0158, 0.025),
    new THREE.Vector2(0.0160, 0.004),
    new THREE.Vector2(0.0188, -0.025)
  ];
  const mroGeo = new THREE.LatheGeometry(mroProfile, 24);
  mroGeo.rotateX(Math.PI / 2);
  add(mroGeo, rGun, 0, 0.068, 0.005);
  // Subtle metallic front bevel ring
  const mroRing = new THREE.TorusGeometry(0.0208, 0.0014, 8, 24);
  add(mroRing, rDark, 0, 0.068, -0.020);
  // Top Brightness Dial Turret (1 2 3 4 dial from Image 2!)
  add(new THREE.CylinderGeometry(0.0102, 0.0112, 0.010, 16), rGun, 0, 0.086, 0.003);
  add(new THREE.CylinderGeometry(0.0108, 0.0108, 0.008, 18), rDial, 0, 0.092, 0.003);
  add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.002, 16), rDark, 0, 0.0965, 0.003);
  // Right Side Windage Turret Cap with radial ticks
  add(new THREE.CylinderGeometry(0.0076, 0.0084, 0.008, 16), rTurret, 0.019, 0.068, 0.003, 0, 0, -Math.PI / 2);
  // Round AR-coated glass lens + Crisp Red Dot Reticle
  add(new THREE.CircleGeometry(0.0180, 22), rOpticGlass, 0, 0.068, -0.016);
  add(new THREE.CircleGeometry(0.00058, 12), new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.94, depthWrite: false }), 0, 0.068, 0.008);

  // --- Articulated Right Firing Hand (gripping pistol grip & trigger) ---
  const rightHand = new THREE.Group();
  rifle.add(rightHand);
  add(new THREE.CylinderGeometry(0.033, 0.048, 0.28, 8), rSleeve, 0.105, -0.165, 0.205, 1.08, -0.35, 0.30, rightHand);
  add(new THREE.CylinderGeometry(0.034, 0.036, 0.024, 8), rGlovePad, 0.034, -0.095, 0.116, 1.08, -0.35, 0.30, rightHand);
  // Palm & armored knuckle shell
  add(new THREE.BoxGeometry(0.036, 0.046, 0.052), rGlove, 0.014, -0.062, 0.072, -0.32, 0, 0, rightHand);
  add(new THREE.BoxGeometry(0.018, 0.038, 0.026), rGlovePad, 0.026, -0.058, 0.062, -0.32, 0, 0, rightHand);
  // Thumb resting along left side of grip/selector
  addFinger(rightHand, -0.012, -0.042, 0.066, 0.024, 0.020, 0.0068, 0.18, 0.25, 0.25, rGlove, rGlovePad);
  // Index finger reaching forward inside trigger guard onto trigger
  addFinger(rightHand, 0.016, -0.040, 0.054, 0.024, 0.020, 0.0056, 0.34, 0.14, 0.72, rGlove, rGlovePad);
  // 3 wrapped fingers around pistol grip
  addFinger(rightHand, 0.016, -0.055, 0.056, 0.022, 0.020, 0.0058, 1.15, -0.15, 0.95, rGlove, rGlovePad);
  addFinger(rightHand, 0.016, -0.070, 0.060, 0.021, 0.018, 0.0055, 1.18, -0.15, 0.95, rGlove, rGlovePad);
  addFinger(rightHand, 0.015, -0.084, 0.064, 0.019, 0.016, 0.0050, 1.20, -0.15, 0.95, rGlove, rGlovePad);

  // --- Articulated Left Support Hand (animated separately during reload!) ---
  const leftArm = new THREE.Group();
  rifle.add(leftArm);
  add(new THREE.CylinderGeometry(0.034, 0.050, 0.34, 8), rSleeve, -0.118, -0.135, -0.105, 1.02, 0.56, -0.45, leftArm);
  add(new THREE.CylinderGeometry(0.035, 0.037, 0.024, 8), rGlovePad, -0.042, -0.074, -0.215, 1.02, 0.56, -0.45, leftArm);
  // Sculpted gloved palm & back-of-hand pad around vertical foregrip
  add(new THREE.BoxGeometry(0.030, 0.046, 0.044), rGlove, -0.018, -0.056, -0.264, 0.06, 0.14, 0.18, leftArm);
  add(new THREE.BoxGeometry(0.012, 0.036, 0.034), rGlovePad, -0.030, -0.054, -0.264, 0.06, 0.14, 0.18, leftArm);
  // Thumb braced upward on side of M-LOK rail
  addFinger(leftArm, -0.024, -0.030, -0.260, 0.026, 0.022, 0.0072, 0.18, 0.42, 0.25, rGlove, rGlovePad);
  // 4 distinct curved fingers gripping the vertical foregrip!
  addFinger(leftArm, -0.010, -0.038, -0.278, 0.024, 0.022, 0.0062, -1.28, 0.05, 0.95, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.051, -0.278, 0.025, 0.022, 0.0062, -1.30, 0.05, 0.98, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.064, -0.277, 0.023, 0.020, 0.0058, -1.32, 0.05, 0.98, rGlove, rGlovePad);
  addFinger(leftArm, -0.010, -0.076, -0.275, 0.020, 0.018, 0.0053, -1.34, 0.05, 0.95, rGlove, rGlovePad);

  const flashMesh = add(new THREE.OctahedronGeometry(0.062, 0), new THREE.MeshBasicMaterial({ color: 0xffd584, transparent: true, opacity: 0.78 }), 0, 0.011, -0.62);
  flashMesh.visible = false;

  function update(dt, simTime, player, moving, recoilKick) {
    const exh = (100 - player.stamina) / 100 + player.suppression * 0.8;
    const swayMul = (player.stance === 2 ? 0.22 : (player.stance === 1 ? 0.50 : 1.0)) * (1 + exh * 1.4);

    let rX = recoilKick * 0.14 - (player.sprint ? 0.22 : 0);
    let rY = (player.sprint ? 0.28 : 0) + (Math.random() - 0.5) * recoilKick * 0.03;
    let rZ = 0;

    if (player.reloadTimer > 0) {
      const p = Math.max(0, Math.min(1, 1 - player.reloadTimer / 1.65));
      if (p < 0.24) {
        const k = p / 0.24;
        rX += k * 0.26; rZ += k * 0.42;
        leftArm.position.set(k * 0.012, -k * 0.055, k * 0.20);
        leftArm.rotation.set(k * 0.18, -k * 0.22, 0);
        magGroup.position.y = -0.032 - Math.max(0, k - 0.35) * 0.18;
      } else if (p < 0.56) {
        const k = (p - 0.24) / 0.32;
        rX += 0.26; rZ += 0.42;
        const dip = Math.sin(k * Math.PI);
        leftArm.position.set(0.012, -0.055 - dip * 0.16, 0.20);
        leftArm.rotation.set(0.18 + dip * 0.25, -0.22, 0);
        magGroup.position.y = -0.032 - dip * 0.22;
        if (k > 0.82) rX -= (k - 0.82) * 0.18;
      } else if (p < 0.80) {
        const k = (p - 0.56) / 0.24;
        const slap = Math.sin(k * Math.PI);
        rX += 0.26 - slap * 0.10; rZ += 0.42 * (1 - k * 0.45);
        leftArm.position.set(-slap * 0.015, -0.055 + slap * 0.115, 0.20 + slap * 0.05);
        leftArm.rotation.set(0.18 - slap * 0.22, -0.22 * (1 - k), 0);
        magGroup.position.y = -0.032;
      } else {
        const k = (p - 0.80) / 0.20;
        rX += 0.26 * (1 - k); rZ += 0.23 * (1 - k);
        leftArm.position.set(0.012 * (1 - k), -0.055 * (1 - k), 0.20 * (1 - k));
        leftArm.rotation.set(0.18 * (1 - k), 0, 0);
        magGroup.position.y = -0.032;
      }
    } else {
      leftArm.position.set(0, 0, 0);
      leftArm.rotation.set(0, 0, 0);
      magGroup.position.y = -0.032;
    }

    rifle.position.set(
      THREE.MathUtils.lerp(0.19, 0.0, player.adsAmt) + Math.sin(simTime * 1.35) * 0.0022 * swayMul * (player.ads ? 0.45 : 1),
      THREE.MathUtils.lerp(-0.185, -0.068, player.adsAmt) + Math.cos(simTime * 2.1) * 0.0028 * swayMul * (player.ads ? 0.45 : 1) - (player.sprint ? 0.045 : 0) + recoilKick * 0.012,
      THREE.MathUtils.lerp(-0.34, -0.235, player.adsAmt) + recoilKick * 0.055
    );
    rifle.rotation.set(rX, rY, rZ);
    void moving;
  }

  return { rifle, magGroup, flashMesh, update };
}
