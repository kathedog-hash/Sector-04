import * as THREE from 'three';
import { buildWorld, getTerrainHeight, getWalkHeight, WORLD_HALF } from './world.js';
import { TacticalAudio } from './audio.js';
import { SquadManager } from './squad.js';
import { VehicleManager } from './vehicles.js';
import { installCinematicGraphics } from './cinematic.js';

const canvas = document.getElementById('game');
const deployEl = document.getElementById('deploy');
const kiaEl = document.getElementById('kia');
const tmapEl = document.getElementById('tmap');
const tmapCanvas = document.getElementById('tmap-canvas');
const tmapCtx = tmapCanvas.getContext('2d');
const hudEl = document.getElementById('hud');
const infControls = document.getElementById('inf-controls');
const vehHud = document.getElementById('veh-hud');
const vehPrompt = document.getElementById('veh-prompt');
const doorPrompt = document.getElementById('door-prompt');
const vehScope = document.getElementById('veh-scope');
const vehNameEl = document.getElementById('veh-name');
const vehSpeedEl = document.getElementById('veh-speed');
const vehSubEl = document.getElementById('veh-sub');
const vehFuelEl = document.getElementById('veh-fuel');
const vehWpnEl = document.getElementById('veh-wpn');
const vehReloadEl = document.getElementById('veh-reload');
const vehFireBtn = document.getElementById('btn-v-fire');
const vehRepairBtn = document.getElementById('btn-v-repair');
const vehLightsBtn = document.getElementById('btn-v-lights');
const compassStrip = document.getElementById('compass-strip');
const headingEl = document.getElementById('compass-needle');
const capBar = document.getElementById('cap-bar');
const capLabel = document.getElementById('cap-label');
const sqdInfoEl = document.getElementById('sqd-info');
const fpsEl = document.getElementById('fps');
const resEl = document.getElementById('res-info');
const ammoEl = document.getElementById('ammo');
const stanceEl = document.getElementById('stance');
const modeBtn = document.getElementById('mode-btn');
const hpFill = document.getElementById('hp-fill');
const staminaFill = document.getElementById('stamina-fill');
const staminaWrap = document.getElementById('stamina-wrap');
const crosshair = document.getElementById('crosshair');
const hitmark = document.getElementById('hitmark');
const toastEl = document.getElementById('toast');
const joyKnob = document.getElementById('joy-knob');
const supEl = document.getElementById('suppression');
const hurtEl = document.getElementById('hurt');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'default' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd2c8b0);
scene.fog = new THREE.FogExp2(0xd2c8b0, 0.0028);

const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.05, 580);
scene.add(camera);
scene.add(new THREE.HemisphereLight(0xb8cbe0, 0x6e5f47, 1.02));
const sun = new THREE.DirectionalLight(0xfff0d0, 1.50);
sun.position.set(-140, 76, 65);
sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.04;
sun.shadow.camera.left = -42; sun.shadow.camera.right = 42; sun.shadow.camera.top = 42; sun.shadow.camera.bottom = -42;
sun.shadow.camera.near = 20; sun.shadow.camera.far = 220;
scene.add(sun, sun.target);

const world = buildWorld(scene);
const audio = new TacticalAudio();

// Continuous Ray-AABB Slab intersection (100% immune to high-speed bullet tunnelling!)
function intersectRayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0.0, tmax = 1.0;
  let normX = 0, normY = 0, normZ = 0;

  // X slab
  if (Math.abs(dx) < 1e-6) {
    if (p0x < minX || p0x > maxX) return null;
  } else {
    const ood = 1.0 / dx;
    let t1 = (minX - p0x) * ood, t2 = (maxX - p0x) * ood;
    let n1 = -1, n2 = 1;
    if (t1 > t2) { let s = t1; t1 = t2; t2 = s; n1 = 1; n2 = -1; }
    if (t1 > tmin) { tmin = t1; normX = n1; normY = 0; normZ = 0; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  // Y slab
  if (Math.abs(dy) < 1e-6) {
    if (p0y < minY || p0y > maxY) return null;
  } else {
    const ood = 1.0 / dy;
    let t1 = (minY - p0y) * ood, t2 = (maxY - p0y) * ood;
    let n1 = -1, n2 = 1;
    if (t1 > t2) { let s = t1; t1 = t2; t2 = s; n1 = 1; n2 = -1; }
    if (t1 > tmin) { tmin = t1; normX = 0; normY = n1; normZ = 0; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  // Z slab
  if (Math.abs(dz) < 1e-6) {
    if (p0z < minZ || p0z > maxZ) return null;
  } else {
    const ood = 1.0 / dz;
    let t1 = (minZ - p0z) * ood, t2 = (maxZ - p0z) * ood;
    let n1 = -1, n2 = 1;
    if (t1 > t2) { let s = t1; t1 = t2; t2 = s; n1 = 1; n2 = -1; }
    if (t1 > tmin) { tmin = t1; normX = 0; normY = 0; normZ = n1; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (tmin < 0 || tmin > 1) return null;
  return {
    t: tmin,
    x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin,
    nx: normX, ny: normY, nz: normZ
  };
}

// 40-hole pooled bullet impact craters on walls (visible dark bullet marks like Squad!)
const bulletHoles = [];
const bHoleGeo = new THREE.PlaneGeometry(0.18, 0.18);
for (let i = 0; i < 40; i++) {
  const m = new THREE.Mesh(bHoleGeo, world.arch.mat.bulletHole);
  m.visible = false; scene.add(m);
  bulletHoles.push({ mesh: m, life: 0 });
}
let bHoleIdx = 0;

function spawnBulletHole(x, y, z, nx, ny, nz) {
  const h = bulletHoles[bHoleIdx];
  bHoleIdx = (bHoleIdx + 1) % bulletHoles.length;
  h.mesh.position.set(x + nx * 0.015, y + ny * 0.015, z + nz * 0.015);
  if (Math.abs(ny) > 0.9) h.mesh.rotation.set(-Math.PI * 0.5 * Math.sign(ny), 0, 0);
  else { h.mesh.rotation.order = 'YXZ'; h.mesh.rotation.y = Math.atan2(nx, nz); h.mesh.rotation.x = -Math.asin(Math.max(-1, Math.min(1, ny))); }
  h.mesh.visible = true; h.life = 25.0;
}

function getPlayerSurfaceY(x, z, curY) {
  const wh = getWalkHeight(x, z);
  const fh = world.getFloorHeight ? world.getFloorHeight(x, z, curY) : 1.2;
  return fh > 1.25 ? Math.max(wh, fh) : wh;
}

function playDoorSfx(kind, opening) {
  const ctx = audio.ctx; if (!ctx || audio.muted) return;
  const t = ctx.currentTime;
  if (kind === 'hinge') {
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(opening ? 190 : 260, t); o.frequency.exponentialRampToValueAtTime(opening ? 120 : 140, t + 0.14);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.18);
  } else if (audio.noiseBuf) {
    const s = ctx.createBufferSource(); s.buffer = audio.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'hangar' ? 140 : 260; bp.Q.value = 1.2;
    const dur = kind === 'hangar' ? 1.1 : 0.6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + dur + 0.05);
  }
}

function playGlassShatter() {
  const ctx = audio.ctx, buf = audio.noiseBuf; if (!ctx || !buf || audio.muted) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  s.connect(hp); hp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.24);
}

let deployed = false, mapOpen = false, mapZoom4k = false, simTime = 0, toastTimer = 0;
let lastHitTime = -20, supHoldTimer = 0, supVisual = 0, lastSupQ = -1;
let nearbyVeh = null, nearbyDoor = null, activeLadder = null;

// Squad recoil accumulation state (player has to drag down to control their weapon!)
let burstShots = 0;
let recoilRecoveryPitch = 0;

const player = {
  x: 0, y: getWalkHeight(0, 0), z: 0, vy: 0, grounded: true,
  yaw: 0, pitch: 0, stance: 0, curEye: 1.65, lean: 0, leanTarget: 0,
  sprint: false, stamina: 100, hp: 100, alive: true, suppression: 0,
  ads: false, adsAmt: 0, auto: true, ammo: 30, magSize: 30, reserve: 150,
  reloadTimer: 0, reloadStage: 0, fireCd: 0, recoilPitch: 0, recoilKick: 0,
  stepDist: 0, bobPhase: 0, flashTimer: 0, hitTimer: 0, hurtFlash: 0
};

function showToast(msg) { toastEl.textContent = msg; toastEl.style.opacity = '1'; toastTimer = 2.0; }

function damagePlayer(dmg) {
  if (!player.alive) return;
  player.hp = Math.max(0, player.hp - dmg);
  player.hurtFlash = 0.65; player.recoilPitch += 0.024;
  player.suppression = Math.min(1, player.suppression + 0.55);
  supHoldTimer = Math.max(supHoldTimer, 2.4); lastHitTime = simTime;
  audio.playImpact(true, 1.5);
  if (player.hp <= 0) {
    player.alive = false; firing = false; vehFiring = false; firePtr.id = null; vFirePtr.id = null;
    fireBtn.classList.remove('active'); vehFireBtn.classList.remove('active');
    if (vehicles.active) vehicles.exit(player);
    syncModeHud(); kiaEl.style.display = 'flex';
  }
}

const squad = new SquadManager(scene, world, audio, {
  onToast: showToast, onPlayerHit: damagePlayer,
  onPlayerSuppress: amt => {
    player.suppression = Math.min(1, player.suppression + amt);
    supHoldTimer = Math.max(supHoldTimer, 1.35 + player.suppression * 1.4);
    player.recoilPitch += (Math.random() - 0.5) * 0.012;
  }
});

const vehicles = new VehicleManager(scene, world, audio, squad, { onToast: showToast, onPlayerHit: damagePlayer });
squad.vehicles = vehicles;

const cinematic = installCinematicGraphics(scene, renderer, sun);

function syncModeHud() {
  const inV = !!vehicles.active;
  infControls.style.display = inV ? 'none' : 'block';
  vehHud.style.display = inV ? 'block' : 'none';
  modeBtn.style.display = inV ? 'none' : 'inline-block';
  if (inV) vehPrompt.style.display = 'none'; else vehScope.style.display = 'none';
}

const GFX_ORDER = ['LOW', 'MED', 'HIGH'];
let gfxIdx = 1, renderWidth = 960, targetFps = 30, muted = false;
function applyResolution() {
  const vw = window.innerWidth, vh = window.innerHeight, aspect = vw / Math.max(1, vh);
  const w = Math.min(vw * (window.devicePixelRatio || 1), renderWidth), h = Math.round(w / aspect);
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w), h, false);
  camera.aspect = aspect; camera.updateProjectionMatrix();
  resEl.textContent = Math.round(w) + 'x' + h;
}
function applyGraphicsPreset(idx) {
  gfxIdx = idx; const mode = GFX_ORDER[gfxIdx];
  if (mode === 'LOW') { camera.far = 560; scene.fog.density = 0.0040; renderWidth = 800; renderer.shadowMap.enabled = false; sun.castShadow = false; }
  else if (mode === 'MED') { camera.far = 580; scene.fog.density = 0.0028; renderWidth = 960; renderer.shadowMap.enabled = false; sun.castShadow = false; }
  else { camera.far = 640; scene.fog.density = 0.0022; renderWidth = 1280; sun.castShadow = true; renderer.shadowMap.enabled = true; }
  cinematic.setEnabled(mode === 'HIGH');
  document.getElementById('btn-gfx').textContent = 'GFX: ' + mode;
  document.getElementById('btn-res').textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : '450P'));
  applyResolution();
}
applyGraphicsPreset(1);
window.addEventListener('resize', applyResolution);
window.addEventListener('orientationchange', () => setTimeout(applyResolution, 150));

