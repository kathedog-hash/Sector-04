import * as THREE from 'three';
import { buildWorld, getTerrainHeight, getWalkHeight, WORLD_HALF, SUPERBASE, SECTORS } from './world.js';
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

// Safe event binder to ensure missing DOM elements never crash execution on load
function safeBind(id, event, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(event, fn);
  return el;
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
const tmapZoomInBtn = document.getElementById('tmap-zoom-in');
const tmapZoomOutBtn = document.getElementById('tmap-zoom-out');
const tmapCenterBtn = document.getElementById('tmap-center');
const tmapWpModeBtn = document.getElementById('tmap-wp-mode');
const tmapClearBtn = document.getElementById('tmap-clear');

const cmdBtn = document.getElementById('cmd-btn');
const jetsBtn = document.getElementById('btn-jets');
const smokeBtn = document.getElementById('btn-smoke');
const recruitPrompt = document.getElementById('recruit-prompt');
const jetPrompt = document.getElementById('jet-prompt');

const invModal = document.getElementById('inv-modal');
const invCharCanvas = document.getElementById('inv-char');
const invCharCtx = invCharCanvas ? invCharCanvas.getContext('2d') : null;
const invBtn = document.getElementById('inv-btn');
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
const invUseSmoke = document.getElementById('inv-use-smoke');
const invUseMed = document.getElementById('inv-use-med');
const invClose = document.getElementById('inv-close');
const invTrunkCol = document.getElementById('inv-trunk-col');
const invTrunkTitle = document.getElementById('inv-trunk-title');
const invTrAmmo = document.getElementById('inv-tr-ammo');
const invTrRkt = document.getElementById('inv-tr-rkt');
const invTrMed = document.getElementById('inv-tr-med');
const invTrTakeAmmo = document.getElementById('inv-tr-take-ammo');
const invTrTakeRkt = document.getElementById('inv-tr-take-rkt');
const invTrTakeMed = document.getElementById('inv-tr-take-med');
const invTrStore = document.getElementById('inv-tr-store');

const spawnModal = document.getElementById('spawn-modal');
const spawnPrompt = document.getElementById('spawn-prompt');
const spawnList = document.getElementById('spawn-list');
const spawnClose = document.getElementById('spawn-close');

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
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd2c8b0);
scene.fog = new THREE.FogExp2(0xd2c8b0, 0.0020);

const camera = new THREE.PerspectiveCamera(68, 16 / 9, 0.12, 700);
scene.add(camera);
const hemi = new THREE.HemisphereLight(0xb8cbe0, 0x6e5f47, 1.02);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 1.50);
sun.position.set(-140, 76, 65);
sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.04;
sun.shadow.camera.left = -42; sun.shadow.camera.right = 42; sun.shadow.camera.top = 42; sun.shadow.camera.bottom = -42;
sun.shadow.camera.near = 20; sun.shadow.camera.far = 220;
scene.add(sun, sun.target);

const audio = new TacticalAudio();
const dayNight = new DayNightSystem(scene, renderer, sun, hemi, audio, resEl);
const world = buildWorld(scene, dayNight);
dayNight.bindWorldRefs(world.skyDome, world.dustPts);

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

const bulletHoles = [], bHoleGeo = new THREE.PlaneGeometry(0.18, 0.18);
for (let i = 0; i < 40; i++) {
  const m = new THREE.Mesh(bHoleGeo, world.arch.mat.bulletHole); m.visible = false; scene.add(m);
  bulletHoles.push({ mesh: m, life: 0 });
}
let bHoleIdx = 0;
function spawnBulletHole(x, y, z, nx, ny, nz) {
  const h = bulletHoles[bHoleIdx]; bHoleIdx = (bHoleIdx + 1) % bulletHoles.length;
  h.mesh.position.set(x + nx * 0.015, y + ny * 0.015, z + nz * 0.015);
  if (Math.abs(ny) > 0.9) h.mesh.rotation.set(-Math.PI * 0.5 * Math.sign(ny), 0, 0);
  else { h.mesh.rotation.order = 'YXZ'; h.mesh.rotation.y = Math.atan2(nx, nz); h.mesh.rotation.x = -Math.asin(Math.max(-1, Math.min(1, ny))); }
  h.mesh.visible = true; h.life = 25.0;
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
let burstShots = 0, recoilRecoveryPitch = 0;

// Inventory & Gear State (includes Red Smoke Grenades!)
const inv = {
  slots: ['m4', 'lmg'],
  activeSlot: 0,
  mags: { m4: 30, lmg: 100, sniper: 10, rpg: 1, fastar: 30 },
  ammoPack: 180,
  rockets: 3,
  medkits: 2,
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

function showToast(msg) {
  if (toastEl) { toastEl.textContent = msg; toastEl.style.opacity = '1'; toastTimer = 2.6; }
}

function damagePlayer(dmg) {
  if (!player.alive) return;
  player.hp = Math.max(0, player.hp - dmg);
  player.hurtFlash = 0.65; player.recoilPitch += 0.024;
  player.suppression = Math.min(1, player.suppression + 0.55);
  supHoldTimer = Math.max(supHoldTimer, 2.4); lastHitTime = simTime;
  audio.playImpact(true, 1.5);
  if (player.hp <= 0) {
    player.alive = false; firing = false; vehFiring = false; firePtr.id = null; vFirePtr.id = null;
    if (fireBtn) fireBtn.classList.remove('active');
    if (vehFireBtn) vehFireBtn.classList.remove('active');
    if (jets.active) jets.exitPilot();
    if (vehicles.active) vehicles.exit(player);
    if (blackhawk.active) {
      blackhawk.active = false; blackhawk.occupants[blackhawk.seatIdx] = null;
      blackhawk.dismountSquad();
      if (blackhawk.hudEl) blackhawk.hudEl.style.display = 'none';
      blackhawk._stopAudio();
    }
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

// 3 Playable Military Jets Manager
const jets = new JetManager(scene, world, audio, squad, vehicles, { onToast: showToast, onPlayerHit: damagePlayer });
jets.renderer = renderer;
squad.jets = jets;
if (!jets.findNearestEnterable) {
  jets.findNearestEnterable = function(px, pz) {
    if (this.active) return null;
    let best = null, bd = 8.5;
    for (let i = 0; i < this.fleet.length; i++) {
      const j = this.fleet[i];
      if (j.crashed) continue;
      const d = Math.hypot(j.x - px, j.z - pz);
      if (d < bd) { bd = d; best = j; }
    }
    return best;
  };
}

const cinematic = installCinematicGraphics(scene, renderer, sun);

// --- PHYSICAL RED SMOKE GRENADE & BILLOWING LZ MARKER ---
const smokeCan = new THREE.Mesh(
  new THREE.CylinderGeometry(0.06, 0.06, 0.18, 8),
  new THREE.MeshLambertMaterial({ color: 0xcc2626 })
);
smokeCan.visible = false; scene.add(smokeCan);
const smokeMarker = { active: false, flying: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, timer: 0 };
const redPuffs = [], redGeo = new THREE.DodecahedronGeometry(0.95, 0);
const redMatBase = new THREE.MeshBasicMaterial({ color: 0xe62929, transparent: true, opacity: 0.65, depthWrite: false });
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(redGeo, redMatBase.clone());
  m.visible = false; scene.add(m);
  redPuffs.push({ mesh: m, phase: i / 14 });
}
const _throwDir = new THREE.Vector3();
function throwRedSmoke() {
  if (!player.alive) return;
  if (inv.smoke <= 0) { showToast('NO RED SMOKE GRENADES LEFT (RESUPPLY AT BASE/FOB)'); return; }
  inv.smoke--;
  camera.getWorldDirection(_throwDir);
  smokeMarker.active = true; smokeMarker.flying = true; smokeMarker.timer = 180;
  smokeMarker.x = camera.position.x + _throwDir.x * 0.6;
  smokeMarker.y = camera.position.y - 0.1;
  smokeMarker.z = camera.position.z + _throwDir.z * 0.6;
  smokeMarker.vx = _throwDir.x * 16.5;
  smokeMarker.vy = _throwDir.y * 16.5 + 4.2;
  smokeMarker.vz = _throwDir.z * 16.5;
  smokeCan.visible = true;
  smokeCan.position.set(smokeMarker.x, smokeMarker.y, smokeMarker.z);
  if (smokeBtn) smokeBtn.textContent = 'SMK:' + inv.smoke;
  if (invPackSmoke) invPackSmoke.textContent = 'RED SMOKE LZ: ' + inv.smoke;
  showToast('RED SMOKE OUT — MARKING LZ FOR UH-60!');
}

function updateRedSmoke(dt) {
  if (!smokeMarker.active) return;
  if (smokeMarker.flying) {
    smokeMarker.vy -= 15.0 * dt;
    smokeMarker.x += smokeMarker.vx * dt;
    smokeMarker.y += smokeMarker.vy * dt;
    smokeMarker.z += smokeMarker.vz * dt;
    smokeCan.rotation.x += 6 * dt; smokeCan.rotation.z += 4 * dt;
    const gy = getPlayerSurfaceY(smokeMarker.x, smokeMarker.z, smokeMarker.y + 0.5);
    if (smokeMarker.y <= gy + 0.08) {
      smokeMarker.y = gy + 0.08;
      if (Math.abs(smokeMarker.vy) > 3.2) { smokeMarker.vy = -smokeMarker.vy * 0.25; smokeMarker.vx *= 0.45; smokeMarker.vz *= 0.45; }
      else {
        smokeMarker.flying = false; smokeMarker.vx = 0; smokeMarker.vy = 0; smokeMarker.vz = 0;
        showToast('RED SMOKE ACTIVE — OPEN COMMANDER → HELI PICKUP');
      }
    }
    smokeCan.position.set(smokeMarker.x, smokeMarker.y, smokeMarker.z);
    for (const p of redPuffs) p.mesh.visible = false;
  } else {
    smokeMarker.timer -= dt;
    if (smokeMarker.timer <= 0) {
      smokeMarker.active = false; smokeCan.visible = false;
      for (const p of redPuffs) p.mesh.visible = false;
      return;
    }
    for (let i = 0; i < redPuffs.length; i++) {
      const p = redPuffs[i];
      const t = (simTime * 0.30 + p.phase) % 1;
      p.mesh.visible = true;
      p.mesh.position.set(
        smokeMarker.x + t * 5.2 + Math.sin(simTime * 1.4 + i) * 0.9 * t,
        smokeMarker.y + 0.4 + t * 24.0,
        smokeMarker.z - t * 2.8 + Math.cos(simTime * 1.2 + i) * 0.9 * t
      );
      p.mesh.scale.setScalar(0.55 + t * 3.8);
      p.mesh.material.opacity = (1 - t) * 0.68;
    }
  }
}

// --- COMMANDER SYSTEM ---
let markedTarget = null;
const commander = new CommanderSystem({
  world, squad, vehicles, blackhawk, player,
  WORLD_HALF, SUPERBASE, SECTORS,
  onToast: showToast,
  onRadio: (hi) => squad._playRadio && squad._playRadio(hi),
  getSmoke: () => smokeMarker,
  setCustomWp: (t) => { markedTarget = t; vehicles.setDestination(t); }
});

safeBind('cmd-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  const next = !commander.open;
  mapOpen = false; invOpen = false; spawnOpen = false;
  if (tmapEl) tmapEl.style.display = 'none';
  if (invModal) invModal.style.display = 'none';
  if (spawnModal) spawnModal.style.display = 'none';
  commander.setOpen(next);
});

safeBind('btn-jets', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (jets.openHangarMenu) jets.openHangarMenu();
});

safeBind('recruit-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (nearbyRecruit) squad.recruitSoldier(nearbyRecruit, commander.selectedSquadId);
});

safeBind('jet-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (nearbyJet && jets.enterPilot(nearbyJet)) syncModeHud();
});

safeBind('btn-smoke', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); throwRedSmoke(); });
safeBind('inv-use-smoke', 'click', () => { closeInventory(); throwRedSmoke(); });

