import * as THREE from 'three';
import { buildWorld, getTerrainHeight, getWalkHeight, WORLD_HALF, SUPERBASE, SECTORS, SMALL_TOWNS } from './world.js';
import { TacticalAudio } from './audio.js';
import { SquadManager } from './squad.js';
import { VehicleManager } from './vehicles.js';
import { BlackHawkManager } from './blackhawk.js';
import { JetManager } from './jets.js';
import { installCinematicGraphics } from './cinematic.js';
import { createWeaponView, WEAPON_SPECS } from './weaponView.js';
import { DayNightSystem } from './dayNight.js';
import { createSoldierMesh } from './soldierMesh.js';
import { CommanderSystem } from './commander.js';
import { AirSupportSystem } from './airSupport.js';
import { EconomySystem, PRICES } from './economy.js';
import { TacticalGearSystem } from './tacticalGear.js';
import { EnemyTheaterSystem } from './enemyTheater.js';
import { LogisticsSupportSystem } from './logisticsSupport.js';

function safeBind(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
  return el;
}

function bindBtn(id, fn) {
  return safeBind(id, 'pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  });
}

function makeSoftSmokeTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const lobes = [
    [64, 64, 48, 0.72], [46, 54, 32, 0.56], [82, 56, 30, 0.54],
    [54, 78, 30, 0.52], [78, 76, 28, 0.48], [62, 42, 26, 0.46]
  ];
  for (let i = 0; i < lobes.length; i++) {
    const [x, y, r, a] = lobes[i];
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0.0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.48, `rgba(242,240,236,${a * 0.58})`);
    g.addColorStop(1.0, 'rgba(235,232,226,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBlobShadowTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(14,10,6,0.78)');
  g.addColorStop(0.48, 'rgba(14,10,6,0.46)');
  g.addColorStop(0.80, 'rgba(14,10,6,0.14)');
  g.addColorStop(1.0, 'rgba(14,10,6,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

const canvas = document.getElementById('game');
const nvgOverlay = document.getElementById('nvg-overlay');
const sniperScope = document.getElementById('sniper-scope');
const deployEl = document.getElementById('deploy');
const restartBaseBtn = document.getElementById('btn-restart-base');
const kiaEl = document.getElementById('kia');

const tmapEl = document.getElementById('tmap');
const tmapCanvas = document.getElementById('tmap-canvas');
const tmapCtx = tmapCanvas ? tmapCanvas.getContext('2d') : null;
const tmapWpInfo = document.getElementById('tmap-wp-info');
const tmapWpModeBtn = document.getElementById('tmap-wp-mode');

const smokeBtn = document.getElementById('btn-smoke');
const recruitPrompt = document.getElementById('recruit-prompt');
const jetPrompt = document.getElementById('jet-prompt');
const revivePrompt = document.getElementById('revive-prompt');
const dragPrompt = document.getElementById('drag-prompt');

const invModal = document.getElementById('inv-modal');
const invCharCanvas = document.getElementById('inv-char');
const invNvgEqBtn = document.getElementById('inv-btn-nvg-eq');
const invSlot0 = document.getElementById('inv-slot-0');
const invSlot1 = document.getElementById('inv-slot-1');
const invS0Name = document.getElementById('inv-s0-name');
const invS1Name = document.getElementById('inv-s1-name');
const invS0Use = document.getElementById('inv-s0-use');
const invS1Use = document.getElementById('inv-s1-use');
const invArmory = document.getElementById('inv-armory');
const invPackAmmo = document.getElementById('inv-pack-ammo');
const invPackMed = document.getElementById('inv-pack-med');
const invPackSmoke = document.getElementById('inv-pack-smoke');
const invTrunkCol = document.getElementById('inv-trunk-col');
const invTrunkTitle = document.getElementById('inv-trunk-title');
const invTrAmmo = document.getElementById('inv-tr-ammo');
const invTrRkt = document.getElementById('inv-tr-rkt');
const invTrMed = document.getElementById('inv-tr-med');

const spawnModal = document.getElementById('spawn-modal');
const spawnPrompt = document.getElementById('spawn-prompt');
const spawnList = document.getElementById('spawn-list');

const hudEl = document.getElementById('hud');
const infControls = document.getElementById('inf-controls');
const vehHud = document.getElementById('veh-hud');
const vehPrompt = document.getElementById('veh-prompt');
const trunkPrompt = document.getElementById('trunk-prompt');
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
const vehAiBtn = document.getElementById('btn-v-ai');
const nvgBtn = document.getElementById('nvg-btn');
const flBtn = document.getElementById('fl-btn');
const wpnSwapBtn = document.getElementById('btn-wpn-swap');
const wpnNameEl = document.getElementById('wpn-name');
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
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = false;
const _maxAniso = (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6c29d);
scene.fog = new THREE.FogExp2(0xd6c29d, 0.0019);

const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.12, 720);
scene.add(camera);
const hemi = new THREE.HemisphereLight(0x96b4d8, 0x4e3f2b, 0.72);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffebc0, 1.98);
sun.position.set(-165, 50, 72);
sun.castShadow = false;
scene.add(sun, sun.target);

const audio = new TacticalAudio();
const dayNight = new DayNightSystem(scene, renderer, sun, hemi, audio, resEl);
const world = buildWorld(scene, dayNight);
dayNight.bindWorldRefs(world.skyDome, world.dustPts);

const _softSmokeTex = makeSoftSmokeTex();

function intersectRayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0.0, tmax = 1.0, normX = 0, normY = 0, normZ = 0;
  if (Math.abs(dx) < 1e-6) { if (p0x < minX || p0x > maxX) return null; }
  else {
    const ood = 1.0 / dx; let t1 = (minX - p0x) * ood, t2 = (maxX - p0x) * ood, n1 = -1;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; n1 = 1; }
    if (t1 > tmin) { tmin = t1; normX = n1; normY = 0; normZ = 0; }
    if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  if (Math.abs(dy) < 1e-6) { if (p0y < minY || p0y > maxY) return null; }
  else {
    const ood = 1.0 / dy; let t1 = (minY - p0y) * ood, t2 = (maxY - p0y) * ood, n1 = -1;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; n1 = 1; }
    if (t1 > tmin) { tmin = t1; normX = 0; normY = n1; normZ = 0; }
    if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  if (Math.abs(dz) < 1e-6) { if (p0z < minZ || p0z > maxZ) return null; }
  else {
    const ood = 1.0 / dz; let t1 = (minZ - p0z) * ood, t2 = (maxZ - p0z) * ood, n1 = -1;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; n1 = 1; }
    if (t1 > tmin) { tmin = t1; normX = 0; normY = 0; normZ = n1; }
    if (t2 < tmax) tmax = t2; if (tmin > tmax) return null;
  }
  if (tmin < 0 || tmin > 1) return null;
  return { t: tmin, x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin, nx: normX, ny: normY, nz: normZ };
}

function resolveCollisions(nx, nz, py, rad = 0.42) {
  let x = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, nx));
  let z = Math.max(-WORLD_HALF + 2, Math.min(WORLD_HALF - 2, nz));
  const cols = world.queryColliders ? world.queryColliders(x - rad, z - rad, x + rad, z + rad) : world.colliders;
  if (!cols || cols.length === 0) return [x, z];
  const minBodyY = py + 0.35, maxBodyY = py + 1.65;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY <= minBodyY || c.minY >= maxBodyY) continue;
      const cx = Math.max(c.minX, Math.min(x, c.maxX)), cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= rad * rad) continue;
      if (d2 > 1e-6) { const d = Math.sqrt(d2), push = rad - d; x += (dx / d) * push; z += (dz / d) * push; }
      else {
        const dl = x - c.minX, dr = c.maxX - x, dt = z - c.minZ, db = c.maxZ - z, m = Math.min(dl, dr, dt, db);
        if (m === dl) x = c.minX - rad; else if (m === dr) x = c.maxX + rad; else if (m === dt) z = c.minZ - rad; else z = c.maxZ + rad;
      }
    }
  }
  return [x, z];
}

const bulletHoleMat = (world.arch && world.arch.mat && world.arch.mat.bulletHole)
  ? world.arch.mat.bulletHole
  : new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide });
const bulletHoles = [], bHoleGeo = new THREE.PlaneGeometry(0.18, 0.18);
for (let i = 0; i < 32; i++) {
  const m = new THREE.Mesh(bHoleGeo, bulletHoleMat); m.visible = false; scene.add(m);
  bulletHoles.push({ mesh: m, life: 0 });
}
let bHoleIdx = 0;
function spawnBulletHole(x, y, z, nx, ny, nz) {
  const h = bulletHoles[bHoleIdx]; bHoleIdx = (bHoleIdx + 1) % bulletHoles.length;
  h.mesh.position.set(x + nx * 0.015, y + ny * 0.015, z + nz * 0.015);
  if (Math.abs(ny) > 0.9) h.mesh.rotation.set(-Math.PI * 0.5 * Math.sign(ny), 0, 0);
  else { h.mesh.rotation.order = 'YXZ'; h.mesh.rotation.y = Math.atan2(nx, nz); h.mesh.rotation.x = -Math.asin(Math.max(-1, Math.min(1, ny))); }
  h.mesh.visible = true; h.life = 22.0;
}

function getPlayerSurfaceY(x, z, curY) {
  const wh = getWalkHeight(x, z), fh = world.getFloorHeight ? world.getFloorHeight(x, z, curY) : 1.2;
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

let deployed = false, mapOpen = false, invOpen = false, spawnOpen = false, simTime = 0, toastTimer = 0;
let lastHitTime = -20, supHoldTimer = 0, supVisual = 0, lastSupQ = -1;
let nearbyVeh = null, nearbyDoor = null, nearbyTrunk = null, activeTrunk = null, nearbyRecruit = null, nearbyJet = null, nearSpawnKind = null, activeLadder = null;
let burstShots = 0, recoilRecoveryPitch = 0, concussionAmt = 0;
let fovKick = 0, sprintFov = 0;
let lastTime = 0, lastFrame = 0, fpsFrames = 0, fpsClock = 0;
let menuSettled = false, mapTick = 0, resupplyTick = 0, hudTick = 0;
let airQuickWrap = null, lsrHudBtn = null, airSupHudBtn = null, invLaserBtn = null, tgtCompassEl = null;
let economy = null, tacticalGear = null, airSupport = null, enemyTheater = null, logistics = null;

const inv = {
  slots: ['m4', 'm4'],
  activeSlot: 0,
  mags: { m4: 30, lmg: 100, sniper: 10, rpg: 1, fastar: 30 },
  ammoPack: 180,
  rockets: 2,
  medkits: 1,
  smoke: 2,
  nvgEquipped: true,
  nvgOn: false,
  flashlightOn: false
};

const player = {
  x: SUPERBASE.spawnX, y: getWalkHeight(SUPERBASE.spawnX, SUPERBASE.spawnZ), z: SUPERBASE.spawnZ,
  vy: 0, grounded: true, yaw: -Math.PI / 2, pitch: 0, stance: 0, curEye: 1.65, lean: 0, leanTarget: 0,
  sprint: false, stamina: 100, hp: 100, alive: true, suppression: 0,
  ads: false, adsAmt: 0, auto: true, ammo: 30, magSize: 30, reserve: 180,
  reloadTimer: 0, reloadStage: 0, fireCd: 0, recoilPitch: 0, recoilKick: 0,
  stepDist: 0, bobPhase: 0, flashTimer: 0, hitTimer: 0, hurtFlash: 0
};

function isBlockedUi() {
  return mapOpen || invOpen || spawnOpen || commander.open || airSupport.menuOpen || economy.open || logistics.logOpen || logistics.dzOpen || logistics.spawnMapOpen;
}

function releaseMouseIfLocked() {
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    document.exitPointerLock();
  }
}

const CTRL_MODES = ['auto', 'pc', 'touch'];
const ctrlBtn = document.getElementById('btn-ctrl');
let ctrlMode = 'auto';
try {
  const savedCtrl = localStorage.getItem('alkestrel_ctrl_mode');
  if (CTRL_MODES.includes(savedCtrl)) ctrlMode = savedCtrl;
} catch {}

let pcModeOn = false;
function setPcMode(on) {
  pcModeOn = !!on;
  document.body.classList.toggle('pc-mode', pcModeOn);
}
function applyCtrlMode(mode) {
  ctrlMode = mode;
  try { localStorage.setItem('alkestrel_ctrl_mode', mode); } catch {}
  if (ctrlBtn) ctrlBtn.textContent = 'CTRL: ' + mode.toUpperCase();
  if (mode === 'pc') setPcMode(true);
  else if (mode === 'touch') { setPcMode(false); releaseMouseIfLocked(); }
  else {
    const nonTouchDesktop = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && navigator.maxTouchPoints === 0);
    setPcMode(nonTouchDesktop || document.pointerLockElement === canvas);
  }
}
function requestMouseLock() {
  if (ctrlMode === 'touch' || !deployed || !player.alive || isBlockedUi() || jets.active) return;
  if (ctrlMode === 'auto') setPcMode(true);
  if (document.pointerLockElement !== canvas && canvas && canvas.requestPointerLock) {
    try { Promise.resolve(canvas.requestPointerLock()).catch(() => {}); } catch {}
  }
}
let _lastPcCls = '';
function syncPcBodyClasses() {
  const locked = document.pointerLockElement === canvas;
  const uiOpen = !deployed || isBlockedUi();
  const inV = !!(vehicles && vehicles.active);
  const inH = !!(blackhawk && blackhawk.active);
  const inJ = !!(jets && jets.active);
  const key = `${locked ? 1 : 0}${uiOpen ? 1 : 0}${inV ? 1 : 0}${inH ? 1 : 0}${inJ ? 1 : 0}`;
  if (key === _lastPcCls) return;
  _lastPcCls = key;
  document.body.classList.toggle('pointer-locked', locked);
  document.body.classList.toggle('ui-open', uiOpen);
  document.body.classList.toggle('in-vehicle', inV);
  document.body.classList.toggle('in-heli', inH);
  document.body.classList.toggle('in-jet', inJ);
}
applyCtrlMode(ctrlMode);
safeBind('btn-ctrl', 'click', () => applyCtrlMode(CTRL_MODES[(CTRL_MODES.indexOf(ctrlMode) + 1) % CTRL_MODES.length]));
safeBind('pc-aim-badge', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); requestMouseLock(); });

function showToast(msg) {
  if (toastEl) { toastEl.textContent = msg; toastEl.style.opacity = '1'; toastTimer = 2.6; }
}

function triggerConcussion(strength = 0.6) {
  concussionAmt = Math.min(1.0, concussionAmt + strength);
  const ctx = audio.ctx;
  if (ctx && !audio.muted && strength > 0.4) {
    const t = ctx.currentTime, o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(2850, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.03 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.6);
  }
}