const compassLabels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
for (let d = 0; d <= 720; d += 15) {
  const norm = d % 360, tick = document.createElement('div');
  tick.className = 'c-tick' + (norm % 45 === 0 ? ' major' : ''); tick.style.left = (d * 3) + 'px';
  const lbl = compassLabels[norm] || (norm % 30 === 0 ? String(norm) : '');
  if (lbl) tick.textContent = lbl; compassStrip.appendChild(tick);
}

// --- High-Detail Mk-04 Carbine Viewmodel + Crisp Holographic Optic ---
function makeGunMetalMat(base = '#242727', shin = 48) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const ctx = cv.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) { ctx.fillStyle = i % 3 === 0 ? 'rgba(145,152,148,0.12)' : 'rgba(8,10,10,0.22)'; ctx.fillRect((i * 29) % 128, (i * 53) % 128, i % 7 === 0 ? 6 : 2, 1); }
  ctx.strokeStyle = 'rgba(155,160,152,0.16)'; ctx.lineWidth = 1.5; ctx.strokeRect(2, 2, 124, 124);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.008, specular: 0x626865, shininess: shin });
}
function makeRibbedHandguardMat() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#1c1e1c'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) { ctx.fillStyle = '#363a35'; ctx.fillRect(0, y, 128, 3); ctx.fillStyle = '#0d0f0d'; ctx.fillRect(0, y + 4, 128, 3); }
  ctx.fillStyle = 'rgba(110,102,82,0.16)'; ctx.fillRect(0, 100, 128, 28);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.018, specular: 0x3b3f3a, shininess: 18 });
}
function makeRailToothMat() {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#242725'; ctx.fillRect(0, 0, 32, 128);
  for (let y = 0; y < 128; y += 12) { ctx.fillStyle = '#0e100f'; ctx.fillRect(0, y, 32, 5); ctx.fillStyle = '#404542'; ctx.fillRect(0, y + 5, 32, 2); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: 0.02, specular: 0x525754, shininess: 38 });
}
function makeSleeveMat() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#5c543e'; ctx.fillRect(0, 0, 128, 128);
  const cols = ['#3f3a2a', '#7c6d51', '#2e2c22', '#685e47'];
  for (let i = 0; i < 48; i++) { ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.78; ctx.beginPath(); ctx.ellipse((i * 37) % 128, (i * 59) % 128, 16, 6, i * 0.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 0.16; ctx.fillStyle = '#000'; for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 1);
  ctx.globalAlpha = 1; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: tex });
}

const rifle = new THREE.Group();
const rGun = makeGunMetalMat('#222525', 48), rDark = makeGunMetalMat('#181a19', 32), rRib = makeRibbedHandguardMat();
const rRail = makeRailToothMat(), rPoly = new THREE.MeshPhongMaterial({ color: 0x2a2b25, specular: 0x2d2e28, shininess: 12 });
const rTan = new THREE.MeshPhongMaterial({ color: 0x6b5f48, specular: 0x353024, shininess: 14 });
const rSleeve = makeSleeveMat(), rGlove = new THREE.MeshLambertMaterial({ color: 0x2e2a23 }), rGlovePad = new THREE.MeshLambertMaterial({ color: 0x453e32 });
const rBrass = new THREE.MeshBasicMaterial({ color: 0x8e7c4e });
const rOpticGlass = new THREE.MeshPhongMaterial({ color: 0x203b48, specular: 0x88b4cc, shininess: 90, transparent: true, opacity: 0.18, depthWrite: false });

