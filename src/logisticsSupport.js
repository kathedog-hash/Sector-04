import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SUPERBASE, SECTORS, WORLD_HALF } from './world.js';

const SAVE_KEY = 'sector04_save_v1';
const _fwd = new THREE.Vector3();
const _v1 = new THREE.Vector3();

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

export class LogisticsSupportSystem {
  constructor(opts) {
    this.scene = opts.scene;
    this.camera = opts.camera;
    this.world = opts.world;
    this.squad = opts.squad;
    this.vehicles = opts.vehicles;
    this.jets = opts.jets;
    this.economy = opts.economy;
    this.tacticalGear = opts.tacticalGear;
    this.airSupport = opts.airSupport;
    this.audio = opts.audio;
    this.onToast = opts.onToast || (() => {});
    this.onFeed = opts.onFeed || (() => {});
    this.onSetWaypoint = opts.onSetWaypoint || (() => {});

    // Binoculars state
    this.binoActive = false;
    this.binoZoomIdx = 0; // 0: 2.6x (26 deg), 1: 6x (11 deg)
    this.binoTick = 0;
    this.binoHit = null;

    // Logistics structures (FOB Tents, Sandbags, Ammo Crates, Repair Stations) + K-65 Trucks
    this.fobs = [];
    this.repairs = [];
    this.buildProps = [];
    this.k65Trucks = [];
    this.rallyMesh = null;

    // Lightweight cinematic AI Chopper (Airlift Squad OR Anywhere Exfil!)
    this.chopper = {
      active: false, mode: 'airlift', // 'airlift' | 'exfil'
      phase: 'idle', // 'pickup' | 'choose_dz' | 'transit' | 'dropoff' | 'rtb'
      x: SUPERBASE.helipadX, y: getWalkHeight(SUPERBASE.helipadX, SUPERBASE.helipadZ), z: SUPERBASE.helipadZ,
      yaw: 0, tx: 0, tz: 0, dzX: 0, dzZ: 0, timer: 0, rotorAngle: 0
    };

    this.logOpen = false;
    this.dzOpen = false;
    this.spawnMapOpen = false;
    this.saveTimer = 0;

    this._initAssets();
    this._buildBinoOverlay();
    this._buildLogisticsModal();
    this._buildDropZoneModal();
    this._buildSpawnMapModal();
    this._buildQuickStrip();
  }

