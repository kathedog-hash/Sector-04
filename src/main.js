import * as THREE from 'three';
import { buildWorld, getTerrainHeight } from './world.js';
import { TacticalAudio } from './audio.js';

// --- DOM refs ---
const canvas = document.getElementById('game');
const deployEl = document.getElementById('deploy');
const hudEl = document.getElementById('hud');
const compassStrip = document.getElementById('compass-strip');
const headingEl = document.getElementById('compass-needle');
const fpsEl = document.getElementById('fps');
const resEl = document.getElementById('res-info');
const ammoEl = document.getElementById('ammo');
const stanceEl = document.getElementById('stance');
const modeBtn = document.getElementById('mode-btn');
const staminaFill = document.getElementById('stamina-fill');
const staminaWrap = document.getElementById('stamina-wrap');
const crosshair = document.getElementById('crosshair');
const hitmark = document.getElementById('hitmark');
const toastEl = document.getElementById('toast');
const joyKnob = document.getElementById('joy-knob');

// --- Renderer & Scene (low-end Android tuned) ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  stencil: false,
  powerPreference: 'default'
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8e9a95);
scene.fog = new THREE.FogExp2(0x8e9a95, 0.0058);

const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.05, 380);
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xc8d2d4, 0x3b4232, 1.0);
const sun = new THREE.DirectionalLight(0xefe6d2, 1.15);
sun.position.set(-75, 62, 55);
scene.add(hemi, sun);

const world = buildWorld(scene);
const audio = new TacticalAudio();

// --- Settings ---
let renderWidth = 960; // default 540p class (960x431 on Moto G 2026)
let targetFps = 30;
let muted = false;

function applyResolution() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const aspect = vw / Math.max(1, vh);
  const w = Math.min(vw * (window.devicePixelRatio || 1), renderWidth);
  const h = Math.round(w / aspect);
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(w), h, false);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  resEl.textContent = Math.round(w) + 'x' + h;
}
applyResolution();
window.addEventListener('resize', applyResolution);
window.addEventListener('orientationchange', () => setTimeout(applyResolution, 150));

// --- Build Compass Tape (0..720 repeated for seamless wrap) ---
const compassLabels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
for (let d = 0; d <= 720; d += 15) {
  const norm = d % 360;
  const tick = document.createElement('div');
  tick.className = 'c-tick' + (norm % 45 === 0 ? ' major' : '');
  tick.style.left = (d * 3) + 'px'; // 3px per degree
  const lbl = compassLabels[norm] || (norm % 30 === 0 ? String(norm) : '');
  if (lbl) tick.textContent = lbl;
  compassStrip.appendChild(tick);
}

// --- Modular Tactical Rifle Viewmodel (Mk-04 Carbine) ---
const rifle = new THREE.Group();
const rGun = new THREE.MeshPhongMaterial({ color: 0x222524, shininess: 55 });
const rRail = new THREE.MeshPhongMaterial({ color: 0x3b3e37, shininess: 25 });
const rOlive = new THREE.MeshLambertMaterial({ color: 0x454a3a });

function rPart(w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  rifle.add(m);
  return m;
}
rPart(0.048, 0.068, 0.24, 0, 0, 0, rGun);            // upper/lower receiver
rPart(0.044, 0.048, 0.25, 0, 0.008, -0.24, rRail);   // handguard
rPart(0.018, 0.018, 0.24, 0, 0.012, -0.45, rGun);    // barrel
rPart(0.025, 0.025, 0.05, 0, 0.012, -0.57, rGun);    // muzzle brake
rPart(0.042, 0.088, 0.19, 0, -0.01, 0.20, rOlive);   // stock
const magMesh = rPart(0.032, 0.135, 0.058, 0, -0.095, -0.05, rGun); // magazine
magMesh.rotation.x = 0.16;

