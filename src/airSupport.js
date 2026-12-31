import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SUPERBASE, SECTORS, SMALL_TOWNS } from './world.js';

const _fwd = new THREE.Vector3();
const _tmpV = new THREE.Vector3();

export const STRIKE_TYPES = {
  f16: [
    { id: 'jdam',   name: 'JDAM PRECISION',  desc: 'Single heavy 2000lb guided blast.',     spd: 82, alt: 98, cost: 1800 },
    { id: 'napalm', name: 'NAPALM LINE',     desc: 'Long burning fire strip along target.', spd: 76, alt: 72, cost: 1900 },
    { id: 'v_mk82', name: 'VULCAN + MK-82',  desc: '20mm strafe pass + twin MK-82 bombs.',  spd: 78, alt: 78, cost: 1700 }
  ],
  f18: [
    { id: 'carpet', name: 'CARPET BOMB',     desc: '5 sequential MK-82 blasts in a line.',  spd: 74, alt: 88, cost: 2100 },
    { id: 'mav',    name: 'MAVERICK SALVO',  desc: '3 guided AGM-65 missiles onto marker.', spd: 76, alt: 96, cost: 2400 },
    { id: 'pave',   name: 'DUAL PAVEWAY',    desc: 'Twin precision bunker-buster JDAMs.',   spd: 78, alt: 92, cost: 2000 }
  ],
  a10: [
    { id: 'brrrt',  name: 'GAU-8 BRRRT',     desc: 'Low 30mm cannon strafing run + boom.',  spd: 62, alt: 58, cost: 1400 },
    { id: 'hydra',  name: 'HYDRA BARRAGE',   desc: '12 rippling Hydra 70 rockets on zone.', spd: 64, alt: 64, cost: 1600 },
    { id: 'hcas',   name: 'HEAVY CAS',       desc: '30mm cannon pass + twin MK-82 finish.', spd: 60, alt: 56, cost: 2200 }
  ]
};

function fmtUsd(n) { return '$' + Math.round(n).toLocaleString('en-US'); }