  _initAssets() {
    this.matTent = new THREE.MeshLambertMaterial({ color: 0x565c42 });
    this.matSand = new THREE.MeshLambertMaterial({ color: 0x9b8c6c });
    this.matCrate = new THREE.MeshLambertMaterial({ color: 0x4b563c });
    this.matMetal = new THREE.MeshLambertMaterial({ color: 0x3b4045 });
    this.matTruck = new THREE.MeshLambertMaterial({ color: 0x5f6448 });
    this.matDark = new THREE.MeshLambertMaterial({ color: 0x1e201d });

    // Lightweight 3D Rally Point flag/tent marker
    const rg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.8, 6), this.matMetal);
    pole.position.y = 1.4;
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.06), new THREE.MeshBasicMaterial({ color: 0x62d682 }));
    flag.position.set(0.48, 2.5, 0);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.6), this.matCrate);
    pad.position.y = 0.06;
    rg.add(pole, flag, pad);
    rg.visible = false;
    this.scene.add(rg);
    this.rallyMesh = rg;

    // Lightweight Prop UH-60 Chopper (only 5 meshes = near-zero GPU cost!)
    const cg = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 8.8), new THREE.MeshLambertMaterial({ color: 0x383d34 }));
    hull.position.y = 1.65;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 2.2), new THREE.MeshLambertMaterial({ color: 0x262a28 }));
    nose.position.set(0, 1.45, -5.2);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 6.2), new THREE.MeshLambertMaterial({ color: 0x383d34 }));
    tail.position.set(0, 2.0, 6.8);
    const rotor = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.08, 0.36), this.matDark);
    rotor.position.set(0, 3.0, 0);
    const rotor2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 13.5), this.matDark);
    rotor2.position.set(0, 3.0, 0);
    const tRotor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.24), this.matDark);
    tRotor.position.set(0.45, 2.6, 9.6);
    cg.add(hull, nose, tail, rotor, rotor2, tRotor);
    cg.visible = false;
    this.scene.add(cg);
    this.chopperMesh = { root: cg, rotor, rotor2, tRotor };
  }

  _buildBinoOverlay() {
    const ov = document.createElement('div');
    ov.id = 'bino-overlay';
    ov.style.cssText = 'position:fixed;inset:0;display:none;pointer-events:none;z-index:21;font-family:monospace;color:#8ef5a8;background:radial-gradient(circle at 36% 50%,rgba(0,0,0,0) 24%,rgba(0,0,0,0.88) 46%),radial-gradient(circle at 64% 50%,rgba(0,0,0,0) 24%,rgba(0,0,0,0.88) 46%);';

    const ret = document.createElement('div');
    ret.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:150px;height:1px;background:rgba(142,245,168,0.65);';
    const retV = document.createElement('div');
    retV.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:1px;height:90px;background:rgba(142,245,168,0.65);';
    const read = document.createElement('div');
    read.style.cssText = 'position:absolute;left:50%;top:calc(50% + 56px);transform:translateX(-50%);background:rgba(10,16,12,0.82);border:1px solid rgba(142,245,168,0.5);padding:4px 10px;border-radius:4px;font:bold 11px monospace;white-space:nowrap;';
    read.textContent = '2.6x · BRG 000° · RNG ---';

    const btns = document.createElement('div');
    btns.style.cssText = 'position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(120px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px;pointer-events:auto;';
    const mk = (t, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.style.cssText = 'padding:9px 12px;background:rgba(16,28,20,0.9);border:1px solid #8ef5a8;color:#e6ffea;font:bold 10px monospace;border-radius:6px;touch-action:none;';
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      return b;
    };
    btns.append(
      mk('ZOOM 2.6x/6x', () => { this.binoZoomIdx ^= 1; this.onToast(this.binoZoomIdx ? 'BINOCULARS: 6.0x' : 'BINOCULARS: 2.6x'); }),
      mk('MARK WP', () => this.markBinoTarget()),
      mk('CLOSE', () => this.setBinoActive(false))
    );

    ov.append(ret, retV, read, btns);
    document.body.appendChild(ov);
    this.binoOv = ov;
    this.binoRead = read;
  }

  _buildQuickStrip() {
    // Compact left-side quick support buttons (placed cleanly below LSR/AIR SUP!)
    const wrap = document.createElement('div');
    wrap.id = 'log-quick-btns';
    wrap.style.cssText = 'position:fixed;left:max(12px,env(safe-area-inset-left));top:max(148px,calc(env(safe-area-inset-top) + 140px));display:none;flex-direction:column;gap:4px;z-index:16;pointer-events:auto;font-family:monospace;';

    const mk = (txt, bg, border, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
      b.style.cssText = `padding:5px 8px;background:${bg};border:1px solid ${border};color:#eef5ea;font:bold 9px monospace;border-radius:5px;touch-action:none;text-align:left;`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
      return b;
    };

    this.btnBino = mk('BINO', 'rgba(20,36,24,0.86)', '#78e090', () => this.setBinoActive(!this.binoActive));
    this.btnLog = mk('FOB/LOG', 'rgba(42,36,22,0.88)', '#d9ba6c', () => this.setLogOpen(!this.logOpen));
    this.btnIllum = mk('ILLUM', 'rgba(46,42,20,0.88)', '#ffe680', () => {
      const p = this._getPlayer();
      if (this.onLaunchIllum) this.onLaunchIllum(p.x, p.y, p.z);
    });
    this.btnExfil = mk('EXFIL', 'rgba(22,38,54,0.88)', '#78c6ff', () => this.requestExfilChopper());

    wrap.append(this.btnBino, this.btnLog, this.btnIllum, this.btnExfil);
    document.body.appendChild(wrap);
    this.quickWrap = wrap;
  }

  _buildLogisticsModal() {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,12,0.92);z-index:35;display:none;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#edf2e6;touch-action:none;';
    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:520px;background:rgba(18,22,18,0.97);border:1px solid #d9ba6c;border-radius:6px;padding:12px;display:flex;flex-direction:column;gap:8px;';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(217,186,108,0.3);padding-bottom:6px;';
    top.innerHTML = '<span style="font:bold 12px monospace;color:#f0cf6c;">LOGISTICS, FOB & CHOPPER OPS</span>';
    const xBtn = document.createElement('button'); xBtn.textContent = 'CLOSE';
    xBtn.style.cssText = 'background:#4c2824;border:1px solid #d49a86;color:#fff;padding:5px 12px;border-radius:4px;font:bold 10px monospace;';
    xBtn.onclick = () => this.setLogOpen(false);
    top.appendChild(xBtn);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:7px;';
    const mkCard = (title, desc, fn) => {
      const b = document.createElement('button');
      b.style.cssText = 'padding:9px;background:rgba(28,34,26,0.92);border:1px solid rgba(217,186,108,0.45);border-radius:5px;color:#f2f5ea;font:bold 10px monospace;text-align:left;line-height:1.35;';
      b.innerHTML = `<div style="color:#f0cf6c;">${title}</div><div style="font-weight:normal;font-size:9px;color:#bac6b2;margin-top:2px;">${desc}</div>`;
      b.onclick = fn;
      return b;
    };

    grid.append(
      mkCard('DROP RALLY POINT (FREE)', 'Moves Squad Rally Tent to your feet. Respawn right at the front!', () => { this.dropRallyHere(); this.setLogOpen(false); }),
      mkCard('CALL K-65 TRUCK · $1,800', 'Spawns a loaded K-65 supply truck nearby & drives it straight to you!', () => { this.callK65Truck(); this.setLogOpen(false); }),
      mkCard('BUILD FOB TENT · $1,500', 'Persistent Spawn Point + map icon (must be near K-65 or $1,500).', () => { this.buildStructure('fob'); this.setLogOpen(false); }),
      mkCard('BUILD SANDBAGS · $400', 'Drops real bullet-blocking cover wall right in front of you.', () => { this.buildStructure('sandbag'); this.setLogOpen(false); }),
      mkCard('BUILD AMMO CRATE · $600', 'Drops an infinite resupply crate anywhere on the map.', () => { this.buildStructure('ammo'); this.setLogOpen(false); }),
      mkCard('REPAIR STATION · $1,200', 'Repairs & refuels any nearby friendly tank, APC, or truck.', () => { this.buildStructure('repair'); this.setLogOpen(false); }),
      mkCard('CHOPPER AIRLIFT SQUAD', 'Calls a real UH-60 to fly your squads to ANY spot on the map!', () => { this.setLogOpen(false); this.openDropZonePicker('airlift'); }),
      mkCard('ANYWHERE EXFIL CHOPPER', 'Flies to pick you up & drops you anywhere on the map!', () => { this.setLogOpen(false); this.requestExfilChopper(); })
    );

    const bot = document.createElement('div');
    bot.style.cssText = 'display:flex;gap:8px;border-top:1px solid rgba(255,255,255,0.12);padding-top:6px;';
    const bSave = document.createElement('button'); bSave.textContent = 'SAVE GAME';
    bSave.style.cssText = 'flex:1;padding:8px;background:#26442c;border:1px solid #78f090;color:#e8ffe8;font:bold 10px monospace;border-radius:4px;';
    bSave.onclick = () => { this.saveProgress(); this.onToast('WAR PROGRESS SAVED LOCALLY'); };
    const bSpawn = document.createElement('button'); bSpawn.textContent = 'SPAWN ON MAP';
    bSpawn.style.cssText = 'flex:1;padding:8px;background:#22384c;border:1px solid #78c6ff;color:#e6f4ff;font:bold 10px monospace;border-radius:4px;';
    bSpawn.onclick = () => { this.setLogOpen(false); this.openSpawnMap(false); };
    const bReset = document.createElement('button'); bReset.textContent = 'NEW WAR';
    bReset.style.cssText = 'padding:8px 12px;background:#4c2622;border:1px solid #ff7868;color:#ffecec;font:bold 10px monospace;border-radius:4px;';
    bReset.onclick = () => { this.wipeSave(); this.setLogOpen(false); if (this.onNewWar) this.onNewWar(); };

    bot.append(bSave, bSpawn, bReset);
    card.append(top, grid, bot);
    m.appendChild(card);
    document.body.appendChild(m);
    this.logModal = m;
  }_buildDropZoneModal() {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,14,0.94);z-index:36;display:none;flex-direction:column;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#e8f2ff;touch-action:none;';
    const card = document.createElement('div');
    card.style.cssText = 'background:rgba(16,22,26,0.98);border:1px solid #78c6ff;border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:8px;align-items:center;';
    const hdr = document.createElement('div');
    hdr.style.cssText = 'width:100%;display:flex;justify-content:space-between;align-items:center;font:bold 11px monospace;color:#82d8ff;';
    const title = document.createElement('span'); title.textContent = 'TAP ANYWHERE FOR DROP ZONE';
    const cls = document.createElement('button'); cls.textContent = 'RTB BASE';
    cls.style.cssText = 'background:#284258;border:1px solid #78c6ff;color:#fff;padding:5px 10px;border-radius:4px;font:bold 10px monospace;';
    cls.onclick = () => { this._commitDropZone(SUPERBASE.helipadX, SUPERBASE.helipadZ); };
    hdr.append(title, cls);

    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300;
    cv.style.cssText = 'width:300px;height:300px;border:1px solid rgba(120,198,255,0.45);border-radius:4px;background:#26231b;cursor:crosshair;';
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const r = cv.getBoundingClientRect();
      const wx = ((e.clientX - r.left) / r.width) * 6000 - 3000;
      const wz = ((e.clientY - r.top) / r.height) * 6000 - 3000;
      this._commitDropZone(wx, wz);
    });
    card.append(hdr, cv);
    m.appendChild(card);
    document.body.appendChild(m);
    this.dzModal = m; this.dzCv = cv; this.dzCtx = cv.getContext('2d'); this.dzTitle = title;
  }

  _buildSpawnMapModal() {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,12,0.95);z-index:38;display:none;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#edf2e6;touch-action:none;';
    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:680px;background:rgba(18,22,18,0.98);border:1px solid #78f090;border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:8px;';
    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(120,240,144,0.3);padding-bottom:6px;';
    top.innerHTML = '<span style="font:bold 12px monospace;color:#78f090;">TACTICAL DEPLOY // TAP SPAWN POINT</span>';
    const cls = document.createElement('button'); cls.textContent = 'CLOSE';
    cls.style.cssText = 'background:#4c2824;border:1px solid #d49a86;color:#fff;padding:5px 12px;border-radius:4px;font:bold 10px monospace;';
    cls.onclick = () => { this.spawnMapOpen = false; m.style.display = 'none'; };
    top.appendChild(cls);

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:stretch;justify-content:center;';
    const cv = document.createElement('canvas'); cv.width = 270; cv.height = 270;
    cv.style.cssText = 'width:270px;height:270px;border:1px solid rgba(120,240,144,0.45);border-radius:4px;background:#252118;';
    const list = document.createElement('div');
    list.style.cssText = 'flex:1;min-width:210px;max-height:270px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;';

    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const r = cv.getBoundingClientRect();
      const mx = (e.clientX - r.left) * (cv.width / r.width), my = (e.clientY - r.top) * (cv.height / r.height);
      const pts = this._getSpawnPoints();
      let best = null, bd = 26;
      for (const p of pts) {
        const px = ((p.x + 3000) / 6000) * 270, pz = ((p.z + 3000) / 6000) * 270;
        const d = Math.hypot(mx - px, my - pz);
        if (d < bd) { bd = d; best = p; }
      }
      if (best) this._spawnAt(best);
    });

    row.append(cv, list);
    card.append(top, row);
    m.appendChild(card);
    document.body.appendChild(m);
    this.spawnModal = m; this.spawnCv = cv; this.spawnCtx = cv.getContext('2d'); this.spawnList = list;
  }

  _getPlayer() { return this.getPlayer ? this.getPlayer() : { x: 0, y: 0, z: 0, yaw: 0 }; }

  setHudVisible(vis) {
    if (this.quickWrap) this.quickWrap.style.display = vis ? 'flex' : 'none';
    if (!vis && this.binoActive) this.setBinoActive(false);
  }

  setBinoActive(on) {
    this.binoActive = !!on;
    if (this.binoOv) this.binoOv.style.display = this.binoActive ? 'block' : 'none';
    if (this.btnBino) this.btnBino.style.background = this.binoActive ? 'rgba(42,96,52,0.95)' : 'rgba(20,36,24,0.86)';
    if (!this.binoActive) {
      this.camera.fov = 68;
      this.camera.updateProjectionMatrix();
    }
  }

  setLogOpen(open) {
    this.logOpen = !!open;
    if (this.logModal) this.logModal.style.display = this.logOpen ? 'flex' : 'none';
  }

  markBinoTarget() {
    if (!this.binoHit) { this.onToast('AIM AT GROUND OR BUILDING TO MARK'); return; }
    this.onSetWaypoint({ x: this.binoHit.x, z: this.binoHit.z, name: `BINO ${this.binoHit.brg}°` });
    this.onToast(`SPOTTED WP: ${this.binoHit.brg}° · ${this.binoHit.dist}m`);
  }

  dropRallyHere() {
    const p = this._getPlayer();
    this.squad.setRallyPoint(p.x, p.z);
    if (this.rallyMesh) {
      this.rallyMesh.position.set(p.x, getWalkHeight(p.x, p.z), p.z);
      this.rallyMesh.visible = true;
    }
    this.onFeed('SQUAD RALLY POINT DEPLOYED', '#62d682');
    this.saveProgress();
  }

  callK65Truck() {
    if (!this.economy.spend(1800, 'K-65 SUPPLY TRUCK')) return;
    const p = this._getPlayer();
    const sx = p.x - Math.cos(p.yaw) * 45 + (Math.random() - 0.5) * 14;
    const sz = p.z + Math.sin(p.yaw) * 45 + (Math.random() - 0.5) * 14;
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 4.2), this.matTruck); bed.position.set(0, 1.35, 0.7);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.7), this.matTruck); cab.position.set(0, 1.35, -2.0);
    for (const wx of [-1.1, 1.1]) for (const wz of [-1.8, 0.4, 1.9]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 10), this.matDark);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.48, wz); g.add(w);
    }
    g.add(bed, cab);
    g.position.set(sx, getWalkHeight(sx, sz), sz);
    this.scene.add(g);
    this.k65Trucks.push({ group: g, x: sx, z: sz, tx: p.x + 5, tz: p.z + 5, arrived: false, spotAdded: false });
    this.onFeed('K-65 SUPPLY TRUCK EN ROUTE!', '#f0cf6c');
    this.onToast('K-65 TRUCK INBOUND — DRIVING TO YOUR POSITION');
  }

  _hasTruckNear(x, z) {
    for (const k of this.k65Trucks) if (Math.hypot(k.x - x, k.z - z) < 28) return true;
    if (this.vehicles && this.vehicles.active && this.vehicles.active.type === 'truck') return true;
    return false;
  }

  buildStructure(kind, atX = null, atZ = null, free = false) {
    const p = this._getPlayer();
    const bx = atX !== null ? atX : p.x - Math.sin(p.yaw) * 3.5;
    const bz = atZ !== null ? atZ : p.z - Math.cos(p.yaw) * 3.5;
    const by = getWalkHeight(bx, bz);
    const nearTruck = this._hasTruckNear(p.x, p.z);
    const disc = nearTruck ? 0.5 : 1.0;

    const prices = { fob: 1500, sandbag: 400, ammo: 600, repair: 1200 };
    const cost = Math.round((prices[kind] || 600) * disc);
    if (!free && !this.economy.spend(cost, kind.toUpperCase())) return false;

    if (kind === 'fob') {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 6.2), this.matTent); base.position.y = 1.2;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.4, 4), this.matTent); roof.rotation.y = Math.PI / 4; roof.position.y = 3.1;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.5, 6), this.matMetal); pole.position.set(2.8, 2.75, 0);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.06), new THREE.MeshBasicMaterial({ color: 0x4b9ae0 })); fl.position.set(3.35, 5.1, 0);
      g.add(base, roof, pole, fl); g.position.set(bx, by, bz); this.scene.add(g);
      this.fobs.push({ name: `FOB-${this.fobs.length + 1}`, x: bx, z: bz });
      this.world.supplySpots.push([bx, bz]);
      this.onFeed(`BUILT ${this.fobs[this.fobs.length - 1].name}`, '#78c6ff');
    } else if (kind === 'sandbag') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 0.85), this.matSand);
      m.position.set(bx, by + 0.57, bz); m.rotation.y = p.yaw; this.scene.add(m);
      this.world.colliders.push({ minX: bx - 1.8, maxX: bx + 1.8, minY: by, maxY: by + 1.2, minZ: bz - 1.2, maxZ: bz + 1.2, hard: false });
      this.buildProps.push({ kind, x: bx, z: bz });
    } else if (kind === 'ammo') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), this.matCrate);
      m.position.set(bx, by + 0.5, bz); this.scene.add(m);
      this.world.supplySpots.push([bx, bz]);
      this.buildProps.push({ kind, x: bx, z: bz });
    } else if (kind === 'repair') {
      const g = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 4.2), this.matMetal); pad.position.y = 0.12;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.2), this.matCrate); box.position.set(1.6, 0.75, 0);
      g.add(pad, box); g.position.set(bx, by, bz); this.scene.add(g);
      this.repairs.push({ x: bx, z: bz });
    }
    if (!free) this.saveProgress();
    return true;
  }

  // --- CINEMATIC AI SQUAD AIRLIFT & ANYWHERE EXFIL CHOPPER ---
  openDropZonePicker(mode = 'airlift') {
    this.chopper.mode = mode;
    this.dzOpen = true;
    this.dzTitle.textContent = mode === 'airlift' ? 'AIRLIFT: TAP MAP FOR SQUAD DZ' : 'EXFIL: TAP ANYWHERE FOR DROP ZONE';
    this._drawMiniMap(this.dzCtx, 300);
    this.dzModal.style.display = 'flex';
  }

  _commitDropZone(wx, wz) {
    this.dzOpen = false;
    this.dzModal.style.display = 'none';
    this.chopper.dzX = Math.max(-2800, Math.min(2800, wx));
    this.chopper.dzZ = Math.max(-2800, Math.min(2800, wz));

    if (this.chopper.mode === 'airlift') {
      const sq = this.squad.squads.find(s => s.aliveCount > 0);
      if (!sq) { this.onToast('NO ALIVE SQUAD TO AIRLIFT'); return; }
      this.chopper.active = true; this.chopper.phase = 'pickup';
      this.chopper.x = SUPERBASE.helipadX; this.chopper.z = SUPERBASE.helipadZ;
      this.chopper.y = getWalkHeight(this.chopper.x, this.chopper.z) + 28;
      this.chopper.tx = sq.centerX; this.chopper.tz = sq.centerZ;
      this.chopperMesh.root.visible = true;
      this.onFeed('UH-60 AIRLIFT DISPATCHED TO SQUAD!', '#78c6ff');
      this.onToast('UH-60 INBOUND TO PICK UP YOUR SQUAD');
    } else {
      this.chopper.phase = 'transit';
      this.chopper.tx = this.chopper.dzX; this.chopper.tz = this.chopper.dzZ;
      this.onToast('UH-60 EN ROUTE TO CHOSEN DROP ZONE!');
    }
  }

  requestExfilChopper() {
    if (this.chopper.active) { this.onToast('CHOPPER ALREADY ON MISSION'); return; }
    const p = this._getPlayer();
    this.chopper.active = true; this.chopper.mode = 'exfil'; this.chopper.phase = 'pickup';
    this.chopper.x = SUPERBASE.helipadX; this.chopper.z = SUPERBASE.helipadZ;
    this.chopper.y = getWalkHeight(this.chopper.x, this.chopper.z) + 32;
    this.chopper.tx = p.x; this.chopper.tz = p.z;
    this.chopperMesh.root.visible = true;
    this.onFeed('EXFIL CHOPPER INBOUND TO YOUR POS!', '#78c6ff');
    this.onToast('EXFIL UH-60 SCRAMBLED — STAND BY FOR PICKUP');
  }

  isRidingChopper() {
    return this.chopper.active && this.chopper.mode === 'exfil' &&
      (this.chopper.phase === 'choose_dz' || this.chopper.phase === 'transit' || this.chopper.phase === 'dropoff');
  }

  // --- SPAWN-ON-MAP + LOCAL SAVE ---
  _getSpawnPoints() {
    const pts = [{ label: 'SW SUPERBASE HQ', kind: 'BASE', x: SUPERBASE.spawnX, z: SUPERBASE.spawnZ }];
    if (this.squad.secStates) {
      for (const st of this.squad.secStates) {
        if (st.owner === 1) pts.push({ label: `SEC ${st.id} ${st.name}`, kind: 'CITY', x: st.x, z: st.z - 8 });
      }
    }
    for (const f of this.fobs) pts.push({ label: f.name, kind: 'FOB', x: f.x + 3, z: f.z });
    if (this.rallyMesh && this.rallyMesh.visible) {
      pts.push({ label: 'SQUAD RALLY POINT', kind: 'RLY', x: this.squad.rallyPoint.x, z: this.squad.rallyPoint.z });
    }
    return pts;
  }

  openSpawnMap(isKia = false) {
    this.spawnMapOpen = true;
    this._isKiaDeploy = isKia;
    const pts = this._getSpawnPoints();
    this._drawMiniMap(this.spawnCtx, 270, pts);
    this.spawnList.innerHTML = '';
    for (const p of pts) {
      const b = document.createElement('button');
      b.style.cssText = 'padding:7px 9px;background:rgba(24,34,26,0.94);border:1px solid rgba(120,240,144,0.45);border-radius:4px;color:#eaffea;font:bold 10px monospace;text-align:left;display:flex;justify-content:space-between;';
      b.innerHTML = `<span>${p.label}</span><span style="color:#78f090;">${p.kind}</span>`;
      b.onclick = () => this._spawnAt(p);
      this.spawnList.appendChild(b);
    }
    this.spawnModal.style.display = 'flex';
  }

  _spawnAt(pt) {
    this.spawnMapOpen = false;
    this.spawnModal.style.display = 'none';
    if (this.onDeployAt) this.onDeployAt(pt.x, pt.z, pt.label, this._isKiaDeploy);
  }

  _drawMiniMap(ctx, size, spawnPts = null) {
    if (!ctx) return;
    const toX = wx => ((wx + 3000) / 6000) * size, toZ = wz => ((wz + 3000) / 6000) * size;
    ctx.fillStyle = '#29241b'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(220,210,180,0.1)'; ctx.lineWidth = 1;
    for (let g = size / 6; g < size; g += size / 6) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(size, g); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(72,130,185,0.5)'; ctx.fillRect(toX(SUPERBASE.minX), toZ(SUPERBASE.minZ), 14, 10);
    for (const s of SECTORS) {
      const st = this.squad.secStates && this.squad.secStates.find(x => x.id === s.id);
      ctx.fillStyle = st && st.owner === 1 ? '#4b9ae0' : '#a84236';
      ctx.beginPath(); ctx.arc(toX(s.x), toZ(s.z), 3.2, 0, Math.PI * 2); ctx.fill();
    }
    if (spawnPts) {
      for (const p of spawnPts) {
        ctx.strokeStyle = '#78f090'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(toX(p.x), toZ(p.z), 5.5, 0, Math.PI * 2); ctx.stroke();
      }
    }
    const pl = this._getPlayer();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(toX(pl.x), toZ(pl.z), 3.5, 0, Math.PI * 2); ctx.fill();
  }

  saveProgress() {
    try {
      const data = {
        money: this.economy.money,
        ownedWeapons: [...this.economy.ownedWeapons],
        ownedAttachments: [...this.economy.ownedAttachments],
        ownedJets: [...this.economy.ownedJets],
        counts: this.tacticalGear.counts,
        armor: this.tacticalGear.armor,
        capturedIds: this.squad.secStates.filter(s => s.owner === 1).map(s => s.id),
        fobs: this.fobs,
        rally: this.rallyMesh && this.rallyMesh.visible ? this.squad.rallyPoint : null
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (typeof d.money === 'number') this.economy.money = d.money;
      if (Array.isArray(d.ownedWeapons)) this.economy.ownedWeapons = new Set(d.ownedWeapons);
      if (Array.isArray(d.ownedAttachments)) {
        this.economy.ownedAttachments = new Set(d.ownedAttachments);
        for (const a of d.ownedAttachments) this.tacticalGear.enableAttachment(a);
      }
      if (Array.isArray(d.ownedJets)) this.economy.ownedJets = new Set(d.ownedJets);
      if (d.counts) Object.assign(this.tacticalGear.counts, d.counts);
      if (typeof d.armor === 'number') this.tacticalGear.armor = d.armor;
      if (Array.isArray(d.capturedIds)) {
        for (let i = 0; i < this.squad.secStates.length; i++) {
          const st = this.squad.secStates[i];
          if (d.capturedIds.includes(st.id)) {
            st.owner = 1; st.capture = 1;
            this.economy.lastOwners.set(st.id, 1);
            this.squad._updateFlagVisual(i);
          }
        }
      }
      if (Array.isArray(d.fobs)) for (const f of d.fobs) this.buildStructure('fob', f.x, f.z, true);
      if (d.rally) {
        this.squad.rallyPoint = d.rally;
        this.rallyMesh.position.set(d.rally.x, getWalkHeight(d.rally.x, d.rally.z), d.rally.z);
        this.rallyMesh.visible = true;
      }
      this.economy.updateBadge();
      this.tacticalGear.syncUi();
      return true;
    } catch (_) { return false; }
  }

  wipeSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    this.fobs = []; this.repairs = [];
    if (this.rallyMesh) this.rallyMesh.visible = false;
  }

  drawOnMap(ctx, toMapX, toMapZ) {
    for (const f of this.fobs) {
      const fx = toMapX(f.x), fz = toMapZ(f.z);
      ctx.fillStyle = '#52a8e8'; ctx.fillRect(fx - 4, fz - 4, 8, 8);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(fx - 4, fz - 4, 8, 8);
    }
    if (this.chopper.active) {
      const cx = toMapX(this.chopper.x), cz = toMapZ(this.chopper.z);
      ctx.fillStyle = '#78e6ff'; ctx.beginPath(); ctx.arc(cx, cz, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  update(dt, player) {
    // Auto-save every 12s
    this.saveTimer += dt;
    if (this.saveTimer >= 12.0) { this.saveTimer = 0; this.saveProgress(); }

    // K-65 Supply Truck drive to player
    for (let i = 0; i < this.k65Trucks.length; i++) {
      const k = this.k65Trucks[i];
      if (k.arrived) continue;
      const dx = k.tx - k.x, dz = k.tz - k.z, d = Math.hypot(dx, dz);
      if (d < 5.5) {
        k.arrived = true;
        if (!k.spotAdded) { k.spotAdded = true; this.world.supplySpots.push([k.x, k.z]); }
        this.onToast('K-65 SUPPLY TRUCK ARRIVED — OPEN FOB/LOG FOR 50% OFF!');
      } else {
        k.x += (dx / d) * 14 * dt; k.z += (dz / d) * 14 * dt;
        k.group.position.set(k.x, getWalkHeight(k.x, k.z), k.z);
        k.group.rotation.y = Math.atan2(-dx, -dz);
      }
    }

    // Repair Stations heal nearby active vehicle
    if (this.vehicles && this.vehicles.active) {
      const av = this.vehicles.active;
      for (const r of this.repairs) {
        if (Math.hypot(av.x - r.x, av.z - r.z) < 12 && av.hp < av.spec.hpMax) {
          av.hp = Math.min(av.spec.hpMax, av.hp + 15 * dt);
        }
      }
    }

    // Binoculars Optical Zoom + Long-Range Bearing & Distance Finder
    if (this.binoActive) {
      const tgtFov = this.binoZoomIdx === 1 ? 11 : 26;
      if (Math.abs(this.camera.fov - tgtFov) > 0.2) {
        this.camera.fov = tgtFov; this.camera.updateProjectionMatrix();
      }
      this.binoTick += dt;
      if (this.binoTick >= 0.14) {
        this.binoTick = 0;
        this.camera.getWorldDirection(_fwd);
        const p0x = this.camera.position.x, p0y = this.camera.position.y, p0z = this.camera.position.z;
        const maxD = 2800;
        let bestT = 1.0, hx = p0x + _fwd.x * maxD, hy = p0y + _fwd.y * maxD, hz = p0z + _fwd.z * maxD, found = false;
        const cols = this.world.queryColliders ? this.world.queryColliders(p0x, p0z, hx, hz) : this.world.colliders;
        if (cols) {
          for (let i = 0; i < cols.length; i++) {
            const r = rayAABB(p0x, p0y, p0z, hx, hy, hz, cols[i].minX, cols[i].maxX, cols[i].minY, cols[i].maxY, cols[i].minZ, cols[i].maxZ);
            if (r && r.t < bestT) { bestT = r.t; hx = r.x; hy = r.y; hz = r.z; found = true; }
          }
        }
        if (_fwd.y < 0.05) {
          for (let s = 1; s <= 40; s++) {
            const t = (s / 40) * bestT, sx = p0x + _fwd.x * maxD * t, sy = p0y + _fwd.y * maxD * t, sz = p0z + _fwd.z * maxD * t;
            if (sy <= getWalkHeight(sx, sz)) { hx = sx; hy = getWalkHeight(sx, sz); hz = sz; found = true; break; }
          }
        }
        const brgDeg = Math.round(((-Math.atan2(-_fwd.x, -_fwd.z) * 180 / Math.PI) % 360 + 360) % 360);
        const brgStr = String(brgDeg).padStart(3, '0');
        if (found) {
          const dist = Math.round(Math.hypot(hx - p0x, hy - p0y, hz - p0z));
          this.binoHit = { x: hx, y: hy, z: hz, dist, brg: brgStr };
          this.binoRead.textContent = `${this.binoZoomIdx ? '6.0x' : '2.6x'} · BRG ${brgStr}° · RNG ${dist}m`;
        } else {
          this.binoHit = null;
          this.binoRead.textContent = `${this.binoZoomIdx ? '6.0x' : '2.6x'} · BRG ${brgStr}° · SKY`;
        }
      }
    }

    // Cinematic Lightweight AI Chopper State Machine
    const c = this.chopper;
    if (c.active) {
      c.rotorAngle += 18 * dt;
      this.chopperMesh.rotor.rotation.y = c.rotorAngle;
      this.chopperMesh.rotor2.rotation.y = c.rotorAngle;
      this.chopperMesh.tRotor.rotation.x = c.rotorAngle * 1.4;

      if (c.phase !== 'choose_dz') {
        const dx = c.tx - c.x, dz = c.tz - c.z, dist = Math.hypot(dx, dz);
        const cruiseAlt = getTerrainHeight(c.x, c.z) + (dist < 28 ? 4.5 : 34);
        c.y += (cruiseAlt - c.y) * Math.min(1, dt * 2.5);
        if (dist > 3.5) {
          const spd = dist > 50 ? 44 : Math.max(8, dist * 0.9);
          c.x += (dx / dist) * spd * dt; c.z += (dz / dist) * spd * dt;
          c.yaw = Math.atan2(-dx, -dz);
        } else {
          c.timer += dt;
          if (c.phase === 'pickup') {
            if (c.mode === 'airlift') {
              // Pick up friendly squads smoothly
              for (const u of this.squad.units) {
                if (u.team === 0 && u.alive && !u.recruitable && !u.inVehicle) {
                  u.root.visible = false; u.x = c.x; u.z = c.z;
                }
              }
              c.phase = 'transit'; c.tx = c.dzX; c.tz = c.dzZ; c.timer = 0;
              this.onToast('SQUAD ABOARD UH-60 — FLYING TO DROP ZONE!');
            } else {
              c.phase = 'choose_dz'; c.timer = 0;
              this.openDropZonePicker('exfil');
            }
          } else if (c.phase === 'transit') {
            c.phase = 'dropoff'; c.timer = 0;
          } else if (c.phase === 'dropoff') {
            const gy = getWalkHeight(c.x, c.z);
            if (c.mode === 'airlift') {
              let k = 0;
              for (const u of this.squad.units) {
                if (u.team === 0 && u.alive && !u.recruitable) {
                  const a = (k++ / 4) * Math.PI * 2;
                  u.x = c.x + Math.cos(a) * 3.5; u.z = c.z + Math.sin(a) * 3.5;
                  u.y = gy; u.holdX = u.x; u.holdZ = u.z; u.goalX = u.x; u.goalZ = u.z;
                  u.root.visible = true; u.root.position.set(u.x, u.y, u.z);
                }
              }
              for (const sq of this.squad.squads) { if (sq.aliveCount > 0) { sq.order = 'HOLD'; sq.targetX = c.x; sq.targetZ = c.z; } }
              this.onFeed('UH-60 AIRLIFT COMPLETE!', '#78f090');
            } else {
              player.x = c.x + 3; player.z = c.z; player.y = gy; player.vy = 0;
              this.onToast('TOUCHDOWN AT DROP ZONE!');
            }
            c.phase = 'rtb'; c.tx = SUPERBASE.helipadX; c.tz = SUPERBASE.helipadZ;
          } else if (c.phase === 'rtb') {
            c.active = false; c.phase = 'idle';
            this.chopperMesh.root.visible = false;
            this.onToast('CHOPPER RETURNED TO SUPERBASE');
          }
        }
      }

      this.chopperMesh.root.position.set(c.x, c.y, c.z);
      this.chopperMesh.root.rotation.set(0, c.yaw, 0);

      // Cinematic Exfil Ride Camera!
      if (this.isRidingChopper()) {
        player.x = c.x; player.y = c.y; player.z = c.z;
        _v1.set(0, 5.5, 15).applyAxisAngle(new THREE.Vector3(0, 1, 0), c.yaw).add(this.chopperMesh.root.position);
        this.camera.position.copy(_v1);
        this.camera.lookAt(c.x, c.y + 1.2, c.z);
      }
    }
  }
}  