function damagePlayer(dmg) {
  if (!player.alive) return;
  const finalDmg = tacticalGear ? tacticalGear.absorbDamage(dmg) : dmg;
  player.hp = Math.max(0, player.hp - finalDmg);
  player.hurtFlash = 0.65; player.recoilPitch += 0.022;
  player.suppression = Math.min(1, player.suppression + 0.50);
  supHoldTimer = Math.max(supHoldTimer, 2.4); lastHitTime = simTime;
  audio.playImpact(true, 1.5);
  if (player.hp <= 0) {
    player.alive = false; firing = false; vehFiring = false; firePtr.id = null; vFirePtr.id = null;
    releaseMouseIfLocked();
    if (squad && squad.releaseDragBody) squad.releaseDragBody(true);
    if (fireBtn) fireBtn.classList.remove('active');
    if (vehFireBtn) vehFireBtn.classList.remove('active');
    if (jets.active) jets.exitPilot(true);
    if (vehicles.active) vehicles.exit(player);
    if (blackhawk.active) {
      blackhawk.active = false;
      if (blackhawk.hudEl) blackhawk.hudEl.style.display = 'none';
      if (blackhawk._stopAudio) blackhawk._stopAudio();
    }
    if (airSupport && airSupport.isLaserEquipped()) airSupport.setLaserEquipped(false);
    if (logistics && logistics.binoActive) logistics.setBinoActive(false);
    syncModeHud();
    if (kiaEl) kiaEl.style.display = 'flex';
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
const blackhawk = new BlackHawkManager(scene, world, audio, squad, { onToast: showToast, onPlayerHit: damagePlayer });
squad.blackhawk = blackhawk;

const jets = new JetManager(scene, world, audio, squad, vehicles, {
  onToast: showToast,
  onPlayerHit: damagePlayer,
  onModeChange: syncModeHud
});
jets.renderer = renderer;
squad.jets = jets;
if (!jets.findNearestEnterable) {
  jets.findNearestEnterable = function(px, pz) {
    if (this.active) return null;
    let best = null, bd = 8.5;
    for (let i = 0; i < this.fleet.length; i++) {
      const j = this.fleet[i]; if (j.crashed || j.missionLocked) continue;
      if (Math.hypot(j.x - px, j.z - pz) < bd) { bd = Math.hypot(j.x - px, j.z - pz); best = j; }
    }
    return best;
  };
}
const weaponView = createWeaponView();
const { rifle, flashMesh } = weaponView;
camera.add(rifle);

economy = new EconomySystem({
  onToast: showToast,
  getInv: () => inv,
  getSectors: () => SECTORS,
  getTacticalGear: () => tacticalGear,
  vehicles, blackhawk, squad,
  getPlayer: () => player,
  onWeaponUnlock: (id, equipNow) => { if (equipNow) assignWeaponToActiveSlot(id, true); },
  onInventoryDirty: () => { syncWeaponHud(); refreshInvUI(); }
});

if (typeof jets._deployHangarJet === 'function') {
  const _origDeployJet = jets._deployHangarJet.bind(jets);
  jets._deployHangarJet = (type, loc) => {
    if (!economy.hasJet(type)) {
      const p = PRICES.jets[type] || 20000;
      showToast(`UNLOCK ${type.toUpperCase()} IN SHOP ($${p.toLocaleString()})`);
      releaseMouseIfLocked();
      economy.tab = 'jets'; economy.setOpen(true);
      return false;
    }
    return _origDeployJet(type, loc);
  };
}
if (typeof jets.enterPilot === 'function') {
  const _origEnterJet = jets.enterPilot.bind(jets);
  jets.enterPilot = (jet) => {
    if (jet && !economy.hasJet(jet.type)) {
      const p = PRICES.jets[jet.type] || 20000;
      showToast(`UNLOCK ${jet.spec.short} IN SHOP ($${p.toLocaleString()})`);
      return false;
    }
    return _origEnterJet(jet);
  };
}

tacticalGear = new TacticalGearSystem({
  scene, camera, rifle, world, jets, squad, vehicles, audio,
  onToast: showToast
});

enemyTheater = new EnemyTheaterSystem({
  scene, world, jets, squad, vehicles, audio, economy,
  onToast: showToast,
  onConcussion: triggerConcussion
});

const _vehRayDir = new THREE.Vector3();
if (typeof vehicles.fireWeapon === 'function') {
  const _origVehFire = vehicles.fireWeapon.bind(vehicles);
  vehicles.fireWeapon = () => {
    const v = vehicles.active;
    const beforeCd = v ? (v.wpnCd || 0) : 0;
    const res = _origVehFire();
    if (v && (res || (v.wpnCd && v.wpnCd > beforeCd))) {
      camera.getWorldDirection(_vehRayDir);
      const isHeavy = (v.type === 'tank' || v.type === 'apc');
      const maxR = isHeavy ? 320 : 160;
      const dmg = v.type === 'tank' ? 280 : (v.type === 'apc' ? 75 : 22);
      for (let d = 8; d <= maxR; d += 6) {
        const rx = camera.position.x + _vehRayDir.x * d, ry = camera.position.y + _vehRayDir.y * d, rz = camera.position.z + _vehRayDir.z * d;
        if (enemyTheater.checkBulletHit(rx, ry, rz, dmg)) {
          if (v.type === 'tank') { jets.spawnExplosion(rx, ry, rz, 1.45); enemyTheater.checkAreaDamage(rx, ry, rz, 9, 260, player.x, player.z); }
          break;
        }
        if (ry <= getTerrainHeight(rx, rz)) {
          if (v.type === 'tank') { jets.spawnExplosion(rx, ry, rz, 1.4); enemyTheater.checkAreaDamage(rx, ry, rz, 8.5, 240, player.x, player.z); }
          break;
        }
      }
    }
    return res;
  };
}

const cinematic = installCinematicGraphics(scene, renderer, sun);
if (cinematic && cinematic.setEnabled) cinematic.setEnabled(false);

const smokeCan = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8), new THREE.MeshLambertMaterial({ color: 0xcc2626 }));
smokeCan.visible = false; scene.add(smokeCan);
const smokeMarker = { active: false, flying: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, timer: 0 };
const redPuffs = [], redGeo = new THREE.PlaneGeometry(2.1, 2.1);
const redMatBase = new THREE.MeshBasicMaterial({ map: _softSmokeTex, color: 0xe62929, transparent: true, opacity: 0.72, depthWrite: false });
for (let i = 0; i < 12; i++) {
  const m = new THREE.Mesh(redGeo, redMatBase.clone());
  m.visible = false; scene.add(m);
  redPuffs.push({ mesh: m, phase: i / 12, rot: i * 0.85, rotSpd: (i % 2 === 0 ? 1 : -1) * 0.35 });
}
const _throwDir = new THREE.Vector3();
function throwRedSmoke() {
  if (!player.alive) return;
  if (inv.smoke <= 0) { showToast('NO RED SMOKE LEFT (BUY IN SHOP)'); return; }
  inv.smoke--;
  camera.getWorldDirection(_throwDir);
  smokeMarker.active = true; smokeMarker.flying = true; smokeMarker.timer = 180;
  smokeMarker.x = camera.position.x + _throwDir.x * 0.6;
  smokeMarker.y = camera.position.y - 0.1;
  smokeMarker.z = camera.position.z + _throwDir.z * 0.6;
  smokeMarker.vx = _throwDir.x * 16.5; smokeMarker.vy = _throwDir.y * 16.5 + 4.2; smokeMarker.vz = _throwDir.z * 16.5;
  smokeCan.visible = true; smokeCan.position.set(smokeMarker.x, smokeMarker.y, smokeMarker.z);
  if (smokeBtn) smokeBtn.textContent = 'SMK:' + inv.smoke;
  if (invPackSmoke) invPackSmoke.textContent = 'RED SMOKE LZ: ' + inv.smoke;
  showToast('RED SMOKE OUT — MARKING LZ FOR UH-60!');
}
function updateRedSmoke(dt) {
  if (!smokeMarker.active) return;
  if (smokeMarker.flying) {
    smokeMarker.vy -= 15.0 * dt;
    smokeMarker.x += smokeMarker.vx * dt; smokeMarker.y += smokeMarker.vy * dt; smokeMarker.z += smokeMarker.vz * dt;
    smokeCan.rotation.x += 6 * dt; smokeCan.rotation.z += 4 * dt;
    const gy = getPlayerSurfaceY(smokeMarker.x, smokeMarker.z, smokeMarker.y + 0.5);
    if (smokeMarker.y <= gy + 0.08) {
      smokeMarker.y = gy + 0.08;
      if (Math.abs(smokeMarker.vy) > 3.2) { smokeMarker.vy = -smokeMarker.vy * 0.25; smokeMarker.vx *= 0.45; smokeMarker.vz *= 0.45; }
      else { smokeMarker.flying = false; smokeMarker.vx = 0; smokeMarker.vy = 0; smokeMarker.vz = 0; showToast('RED SMOKE ACTIVE — HELI PICKUP READY'); }
    }
    smokeCan.position.set(smokeMarker.x, smokeMarker.y, smokeMarker.z);
    for (const p of redPuffs) p.mesh.visible = false;
  } else {
    smokeMarker.timer -= dt;
    if (smokeMarker.timer <= 0) { smokeMarker.active = false; smokeCan.visible = false; for (const p of redPuffs) p.mesh.visible = false; return; }
    for (let i = 0; i < redPuffs.length; i++) {
      const p = redPuffs[i], t = (simTime * 0.30 + p.phase) % 1;
      p.mesh.visible = true;
      p.mesh.position.set(smokeMarker.x + t * 5.2 + Math.sin(simTime * 1.4 + i) * 0.9 * t, smokeMarker.y + 0.4 + t * 24.0, smokeMarker.z - t * 2.8 + Math.cos(simTime * 1.2 + i) * 0.9 * t);
      p.mesh.quaternion.copy(camera.quaternion);
      p.mesh.rotateZ(p.rot + simTime * p.rotSpd);
      p.mesh.scale.setScalar(0.58 + t * 3.9);
      p.mesh.material.opacity = (1 - t) * 0.74;
    }
  }
}
let markedTarget = null;
const commander = new CommanderSystem({
  world, squad, vehicles, blackhawk, player, WORLD_HALF, SUPERBASE, SECTORS,
  onToast: showToast, onRadio: (hi) => squad._playRadio && squad._playRadio(hi),
  getSmoke: () => smokeMarker,
  setCustomWp: (t) => { markedTarget = t; vehicles.setDestination(t); }
});

airSupport = new AirSupportSystem({
  scene, camera, world, jets, squad, vehicles, audio, economy, enemyTheater,
  onToast: showToast,
  onEquipChange: () => {
    if (invLaserBtn) {
      invLaserBtn.textContent = airSupport.isLaserEquipped() ? 'RED LASER: EQUIPPED (STOW)' : 'RED LASER: STOWED (EQUIP)';
      invLaserBtn.classList.toggle('on', airSupport.isLaserEquipped());
    }
    if (lsrHudBtn) lsrHudBtn.style.background = airSupport.isLaserEquipped() ? 'rgba(165,28,28,0.95)' : 'rgba(46,16,16,0.84)';
  }
});

logistics = new LogisticsSupportSystem({
  scene, camera, world, squad, vehicles, jets, economy, tacticalGear, airSupport, audio,
  onToast: showToast,
  onFeed: (t, c) => enemyTheater.pushFeed(t, c),
  onSetWaypoint: (wp) => { markedTarget = wp; vehicles.setDestination(wp); }
});

squad.economy = economy;
squad.onFeed = (t, c) => enemyTheater.pushFeed(t, c);
tacticalGear.enemyTheater = enemyTheater;
jets.enemyTheater = enemyTheater;
airSupport.enemyTheater = enemyTheater;
airSupport.logistics = logistics;
commander.economy = economy;
commander.jets = jets;
commander.airSupport = airSupport;
logistics.getPlayer = () => player;
logistics.onLaunchIllum = (x, y, z) => enemyTheater.launchIllumFlare(x, y, z);
logistics.onNewWar = () => { resetToBase(); showToast('NEW WAR STARTED'); };
logistics.onDeployAt = (x, z, label, isKia) => {
  if (isKia && kiaEl) kiaEl.style.display = 'none';
  if (squad && squad.releaseDragBody) squad.releaseDragBody(true);
  player.x = x; player.z = z; player.y = getWalkHeight(x, z);
  player.hp = 100; player.alive = true; player.suppression = 0; supHoldTimer = 0;
  tacticalGear.armor = 50; tacticalGear.syncUi();
  squad.respawnPlayerSupport(x, z);
  syncModeHud(); refreshInvUI();
  showToast('DEPLOYED: ' + label);
};

try {
  logistics.loadProgress();
} catch (err) {
  console.warn('Could not load saved progress:', err);
}

tgtCompassEl = document.createElement('div');
tgtCompassEl.style.cssText = 'position:fixed;left:50%;top:max(72px,calc(env(safe-area-inset-top) + 66px));transform:translateX(-50%);display:none;padding:2px 8px;background:rgba(16,20,16,0.72);border:1px solid rgba(255,196,90,0.45);border-radius:4px;font:bold 9px monospace;color:#ffd882;z-index:15;pointer-events:none;white-space:nowrap;';
document.body.appendChild(tgtCompassEl);

airQuickWrap = document.createElement('div');
airQuickWrap.id = 'air-quick-btns';
airQuickWrap.style.cssText = 'position:fixed;left:max(12px,env(safe-area-inset-left));top:max(114px,calc(env(safe-area-inset-top) + 106px));display:none;gap:5px;z-index:16;pointer-events:auto;font-family:monospace;';

lsrHudBtn = document.createElement('button');
lsrHudBtn.type = 'button'; lsrHudBtn.textContent = 'LSR';
lsrHudBtn.style.cssText = 'padding:5px 9px;background:rgba(46,16,16,0.86);border:1px solid rgba(255,80,80,0.68);color:#ffdede;font:bold 10px monospace;border-radius:5px;touch-action:none;';
lsrHudBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (!deployed || !player.alive || jets.active || vehicles.active || blackhawk.active) return;
  if (logistics.binoActive) logistics.setBinoActive(false);
  airSupport.toggleLaser();
});

airSupHudBtn = document.createElement('button');
airSupHudBtn.type = 'button'; airSupHudBtn.textContent = 'AIR SUP';
airSupHudBtn.style.cssText = 'padding:5px 9px;background:rgba(20,34,48,0.88);border:1px solid rgba(124,192,255,0.62);color:#e2f2ff;font:bold 10px monospace;border-radius:5px;touch-action:none;';
airSupHudBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (!deployed || !player.alive) return;
  const next = !airSupport.menuOpen;
  if (next) releaseMouseIfLocked();
  mapOpen = false; invOpen = false; spawnOpen = false; commander.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
  if (tmapEl) tmapEl.style.display = 'none'; if (invModal) invModal.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none';
  airSupport.setOpen(next);
});
airQuickWrap.append(lsrHudBtn, airSupHudBtn);
document.body.appendChild(airQuickWrap);

if (invModal) {
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:center;padding:6px 0;flex-wrap:wrap;';
  invLaserBtn = document.createElement('button');
  invLaserBtn.type = 'button'; invLaserBtn.textContent = 'RED LASER: STOWED (EQUIP)';
  invLaserBtn.style.cssText = 'padding:8px 14px;background:#4a1c1c;border:1px solid #ff6464;color:#ffecec;font:bold 11px monospace;border-radius:5px;';
  invLaserBtn.addEventListener('click', () => { closeInventory(); airSupport.toggleLaser(); });
  const invShopBtn = document.createElement('button');
  invShopBtn.type = 'button'; invShopBtn.textContent = 'OPEN SHOP ($)';
  invShopBtn.style.cssText = 'padding:8px 14px;background:#4a3d1a;border:1px solid #f0cf6c;color:#fff4d0;font:bold 11px monospace;border-radius:5px;';
  invShopBtn.addEventListener('click', () => { closeInventory(); economy.setOpen(true); });
  row.append(invLaserBtn, invShopBtn);
  const host = invArmory && invArmory.parentElement ? invArmory.parentElement : invModal;
  host.appendChild(row);
}

safeBind('cmd-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  const next = !commander.open;
  if (next) releaseMouseIfLocked();
  mapOpen = false; invOpen = false; spawnOpen = false; airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
  if (tmapEl) tmapEl.style.display = 'none'; if (invModal) invModal.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none';
  commander.setOpen(next);
});
safeBind('btn-jets', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  releaseMouseIfLocked();
  if (jets.openHangarMenu) jets.openHangarMenu();
});
safeBind('recruit-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (nearbyRecruit) squad.recruitSoldier(nearbyRecruit, commander.selectedSquadId); });
safeBind('jet-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (nearbyJet && jets.enterPilot(nearbyJet)) syncModeHud(); });
safeBind('btn-smoke', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); throwRedSmoke(); });
safeBind('inv-use-smoke', 'click', () => { closeInventory(); throwRedSmoke(); });

safeBind('drag-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (squad && squad.toggleDragBody) squad.toggleDragBody(player.x, player.z);
});
safeBind('revive-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  const nd = squad && squad.findNearestDowned ? squad.findNearestDowned(player.x, player.z) : null;
  if (nd && squad.reviveDowned) {
    const hasMed = inv.medkits > 0;
    if (hasMed) inv.medkits--;
    const res = squad.reviveDowned(nd, 0.5, hasMed);
    if (res === 'done' || hasMed) {
      syncWeaponHud();
      refreshInvUI();
    }
  }
});

const invCharCtx = invCharCanvas ? invCharCanvas.getContext('2d') : null;
const _invGlSize = new THREE.Vector2();
const invScene = new THREE.Scene();
invScene.background = new THREE.Color(0x28241d);
const invCam = new THREE.PerspectiveCamera(36, 190 / 220, 0.1, 20);
invCam.position.set(0, 1.08, 3.65); invCam.lookAt(0, 0.96, 0);
invScene.add(new THREE.HemisphereLight(0xdce8dc, 0x4b4235, 1.25));
const invDir = new THREE.DirectionalLight(0xfff0d0, 1.4); invDir.position.set(2.5, 4, 3); invScene.add(invDir);
const invRim = new THREE.DirectionalLight(0x9fc8ff, 0.75); invRim.position.set(-2.5, 2.2, -3.0); invScene.add(invRim);
const invPedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.62, 0.70, 0.08, 24),
  new THREE.MeshLambertMaterial({ color: 0x3b3529 })
);
invPedestal.position.y = -0.04;
invScene.add(invPedestal);
const invPedRing = new THREE.Mesh(
  new THREE.RingGeometry(0.56, 0.61, 24),
  new THREE.MeshBasicMaterial({ color: 0x9fc48d, side: THREE.DoubleSide })
);
invPedRing.rotation.x = -Math.PI / 2;
invPedRing.position.y = 0.042;
invPedestal.add(invPedRing);

