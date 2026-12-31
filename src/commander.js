// Unified MilSim Army Command & Conflict-of-Nations-Style War Map

function fmtCash(n) {
  return '$' + Math.max(0, Math.round(n)).toLocaleString('en-US');
}

export class CommanderSystem {
  constructor(deps) {
    this.world = deps.world;
    this.squad = deps.squad;
    this.vehicles = deps.vehicles;
    this.blackhawk = deps.blackhawk;
    this.jets = deps.jets || null;
    this.airSupport = deps.airSupport || null;
    this.economy = deps.economy || null;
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
    this.actionMode = null;
    this._lastDraw = 0;

    // UI dirty-check caches (stops DOM thrashing every 0.35s!)
    this._lastSquadSig = '';
    this._lastDetailSig = '';
    this._lastGlobalTxt = '';

    this.modal = document.getElementById('cmd-modal');
    this.canvas = document.getElementById('cmd-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.hudBadge = document.getElementById('cmd-hud-status');
    this.modeBanner = document.getElementById('cmd-mode-banner');
    this.squadListEl = document.getElementById('cmd-squad-list');
    this.detailEl = document.getElementById('cmd-squad-detail');
    this.globalInfoEl = document.getElementById('cmd-global-info');
    this.btnReinforce = document.getElementById('cmd-btn-reinforce');
    this.btnTank = document.getElementById('cmd-btn-tank');
    this.btnIfv = document.getElementById('cmd-btn-ifv');
    this.btnMech = document.getElementById('cmd-btn-mech');
    this.btnMount = document.getElementById('cmd-btn-mount');
    this.btnHeli = document.getElementById('cmd-btn-heli');
    this.btnExtractGo = document.getElementById('cmd-btn-extract-go');

    this._ptrs = new Map();
    this._dragMoved = false;
    this._lastPinch = 0;
    this._downPt = { x: 0, y: 0 };

    this._injectUnstuckButtons();
    if (this.canvas) this._bindEvents();
  }

  _injectUnstuckButtons() {
    this.btnUnstuck = document.getElementById('cmd-btn-unstuck');
    this.btnUnstuckAll = document.getElementById('cmd-btn-unstuck-all');
    if (this.btnUnstuck || !this.detailEl || !this.detailEl.parentElement) return;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:5px;margin-top:5px;';

    const bOne = document.createElement('button');
    bOne.type = 'button';
    bOne.id = 'cmd-btn-unstuck';
    bOne.className = 'cfg-btn';
    bOne.textContent = 'UNSTUCK → RD';
    bOne.style.cssText = 'flex:1;padding:5px 6px;font-size:9px;border-color:#e0aa48;color:#ffe29a;';

    const bAll = document.createElement('button');
    bAll.type = 'button';
    bAll.id = 'cmd-btn-unstuck-all';
    bAll.className = 'cfg-btn';
    bAll.textContent = 'ALL → RD';
    bAll.style.cssText = 'padding:5px 8px;font-size:9px;border-color:#c98a38;color:#ffd082;';

    row.append(bOne, bAll);
    this.detailEl.parentElement.insertBefore(row, this.detailEl.nextSibling);
    this.btnUnstuck = bOne;
    this.btnUnstuckAll = bAll;
  }

  _getUnit(uid) {
    return this.squad.getUnitById
      ? this.squad.getUnitById(uid)
      : this.squad.units.find(x => x.uid === uid);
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

    bind('cmd-ord-move', () => this._enterMode('MOVE', 'TAP MAP LOCATION TO MOVE SQUAD'));
    bind('cmd-ord-defend', () => this._enterMode('DEFEND', 'TAP MAP LOCATION TO DEFEND'));
    bind('cmd-ord-secure', () => this._enterMode('SECURE', 'TAP BUILDING/CITY TO SECURE'));
    bind('cmd-ord-hold', () => this._quickOrder('HOLD'));
    bind('cmd-ord-follow', () => this._quickOrder('FOLLOW'));
    bind('cmd-ord-regroup', () => this._quickOrder('REGROUP'));

    bind('cmd-btn-rally', () => this._enterMode('RALLY', 'TAP MAP TO SET RALLY POINT'));
    bind('cmd-btn-reinforce', () => this._requestReinforce());
    bind('cmd-btn-tank', () => this._requestArmor('tank'));
    bind('cmd-btn-ifv', () => this._requestArmor('apc'));
    bind('cmd-btn-mech', () => this._requestArmor('mech'));
    bind('cmd-btn-mount', () => this._mountSelected());
    bind('cmd-btn-all-adv', () => this._enterMode('ALL_MOVE', 'TAP MAP TO ADVANCE ENTIRE ARMY'));
    bind('cmd-btn-all-hold', () => this._allHold());
    bind('cmd-btn-unstuck', () => this._unstuckSelected());
    bind('cmd-btn-unstuck-all', () => this._unstuckAll());

    bind('cmd-btn-heli', () => this._requestHeliPickup());
    bind('cmd-btn-extract-go', () => {
      if (this.blackhawk.requestExtractTakeoff) {
        this.blackhawk.requestExtractTakeoff(this.SUPERBASE.helipadX, this.SUPERBASE.helipadZ);
        this.refreshPanels();
      }
    });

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
      else { this.onToast('NO ACTIVE SQUAD — CALL REINFORCEMENTS'); return; }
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
    this.refreshPanels(true);
    this.draw(true);
  }

  _unstuckSelected() {
    this._clearMode();
    if (!this.selectedSquadId) { this._unstuckAll(); return; }
    if (this.squad.snapSquadToRoad && this.squad.snapSquadToRoad(this.selectedSquadId)) {
      this.onRadio(true);
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  _unstuckAll() {
    this._clearMode();
    if (this.squad.unstuckAll) {
      this.squad.unstuckAll();
      this.onRadio(true);
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  _allHold() {
    this._clearMode();
    let cnt = 0;
    for (const sq of this.squad.squads) {
      if (sq.aliveCount > 0) { this.squad.issueSquadOrder(sq.id, 'HOLD'); cnt++; }
    }
    if (cnt > 0) {
      this.onRadio(true);
      this.onToast(`ALL UNITS (${cnt}): HOLDING POSITIONS`);
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  _mountSelected() {
    this._clearMode();
    if (!this.selectedSquadId) {
      const first = this.squad.squads.find(s => s.aliveCount > 0 && s.kind !== 'tank' && s.kind !== 'apc');
      if (first) this.selectedSquadId = first.id;
    }
    if (!this.selectedSquadId || !this.squad.mountNearestVehicle) return;
    if (this.squad.mountNearestVehicle(this.selectedSquadId)) {
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  _requestReinforce() {
    const res = this.squad.requestReinforcements(this.selectedSquadId, this.player.x, this.player.z);
    if (res && res.ok) {
      this.selectedSquadId = res.squadId;
      this.onRadio(true);
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  _requestArmor(kind) {
    if (!this.squad.requestArmorSquad) return;
    const res = this.squad.requestArmorSquad(kind, this.player.x, this.player.z);
    if (res && res.ok) {
      this.selectedSquadId = res.squadId;
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  _requestHeliPickup() {
    const smoke = this.getSmoke ? this.getSmoke() : null;
    if (smoke && smoke.active) {
      const ok = this.blackhawk.dispatchExtraction(smoke.x, smoke.z, 'RED SMOKE LZ');
      if (ok) { this.onRadio(true); this.refreshPanels(true); this.draw(true); }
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
      if (this.actionMode === 'RALLY') { this.squad.setRallyPoint(wx, wz); this.onRadio(true); }
      else if (this.actionMode === 'EXTRACT') { this.blackhawk.dispatchExtraction(wx, wz, 'COMMAND LZ'); this.onRadio(true); }
      else if (this.actionMode === 'ALL_MOVE') {
        let idx = 0;
        for (const sq of this.squad.squads) {
          if (sq.aliveCount === 0) continue;
          const ang = (idx++ / Math.max(1, this.squad.squads.length)) * Math.PI * 2;
          const ox = sq.kind === 'tank' || sq.kind === 'apc' ? Math.cos(ang) * 16 : Math.cos(ang) * 8;
          const oz = sq.kind === 'tank' || sq.kind === 'apc' ? Math.sin(ang) * 16 : Math.sin(ang) * 8;
          this.squad.issueSquadOrder(sq.id, 'MOVE', wx + ox, wz + oz);
        }
        this.onRadio(true);
        this.onToast('ALL FORCES ADVANCING TO TARGET!');
      } else if (this.selectedSquadId) {
        this.squad.issueSquadOrder(this.selectedSquadId, this.actionMode, wx, wz);
        this.onRadio(true);
      }
      this._clearMode();
      this.refreshPanels(true);
      this.draw(true);
      return;
    }

    let bestSq = null, bestD = 26;
    for (const sq of this.squad.squads) {
      if (sq.centerX === undefined || sq.aliveCount === 0) continue;
      const d = Math.hypot(mx - toMapX(sq.centerX), my - toMapZ(sq.centerZ));
      if (d < bestD) { bestD = d; bestSq = sq; }
    }
    if (bestSq) {
      this.selectedSquadId = bestSq.id;
      this.onRadio(true);
      this.refreshPanels(true);
      this.draw(true);
      return;
    }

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
      this.refreshPanels(true);
      this.draw(true);
    }
  }

  updateHudBadge() {
    if (!this.hudBadge) return;
    const sum = this.squad.getCommandSummary();
    const moneyTxt = this.economy ? fmtCash(this.economy.money) : `${sum.credits}PT`;
    const bhSt = this.blackhawk.getExtractStatus ? this.blackhawk.getExtractStatus() : { state: 'IDLE' };
    const bhTxt = bhSt.state === 'ENROUTE' ? `BH:${Math.ceil(bhSt.eta)}s` : (bhSt.state === 'LANDED' ? 'BH:LZ!' : (bhSt.state === 'RTB' ? 'BH:RTB' : 'BH:RDY'));
    const txt = `SQ:${sum.activeSquads} · TR:${sum.totalAlive} · ${moneyTxt} · ${bhTxt}`;
    if (this.hudBadge.textContent !== txt) this.hudBadge.textContent = txt;
  }

  refreshPanels(force = false) {
    if (!this.open) return;
    const sum = this.squad.getCommandSummary();
    const moneyTxt = this.economy ? fmtCash(this.economy.money) : `${sum.credits} PTS`;
    const bhSt = this.blackhawk.getExtractStatus ? this.blackhawk.getExtractStatus() : { state: 'IDLE', eta: 0 };

    const globalTxt = `ARMY: ${sum.activeSquads} UNITS · ${sum.totalAlive} FORCES · ${moneyTxt} · RF: ${sum.reinforceCd > 0 ? Math.ceil(sum.reinforceCd) + 's' : 'READY'} · BH: ${bhSt.state}`;
    if (this.globalInfoEl && globalTxt !== this._lastGlobalTxt) {
      this._lastGlobalTxt = globalTxt;
      this.globalInfoEl.textContent = globalTxt;
    }
    if (this.btnReinforce) {
      const rfTxt = sum.reinforceCd > 0
        ? `RF (${Math.ceil(sum.reinforceCd)}s)`
        : `+INF (${this.economy ? fmtCash(this.squad.reinforceCost) : '60PT'})`;
      if (this.btnReinforce.textContent !== rfTxt) this.btnReinforce.textContent = rfTxt;
    }
    if (this.btnTank) this.btnTank.textContent = `+ABRAMS (${this.economy ? '$14K' : '120PT'})`;
    if (this.btnIfv) this.btnIfv.textContent = `+LAV-25 (${this.economy ? '$7.5K' : '80PT'})`;
    if (this.btnMech) this.btnMech.textContent = `+HUMVEE SQ (${this.economy ? '$4.5K' : '65PT'})`;

    if (this.btnExtractGo) this.btnExtractGo.style.display = bhSt.state === 'LANDED' ? 'inline-block' : 'none';
    if (this.btnHeli) {
      const bhLabel = bhSt.state === 'IDLE' ? 'HELI PICKUP' : `BH: ${bhSt.state}`;
      if (this.btnHeli.textContent !== bhLabel) this.btnHeli.textContent = bhLabel;
    }

    // Dirty-checked squad list DOM rebuild (big mobile FPS boost!)
    if (this.squadListEl) {
      let sig = this.selectedSquadId || '';
      for (let i = 0; i < this.squad.squads.length; i++) {
        const sq = this.squad.squads[i];
        const riding = sq.veh && !sq.veh.destroyed && sq.veh.aiCarrySquadId === sq.id ? 1 : 0;
        const rec = (sq.recoverTimer > 0 || (sq.veh && sq.veh._justSnapped > 0)) ? 1 : 0;
        sig += `|${sq.id}:${sq.aliveCount}:${sq.healthPct}:${sq.order}:${riding}:${rec}`;
      }
      if (force || sig !== this._lastSquadSig) {
        this._lastSquadSig = sig;
        this.squadListEl.innerHTML = '';
        for (const sq of this.squad.squads) {
          const b = document.createElement('button');
          b.className = 'cfg-btn' + (sq.id === this.selectedSquadId ? ' on' : '');
          b.style.cssText = `padding:5px 7px;font-size:10px;border-left:3px solid ${sq.color};display:flex;justify-content:space-between;width:100%;`;
          const isVeh = sq.kind === 'tank' || sq.kind === 'apc';
          const riding = sq.veh && !sq.veh.destroyed && sq.veh.aiCarrySquadId === sq.id;
          const snapping = sq.recoverTimer > 0 || (sq.veh && sq.veh._justSnapped > 0);
          const tag = isVeh ? (sq.kind === 'tank' ? 'TNK' : 'IFV') : (riding ? 'VEH' : 'INF');
          const status = sq.aliveCount === 0 ? 'WIPED' : (snapping ? 'SNAP!' : (riding ? 'ROLLING' : sq.order));
          b.innerHTML = `<span>[${tag}] ${sq.code}</span><span style="${snapping ? 'color:#ffd26a;' : ''}">${isVeh ? sq.healthPct + '%' : sq.aliveCount + '/' + sq.totalCount} · ${status}</span>`;
          b.onclick = () => { this.selectedSquadId = sq.id; this.refreshPanels(true); this.draw(true); };
          this.squadListEl.appendChild(b);
        }
      }
    }

    if (this.detailEl) {
      const sq = this.squad.squads.find(s => s.id === this.selectedSquadId);
      let html = 'NO UNIT SELECTED';
      if (sq) {
        const snapping = sq.recoverTimer > 0 || (sq.veh && sq.veh._justSnapped > 0);
        const snapTag = snapping ? ' · <span style="color:#ffd26a">ROAD SNAP</span>' : '';
        if (sq.kind === 'tank' || sq.kind === 'apc') {
          const v = sq.veh;
          const cond = (!v || v.destroyed) ? 'DESTROYED' : (v.aiTarget ? 'ENGAGING TARGET' : (v.aiRoute && !v.aiRoute.arrived ? 'ROLLING' : 'OVERWATCH'));
          const wpnTxt = v && v.spec.wpn ? `${v.spec.wpn.name} (${v.ammo})` : 'UNARMED';
          html =
            `<b>${sq.code} — ${sq.name}</b>${snapTag}<br>` +
            `WPN: ${wpnTxt} · HULL: ${sq.healthPct}%<br>` +
            `STAT: ${cond} · ORD: ${sq.order}<br>` +
            `POS: ${Math.round(sq.centerX)}, ${Math.round(-sq.centerZ)}`;
        } else {
          const leader = this._getUnit(sq.leaderId);
          const riding = sq.veh && !sq.veh.destroyed && sq.veh.aiCarrySquadId === sq.id;
          const cond = sq.aliveCount === 0 ? 'DESTROYED' : (riding ? `IN ${sq.veh.spec.name}` : (sq.underFire ? 'IN COMBAT' : (sq.healthPct < 55 ? 'WOUNDED' : 'READY')));
          const vehInfo = sq.veh && !sq.veh.destroyed ? `<br>RIDE: ${sq.veh.spec.name} (${Math.round((sq.veh.hullHp / sq.veh.spec.hullMax) * 100)}%)` : '';
          html =
            `<b>${sq.code} — ${sq.name}</b>${snapTag}<br>` +
            `LDR: ${leader && leader.alive ? leader.name : 'NONE'} · HP: ${sq.healthPct}%<br>` +
            `STR: ${sq.aliveCount}/${sq.totalCount} · ${cond} · ${sq.order}${vehInfo}`;
        }
      }
      if (force || html !== this._lastDetailSig) {
        this._lastDetailSig = html;
        this.detailEl.innerHTML = html;
      }
    }
  }

  _drawSmoothRoute(ctx, pts, color, isSel, now) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = color; ctx.globalAlpha = isSel ? 0.24 : 0.14;
    ctx.lineWidth = isSel ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5, my = (pts[i][1] + pts[i + 1][1]) * 0.5;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();

    ctx.globalAlpha = isSel ? 0.95 : 0.72;
    ctx.lineWidth = isSel ? 2.2 : 1.4;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -(now * 0.022);
    ctx.stroke();
    ctx.setLineDash([]);

    const prev = pts[pts.length - 2];
    const ang = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(last[0], last[1]);
    ctx.lineTo(last[0] - Math.cos(ang - 0.45) * 9, last[1] - Math.sin(ang - 0.45) * 9);
    ctx.lineTo(last[0] - Math.cos(ang + 0.45) * 9, last[1] - Math.sin(ang + 0.45) * 9);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(last[0], last[1], 6 + Math.sin(now * 0.006) * 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  draw(force = false) {
    if (!this.open || !this.ctx) return;
    const now = performance.now();
    if (!force && now - this._lastDraw < 140) return;
    this._lastDraw = now;

    const ctx = this.ctx;
    const { W, H, half, scale, toMapX, toMapZ } = this._getTransform();

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#363024'); bg.addColorStop(0.55, '#2b251c'); bg.addColorStop(1, '#221d16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const step = half > 1600 ? 1000 : (half > 600 ? 500 : (half > 250 ? 100 : 50));
    ctx.strokeStyle = 'rgba(218,204,170,0.11)'; ctx.lineWidth = 1;
    for (let gx = Math.floor((this.cx - half) / step) * step; gx <= this.cx + half; gx += step) {
      const px = toMapX(gx); ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
    }
    for (let gz = Math.floor((this.cz - half) / step) * step; gz <= this.cz + half; gz += step) {
      const pz = toMapZ(gz); ctx.beginPath(); ctx.moveTo(0, pz); ctx.lineTo(W, pz); ctx.stroke();
    }

    const rStep = half > 1200 ? 140 : 60;
    ctx.strokeStyle = '#5c8a99'; ctx.lineWidth = Math.max(4, 34 * scale); ctx.beginPath();
    for (let wx = -this.WORLD_HALF; wx <= this.WORLD_HALF; wx += rStep) {
      const mx = toMapX(wx), mz = toMapZ(this.world.riverCenterZ(wx));
      if (wx === -this.WORLD_HALF) ctx.moveTo(mx, mz); else ctx.lineTo(mx, mz);
    }
    ctx.stroke();
    ctx.strokeStyle = '#2d5868'; ctx.lineWidth = Math.max(2, 24 * scale); ctx.stroke();

    if (half > 420) {
      ctx.fillStyle = 'rgba(130,114,88,0.34)';
      for (let i = 0; i < this.SECTORS.length; i++) {
        const s = this.SECTORS[i], r = s.isMajor ? 118 : (s.compact ? 68 : 96);
        ctx.fillRect(toMapX(s.x - r), toMapZ(s.z - r), r * 2 * scale, r * 2 * scale);
      }
    }

    const minX = this.cx - half - 25, maxX = this.cx + half + 25;
    const minZ = this.cz - half - 25, maxZ = this.cz + half + 25;
    for (let i = 0; i < this.world.roads.length; i++) {
      const r = this.world.roads[i];
      if (Math.max(r[0], r[2]) < minX || Math.min(r[0], r[2]) > maxX || Math.max(r[1], r[3]) < minZ || Math.min(r[1], r[3]) > maxZ) continue;
      if (half > 900 && Math.abs(r[2] - r[0]) + Math.abs(r[3] - r[1]) < 190) continue;
      ctx.strokeStyle = r[5] ? '#7c7669' : '#96805d';
      ctx.lineWidth = Math.max(1.0, r[4] * 2 * scale);
      ctx.beginPath(); ctx.moveTo(toMapX(r[0]), toMapZ(r[1])); ctx.lineTo(toMapX(r[2]), toMapZ(r[3])); ctx.stroke();
    }

    if (half <= 480 && this.world.mapBuildings) {
      const cullX = half + 18, cullZ = half + 18;
      for (let i = 0; i < this.world.mapBuildings.length; i++) {
        const b = this.world.mapBuildings[i];
        if (Math.abs(b.x - this.cx) > cullX || Math.abs(b.z - this.cz) > cullZ) continue;
        ctx.fillStyle = b.kind === 1 ? '#4f708d' : (b.kind === 2 ? '#44726d' : '#b7a37e');
        ctx.fillRect(toMapX(b.x - b.w * 0.5), toMapZ(b.z - b.d * 0.5), Math.max(2, b.w * scale), Math.max(2, b.d * scale));
      }
    }

    const bx0 = toMapX(this.SUPERBASE.minX), bz0 = toMapZ(this.SUPERBASE.minZ);
    const bw = (this.SUPERBASE.maxX - this.SUPERBASE.minX) * scale, bh = (this.SUPERBASE.maxZ - this.SUPERBASE.minZ) * scale;
    ctx.fillStyle = 'rgba(70,126,174,0.32)'; ctx.fillRect(bx0, bz0, bw, bh);
    ctx.strokeStyle = '#7bb4e0'; ctx.lineWidth = 1.5; ctx.strokeRect(bx0, bz0, bw, bh);
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(toMapX(this.SUPERBASE.cx - 145), toMapZ(this.SUPERBASE.cz - 45), 260 * scale, Math.max(1.8, 12 * scale));
    ctx.fillStyle = '#e8c458'; ctx.beginPath(); ctx.arc(toMapX(this.SUPERBASE.helipadX), toMapZ(this.SUPERBASE.helipadZ), Math.max(2, 6 * scale), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b9dcf5'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText('SW SUPERBASE', toMapX(this.SUPERBASE.cx), bz0 - 4);

    if (this.world.smallTowns) {
      ctx.fillStyle = 'rgba(218,198,154,0.8)';
      for (let i = 0; i < this.world.smallTowns.length; i++) {
        const t = this.world.smallTowns[i];
        if (t.x < minX || t.x > maxX || t.z < minZ || t.z > maxZ) continue;
        const tx = toMapX(t.x), tz = toMapZ(t.z);
        ctx.fillRect(tx - 2, tz - 2, 4, 4);
        if (half <= 1200) { ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText(t.name, tx, tz - 5); }
      }
    }

    const ms = this.squad.getMapState();
    for (let i = 0; i < ms.sectors.length; i++) {
      const st = ms.sectors[i];
      const sx = toMapX(st.x), sz = toMapZ(st.z);
      ctx.fillStyle = st.contested ? '#d9b44a' : (st.owner === 1 ? '#4b86b8' : '#a84236');
      ctx.beginPath(); ctx.arc(sx, sz, st.isMajor ? 6.5 : (half > 1500 ? 4.2 : 6), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = st.isMajor ? '#ffe280' : '#f2ebda'; ctx.lineWidth = st.isMajor ? 1.5 : 1; ctx.stroke();
      ctx.fillStyle = '#f2ebda'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(half > 1500 ? st.id : `${st.id} ${st.name}`, sx, sz - (half > 1500 ? 7 : 10));
    }

    if (this.squad.rallyPoint) {
      const rx = toMapX(this.squad.rallyPoint.x), rz = toMapZ(this.squad.rallyPoint.z);
      ctx.strokeStyle = '#f2d974'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rx, rz - 7); ctx.lineTo(rx + 7, rz); ctx.lineTo(rx, rz + 7); ctx.lineTo(rx - 7, rz); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#f2d974'; ctx.fillText('RLY', rx, rz - 10);
    }

    ctx.fillStyle = '#e0604a';
    for (let i = 0; i < ms.contacts.length; i++) ctx.fillRect(toMapX(ms.contacts[i].x) - 2.5, toMapZ(ms.contacts[i].z) - 2.5, 5, 5);

    ctx.fillStyle = '#8de092';
    for (let i = 0; i < this.squad.units.length; i++) {
      const u = this.squad.units[i];
      if (!u.alive || !u.recruitable) continue;
      ctx.fillRect(toMapX(u.x) - 2, toMapZ(u.z) - 2, 4, 4);
    }

    if (this.vehicles && this.vehicles.list) {
      for (let i = 0; i < this.vehicles.list.length; i++) {
        const v = this.vehicles.list[i];
        if (v.destroyed || v.aiSquadId) continue;
        const vx = toMapX(v.x), vz = toMapZ(v.z);
        ctx.fillStyle = 'rgba(130, 198, 240, 0.72)';
        ctx.fillRect(vx - 4, vz - 4, 8, 8);
        ctx.fillStyle = '#0e161d'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
        ctx.fillText(v.spec.mapCode, vx, vz + 2.5);
      }
    }

    for (let si = 0; si < this.squad.squads.length; si++) {
      const sq = this.squad.squads[si];
      if (sq.aliveCount === 0) continue;
      const isSel = sq.id === this.selectedSquadId;
      const snapping = sq.recoverTimer > 0 || (sq.veh && sq.veh._justSnapped > 0);
      const sx = toMapX(sq.centerX), sz = toMapZ(sq.centerZ);

      if (isSel) {
        const fireR = (sq.kind === 'tank' || sq.kind === 'apc') ? 210 : (sq.kind === 'mech' ? 145 : 95);
        ctx.save();
        ctx.strokeStyle = sq.color; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(sx, sz, fireR * scale, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      if (snapping) {
        ctx.save();
        ctx.strokeStyle = '#ffd26a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(sx, sz, 16 + Math.sin(now * 0.015) * 3, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      const activeRoute = (sq.veh && !sq.veh.destroyed && sq.veh.aiRoute && !sq.veh.aiRoute.arrived)
        ? sq.veh.aiRoute.path
        : (sq.route && sq.routeIdx < sq.route.length ? sq.route.slice(sq.routeIdx) : null);

      if (activeRoute && activeRoute.length > 0 && (sq.order === 'MOVE' || sq.order === 'DEFEND' || sq.order === 'SECURE' || sq.order === 'REGROUP')) {
        const pts = [[sx, sz]];
        for (let ri = 0; ri < activeRoute.length; ri++) pts.push([toMapX(activeRoute[ri][0]), toMapZ(activeRoute[ri][1])]);
        this._drawSmoothRoute(ctx, pts, sq.color, isSel, now);
      }

      const isArmor = sq.kind === 'tank' || sq.kind === 'apc';
      if (!isArmor) {
        ctx.fillStyle = sq.color;
        for (let mi = 0; mi < sq.memberIds.length; mi++) {
          const u = this._getUnit(sq.memberIds[mi]);
          if (!u || !u.alive || u.inVehicle) continue;
          ctx.beginPath(); ctx.arc(toMapX(u.x), toMapZ(u.z), u.uid === sq.leaderId ? 3.4 : 2.3, 0, Math.PI * 2); ctx.fill();
        }
      }

      const bw2 = 11, bh2 = 7.5;
      ctx.fillStyle = isSel ? '#0f1510' : 'rgba(16,20,16,0.9)';
      ctx.strokeStyle = snapping ? '#ffd26a' : (isSel ? '#ffffff' : sq.color);
      ctx.lineWidth = isSel || snapping ? 2.2 : 1.5;
      ctx.fillRect(sx - bw2, sz - bh2, bw2 * 2, bh2 * 2);
      ctx.strokeRect(sx - bw2, sz - bh2, bw2 * 2, bh2 * 2);

      ctx.strokeStyle = sq.color; ctx.lineWidth = 1.2;
      if (isArmor) {
        ctx.beginPath();
        ctx.ellipse(sx, sz, 6.5, 3.6, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (sq.veh) {
          const tAng = -sq.veh.turretYaw - Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(sx, sz);
          ctx.lineTo(sx + Math.cos(tAng) * 11, sz + Math.sin(tAng) * 11);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(sx - bw2 + 2, sz - bh2 + 2); ctx.lineTo(sx + bw2 - 2, sz + bh2 - 2);
        ctx.moveTo(sx + bw2 - 2, sz - bh2 + 2); ctx.lineTo(sx - bw2 + 2, sz + bh2 - 2);
        ctx.stroke();
        if (sq.veh && !sq.veh.destroyed && sq.veh.aiCarrySquadId === sq.id) {
          ctx.fillStyle = sq.color;
          ctx.beginPath(); ctx.arc(sx - 5, sz + bh2 + 2, 1.8, 0, Math.PI * 2); ctx.arc(sx + 5, sz + bh2 + 2, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }

      ctx.fillStyle = snapping ? '#ffd26a' : sq.color;
      ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
      ctx.fillText(snapping ? 'SNAP!' : (isArmor ? sq.code : `${sq.code}:${sq.aliveCount}`), sx, sz - bh2 - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(sx - bw2, sz + bh2 + 2, bw2 * 2, 2.5);
      ctx.fillStyle = sq.healthPct > 55 ? '#6ee07a' : (sq.healthPct > 28 ? '#e8bc4a' : '#ef5548');
      ctx.fillRect(sx - bw2, sz + bh2 + 2, (bw2 * 2) * (sq.healthPct / 100), 2.5);
    }

    const smoke = this.getSmoke ? this.getSmoke() : null;
    if (smoke && smoke.active) {
      const lx = toMapX(smoke.x), lz = toMapZ(smoke.z);
      ctx.strokeStyle = '#ff4242'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(lx, lz, 8 + Math.sin(now * 0.008) * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff7272'; ctx.fillText('SMOKE LZ', lx, lz - 12);
    }

    if (this.jets && this.jets.fleet) {
      for (let i = 0; i < this.jets.fleet.length; i++) {
        const j = this.jets.fleet[i]; if (j.crashed) continue;
        const jx = toMapX(j.x), jz = toMapZ(j.z);
        ctx.save(); ctx.translate(jx, jz); ctx.rotate(-j.yaw);
        ctx.fillStyle = j.missionLocked ? '#ffbe4d' : (j === this.jets.active ? '#ffffff' : '#82c8f0');
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#f8f5ea'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'left';
        ctx.fillText(j.spec.short, jx + 6, jz + 3);
      }
    }

    if (this.airSupport && this.airSupport.drawOnTacticalMap) {
      this.airSupport.drawOnTacticalMap(ctx, toMapX, toMapZ);
    }

    const bhSt = this.blackhawk.getExtractStatus ? this.blackhawk.getExtractStatus() : { state: 'IDLE' };
    const hx = toMapX(this.blackhawk.x), hz = toMapZ(this.blackhawk.z);
    if (bhSt.targetX !== undefined && bhSt.state !== 'IDLE') {
      ctx.save(); ctx.strokeStyle = '#7ad4ff'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(hx, hz); ctx.lineTo(toMapX(bhSt.targetX), toMapZ(bhSt.targetZ)); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = this.blackhawk.destroyed ? '#4a3d39' : '#78c6ff';
    ctx.fillRect(hx - 6, hz - 6, 12, 12);
    ctx.fillStyle = '#0e1418'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText('BH', hx, hz + 3);
    if (bhSt.eta > 0) { ctx.fillStyle = '#9be0ff'; ctx.fillText(`${Math.ceil(bhSt.eta)}s`, hx, hz - 9); }

    ctx.save(); ctx.translate(toMapX(this.player.x), toMapZ(this.player.z)); ctx.rotate(-this.player.yaw);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(12,14,12,0.86)'; ctx.fillRect(0, H - 18, W, 18);
    ctx.fillStyle = '#e8dcc0'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`WAR MAP · ${Math.round(half * 2)}M · 25 CITIES`, 8, H - 6);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(this.player.x)}, ${Math.round(-this.player.z)}`, W - 8, H - 6);
  }
}