function rPart(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); rifle.add(m); return m; }
rPart(new THREE.BoxGeometry(0.042, 0.046, 0.235), rGun, 0, -0.008, 0.005);
rPart(new THREE.CylinderGeometry(0.020, 0.021, 0.23, 10), rGun, 0, 0.014, 0.005, Math.PI / 2);
rPart(new THREE.BoxGeometry(0.044, 0.032, 0.072), rGun, 0, -0.032, -0.055);
rPart(new THREE.BoxGeometry(0.010, 0.020, 0.068), rBrass, 0.022, 0.010, -0.01);
rPart(new THREE.BoxGeometry(0.016, 0.022, 0.026), rGun, 0.024, 0.012, 0.052);
rPart(new THREE.CylinderGeometry(0.007, 0.008, 0.036, 6), rGun, 0.025, 0.012, 0.092, Math.PI / 2);
rPart(new THREE.BoxGeometry(0.028, 0.012, 0.028), rDark, 0, 0.025, 0.118);
rPart(new THREE.BoxGeometry(0.008, 0.006, 0.034), rDark, 0, -0.042, 0.042);
rPart(new THREE.BoxGeometry(0.005, 0.020, 0.006), rDark, 0, -0.030, 0.042, 0.32);
rPart(new THREE.BoxGeometry(0.028, 0.078, 0.040), rPoly, 0, -0.062, 0.072, -0.34);
rPart(new THREE.CylinderGeometry(0.027, 0.025, 0.030, 12), rDark, 0, 0.011, -0.125, Math.PI / 2);
rPart(new THREE.CylinderGeometry(0.024, 0.025, 0.245, 14), rRib, 0, 0.011, -0.262, Math.PI / 2);
rPart(new THREE.BoxGeometry(0.018, 0.008, 0.235), rRail, 0, 0.034, -0.258);
rPart(new THREE.BoxGeometry(0.018, 0.008, 0.220), rRail, 0, -0.014, -0.255);
rPart(new THREE.BoxGeometry(0.008, 0.016, 0.215), rRail, 0.025, 0.011, -0.255);
rPart(new THREE.BoxGeometry(0.008, 0.016, 0.215), rRail, -0.025, 0.011, -0.255);
rPart(new THREE.CylinderGeometry(0.013, 0.015, 0.068, 8), rTan, 0, -0.044, -0.26, 0.16);
rPart(new THREE.BoxGeometry(0.022, 0.018, 0.062), rTan, 0.036, 0.014, -0.29);
rPart(new THREE.CylinderGeometry(0.009, 0.010, 0.095, 8), rDark, 0.036, -0.004, -0.26, Math.PI / 2);
rPart(new THREE.CylinderGeometry(0.0085, 0.0105, 0.25, 8), rGun, 0, 0.012, -0.47, Math.PI / 2);
rPart(new THREE.CylinderGeometry(0.003, 0.003, 0.25, 6), rBrass, 0, 0.024, -0.26, Math.PI / 2);
rPart(new THREE.BoxGeometry(0.011, 0.048, 0.030), rDark, 0, 0.030, -0.405);
rPart(new THREE.BoxGeometry(0.0035, 0.018, 0.004), rDark, -0.006, 0.048, -0.405, 0, 0, -0.15);
rPart(new THREE.BoxGeometry(0.0035, 0.018, 0.004), rDark, 0.006, 0.048, -0.405, 0, 0, 0.15);
rPart(new THREE.BoxGeometry(0.0028, 0.016, 0.003), rDark, 0, 0.047, -0.405);
rPart(new THREE.CylinderGeometry(0.0125, 0.0105, 0.054, 8), rDark, 0, 0.012, -0.60, Math.PI / 2);
rPart(new THREE.CylinderGeometry(0.017, 0.017, 0.21, 10), rDark, 0, 0.010, 0.20, Math.PI / 2);
rPart(new THREE.BoxGeometry(0.040, 0.095, 0.165), rPoly, 0, -0.016, 0.26);
rPart(new THREE.BoxGeometry(0.048, 0.042, 0.145), rTan, 0, 0.006, 0.25);
const magMesh = rPart(new THREE.BoxGeometry(0.028, 0.148, 0.056), rRib, 0, -0.102, -0.055, 0.19);
rPart(new THREE.BoxGeometry(0.024, 0.008, 0.21), rRail, 0, 0.035, 0.005);
rPart(new THREE.BoxGeometry(0.044, 0.013, 0.082), rDark, 0, 0.042, 0.012);
rPart(new THREE.BoxGeometry(0.005, 0.036, 0.064), rGun, -0.021, 0.068, 0.012);
rPart(new THREE.BoxGeometry(0.005, 0.036, 0.064), rGun, 0.021, 0.068, 0.012);
rPart(new THREE.BoxGeometry(0.047, 0.005, 0.064), rGun, 0, 0.088, 0.012);
rPart(new THREE.CylinderGeometry(0.004, 0.004, 0.010, 8), rDark, 0.025, 0.064, 0.012, 0, 0, Math.PI / 2);
rPart(new THREE.PlaneGeometry(0.037, 0.034), rOpticGlass, 0, 0.068, -0.014);
rPart(new THREE.CircleGeometry(0.00058, 10), new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.90, depthWrite: false }), 0, 0.068, 0.010);
rPart(new THREE.RingGeometry(0.0042, 0.0048, 20), new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false }), 0, 0.068, 0.010);
rPart(new THREE.CylinderGeometry(0.038, 0.052, 0.34, 8), rSleeve, -0.108, -0.128, -0.105, 1.02, 0.56, -0.45);
rPart(new THREE.CylinderGeometry(0.039, 0.041, 0.025, 8), rGlovePad, -0.055, -0.068, -0.20, 1.02, 0.56, -0.45);
rPart(new THREE.BoxGeometry(0.046, 0.034, 0.082), rGlove, -0.016, -0.032, -0.258, 0, 0.14, 0.28);
rPart(new THREE.BoxGeometry(0.020, 0.018, 0.054), rGlovePad, -0.028, 0.004, -0.255, 0.22, -0.12, 0);
rPart(new THREE.BoxGeometry(0.042, 0.022, 0.068), rGlovePad, 0.012, -0.036, -0.255, 0, 0, -0.45);
rPart(new THREE.CylinderGeometry(0.036, 0.050, 0.28, 8), rSleeve, 0.095, -0.168, 0.195, 1.08, -0.35, 0.3);
rPart(new THREE.BoxGeometry(0.044, 0.068, 0.058), rGlove, 0.006, -0.068, 0.070, -0.28);
rPart(new THREE.BoxGeometry(0.018, 0.016, 0.040), rGlovePad, -0.016, -0.042, 0.058, -0.15);
const flashMesh = rPart(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: 0xffd584, transparent: true, opacity: 0.85 }), 0, 0.012, -0.66);
flashMesh.visible = false; camera.add(rifle);

// Visible high-speed ballistic tracers with glowing head!
const bullets = [], bulletGeo = new THREE.BoxGeometry(0.042, 0.042, 1.45), bulletMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8 });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(bulletGeo, bulletMat); m.visible = false; scene.add(m);
  bullets.push({ active: false, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 });
}
const puffs = [], puffGeo = new THREE.DodecahedronGeometry(0.24, 0);
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xa69d85, transparent: true, opacity: 0.65 }));
  m.visible = false; scene.add(m); puffs.push({ active: false, mesh: m, life: 0, maxLife: 0.45 });
}
function spawnPuff(x, y, z, hard, hexOverride = 0) {
  const p = puffs.find(o => !o.active) || puffs[0]; p.active = true; p.life = 0.45; p.mesh.visible = true;
  p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(0.55);
  p.mesh.material.color.setHex(hexOverride || (hard ? 0xd0cebe : 0x9c8864)); p.mesh.material.opacity = 0.76;
}