const invSoldier = createSoldierMesh(0, 0, squad.shared);
if (invSoldier && invSoldier.root) invScene.add(invSoldier.root);
const invNvgMesh = new THREE.Group();
const nvgBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.08), new THREE.MeshLambertMaterial({ color: 0x1c201c }));
nvgBar.position.set(0, 1.72, 0.15);
const invNvgTubes = [];
for (const sx of [-0.045, 0.045]) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x266a3c });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 8), mat);
  tube.rotation.x = Math.PI / 2; tube.position.set(sx, 1.70, 0.19);
  invNvgMesh.add(tube);
  invNvgTubes.push(tube);
}
invNvgMesh.add(nvgBar);
if (invSoldier && invSoldier.body) invSoldier.body.add(invNvgMesh);

let invRotY = 0.25, invDrag = false, invDragX = 0;
if (invCharCanvas) {
  invCharCanvas.style.cursor = 'grab';
  invCharCanvas.addEventListener('pointerdown', e => {
    invDrag = true; invDragX = e.clientX; invCharCanvas.style.cursor = 'grabbing'; e.stopPropagation();
  });
  window.addEventListener('pointermove', e => { if (!invDrag) return; invRotY += (e.clientX - invDragX) * 0.015; invDragX = e.clientX; });
  const endInvDrag = () => { invDrag = false; invCharCanvas.style.cursor = 'grab'; };
  window.addEventListener('pointerup', endInvDrag);
  window.addEventListener('pointercancel', endInvDrag);
}

function renderInvPreview(dt) {
  if (!invOpen || !invCharCanvas || !invCharCtx || !invSoldier || !invSoldier.root) return;
  if (!invDrag) invRotY += dt * 0.45;
  invSoldier.root.rotation.y = invRotY;
  invPedestal.rotation.y = invRotY;
  invNvgMesh.visible = !!inv.nvgEquipped;
  for (let i = 0; i < invNvgTubes.length; i++) {
    invNvgTubes[i].material.color.setHex(inv.nvgOn ? 0x5eff90 : 0x266a3c);
  }
  invSoldier.root.position.y = Math.sin(simTime * 2.2) * 0.012;

  renderer.getDrawingBufferSize(_invGlSize);
  const glW = Math.max(1, _invGlSize.x), glH = Math.max(1, _invGlSize.y);
  const pw = Math.min(invCharCanvas.width, glW);
  const ph = Math.min(invCharCanvas.height, glH);
  const prevScissor = renderer.getScissorTest();
  const prevTone = renderer.toneMappingExposure;

  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, pw, ph);
  renderer.setScissor(0, 0, pw, ph);
  renderer.toneMappingExposure = 1.15;
  renderer.clear();
  renderer.render(invScene, invCam);

  invCharCtx.clearRect(0, 0, invCharCanvas.width, invCharCanvas.height);
  invCharCtx.drawImage(
    renderer.domElement,
    0, glH - ph, pw, ph,
    0, 0, invCharCanvas.width, invCharCanvas.height
  );

  renderer.toneMappingExposure = prevTone;
  renderer.setScissorTest(prevScissor);
  renderer.setViewport(0, 0, glW, glH);

  const spec = curWeaponSpec();
  invCharCtx.fillStyle = 'rgba(14, 14, 10, 0.58)';
  invCharCtx.fillRect(0, invCharCanvas.height - 34, invCharCanvas.width, 34);
  invCharCtx.font = 'bold 10px monospace';
  invCharCtx.textAlign = 'left';
  invCharCtx.fillStyle = '#efe4c6';
  invCharCtx.fillText(spec.short + (inv.activeSlot === 0 ? ' [SLOT 1]' : ' [SLOT 2]'), 8, invCharCanvas.height - 19);
  invCharCtx.font = '9px monospace';
  invCharCtx.fillStyle = inv.nvgOn ? '#6cff96' : (inv.nvgEquipped ? '#9fc48d' : '#b89f86');
  invCharCtx.fillText(
    (inv.nvgOn ? 'NVG: ON' : (inv.nvgEquipped ? 'NVG: RDY' : 'NVG: OFF')) + ' · HP ' + Math.round(player.hp) + '%',
    8, invCharCanvas.height - 6
  );
  invCharCtx.textAlign = 'right';
  invCharCtx.fillStyle = 'rgba(218, 206, 174, 0.55)';
  invCharCtx.fillText('DRAG', invCharCanvas.width - 8, 13);
}
function curWeaponId() { return inv.slots[inv.activeSlot]; }
function curWeaponSpec() { return WEAPON_SPECS[curWeaponId()] || WEAPON_SPECS.m4; }

function syncWeaponHud() {
  const spec = curWeaponSpec(), res = spec.kind === 'rocket' ? inv.rockets : inv.ammoPack;
  player.reserve = res;
  if (wpnNameEl) wpnNameEl.textContent = spec.name;
  if (ammoEl) ammoEl.textContent = player.ammo + ' / ' + res;
  if (modeBtn) modeBtn.textContent = spec.auto ? 'AUTO' : 'SEMI';
  if (wpnSwapBtn) wpnSwapBtn.textContent = WEAPON_SPECS[inv.slots[1 - inv.activeSlot]].short;
  if (smokeBtn) smokeBtn.textContent = 'SMK:' + inv.smoke;
}

function equipSlot(idx) {
  if (airSupport.isLaserEquipped()) airSupport.setLaserEquipped(false);
  if (logistics.binoActive) logistics.setBinoActive(false);
  inv.mags[curWeaponId()] = player.ammo; inv.activeSlot = idx;
  const newId = curWeaponId(), spec = WEAPON_SPECS[newId];
  weaponView.setWeapon(newId);
  player.ammo = Math.min(spec.magSize, inv.mags[newId] !== undefined ? inv.mags[newId] : spec.magSize);
  player.magSize = spec.magSize; player.auto = spec.auto; player.reloadTimer = 0; player.fireCd = 0.15; player.ads = false;
  const adsBtn = document.getElementById('btn-ads'); if (adsBtn) adsBtn.classList.remove('toggled');
  if (sniperScope) sniperScope.style.display = 'none';
  syncWeaponHud(); refreshInvUI();
}

function assignWeaponToActiveSlot(id, skipOwnedCheck = false) {
  if (!WEAPON_SPECS[id]) return;
  if (!skipOwnedCheck && !economy.hasWeapon(id)) {
    const p = PRICES.weapons[id] || 3000;
    showToast(`BUY ${WEAPON_SPECS[id].name} IN SHOP ($${p.toLocaleString()})`);
    closeInventory(); economy.tab = 'weapons'; economy.setOpen(true);
    return;
  }
  if (airSupport.isLaserEquipped()) airSupport.setLaserEquipped(false);
  inv.mags[curWeaponId()] = player.ammo; inv.slots[inv.activeSlot] = id;
  weaponView.setWeapon(id);
  const spec = WEAPON_SPECS[id];
  player.ammo = Math.min(spec.magSize, inv.mags[id] !== undefined ? inv.mags[id] : spec.magSize);
  player.magSize = spec.magSize; player.auto = spec.auto; player.reloadTimer = 0;
  syncWeaponHud(); refreshInvUI(); showToast('EQUIPPED ' + spec.name);
}

function refreshInvUI() {
  if (invS0Name) invS0Name.textContent = '1: ' + WEAPON_SPECS[inv.slots[0]].name;
  if (invS1Name) invS1Name.textContent = '2: ' + WEAPON_SPECS[inv.slots[1]].name;
  if (invSlot0) invSlot0.classList.toggle('active', inv.activeSlot === 0);
  if (invSlot1) invSlot1.classList.toggle('active', inv.activeSlot === 1);
  if (invS0Use) invS0Use.textContent = inv.activeSlot === 0 ? 'ACTIVE' : 'EQUIP';
  if (invS1Use) invS1Use.textContent = inv.activeSlot === 1 ? 'ACTIVE' : 'EQUIP';
  if (invArmory) invArmory.querySelectorAll('button').forEach(b => b.classList.toggle('eq', inv.slots.includes(b.dataset.wpn)));
  if (invPackAmmo) invPackAmmo.textContent = `AMMO: ${inv.ammoPack} · RKT: ${inv.rockets}`;
  if (invPackMed) invPackMed.textContent = `MED: ${inv.medkits}`;
  if (invPackSmoke) invPackSmoke.textContent = `RED SMOKE LZ: ${inv.smoke}`;
  if (invNvgEqBtn) { invNvgEqBtn.textContent = inv.nvgEquipped ? 'EQUIPPED' : 'STOWED'; invNvgEqBtn.classList.toggle('on', inv.nvgEquipped); }
  if (nvgBtn) { nvgBtn.style.display = inv.nvgEquipped ? 'inline-block' : 'none'; nvgBtn.classList.toggle('toggled', inv.nvgEquipped && inv.nvgOn); }
  if (flBtn) flBtn.classList.toggle('toggled', inv.flashlightOn);
  invNvgMesh.visible = inv.nvgEquipped;
  if (invLaserBtn) {
    invLaserBtn.textContent = airSupport.isLaserEquipped() ? 'RED LASER: EQUIPPED (STOW)' : 'RED LASER: STOWED (EQUIP)';
    invLaserBtn.classList.toggle('on', airSupport.isLaserEquipped());
  }
  if (activeTrunk && activeTrunk.trunk) {
    if (invTrunkCol) invTrunkCol.style.display = 'flex';
    if (invTrunkTitle) invTrunkTitle.textContent = activeTrunk.spec.name + ' TRUNK';
    if (invTrAmmo) invTrAmmo.textContent = 'AMMO CRATES: ' + activeTrunk.trunk.ammoCrates;
    if (invTrRkt) invTrRkt.textContent = 'ROCKETS: ' + activeTrunk.trunk.rockets;
    if (invTrMed) invTrMed.textContent = 'MEDKITS: ' + activeTrunk.trunk.medkits;
  } else if (invTrunkCol) invTrunkCol.style.display = 'none';
}

function toggleNvg() {
  if (!inv.nvgEquipped) { showToast('EQUIP NVG HELMET IN INVENTORY'); return; }
  inv.nvgOn = !inv.nvgOn;
  if (nvgOverlay) nvgOverlay.style.display = inv.nvgOn ? 'block' : 'none';
  if (nvgBtn) nvgBtn.classList.toggle('toggled', inv.nvgOn);
  audio.playNvgClick(inv.nvgOn); showToast(inv.nvgOn ? 'NIGHT VISION: ON' : 'NIGHT VISION: OFF');
}
function toggleFlashlight() {
  inv.flashlightOn = !inv.flashlightOn;
  if (flBtn) flBtn.classList.toggle('toggled', inv.flashlightOn);
  showToast(inv.flashlightOn ? 'TACTICAL LIGHT: ON' : 'TACTICAL LIGHT: OFF');
}
function openInventory(trunkTarget = null) {
  releaseMouseIfLocked();
  activeTrunk = trunkTarget; invOpen = true; mapOpen = false; spawnOpen = false; commander.setOpen(false); airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
  if (tmapEl) tmapEl.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none'; if (invModal) invModal.style.display = 'flex';
  firing = false; vehFiring = false; refreshInvUI();
}
function closeInventory() { invOpen = false; if (invModal) invModal.style.display = 'none'; activeTrunk = null; }

safeBind('inv-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (invOpen) closeInventory(); else openInventory(null); });
safeBind('inv-close', 'click', closeInventory);
safeBind('inv-s0-use', 'click', () => equipSlot(0));
safeBind('inv-s1-use', 'click', () => equipSlot(1));
if (invArmory) invArmory.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => assignWeaponToActiveSlot(btn.dataset.wpn)));
safeBind('inv-btn-nvg-eq', 'click', () => { inv.nvgEquipped = !inv.nvgEquipped; if (!inv.nvgEquipped) { inv.nvgOn = false; if (nvgOverlay) nvgOverlay.style.display = 'none'; } refreshInvUI(); });
safeBind('inv-use-med', 'click', () => {
  if (inv.medkits <= 0) { showToast('NO MEDKITS'); return; }
  if (player.hp >= 100) { showToast('FULL HEALTH'); return; }
  inv.medkits--; player.hp = Math.min(100, player.hp + 55); showToast('MEDKIT USED (+55 HP)'); refreshInvUI();
});
safeBind('inv-tr-take-ammo', 'click', () => { if (!activeTrunk || activeTrunk.trunk.ammoCrates <= 0) return; activeTrunk.trunk.ammoCrates--; inv.ammoPack += 60; syncWeaponHud(); refreshInvUI(); showToast('+60 AMMO FROM TRUNK'); });
safeBind('inv-tr-take-rkt', 'click', () => { if (!activeTrunk || activeTrunk.trunk.rockets <= 0) return; activeTrunk.trunk.rockets--; inv.rockets += 1; syncWeaponHud(); refreshInvUI(); showToast('+1 RPG ROCKET FROM TRUNK'); });
safeBind('inv-tr-take-med', 'click', () => { if (!activeTrunk || activeTrunk.trunk.medkits <= 0) return; activeTrunk.trunk.medkits--; inv.medkits += 1; refreshInvUI(); showToast('+1 MEDKIT FROM TRUNK'); });
safeBind('inv-tr-store', 'click', () => { if (!activeTrunk || inv.ammoPack < 30) { showToast('NEED 30 AMMO TO STORE'); return; } inv.ammoPack -= 30; activeTrunk.trunk.ammoCrates++; syncWeaponHud(); refreshInvUI(); showToast('STORED AMMO IN TRUNK'); });

safeBind('nvg-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleNvg(); });
safeBind('fl-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleFlashlight(); });
safeBind('btn-wpn-swap', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); equipSlot(1 - inv.activeSlot); });
safeBind('trunk-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (nearbyTrunk) openInventory(nearbyTrunk); });

safeBind('spawn-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); releaseMouseIfLocked(); economy.tab = 'vehicles'; economy.setOpen(true); });
if (spawnList) {
  spawnList.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.sp, cost = PRICES.vehicles[id] || 3000;
      if (economy.spend(cost, id.toUpperCase())) { vehicles.spawnInGarage(id); spawnOpen = false; if (spawnModal) spawnModal.style.display = 'none'; }
    });
  });
}
safeBind('spawn-close', 'click', () => { spawnOpen = false; if (spawnModal) spawnModal.style.display = 'none'; });

function syncModeHud() {
  const inV = !!vehicles.active, inH = !!blackhawk.active, inJ = !!jets.active;
  const inAny = inV || inH || inJ;
  if (infControls) infControls.style.display = inAny ? 'none' : 'block';
  const jz = document.getElementById('joy-zone'), lz = document.getElementById('look-zone');
  if (jz) jz.style.display = inJ ? 'none' : 'block';
  if (lz) lz.style.display = inJ ? 'none' : 'block';
  if (vehHud) vehHud.style.display = inV ? 'block' : 'none';
  if (modeBtn) modeBtn.style.display = inAny ? 'none' : 'inline-block';
  if (flBtn) flBtn.style.display = inAny ? 'none' : 'inline-block';
  if (smokeBtn) smokeBtn.style.display = inAny ? 'none' : 'inline-block';
  if (nvgBtn) nvgBtn.style.display = (!inJ && inv.nvgEquipped) ? 'inline-block' : 'none';
  if (airQuickWrap) airQuickWrap.style.display = (deployed && !inAny) ? 'flex' : 'none';
  if (economy) economy.setHudVisible(deployed && !inJ);
  if (tacticalGear) tacticalGear.setHudVisible(deployed && !inAny);
  if (logistics) logistics.setHudVisible(deployed && !inAny);
  if (inAny) {
    if (squad && squad.releaseDragBody) squad.releaseDragBody(true);
    firing = false; vehFiring = false;
    if (airSupport && airSupport.isLaserEquipped()) airSupport.setLaserEquipped(false);
    if (logistics && logistics.binoActive) logistics.setBinoActive(false);
    if (vehPrompt) vehPrompt.style.display = 'none'; if (trunkPrompt) trunkPrompt.style.display = 'none';
    if (spawnPrompt) spawnPrompt.style.display = 'none'; if (recruitPrompt) recruitPrompt.style.display = 'none';
    if (jetPrompt) jetPrompt.style.display = 'none'; if (doorPrompt) doorPrompt.style.display = 'none';
    if (revivePrompt) revivePrompt.style.display = 'none'; if (dragPrompt) dragPrompt.style.display = 'none';
    if (sniperScope) sniperScope.style.display = 'none'; if (crosshair) crosshair.style.opacity = '0';
  } else if (vehScope) vehScope.style.display = 'none';
  syncPcBodyClasses();
  syncWeaponHud();
}
const GFX_ORDER = ['LOW', 'MED', 'HIGH'];
let gfxIdx = 1, renderWidth = 854, targetFps = 60, muted = false, _lastAnisoApplied = -1;
function applyAnisotropy(level) {
  const want = Math.max(1, Math.min(level, _maxAniso));
  if (want === _lastAnisoApplied || !world.anisoTextures) return;
  _lastAnisoApplied = want;
  for (let i = 0; i < world.anisoTextures.length; i++) {
    const t = world.anisoTextures[i];
    if (t && t.anisotropy !== want) { t.anisotropy = want; t.needsUpdate = true; }
  }
}
function applyResolution() {
  const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight), aspect = vw / vh;
  const w = Math.max(1, Math.min(vw * (window.devicePixelRatio || 1), renderWidth)), h = Math.max(1, Math.round(w / aspect));
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w), h, false);
  camera.aspect = aspect; camera.updateProjectionMatrix();
  if (resEl) resEl.textContent = Math.round(w) + 'x' + h;
}
function applyGraphicsPreset(idx) {
  gfxIdx = idx; const mode = GFX_ORDER[gfxIdx];
  let aniso = 4;
  if (mode === 'LOW') { camera.far = 620; scene.fog.density = 0.0028; renderWidth = 720; aniso = 2; }
  else if (mode === 'MED') { camera.far = 720; scene.fog.density = 0.0019; renderWidth = 854; aniso = 4; }
  else { camera.far = 840; scene.fog.density = 0.0015; renderWidth = 1280; aniso = 4; }
  renderer.shadowMap.enabled = false;
  sun.castShadow = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  if (cinematic && cinematic.setEnabled) cinematic.setEnabled(false);
  applyAnisotropy(aniso);
  const bg = document.getElementById('btn-gfx'), br = document.getElementById('btn-res');
  if (bg) bg.textContent = 'GFX: ' + mode;
  if (br) br.textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : (renderWidth >= 800 ? '480P' : '405P')));
  applyResolution();
}
applyGraphicsPreset(1);
window.addEventListener('resize', applyResolution);
window.addEventListener('orientationchange', () => setTimeout(applyResolution, 150));

