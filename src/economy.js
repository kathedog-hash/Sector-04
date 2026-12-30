export const PRICES = {
  weapons: {
    m4: 0,
    lmg: 2800,
    sniper: 3500,
    fastar: 5500,
    rpg: 8000
  },
  attachments: {
    suppressor: 900,
    bipod: 650,
    foregrip: 550,
    optic: 800,
    irLaser: 750
  },
  supplies: {
    ammo60: 160,
    rocket1: 350,
    smoke1: 200,
    frag2: 300,
    flash2: 220,
    c4: 450,
    plate1: 200,
    bandage2: 180,
    medkit1: 300
  },
  vehicles: {
    jeep: 3000,
    truck: 2500,
    apc: 7500,
    tank: 14000,
    heli: 11000
  },
  jets: {
    a10: 12500,
    f16: 20000,
    f18: 22000
  },
  strikes: {
    jdam: 1800,
    napalm: 1900,
    v_mk82: 1700,
    carpet: 2100,
    mav: 2400,
    pave: 2000,
    brrrt: 1400,
    hydra: 1600,
    hcas: 2200
  },
  units: {
    rifleman: 1200,
    gunner: 1800,
    at: 2200,
    sniper: 2400,
    medic: 1600
  }
};

export const REWARDS = {
  kill: 450,
  headshotBonus: 150,
  vehicleKill: 600,
  sectorCapture: 6500,
  majorSectorCapture: 12000,
  passivePerCity: 400,
  passivePerMajor: 800,
  passiveInterval: 10.0
};

export function fmtMoney(n) {
  return '$' + Math.max(0, Math.round(n)).toLocaleString('en-US');
}

export class EconomySystem {
  constructor(opts) {
    this.money = 25000;
    this.startMoney = 35000;
    this.onToast = opts.onToast || (() => {});
    this.getInv = opts.getInv || (() => null);
    this.getSectors = opts.getSectors || (() => []);
    this.getTacticalGear = opts.getTacticalGear || (() => null);
    this.vehicles = opts.vehicles || null;
    this.blackhawk = opts.blackhawk || null;
    this.squad = opts.squad || null;
    this.getPlayer = opts.getPlayer || (() => ({ x: 0, z: 0 }));
    this.onWeaponUnlock = opts.onWeaponUnlock || (() => {});
    this.onInventoryDirty = opts.onInventoryDirty || (() => {});

    this.ownedWeapons = new Set(['m4']);
    this.ownedAttachments = new Set();
    this.ownedJets = new Set();
    this.lastOwners = new Map();
    this.passiveTimer = REWARDS.passiveInterval;
    this.open = false;
    this.tab = 'weapons';

    this._buildHudBadge();
    this._buildShopModal();
  }

  reset() {
    this.money = this.startMoney;
    this.ownedWeapons = new Set(['m4']);
    this.ownedAttachments = new Set();
    this.ownedJets = new Set();
    this.lastOwners.clear();
    this.passiveTimer = REWARDS.passiveInterval;
    this.updateBadge();
    if (this.open) this.refresh();
  }

  addMoney(amt, reason = '') {
    this.money += Math.round(amt);
    this.updateBadge();
    if (reason) this.onToast(`+${fmtMoney(amt)} · ${reason}`);
    if (this.open) this.refresh();
  }

  canAfford(amt) {
    return this.money >= amt;
  }

  spend(amt, label = '') {
    if (this.money < amt) {
      this.onToast(`NEED ${fmtMoney(amt)} (HAVE ${fmtMoney(this.money)})`);
      return false;
    }
    this.money -= Math.round(amt);
    this.updateBadge();
    if (label) this.onToast(`-${fmtMoney(amt)} · ${label}`);
    if (this.open) this.refresh();
    return true;
  }

  hasWeapon(id) { return this.ownedWeapons.has(id); }
  hasAttachment(id) { return this.ownedAttachments.has(id); }
  hasJet(type) { return this.ownedJets.has(type); }
  getStrikeCost(strikeId) { return PRICES.strikes[strikeId] || 1800; }

  rewardKill(isHead = false, isVehicle = false) {
    if (isVehicle) {
      this.addMoney(REWARDS.vehicleKill, 'VEHICLE DESTROYED');
      return;
    }
    const amt = REWARDS.kill + (isHead ? REWARDS.headshotBonus : 0);
    this.addMoney(amt, isHead ? 'HEADSHOT KILL' : 'HOSTILE DOWN');
  }