// --- MINECRAFT-STYLE 3D OPERATOR PREVIEW SCENE ---
const invScene = new THREE.Scene();
const invCam = new THREE.PerspectiveCamera(36, 190 / 220, 0.1, 20);
invCam.position.set(0, 1.08, 3.65);
invCam.lookAt(0, 0.96, 0);
invScene.add(new THREE.HemisphereLight(0xdce8dc, 0x4b4235, 1.25));
const invDir = new THREE.DirectionalLight(0xfff0d0, 1.4); invDir.position.set(2.5, 4, 3); invScene.add(invDir);
const invSoldier = createSoldierMesh(0, 0, squad.shared);
invScene.add(invSoldier.root);
const invNvgMesh = new THREE.Group();
const nvgBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.08), new THREE.MeshLambertMaterial({ color: 0x1c201c }));
nvgBar.position.set(0, 1.72, 0.15);
for (const sx of [-0.045, 0.045]) {
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 8), new THREE.MeshBasicMaterial({ color: 0x4cff80 }));
  tube.rotation.x = Math.PI / 2; tube.position.set(sx, 1.70, 0.19);
  invNvgMesh.add(tube);
}
invNvgMesh.add(nvgBar);
invSoldier.body.add(invNvgMesh);
let invRotY = 0.25, invDrag = false, invDragX = 0;

if (invCharCanvas) {
  invCharCanvas.addEventListener('pointerdown', e => { invDrag = true; invDragX = e.clientX; e.stopPropagation(); });
  window.addEventListener('pointermove', e => { if (!invDrag) return; invRotY += (e.clientX - invDragX) * 0.015; invDragX = e.clientX; });
  window.addEventListener('pointerup', () => { invDrag = false; });
}

function curWeaponId() { return inv.slots[inv.activeSlot]; }
function curWeaponSpec() { return WEAPON_SPECS[curWeaponId()] || WEAPON_SPECS.m4; }

const weaponView = createWeaponView();
const { rifle, flashMesh } = weaponView;
camera.add(rifle);

function syncWeaponHud() {
  const spec = curWeaponSpec();
  const res = spec.kind === 'rocket' ? inv.rockets : inv.ammoPack;
  player.reserve = res;
  if (wpnNameEl) wpnNameEl.textContent = spec.name;
  if (ammoEl) ammoEl.textContent = player.ammo + ' / ' + res;
  if (modeBtn) modeBtn.textContent = spec.auto ? 'AUTO' : 'SEMI';
  if (wpnSwapBtn) wpnSwapBtn.textContent = WEAPON_SPECS[inv.slots[1 - inv.activeSlot]].short;
  if (smokeBtn) smokeBtn.textContent = 'SMK:' + inv.smoke;
}

function equipSlot(idx) {
  const oldId = curWeaponId();
  inv.mags[oldId] = player.ammo;
  inv.activeSlot = idx;
  const newId = curWeaponId();
  const spec = WEAPON_SPECS[newId];
  weaponView.setWeapon(newId);
  player.ammo = Math.min(spec.magSize, inv.mags[newId] !== undefined ? inv.mags[newId] : spec.magSize);
  player.magSize = spec.magSize;
  player.auto = spec.auto;
  player.reloadTimer = 0; player.fireCd = 0.15; player.ads = false;
  const adsBtn = document.getElementById('btn-ads');
  if (adsBtn) adsBtn.classList.remove('toggled');
  if (sniperScope) sniperScope.style.display = 'none';
  syncWeaponHud(); refreshInvUI();
}

function assignWeaponToActiveSlot(id) {
  if (!WEAPON_SPECS[id]) return;
  inv.mags[curWeaponId()] = player.ammo;
  inv.slots[inv.activeSlot] = id;
  weaponView.setWeapon(id);
  const spec = WEAPON_SPECS[id];
  player.ammo = Math.min(spec.magSize, inv.mags[id] !== undefined ? inv.mags[id] : spec.magSize);
  player.magSize = spec.magSize;
  player.auto = spec.auto;
  player.reloadTimer = 0;
  syncWeaponHud(); refreshInvUI(); showToast('EQUIPPED ' + spec.name);
}

function refreshInvUI() {
  if (invS0Name) invS0Name.textContent = '1: ' + WEAPON_SPECS[inv.slots[0]].name;
  if (invS1Name) invS1Name.textContent = '2: ' + WEAPON_SPECS[inv.slots[1]].name;
  if (invSlot0) invSlot0.classList.toggle('active', inv.activeSlot === 0);
  if (invSlot1) invSlot1.classList.toggle('active', inv.activeSlot === 1);
  if (invS0Use) invS0Use.textContent = inv.activeSlot === 0 ? 'ACTIVE' : 'EQUIP';
  if (invS1Use) invS1Use.textContent = inv.activeSlot === 1 ? 'ACTIVE' : 'EQUIP';
  if (invArmory) {
    invArmory.querySelectorAll('button').forEach(b => b.classList.toggle('eq', inv.slots.includes(b.dataset.wpn)));
  }
  if (invPackAmmo) invPackAmmo.textContent = `AMMO: ${inv.ammoPack} · RKT: ${inv.rockets}`;
  if (invPackMed) invPackMed.textContent = `MED: ${inv.medkits}`;
  if (invPackSmoke) invPackSmoke.textContent = `RED SMOKE LZ: ${inv.smoke}`;
  if (invNvgEqBtn) {
    invNvgEqBtn.textContent = inv.nvgEquipped ? 'EQUIPPED' : 'STOWED';
    invNvgEqBtn.classList.toggle('on', inv.nvgEquipped);
  }
  if (nvgBtn) {
    nvgBtn.style.display = inv.nvgEquipped ? 'inline-block' : 'none';
    nvgBtn.classList.toggle('toggled', inv.nvgEquipped && inv.nvgOn);
  }
  if (flBtn) flBtn.classList.toggle('toggled', inv.flashlightOn);
  invNvgMesh.visible = inv.nvgEquipped;

  if (activeTrunk && activeTrunk.trunk) {
    if (invTrunkCol) invTrunkCol.style.display = 'flex';
    if (invTrunkTitle) invTrunkTitle.textContent = activeTrunk.spec.name + ' TRUNK';
    if (invTrAmmo) invTrAmmo.textContent = 'AMMO CRATES: ' + activeTrunk.trunk.ammoCrates;
    if (invTrRkt) invTrRkt.textContent = 'ROCKETS: ' + activeTrunk.trunk.rockets;
    if (invTrMed) invTrMed.textContent = 'MEDKITS: ' + activeTrunk.trunk.medkits;
  } else {
    if (invTrunkCol) invTrunkCol.style.display = 'none';
  }
}
function toggleNvg() {
  if (!inv.nvgEquipped) { showToast('EQUIP NVG HELMET IN INVENTORY'); return; }
  inv.nvgOn = !inv.nvgOn;
  if (nvgOverlay) nvgOverlay.style.display = inv.nvgOn ? 'block' : 'none';
  if (nvgBtn) nvgBtn.classList.toggle('toggled', inv.nvgOn);
  audio.playNvgClick(inv.nvgOn);
  showToast(inv.nvgOn ? 'NIGHT VISION: ON' : 'NIGHT VISION: OFF');
}
function toggleFlashlight() {
  inv.flashlightOn = !inv.flashlightOn;
  if (flBtn) flBtn.classList.toggle('toggled', inv.flashlightOn);
  showToast(inv.flashlightOn ? 'TACTICAL LIGHT: ON' : 'TACTICAL LIGHT: OFF');
}

function openInventory(trunkTarget = null) {
  activeTrunk = trunkTarget;
  invOpen = true; mapOpen = false; spawnOpen = false; commander.setOpen(false);
  if (tmapEl) tmapEl.style.display = 'none';
  if (spawnModal) spawnModal.style.display = 'none';
  if (invModal) invModal.style.display = 'flex';
  firing = false; vehFiring = false;
  refreshInvUI();
}
function closeInventory() {
  invOpen = false;
  if (invModal) invModal.style.display = 'none';
  activeTrunk = null;
}

safeBind('inv-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (invOpen) closeInventory(); else openInventory(null); });
safeBind('inv-close', 'click', closeInventory);
safeBind('inv-s0-use', 'click', () => equipSlot(0));
safeBind('inv-s1-use', 'click', () => equipSlot(1));
if (invArmory) {
  invArmory.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => assignWeaponToActiveSlot(btn.dataset.wpn)));
}
safeBind('inv-btn-nvg-eq', 'click', () => {
  inv.nvgEquipped = !inv.nvgEquipped;
  if (!inv.nvgEquipped) { inv.nvgOn = false; if (nvgOverlay) nvgOverlay.style.display = 'none'; }
  refreshInvUI();
});
safeBind('inv-use-med', 'click', () => {
  if (inv.medkits <= 0) { showToast('NO MEDKITS'); return; }
  if (player.hp >= 100) { showToast('FULL HEALTH'); return; }
  inv.medkits--; player.hp = Math.min(100, player.hp + 55);
  showToast('MEDKIT USED (+55 HP)'); refreshInvUI();
});
safeBind('inv-tr-take-ammo', 'click', () => {
  if (!activeTrunk || activeTrunk.trunk.ammoCrates <= 0) return;
  activeTrunk.trunk.ammoCrates--; inv.ammoPack += 60; syncWeaponHud(); refreshInvUI(); showToast('+60 AMMO FROM TRUNK');
});
safeBind('inv-tr-take-rkt', 'click', () => {
  if (!activeTrunk || activeTrunk.trunk.rockets <= 0) return;
  activeTrunk.trunk.rockets--; inv.rockets += 1; syncWeaponHud(); refreshInvUI(); showToast('+1 RPG ROCKET FROM TRUNK');
});
safeBind('inv-tr-take-med', 'click', () => {
  if (!activeTrunk || activeTrunk.trunk.medkits <= 0) return;
  activeTrunk.trunk.medkits--; inv.medkits += 1; refreshInvUI(); showToast('+1 MEDKIT FROM TRUNK');
});
safeBind('inv-tr-store', 'click', () => {
  if (!activeTrunk || inv.ammoPack < 30) { showToast('NEED 30 AMMO TO STORE'); return; }
  inv.ammoPack -= 30; activeTrunk.trunk.ammoCrates++; syncWeaponHud(); refreshInvUI(); showToast('STORED AMMO IN TRUNK');
});

safeBind('nvg-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleNvg(); });
safeBind('fl-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleFlashlight(); });
safeBind('btn-wpn-swap', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); equipSlot(1 - inv.activeSlot); });
safeBind('trunk-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (nearbyTrunk) openInventory(nearbyTrunk); });

safeBind('spawn-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (nearSpawnKind === 'heli') blackhawk.respawnAtHelipad();
  else if (nearSpawnKind === 'garage') { spawnOpen = true; if (spawnModal) spawnModal.style.display = 'flex'; }
});
if (spawnList) {
  spawnList.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => { vehicles.spawnInGarage(btn.dataset.sp); spawnOpen = false; if (spawnModal) spawnModal.style.display = 'none'; });
  });
}
safeBind('spawn-close', 'click', () => { spawnOpen = false; if (spawnModal) spawnModal.style.display = 'none'; });

function syncModeHud() {
  const inV = !!vehicles.active, inH = !!blackhawk.active, inJ = !!jets.active;
  if (infControls) infControls.style.display = (inV || inH || inJ) ? 'none' : 'block';
  if (vehHud) vehHud.style.display = inV ? 'block' : 'none';
  if (modeBtn) modeBtn.style.display = (inV || inH || inJ) ? 'none' : 'inline-block';
  if (flBtn) flBtn.style.display = (inV || inH || inJ) ? 'none' : 'inline-block';
  if (smokeBtn) smokeBtn.style.display = (inV || inH || inJ) ? 'none' : 'inline-block';
  if (inV || inH || inJ) {
    if (vehPrompt) vehPrompt.style.display = 'none';
    if (trunkPrompt) trunkPrompt.style.display = 'none';
    if (spawnPrompt) spawnPrompt.style.display = 'none';
    if (recruitPrompt) recruitPrompt.style.display = 'none';
    if (jetPrompt) jetPrompt.style.display = 'none';
    if (sniperScope) sniperScope.style.display = 'none';
  } else {
    if (vehScope) vehScope.style.display = 'none';
  }
  syncWeaponHud();
}