// --- Zoomable Iraq Tactical Map ---
function drawTacticalMap() {
  const W = tmapCanvas.width, H = tmapCanvas.height;
  const half = mapZoom4k ? WORLD_HALF : 520;
  const cxW = mapZoom4k ? 0 : Math.max(-(WORLD_HALF - half), Math.min(WORLD_HALF - half, player.x));
  const czW = mapZoom4k ? 0 : Math.max(-(WORLD_HALF - half), Math.min(WORLD_HALF - half, player.z));
  const scale = W / (half * 2), toMapX = wx => (wx - (cxW - half)) * scale, toMapZ = wz => (wz - (czW - half)) * scale;

  tmapCtx.fillStyle = '#332c20'; tmapCtx.fillRect(0, 0, W, H);
  tmapCtx.fillStyle = 'rgba(138,118,86,0.42)';
  tmapCtx.fillRect(toMapX(160), toMapZ(-135), 400 * scale, 355 * scale);
  for (const [tx, tz] of [[36, 440], [-620, -55], [36, -660]]) tmapCtx.fillRect(toMapX(tx - 48), toMapZ(tz - 42), 96 * scale, 84 * scale);

  const step = mapZoom4k ? 500 : 200;
  tmapCtx.strokeStyle = 'rgba(220,206,174,0.14)'; tmapCtx.lineWidth = 1;
  for (let g = -WORLD_HALF; g <= WORLD_HALF; g += step) {
    const gx = toMapX(g), gz = toMapZ(g);
    if (gx >= 0 && gx <= W) { tmapCtx.beginPath(); tmapCtx.moveTo(gx, 0); tmapCtx.lineTo(gx, H); tmapCtx.stroke(); }
    if (gz >= 0 && gz <= H) { tmapCtx.beginPath(); tmapCtx.moveTo(0, gz); tmapCtx.lineTo(W, gz); tmapCtx.stroke(); }
  }
  tmapCtx.strokeStyle = '#3f6470'; tmapCtx.lineWidth = Math.max(3, 28 * scale); tmapCtx.beginPath();
  for (let wx = -WORLD_HALF; wx <= WORLD_HALF; wx += 40) { const mx = toMapX(wx), mz = toMapZ(world.riverCenterZ(wx)); if (wx === -WORLD_HALF) tmapCtx.moveTo(mx, mz); else tmapCtx.lineTo(mx, mz); }
  tmapCtx.stroke();
  tmapCtx.fillStyle = '#3f6470'; tmapCtx.beginPath(); tmapCtx.arc(toMapX(140), toMapZ(80), Math.max(3, 32 * scale), 0, Math.PI * 2); tmapCtx.fill();

  for (const r of world.roads) {
    tmapCtx.strokeStyle = r[5] ? '#66635b' : '#9c8662'; tmapCtx.lineWidth = r[5] ? Math.max(1.5, r[4] * 2 * scale) : Math.max(1.0, r[4] * 1.6 * scale);
    tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(r[0]), toMapZ(r[1])); tmapCtx.lineTo(toMapX(r[2]), toMapZ(r[3])); tmapCtx.stroke();
  }
  tmapCtx.fillStyle = '#d4cbb2'; for (const b of world.bridges) tmapCtx.fillRect(toMapX(b.x) - 3, toMapZ(b.z) - 5, 6, 10);
  tmapCtx.fillStyle = '#47453f'; tmapCtx.fillRect(toMapX(-390), toMapZ(-354), Math.max(6, 210 * scale), Math.max(3, 18 * scale));

  tmapCtx.fillStyle = '#9ac47f'; tmapCtx.font = 'bold 10px monospace'; tmapCtx.textAlign = 'center';
  for (const [sx, sz] of world.supplySpots) tmapCtx.fillText('+', toMapX(sx), toMapZ(sz) + 3);
  tmapCtx.font = 'bold 8px monospace';
  for (const vm of vehicles.getMapMarkers()) {
    const mx = toMapX(vm.x), mz = toMapZ(vm.z);
    tmapCtx.fillStyle = vm.destroyed ? '#4a3d39' : (vm.active ? '#f0dfb4' : '#b8c9a0'); tmapCtx.fillRect(mx - 4, mz - 4, 8, 8);
    tmapCtx.fillStyle = '#141814'; tmapCtx.fillText(vm.code, mx, mz + 3);
  }
  const ms = squad.getMapState();
  for (const st of ms.sectors) {
    const mx = toMapX(st.x), mz = toMapZ(st.z);
    tmapCtx.fillStyle = st.contested ? '#c7a44a' : (st.owner === 1 ? '#4b7ca1' : (st.owner === -1 ? '#964035' : '#9a947c'));
    tmapCtx.beginPath(); tmapCtx.arc(mx, mz, mapZoom4k ? 4.5 : 7, 0, Math.PI * 2); tmapCtx.fill();
    tmapCtx.strokeStyle = '#f2ebda'; tmapCtx.lineWidth = 1; tmapCtx.stroke();
    tmapCtx.fillStyle = '#f5efe0'; tmapCtx.font = 'bold 8px monospace';
    tmapCtx.fillText(mapZoom4k ? st.id : st.id + ' ' + st.name, mx, mz - (mapZoom4k ? 7 : 10));
  }
  tmapCtx.fillStyle = '#d96b52'; for (const ct of ms.contacts) tmapCtx.fillRect(toMapX(ct.x) - 2, toMapZ(ct.z) - 2, 4, 4);
  tmapCtx.fillStyle = '#87c9f0'; for (const f of ms.friends) { if (!f.alive) continue; tmapCtx.beginPath(); tmapCtx.arc(toMapX(f.x), toMapZ(f.z), 3, 0, Math.PI * 2); tmapCtx.fill(); }
  tmapCtx.save(); tmapCtx.translate(toMapX(player.x), toMapZ(player.z)); tmapCtx.rotate(-player.yaw);
  tmapCtx.fillStyle = '#f8f4e8'; tmapCtx.beginPath(); tmapCtx.moveTo(0, -6); tmapCtx.lineTo(4, 5); tmapCtx.lineTo(-4, 5); tmapCtx.closePath(); tmapCtx.fill(); tmapCtx.restore();

  tmapCtx.fillStyle = 'rgba(18,15,10,0.78)'; tmapCtx.fillRect(4, H - 18, W - 8, 15);
  tmapCtx.fillStyle = '#e8dcc0'; tmapCtx.font = 'bold 9px monospace'; tmapCtx.textAlign = 'left';
  tmapCtx.fillText((mapZoom4k ? 'VIEW: 4KM FULL' : 'VIEW: 1KM AO') + '  (TAP MAP TO ZOOM)', 8, H - 7);
  tmapCtx.textAlign = 'right'; tmapCtx.fillText(Math.round(player.x) + ',' + Math.round(-player.z), W - 8, H - 7);
}
tmapCanvas.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mapZoom4k = !mapZoom4k; drawTacticalMap(); });

// --- Input State ---
const joy = { id: null, sx: 0, sy: 0, x: 0, y: 0 }, look = { id: null, lx: 0, ly: 0 };
let firing = false, vehFiring = false; const keys = {};

const joyZone = document.getElementById('joy-zone');
joyZone.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (joy.id !== null) return;
  joy.id = e.pointerId; joyZone.setPointerCapture(e.pointerId);
  const r = joyZone.getBoundingClientRect(); joy.sx = r.left + r.width / 2; joy.sy = r.top + r.height / 2; updateJoy(e.clientX, e.clientY);
});
joyZone.addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; e.preventDefault(); updateJoy(e.clientX, e.clientY); });
function endJoy(e) { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = 0; joy.y = 0; joyKnob.style.transform = 'translate(-50%, -50%)'; }
joyZone.addEventListener('pointerup', endJoy); joyZone.addEventListener('pointercancel', endJoy);
function updateJoy(cx, cy) { const maxR = 46; let dx = cx - joy.sx, dy = cy - joy.sy; const len = Math.hypot(dx, dy); if (len > maxR) { dx = dx / len * maxR; dy = dy / len * maxR; } joy.x = dx / maxR; joy.y = dy / maxR; joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; }

function applyAimDelta(dx, dy) {
  if (vehicles.active) {
    const sens = !vehicles.thirdPerson && (vehicles.active.type === 'tank' || vehicles.active.type === 'apc') ? 0.0018 : 0.0034;
    if (vehicles.active.turret) vehicles.aimTurret(dx * sens, dy * sens); else player.pitch = Math.max(-0.5, Math.min(0.45, player.pitch - dy * sens));
  } else {
    const sens = player.ads ? 0.0022 : 0.0042;
    player.yaw -= dx * sens;
    player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * sens));
    // Pulling down against recoil absorbs muzzle climb!
    if (dy > 0 && recoilRecoveryPitch > 0) {
      recoilRecoveryPitch = Math.max(0, recoilRecoveryPitch - dy * sens * 1.5);
    }
  }
}

const lookZone = document.getElementById('look-zone');
lookZone.addEventListener('pointerdown', e => { if (!deployed || !player.alive || mapOpen) return; e.preventDefault(); if (look.id !== null) return; look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; lookZone.setPointerCapture(e.pointerId); });
lookZone.addEventListener('pointermove', e => { if (e.pointerId !== look.id) return; e.preventDefault(); applyAimDelta(e.clientX - look.lx, e.clientY - look.ly); look.lx = e.clientX; look.ly = e.clientY; });
function endLook(e) { if (e.pointerId === look.id) look.id = null; }
lookZone.addEventListener('pointerup', endLook); lookZone.addEventListener('pointercancel', endLook);