function rayAABB(p0x, p0y, p0z, p1x, p1y, p1z, minX, maxX, minY, maxY, minZ, maxZ) {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  let tmin = 0, tmax = 1;
  if (Math.abs(dx) < 1e-6) { if (p0x < minX || p0x > maxX) return null; }
  else { const o = 1 / dx; let t1 = (minX - p0x) * o, t2 = (maxX - p0x) * o; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (Math.abs(dy) < 1e-6) { if (p0y < minY || p0y > maxY) return null; }
  else { const o = 1 / dy; let t1 = (minY - p0y) * o, t2 = (maxY - p0y) * o; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (Math.abs(dz) < 1e-6) { if (p0z < minZ || p0z > maxZ) return null; }
  else { const o = 1 / dz; let t1 = (minZ - p0z) * o, t2 = (maxZ - p0z) * o; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return null; }
  if (tmin < 0 || tmin > 1) return null;
  return { t: tmin, x: p0x + dx * tmin, y: p0y + dy * tmin, z: p0z + dz * tmin };
}

function describeLocation(x, z) {
  if (x >= SUPERBASE.minX && x <= SUPERBASE.maxX && z >= SUPERBASE.minZ && z <= SUPERBASE.maxZ) return 'SW SUPERBASE';
  let best = null, bd = 240;
  for (let i = 0; i < SECTORS.length; i++) {
    const s = SECTORS[i], d = Math.hypot(x - s.x, z - s.z);
    if (d < bd) { bd = d; best = s; }
  }
  if (best) return `SEC ${best.id} ${best.name}`;
  if (SMALL_TOWNS) {
    for (let i = 0; i < SMALL_TOWNS.length; i++) {
      const t = SMALL_TOWNS[i];
      if (Math.hypot(x - t.x, z - t.z) < 120) return t.name;
    }
  }
  return `GRID ${Math.round(x)}, ${Math.round(z)}`;
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class AirSupportSystem {
  constructor(opts) {
    this.scene = opts.scene;
    this.camera = opts.camera;
    this.world = opts.world;
    this.jets = opts.jets;
    this.squad = opts.squad;
    this.vehicles = opts.vehicles;
    this.audio = opts.audio;
    this.economy = opts.economy || null;
    this.enemyTheater = opts.enemyTheater || null;
    this.logistics = opts.logistics || null;
    this.onToast = opts.onToast || (() => {});
    this.onEquipChange = opts.onEquipChange || (() => {});

    this.laserEquipped = false;
    this.equipAnim = 0;
    this.aimHit = null;
    this.designation = null;
    this.menuOpen = false;
    this.selectedJetType = 'f16';
    this.selectedStrikeId = { f16: 'jdam', f18: 'carpet', a10: 'brrrt' };

    this.rayTick = 0;
    this.tgtBeamDist = 80;
    this.smoothBeamDist = 80;
    this._activeOrdCount = 0;
    this._lastLaserTxt = '';

    this.missions = {
      f16: { status: 'READY', cooldown: 0, target: null, strikeId: 'jdam', phase: 'idle', timer: 0, firesLeft: 0, fireClock: 0, dirX: 1, dirZ: 0, eta: 0, aaChecked: false },
      f18: { status: 'READY', cooldown: 0, target: null, strikeId: 'carpet', phase: 'idle', timer: 0, firesLeft: 0, fireClock: 0, dirX: 1, dirZ: 0, eta: 0, aaChecked: false },
      a10: { status: 'READY', cooldown: 0, target: null, strikeId: 'brrrt', phase: 'idle', timer: 0, firesLeft: 0, fireClock: 0, dirX: 1, dirZ: 0, eta: 0, aaChecked: false }
    };

    this.ordnance = [];
    this.fires = [];
    this._buildViewModelAndBeam();
    this._buildTargetBeacon();
    this._buildOrdnancePools();
    this._buildLaserHud();
    this._buildCommandModal();
  }

  _buildViewModelAndBeam() {
    const vm = new THREE.Group();
    const matBody = new THREE.MeshLambertMaterial({ color: 0x3b4036 });
    const matGrip = new THREE.MeshLambertMaterial({ color: 0x1e201c });
    const matLens = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    const matGlass = new THREE.MeshPhongMaterial({ color: 0x1a282a, specular: 0x7ac0c8, shininess: 90 });

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.28), matBody);
    housing.position.set(0, 0, -0.02);
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.10, 10), matGlass);
    optic.rotation.x = Math.PI / 2; optic.position.set(-0.03, 0.01, -0.19);
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.09, 8), matGrip);
    emitter.rotation.x = Math.PI / 2; emitter.position.set(0.048, 0.01, -0.185);
    const redGlow = new THREE.Mesh(new THREE.CircleGeometry(0.016, 8), matLens);
    redGlow.rotation.y = Math.PI; redGlow.position.set(0.048, 0.01, -0.232);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.025, 0.18), matGrip);
    topRail.position.set(0, 0.068, -0.02);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.065), matGrip);
    handle.position.set(0.02, -0.10, 0.04); handle.rotation.x = 0.22;

    const bGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.0, 6);
    bGeo.rotateX(Math.PI / 2);
    bGeo.translate(0, 0, -0.5);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.78, depthWrite: false });
    this.laserBeam = new THREE.Mesh(bGeo, bMat);
    this.laserBeam.position.set(0.048, 0.01, -0.232);
    this.laserBeam.visible = false;

    this.aimDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 7, 5),
      new THREE.MeshBasicMaterial({ color: 0xff3636 })
    );
    this.aimDot.visible = false;

    vm.add(housing, optic, emitter, redGlow, topRail, handle, this.laserBeam, this.aimDot);
    vm.position.set(0.24, -0.58, -0.44);
    vm.visible = false;
    this.camera.add(vm);
    this.viewModel = vm;
  }

  _buildTargetBeacon() {
    const g = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff2222, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.7, 24), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.28;
    const innerDot = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), new THREE.MeshBasicMaterial({ color: 0xff3838, side: THREE.DoubleSide }));
    innerDot.rotation.x = -Math.PI / 2; innerDot.position.y = 0.30;
    const colMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.26, depthWrite: false });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 78, 8, 1, true), colMat);
    column.position.y = 39;
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: 0xff2e2e }));
    diamond.position.y = 8.5;
    g.add(ring, innerDot, column, diamond);
    g.visible = false;
    this.scene.add(g);
    this.beacon = { group: g, ring, column, diamond };
  }

  _buildOrdnancePools() {
    const bGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.9, 7); bGeo.rotateX(Math.PI / 2);
    const tGeo = new THREE.BoxGeometry(0.18, 0.18, 2.8);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xd8dce0 });
    const tMat = new THREE.MeshBasicMaterial({ color: 0xffde66 });
    const rMat = new THREE.MeshBasicMaterial({ color: 0xff9b38 });

    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(bGeo, bMat); m.visible = false; this.scene.add(m);
      this.ordnance.push({
        active: false, mesh: m, kind: 'bomb',
        pos: new THREE.Vector3(), vel: new THREE.Vector3(),
        targetX: 0, targetY: 0, targetZ: 0,
        life: 0, dmg: 320, splash: 16, structDmg: 1000, power: 1.5, trailClock: 0,
        bGeo, tGeo, bMat, tMat, rMat
      });
    }
  }

  _buildLaserHud() {
    const wrap = document.createElement('div');
    wrap.id = 'laser-hud';
    wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;z-index:22;font-family:monospace;color:#ff4c4c;user-select:none;';

    const ret = document.createElement('div');
    ret.style.cssText = 'position:absolute;left:50%;top:50%;width:44px;height:44px;transform:translate(-50%,-50%);border:1.5px solid rgba(255,56,56,0.88);border-radius:50%;box-shadow:0 0 12px rgba(255,30,30,0.45);';
    const dot = document.createElement('div');
    dot.style.cssText = 'position:absolute;left:50%;top:50%;width:5px;height:5px;transform:translate(-50%,-50%);background:#ff2e2e;border-radius:50%;';
    ret.appendChild(dot);
    wrap.appendChild(ret);

    const info = document.createElement('div');
    info.style.cssText = 'position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);background:rgba(20,10,10,0.78);border:1px solid rgba(255,60,60,0.5);padding:3px 9px;border-radius:4px;font:bold 10px monospace;color:#ff9090;white-space:nowrap;';
    info.textContent = 'SOFLAM READY — AIM TARGET';
    wrap.appendChild(info);

    const bar = document.createElement('div');
    bar.style.cssText = 'position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(116px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px;pointer-events:auto;';
    const mk = (txt, bg, border, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
      b.style.cssText = `padding:9px 12px;background:${bg};border:1px solid ${border};color:#ffecec;font:bold 10px monospace;border-radius:6px;touch-action:none;`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      return b;
    };
    bar.append(
      mk('MARK TGT', 'rgba(130,24,24,0.9)', '#ff5252', () => this.markFromLaser()),
      mk('AIR SUP', 'rgba(26,48,68,0.9)', '#7cc0ff', () => this.setOpen(true)),
      mk('CLEAR', 'rgba(42,36,28,0.88)', '#c2a878', () => this.clearTarget()),
      mk('STOW', 'rgba(28,32,28,0.88)', '#9cb094', () => this.setLaserEquipped(false))
    );
    wrap.appendChild(bar);
    document.body.appendChild(wrap);
    this.laserHud = wrap;
    this.laserInfoEl = info;
  }

  _buildCommandModal() {
    const modal = document.createElement('div');
    modal.id = 'airsup-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,14,0.93);z-index:34;display:none;flex-direction:column;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#e8f0e4;user-select:none;touch-action:none;';

    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:860px;max-height:94vh;background:rgba(16,22,20,0.97);border:1px solid rgba(255,88,72,0.52);border-radius:6px;display:flex;flex-direction:column;gap:8px;padding:10px;overflow:hidden;';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,88,72,0.32);padding-bottom:6px;';
    top.innerHTML = '<span style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#ff7868;">AIR SUPPORT // CAS COMMAND</span>';
    const closeBtn = document.createElement('button'); closeBtn.textContent = 'CLOSE';
    closeBtn.style.cssText = 'background:#4c2824;border:1px solid #d49a86;color:#fff2ee;border-radius:4px;padding:6px 14px;font:bold 11px monospace;';
    closeBtn.onclick = () => this.setOpen(false);
    top.appendChild(closeBtn);

    const body = document.createElement('div');
    body.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;overflow-y:auto;align-items:stretch;';

    const mapCol = document.createElement('div');
    mapCol.style.cssText = 'display:flex;flex-direction:column;gap:5px;align-items:center;';
    const mapCv = document.createElement('canvas'); mapCv.width = 260; mapCv.height = 260;
    mapCv.style.cssText = 'width:260px;height:260px;border:1px solid rgba(168,185,150,0.5);border-radius:4px;background:#2a251c;';
    const tgtLbl = document.createElement('div');
    tgtLbl.style.cssText = 'font:bold 10px monospace;color:#ff8070;text-align:center;max-width:260px;';
    tgtLbl.textContent = 'NO LASER TARGET MARKED';
    mapCol.append(mapCv, tgtLbl);

    const ctrlCol = document.createElement('div');
    ctrlCol.style.cssText = 'flex:1;min-width:260px;display:flex;flex-direction:column;gap:7px;font-size:11px;';

    const jetRow = document.createElement('div');
    jetRow.style.cssText = 'display:flex;gap:6px;';
    this.jetCards = {};
    for (const type of ['f16', 'f18', 'a10']) {
      const b = document.createElement('button');
      b.style.cssText = 'flex:1;padding:7px 6px;background:rgba(24,32,28,0.9);border:1px solid rgba(130,180,140,0.4);color:#e4f0e0;border-radius:5px;font:bold 10px monospace;text-align:left;line-height:1.35;';
      b.onclick = () => { this.selectedJetType = type; this.refreshMenu(); };
      jetRow.appendChild(b);
      this.jetCards[type] = b;
    }

    const strikeBox = document.createElement('div');
    strikeBox.style.cssText = 'display:flex;flex-direction:column;gap:4px;background:rgba(12,18,16,0.7);border:1px solid rgba(130,180,140,0.22);border-radius:5px;padding:6px;';
    const strikeTitle = document.createElement('div');
    strikeTitle.style.cssText = 'font:bold 10px monospace;color:#9cc4a2;';
    strikeTitle.textContent = 'STRIKE PACKAGE';
    const strikeList = document.createElement('div');
    strikeList.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
    strikeBox.append(strikeTitle, strikeList);

    const statusBox = document.createElement('div');
    statusBox.style.cssText = 'background:rgba(14,18,16,0.85);border:1px solid rgba(255,100,82,0.3);border-radius:5px;padding:7px;line-height:1.5;font-size:10px;color:#dce6d8;';

    const actRow = document.createElement('div');
    actRow.style.cssText = 'display:flex;gap:6px;margin-top:auto;';
    const btnLaunch = document.createElement('button'); btnLaunch.textContent = 'REQUEST AIR STRIKE';
    btnLaunch.style.cssText = 'flex:1;padding:10px;background:#8c2822;border:1px solid #ff6a5a;color:#fff4f2;font:bold 10px monospace;border-radius:5px;';
    btnLaunch.onclick = () => this.requestStrike(this.selectedJetType);

    const btnCancel = document.createElement('button'); btnCancel.textContent = 'CANCEL';
    btnCancel.style.cssText = 'padding:10px 10px;background:#3a3228;border:1px solid #c2a470;color:#f5ebd6;font:bold 10px monospace;border-radius:5px;';
    btnCancel.onclick = () => this.cancelMission(this.selectedJetType);

    const btnLaser = document.createElement('button'); btnLaser.textContent = 'LASER';
    btnLaser.style.cssText = 'padding:10px 10px;background:#263c32;border:1px solid #78f090;color:#e8ffe8;font:bold 10px monospace;border-radius:5px;';
    btnLaser.onclick = () => { this.setOpen(false); this.setLaserEquipped(true); };

    actRow.append(btnLaunch, btnCancel, btnLaser);
    ctrlCol.append(jetRow, strikeBox, statusBox, actRow);
    body.append(mapCol, ctrlCol);
    card.append(top, body);
    modal.appendChild(card);
    document.body.appendChild(modal);

    this.modal = modal; this.mapCv = mapCv; this.mapCtx = mapCv.getContext('2d');
    this.tgtLbl = tgtLbl; this.strikeList = strikeList; this.statusBox = statusBox;
    this.btnLaunch = btnLaunch; this.btnCancel = btnCancel;
  }

  setLaserEquipped(on) {
    this.laserEquipped = !!on;
    if (this.laserHud) this.laserHud.style.display = this.laserEquipped ? 'block' : 'none';
    if (!this.laserEquipped) { this.laserBeam.visible = false; this.aimDot.visible = false; }
    this.onToast(this.laserEquipped ? 'RED LASER DESIGNATOR EQUIPPED' : 'LASER DESIGNATOR STOWED');
    this.onEquipChange(this.laserEquipped);
  }
  toggleLaser() { this.setLaserEquipped(!this.laserEquipped); }
  isLaserEquipped() { return this.laserEquipped; }

  setOpen(open) {
    this.menuOpen = !!open;
    if (this.modal) this.modal.style.display = this.menuOpen ? 'flex' : 'none';
    if (this.menuOpen) this.refreshMenu();
  }

  getJetStatus(type) {
    const jet = this.jets.fleet.find(j => j.type === type), m = this.missions[type];
    if (jet && jet === this.jets.active) return 'PILOTED';
    if (m.phase !== 'idle') return m.status;
    if (m.cooldown > 0) return `REARM ${Math.ceil(m.cooldown)}s`;
    return 'READY';
  }

  markFromLaser() {
    const freshHit = this._raycastLaser();
    if (freshHit) this.aimHit = freshHit;
    if (!this.aimHit) { this.onToast('NO VALID SURFACE — AIM AT GROUND OR BUILDING'); return false; }
    this.designation = {
      x: this.aimHit.x, y: this.aimHit.y, z: this.aimHit.z,
      label: describeLocation(this.aimHit.x, this.aimHit.z), time: performance.now()
    };
    this.beacon.group.position.set(this.designation.x, this.designation.y, this.designation.z);
    this.beacon.group.visible = true;
    this.onToast(`TARGET LOCKED: ${this.designation.label}`);
    this.refreshMenu();
    return true;
  }

  clearTarget() {
    this.designation = null; this.beacon.group.visible = false;
    this.onToast('LASER DESIGNATION CLEARED'); this.refreshMenu();
  }

  requestStrike(type) {
    if (!this.designation) { this.onToast('MARK A TARGET WITH THE RED LASER FIRST!'); return false; }
    const jet = this.jets.fleet.find(j => j.type === type), m = this.missions[type];
    if (!jet) return false;
    if (jet === this.jets.active) { this.onToast(`${jet.spec.short} IS CURRENTLY PILOTED BY YOU`); return false; }
    if (m.phase !== 'idle') { this.onToast(`${jet.spec.short} ALREADY ON MISSION (${m.status})`); return false; }
    if (m.cooldown > 0) { this.onToast(`${jet.spec.short} REARMING (${Math.ceil(m.cooldown)}s)`); return false; }

    const sList = STRIKE_TYPES[type], strike = sList.find(s => s.id === this.selectedStrikeId[type]) || sList[0];
    const cost = this.economy ? this.economy.getStrikeCost(strike.id) : strike.cost;
    if (this.economy && !this.economy.spend(cost, `${jet.spec.short} ${strike.name}`)) return false;

    this.jets.returnJetToHome(jet);
    jet.missionLocked = true; jet.grounded = false; jet.gearDown = false;
    if (jet.gearGroup) jet.gearGroup.visible = false;
    if (jet.afterburners) for (const ab of jet.afterburners) ab.visible = true;

    const tx = this.designation.x, ty = this.designation.y, tz = this.designation.z;
    const sx = SUPERBASE.cx, sz = SUPERBASE.cz, dx = tx - sx, dz = tz - sz, dLen = Math.hypot(dx, dz) || 1;
    const ux = dx / dLen, uz = dz / dLen;
    jet.x = sx; jet.z = sz; jet.y = getTerrainHeight(sx, sz) + 46;
    jet.yaw = Math.atan2(-ux, -uz); jet.pitch = 0.08; jet.roll = 0; jet.speed = strike.spd;

    m.target = { x: tx, y: ty, z: tz, label: this.designation.label };
    m.strikeId = strike.id; m.phase = 'inbound'; m.status = 'INBOUND'; m.timer = 0; m.aaChecked = false;
    m.dirX = ux; m.dirZ = uz;
    m.firesLeft = strike.id === 'hydra' ? 12 : (strike.id === 'carpet' ? 5 : (strike.id === 'mav' ? 3 : (strike.id === 'brrrt' ? 14 : (strike.id === 'napalm' ? 7 : (strike.id === 'hcas' ? 10 : (strike.id === 'v_mk82' ? 8 : (strike.id === 'pave' ? 2 : 1)))))));
    m.fireClock = 0; m.eta = Math.max(3, Math.round(dLen / strike.spd));

    this.onToast(`${jet.spec.short} SCRAMBLED — ${strike.name} · ETA ${m.eta}s`);
    this.refreshMenu();
    return true;
  }

  cancelMission(type) {
    const m = this.missions[type], jet = this.jets.fleet.find(j => j.type === type);
    if (!m || m.phase === 'idle' || m.phase === 'rtb') { this.onToast('NO ACTIVE MISSION TO CANCEL'); return; }
    m.phase = 'rtb'; m.status = 'RTB (ABORT)'; m.timer = 0;
    this.onToast(`${jet ? jet.spec.short : type.toUpperCase()} ABORTING — RTB`);
    this.refreshMenu();
  }

  refreshMenu() {
    if (!this.modal || !this.menuOpen) return;
    const names = { f16: 'F-16', f18: 'F/A-18', a10: 'A-10' };
    for (const type of ['f16', 'f18', 'a10']) {
      const b = this.jetCards[type], st = this.getJetStatus(type);
      const col = st === 'READY' ? '#78f090' : (st === 'PILOTED' ? '#82c8ff' : '#ffbe4d');
      b.innerHTML = `<div style="font-size:12px;">${names[type]}</div><div style="color:${col};font-size:9px;">${st}</div>`;
      b.style.borderColor = type === this.selectedJetType ? '#ff6a5a' : 'rgba(130,180,140,0.35)';
      b.style.background = type === this.selectedJetType ? 'rgba(54,28,24,0.92)' : 'rgba(24,32,28,0.9)';
    }

    const curType = this.selectedJetType, strikes = STRIKE_TYPES[curType], chosenId = this.selectedStrikeId[curType];
    let chosenCost = 1800;
    this.strikeList.innerHTML = '';
    for (const s of strikes) {
      const cost = this.economy ? this.economy.getStrikeCost(s.id) : s.cost;
      if (s.id === chosenId) chosenCost = cost;
      const btn = document.createElement('button');
      btn.style.cssText = `text-align:left;padding:6px 8px;border-radius:4px;font:bold 10px monospace;border:1px solid ${s.id === chosenId ? '#ff6a5a' : 'rgba(130,180,140,0.28)'};background:${s.id === chosenId ? 'rgba(72,30,26,0.9)' : 'rgba(20,26,24,0.85)'};color:#eef4ea;`;
      btn.innerHTML = `<div style="display:flex;justify-content:space-between;"><span>${s.name}</span><span style="color:#f0cf6c;">${fmtUsd(cost)}</span></div><div style="font-weight:normal;font-size:9px;color:#b8c8b6;">${s.desc}</div>`;
      btn.onclick = () => { this.selectedStrikeId[curType] = s.id; this.refreshMenu(); };
      this.strikeList.appendChild(btn);
    }

    const m = this.missions[curType], st = this.getJetStatus(curType);
    const tgtText = this.designation ? `${this.designation.label} (X:${Math.round(this.designation.x)} Z:${Math.round(this.designation.z)})` : 'NONE — EQUIP LASER TO MARK';
    this.tgtLbl.textContent = tgtText;
    const etaTxt = m.phase === 'inbound' ? `${Math.max(1, Math.round(m.eta))}s` : (m.phase === 'strike' ? 'ON TARGET' : (m.phase === 'rtb' ? 'RTB' : '—'));
    const balTxt = this.economy ? fmtUsd(this.economy.money) : '—';
    this.statusBox.innerHTML =
      `AIRCRAFT: <b style="color:#fff;">${curType.toUpperCase()}</b> · STATUS: <b style="color:#ffbe4d;">${st}</b> · CASH: <b style="color:#9bf28f;">${balTxt}</b><br>` +
      `TARGET: <b style="color:#ff8070;">${tgtText}</b><br>` +
      `MISSION: <b>${m.phase.toUpperCase()}</b> · ETA: <b>${etaTxt}</b>`;

    this.btnLaunch.textContent = `LAUNCH · ${fmtUsd(chosenCost)}`;
    const canAfford = !this.economy || this.economy.canAfford(chosenCost);
    this.btnLaunch.disabled = (st !== 'READY' || !this.designation || !canAfford);
    this.btnLaunch.style.opacity = this.btnLaunch.disabled ? '0.45' : '1';
    this.btnCancel.disabled = (m.phase === 'idle' || m.phase === 'rtb');
    this.btnCancel.style.opacity = this.btnCancel.disabled ? '0.4' : '1';

    this._drawMiniMap();
  }

  _drawMiniMap() {
    const ctx = this.mapCtx; if (!ctx) return;
    const W = 260, H = 260, half = 3000;
    const toX = wx => ((wx + half) / (half * 2)) * W, toZ = wz => ((wz + half) / (half * 2)) * H;

    const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.72);
    grad.addColorStop(0, '#3a3225'); grad.addColorStop(1, '#262119');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(220,210,178,0.10)'; ctx.lineWidth = 1;
    for (let wx = -2000; wx <= 2000; wx += 1000) {
      const px = toX(wx); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
      const pz = toZ(wx); ctx.beginPath(); ctx.moveTo(0, pz); ctx.lineTo(W, pz); ctx.stroke();
    }
    if (this.world && this.world.riverCenterZ) {
      ctx.strokeStyle = '#3b6a7c'; ctx.lineWidth = 4; ctx.beginPath();
      for (let wx = -half; wx <= half; wx += 180) { const mx = toX(wx), mz = toZ(this.world.riverCenterZ(wx)); if (wx === -half) ctx.moveTo(mx, mz); else ctx.lineTo(mx, mz); }
      ctx.stroke();
    }
    if (this.world && this.world.roads) {
      ctx.lineWidth = 1;
      for (let i = 0; i < this.world.roads.length; i++) {
        const r = this.world.roads[i]; if (Math.hypot(r[2] - r[0], r[3] - r[1]) < 150) continue;
        ctx.strokeStyle = r[5] ? 'rgba(155,146,126,0.55)' : 'rgba(138,116,80,0.4)';
        ctx.beginPath(); ctx.moveTo(toX(r[0]), toZ(r[1])); ctx.lineTo(toX(r[2]), toZ(r[3])); ctx.stroke();
      }
    }

    const sx = toX(SUPERBASE.minX), sz = toZ(SUPERBASE.minZ), sw = Math.max(12, (SUPERBASE.maxX - SUPERBASE.minX) * (W / 6000)), sh = Math.max(8, (SUPERBASE.maxZ - SUPERBASE.minZ) * (H / 6000));
    ctx.fillStyle = 'rgba(72,130,185,0.45)'; ctx.fillRect(sx, sz, sw, sh);
    ctx.strokeStyle = '#82c8ff'; ctx.lineWidth = 1; ctx.strokeRect(sx, sz, sw, sh);
    ctx.fillStyle = '#e8f4ff'; ctx.fillRect(sx + 2, sz + sh * 0.35, sw - 4, 1.5);

    if (SMALL_TOWNS) {
      ctx.fillStyle = 'rgba(198,180,140,0.65)';
      for (let i = 0; i < SMALL_TOWNS.length; i++) ctx.fillRect(toX(SMALL_TOWNS[i].x) - 1, toZ(SMALL_TOWNS[i].z) - 1, 2, 2);
    }

    const ms = this.squad && this.squad.getMapState ? this.squad.getMapState() : null;
    const ownerMap = new Map();
    if (ms && ms.sectors) for (const st of ms.sectors) ownerMap.set(st.id, st);
    for (const s of SECTORS) {
      const st = ownerMap.get(s.id), col = st && st.contested ? '#e0b84c' : (st && st.owner === 1 ? '#4b9ae0' : '#c0483a');
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(toX(s.x), toZ(s.z), s.isMajor ? 4.2 : 2.8, 0, Math.PI * 2); ctx.fill();
      if (s.isMajor) { ctx.strokeStyle = '#ffe690'; ctx.lineWidth = 1; ctx.stroke(); }
    }

    if (this.enemyTheater) this.enemyTheater.drawOnMap(ctx, toX, toZ, this.camera.position.x, this.camera.position.z);
    if (this.logistics) this.logistics.drawOnMap(ctx, toX, toZ);

    if (this.designation) {
      const dx = toX(this.designation.x), dz = toZ(this.designation.z), pulse = 7 + Math.sin(performance.now() * 0.008) * 2.5;
      ctx.strokeStyle = 'rgba(255,48,48,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(dx, dz, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx - 12, dz); ctx.lineTo(dx + 12, dz); ctx.moveTo(dx, dz - 12); ctx.lineTo(dx, dz + 12); ctx.stroke();
    }

    for (const jet of this.jets.fleet) {
      const jx = toX(jet.x), jz = toZ(jet.z);
      ctx.save(); ctx.translate(jx, jz); ctx.rotate(-jet.yaw);
      ctx.fillStyle = jet.missionLocked ? '#ffbe4d' : (jet === this.jets.active ? '#ffffff' : '#78e0ff');
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(3.5, 4); ctx.lineTo(-3.5, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#f8f8ee'; ctx.font = 'bold 8px monospace'; ctx.fillText(jet.spec.short, jx + 6, jz + 3);
    }

    ctx.fillStyle = 'rgba(12,16,14,0.72)'; ctx.fillRect(0, H - 15, W, 15);
    ctx.fillStyle = '#c8d6c2'; ctx.font = 'bold 8px monospace';
    ctx.fillText('BLU:HELD  RED:ENM  ⊕:LASER  AAA:PINK', 6, H - 5);
  }

  drawOnTacticalMap(ctx, toMapX, toMapZ) {
    if (!this.designation) return;
    const mx = toMapX(this.designation.x), mz = toMapZ(this.designation.z);
    ctx.save();
    const r = 8 + Math.sin(performance.now() * 0.008) * 2.5;
    ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, mz, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 13, mz); ctx.lineTo(mx + 13, mz); ctx.moveTo(mx, mz - 13); ctx.lineTo(mx, mz + 13); ctx.stroke();
    ctx.fillStyle = '#ff6868'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText('LASER TGT', mx, mz - 14);
    ctx.restore();
  }

  _raycastLaser() {
    const cam = this.camera;
    cam.getWorldDirection(_fwd);
    const p0x = cam.position.x, p0y = cam.position.y, p0z = cam.position.z;
    if (_fwd.y > 0.25 && p0y > 38) return null;
    const maxDist = 420, segLen = 32;
    const steps = Math.ceil(maxDist / segLen);
    for (let s = 0; s < steps; s++) {
      const d0 = s * segLen, d1 = Math.min(maxDist, d0 + segLen);
      const ax = p0x + _fwd.x * d0, ay = p0y + _fwd.y * d0, az = p0z + _fwd.z * d0;
      const bx = p0x + _fwd.x * d1, by = p0y + _fwd.y * d1, bz = p0z + _fwd.z * d1;
      let hit = null, bestT = 2.0;
      const cols = this.world.queryColliders ? this.world.queryColliders(ax, az, bx, bz) : this.world.colliders;
      if (cols) {
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          const r = rayAABB(ax, ay, az, bx, by, bz, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
          if (r && r.t < bestT) { bestT = r.t; hit = r; }
        }
      }
      if (hit) return { x: hit.x, y: hit.y, z: hit.z, dist: Math.round(d0 + (d1 - d0) * bestT) };
      const gy = getWalkHeight(bx, bz);
      if (by <= gy) return { x: bx, y: gy + 0.08, z: bz, dist: Math.round(d1) };
      if (_fwd.y > 0.12 && by > 46) return null;
    }
    return null;
  }

  _spawnStrikeOrd(kind, x, y, z, vx, vy, vz, tx, ty, tz, dmg, splash, power, structDmg = dmg * 3.0) {
    const o = this.ordnance.find(p => !p.active); if (!o) return;
    if (!o.active) this._activeOrdCount++;
    o.active = true; o.kind = kind; o.trailClock = 0;
    o.pos.set(x, y, z); o.vel.set(vx, vy, vz);
    o.targetX = tx; o.targetY = ty; o.targetZ = tz;
    o.dmg = dmg; o.splash = splash; o.structDmg = structDmg; o.power = power; o.life = 9.0;
    o.mesh.geometry = kind === 'tracer' ? o.tGeo : o.bGeo;
    o.mesh.material = kind === 'tracer' ? o.tMat : (kind === 'rocket' ? o.rMat : o.bMat);
    o.mesh.position.copy(o.pos); _tmpV.copy(o.pos).add(o.vel); o.mesh.lookAt(_tmpV); o.mesh.visible = true;
  }

  _fireStrikePackage(jet, m, strike) {
    const t = m.target, x = jet.x, y = jet.y - 1.2, z = jet.z, ux = m.dirX, uz = m.dirZ, rx = -uz, rz = ux;
    if (strike.id === 'jdam') this._spawnStrikeOrd('bomb', x, y, z, ux * 38, -14, uz * 38, t.x, t.y, t.z, 520, 26, 2.2, 2400);
    else if (strike.id === 'pave') { const off = (m.firesLeft === 2 ? -5 : 5); this._spawnStrikeOrd('bomb', x, y, z, ux * 36 + rx * 2, -16, uz * 36 + rz * 2, t.x + rx * off, t.y, t.z + rz * off, 420, 22, 1.8, 1800); }
    else if (strike.id === 'carpet') { const spread = ((5 - m.firesLeft) - 2) * 14; this._spawnStrikeOrd('bomb', x, y, z, ux * 32, -18, uz * 32, t.x + ux * spread, t.y, t.z + uz * spread, 360, 20, 1.5, 1600); }
    else if (strike.id === 'napalm') { const spread = ((7 - m.firesLeft) - 3) * 12; this._spawnStrikeOrd('napalm', x, y, z, ux * 30, -18, uz * 30, t.x + ux * spread, t.y, t.z + uz * spread, 220, 16, 1.3, 1000); }
    else if (strike.id === 'mav') { const spread = ((3 - m.firesLeft) - 1) * 7; this._spawnStrikeOrd('missile', x, y, z, ux * 95, -24, uz * 95, t.x + rx * spread, t.y, t.z + rz * spread, 420, 19, 1.6, 1900); }
    else if (strike.id === 'hydra') {
      const rxOff = (Math.random() - 0.5) * 20, rzOff = (Math.random() - 0.5) * 20, dx = (t.x + rxOff) - x, dy = t.y - y, dz = (t.z + rzOff) - z, dl = Math.hypot(dx, dy, dz) || 1;
      this._spawnStrikeOrd('rocket', x, y, z, (dx / dl) * 120, (dy / dl) * 120, (dz / dl) * 120, t.x + rxOff, t.y, t.z + rzOff, 240, 14, 1.15, 900);
    } else if (strike.id === 'brrrt' || strike.id === 'v_mk82' || strike.id === 'hcas') {
      if ((strike.id !== 'brrrt') && m.firesLeft <= 2) this._spawnStrikeOrd('bomb', x, y, z, ux * 34, -18, uz * 34, t.x + (Math.random() - 0.5) * 8, t.y, t.z + (Math.random() - 0.5) * 8, 380, 20, 1.6, 1700);
      else {
        const jx = (Math.random() - 0.5) * 9, jz = (Math.random() - 0.5) * 9, dx = (t.x + jx) - x, dy = t.y - y, dz = (t.z + jz) - z, dl = Math.hypot(dx, dy, dz) || 1;
        this._spawnStrikeOrd('tracer', x, y, z, (dx / dl) * 195, (dy / dl) * 195, (dz / dl) * 195, t.x + jx, t.y, t.z + jz, 150, 8.5, 0.65, 360);
        if (m.firesLeft % 3 === 0) this.jets._playGau8Audio(true);
      }
    }
  }

  _updateMissions(dt, player) {
    for (const type of ['f16', 'f18', 'a10']) {
      const m = this.missions[type];
      if (m.cooldown > 0) m.cooldown = Math.max(0, m.cooldown - dt);
      if (m.phase === 'idle') continue;
      const jet = this.jets.fleet.find(j => j.type === type);
      if (!jet) { m.phase = 'idle'; m.status = 'READY'; continue; }
      const strike = STRIKE_TYPES[type].find(s => s.id === m.strikeId) || STRIKE_TYPES[type][0];

      if (m.phase === 'inbound') {
        const tx = m.target.x - m.dirX * 85, tz = m.target.z - m.dirZ * 85, ty = getTerrainHeight(m.target.x, m.target.z) + strike.alt;
        const dx = tx - jet.x, dy = ty - jet.y, dz = tz - jet.z, dist = Math.hypot(dx, dy, dz);
        m.eta = Math.max(0, dist / Math.max(1, strike.spd));
        const yawDiff = wrapAngle(Math.atan2(-dx, -dz) - jet.yaw);
        jet.yaw += yawDiff * Math.min(1, dt * 2.5);
        jet.roll += (Math.max(-0.75, Math.min(0.75, yawDiff * 1.4)) - jet.roll) * Math.min(1, dt * 4);
        jet.pitch += (Math.max(-0.45, Math.min(0.45, Math.atan2(dy, Math.max(1, Math.hypot(dx, dz))))) - jet.pitch) * Math.min(1, dt * 3);
        jet.x += (dx / Math.max(1, dist)) * strike.spd * dt; jet.y += (dy / Math.max(1, dist)) * strike.spd * dt; jet.z += (dz / Math.max(1, dist)) * strike.spd * dt;
        if (dist < 42 || Math.hypot(m.target.x - jet.x, m.target.z - jet.z) < 125) {
          m.phase = 'strike'; m.status = 'STRIKE RUN'; m.timer = 0; m.fireClock = 0;
          this.onToast(`${jet.spec.short}: ON TARGET — WEAPONS FREE!`);
        }
      } else if (m.phase === 'strike') {
        m.timer += dt; m.fireClock -= dt;
        if (!m.aaChecked && this.enemyTheater && this.enemyTheater.aaSites) {
          m.aaChecked = true;
          const nearAa = this.enemyTheater.aaSites.find(a => !a.destroyed && Math.hypot(a.x - m.target.x, a.z - m.target.z) < 280);
          if (nearAa) {
            for (let k = 0; k < 4; k++) this.jets._spawnPuff(jet.x, jet.y - 1, jet.z, 0xffffff, 0xffaa44, 0.9, 3.0, 1.2, (Math.random() - 0.5) * 10, -5, (Math.random() - 0.5) * 10, 0.9, true);
            if (Math.random() < 0.28) {
              m.phase = 'rtb'; m.status = 'RTB (AAA FIRE)'; m.timer = 0;
              this.onToast(`${jet.spec.short}: TAKING HEAVY AAA FIRE — WAVING OFF! CLEAR ${nearAa.name}!`);
              continue;
            }
          }
        }
        jet.x += m.dirX * strike.spd * dt; jet.z += m.dirZ * strike.spd * dt;
        const tgtY = getTerrainHeight(jet.x, jet.z) + strike.alt - (m.timer < 1.2 ? 12 : 0) + Math.max(0, (m.timer - 1.5) * 18);
        jet.y += (tgtY - jet.y) * Math.min(1, dt * 2.2);
        jet.yaw = Math.atan2(-m.dirX, -m.dirZ);
        jet.pitch += ((m.timer < 1.3 ? -0.14 : 0.24) - jet.pitch) * Math.min(1, dt * 3.5);
        jet.roll *= Math.max(0, 1 - dt * 4);
        const interval = (strike.id === 'brrrt' || strike.id === 'v_mk82' || strike.id === 'hcas') ? 0.11 : (strike.id === 'hydra' ? 0.10 : (strike.id === 'carpet' || strike.id === 'napalm' ? 0.22 : 0.35));
        if (m.firesLeft > 0 && m.fireClock <= 0) { m.fireClock = interval; this._fireStrikePackage(jet, m, strike); m.firesLeft--; }
        if (m.firesLeft <= 0 && m.timer > 2.2) {
          this.jets._playGau8Audio(false); m.phase = 'rtb'; m.status = 'RTB'; m.timer = 0;
          this.onToast(`${jet.spec.short}: SPLASH — RTB`);
        }
      } else if (m.phase === 'rtb') {
        m.timer += dt;
        const dx = SUPERBASE.cx - jet.x, dz = SUPERBASE.cz - jet.z, dist = Math.hypot(dx, dz);
        const yawDiff = wrapAngle(Math.atan2(-dx, -dz) - jet.yaw);
        jet.yaw += yawDiff * Math.min(1, dt * 2.2);
        jet.roll += (Math.max(-0.75, Math.min(0.75, yawDiff * 1.4)) - jet.roll) * Math.min(1, dt * 4);
        jet.pitch += (0.04 - jet.pitch) * Math.min(1, dt * 3);
        const rtbSpd = strike.spd * 1.15;
        jet.x += (dx / Math.max(1, dist)) * rtbSpd * dt; jet.z += (dz / Math.max(1, dist)) * rtbSpd * dt;
        jet.y = Math.max(getTerrainHeight(jet.x, jet.z) + 55, jet.y);
        if (dist < 140 || m.timer > 28) {
          m.phase = 'idle'; m.status = 'READY'; m.cooldown = 15.0;
          this.jets.returnJetToHome(jet);
          this.onToast(`${jet.spec.short}: MISSION COMPLETE — REARMING`);
        }
      }
      jet.root.position.set(jet.x, jet.y, jet.z); jet.root.rotation.order = 'YXZ'; jet.root.rotation.set(jet.pitch, jet.yaw, jet.roll);
    }

    if (this._activeOrdCount > 0) {
      let aliveOrd = 0;
      for (let i = 0; i < this.ordnance.length; i++) {
        const o = this.ordnance[i]; if (!o.active) continue;
        o.life -= dt; if (o.life <= 0) { o.active = false; o.mesh.visible = false; continue; }
        if (o.kind === 'bomb' || o.kind === 'napalm') { o.vel.y -= 18 * dt; o.vel.x += (o.targetX - o.pos.x) * 0.9 * dt; o.vel.z += (o.targetZ - o.pos.z) * 0.9 * dt; }
        else if (o.kind === 'missile') { const dx = o.targetX - o.pos.x, dy = o.targetY - o.pos.y, dz = o.targetZ - o.pos.z, dl = Math.hypot(dx, dy, dz) || 1; o.vel.set((dx / dl) * 145, (dy / dl) * 145, (dz / dl) * 145); }
        o.trailClock += dt;
        if (o.kind !== 'tracer' && o.trailClock > 0.06) { o.trailClock = 0; this.jets._spawnPuff(o.pos.x, o.pos.y, o.pos.z, 0xe8e0d0, 0x625e56, 0.55, 2.5, 0.65, 0, 1.2, 0, 0.52, true); }

        const p0x = o.pos.x, p0y = o.pos.y, p0z = o.pos.z;
        o.pos.addScaledVector(o.vel, dt); o.mesh.position.copy(o.pos); _tmpV.copy(o.pos).add(o.vel); o.mesh.lookAt(_tmpV);

        // Check building/structure impact BEFORE ground height so strikes detonate right on roofs/walls!
        let detonate = false, hitX = o.pos.x, hitY = o.pos.y, hitZ = o.pos.z, bestT = 2.0;
        const cols = this.world.queryColliders ? this.world.queryColliders(p0x, p0z, o.pos.x, o.pos.z) : this.world.colliders;
        if (cols) {
          for (let ci = 0; ci < cols.length; ci++) {
            const c = cols[ci];
            const res = rayAABB(p0x, p0y, p0z, o.pos.x, o.pos.y, o.pos.z, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
            if (res && res.t < bestT) { bestT = res.t; hitX = res.x; hitY = res.y; hitZ = res.z; detonate = true; }
          }
        }
        const gy = getTerrainHeight(o.pos.x, o.pos.z);
        if (!detonate && o.pos.y <= gy + 0.35) {
          detonate = true; hitX = o.pos.x; hitY = gy; hitZ = o.pos.z;
        }

        if (detonate) {
          o.active = false; o.mesh.visible = false;
          if (o.kind === 'tracer') this.jets.spawnBulletDust(hitX, hitY, hitZ);
          else {
            this.jets.spawnExplosion(hitX, hitY, hitZ, o.power);
            if (o.kind === 'napalm') this.fires.push({ x: hitX, y: Math.max(gy, hitY), z: hitZ, life: 10.0, clock: 0 });
          }
          if (this.world.damageStructure) this.world.damageStructure(hitX, hitY, hitZ, o.splash, o.structDmg || o.dmg);
          if (this.squad.applyAreaDamage) this.squad.applyAreaDamage(hitX, hitY, hitZ, o.splash, o.dmg, player.x, player.z);
          if (this.enemyTheater) this.enemyTheater.checkAreaDamage(hitX, hitY, hitZ, o.splash, o.dmg, player.x, player.z);
          this.vehicles.checkBulletHit(hitX, hitY, hitZ, o.dmg, false);
          continue;
        }
        aliveOrd++;
      }
      this._activeOrdCount = aliveOrd;
    }

    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]; f.life -= dt; f.clock -= dt;
      if (f.clock <= 0) {
        f.clock = 0.26;
        this.jets._spawnPuff(f.x + (Math.random() - 0.5) * 6, f.y + 0.8, f.z + (Math.random() - 0.5) * 6, 0xffaa22, 0x26221e, 1.3, 4.5, 1.3, (Math.random() - 0.5) * 1.5, 4.8, (Math.random() - 0.5) * 1.5, 0.7, true);
      }
      if (f.life <= 0) this.fires.splice(i, 1);
    }
  }

  update(dt, simTime, player, blockedUi) {
    const targetAnim = this.laserEquipped && !blockedUi && !this.jets.active ? 1 : 0;
    this.equipAnim += (targetAnim - this.equipAnim) * Math.min(1, dt * 11);
    this.viewModel.visible = this.equipAnim > 0.04;
    if (this.viewModel.visible) {
      this.viewModel.position.set(0.24 - this.equipAnim * 0.14, -0.56 + this.equipAnim * 0.37 + Math.sin(simTime * 2.2) * 0.004, -0.44 + this.equipAnim * 0.06);
      this.viewModel.rotation.set((1 - this.equipAnim) * -0.45, 0, (1 - this.equipAnim) * 0.18);
    }

    if (this.laserEquipped && !blockedUi && !this.jets.active && player.alive) {
      this.rayTick += dt;
      if (this.rayTick >= 0.05) {
        this.rayTick = 0;
        const hit = this._raycastLaser();
        this.aimHit = hit;
        this.tgtBeamDist = hit ? Math.max(1.5, hit.dist) : 280;
        const lTxt = hit ? `${describeLocation(hit.x, hit.z)} · ${hit.dist}m` : 'SKY — AIM AT TARGET';
        if (this.laserInfoEl && lTxt !== this._lastLaserTxt) {
          this._lastLaserTxt = lTxt;
          this.laserInfoEl.textContent = lTxt;
        }
      }
      this.smoothBeamDist += (this.tgtBeamDist - this.smoothBeamDist) * Math.min(1, dt * 24);
      this.laserBeam.scale.set(1, 1, this.smoothBeamDist);
      this.laserBeam.visible = this.equipAnim > 0.65;
      this.aimDot.position.set(0.048, 0.01, -0.232 - this.smoothBeamDist);
      this.aimDot.visible = this.equipAnim > 0.65 && !!this.aimHit;
    } else {
      this.laserBeam.visible = false;
      this.aimDot.visible = false;
    }

    if (this.designation && this.beacon.group.visible) {
      this.beacon.ring.scale.setScalar(0.92 + Math.sin(simTime * 5.2) * 0.16);
      this.beacon.diamond.rotation.y += dt * 2.4;
      this.beacon.diamond.position.y = 8.2 + Math.sin(simTime * 3.0) * 0.9;
    }

    this._updateMissions(dt, player);
    if (this.menuOpen) {
      this._uiTick = (this._uiTick || 0) + dt;
      if (this._uiTick >= 0.25) { this._uiTick = 0; this.refreshMenu(); }
    }
  }
}