const GFX_ORDER = ['LOW', 'MED', 'HIGH'];
let gfxIdx = 1, renderWidth = 960, targetFps = 30, muted = false;
function applyResolution() {
  const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight), aspect = vw / vh;
  const w = Math.max(1, Math.min(vw * (window.devicePixelRatio || 1), renderWidth)), h = Math.max(1, Math.round(w / aspect));
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w), h, false);
  camera.aspect = aspect; camera.updateProjectionMatrix();
  if (resEl) resEl.textContent = Math.round(w) + 'x' + h;
}
function applyGraphicsPreset(idx) {
  gfxIdx = idx; const mode = GFX_ORDER[gfxIdx];
  if (mode === 'LOW') { camera.far = 620; scene.fog.density = 0.0028; renderWidth = 800; renderer.shadowMap.enabled = false; sun.castShadow = false; }
  else if (mode === 'MED') { camera.far = 700; scene.fog.density = 0.0020; renderWidth = 960; renderer.shadowMap.enabled = false; sun.castShadow = false; }
  else { camera.far = 820; scene.fog.density = 0.0016; renderWidth = 1280; sun.castShadow = true; renderer.shadowMap.enabled = true; }
  cinematic.setEnabled(mode === 'HIGH');
  const bg = document.getElementById('btn-gfx'), br = document.getElementById('btn-res');
  if (bg) bg.textContent = 'GFX: ' + mode;
  if (br) br.textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : '450P'));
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

const bullets = [], bulletGeo = new THREE.BoxGeometry(0.042, 0.042, 1.45), bulletMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8 });
const rocketGeo = new THREE.ConeGeometry(0.09, 0.65, 8); rocketGeo.rotateX(Math.PI / 2);
const rocketMat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(bulletGeo, bulletMat); m.visible = false; scene.add(m);
  bullets.push({ active: false, isRocket: false, dmg: 100, splash: 0, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, trailClock: 0 });
}
const _tmpLookVec = new THREE.Vector3();

const puffs = [], puffGeo = new THREE.DodecahedronGeometry(0.24, 0);
for (let i = 0; i < 28; i++) {
  const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xa69d85, transparent: true, opacity: 0.65 }));
  m.visible = false; scene.add(m); puffs.push({ active: false, mesh: m, life: 0, maxLife: 0.45, grow: 2.2 });
}
function spawnPuff(x, y, z, hard, hexOverride = 0, scale0 = 0.55, grow = 2.2, maxLife = 0.45) {
  const p = puffs.find(o => !o.active) || puffs[0];
  p.active = true; p.life = maxLife; p.maxLife = maxLife; p.grow = grow; p.mesh.visible = true;
  p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(scale0);
  p.mesh.material.color.setHex(hexOverride || (hard ? 0xd0cebe : 0x9c8864)); p.mesh.material.opacity = 0.78;
}

// --- QUICK TACTICAL MAP ---
const mapState = { cx: SUPERBASE.cx, cz: SUPERBASE.cz, half: 3000, wpMode: 'city' };
function getMapTransform() {
  const W = tmapCanvas ? tmapCanvas.width : 380, H = tmapCanvas ? tmapCanvas.height : 360;
  const half = Math.max(110, Math.min(WORLD_HALF, mapState.half));
  mapState.half = half;
  const maxPan = Math.max(0, WORLD_HALF - half * 0.5);
  mapState.cx = Math.max(-maxPan, Math.min(maxPan, mapState.cx));
  mapState.cz = Math.max(-maxPan, Math.min(maxPan, mapState.cz));
  const scale = W / (half * 2);
  return {
    W, H, half, scale,
    toMapX: wx => (wx - (mapState.cx - half)) * scale,
    toMapZ: wz => (wz - (mapState.cz - half)) * scale,
    toWorldX: mx => mx / scale + (mapState.cx - half),
    toWorldZ: my => my / scale + (mapState.cz - half)
  };
}
function updateMapWpInfo() {
  if (!tmapWpInfo) return;
  if (!markedTarget) {
    tmapWpInfo.textContent = mapState.wpMode === 'drop' ? 'TAP TO DROP WAYPOINT' : 'TAP CITY · DRAG · PINCH ZOOM';
    return;
  }
  const d = Math.round(Math.hypot(markedTarget.x - player.x, markedTarget.z - player.z));
  const dTxt = d >= 1000 ? (d / 1000).toFixed(1) + 'km' : d + 'm';
  const fmt = s => s >= 60 ? `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s` : `${s}s`;
  const lbl = markedTarget.id ? `SEC ${markedTarget.id} ${markedTarget.name}` : (markedTarget.name || 'CUSTOM WP');
  const inAiVeh = vehicles.active && (vehicles.active.type === 'jeep' || vehicles.active.type === 'truck');
  tmapWpInfo.textContent = `${lbl} · ${dTxt} · BH ~${fmt(Math.round(d / 47.5))} · DRV ~${fmt(Math.round(d / 16.5))}${inAiVeh ? ' · AI READY' : ''}`;
}
function drawTacticalMap() {
  if (!tmapCanvas || !tmapCtx) return;
  const { W, H, half, scale, toMapX, toMapZ } = getMapTransform();
  tmapCtx.fillStyle = '#332c20'; tmapCtx.fillRect(0, 0, W, H);
  const step = half > 1600 ? 1000 : (half > 600 ? 500 : (half > 250 ? 100 : 50));
  tmapCtx.strokeStyle = 'rgba(220,206,174,0.14)'; tmapCtx.lineWidth = 1;
  for (let gx = Math.floor((mapState.cx - half) / step) * step; gx <= mapState.cx + half; gx += step) {
    const px = toMapX(gx); tmapCtx.beginPath(); tmapCtx.moveTo(px, 0); tmapCtx.lineTo(px, H); tmapCtx.stroke();
  }
  for (let gz = Math.floor((mapState.cz - half) / step) * step; gz <= mapState.cz + half; gz += step) {
    const pz = toMapZ(gz); tmapCtx.beginPath(); tmapCtx.moveTo(0, pz); tmapCtx.lineTo(W, pz); tmapCtx.stroke();
  }
  if (half > 400) {
    tmapCtx.fillStyle = 'rgba(138,118,86,0.38)';
    for (const s of SECTORS) { const r = s.isMajor ? 120 : 112; tmapCtx.fillRect(toMapX(s.x - r), toMapZ(s.z - r), r * 2 * scale, r * 2 * scale); }
  }
  tmapCtx.strokeStyle = '#3f6470'; tmapCtx.lineWidth = Math.max(3, 28 * scale); tmapCtx.beginPath();
  for (let wx = -WORLD_HALF; wx <= WORLD_HALF; wx += 50) {
    const mx = toMapX(wx), mz = toMapZ(world.riverCenterZ(wx));
    if (wx === -WORLD_HALF) tmapCtx.moveTo(mx, mz); else tmapCtx.lineTo(mx, mz);
  }
  tmapCtx.stroke();
  for (const r of world.roads) {
    if (Math.max(r[0], r[2]) < mapState.cx - half - 20 || Math.min(r[0], r[2]) > mapState.cx + half + 20 ||
        Math.max(r[1], r[3]) < mapState.cz - half - 20 || Math.min(r[1], r[3]) > mapState.cz + half + 20) continue;
    tmapCtx.strokeStyle = r[5] ? '#706c60' : '#9c8662';
    tmapCtx.lineWidth = Math.max(1.0, r[4] * 2 * scale);
    tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(r[0]), toMapZ(r[1])); tmapCtx.lineTo(toMapX(r[2]), toMapZ(r[3])); tmapCtx.stroke();
  }
  if (half <= 600 && world.mapBuildings) {
    for (let i = 0; i < world.mapBuildings.length; i++) {
      const b = world.mapBuildings[i];
      if (b.x + b.w < mapState.cx - half || b.x - b.w > mapState.cx + half || b.z + b.d < mapState.cz - half || b.z - b.d > mapState.cz + half) continue;
      tmapCtx.fillStyle = b.kind === 1 ? '#5b7a94' : (b.kind === 2 ? '#4b7772' : '#c0ab86');
      tmapCtx.fillRect(toMapX(b.x - b.w * 0.5), toMapZ(b.z - b.d * 0.5), Math.max(2, b.w * scale), Math.max(2, b.d * scale));
    }
  }
  const bx0 = toMapX(SUPERBASE.minX), bz0 = toMapZ(SUPERBASE.minZ);
  tmapCtx.fillStyle = 'rgba(75,124,161,0.3)'; tmapCtx.fillRect(bx0, bz0, (SUPERBASE.maxX - SUPERBASE.minX) * scale, (SUPERBASE.maxZ - SUPERBASE.minZ) * scale);
  tmapCtx.strokeStyle = '#7bb4e0'; tmapCtx.lineWidth = 1.4; tmapCtx.strokeRect(bx0, bz0, (SUPERBASE.maxX - SUPERBASE.minX) * scale, (SUPERBASE.maxZ - SUPERBASE.minZ) * scale);
  if (markedTarget) {
    const path = world.findRoadPath(player.x, player.z, markedTarget);
    if (path.length > 0 && vehicles.active && (vehicles.active.type === 'jeep' || vehicles.active.type === 'truck')) {
      tmapCtx.save(); tmapCtx.strokeStyle = '#6fe3ff'; tmapCtx.lineWidth = 2; tmapCtx.setLineDash([5, 4]);
      tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(player.x), toMapZ(player.z));
      for (const pt of path) tmapCtx.lineTo(toMapX(pt[0]), toMapZ(pt[1]));
      tmapCtx.stroke(); tmapCtx.restore();
    }
  }

  // Vehicles, Black Hawk & Fighter Jets on Tactical Map
  for (const j of jets.fleet) {
    if (j.crashed) continue;
    const jx = toMapX(j.x), jz = toMapZ(j.z);
    tmapCtx.fillStyle = j === jets.active ? '#f0dfb4' : '#82c8f0';
    tmapCtx.fillRect(jx - 4, jz - 4, 8, 8);
    tmapCtx.fillStyle = '#0a141c';
    tmapCtx.font = 'bold 8px monospace';
    tmapCtx.fillText(j.spec.short, jx, jz + 3);
  }

  const ms = squad.getMapState();
  for (const st of ms.sectors) {
    const mx = toMapX(st.x), mz = toMapZ(st.z);
    tmapCtx.fillStyle = st.contested ? '#c7a44a' : (st.owner === 1 ? '#4b7ca1' : '#964035');
    tmapCtx.beginPath(); tmapCtx.arc(mx, mz, half > 1500 ? 4.5 : 7, 0, Math.PI * 2); tmapCtx.fill();
    tmapCtx.strokeStyle = '#f2ebda'; tmapCtx.lineWidth = 1; tmapCtx.stroke();
    tmapCtx.fillStyle = '#f5efe0'; tmapCtx.font = 'bold 8px monospace'; tmapCtx.textAlign = 'center';
    tmapCtx.fillText(half > 1500 ? st.id : st.id + ' ' + st.name, mx, mz - (half > 1500 ? 7 : 10));
  }
  tmapCtx.fillStyle = '#d96b52'; for (const ct of ms.contacts) tmapCtx.fillRect(toMapX(ct.x) - 2, toMapZ(ct.z) - 2, 4, 4);
  tmapCtx.fillStyle = '#87c9f0'; for (const f of ms.friends) { if (!f.alive) continue; tmapCtx.beginPath(); tmapCtx.arc(toMapX(f.x), toMapZ(f.z), 3, 0, Math.PI * 2); tmapCtx.fill(); }
  tmapCtx.save(); tmapCtx.translate(toMapX(player.x), toMapZ(player.z)); tmapCtx.rotate(-player.yaw);
  tmapCtx.fillStyle = '#f8f4e8'; tmapCtx.beginPath(); tmapCtx.moveTo(0, -6); tmapCtx.lineTo(4, 5); tmapCtx.lineTo(-4, 5); tmapCtx.closePath(); tmapCtx.fill(); tmapCtx.restore();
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
  tmapCanvas.addEventListener('pointerup', endMapPtr);
  tmapCanvas.addEventListener('pointercancel', endMapPtr);
  tmapCanvas.addEventListener('wheel', e => { e.preventDefault(); mapState.half = Math.max(110, Math.min(WORLD_HALF, mapState.half * (e.deltaY > 0 ? 1.25 : 0.78))); drawTacticalMap(); }, { passive: false });
}
safeBind('tmap-zoom-in', 'click', () => { mapState.half = Math.max(110, mapState.half * 0.62); drawTacticalMap(); });
safeBind('tmap-zoom-out', 'click', () => { mapState.half = Math.min(WORLD_HALF, mapState.half * 1.6); drawTacticalMap(); });
safeBind('tmap-center', 'click', () => { mapState.cx = player.x; mapState.cz = player.z; drawTacticalMap(); });
safeBind('tmap-wp-mode', 'click', () => {
  mapState.wpMode = mapState.wpMode === 'city' ? 'drop' : 'city';
  if (tmapWpModeBtn) tmapWpModeBtn.textContent = mapState.wpMode === 'city' ? 'WP: CITY' : 'WP: DROP';
  updateMapWpInfo();
});
safeBind('tmap-clear', 'click', () => { markedTarget = null; vehicles.clearDestination(); showToast('WAYPOINT CLEARED'); drawTacticalMap(); });
function toggleNvg() {
  if (!inv.nvgEquipped) { showToast('EQUIP NVG HELMET IN INVENTORY'); return; }
  inv.nvgOn = !inv.nvgOn;
  if (nvgOverlay) nvgOverlay.style.display = inv.nvgOn ? 'block' : 'none';
  if (nvgBtn) nvgBtn.classList.toggle('toggled', inv.nvgOn);
  audio.playNvgClick(inv.nvgOn);
  showToast(inv.nvgOn ? 'NIGHT VISION: ON' : 'NIGHT VISION: OFF');
}
function toggleFlashlight() {
  inv.flashlightOn = !inv.flashlightOn;
  if (flBtn) flBtn.classList.toggle('toggled', inv.flashlightOn);
  showToast(inv.flashlightOn ? 'TACTICAL LIGHT: ON' : 'TACTICAL LIGHT: OFF');
}

