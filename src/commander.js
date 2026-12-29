// Unified MilSim Army Command & Conflict-of-Nations-Style War Map
// Reads live 3D world objects directly (zero duplicated state / zero desync).

export class CommanderSystem {
  constructor(deps) {
    this.world = deps.world;
    this.squad = deps.squad;
    this.vehicles = deps.vehicles;
    this.blackhawk = deps.blackhawk;
    this.player = deps.player;
    this.WORLD_HALF = deps.WORLD_HALF;
    this.SUPERBASE = deps.SUPERBASE;
    this.SECTORS = deps.SECTORS;
    this.onToast = deps.onToast;
    this.onRadio = deps.onRadio;
    this.getSmoke = deps.getSmoke;
    this.setCustomWp = deps.setCustomWp;

    this.open = false;
    this.half = 1800;
    this.cx = deps.SUPERBASE.cx;
    this.cz = deps.SUPERBASE.cz;
    this.selectedSquadId = null;
    this.actionMode = null; // null | 'MOVE' | 'DEFEND' | 'SECURE' | 'RALLY' | 'EXTRACT' | 'REINFORCE_PT'
    this._lastDraw = 0;

    // Map DOM Elements
    this.modal = document.getElementById('cmd-modal');
    this.canvas = document.getElementById('cmd-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.hudBadge = document.getElementById('cmd-hud-status');
    this.modeBanner = document.getElementById('cmd-mode-banner');
    this.squadListEl = document.getElementById('cmd-squad-list');
    this.detailEl = document.getElementById('cmd-squad-detail');
    this.globalInfoEl = document.getElementById('cmd-global-info');
    this.btnReinforce = document.getElementById('cmd-btn-reinforce');
    this.btnHeli = document.getElementById('cmd-btn-heli');
    this.btnExtractGo = document.getElementById('cmd-btn-extract-go');

    this._ptrs = new Map();
    this._dragMoved = false;
    this._lastPinch = 0;
    this._downPt = { x: 0, y: 0 };

    if (this.canvas) this._bindEvents();
  }

  _bindEvents() {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
    };

    bind('cmd-close', () => this.setOpen(false));
    bind('cmd-zoom-in', () => { this.half = Math.max(110, this.half * 0.62); this.draw(true); });
    bind('cmd-zoom-out', () => { this.half = Math.min(this.WORLD_HALF, this.half * 1.6); this.draw(true); });
    bind('cmd-center-me', () => { this.cx = this.player.x; this.cz = this.player.z; this.draw(true); });
    bind('cmd-center-base', () => { this.cx = this.SUPERBASE.cx; this.cz = this.SUPERBASE.cz; this.half = 420; this.draw(true); });

    // Order buttons for selected squad
    bind('cmd-ord-move', () => this._enterMode('MOVE', 'TAP MAP LOCATION TO MOVE SQUAD'));
    bind('cmd-ord-defend', () => this._enterMode('DEFEND', 'TAP MAP LOCATION TO DEFEND'));
    bind('cmd-ord-secure', () => this._enterMode('SECURE', 'TAP BUILDING/CITY TO SECURE'));
    bind('cmd-ord-hold', () => this._quickOrder('HOLD'));
    bind('cmd-ord-follow', () => this._quickOrder('FOLLOW'));
    bind('cmd-ord-regroup', () => this._quickOrder('REGROUP'));
    bind('cmd-btn-rally', () => this._enterMode('RALLY', 'TAP MAP TO SET RALLY POINT'));
    bind('cmd-btn-reinforce', () => this._requestReinforce());
    bind('cmd-btn-heli', () => this._requestHeliPickup());
    bind('cmd-btn-extract-go', () => {
      if (this.blackhawk.requestExtractTakeoff) {
        this.blackhawk.requestExtractTakeoff(this.SUPERBASE.helipadX, this.SUPERBASE.helipadZ);
        this.refreshPanels();
      }
    });

    // Drag-pan, Pinch-zoom, Wheel-zoom & Tap-select / Order
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.canvas.setPointerCapture(e.pointerId);
      this._ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._ptrs.size === 1) { this._dragMoved = false; this._downPt = { x: e.clientX, y: e.clientY }; }
      if (this._ptrs.size === 2) {
        const [a, b] = [...this._ptrs.values()];
        this._lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this._ptrs.has(e.pointerId)) return;
      e.preventDefault(); e.stopPropagation();
      const prev = this._ptrs.get(e.pointerId);
      this._ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._ptrs.size === 1) {
        const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        if (Math.hypot(e.clientX - this._downPt.x, e.clientY - this._downPt.y) > 8) this._dragMoved = true;
        if (this._dragMoved) {
          const rect = this.canvas.getBoundingClientRect();
          const scale = this.canvas.width / (this.half * 2);
          this.cx -= (dx * (this.canvas.width / rect.width)) / scale;
          this.cz -= (dy * (this.canvas.height / rect.height)) / scale;
          this.draw(true);
        }
      } else if (this._ptrs.size === 2) {
        this._dragMoved = true;
        const [a, b] = [...this._ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this._lastPinch > 8 && d > 8) {
          this.half = Math.max(110, Math.min(this.WORLD_HALF, this.half * (this._lastPinch / d)));
          this.draw(true);
        }
        this._lastPinch = d;
      }
    });

    const onUp = (e) => {
      if (!this._ptrs.has(e.pointerId)) return;
      const wasTap = this._ptrs.size === 1 && !this._dragMoved;
      this._ptrs.delete(e.pointerId);
      if (wasTap) this._handleTap(e);
    };
    this.canvas.addEventListener('pointerup', onUp);
    this.canvas.addEventListener('pointercancel', onUp);
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.half = Math.max(110, Math.min(this.WORLD_HALF, this.half * (e.deltaY > 0 ? 1.25 : 0.78)));
      this.draw(true);
    }, { passive: false });
  }

  _enterMode(mode, text) {
    if ((mode === 'MOVE' || mode === 'DEFEND' || mode === 'SECURE') && !this.selectedSquadId) {
      const firstAlive = this.squad.squads.find(s => s.aliveCount > 0);
      if (firstAlive) this.selectedSquadId = firstAlive.id;
      else { this.onToast('NO ACTIVE SQUAD — REQUEST REINFORCEMENTS'); return; }
    }
    this.actionMode = mode;
    if (this.modeBanner) { this.modeBanner.textContent = text; this.modeBanner.style.display = 'block'; }
  }

  _clearMode() {
    this.actionMode = null;
    if (this.modeBanner) this.modeBanner.style.display = 'none';
  }

  _quickOrder(ord) {
    this._clearMode();
    if (!this.selectedSquadId) {
      const first = this.squad.squads.find(s => s.aliveCount > 0);
      if (first) this.selectedSquadId = first.id;
    }
    if (!this.selectedSquadId) { this.onToast('SELECT AN ACTIVE SQUAD'); return; }
    if (ord === 'HOLD') this.squad.issueSquadOrder(this.selectedSquadId, 'HOLD');
    else if (ord === 'FOLLOW') this.squad.issueSquadOrder(this.selectedSquadId, 'FOLLOW', this.player.x, this.player.z);
    else if (ord === 'REGROUP') {
      const r = this.squad.rallyPoint || { x: this.player.x, z: this.player.z };
      this.squad.issueSquadOrder(this.selectedSquadId, 'REGROUP', r.x, r.z);
    }
    this.onRadio(true);
    this.refreshPanels();
    this.draw(true);
  }

  _requestReinforce() {
    const res = this.squad.requestReinforcements(this.selectedSquadId, this.player.x, this.player.z);
    if (res && res.ok) {
      this.selectedSquadId = res.squadId;
      this.onRadio(true);
      this.refreshPanels();
      this.draw(true);
    }
  }

  _requestHeliPickup() {
    const smoke = this.getSmoke ? this.getSmoke() : null;
    if (smoke && smoke.active) {
      const ok = this.blackhawk.dispatchExtraction(smoke.x, smoke.z, 'RED SMOKE LZ');
      if (ok) { this.onRadio(true); this.refreshPanels(); this.draw(true); }
      return;
    }
    this._enterMode('EXTRACT', 'NO RED SMOKE — TAP CLEAR GROUND FOR HELI LZ');
  }

  _getTransform() {
    const W = this.canvas.width, H = this.canvas.height;
    this.half = Math.max(110, Math.min(this.WORLD_HALF, this.half));
    const maxPan = Math.max(0, this.WORLD_HALF - this.half * 0.45);
    this.cx = Math.max(-maxPan, Math.min(maxPan, this.cx));
    this.cz = Math.max(-maxPan, Math.min(maxPan, this.cz));
    const scale = W / (this.half * 2);
    return {
      W, H, half: this.half, scale,
      toMapX: wx => (wx - (this.cx - this.half)) * scale,
      toMapZ: wz => (wz - (this.cz - this.half)) * scale,
      toWorldX: mx => mx / scale + (this.cx - this.half),
      toWorldZ: my => my / scale + (this.cz - this.half)
    };
  }

  _handleTap(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    const { toMapX, toMapZ, toWorldX, toWorldZ } = this._getTransform();
    const wx = toWorldX(mx), wz = toWorldZ(my);

    if (this.actionMode) {
      if (this.actionMode === 'RALLY') {
        this.squad.setRallyPoint(wx, wz);
        this.onRadio(true);
      } else if (this.actionMode === 'EXTRACT') {
        this.blackhawk.dispatchExtraction(wx, wz, 'COMMAND LZ');
        this.onRadio(true);
      } else if (this.selectedSquadId) {
        this.squad.issueSquadOrder(this.selectedSquadId, this.actionMode, wx, wz);
        this.onRadio(true);
      }
      this._clearMode();
      this.refreshPanels();
      this.draw(true);
      return;
    }

    // Select a friendly squad icon
    let bestSq = null, bestD = 26;
    for (const sq of this.squad.squads) {
      if (sq.centerX === undefined) continue;
      const d = Math.hypot(mx - toMapX(sq.centerX), my - toMapZ(sq.centerZ));
      if (d < bestD) { bestD = d; bestSq = sq; }
    }
    if (bestSq) {
      this.selectedSquadId = bestSq.id;
      this.onRadio(true);
      this.refreshPanels();
      this.draw(true);
      return;
    }

    // Otherwise check city selection for quick tactical waypoint
    for (const s of this.SECTORS) {
      if (Math.hypot(mx - toMapX(s.fx), my - toMapZ(s.fz)) < 20) {
        if (this.setCustomWp) this.setCustomWp(s);
        this.onToast(`OBJECTIVE MARKED: SEC ${s.id} ${s.name}`);
        this.draw(true);
        return;
      }
    }
  }

  setOpen(open) {
    this.open = open;
    if (this.modal) this.modal.style.display = open ? 'flex' : 'none';
    if (open) {
      this._clearMode();
      if (!this.selectedSquadId && this.squad.squads.length > 0) this.selectedSquadId = this.squad.squads[0].id;
      this.cx = this.player.x; this.cz = this.player.z;
      this.refreshPanels();
      this.draw(true);
    }
  }

  updateHudBadge() {
    if (!this.hudBadge) return;
    const sum = this.squad.getCommandSummary();
    const rfTxt = sum.reinforceCd > 0 ? `RF:${Math.ceil(sum.reinforceCd)}s` : `RF:${sum.credits}PT`;
    const bhSt = this.blackhawk.getExtractStatus ? this.blackhawk.getExtractStatus() : { state: 'IDLE' };
    const bhTxt = bhSt.state === 'ENROUTE' ? `BH:${Math.ceil(bhSt.eta)}s` : (bhSt.state === 'LANDED' ? 'BH:LZ!' : (bhSt.state === 'RTB' ? 'BH:RTB' : 'BH:RDY'));
    this.hudBadge.textContent = `SQ:${sum.activeSquads} · TR:${sum.totalAlive} · ${rfTxt} · ${bhTxt}`;
  }

  refreshPanels() {
    if (!this.open) return;
    const sum = this.squad.getCommandSummary();
    const bhSt = this.blackhawk.getExtractStatus ? this.blackhawk.getExtractStatus() : { state: 'IDLE', eta: 0 };

    if (this.globalInfoEl) {
      this.globalInfoEl.textContent =
        `ARMY: ${sum.activeSquads} SQD · ${sum.totalAlive} TROOPS · PTS: ${sum.credits} · RF: ${sum.reinforceCd > 0 ? Math.ceil(sum.reinforceCd) + 's' : 'READY'} · BH: ${bhSt.state}${bhSt.eta > 0 ? ' (' + Math.ceil(bhSt.eta) + 's)' : ''}`;
    }
    if (this.btnReinforce) {
      this.btnReinforce.textContent = sum.reinforceCd > 0 ? `RF (${Math.ceil(sum.reinforceCd)}s)` : `REINFORCE (${this.squad.reinforceCost}P)`;
    }
    if (this.btnExtractGo) {
      this.btnExtractGo.style.display = bhSt.state === 'LANDED' ? 'inline-block' : 'none';
    }
    if (this.btnHeli) {
      this.btnHeli.textContent = bhSt.state === 'IDLE' ? 'HELI PICKUP' : `BH: ${bhSt.state}`;
    }

    if (this.squadListEl) {
      this.squadListEl.innerHTML = '';
      for (const sq of this.squad.squads) {
        const b = document.createElement('button');
        b.className = 'cfg-btn' + (sq.id === this.selectedSquadId ? ' on' : '');
        b.style.cssText = `padding:5px 7px;font-size:10px;border-left:3px solid ${sq.color};display:flex;justify-content:space-between;width:100%;`;
        const status = sq.aliveCount === 0 ? 'WIPED' : sq.order;
        b.innerHTML = `<span>${sq.code} ${sq.name}</span><span>${sq.aliveCount}/${sq.totalCount} · ${status}</span>`;
        b.onclick = () => { this.selectedSquadId = sq.id; this.refreshPanels(); this.draw(true); };
        this.squadListEl.appendChild(b);
      }
    }

    if (this.detailEl) {
      const sq = this.squad.squads.find(s => s.id === this.selectedSquadId);
      if (!sq) {
        this.detailEl.innerHTML = 'NO SQUAD SELECTED';
      } else {
        const leader = this.squad.units.find(u => u.uid === sq.leaderId && u.alive);
        const cond = sq.aliveCount === 0 ? 'DESTROYED' : (sq.underFire ? 'UNDER FIRE' : (sq.healthPct < 55 ? 'WOUNDED' : 'READY'));
        this.detailEl.innerHTML =
          `<b>${sq.code} — ${sq.name}</b><br>` +
          `LDR: ${leader ? leader.name : 'NONE'}<br>` +
          `STR: ${sq.aliveCount}/${sq.totalCount} · HP: ${sq.healthPct}%<br>` +
          `COND: ${cond} · ORD: ${sq.order}<br>` +
          `POS: ${Math.round(sq.centerX)}, ${Math.round(-sq.centerZ)}`;
      }
    }
  }

  draw(force = false) {
    if (!this.open || !this.ctx) return;
    const now = performance.now();
    if (!force && now - this._lastDraw < 180) return;
    this._lastDraw = now;

    const ctx = this.ctx;
    const { W, H, half, scale, toMapX, toMapZ } = this._getTransform();

    ctx.fillStyle = '#242018'; ctx.fillRect(0, 0, W, H);

    // Tactical grid
    const step = half > 1600 ? 1000 : (half > 600 ? 500 : (half > 250 ? 100 : 50));
    ctx.strokeStyle = 'rgba(210,196,162,0.12)'; ctx.lineWidth = 1;
    for (let gx = Math.floor((this.cx - half) / step) * step; gx <= this.cx + half; gx += step) {
      const px = toMapX(gx); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let gz = Math.floor((this.cz - half) / step) * step; gz <= this.cz + half; gz += step) {
      const pz = toMapZ(gz); ctx.beginPath(); ctx.moveTo(0, pz); ctx.lineTo(W, pz); ctx.stroke();
    }

    // River
    ctx.strokeStyle = '#365863'; ctx.lineWidth = Math.max(3, 28 * scale); ctx.beginPath();
    for (let wx = -this.WORLD_HALF; wx <= this.WORLD_HALF; wx += 60) {
      const mx = toMapX(wx), mz = toMapZ(this.world.riverCenterZ(wx));
      if (wx === -this.WORLD_HALF) ctx.moveTo(mx, mz); else ctx.lineTo(mx, mz);
    }
    ctx.stroke();

    // City pads
    if (half > 420) {
      ctx.fillStyle = 'rgba(130,114,88,0.34)';
      for (const s of this.SECTORS) {
        const r = s.isMajor ? 120 : 112;
        ctx.fillRect(toMapX(s.x - r), toMapZ(s.z - r), r * 2 * scale, r * 2 * scale);
      }
    }

    // Roads
    for (const r of this.world.roads) {
      if (Math.max(r[0], r[2]) < this.cx - half - 20 || Math.min(r[0], r[2]) > this.cx + half + 20 ||
          Math.max(r[1], r[3]) < this.cz - half - 20 || Math.min(r[1], r[3]) > this.cz + half + 20) continue;
      ctx.strokeStyle = r[5] ? '#6d695e' : '#8f7c5d';
      ctx.lineWidth = Math.max(1.0, r[4] * 2 * scale);
      ctx.beginPath(); ctx.moveTo(toMapX(r[0]), toMapZ(r[1])); ctx.lineTo(toMapX(r[2]), toMapZ(r[3])); ctx.stroke();
    }

    // Street-level buildings
    if (half <= 680 && this.world.mapBuildings) {
      for (let i = 0; i < this.world.mapBuildings.length; i++) {
        const b = this.world.mapBuildings[i];
        if (b.x + b.w < this.cx - half || b.x - b.w > this.cx + half || b.z + b.d < this.cz - half || b.z - b.d > this.cz + half) continue;
        ctx.fillStyle = b.kind === 1 ? '#4f708d' : (b.kind === 2 ? '#44726d' : '#b7a37e');
        ctx.fillRect(toMapX(b.x - b.w * 0.5), toMapZ(b.z - b.d * 0.5), Math.max(2, b.w * scale), Math.max(2, b.d * scale));
      }
    }

    // Superbase
    const bx0 = toMapX(this.SUPERBASE.minX), bz0 = toMapZ(this.SUPERBASE.minZ);
    const bw = (this.SUPERBASE.maxX - this.SUPERBASE.minX) * scale, bh = (this.SUPERBASE.maxZ - this.SUPERBASE.minZ) * scale;
    ctx.fillStyle = 'rgba(70,120,160,0.24)'; ctx.fillRect(bx0, bz0, bw, bh);
    ctx.strokeStyle = '#7bb4e0'; ctx.lineWidth = 1.5; ctx.strokeRect(bx0, bz0, bw, bh);
    ctx.fillStyle = '#b9dcf5'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText('SW SUPERBASE', toMapX(this.SUPERBASE.cx), bz0 - 4);

    // 15 Objectives
    const ms = this.squad.getMapState();
    for (const st of ms.sectors) {
      const sx = toMapX(st.x), sz = toMapZ(st.z);
      ctx.fillStyle = st.contested ? '#d1a843' : (st.owner === 1 ? '#4b86b4' : '#9c4034');
      ctx.beginPath(); ctx.arc(sx, sz, half > 1500 ? 4.5 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f2ebda'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#f2ebda'; ctx.font = 'bold 8px monospace';
      ctx.fillText(half > 1500 ? st.id : `${st.id} ${st.name}`, sx, sz - (half > 1500 ? 7 : 10));
    }

    // Rally point
    if (this.squad.rallyPoint) {
      const rx = toMapX(this.squad.rallyPoint.x), rz = toMapZ(this.squad.rallyPoint.z);
      ctx.strokeStyle = '#f2d974'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, rz - 7); ctx.lineTo(rx + 7, rz); ctx.lineTo(rx, rz + 7); ctx.lineTo(rx - 7, rz); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#f2d974'; ctx.fillText('RLY', rx, rz - 10);
    }

    // Known Enemies
    ctx.fillStyle = '#e0604a';
    for (const ct of ms.contacts) ctx.fillRect(toMapX(ct.x) - 2.5, toMapZ(ct.z) - 2.5, 5, 5);

    // Recruitable Base NPCs
    ctx.fillStyle = '#8de092';
    for (const u of this.squad.units) {
      if (!u.alive || !u.recruitable) continue;
      ctx.fillRect(toMapX(u.x) - 2, toMapZ(u.z) - 2, 4, 4);
    }

    // Friendly Squad Movement Routes & Individual Soldier Dots
    for (const sq of this.squad.squads) {
      if (sq.aliveCount === 0) continue;
      const isSel = sq.id === this.selectedSquadId;

      if (sq.route && sq.route.length > 0 && (sq.order === 'MOVE' || sq.order === 'DEFEND' || sq.order === 'SECURE' || sq.order === 'REGROUP')) {
        ctx.save();
        ctx.strokeStyle = sq.color; ctx.lineWidth = isSel ? 2.2 : 1.3; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(toMapX(sq.centerX), toMapZ(sq.centerZ));
        for (const pt of sq.route) ctx.lineTo(toMapX(pt[0]), toMapZ(pt[1]));
        ctx.stroke(); ctx.restore();
        const tx = toMapX(sq.targetX), tz = toMapZ(sq.targetZ);
        ctx.strokeStyle = sq.color; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(tx, tz, 5, 0, Math.PI * 2); ctx.stroke();
      }

      // Live individual soldiers synced 1:1 with 3D world
      ctx.fillStyle = sq.color;
      for (const uid of sq.memberIds) {
        const u = this.squad.units.find(x => x.uid === uid && x.alive);
        if (!u) continue;
        const ux = toMapX(u.x), uz = toMapZ(u.z);
        ctx.beginPath(); ctx.arc(ux, uz, u.uid === sq.leaderId ? 3.8 : 2.6, 0, Math.PI * 2); ctx.fill();
      }

      // Squad Badge
      const sx = toMapX(sq.centerX), sz = toMapZ(sq.centerZ);
      ctx.fillStyle = isSel ? '#111611' : 'rgba(18,22,18,0.85)';
      ctx.strokeStyle = isSel ? '#ffffff' : sq.color;
      ctx.lineWidth = isSel ? 2.2 : 1.4;
      ctx.fillRect(sx - 16, sz - 20, 32, 12);
      ctx.strokeRect(sx - 16, sz - 20, 32, 12);
      ctx.fillStyle = sq.color; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${sq.code}:${sq.aliveCount}`, sx, sz - 11);
    }

    // Red Smoke Marker
    const smoke = this.getSmoke ? this.getSmoke() : null;
    if (smoke && smoke.active) {
      const lx = toMapX(smoke.x), lz = toMapZ(smoke.z);
      ctx.strokeStyle = '#ff4242'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(lx, lz, 8 + Math.sin(now * 0.008) * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff7272'; ctx.fillText('SMOKE LZ', lx, lz - 12);
    }

    // Live Extraction Black Hawk & ETA Vector
    const bhSt = this.blackhawk.getExtractStatus ? this.blackhawk.getExtractStatus() : { state: 'IDLE' };
    const hx = toMapX(this.blackhawk.x), hz = toMapZ(this.blackhawk.z);
    if (bhSt.targetX !== undefined && bhSt.state !== 'IDLE') {
      ctx.save();
      ctx.strokeStyle = '#7ad4ff'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(hx, hz); ctx.lineTo(toMapX(bhSt.targetX), toMapZ(bhSt.targetZ)); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = this.blackhawk.destroyed ? '#4a3d39' : '#78c6ff';
    ctx.fillRect(hx - 6, hz - 6, 12, 12);
    ctx.fillStyle = '#0e1418'; ctx.font = 'bold 8px monospace';
    ctx.fillText('BH', hx, hz + 3);
    if (bhSt.eta > 0) { ctx.fillStyle = '#9be0ff'; ctx.fillText(`${Math.ceil(bhSt.eta)}s`, hx, hz - 9); }

    // Player Arrow
    ctx.save(); ctx.translate(toMapX(this.player.x), toMapZ(this.player.z)); ctx.rotate(-this.player.yaw);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Scale footer
    ctx.fillStyle = 'rgba(12,14,12,0.85)'; ctx.fillRect(4, H - 18, W - 8, 15);
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`WAR MAP · ${Math.round(half * 2)}M`, 8, H - 7);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(this.player.x)}, ${Math.round(-this.player.z)}`, W - 8, H - 7);
  }
}
