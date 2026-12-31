import * as THREE from 'three';
import { getTerrainHeight, getWalkHeight, SUPERBASE, SECTORS, SMALL_TOWNS, WORLD_HALF } from './world.js';

const SAVE_KEY = 'sector04_save_v1';
const _fwd = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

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

    this.binoActive = false;
    this.binoZoomIdx = 0;
    this.binoTick = 0;
    this.binoHit = null;
    this._lastBinoTxt = '';

    this.fobs = [];
    this.repairs = [];
    this.buildProps = [];
    this.k65Trucks = [];
    this.rallyMesh = null;

    this.chopper = {
      active: false, mode: 'airlift', phase: 'idle',
      x: SUPERBASE.helipadX, y: getWalkHeight(SUPERBASE.helipadX, SUPERBASE.helipadZ), z: SUPERBASE.helipadZ,
      yaw: 0, tx: 0, tz: 0, dzX: 0, dzZ: 0, timer: 0, rotorAngle: 0
    };

    this.dzMap = { cx: SUPERBASE.cx, cz: SUPERBASE.cz, half: 1400 };
    this._dzPtrs = new Map();
    this._dzDragMoved = false;
    this._dzPinch = 0;
    this._dzDown = { x: 0, y: 0 };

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

    const rg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.8, 6), this.matMetal); pole.position.y = 1.4;
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.06), new THREE.MeshBasicMaterial({ color: 0x62d682 })); flag.position.set(0.48, 2.5, 0);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.6), this.matCrate); pad.position.y = 0.06;
    rg.add(pole, flag, pad); rg.visible = false; this.scene.add(rg);
    this.rallyMesh = rg;

    this.chopperMesh = this._buildUh60Mesh();
    this.chopperMesh.root.visible = false;
    this.scene.add(this.chopperMesh.root);
  }

  _buildUh60Mesh() {
    const root = new THREE.Group();
    const matHull = new THREE.MeshPhongMaterial({ color: 0x3b4034, specular: 0x555c4e, shininess: 22 });
    const matDark = new THREE.MeshLambertMaterial({ color: 0x1b1e1b });
    const matGlass = new THREE.MeshPhongMaterial({ color: 0x1b333d, specular: 0xaad4e6, shininess: 95, transparent: true, opacity: 0.72 });
    const matStrut = new THREE.MeshLambertMaterial({ color: 0x484d48 });
    const matRed = new THREE.MeshBasicMaterial({ color: 0xff3030 });
    const matGrn = new THREE.MeshBasicMaterial({ color: 0x38e060 });

    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, p = root) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m;
    };

    add(new THREE.BoxGeometry(2.35, 1.85, 6.2), matHull, 0, 1.65, 0.2);
    add(new THREE.BoxGeometry(1.9, 0.55, 5.2), matHull, 0, 2.72, 0.4);
    add(new THREE.BoxGeometry(2.05, 1.35, 2.3), matHull, 0, 1.40, -3.9, 0.16, 0, 0);
    add(new THREE.ConeGeometry(0.95, 1.8, 8), matHull, 0, 1.25, -5.2, -Math.PI / 2);
    add(new THREE.BoxGeometry(1.88, 0.92, 0.14), matGlass, 0, 2.02, -3.55, -0.58, 0, 0);
    for (const sx of [-1.18, 1.18]) {
      add(new THREE.BoxGeometry(0.08, 0.78, 1.4), matGlass, sx, 1.85, -3.1);
      add(new THREE.BoxGeometry(0.08, 0.72, 1.8), matGlass, sx, 1.88, -0.8);
      add(new THREE.BoxGeometry(0.08, 0.85, 1.6), matDark, sx, 1.70, 1.2);
    }

    for (const sx of [-0.72, 0.72]) {
      add(new THREE.CylinderGeometry(0.42, 0.46, 3.2, 10), matHull, sx, 2.86, 0.3, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.15, 8), matDark, sx, 2.86, -1.32, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.34, 0.28, 0.45, 8), matDark, sx, 2.86, 2.0, Math.PI / 2);
    }

    add(new THREE.BoxGeometry(4.8, 0.16, 0.95), matHull, 0, 1.95, -0.45);
    for (const sx of [-2.05, 2.05]) {
      add(new THREE.CylinderGeometry(0.24, 0.24, 2.6, 8), matHull, sx, 1.58, -0.45, Math.PI / 2);
      add(new THREE.BoxGeometry(0.12, 0.34, 0.6), matStrut, sx, 1.82, -0.45);
    }
    add(new THREE.SphereGeometry(0.10, 6, 5), matRed, -2.48, 1.95, -0.45);
    add(new THREE.SphereGeometry(0.10, 6, 5), matGrn, 2.48, 1.95, -0.45);

    add(new THREE.BoxGeometry(0.68, 0.75, 6.2), matHull, 0, 1.98, 6.1);
    add(new THREE.BoxGeometry(0.28, 2.25, 1.35), matHull, 0, 2.85, 9.2, -0.32, 0, 0);
    add(new THREE.BoxGeometry(3.2, 0.14, 0.78), matHull, 0, 1.85, 8.95);

    for (const sx of [-1.28, 1.28]) {
      add(new THREE.BoxGeometry(0.12, 0.95, 0.14), matStrut, sx * 0.85, 0.72, -1.9, 0, 0, sx * 0.35);
      const w = add(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 10), matDark, sx, 0.36, -1.9);
      w.rotation.z = Math.PI / 2;
    }
    add(new THREE.BoxGeometry(0.10, 0.75, 0.12), matStrut, 0, 0.92, 8.6, 0.3, 0, 0);
    const tw = add(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 8), matDark, 0, 0.56, 8.7);
    tw.rotation.z = Math.PI / 2;

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 3.25, 0.1);
    add(new THREE.CylinderGeometry(0.26, 0.28, 0.38, 10), matDark, 0, -0.08, 0, 0, 0, 0, mainRotor);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.06, 0.42), matDark);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 13.8), matDark);
    mainRotor.add(b1, b2);
    root.add(mainRotor);

    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.38, 3.55, 9.45);
    const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.35, 0.24), matDark);
    const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 2.35), matDark);
    tailRotor.add(tb1, tb2);
    root.add(tailRotor);

    return { root, mainRotor, tailRotor };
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
    this.binoOv = ov; this.binoRead = read;
  }

  _buildQuickStrip() {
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
    this.btnIllum = mk('ILLUM', 'rgba(46,42,20,0.88)', '#ffe680', () => { const p = this._getPlayer(); if (this.onLaunchIllum) this.onLaunchIllum(p.x, p.y, p.z); });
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
      b.onclick = fn; return b;
    };

    grid.append(
      mkCard('DROP RALLY POINT (FREE)', 'Moves Squad Rally Tent to your feet. Respawn right at the front!', () => { this.dropRallyHere(); this.setLogOpen(false); }),
      mkCard('CALL K-65 TRUCK · $1,800', 'Spawns a loaded K-65 supply truck nearby & drives it straight to you!', () => { this.callK65Truck(); this.setLogOpen(false); }),
      mkCard('BUILD FOB TENT · $1,500', 'Persistent Spawn Point + map icon (50% off near K-65 Truck).', () => { this.buildStructure('fob'); this.setLogOpen(false); }),
      mkCard('BUILD SANDBAGS · $400', 'Drops real bullet-blocking cover wall right in front of you.', () => { this.buildStructure('sandbag'); this.setLogOpen(false); }),
      mkCard('BUILD AMMO CRATE · $600', 'Drops an infinite resupply crate anywhere on the map.', () => { this.buildStructure('ammo'); this.setLogOpen(false); }),
      mkCard('REPAIR STATION · $1,200', 'Repairs & refuels any nearby friendly tank, APC, or truck.', () => { this.buildStructure('repair'); this.setLogOpen(false); }),
      mkCard('CHOPPER AIRLIFT SQUAD', 'Calls a real UH-60 to fly your squads to ANY spot on the map!', () => { this.setLogOpen(false); this.openDropZonePicker('airlift'); }),
      mkCard('ANYWHERE EXFIL CHOPPER', 'UH-60 picks you up & drops you anywhere on the map!', () => { this.setLogOpen(false); this.requestExfilChopper(); })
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
  }

  _buildDropZoneModal() {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,14,0.93);z-index:36;display:none;flex-direction:column;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#e8f2ff;touch-action:none;';
    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:480px;background:rgba(20,24,20,0.98);border:1px solid #78c6ff;border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:7px;align-items:center;';

    const hdr = document.createElement('div');
    hdr.style.cssText = 'width:100%;display:flex;justify-content:space-between;align-items:center;font:bold 11px monospace;color:#82d8ff;';
    const title = document.createElement('span'); title.textContent = 'TAP TO CHOOSE DROP ZONE';
    const cls = document.createElement('button'); cls.textContent = 'RTB BASE';
    cls.style.cssText = 'background:#284258;border:1px solid #78c6ff;color:#fff;padding:5px 10px;border-radius:4px;font:bold 10px monospace;';
    cls.onclick = () => { this._commitDropZone(SUPERBASE.helipadX, SUPERBASE.helipadZ); };
    hdr.append(title, cls);

    const tools = document.createElement('div');
    tools.style.cssText = 'width:100%;display:flex;gap:5px;justify-content:center;';
    const mkT = (txt, fn) => {
      const b = document.createElement('button'); b.textContent = txt;
      b.style.cssText = 'flex:1;padding:6px;background:rgba(32,40,34,0.95);border:1px solid rgba(120,198,255,0.45);color:#e4f2ff;border-radius:4px;font:bold 10px monospace;';
      b.onclick = fn; return b;
    };
    tools.append(
      mkT('ZOOM +', () => { this.dzMap.half = Math.max(110, this.dzMap.half * 0.60); this._drawClearMap(this.dzCtx, 380, this.dzMap); }),
      mkT('ZOOM -', () => { this.dzMap.half = Math.min(WORLD_HALF, this.dzMap.half * 1.60); this._drawClearMap(this.dzCtx, 380, this.dzMap); }),
      mkT('ME', () => { const p = this._getPlayer(); this.dzMap.cx = p.x; this.dzMap.cz = p.z; this._drawClearMap(this.dzCtx, 380, this.dzMap); }),
      mkT('BASE', () => { this.dzMap.cx = SUPERBASE.cx; this.dzMap.cz = SUPERBASE.cz; this.dzMap.half = 420; this._drawClearMap(this.dzCtx, 380, this.dzMap); })
    );

    const cv = document.createElement('canvas'); cv.width = 380; cv.height = 360;
    cv.style.cssText = 'width:100%;max-width:380px;height:auto;aspect-ratio:380/360;border:1px solid rgba(120,198,255,0.5);border-radius:4px;background:#332c20;cursor:crosshair;touch-action:none;';

    const hint = document.createElement('div');
    hint.style.cssText = 'font:bold 9px monospace;color:#b8d4c8;text-align:center;';
    hint.textContent = 'DRAG TO PAN · PINCH OR ZOOM +/- · TAP ANYWHERE TO DROP';

    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); cv.setPointerCapture(e.pointerId);
      this._dzPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._dzPtrs.size === 1) { this._dzDragMoved = false; this._dzDown = { x: e.clientX, y: e.clientY }; }
      if (this._dzPtrs.size === 2) { const [a, b] = [...this._dzPtrs.values()]; this._dzPinch = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    cv.addEventListener('pointermove', e => {
      if (!this._dzPtrs.has(e.pointerId)) return; e.preventDefault(); e.stopPropagation();
      const prev = this._dzPtrs.get(e.pointerId); this._dzPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._dzPtrs.size === 1) {
        const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        if (Math.hypot(e.clientX - this._dzDown.x, e.clientY - this._dzDown.y) > 8) this._dzDragMoved = true;
        if (this._dzDragMoved) {
          const r = cv.getBoundingClientRect(), scale = cv.width / (this.dzMap.half * 2);
          this.dzMap.cx -= (dx * (cv.width / r.width)) / scale;
          this.dzMap.cz -= (dy * (cv.height / r.height)) / scale;
          this._drawClearMap(this.dzCtx, 380, this.dzMap);
        }
      } else if (this._dzPtrs.size === 2) {
        this._dzDragMoved = true;
        const [a, b] = [...this._dzPtrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this._dzPinch > 8 && d > 8) {
          this.dzMap.half = Math.max(110, Math.min(WORLD_HALF, this.dzMap.half * (this._dzPinch / d)));
          this._drawClearMap(this.dzCtx, 380, this.dzMap);
        }
        this._dzPinch = d;
      }
    });
    const endDzPtr = e => {
      if (!this._dzPtrs.has(e.pointerId)) return;
      const wasTap = this._dzPtrs.size === 1 && !this._dzDragMoved;
      this._dzPtrs.delete(e.pointerId);
      if (wasTap) {
        const r = cv.getBoundingClientRect();
        const mx = (e.clientX - r.left) * (cv.width / r.width), my = (e.clientY - r.top) * (cv.height / r.height);
        const scale = cv.width / (this.dzMap.half * 2);
        const wx = mx / scale + (this.dzMap.cx - this.dzMap.half);
        const wz = my / scale + (this.dzMap.cz - this.dzMap.half);
        this._commitDropZone(wx, wz);
      }
    };
    cv.addEventListener('pointerup', endDzPtr); cv.addEventListener('pointercancel', endDzPtr);
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      this.dzMap.half = Math.max(110, Math.min(WORLD_HALF, this.dzMap.half * (e.deltaY > 0 ? 1.25 : 0.78)));
      this._drawClearMap(this.dzCtx, 380, this.dzMap);
    }, { passive: false });

    card.append(hdr, tools, cv, hint);
    m.appendChild(card);
    document.body.appendChild(m);
    this.dzModal = m; this.dzCv = cv; this.dzCtx = cv.getContext('2d'); this.dzTitle = title;
  }

  _buildSpawnMapModal() {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,12,0.95);z-index:90;display:none;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#edf2e6;touch-action:none;';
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
    cv.style.cssText = 'width:270px;height:270px;border:1px solid rgba(120,240,144,0.45);border-radius:4px;background:#332c20;';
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
        const d = Math.hypot(mx - px, my - pz); if (d < bd) { bd = d; best = p; }
      }
      if (best) this._spawnAt(best);
    });

    row.append(cv, list); card.append(top, row); m.appendChild(card); document.body.appendChild(m);
    this.spawnModal = m; this.spawnCv = cv; this.spawnCtx = cv.getContext('2d'); this.spawnList = list;
  }

  _drawClearMap(ctx, W, view, spawnPts = null) {
    if (!ctx) return;
    const H = ctx.canvas.height;
    const half = Math.max(110, Math.min(WORLD_HALF, view.half)); view.half = half;
    const maxPan = Math.max(0, WORLD_HALF - half * 0.45);
    view.cx = Math.max(-maxPan, Math.min(maxPan, view.cx));
    view.cz = Math.max(-maxPan, Math.min(maxPan, view.cz));
    const scale = W / (half * 2);
    const toX = wx => (wx - (view.cx - half)) * scale, toZ = wz => (wz - (view.cz - half)) * scale;

    ctx.fillStyle = '#332c20'; ctx.fillRect(0, 0, W, H);
    const step = half > 1600 ? 1000 : (half > 600 ? 500 : (half > 250 ? 100 : 50));
    ctx.strokeStyle = 'rgba(220,206,174,0.14)'; ctx.lineWidth = 1;
    for (let gx = Math.floor((view.cx - half) / step) * step; gx <= view.cx + half; gx += step) { const px = toX(gx); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke(); }
    for (let gz = Math.floor((view.cz - half) / step) * step; gz <= view.cz + half; gz += step) { const pz = toZ(gz); ctx.beginPath(); ctx.moveTo(0, pz); ctx.lineTo(W, pz); ctx.stroke(); }

    if (half > 400) {
      ctx.fillStyle = 'rgba(138,118,86,0.38)';
      for (const s of SECTORS) { const r = s.isMajor ? 152 : (s.compact ? 68 : 96); ctx.fillRect(toX(s.x - r), toZ(s.z - r), r * 2 * scale, r * 2 * scale); }
    }

    if (this.world && this.world.riverCenterZ) {
      const rStep = half > 1200 ? 120 : 50;
      ctx.strokeStyle = '#5f8d9c'; ctx.lineWidth = Math.max(4, 32 * scale); ctx.beginPath();
      for (let wx = -WORLD_HALF; wx <= WORLD_HALF; wx += rStep) { const mx = toX(wx), mz = toZ(this.world.riverCenterZ(wx)); if (wx === -WORLD_HALF) ctx.moveTo(mx, mz); else ctx.lineTo(mx, mz); }
      ctx.stroke();
      ctx.strokeStyle = '#2d5868'; ctx.lineWidth = Math.max(2, 22 * scale); ctx.stroke();
    }

    const minX = view.cx - half - 25, maxX = view.cx + half + 25, minZ = view.cz - half - 25, maxZ = view.cz + half + 25;
    if (this.world && this.world.roads) {
      for (let i = 0; i < this.world.roads.length; i++) {
        const r = this.world.roads[i];
        if (Math.max(r[0], r[2]) < minX || Math.min(r[0], r[2]) > maxX || Math.max(r[1], r[3]) < minZ || Math.min(r[1], r[3]) > maxZ) continue;
        if (half > 900 && Math.abs(r[2] - r[0]) + Math.abs(r[3] - r[1]) < 190) continue;
        ctx.strokeStyle = r[5] ? '#888072' : '#9c8662'; ctx.lineWidth = Math.max(1.0, r[4] * 2 * scale);
        ctx.beginPath(); ctx.moveTo(toX(r[0]), toZ(r[1])); ctx.lineTo(toX(r[2]), toZ(r[3])); ctx.stroke();
      }
    }

    if (half <= 520 && this.world && this.world.mapBuildings) {
      for (let i = 0; i < this.world.mapBuildings.length; i++) {
        const b = this.world.mapBuildings[i];
        if (b.x + b.w < minX || b.x - b.w > maxX || b.z + b.d < minZ || b.z - b.d > maxZ) continue;
        ctx.fillStyle = b.kind === 1 ? '#5b7a94' : (b.kind === 2 ? '#4b7772' : '#c0ab86');
        ctx.fillRect(toX(b.x - b.w * 0.5), toZ(b.z - b.d * 0.5), Math.max(2, b.w * scale), Math.max(2, b.d * scale));
      }
    }

    const bx0 = toX(SUPERBASE.minX), bz0 = toZ(SUPERBASE.minZ);
    ctx.fillStyle = 'rgba(75,134,185,0.34)'; ctx.fillRect(bx0, bz0, (SUPERBASE.maxX - SUPERBASE.minX) * scale, (SUPERBASE.maxZ - SUPERBASE.minZ) * scale);
    ctx.strokeStyle = '#7bb4e0'; ctx.lineWidth = 1.4; ctx.strokeRect(bx0, bz0, (SUPERBASE.maxX - SUPERBASE.minX) * scale, (SUPERBASE.maxZ - SUPERBASE.minZ) * scale);
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(toX(SUPERBASE.cx - 145), toZ(SUPERBASE.cz - 45), 260 * scale, Math.max(1.8, 12 * scale));

    if (SMALL_TOWNS) {
      ctx.fillStyle = 'rgba(218,198,154,0.85)';
      for (let i = 0; i < SMALL_TOWNS.length; i++) {
        const t = SMALL_TOWNS[i]; if (t.x < minX || t.x > maxX || t.z < minZ || t.z > maxZ) continue;
        const tx = toX(t.x), tz = toZ(t.z); ctx.fillRect(tx - 2, tz - 2, 4, 4);
        if (half <= 1100) { ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText(t.name, tx, tz - 5); }
      }
    }

    for (const s of SECTORS) {
      const st = this.squad.secStates && this.squad.secStates.find(x => x.id === s.id);
      const sx = toX(s.x), sz = toZ(s.z);
      ctx.fillStyle = st && st.contested ? '#d9b44a' : (st && st.owner === 1 ? '#4b86b8' : '#a84236');
      ctx.beginPath(); ctx.arc(sx, sz, half > 1500 ? 4.2 : 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = s.isMajor ? '#ffe280' : '#f2ebda'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#f5efe0'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(half > 1500 ? s.id : `${s.id} ${s.name}`, sx, sz - (half > 1500 ? 6 : 9));
    }

    for (const f of this.fobs) { ctx.fillStyle = '#52a8e8'; ctx.fillRect(toX(f.x) - 4, toZ(f.z) - 4, 8, 8); }
    if (spawnPts) {
      for (const p of spawnPts) { ctx.strokeStyle = '#78f090'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(toX(p.x), toZ(p.z), 6.5, 0, Math.PI * 2); ctx.stroke(); }
    }
    const pl = this._getPlayer();
    ctx.save(); ctx.translate(toX(pl.x), toZ(pl.z)); ctx.rotate(-pl.yaw);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill(); ctx.restore();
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
    if (!this.binoActive) { this.camera.fov = 68; this.camera.updateProjectionMatrix(); }
  }

  setLogOpen(open) { this.logOpen = !!open; if (this.logModal) this.logModal.style.display = this.logOpen ? 'flex' : 'none'; }

  markBinoTarget() {
    if (!this.binoHit) { this.onToast('AIM AT GROUND OR BUILDING TO MARK'); return; }
    this.onSetWaypoint({ x: this.binoHit.x, z: this.binoHit.z, name: `BINO ${this.binoHit.brg}°` });
    this.onToast(`SPOTTED WP: ${this.binoHit.brg}° · ${this.binoHit.dist}m`);
  }

  dropRallyHere() {
    const p = this._getPlayer(); this.squad.setRallyPoint(p.x, p.z);
    if (this.rallyMesh) { this.rallyMesh.position.set(p.x, getWalkHeight(p.x, p.z), p.z); this.rallyMesh.visible = true; }
    this.onFeed('SQUAD RALLY POINT DEPLOYED', '#62d682'); this.saveProgress();
  }

  callK65Truck() {
    if (!this.economy.spend(1800, 'K-65 SUPPLY TRUCK')) return;
    const p = this._getPlayer(), sx = p.x - Math.cos(p.yaw) * 45 + (Math.random() - 0.5) * 14, sz = p.z + Math.sin(p.yaw) * 45 + (Math.random() - 0.5) * 14;
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 4.2), this.matTruck); bed.position.set(0, 1.35, 0.7);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.7), this.matTruck); cab.position.set(0, 1.35, -2.0);
    for (const wx of [-1.1, 1.1]) for (const wz of [-1.8, 0.4, 1.9]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 10), this.matDark); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.48, wz); g.add(w);
    }
    g.add(bed, cab); g.position.set(sx, getWalkHeight(sx, sz), sz); this.scene.add(g);
    this.k65Trucks.push({ group: g, x: sx, z: sz, tx: p.x + 5, tz: p.z + 5, arrived: false, spotAdded: false });
    this.onFeed('K-65 SUPPLY TRUCK EN ROUTE!', '#f0cf6c'); this.onToast('K-65 TRUCK INBOUND — DRIVING TO YOU');
  }

  _hasTruckNear(x, z) {
    for (const k of this.k65Trucks) if (Math.hypot(k.x - x, k.z - z) < 28) return true;
    if (this.vehicles && this.vehicles.active && this.vehicles.active.type === 'truck') return true;
    return false;
  }

  buildStructure(kind, atX = null, atZ = null, free = false) {
    const p = this._getPlayer(), bx = atX !== null ? atX : p.x - Math.sin(p.yaw) * 3.5, bz = atZ !== null ? atZ : p.z - Math.cos(p.yaw) * 3.5, by = getWalkHeight(bx, bz);
    const disc = this._hasTruckNear(p.x, p.z) ? 0.5 : 1.0, prices = { fob: 1500, sandbag: 400, ammo: 600, repair: 1200 };
    const cost = Math.round((prices[kind] || 600) * disc);
    if (!free && !this.economy.spend(cost, kind.toUpperCase())) return false;

    if (kind === 'fob') {
      const g = new THREE.Group(), base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 6.2), this.matTent); base.position.y = 1.2;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.4, 4), this.matTent); roof.rotation.y = Math.PI / 4; roof.position.y = 3.1;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.5, 6), this.matMetal); pole.position.set(2.8, 2.75, 0);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.06), new THREE.MeshBasicMaterial({ color: 0x4b9ae0 })); fl.position.set(3.35, 5.1, 0);
      g.add(base, roof, pole, fl); g.position.set(bx, by, bz); this.scene.add(g);
      this.fobs.push({ name: `FOB-${this.fobs.length + 1}`, x: bx, z: bz }); this.world.supplySpots.push([bx, bz]);
      this.onFeed(`BUILT ${this.fobs[this.fobs.length - 1].name}`, '#78c6ff');
    } else if (kind === 'sandbag') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 0.85), this.matSand); m.position.set(bx, by + 0.57, bz); m.rotation.y = p.yaw; this.scene.add(m);
      const sCol = { minX: bx - 1.8, maxX: bx + 1.8, minY: by, maxY: by + 1.2, origMinY: by, origMaxY: by + 1.2, minZ: bz - 1.2, maxZ: bz + 1.2, hard: false };
      if (this.world.arch && this.world.arch.registerCol) this.world.arch.registerCol(sCol);
      else this.world.colliders.push(sCol);
      this.buildProps.push({ kind, x: bx, z: bz });
    } else if (kind === 'ammo') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), this.matCrate); m.position.set(bx, by + 0.5, bz); this.scene.add(m);
      this.world.supplySpots.push([bx, bz]); this.buildProps.push({ kind, x: bx, z: bz });
    } else if (kind === 'repair') {
      const g = new THREE.Group(), pad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 4.2), this.matMetal); pad.position.y = 0.12;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.2), this.matCrate); box.position.set(1.6, 0.75, 0);
      g.add(pad, box); g.position.set(bx, by, bz); this.scene.add(g); this.repairs.push({ x: bx, z: bz });
    }
    if (!free) this.saveProgress();
    return true;
  }

  openDropZonePicker(mode = 'airlift') {
    this.chopper.mode = mode; this.dzOpen = true;
    const p = this._getPlayer();
    this.dzMap.cx = p.x; this.dzMap.cz = p.z; this.dzMap.half = 1100;
    this.dzTitle.textContent = mode === 'airlift' ? 'AIRLIFT: TAP SQUAD DZ' : 'EXFIL: TAP DROP ZONE';
    this._drawClearMap(this.dzCtx, 380, this.dzMap);
    this.dzModal.style.display = 'flex';
  }

  _commitDropZone(wx, wz) {
    this.dzOpen = false; this.dzModal.style.display = 'none';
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
      this.chopper.phase = 'transit'; this.chopper.tx = this.chopper.dzX; this.chopper.tz = this.chopper.dzZ;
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
    this.onFeed('UH-60 EXFIL INBOUND TO YOUR POS!', '#78c6ff');
    this.onToast('UH-60 BLACK HAWK SCRAMBLED — STAND BY');
  }

  isRidingChopper() {
    return this.chopper.active && this.chopper.mode === 'exfil' &&
      (this.chopper.phase === 'choose_dz' || this.chopper.phase === 'transit' || this.chopper.phase === 'dropoff');
  }

  _getSpawnPoints() {
    const pts = [{ label: 'SW SUPERBASE HQ', kind: 'BASE', x: SUPERBASE.spawnX, z: SUPERBASE.spawnZ }];
    if (this.squad.secStates) for (const st of this.squad.secStates) if (st.owner === 1) pts.push({ label: `SEC ${st.id} ${st.name}`, kind: 'CITY', x: st.x, z: st.z - 8 });
    for (const f of this.fobs) pts.push({ label: f.name, kind: 'FOB', x: f.x + 3, z: f.z });
    if (this.rallyMesh && this.rallyMesh.visible) pts.push({ label: 'SQUAD RALLY POINT', kind: 'RLY', x: this.squad.rallyPoint.x, z: this.squad.rallyPoint.z });
    return pts;
  }

  openSpawnMap(isKia = false) {
    this.spawnMapOpen = true; this._isKiaDeploy = isKia;
    const pts = this._getSpawnPoints();
    this._drawClearMap(this.spawnCtx, 270, { cx: 0, cz: 0, half: WORLD_HALF }, pts);
    this.spawnList.innerHTML = '';
    for (const p of pts) {
      const b = document.createElement('button');
      b.style.cssText = 'padding:7px 9px;background:rgba(24,34,26,0.94);border:1px solid rgba(120,240,144,0.45);border-radius:4px;color:#eaffea;font:bold 10px monospace;text-align:left;display:flex;justify-content:space-between;';
      b.innerHTML = `<span>${p.label}</span><span style="color:#78f090;">${p.kind}</span>`;
      b.onclick = () => this._spawnAt(p); this.spawnList.appendChild(b);
    }
    this.spawnModal.style.display = 'flex';
  }

  _spawnAt(pt) {
    this.spawnMapOpen = false; this.spawnModal.style.display = 'none';
    if (this.onDeployAt) this.onDeployAt(pt.x, pt.z, pt.label, this._isKiaDeploy);
  }

  saveProgress() {
    try {
      const data = {
        money: this.economy.money, ownedWeapons: [...this.economy.ownedWeapons],
        ownedAttachments: [...this.economy.ownedAttachments], ownedJets: [...this.economy.ownedJets],
        counts: this.tacticalGear.counts, armor: this.tacticalGear.armor,
        capturedIds: this.squad.secStates.filter(s => s.owner === 1).map(s => s.id),
        fobs: this.fobs, rally: this.rallyMesh && this.rallyMesh.visible ? this.squad.rallyPoint : null
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
      const d = JSON.parse(raw);
      if (typeof d.money === 'number') this.economy.money = d.money;
      if (Array.isArray(d.ownedWeapons)) this.economy.ownedWeapons = new Set(d.ownedWeapons);
      if (Array.isArray(d.ownedAttachments)) { this.economy.ownedAttachments = new Set(d.ownedAttachments); for (const a of d.ownedAttachments) this.tacticalGear.enableAttachment(a); }
      if (Array.isArray(d.ownedJets)) this.economy.ownedJets = new Set(d.ownedJets);
      if (d.counts) Object.assign(this.tacticalGear.counts, d.counts);
      if (typeof d.armor === 'number') this.tacticalGear.armor = d.armor;
      if (Array.isArray(d.capturedIds)) {
        for (let i = 0; i < this.squad.secStates.length; i++) {
          const st = this.squad.secStates[i];
          if (d.capturedIds.includes(st.id)) { st.owner = 1; st.capture = 1; this.economy.lastOwners.set(st.id, 1); this.squad._updateFlagVisual(i); }
        }
      }
      if (Array.isArray(d.fobs)) for (const f of d.fobs) this.buildStructure('fob', f.x, f.z, true);
      if (d.rally) { this.squad.rallyPoint = d.rally; this.rallyMesh.position.set(d.rally.x, getWalkHeight(d.rally.x, d.rally.z), d.rally.z); this.rallyMesh.visible = true; }
      this.economy.updateBadge(); this.tacticalGear.syncUi(); return true;
    } catch (_) { return false; }
  }

  wipeSave() { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} this.fobs = []; this.repairs = []; if (this.rallyMesh) this.rallyMesh.visible = false; }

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
    this.saveTimer += dt; if (this.saveTimer >= 30.0) { this.saveTimer = 0; this.saveProgress(); }

    for (let i = 0; i < this.k65Trucks.length; i++) {
      const k = this.k65Trucks[i]; if (k.arrived) continue;
      const dx = k.tx - k.x, dz = k.tz - k.z, d = Math.hypot(dx, dz);
      if (d < 5.5) { k.arrived = true; if (!k.spotAdded) { k.spotAdded = true; this.world.supplySpots.push([k.x, k.z]); } this.onToast('K-65 SUPPLY TRUCK ARRIVED — OPEN FOB/LOG FOR 50% OFF!'); }
      else { k.x += (dx / d) * 14 * dt; k.z += (dz / d) * 14 * dt; k.group.position.set(k.x, getWalkHeight(k.x, k.z), k.z); k.group.rotation.y = Math.atan2(-dx, -dz); }
    }

    // Fixed repair station using actual vehicle hull/eng/mob/fuel fields!
    if (this.vehicles && this.vehicles.active && this.repairs.length > 0) {
      const av = this.vehicles.active, sp = av.spec;
      for (const r of this.repairs) {
        if (Math.hypot(av.x - r.x, av.z - r.z) < 12) {
          if (av.hullHp < sp.hullMax) av.hullHp = Math.min(sp.hullMax, av.hullHp + 28 * dt);
          if (av.engHp < sp.engMax) av.engHp = Math.min(sp.engMax, av.engHp + 18 * dt);
          if (av.mobHp < sp.mobMax) av.mobHp = Math.min(sp.mobMax, av.mobHp + 18 * dt);
          if (av.fuel < sp.fuelMax) av.fuel = Math.min(sp.fuelMax, av.fuel + 16 * dt);
        }
      }
    }

    if (this.binoActive) {
      const tgtFov = this.binoZoomIdx === 1 ? 11 : 26;
      if (Math.abs(this.camera.fov - tgtFov) > 0.2) { this.camera.fov = tgtFov; this.camera.updateProjectionMatrix(); }
      this.binoTick += dt;
      if (this.binoTick >= 0.14) {
        this.binoTick = 0; this.camera.getWorldDirection(_fwd);
        const p0x = this.camera.position.x, p0y = this.camera.position.y, p0z = this.camera.position.z;
        const maxD = 2800;
        let bestDist = maxD, hx = p0x + _fwd.x * maxD, hy = p0y + _fwd.y * maxD, hz = p0z + _fwd.z * maxD, found = false;

        // 1. Stepped collider check capped at 320m (prevents 2800x2800m grid freeze!)
        if (!(_fwd.y > 0.25 && p0y > 38)) {
          const colMax = 320, segLen = 32;
          const cSteps = Math.ceil(colMax / segLen);
          for (let s = 0; s < cSteps; s++) {
            const d0 = s * segLen, d1 = Math.min(colMax, d0 + segLen);
            const ax = p0x + _fwd.x * d0, ay = p0y + _fwd.y * d0, az = p0z + _fwd.z * d0;
            const bx = p0x + _fwd.x * d1, by = p0y + _fwd.y * d1, bz = p0z + _fwd.z * d1;
            const cols = this.world.queryColliders ? this.world.queryColliders(ax, az, bx, bz) : this.world.colliders;
            let hitSeg = null, hitT = 2.0;
            if (cols) {
              for (let i = 0; i < cols.length; i++) {
                const c = cols[i];
                const r = rayAABB(ax, ay, az, bx, by, bz, c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ);
                if (r && r.t < hitT) { hitT = r.t; hitSeg = r; }
              }
            }
            if (hitSeg) { bestDist = d0 + (d1 - d0) * hitT; hx = hitSeg.x; hy = hitSeg.y; hz = hitSeg.z; found = true; break; }
            if (by <= getWalkHeight(bx, bz)) { bestDist = d1; hx = bx; hy = getWalkHeight(bx, bz); hz = bz; found = true; break; }
          }
        }

        // 2. Terrain-only long-range sweep beyond 320m (zero collider grid query!)
        if (!found && _fwd.y < 0.05) {
          for (let s = 4; s <= 28; s++) {
            const d = (s / 28) * maxD;
            const sx = p0x + _fwd.x * d, sy = p0y + _fwd.y * d, sz = p0z + _fwd.z * d;
            const gy = getWalkHeight(sx, sz);
            if (sy <= gy) { bestDist = d; hx = sx; hy = gy; hz = sz; found = true; break; }
          }
        }

        const brgDeg = Math.round(((-Math.atan2(-_fwd.x, -_fwd.z) * 180 / Math.PI) % 360 + 360) % 360);
        const brgStr = String(brgDeg).padStart(3, '0');
        let txt;
        if (found) {
          const dist = Math.round(bestDist);
          this.binoHit = { x: hx, y: hy, z: hz, dist, brg: brgStr };
          txt = `${this.binoZoomIdx ? '6.0x' : '2.6x'} · BRG ${brgStr}° · RNG ${dist}m`;
        } else {
          this.binoHit = null;
          txt = `${this.binoZoomIdx ? '6.0x' : '2.6x'} · BRG ${brgStr}° · SKY`;
        }
        if (this.binoRead && txt !== this._lastBinoTxt) {
          this._lastBinoTxt = txt;
          this.binoRead.textContent = txt;
        }
      }
    }

    const c = this.chopper;
    if (c.active) {
      c.rotorAngle += 20 * dt;
      this.chopperMesh.mainRotor.rotation.y = c.rotorAngle;
      this.chopperMesh.tailRotor.rotation.x = c.rotorAngle * 1.6;

      if (c.phase !== 'choose_dz') {
        const dx = c.tx - c.x, dz = c.tz - c.z, dist = Math.hypot(dx, dz);
        const cruiseAlt = getTerrainHeight(c.x, c.z) + (dist < 28 ? 4.2 : 34);
        c.y += (cruiseAlt - c.y) * Math.min(1, dt * 2.5);
        if (dist > 3.5) {
          const spd = dist > 50 ? 44 : Math.max(8, dist * 0.9);
          c.x += (dx / dist) * spd * dt; c.z += (dz / dist) * spd * dt;
          c.yaw = Math.atan2(-dx, -dz);
        } else {
          c.timer += dt;
          if (c.phase === 'pickup') {
            if (c.mode === 'airlift') {
              for (const u of this.squad.units) if (u.team === 0 && u.alive && !u.recruitable && !u.inVehicle) { u.root.visible = false; u.x = c.x; u.z = c.z; }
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
              for (const sq of this.squad.squads) if (sq.aliveCount > 0) { sq.order = 'HOLD'; sq.targetX = c.x; sq.targetZ = c.z; }
              this.onFeed('UH-60 AIRLIFT COMPLETE!', '#78f090');
            } else {
              player.x = c.x + 3; player.z = c.z; player.y = gy; player.vy = 0;
              this.onToast('TOUCHDOWN AT DROP ZONE!');
            }
            c.phase = 'rtb'; c.tx = SUPERBASE.helipadX; c.tz = SUPERBASE.helipadZ;
          } else if (c.phase === 'rtb') {
            c.active = false; c.phase = 'idle'; this.chopperMesh.root.visible = false;
            this.onToast('UH-60 RETURNED TO SUPERBASE');
          }
        }
      }

      this.chopperMesh.root.position.set(c.x, c.y, c.z);
      this.chopperMesh.root.rotation.set(0, c.yaw, 0);

      if (this.isRidingChopper()) {
        player.x = c.x; player.y = c.y; player.z = c.z;
        _v1.set(0, 6.2, 16.5).applyAxisAngle(_upAxis, c.yaw).add(this.chopperMesh.root.position);
        this.camera.position.copy(_v1);
        this.camera.lookAt(c.x, c.y + 1.4, c.z);
      }
    }
  }
}