function openInventory(trunkTarget = null) {
  activeTrunk = trunkTarget;
  invOpen = true; mapOpen = false; spawnOpen = false; commander.setOpen(false);
  if (tmapEl) tmapEl.style.display = 'none';
  if (spawnModal) spawnModal.style.display = 'none';
  if (invModal) invModal.style.display = 'flex';
  firing = false; vehFiring = false;
  refreshInvUI();
}
function closeInventory() {
  invOpen = false;
  if (invModal) invModal.style.display = 'none';
  activeTrunk = null;
}

safeBind('inv-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (invOpen) closeInventory(); else openInventory(null); });
safeBind('inv-close', 'click', closeInventory);
safeBind('inv-s0-use', 'click', () => equipSlot(0));
safeBind('inv-s1-use', 'click', () => equipSlot(1));
if (invArmory) {
  invArmory.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => assignWeaponToActiveSlot(btn.dataset.wpn)));
}
safeBind('inv-btn-nvg-eq', 'click', () => {
  inv.nvgEquipped = !inv.nvgEquipped;
  if (!inv.nvgEquipped) { inv.nvgOn = false; if (nvgOverlay) nvgOverlay.style.display = 'none'; }
  refreshInvUI();
});
safeBind('inv-use-med', 'click', () => {
  if (inv.medkits <= 0) { showToast('NO MEDKITS'); return; }
  if (player.hp >= 100) { showToast('FULL HEALTH'); return; }
  inv.medkits--; player.hp = Math.min(100, player.hp + 55);
  showToast('MEDKIT USED (+55 HP)'); refreshInvUI();
});
safeBind('inv-tr-take-ammo', 'click', () => {
  if (!activeTrunk || activeTrunk.trunk.ammoCrates <= 0) return;
  activeTrunk.trunk.ammoCrates--; inv.ammoPack += 60; syncWeaponHud(); refreshInvUI(); showToast('+60 AMMO FROM TRUNK');
});
safeBind('inv-tr-take-rkt', 'click', () => {
  if (!activeTrunk || activeTrunk.trunk.rockets <= 0) return;
  activeTrunk.trunk.rockets--; inv.rockets += 1; syncWeaponHud(); refreshInvUI(); showToast('+1 RPG ROCKET FROM TRUNK');
});
safeBind('inv-tr-take-med', 'click', () => {
  if (!activeTrunk || activeTrunk.trunk.medkits <= 0) return;
  activeTrunk.trunk.medkits--; inv.medkits += 1; refreshInvUI(); showToast('+1 MEDKIT FROM TRUNK');
});
safeBind('inv-tr-store', 'click', () => {
  if (!activeTrunk || inv.ammoPack < 30) { showToast('NEED 30 AMMO TO STORE'); return; }
  inv.ammoPack -= 30; activeTrunk.trunk.ammoCrates++; syncWeaponHud(); refreshInvUI(); showToast('STORED AMMO IN TRUNK');
});

safeBind('nvg-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleNvg(); });
safeBind('fl-btn', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleFlashlight(); });
safeBind('btn-wpn-swap', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); equipSlot(1 - inv.activeSlot); });
safeBind('trunk-prompt', 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (nearbyTrunk) openInventory(nearbyTrunk); });

safeBind('spawn-prompt', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (nearSpawnKind === 'heli') blackhawk.respawnAtHelipad();
  else if (nearSpawnKind === 'garage') { spawnOpen = true; if (spawnModal) spawnModal.style.display = 'flex'; }
});
if (spawnList) {
  spawnList.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => { vehicles.spawnInGarage(btn.dataset.sp); spawnOpen = false; if (spawnModal) spawnModal.style.display = 'none'; });
  });
}
safeBind('spawn-close', 'click', () => { spawnOpen = false; if (spawnModal) spawnModal.style.display = 'none'; });

function syncModeHud() {
  const inV = !!vehicles.active, inH = !!blackhawk.active, inJ = !!jets.active;
  if (infControls) infControls.style.display = (inV || inH || inJ) ? 'none' : 'block';
  if (vehHud) vehHud.style.display = inV ? 'block' : 'none';
  if (modeBtn) modeBtn.style.display = (inV || inH || inJ) ? 'none' : 'inline-block';
  if (flBtn) flBtn.style.display = (inV || inH || inJ) ? 'none' : 'inline-block';
  if (smokeBtn) smokeBtn.style.display = (inV || inH || inJ) ? 'none' : 'inline-block';
  if (inV || inH || inJ) {
    if (vehPrompt) vehPrompt.style.display = 'none';
    if (trunkPrompt) trunkPrompt.style.display = 'none';
    if (spawnPrompt) spawnPrompt.style.display = 'none';
    if (recruitPrompt) recruitPrompt.style.display = 'none';
    if (jetPrompt) jetPrompt.style.display = 'none';
    if (sniperScope) sniperScope.style.display = 'none';
  } else {
    if (vehScope) vehScope.style.display = 'none';
  }
  syncWeaponHud();
}

const GFX_ORDER = ['LOW', 'MED', 'HIGH'];
let gfxIdx = 1, renderWidth = 960, targetFps = 30, muted = false;
function applyResolution() {
  const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight), aspect = vw / vh;
  const w = Math.max(1, Math.min(vw * (window.devicePixelRatio || 1), renderWidth)), h = Math.max(1, Math.round(w / aspect));
  renderer.setPixelRatio(1); renderer.setSize(Math.round(w), h, false);
  camera.aspect = aspect; camera.updateProjectionMatrix();
  if (resEl) resEl.textContent = Math.round(w) + 'x' + h;
}
function applyGraphicsPreset(idx) {
  gfxIdx = idx; const mode = GFX_ORDER[gfxIdx];
  if (mode === 'LOW') { camera.far = 620; scene.fog.density = 0.0028; renderWidth = 800; renderer.shadowMap.enabled = false; sun.castShadow = false; }
  else if (mode === 'MED') { camera.far = 700; scene.fog.density = 0.0020; renderWidth = 960; renderer.shadowMap.enabled = false; sun.castShadow = false; }
  else { camera.far = 820; scene.fog.density = 0.0016; renderWidth = 1280; sun.castShadow = true; renderer.shadowMap.enabled = true; }
  cinematic.setEnabled(mode === 'HIGH');
  const bg = document.getElementById('btn-gfx'), br = document.getElementById('btn-res');
  if (bg) bg.textContent = 'GFX: ' + mode;
  if (br) br.textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : '450P'));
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

const bullets = [], bulletGeo = new THREE.BoxGeometry(0.042, 0.042, 1.45), bulletMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8 });
const rocketGeo = new THREE.ConeGeometry(0.09, 0.65, 8); rocketGeo.rotateX(Math.PI / 2);
const rocketMat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(bulletGeo, bulletMat); m.visible = false; scene.add(m);
  bullets.push({ active: false, isRocket: false, dmg: 100, splash: 0, mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, trailClock: 0 });
}
const _tmpLookVec = new THREE.Vector3();

const puffs = [], puffGeo = new THREE.DodecahedronGeometry(0.24, 0);
for (let i = 0; i < 28; i++) {
  const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xa69d85, transparent: true, opacity: 0.65 }));
  m.visible = false; scene.add(m); puffs.push({ active: false, mesh: m, life: 0, maxLife: 0.45, grow: 2.2 });
}
function spawnPuff(x, y, z, hard, hexOverride = 0, scale0 = 0.55, grow = 2.2, maxLife = 0.45) {
  const p = puffs.find(o => !o.active) || puffs[0];
  p.active = true; p.life = maxLife; p.maxLife = maxLife; p.grow = grow; p.mesh.visible = true;
  p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(scale0);
  p.mesh.material.color.setHex(hexOverride || (hard ? 0xd0cebe : 0x9c8864)); p.mesh.material.opacity = 0.78;
}