const compassLabels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
if (compassStrip) {
  for (let d = 0; d <= 720; d += 15) {
    const norm = d % 360, tick = document.createElement('div');
    tick.className = 'c-tick' + (norm % 45 === 0 ? ' major' : ''); tick.style.left = (d * 3) + 'px';
    const lbl = compassLabels[norm] || (norm % 30 === 0 ? String(norm) : '');
    if (lbl) tick.textContent = lbl; compassStrip.appendChild(tick);
  }
}

const bullets = [], bulletGeo = new THREE.BoxGeometry(0.048, 0.048, 1.65);
const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffeba0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
const rocketGeo = new THREE.ConeGeometry(0.095, 0.68, 8); rocketGeo.rotateX(Math.PI / 2);
const rocketMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
for (let i = 0; i < 20; i++) {
  const m = new THREE.Mesh(bulletGeo, bulletMat); m.visible = false; scene.add(m);
  bullets.push({ active: false, isRocket: false, dmg: 100, splash: 0, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, trailClock: 0 });
}
const _tmpLookVec = new THREE.Vector3();

const puffs = [], puffGeo = new THREE.PlaneGeometry(0.62, 0.62);
for (let i = 0; i < 22; i++) {
  const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ map: _softSmokeTex, color: 0xa69d85, transparent: true, opacity: 0.72, depthWrite: false }));
  m.visible = false; scene.add(m); puffs.push({ active: false, mesh: m, life: 0, maxLife: 0.45, grow: 2.2, rot: 0, rotSpd: 0 });
}
function spawnPuff(x, y, z, hard, hexOverride = 0, scale0 = 0.55, grow = 2.2, maxLife = 0.45) {
  const p = puffs.find(o => !o.active) || puffs[0];
  p.active = true; p.life = maxLife; p.maxLife = maxLife; p.grow = grow;
  p.rot = Math.random() * Math.PI * 2; p.rotSpd = (Math.random() - 0.5) * 1.4;
  p.mesh.visible = true;
  p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(scale0);
  p.mesh.material.color.setHex(hexOverride || (hard ? 0xffe094 : 0xc2aa7c)); p.mesh.material.opacity = hard ? 0.90 : 0.78;
}

const MAX_BLOBS = 96;
const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
const blobMat = new THREE.MeshBasicMaterial({
  map: makeBlobShadowTex(), transparent: true, opacity: 0.62,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5
});
const blobIM = new THREE.InstancedMesh(blobGeo, blobMat, MAX_BLOBS);
blobIM.frustumCulled = false;
blobIM.count = 0;
scene.add(blobIM);
const _shDummy = new THREE.Object3D();

function updateBlobShadows(px, pz) {
  blobMat.opacity = 0.62 * (1 - dayNight.nightFactor * 0.74);
  let idx = 0;
  const pushBlob = (x, y, z, sx, sz, yaw = 0) => {
    if (idx >= MAX_BLOBS) return;
    _shDummy.position.set(x, y, z);
    _shDummy.rotation.set(0, yaw, 0);
    _shDummy.scale.set(sx, 1, sz);
    _shDummy.updateMatrix();
    blobIM.setMatrixAt(idx++, _shDummy.matrix);
  };

  for (let i = 0; i < vehicles.list.length; i++) {
    const v = vehicles.list[i];
    if (!v.root || !v.root.visible) continue;
    const gy = getWalkHeight(v.x, v.z);
    pushBlob(v.x, Math.max(v.y, gy) + 0.14, v.z, v.spec.halfW * 2.55, v.spec.halfL * 2.45, v.yaw);
  }
  if (blackhawk && blackhawk.x !== undefined) {
    const gy = getWalkHeight(blackhawk.x, blackhawk.z);
    const agl = Math.max(0, (blackhawk.y !== undefined ? blackhawk.y : gy) - gy);
    if (agl < 115) {
      const fade = Math.max(0.22, 1 - agl / 125);
      pushBlob(blackhawk.x, gy + 0.15, blackhawk.z, 6.4 * fade, 13.8 * fade, blackhawk.yaw || 0);
    }
  }
  if (jets && Array.isArray(jets.fleet)) {
    for (let i = 0; i < jets.fleet.length; i++) {
      const j = jets.fleet[i];
      if (!j || j.crashed) continue;
      const gy = getWalkHeight(j.x, j.z);
      const agl = Math.max(0, (j.y !== undefined ? j.y : gy) - gy);
      if (agl < 125) {
        const fade = Math.max(0.18, 1 - agl / 140);
        pushBlob(j.x, gy + 0.15, j.z, 11.8 * fade, 15.2 * fade, j.yaw || 0);
      }
    }
  }
  if (player.alive && !vehicles.active && !blackhawk.active && !jets.active) {
    pushBlob(player.x, player.y + 0.135, player.z, 1.15, 1.15, player.yaw);
  }
  if (squad && Array.isArray(squad.units)) {
    for (let i = 0; i < squad.units.length && idx < MAX_BLOBS; i++) {
      const u = squad.units[i];
      if (!u || !u.alive || u.inVehicle || (u.root && !u.root.visible)) continue;
      if (Math.abs(u.x - px) > 125 || Math.abs(u.z - pz) > 125) continue;
      const uy = u.y !== undefined ? u.y : getWalkHeight(u.x, u.z);
      pushBlob(u.x, uy + 0.135, u.z, 1.05, 1.05, 0);
    }
  }
  blobIM.count = idx;
  if (idx > 0) blobIM.instanceMatrix.needsUpdate = true;
}

const casings = [];
const casingGeo = new THREE.BoxGeometry(0.012, 0.012, 0.044);
const casingMat = new THREE.MeshBasicMaterial({ color: 0xe0be62 });
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(casingGeo, casingMat); m.visible = false; scene.add(m);
  casings.push({ active: false, mesh: m, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0 });
}
let _casIdx = 0;
const _casRight = new THREE.Vector3(), _casUp = new THREE.Vector3();
function spawnCasing() {
  const c = casings[_casIdx]; _casIdx = (_casIdx + 1) % casings.length;
  _casRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  _casUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  c.active = true; c.life = 0.42;
  c.mesh.visible = true;
  c.mesh.position.copy(camera.position).addScaledVector(_fwd, 0.34).addScaledVector(_casRight, player.ads ? 0.06 : 0.14).addScaledVector(_casUp, -0.07);
  const spd = 2.0 + Math.random() * 1.1;
  c.vx = _casRight.x * spd + (Math.random() - 0.5) * 0.4;
  c.vy = _casUp.y * (1.2 + Math.random() * 0.6);
  c.vz = _casRight.z * spd + (Math.random() - 0.5) * 0.4;
  c.rx = 16 + Math.random() * 14; c.ry = 12 + Math.random() * 12;
}

const mapState = { cx: SUPERBASE.cx, cz: SUPERBASE.cz, half: 3000, wpMode: 'city' };
function getMapTransform() {
  const W = tmapCanvas ? tmapCanvas.width : 380, H = tmapCanvas ? tmapCanvas.height : 360;
  const half = Math.max(110, Math.min(WORLD_HALF, mapState.half));
  mapState.half = half;
  const maxPan = Math.max(0, WORLD_HALF - half * 0.5);
  mapState.cx = Math.max(-maxPan, Math.min(maxPan, mapState.cx));
  mapState.cz = Math.max(-maxPan, Math.min(maxPan, mapState.cz));
  const scale = W / (half * 2);
  return { W, H, half, scale, toMapX: wx => (wx - (mapState.cx - half)) * scale, toMapZ: wz => (wz - (mapState.cz - half)) * scale, toWorldX: mx => mx / scale + (mapState.cx - half), toWorldZ: my => my / scale + (mapState.cz - half) };
}
function updateMapWpInfo() {
  if (!tmapWpInfo) return;
  if (!markedTarget) { tmapWpInfo.textContent = mapState.wpMode === 'drop' ? 'TAP TO DROP WAYPOINT' : '25 CITIES · DRAG · PINCH ZOOM'; return; }
  const d = Math.round(Math.hypot(markedTarget.x - player.x, markedTarget.z - player.z));
  const dTxt = d >= 1000 ? (d / 1000).toFixed(1) + 'km' : d + 'm';
  const lbl = markedTarget.id ? `SEC ${markedTarget.id} ${markedTarget.name}` : (markedTarget.name || 'CUSTOM WP');
  tmapWpInfo.textContent = `${lbl} · ${dTxt}${vehicles.active ? ' · AI READY' : ''}`;
}
function drawTacticalMap() {
  if (!tmapCanvas || !tmapCtx) return;
  const { W, H, half, scale, toMapX, toMapZ } = getMapTransform();
  const g = tmapCtx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3a3428'); g.addColorStop(0.55, '#332c20'); g.addColorStop(1, '#2b251b');
  tmapCtx.fillStyle = g; tmapCtx.fillRect(0, 0, W, H);

  const step = half > 1600 ? 1000 : (half > 600 ? 500 : (half > 250 ? 100 : 50));
  tmapCtx.strokeStyle = 'rgba(220,206,174,0.12)'; tmapCtx.lineWidth = 1;
  for (let gx = Math.floor((mapState.cx - half) / step) * step; gx <= mapState.cx + half; gx += step) { const px = toMapX(gx); tmapCtx.beginPath(); tmapCtx.moveTo(px, 0); tmapCtx.lineTo(px, H); tmapCtx.stroke(); }
  for (let gz = Math.floor((mapState.cz - half) / step) * step; gz <= mapState.cz + half; gz += step) { const pz = toMapZ(gz); tmapCtx.beginPath(); tmapCtx.moveTo(0, pz); tmapCtx.lineTo(W, pz); tmapCtx.stroke(); }

  if (half > 400) {
    tmapCtx.fillStyle = 'rgba(138,118,86,0.34)';
    for (let i = 0; i < SECTORS.length; i++) { const s = SECTORS[i], r = s.isMajor ? 118 : (s.compact ? 68 : 96); tmapCtx.fillRect(toMapX(s.x - r), toMapZ(s.z - r), r * 2 * scale, r * 2 * scale); }
  }

  const rStep = half > 1200 ? 140 : 60;
  tmapCtx.strokeStyle = '#5f8d9c'; tmapCtx.lineWidth = Math.max(4, 34 * scale); tmapCtx.beginPath();
  for (let wx = -WORLD_HALF; wx <= WORLD_HALF; wx += rStep) { const mx = toMapX(wx), mz = toMapZ(world.riverCenterZ(wx)); if (wx === -WORLD_HALF) tmapCtx.moveTo(mx, mz); else tmapCtx.lineTo(mx, mz); }
  tmapCtx.stroke();
  tmapCtx.strokeStyle = '#2d5868'; tmapCtx.lineWidth = Math.max(2, 24 * scale); tmapCtx.stroke();

  const minX = mapState.cx - half - 25, maxX = mapState.cx + half + 25, minZ = mapState.cz - half - 25, maxZ = mapState.cz + half + 25;
  for (let i = 0; i < world.roads.length; i++) {
    const r = world.roads[i];
    if (Math.max(r[0], r[2]) < minX || Math.min(r[0], r[2]) > maxX || Math.max(r[1], r[3]) < minZ || Math.min(r[1], r[3]) > maxZ) continue;
    if (half > 900 && Math.abs(r[2] - r[0]) + Math.abs(r[3] - r[1]) < 190) continue;
    tmapCtx.strokeStyle = r[5] ? '#888072' : '#9c8662'; tmapCtx.lineWidth = Math.max(1.0, r[4] * 2 * scale);
    tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(r[0]), toMapZ(r[1])); tmapCtx.lineTo(toMapX(r[2]), toMapZ(r[3])); tmapCtx.stroke();
  }
  if (half <= 480 && world.mapBuildings) {
    for (let i = 0; i < world.mapBuildings.length; i++) {
      const b = world.mapBuildings[i];
      if (b.x + b.w < minX || b.x - b.w > maxX || b.z + b.d < minZ || b.z - b.d > maxZ) continue;
      tmapCtx.fillStyle = b.kind === 1 ? '#5b7a94' : (b.kind === 2 ? '#4b7772' : '#c0ab86');
      tmapCtx.fillRect(toMapX(b.x - b.w * 0.5), toMapZ(b.z - b.d * 0.5), Math.max(2, b.w * scale), Math.max(2, b.d * scale));
    }
  }

  const bx0 = toMapX(SUPERBASE.minX), bz0 = toMapZ(SUPERBASE.minZ), bw = (SUPERBASE.maxX - SUPERBASE.minX) * scale, bh = (SUPERBASE.maxZ - SUPERBASE.minZ) * scale;
  tmapCtx.fillStyle = 'rgba(75,134,185,0.34)'; tmapCtx.fillRect(bx0, bz0, bw, bh);
  tmapCtx.strokeStyle = '#7bb4e0'; tmapCtx.lineWidth = 1.4; tmapCtx.strokeRect(bx0, bz0, bw, bh);
  tmapCtx.fillStyle = '#eef4ff'; tmapCtx.fillRect(toMapX(SUPERBASE.cx - 145), toMapZ(SUPERBASE.cz - 45), 260 * scale, Math.max(1.8, 12 * scale));
  tmapCtx.fillStyle = '#e8c458'; tmapCtx.beginPath(); tmapCtx.arc(toMapX(SUPERBASE.helipadX), toMapZ(SUPERBASE.helipadZ), Math.max(2, 6 * scale), 0, Math.PI * 2); tmapCtx.fill();

  if (SMALL_TOWNS) {
    tmapCtx.fillStyle = 'rgba(218,198,154,0.8)';
    for (let i = 0; i < SMALL_TOWNS.length; i++) {
      const t = SMALL_TOWNS[i]; if (t.x < minX || t.x > maxX || t.z < minZ || t.z > maxZ) continue;
      const tx = toMapX(t.x), tz = toMapZ(t.z); tmapCtx.fillRect(tx - 2, tz - 2, 4, 4);
      if (half <= 1200) { tmapCtx.font = 'bold 7px monospace'; tmapCtx.textAlign = 'center'; tmapCtx.fillText(t.name, tx, tz - 5); }
    }
  }

  if (markedTarget) {
    const path = world.findRoadPath(player.x, player.z, markedTarget);
    if (path.length > 0 && vehicles.active && (vehicles.active.type === 'jeep' || vehicles.active.type === 'truck')) {
      tmapCtx.save(); tmapCtx.strokeStyle = '#6fe3ff'; tmapCtx.lineWidth = 2; tmapCtx.setLineDash([5, 4]);
      tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(player.x), toMapZ(player.z));
      for (const pt of path) tmapCtx.lineTo(toMapX(pt[0]), toMapZ(pt[1]));
      tmapCtx.stroke(); tmapCtx.restore();
    }
  }

  for (const j of jets.fleet) {
    if (j.crashed) continue;
    const jx = toMapX(j.x), jz = toMapZ(j.z);
    tmapCtx.save(); tmapCtx.translate(jx, jz); tmapCtx.rotate(-j.yaw);
    tmapCtx.fillStyle = j.missionLocked ? '#ffbe4d' : (j === jets.active ? '#ffffff' : '#82c8f0');
    tmapCtx.beginPath(); tmapCtx.moveTo(0, -6); tmapCtx.lineTo(4, 5); tmapCtx.lineTo(-4, 5); tmapCtx.closePath(); tmapCtx.fill(); tmapCtx.restore();
    tmapCtx.fillStyle = '#f8f5ea'; tmapCtx.font = 'bold 8px monospace'; tmapCtx.textAlign = 'left'; tmapCtx.fillText(j.spec.short, jx + 6, jz + 3);
  }

  const ms = squad.getMapState();
  for (const st of ms.sectors) {
    const mx = toMapX(st.x), mz = toMapZ(st.z);
    tmapCtx.fillStyle = st.contested ? '#d9b44a' : (st.owner === 1 ? '#4b86b8' : '#a84236');
    tmapCtx.beginPath(); tmapCtx.arc(mx, mz, st.isMajor ? 6.5 : (half > 1500 ? 4.2 : 6), 0, Math.PI * 2); tmapCtx.fill();
    tmapCtx.strokeStyle = st.isMajor ? '#ffe280' : '#f2ebda'; tmapCtx.lineWidth = st.isMajor ? 1.5 : 1; tmapCtx.stroke();
    tmapCtx.fillStyle = '#f5efe0'; tmapCtx.font = 'bold 8px monospace'; tmapCtx.textAlign = 'center';
    tmapCtx.fillText(half > 1500 ? st.id : st.id + ' ' + st.name, mx, mz - (half > 1500 ? 7 : 10));
  }

  enemyTheater.drawOnMap(tmapCtx, toMapX, toMapZ, player.x, player.z);
  logistics.drawOnMap(tmapCtx, toMapX, toMapZ);
  tmapCtx.fillStyle = '#d96b52'; for (const ct of ms.contacts) tmapCtx.fillRect(toMapX(ct.x) - 2, toMapZ(ct.z) - 2, 4, 4);
  tmapCtx.fillStyle = '#87c9f0'; for (const f of ms.friends) { if (!f.alive) continue; tmapCtx.beginPath(); tmapCtx.arc(toMapX(f.x), toMapZ(f.z), 3, 0, Math.PI * 2); tmapCtx.fill(); }
  tmapCtx.save(); tmapCtx.translate(toMapX(player.x), toMapZ(player.z)); tmapCtx.rotate(-player.yaw);
  tmapCtx.fillStyle = '#f8f4e8'; tmapCtx.beginPath(); tmapCtx.moveTo(0, -6); tmapCtx.lineTo(4, 5); tmapCtx.lineTo(-4, 5); tmapCtx.closePath(); tmapCtx.fill(); tmapCtx.restore();
  airSupport.drawOnTacticalMap(tmapCtx, toMapX, toMapZ);

  tmapCtx.fillStyle = 'rgba(14,16,14,0.75)'; tmapCtx.fillRect(0, H - 18, W, 18);
  tmapCtx.fillStyle = '#dce4d4'; tmapCtx.font = 'bold 9px monospace'; tmapCtx.textAlign = 'left';
  tmapCtx.fillText('BLU:HELD  RED:ENM  AAA:PINK  ⊕:LASER  ▲:JET', 8, H - 6);
  updateMapWpInfo();
}

