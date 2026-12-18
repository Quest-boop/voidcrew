'use strict';
/* ===================== VOIDCREW ROYALE — the match ===================== */
const TEAM_COLS = ['#4af0ff', '#ff7ad9', '#ffd04a', '#5aff8a'];
const STORM_PHASES = [
  { wait: 40, shrink: 30, ratio: 0.6, dps: 1 }, { wait: 30, shrink: 25, ratio: 0.55, dps: 2 }, { wait: 25, shrink: 22, ratio: 0.5, dps: 4 },
  { wait: 20, shrink: 20, ratio: 0.45, dps: 6 }, { wait: 15, shrink: 18, ratio: 0.4, dps: 8 }, { wait: 12, shrink: 22, ratio: 0.0, dps: 12 }
];
const HEAL_ORDER = ['medkit', 'battery', 'cell', 'patch'];

class Match {
  constructor(o) {
    this.o = o; this.road = !!o.road; this.heist = !!o.heist; this.fac = !!o.fac; this.coop = this.road || this.heist; this.sector = !!o.sector; this.night = !!o.night || this.sector; this.mode = MODES[o.mode || 'solos']; if (this.sector || this.coop) this.mode = Object.assign({}, this.mode, { players: this.mode.size }); if (this.fac) this.mode = Object.assign({}, this.mode, { players: Math.max(FAC.PLAYERS, this.mode.size) }); else if (this.night) this.mode = Object.assign({}, this.mode, { players: NIGHT_PLAYERS[o.mode || 'solos'] }); this.attract = !!o.attract; this.ranked = !!o.ranked && !this.night;
    this.phases = this.night ? STORM_PHASES.map(p => Object.assign({}, p, { wait: Math.round(p.wait * 1.4), shrink: Math.round(p.shrink * 1.25) })) : STORM_PHASES;
    if (typeof CustomMode !== 'undefined') CustomMode.pre(this, o);
    this.seed = o.seed || ((Math.random() * 1e9) | 0); this.rng = mkRng(this.seed + 3);
    this.I = this.fac ? new FacWorld(this.seed) : this.heist ? new HeistShip(this.seed) : this.road ? new RoadWorld(this.seed) : this.sector ? new Sector(this.seed, { n: SECTOR.N, night: true }) : new Island(this.seed, this.night ? { n: NIGHT.mapN, night: true } : null); const I = this.I; this.world = I;
    this.mapPx = I.N * TS; this.t = 0; this.phase = 'ship'; this.over = false;
    this.chars = []; this.teams = []; this.bullets = []; this.nades = []; this.rockets = []; this.parts = []; this.texts = []; this.dyn = []; this.beams = []; this.sounds = []; this.feed = [];
    this.loot = []; this.pods = []; this.boxes = []; this.drops = [];
    this.cam = { x: this.mapPx / 2, y: this.mapPx / 2, trauma: 0, kx: 0, ky: 0 }; this.hitstop = 0;
    this.lootGrid = new Map(); this.uid = 1;
    this.spawnLoot();
    // dropship path across the island
    const a = this.rng() * TAU, off = (this.rng() - 0.5) * this.mapPx * 0.3; const C = this.mapPx / 2, R = this.mapPx * 0.62;
    const px = -Math.sin(a) * off, py = Math.cos(a) * off;
    this.ship = { ax: C - Math.cos(a) * R + px, ay: C - Math.sin(a) * R + py, bx: C + Math.cos(a) * R + px, by: C + Math.sin(a) * R + py, ang: a, k: 0, dur: this.night ? 30 : 24 };
    this.ship.x = this.ship.ax; this.ship.y = this.ship.ay;
    // storm
    this.storm = { x: C, y: C, r: this.mapPx * 0.78, phase: -1, state: 'idle', t: 0, ox: C, oy: C, or: this.mapPx * 0.78, tx: C, ty: C, tr: this.mapPx * 0.78, dps: 1 };
    // teams & players
    const size = this.mode.size, total = this.mode.players, nTeams = Math.ceil(total / size);
    const bias = this.ranked ? clamp(Save.data.rp / 2200, 0, 1) : 0;
    for (let ti = 0; ti < nTeams; ti++) {
      const team = { id: ti, members: [], place: 0, out: false };
      for (let k = 0; k < size; k++) {
        const isP = !this.attract && ti === 0 && k === 0;
        const c = this.makeChar(isP, team, k, bias);
        team.members.push(c); this.chars.push(c);
      }
      this.teams.push(team);
    }
    this.player = this.attract ? null : this.chars[0];
    this.focus = this.player || this.chars[0];
    for (const c of this.chars) if (c.bot && !this.coop && !this.fac) BotAI.init(c, this);
    this.teamsLeft = nTeams; this.aliveCount = this.chars.length;
    this.supplyAt = this.night ? [110, 230] : [70, 150]; this.supplyIdx = 0;
    if (this.night) this.initNight();
    if (this.sector) this.initSector();
    if (this.road) this.initRoad();
    if (this.heist) this.initHeist();
    if (this.fac) this.initFac();
    Music.setMood(this.attract ? 'hub' : this.fac ? 'hub' : this.heist ? 'orbit' : this.road ? 'frost' : 'ember');
    if (this.cm) CustomMode.post(this);
  }
  makeChar(isP, team, k, bias) {
    const look = isP ? lookFromEq(Save.data.eq) : randomLook();
    const c = {
      id: this.uid++, name: isP ? Save.data.name : botName(), isPlayer: isP, bot: !isP, team, teamCol: TEAM_COLS[k % 4], look,
      x: this.ship ? this.ship.x : 0, y: 0, z: 0, vx: 0, vy: 0, kx: 0, ky: 0, r: 4,
      hp: 100, shield: 0, alive: true, knocked: false, knockHp: 0, state: 'ship', inv: [null, null, null, null, null], sel: 0,
      ammo: { light: 0, med: 0, shells: 0, heavy: 0, rockets: 0 }, pouch: { scope: 0, mag: 0, grip: 0, barrel: 0 },
      aim: 0, moveAng: 0, phase: rand(6), moving: false, recoil: 0, flash: 0, fireCd: 0, reloadT: 0, useT: 0, useDur: 0, useItem: null, ads: false,
      kills: 0, dmg: 0, act: null, cards: [], stamina: 100, sprint: false, lastHurt: -99, lastShot: -99, hidden: true, blink: rand(10), place: 0, dropT: 0
    };
    if (bias !== undefined && !isP) c.bias = bias;
    return c;
  }
  /* ---------------- loot ---------------- */
  rollRar(rich, min) {
    const w = [40, 30, 18, 9, 3].map((v, i) => v * Math.pow(Math.max(0.4, rich), i * 0.9)); let t = w.reduce((a, b) => a + b, 0), r = this.rng() * t;
    for (let i = 0; i < 5; i++) { r -= w[i]; if (r <= 0) return Math.max(min || 0, i); } return 4;
  }
  rollGun(rich, minR) {
    let t = 0; for (const k in GUN_WEIGHT) t += GUN_WEIGHT[k]; let r = this.rng() * t, id = 'rifle'; for (const k in GUN_WEIGHT) { r -= GUN_WEIGHT[k]; if (r <= 0) { id = k; break; } }
    const rar = this.rollRar(rich, Math.max(minR || 0, GUNS[id].minR)); return { kind: 'gun', id, rar, mag: 0, att: {} };
  }
  rollItem(rich, forceGun) {
    const r = this.rng();
    if (this.sector) { if (forceGun || r < 0.22) { const id = pick(['pistol', 'pistol', 'smg', 'scatter', 'rifle']); return { kind: 'gun', id, rar: this.rollRar(rich * 0.8, 0), mag: 0, att: {} }; } if (r < 0.5) return { kind: 'item', id: pick(['patch', 'patch', 'medkit', 'cell']), n: 1 }; if (r < 0.75) { const a = pick(['light', 'light', 'med', 'shells']); return { kind: 'ammo', id: a, n: Math.round(AMMO[a].box * 0.7) }; } if (r < 0.92) return { kind: 'item', id: 'flare', n: 1 }; return { kind: 'item', id: 'decoy', n: 1 }; }
    if (forceGun || r < 0.42) return this.rollGun(rich);
    if (r < 0.62) return { kind: 'item', id: pick(['patch', 'patch', 'cell', 'cell', 'medkit', 'battery']), n: 1 };
    if (r < 0.8) { const a = pick(Object.keys(AMMO)); return { kind: 'ammo', id: a, n: AMMO[a].box }; }
    if (r < 0.92) return { kind: 'att', id: pick(Object.keys(ATTACH)), rar: 2 + Math.min(2, Math.floor(this.rng() * 3 * rich * 0.8)) };
    if (this.night && this.rng() < 0.6) return this.rng() < 0.6 ? { kind: 'item', id: 'flare', n: 2 } : { kind: 'item', id: 'decoy', n: 1 };
    return { kind: 'item', id: 'nade', n: 2 };
  }
  dropItem(it, x, y, fling) {
    if (!it) return; delete it.taken; it.x = x; it.y = y; it.seed = rand(100); it.uid = this.uid++;
    if (fling) { const a = rand(TAU), s = rand(30, 90); it.vx = Math.cos(a) * s; it.vy = Math.sin(a) * s; }
    if (it.kind === 'gun' && it.mag === 0 && it.fresh !== false) it.mag = gunStats(it).mag;
    this.loot.push(it); this.gridAdd(it); this.lootEv(it);
  }
  gridKey(x, y) { return (Math.floor(x / 64) & 0xffff) | ((Math.floor(y / 64) & 0xffff) << 16); }
  gridAdd(it) { it.gk = this.gridKey(it.x, it.y); let a = this.lootGrid.get(it.gk); if (!a) { a = []; this.lootGrid.set(it.gk, a); } a.push(it); }
  gridDel(it) { const a = this.lootGrid.get(it.gk); if (a) { const i = a.indexOf(it); if (i >= 0) a.splice(i, 1); } }
  lootNear(x, y, r, out) {
    out = out || []; const x0 = Math.floor((x - r) / 64), x1 = Math.floor((x + r) / 64), y0 = Math.floor((y - r) / 64), y1 = Math.floor((y + r) / 64);
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const a = this.lootGrid.get((gx & 0xffff) | ((gy & 0xffff) << 16)); if (a) for (const it of a) if (d2(x, y, it.x, it.y) < r * r) out.push(it); }
    return out;
  }
  takeLoot(it) { it.taken = true; this.gridDel(it); this.nev({ t: 'lt', u: it.uid }); }
  spawnLoot() {
    const I = this.I;
    for (const s of I.lootSpots) {
      const it = this.rollItem(s.rich); this.dropItem(it, s.x, s.y);
      if (it.kind === 'gun') { const a = GUNS[it.id].ammo; this.dropItem({ kind: 'ammo', id: a, n: AMMO[a].box }, s.x + rand(-8, 8), s.y + rand(4, 8)); }
    }
    for (const s of I.podSpots) this.pods.push({ x: s.x, y: s.y, open: false, rich: s.rich * 1.25 });
    for (const s of I.ammoSpots) this.boxes.push({ x: s.x, y: s.y, open: false });
  }
  openPod(p, by) {
    if (p.open) return; p.open = true; this.nev({ t: 'po', i: this.pods.indexOf(p) }); Sound.play('artifact', this.vol(p.x, p.y) * 0.8);
    const g = this.rollGun(p.rich, 1); this.dropItem(g, p.x, p.y + 4, true);
    const a = GUNS[g.id].ammo; this.dropItem({ kind: 'ammo', id: a, n: AMMO[a].box * 2 }, p.x, p.y + 4, true);
    this.dropItem(this.rollItem(p.rich * 1.2), p.x, p.y + 4, true);
    if (this.rng() < 0.5) this.dropItem({ kind: 'item', id: this.rng() < 0.5 ? 'cell' : 'patch', n: 2 }, p.x, p.y + 4, true);
    for (let i = 0; i < 14; i++) this.spawnParticle(p.x, p.y - 8, { vx: rand(-60, 60), vy: rand(-90, -10), life: 0.7, size: 1, col: '#ffd04a', glow: 1, grav: 120 });
    this.light(p.x, p.y, 70, '#ffd04a', 0.4);
  }
  openBox(b, c) { if (b.open) return; b.open = true; this.nev({ t: 'bo', i: this.boxes.indexOf(b) }); Sound.play('reload', this.vol(b.x, b.y)); const want = c ? [...new Set(c.inv.filter(s => s && s.kind === 'gun').map(s => GUNS[s.id].ammo))] : []; for (let k = 0; k < 2; k++) { const a = want.length && Math.random() < 0.8 ? want[k % want.length] : pick(Object.keys(AMMO)); this.dropItem({ kind: 'ammo', id: a, n: AMMO[a].box }, b.x, b.y + 3, true); } }

  /* ---------------- fx helpers ---------------- */
  spawnParticle(x, y, o) { if (this.parts.length > 900) return; const p = { x, y, z: o.z || 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life || 0.5, max: o.life || 0.5, size: o.size || 1, col: o.col || '#fff', glow: o.glow || 0, grav: o.grav || 0, drag: o.drag || 0, type: o.type || 'p', r0: o.r0 || 0 }; this.parts.push(p); return p; }
  light(x, y, r, col, life) { this.dyn.push({ x, y, r, col, life, max: life }); }
  shake(a, x, y) { if (x !== undefined && this.focus && d2(x, y, this.focus.x, this.focus.y) > 220 * 220) return; this.cam.trauma = Math.min(1, this.cam.trauma + a); }
  text(x, y, str, col, big) { this.texts.push({ x, y, str: String(str), col, life: 0.9, big: !!big, vy: -40 }); }
  vol(x, y) { const f = this.focus; if (!f) return 0.3; const d = Math.sqrt(d2(x, y, f.x, f.y)); return clamp(1 - d / 420, 0, 1); }
  splat(x, y, col, n) { const g = this.I.baseG; g.globalAlpha = 0.5; g.fillStyle = col; for (let i = 0; i < (n || 6); i++) { const a = rand(TAU), r = rand(0, 6); g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.6), randi(1, 2), 1); } g.globalAlpha = 1; }
  feedMsg(html) { this.nev({ t: 'fd', h: html }); this.feed.unshift({ html, t: 6 }); if (this.feed.length > 6) this.feed.pop(); if (typeof UI !== 'undefined' && !this.attract) UI.feed(this.feed); }

  /* ---------------- collision ---------------- */
  blocked(x, y, r) { const I = this.I; return I.solid(x - r, y - r) || I.solid(x + r, y - r) || I.solid(x - r, y + r) || I.solid(x + r, y + r) || !!I.propHit(x, y, r); }
  move(c, dx, dy) {
    let hit = false;
    // already overlapping a solid prop (landed / rebooted on top of one): let them walk out of it
    // (pushed by something) — ease them out the near side instead of letting them walk through it and pop out the far side
    const inP = this.I.propHit(c.x, c.y, c.r);
    if (inP) { const I = this.I, ok = (x, y) => !(I.solid(x - c.r, y - c.r) || I.solid(x + c.r, y - c.r) || I.solid(x - c.r, y + c.r) || I.solid(x + c.r, y + c.r)); let ax = c.x - inP.x, ay = c.y - (inP.y - 2); const L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L; const push = Math.min(1.5, inP.solid + c.r - L);
      const d0 = d2(c.x, c.y, inP.x, inP.y - 2); if (ok(c.x + dx, c.y) && d2(c.x + dx, c.y, inP.x, inP.y - 2) >= d0 - 0.01) c.x += dx; const d1 = d2(c.x, c.y, inP.x, inP.y - 2); if (ok(c.x, c.y + dy) && d2(c.x, c.y + dy, inP.x, inP.y - 2) >= d1 - 0.01) c.y += dy;
      if (push > 0 && ok(c.x + ax * push, c.y + ay * push)) { c.x += ax * push; c.y += ay * push; } return false; }
    if (dx) { const nx = c.x + dx; if (!this.blocked(nx, c.y, c.r)) c.x = nx; else { hit = true; c.vx = 0; c.kx = 0; } }
    if (dy) { const ny = c.y + dy; if (!this.blocked(c.x, ny, c.r)) c.y = ny; else { hit = true; c.vy = 0; c.ky = 0; } }
    return hit;
  }
  freeSpot(x, y) { for (let r = 0; r < 120; r += 6) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!this.blocked(px, py, 5) && this.I.reach[this.I.idx(Math.floor(px / TS), Math.floor(py / TS))]) return { x: px, y: py }; } return this.I.nearestWalk(x, y); }
  /* can a body of radius r walk in a straight line from a to b? (walls, water edges, solid props) */
  clearPath(ax, ay, bx, by, r) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / 3)); for (let i = 1; i <= n; i++) { const t = i / n; if (this.blocked(ax + dx * t, ay + dy * t, r)) return false; } return true; }
  /* no wall between two points (used for opening, reviving and rebooting) */
  noWall(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / 3)); for (let i = 1; i < n; i++) { const t = i / n; if (this.I.wallAt(ax + dx * t, ay + dy * t)) return false; } return true; }
  shotBlocked(x, y) { const I = this.I; if (I.wallAt(x, y + 7)) return 'wall'; const p = I.propHit(x, y + 7, 0); return p ? p : null; }
  los(a, b) { return this.I.los(a.x, a.y - 7, b.x, b.y - 7); }
  inStorm(x, y) { const s = this.storm; return d2(x, y, s.x, s.y) > s.r * s.r; }

  /* ---------------- main update ---------------- */
  update(dt) {
    if (this.netClient) return this.clientUpdate(dt);
    if (this.fac) return this.updateFac(dt);
    if (this.heist) return this.updateHeist(dt);
    if (this.road) return this.updateRoad(dt);
    this.t += dt;
    for (const f of this.feed) f.t -= dt;
    this.updateFx(dt);
    if (this.hitstop > 0) { this.hitstop -= dt; this.updateCamera(dt); return; }
    // ship
    const S = this.ship;
    if (S.k < 1) {
      S.k = Math.min(1, S.k + dt / S.dur); S.x = lerp(S.ax, S.bx, S.k); S.y = lerp(S.ay, S.by, S.k);
      if (S.k > 0.06 && S.k < 0.97) { for (const c of this.chars) if (c.state === 'ship') { c.x = S.x; c.y = S.y; } }
      if (S.k >= 1) for (const c of this.chars) if (c.state === 'ship') this.jump(c);
    }
    if (this.phase === 'ship' && S.k > 0.06 && !this.dropAnnounced) { this.dropAnnounced = true; this.tellAll('banner', ['DROP ZONE OPEN', Input.usingTouch ? 'Tap JUMP to drop' : 'Press SPACE to drop', '#ffd04a']); }
    if (this.phase === 'ship' && this.chars.every(c => c.state !== 'ship' && c.state !== 'fall')) { this.phase = 'play'; this.storm.state = 'pre'; this.storm.t = 0; }
    this.updateStorm(dt);
    // supply drops
    if (this.phase === 'play' && this.supplyIdx < this.supplyAt.length && this.t > this.supplyAt[this.supplyIdx] + 25) { this.supplyIdx++; this.supplyDrop(); }
    for (const d of this.drops) { d.z -= 22 * dt; if (d.z <= 0 && !d.landed) { d.landed = true; this.pods.push({ x: d.x, y: d.y, open: false, rich: 3, supply: true }); this.nev({ t: 'pa', x: Math.round(d.x), y: Math.round(d.y) }); Sound.play('land', this.vol(d.x, d.y)); this.shake(0.2, d.x, d.y); } }
    this.drops = this.drops.filter(d => !d.landed);
    // characters
    for (const c of this.chars) {
      if (!c.alive) continue;
      let ctl;
      if (c.isPlayer) ctl = PlayerCtl.read(c, this, dt); else if (c.remote) ctl = Net.inputFor(c, this); else ctl = BotAI.control(c, this, dt);
      this.updateChar(c, ctl, dt);
      if (c.remote) Net.follow(c, this);
    }
    this.separate();
    this.updateBullets(dt); this.updateNades(dt); this.updateRockets(dt); this.updateLoot(dt);
    if (this.night) this.updateNight(dt);
    for (const s of this.I.stations) if (s.cd > 0) { s.cd -= dt; if (s.cd <= 0 && this.storm.phase < 4) s.active = true; }
    this.sounds = this.sounds.filter(s => this.t - s.t < 2.5);
    // spectate / camera focus
    if (this.player && !this.player.alive && !this.over) { if (!this.focus || !this.focus.alive || this.focus === this.player) { const mate = this.player.team.members.find(m => m.alive); this.focus = mate || this.focus; } }
    if (this.attract) this.direct(dt);
    this.updateCamera(dt);
    if (Net.role === 'host' && Net.m === this) Net.hostTick(dt);
    if (!this.attract && this.player) {
      let near = 0; for (const c of this.chars) if (c.alive && c.team !== this.player.team && this.t - c.lastShot < 3 && d2(c.x, c.y, this.player.x, this.player.y) < 300 * 300) near++;
      Music.intensity = lerp(Music.intensity, clamp(near / 3 + (this.storm.phase >= 3 ? 0.3 : 0), 0, 1), dt);
    }
  }
  /* attract-mode camera director (menu background / trailer) */
  direct(dt) {
    this.dirT = (this.dirT || 0) - dt;
    if (this.dirT <= 0 || !this.focus || !this.focus.alive) {
      this.dirT = rand(4, 6); let best = null, bs = -1;
      for (const c of this.chars) { if (!c.alive || c.state === 'ship') continue; let s = (this.t - c.lastShot < 2 ? 5 : 0) + (c.state === 'fall' ? 2 : 0) + Math.random() * 2; for (const o of this.chars) if (o.alive && o.team !== c.team && d2(o.x, o.y, c.x, c.y) < 160 * 160) s += 2; if (s > bs) { bs = s; best = c; } }
      if (best) this.focus = best;
    }
  }
  jump(c) {
    if (c.state !== 'ship') return; const S = this.ship;
    c.state = 'fall'; c.hidden = false; c.z = 240; c.x = S.x + rand(-10, 10); c.y = S.y + rand(-10, 10); c.vx = Math.cos(S.ang) * 60; c.vy = Math.sin(S.ang) * 60;
    if (c.isPlayer) { Sound.play('dash'); Sound.play('thrust', 0.4); }
  }
  supplyDrop() {
    const s = this.storm; let p = null; for (let k = 0; k < 30 && !p; k++) { const a = rand(TAU), r = rand(0, s.tr * 0.7 || 200); const x = s.tx + Math.cos(a) * r, y = s.ty + Math.sin(a) * r; const q = this.I.nearestWalk(x, y); if (!this.blocked(q.x, q.y, 6)) p = q; }
    if (!p) return; this.drops.push({ x: p.x, y: p.y, z: 220 });
    this.tellAll('banner', ['SUPPLY DROP INBOUND', 'Legendary loot falling from orbit', '#ffb347']); if (!this.attract) Sound.play('alarm');
  }
  updateStorm(dt) {
    const s = this.storm; if (s.state === 'idle') return; s.t += dt;
    const ph = this.phases[Math.max(0, s.phase)];
    if (s.state === 'pre') { if (s.t > 12) this.nextStormPhase(); return; }
    if (s.state === 'wait') { if (s.t >= ph.wait) { s.state = 'shrink'; s.t = 0; this.tellAll('banner', ['THE VOID IS CLOSING', 'Move into the safe zone', '#c86aff']); if (!this.attract) Sound.play('powerdown'); } }
    else if (s.state === 'shrink') {
      const k = Math.min(1, s.t / ph.shrink); s.x = lerp(s.ox, s.tx, k); s.y = lerp(s.oy, s.ty, k); s.r = lerp(s.or, s.tr, k);
      if (k >= 1) { if (s.phase < this.phases.length - 1) this.nextStormPhase(); else s.state = 'done'; }
    }
    // storm damage
    s.tick = (s.tick || 0) - dt;
    if (s.tick <= 0) { s.tick = 1; for (const c of this.chars) if (c.alive && c.state === 'ground' && this.inStorm(c.x, c.y)) this.damage(c, ph.dps, null, 'storm'); }
  }
  nextStormPhase() {
    const s = this.storm; s.phase++; const ph = this.phases[s.phase]; s.dps = ph.dps;
    s.ox = s.x; s.oy = s.y; s.or = s.r; const nr = s.r * ph.ratio;
    let best = null; for (let k = 0; k < 40; k++) { const a = this.rng() * TAU, d = this.rng() * (s.r - nr) * 0.85; const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; if (this.I.walkT(Math.floor(x / TS), Math.floor(y / TS))) { best = { x, y }; break; } }
    if (!best) best = { x: s.x, y: s.y };
    s.tx = best.x; s.ty = best.y; s.tr = nr; s.state = 'wait'; s.t = 0;
    if (s.phase >= 4) for (const st of this.I.stations) st.active = false;
  }

  /* ---------------- characters ---------------- */
  held(c) { return c.inv[c.sel]; }
  updateChar(c, k, dt) {
    c.fireCd -= dt; c.flash -= dt; c.recoil = Math.max(0, c.recoil - dt * 9); c.iframe = (c.iframe || 0) - dt; if (c.bubble) { c.bubble.t -= dt; if (c.bubble.t <= 0) c.bubble = null; }
    if (c.state === 'ship') return;
    if (c.state === 'fall') {
      c.z -= (k.dive ? 46 : 30) * dt; const sp = 115;
      c.vx += ((k.mx || 0) * sp - c.vx) * (1 - Math.exp(-3 * dt)); c.vy += ((k.my || 0) * sp - c.vy) * (1 - Math.exp(-3 * dt));
      c.x = clamp(c.x + c.vx * dt, 40, this.mapPx - 40); c.y = clamp(c.y + c.vy * dt, 40, this.mapPx - 40);
      c.moving = true; c.moveAng = Math.atan2(c.vy, c.vx); c.aim = lerpAng(c.aim, c.moveAng, dt * 3);
      if (Math.random() < 0.7) { const cols = (c.look.trail || COS.t_vapor).cols; this.spawnParticle(c.x + rand(-2, 2), c.y - 10 - c.z * 0.12, { vx: -c.vx * 0.2, vy: -c.vy * 0.2, life: 0.9, size: 2, col: pick(cols), type: 'smoke', drag: 1 }); }
      if (c.z <= 0) {
        c.z = 0; c.state = 'ground'; c.landT = this.t;
        if (this.blocked(c.x, c.y, c.r) || !this.I.walkT(Math.floor(c.x / TS), Math.floor(c.y / TS))) { const q = this.freeSpot(c.x, c.y); c.x = q.x; c.y = q.y; }
        for (let i = 0; i < 10; i++) { const a = rand(TAU); this.spawnParticle(c.x + Math.cos(a) * 4, c.y, { vx: Math.cos(a) * 50, vy: Math.sin(a) * 25, life: 0.5, size: 2, col: '#8a8098', type: 'smoke', drag: 3 }); }
        Sound.play('land', this.vol(c.x, c.y) * 0.6); if (c === this.focus) this.shake(0.2);
      }
      return;
    }
    if (c.state !== 'ground') return;
    this.moveChar(c, k, dt);
    if (k.aim !== undefined) c.aim = k.aim;
    if (c.knocked) {
      if (!this.coop) { c.knockHp -= 4 * dt; if (c.knockHp <= 0) this.eliminate(c, c.knockedBy, 'bled out'); }
      return;
    }
    // slot switching cancels heal/reload
    if (k.slot !== undefined && k.slot !== c.sel && k.slot >= 0 && k.slot < 5) { c.sel = k.slot; c.reloadT = 0; c.useT = 0; c.recoil = -0.6; c.lightDip = 0.4; if (c === this.focus) Sound.play('reload', 0.35); }
    const cur = this.held(c);
    // reload
    if (c.reloadT > 0) { c.reloadT -= dt; if (c.reloadT <= 0 && cur && cur.kind === 'gun') this.finishReload(c, cur); }
    if (k.reload && cur && cur.kind === 'gun' && c.reloadT <= 0) this.startReload(c, cur);
    // use / fire
    if (cur && cur.kind === 'gun') { if (k.fire && c.reloadT <= 0) this.fire(c, cur, k.firePressed); }
    else if (cur && cur.kind === 'item' && ITEMS[cur.id].kind === 'heal') {
      if (k.fire && c.useT <= 0 && this.canHeal(c, cur.id)) { c.useT = 0.0001; c.useDur = ITEMS[cur.id].time; c.useItem = cur; }
    } else if (cur && cur.kind === 'item' && cur.id === 'nade' && k.firePressed && c.fireCd <= 0) this.throwNade(c, k.throwDist);
    else if (cur && cur.kind === 'item' && ITEMS[cur.id].kind === 'throw' && k.firePressed && c.fireCd <= 0) this.throwItem(c, cur.id, k.throwDist);
    if (k.quickThrow && c.fireCd <= 0 && this.night) this.throwItem(c, k.quickThrow, k.throwDist);
    if (k.toggleLight && this.night) { c.lightOn = !c.lightOn; if (c === this.focus) Sound.play('lighton', 0.7); }
    if (k.quickNade && c.fireCd <= 0) { const idx = c.inv.findIndex(i => i && i.id === 'nade'); if (idx >= 0) { const prev = c.sel; c.sel = idx; this.throwNade(c, k.throwDist); if (c.inv[idx]) c.sel = prev; } }
    if (c.useT > 0) {
      c.useT += dt; if (Math.random() < 0.2) this.spawnParticle(c.x + rand(-5, 5), c.y - rand(6, 16), { vy: -20, life: 0.6, size: 1, col: ITEMS[c.useItem.id].col, glow: 1 });
      if (c.useT >= c.useDur) this.finishHeal(c);
    }
    // interactions
    this.interact(c, k, dt);
    // storm damage visuals
    if (c === this.focus && this.storm.state !== 'idle' && this.inStorm(c.x, c.y) && Math.random() < 0.3) this.spawnParticle(c.x + rand(-20, 20), c.y + rand(-20, 10), { vx: rand(-10, 10), vy: -20, life: 0.8, size: 1, col: '#c86aff', glow: 1 });
  }
  moveChar(c, k, dt) {
    const tile = this.I.tileAt(c.x, c.y); const wet = tile === T_SHALLOW, ice = tile === T_ICE;
    let mx = k.mx || 0, my = k.my || 0; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    const it = this.held(c); const using = c.useT > 0;
    c.ads = !!k.ads && !c.knocked && it && it.kind === 'gun';
    c.sprint = !!k.sprint && !c.ads && !k.fire && !c.knocked && ml > 0.3 && c.stamina > 5 && !using;
    if (c.sprint) c.stamina = Math.max(0, c.stamina - 26 * dt); else c.stamina = Math.min(100, c.stamina + 18 * dt);
    if (c.grabbed) c.sprint = false;
    let spd = c.knocked ? 30 : c.grabbed ? 24 : 82 * (c.sprint ? 1.4 : 1) * (c.ads ? 0.6 : 1) * (wet ? 0.65 : 1) * (using ? 0.55 : 1) * (k.fire && it && it.kind === 'gun' ? 0.85 : 1);
    if (this.storm.state !== 'idle' && this.inStorm(c.x, c.y)) spd *= 0.95;
    const kk = ice ? 2.5 : 15;
    c.vx += (mx * spd - c.vx) * (1 - Math.exp(-kk * dt)); c.vy += (my * spd - c.vy) * (1 - Math.exp(-kk * dt));
    // dash (Space / DASH): a short thruster burst the way you're moving (or aiming), then a short cooldown
    c.dashCd = (c.dashCd || 0) - dt;
    if (k.dash && c.dashCd <= 0 && !c.knocked && !c.grabbed && !c.air && c.state === 'ground') { c.dashA = ml > 0.2 ? Math.atan2(my, mx) : (c.aim || 0); c.dashT = 0.17; c.dashCd = 0.95; c.useT = 0; if (this.vol) { const v = this.vol(c.x, c.y); Sound.play('dash', v * 0.9 + (c === this.focus ? 0.2 : 0)); Sound.play('thrust', v * 0.35); }
      for (let i = 0; i < 10; i++) this.spawnParticle(c.x - Math.cos(c.dashA) * 4 + rand(-3, 3), c.y - 4 + rand(-3, 3), { vx: -Math.cos(c.dashA) * rand(40, 110) + rand(-20, 20), vy: -Math.sin(c.dashA) * rand(40, 110) + rand(-20, 20), life: rand(0.25, 0.5), size: randi(1, 2), col: pick(['#c8f4ff', '#4af0ff', '#ffffff']), glow: 1, drag: 4 }); }
    if (c.dashT > 0) { c.dashT -= dt; const ds = 330 * (0.55 + 0.45 * Math.max(0, c.dashT / 0.17)); c.vx = Math.cos(c.dashA) * ds; c.vy = Math.sin(c.dashA) * ds; if (Math.random() < 0.8) this.spawnParticle(c.x + rand(-2, 2), c.y - 8 + rand(-4, 4), { vx: 0, vy: 0, life: 0.22, size: 2, col: c.teamCol || '#4af0ff', type: 'smoke', drag: 1 }); }
    const sp = Math.hypot(c.vx, c.vy); c.moving = sp > 10; if (c.moving) c.moveAng = Math.atan2(c.vy, c.vx);
    this.move(c, (c.vx + c.kx) * dt, (c.vy + c.ky) * dt); c.kx *= Math.exp(-dt * 9); c.ky *= Math.exp(-dt * 9);
    if (c.moving) {
      const before = Math.floor(c.phase / Math.PI); c.phase += dt * (6 + sp * 0.09);
      if (Math.floor(c.phase / Math.PI) !== before) {
        const v = this.vol(c.x, c.y) * (c === this.focus ? 0.7 : 0.45); if (v > 0.05) Sound.play(wet ? 'splat' : ice ? 'step_ice' : this.I.gt[this.I.idx(Math.floor(c.x / TS), Math.floor(c.y / TS))] === G_METAL ? 'step_metal' : 'step_soft', v);
        if (wet) for (let i = 0; i < 3; i++) this.spawnParticle(c.x, c.y, { vx: rand(-25, 25), vy: rand(-30, -5), life: 0.35, size: 1, col: '#a8e0ff', grav: 120 });
      }
    }
  }
  canHeal(c, id) { const I = ITEMS[id]; if (I.hp) return c.hp < I.cap; if (I.sh) return c.shield < I.cap; return false; }
  finishHeal(c) {
    const it = c.useItem; c.useT = 0; if (!it || c.inv.indexOf(it) < 0) return; const I = ITEMS[it.id];
    if (I.hp) c.hp = Math.min(I.cap, Math.max(c.hp, c.hp + I.hp)); if (I.sh) c.shield = Math.min(I.cap, Math.max(c.shield, c.shield + I.sh));
    it.n--; if (it.n <= 0) c.inv[c.inv.indexOf(it)] = null;
    if (c === this.focus) { Sound.play(I.sh ? 'shield' : 'heal'); this.text(c.x, c.y - 24, I.sh ? '+' + I.sh + ' SHIELD' : '+' + Math.min(I.hp, 100) + ' HP', I.col); }
    // auto continue healing if still needed
    if (c.inv.indexOf(it) >= 0 && this.canHeal(c, it.id) && c.isPlayer && Input.mdown) { c.useT = 0.0001; c.useDur = I.time; }
  }
  startReload(c, it) {
    const st = gunStats(it); if (it.mag >= st.mag || c.ammo[GUNS[it.id].ammo] <= 0) return;
    c.reloadT = st.reload * (c.isPlayer ? 1 : 1.15); c.reloadDur = c.reloadT; if (this.vol(c.x, c.y) > 0.3) Sound.play('reload', this.vol(c.x, c.y) * 0.6);
  }
  finishReload(c, it) { const st = gunStats(it), a = GUNS[it.id].ammo; const need = st.mag - it.mag, got = Math.min(need, c.ammo[a]); it.mag += got; c.ammo[a] -= got; c.reloadT = 0; }
  fire(c, it, pressed) {
    const G = GUNS[it.id]; if (c.fireCd > 0) return; if (!G.auto && !pressed && c.isPlayer) return;
    if (it.mag <= 0) { if (c.ammo[G.ammo] > 0) this.startReload(c, it); else if (c.isPlayer && pressed) Sound.play('empty'); return; }
    const st = gunStats(it); c.fireCd = G.rate * (c.bot ? 1.15 : 1); it.mag--; c.lastShot = this.t; c.useT = 0;
    const ca = Math.cos(c.aim), sa = Math.sin(c.aim); const mx = c.x + ca * 11, my = c.y - 7 + sa * 11;
    const spreadMul = (c.ads ? 0.45 : 1) * (c.moving ? 1.25 : 1) * (c.sprint ? 1.6 : 1) * (c.bot ? 2.5 - c.ai.skill * 0.9 : 1);
    for (let i = 0; i < G.count; i++) {
      const a = c.aim + rand(-st.spread, st.spread) * spreadMul; const sp = G.speed * rand(0.93, 1.05);
      if (G.rocket) { this.rockets.push({ x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: G.life, owner: c, dmg: st.dmg, rar: it.rar }); continue; }
      this.bullets.push({ gid: it.id, rar: it.rar, x: mx, y: my, px: mx, py: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: st.dmg, life: G.life * (st.reach > 1.5 ? 1.3 : 1) * rand(0.9, 1.05), col: G.col, knock: G.knock, pierce: G.pierce || 0, owner: c, hit: null, hitstop: G.hitstop || 0, size: G.id === 'lance' ? 2 : 1 });
    }
    c.recoil = 1; const v = this.vol(c.x, c.y);
    if (Net.role === 'host' && Net.m === this) { const nb = this.bullets.slice(this.bullets.length - (G.rocket ? 0 : G.count)).map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), Math.round(b.life * 100) / 100, b.size || 1]); this.nev({ t: 'sh', o: c.id, g: it.id, b: nb.length ? nb : [[Math.round(mx), Math.round(my), Math.round(ca * 300), Math.round(sa * 300), 0.01, 1]], q: st.quiet ? 1 : 0 }); }
    if (v > 0.02) Sound.play(G.snd, v * (st.quiet ? 0.55 : 1) * (c === this.focus ? 1 : 0.7));
    this.sounds.push({ x: c.x, y: c.y, t: this.t, by: c, r: st.quiet ? 260 : 520 });
    this.spawnParticle(mx, my, { life: 0.06, size: G.count > 1 ? 16 : 10, col: G.col, glow: 1, type: 'flash' });
    for (let i = 0; i < 2; i++) this.spawnParticle(mx, my, { vx: Math.cos(c.aim + rand(-0.5, 0.5)) * rand(60, 160), vy: Math.sin(c.aim + rand(-0.5, 0.5)) * rand(60, 160), life: 0.12, size: 1, col: '#fff', glow: 1, type: 'spark', drag: 6 });
    this.light(mx, my, G.count > 1 ? 90 : 60, G.col, 0.07);
    if (v > 0.1) { const side = ca >= 0 ? -1 : 1; this.spawnParticle(c.x, c.y - 7, { vx: -sa * 40 * side + rand(-15, 15), vy: ca * 40 * side * 0.4 - 10, vz: rand(50, 80), z: 7, life: 1.2, size: 1, col: it.id === 'scatter' ? '#ff4a3a' : '#e8c060', grav: 260, type: 'shell', drag: 1.5 }); }
    if (it.id === 'lance') this.beams.push({ x: mx, y: my, a: c.aim, life: 0.12, col: G.col });
    if (c === this.focus) { this.cam.kx -= ca * st.kick; this.cam.ky -= sa * st.kick; this.shake(G.shake * 0.5); if (G.hitstop) this.hitstop = Math.max(this.hitstop, 0.02); }
    if (G.push) { c.kx -= ca * G.push; c.ky -= sa * G.push; }
    if (it.mag <= 0) this.startReload(c, it);
  }
  throwNade(c, dist) {
    const it = c.inv.find(i => i && i.id === 'nade'); if (!it) return; it.n--; if (it.n <= 0) c.inv[c.inv.indexOf(it)] = null;
    dist = clamp(dist || 110, 30, 160); const T = 0.75; c.fireCd = 0.6;
    this.nades.push({ x: c.x, y: c.y - 6, z: 8, vx: Math.cos(c.aim) * dist / T, vy: Math.sin(c.aim) * dist / T, vz: 110, fuse: 1.1, owner: c });
    Sound.play('throw', this.vol(c.x, c.y)); c.recoil = 0.8;
  }
  /* ---------------- damage ---------------- */
  damage(t, amt, src, kind, ang, knock) {
    if (this.netClient || !t.alive || t.state !== 'ground') return 0;
    if (src && src !== t && src.team === t.team) return 0;
    if (src && src.bot && t.bot && kind !== 'storm') { const P = this.player, near = P && P.alive && d2(t.x, t.y, P.x, P.y) < 280 * 280; amt *= near ? 0.4 : 0.15; } // bot-vs-bot fights last longer (much longer off-screen) so the lobby doesn't evaporate before the player gets going
    else if (src && src.bot && (t.isPlayer || t.remote) && kind !== 'storm') amt *= this.t - (t.landT || 0) < 40 ? 0.55 : 0.8; // bots hit a little softer on the player, extra soft right after landing
    let dealtSh = 0, dealt = 0;
    if (t.knocked) { t.knockHp = Math.max(this.coop ? 0 : -1e9, t.knockHp - amt); dealt = amt; if (t.knockHp <= 0 && !this.coop) this.eliminate(t, src || t.knockedBy, kind); }
    else {
      if (kind !== 'storm' && t.shield > 0) { dealtSh = Math.min(t.shield, amt); t.shield -= dealtSh; amt -= dealtSh; }
      t.hp -= amt; dealt = amt + dealtSh; t.flash = 0.1; t.lastHurt = this.t; t.useT = 0;
      if (src && ang !== undefined && knock) { t.kx += Math.cos(ang) * knock * 0.6; t.ky += Math.sin(ang) * knock * 0.6; }
      if (t.hp <= 0) { t.hp = 0; this.down(t, src, kind); }
    }
    if (src && src !== t) { src.dmg += dealt; t.lastAttacker = src; }
    if (t.isPlayer && kind !== 'storm') { UI.hurtFlash(); this.shake(0.18); Sound.play(dealtSh > 0 && t.shield > 0 ? 'shield' : 'hurt', 0.8); }
    if (t.isPlayer && kind === 'storm') UI.hurtFlash(true);
    if (src && src.remote && kind !== 'storm') Net.evTo(src, { t: 'tx', x: Math.round(t.x), y: Math.round(t.y - 22), s: Math.round(dealt), c: dealtSh > 0 && dealtSh >= dealt * 0.5 ? '#7af4ff' : '#ffffff', b: dealt >= 50 });
    if (src && (src && src.isPlayer) && kind !== 'storm') { this.text(t.x + rand(-3, 3), t.y - 22, Math.round(dealt), dealtSh > 0 && !t.knocked && t.shield >= 0 && dealtSh >= dealt * 0.5 ? '#7af4ff' : '#ffffff', dealt >= 50); this.hitmark = 0.15; Sound.play('hit', 0.8); }
    if (BotAI && t.bot) BotAI.onHurt(t, src, this);
    if (kind !== 'storm') { for (let i = 0; i < 4; i++) this.spawnParticle(t.x, t.y - 8, { vx: Math.cos((ang || 0) + rand(-0.8, 0.8)) * rand(40, 110), vy: Math.sin((ang || 0) + rand(-0.8, 0.8)) * rand(40, 110), life: 0.3, size: 1, col: dealtSh ? '#7af4ff' : '#ff4a6a', grav: 100, drag: 2 }); }
    return dealt;
  }
  down(t, src, kind) {
    const mates = t.team.members.filter(m => m !== t && m.alive && !m.knocked);
    if ((this.mode.size > 1 && mates.length) || this.coop) {
      t.knocked = true; t.knockHp = 100; t.knockedBy = src; t.useT = 0; t.reloadT = 0; t.ads = false;
      Sound.play('down', this.vol(t.x, t.y)); this.feedMsg(src && src.isMonster ? `${this.nameTag(t)} <span style="color:#ff3a3a">was torn down by something</span>` : `${src ? this.nameTag(src) + ' knocked ' : ''}${this.nameTag(t)}${src ? '' : ' was knocked'}`);
      this.tell(src, 'banner', ['KNOCKED', t.name, '#ffb347', 1.4]);
      if (t.bot && this.player && t.team === this.player.team) this.say(t, pick(["I'm down!", 'Help me up!', 'Knocked! Need a revive!']));
      if (t.remote) this.tell(t, 'banner', ['YOU ARE KNOCKED', 'Your team can revive you', '#ff4a6a']);
      if (t.isPlayer && this.coop) UI.banner('YOU ARE DOWN', this.chars.length > 1 ? 'A crewmate can revive you' : 'Everything goes dark…', '#ff4a6a'); else if (t.isPlayer) UI.banner('YOU ARE KNOCKED', this.night ? 'It can smell your blood — your team must revive you fast' : 'Crawl to safety — your team can revive you', '#ff4a6a');
    } else this.eliminate(t, src, kind);
  }
  nameTag(c) { const col = this.player && c.team === this.player.team ? '#5aff8a' : c.isPlayer ? '#ffd04a' : '#fff'; return `<b style="color:${col}">${esc(c.name)}</b>`; }
  eliminate(t, src, kind) {
    if (!t.alive) return; t.alive = false; t.knocked = false; t.state = 'dead'; t.hidden = true; this.aliveCount--;
    const killer = src && src !== t ? src : t.knockedBy && t.knockedBy !== t ? t.knockedBy : null;
    if (killer) killer.kills++;
    if (t.grabbed) { const g = t.grabbed; if (g.mon) g.mon.release(); }
    if (killer && killer.isMonster) killer.grow();
    // drop everything
    for (const it of t.inv) if (it) this.dropItem(it, t.x, t.y, true);
    for (const a in t.ammo) if (t.ammo[a] > 0) this.dropItem({ kind: 'ammo', id: a, n: t.ammo[a] }, t.x, t.y, true);
    t.inv = [null, null, null, null, null]; for (const a in t.ammo) t.ammo[a] = 0;
    for (const card of t.cards) this.dropItem({ kind: 'card', owner: card, teamCol: card.teamCol }, t.x, t.y, true); t.cards = [];
    // big death fx
    Sound.play('bigkill', this.vol(t.x, t.y)); this.shake(0.3, t.x, t.y);
    for (let i = 0; i < 26; i++) { const a = rand(TAU); this.spawnParticle(t.x, t.y - 8, { vx: Math.cos(a) * rand(30, 150), vy: Math.sin(a) * rand(30, 150), life: rand(0.4, 1), size: randi(1, 2), col: pick([t.look.skin.suit, '#ffffff', t.look.skin.trim]), glow: Math.random() < 0.4 ? 1 : 0, grav: 60, drag: 2 }); }
    this.spawnParticle(t.x, t.y - 8, { life: 0.2, size: 36, col: '#ffffff', glow: 1, type: 'flash' });
    this.parts.push({ x: t.x, y: t.y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.4, max: 0.4, size: 1, col: t.teamCol, glow: 1, grav: 0, drag: 0, type: 'ring', r0: 30 });
    if ((killer && killer.isPlayer)) { this.hitstop = 0.06; }
    const how = kind === 'storm' ? ' was lost in the Void' : kind === 'bled out' ? ' bled out' : kind === 'meteor' ? ' was crushed by the meteor' : '';
    if (killer && killer.isMonster) this.feedMsg(`${this.nameTag(t)} <span style="color:#ff3a3a">${kind === 'eaten' ? 'was devoured in the dark' : 'was dragged into the dark'}</span>`); else this.feedMsg(killer ? `${this.nameTag(killer)} <span class="fk">⌖</span> ${this.nameTag(t)}` : `${this.nameTag(t)}${how || ' was eliminated'}`);
    if ((killer && killer.isPlayer)) { UI.banner('ELIMINATED', t.name, '#ff4a6a', 1.6); Sound.play('kill'); } else if (killer && killer.remote) this.tell(killer, 'banner', ['ELIMINATED', t.name, '#ff4a6a', 1.6]);
    if (t.remote) this.tell(t, 'banner', ['ELIMINATED', t.team.members.some(m => m.alive && m !== t) ? (this.sector ? 'Your crew fights on' : 'Your squad can reboot you') : 'Better luck next drop', '#ff4a6a', 3]);
    // reboot card for squads
    const teamAlive = t.team.members.some(m => m.alive);
    if (this.mode.size > 1 && teamAlive && !this.sector) this.dropItem({ kind: 'card', owner: t, teamCol: t.teamCol, life: 90 }, t.x, t.y, false);
    // whole team out? (everyone left is knocked -> they're all eliminated)
    const standing = t.team.members.filter(m => m.alive && !m.knocked);
    if (!standing.length) { for (const m of t.team.members) if (m.alive) this.eliminate(m, killer, 'bled out'); }
    if (!t.team.members.some(m => m.alive) && !t.team.out) {
      t.team.out = true; t.team.place = this.teamsLeft; this.teamsLeft--;
      if (this.player && t.team === this.player.team) { if (this.sector) this.sectorLost(); else this.endForPlayer(false); }
      if (!this.sector) Net.role === 'host' && Net.m === this && Net.endTeam(t.team, false, t.team.place);
    }
    if (this.sector && t.isPlayer) { UI.banner('ELIMINATED', 'The sector claimed you', '#ff4a6a', 3); this.sectorLost(); }
    else if (t.isPlayer && t.team.members.some(m => m.alive)) { UI.banner('ELIMINATED', 'Your squad can reboot you at a Reboot Station', '#ff4a6a', 3); }
    if (this.teamsLeft <= 1 && !this.sector && !(Net.m === this && this.netWon)) { const win = this.teams.find(x => !x.out); if (win) { win.place = 1; if (Net.role === 'host' && Net.m === this) { this.netWon = true; Net.endTeam(win, true, 1); } } }
    if (this.teamsLeft <= 1 && !this.over && !this.sector) { const win = this.teams.find(x => !x.out); if (win) win.place = 1; if (this.player && win === this.player.team) this.endForPlayer(true); else if (this.attract) this.restartLater = true; }
  }
  reboot(card, st) {
    const c = card; if (c.alive) return; c.alive = true; c.state = 'ground'; c.hidden = false; c.hp = 100; c.shield = 0; c.knocked = false; this.aliveCount++;
    c.x = st.x + rand(-14, 14); c.y = st.y + rand(8, 14); if (this.blocked(c.x, c.y, 4)) { const q = this.freeSpot(c.x, c.y); c.x = q.x; c.y = q.y; }
    c.inv = [{ kind: 'gun', id: 'pistol', rar: 0, mag: 12, att: {} }, null, null, null, null]; c.sel = 0; c.ammo.light = 36;
    this.feedMsg(`${this.nameTag(c)} was rebooted`); Sound.play('revive', this.vol(st.x, st.y) + 0.2);
    for (let i = 0; i < 24; i++) this.spawnParticle(c.x, c.y - 8, { vx: rand(-60, 60), vy: rand(-90, 0), life: 0.8, size: 1, col: '#4af0ff', glow: 1 });
    if (c.isPlayer) { this.focus = c; UI.banner('REBOOTED', 'Back in the fight!', '#4af0ff'); } else this.tell(c, 'banner', ['REBOOTED', 'Back in the fight!', '#4af0ff']);
  }
  endForPlayer(win) {
    if (this.over) return; this.over = true;
    const P = this.player; const place = win ? 1 : P.team.place;
    setTimeout(() => Game.match === this && Game.endMatch({ night: this.night, win, place, teams: this.teams.length, kills: P.kills, dmg: Math.round(P.dmg), mode: this.o.mode, ranked: this.ranked, time: this.t, teamKills: P.team.members.reduce((a, m) => a + m.kills, 0) }), win ? 2600 : 1800);
    if (win) { UI.banner('#1 VOID CHAMPION', 'Last crew standing!', '#ffd04a', 4); Sound.play('win'); for (let i = 0; i < 80; i++) this.spawnParticle(P.x + rand(-100, 100), P.y - rand(40, 140), { vx: rand(-40, 40), vy: rand(10, 60), life: 2.5, size: 2, col: pick(['#ffd04a', '#ff7ad9', '#4af0ff', '#5aff8a']), glow: 1 }); }
    else Sound.play('lose');
  }

  /* ---------------- squad talk & orders ---------------- */
  say(c, text, delay) { if (!c || !c.alive) return; const go = () => { if (c.alive) c.bubble = { text, t: 2.8 }; }; if (delay) setTimeout(go, delay * 1000); else go(); }
  aimPoint() { const P = this.player; if (!Input.usingTouch) return { x: Input.mx / Game.PS + this.cx, y: Input.my / Game.PS + this.cy }; return { x: P.x + Math.cos(P.aim) * 200, y: P.y + Math.sin(P.aim) * 200 }; }
  command(id) {
    const P = this.player; const mates = P.team.members.filter(m => m !== P && m.alive && m.bot && !m.knocked && m.state === 'ground');
    if (!mates.length) { UI.toast(P.team.members.length > 1 ? 'No squadmates can hear you right now' : 'Squad orders work in Duos, Trios and Quads', '#ffb347'); return; }
    Sound.play('ui'); this.lastOrder = id;
    if (id === 'heals' || id === 'ammo') {
      const near = mates.slice().sort((a, b) => d2(a.x, a.y, P.x, P.y) - d2(b.x, b.y, P.x, P.y));
      if (id === 'heals') {
        const giver = near.find(m => m.inv.some(it => it && it.kind === 'item' && ITEMS[it.id].kind === 'heal')) || near[0];
        if (d2(giver.x, giver.y, P.x, P.y) > 200 * 200) { this.say(giver, 'Too far — come to me!'); return; }
        const i = giver.inv.findIndex(it => it && it.kind === 'item' && ITEMS[it.id].kind === 'heal' && (P.shield < 50 ? ITEMS[it.id].sh : true)); const j = i >= 0 ? i : giver.inv.findIndex(it => it && it.kind === 'item' && ITEMS[it.id].kind === 'heal');
        if (j < 0) { this.say(giver, "I'm out of heals!"); return; }
        const it = giver.inv[j], give = Math.max(1, Math.ceil(it.n / 2)); it.n -= give; if (it.n <= 0) giver.inv[j] = null;
        this.dropItem({ kind: 'item', id: it.id, n: give }, P.x + rand(-4, 4), P.y + 4, false); this.say(giver, `Here, ${give} ${ITEMS[it.id].name}${give > 1 ? 's' : ''}!`);
      } else {
        const held = this.held(P); const want = held && held.kind === 'gun' ? GUNS[held.id].ammo : null;
        const giver = near.find(m => want ? m.ammo[want] > 4 : Object.values(m.ammo).some(v => v > 4)) || near[0];
        if (d2(giver.x, giver.y, P.x, P.y) > 200 * 200) { this.say(giver, 'Too far — come to me!'); return; }
        const type = want && giver.ammo[want] > 4 ? want : Object.keys(giver.ammo).sort((a, b) => giver.ammo[b] - giver.ammo[a])[0];
        if (!type || giver.ammo[type] <= 4) { this.say(giver, "I'm low on ammo too!"); return; }
        const give = Math.floor(giver.ammo[type] / 2); giver.ammo[type] -= give; this.dropItem({ kind: 'ammo', id: type, n: give }, P.x + rand(-4, 4), P.y + 4, false); this.say(giver, `Dropped ${give} ${AMMO[type].n}!`);
      }
      return;
    }
    mates.forEach((m, k) => BotAI.order(m, this, id, k));
  }

  /* ---------------- interactions & pickups ---------------- */
  interactables(c) {
    const out = []; if (this.coop && (c.seat || c.air)) return null;
    const near = this.lootNear(c.x, c.y, 22);
    for (const it of near) if (this.noWall(c.x, c.y, it.x, it.y) && (it.kind === 'gun' || (it.kind === 'item' && !this.canStack(c, it)) || (it.kind === 'card' && it.owner.team === c.team && !it.owner.alive))) out.push({ type: 'loot', it, x: it.x, y: it.y, d: d2(c.x, c.y, it.x, it.y) });
    for (const p of this.pods) if (!p.open && d2(c.x, c.y, p.x, p.y) < 22 * 22 && this.noWall(c.x, c.y, p.x, p.y)) out.push({ type: 'pod', p, x: p.x, y: p.y, hold: 0.7, d: d2(c.x, c.y, p.x, p.y) - 50 });
    for (const b of this.boxes) if (!b.open && d2(c.x, c.y, b.x, b.y) < 20 * 20 && this.noWall(c.x, c.y, b.x, b.y)) out.push({ type: 'box', p: b, x: b.x, y: b.y, hold: 0.35, d: d2(c.x, c.y, b.x, b.y) });
    for (const m of c.team.members) if (m !== c && m.alive && m.knocked && d2(c.x, c.y, m.x, m.y) < 24 * 24 && this.noWall(c.x, c.y, m.x, m.y)) out.push({ type: 'revive', m, x: m.x, y: m.y, hold: 4.5, d: -100 });
    if (c.cards.length) for (const s of this.I.stations) if (s.active && d2(c.x, c.y, s.x, s.y) < 26 * 26 && this.noWall(c.x, c.y, s.x, s.y)) out.push({ type: 'reboot', s, x: s.x, y: s.y, hold: 5, d: -200 });
    if (this.sector && (c.isPlayer || c.remote)) this.sectorInteractables(c, out);
    if (this.road && (c.isPlayer || c.remote || c.human)) this.roadInteractables(c, out);
    if (this.heist && (c.isPlayer || c.remote || c.human)) this.heistInteractables(c, out);
    out.sort((a, b) => a.d - b.d); return out[0] || null;
  }
  interact(c, k, dt) {
    const tgt = this.interactables(c); c.near = tgt;
    if (!tgt) { c.act = null; return; }
    if (c.act && (c.act.type !== tgt.type || (c.act.it || c.act.p || c.act.m || c.act.s) !== (tgt.it || tgt.p || tgt.m || tgt.s))) c.act = null;
    if (tgt.type === 'loot') { if (k.usePressed) this.pickup(c, tgt.it, true); return; }
    if (this.sector && (tgt.type === 'comms' || tgt.type === 'fuel' || tgt.type === 'gate') && this.sectorHold(c, tgt, k, dt)) return;
    if (this.road && tgt.road && (tgt.inst || tgt.cont) && this.roadHold(c, tgt, k, dt)) return;
    if (this.heist && tgt.heist && this.heistHold(c, tgt, k, dt)) return;
    if (this.fac && tgt.fac && this.facHold(c, tgt, k, dt)) return;
    if (k.use) {
      if (!c.act) c.act = Object.assign({ prog: 0 }, tgt);
      c.act.prog += dt / tgt.hold;
      if (tgt.type === 'revive' && Math.random() < 0.3) this.spawnParticle(tgt.x + rand(-5, 5), tgt.y - rand(4, 12), { vy: -20, life: 0.5, size: 1, col: '#5aff8a', glow: 1 });
      if (tgt.type === 'reboot' && Math.random() < 0.4) this.spawnParticle(tgt.x + rand(-10, 10), tgt.y - rand(0, 30), { vy: -30, life: 0.6, size: 1, col: '#4af0ff', glow: 1 });
      if (c.act.prog >= 1) {
        if (tgt.type === 'pod') this.openPod(tgt.p, c);
        else if (tgt.type === 'box') this.openBox(tgt.p, c);
        else if (tgt.type === 'revive') { const m = tgt.m; m.knocked = false; m.hp = 30; m.knockHp = 0; m.iframe = 1; Sound.play('revive', this.vol(m.x, m.y) + 0.2); this.feedMsg(`${this.nameTag(c)} revived ${this.nameTag(m)}`); if (m.isPlayer) UI.banner('REVIVED', 'by ' + c.name, '#5aff8a', 1.6); if (c.bot && this.player && c.team === this.player.team) this.say(c, pick(['Got you!', 'Up you get!', 'On your feet!'])); }
        else if (this.sector && (tgt.type === 'breaker' || tgt.type === 'junction' || tgt.type === 'gate')) this.sectorComplete(c, tgt);
        else if (this.road && tgt.road) this.roadComplete(c, tgt);
        else if (this.heist && tgt.heist) this.heistComplete(c, tgt);
        else if (this.fac && tgt.fac) this.facComplete(c, tgt);
        else if (tgt.type === 'reboot') { for (const card of c.cards) this.reboot(card, tgt.s); c.cards = []; tgt.s.active = false; tgt.s.cd = 60; }
        c.act = null;
      }
    } else if (c.act) c.act.prog = Math.max(0, c.act.prog - dt * 3);
  }
  canStack(c, it) {
    if (it.kind !== 'item') return true;
    const st = c.inv.find(s => s && s.kind === 'item' && s.id === it.id && s.n < ITEMS[it.id].stack); return !!st;
  }
  /* auto pickup ammo / attachments / stackables when walking over them */
  updateLoot(dt) {
    for (const it of this.loot) {
      if (it.taken) continue;
      if (it.vx || it.vy) { const nx = it.x + it.vx * dt, ny = it.y + it.vy * dt; if (!this.I.solid(nx, ny)) { this.gridDel(it); it.x = nx; it.y = ny; this.gridAdd(it); } it.vx *= Math.exp(-dt * 5); it.vy *= Math.exp(-dt * 5); if (Math.abs(it.vx) + Math.abs(it.vy) < 3) { it.vx = 0; it.vy = 0; } }
      if (it.kind === 'card') { it.life -= dt; if (it.life <= 0 || it.owner.alive) this.takeLoot(it); }
    }
    for (const c of this.chars) {
      if (!c.alive || c.state !== 'ground' || c.knocked) continue;
      for (const it of this.lootNear(c.x, c.y, 11)) {
        if (it.taken) continue;
        if (it.kind === 'ammo' && c.ammo[it.id] < AMMO[it.id].max) this.pickup(c, it, false);
        else if (it.kind === 'att' || it.kind === 'mat') this.pickup(c, it, false);
        else if (it.kind === 'item' && this.canStack(c, it)) this.pickup(c, it, false);
        else if (it.kind === 'card' && it.owner.team === c.team && !it.owner.alive) this.pickup(c, it, false);
      }
    }
    if (this.loot.length > 900) this.loot = this.loot.filter(i => !i.taken); else if (Math.random() < 0.05) this.loot = this.loot.filter(i => !i.taken);
  }
  pickup(c, it, manual) {
    if (it.taken) return false;
    const fx = () => { if (c === this.focus) { Sound.play('pickup', 0.7); this.text(it.x, it.y - 10, this.itemName(it), it.rar !== undefined ? RARITY[it.rar].c : '#fff'); } };
    if (it.kind === 'mat') { if (this.stash) this.stash[it.id] = (this.stash[it.id] || 0) + it.n; this.takeLoot(it); fx(); return true; }
    if (it.kind === 'ammo') { const room = AMMO[it.id].max - c.ammo[it.id]; const take = Math.min(room, it.n); c.ammo[it.id] += take; it.n -= take; if (it.n <= 0) this.takeLoot(it); if (take) fx(); return take > 0; }
    if (it.kind === 'att') {
      const cur = c.pouch[it.id] || 0; if (it.rar - 1 <= cur) { if (manual) { this.takeLoot(it); } return false; }
      c.pouch[it.id] = it.rar - 1; this.takeLoot(it); for (const g of c.inv) if (g && g.kind === 'gun' && ATTACH[it.id].fits.includes(g.id)) g.att[it.id] = Math.max(g.att[it.id] || 0, c.pouch[it.id]);
      fx(); this.tell(c, 'banner', [ATTACH[it.id].name + ' ' + ATT_TIER[it.rar - 1], ATTACH[it.id].desc, ATTACH[it.id].col, 1.4]); return true;
    }
    if (it.kind === 'card') { c.cards.push(it.owner); this.takeLoot(it); fx(); if (c.remote) this.tell(c, 'banner', ['REBOOT CARD', 'Bring it to a Reboot Station', '#4af0ff']); if (c.isPlayer) UI.banner('REBOOT CARD', 'Bring it to a Reboot Station', '#4af0ff', 2); return true; }
    if (it.kind === 'item') {
      const st = c.inv.find(s => s && s.kind === 'item' && s.id === it.id && s.n < ITEMS[it.id].stack);
      if (st) { const take = Math.min(ITEMS[it.id].stack - st.n, it.n); st.n += take; it.n -= take; if (it.n <= 0) this.takeLoot(it); fx(); return true; }
    }
    // needs a slot
    let slot = c.inv.findIndex(s => !s);
    if (slot < 0) { if (!manual) return false; slot = c.sel; const old = c.inv[slot]; c.inv[slot] = null; if (old) { old.fresh = false; this.dropItem(old, c.x, c.y + 3, false); } }
    this.takeLoot(it); const li = this.loot.indexOf(it); if (li >= 0) this.loot.splice(li, 1); delete it.taken; delete it.vx; delete it.vy; it.fresh = false;
    if (it.kind === 'gun') for (const k in c.pouch) if (c.pouch[k] && ATTACH[k].fits.includes(it.id)) it.att[k] = Math.max(it.att[k] || 0, c.pouch[k]);
    c.inv[slot] = it; if (c.isPlayer && it.kind === 'gun' && (!this.held(c) || this.held(c) === it || !manual)) { if (!this.held(c) || this.held(c).kind !== 'gun') c.sel = slot; }
    if (c.bot && it.kind === 'gun' && (!this.held(c) || this.held(c).kind !== 'gun')) c.sel = slot;
    fx(); return true;
  }
  itemName(it) {
    if (it.kind === 'mat') return '+' + it.n + ' ' + MAT_INFO[it.id].n;
    if (it.kind === 'gun') return RARITY[it.rar].n + ' ' + GUNS[it.id].name; if (it.kind === 'ammo') return '+' + it.n + ' ' + AMMO[it.id].n;
    if (it.kind === 'att') return ATTACH[it.id].name + ' ' + ATT_TIER[it.rar - 1]; if (it.kind === 'card') return it.owner.name + "'s Reboot Card"; return ITEMS[it.id].name + (it.n > 1 ? ' x' + it.n : '');
  }

  /* ---------------- projectiles ---------------- */
  updateBullets(dt) {
    for (const b of this.bullets) {
      b.px = b.x; b.py = b.y; b.life -= dt;
      const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4));
      for (let s = 0; s < steps && b.life > 0; s++) {
        b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
        const blk = this.shotBlocked(b.x, b.y);
        if (blk) {
          b.life = 0; const a = Math.atan2(b.vy, b.vx) + Math.PI;
          for (let i = 0; i < 4; i++) this.spawnParticle(b.x, b.y, { vx: Math.cos(a + rand(-1, 1)) * rand(40, 120), vy: Math.sin(a + rand(-1, 1)) * rand(40, 120), life: 0.2, size: 1, col: b.col, glow: 1, type: 'spark', drag: 4 });
          if (blk !== 'wall') for (let i = 0; i < 3; i++) this.spawnParticle(b.x, b.y, { vx: rand(-40, 40), vy: rand(-60, 0), life: 0.4, size: 1, col: blk.col || '#8a8098', grav: 150 });
          this.light(b.x, b.y, 26, b.col, 0.07); break;
        }
        const mon = this.monster;
        if (mon && mon.active() && !(b.hit && b.hit.includes(mon))) {
          if (mon.limbHit(b)) { b.life = 0; break; }
          if (Math.abs(b.x - mon.x) < mon.r * 0.95 && Math.abs(b.y - (mon.y - 6)) < mon.r * 0.8) { mon.onHit(b.dmg, b.owner, b.gid === 'lance' ? 'lance' : 'gun', b.rar); if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || []).push(mon); } else { b.life = 0; break; } }
        }
        if ((this.coop || this.fac) && this.roadBulletHit(b)) break;
        for (const c of this.chars) {
          if (!c.alive || c.state !== 'ground' || c === b.owner || c.team === b.owner.team || (b.hit && b.hit.includes(c))) continue;
          if (Math.abs(c.x - b.x) < 5 + b.size && Math.abs(c.y - 8 - b.y) < 9) {
            const ang = Math.atan2(b.vy, b.vx); this.damage(c, b.dmg, b.owner, 'gun', ang, b.knock);
            if (b.hitstop && b.owner === this.focus) this.hitstop = Math.max(this.hitstop, b.hitstop);
            if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || []).push(c); } else { b.life = 0; break; }
          }
        }
      }
    }
    this.bullets = this.bullets.filter(b => b.life > 0);
  }
  updateRockets(dt) {
    for (const r of this.rockets) {
      r.life -= dt; r.x += r.vx * dt; r.y += r.vy * dt;
      this.spawnParticle(r.x, r.y, { vx: -r.vx * 0.1 + rand(-10, 10), vy: -r.vy * 0.1 + rand(-10, 10), life: 0.5, size: 2, col: '#8a8090', type: 'smoke', drag: 2 });
      let boom = r.life <= 0 || !!this.shotBlocked(r.x, r.y);
      if (!boom) for (const c of this.chars) if (c.alive && c.state === 'ground' && c.team !== r.owner.team && d2(c.x, c.y - 8, r.x, r.y) < 100) { boom = true; break; }
      if (!boom && (this.coop || this.fac)) for (const m of this.mobs) if (m.vulnerable && d2(m.x, m.y - m.h / 2, r.x, r.y) < (m.r + 6) ** 2) { boom = true; break; }
      if (!boom && this.monster && this.monster.active() && d2(this.monster.x, this.monster.y - 6, r.x, r.y) < (this.monster.r + 4) ** 2) boom = true;
      if (boom) { r.life = 0; this.explode(r.x, r.y + 6, 50, r.dmg, r.owner); }
    }
    this.rockets = this.rockets.filter(r => r.life > 0);
  }
  updateNades(dt) {
    for (const n of this.nades) {
      n.fuse -= dt; n.vz -= 300 * dt; n.z += n.vz * dt; if (n.z < 0) { n.z = 0; n.vz = -n.vz * 0.4; n.vx *= 0.6; n.vy *= 0.6; }
      const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt;
      if (this.I.wallAt(nx, n.y + 4)) n.vx = -n.vx * 0.5; else n.x = nx;
      if (this.I.wallAt(n.x, ny + 4)) n.vy = -n.vy * 0.5; else n.y = ny;
      if (n.fuse <= 0) { n.dead = true; if (n.type) this.landThrowable(n); else this.explode(n.x, n.y, 46, 70, n.owner); }
    }
    this.nades = this.nades.filter(n => !n.dead);
  }
  explode(x, y, r, dmg, owner) {
    this.nev({ t: 'ex', x: Math.round(x), y: Math.round(y), r });
    const v = this.vol(x, y); Sound.play('boom', v); this.shake(0.55 * v + 0.05, x, y); if (v > 0.6) this.hitstop = Math.max(this.hitstop, 0.04);
    this.light(x, y, 140, '#ffb347', 0.35);
    this.spawnParticle(x, y - 4, { life: 0.18, size: 50, col: '#ffd08a', glow: 1, type: 'flash' });
    this.parts.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.35, max: 0.35, size: 1, col: '#ffd04a', glow: 1, grav: 0, drag: 0, type: 'ring', r0: r });
    for (let i = 0; i < 24; i++) { const a = rand(TAU), s = rand(40, 200); this.spawnParticle(x, y - 4, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7, life: rand(0.3, 0.7), size: randi(1, 2), col: pick(['#ffd04a', '#ff8a3a', '#fff']), glow: 1, type: 'spark', drag: 3 }); }
    for (let i = 0; i < 12; i++) { const a = rand(TAU), s = rand(20, 70); this.spawnParticle(x, y - 4, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6 - 15, life: rand(0.8, 1.4), size: randi(3, 5), col: '#3a3440', type: 'smoke', drag: 2 }); }
    const g = this.I.baseG; g.globalAlpha = 0.35; g.fillStyle = '#000'; for (let i = 0; i < 26; i++) { const a = rand(TAU), d = rand(r * 0.5); g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.7), randi(1, 4), randi(1, 2)); } g.globalAlpha = 1;
    if (this.netClient || !owner) return;
    for (const c of this.chars) { if (!c.alive || c.state !== 'ground') continue; const d = Math.sqrt(d2(c.x, c.y, x, y)); if (d < r && (c === owner || c.team !== owner.team) && this.I.los(x, y - 4, c.x, c.y - 6)) this.damage(c, dmg * (1 - d / r * 0.6) * (c === owner ? 0.5 : 1), c === owner ? null : owner, 'boom', Math.atan2(c.y - y, c.x - x), 260); }
    this.sounds.push({ x, y, t: this.t, by: owner, r: 600 });
    if (this.coop || this.fac) this.roadExplode(x, y, r, dmg, owner);
    const mon = this.monster; if (mon && mon.active()) { const d = Math.sqrt(d2(mon.x, mon.y, x, y)); if (d < r + mon.r) mon.onHit(dmg * clamp(1 - d / (r + mon.r), 0.3, 1), owner, 'explosion', 2); }
  }
  separate() {
    const A = this.chars;
    for (let i = 0; i < A.length; i++) { const a = A[i]; if (!a.alive || a.state !== 'ground') continue;
      for (let j = i + 1; j < A.length; j++) { const b = A[j]; if (!b.alive || b.state !== 'ground') continue; const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 8 || Math.abs(dy) > 8) continue; const d = Math.hypot(dx, dy) || 0.01; if (d < 8) { const p = (8 - d) / 2; this.move(a, -dx / d * p, -dy / d * p); this.move(b, dx / d * p, dy / d * p); } } }
  }
  updateFx(dt) {
    for (const p of this.parts) {
      p.life -= dt; p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt);
      if (p.type === 'shell') { p.vz -= p.grav * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz = -p.vz * 0.4; p.vx *= 0.6; p.vy *= 0.6; } p.x += p.vx * dt; p.y += p.vy * dt; }
      else { p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const l of this.dyn) l.life -= dt; this.dyn = this.dyn.filter(l => l.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y += t.vy * dt; t.vy *= Math.exp(-dt * 4); } this.texts = this.texts.filter(t => t.life > 0);
    for (const b of this.beams) b.life -= dt; this.beams = this.beams.filter(b => b.life > 0);
    this.hitmark = Math.max(0, (this.hitmark || 0) - dt);
    // ambient motes by region near camera
    const cx = this.cx || 0, cy = this.cy || 0, vw = Game.IW, vh = Game.IH; const reg = this.I.regionAt(cx + vw / 2, cy + vh / 2);
    if (Math.random() < 0.5 && !this.coop) {
      if (reg === R_JUNGLE) this.spawnParticle(cx + rand(vw), cy + rand(vh), { vx: rand(-6, 6), vy: rand(-8, 2), life: rand(1.5, 3), size: 1, col: pick(['#c8ff5a', '#7dff6a', '#ffd04a']), glow: 1 });
      else if (reg === R_FROST) this.spawnParticle(cx + rand(-40, vw), cy + rand(-20, vh * 0.6), { vx: rand(5, 20), vy: rand(15, 35), life: rand(1.5, 3), size: 1, col: '#e8f4ff', type: 'snow' });
      else if (reg === R_EMBER) this.spawnParticle(cx + rand(vw), cy + vh + 5, { vx: rand(-8, 8), vy: rand(-30, -12), life: rand(2, 4), size: 1, col: pick(['#ffd04a', '#ff7a2a']), glow: 1 });
      else if (Math.random() < 0.4) this.spawnParticle(cx + rand(vw), cy + rand(vh), { vx: rand(-4, 4), vy: rand(-4, 4), life: rand(2, 4), size: 1, col: '#8a8ad8', glow: 1 });
    }
  }
  updateCamera(dt) {
    const c = this.cam; let tx, ty;
    const f = this.focus;
    if (f && (f.state === 'ship' || (!f.alive && f.state === 'ship'))) { tx = this.ship.x; ty = this.ship.y; }
    else if (f) {
      tx = f.x; ty = f.y - 8 - (f.state === 'fall' ? 12 : 0);
      if (f === this.player && f.state === 'ground' && f.alive) {
        const it = this.held(f); const reach = it && it.kind === 'gun' ? gunStats(it).reach : 1;
        if (!Input.usingTouch) { const wx = Input.mx / Game.PS + this.cx, wy = Input.my / Game.PS + this.cy; const k = f.ads ? 0.35 * reach : 0.2; tx += clamp((wx - f.x) * k, -60 * reach, 60 * reach); ty += clamp((wy - f.y) * k, -45 * reach, 45 * reach); }
        else { const k = f.ads ? 40 * reach : 22; tx += Math.cos(f.aim) * k; ty += Math.sin(f.aim) * k * 0.75; }
      }
    } else { tx = this.mapPx / 2; ty = this.mapPx / 2; }
    if (this.road && this.rs) [tx, ty] = this.roadCam(tx, ty);
    if (this.heist && this.hs) [tx, ty] = this.heistCam(tx, ty);
    if (!isFinite(tx) || !isFinite(ty)) { tx = f ? f.x : c.x; ty = f ? f.y : c.y; }
    if (!isFinite(c.x) || !isFinite(c.y)) { c.x = tx; c.y = ty; }
    const k = 1 - Math.exp(-dt * (this.attract ? 3 : 7)); c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
    c.trauma = Math.max(0, c.trauma - dt * 1.7); c.kx *= Math.exp(-dt * 16); c.ky *= Math.exp(-dt * 16);
    const s = c.trauma * c.trauma * 7;
    this.cx = Math.round(c.x - Game.IW / 2 + (Math.random() * 2 - 1) * s + c.kx); this.cy = Math.round(c.y - Game.IH / 2 + (Math.random() * 2 - 1) * s + c.ky);
  }
}
function lerpAng(a, b, t) { return a + angDiff(a, b) * clamp(t, 0, 1); }
function segDist(ax, ay, bx, by, px, py) { const dx = bx - ax, dy = by - ay; const L = dx * dx + dy * dy || 1; const t = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1); return Math.hypot(ax + dx * t - px, ay + dy * t - py); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- aim assist (trackpads & phones) ----------------
   Finds the enemy nearest to where you're aiming, inside a cone that widens with the strength setting,
   and bends your aim toward them (with a little lead for moving targets). Never shoots for you.            */