// --- QUICK TACTICAL MAP ---
const mapState = { cx: SUPERBASE.cx, cz: SUPERBASE.cz, half: 3000, wpMode: 'city' };
function getMapTransform() {
  const W = tmapCanvas ? tmapCanvas.width : 380, H = tmapCanvas ? tmapCanvas.height : 360;
  const half = Math.max(110, Math.min(WORLD_HALF, mapState.half));
  mapState.half = half;
  const maxPan = Math.max(0, WORLD_HALF - half * 0.5);
  mapState.cx = Math.max(-maxPan, Math.min(maxPan, mapState.cx));
  mapState.cz = Math.max(-maxPan, Math.min(maxPan, mapState.cz));
  const scale = W / (half * 2);
  return {
    W, H, half, scale,
    toMapX: wx => (wx - (mapState.cx - half)) * scale,
    toMapZ: wz => (wz - (mapState.cz - half)) * scale,
    toWorldX: mx => mx / scale + (mapState.cx - half),
    toWorldZ: my => my / scale + (mapState.cz - half)
  };
}
function updateMapWpInfo() {
  if (!tmapWpInfo) return;
  if (!markedTarget) {
    tmapWpInfo.textContent = mapState.wpMode === 'drop' ? 'TAP TO DROP WAYPOINT' : 'TAP CITY · DRAG · PINCH ZOOM';
    return;
  }
  const d = Math.round(Math.hypot(markedTarget.x - player.x, markedTarget.z - player.z));
  const dTxt = d >= 1000 ? (d / 1000).toFixed(1) + 'km' : d + 'm';
  const fmt = s => s >= 60 ? `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s` : `${s}s`;
  const lbl = markedTarget.id ? `SEC ${markedTarget.id} ${markedTarget.name}` : (markedTarget.name || 'CUSTOM WP');
  const inAiVeh = vehicles.active && (vehicles.active.type === 'jeep' || vehicles.active.type === 'truck');
  tmapWpInfo.textContent = `${lbl} · ${dTxt} · BH ~${fmt(Math.round(d / 47.5))} · DRV ~${fmt(Math.round(d / 16.5))}${inAiVeh ? ' · AI READY' : ''}`;
}
function drawTacticalMap() {
  if (!tmapCanvas || !tmapCtx) return;
  const { W, H, half, scale, toMapX, toMapZ } = getMapTransform();
  tmapCtx.fillStyle = '#332c20'; tmapCtx.fillRect(0, 0, W, H);
  const step = half > 1600 ? 1000 : (half > 600 ? 500 : (half > 250 ? 100 : 50));
  tmapCtx.strokeStyle = 'rgba(220,206,174,0.14)'; tmapCtx.lineWidth = 1;
  for (let gx = Math.floor((mapState.cx - half) / step) * step; gx <= mapState.cx + half; gx += step) {
    const px = toMapX(gx); tmapCtx.beginPath(); tmapCtx.moveTo(px, 0); tmapCtx.lineTo(px, H); tmapCtx.stroke();
  }
  for (let gz = Math.floor((mapState.cz - half) / step) * step; gz <= mapState.cz + half; gz += step) {
    const pz = toMapZ(gz); tmapCtx.beginPath(); tmapCtx.moveTo(0, pz); tmapCtx.lineTo(W, pz); tmapCtx.stroke();
  }
  if (half > 400) {
    tmapCtx.fillStyle = 'rgba(138,118,86,0.38)';
    for (const s of SECTORS) { const r = s.isMajor ? 120 : 112; tmapCtx.fillRect(toMapX(s.x - r), toMapZ(s.z - r), r * 2 * scale, r * 2 * scale); }
  }
  tmapCtx.strokeStyle = '#3f6470'; tmapCtx.lineWidth = Math.max(3, 28 * scale); tmapCtx.beginPath();
  for (let wx = -WORLD_HALF; wx <= WORLD_HALF; wx += 50) {
    const mx = toMapX(wx), mz = toMapZ(world.riverCenterZ(wx));
    if (wx === -WORLD_HALF) tmapCtx.moveTo(mx, mz); else tmapCtx.lineTo(mx, mz);
  }
  tmapCtx.stroke();
  for (const r of world.roads) {
    if (Math.max(r[0], r[2]) < mapState.cx - half - 20 || Math.min(r[0], r[2]) > mapState.cx + half + 20 ||
        Math.max(r[1], r[3]) < mapState.cz - half - 20 || Math.min(r[1], r[3]) > mapState.cz + half + 20) continue;
    tmapCtx.strokeStyle = r[5] ? '#706c60' : '#9c8662';
    tmapCtx.lineWidth = Math.max(1.0, r[4] * 2 * scale);
    tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(r[0]), toMapZ(r[1])); tmapCtx.lineTo(toMapX(r[2]), toMapZ(r[3])); tmapCtx.stroke();
  }
  if (half <= 600 && world.mapBuildings) {
    for (let i = 0; i < world.mapBuildings.length; i++) {
      const b = world.mapBuildings[i];
      if (b.x + b.w < mapState.cx - half || b.x - b.w > mapState.cx + half || b.z + b.d < mapState.cz - half || b.z - b.d > mapState.cz + half) continue;
      tmapCtx.fillStyle = b.kind === 1 ? '#5b7a94' : (b.kind === 2 ? '#4b7772' : '#c0ab86');
      tmapCtx.fillRect(toMapX(b.x - b.w * 0.5), toMapZ(b.z - b.d * 0.5), Math.max(2, b.w * scale), Math.max(2, b.d * scale));
    }
  }
  const bx0 = toMapX(SUPERBASE.minX), bz0 = toMapZ(SUPERBASE.minZ);
  tmapCtx.fillStyle = 'rgba(75,124,161,0.3)'; tmapCtx.fillRect(bx0, bz0, (SUPERBASE.maxX - SUPERBASE.minX) * scale, (SUPERBASE.maxZ - SUPERBASE.minZ) * scale);
  tmapCtx.strokeStyle = '#7bb4e0'; tmapCtx.lineWidth = 1.4; tmapCtx.strokeRect(bx0, bz0, (SUPERBASE.maxX - SUPERBASE.minX) * scale, (SUPERBASE.maxZ - SUPERBASE.minZ) * scale);
  if (markedTarget) {
    const path = world.findRoadPath(player.x, player.z, markedTarget);
    if (path.length > 0 && vehicles.active && (vehicles.active.type === 'jeep' || vehicles.active.type === 'truck')) {
      tmapCtx.save(); tmapCtx.strokeStyle = '#6fe3ff'; tmapCtx.lineWidth = 2; tmapCtx.setLineDash([5, 4]);
      tmapCtx.beginPath(); tmapCtx.moveTo(toMapX(player.x), toMapZ(player.z));
      for (const pt of path) tmapCtx.lineTo(toMapX(pt[0]), toMapZ(pt[1]));
      tmapCtx.stroke(); tmapCtx.restore();
    }
  }

  // Vehicles, Black Hawk & Fighter Jets on Tactical Map
  for (const j of jets.fleet) {
    if (j.crashed) continue;
    const jx = toMapX(j.x), jz = toMapZ(j.z);
    tmapCtx.fillStyle = j === jets.active ? '#f0dfb4' : '#82c8f0';
    tmapCtx.fillRect(jx - 4, jz - 4, 8, 8);
    tmapCtx.fillStyle = '#0a141c';
    tmapCtx.font = 'bold 8px monospace';
    tmapCtx.fillText(j.spec.short, jx, jz + 3);
  }

  const ms = squad.getMapState();
  for (const st of ms.sectors) {
    const mx = toMapX(st.x), mz = toMapZ(st.z);
    tmapCtx.fillStyle = st.contested ? '#c7a44a' : (st.owner === 1 ? '#4b7ca1' : '#964035');
    tmapCtx.beginPath(); tmapCtx.arc(mx, mz, half > 1500 ? 4.5 : 7, 0, Math.PI * 2); tmapCtx.fill();
    tmapCtx.strokeStyle = '#f2ebda'; tmapCtx.lineWidth = 1; tmapCtx.stroke();
    tmapCtx.fillStyle = '#f5efe0'; tmapCtx.font = 'bold 8px monospace'; tmapCtx.textAlign = 'center';
    tmapCtx.fillText(half > 1500 ? st.id : st.id + ' ' + st.name, mx, mz - (half > 1500 ? 7 : 10));
  }
  tmapCtx.fillStyle = '#d96b52'; for (const ct of ms.contacts) tmapCtx.fillRect(toMapX(ct.x) - 2, toMapZ(ct.z) - 2, 4, 4);
  tmapCtx.fillStyle = '#87c9f0'; for (const f of ms.friends) { if (!f.alive) continue; tmapCtx.beginPath(); tmapCtx.arc(toMapX(f.x), toMapZ(f.z), 3, 0, Math.PI * 2); tmapCtx.fill(); }
  tmapCtx.save(); tmapCtx.translate(toMapX(player.x), toMapZ(player.z)); tmapCtx.rotate(-player.yaw);
  tmapCtx.fillStyle = '#f8f4e8'; tmapCtx.beginPath(); tmapCtx.moveTo(0, -6); tmapCtx.lineTo(4, 5); tmapCtx.lineTo(-4, 5); tmapCtx.closePath(); tmapCtx.fill(); tmapCtx.restore();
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
  tmapCanvas.addEventListener('pointerup', endMapPtr);
  tmapCanvas.addEventListener('pointercancel', endMapPtr);
  tmapCanvas.addEventListener('wheel', e => { e.preventDefault(); mapState.half = Math.max(110, Math.min(WORLD_HALF, mapState.half * (e.deltaY > 0 ? 1.25 : 0.78))); drawTacticalMap(); }, { passive: false });
}
safeBind('tmap-zoom-in', 'click', () => { mapState.half = Math.max(110, mapState.half * 0.62); drawTacticalMap(); });
safeBind('tmap-zoom-out', 'click', () => { mapState.half = Math.min(WORLD_HALF, mapState.half * 1.6); drawTacticalMap(); });
safeBind('tmap-center', 'click', () => { mapState.cx = player.x; mapState.cz = player.z; drawTacticalMap(); });
safeBind('tmap-wp-mode', 'click', () => {
  mapState.wpMode = mapState.wpMode === 'city' ? 'drop' : 'city';
  if (tmapWpModeBtn) tmapWpModeBtn.textContent = mapState.wpMode === 'city' ? 'WP: CITY' : 'WP: DROP';
  updateMapWpInfo();
});
safeBind('tmap-clear', 'click', () => { markedTarget = null; vehicles.clearDestination(); showToast('WAYPOINT CLEARED'); drawTacticalMap(); });
```

---

#### Part 3 of 3: Paste directly below Part 2
```javascript
// --- INPUT & CONTROLS ---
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
    if (vehicles.active.turret && st.type === 'gun') vehicles.aimTurret(dx * sens, dy * sens);
    else if (st.type === 'pass') vehicles.aimPassenger(dx * sens, dy * sens, player);
    else if (vehicles.active.turret) vehicles.aimTurret(dx * sens, dy * sens);
    else player.pitch = Math.max(-0.5, Math.min(0.45, player.pitch - dy * sens));
  } else {
    const isScoped = curWeaponSpec().hasScope && player.ads;
    const sens = isScoped ? 0.0010 : (player.ads ? 0.0022 : 0.0042);
    player.yaw -= dx * sens;
    player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - dy * sens));
    if (dy > 0 && recoilRecoveryPitch > 0) recoilRecoveryPitch = Math.max(0, recoilRecoveryPitch - dy * sens * 1.5);
  }
}

const lookZone = document.getElementById('look-zone');
if (lookZone) {
  lookZone.addEventListener('pointerdown', e => {
    if (!deployed || !player.alive || mapOpen || invOpen || spawnOpen || commander.open || jets.active) return;
    e.preventDefault(); if (look.id !== null) return;
    look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; lookZone.setPointerCapture(e.pointerId);
  });
  lookZone.addEventListener('pointermove', e => {
    if (e.pointerId !== look.id) return;
    e.preventDefault(); applyAimDelta(e.clientX - look.lx, e.clientY - look.ly);
    look.lx = e.clientX; look.ly = e.clientY;
  });
  const endLook = e => { if (e.pointerId === look.id) look.id = null; };
  lookZone.addEventListener('pointerup', endLook); lookZone.addEventListener('pointercancel', endLook);
}

function bindBtn(id, onDown, onUp) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.classList.add('active'); onDown(el); });
  const rel = e => { e.stopPropagation(); el.classList.remove('active'); if (onUp) onUp(el); };
  el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel);
}

const fireBtn = document.getElementById('btn-fire'), firePtr = { id: null, lx: 0, ly: 0 };
if (fireBtn) {
  fireBtn.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (!player.alive || mapOpen || invOpen || spawnOpen || commander.open || vehicles.active || blackhawk.active || jets.active || firePtr.id !== null) return;
    firePtr.id = e.pointerId; firePtr.lx = e.clientX; firePtr.ly = e.clientY;
    fireBtn.setPointerCapture(e.pointerId); fireBtn.classList.add('active'); firing = true; if (!player.auto) tryFire();
  });
  fireBtn.addEventListener('pointermove', e => {
    if (e.pointerId !== firePtr.id || !deployed || !player.alive) return;
    e.preventDefault(); e.stopPropagation(); applyAimDelta(e.clientX - firePtr.lx, e.clientY - firePtr.ly);
    firePtr.lx = e.clientX; firePtr.ly = e.clientY;
  });
  const endFire = e => { if (e.pointerId !== firePtr.id) return; e.stopPropagation(); firePtr.id = null; firing = false; burstShots = 0; fireBtn.classList.remove('active'); };
  fireBtn.addEventListener('pointerup', endFire); fireBtn.addEventListener('pointercancel', endFire);
}

const vFirePtr = { id: null, lx: 0, ly: 0 };
if (vehFireBtn) {
  vehFireBtn.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (!vehicles.active || mapOpen || invOpen || commander.open || vFirePtr.id !== null) return;
    vFirePtr.id = e.pointerId; vFirePtr.lx = e.clientX; vFirePtr.ly = e.clientY;
    vehFireBtn.setPointerCapture(e.pointerId); vehFireBtn.classList.add('active'); vehFiring = true; vehicles.fireWeapon();
  });
  vehFireBtn.addEventListener('pointermove', e => {
    if (e.pointerId !== vFirePtr.id || !vehicles.active) return;
    e.preventDefault(); e.stopPropagation(); applyAimDelta(e.clientX - vFirePtr.lx, e.clientY - vFirePtr.ly);
    vFirePtr.lx = e.clientX; vFirePtr.ly = e.clientY;
  });
  const endVFire = e => { if (e.pointerId !== vFirePtr.id) return; e.stopPropagation(); vFirePtr.id = null; vehFiring = false; vehFireBtn.classList.remove('active'); };
  vehFireBtn.addEventListener('pointerup', endVFire); vehFireBtn.addEventListener('pointercancel', endVFire);
}

function activateDoor() {
  if (!nearbyDoor || !world.toggleDoor) return;
  const wasOpen = nearbyDoor.open; world.toggleDoor(nearbyDoor);
  playDoorSfx(nearbyDoor.kind, !wasOpen); showToast((!wasOpen ? 'OPENING ' : 'CLOSING ') + nearbyDoor.label);
}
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
bindBtn('btn-v-lights', () => vehicles.toggleLights());
bindBtn('btn-v-cam', () => vehicles.toggleCam());