  update(dt, mapState) {
    if (!mapState || !mapState.sectors) return;
    let stdHeld = 0, majHeld = 0;

    for (let i = 0; i < mapState.sectors.length; i++) {
      const s = mapState.sectors[i];
      const prev = this.lastOwners.get(s.id);
      const isMajor = !!s.isMajor;
      if (s.owner === 1) {
        if (isMajor) majHeld++;
        else stdHeld++;
      }
      if (prev !== undefined && prev !== 1 && s.owner === 1) {
        const bonus = isMajor ? REWARDS.majorSectorCapture : REWARDS.sectorCapture;
        this.addMoney(bonus, `CAPTURED SEC ${s.id} ${s.name}`);
      }
      this.lastOwners.set(s.id, s.owner);
    }

    const income = stdHeld * REWARDS.passivePerCity + majHeld * REWARDS.passivePerMajor;
    if (income > 0) {
      this.passiveTimer -= dt;
      if (this.passiveTimer <= 0) {
        this.passiveTimer = REWARDS.passiveInterval;
        this.addMoney(income, `CITY TAX (${stdHeld + majHeld} HELD)`);
      }
    } else {
      this.passiveTimer = REWARDS.passiveInterval;
    }

    this._lastIncome = income;
    this._lastHeld = stdHeld + majHeld;
  }