const AimAssist = {
  apply(c, M, aim, dt, wide) {
    const it = M.held(c); if (!it || it.kind !== 'gun' || c.state !== 'ground' || c.knocked) { this.tgt = null; return aim; }
    const s = clamp((Save.data.settings.aimStr || 50) / 100, 0.1, 1), G = GUNS[it.id], st = gunStats(it);
    const range = Math.min(320, 420 * st.reach * (G.life / 0.8)) * (0.7 + s * 0.4), cone = wide ? Math.PI : 0.12 + s * 0.42;
    const ox = c.x, oy = c.y - 7; let best = null, bs = 1e9, bx = 0, by = 0;
    const consider = (x, y, vx, vy, w) => {
      const dx = x - ox, dy = y - oy, d = Math.hypot(dx, dy); if (d > range || d < 6) return;
      const lead = d / G.speed * 0.8, tx = x + (vx || 0) * lead, ty = y + (vy || 0) * lead; const da = Math.abs(angDiff(aim, Math.atan2(ty - oy, tx - ox)));
      if (da > cone + 9 / d) return; if (!M.I.los(ox, oy, x, y)) return;
      const sc = da * 120 + d * 0.15 - (this.tgt && this.tgt === w ? 25 : 0); if (sc < bs) { bs = sc; best = w; bx = tx; by = ty; }
    };
    for (const o of M.chars) {
      if (!o.alive || o.team === c.team || o.state !== 'ground' || o.hidden) continue;
      if (M.night && !M.litFor(c.team, o.x, o.y - 7) && !(M.t - (o.lastShot || -9) < 1)) continue; // no locking onto people you can't see in the dark
      consider(o.x, o.y - 7, o.vx, o.vy, o);
    }
    const mon = M.monster; if (mon && mon.active && mon.active() && mon.state !== 'vent') { if (mon.grab && mon.grab.state === 'hold') { const mp = mon.mouthPos(); consider((mp.x + mon.grab.x) / 2, (mp.y + mon.grab.y) / 2, 0, 0, mon.grab); } consider(mon.x, mon.y - 6, mon.vx, mon.vy, mon); }
    // ease in/out so the crosshair never snaps
    for (const m of M.mobs || []) if (m.alive && !(m.type === 'burrower' && (m.st === 'under' || m.st === 'rumble')) && !(m.type === 'widow' && m.st === 'lamp')) consider(m.x, m.y - (m.h || 12) * 0.5 - (m.z || 0), m.vx, m.vy, m);
    for (const a of M.animals || []) if (a.alive) consider(a.x, a.y - 5, a.vx, a.vy, a);
    const W = M.wyrm; if (W && !W.hidden && W.st !== 'dead' && W.st !== 'dying') { const i = (W.exposed || W.st === 'stun') ? 4 : 1, sg = W.segs[i]; consider(sg.x, sg.y - 13, W.vx, W.vy, W); }
    if (wide) return best ? Math.atan2(by - oy, bx - ox) : aim;
    this.blend = clamp((this.blend || 0) + (best ? dt : -dt) * 7, 0, 1); if (best) { this.tgt = best; this.want = Math.atan2(by - oy, bx - ox); } else if (this.blend <= 0) this.tgt = null;
    if (!this.tgt || this.want === undefined) return aim;
    const f = (0.3 + s * 0.62) * (Input.usingTouch ? 1 : 0.85) * this.blend;
    return lerpAng(aim, this.want, f);
  }
};