const mapPtrs = new Map();
let mapDragMoved = false, mapLastPinch = 0, mapDownPt = { x: 0, y: 0 };
if (tmapCanvas) {
  tmapCanvas.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); tmapCanvas.setPointerCapture(e.pointerId);
    mapPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mapPtrs.size === 1) { mapDragMoved = false; mapDownPt = { x: e.clientX, y: e.clientY }; }
    if (mapPtrs.size === 2) { const [a, b] = [...mapPtrs.values()]; mapLastPinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  tmapCanvas.addEventListener('pointermove', e => {
    if (!mapPtrs.has(e.pointerId)) return; e.preventDefault(); e.stopPropagation();
    const prev = mapPtrs.get(e.pointerId); mapPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mapPtrs.size === 1) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      if (Math.hypot(e.clientX - mapDownPt.x, e.clientY - mapDownPt.y) > 8) mapDragMoved = true;
      if (mapDragMoved) { const rect = tmapCanvas.getBoundingClientRect(); const { scale } = getMapTransform(); mapState.cx -= (dx * (tmapCanvas.width / rect.width)) / scale; mapState.cz -= (dy * (tmapCanvas.height / rect.height)) / scale; drawTacticalMap(); }
    } else if (mapPtrs.size === 2) {
      mapDragMoved = true; const [a, b] = [...mapPtrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (mapLastPinch > 8 && d > 8) { mapState.half = Math.max(110, Math.min(WORLD_HALF, mapState.half * (mapLastPinch / d))); drawTacticalMap(); }
      mapLastPinch = d;
    }
  });
  const endMapPtr = e => {
    if (!mapPtrs.has(e.pointerId)) return;
    const wasTap = mapPtrs.size === 1 && !mapDragMoved; mapPtrs.delete(e.pointerId);
    if (wasTap) {
      const rect = tmapCanvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (tmapCanvas.width / rect.width), my = (e.clientY - rect.top) * (tmapCanvas.height / rect.height);
      const { toMapX, toMapZ, toWorldX, toWorldZ } = getMapTransform();
      if (mapState.wpMode === 'drop') { markedTarget = { x: toWorldX(mx), z: toWorldZ(my), name: 'CUSTOM WP' }; vehicles.setDestination(markedTarget); showToast('CUSTOM WAYPOINT SET'); }
      else {
        let bestIdx = -1, bestD = 24;
        for (let i = 0; i < SECTORS.length; i++) { const d = Math.hypot(mx - toMapX(SECTORS[i].fx), my - toMapZ(SECTORS[i].fz)); if (d < bestD) { bestD = d; bestIdx = i; } }
        if (bestIdx >= 0) { markedTarget = SECTORS[bestIdx]; vehicles.setDestination(markedTarget); showToast('WP: SEC ' + markedTarget.id + ' ' + markedTarget.name); }
      }
      drawTacticalMap();
    }
  };
  tmapCanvas.addEventListener('pointerup', endMapPtr); tmapCanvas.addEventListener('pointercancel', endMapPtr);
  tmapCanvas.addEventListener('wheel', e => { e.preventDefault(); mapState.half = Math.max(110, Math.min(WORLD_HALF, mapState.half * (e.deltaY > 0 ? 1.25 : 0.78))); drawTacticalMap(); }, { passive: false });
}
safeBind('tmap-zoom-in', 'click', () => { mapState.half = Math.max(110, mapState.half * 0.62); drawTacticalMap(); });
safeBind('tmap-zoom-out', 'click', () => { mapState.half = Math.min(WORLD_HALF, mapState.half * 1.6); drawTacticalMap(); });
safeBind('tmap-center', 'click', () => { mapState.cx = player.x; mapState.cz = player.z; drawTacticalMap(); });
safeBind('tmap-wp-mode', 'click', () => { mapState.wpMode = mapState.wpMode === 'city' ? 'drop' : 'city'; if (tmapWpModeBtn) tmapWpModeBtn.textContent = mapState.wpMode === 'city' ? 'WP: CITY' : 'WP: DROP'; updateMapWpInfo(); });
safeBind('tmap-clear', 'click', () => { markedTarget = null; vehicles.clearDestination(); showToast('WAYPOINT CLEARED'); drawTacticalMap(); });
const joy = { id: null, sx: 0, sy: 0, x: 0, y: 0 }, look = { id: null, lx: 0, ly: 0 };
let firing = false, vehFiring = false; const keys = {};

const joyZone = document.getElementById('joy-zone');
if (joyZone) {
  joyZone.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); if (joy.id !== null) return;
    joy.id = e.pointerId; joyZone.setPointerCapture(e.pointerId);
    const r = joyZone.getBoundingClientRect(); joy.sx = r.left + r.width / 2; joy.sy = r.top + r.height / 2; updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', e => { if (e.pointerId === joy.id) { e.preventDefault(); updateJoy(e.clientX, e.clientY); } });
  const endJoy = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = 0; joy.y = 0; if (joyKnob) joyKnob.style.transform = 'translate(-50%, -50%)'; };
  joyZone.addEventListener('pointerup', endJoy); joyZone.addEventListener('pointercancel', endJoy);
}
function updateJoy(cx, cy) {
  const maxR = 46; let dx = cx - joy.sx, dy = cy - joy.sy; const len = Math.hypot(dx, dy);
  if (len > maxR) { dx = dx / len * maxR; dy = dy / len * maxR; }
  joy.x = dx / maxR; joy.y = dy / maxR;
  if (joyKnob) joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}

function applyAimDelta(dx, dy) {
  if (jets.active) return;
  if (blackhawk.active) { blackhawk.aimLook(dx * 0.0032, dy * 0.0032); return; }
  if (vehicles.active) {
    const st = vehicles.active.spec.seats[vehicles.seatIdx];
    const sens = !vehicles.thirdPerson && (vehicles.active.type === 'tank' || vehicles.active.type === 'apc') ? 0.0018 : 0.0034;
    if (st.type === 'drive') vehicles.aimDriver(dx * sens, dy * sens, player);
    else if (vehicles.active.turret && st.type === 'gun') vehicles.aimTurret(dx * sens, dy * sens);
    else if (st.type === 'pass') vehicles.aimPassenger(dx * sens, dy * sens, player);
    else if (vehicles.active.turret) vehicles.aimTurret(dx * sens, dy * sens);
    else player.pitch = Math.max(-0.5, Math.min(0.45, player.pitch - dy * sens));
  } else {
    const isScoped = (curWeaponSpec().hasScope && player.ads) || logistics.binoActive;
    const sens = logistics.binoActive ? (logistics.binoZoomIdx ? 0.0007 : 0.0015) : (isScoped ? 0.0010 : (player.ads ? 0.0022 : 0.0042));
    player.yaw -= dx * sens; player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * sens));
    if (dy > 0 && recoilRecoveryPitch > 0) recoilRecoveryPitch = Math.max(0, recoilRecoveryPitch - dy * sens * 1.5);
  }
}

const lookZone = document.getElementById('look-zone');
if (lookZone) {
  lookZone.addEventListener('pointerdown', e => {
    if (!deployed || !player.alive || isBlockedUi() || jets.active) return;
    if (e.pointerType === 'mouse') {
      if (ctrlMode === 'touch') return;
      e.preventDefault();
      requestMouseLock();
      return;
    }
    e.preventDefault(); if (look.id !== null) return;
    look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; lookZone.setPointerCapture(e.pointerId);
  });
  lookZone.addEventListener('pointermove', e => { if (e.pointerId !== look.id) return; e.preventDefault(); applyAimDelta(e.clientX - look.lx, e.clientY - look.ly); look.lx = e.clientX; look.ly = e.clientY; });
  const endLook = e => { if (e.pointerId === look.id) look.id = null; };
  lookZone.addEventListener('pointerup', endLook); lookZone.addEventListener('pointercancel', endLook);
}

if (canvas) {
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && ctrlMode !== 'touch') requestMouseLock();
  });
}
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && ctrlMode === 'auto' && pcModeOn) setPcMode(false);
}, { passive: true, capture: true });

document.addEventListener('mousemove', e => {
  if (document.pointerLockElement !== canvas || !deployed || !player.alive || isBlockedUi()) return;
  applyAimDelta(e.movementX, e.movementY);
});

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas && ctrlMode === 'auto') setPcMode(true);
  syncPcBodyClasses();
  if (document.pointerLockElement !== canvas) {
    firing = false; vehFiring = false; burstShots = 0; player.ads = false;
    const adsBtn = document.getElementById('btn-ads');
    if (adsBtn) adsBtn.classList.remove('toggled');
  }
});

window.addEventListener('mousedown', e => {
  if (document.pointerLockElement !== canvas || !deployed || !player.alive || isBlockedUi() || jets.active) return;
  if (e.button === 0) {
    if (vehicles.active) { vehFiring = true; vehicles.fireWeapon(); }
    else if (!blackhawk.active) {
      if (airSupport.isLaserEquipped()) airSupport.markFromLaser();
      else if (logistics.binoActive) logistics.markBinoTarget();
      else { firing = true; if (!player.auto) tryFire(); }
    }
  } else if (e.button === 2 && !vehicles.active && !blackhawk.active) {
    player.ads = true; player.sprint = false;
    const adsBtn = document.getElementById('btn-ads');
    if (adsBtn) adsBtn.classList.add('toggled');
  }
});

window.addEventListener('mouseup', e => {
  if (e.button === 0) { firing = false; vehFiring = false; burstShots = 0; }
  if (e.button === 2) {
    player.ads = false;
    const adsBtn = document.getElementById('btn-ads');
    if (adsBtn) adsBtn.classList.remove('toggled');
  }
});

window.addEventListener('contextmenu', e => {
  if (deployed && (document.pointerLockElement === canvas || e.target === lookZone || e.target === canvas)) {
    e.preventDefault();
  }
});

window.addEventListener('wheel', e => {
  if (document.pointerLockElement !== canvas || !deployed || !player.alive || vehicles.active || blackhawk.active || jets.active || isBlockedUi()) return;
  if (Math.abs(e.deltaY) > 4) equipSlot(1 - inv.activeSlot);
}, { passive: true });

const fireBtn = document.getElementById('btn-fire'), firePtr = { id: null, lx: 0, ly: 0 };
if (fireBtn) {
  fireBtn.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (!player.alive || isBlockedUi() || vehicles.active || blackhawk.active || jets.active || firePtr.id !== null) return;
    if (airSupport.isLaserEquipped()) { airSupport.markFromLaser(); return; }
    if (logistics.binoActive) { logistics.markBinoTarget(); return; }
    firePtr.id = e.pointerId; firePtr.lx = e.clientX; firePtr.ly = e.clientY;
    fireBtn.setPointerCapture(e.pointerId); fireBtn.classList.add('active'); firing = true; if (!player.auto) tryFire();
  });
  fireBtn.addEventListener('pointermove', e => { if (e.pointerId !== firePtr.id || !deployed || !player.alive) return; e.preventDefault(); e.stopPropagation(); applyAimDelta(e.clientX - firePtr.lx, e.clientY - firePtr.ly); firePtr.lx = e.clientX; firePtr.ly = e.clientY; });
  const endFire = e => { if (e.pointerId !== firePtr.id) return; e.stopPropagation(); firePtr.id = null; firing = false; burstShots = 0; fireBtn.classList.remove('active'); };
  fireBtn.addEventListener('pointerup', endFire); fireBtn.addEventListener('pointercancel', endFire);
}

const vFirePtr = { id: null, lx: 0, ly: 0 };
if (vehFireBtn) {
  vehFireBtn.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (!vehicles.active || mapOpen || invOpen || commander.open || airSupport.menuOpen || economy.open || vFirePtr.id !== null) return;
    vFirePtr.id = e.pointerId; vFirePtr.lx = e.clientX; vFirePtr.ly = e.clientY;
    vehFireBtn.setPointerCapture(e.pointerId); vehFireBtn.classList.add('active'); vehFiring = true; vehicles.fireWeapon();
  });
  vehFireBtn.addEventListener('pointermove', e => { if (e.pointerId !== vFirePtr.id || !vehicles.active) return; e.preventDefault(); e.stopPropagation(); applyAimDelta(e.clientX - vFirePtr.lx, e.clientY - vFirePtr.ly); vFirePtr.lx = e.clientX; vFirePtr.ly = e.clientY; });
  const endVFire = e => { if (e.pointerId !== vFirePtr.id) return; e.stopPropagation(); vFirePtr.id = null; vehFiring = false; vehFireBtn.classList.remove('active'); };
  vehFireBtn.addEventListener('pointerup', endVFire); vehFireBtn.addEventListener('pointercancel', endVFire);
}

function activateDoor() { if (!nearbyDoor || !world.toggleDoor) return; const wasOpen = nearbyDoor.open; world.toggleDoor(nearbyDoor); playDoorSfx(nearbyDoor.kind, !wasOpen); showToast((!wasOpen ? 'OPENING ' : 'CLOSING ') + nearbyDoor.label); }
safeBind('door-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); activateDoor(); });
safeBind('veh-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (nearbyVeh === blackhawk) { if (blackhawk.enter(player, () => { if (blackhawk.exit(player)) syncModeHud(); })) syncModeHud(); }
  else if (nearbyVeh && vehicles.enter(nearbyVeh, player)) syncModeHud();
});
safeBind('btn-v-exit', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.exit(player); vehFiring = false; syncModeHud(); });
safeBind('btn-v-seat', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.switchSeat(); });
safeBind('btn-v-dismount', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.dismountSquad(vehicles.active); });
safeBind('btn-v-repair', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.repairActive(); });
safeBind('btn-v-ai', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); vehicles.toggleAiDrive(); });
bindBtn('btn-v-lights', () => vehicles.toggleLights()); bindBtn('btn-v-cam', () => vehicles.toggleCam());