function bindBtn(id, onDown, onUp) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.classList.add('active'); onDown(el); });
  const rel = e => { e.stopPropagation(); el.classList.remove('active'); if (onUp) onUp(el); };
  el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel);
}

const fireBtn = document.getElementById('btn-fire'), firePtr = { id: null, lx: 0, ly: 0 };
fireBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (!player.alive || mapOpen || vehicles.active || firePtr.id !== null) return;
  firePtr.id = e.pointerId; firePtr.lx = e.clientX; firePtr.ly = e.clientY;
  fireBtn.setPointerCapture(e.pointerId); fireBtn.classList.add('active'); firing = true; if (!player.auto) tryFire();
});
fireBtn.addEventListener('pointermove', e => { if (e.pointerId !== firePtr.id || !deployed || !player.alive) return; e.preventDefault(); e.stopPropagation(); applyAimDelta(e.clientX - firePtr.lx, e.clientY - firePtr.ly); firePtr.lx = e.clientX; firePtr.ly = e.clientY; });
function endFire(e) { if (e.pointerId !== firePtr.id) return; e.stopPropagation(); firePtr.id = null; firing = false; burstShots = 0; fireBtn.classList.remove('active'); }
fireBtn.addEventListener('pointerup', endFire); fireBtn.addEventListener('pointercancel', endFire);

const vFirePtr = { id: null, lx: 0, ly: 0 };
vehFireBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); if (!vehicles.active || mapOpen || vFirePtr.id !== null) return;
  vFirePtr.id = e.pointerId; vFirePtr.lx = e.clientX; vFirePtr.ly = e.clientY;
  vehFireBtn.setPointerCapture(e.pointerId); vehFireBtn.classList.add('active'); vehFiring = true; vehicles.fireWeapon();
});
vehFireBtn.addEventListener('pointermove', e => { if (e.pointerId !== vFirePtr.id || !vehicles.active) return; e.preventDefault(); e.stopPropagation(); applyAimDelta(e.clientX - vFirePtr.lx, e.clientY - vFirePtr.ly); vFirePtr.lx = e.clientX; vFirePtr.ly = e.clientY; });
function endVFire(e) { if (e.pointerId !== vFirePtr.id) return; e.stopPropagation(); vFirePtr.id = null; vehFiring = false; vehFireBtn.classList.remove('active'); }
vehFireBtn.addEventListener('pointerup', endVFire); vehFireBtn.addEventListener('pointercancel', endVFire);

function activateDoor() {
  if (!nearbyDoor || !world.toggleDoor) return;
  const wasOpen = nearbyDoor.open;
  world.toggleDoor(nearbyDoor);
  playDoorSfx(nearbyDoor.kind, !wasOpen);
  showToast((!wasOpen ? 'OPENING ' : 'CLOSING ') + nearbyDoor.label);
}
doorPrompt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); activateDoor(); });
vehPrompt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (nearbyVeh && vehicles.enter(nearbyVeh, player)) syncModeHud(); });
document.getElementById('btn-v-exit').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.exit(player); vehFiring = false; syncModeHud(); });
document.getElementById('btn-v-seat').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.switchSeat(); });
document.getElementById('btn-v-dismount').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.dismountSquad(vehicles.active); });
document.getElementById('btn-v-repair').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.repairActive(); });
bindBtn('btn-v-lights', () => vehicles.toggleLights()); bindBtn('btn-v-cam', () => vehicles.toggleCam());

const leanLBtn = document.getElementById('btn-lean-l'), leanRBtn = document.getElementById('btn-lean-r');
function setLean(dir) { player.leanTarget = (player.leanTarget === dir) ? 0 : dir; leanLBtn.classList.toggle('toggled', player.leanTarget === -1); leanRBtn.classList.toggle('toggled', player.leanTarget === 1); }
bindBtn('btn-lean-l', () => setLean(-1)); bindBtn('btn-lean-r', () => setLean(1));
bindBtn('btn-ads', el => { player.ads = !player.ads; if (player.ads) player.sprint = false; el.classList.toggle('toggled', player.ads); });
bindBtn('btn-reload', () => startReload());
bindBtn('btn-stance', () => { player.stance = (player.stance + 1) % 3; if (player.stance > 0) player.sprint = false; stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance]; });
bindBtn('btn-jump', () => {
  if (activeLadder) { activeLadder = null; player.vy = 4.6; player.grounded = false; }
  else if (player.stance > 0) { player.stance = 0; stanceEl.textContent = 'STAND'; }
  else if (player.grounded) { player.vy = 5.4; player.grounded = false; }
});

const orderBtns = { FOLLOW: document.getElementById('btn-ord-follow'), HOLD: document.getElementById('btn-ord-hold'), MOVE: document.getElementById('btn-ord-move'), ATTACK: document.getElementById('btn-ord-attack') };
function highlightOrder(ord) { for (const k in orderBtns) orderBtns[k].classList.toggle('toggled', k === ord); }
const _rayDir = new THREE.Vector3();
function raycastMovePoint() {
  camera.getWorldDirection(_rayDir); let px = camera.position.x, py = camera.position.y, pz = camera.position.z;
  for (let i = 0; i < 55; i++) { px += _rayDir.x * 2; py += _rayDir.y * 2; pz += _rayDir.z * 2; if (py <= getPlayerSurfaceY(px, pz, py) + 0.15) return [px, pz]; }
  return [px, pz];
}
for (const ord of ['FOLLOW', 'HOLD', 'MOVE', 'ATTACK']) {
  orderBtns[ord].addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); highlightOrder(ord);
    if (ord === 'MOVE') { const [mx, mz] = raycastMovePoint(); squad.setOrder('MOVE', mx, mz, player.x, player.z); }
    else squad.setOrder(ord, undefined, undefined, player.x, player.z);
  });
}