// Low-profile red-dot optic centered at y = +0.068 for exact ADS alignment
rPart(0.044, 0.018, 0.075, 0, 0.043, 0.01, rGun);    // mount
rPart(0.006, 0.036, 0.065, -0.021, 0.068, 0.01, rGun);
rPart(0.006, 0.036, 0.065, 0.021, 0.068, 0.01, rGun);
rPart(0.048, 0.006, 0.065, 0, 0.088, 0.01, rGun);
const redDot = new THREE.Mesh(
  new THREE.SphereGeometry(0.0028, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0xff4b3a })
);
redDot.position.set(0, 0.068, 0.01);
rifle.add(redDot);

// Pooled muzzle flash
const flashMesh = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.07, 0),
  new THREE.MeshBasicMaterial({ color: 0xffd584, transparent: true, opacity: 0.9 })
);
flashMesh.position.set(0, 0.012, -0.63);
flashMesh.visible = false;
rifle.add(flashMesh);
camera.add(rifle);

// --- Object-Pooled Ballistics & Impact Puffs ---
const bullets = [];
const bulletGeo = new THREE.BoxGeometry(0.025, 0.025, 0.85);
const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffe29c });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(bulletGeo, bulletMat);
  m.visible = false;
  scene.add(m);
  bullets.push({ active: false, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 });
}

const puffs = [];
const puffGeo = new THREE.DodecahedronGeometry(0.22, 0);
for (let i = 0; i < 18; i++) {
  const m = new THREE.Mesh(
    puffGeo,
    new THREE.MeshBasicMaterial({ color: 0xa69d85, transparent: true, opacity: 0.65 })
  );
  m.visible = false;
  scene.add(m);
  puffs.push({ active: false, mesh: m, life: 0, maxLife: 0.45 });
}

function spawnPuff(x, y, z, hard) {
  const p = puffs.find(o => !o.active) || puffs[0];
  p.active = true;
  p.life = 0.45;
  p.mesh.visible = true;
  p.mesh.position.set(x, y, z);
  p.mesh.scale.setScalar(0.5);
  p.mesh.material.color.setHex(hard ? 0xc2c0b6 : 0x87775c);
  p.mesh.material.opacity = 0.72;
}

// --- Player State ---
let deployed = false;
const player = {
  x: 0, y: getTerrainHeight(0, 0), z: 0,
  vy: 0, grounded: true,
  yaw: 0, pitch: 0,
  stance: 0, // 0 stand, 1 crouch, 2 prone
  curEye: 1.65,
  lean: 0, leanTarget: 0,
  sprint: false, stamina: 100,
  ads: false, adsAmt: 0,
  auto: true,
  ammo: 30, magSize: 30, reserve: 150,
  reloadTimer: 0, reloadStage: 0,
  fireCd: 0, recoilPitch: 0, recoilKick: 0,
  stepDist: 0, bobPhase: 0,
  flashTimer: 0, hitTimer: 0
};

let toastTimer = 0;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  toastTimer = 1.6;
}

// --- Input State (Pointer Events support multi-touch cleanly!) ---
const joy = { id: null, sx: 0, sy: 0, x: 0, y: 0 };
const look = { id: null, lx: 0, ly: 0 };
let firing = false;
const keys = {};

// Joystick
const joyZone = document.getElementById('joy-zone');
joyZone.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (joy.id !== null) return;
  joy.id = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);
  const r = joyZone.getBoundingClientRect();
  joy.sx = r.left + r.width / 2;
  joy.sy = r.top + r.height / 2;
  updateJoy(e.clientX, e.clientY);
});
joyZone.addEventListener('pointermove', e => {
  if (e.pointerId !== joy.id) return;
  e.preventDefault();
  updateJoy(e.clientX, e.clientY);
});
function endJoy(e) {
  if (e.pointerId !== joy.id) return;
  joy.id = null; joy.x = 0; joy.y = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
}
joyZone.addEventListener('pointerup', endJoy);
joyZone.addEventListener('pointercancel', endJoy);