/* ---------------- player controls ---------------- */
const PlayerCtl = {
  read(c, M, dt) {
    const k = {};
    if (c.state === 'ship') { if (Input.hit(' ') || Input.tb.jump === 'tap' || Input.hit('mouse0')) { if (M.netClient) k.jumpP = true; else M.jump(c); } return k; }
    let mx = 0, my = 0;
    if (Input.down('a') || Input.down('arrowleft')) mx -= 1; if (Input.down('d') || Input.down('arrowright')) mx += 1;
    if (Input.down('w') || Input.down('arrowup')) my -= 1; if (Input.down('s') || Input.down('arrowdown')) my += 1;
    if (Input.usingTouch) { mx = Input.move.x; my = Input.move.y; }
    k.mx = mx; k.my = my;
    if (c.state === 'fall') { k.dive = Input.down('shift') || Input.down('s'); return k; }
    let snap = false;
    if (Input.usingTouch) { if (Input.aim.active) k.aim = Math.atan2(Input.aim.y, Input.aim.x); else if (c.moving) k.aim = lerpAng(c.aim, c.moveAng, dt * 8); k.fire = Input.aim.fire; k.firePressed = Input.aim.fire && !this._tf; this._tf = Input.aim.fire; k.ads = Input.tb.ads === true;
      // a quick tap on the right side = one shot at whatever's nearest
      if (Input.tb.tapshot === 'tap') { k.fire = true; k.firePressed = true; snap = true; if (k.aim === undefined) k.aim = c.aim; } }
    else { const wx = Input.mx / Game.PS + M.cx, wy = Input.my / Game.PS + M.cy; k.aim = Math.atan2(wy - (c.y - 8), wx - c.x); k.fire = Input.mdown || Input.hit('mouse0'); k.firePressed = Input.hit('mouse0'); k.ads = Input.rdown; k.throwDist = Math.hypot(wx - c.x, wy - c.y); }
    if (k.aim !== undefined && (Save.data.settings.aimAssist || snap)) k.aim = AimAssist.apply(c, M, k.aim, dt, snap);
    k.dash = Input.hit(' ') || Input.tb.dash === 'tap';
    k.sprint = Input.down('shift') || (Input.usingTouch && Math.hypot(mx, my) > 0.97 && !Input.aim.active);
    k.reload = Input.hit('r') || Input.tb.reload === 'tap';
    const fUse = !M.night; k.use = Input.down('e') || (fUse && Input.down('f')) || !!Input.tb.use; k.usePressed = Input.hit('e') || (fUse && Input.hit('f')) || (Input.tb.use === 'press' || Input.tb.use === 'tap');
    if (M.night && (Input.hit('f') || Input.tb.light === 'tap')) k.toggleLight = true;
    if (!Game.cmdOpen) for (let i = 0; i < 5; i++) if (Input.hit(String(i + 1))) k.slot = i;
    if (Game.cmdOpen) { k.fire = false; k.firePressed = false; }
    if (Input.wheel) { let s = c.sel; for (let n = 0; n < 5; n++) { s = (s + Math.sign(Input.wheel) + 5) % 5; if (c.inv[s]) break; } k.slot = s; }
    if (Input.hit('q')) { let s = c.sel; for (let n = 0; n < 5; n++) { s = (s + 1) % 5; if (c.inv[s] && c.inv[s].kind === 'gun') break; } k.slot = s; }
    if (Input.tb.slot !== undefined && Input.tb.slot !== false) { k.slot = Input.tb.slot; Input.tb.slot = false; }
    if (Input.hit('h') || Input.tb.heal === 'tap') { for (const id of HEAL_ORDER) { const i = c.inv.findIndex(s => s && s.id === id); if (i >= 0 && M.canHeal(c, id)) { k.slot = i; k.fire = true; break; } } }
    k.quickNade = Input.hit('g') || Input.tb.nade === 'tap';
    if (Input.usingTouch && k.quickNade) k.throwDist = 110;
    return k;
  }
};