document.getElementById('map-btn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mapOpen = !mapOpen; tmapEl.style.display = mapOpen ? 'flex' : 'none'; if (mapOpen) drawTacticalMap(); });
document.getElementById('tmap-close').addEventListener('click', () => { mapOpen = false; tmapEl.style.display = 'none'; });
modeBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); player.auto = !player.auto; modeBtn.textContent = player.auto ? 'AUTO' : 'SEMI'; showToast(player.auto ? 'FIRE MODE: AUTO' : 'FIRE MODE: SEMI'); });
document.getElementById('menu-btn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); deployed = false; mapOpen = false; tmapEl.style.display = 'none'; firing = false; vehFiring = false; burstShots = 0; firePtr.id = null; vFirePtr.id = null; fireBtn.classList.remove('active'); hudEl.style.display = 'none'; deployEl.style.display = 'flex'; });
document.getElementById('btn-gfx').addEventListener('click', () => applyGraphicsPreset((gfxIdx + 1) % 3));
document.getElementById('btn-res').addEventListener('click', e => { renderWidth = renderWidth === 800 ? 960 : (renderWidth === 960 ? 1280 : 800); e.target.textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : '450P')); applyResolution(); });
document.getElementById('btn-fps').addEventListener('click', e => { targetFps = targetFps === 30 ? 60 : 30; e.target.textContent = 'FPS: ' + targetFps; });
document.getElementById('btn-sfx').addEventListener('click', e => { muted = !muted; audio.setMuted(muted); e.target.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON'; });
document.getElementById('btn-deploy').addEventListener('click', () => { audio.init(); audio.setMuted(muted); deployed = true; deployEl.style.display = 'none'; hudEl.style.display = 'block'; syncModeHud(); showToast('SECTOR 04 // BALLISTICS & RECOIL OVERHAUL'); });
document.getElementById('btn-redeploy').addEventListener('click', () => {
  player.x = 0; player.z = 0; player.y = getWalkHeight(0, 0); player.yaw = 0; player.pitch = 0;
  player.hp = 100; player.alive = true; player.suppression = 0; supHoldTimer = 0; supVisual = 0; lastSupQ = -1; activeLadder = null;
  burstShots = 0; recoilRecoveryPitch = 0; player.recoilPitch = 0;
  player.stance = 0; stanceEl.textContent = 'STAND'; player.ammo = 30; player.reserve = 150; ammoEl.textContent = '30 / 150';
  setLean(0); squad.respawnPlayerSupport(player.x, player.z); highlightOrder('FOLLOW'); kiaEl.style.display = 'none'; syncModeHud();
  showToast('REDEPLOYED — SQUAD FORMING UP');
});

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyG' && deployed && player.alive && !mapOpen) activateDoor();
  if (e.code === 'KeyF' && deployed && player.alive) { if (vehicles.active) { vehicles.exit(player); syncModeHud(); } else if (nearbyVeh && vehicles.enter(nearbyVeh, player)) syncModeHud(); }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function startReload() {
  if (!player.alive || vehicles.active || player.reloadTimer > 0 || player.ammo >= player.magSize || player.reserve <= 0) return;
  player.reloadTimer = 1.65; player.reloadStage = 0; player.ads = false;
  document.getElementById('btn-ads').classList.remove('toggled'); audio.playReload(0); showToast('RELOADING...');
}

const _fwd = new THREE.Vector3();

// REAL Squad Recoil + Ballistics (muzzle climb, horizontal kick, viewmodel punch!)
function tryFire() {
  if (!deployed || !player.alive || vehicles.active || mapOpen || player.reloadTimer > 0 || player.fireCd > 0) return;
  if (player.ammo <= 0) { startReload(); return; }

  player.ammo--;
  player.fireCd = 0.102; // ~590 RPM
  player.sprint = false;
  burstShots++;

  // Squad-style progressive bloom (first shot is laser accurate, bursts spread!)
  const bloomBase = player.ads ? 0.0018 : (player.stance === 2 ? 0.009 : (player.stance === 1 ? 0.016 : 0.024));
  const burstBloom = Math.min(0.028, (burstShots - 1) * (player.ads ? 0.0022 : 0.0045));
  const spread = bloomBase + burstBloom;

  camera.getWorldDirection(_fwd);
  _fwd.x += (Math.random() - 0.5) * spread;
  _fwd.y += (Math.random() - 0.5) * spread;
  _fwd.z += (Math.random() - 0.5) * spread;
  _fwd.normalize();

  const b = bullets.find(o => !o.active);
  if (b) {
    b.active = true; b.life = 2.4;
    b.pos.copy(camera.position).addScaledVector(_fwd, 0.65);
    // Ballistic velocity with true gravity arc drop!
    b.vel.copy(_fwd).multiplyScalar(340);
    b.mesh.position.copy(b.pos);
    b.mesh.lookAt(b.pos.clone().add(b.vel));
    b.mesh.visible = true;
  }

  // Authentic Squad Muzzle Climb & Kickback
  const stanceStab = player.stance === 2 ? 0.40 : (player.stance === 1 ? 0.68 : 1.0);
  const adsStab = player.ads ? 0.62 : 1.0;
  const kickPitch = (0.022 + Math.random() * 0.012) * stanceStab * adsStab;
  const kickYaw = (Math.random() - 0.5) * 0.014 * stanceStab * adsStab;

  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch + kickPitch * 0.6));
  recoilRecoveryPitch += kickPitch * 0.4;
  player.yaw += kickYaw;
  player.recoilKick = 1.0;
  player.flashTimer = 0.048;
  flashMesh.visible = true; flashMesh.rotation.z = Math.random() * Math.PI;

  audio.playShot();
  ammoEl.textContent = player.ammo + ' / ' + player.reserve;
}

function resolveCollisions(x, z, footY, rad) {
  let nx = Math.max(-1920, Math.min(1920, x)), nz = Math.max(-1920, Math.min(1920, z));
  const cols = world.queryColliders ? world.queryColliders(nx, nz, 2) : world.colliders;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i]; if (footY > c.maxY - 0.1 || footY + 1.4 < c.minY) continue;
    if (nx + rad < c.minX || nx - rad > c.maxX || nz + rad < c.minZ || nz - rad > c.maxZ) continue;
    const cx = Math.max(c.minX, Math.min(nx, c.maxX)), cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
    const dx = nx - cx, dz = nz - cz, d2 = dx * dx + dz * dz;
    if (d2 < rad * rad) { const d = Math.sqrt(d2); if (d > 0.0001) { nx += (dx / d) * (rad - d); nz += (dz / d) * (rad - d); } else nz = c.maxZ + rad; }
  }
  return [nx, nz];
}