const leanLBtn = document.getElementById('btn-lean-l'), leanRBtn = document.getElementById('btn-lean-r');
function setLean(dir) {
  player.leanTarget = (player.leanTarget === dir) ? 0 : dir;
  if (leanLBtn) leanLBtn.classList.toggle('toggled', player.leanTarget === -1);
  if (leanRBtn) leanRBtn.classList.toggle('toggled', player.leanTarget === 1);
}
bindBtn('btn-lean-l', () => setLean(-1));
bindBtn('btn-lean-r', () => setLean(1));
bindBtn('btn-ads', el => {
  player.ads = !player.ads; if (player.ads) player.sprint = false;
  el.classList.toggle('toggled', player.ads);
});
bindBtn('btn-reload', () => startReload());
bindBtn('btn-stance', () => {
  player.stance = (player.stance + 1) % 3; if (player.stance > 0) player.sprint = false;
  if (stanceEl) stanceEl.textContent = ['STAND', 'CROUCH', 'PRONE'][player.stance];
});
bindBtn('btn-jump', () => {
  if (activeLadder) { activeLadder = null; player.vy = 4.6; player.grounded = false; }
  else if (player.stance > 0) { player.stance = 0; if (stanceEl) stanceEl.textContent = 'STAND'; }
  else if (player.grounded) { player.vy = 5.4; player.grounded = false; }
});

const orderBtns = { FOLLOW: document.getElementById('btn-ord-follow'), HOLD: document.getElementById('btn-ord-hold'), MOVE: document.getElementById('btn-ord-move'), ATTACK: document.getElementById('btn-ord-attack') };
function highlightOrder(ord) { for (const k in orderBtns) if (orderBtns[k]) orderBtns[k].classList.toggle('toggled', k === ord); }
const _rayDir = new THREE.Vector3();
function raycastMovePoint() {
  camera.getWorldDirection(_rayDir); let px = camera.position.x, py = camera.position.y, pz = camera.position.z;
  for (let i = 0; i < 55; i++) { px += _rayDir.x * 2; py += _rayDir.y * 2; pz += _rayDir.z * 2; if (py <= getPlayerSurfaceY(px, pz, py) + 0.15) return [px, pz]; }
  return [px, pz];
}
for (const ord of ['FOLLOW', 'HOLD', 'MOVE', 'ATTACK']) {
  if (orderBtns[ord]) {
    orderBtns[ord].addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); highlightOrder(ord);
      if (ord === 'MOVE') { const [mx, mz] = raycastMovePoint(); squad.setOrder('MOVE', mx, mz, player.x, player.z); }
      else squad.setOrder(ord, undefined, undefined, player.x, player.z);
    });
  }
}