function updateJoy(cx, cy) {
  const maxR = 46;
  let dx = cx - joy.sx, dy = cy - joy.sy;
  const len = Math.hypot(dx, dy);
  if (len > maxR) { dx = dx / len * maxR; dy = dy / len * maxR; }
  joy.x = dx / maxR;
  joy.y = dy / maxR;
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}

// Look Zone
const lookZone = document.getElementById('look-zone');
lookZone.addEventListener('pointerdown', e => {
  if (!deployed) return;
  e.preventDefault();
  if (look.id !== null) return;
  look.id = e.pointerId;
  look.lx = e.clientX;
  look.ly = e.clientY;
  lookZone.setPointerCapture(e.pointerId);
});
lookZone.addEventListener('pointermove', e => {
  if (e.pointerId !== look.id) return;
  e.preventDefault();
  const sens = player.ads ? 0.0022 : 0.0042;
  player.yaw -= (e.clientX - look.lx) * sens;
  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - (e.clientY - look.ly) * sens));
  look.lx = e.clientX;
  look.ly = e.clientY;
});
function endLook(e) {
  if (e.pointerId === look.id) look.id = null;
}
lookZone.addEventListener('pointerup', endLook);
lookZone.addEventListener('pointercancel', endLook);

// Buttons (stopPropagation keeps multi-touch separate from lookZone!)
function bindBtn(id, onDown, onUp) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    el.classList.add('active');
    onDown(el);
  });
  const release = e => {
    e.stopPropagation();
    el.classList.remove('active');
    if (onUp) onUp(el);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
}

// Drag-to-aim FIRE button (aim & pull down recoil while shooting)
const fireBtn = document.getElementById('btn-fire');
const firePtr = { id: null, lx: 0, ly: 0 };
fireBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (firePtr.id !== null) return;
  firePtr.id = e.pointerId;
  firePtr.lx = e.clientX;
  firePtr.ly = e.clientY;
  fireBtn.setPointerCapture(e.pointerId);
  fireBtn.classList.add('active');
  firing = true;
  if (!player.auto) tryFire();
});
fireBtn.addEventListener('pointermove', e => {
  if (e.pointerId !== firePtr.id || !deployed) return;
  e.preventDefault(); e.stopPropagation();
  const sens = player.ads ? 0.0022 : 0.0042;
  player.yaw -= (e.clientX - firePtr.lx) * sens;
  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - (e.clientY - firePtr.ly) * sens));
  firePtr.lx = e.clientX;
  firePtr.ly = e.clientY;
});
function endFire(e) {
  if (e.pointerId !== firePtr.id) return;
  e.stopPropagation();
  firePtr.id = null;
  firing = false;
  fireBtn.classList.remove('active');
}
fireBtn.addEventListener('pointerup', endFire);
fireBtn.addEventListener('pointercancel', endFire);

bindBtn('btn-ads', el => {
  player.ads = !player.ads;
  if (player.ads) player.sprint = false;
  el.classList.toggle('toggled', player.ads);
});

bindBtn('btn-reload', () => startReload());

bindBtn('btn-stance', () => {
  player.stance = (player.stance + 1) % 3;
  if (player.stance > 0) player.sprint = false;
  stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance];
});

bindBtn('btn-jump', () => {
  if (player.stance > 0) {
    player.stance = 0;
    stanceEl.textContent = 'STAND';
  } else if (player.grounded) {
    player.vy = 5.4;
    player.grounded = false;
  }
});

bindBtn('btn-sprint', el => {
  player.sprint = !player.sprint;
  if (player.sprint) {
    player.stance = 0;
    player.ads = false;
    stanceEl.textContent = 'STAND';
    document.getElementById('btn-ads').classList.remove('toggled');
     setLean(0);
  }
  el.classList.toggle('toggled', player.sprint);
});

const leanLBtn = document.getElementById('btn-lean-l');
const leanRBtn = document.getElementById('btn-lean-r');
function setLean(dir) {
  player.leanTarget = (player.leanTarget === dir) ? 0 : dir;
  leanLBtn.classList.toggle('toggled', player.leanTarget === -1);
  leanRBtn.classList.toggle('toggled', player.leanTarget === 1);
}
bindBtn('btn-lean-l', () => setLean(-1));
bindBtn('btn-lean-r', () => setLean(1));

modeBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  player.auto = !player.auto;
  modeBtn.textContent = player.auto ? 'AUTO' : 'SEMI';
  showToast(player.auto ? 'FIRE MODE: AUTO' : 'FIRE MODE: SEMI');
});

document.getElementById('menu-btn').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  deployed = false;
  firing = false;
  hudEl.style.display = 'none';
  deployEl.style.display = 'flex';
});

// Deploy Menu Controls
document.getElementById('btn-res').addEventListener('click', e => {
  renderWidth = renderWidth === 960 ? 1280 : 960;
  e.target.textContent = renderWidth === 960 ? 'RES: 540P' : 'RES: 720P';
  applyResolution();
});
document.getElementById('btn-fps').addEventListener('click', e => {
  targetFps = targetFps === 30 ? 60 : 30;
  e.target.textContent = 'FPS: ' + targetFps;
});
document.getElementById('btn-sfx').addEventListener('click', e => {
  muted = !muted;
  audio.setMuted(muted);
  e.target.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
});
document.getElementById('btn-deploy').addEventListener('click', () => {
  audio.init();
  audio.setMuted(muted);
  deployed = true;
  deployEl.style.display = 'none';
  hudEl.style.display = 'block';
  showToast('SECTOR 04 // TEST RANGE LIVE');
});

// Minimal keyboard convenience for Chromebook testing
window.addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyR') startReload(); });
window.addEventListener('keyup', e => { keys[e.code] = false; });

// --- Reload & Ballistics ---
function startReload() {
  if (player.reloadTimer > 0 || player.ammo >= player.magSize || player.reserve <= 0) return;
  player.reloadTimer = 1.65;
  player.reloadStage = 0;
  player.ads = false;
  document.getElementById('btn-ads').classList.remove('toggled');
  audio.playReload(0);
  showToast('RELOADING...');
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

function tryFire() {
  if (!deployed || player.reloadTimer > 0 || player.fireCd > 0) return;
  if (player.ammo <= 0) { startReload(); return; }

  player.ammo--;
  player.fireCd = 0.105; // ~570 RPM
  player.sprint = false;
  document.getElementById('btn-sprint').classList.remove('toggled');

  const spread = player.ads ? 0.0028 : (player.stance === 2 ? 0.012 : 0.024);
  camera.getWorldDirection(_fwd);
  _fwd.x += (Math.random() - 0.5) * spread;
  _fwd.y += (Math.random() - 0.5) * spread;
  _fwd.z += (Math.random() - 0.5) * spread;
  _fwd.normalize();

  const b = bullets.find(o => !o.active);
  if (b) {
    b.active = true;
    b.life = 2.0;
    b.pos.copy(camera.position).addScaledVector(_fwd, 0.7);
    b.vel.copy(_fwd).multiplyScalar(320); // tuned milsim tracer speed for clear drop at 150m
    b.mesh.position.copy(b.pos);
    b.mesh.lookAt(b.pos.clone().add(b.vel));
    b.mesh.visible = true;
  }

  // Recoil & muzzle flash
  const stab = player.stance === 2 ? 0.45 : (player.stance === 1 ? 0.72 : 1.0);
  player.recoilPitch += (0.013 + Math.random() * 0.006) * stab * (player.ads ? 0.78 : 1.0);
  player.yaw += (Math.random() - 0.5) * 0.006 * stab;
  player.recoilKick = 1.0;
  player.flashTimer = 0.045;
  flashMesh.visible = true;
  flashMesh.rotation.z = Math.random() * Math.PI;
  audio.playShot();
  ammoEl.textContent = player.ammo + ' / ' + player.reserve;
}

// --- Simple AABB Circle Collision ---
function resolveCollisions(x, z, footY, rad) {
  let nx = Math.max(-185, Math.min(185, x));
  let nz = Math.max(-185, Math.min(185, z));
  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (footY > c.maxY - 0.1 || footY + 1.4 < c.minY) continue;
    const cx = Math.max(c.minX, Math.min(nx, c.maxX));
    const cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
    const dx = nx - cx, dz = nz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < rad * rad) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        nx += (dx / d) * (rad - d);
        nz += (dz / d) * (rad - d);
      } else {
        nz = c.maxZ + rad;
      }
    }
  }
  return [nx, nz];
}