const leanLBtn = document.getElementById('btn-lean-l'), leanRBtn = document.getElementById('btn-lean-r');
function setLean(dir) { player.leanTarget = (player.leanTarget === dir) ? 0 : dir; if (leanLBtn) leanLBtn.classList.toggle('toggled', player.leanTarget === -1); if (leanRBtn) leanRBtn.classList.toggle('toggled', player.leanTarget === 1); }
bindBtn('btn-lean-l', () => setLean(-1)); bindBtn('btn-lean-r', () => setLean(1));
bindBtn('btn-ads', () => { player.ads = !player.ads; if (player.ads) player.sprint = false; const btn = document.getElementById('btn-ads'); if (btn) btn.classList.toggle('toggled', player.ads); });
bindBtn('btn-reload', () => startReload());
bindBtn('btn-stance', () => { player.stance = (player.stance + 1) % 3; if (player.stance > 0) player.sprint = false; if (stanceEl) stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance]; });
bindBtn('btn-jump', () => {
  if (activeLadder) { activeLadder = null; player.vy = 4.6; player.grounded = false; }
  else if (player.stance > 0) { player.stance = 0; if (stanceEl) stanceEl.textContent = 'STAND'; }
  else if (player.grounded) { player.vy = 5.4; player.grounded = false; }
});

const orderBtns = { FOLLOW: document.getElementById('btn-ord-follow'), HOLD: document.getElementById('btn-ord-hold'), MOVE: document.getElementById('btn-ord-move'), ATTACK: document.getElementById('btn-ord-attack') };
function highlightOrder(ord) { for (const k in orderBtns) if (orderBtns[k]) orderBtns[k].classList.toggle('toggled', k === ord); }
const _rayDir = new THREE.Vector3();
function raycastMovePoint() { camera.getWorldDirection(_rayDir); let px = camera.position.x, py = camera.position.y, pz = camera.position.z; for (let i = 0; i < 55; i++) { px += _rayDir.x * 2; py += _rayDir.y * 2; pz += _rayDir.z * 2; if (py <= getPlayerSurfaceY(px, pz, py) + 0.15) return [px, pz]; } return [px, pz]; }
for (const ord of ['FOLLOW', 'HOLD', 'MOVE', 'ATTACK']) {
  if (orderBtns[ord]) orderBtns[ord].addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); highlightOrder(ord);
    if (ord === 'MOVE') { const [mx, mz] = raycastMovePoint(); squad.setOrder('MOVE', mx, mz, player.x, player.z); }
    else squad.setOrder(ord, undefined, undefined, player.x, player.z);
  });
}

safeBind('map-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  mapOpen = !mapOpen; invOpen = false; spawnOpen = false; commander.setOpen(false); airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
  if (mapOpen) releaseMouseIfLocked();
  if (invModal) invModal.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none';
  if (tmapEl) tmapEl.style.display = mapOpen ? 'flex' : 'none';
  if (mapOpen) drawTacticalMap();
});
safeBind('tmap-close', 'click', () => { mapOpen = false; if (tmapEl) tmapEl.style.display = 'none'; });
safeBind('mode-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); player.auto = !player.auto;
  tacticalGear.playFireSelector(player.auto);
  if (modeBtn) modeBtn.textContent = player.auto ? 'AUTO' : 'SEMI';
  showToast(player.auto ? 'SELECTOR: FULL AUTO' : 'SELECTOR: SEMI');
});
safeBind('menu-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  releaseMouseIfLocked();
  if (squad && squad.releaseDragBody) squad.releaseDragBody(true);
  deployed = false; mapOpen = false; invOpen = false; spawnOpen = false; commander.setOpen(false); airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
  if (airSupport.isLaserEquipped()) airSupport.setLaserEquipped(false);
  if (logistics.binoActive) logistics.setBinoActive(false);
  if (airQuickWrap) airQuickWrap.style.display = 'none';
  economy.setHudVisible(false); tacticalGear.setHudVisible(false); logistics.setHudVisible(false);
  if (tgtCompassEl) tgtCompassEl.style.display = 'none';
  if (tmapEl) tmapEl.style.display = 'none'; if (invModal) invModal.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none';
  firing = false; vehFiring = false; burstShots = 0; firePtr.id = null; vFirePtr.id = null;
  if (fireBtn) fireBtn.classList.remove('active');
  if (hudEl) hudEl.style.display = 'none'; if (blackhawk.hudEl) blackhawk.hudEl.style.display = 'none'; if (jets.hudEl) jets.hudEl.style.display = 'none';
  if (deployEl) deployEl.style.display = 'flex'; if (restartBaseBtn) restartBaseBtn.style.display = 'inline-block';
  syncPcBodyClasses();
});
safeBind('btn-gfx', 'click', () => applyGraphicsPreset((gfxIdx + 1) % 3));
safeBind('btn-res', 'click', e => {
  renderWidth = renderWidth < 900 ? 960 : (renderWidth < 1200 ? 1280 : 800);
  e.target.textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : '450P'));
  applyResolution();
});
safeBind('btn-fps', 'click', e => { targetFps = targetFps === 30 ? 60 : 30; e.target.textContent = 'FPS: ' + targetFps; });
safeBind('btn-sfx', 'click', e => { muted = !muted; audio.setMuted(muted); e.target.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON'; });

function resetToBase() {
  releaseMouseIfLocked();
  if (squad && squad.releaseDragBody) squad.releaseDragBody(true);
  if (jets.active) jets.exitPilot(true);
  if (vehicles.active) vehicles.exit(player);
  if (blackhawk.active) { blackhawk.active = false; if (blackhawk.hudEl) blackhawk.hudEl.style.display = 'none'; blackhawk._stopAudio(); }
  airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
  if (airSupport.isLaserEquipped()) airSupport.setLaserEquipped(false);
  if (logistics.binoActive) logistics.setBinoActive(false);
  economy.reset(); tacticalGear.reset(); logistics.wipeSave();
  player.x = SUPERBASE.spawnX; player.z = SUPERBASE.spawnZ; player.y = getWalkHeight(player.x, player.z);
  player.yaw = -Math.PI / 2; player.pitch = 0; player.hp = 100; player.alive = true;
  player.suppression = 0; supHoldTimer = 0; supVisual = 0; lastSupQ = -1; activeLadder = null;
  burstShots = 0; recoilRecoveryPitch = 0; player.recoilPitch = 0; fovKick = 0; sprintFov = 0;
  player.stance = 0; if (stanceEl) stanceEl.textContent = 'STAND'; player.stamina = 100;
  inv.slots = ['m4', 'm4']; inv.activeSlot = 0; inv.ammoPack = 180; inv.rockets = 2; inv.medkits = 1; inv.smoke = 2;
  inv.mags = { m4: 30, lmg: 100, sniper: 10, rpg: 1, fastar: 30 };
  weaponView.setWeapon('m4'); player.ammo = 30;
  vehicles.resetAllToBase(); blackhawk.respawnAtHelipad(); squad.respawnPlayerSupport(player.x, player.z);
  markedTarget = null; vehicles.clearDestination(); smokeMarker.active = false; smokeCan.visible = false;
  for (const p of redPuffs) p.mesh.visible = false;
  highlightOrder('FOLLOW'); setLean(0); syncWeaponHud();
}

safeBind('btn-deploy', 'click', () => {
  audio.init(); audio.setMuted(muted); deployed = true; lastTime = performance.now(); lastFrame = lastTime;
  if (deployEl) deployEl.style.display = 'none'; if (hudEl) hudEl.style.display = 'block'; if (restartBaseBtn) restartBaseBtn.style.display = 'inline-block';
  if (blackhawk.active && blackhawk.hudEl) blackhawk.hudEl.style.display = 'block';
  if (jets.active && jets.hudEl) jets.hudEl.style.display = 'block';
  syncModeHud(); refreshInvUI(); showToast('SW SUPERBASE // DEPLOYED');
});
safeBind('btn-restart-base', 'click', () => { resetToBase(); deployed = true; if (deployEl) deployEl.style.display = 'none'; if (hudEl) hudEl.style.display = 'block'; syncModeHud(); refreshInvUI(); showToast('RESTARTED AT SW SUPERBASE'); });
safeBind('btn-redeploy', 'click', () => { logistics.openSpawnMap(true); });
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space' && deployed && !isBlockedUi()) e.preventDefault();
  if (e.repeat) return;

  if (e.code === 'Escape' && isBlockedUi()) {
    mapOpen = false; spawnOpen = false; closeInventory();
    commander.setOpen(false); airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
    if (tmapEl) tmapEl.style.display = 'none';
    if (spawnModal) spawnModal.style.display = 'none';
    return;
  }
  if (!deployed) return;

  if (ctrlMode === 'auto' && !pcModeOn && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
    setPcMode(true);
  }

  if (e.code === 'KeyI') { if (invOpen) closeInventory(); else openInventory(null); return; }
  if (e.code === 'KeyM' && player.alive) {
    mapOpen = !mapOpen; invOpen = false; spawnOpen = false; commander.setOpen(false); airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
    if (mapOpen) releaseMouseIfLocked();
    if (invModal) invModal.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none';
    if (tmapEl) tmapEl.style.display = mapOpen ? 'flex' : 'none';
    if (mapOpen) drawTacticalMap();
    return;
  }
  if (e.code === 'KeyC' && !blackhawk.active && !jets.active) {
    const next = !commander.open;
    if (next) releaseMouseIfLocked();
    mapOpen = false; invOpen = false; spawnOpen = false; airSupport.setOpen(false); economy.setOpen(false); logistics.setLogOpen(false);
    if (tmapEl) tmapEl.style.display = 'none'; if (invModal) invModal.style.display = 'none'; if (spawnModal) spawnModal.style.display = 'none';
    commander.setOpen(next);
    return;
  }

  if (e.code === 'KeyF' && player.alive) {
    if (squad && squad.releaseDragBody) squad.releaseDragBody(true);
    if (jets.active) { jets.exitPilot(); syncModeHud(); }
    else if (blackhawk.active) { if (blackhawk.exit(player)) syncModeHud(); }
    else if (vehicles.active) { vehicles.exit(player); syncModeHud(); }
    else if (nearbyJet) { if (jets.enterPilot(nearbyJet)) syncModeHud(); }
    else if (nearbyVeh === blackhawk) { if (blackhawk.enter(player, () => { if (blackhawk.exit(player)) syncModeHud(); })) syncModeHud(); }
    else if (nearbyVeh && vehicles.enter(nearbyVeh, player)) syncModeHud();
    return;
  }

  if (e.code === 'KeyU' && player.alive && !isBlockedUi() && !vehicles.active && !blackhawk.active && !jets.active) {
    if (squad && squad.toggleDragBody) squad.toggleDragBody(player.x, player.z);
    return;
  }

  if (e.code === 'KeyH' && player.alive && !isBlockedUi() && !vehicles.active && !blackhawk.active && !jets.active) {
    const nd = squad && squad.findNearestDowned ? squad.findNearestDowned(player.x, player.z) : null;
    if (nd && squad.reviveDowned) {
      const hasMed = inv.medkits > 0;
      if (hasMed) inv.medkits--;
      const res = squad.reviveDowned(nd, 0.5, hasMed);
      if (res === 'done' || hasMed) {
        syncWeaponHud();
        refreshInvUI();
      }
    }
    return;
  }

  if (blackhawk.active) {
    if (e.code === 'KeyX') blackhawk.toggleEngines();
    if (e.code === 'KeyG') blackhawk.toggleDoors();
    if (e.code === 'KeyH') blackhawk.toggleSling();
    if (e.code === 'KeyJ') blackhawk.toggleHoist();
    if (e.code === 'KeyL') blackhawk.toggleLights();
    if (e.code === 'KeyV') blackhawk.thirdPerson = !blackhawk.thirdPerson;
    return;
  }

  if (vehicles.active) {
    if (e.code === 'KeyR') vehicles.repairActive();
    if (e.code === 'KeyU') vehicles.switchSeat();
    if (e.code === 'KeyJ') vehicles.dismountSquad(vehicles.active);
    if (e.code === 'KeyL') vehicles.toggleLights();
    if (e.code === 'KeyV') vehicles.toggleCam();
    if (e.code === 'KeyY') vehicles.toggleAiDrive();
    if (e.code === 'KeyG' && player.alive && !isBlockedUi()) activateDoor();
    if (e.code === 'KeyN') toggleNvg();
    return;
  }

  if (jets.active || !player.alive) return;

  if (e.code === 'KeyR') startReload();
  if (e.code === 'Digit1') equipSlot(0);
  if (e.code === 'Digit2') equipSlot(1);
  if (e.code === 'KeyK') {
    player.auto = !player.auto;
    tacticalGear.playFireSelector(player.auto);
    if (modeBtn) modeBtn.textContent = player.auto ? 'AUTO' : 'SEMI';
    showToast(player.auto ? 'SELECTOR: FULL AUTO' : 'SELECTOR: SEMI');
  }
  if (e.code === 'Space' && !isBlockedUi()) {
    if (activeLadder) { activeLadder = null; player.vy = 4.6; player.grounded = false; }
    else if (player.stance > 0) { player.stance = 0; if (stanceEl) stanceEl.textContent = 'STAND'; }
    else if (player.grounded) { player.vy = 5.4; player.grounded = false; }
  }
  if (e.code === 'KeyX' && !isBlockedUi()) {
    player.stance = player.stance === 1 ? 0 : 1;
    player.sprint = false;
    if (stanceEl) stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance];
  }
  if (e.code === 'KeyZ' && !isBlockedUi()) {
    player.stance = player.stance === 2 ? 0 : 2;
    player.sprint = false;
    if (stanceEl) stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance];
  }
  if (e.code === 'KeyQ') setLean(-1);
  if (e.code === 'KeyE') setLean(1);
  if (e.code === 'KeyN') toggleNvg();
  if (e.code === 'KeyT') toggleFlashlight();
  if (e.code === 'KeyB') throwRedSmoke();
  if (e.code === 'KeyL') airSupport.toggleLaser();
  if (e.code === 'KeyV') logistics.setBinoActive(!logistics.binoActive);
  if (e.code === 'KeyG' && !isBlockedUi()) activateDoor();

  const ordMap = { Digit3: 'FOLLOW', Digit4: 'HOLD', Digit5: 'MOVE', Digit6: 'ATTACK' };
  const ord = ordMap[e.code];
  if (ord && !isBlockedUi()) {
    highlightOrder(ord);
    if (ord === 'MOVE') { const [mx, mz] = raycastMovePoint(); squad.setOrder('MOVE', mx, mz, player.x, player.z); }
    else squad.setOrder(ord, undefined, undefined, player.x, player.z);
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function startReload() {
  if (airSupport.isLaserEquipped() || tacticalGear.isBusy() || logistics.binoActive) return;
  const spec = curWeaponSpec(), avail = spec.kind === 'rocket' ? inv.rockets : inv.ammoPack;
  if (!player.alive || vehicles.active || blackhawk.active || jets.active || player.reloadTimer > 0 || player.ammo >= spec.magSize || avail <= 0) return;
  player.reloadTimer = spec.reloadTime; player.reloadStage = 0; player.ads = false;
  const adsBtn = document.getElementById('btn-ads'); if (adsBtn) adsBtn.classList.remove('toggled');
  if (sniperScope) sniperScope.style.display = 'none';
  audio.playReload(0); showToast('RELOADING ' + spec.short + '...');
}

const _fwd = new THREE.Vector3();
function tryFire() {
  if (airSupport.isLaserEquipped()) { airSupport.markFromLaser(); return; }
  if (logistics.binoActive) { logistics.markBinoTarget(); return; }
  if (tacticalGear.isBusy()) return;
  const spec = curWeaponSpec();
  if (!deployed || !player.alive || vehicles.active || blackhawk.active || jets.active || isBlockedUi() || player.reloadTimer > 0 || player.fireCd > 0) return;
  if (player.ammo <= 0) { startReload(); return; }
  player.ammo--; inv.mags[spec.id] = player.ammo; player.fireCd = spec.fireCd; player.sprint = false; burstShots++;
  const mods = tacticalGear.getWeaponMods(player.stance);
  const bloomBase = player.ads ? spec.adsBloom : (player.stance === 2 ? spec.bloom * 0.45 : (player.stance === 1 ? spec.bloom * 0.7 : spec.bloom));
  const spread = (bloomBase + Math.min(0.025, (burstShots - 1) * (player.ads ? 0.0018 : 0.004))) * mods.bloomMul;
  camera.getWorldDirection(_fwd);
  _fwd.x += (Math.random() - 0.5) * spread; _fwd.y += (Math.random() - 0.5) * spread; _fwd.z += (Math.random() - 0.5) * spread; _fwd.normalize();
  const b = bullets.find(o => !o.active);
  if (b) {
    b.active = true; b.life = spec.kind === 'rocket' ? 4.0 : 2.4; b.isRocket = (spec.kind === 'rocket'); b.dmg = spec.dmg; b.splash = spec.splash; b.trailClock = 0;
    b.mesh.geometry = b.isRocket ? rocketGeo : bulletGeo; b.mesh.material = b.isRocket ? rocketMat : bulletMat;
    b.pos.copy(camera.position).addScaledVector(_fwd, b.isRocket ? 0.65 : 0.08); b.vel.copy(_fwd).multiplyScalar(spec.speed);
    b.mesh.position.copy(b.pos); _tmpLookVec.copy(b.pos).add(b.vel); b.mesh.lookAt(_tmpLookVec); b.mesh.visible = true;
  }
  const stanceStab = player.stance === 2 ? 0.40 : (player.stance === 1 ? 0.68 : 1.0), adsStab = player.ads ? 0.62 : 1.0;
  const kickPitch = (0.022 + Math.random() * 0.012) * spec.recoil * stanceStab * adsStab * mods.recoilMul;
  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch + kickPitch * 0.6)); recoilRecoveryPitch += kickPitch * 0.4;
  player.yaw += (Math.random() - 0.5) * 0.014 * spec.recoil * stanceStab * adsStab * mods.recoilMul;
  player.recoilKick = Math.min(1.4, spec.recoil * mods.recoilMul);
  fovKick = Math.min(3.0, fovKick + (spec.kind === 'rocket' ? 2.4 : (spec.hasScope ? 1.8 : 0.72)));
  if (spec.kind !== 'rocket') spawnCasing();
  if (mods.suppressed) { flashMesh.visible = false; player.flashTimer = 0; tacticalGear.playSuppressedShot(); }
  else {
    player.flashTimer = 0.048;
    if (weaponView.triggerFlash) weaponView.triggerFlash();
    else { flashMesh.visible = true; flashMesh.rotation.z = Math.random() * Math.PI; }
    audio.playShot(spec.id);
  }
  syncWeaponHud();
}

