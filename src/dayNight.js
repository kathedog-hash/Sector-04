import * as THREE from 'three';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const START_UTC_MS = Date.UTC(2003, 2, 20, 6, 30, 0);
const GAME_MS_PER_REAL_SEC = 48000;

function makeLightPoolTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,216,138,0.58)');
  g.addColorStop(0.45, 'rgba(255,188,104,0.24)');
  g.addColorStop(1.0, 'rgba(255,165,75,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

const _downAxis = new THREE.Vector3(0, -1, 0);
const _tmpDir = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _white = new THREE.Color(0xffffff);

export class DayNightSystem {
  constructor(scene, renderer, sun, hemi, audio, resEl) {
    this.scene = scene; this.renderer = renderer; this.sun = sun; this.hemi = hemi; this.audio = audio;
    this.skyDome = null; this.dustPts = null;
    this.elapsedRealSec = 0;
    this.isNight = false;
    this.nightFactor = 0;
    this._lightsActive = false;
    this._clockTimer = 1.0;
    this._lightCullTimer = 1.0;
    this._hourF = 6.5;

    this.clockEl = document.createElement('div');
    this.clockEl.style.cssText = 'font-size:9px;opacity:0.78;letter-spacing:0.4px;margin-top:1px;';
    this.clockEl.textContent = 'MAR 20, 2003 · 06:30';
    if (resEl && resEl.parentElement) resEl.parentElement.appendChild(this.clockEl);
    this._lastClockText = '';

    // Single parent group lets Three.js skip ALL streetlamp/shop meshes in 1 check during daytime!
    this.lightGroup = new THREE.Group();
    this.lightGroup.visible = false;
    scene.add(this.lightGroup);

    this.lights = [];
    this.searchlights = [];
    this.pointPool = [];
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xffb866, 0, 36, 0.55);
      pl.visible = false;
      scene.add(pl);
      this.pointPool.push(pl);
    }

    this.vehSpot = new THREE.SpotLight(0xfff2d2, 0, 160, 0.56, 0.45, 0.35);
    this.vehSpot.visible = false;
    scene.add(this.vehSpot, this.vehSpot.target);

    this.vehFill = new THREE.PointLight(0xffefc4, 0, 52, 0.45);
    this.vehFill.visible = false;
    scene.add(this.vehFill);

    this.matBulbOn = new THREE.MeshBasicMaterial({ color: 0xffdf96 });
    this.matBulbOff = new THREE.MeshBasicMaterial({ color: 0x262824 });
    this.matCone = new THREE.MeshBasicMaterial({ color: 0xffc978, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
    this.matSearchCone = new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    this.matPool = new THREE.MeshBasicMaterial({ map: makeLightPoolTex(), transparent: true, depthWrite: false });
    this.bulbGeo = new THREE.SphereGeometry(0.14, 5, 4);
    this.coneGeo = new THREE.ConeGeometry(4.2, 6.2, 7, 1, true); this.coneGeo.translate(0, -3.1, 0);
    this.searchConeGeo = new THREE.ConeGeometry(4.5, 1.0, 8, 1, true); this.searchConeGeo.translate(0, -0.5, 0);
    this.poolGeo = new THREE.PlaneGeometry(11.5, 11.5); this.poolGeo.rotateX(-Math.PI / 2);

    this.heliGroundPool = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), this.matPool);
    this.heliGroundPool.rotation.x = -Math.PI / 2;
    this.heliGroundPool.visible = false;
    scene.add(this.heliGroundPool);

    // Locked-in golden-hour sunlit desert haze & high-contrast sky/shadow palette (matches world.js!)
    this._cDaySky = new THREE.Color(0xd6c29d);
    this._cDuskSky = new THREE.Color(0xa66b47);
    this._cNightSky = new THREE.Color(0x05070e);
    this._cNvgSky = new THREE.Color(0x102c17);
    this._cTmp = new THREE.Color();
    this._cDayHemiTop = new THREE.Color(0x96b4d8);
    this._cNightHemiTop = new THREE.Color(0x0d1424);
    this._cNvgHemiTop = new THREE.Color(0x88d498);
    this._cDayHemiBot = new THREE.Color(0x4e3f2b);
    this._cNightHemiBot = new THREE.Color(0x06070a);
    this._cNvgHemiBot = new THREE.Color(0x3a6442);
    this._cDaySun = new THREE.Color(0xffebc0);
    this._cDuskSun = new THREE.Color(0xff8c44);
    this._cDomeTint = new THREE.Color(0xffffff);
    this._cNightDome = new THREE.Color(0x05070e);
    this._cDuskDome = new THREE.Color(0xdd9468);
    this._cNvgDome = new THREE.Color(0x4a8c58);
    this._poolTimer = 0;
  }

  bindWorldRefs(skyDome, dustPts) {
    this.skyDome = skyDome; this.dustPts = dustPts;
  }

  registerLight(x, y, z, groundY, isShop = false) {
    const bulb = new THREE.Mesh(this.bulbGeo, this.matBulbOff);
    bulb.position.set(x, y, z); bulb.userData.dynamic = true;
    const coneH = Math.max(1.5, y - groundY);
    const cone = new THREE.Mesh(this.coneGeo, this.matCone);
    cone.position.set(x, y, z);
    cone.scale.set(isShop ? 0.52 : 1.0, coneH / 6.2, isShop ? 0.52 : 1.0);
    cone.visible = false; cone.userData.dynamic = true;

    const pool = new THREE.Mesh(this.poolGeo, this.matPool);
    pool.position.set(x, groundY + 0.115, z);
    pool.scale.setScalar(isShop ? 0.62 : 1.05);
    pool.visible = false; pool.userData.dynamic = true;

    this.lightGroup.add(bulb, cone, pool);
    this.lights.push({ x, y, z, groundY, isShop, alive: true, on: false, bulb, cone, pool });
  }

  registerSearchlight(x, y, z, tx, ty, tz) {
    const bulb = new THREE.Mesh(this.bulbGeo, this.matBulbOff);
    bulb.position.set(x, y, z); bulb.scale.setScalar(1.6); bulb.userData.dynamic = true;

    const cone = new THREE.Mesh(this.searchConeGeo, this.matSearchCone);
    cone.position.set(x, y, z);
    cone.visible = false; cone.userData.dynamic = true;

    const pool = new THREE.Mesh(this.poolGeo, this.matPool);
    pool.position.set(tx, ty + 0.13, tz);
    pool.scale.setScalar(1.4);
    pool.visible = false; pool.userData.dynamic = true;

    this.lightGroup.add(bulb, cone, pool);
    const phase = this.searchlights.length * 1.15;
    const s = { x, y, z, tx, ty, tz, phase, on: false, bulb, cone, pool };
    this._aimSearchlight(s, 0);
    this.searchlights.push(s);
  }

  _aimSearchlight(s, sweepOff) {
    const sx = s.tx + Math.sin(sweepOff) * 14 * (Math.abs(s.tx - s.x) > Math.abs(s.tz - s.z) ? 0.35 : 1.0);
    const sz = s.tz + Math.cos(sweepOff) * 14 * (Math.abs(s.tz - s.z) > Math.abs(s.tx - s.x) ? 0.35 : 1.0);
    const dx = sx - s.x, dy = s.ty - s.y, dz = sz - s.z;
    const len = Math.max(2, Math.hypot(dx, dy, dz));
    _tmpDir.set(dx / len, dy / len, dz / len);
    s.cone.quaternion.setFromUnitVectors(_downAxis, _tmpDir);
    s.cone.scale.set(1.15, len, 1.15);
    s.pool.position.set(sx, s.ty + 0.13, sz);
  }

  _playGlassBreak() {
    const ctx = this.audio.ctx, buf = this.audio.noiseBuf;
    if (!ctx || !buf || this.audio.muted) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    s.connect(hp); hp.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + 0.20);
  }

  hitLight(x0, y0, z0, x1, y1, z1) {
    if (!this._lightsActive) return null;
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
    const segLen2 = sx * sx + sy * sy + sz * sz;
    if (segLen2 < 1e-6) return null;
    for (let i = 0; i < this.lights.length; i++) {
      const l = this.lights[i];
      if (!l.alive || !l.on) continue;
      if (Math.max(x0, x1) < l.x - 0.8 || Math.min(x0, x1) > l.x + 0.8 || Math.max(z0, z1) < l.z - 0.8 || Math.min(z0, z1) > l.z + 0.8) continue;
      const t = Math.max(0, Math.min(1, ((l.x - x0) * sx + (l.y - y0) * sy + (l.z - z0) * sz) / segLen2));
      const cx = x0 + sx * t, cy = y0 + sy * t, cz = z0 + sz * t;
      if (Math.hypot(cx - l.x, cy - l.y, cz - l.z) < 0.48) {
        l.alive = false; l.on = false;
        l.bulb.material = this.matBulbOff;
        l.cone.visible = false; l.pool.visible = false;
        this._playGlassBreak();
        this._poolTimer = 99;
        return { x: l.x, y: l.y, z: l.z };
      }
    }
    return null;
  }

  update(dt, px, pz, activeVeh, activeHeli, camera = null, nvgOn = false, flashlightOn = false, getGroundY = null) {
    this.elapsedRealSec += dt;

    this._clockTimer += dt;
    if (this._clockTimer >= 0.5) {
      this._clockTimer = 0;
      const simDate = new Date(START_UTC_MS + this.elapsedRealSec * GAME_MS_PER_REAL_SEC);
      const hr = simDate.getUTCHours(), min = simDate.getUTCMinutes();
      this._hourF = hr + min / 60 + simDate.getUTCSeconds() / 3600;
      const clockStr = `${MONTHS[simDate.getUTCMonth()]} ${String(simDate.getUTCDate()).padStart(2, '0')}, ${simDate.getUTCFullYear()} · ${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      if (clockStr !== this._lastClockText) {
        this._lastClockText = clockStr;
        this.clockEl.textContent = clockStr;
      }
    }

    const hourF = this._hourF;
    const sunElev = Math.sin(((hourF - 6) / 24) * Math.PI * 2);
    const dayAmt = Math.max(0, Math.min(1, (sunElev + 0.08) / 0.34));
    const twilight = Math.max(0, 1 - Math.abs(sunElev) / 0.24) * (sunElev > -0.24 ? 1 : 0);
    this.nightFactor = 1 - dayAmt;
    const wantLightsOn = hourF >= 17.75 || hourF < 6.15;
    this.isNight = this.nightFactor > 0.55;

    this._cTmp.copy(this._cNightSky).lerp(this._cDaySky, dayAmt);
    if (twilight > 0.01) this._cTmp.lerp(this._cDuskSky, twilight * 0.62);
    if (nvgOn) this._cTmp.lerp(this._cNvgSky, 0.72 * this.nightFactor + 0.25);
    this.scene.background.copy(this._cTmp);
    this.scene.fog.color.copy(this._cTmp);

    if (this.skyDome) {
      this._cDomeTint.copy(this._cNightDome).lerp(_white, dayAmt);
      if (twilight > 0.01) this._cDomeTint.lerp(this._cDuskDome, twilight * 0.58);
      if (nvgOn) this._cDomeTint.lerp(this._cNvgDome, 0.75 * this.nightFactor + 0.2);
      this.skyDome.material.color.copy(this._cDomeTint);
    }
    if (this.dustPts) this.dustPts.material.opacity = 0.06 + dayAmt * 0.42;

    if (this.hemi) {
      this.hemi.color.copy(this._cNightHemiTop).lerp(this._cDayHemiTop, dayAmt);
      this.hemi.groundColor.copy(this._cNightHemiBot).lerp(this._cDayHemiBot, dayAmt);
      // Lower ambient fill (0.74 max) keeps building corners & sides dramatically sculpted with 0 shadows!
      let hInt = 0.06 + dayAmt * 0.68;
      if (nvgOn) {
        this.hemi.color.lerp(this._cNvgHemiTop, 0.85);
        this.hemi.groundColor.lerp(this._cNvgHemiBot, 0.85);
        hInt = Math.max(hInt, 0.92);
      }
      this.hemi.intensity = hInt;
    }
    if (this.sun) {
      const az = ((hourF - 6) / 12) * Math.PI;
      // Slightly lower sun angle + stronger warm beam (2.02 max) for crisp 3D desert contrast
      const sx = -Math.cos(az) * 165, sy = Math.max(8, Math.sin(az) * 74);
      this.sun.position.set(sx, sy, 72);
      this.sun.intensity = dayAmt > 0.02 ? dayAmt * 2.02 : (nvgOn ? 0.30 : 0.0);
      this.sun.color.copy(this._cDaySun).lerp(this._cDuskSun, twilight * 0.78);
    }
    this.renderer.toneMappingExposure = nvgOn ? 1.38 : (0.76 + dayAmt * 0.34);

    if (wantLightsOn !== this._lightsActive) {
      this._lightsActive = wantLightsOn;
      this.lightGroup.visible = wantLightsOn;
      this._lightCullTimer = 1.0;
      if (!wantLightsOn) {
        for (const pl of this.pointPool) { pl.visible = false; pl.intensity = 0; }
        for (let i = 0; i < this.lights.length; i++) {
          const l = this.lights[i];
          l.on = false; l.cone.visible = false; l.pool.visible = false;
        }
        for (let i = 0; i < this.searchlights.length; i++) {
          const s = this.searchlights[i];
          s.on = false; s.cone.visible = false; s.pool.visible = false;
        }
      }
    }

    if (wantLightsOn) {
      this._lightCullTimer += dt;
      if (this._lightCullTimer >= 0.25) {
        this._lightCullTimer = 0;
        for (let i = 0; i < this.lights.length; i++) {
          const l = this.lights[i];
          if (!l.alive) continue;
          if (!l.on) { l.on = true; l.bulb.material = this.matBulbOn; }
          const near = Math.abs(l.x - px) < 200 && Math.abs(l.z - pz) < 200 && Math.hypot(l.x - px, l.z - pz) < 190;
          l.bulb.visible = near;
          l.cone.visible = near;
          l.pool.visible = near;
        }
      }

      for (let i = 0; i < this.searchlights.length; i++) {
        const s = this.searchlights[i];
        if (!s.on) { s.on = true; s.bulb.material = this.matBulbOn; }
        const near = Math.abs(s.x - px) < 420 && Math.abs(s.z - pz) < 420;
        s.cone.visible = near;
        s.pool.visible = near;
        if (near) this._aimSearchlight(s, this.elapsedRealSec * 0.42 + s.phase);
      }

      this._poolTimer += dt;
      if (this._poolTimer >= 0.25) {
        this._poolTimer = 0;
        const best = [];
        for (let i = 0; i < this.lights.length; i++) {
          const l = this.lights[i];
          if (!l.alive || !l.on) continue;
          if (Math.abs(l.x - px) > 95 || Math.abs(l.z - pz) > 95) continue;
          const d = Math.hypot(l.x - px, l.z - pz);
          if (d < 95) best.push({ l, d });
        }
        best.sort((a, b) => a.d - b.d);
        for (let p = 0; p < this.pointPool.length; p++) {
          const pl = this.pointPool[p];
          if (p < best.length) {
            const l = best[p].l;
            pl.position.set(l.x, l.y - 0.35, l.z);
            pl.intensity = l.isShop ? 14.0 : 22.0;
            pl.distance = l.isShop ? 26 : 36;
            pl.visible = true;
          } else {
            pl.visible = false; pl.intensity = 0;
          }
        }
      }
    }

    if (activeHeli && activeHeli.lightsOn) {
      const sy = Math.sin(activeHeli.yaw), cy = Math.cos(activeHeli.yaw);
      const tx = activeHeli.x - sy * 44, tz = activeHeli.z - cy * 44;
      const gy = getGroundY ? getGroundY(tx, tz) : 1.2;
      this.vehSpot.position.set(activeHeli.x - sy * 2.9, activeHeli.y + 0.65, activeHeli.z - cy * 2.9);
      this.vehSpot.target.position.set(tx, gy, tz);
      this.vehSpot.intensity = 78.0; this.vehSpot.distance = 220; this.vehSpot.angle = 0.48; this.vehSpot.decay = 0.32;
      this.vehSpot.visible = true;

      this.vehFill.position.set(tx, gy + 5.0, tz);
      this.vehFill.intensity = 28.0; this.vehFill.distance = 72; this.vehFill.decay = 0.40;
      this.vehFill.visible = true;

      this.heliGroundPool.position.set(tx, gy + 0.16, tz);
      const scl = Math.max(0.8, Math.min(2.4, 0.8 + (activeHeli.y - gy) * 0.03));
      this.heliGroundPool.scale.setScalar(scl);
      this.heliGroundPool.visible = true;
    } else if (activeVeh && activeVeh.headlights) {
      const sy = Math.sin(activeVeh.yaw), cy = Math.cos(activeVeh.yaw);
      this.vehSpot.position.set(activeVeh.x - sy * 2.4, activeVeh.y + 1.35, activeVeh.z - cy * 2.4);
      this.vehSpot.target.position.set(activeVeh.x - sy * 95, activeVeh.y - 0.6, activeVeh.z - cy * 95);
      this.vehSpot.intensity = 46.0; this.vehSpot.distance = 155; this.vehSpot.angle = 0.56; this.vehSpot.decay = 0.35;
      this.vehSpot.visible = true;

      this.vehFill.position.set(activeVeh.x - sy * 16, activeVeh.y + 2.2, activeVeh.z - cy * 16);
      this.vehFill.intensity = 16.0; this.vehFill.distance = 54; this.vehFill.decay = 0.45;
      this.vehFill.visible = true;

      this.heliGroundPool.visible = false;
    } else if (!activeVeh && !activeHeli && flashlightOn && camera) {
      camera.getWorldDirection(_camDir);
      this.vehSpot.position.copy(camera.position).addScaledVector(_camDir, 0.35);
      this.vehSpot.target.position.copy(camera.position).addScaledVector(_camDir, 40);
      this.vehSpot.intensity = 38.0; this.vehSpot.distance = 80; this.vehSpot.angle = 0.48; this.vehSpot.decay = 0.42;
      this.vehSpot.visible = true;

      this.vehFill.position.copy(camera.position).addScaledVector(_camDir, 4.5);
      this.vehFill.intensity = 8.0; this.vehFill.distance = 22; this.vehFill.decay = 0.55;
      this.vehFill.visible = true;

      this.heliGroundPool.visible = false;
    } else {
      this.vehSpot.visible = false; this.vehSpot.intensity = 0;
      this.vehFill.visible = false; this.vehFill.intensity = 0;
      this.heliGroundPool.visible = false;
    }
  }
}