  _buildHudBadge() {
    const pill = document.createElement('div');
    pill.id = 'eco-hud-pill';
    pill.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));top:max(92px,calc(env(safe-area-inset-top) + 84px));display:none;align-items:center;z-index:16;font-family:monospace;pointer-events:auto;';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'SHOP';
    btn.style.cssText = 'padding:5px 10px;background:rgba(54,44,18,0.92);border:1px solid #e0be62;color:#fff4d0;font:bold 10px monospace;border-radius:5px;touch-action:none;text-align:center;';
    btn.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      this.setOpen(!this.open);
    });

    pill.append(btn);
    document.body.appendChild(pill);
    this.hudPill = pill;
    this.balEl = null;
    this.shopBtn = btn;

    window.addEventListener('resize', () => this._positionUnderJets());
    window.addEventListener('orientationchange', () => setTimeout(() => this._positionUnderJets(), 160));
  }

  _positionUnderJets() {
    if (!this.hudPill) return;
    const jetsBtn = document.getElementById('btn-jets');
    if (jetsBtn && jetsBtn.offsetParent !== null) {
      const r = jetsBtn.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this.hudPill.style.left = Math.round(r.left) + 'px';
        this.hudPill.style.right = 'auto';
        this.hudPill.style.top = Math.round(r.bottom + 5) + 'px';
        if (this.shopBtn) this.shopBtn.style.minWidth = Math.round(r.width) + 'px';
        return;
      }
    }
    this.hudPill.style.left = 'auto';
    this.hudPill.style.right = 'max(12px,env(safe-area-inset-right))';
    this.hudPill.style.top = 'max(92px,calc(env(safe-area-inset-top) + 84px))';
  }

  setHudVisible(vis) {
    if (!this.hudPill) return;
    this.hudPill.style.display = vis ? 'flex' : 'none';
    if (vis) requestAnimationFrame(() => this._positionUnderJets());
  }

  updateBadge() {
    if (this.modalBalEl) {
      const inc = this._lastIncome || 0;
      this.modalBalEl.textContent = `${fmtMoney(this.money)}  ·  +${fmtMoney(inc)} / 10s (${this._lastHeld || 0} CITIES)`;
    }
  }

  setOpen(open) {
    this.open = !!open;
    if (this.modal) this.modal.style.display = this.open ? 'flex' : 'none';
    if (this.open) this.refresh();
  }
  _buildShopModal() {
    const modal = document.createElement('div');
    modal.id = 'eco-shop-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(10,14,12,0.93);z-index:36;display:none;flex-direction:column;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#edf2e6;user-select:none;touch-action:none;';

    const card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:780px;max-height:92vh;background:rgba(18,22,18,0.97);border:1px solid rgba(224,190,98,0.58);border-radius:6px;display:flex;flex-direction:column;gap:8px;padding:10px;overflow:hidden;';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid rgba(224,190,98,0.3);padding-bottom:6px;';
    const titleWrap = document.createElement('div');
    titleWrap.innerHTML = '<div style="font-size:12px;font-weight:700;letter-spacing:0.14em;color:#f0cf6c;">REQUISITION // ARMORY & SUPPORT</div>';
    const modalBal = document.createElement('div');
    modalBal.style.cssText = 'font-size:11px;font-weight:700;color:#9bf28f;margin-top:2px;';
    modalBal.textContent = fmtMoney(this.money);
    titleWrap.appendChild(modalBal);

    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'CLOSE';
    closeBtn.style.cssText = 'background:#4c2824;border:1px solid #d49a86;color:#fff2ee;border-radius:4px;padding:6px 14px;font:bold 11px monospace;';
    closeBtn.onclick = () => this.setOpen(false);
    top.append(titleWrap, closeBtn);

    const tabsRow = document.createElement('div');
    tabsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;';
    this.tabBtns = {};
    const tabDefs = [
      ['weapons', 'GUNS'],
      ['gear', 'GEAR / MEDS'],
      ['attach', 'ATTACH'],
      ['vehicles', 'VEHICLES'],
      ['jets', 'JETS'],
      ['units', 'UNITS']
    ];
    for (const [id, lbl] of tabDefs) {
      const b = document.createElement('button');
      b.textContent = lbl;
      b.style.cssText = 'flex:1;min-width:70px;padding:7px 4px;border-radius:4px;font:bold 10px monospace;border:1px solid rgba(180,170,130,0.4);background:rgba(28,32,26,0.9);color:#e6eadf;';
      b.onclick = () => { this.tab = id; this.refresh(); };
      tabsRow.appendChild(b);
      this.tabBtns[id] = b;
    }

    const list = document.createElement('div');
    list.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:7px;overflow-y:auto;padding-right:2px;max-height:64vh;-webkit-overflow-scrolling:touch;';

    card.append(top, tabsRow, list);
    modal.appendChild(card);
    document.body.appendChild(modal);

    this.modal = modal;
    this.modalBalEl = modalBal;
    this.listEl = list;
  }

  _addItemCard(title, desc, price, owned, btnLabel, onClick, disabled = false) {
    const el = document.createElement('div');
    el.style.cssText = 'display:flex;flex-direction:column;gap:5px;padding:8px;background:rgba(24,30,24,0.92);border:1px solid rgba(150,175,140,0.3);border-radius:5px;';
    const t = document.createElement('div');
    t.style.cssText = 'font:bold 11px monospace;color:#f5f2e4;';
    t.textContent = title;
    const d = document.createElement('div');
    d.style.cssText = 'font:10px monospace;color:#b8c4b0;line-height:1.3;flex:1;';
    d.textContent = desc;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = owned ? btnLabel : `${btnLabel} · ${fmtMoney(price)}`;
    const canBuy = owned || (!disabled && this.money >= price);
    b.disabled = disabled || (!owned && !canBuy);
    b.style.cssText = `padding:7px;border-radius:4px;font:bold 10px monospace;border:1px solid ${owned ? '#78f090' : (canBuy ? '#e0be62' : '#555852')};background:${owned ? '#26442c' : (canBuy ? '#52441c' : '#2a2c28')};color:${owned ? '#dcffe2' : (canBuy ? '#fff4cc' : '#8a8e86')};`;
    b.onclick = () => onClick();
    el.append(t, d, b);
    this.listEl.appendChild(el);
  }

  refresh() {
    if (!this.open || !this.listEl) return;
    this.updateBadge();
    for (const k of Object.keys(this.tabBtns)) {
      const active = k === this.tab;
      this.tabBtns[k].style.borderColor = active ? '#f0cf6c' : 'rgba(180,170,130,0.35)';
      this.tabBtns[k].style.background = active ? '#4a3d1a' : 'rgba(28,32,26,0.9)';
    }
    this.listEl.innerHTML = '';
    const inv = this.getInv();
    const gear = this.getTacticalGear();

    if (this.tab === 'weapons') {
      const defs = [
        ['m4', 'M4 CARBINE', 'Balanced assault rifle. Reliable all-round.'],
        ['lmg', 'M249 LMG', '100-round suppressive belt-fed machine gun.'],
        ['sniper', 'M24 SNIPER', 'Long-range high-damage scoped rifle.'],
        ['fastar', 'FAST-AR', 'High-ROF close-quarters assault rifle.'],
        ['rpg', 'RPG-7 LAUNCHER', 'Anti-armor rocket launcher for walls & tanks.']
      ];
      for (const [id, name, desc] of defs) {
        const owned = this.ownedWeapons.has(id);
        this._addItemCard(name, desc, PRICES.weapons[id], owned, owned ? 'EQUIP' : 'BUY', () => {
          if (owned) { this.onWeaponUnlock(id, true); return; }
          if (this.spend(PRICES.weapons[id], name)) {
            this.ownedWeapons.add(id);
            this.onWeaponUnlock(id, true);
            this.onInventoryDirty();
          }
        });
      }
    } else if (this.tab === 'attach') {
      const defs = [
        ['suppressor', 'SUPPRESSOR', 'Quiet shots + no muzzle flash for night raids.'],
        ['bipod', 'BIPOD', 'Auto-deploys PRONE: -65% recoil & bloom.'],
        ['foregrip', 'FOREGRIP', 'Tighter recoil control while standing/ADS.'],
        ['optic', 'TACTICAL OPTIC', 'Sharper aim stability & faster recovery.'],
        ['irLaser', 'IR LASER + STROBE', 'NVG-visible green rifle laser & IFF strobe.']
      ];
      for (const [id, name, desc] of defs) {
        const owned = this.ownedAttachments.has(id);
        const on = gear && gear.attachments[id];
        this._addItemCard(name, desc, PRICES.attachments[id], owned, owned ? (on ? 'ON (TOGGLE)' : 'OFF (TOGGLE)') : 'BUY', () => {
          if (owned) { if (gear) gear.toggleAttachment(id); this.refresh(); return; }
          if (this.spend(PRICES.attachments[id], name)) {
            this.ownedAttachments.add(id);
            if (gear) gear.enableAttachment(id);
            this.refresh();
          }
        });
      }
    } else if (this.tab === 'gear') {
      this._addItemCard('FRAG GRENADE (×2)', 'Bouncing high-explosive room clearer.', PRICES.supplies.frag2, false, 'BUY', () => {
        if (gear && this.spend(PRICES.supplies.frag2, '+2 FRAG')) { gear.counts.frag += 2; gear.syncUi(); }
      });
      this._addItemCard('FLASHBANG (×2)', 'Stuns & blinds defenders before entry.', PRICES.supplies.flash2, false, 'BUY', () => {
        if (gear && this.spend(PRICES.supplies.flash2, '+2 FLASH')) { gear.counts.flash += 2; gear.syncUi(); }
      });
      this._addItemCard('BREACH CHARGE / C4', 'Sticks to walls/doors & blows compound gaps.', PRICES.supplies.c4, false, 'BUY', () => {
        if (gear && this.spend(PRICES.supplies.c4, '+1 C4 CHARGE')) { gear.counts.c4 += 1; gear.syncUi(); }
      });
      this._addItemCard('ARMOR PLATE (×1)', 'Inserts +50 ballistic plate (absorbs 60% dmg).', PRICES.supplies.plate1, false, 'BUY', () => {
        if (gear && this.spend(PRICES.supplies.plate1, '+1 ARMOR PLATE')) { gear.counts.plates += 1; gear.syncUi(); }
      });
      this._addItemCard('BANDAGE (×2)', 'Fast +45 HP field wrap behind cover.', PRICES.supplies.bandage2, false, 'BUY', () => {
        if (gear && this.spend(PRICES.supplies.bandage2, '+2 BANDAGES')) { gear.counts.bandages += 2; gear.syncUi(); }
      });
      this._addItemCard('MEDKIT (×1)', 'Full trauma kit (+55 HP in Inventory).', PRICES.supplies.medkit1, false, 'BUY', () => {
        if (inv && this.spend(PRICES.supplies.medkit1, '+1 MEDKIT')) { inv.medkits += 1; this.onInventoryDirty(); }
      });
      this._addItemCard('AMMO PACK (+60)', '60 rifle / LMG / sniper rounds.', PRICES.supplies.ammo60, false, 'BUY', () => {
        if (inv && this.spend(PRICES.supplies.ammo60, '+60 AMMO')) { inv.ammoPack += 60; this.onInventoryDirty(); }
      });
      this._addItemCard('RPG ROCKET (+1)', 'Anti-armor / wall-breach warhead.', PRICES.supplies.rocket1, false, 'BUY', () => {
        if (inv && this.spend(PRICES.supplies.rocket1, '+1 ROCKET')) { inv.rockets += 1; this.onInventoryDirty(); }
      });
      this._addItemCard('RED SMOKE LZ (+1)', 'Marks LZ for Black Hawk pickup.', PRICES.supplies.smoke1, false, 'BUY', () => {
        if (inv && this.spend(PRICES.supplies.smoke1, '+1 RED SMOKE')) { inv.smoke += 1; this.onInventoryDirty(); }
      });
    } else if (this.tab === 'vehicles') {
      const vDefs = [
        ['jeep', 'HUMVEE / JEEP', 'Fast 4-seat scout w/ roof MG. Spawns in garage.'],
        ['truck', 'SUPPLY TRUCK', 'Transport truck w/ ammo & rocket trunk.'],
        ['apc', 'APC / IFV', 'Armored troop carrier w/ autocannon.'],
        ['tank', 'MAIN BATTLE TANK', 'Heavy armor & 120mm main cannon.']
      ];
      for (const [id, name, desc] of vDefs) {
        this._addItemCard(name, desc, PRICES.vehicles[id], false, 'SPAWN', () => {
          if (this.vehicles && this.spend(PRICES.vehicles[id], name)) {
            this.vehicles.spawnInGarage(id);
            this.setOpen(false);
          }
        });
      }
      this._addItemCard('UH-60 BLACK HAWK', 'Respawn fresh helicopter on Superbase helipad.', PRICES.vehicles.heli, false, 'DEPLOY', () => {
        if (this.blackhawk && this.spend(PRICES.vehicles.heli, 'UH-60 HELIPAD')) {
          this.blackhawk.respawnAtHelipad();
          this.setOpen(false);
        }
      });
    } else if (this.tab === 'jets') {
      const jDefs = [
        ['a10', 'A-10 WARTHOG', 'Armored CAS jet w/ 30mm GAU-8 & rockets.'],
        ['f16', 'F-16 FALCON', 'Agile multirole fighter w/ JDAM & Mavericks.'],
        ['f18', 'F/A-18 HORNET', 'Twin-engine naval jet w/ heavy bomb load.']
      ];
      for (const [id, name, desc] of jDefs) {
        const owned = this.ownedJets.has(id);
        this._addItemCard(name, desc + ' (Air strikes still available per call-in.)', PRICES.jets[id], owned, owned ? 'OWNED' : 'UNLOCK', () => {
          if (owned) { this.onToast(`${name} UNLOCKED — TAP JETS TO FLY`); return; }
          if (this.spend(PRICES.jets[id], `${name} UNLOCKED`)) {
            this.ownedJets.add(id);
            this.onToast(`${name} READY IN FLIGHT HANGAR!`);
          }
        });
      }
    } else if (this.tab === 'units') {
      const uDefs = [
        ['rifleman', 'RIFLEMAN', 'M4 assault infantry for your squad.'],
        ['gunner', 'LMG GUNNER', 'Heavy suppressive fire support soldier.'],
        ['at', 'AT SPECIALIST', 'Anti-tank rocket trooper.'],
        ['sniper', 'SNIPER', 'Long-range marksman cover.'],
        ['medic', 'COMBAT MEDIC', 'Supports squad survivability in city pushes.']
      ];
      for (const [id, name, desc] of uDefs) {
        this._addItemCard(name, desc, PRICES.units[id], false, 'RECRUIT', () => {
          if (!this.squad) return;
          const p = this.getPlayer();
          if (typeof this.squad.spawnPurchasedUnit === 'function') {
            if (this.spend(PRICES.units[id], name)) this.squad.spawnPurchasedUnit(id, p.x, p.z);
          } else if (typeof this.squad.respawnPlayerSupport === 'function') {
            if (this.spend(PRICES.units[id], 'SQUAD REINFORCEMENT')) this.squad.respawnPlayerSupport(p.x, p.z);
          } else {
            this.onToast('PASTE squad.js TO ENABLE DIRECT UNIT SPAWNS');
          }
        });
      }
    }
  }
}