safeBind('map-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  mapOpen = !mapOpen; invOpen = false; spawnOpen = false; commander.setOpen(false);
  if (invModal) invModal.style.display = 'none';
  if (spawnModal) spawnModal.style.display = 'none';
  if (tmapEl) tmapEl.style.display = mapOpen ? 'flex' : 'none';
  if (mapOpen) drawTacticalMap();
});
safeBind('tmap-close', 'click', () => { mapOpen = false; if (tmapEl) tmapEl.style.display = 'none'; });
safeBind('mode-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); player.auto = !player.auto;
  if (modeBtn) modeBtn.textContent = player.auto ? 'AUTO' : 'SEMI';
  showToast(player.auto ? 'FIRE MODE: AUTO' : 'FIRE MODE: SEMI');
});
safeBind('menu-btn', 'pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  deployed = false; mapOpen = false; invOpen = false; spawnOpen = false; commander.setOpen(false);
  if (tmapEl) tmapEl.style.display = 'none';
  if (invModal) invModal.style.display = 'none';
  if (spawnModal) spawnModal.style.display = 'none';
  firing = false; vehFiring = false; burstShots = 0; firePtr.id = null; vFirePtr.id = null;
  if (fireBtn) fireBtn.classList.remove('active');
  if (hudEl) hudEl.style.display = 'none';
  if (blackhawk.hudEl) blackhawk.hudEl.style.display = 'none';
  if (jets.hudEl) jets.hudEl.style.display = 'none';
  if (deployEl) deployEl.style.display = 'flex';
  if (restartBaseBtn) restartBaseBtn.style.display = 'inline-block';
});
safeBind('btn-gfx', 'click', () => applyGraphicsPreset((gfxIdx + 1) % 3));
safeBind('btn-res', 'click', e => {
  renderWidth = renderWidth === 800 ? 960 : (renderWidth === 960 ? 1280 : 800);
  e.target.textContent = 'RES: ' + (renderWidth >= 1200 ? '720P' : (renderWidth >= 900 ? '540P' : '450P'));
  applyResolution();
});
safeBind('btn-fps', 'click', e => { targetFps = targetFps === 30 ? 60 : 30; e.target.textContent = 'FPS: ' + targetFps; });
safeBind('btn-sfx', 'click', e => { muted = !muted; audio.setMuted(muted); e.target.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON'; });

function resetToBase() {
  if (jets.active) jets.exitPilot();
  if (vehicles.active) vehicles.exit(player);
  if (blackhawk.active) { blackhawk.active = false; if (blackhawk.hudEl) blackhawk.hudEl.style.display = 'none'; blackhawk._stopAudio(); }
  player.x = SUPERBASE.spawnX; player.z = SUPERBASE.spawnZ;
  player.y = getWalkHeight(player.x, player.z);
  player.yaw = -Math.PI / 2; player.pitch = 0;
  player.hp = 100; player.alive = true; player.suppression = 0; supHoldTimer = 0; supVisual = 0; lastSupQ = -1; activeLadder = null;
  burstShots = 0; recoilRecoveryPitch = 0; player.recoilPitch = 0;
  player.stance = 0; if (stanceEl) stanceEl.textContent = 'STAND'; player.stamina = 100;
  inv.ammoPack = 180; inv.rockets = 3; inv.medkits = 2; inv.smoke = 2;
  inv.mags = { m4: 30, lmg: 100, sniper: 10, rpg: 1, fastar: 30 };
  player.ammo = curWeaponSpec().magSize;
  vehicles.resetAllToBase();
  blackhawk.respawnAtHelipad();
  squad.respawnPlayerSupport(player.x, player.z);
  markedTarget = null; vehicles.clearDestination();
  smokeMarker.active = false; smokeCan.visible = false;
  for (const p of redPuffs) p.mesh.visible = false;
  highlightOrder('FOLLOW'); setLean(0); syncWeaponHud();
}

safeBind('btn-deploy', 'click', () => {
  audio.init(); audio.setMuted(muted); deployed = true;
  lastTime = performance.now(); lastFrame = lastTime;
  if (deployEl) deployEl.style.display = 'none';
  if (hudEl) hudEl.style.display = 'block';
  if (restartBaseBtn) restartBaseBtn.style.display = 'inline-block';
  if (blackhawk.active && blackhawk.hudEl) blackhawk.hudEl.style.display = 'block';
  if (jets.active && jets.hudEl) jets.hudEl.style.display = 'block';
  syncModeHud(); refreshInvUI(); showToast('SW SUPERBASE // DEPLOYED');
});
safeBind('btn-restart-base', 'click', () => {
  resetToBase();
  deployed = true; if (deployEl) deployEl.style.display = 'none'; if (hudEl) hudEl.style.display = 'block';
  syncModeHud(); refreshInvUI(); showToast('RESTARTED AT SW SUPERBASE');
});
safeBind('btn-redeploy', 'click', () => {
  resetToBase();
  if (kiaEl) kiaEl.style.display = 'none';
  syncModeHud(); refreshInvUI(); showToast('REDEPLOYED AT SUPERBASE HQ');
});

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyR') startReload();
  if (e.code === 'Digit1') equipSlot(0);
  if (e.code === 'Digit2') equipSlot(1);
  if (e.code === 'KeyN' && deployed) toggleNvg();
  if (e.code === 'KeyT' && deployed) toggleFlashlight();
  if (e.code === 'KeyQ' && deployed && !vehicles.active && !blackhawk.active && !jets.active) setLean(-1);
  if (e.code === 'KeyE' && deployed && !vehicles.active && !blackhawk.active && !jets.active) setLean(1);
  if (e.code === 'KeyB' && deployed && !vehicles.active && !blackhawk.active && !jets.active) throwRedSmoke();
  if (e.code === 'KeyC' && deployed && !blackhawk.active && !jets.active) commander.setOpen(!commander.open);
  if (e.code === 'KeyI' && deployed) { if (invOpen) closeInventory(); else openInventory(null); }
  if (e.code === 'KeyM' && deployed && player.alive) {
    mapOpen = !mapOpen; commander.setOpen(false);
    if (tmapEl) tmapEl.style.display = mapOpen ? 'flex' : 'none';
    if (mapOpen) drawTacticalMap();
  }
  if (e.code === 'KeyG' && deployed && player.alive && !mapOpen && !blackhawk.active && !jets.active) activateDoor();
  if (e.code === 'KeyF' && deployed && player.alive) {
    if (jets.active) { jets.exitPilot(); syncModeHud(); }
    else if (blackhawk.active) { if (blackhawk.exit(player)) syncModeHud(); }
    else if (vehicles.active) { vehicles.exit(player); syncModeHud(); }
    else if (nearbyJet) { if (jets.enterPilot(nearbyJet)) syncModeHud(); }
    else if (nearbyVeh === blackhawk) { if (blackhawk.enter(player, () => { if (blackhawk.exit(player)) syncModeHud(); })) syncModeHud(); }
    else if (nearbyVeh && vehicles.enter(nearbyVeh, player)) syncModeHud();
  }
  if (blackhawk.active) {
    if (e.code === 'KeyX') blackhawk.toggleEngines();
    if (e.code === 'KeyG') blackhawk.toggleDoors();
    if (e.code === 'KeyH') blackhawk.toggleSling();
    if (e.code === 'KeyJ') blackhawk.toggleHoist();
    if (e.code === 'KeyL') blackhawk.toggleLights();
    if (e.code === 'KeyV') blackhawk.thirdPerson = !blackhawk.thirdPerson;
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function startReload() {
  const spec = curWeaponSpec();
  const avail = spec.kind === 'rocket' ? inv.rockets : inv.ammoPack;
  if (!player.alive || vehicles.active || blackhawk.active || jets.active || player.reloadTimer > 0 || player.ammo >= spec.magSize || avail <= 0) return;
  player.reloadTimer = spec.reloadTime; player.reloadStage = 0; player.ads = false;
  const adsBtn = document.getElementById('btn-ads');
  if (adsBtn) adsBtn.classList.remove('toggled');
  if (sniperScope) sniperScope.style.display = 'none';
  audio.playReload(0); showToast('RELOADING ' + spec.short + '...');
}

const _fwd = new THREE.Vector3();
function tryFire() {
  const spec = curWeaponSpec();
  if (!deployed || !player.alive || vehicles.active || blackhawk.active || jets.active || mapOpen || invOpen || spawnOpen || commander.open || player.reloadTimer > 0 || player.fireCd > 0) return;
  if (player.ammo <= 0) { startReload(); return; }
  player.ammo--; inv.mags[spec.id] = player.ammo;
  player.fireCd = spec.fireCd; player.sprint = false; burstShots++;
  const bloomBase = player.ads ? spec.adsBloom : (player.stance === 2 ? spec.bloom * 0.45 : (player.stance === 1 ? spec.bloom * 0.7 : spec.bloom));
  const spread = bloomBase + Math.min(0.025, (burstShots - 1) * (player.ads ? 0.0018 : 0.004));
  camera.getWorldDirection(_fwd);
  _fwd.x += (Math.random() - 0.5) * spread; _fwd.y += (Math.random() - 0.5) * spread; _fwd.z += (Math.random() - 0.5) * spread; _fwd.normalize();
  const b = bullets.find(o => !o.active);
  if (b) {
    b.active = true; b.life = spec.kind === 'rocket' ? 4.0 : 2.4;
    b.isRocket = (spec.kind === 'rocket'); b.dmg = spec.dmg; b.splash = spec.splash; b.trailClock = 0;
    b.mesh.geometry = b.isRocket ? rocketGeo : bulletGeo;
    b.mesh.material = b.isRocket ? rocketMat : bulletMat;
    b.pos.copy(camera.position).addScaledVector(_fwd, b.isRocket ? 0.65 : 0.08);
    b.vel.copy(_fwd).multiplyScalar(spec.speed);
    b.mesh.position.copy(b.pos); _tmpLookVec.copy(b.pos).add(b.vel); b.mesh.lookAt(_tmpLookVec); b.mesh.visible = true;
  }
  const stanceStab = player.stance === 2 ? 0.40 : (player.stance === 1 ? 0.68 : 1.0), adsStab = player.ads ? 0.62 : 1.0;
  const kickPitch = (0.022 + Math.random() * 0.012) * spec.recoil * stanceStab * adsStab;
  player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch + kickPitch * 0.6)); recoilRecoveryPitch += kickPitch * 0.4;
  player.yaw += (Math.random() - 0.5) * 0.014 * spec.recoil * stanceStab * adsStab;
  player.recoilKick = Math.min(1.4, spec.recoil);
  player.flashTimer = 0.048; flashMesh.visible = true; flashMesh.rotation.z = Math.random() * Math.PI;
  audio.playShot(spec.id);
  syncWeaponHud();
}

function detonateRocket(x, y, z) {
  audio.playExplosion();
  spawnPuff(x, y + 0.4, z, false, 0xffaa44, 1.4, 9.5, 0.55);
  spawnPuff(x, y + 0.8, z, false, 0x3b3833, 1.6, 8.0, 1.35);
  if (world.damageStructure) world.damageStructure(x, y, z, 7.6, 280);
  if (squad.applyAreaDamage) squad.applyAreaDamage(x, y, z, 9.8, 280, player.x, player.z);
  vehicles.checkBulletHit(x, y, z, 280, false);
}

function resolveCollisions(x, z, footY, rad) {
  let nx = Math.max(-2920, Math.min(2920, x)), nz = Math.max(-2920, Math.min(2920, z));
  if (!vehicles.active && vehicles.checkPlayerCollision) [nx, nz] = vehicles.checkPlayerCollision(nx, nz, footY, rad);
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

let lastTime = 0, lastFrame = 0, menuSettled = false;
let fpsFrames = 0, fpsClock = 0, resupplyTick = 0, mapTick = 0, hudTick = 0;

function animate(now) {
  requestAnimationFrame(animate);
  if (!lastTime) { lastTime = now; lastFrame = now; }
  const activeFps = deployed ? targetFps : 20;
  const minMs = (1000 / activeFps) - 4.0;
  if (now - lastFrame < minMs) return;
  lastFrame = now;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now; simTime += dt;

  fpsFrames++; fpsClock += dt;
  if (fpsClock >= 0.5) {
    if (fpsEl) fpsEl.textContent = Math.round(fpsFrames / fpsClock) + ' FPS';
    fpsFrames = 0; fpsClock = 0;
  }

  dayNight.update(dt, player.x, player.z, vehicles.active, blackhawk.active, camera, inv.nvgEquipped && inv.nvgOn, inv.flashlightOn, getTerrainHeight);

  if (!deployed) {
    world.updateChunks(SUPERBASE.cx, SUPERBASE.cz);
    world.updateWorld(simTime, dt, SUPERBASE.cx, SUPERBASE.cz, false);
    if (!menuSettled) {
      menuSettled = true;
      squad.update(0.016, simTime, player, false, false);
      vehicles.update(0.016, 0, 0, camera, player, dayNight.isNight);
      blackhawk.update(0.016, 0, 0, keys, camera, player);
      jets.update(0.016, camera, player, keys);
    }
    const a = simTime * 0.12;
    const cx = SUPERBASE.cx + Math.sin(a) * 115, cz = SUPERBASE.cz + Math.cos(a) * 95;
    camera.position.set(cx, getTerrainHeight(cx, cz) + 28, cz);
    camera.lookAt(SUPERBASE.cx, getTerrainHeight(SUPERBASE.cx, SUPERBASE.cz) + 3, SUPERBASE.cx);
    rifle.visible = false; renderer.render(scene, camera); return;
  }

  if (sun.castShadow) { sun.target.position.set(player.x, player.y, player.z); sun.position.set(player.x - 85, player.y + 46, player.z + 44); }
  world.updateChunks(player.x, player.z);
  world.updateWorld(simTime, dt, player.x, player.z, !!(vehicles.active || blackhawk.active || jets.active));
  cinematic.update(dt);
  squad.update(dt, simTime, player, player.alive, !!(vehicles.active || blackhawk.active || jets.active));
  updateRedSmoke(dt);

  if (mapOpen) { mapTick += dt; if (mapTick >= 0.35) { mapTick = 0; drawTacticalMap(); } }
  if (commander.open) { commander.draw(false); }

  if (invOpen && invCharCtx) {
    if (!invDrag) invRotY += dt * 0.4;
    invSoldier.root.rotation.y = invRotY;
    const cw = renderer.domElement.width, ch = renderer.domElement.height;
    const pw = Math.min(cw, 190), ph = Math.min(ch, 220);
    renderer.setScissor(0, ch - ph, pw, ph); renderer.setViewport(0, ch - ph, pw, ph); renderer.setScissorTest(true);
    renderer.render(invScene, invCam);
    invCharCtx.clearRect(0, 0, 190, 220); invCharCtx.drawImage(renderer.domElement, 0, 0, pw, ph, 0, 0, 190, 220);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, cw, ch);
  }

  let mx = joy.x, my = joy.y;
  if (keys['KeyW']) my -= 1; if (keys['KeyS']) my += 1; if (keys['KeyA']) mx -= 1; if (keys['KeyD']) mx += 1;
  const mLen = Math.hypot(mx, my); if (mLen > 1) { mx /= mLen; my /= mLen; }

  if (player.alive && simTime - lastHitTime > 6.5 && player.hp < 100) player.hp = Math.min(100, player.hp + 4.5 * dt);
  if (supHoldTimer > 0) supHoldTimer -= dt;
  else { const rec = player.stance === 2 ? 0.28 : (player.stance === 1 ? 0.21 : 0.14); player.suppression = Math.max(0, player.suppression - rec * dt); }
  supVisual += (player.suppression - supVisual) * Math.min(1, dt * (player.suppression > supVisual ? 5.5 : 3.2));
  const supQ = Math.round(supVisual * 50) + (supVisual > 0.65 ? Math.round(Math.sin(simTime * 5.2) * 2) : 0);
  if (supQ !== lastSupQ && supEl) {
    lastSupQ = supQ; const v = supVisual;
    if (v <= 0.02) supEl.style.opacity = '0';
    else {
      const pulse = v > 0.65 ? Math.sin(simTime * 5.2) * 0.06 * (v - 0.65) : 0, pv = Math.min(1, v + pulse);
      const inner = Math.max(4, Math.round(52 - pv * 46)), outer = Math.max(inner + 18, Math.round(92 - pv * 54));
      supEl.style.opacity = '1';
      supEl.style.background = `radial-gradient(ellipse at center, rgba(0,0,0,${(pv * 0.48).toFixed(2)}) 0%, rgba(0,0,0,${(pv * 0.72).toFixed(2)}) ${inner}%, rgba(0,0,0,${Math.min(1, pv * 1.35).toFixed(2)}) ${outer}%, rgba(0,0,0,${Math.min(1, pv * 1.35).toFixed(2)}) 100%)`;
    }
  }
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 1.6);
  if (hurtEl) hurtEl.style.opacity = player.hurtFlash.toFixed(2);

  const blockedUi = mapOpen || invOpen || spawnOpen || commander.open;
  nearbyDoor = player.alive && !blockedUi && !blackhawk.active && !jets.active && world.findNearestDoor ? world.findNearestDoor(player.x, player.y, player.z) : null;
  if (doorPrompt) {
    if (nearbyDoor) { doorPrompt.style.display = 'block'; doorPrompt.textContent = (nearbyDoor.open ? 'CLOSE ' : 'OPEN ') + nearbyDoor.label; }
    else doorPrompt.style.display = 'none';
  }

  nearbyRecruit = player.alive && !blockedUi && !vehicles.active && !blackhawk.active && !jets.active ? squad.findNearestRecruit(player.x, player.z) : null;
  if (recruitPrompt) {
    if (nearbyRecruit) { recruitPrompt.style.display = 'block'; recruitPrompt.textContent = 'RECRUIT ' + nearbyRecruit.name; }
    else recruitPrompt.style.display = 'none';
  }

  nearSpawnKind = null;
  if (player.alive && !blockedUi && !vehicles.active && !blackhawk.active && !jets.active) {
    if (Math.hypot(player.x - SUPERBASE.garageTermX, player.z - SUPERBASE.garageTermZ) < 6.5) {
      nearSpawnKind = 'garage'; if (spawnPrompt) { spawnPrompt.style.display = 'block'; spawnPrompt.textContent = 'SPAWN VEHICLE IN GARAGE'; }
    } else if (Math.hypot(player.x - SUPERBASE.heliTermX, player.z - SUPERBASE.heliTermZ) < 6.5) {
      nearSpawnKind = 'heli'; if (spawnPrompt) { spawnPrompt.style.display = 'block'; spawnPrompt.textContent = 'SPAWN UH-60 ON HELIPAD'; }
    } else if (spawnPrompt) spawnPrompt.style.display = 'none';
  } else if (spawnPrompt) spawnPrompt.style.display = 'none';

  if (jets.active) {
    rifle.visible = false; crosshair.style.opacity = '0'; if (sniperScope) sniperScope.style.display = 'none'; activeLadder = null;
    vehicles.update(dt, 0, 0, camera, player, dayNight.isNight);
    blackhawk.update(dt, 0, 0, keys, camera, player);
    jets.update(dt, camera, player, keys);
  } else if (blackhawk.active) {
    rifle.visible = false; crosshair.style.opacity = '0'; if (sniperScope) sniperScope.style.display = 'none'; activeLadder = null;
    vehicles.update(dt, 0, 0, camera, player, dayNight.isNight);
    jets.update(dt, camera, player, keys);
    blackhawk.update(dt, blockedUi ? 0 : -my, blockedUi ? 0 : mx, keys, camera, player);
  } else if (vehicles.active) {
    rifle.visible = false; crosshair.style.opacity = '0'; if (sniperScope) sniperScope.style.display = 'none'; activeLadder = null;
    blackhawk.update(dt, 0, 0, keys, camera, player);
    jets.update(dt, camera, player, keys);
    vehicles.update(dt, blockedUi ? 0 : -my, blockedUi ? 0 : mx, camera, player, dayNight.isNight);
    if (vehFiring && !blockedUi) { const vi = vehicles.active.spec.wpn; if (vi && vi.auto) vehicles.fireWeapon(); }
    const vh = vehicles.getHudInfo();
    if (vh) {
      if (vehNameEl) vehNameEl.textContent = vh.name;
      if (vehSpeedEl) vehSpeedEl.textContent = vh.kmh + ' KM/H';
      if (vehSubEl) vehSubEl.textContent = vh.seatLbl + ' · H' + vh.hullPct + ' E' + vh.engPct + ' W' + vh.mobPct;
      if (vehFuelEl) vehFuelEl.style.width = vh.fuelPct + '%';
      if (vehWpnEl) vehWpnEl.textContent = vh.wpnText;
      if (vehReloadEl) vehReloadEl.style.width = Math.round(vh.reloadPct * 100) + '%';
      if (vehFireBtn) vehFireBtn.style.display = vh.canFire ? 'flex' : 'none';
      if (vehRepairBtn) vehRepairBtn.classList.toggle('ready', vh.canRepair);
      if (vehLightsBtn) vehLightsBtn.classList.toggle('toggled', vh.lights);
      if (vehAiBtn) {
        vehAiBtn.style.display = vh.showAiBtn ? 'inline-block' : 'none';
        vehAiBtn.classList.toggle('toggled', vh.aiOn);
        vehAiBtn.textContent = vh.aiOn ? 'AI:ON' : 'AI:OFF';
      }
      const isOptic = !vehicles.thirdPerson && vehicles.active.spec.seats[vehicles.seatIdx].type === 'gun' && (vehicles.active.type === 'tank' || vehicles.active.type === 'apc');
      if (vehScope) vehScope.style.display = isOptic ? 'block' : 'none';
    }
  } else {
    vehicles.update(dt, 0, 0, camera, player, dayNight.isNight);
    blackhawk.update(dt, 0, 0, keys, camera, player);
    jets.update(dt, camera, player, keys);

    const nearJet = player.alive && !blockedUi ? jets.findNearestEnterable(player.x, player.z) : null;
    nearbyJet = nearJet;
    if (jetPrompt) {
      if (nearbyJet) { jetPrompt.style.display = 'block'; jetPrompt.textContent = 'BOARD ' + nearbyJet.spec.name; }
      else jetPrompt.style.display = 'none';
    }

    const nearBh = player.alive && !blockedUi ? blackhawk.findNearestEnterable(player.x, player.z) : null;
    nearbyVeh = nearBh || (player.alive && !blockedUi ? vehicles.findNearestEnterable(player.x, player.z) : null);
    if (vehPrompt) {
      if (nearbyVeh === blackhawk) { vehPrompt.style.display = 'block'; vehPrompt.textContent = 'BOARD UH-60 BLACK HAWK'; }
      else if (nearbyVeh) { vehPrompt.style.display = 'block'; vehPrompt.textContent = 'ENTER ' + nearbyVeh.spec.name; }
      else vehPrompt.style.display = 'none';
    }

    const trBh = player.alive && !blockedUi && Math.hypot(player.x - blackhawk.x, player.z - blackhawk.z) < 7.2 ? blackhawk : null;
    nearbyTrunk = trBh || (player.alive && !blockedUi && vehicles.findNearestTrunk ? vehicles.findNearestTrunk(player.x, player.z) : null);
    if (trunkPrompt) {
      if (nearbyTrunk) { trunkPrompt.style.display = 'block'; trunkPrompt.textContent = 'TRUNK: ' + nearbyTrunk.spec.name; }
      else trunkPrompt.style.display = 'none';
    }

    const moving = player.alive && !blockedUi && mLen > 0.12;
    const pushFar = joy.id !== null && my < -0.80 && mLen > 0.85;
    const canAutoSprint = player.alive && !blockedUi && !activeLadder && pushFar && player.stance === 0 && !player.ads && !firing && player.fireCd <= 0 && player.reloadTimer <= 0 && player.stamina >= 12;
    if (!player.sprint && canAutoSprint) { player.sprint = true; setLean(0); }
    else if (player.sprint && (!moving || activeLadder || my > -0.55 || player.stance > 0 || player.ads || firing || player.reloadTimer > 0 || player.stamina < 4)) player.sprint = false;
    if (joyKnob) joyKnob.style.background = player.sprint ? 'rgba(130, 162, 102, 0.72)' : 'rgba(204, 190, 158, 0.44)';

    if (player.sprint) player.stamina = Math.max(0, player.stamina - 1.65 * dt);
    else player.stamina = Math.min(100, player.stamina + (moving ? 14 : 25) * dt);
    if (staminaWrap) staminaWrap.style.opacity = player.stamina < 99 ? '1' : '0';
    if (staminaFill) staminaFill.style.width = player.stamina + '%';

    if (player.alive) {
      let nearCrate = squad.isCapturedFobNear(player.x, player.z, 18);
      if (!nearCrate) for (const [sx, sz] of world.supplySpots) if (Math.hypot(player.x - sx, player.z - sz) < 4.5) { nearCrate = true; break; }
      if (nearCrate) {
        resupplyTick += dt;
        if (resupplyTick > 1.2 && (inv.ammoPack < 240 || inv.rockets < 4 || inv.medkits < 3 || inv.smoke < 3 || player.hp < 100)) {
          resupplyTick = 0;
          inv.ammoPack = Math.min(240, inv.ammoPack + 30);
          inv.rockets = Math.min(4, inv.rockets + 1);
          inv.medkits = Math.min(3, inv.medkits + 1);
          inv.smoke = Math.min(3, inv.smoke + 1);
          player.hp = Math.min(100, player.hp + 18);
          syncWeaponHud(); showToast('RESUPPLYING AMMO, SMOKE, ROCKETS & MEDS');
        }
      }
    }
    if (hpFill) {
      hpFill.style.width = Math.round(player.hp) + '%';
      hpFill.style.background = player.hp > 55 ? '#85a66c' : (player.hp > 28 ? '#c7a44a' : '#b84a3c');
    }

    if (player.alive && !blockedUi) {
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
        if (player.sprint) spd = 6.2; else if (player.ads) spd *= 0.56;
        if (player.y < -0.3) spd *= 0.58;
        const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
        const dx = (-sinY * (-my) + cosY * mx) * spd * dt, dz = (-cosY * (-my) - sinY * mx) * spd * dt;
        const [tx, tz] = resolveCollisions(player.x + dx, player.z + dz, player.y, 0.42);
        if (getPlayerSurfaceY(tx, tz, player.y) - player.y <= 1.25) { player.x = tx; player.z = tz; }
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

    if (recoilRecoveryPitch > 0 && !firing) { const recAmt = Math.min(recoilRecoveryPitch, dt * 0.12); player.pitch = Math.max(-1.35, player.pitch - recAmt); recoilRecoveryPitch -= recAmt; }
    player.recoilKick = Math.max(0, player.recoilKick - dt * 8.5);
    const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
    player.curEye += ((player.alive ? [1.65, 1.05, 0.42][player.stance] : 0.35) - player.curEye) * Math.min(1, dt * 10);
    player.lean += (player.leanTarget - player.lean) * Math.min(1, dt * 10);
    const bobAmt = moving && player.grounded && !player.ads ? (player.sprint ? 0.055 : 0.028) : 0;
    const [camX, camZ] = resolveCollisions(player.x + cosY * player.lean * 0.42, player.z - sinY * player.lean * 0.42, player.y, 0.16);
    camera.position.set(camX, player.y + player.curEye + Math.sin(player.bobPhase) * bobAmt, camZ);
    camera.rotation.order = 'YXZ'; camera.rotation.y = player.yaw; camera.rotation.x = player.pitch; camera.rotation.z = -player.lean * 0.11 + (player.alive ? 0 : 0.35);

    const spec = curWeaponSpec();
    const targetAds = player.alive && player.ads && player.reloadTimer <= 0 ? 1 : 0;
    player.adsAmt += (targetAds - player.adsAmt) * Math.min(1, dt * 13);
    const tgtFov = 68 - player.adsAmt * (68 - spec.adsFov);
    if (Math.abs(camera.fov - tgtFov) > 0.05) { camera.fov = tgtFov; camera.updateProjectionMatrix(); }
    const showScope = spec.hasScope && player.adsAmt > 0.65 && player.alive;
    if (sniperScope) sniperScope.style.display = showScope ? 'block' : 'none';
    rifle.visible = player.alive && !showScope;
    if (crosshair) {
      crosshair.style.opacity = player.adsAmt > 0.55 || !player.alive ? '0' : '0.85';
      crosshair.style.transform = `translate(-50%, -50%) scale(${1 + (moving ? 0.25 : 0) + player.recoilKick * 0.45})`;
    }

    weaponView.update(dt, simTime, player, moving, player.recoilKick);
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

  for (let bi = 0; bi < bullets.length; bi++) {
    const b = bullets[bi];
    if (!b.active) continue; b.life -= dt; if (b.life <= 0) { b.active = false; b.mesh.visible = false; continue; }
    const p0x = b.pos.x, p0y = b.pos.y, p0z = b.pos.z;
    b.vel.y -= (b.isRocket ? 3.2 : 9.81) * dt;
    b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
    _tmpLookVec.copy(b.pos).add(b.vel); b.mesh.lookAt(_tmpLookVec);
    if (b.isRocket) {
      b.trailClock += dt;
      if (b.trailClock > 0.04) { b.trailClock = 0; spawnPuff(b.pos.x, b.pos.y, b.pos.z, false, 0xd8d0c0, 0.35, 1.8, 0.55); }
    }
    if (world.hitWindow) { const wHit = world.hitWindow(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z); if (wHit) { spawnPuff(wHit.x, wHit.y, wHit.z, true, 0xcbe2eb); playGlassShatter(); } }

    let hit = false, hitT = 1.0, hitX = b.pos.x, hitY = b.pos.y, hitZ = b.pos.z, hitNorm = null, hitType = 'none';
    if (!b.isRocket && dayNight && dayNight.hitLight) {
      const lHit = dayNight.hitLight(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z);
      if (lHit) { spawnPuff(lHit.x, lHit.y, lHit.z, true, 0xffd080); hit = true; }
    }
    if (!hit && vehicles.checkBulletHit(b.pos.x, b.pos.y, b.pos.z, b.isRocket ? 280 : 14, false)) hit = true;
    if (!hit && !b.isRocket) {
      const eHit = squad.checkPlayerBulletHit(p0x, p0y, p0z, b.pos.x, b.pos.y, b.pos.z, player.x, player.z, b.dmg);
      if (eHit) {
        spawnPuff(eHit.x, eHit.y, eHit.z, false); audio.playImpact(false, eHit.dist);
        player.hitTimer = 0.16;
        if (hitmark) hitmark.style.opacity = '0.95';
        if (eHit.kill) showToast((eHit.head ? 'HEADSHOT — ' : 'HOSTILE DOWN — ') + eHit.dist + 'm');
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
            if (hitmark) hitmark.style.opacity = '0.9';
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
      if (hit && !b.isRocket) {
        spawnPuff(hitX, hitY, hitZ, hitType === 'hard'); audio.playImpact(hitType === 'hard', Math.hypot(hitX - player.x, hitZ - player.z));
        if (hitNorm) spawnBulletHole(hitX, hitY, hitZ, hitNorm.nx, hitNorm.ny, hitNorm.nz);
      }
    }
    if (!hit && b.pos.y <= getTerrainHeight(b.pos.x, b.pos.z)) {
      const gy = getTerrainHeight(b.pos.x, b.pos.z), frac = Math.max(0, Math.min(1, (p0y - gy) / Math.max(0.001, p0y - b.pos.y)));
      hitX = p0x + (b.pos.x - p0x) * frac; hitZ = p0z + (b.pos.z - p0z) * frac; hitY = gy + 0.08;
      if (!b.isRocket) {
        spawnPuff(hitX, hitY, hitZ, false); audio.playImpact(false, Math.hypot(hitX - player.x, hitZ - player.z));
        spawnBulletHole(hitX, gy + 0.02, hitZ, 0, 1, 0);
      }
      hit = true;
    }
    if (hit) {
      if (b.isRocket) detonateRocket(hitX, hitY, hitZ);
      b.active = false; b.mesh.visible = false;
    }
  }

  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i]; if (!p.active) continue; p.life -= dt;
    if (p.life <= 0) { p.active = false; p.mesh.visible = false; continue; }
    const t = 1 - p.life / p.maxLife; p.mesh.scale.setScalar(0.55 + t * p.grow); p.mesh.material.opacity = (1 - t) * 0.72;
  }
  for (let i = 0; i < bulletHoles.length; i++) {
    const h = bulletHoles[i]; if (h.mesh.visible && h.life > 0) { h.life -= dt; if (h.life <= 0) h.mesh.visible = false; }
  }

  // Throttled HUD & Commander badge updates (5Hz)
  hudTick += dt;
  if (hudTick >= 0.2) {
    hudTick = 0;
    const hud = squad.getHudSummary(player.x, player.z);
    if (sqdInfoEl) sqdInfoEl.textContent = 'SQD: ' + hud.squadDots + ' | SEC: ' + hud.held + '/' + hud.totalSec + ' | ENM: ' + hud.enemies;
    if (capLabel && capBar) {
      if (hud.inBase) {
        capLabel.textContent = 'SUPERBASE · NEXT SEC ' + hud.focusId + ' (' + hud.focusDist + 'm)';
        capBar.style.width = '100%'; capBar.style.background = '#4b7ca1';
      } else {
        capBar.style.width = Math.round(Math.abs(hud.capture) * 100) + '%';
        const distTxt = hud.focusDist > 28 ? ' — ' + hud.focusDist + 'm' : '';
        if (hud.contested) { capLabel.textContent = 'SEC ' + hud.focusId + ' CONTESTED'; capBar.style.background = '#c4a44d'; }
        else if (hud.capture > 0.18) { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + (hud.owner === 1 ? ' ✓' : distTxt); capBar.style.background = '#4b7ca1'; }
        else if (hud.capture < -0.18) { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + distTxt; capBar.style.background = '#8f3d33'; }
        else { capLabel.textContent = 'SEC ' + hud.focusId + ' ' + hud.focusName + distTxt; capBar.style.background = '#9a947c'; }
      }
    }
    commander.updateHudBadge();
    if (commander.open) commander.refreshPanels();
  }

  if (player.hitTimer > 0) { player.hitTimer -= dt; if (player.hitTimer <= 0 && hitmark) hitmark.style.opacity = '0'; }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0 && toastEl) toastEl.style.opacity = '0'; }

  const deg = ((-player.yaw * 180 / Math.PI) % 360 + 360) % 360;
  if (headingEl) headingEl.textContent = String(Math.round(deg)).padStart(3, '0') + '°';
  if (compassStrip) compassStrip.style.transform = `translateX(${-((deg + 360) * 3 - 130)}px)`;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