function detonateRocket(x, y, z) {
  jets.spawnExplosion(x, y, z, 1.35);
  const dBlast = Math.hypot(x - player.x, z - player.z);
  if (dBlast < 24) fovKick = Math.min(3.2, fovKick + 1.8 * (1 - dBlast / 24));
  if (world.damageStructure) world.damageStructure(x, y, z, 7.6, 280);
  if (squad.applyAreaDamage) squad.applyAreaDamage(x, y, z, 9.8, 280, player.x, player.z);
  enemyTheater.checkAreaDamage(x, y, z, 9.8, 300, player.x, player.z);
  vehicles.checkBulletHit(x, y, z, 280, false);
}

function setHitmarkColor(hex) {
  if (!hitmark) return;
  hitmark.style.borderTopColor = hex;
  hitmark.style.borderRightColor = hex;
}

function animate(now) {
  requestAnimationFrame(animate);
  if (!lastTime) { lastTime = now; lastFrame = now; }
  const activeFps = deployed ? targetFps : 20;
  if (now - lastFrame < (1000 / activeFps) - 4.0) return;
  lastFrame = now;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now; simTime += dt;

  fpsFrames++; fpsClock += dt;
  if (fpsClock >= 0.5) {
    if (fpsEl) {
      const r = renderer.info.render;
      fpsEl.textContent = `${Math.round(fpsFrames / fpsClock)} FPS · ${r.calls}C · ${Math.round(r.triangles / 1000)}K`;
    }
    fpsFrames = 0; fpsClock = 0;
  }

  dayNight.update(dt, player.x, player.z, vehicles.active, blackhawk.active, camera, inv.nvgEquipped && inv.nvgOn, inv.flashlightOn, getTerrainHeight);

  if (!deployed) {
    world.updateChunks(SUPERBASE.cx, SUPERBASE.cz); world.updateWorld(simTime, dt, SUPERBASE.cx, SUPERBASE.cz, false);
    if (!menuSettled) { menuSettled = true; squad.update(0.016, simTime, player, false, false); vehicles.update(0.016, 0, 0, camera, player, dayNight.isNight); blackhawk.update(0.016, 0, 0, keys, camera, player); jets.update(0.016, camera, player, keys); }
    const a = simTime * 0.12, cx = SUPERBASE.cx + Math.sin(a) * 115, cz = SUPERBASE.cz + Math.cos(a) * 95;
    camera.position.set(cx, getTerrainHeight(cx, cz) + 28, cz); camera.lookAt(SUPERBASE.cx, getTerrainHeight(SUPERBASE.cx, SUPERBASE.cz) + 3, SUPERBASE.cz);
    updateBlobShadows(SUPERBASE.cx, SUPERBASE.cz);
    rifle.visible = false; renderer.render(scene, camera); return;
  }

  const inAir = !!(jets.active || blackhawk.active);
  const baseFar = GFX_ORDER[gfxIdx] === 'LOW' ? 620 : (GFX_ORDER[gfxIdx] === 'MED' ? 720 : 840);
  const baseFog = GFX_ORDER[gfxIdx] === 'LOW' ? 0.0028 : (GFX_ORDER[gfxIdx] === 'MED' ? 0.0019 : 0.0015);
  const wantFar = inAir ? (jets.active ? 2200 : 1650) : baseFar;
  const wantFog = inAir ? (jets.active ? 0.00055 : 0.00085) : baseFog;
  if (Math.abs(camera.far - wantFar) > 10) { camera.far = wantFar; camera.updateProjectionMatrix(); }
  if (Math.abs(scene.fog.density - wantFog) > 0.00005) { scene.fog.density = wantFog; }
  world.updateChunks(player.x, player.z, inAir);
  world.updateWorld(simTime, dt, player.x, player.z, !!(vehicles.active || blackhawk.active || jets.active));
  cinematic.update(dt);
  squad.update(dt, simTime, player, player.alive, !!(vehicles.active || blackhawk.active || jets.active));
  updateRedSmoke(dt);

  const blockedUi = isBlockedUi();
  syncPcBodyClasses();
  airSupport.update(dt, simTime, player, blockedUi);
  tacticalGear.update(dt, simTime, player, inv.nvgEquipped && inv.nvgOn, !!(vehicles.active || blackhawk.active || jets.active), blockedUi, amt => { player.hp = Math.min(100, player.hp + amt); });
  enemyTheater.update(dt, player, damagePlayer);
  logistics.update(dt, player);

  if (mapOpen) { mapTick += dt; if (mapTick >= 0.4) { mapTick = 0; drawTacticalMap(); } }
  if (commander.open) commander.draw(false);

  let mx = joy.x, my = joy.y;
  if (keys['KeyW']) my -= 1; if (keys['KeyS']) my += 1; if (keys['KeyA']) mx -= 1; if (keys['KeyD']) mx += 1;
  const mLen = Math.hypot(mx, my); if (mLen > 1) { mx /= mLen; my /= mLen; }

  if (supHoldTimer > 0) supHoldTimer -= dt;
  else { const rec = player.stance === 2 ? 0.28 : (player.stance === 1 ? 0.21 : 0.14); player.suppression = Math.max(0, player.suppression - rec * dt); }
  supVisual += (player.suppression - supVisual) * Math.min(1, dt * (player.suppression > supVisual ? 5.5 : 3.2));
  const supQ = Math.round(supVisual * 50) + (supVisual > 0.65 ? Math.round(Math.sin(simTime * 5.2) * 2) : 0);
  if (supEl && !supEl.dataset.init) {
    supEl.dataset.init = '1';
    supEl.style.background = 'radial-gradient(ellipse at center, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0.92) 85%, #000 100%)';
    supEl.style.willChange = 'opacity';
  }
  if (supQ !== lastSupQ && supEl) {
    lastSupQ = supQ;
    const pulse = supVisual > 0.65 ? Math.sin(simTime * 5.2) * 0.08 * (supVisual - 0.65) : 0;
    supEl.style.opacity = supVisual <= 0.02 ? '0' : Math.min(1, supVisual * 0.95 + pulse).toFixed(2);
  }
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 1.6);
  const lowHpPulse = (player.alive && player.hp < 32) ? (0.16 + 0.14 * (0.5 + 0.5 * Math.sin(simTime * 5.2))) : 0;
  if (hurtEl) hurtEl.style.opacity = Math.max(player.hurtFlash, lowHpPulse).toFixed(2);
  concussionAmt = Math.max(0, concussionAmt - dt * 1.8);
  fovKick = Math.max(0, fovKick - dt * 11.5);

  nearbyDoor = player.alive && !blockedUi && !blackhawk.active && !jets.active && world.findNearestDoor ? world.findNearestDoor(player.x, player.y, player.z) : null;
  if (doorPrompt) { if (nearbyDoor) { doorPrompt.style.display = 'block'; doorPrompt.textContent = (nearbyDoor.open ? 'CLOSE ' : 'OPEN ') + nearbyDoor.label; } else doorPrompt.style.display = 'none'; }
  nearbyRecruit = player.alive && !blockedUi && !vehicles.active && !blackhawk.active && !jets.active ? squad.findNearestRecruit(player.x, player.z) : null;
  if (recruitPrompt) { if (nearbyRecruit) { recruitPrompt.style.display = 'block'; recruitPrompt.textContent = 'RECRUIT ' + nearbyRecruit.name; } else recruitPrompt.style.display = 'none'; }

  const nearDowned = player.alive && !blockedUi && !vehicles.active && !blackhawk.active && !jets.active ? squad.findNearestDowned(player.x, player.z) : null;
  if (dragPrompt) {
    if (squad.isDragging()) {
      dragPrompt.style.display = 'block';
      dragPrompt.textContent = 'DROP BODY [U]';
    } else if (nearDowned) {
      dragPrompt.style.display = 'block';
      dragPrompt.textContent = 'DRAG ' + nearDowned.name + ' [U]';
    } else {
      dragPrompt.style.display = 'none';
    }
  }
  if (revivePrompt) {
    if (nearDowned) {
      revivePrompt.style.display = 'block';
      revivePrompt.textContent = 'REVIVE ' + nearDowned.name + (inv.medkits > 0 ? ' [MEDKIT]' : ' [H]');
    } else {
      revivePrompt.style.display = 'none';
    }
  }

  nearSpawnKind = null;
  if (player.alive && !blockedUi && !vehicles.active && !blackhawk.active && !jets.active) {
    if (Math.hypot(player.x - SUPERBASE.garageTermX, player.z - SUPERBASE.garageTermZ) < 6.5) { nearSpawnKind = 'garage'; if (spawnPrompt) { spawnPrompt.style.display = 'block'; spawnPrompt.textContent = 'SHOP: BUY VEHICLE'; } }
    else if (Math.hypot(player.x - SUPERBASE.heliTermX, player.z - SUPERBASE.heliTermZ) < 6.5) { nearSpawnKind = 'heli'; if (spawnPrompt) { spawnPrompt.style.display = 'block'; spawnPrompt.textContent = 'SHOP: BUY UH-60'; } }
    else if (spawnPrompt) spawnPrompt.style.display = 'none';
  } else if (spawnPrompt) spawnPrompt.style.display = 'none';

  if (jets.active) {
    rifle.visible = false; if (crosshair) crosshair.style.opacity = '0'; if (sniperScope) sniperScope.style.display = 'none'; activeLadder = null;
    vehicles.update(dt, 0, 0, camera, player, dayNight.isNight); blackhawk.update(dt, 0, 0, keys, camera, player); jets.update(dt, camera, player, keys);
  } else if (blackhawk.active) {
    rifle.visible = false; if (crosshair) crosshair.style.opacity = '0'; if (sniperScope) sniperScope.style.display = 'none'; activeLadder = null;
    vehicles.update(dt, 0, 0, camera, player, dayNight.isNight); jets.update(dt, camera, player, keys); blackhawk.update(dt, blockedUi ? 0 : -my, blockedUi ? 0 : mx, keys, camera, player);
  } else if (vehicles.active) {
    rifle.visible = false; if (crosshair) crosshair.style.opacity = '0'; if (sniperScope) sniperScope.style.display = 'none'; activeLadder = null;
    blackhawk.update(dt, 0, 0, keys, camera, player); jets.update(dt, camera, player, keys);
    vehicles.update(dt, blockedUi ? 0 : -my, blockedUi ? 0 : mx, camera, player, dayNight.isNight);
    if (vehFiring && !blockedUi) { const vi = vehicles.active.spec.wpn; if (vi && vi.auto) vehicles.fireWeapon(); }
    const vh = vehicles.getHudInfo();
    if (vh) {
      if (vehNameEl) vehNameEl.textContent = vh.name; if (vehSpeedEl) vehSpeedEl.textContent = vh.kmh + ' KM/H';
      if (vehSubEl) vehSubEl.textContent = vh.seatLbl + ' · H' + vh.hullPct + ' E' + vh.engPct + ' W' + vh.mobPct;
      if (vehFuelEl) vehFuelEl.style.width = vh.fuelPct + '%'; if (vehWpnEl) vehWpnEl.textContent = vh.wpnText;
      if (vehReloadEl) vehReloadEl.style.width = Math.round(vh.reloadPct * 100) + '%';
      if (vehFireBtn) vehFireBtn.style.display = vh.canFire ? 'flex' : 'none';
      if (vehRepairBtn) vehRepairBtn.classList.toggle('ready', vh.canRepair);
      if (vehLightsBtn) vehLightsBtn.classList.toggle('toggled', vh.lights);
      if (vehAiBtn) { vehAiBtn.style.display = vh.showAiBtn ? 'inline-block' : 'none'; vehAiBtn.classList.toggle('toggled', vh.aiOn); vehAiBtn.textContent = vh.aiOn ? 'AI:ON' : 'AI:OFF'; }
      const isOptic = !vehicles.thirdPerson && vehicles.active.spec.seats[vehicles.seatIdx].type === 'gun' && (vehicles.active.type === 'tank' || vehicles.active.type === 'apc');
      if (vehScope) vehScope.style.display = isOptic ? 'block' : 'none';
    }
  } else {
    vehicles.update(dt, 0, 0, camera, player, dayNight.isNight); blackhawk.update(dt, 0, 0, keys, camera, player); jets.update(dt, camera, player, keys);

    nearbyJet = player.alive && !blockedUi ? jets.findNearestEnterable(player.x, player.z) : null;
    if (jetPrompt) { if (nearbyJet) { jetPrompt.style.display = 'block'; jetPrompt.textContent = economy.hasJet(nearbyJet.type) ? 'BOARD ' + nearbyJet.spec.name : 'UNLOCK ' + nearbyJet.spec.short + ' IN SHOP'; } else jetPrompt.style.display = 'none'; }
    const nearBh = player.alive && !blockedUi ? blackhawk.findNearestEnterable(player.x, player.z) : null;
    nearbyVeh = nearBh || (player.alive && !blockedUi ? vehicles.findNearestEnterable(player.x, player.z) : null);
    if (vehPrompt) { if (nearbyVeh === blackhawk) { vehPrompt.style.display = 'block'; vehPrompt.textContent = 'BOARD UH-60 BLACK HAWK'; } else if (nearbyVeh) { vehPrompt.style.display = 'block'; vehPrompt.textContent = 'ENTER ' + nearbyVeh.spec.name; } else vehPrompt.style.display = 'none'; }
    const trBh = player.alive && !blockedUi && Math.hypot(player.x - blackhawk.x, player.z - blackhawk.z) < 7.2 ? blackhawk : null;
    nearbyTrunk = trBh || (player.alive && !blockedUi && vehicles.findNearestTrunk ? vehicles.findNearestTrunk(player.x, player.z) : null);
    if (trunkPrompt) { if (nearbyTrunk) { trunkPrompt.style.display = 'block'; trunkPrompt.textContent = 'TRUNK: ' + nearbyTrunk.spec.name; } else trunkPrompt.style.display = 'none'; }

    const ridingChopper = logistics.isRidingChopper();
    const moving = !ridingChopper && player.alive && !blockedUi && mLen > 0.12;
    const shiftSprint = !!(keys['ShiftLeft'] || keys['ShiftRight']) && my < -0.5;
    const pushFar = (joy.id !== null && my < -0.80 && mLen > 0.85) || shiftSprint;
    const canAutoSprint = !ridingChopper && player.alive && !blockedUi && !activeLadder && pushFar && player.stance === 0 && !player.ads && !firing && player.fireCd <= 0 && player.reloadTimer <= 0 && player.stamina >= 12 && !squad.isDragging();
    if (!player.sprint && canAutoSprint) { player.sprint = true; setLean(0); }
    else if (player.sprint && (!moving || activeLadder || my > -0.55 || player.stance > 0 || player.ads || firing || player.reloadTimer > 0 || player.stamina < 4 || (joy.id === null && !shiftSprint) || squad.isDragging())) player.sprint = false;
    if (joyKnob) joyKnob.style.background = player.sprint ? 'rgba(130, 162, 102, 0.72)' : 'rgba(204, 190, 158, 0.44)';
    if (player.sprint) player.stamina = Math.max(0, player.stamina - 1.65 * dt);
    else player.stamina = Math.min(100, player.stamina + (moving ? 14 : 25) * dt);
    if (staminaWrap) staminaWrap.style.opacity = player.stamina < 99 ? '1' : '0';
    if (staminaFill) staminaFill.style.width = player.stamina + '%';

    if (player.alive && !ridingChopper) {
      let nearCrate = squad.isCapturedFobNear(player.x, player.z, 18);
      if (!nearCrate) for (const [sx, sz] of world.supplySpots) if (Math.hypot(player.x - sx, player.z - sz) < 4.5) { nearCrate = true; break; }
      if (nearCrate) {
        resupplyTick += dt;
        if (resupplyTick > 1.5 && (inv.ammoPack < 180 || inv.smoke < 2)) { resupplyTick = 0; inv.ammoPack = Math.min(180, inv.ammoPack + 30); inv.smoke = Math.min(2, inv.smoke + 1); syncWeaponHud(); showToast('CRATE: +30 AMMO'); }
      }
    }
    if (hpFill) { hpFill.style.width = Math.round(player.hp) + '%'; hpFill.style.background = player.hp > 55 ? '#85a66c' : (player.hp > 28 ? '#c7a44a' : '#b84a3c'); }

    if (player.alive && !blockedUi && !ridingChopper) {
      activeLadder = null;
      if (world.ladders) for (const l of world.ladders) { if (!l.disabled && Math.hypot(player.x - l.x, player.z - l.z) < l.rad && player.y >= l.minY - 0.35 && player.y <= l.maxY + 0.35) { activeLadder = l; break; } }
      if (activeLadder && Math.abs(my) > 0.25) {
        player.y = Math.max(activeLadder.minY, Math.min(activeLadder.maxY, player.y + (-my) * 3.4 * dt));
        player.vy = 0; player.grounded = true; if (stanceEl) stanceEl.textContent = 'LADDER';
        const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
        [player.x, player.z] = resolveCollisions(player.x + cosY * mx * 2.1 * dt, player.z - sinY * mx * 2.1 * dt, player.y, 0.42);
      } else {
        if (!activeLadder && stanceEl && stanceEl.textContent === 'LADDER') stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance];
        let spd = player.stance === 2 ? 0.95 : (player.stance === 1 ? 2.05 : 3.7);
        if (squad.isDragging()) spd = 2.1;
        else if (player.sprint) spd = 6.2;
        else if (player.ads || logistics.binoActive) spd *= 0.56;
        if (player.y < -0.3) spd *= 0.58;
        const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
        const dx = (-sinY * (-my) + cosY * mx) * spd * dt, dz = (-cosY * (-my) - sinY * mx) * spd * dt;
        const [tx, tz] = resolveCollisions(player.x + dx, player.z + dz, player.y, 0.42);
        if (getPlayerSurfaceY(tx, tz, player.y) - player.y <= 1.25) { player.x = tx; player.z = tz; }
        const surfY = getPlayerSurfaceY(player.x, player.z, player.y);
        player.vy -= 16.5 * dt; player.y += player.vy * dt;
        if (player.y <= surfY) { player.y = surfY; player.vy = 0; player.grounded = true; }
        if (moving && player.grounded) { player.stepDist += Math.hypot(dx, dz); if (player.stepDist >= (player.sprint ? 2.3 : (player.stance === 2 ? 1.1 : 1.75))) { player.stepDist = 0; audio.playStep(player.sprint, player.stance > 0); } player.bobPhase += dt * (player.sprint ? 12.5 : (player.stance === 2 ? 4.5 : 8.5)); }
      }
    }

    if (!ridingChopper) {
      if (recoilRecoveryPitch > 0 && !firing) { const recAmt = Math.min(recoilRecoveryPitch, dt * 0.12); player.pitch = Math.max(-1.35, player.pitch - recAmt); recoilRecoveryPitch -= recAmt; }
      player.recoilKick = Math.max(0, player.recoilKick - dt * 8.5);
      const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
      player.curEye += ((player.alive ? [1.65, 1.05, 0.42][player.stance] : 0.35) - player.curEye) * Math.min(1, dt * 10);
      player.lean += (player.leanTarget - player.lean) * Math.min(1, dt * 10);
      const bobAmt = moving && player.grounded && !player.ads ? (player.sprint ? 0.055 : 0.028) : 0;
      const shakeX = concussionAmt > 0.02 ? (Math.random() - 0.5) * 0.035 * concussionAmt : 0;
      const shakeY = concussionAmt > 0.02 ? (Math.random() - 0.5) * 0.035 * concussionAmt : 0;
      const [camX, camZ] = resolveCollisions(player.x + cosY * player.lean * 0.42, player.z - sinY * player.lean * 0.42, player.y, 0.16);
      camera.position.set(camX, player.y + player.curEye + Math.sin(player.bobPhase) * bobAmt, camZ);
      camera.rotation.order = 'YXZ'; camera.rotation.y = player.yaw; camera.rotation.x = player.pitch + shakeX;
      camera.rotation.z = -player.lean * 0.11 + shakeY + (player.alive ? 0 : 0.35);
    }

    const spec = curWeaponSpec();
    if (!logistics.binoActive && !ridingChopper) {
      const targetAds = player.alive && player.ads && player.reloadTimer <= 0 && !tacticalGear.isBusy() ? 1 : 0;
      player.adsAmt += (targetAds - player.adsAmt) * Math.min(1, dt * 13);
      sprintFov += ((player.sprint && moving && !player.ads ? 3.5 : 0) - sprintFov) * Math.min(1, dt * 7.5);
      const tgtFov = 68 + sprintFov + fovKick - player.adsAmt * (68 - spec.adsFov);
      if (Math.abs(camera.fov - tgtFov) > 0.05) { camera.fov = tgtFov; camera.updateProjectionMatrix(); }
    }
    const showScope = spec.hasScope && player.adsAmt > 0.65 && player.alive;
    const usingSpecial = airSupport.isLaserEquipped() || logistics.binoActive || ridingChopper;
    if (sniperScope) sniperScope.style.display = (showScope && !usingSpecial) ? 'block' : 'none';
    rifle.visible = player.alive && !showScope && !usingSpecial;
    if (crosshair) {
      crosshair.style.opacity = (player.adsAmt > 0.55 || !player.alive || usingSpecial) ? '0' : '0.85';
      crosshair.style.transform = `translate(-50%, -50%) scale(${1 + (moving ? 0.25 : 0) + player.recoilKick * 0.45})`;
    }

    weaponView.update(dt, simTime, player, moving, player.recoilKick, blockedUi ? 0 : mx);
    if (tacticalGear.isBusy()) rifle.position.y -= tacticalGear.getActionLowerOffset();

    if (player.reloadTimer > 0) {
      player.reloadTimer -= dt;
      if (player.reloadStage === 0 && player.reloadTimer < spec.reloadTime * 0.58) { audio.playReload(1); player.reloadStage = 1; }
      else if (player.reloadStage === 1 && player.reloadTimer < spec.reloadTime * 0.20) { audio.playReload(2); player.reloadStage = 2; }
      if (player.reloadTimer <= 0) {
        if (spec.kind === 'rocket') { if (inv.rockets > 0) { inv.rockets--; player.ammo = 1; } }
        else { const take = Math.min(spec.magSize - player.ammo, inv.ammoPack); player.ammo += take; inv.ammoPack -= take; }
        inv.mags[spec.id] = player.ammo; syncWeaponHud();
      }
    }
    if (player.fireCd > 0) player.fireCd -= dt;
    if (firing && player.auto && player.alive && !blockedUi) tryFire();
    if (player.flashTimer > 0) { player.flashTimer -= dt; if (player.flashTimer <= 0) flashMesh.visible = false; }
  }

  for (let i = 0; i < casings.length; i++) {
    const c = casings[i];
    if (!c.active) continue;
    c.life -= dt;
    if (c.life <= 0) { c.active = false; c.mesh.visible = false; continue; }
    c.vy -= 10.5 * dt;
    c.mesh.position.x += c.vx * dt;
    c.mesh.position.y += c.vy * dt;
    c.mesh.position.z += c.vz * dt;
    c.mesh.rotation.x += c.rx * dt;
    c.mesh.rotation.y += c.ry * dt;
  }

  for (let bi = 0; bi < bullets.length; bi++) {
    const b = bullets[bi];
    if (!b.active) continue; b.life -= dt; if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
    const p0x = b.pos.x, p0y = b.pos.y, p0z = b.pos.z;
    b.vel.y -= (b.isRocket ? 3.2 : 9.81) * dt; b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
    _tmpLookVec.copy(b.pos).add(b.vel); b.mesh.lookAt(_tmpLookVec);
    if (b.isRocket) { b.trailClock += dt; if (b.trailClock > 0.04) { b.trailClock = 0; spawnPuff(b.pos.x, b.pos.y, b.pos.z, false, 0xdcd4c2, 0.55, 2.2, 0.65); } }
    if (world.hitWindow) { const wHit = world.hitWindow(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z); if (wHit) { spawnPuff(wHit.x, wHit.y, wHit.z, true, 0xcbe2eb); playGlassShatter(); } }

    let hit = false, hitT = 1.0, hitX = b.pos.x, hitY = b.pos.y, hitZ = b.pos.z, hitNorm = null, hitType = 'none';
    if (!b.isRocket && dayNight && dayNight.hitLight) { const lHit = dayNight.hitLight(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z); if (lHit) { spawnPuff(lHit.x, lHit.y, lHit.z, true, 0xffd080); hit = true; } }
    if (!hit && enemyTheater.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, b.isRocket ? 280 : Math.round(b.dmg * 0.35))) hit = true;
    if (!hit && vehicles.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, b.isRocket ? 280 : 14, false)) hit = true;
    if (!hit && !b.isRocket) {
      const eHit = squad.checkPlayerBulletHit(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z, player.x, player.z, b.dmg);
      if (eHit) {
        spawnPuff(eHit.x, eHit.y, eHit.z, false); audio.playImpact(false, eHit.dist);
        player.hitTimer = eHit.kill ? 0.24 : 0.16;
        setHitmarkColor(eHit.kill ? (eHit.head ? '#ffd25a' : '#ff5a4a') : '#ffe0a8');
        if (hitmark) hitmark.style.opacity = '0.95';
        if (eHit.kill) {
          economy.rewardKill(!!eHit.head, false);
          enemyTheater.pushFeed(eHit.head ? `HEADSHOT +$400 (${eHit.dist}m)` : `HOSTILE +$250 (${eHit.dist}m)`, '#9bf28f');
          showToast((eHit.head ? 'HEADSHOT +$400 — ' : 'HOSTILE DOWN +$250 — ') + eHit.dist + 'm');
        }
        hit = true;
      }
    }
    if (!hit) {
      for (const tg of world.targets) {
        if (tg.downTimer > 0) continue;
        for (let s = 0.2; s <= 1.0; s += 0.2) {
          const sx = p0x + (b.pos.x - p0x) * s, sy = p0y + (b.pos.y - p0y) * s, sz = p0z + (b.pos.z - p0z) * s;
          if (Math.hypot(sx - tg.x, sz - tg.z) < tg.radius && sy >= tg.y && sy <= tg.y + tg.height) {
            const dist = Math.round(Math.hypot(tg.x - player.x, tg.z - player.z)); tg.downTimer = 3.2; audio.playTargetHit(dist);
            spawnPuff(sx, sy, sz, true); player.hitTimer = 0.16;
            setHitmarkColor('#ffe0a8'); if (hitmark) hitmark.style.opacity = '0.9';
            showToast('TARGET HIT — ' + dist + 'm'); hit = true; break;
          }
        }
        if (hit) break;
      }
    }
    if (!hit) {
      const cols = world.queryColliders ? world.queryColliders(p0x, p0z, b.pos.x, b.pos.z) : world.colliders;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i], res = intersectRayAABB(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
        if (res && res.t < hitT) { hitT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z; hitNorm = res; hitType = c.hard ? 'hard' : 'soft'; hit = true; }
      }
      if (hit && !b.isRocket) { spawnPuff(hitX, hitY, hitZ, hitType === 'hard'); audio.playImpact(hitType === 'hard', Math.hypot(hitX - player.x, hitZ - player.z)); if (hitNorm) spawnBulletHole(hitX, hitY, hitZ, hitNorm.nx, hitNorm.ny, hitNorm.nz); }
    }
    if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) {
      const gy = getTerrainHeight(b.pos.x, b.pos.z), frac = Math.max(0, Math.min(1, (p0y - gy) / Math.max(0.001, p0y - b.pos.y)));
      hitX = p0x + (b.pos.x - p0x) * frac; hitZ = p0z + (b.pos.z - p0z) * frac; hitY = gy + 0.08;
      if (!b.isRocket) { spawnPuff(hitX, hitY, hitZ, false); audio.playImpact(false, Math.hypot(hitX - player.x, hitZ - player.z)); spawnBulletHole(hitX, gy + 0.02, hitZ, 0, 1, 0); }
      hit = true;
    }
    if (hit) { if (b.isRocket) detonateRocket(hitX, hitY, hitZ); b.active = false; b.mesh.visible = false; }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i]; if (!p.active) continue; p.life -= dt;
    if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
    const t = 1 - p.life / p.maxLife;
    p.mesh.scale.setScalar(0.55 + t * p.grow);
    p.rot += p.rotSpd * dt;
    p.mesh.quaternion.copy(camera.quaternion);
    p.mesh.rotateZ(p.rot);
    p.mesh.material.opacity = (1 - t) * 0.76;
  }
  for (let i = 0; i < bulletHoles.length; i++) {
    const h = bulletHoles[i]; if (h.mesh.visible && h.life > 0) { h.life -= dt; if (h.life <= 0) h.mesh.visible = false; }
  }

  hudTick += dt;
  if (hudTick >= 0.35) {
    const elapsed = hudTick; hudTick = 0;
    const hud = squad.getHudSummary(player.x, player.z);
    if (sqdInfoEl) sqdInfoEl.textContent = 'SQD: ' + hud.squadDots + ' | SEC: ' + hud.held + '/' + hud.totalSec + ' | ENM: ' + hud.enemies;
    if (capLabel && capBar) {
      if (hud.inBase) { capLabel.textContent = 'SUPERBASE · NEXT SEC ' + hud.focusId + ' (' + hud.focusDist + 'm)'; capBar.style.width = '100%'; capBar.style.background = '#4b7ca1'; }
      else {
        capBar.style.width = Math.round(Math.abs(hud.capture) * 100) + '%';
        const distTxt = hud.focusDist > 28 ? ' — ' + hud.focusDist + 'm' : '';
        if (hud.contested) { capLabel.textContent = 'SEC ' + hud.focusId + ' CONTESTED'; capBar.style.background = '#c4a44d'; }
        else if (hud.capture > 0.18) { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + (hud.owner === 1 ? ' ✓' : distTxt); capBar.style.background = '#4b7ca1'; }
        else if (hud.capture < -0.18) { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + distTxt; capBar.style.background = '#8f3d33'; }
        else { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + distTxt; capBar.style.background = '#9a947c'; }
      }
    }
    if (tgtCompassEl) {
      const navTgt = airSupport.designation ? { x: airSupport.designation.x, z: airSupport.designation.z, tag: 'LASER' }
        : (markedTarget ? { x: markedTarget.x, z: markedTarget.z, tag: markedTarget.id ? `SEC ${markedTarget.id}` : 'WP' } : null);
      if (navTgt && !jets.active) {
        const dx = navTgt.x - player.x, dz = navTgt.z - player.z;
        const brg = String(Math.round(((-Math.atan2(-dx, -dz) * 180 / Math.PI) % 360 + 360) % 360)).padStart(3, '0');
        tgtCompassEl.textContent = `${navTgt.tag} · ${brg}° · ${Math.round(Math.hypot(dx, dz))}m`;
        tgtCompassEl.style.display = 'block';
      } else tgtCompassEl.style.display = 'none';
    }
    economy.update(elapsed, squad.getMapState());
    commander.updateHudBadge();
    if (commander.open) commander.refreshPanels();
  }

  if (player.hitTimer > 0) { player.hitTimer -= dt; if (player.hitTimer <= 0 && hitmark) hitmark.style.opacity = '0'; }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0 && toastEl) toastEl.style.opacity = '0'; }

  const deg = ((-player.yaw * 180 / Math.PI) % 360 + 360) % 360;
  if (headingEl) headingEl.textContent = String(Math.round(deg)).padStart(3, '0') + '°';
  if (compassStrip) compassStrip.style.transform = `translateX(${-((deg + 360) * 3 - 130)}px)`;

  updateBlobShadows(player.x, player.z);
  if (invOpen) renderInvPreview(dt);
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