// --- Main Loop with Frame Pacer ---
let lastTime = performance.now();
let lastFrame = performance.now();
let fpsFrames = 0, fpsClock = 0, simTime = 0;
let distantTimer = 6.5;

function animate(now) {
  requestAnimationFrame(animate);
  const minMs = (1000 / targetFps) - 1.5;
  if (now - lastFrame < minMs) return;
  lastFrame = now;

  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  simTime += dt;

  fpsFrames++;
  fpsClock += dt;
  if (fpsClock >= 0.5) {
    fpsEl.textContent = Math.round(fpsFrames / fpsClock) + ' FPS';
    fpsFrames = 0; fpsClock = 0;
  }

  world.updateWorld(simTime, dt);

  // Subtle distant conflict ambience
  if (deployed) {
    distantTimer -= dt;
    if (distantTimer <= 0) {
      audio.playDistantPop();
      distantTimer = 5 + Math.random() * 9;
    }
  }

  // Cinematic ridge orbit on Deploy Screen
  if (!deployed) {
    const a = simTime * 0.14;
    const cx = Math.sin(a) * 26;
    const cz = -12 + Math.cos(a) * 18;
    camera.position.set(cx, getTerrainHeight(cx, cz) + 7.5, cz);
    camera.lookAt(-1, getTerrainHeight(-1, -30) + 1.4, -30);
    rifle.visible = false;
    renderer.render(scene, camera);
    return;
  }
  rifle.visible = true;

  // --- Player Movement ---
  let mx = joy.x, my = joy.y;
  if (keys['KeyW']) my -= 1;
  if (keys['KeyS']) my += 1;
  if (keys['KeyA']) mx -= 1;
  if (keys['KeyD']) mx += 1;
  const mLen = Math.hypot(mx, my);
  if (mLen > 1) { mx /= mLen; my /= mLen; }

  const moving = mLen > 0.12;
  const pushFar = joy.id !== null && my < -0.80 && mLen > 0.85;
  const canAutoSprint = pushFar && player.stance === 0 && !player.ads && !firing && player.fireCd <= 0 && player.reloadTimer <= 0 && player.stamina >= 12;

  if (!player.sprint && canAutoSprint) {
    player.sprint = true;
    setLean(0);
  } else if (player.sprint && (!moving || my > -0.55 || player.stance > 0 || player.ads || firing || player.reloadTimer > 0 || player.stamina < 4)) {
    player.sprint = false;
  }
  document.getElementById('btn-sprint').classList.toggle('toggled', player.sprint);
  joyKnob.style.background = player.sprint ? 'rgba(130, 162, 102, 0.72)' : 'rgba(192, 204, 175, 0.42)';

  if (player.sprint) player.stamina = Math.max(0, player.stamina - 18 * dt);
  else player.stamina = Math.min(100, player.stamina + (moving ? 9 : 16) * dt);
  staminaWrap.style.opacity = player.stamina < 99 ? '1' : '0';
  staminaFill.style.width = player.stamina + '%';

  let spd = player.stance === 2 ? 0.95 : (player.stance === 1 ? 2.05 : 3.7);
  if (player.sprint) spd = 6.2;
  else if (player.ads) spd *= 0.56;

  const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
  const dx = (-sinY * (-my) + cosY * mx) * spd * dt;
  const dz = (-cosY * (-my) - sinY * mx) * spd * dt;
  [player.x, player.z] = resolveCollisions(player.x + dx, player.z + dz, player.y, 0.42);

  // Gravity & terrain follow
  const groundY = getTerrainHeight(player.x, player.z);
  player.vy -= 16.5 * dt;
  player.y += player.vy * dt;
  if (player.y <= groundY) {
    player.y = groundY;
    player.vy = 0;
    player.grounded = true;
  }

  // Footstep cadence
  if (moving && player.grounded) {
    player.stepDist += Math.hypot(dx, dz);
    const stepLen = player.sprint ? 2.3 : (player.stance === 2 ? 1.1 : 1.75);
    if (player.stepDist >= stepLen) {
      player.stepDist = 0;
      audio.playStep(player.sprint, player.stance > 0);
    }
    player.bobPhase += dt * (player.sprint ? 12.5 : (player.stance === 2 ? 4.5 : 8.5));
  }

  // Eye height, lean, recoil recovery
  const targetEye = [1.65, 1.05, 0.42][player.stance];
  player.curEye += (targetEye - player.curEye) * Math.min(1, dt * 10);
  player.lean += (player.leanTarget - player.lean) * Math.min(1, dt * 10);
  player.recoilPitch *= Math.pow(0.015, dt);
  player.recoilKick = Math.max(0, player.recoilKick - dt * 10);

  const bobAmt = moving && player.grounded && !player.ads ? (player.sprint ? 0.055 : 0.028) : 0;
  const [camX, camZ] = resolveCollisions(
    player.x + cosY * player.lean * 0.42,
    player.z - sinY * player.lean * 0.42,
    player.y, 0.16
  );
  camera.position.set(camX, player.y + player.curEye + Math.sin(player.bobPhase) * bobAmt, camZ);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch + player.recoilPitch;
  camera.rotation.z = -player.lean * 0.11;

  // --- ADS & Weapon Sway / Reload Anim ---
  const targetAds = player.ads && player.reloadTimer <= 0 ? 1 : 0;
  player.adsAmt += (targetAds - player.adsAmt) * Math.min(1, dt * 13);
  const tgtFov = 68 - player.adsAmt * 23;
  if (Math.abs(camera.fov - tgtFov) > 0.05) {
    camera.fov = tgtFov;
    camera.updateProjectionMatrix();
  }
  crosshair.style.opacity = player.adsAmt > 0.55 ? '0' : '0.85';
  crosshair.style.transform = `translate(-50%, -50%) scale(${1 + (moving ? 0.25 : 0) + player.recoilKick * 0.35})`;

  const exh = (100 - player.stamina) / 100;
  const swayMul = (player.stance === 2 ? 0.25 : (player.stance === 1 ? 0.55 : 1.0)) * (1 + exh * 1.4);
  const swayX = Math.sin(simTime * 1.35) * 0.0022 * swayMul * (player.ads ? 0.45 : 1);
  const swayY = Math.cos(simTime * 2.1) * 0.0028 * swayMul * (player.ads ? 0.45 : 1);

  const rx = THREE.MathUtils.lerp(0.19, 0.0, player.adsAmt) + swayX;
  const ry = THREE.MathUtils.lerp(-0.185, -0.068, player.adsAmt) + swayY - (player.sprint ? 0.045 : 0);
  const rz = THREE.MathUtils.lerp(-0.34, -0.24, player.adsAmt) + player.recoilKick * 0.042;

  rifle.position.set(rx, ry, rz);
  rifle.rotation.set(
    player.recoilKick * 0.06 - (player.sprint ? 0.22 : 0) + (player.reloadTimer > 0 ? 0.38 : 0),
    player.sprint ? 0.28 : 0,
    player.reloadTimer > 0 ? -0.35 : 0
  );

  // Reload stages
  if (player.reloadTimer > 0) {
    player.reloadTimer -= dt;
    magMesh.position.y = -0.095 - (player.reloadTimer > 0.55 && player.reloadTimer < 1.25 ? 0.14 : 0);
    if (player.reloadStage === 0 && player.reloadTimer < 0.95) {
      audio.playReload(1); player.reloadStage = 1;
    } else if (player.reloadStage === 1 && player.reloadTimer < 0.32) {
      audio.playReload(2); player.reloadStage = 2;
    }
    if (player.reloadTimer <= 0) {
      const need = player.magSize - player.ammo;
      const take = Math.min(need, player.reserve);
      player.ammo += take; player.reserve -= take;
      magMesh.position.y = -0.095;
      ammoEl.textContent = player.ammo + ' / ' + player.reserve;
    }
  }

  // Firing
  if (player.fireCd > 0) player.fireCd -= dt;
  if (firing && player.auto) tryFire();
  if (player.flashTimer > 0) {
    player.flashTimer -= dt;
    if (player.flashTimer <= 0) flashMesh.visible = false;
  }

  // --- Ballistics Simulation (gravity drop + collisions) ---
  for (const b of bullets) {
    if (!b.active) continue;
    b.life -= dt;
    if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }

    const prevX = b.pos.x, prevY = b.pos.y, prevZ = b.pos.z;
    b.vel.y -= 9.81 * dt;
    b.pos.addScaledVector(b.vel, dt);
    b.mesh.position.copy(b.pos);

    let hit = false;
    // Check targets along step segment
    for (const tg of world.targets) {
      if (tg.downTimer > 0) continue;
      for (let s = 0.25; s <= 1.0; s += 0.25) {
        const sx = prevX + (b.pos.x - prevX) * s;
        const sy = prevY + (b.pos.y - prevY) * s;
        const sz = prevZ + (b.pos.z - prevZ) * s;
        if (Math.hypot(sx - tg.x, sz - tg.z) < tg.radius && sy >= tg.y && sy <= tg.y + tg.height) {
          const dist = Math.round(Math.hypot(tg.x - player.x, tg.z - player.z));
          tg.downTimer = 3.2;
          audio.playTargetHit(dist);
          spawnPuff(sx, sy, sz, true);
          player.hitTimer = 0.16;
          hitmark.style.opacity = '0.9';
          showToast('TARGET HIT — ' + dist + 'm');
          hit = true;
          break;
        }
      }
      if (hit) break;
    }

    // Check terrain
    if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) {
      const dist = Math.hypot(b.pos.x - player.x, b.pos.z - player.z);
      spawnPuff(b.pos.x, getTerrainHeight(b.pos.x, b.pos.z) + 0.1, b.pos.z, false);
      audio.playImpact(false, dist);
      hit = true;
    }

    // Check solid cover AABBs
    if (!hit) {
      for (const c of world.colliders) {
        if (b.pos.x >= c.minX && b.pos.x <= c.maxX &&
            b.pos.z >= c.minZ && b.pos.z <= c.maxZ &&
            b.pos.y >= c.minY && b.pos.y <= c.maxY) {
          const dist = Math.hypot(b.pos.x - player.x, b.pos.z - player.z);
          spawnPuff(b.pos.x, b.pos.y, b.pos.z, c.hard);
          audio.playImpact(c.hard, dist);
          hit = true;
          break;
        }
      }
    }

    if (hit) { b.active = false; b.mesh.visible = false; }
  }

  // Update impact puffs
  for (const p of puffs) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
    const t = 1 - p.life / p.maxLife;
    p.mesh.scale.setScalar(0.5 + t * 2.1);
    p.mesh.material.opacity = (1 - t) * 0.65;
  }

  // Hitmarker & toast fade
  if (player.hitTimer > 0) {
    player.hitTimer -= dt;
    if (player.hitTimer <= 0) hitmark.style.opacity = '0';
  }
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toastEl.style.opacity = '0';
  }

  // Compass bearing (0=N, 90=E, 180=S, 270=W)
  const deg = ((-player.yaw * 180 / Math.PI) % 360 + 360) % 360;
  headingEl.textContent = String(Math.round(deg)).padStart(3, '0') + '°';
  const shift = -((deg + 360) * 3 - 130); // keep tape centered inside 260px window
  compassStrip.style.transform = `translateX(${shift}px)`;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