let lastTime = performance.now(), lastFrame = performance.now();
let fpsFrames = 0, fpsClock = 0, resupplyTick = 0, mapTick = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const minMs = (1000 / targetFps) - 1.5; if (now - lastFrame < minMs) return; lastFrame = now;
  const dt = Math.min(0.05, (now - lastTime) / 1000); lastTime = now; simTime += dt;

  fpsFrames++; fpsClock += dt;
  if (fpsClock >= 0.5) { fpsEl.textContent = Math.round(fpsFrames / fpsClock) + ' FPS'; fpsFrames = 0; fpsClock = 0; }

  if (sun.castShadow) { sun.target.position.set(player.x, player.y, player.z); sun.position.set(player.x - 85, player.y + 46, player.z + 44); }
  world.updateChunks(player.x, player.z);
  world.updateWorld(simTime, dt);
  cinematic.update(dt);
  squad.update(dt, simTime, player, deployed && player.alive, !!vehicles.active);
  if (mapOpen) { mapTick += dt; if (mapTick >= 0.25) { mapTick = 0; drawTacticalMap(); } }

  if (!deployed) {
    vehicles.update(dt, 0, 0, camera, player);
    const a = simTime * 0.14, cx = Math.sin(a) * 28, cz = -4 + Math.cos(a) * 22;
    camera.position.set(cx, getWalkHeight(cx, cz) + 8.5, cz);
    camera.lookAt(0, getTerrainHeight(0, -16) + 1.4, -16);
    rifle.visible = false; renderer.render(scene, camera); return;
  }

  let mx = joy.x, my = joy.y;
  if (keys['KeyW']) my -= 1; if (keys['KeyS']) my += 1; if (keys['KeyA']) mx -= 1; if (keys['KeyD']) mx += 1;
  const mLen = Math.hypot(mx, my); if (mLen > 1) { mx /= mLen; my /= mLen; }

  if (player.alive && simTime - lastHitTime > 6.5 && player.hp < 100) player.hp = Math.min(100, player.hp + 4.5 * dt);
  if (supHoldTimer > 0) supHoldTimer -= dt;
  else { const rec = player.stance === 2 ? 0.28 : (player.stance === 1 ? 0.21 : 0.14); player.suppression = Math.max(0, player.suppression - rec * dt); }
  supVisual += (player.suppression - supVisual) * Math.min(1, dt * (player.suppression > supVisual ? 5.5 : 3.2));
  const supQ = Math.round(supVisual * 50) + (supVisual > 0.65 ? Math.round(Math.sin(simTime * 5.2) * 2) : 0);
  if (supQ !== lastSupQ) {
    lastSupQ = supQ; const v = supVisual;
    if (v <= 0.02) supEl.style.opacity = '0';
    else {
      const pulse = v > 0.65 ? Math.sin(simTime * 5.2) * 0.06 * (v - 0.65) : 0, pv = Math.min(1, v + pulse);
      const inner = Math.max(4, Math.round(52 - pv * 46)), outer = Math.max(inner + 18, Math.round(92 - pv * 54));
      supEl.style.opacity = '1';
      supEl.style.background = `radial-gradient(ellipse at center, rgba(0,0,0,${(pv * 0.48).toFixed(2)}) 0%, rgba(0,0,0,${(pv * 0.72).toFixed(2)}) ${inner}%, rgba(0,0,0,${Math.min(1, pv * 1.35).toFixed(2)}) ${outer}%, rgba(0,0,0,${Math.min(1, pv * 1.35).toFixed(2)}) 100%)`;
    }
  }
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 1.6); hurtEl.style.opacity = player.hurtFlash.toFixed(2);

  nearbyDoor = player.alive && !mapOpen && world.findNearestDoor ? world.findNearestDoor(player.x, player.y, player.z) : null;
  if (nearbyDoor) { doorPrompt.style.display = 'block'; doorPrompt.textContent = (nearbyDoor.open ? 'CLOSE ' : 'OPEN ') + nearbyDoor.label; }
  else doorPrompt.style.display = 'none';

  if (vehicles.active) {
    rifle.visible = false; crosshair.style.opacity = '0'; activeLadder = null;
    vehicles.update(dt, mapOpen ? 0 : -my, mapOpen ? 0 : mx, camera, player);
    if (vehFiring && !mapOpen) { const vi = vehicles.active.spec.wpn; if (vi && vi.auto) vehicles.fireWeapon(); }
    const vh = vehicles.getHudInfo();
    if (vh) {
      vehNameEl.textContent = vh.name; vehSpeedEl.textContent = vh.kmh + ' KM/H';
      vehSubEl.textContent = vh.seatLbl + ' · H' + vh.hullPct + ' E' + vh.engPct + ' W' + vh.mobPct;
      vehFuelEl.style.width = vh.fuelPct + '%'; vehWpnEl.textContent = vh.wpnText;
      vehReloadEl.style.width = Math.round(vh.reloadPct * 100) + '%';
      vehFireBtn.style.display = vh.canFire ? 'flex' : 'none';
      vehRepairBtn.classList.toggle('ready', vh.canRepair); vehLightsBtn.classList.toggle('toggled', vh.lights);
      const isOptic = !vehicles.thirdPerson && vehicles.active.spec.seats[vehicles.seatIdx].type === 'gun' && (vehicles.active.type === 'tank' || vehicles.active.type === 'apc');
      vehScope.style.display = isOptic ? 'block' : 'none';
    }
  } else {
    vehicles.update(dt, 0, 0, camera, player); rifle.visible = player.alive;
    nearbyVeh = player.alive && !mapOpen ? vehicles.findNearestEnterable(player.x, player.z) : null;
    if (nearbyVeh) { vehPrompt.style.display = 'block'; vehPrompt.textContent = 'ENTER ' + nearbyVeh.spec.name; } else vehPrompt.style.display = 'none';

    const moving = player.alive && !mapOpen && mLen > 0.12;
    const pushFar = joy.id !== null && my < -0.80 && mLen > 0.85;
    const canAutoSprint = player.alive && !mapOpen && !activeLadder && pushFar && player.stance === 0 && !player.ads && !firing && player.fireCd <= 0 && player.reloadTimer <= 0 && player.stamina >= 12;
    if (!player.sprint && canAutoSprint) { player.sprint = true; setLean(0); }
    else if (player.sprint && (!moving || activeLadder || my > -0.55 || player.stance > 0 || player.ads || firing || player.reloadTimer > 0 || player.stamina < 4)) player.sprint = false;
    joyKnob.style.background = player.sprint ? 'rgba(130, 162, 102, 0.72)' : 'rgba(204, 190, 158, 0.44)';

    if (player.sprint) player.stamina = Math.max(0, player.stamina - 18 * dt);
    else player.stamina = Math.min(100, player.stamina + (moving ? 9 : 16) * dt);
    staminaWrap.style.opacity = player.stamina < 99 ? '1' : '0'; staminaFill.style.width = player.stamina + '%';

    if (player.alive) {
      let nearCrate = false;
      for (const [sx, sz] of world.supplySpots) if (Math.hypot(player.x - sx, player.z - sz) < 4.5) { nearCrate = true; break; }
      if (nearCrate) {
        resupplyTick += dt;
        if (resupplyTick > 1.0 && (player.reserve < 150 || player.hp < 100)) {
          resupplyTick = 0; player.reserve = Math.min(150, player.reserve + 30); player.hp = Math.min(100, player.hp + 15);
          ammoEl.textContent = player.ammo + ' / ' + player.reserve; showToast('RESUPPLYING AMMO & MEDS');
        }
      }
    }
    hpFill.style.width = Math.round(player.hp) + '%'; hpFill.style.background = player.hp > 55 ? '#85a66c' : (player.hp > 28 ? '#c7a44a' : '#b84a3c');

    if (player.alive && !mapOpen) {
      activeLadder = null;
      if (world.ladders) {
        for (const l of world.ladders) {
          if (l.disabled) continue;
          if (Math.hypot(player.x - l.x, player.z - l.z) < l.rad && player.y >= l.minY - 0.35 && player.y <= l.maxY + 0.35) {
            activeLadder = l; break;
          }
        }
      }
      if (activeLadder && Math.abs(my) > 0.25) {
        player.y = Math.max(activeLadder.minY, Math.min(activeLadder.maxY, player.y + (-my) * 3.4 * dt));
        player.vy = 0; player.grounded = true; stanceEl.textContent = 'LADDER';
        const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
        [player.x, player.z] = resolveCollisions(player.x + cosY * mx * 2.1 * dt, player.z - sinY * mx * 2.1 * dt, player.y, 0.42);
      } else {
        if (!activeLadder && stanceEl.textContent === 'LADDER') stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance];
        let spd = player.stance === 2 ? 0.95 : (player.stance === 1 ? 2.05 : 3.7);
        if (player.sprint) spd = 6.2; else if (player.ads) spd *= 0.56;
        if (player.y < -0.3) spd *= 0.58;
        const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
        const dx = (-sinY * (-my) + cosY * mx) * spd * dt, dz = (-cosY * (-my) - sinY * mx) * spd * dt;
        [player.x, player.z] = resolveCollisions(player.x + dx, player.z + dz, player.y, 0.42);
        const surfY = getPlayerSurfaceY(player.x, player.z, player.y);
        player.vy -= 16.5 * dt; player.y += player.vy * dt;
        if (player.y <= surfY) { player.y = surfY; player.vy = 0; player.grounded = true; }
        if (moving && player.grounded) {
          player.stepDist += Math.hypot(dx, dz);
          if (player.stepDist >= (player.sprint ? 2.3 : (player.stance === 2 ? 1.1 : 1.75))) { player.stepDist = 0; audio.playStep(player.sprint, player.stance > 0); }
          player.bobPhase += dt * (player.sprint ? 12.5 : (player.stance === 2 ? 4.5 : 8.5));
        }
      }
    }

    // Squad recoil recovery & viewmodel kick
    if (recoilRecoveryPitch > 0 && !firing) {
      const recAmt = Math.min(recoilRecoveryPitch, dt * 0.12);
      player.pitch = Math.max(-1.35, player.pitch - recAmt);
      recoilRecoveryPitch -= recAmt;
    }
    player.recoilKick = Math.max(0, player.recoilKick - dt * 8.5);

    const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
    player.curEye += ((player.alive ? [1.65, 1.05, 0.42][player.stance] : 0.35) - player.curEye) * Math.min(1, dt * 10);
    player.lean += (player.leanTarget - player.lean) * Math.min(1, dt * 10);

    const bobAmt = moving && player.grounded && !player.ads ? (player.sprint ? 0.055 : 0.028) : 0;
    const [camX, camZ] = resolveCollisions(player.x + cosY * player.lean * 0.42, player.z - sinY * player.lean * 0.42, player.y, 0.16);
    camera.position.set(camX, player.y + player.curEye + Math.sin(player.bobPhase) * bobAmt, camZ);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    camera.rotation.z = -player.lean * 0.11 + (player.alive ? 0 : 0.35);

    const targetAds = player.alive && player.ads && player.reloadTimer <= 0 ? 1 : 0;
    player.adsAmt += (targetAds - player.adsAmt) * Math.min(1, dt * 13);
    const tgtFov = 68 - player.adsAmt * 23;
    if (Math.abs(camera.fov - tgtFov) > 0.05) { camera.fov = tgtFov; camera.updateProjectionMatrix(); }
    crosshair.style.opacity = player.adsAmt > 0.55 || !player.alive ? '0' : '0.85';
    crosshair.style.transform = `translate(-50%, -50%) scale(${1 + (moving ? 0.25 : 0) + player.recoilKick * 0.45})`;

    const exh = (100 - player.stamina) / 100 + player.suppression * 0.8;
    const swayMul = (player.stance === 2 ? 0.22 : (player.stance === 1 ? 0.50 : 1.0)) * (1 + exh * 1.4);
    rifle.position.set(
      THREE.MathUtils.lerp(0.19, 0.0, player.adsAmt) + Math.sin(simTime * 1.35) * 0.0022 * swayMul * (player.ads ? 0.45 : 1),
      THREE.MathUtils.lerp(-0.185, -0.068, player.adsAmt) + Math.cos(simTime * 2.1) * 0.0028 * swayMul * (player.ads ? 0.45 : 1) - (player.sprint ? 0.045 : 0) + player.recoilKick * 0.012,
      THREE.MathUtils.lerp(-0.34, -0.235, player.adsAmt) + player.recoilKick * 0.055 // deep visual shoulder kickback!
    );
    rifle.rotation.set(
      player.recoilKick * 0.14 - (player.sprint ? 0.22 : 0) + (player.reloadTimer > 0 ? 0.38 : 0),
      (player.sprint ? 0.28 : 0) + (Math.random() - 0.5) * player.recoilKick * 0.04,
      player.reloadTimer > 0 ? -0.35 : 0
    );

    if (player.reloadTimer > 0) {
      player.reloadTimer -= dt; magMesh.position.y = -0.102 - (player.reloadTimer > 0.55 && player.reloadTimer < 1.25 ? 0.14 : 0);
      if (player.reloadStage === 0 && player.reloadTimer < 0.95) { audio.playReload(1); player.reloadStage = 1; }
      else if (player.reloadStage === 1 && player.reloadTimer < 0.32) { audio.playReload(2); player.reloadStage = 2; }
      if (player.reloadTimer <= 0) { const take = Math.min(player.magSize - player.ammo, player.reserve); player.ammo += take; player.reserve -= take; magMesh.position.y = -0.102; ammoEl.textContent = player.ammo + ' / ' + player.reserve; }
    }
    if (player.fireCd > 0) player.fireCd -= dt;
    if (firing && player.auto && player.alive && !mapOpen) tryFire();
    if (player.flashTimer > 0) { player.flashTimer -= dt; if (player.flashTimer <= 0) flashMesh.visible = false; }
  }

  // --- BULLET SIMULATION: CONTINUOUS SLAB INTERSECTION (NEVER PASSES THROUGH WALLS!) ---
  for (const b of bullets) {
    if (!b.active) continue;
    b.life -= dt;
    if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }

    const p0x = b.pos.x, p0y = b.pos.y, p0z = b.pos.z;
    // Ballistic gravity arc drop!
    b.vel.y -= 9.81 * dt;
    b.pos.addScaledVector(b.vel, dt);
    b.mesh.position.copy(b.pos);
    b.mesh.lookAt(b.pos.clone().add(b.vel));

    // Shatter window glass and continue
    if (world.hitWindow) {
      const wHit = world.hitWindow(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z);
      if (wHit) { spawnPuff(wHit.x, wHit.y, wHit.z, true, 0xcbe2eb); playGlassShatter(); }
    }

    let hit = false;
    let hitT = 1.0, hitX = b.pos.x, hitY = b.pos.y, hitZ = b.pos.z, hitNorm = null;
    let hitType = 'none';

    // 1. Vehicle hit check
    if (vehicles.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, 14, false)) {
      spawnPuff(b.pos.x, b.pos.y, b.pos.z, true);
      audio.playImpact(true, Math.hypot(b.pos.x - player.x, b.pos.z - player.z));
      hit = true;
    }

    // 2. Enemy AI hit check
    if (!hit) {
      const eHit = squad.checkPlayerBulletHit(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z, player.x, player.z);
      if (eHit) {
        spawnPuff(eHit.x, eHit.y, eHit.z, false);
        audio.playImpact(false, eHit.dist);
        player.hitTimer = 0.16; hitmark.style.opacity = '0.95';
        if (eHit.kill) showToast((eHit.head ? 'HEADSHOT — ' : 'HOSTILE DOWN — ') + eHit.dist + 'm');
        hit = true;
      }
    }

    // 3. Pop-up range target hit check
    if (!hit) {
      for (const tg of world.targets) {
        if (tg.downTimer > 0) continue;
        for (let s = 0.2; s <= 1.0; s += 0.2) {
          const sx = p0x + (b.pos.x - p0x) * s, sy = p0y + (b.pos.y - p0y) * s, sz = p0z + (b.pos.z - p0z) * s;
          if (Math.hypot(sx - tg.x, sz - tg.z) < tg.radius && sy >= tg.y && sy <= tg.y + tg.height) {
            const dist = Math.round(Math.hypot(tg.x - player.x, tg.z - player.z));
            tg.downTimer = 3.2; audio.playTargetHit(dist); spawnPuff(sx, sy, sz, true);
            player.hitTimer = 0.16; hitmark.style.opacity = '0.9'; showToast('TARGET HIT — ' + dist + 'm');
            hit = true; break;
          }
        }
        if (hit) break;
      }
    }

    // 4. CONTINUOUS SLAB INTERSECTION against ALL local walls, props & buildings!
    if (!hit) {
      const cols = world.queryColliders ? world.queryColliders(p0x, p0z, b.pos.x, b.pos.z) : world.colliders;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        const res = intersectRayAABB(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
        if (res && res.t < hitT) {
          hitT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z;
          hitNorm = res; hitType = c.hard ? 'hard' : 'soft';
          hit = true;
        }
      }
      if (hit) {
        const dist = Math.hypot(hitX - player.x, hitZ - player.z);
        spawnPuff(hitX, hitY, hitZ, hitType === 'hard');
        audio.playImpact(hitType === 'hard', dist);
        // Leave visible dark bullet hole crater on the wall face!
        if (hitNorm) spawnBulletHole(hitX, hitY, hitZ, hitNorm.nx, hitNorm.ny, hitNorm.nz);
      }
    }

    // 5. Ground / Terrain collision
    if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) {
      const gy = getTerrainHeight(b.pos.x, b.pos.z);
      const frac = Math.max(0, Math.min(1, (p0y - gy) / Math.max(0.001, p0y - b.pos.y)));
      const gx = p0x + (b.pos.x - p0x) * frac, gz = p0z + (b.pos.z - p0z) * frac;
      spawnPuff(gx, gy + 0.08, gz, false);
      audio.playImpact(false, Math.hypot(gx - player.x, gz - player.z));
      spawnBulletHole(gx, gy + 0.02, gz, 0, 1, 0);
      hit = true;
    }

    if (hit) { b.active = false; b.mesh.visible = false; }
  }

  for (const p of puffs) {
    if (!p.active) continue; p.life -= dt; if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
    const t = 1 - p.life / p.maxLife; p.mesh.scale.setScalar(0.55 + t * 2.2); p.mesh.material.opacity = (1 - t) * 0.72;
  }
  for (const h of bulletHoles) {
    if (h.mesh.visible && h.life > 0) {
      h.life -= dt;
      if (h.life <= 0) h.mesh.visible = false;
    }
  }

  const hud = squad.getHudSummary(player.x, player.z);
  sqdInfoEl.textContent = 'SQD: ' + hud.squadDots + ' | SEC: ' + hud.held + '/' + hud.totalSec + ' | ENM: ' + hud.enemies;
  capBar.style.width = Math.round(Math.abs(hud.capture) * 100) + '%';
  const distTxt = hud.focusDist > 28 ? ' — ' + hud.focusDist + 'm' : '';
  if (hud.contested) { capLabel.textContent = 'SEC ' + hud.focusId + ' CONTESTED'; capBar.style.background = '#c4a44d'; }
  else if (hud.capture > 0.18) { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + (hud.owner === 1 ? ' ✓' : distTxt); capBar.style.background = '#4b7ca1'; }
  else if (hud.capture < -0.18) { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + distTxt; capBar.style.background = '#8f3d33'; }
  else { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + distTxt; capBar.style.background = '#9a947c'; }

  if (player.hitTimer > 0) { player.hitTimer -= dt; if (player.hitTimer <= 0) hitmark.style.opacity = '0'; }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.style.opacity = '0'; }

  const deg = ((-player.yaw * 180 / Math.PI) % 360 + 360) % 360;
  headingEl.textContent = String(Math.round(deg)).padStart(3, '0') + '°';
  compassStrip.style.transform = `translateX(${-((deg + 360) * 3 - 130)}px)`;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
