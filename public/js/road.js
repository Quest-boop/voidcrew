'use strict';
/* ===================== VOIDCREW — A LONG ROAD =====================
   Grandma Gene wants you home for Christmas. Patch up the truck, then drive ~17 minutes of frozen,
   haunted road: one of you reads the map, one drives, the rest build guns in the back.
   Every eight minutes on the road, HE comes.                                                    */
const ROAD_CUT = 10.5, ROAD_MSG = 'Honey, come home for Christmas this year!', HE_EVERY = 480;
const ROAD_CALLS = [null, { n: 'LEFT', a: -Math.PI / 2, i: '◀' }, { n: 'STRAIGHT ON', a: 0, i: '▲' }, { n: 'RIGHT', a: Math.PI / 2, i: '▶' }, { n: 'STOP!', i: '■' }, { n: 'TURN AROUND', i: '↻' }];
const ROAD_SEAT_ORDER = ['drive', 'nav', 'b0', 'b1'];
const RECIPES = [
  { id: 'flare', n: 'Road Flares ×2', icon: '✸', cost: { scrap: 1, chem: 1 }, d: 'Throw to light the dark — most things back away from fire', give: () => [{ kind: 'item', id: 'flare', n: 2 }] },
  { id: 'ammo', n: 'Ammo Pack', icon: '▤', cost: { scrap: 2 }, d: 'Ammo for the guns you carry', give: c => { const t = [...new Set(c.inv.filter(s => s && s.kind === 'gun').map(s => GUNS[s.id].ammo))]; if (!t.length) t.push('light'); return t.slice(0, 2).map(a => ({ kind: 'ammo', id: a, n: AMMO[a].box * (a === 'light' || a === 'med' ? 2 : 1) })); } },
  { id: 'patch', n: 'Nano Patches ×2', icon: '✚', cost: { chem: 2, wire: 1 }, d: '+15 health each', give: () => [{ kind: 'item', id: 'patch', n: 2 }] },
  { id: 'nade', n: 'Pipe Bombs ×2', icon: '◉', cost: { scrap: 2, chem: 2 }, d: 'Big boom. Clears a pack of Fleshlings', give: () => [{ kind: 'item', id: 'nade', n: 2 }] },
  { id: 'pistol', n: 'Pipe Pistol', icon: '⌐', cost: { scrap: 3, wire: 1 }, d: 'Reliable sidearm + 24 light cells', give: () => [{ kind: 'gun', id: 'pistol', rar: 1, mag: 0, att: {} }, { kind: 'ammo', id: 'light', n: 24 }] },
  { id: 'smg', n: 'Junk SMG', icon: '≡', cost: { scrap: 5, wire: 2 }, d: 'Sprays fast + 60 light cells', give: () => [{ kind: 'gun', id: 'smg', rar: 1, mag: 0, att: {} }, { kind: 'ammo', id: 'light', n: 60 }] },
  { id: 'scatter', n: 'Scrap Shotgun', icon: '⫸', cost: { scrap: 6, chem: 2 }, d: 'Point-blank stopper + 16 shells', give: () => [{ kind: 'gun', id: 'scatter', rar: 1, mag: 0, att: {} }, { kind: 'ammo', id: 'shells', n: 16 }] },
  { id: 'rifle', n: 'Rail Rifle', icon: '═', cost: { scrap: 8, wire: 3, chem: 1 }, d: 'Accurate and hard-hitting + 60 pulse cells', give: () => [{ kind: 'gun', id: 'rifle', rar: 2, mag: 0, att: {} }, { kind: 'ammo', id: 'med', n: 60 }] },
  { id: 'lance', n: 'Arc Lance', icon: '⚡', cost: { scrap: 10, wire: 5, chem: 3 }, d: 'Pierces through a crowd + 12 arc cores', give: () => [{ kind: 'gun', id: 'lance', rar: 2, mag: 0, att: {} }, { kind: 'ammo', id: 'heavy', n: 12 }] },
  { id: 'repair', n: 'Patch the Truck', icon: '🔧', cost: { scrap: 4, wire: 2 }, d: '+30 truck health', act: M => { if (M.truck.hp >= 100) return 'The truck is already in one piece'; M.truck.hp = Math.min(100, M.truck.hp + 30); } },
  { id: 'armor', n: 'Spike Plating', icon: '⛨', cost: { scrap: 10, wire: 4 }, d: 'Takes less damage, rams harder (once)', act: M => { if (M.truck.armor) return 'Already plated'; M.truck.armor = 1; } }
];

/* ---------------- sounds made just for the road ---------------- */
const ROAD_SFX = {
  groan: (T, N, v) => { T(rand(70, 95), 0.9, 'sawtooth', 0.1 * v, 0.7); N(0.8, 0.12 * v, 400, 'lowpass', 3, 0, 150); },
  scream: (T, N, v) => { const f = rand(650, 900); T(f, 0.9, 'sawtooth', 0.12 * v, 1.6); T(f * 1.5, 0.8, 'square', 0.05 * v, 1.3); N(0.8, 0.3 * v, 3000, 'bandpass', 2, 0, 6000); },
  howl: (T, N, v) => { T(300, 0.9, 'sawtooth', 0.07 * v, 2.1); T(600, 0.7, 'square', 0.03 * v, 1.8, 0.1); N(0.4, 0.2 * v, 2000, 'bandpass', 3); },
  wail: (T, N, v) => { for (let i = 0; i < 3; i++) T(rand(500, 900), 1.4, 'sine', 0.08 * v, 0.5 + i * 0.3, i * 0.05); N(1.2, 0.25 * v, 1800, 'bandpass', 6, 0, 500); },
  rumble: (T, N, v) => { N(1.0, 0.6 * v, 200, 'lowpass', 2); T(40, 0.9, 'sine', 0.6 * v, 0.8); },
  widow: (T, N, v) => { for (let i = 0; i < 6; i++) T(rand(200, 600), 0.05, 'square', 0.06 * v, 0.5, i * 0.06); T(1200, 0.5, 'sine', 0.05 * v, 0.3, 0.3); },
  he_roar: (T, N, v) => { T(70, 1.8, 'sawtooth', 0.2 * v, 0.5); T(105, 1.6, 'sawtooth', 0.12 * v, 0.45); T(35, 2, 'sine', 0.6 * v, 0.6); N(1.6, 0.5 * v, 700, 'lowpass', 2, 0, 120); },
  he_growl: (T, N, v) => { T(48, 1.2, 'sawtooth', 0.12 * v, 0.8); N(1, 0.2 * v, 300, 'lowpass', 4); },
  heartbeat: (T, N, v) => { T(55, 0.12, 'sine', 0.8 * v, 0.6); T(50, 0.14, 'sine', 0.7 * v, 0.6, 0.18); },
  tvon: (T, N, v) => { N(0.7, 0.25 * v, 4000, 'highpass'); T(60, 0.3, 'sine', 0.2 * v, 0.5); },
  chime: (T, N, v) => { [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.35, 'triangle', 0.08 * v, 1, i * 0.09)); },
  key: (T, N, v) => { T(rand(1400, 1800), 0.02, 'square', 0.022 * v); },
  ratchet: (T, N, v) => { for (let i = 0; i < 5; i++) { T(rand(700, 1100), 0.03, 'square', 0.06 * v, 0.7, i * 0.07); N(0.03, 0.15 * v, 3000, 'bandpass', 4, i * 0.07); } },
  call: (T, N, v) => { T(880, 0.09, 'square', 0.07 * v); T(1320, 0.14, 'square', 0.07 * v, 1, 0.1); },
  zap: (T, N, v) => { T(300, 0.18, 'sawtooth', 0.04 * v, 2.5); N(0.1, 0.05 * v, 5000, 'highpass'); },
  honk: (T, N, v) => { T(330, 0.35, 'square', 0.08 * v); T(415, 0.35, 'square', 0.06 * v); },
  jingle: (T, N, v) => { const E = 659, G = 784, C = 523, D = 587, F = 698; [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2]].reduce((at, [f, d]) => { T(f, d * 0.17, 'triangle', 0.09 * v, 1, at); T(f * 2, 0.08, 'sine', 0.03 * v, 1, at); return at + d * 0.19; }, 0); },
  whoosh: (T, N, v) => { N(0.4, 0.25 * v, 600, 'bandpass', 1.5, 0, 2400); },
  charge: (T, N, v) => { T(140, 0.3, 'sawtooth', 0.03 * v, 1.5); }
};
(function () {
  const base = Sound.play;
  Sound.play = function (name, v) {
    const f = ROAD_SFX[name]; if (!f) return base.call(this, name, v); if (!this.ctx || this.muted) return; v = v === undefined ? 1 : v; if (v < 0.03) return;
    const now = this.ctx.currentTime, gap = { heartbeat: 0.3, key: 0.03, scream: 0.35, groan: 0.5, wail: 0.6, howl: 0.5, he_growl: 1, charge: 0.25 }[name] || 0.08; if (this.last[name] && now - this.last[name] < gap) return; this.last[name] = now;
    f(this.tone.bind(this), this.noise.bind(this), v);
  };
})();

/* ================= setup ================= */
Match.prototype.initRoad = function () {
  const I = this.I, S = I.spec; this.phase = 'play'; this.ship.k = 1; this.supplyAt = []; this.storm.state = 'idle';
  I.props.forEach((p, i) => p.pi = i);
  this.truck = new Truck(this, S.truck.x, S.truck.y, 0);
  this.mobs = []; this.rings = []; this.flares = []; this.decoys = []; this.cues = []; this.monster = null; this.boss = null;
  this.stash = { scrap: 4, wire: 2, chem: 2 }; this.roadKills = 0;
  this.wheelsLoose = S.wheels.map(w => ({ x: w.x, y: w.y, taken: false }));
  this.rs = { stage: 'cut', t: 0, driveT: 0, nextHe: HE_EVERY, cdOn: false, cd: 0, cp: 0, wipes: 0, call: null, wipeT: 0, spawnT: 0, depotT: 0, fade: 1, big: null, maxX: 0 };
  this.chars.forEach((c, i) => {
    c.state = 'ground'; c.hidden = false; c.z = 0; c.landT = -99; c.x = S.spawn.x + (i - 1.5) * 13; c.y = S.spawn.y + (i % 2) * 6; c.aim = -Math.PI / 2; c.seat = null; c.carry = null; c.air = null;
    c.inv = [{ kind: 'gun', id: 'pistol', rar: 0, mag: 12, att: {} }, { kind: 'item', id: 'patch', n: 2 }, null, null, null]; c.sel = 0; c.ammo.light = 48; c.lightOn = false;
  });
  this.cam.x = S.tv.x; this.cam.y = S.tv.y + 20; this.cx = Math.round(this.cam.x - Game.IW / 2); this.cy = Math.round(this.cam.y - Game.IH / 2);
  this.snow = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), s: rand(0.4, 1.2), ph: rand(TAU) }));
};
Match.prototype.roadHuman = function (c) { return c.isPlayer || c.remote || (this.netClient && c.human); };

/* ================= the frame (offline + host) ================= */
Match.prototype.updateRoad = function (dt) {
  this.t += dt; const rs = this.rs, T = this.truck; rs.t += dt; rs.fade = Math.max(0, rs.fade - dt * 0.8);
  for (const f of this.feed) f.t -= dt;
  this.updateFx(dt);
  if (this.hitstop > 0) { this.hitstop -= dt; this.updateCamera(dt); return; }
  this.roadStage(dt);
  // people
  for (const c of this.chars) {
    if (!c.alive) continue;
    let k = c.isPlayer ? PlayerCtl.read(c, this, dt) : c.remote ? Net.inputFor(c, this) : {};
    if (rs.stage === 'cut' || rs.stage === 'end') k = { aim: c.aim };
    c.dizzy = Math.max(0, (c.dizzy || 0) - dt);
    if (c.air) { this.updateAir(c, dt); continue; }
    if (c.seat) { this.seatedCtl(c, k, dt); continue; }
    if (c.carry) { k.fire = false; k.firePressed = false; k.sprint = false; k.slot = undefined; k.quickNade = false; }
    if (c.latched) { k.sprint = false; }
    this.updateChar(c, k, dt);
    if (c.remote) Net.follow(c, this);
  }
  // the truck
  const drv = T.seats.drive, rp = drv && drv.remote && drv.netPeer && drv.netPeer.tk;
  if (!rp) T._rp = 0;
  // a friend is driving: their screen is the truth, but packets arrive bumpy — dead-reckon from the last one and ease into it
  if (rp) { const q = drv.netPeer.tk; if (isFinite(q[0]) && isFinite(q[1])) { const age = clamp((performance.now() - (drv.netPeer.tkT || 0)) / 1000, 0, 0.25), w = drv.netPeer.tkW || 0, px = q[0] + q[3] * age, py = q[1] + q[4] * age, pa = q[2] + w * age;
      if (!T._rp || Math.hypot(T.x - px, T.y - py) > 160) { T.x = px; T.y = py; T.a = pa; T._rp = 1; } else { T.x += q[3] * dt; T.y += q[4] * dt; T.a += w * dt; const kk = 1 - Math.exp(-dt * 12); T.x += (px - T.x) * kk; T.y += (py - T.y) * kk; T.a = lerpAng(T.a, pa, kk); }
      T.vx = q[3]; T.vy = q[4]; T.vf = T.vx * Math.cos(T.a) + T.vy * Math.sin(T.a); T.ctl = drv._drive || T.ctl; if (q[5] !== undefined && T.ctl.t > 0) T.energy = Math.max(0, T.energy - TRUCK.drain * T.ctl.t * dt); } }
  else T.drive(dt, drv && !drv.knocked ? this.roadSteer(drv._drive) : { t: 0, s: 0, h: 1 });
  T.tick(dt);
  this.roadSeatFollow(); this.truckPushChars(dt);
  this.separate();
  this.updateBullets(dt); this.updateNades(dt); this.updateRockets(dt); this.updateLoot(dt);
  for (const f of this.flares) f.life -= dt; this.flares = this.flares.filter(f => f.life > 0);
  this.updateRings(dt);
  this.roadSpawner(dt);
  for (const m of this.mobs) if (m.alive) this.updateMob(m, dt);
  this.mobs = this.mobs.filter(m => m.alive);
  this.mobSeparate();
  if (this.boss) { this.boss.update(dt); if (this.boss.st === 'gone') this.boss = null; }
  this.roadProgress(dt);
  for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
  this.sounds = this.sounds.filter(s => this.t - s.t < 2.5);
  this.updateCamera(dt);
  if (Net.role === 'host' && Net.m === this) Net.hostTick(dt);
  this.roadAudio(dt);
};
Match.prototype.roadSteer = function (d) { d = d || { t: 0, s: 0, h: 0 }; const T = this.truck; if (T.dizzy > 0) return { t: d.t, s: clamp(d.s + Math.sin(this.t * 7) * 0.7, -1, 1), h: d.h }; return d; };
Match.prototype.roadAudio = function (dt) {
  const T = this.truck, f = this.focus; if (!T || !f) return; const d = Math.sqrt(d2(T.x, T.y, f.x, f.y)); RoadAudio.set(T, clamp(1 - d / 500, 0, 1), !!f.seat);
  let n = 0; for (const m of this.mobs) if (m.alive && d2(m.x, m.y, f.x, f.y) < 260 * 260 && m.st !== 'lamp' && m.st !== 'under') n++;
  Music.intensity = lerp(Music.intensity, clamp(n / 4 + (this.boss ? 1 : 0) + (this.rs.cdOn ? 0.6 : 0), 0, 1), dt);
  if (T) T.dizzy = Math.max(0, (T.dizzy || 0) - dt);
};

/* ---------------- story beats ---------------- */
Match.prototype.roadStage = function (dt) {
  const rs = this.rs, S = this.I.spec, T = this.truck;
  if (rs.stage === 'cut') {
    if (rs.t > 1.2 && !S.tv.on) { S.tv.on = 1; Sound.play('tvon', 0.7); }
    if (rs.t > 2.6 && !rs.chimed) { rs.chimed = 1; Sound.play('chime', 0.9); }
    if (rs.t > 2.2 && !this.netClient && (Input.hit(' ') || Input.hit('e') || Input.hit('enter') || (Input.tb.use === 'press' || Input.tb.use === 'tap') || Input.hit('mouse0') || Input.tb.jump === 'tap')) rs.t = Math.max(rs.t, ROAD_CUT);
    if (rs.t >= ROAD_CUT) { rs.stage = 'repair'; rs.t = 0; S.tv.on = 0; this.roadBig('PATCH UP THE CAR TO LEAVE', 'Grab the 4 glowing wheels in the garage and bolt them onto the truck', '🔧', 7); Sound.play('chime', 0.6); }
    return;
  }
  if (rs.stage === 'repair') { if (T.ready) { rs.stage = 'go'; rs.t = 0; this.tellAll('toast', ['Truck patched! The garage door is opening…', '#5aff8a']); Sound.play('win', 0.6); Sound.play('gate', 0.7); } return; }
  if (rs.stage === 'go' || rs.stage === 'drive' || rs.stage === 'arrive' || rs.stage === 'end') for (const d of S.door) { d.k = Math.min(1, (d.k || 0) + dt / 1.4); if (d.k > 0.5) d.solid = 0; }
  if (rs.stage === 'go') {
    if (rs.t > 2.2 && !rs.toldDrive) { rs.toldDrive = 1; this.roadBig("DRIVE TO GRANDMA GENE'S HOUSE", 'Get in! One drives, one reads the map (shotgun seat), the rest craft in the back', '🏠', 5); Sound.play('honk', 0.7); }
    if (T.speed > 25 && rs.toldDrive) { rs.stage = 'drive'; rs.t = 0; }
    return;
  }
  if (rs.stage === 'drive') {
    rs.driveT += dt;
    if (T.x > (S.finish - 160) * TS && !rs.valley) { rs.valley = 1; this.tellAll('toast', ['The valley — you can see her lights from here', '#ffd890']); }
    if (!this.boss && !rs.cdOn && rs.driveT >= rs.nextHe - 10 && !rs.valley) { rs.cdOn = true; rs.cd = 10; }
    if (rs.cdOn) { const was = Math.ceil(rs.cd); rs.cd -= dt; if (Math.ceil(rs.cd) !== was) Sound.play('heartbeat', 1); if (rs.cd <= 0) { rs.cdOn = false; rs.nextHe = rs.driveT + HE_EVERY; this.spawnPursuer(); } }
    if (T.x > S.finish * TS) { rs.stage = 'arrive'; rs.t = 0; this.roadBig('YOU MADE IT!', "Knock on Grandma Gene's door", '🎄', 6); Sound.play('chime', 1); for (const m of this.mobs) m.alive = false; this.mobs = []; rs.cdOn = false; }
    return;
  }
  if (rs.stage === 'end') { if (rs.t > 1 && !rs.jingled) { rs.jingled = 1; Sound.play('jingle', 1); } if (rs.t > 8 && !this.over) this.roadWin(); }
};
Match.prototype.roadBig = function (title, sub, icon, dur) { this.rs.big = { title, sub, icon, t: dur, max: dur }; this.nev({ t: 'rb', a: [title, sub, icon, dur] }); };
Match.prototype.spawnPursuer = function () {
  const T = this.truck; const a = T.speed > 30 ? Math.atan2(T.vy, T.vx) : T.a; let bx = T.x - Math.cos(a) * 250, by = clamp(T.y - Math.sin(a) * 250, 6 * TS, (RD.H - 6) * TS);
  const rc = this.I.roadC[clamp(Math.floor(bx / TS), 0, this.I.W - 1)]; if (!isNaN(rc)) by = rc * TS;
  this.boss = new Pursuer(this, bx, by, a);
};
Match.prototype.roadWin = function () {
  if (this.over) return; this.over = true; const P = this.player; Sound.play('win'); if (Net.m === this) Net.endAll(true);
  setTimeout(() => Game.match === this && Game.endMatch({ road: true, win: true, place: 1, teams: 1, kills: P.kills, dmg: Math.round(P.dmg), mode: this.o.mode, ranked: false, time: this.t, dist: 1, wipes: this.rs.wipes, teamKills: this.roadKills }), 600);
};
Match.prototype.roadDist = function () { const T = this.truck; return clamp((T.x - RD.START * TS) / ((this.I.spec.finish - RD.START) * TS), 0, 1); };

/* ---------------- riding the truck ---------------- */
Match.prototype.roadSeat = function (c, k) {
  const T = this.truck; if (T.seats[k] || c.seat) return false; T.seats[k] = c; c.seat = k; c.act = null; c.vx = c.vy = 0; c.kx = c.ky = 0;
  Sound.play('door', this.vol(c.x, c.y) * 0.8);
  if (c.isPlayer) { if (k === 'drive') UI.toast(Input.usingTouch ? 'Steer with the left stick · BRAKE to stop · EXIT to get out' : 'W/S gas & brake · A/D steer · SPACE handbrake · E exit' + (this.chars.length === 1 ? ' · M map' : ''), '#4af0ff'); else if (k === 'nav') UI.toast(Input.usingTouch ? 'Tap MAP — then call LEFT / RIGHT to your driver' : 'M opens the map · 1-5 call directions to your driver', '#ffd04a'); else UI.toast(Input.usingTouch ? 'Shoot from the back · CRAFT opens the workshop' : 'Shoot from the back · C opens the workshop · E exit', '#5aff8a'); }
  return true;
};
Match.prototype.roadUnseat = function (c, keep) {
  const T = this.truck, k = c.seat; if (!k) return; T.seats[k] = null; c.seat = null; c._drive = null;
  if (keep) return; const d = T.doorPos(k); let q = null; for (const p of [d, T.W(SEAT_DOORS[k][0], -SEAT_DOORS[k][1]), T.W(-42, 0), T.W(40, 0)]) if (!this.blocked(p.x, p.y, c.r)) { q = p; break; }
  if (!q) q = this.freeSpot(d.x, d.y); c.x = q.x; c.y = q.y; Sound.play('door', this.vol(c.x, c.y) * 0.6);
  if (c === this.player && Game.mapOpen && this.chars.length > 1) Game.toggleMap();
};
Match.prototype.roadSeatFollow = function () { const T = this.truck; for (const k in T.seats) { const c = T.seats[k]; if (!c) continue; if (!c.alive) { T.seats[k] = null; c.seat = null; continue; } const p = T.seatPos(k); c.x = p.x; c.y = p.y; c.vx = T.vx; c.vy = T.vy; c.moving = false; } };
Match.prototype.seatedCtl = function (c, k, dt) {
  const T = this.truck, seat = c.seat;
  if (k.usePressed && !c.knocked && Math.abs(T.vf) < 70) { this.roadUnseat(c); return; }
  if (seat === 'drive' || seat === 'nav') {
    if (seat === 'drive') c._drive = c.knocked ? null : k.drive || { t: 0, s: 0, h: 0 };
    if (seat === 'nav' && k.call && !c.knocked) this.roadCall(c, k.call);
    if (k.honk) Sound.play('honk', this.vol(T.x, T.y));
    this.updateChar(c, { aim: T.a, slot: k.slot, reload: k.reload }, dt);
  } else this.updateChar(c, Object.assign({}, k, { mx: 0, my: 0, sprint: false, use: false, usePressed: false }), dt);
  const p = T.seatPos(seat); c.x = p.x; c.y = p.y;
};
Match.prototype.roadCall = function (c, d) { const rs = this.rs; if (rs.call && rs.call.t > 2.2 && rs.call.d === d) return; rs.call = { d, t: 2.8, n: c.name }; Sound.play('call', 0.9); this.nev({ t: 'rc', d, n: c.name }); };
// thrown through the air (runners, explosions, HE)
Match.prototype.roadThrow = function (c, ang, spd, vz) {
  if (!c || !c.alive || c.knocked && c.air) return; if (c.seat) { const p = this.truck.seatPos(c.seat); this.roadUnseat(c, true); c.x = p.x; c.y = p.y; }
  c.air = { z: 1, vz: vz * 9 }; c.kx = Math.cos(ang) * spd; c.ky = Math.sin(ang) * spd; c.act = null; c.useT = 0; c.reloadT = 0; c.carry && this.roadDropCarry(c);
  Sound.play('whoosh', this.vol(c.x, c.y)); if (c === this.focus) this.shake(0.35);
};
Match.prototype.updateAir = function (c, dt) {
  const A = c.air; A.vz -= 560 * dt; A.z += A.vz * dt; this.move(c, c.kx * dt, c.ky * dt); c.kx *= Math.exp(-0.7 * dt); c.ky *= Math.exp(-0.7 * dt); c.z = Math.max(0, A.z);
  c.fireCd -= dt; c.flash -= dt; c.iframe = (c.iframe || 0) - dt; c.spin = (c.spin || 0) + dt * 9; c.moving = true;
  if (A.z <= 0 && A.vz < 0) { c.air = null; c.z = 0; c.spin = 0; const sp = Math.hypot(c.kx, c.ky); c.kx *= 0.25; c.ky *= 0.25; for (let i = 0; i < 10; i++) { const a = rand(TAU); this.spawnParticle(c.x + Math.cos(a) * 4, c.y, { vx: Math.cos(a) * 50, vy: Math.sin(a) * 25, life: 0.5, size: 2, col: '#e8eef8', type: 'smoke', drag: 3 }); } Sound.play('land', this.vol(c.x, c.y) * 0.6); if (sp > 150) this.damage(c, 5, null, 'fall'); if (c === this.focus) this.shake(0.25); if (this.blocked(c.x, c.y, c.r)) { const q = this.freeSpot(c.x, c.y); c.x = q.x; c.y = q.y; } }
};
Match.prototype.truckPushChars = function (dt) {
  const T = this.truck; if (!T.ready) { for (const c of this.chars) if (c.alive && !c.seat && !c.air && T.inside(c.x, c.y, c.r)) this.roadPushOut(c); return; }
  for (const c of this.chars) { if (!c.alive || c.seat || c.air || c.state !== 'ground' || !T.inside(c.x, c.y, c.r)) continue; const sp = Math.abs(T.vf); if (sp > 110 && !this.netClient) { const l = T.toLocal(c.x, c.y); this.roadThrow(c, T.a + (l.ly >= 0 ? 1 : -1) * Math.PI / 2, 150, 10); this.damage(c, 5, null, 'truck'); } else this.roadPushOut(c); }
};
Match.prototype.roadPushOut = function (c) { const T = this.truck, l = T.toLocal(c.x, c.y); const px = TRUCK.L / 2 + c.r + 1 - Math.abs(l.lx), py = TRUCK.Wd / 2 + c.r + 1 - Math.abs(l.ly); const q = py < px ? T.W(l.lx, Math.sign(l.ly || 1) * (TRUCK.Wd / 2 + c.r + 1)) : T.W(Math.sign(l.lx || 1) * (TRUCK.L / 2 + c.r + 1), l.ly); if (!this.blocked(q.x, q.y, c.r)) { c.x = q.x; c.y = q.y; } };
Match.prototype.roadDropCarry = function (c) { if (c.carry !== 'wheel') return; c.carry = null; const w = this.wheelsLoose.find(w => w.taken && w.by === c) || this.wheelsLoose.find(w => w.taken); if (w) { w.taken = false; w.by = null; w.x = c.x; w.y = c.y + 4; } };

/* ---------------- things to do with E ---------------- */
Match.prototype.roadInteractables = function (c, out) {
  const rs = this.rs, T = this.truck, S = this.I.spec; if (c.seat || c.air || rs.stage === 'cut') return;
  const near = (x, y, r) => d2(c.x, c.y, x, y) < r * r;
  if (!c.carry) for (const w of this.wheelsLoose) if (!w.taken && near(w.x, w.y, 20)) out.push({ type: 'wheel', road: 1, p: w, x: w.x, y: w.y, hold: 0.5, d: -60, label: 'Pick up the wheel' });
  if (c.carry === 'wheel') for (let i = 0; i < 4; i++) if (!T.wheels[i]) { const h = T.hubPos(i); if (near(h.x, h.y, 24)) out.push({ type: 'hub', road: 1, p: i, x: h.x, y: h.y, hold: 1.6, d: -80, label: 'Bolt the wheel on' }); }
  if (T.ready && Math.abs(T.vf) < 60 && !c.carry && !c.knocked) for (const k of ROAD_SEAT_ORDER) if (!T.seats[k]) { const dp = T.doorPos(k); if (near(dp.x, dp.y, 20)) out.push({ type: 'seat', road: 1, inst: 1, p: k, x: dp.x, y: dp.y, hold: 0.01, d: -30 - (k === 'drive' ? 5 : 0), label: SEAT_NAMES[k] }); }
  for (const p of this.I.propsIn(c.x - 40, c.x + 40)) {
    if (!near(p.x, p.y, p.type === 'dumpster' ? 26 : 22) || !this.noWall(c.x, c.y, p.x, p.y)) continue; const d = d2(c.x, c.y, p.x, p.y);
    if (p.type === 'crate' && !p.open) out.push({ type: 'crate', road: 1, p, x: p.x, y: p.y, hold: 0.8, d, label: 'Open the crate' });
    else if (p.salv > 0) out.push({ type: 'salv', road: 1, p, x: p.x, y: p.y, hold: 1.4, d, label: 'Salvage for parts' });
    else if (p.type === 'pump') { const ok = T.ready && d2(T.x, T.y, p.x, p.y) < 90 * 90; out.push({ type: 'pump', road: 1, cont: 1, p, x: p.x, y: p.y, hold: 99, d: d - 40, label: ok ? (T.energy >= 99.5 ? 'Truck fully charged' : `Charge the truck · ${Math.floor(T.energy)}%`) : 'Park the truck right next to the pump' }); }
  }
  if (rs.stage === 'arrive' && near(S.gdoor.x, S.gdoor.y + 6, 26)) out.push({ type: 'knock', road: 1, x: S.gdoor.x, y: S.gdoor.y, hold: 1.2, d: -200, label: "Knock on Grandma Gene's door" });
};
Match.prototype.roadHold = function (c, tgt, k, dt) {
  const T = this.truck;
  if (tgt.inst) { if (k.usePressed) this.roadComplete(c, tgt); return true; }
  if (tgt.type === 'pump') {
    const ok = T.ready && d2(T.x, T.y, tgt.p.x, tgt.p.y) < 90 * 90;
    if (!ok) { if (k.usePressed) this.tell(c, 'toast', ['Park the truck right next to the pump first', '#ffb347']); return true; }
    if (k.use && T.energy < 100) { T.energy = Math.min(100, T.energy + 12.5 * dt); c.charging = 0.2; if (Math.random() < 0.5) { const s = this.I.propsIn(tgt.p.x - 1, tgt.p.x + 1); this.spawnParticle(lerp(tgt.p.x, T.x, Math.random()), lerp(tgt.p.y - 10, T.y - 12, Math.random()), { vy: -20, life: 0.3, size: 1, col: '#4af0ff', glow: 1 }); } Sound.play('charge', this.vol(T.x, T.y) * 0.8); if (T.energy >= 100) { this.tell(c, 'toast', ['Fully charged ⚡', '#5aff8a']); Sound.play('shield', 0.7); } }
    return true;
  }
  return false;
};
Match.prototype.roadComplete = function (c, tgt) {
  const T = this.truck, rs = this.rs;
  switch (tgt.type) {
    case 'wheel': { const w = tgt.p; if (w.taken || c.carry) return; w.taken = true; w.by = c; c.carry = 'wheel'; Sound.play('pickup', 0.9); this.tell(c, 'toast', ['Carry it to the truck — the glowing spots show where it goes', '#ffd04a']); return; }
    case 'hub': { const i = tgt.p; if (c.carry !== 'wheel' || T.wheels[i]) return; T.wheels[i] = 1; c.carry = null; const w = this.wheelsLoose.find(w => w.by === c) || this.wheelsLoose.find(w => w.taken && !w.used); if (w) w.used = true; Sound.play('ratchet', 1); const h = T.hubPos(i); for (let k = 0; k < 14; k++) this.spawnParticle(h.x, h.y - 4, { vx: rand(-80, 80), vy: rand(-90, 0), life: 0.4, size: 1, col: pick(['#ffd04a', '#fff']), glow: 1, type: 'spark', drag: 3 }); const n = T.wheels.reduce((a, b) => a + b, 0); this.tellAll('toast', [`Wheel ${n}/4 bolted on`, '#5aff8a']); return; }
    case 'seat': this.roadSeat(c, tgt.p); return;
    case 'crate': { const p = tgt.p; if (p.open) return; p.open = true; this.nev({ t: 'rp', i: p.pi, o: 1 }); Sound.play('reload', this.vol(p.x, p.y)); Sound.play('pickup', this.vol(p.x, p.y) * 0.6); this.roadCrateLoot(p, c); return; }
    case 'salv': { const p = tgt.p; if (!(p.salv > 0)) return; p.salv--; this.nev({ t: 'rp', i: p.pi, s: p.salv }); Sound.play('ratchet', this.vol(p.x, p.y)); const ids = p.type === 'wreck' ? ['wire', 'scrap', 'scrap', 'wire', 'chem'] : p.type === 'dumpster' ? ['scrap', 'chem', 'scrap', 'wire'] : ['scrap', 'scrap', 'scrap', 'wire']; for (let k = 0; k < randi(1, 2); k++) this.dropItem({ kind: 'mat', id: pick(ids), n: randi(1, 2) }, p.x + rand(-6, 6), p.y + 6, true); for (let k = 0; k < 8; k++) this.spawnParticle(p.x, p.y - 8, { vx: rand(-60, 60), vy: rand(-70, 0), life: 0.3, size: 1, col: '#ffd04a', glow: 1, type: 'spark', drag: 3 }); return; }
    case 'knock': { if (rs.stage !== 'arrive') return; rs.stage = 'end'; rs.t = 0; Sound.play('thump', 0.8); setTimeout(() => Sound.play('thump', 0.8), 250); setTimeout(() => Sound.play('door', 1), 900); rs.big = null; this.tellAll('banner', ['MERRY CHRISTMAS, HONEY!', 'You made it home.', '#ff5a6a', 6]); this.nev({ t: 'rk' }); return; }
  }
};
Match.prototype.roadCrateLoot = function (p, c) {
  const rich = p.rich || 1, x = p.x, y = p.y + 6;
  for (let k = 0; k < randi(2, 3); k++) { const r = Math.random(); this.dropItem({ kind: 'mat', id: r < 0.5 ? 'scrap' : r < 0.75 ? 'wire' : 'chem', n: randi(1, 2 + (rich > 1 ? 1 : 0)) }, x, y, true); }
  const r = Math.random();
  if (r < 0.35) { const held = c && c.inv.find(s => s && s.kind === 'gun'); const a = held ? GUNS[held.id].ammo : 'light'; this.dropItem({ kind: 'ammo', id: a, n: AMMO[a].box }, x, y, true); }
  else if (r < 0.55) this.dropItem({ kind: 'item', id: 'patch', n: 2 }, x, y, true);
  else if (r < 0.7) this.dropItem({ kind: 'item', id: 'flare', n: 2 }, x, y, true);
  else if (r < 0.78) this.dropItem({ kind: 'item', id: 'cell', n: 1 }, x, y, true);
  if (Math.random() < 0.1 * rich) { const id = pick(['pistol', 'smg', 'scatter', 'rifle']); this.dropItem({ kind: 'gun', id, rar: randi(0, 2), mag: 0, att: {} }, x, y, true); this.dropItem({ kind: 'ammo', id: GUNS[id].ammo, n: AMMO[GUNS[id].ammo].box }, x, y, true); }
};
/* ---------------- the workshop in the back ---------------- */
Match.prototype.roadGive = function (c, it) {
  if (it.kind === 'ammo') { c.ammo[it.id] = Math.min(AMMO[it.id].max, c.ammo[it.id] + it.n); return true; }
  if (it.kind === 'item') { const st = c.inv.find(s => s && s.kind === 'item' && s.id === it.id && s.n < ITEMS[it.id].stack); if (st) { st.n = Math.min(ITEMS[it.id].stack, st.n + it.n); return true; } }
  if (it.kind === 'gun') { it.mag = gunStats(it).mag; it.fresh = false; }
  let i = c.inv.findIndex(s => !s); if (i < 0) { i = c.sel; const old = c.inv[i]; if (old) { old.fresh = false; this.dropItem(old, c.x, c.y + 3, false); } }
  c.inv[i] = it; if (it.kind === 'gun') c.sel = i; return true;
};
Match.prototype.roadCraft = function (c, id) {
  const R = RECIPES.find(r => r.id === id); if (!R || !c || !c.alive || c.knocked) return;
  if (c.seat !== 'b0' && c.seat !== 'b1') { this.tell(c, 'toast', ["The workshop's in the back of the truck", '#ffb347']); return; }
  for (const k in R.cost) if ((this.stash[k] || 0) < R.cost[k]) { this.tell(c, 'toast', ['Not enough ' + MAT_INFO[k].n.toLowerCase() + ' — salvage wrecks and open crates', '#ff8a7a']); return; }
  if (R.act) { const err = R.act(this); if (err) { this.tell(c, 'toast', [err, '#ffb347']); return; } }
  for (const k in R.cost) this.stash[k] -= R.cost[k];
  if (R.give) for (const it of R.give(c, this)) this.roadGive(c, it);
  Sound.play('ratchet', this.vol(c.x, c.y)); Sound.play('buy', 0.7); this.tell(c, 'toast', ['Crafted: ' + R.n, '#5aff8a']); this.feedMsg(`${this.nameTag(c)} built <b style="color:#ffd04a">${R.n}</b>`);
  for (let k = 0; k < 10; k++) this.spawnParticle(c.x + rand(-6, 6), c.y - 12, { vx: rand(-50, 50), vy: rand(-70, -10), life: 0.4, size: 1, col: pick(['#ffd04a', '#fff']), glow: 1, type: 'spark', drag: 3 });
};

/* ---------------- spawning ---------------- */
Match.prototype.roadSpawnMob = function (type, x, y) {
  if (this.mobs.length >= 48) return null; const q = this.I.nearestWalk(x, y); if (this.blocked(q.x, q.y, 4)) return null;
  const m = new Mob(this, type, q.x, q.y); this.mobs.push(m); return m;
};
Match.prototype.roadSpawner = function (dt) {
  const rs = this.rs, I = this.I, T = this.truck; rs.spawnT -= dt; if (rs.spawnT > 0 || rs.stage === 'cut' || rs.stage === 'end' || rs.stage === 'arrive') return; rs.spawnT = 0.3;
  let minX = T.x, maxX = T.x; for (const c of this.chars) if (c.alive) { minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x); }
  rs.maxX = Math.max(rs.maxX, maxX);
  if (rs.stage === 'drive' || rs.stage === 'go') for (const e of I.encounters) {
    if (e.done || e.x < minX - 250 || e.x > maxX + 600) continue; e.done = true;
    for (let k = 0; k < e.n; k++) this.roadSpawnMob(e.type, e.x + rand(-28, 28) * (e.n > 1 ? 1 : 0.2), e.y + rand(-20, 20) * (e.n > 1 ? 1 : 0.2));
  }
  // stopping at a station draws them out of the dark
  const dep = I.depots.find(d => this.chars.some(c => c.alive && !c.seat && c.x > d.lot.x0 - 40 && c.x < d.lot.x1 + 40 && Math.abs(c.y - d.y) < 300));
  if (dep && rs.stage === 'drive') { rs.depotT += 0.3; if (rs.depotT > 14 && Math.random() < 0.3 / 7 * 10 * 0.3) { const b = biomeOf(Math.floor(dep.x / TS)); const types = [['mini', 'zombie', 'runner'], ['hound', 'zombie', 'mini'], ['runner', 'mini', 'widow'], ['hound', 'wailer', 'mini'], ['runner', 'burrower', 'mini']][b]; const a = rand(TAU), r = rand(260, 340); const tp = pick(types); const n = tp === 'mini' ? 3 : tp === 'hound' ? 2 : 1; const near = this.mobs.filter(m => d2(m.x, m.y, dep.x, dep.y) < 400 * 400).length; if (near < 7) for (let k = 0; k < n; k++) { const m = this.roadSpawnMob(tp, dep.x + Math.cos(a) * r + rand(-12, 12), dep.y + Math.sin(a) * r * 0.6 + rand(-12, 12)); if (m && tp === 'widow') m.setSt('hunt'); } } }
  else rs.depotT = Math.max(0, rs.depotT - 0.6);
  // too far behind (or ahead): let them go
  this.mobs = this.mobs.filter(m => { const keep = m.x > minX - 1000 && m.x < maxX + 1500; if (!keep) m.alive = false; return keep; });
};
Match.prototype.mobSeparate = function () {
  const A = this.mobs; for (let i = 0; i < A.length; i++) { const a = A[i]; if (a.st === 'latch' || a.st === 'under') continue; for (let j = i + 1; j < A.length; j++) { const b = A[j]; if (b.st === 'latch' || b.st === 'under') continue; const dx = b.x - a.x, dy = b.y - a.y, R = (a.r + b.r) * 0.7; if (Math.abs(dx) > R || Math.abs(dy) > R) continue; const d = Math.hypot(dx, dy) || 0.01; if (d < R) { const p = (R - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; } } }
};
Match.prototype.updateRings = function (dt) {
  const T = this.truck;
  for (const r of this.rings) {
    r.r += 230 * dt; if (this.netClient) continue;
    for (const c of this.chars) { if (!c.alive || r.hit.includes(c)) continue; const d = Math.sqrt(d2(c.x, c.y - 8, r.x, r.y)); if (Math.abs(d - r.r) < 10) { r.hit.push(c); this.damage(c, 12, r.by, 'mob'); c.dizzy = 2.6; this.tell(c, 'toast', ['The scream is in your head!', '#7af4ff']); } }
    if (T.ready && !r.hit.includes(T)) { const d = Math.sqrt(d2(T.x, T.y, r.x, r.y)); if (Math.abs(d - r.r) < 22) { r.hit.push(T); T.dizzy = 2.2; } }
  }
  this.rings = this.rings.filter(r => r.r < r.max);
};
// flares keep most of them back
(function () {
  const base = Match.prototype.updateMob;
  Match.prototype.updateMob = function (m, dt) {
    if (this.flares.length && m.type !== 'zombie' && !(m.type === 'runner' && (m.st === 'charge' || m.st === 'crouch')) && m.st !== 'latch' && !(m.type === 'widow' && m.st === 'lamp') && !(m.type === 'burrower' && m.st !== 'under')) {
      const f = this.flares.find(f => f.life > 0.6 && d2(f.x, f.y, m.x, m.y) < 100 * 100);
      if (f) { const a = Math.atan2(m.y - f.y, m.x - f.x); m.t += dt; this.mobSteer(m, m.x + Math.cos(a) * 60, m.y + Math.sin(a) * 60, MOBS[m.type].spd * 0.8, dt); this.mobMove(m, dt, m.type === 'wailer'); return; }
    }
    base.call(this, m, dt);
  };
})();
Match.prototype.mobDeathFx = function (m) {
  const col = m.blood(); Sound.play(m.type === 'hound' ? 'sparkpop' : 'squelch', this.vol(m.x, m.y)); this.splatAt(m.x, m.y + 1, col, 14);
  for (let i = 0; i < 18; i++) { const a = rand(TAU); this.spawnParticle(m.x, m.y - m.h / 2, { vx: Math.cos(a) * rand(30, 130), vy: Math.sin(a) * rand(30, 110) - 30, life: rand(0.4, 0.9), size: randi(1, 2), col: pick([col, shade(col, -0.4), '#ffffff']), grav: 220, glow: m.type === 'hound' || m.type === 'wailer' ? 1 : 0 }); }
  if (m.type === 'widow') { for (let i = 0; i < 10; i++) this.spawnParticle(m.x, m.y - 30, { vx: rand(-60, 60), vy: rand(-60, 20), life: 0.6, size: 1, col: pick(['#ffd890', '#fff']), glow: 1, grav: 200 }); this.light(m.x, m.y - 30, 60, '#ffd890', 0.4); }
  if (m.type === 'hound') this.light(m.x, m.y - 6, 50, '#ffd04a', 0.25);
};
Match.prototype.splatAt = function (x, y, col, n) { this.splat(x, y, col, n); };

/* ---------------- checkpoints, wipes ---------------- */
Match.prototype.roadProgress = function (dt) {
  const rs = this.rs, T = this.truck, cps = this.I.checkpoints;
  while (rs.cp + 1 < cps.length && T.ready && T.x > cps[rs.cp + 1].x + 40) { rs.cp++; this.feedMsg(`<b style="color:#4af0ff">CHECKPOINT</b> · ${cps[rs.cp].n}`); }
  if (rs.stage === 'cut' || rs.stage === 'end') return;
  const up = this.chars.filter(c => c.alive && !c.knocked);
  if (!up.length) { rs.wipeT += dt; if (rs.wipeT > (this.chars.length > 1 ? 1.5 : 2.4)) this.roadWipe(); } else rs.wipeT = 0;
  if (rs.big) rs.big.t -= dt; if (rs.call) { rs.call.t -= dt; if (rs.call.t <= 0) rs.call = null; }
};
Match.prototype.roadWipe = function () {
  const rs = this.rs, T = this.truck, cp = this.I.checkpoints[rs.cp]; rs.wipes++; rs.wipeT = 0; rs.fade = 1.8;
  for (const k in T.seats) if (T.seats[k]) { T.seats[k].seat = null; T.seats[k] = null; }
  T.x = cp.x; T.y = cp.y; T.a = 0; T.vx = T.vy = 0; T.vf = 0; T.hp = Math.max(T.hp, 60); T.energy = Math.max(T.energy, 45); T.tireT = 0;
  const order = this.chars.filter(c => c.alive).sort((a, b) => (b.isPlayer ? 1 : 0) - (a.isPlayer ? 1 : 0));
  order.forEach((c, i) => { c.knocked = false; c.hp = 100; c.knockHp = 0; c.air = null; c.z = 0; c.latched = 0; c.grabbed = null; c.carry = null; c.dizzy = 0; c.iframe = 2; if (i < 4) { this.roadSeat(c, ROAD_SEAT_ORDER[i]); } else { const q = this.freeSpot(cp.x - 50, cp.y); c.x = q.x; c.y = q.y; } });
  for (const m of this.mobs) if (m.x > cp.x - 1300 && m.x < cp.x + 900 || m.st === 'latch') m.alive = false; this.mobs = this.mobs.filter(m => m.alive);
  for (const e of this.I.encounters) if (e.done && e.x > cp.x + 260 && e.x < rs.maxX + 700) e.done = false;
  this.boss = null; this.rings = []; rs.cdOn = false; if (rs.nextHe - rs.driveT < 60) rs.nextHe = rs.driveT + 60;
  this.roadSeatFollow(); this.tellAll('banner', ['BACK ON THE ROAD', 'Continuing from ' + cp.n, '#4af0ff', 3]); this.nev({ t: 'rw' }); Sound.play('revive', 0.8);
};

/* ================= controls in the truck ================= */
const RoadCtl = {
  read(c, M, dt) {
    const k = {}, T = M.truck; k.usePressed = Input.hit('e') || (Input.tb.use === 'press' || Input.tb.use === 'tap'); k.honk = Input.hit('h') && c.seat === 'drive';
    if (!Game.cmdOpen) for (let i = 0; i < 5; i++) if (Input.hit(String(i + 1))) { if (c.seat === 'nav') k.call = i + 1; }
    for (let i = 1; i <= 5; i++) if (Input.tb['call' + i] === 'tap' || Input.tb['call' + i] === true) { k.call = i; Input.tb['call' + i] = false; }
    if (Input.hit('r')) k.reload = true;
    if (c.seat === 'drive') {
      let t = 0, s = 0, h = 0;
      if (Input.usingTouch) {
        const mx = Input.move.x, my = Input.move.y, mag = Math.min(1, Math.hypot(mx, my));
        if (mag > 0.18) { const want = Math.atan2(my, mx), da = angDiff(T.a, want); const back = Math.abs(da) > 2.3 && Math.abs(T.vf) < 50 || T.vf < -10 && Math.abs(da) > 1.4;
          if (back) { t = -mag; s = clamp(-angDiff(T.a + Math.PI, want) * 2.2, -1, 1); } else { t = mag * (Math.abs(da) > 1.3 ? 0.35 : 1); s = clamp(da * 2.6, -1, 1); } }
        if (Input.tb.brake) { h = 1; if (t > 0) t = 0; }
      } else {
        if (Input.down('w') || Input.down('arrowup')) t += 1; if (Input.down('s') || Input.down('arrowdown')) t -= 1;
        if (Input.down('a') || Input.down('arrowleft')) s -= 1; if (Input.down('d') || Input.down('arrowright')) s += 1;
        if (Input.down(' ')) h = 1;
      }
      k.drive = { t, s, h }; k.aim = T.a;
    } else k.aim = T.a;
    return k;
  }
};
(function () {
  const base = PlayerCtl.read;
  PlayerCtl.read = function (c, M, dt) {
    if (M.road && c.seat && (c.seat === 'drive' || c.seat === 'nav')) return RoadCtl.read(c, M, dt);
    const k = base.call(this, c, M, dt);
    if (M.road && c.seat) { k.mx = 0; k.my = 0; k.sprint = false; k.use = false; if (Input.hit('c') || Input.tb.craft === 'tap') Game.roadWorkshop(); }
    return k;
  };
})();

/* ================= drawing the world ================= */
Match.prototype.renderRoad = function (g) {
  this.frame = (this.frame || 0) + 1;
  const I = this.I, t = this.t, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy, T = this.truck, rs = this.rs;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#1a1c28'; g.fillRect(0, 0, IW, IH);
  const [k0, k1] = I.prepare(cx, IW, T.vx);
  for (let k = k0; k <= k1; k++) { const ch = I.chunks.get(k); if (ch && ch.done) g.drawImage(ch.base, ch.x0 - cx, -cy); }
  const inView = (x, y, m) => x > cx - m && x < cx + IW + m && y > cy - m && y < cy + IH + m * 2;
  g.save(); g.translate(-cx, -cy);
  const props = I.propsIn(cx - 60, cx + IW + 60);
  for (const p of props) if (p.flat && inView(p.x, p.y, 40) && p.type !== 'overpass' && p.type !== 'tunnelmouth') drawRoadProp(g, p, t);
  for (const r of this.rings) { g.globalAlpha = 0.5 * (1 - r.r / r.max); g.strokeStyle = '#7af4ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(r.x, r.y + 14, r.r, r.r * 0.55, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  for (const n of this.nades) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(Math.round(n.x) - 2, Math.round(n.y) + 3, 4, 2); }
  for (const c of this.chars) if (c.alive && c.air && inView(c.x, c.y, 30)) shadowE(g, c.x, c.y + 1, 5, 2, 0.35);
  const rows = {}; const ry0 = Math.floor((cy - 20) / TS), ry1 = Math.floor((cy + IH + 60) / TS);
  const push = (y, k, o) => { let r = Math.floor(y / TS); if (r < ry0) r = ry0; if (r > ry1) r = ry1; (rows[r] || (rows[r] = [])).push({ y, k, o }); };
  for (const p of props) if (!p.flat && inView(p.x, p.y, 60)) push(p.y, 'prop', p);
  for (const it of this.loot) if (!it.taken && inView(it.x, it.y, 20)) push(it.y + 2, 'loot', it);
  for (const c of this.chars) if (c.alive && c.state === 'ground' && !c.seat && inView(c.x, c.y, 30)) push(c.y + (c.knocked ? -4 : 0), 'char', c);
  for (const m of this.mobs) if (m.alive && inView(m.x, m.y, 60)) push(m.y + (m.st === 'latch' ? 30 : 0), 'mob', m);
  for (const w of this.wheelsLoose) if (!w.taken && inView(w.x, w.y, 20)) push(w.y, 'wheel', w);
  for (const p of this.salv || []) if (!p.taken && !p.used && inView(p.x, p.y, 20)) push(p.y, 'salv', p);
  if (T && inView(T.x, T.y, 90)) push(T.y + 6, 'truck', T);
  for (const f of this.flares) if (inView(f.x, f.y, 20)) push(f.y, 'flare', f);
  for (const p of this.parts) if (p.type === 'shell' && inView(p.x, p.y, 10)) push(p.y, 'shell', p);
  for (const n of this.nades) push(n.y, 'nade', n);
  const B = this.boss; if (B && B.z < 60 && inView(B.x, B.y, 160)) push(B.y, 'boss', B);
  if (rs.stage === 'end' && rs.t > 1) push(I.spec.grandma.y + 2, 'grandma', I.spec.grandma);
  for (let r = ry0; r <= ry1; r++) {
    for (let k = k0; k <= k1; k++) { const ch = I.chunks.get(k); if (!ch || !ch.done) continue; const sy = r * TS - WALLH + TS; if (sy < 0 || sy >= ch.top.height) continue; g.drawImage(ch.top, 0, sy, ch.top.width, TS, ch.x0, r * TS - WALLH, ch.top.width, TS); }
    const list = rows[r]; if (!list) continue; list.sort((a, b) => a.y - b.y);
    for (const it of list) this.drawRoadItem(g, it.k, it.o, t);
  }
  if (B && B.z >= 60) drawPursuer(g, B, t);
  // overhead: canopies, overpasses, tunnel portals
  for (const p of props) if (p.type === 'canopy' || p.type === 'overpass' || p.type === 'tunnelmouth') { if (!inView(p.x, p.y, 140)) continue; const under = this.focus && Math.abs(this.focus.x - p.x) < (p.w || 30) / 2 + 10 && Math.abs(this.focus.y - p.y) < (p.h || 120) / 2 + 20; drawRoadOverhead(g, p, t, under ? 0.45 : 0.95); }
  for (const p of this.parts) { if (p.glow || p.type === 'shell' || p.type === 'flash' || p.type === 'ring') continue; const k = p.life / p.max; if (p.type === 'smoke') { const s = Math.round(p.size * (1 + (1 - k) * 1.5)); g.globalAlpha = k * 0.45; g.fillStyle = p.col; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); g.globalAlpha = 1; } else { g.fillStyle = p.col; g.globalAlpha = Math.min(1, k * 2); g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; } }
  g.restore();
  this.renderRoadLight(g, inView);
  // bloom: bullets, sparks, glows
  g.globalCompositeOperation = 'lighter'; g.save(); g.translate(-cx, -cy);
  for (const b of this.bullets) { const tx = b.x - b.vx * 0.022, ty = b.y - b.vy * 0.022; pxLine(g, tx, ty, b.x, b.y, b.col, b.size); drawGlow(g, b.x, b.y, 7 + b.size * 2, b.col, 0.8); g.fillStyle = '#fff'; g.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
  for (const r of this.rockets) { drawGlow(g, r.x, r.y, 12, '#ff9a3a', 1); }
  for (const bm of this.beams) { const k = bm.life / 0.12; let ex = bm.x, ey = bm.y; for (let i = 0; i < 90; i++) { ex += Math.cos(bm.a) * 5; ey += Math.sin(bm.a) * 5; if (this.shotBlocked(ex, ey)) break; } g.globalAlpha = k; pxLine(g, bm.x, bm.y - 1, ex, ey - 1, bm.col, 3); pxLine(g, bm.x, bm.y, ex, ey, '#ffffff', 1); g.globalAlpha = 1; }
  for (const p of this.parts) { if (!p.glow && p.type !== 'flash' && p.type !== 'ring') continue; const k = p.life / p.max; if (p.type === 'flash') drawGlow(g, p.x, p.y, p.size * (0.6 + k * 0.6), p.col, k); else if (p.type === 'ring') { const r = p.r0 * (1 - k * k); g.globalAlpha = k; g.strokeStyle = p.col; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5, r, r * 0.62, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } else if (p.type === 'spark') { g.globalAlpha = Math.min(1, k * 2); pxLine(g, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.x, p.y, p.col); g.globalAlpha = 1; } else { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; } }
  for (const it of this.loot) { if (it.taken || !inView(it.x, it.y, 60)) continue; const rc = it.kind === 'mat' ? MAT_INFO[it.id].c : it.rar !== undefined ? RARITY[it.rar].c : null; if (rc) drawGlow(g, it.x, it.y, 6 + (it.rar || 0) * 2, rc, 0.3 + Math.sin(t * 3 + (it.seed || 0)) * 0.1); }
  for (const m of this.mobs) { if (!inView(m.x, m.y, 40)) continue; if (m.type === 'hound') { const fl = Math.cos(m.ang) < 0 ? -1 : 1; drawGlow(g, m.x + fl * 12, m.y - 12, 8, '#fff4c8', 0.8); } if (m.type === 'wailer') drawGlow(g, m.x, m.y - (m.z || 10) - 14, 16, '#7af4ff', 0.35); if (m.type === 'zombie') drawGlow(g, m.x + (Math.cos(m.ang) < 0 ? -4 : 4), m.y - 28, 4, '#c8ff5a', 0.7); }
  if (B && B._eye) { drawGlow(g, B._eye[0], B._eye[1], 9, '#ffffff', 0.9); drawGlow(g, B._heart[0], B._heart[1], 16, '#ff5a2a', 0.5 + 0.4 * Math.abs(Math.sin(t * 7))); }
  for (const n of this.nades) if (Math.sin(n.fuse * 30) > 0) drawGlow(g, n.x, n.y - n.z, 8, '#ff3a3a', 0.9);
  for (const c of this.chars) if (c.alive && c.state === 'ground' && !c.seat && !c.knocked && inView(c.x, c.y, 10)) drawGlow(g, c.x, c.y - 14 - (c.z || 0), 5, c.look.skin.visor, 0.5);
  if (rs.stage === 'repair' || rs.stage === 'go') for (const w of this.wheelsLoose) if (!w.taken) drawGlow(g, w.x, w.y - 3, 16, '#ffd04a', 0.35 + 0.2 * Math.sin(t * 5));
  g.restore(); g.globalCompositeOperation = 'source-over';
  // snow in the air
  const wind = 18 + Math.sin(t * 0.3) * 10, dx = (this._lcx === undefined ? 0 : cx - this._lcx), dy = (this._lcy === undefined ? 0 : cy - this._lcy); this._lcx = cx; this._lcy = cy;
  const inTunnel = this.focus && this.focus.x > TUNNEL[0] * TS && this.focus.x < TUNNEL[1] * TS;
  if (!inTunnel) { g.fillStyle = '#f4f8ff'; for (const f of this.snow) { f.x = (f.x + (wind * f.s * 0.0016) - dx * f.s / IW * 0.8 + 1) % 1; f.y = (f.y + (0.0035 + f.s * 0.003) - dy * f.s / IH * 0.8 + 1) % 1; g.globalAlpha = 0.45 + f.s * 0.4; const X = f.x * IW + Math.sin(t * 2 + f.ph) * 3, Y = f.y * IH; g.fillRect(X | 0, Y | 0, f.s > 1 ? 2 : 1, f.s > 1 ? 2 : 1); } g.globalAlpha = 1; }
  // dizziness from the Wailer, HE pulse, the fade between checkpoints
  const P = this.player; if (P && P.dizzy > 0) { g.globalAlpha = Math.min(0.35, P.dizzy * 0.15); g.fillStyle = '#4af0ff'; g.fillRect(0, 0, IW, IH); g.globalAlpha = 1; }
  if (rs.cdOn || (B && B.st !== 'leave')) { const k = rs.cdOn ? 0.18 + 0.15 * Math.abs(Math.sin(t * Math.PI)) : 0.12 + 0.08 * Math.sin(t * 4); const vg = g.createRadialGradient(IW / 2, IH / 2, Math.min(IW, IH) * 0.3, IW / 2, IH / 2, Math.max(IW, IH) * 0.7); vg.addColorStop(0, 'rgba(120,0,0,0)'); vg.addColorStop(1, `rgba(160,0,10,${k * 2})`); g.fillStyle = vg; g.fillRect(0, 0, IW, IH); }
  g.drawImage(Game.vignette, 0, 0);
  if (rs.fade > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, rs.fade)})`; g.fillRect(0, 0, IW, IH); }
};
Match.prototype.drawRoadItem = function (g, k, o, t) {
  switch (k) {
    case 'prop': if (!drawRoadProp(g, o, t)) drawProp(g, o, t, null); break;
    case 'loot': if (o.kind === 'mat') drawMat(g, o, t); else drawLoot(g, o, t); break;
    case 'wheel': drawWheelItem(g, o, t, this.rs.stage === 'repair' || this.rs.stage === 'go'); break;
    case 'salv': drawSalvPart(g, o.kind, o.x, o.y, t, false); break;
    case 'mob': drawMob(g, o, t); break;
    case 'boss': drawPursuer(g, o, t); break;
    case 'grandma': { const k = clamp((this.rs.t - 1) / 0.8, 0, 1); g.fillStyle = 'rgba(255,214,140,0.5)'; g.fillRect(Math.round(o.x) - 8, Math.round(o.y) - 24, 16, 22); g.globalAlpha = k; drawGrandma(g, o.x, o.y + 4 * (1 - k), t, this.rs.t > 2); g.globalAlpha = 1; if (Math.random() < 0.3) this.spawnParticle(o.x + rand(-30, 30), o.y - rand(30, 60), { vx: rand(-10, 10), vy: rand(10, 30), life: 1.5, size: 1, col: pick(['#ffd04a', '#ff5a6a', '#5aff8a', '#4af0ff', '#fff']), glow: 1 }); break; }
    case 'truck': this.drawTruckWithRiders(g, o, t); break;
    case 'char': {
      const it = this.held(o); const gun = it && it.kind === 'gun' && !o.carry ? GUNS[it.id].look : null; const mate = this.player && o.team === this.player.team && o !== this.player; const z = o.z || 0;
      if (o.air) { g.save(); g.translate(o.x, o.y - z - 8); g.rotate(Math.sin(o.spin || 0) * 0.6); g.translate(-o.x, -o.y + 8); }
      drawAstronaut(g, o.x, o.y - z, { look: o.look, aim: o.aim, phase: o.phase, moving: o.moving, moveAng: o.moveAng, recoil: o.recoil, flash: o.flash, gun, att: it && it.kind === 'gun' ? it.att : null, ads: o.ads, t, knocked: o.knocked, blink: o.blink, teamCol: mate ? o.teamCol : null, noShadow: !!o.air });
      if (o.air) g.restore();
      if (o.carry === 'wheel') { const x = Math.round(o.x), y = Math.round(o.y - z); g.fillStyle = '#16161c'; g.beginPath(); g.ellipse(x, y - 9, 6, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#2a2a34'; g.beginPath(); g.ellipse(x, y - 9, 5, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#9aa0ae'; g.fillRect(x - 2, y - 11, 4, 4); }
      if (o.latched) { g.fillStyle = '#a8202e'; g.beginPath(); g.ellipse(o.x + 2, o.y - 14, 4, 3, 0, 0, TAU); g.fill(); }
      break;
    }
    case 'flare': { const x = Math.round(o.x), y = Math.round(o.y); g.fillStyle = OUT; g.fillRect(x - 1, y - 4, 3, 5); g.fillStyle = '#c83a2a'; g.fillRect(x, y - 3, 1, 3); g.fillStyle = '#fff'; g.fillRect(x, y - 5, 1, 1); if (Math.random() < 0.5) this.spawnParticle(x, y - 5, { vx: rand(-10, 10), vy: rand(-40, -20), life: 0.4, size: 1, col: pick(['#ffd04a', '#ff6a2a']), glow: 1 }); break; }
    case 'shell': g.fillStyle = o.col; g.fillRect(Math.round(o.x), Math.round(o.y - o.z), o.size + (o.z > 1 ? 1 : 0), o.size); break;
    case 'nade': { const x = Math.round(o.x), y = Math.round(o.y - o.z); g.fillStyle = OUT; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#4a7a3a'; g.fillRect(x - 1, y - 1, 3, 3); break; }
  }
};
Match.prototype.drawTruckWithRiders = function (g, T, t) {
  drawTruck(g, T, 'low', t);
  for (const k of ['b0', 'b1']) { const c = T.seats[k]; if (!c || !c.alive) continue; const p = T.seatPos(k); const it = this.held(c); const gun = it && it.kind === 'gun' ? GUNS[it.id].look : null; drawAstronaut(g, p.x, p.y - 11, { look: c.look, aim: c.aim, phase: 0, moving: false, moveAng: 0, recoil: c.recoil, flash: c.flash, gun, att: it && it.kind === 'gun' ? it.att : null, ads: c.ads, t, knocked: c.knocked, blink: c.blink, teamCol: this.player && c !== this.player ? c.teamCol : null, noShadow: true }); }
  drawTruck(g, T, 'high', t);
  for (const k of ['drive', 'nav']) { const c = T.seats[k]; if (!c) continue; const p = T.W(SEATS[k][0] + 3, SEATS[k][1] * 1.4); g.fillStyle = c.look.skin.visor; g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 19, 3, 2); }
};
Match.prototype.renderRoadLight = function (g, inView) {
  const L = Game.lightG, LC = Game.lightC, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy, t = this.t, I = this.I, T = this.truck;
  const fx = (this.focus || T).x, b = biomeOf(clamp(Math.floor(fx / TS), 0, I.W - 1)), p = clamp(fx / (I.spec.finish * TS), 0, 1);
  let amb = mix(BIOMES[b].amb, '#4a4a7a', clamp(p * 1.25, 0, 0.75));
  if (this.rs.stage === 'cut' || fx < 50 * TS) amb = '#7a6a8a';
  if (fx > TUNNEL[0] * TS - 60 && fx < TUNNEL[1] * TS + 60) amb = mix(amb, '#14141e', clamp(Math.min(fx - TUNNEL[0] * TS + 60, TUNNEL[1] * TS + 60 - fx) / 120, 0, 1));
  if (fx > (I.spec.finish - 200) * TS) amb = mix(amb, '#7c709c', clamp((fx - (I.spec.finish - 200) * TS) / (150 * TS), 0, 1));
  if (!Save.data.settings.lights) amb = '#c8c0e0';
  L.globalCompositeOperation = 'source-over'; L.fillStyle = amb; L.fillRect(0, 0, IW, IH);
  L.globalCompositeOperation = 'lighter'; L.save(); L.translate(-cx, -cy);
  for (const l of I.lightsIn(cx, cy, cx + IW, cy + IH)) {
    if (l.x < cx - l.r || l.x > cx + IW + l.r || l.y < cy - l.r || l.y > cy + IH + l.r) continue;
    let a = 0.8, r = l.r; if (l.flick) { const on = Math.sin(t * 9 + l.seed * 7) * Math.sin(t * 2.3 + l.seed) > -0.3; if (!on) continue; } if (l.fire) r *= 0.85 + Math.random() * 0.25; if (l.xmas) a = l.xmas === 2 ? (Math.sin(t * 3 + l.x * 0.3) > -0.4 ? 0.9 : 0.15) : 0.8 + Math.sin(t * 4) * 0.1; if (l.neon) a = 0.55 + 0.1 * Math.sin(t * 20 + l.seed);
    if (l.window) a = 0.7; drawGlow(L, l.x, l.y, r, l.col, a);
  }
  const tv = I.spec.tv; if (tv.on && inView(tv.x, tv.y, 80)) drawGlow(L, tv.x, tv.y - 10, 70 + Math.random() * 8, '#7ac8ff', 0.9);
  for (const l of this.dyn) drawGlow(L, l.x, l.y, l.r * 1.1, l.col, Math.min(1, l.life / l.max * 1.3));
  for (const f of this.flares) { const fl = 0.85 + Math.random() * 0.2; drawGlow(L, f.x, f.y - 4, 150 * fl * Math.min(1, f.life / 2 + 0.3), '#ff6a3a', 1); drawGlow(L, f.x, f.y - 4, 60 * fl, '#ffd08a', 0.9); }
  for (const c of this.chars) { if (!c.alive || c.state !== 'ground' || !inView(c.x, c.y, 60)) continue; drawGlow(L, c.x, c.y - 8, c === this.focus ? 50 : 30, '#b4bcd8', c === this.focus ? 0.55 : 0.35); if (c.knocked) drawGlow(L, c.x, c.y - 4, 30, '#ff3a3a', 0.5 + Math.sin(t * 8) * 0.3); }
  for (const b2 of this.bullets) drawGlow(L, b2.x, b2.y, 18, b2.col, 0.7);
  for (const m of this.mobs) { if (!inView(m.x, m.y, 80)) continue; if (m.type === 'widow') drawGlow(L, m.x + (m.st === 'lamp' ? 6 : 0), m.y - (m.st === 'lamp' ? 26 : 30), m.st === 'lamp' ? 56 : 40, '#ffd890', m.st === 'lamp' ? 0.8 : 0.6); if (m.type === 'hound') drawGlow(L, m.x, m.y - 10, 26, '#fff4c8', 0.4); if (m.type === 'wailer') drawGlow(L, m.x, m.y - 20, 34, '#7af4ff', 0.4); }
  const B = this.boss; if (B && B._bulbs) { const cols = ['#ff3a3a', '#5aff6a', '#ffd04a', '#4ab0ff']; B._bulbs.forEach(([x, y], i) => { if (Math.sin(t * 5 + i * 1.7) > -0.3 && (i * 7) % 5) drawGlow(L, x, y, 14, cols[i % 4], 0.6); }); drawGlow(L, B._eye[0], B._eye[1], 30, '#ffffff', 0.5); drawGlow(L, B._heart[0], B._heart[1], 46, '#ff5a2a', 0.5); }
  if (T) drawTruckLights(L, T, t);
  for (const it of this.loot) if (!it.taken && it.rar >= 2 && inView(it.x, it.y, 40)) drawGlow(L, it.x, it.y - 4, 18 + it.rar * 5, RARITY[it.rar].c, 0.5);
  for (const w of this.wheelsLoose) if (!w.taken) drawGlow(L, w.x, w.y, 30, '#ffd04a', 0.5);
  for (const p of this.salv || []) if (!p.taken && !p.used) drawGlow(L, p.x, p.y - 4, 34, '#ffd04a', 0.55 + 0.2 * Math.sin(this.t * 5));
  if (this.truck && this.truck.broken) { const e = this.engineBay(); drawGlow(L, e.x, e.y - 8, 30, '#ff6a2a', 0.3 + 0.3 * Math.random()); }
  L.restore();
  g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0); g.globalCompositeOperation = 'source-over';
};
// camera: look ahead of the truck when you're in it, frame the TV during the message
Match.prototype.roadCam = function (tx, ty) {
  const f = this.focus, T = this.truck, rs = this.rs;
  if (rs.stage === 'cut') { const tv = this.I.spec.tv; return [tv.x, tv.y + 26]; }
  if (rs.stage === 'end') { const d = this.I.spec.gdoor; return [d.x, d.y + 10]; }
  if (f && f.seat) return [T.x + T.vx * 0.55, T.y - 10 + T.vy * 0.45];
  return [tx, ty];
};

/* ================= the screen overlay ================= */
Match.prototype.renderRoadUI = function (u, sx, sy) {
  const P = this.player, T = this.truck, rs = this.rs, t = this.t, SW = innerWidth, SH = innerHeight, PS = Game.PS;
  // where did that come from?
  for (const q of this.cues) { const k = q.t / q.max, R = Math.min(SW, SH) * 0.42; u.save(); u.translate(SW / 2, SH / 2); u.globalAlpha = k * q.k * 0.8; u.strokeStyle = q.col; u.lineWidth = 6; u.shadowColor = q.col; u.shadowBlur = 14; u.beginPath(); u.arc(0, 0, R, q.a - 0.22, q.a + 0.22); u.stroke(); u.restore(); }
  u.globalAlpha = 1;
  const mark = (x, y, txt, col, bounce) => { const X = sx(x), Y = sy(y) - (bounce ? Math.abs(Math.sin(t * 4)) * 8 : 0); const on = X > 30 && X < SW - 30 && Y > 60 && Y < SH - 60; const ex = clamp(X, 40, SW - 40), ey = clamp(Y, 80, SH - 110);
    u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.textBaseline = 'middle'; const w = u.measureText(txt).width + 14; u.fillStyle = 'rgba(0,0,0,0.65)'; u.fillRect(ex - w / 2, ey - 22, w, 16); u.fillStyle = col; u.fillText(txt, ex, ey - 14);
    if (on) { u.beginPath(); u.moveTo(ex - 7, ey - 4); u.lineTo(ex + 7, ey - 4); u.lineTo(ex, ey + 5); u.fill(); } else { const a = Math.atan2(Y - SH / 2, X - SW / 2); u.save(); u.translate(ex + Math.cos(a) * 26, ey - 10 + Math.sin(a) * 16); u.rotate(a); u.beginPath(); u.moveTo(9, 0); u.lineTo(-5, -7); u.lineTo(-5, 7); u.fill(); u.restore(); } };
  const S = this.I.spec;
  if (rs.stage === 'repair' || rs.stage === 'go') {
    const carrying = this.chars.some(c => c.carry === 'wheel');
    if (P && P.carry === 'wheel') { for (let i = 0; i < 4; i++) if (!T.wheels[i]) { const h = T.hubPos(i); mark(h.x, h.y - 14, 'BOLT ON', '#5aff8a', true); } }
    else for (const w of this.wheelsLoose) if (!w.taken) mark(w.x, w.y - 16, 'WHEEL', '#ffd04a', true);
    if (rs.stage === 'go' && P && !P.seat) mark(T.x, T.y - 44, T.seats.drive ? 'GET IN' : 'DRIVE', '#4af0ff', true);
    // the glowing bolt spots on the truck while someone carries a wheel
    if (carrying) for (let i = 0; i < 4; i++) if (!T.wheels[i]) { const h = T.hubPos(i); u.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); u.strokeStyle = '#5aff8a'; u.lineWidth = 3; u.beginPath(); u.arc(sx(h.x), sy(h.y - 4), 10 * PS / 3, 0, TAU); u.stroke(); u.globalAlpha = 1; }
  }
  if (rs.stage === 'drive' && P && !P.seat && P.alive && d2(P.x, P.y, T.x, T.y) > 150 * 150) mark(T.x, T.y - 40, 'TRUCK ' + Math.round(Math.sqrt(d2(P.x, P.y, T.x, T.y)) / 16) + 'm', '#4af0ff', false);
  if (rs.stage === 'drive' && T.energy < 40) for (const d of this.I.depots) if (Math.abs(d.x - T.x) < 900) for (const pm of d.pumps) mark(pm.x, pm.y - 28, '⚡ CHARGE', '#4af0ff', true);
  if (rs.stage === 'arrive') mark(S.gdoor.x, S.gdoor.y - 24, 'KNOCK', '#ffd04a', true);
  // in the driver's seat: speed, energy, damage, your navigator's call
  if (P && P.seat) {
    const left = 18, base = SH - (Input.usingTouch ? 210 : 120); u.textAlign = 'left'; u.textBaseline = 'middle';
    if (P.seat === 'drive') { u.font = '28px Silkscreen, monospace'; u.fillStyle = '#ffffff'; u.fillText(String(Math.round(Math.abs(T.vf) * 0.62)).padStart(3, ' '), left, base - 54); u.font = '11px Silkscreen, monospace'; u.fillStyle = '#9aa4c4'; u.fillText('KM/H', left + 64, base - 50); }
    const bar = (y, k, col, lab) => { u.fillStyle = 'rgba(0,0,0,0.6)'; u.fillRect(left, y, 150, 12); u.fillStyle = col; u.fillRect(left + 2, y + 2, 146 * clamp(k, 0, 1), 8); u.font = '10px Silkscreen, monospace'; u.fillStyle = '#fff'; u.fillText(lab, left + 156, y + 6); };
    bar(base - 30, T.energy / 100, T.energy < 20 ? (Math.sin(t * 8) > 0 ? '#ff4a4a' : '#ffb347') : '#4af0ff', '⚡ ' + Math.floor(T.energy) + '%'); bar(base - 14, T.hp / 100, T.hp < 30 ? '#ff4a4a' : '#5aff8a', '🔧 ' + Math.ceil(T.hp));
    if (T.tireT > 0) { u.fillStyle = '#ffb347'; u.font = '11px Silkscreen, monospace'; u.fillText('TYRE SHREDDED · ' + Math.ceil(T.tireT) + 's', left, base - 74); }
    if (T.energy <= 0) { u.fillStyle = '#ff4a4a'; u.font = '13px Silkscreen, monospace'; u.textAlign = 'center'; u.fillText('OUT OF ENERGY — PUSHING ON FUMES · find a Volt-N-Go', SW / 2, SH * 0.25); }
  }
  const C = rs.call; if (C && P && (P.seat === 'drive' || P.seat === 'nav')) { const k = clamp(C.t / 0.3, 0, 1), cl = ROAD_CALLS[C.d]; u.save(); u.translate(SW / 2, SH * 0.2); u.globalAlpha = Math.min(1, C.t * 2); u.fillStyle = 'rgba(10,8,20,0.75)'; u.fillRect(-150, -46, 300, 92); u.strokeStyle = '#ffd04a'; u.lineWidth = 3; u.strokeRect(-150, -46, 300, 92);
    if (cl.a !== undefined) { u.save(); u.translate(-90, 0); u.rotate(T.a + cl.a - (P.seat === 'nav' ? 0 : 0)); u.fillStyle = '#ffd04a'; u.beginPath(); u.moveTo(28, 0); u.lineTo(-4, -22); u.lineTo(-4, -10); u.lineTo(-24, -10); u.lineTo(-24, 10); u.lineTo(-4, 10); u.lineTo(-4, 22); u.fill(); u.restore(); } else { u.fillStyle = '#ffd04a'; u.font = '40px Silkscreen, monospace'; u.textAlign = 'center'; u.fillText(cl.i, -90, 2); }
    u.textAlign = 'left'; u.font = '22px Silkscreen, monospace'; u.fillStyle = '#ffffff'; u.fillText(cl.n, -48, -6); u.font = '11px Silkscreen, monospace'; u.fillStyle = '#9aa4c4'; u.fillText(C.n === (P && P.name) ? 'you called it' : C.n + ' says', -48, 18); u.restore(); u.globalAlpha = 1; }
  // He's coming...
  if (rs.cdOn) { const n = Math.max(0, Math.ceil(rs.cd)), j = 3 + (10 - rs.cd) * 0.6; u.save(); u.textAlign = 'center'; u.textBaseline = 'middle'; u.font = `${Math.round(Math.min(SW / 10, 64))}px VT323, monospace`; for (let k = 0; k < 2; k++) { u.fillStyle = k ? '#ff1a1a' : 'rgba(0,0,0,0.7)'; u.fillText("He's coming...", SW / 2 + rand(-j, j) + (k ? 0 : 3), SH * 0.2 + rand(-j, j) + (k ? 0 : 3)); } u.font = `${Math.round(Math.min(SW / 12, 56))}px VT323, monospace`; u.fillStyle = '#ff3a3a'; u.globalAlpha = 0.6 + 0.4 * (rs.cd % 1); u.fillText(String(n), SW / 2 + rand(-j, j), SH * 0.2 + Math.min(SW / 10, 64) * 0.95); u.globalAlpha = 1; u.font = '12px Silkscreen, monospace'; u.fillStyle = '#ffb3b3'; u.fillText(P && P.seat ? 'FLOOR IT' : 'GET BACK TO THE TRUCK', SW / 2, SH * 0.2 + Math.min(SW / 10, 64) * 1.6); u.restore(); }
  const B = this.boss; if (B && B.st !== 'gone' && B.st !== 'fall' && P) { const d = Math.round(Math.sqrt(d2(B.x, B.y, P.x, P.y)) / 16); u.textAlign = 'center'; u.font = '13px Silkscreen, monospace'; u.fillStyle = Math.sin(t * 10) > 0 ? '#ff2a2a' : '#ffffff'; u.fillText(B.st === 'leave' ? '' : 'HE IS ' + d + 'm BEHIND YOU', SW / 2, 96); const X = sx(B.x), Y = sy(B.y - 60); if (X < 0 || X > SW || Y < 0 || Y > SH) { const ex = clamp(X, 30, SW - 30), ey = clamp(Y, 110, SH - 30), a = Math.atan2(Y - SH / 2, X - SW / 2); u.save(); u.translate(ex, ey); u.rotate(a); u.fillStyle = '#ff2a2a'; u.beginPath(); u.moveTo(16, 0); u.lineTo(-8, -12); u.lineTo(-8, 12); u.fill(); u.restore(); } }
  // the big objective card
  const bg = rs.big; if (bg && bg.t > 0) { const age = bg.max - bg.t, k = easeOut(clamp(age / 0.4, 0, 1)) * clamp(bg.t / 0.5, 0, 1); const small = SH < 520, cyy = small ? 58 : Math.max(SH * 0.31, 200); u.save(); u.translate(SW / 2, cyy - (1 - k) * 60); if (small) u.scale(0.72, 0.72); u.globalAlpha = k; const w = Math.min(SW * 0.86, 640); u.fillStyle = 'rgba(12,10,24,0.85)'; u.fillRect(-w / 2, -44, w, 88); u.strokeStyle = '#ffd04a'; u.lineWidth = 3 + Math.sin(t * 6) * 1; u.strokeRect(-w / 2, -44, w, 88); u.fillStyle = '#ffd04a'; u.fillRect(-w / 2, -44, w, 18); u.fillStyle = '#1a1208'; u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.textBaseline = 'middle'; u.fillText('NEW OBJECTIVE', 0, -35);
    u.font = `${Math.round(Math.min(26, w / 22))}px Silkscreen, monospace`; u.fillStyle = '#ffffff'; u.fillText(bg.icon + '  ' + bg.title, 0, -6); u.font = '12px Silkscreen, monospace'; u.fillStyle = '#c8d0e8'; u.fillText(bg.sub, 0, 22, w - 30); u.restore(); u.globalAlpha = 1; }
  if (rs.stage === 'repair' && P && !P.carry && bg && bg.t > 0) { const tg = this.wheelsLoose.find(w => !w.taken); if (tg) { const a = Math.atan2(sy(tg.y) - SH * 0.24, sx(tg.x) - SW / 2); u.save(); u.translate(SW / 2 + Math.cos(a) * 90, (SH < 520 ? 58 : Math.max(SH * 0.31, 200)) + 70 + Math.sin(a) * 30); u.rotate(a); u.fillStyle = '#ffd04a'; u.beginPath(); u.moveTo(22 + Math.sin(t * 8) * 4, 0); u.lineTo(-6, -14); u.lineTo(-6, 14); u.fill(); u.restore(); } }
  if (Game.mapOpen) this.drawRoadMap(u, SW, SH);
  if (rs.stage === 'end') { const k = clamp(rs.t / 1.5, 0, 1); u.fillStyle = `rgba(255,230,190,${k * 0.12})`; u.fillRect(0, 0, SW, SH); }
};
Match.prototype.roadPrompt = function () {
  const P = this.player, T = this.truck; if (!P || !P.alive || !P.seat || this.rs.stage === 'cut') return '';
  const tch = Input.usingTouch, slow = Math.abs(T.vf) < 70;
  if (P.seat === 'drive') return tch ? (slow ? 'EXIT: tap USE' : '') : (slow ? '[E] Get out · [H] Honk' : '[H] Honk') + (this.chars.length === 1 ? ' · [M] Map' : '');
  if (P.seat === 'nav') return tch ? 'Tap MAP to navigate' : '[M] Map · [1-5] Call LEFT / STRAIGHT / RIGHT / STOP / TURN' + (slow ? ' · [E] Get out' : '');
  return tch ? 'CRAFT: open the workshop' : '[C] Workshop' + (slow ? ' · [E] Get out' : '');
};
// the cutscene: the TV wakes up with a message from Grandma
Match.prototype.renderRoadCut = function (u) {
  const rs = this.rs, t = this.t, SW = innerWidth, SH = innerHeight; const k = rs.t;
  const bar = Math.min(1, k / 0.8) * SH * 0.1; u.fillStyle = '#000'; u.fillRect(0, 0, SW, bar); u.fillRect(0, SH - bar, SW, bar);
  if (k < 0.8) { u.fillStyle = `rgba(0,0,0,${1 - k / 0.8})`; u.fillRect(0, 0, SW, SH); }
  if (k > 1.6) { const pk = k < ROAD_CUT - 0.6 ? (k - 1.6) / 0.5 : (ROAD_CUT - k) / 0.6; const n = Math.max(0, Math.floor((k - 3.4) / 0.055)); const typed = ROAD_MSG.slice(0, n); if (n !== this._typed && n <= ROAD_MSG.length && n > 0) { this._typed = n; if (ROAD_MSG[n - 1] !== ' ') Sound.play('key', 0.8); } drawTVMessage(u, SW, SH, pk, t, typed, k > 2.6); }
  u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.fillStyle = 'rgba(255,255,255,0.55)'; if (k > 2.2 && !this.netClient) u.fillText(Input.usingTouch ? 'TAP TO SKIP' : 'PRESS E TO SKIP', SW / 2, SH - bar / 2);
  if (this.netClient && k > 2.2) u.fillText('WATCHING THE MESSAGE…', SW / 2, SH - bar / 2);
};
// the paper map: the navigator's (or, alone, your own) route to Grandma's
Match.prototype.drawRoadMap = function (u, SW, SH) {
  const I = this.I, T = this.truck, strip = I.buildMapStrip(), S = I.mapScale, P = this.player, big = P && P.seat === 'nav' || this.chars.length > 1;
  const pw = big ? Math.min(SW * 0.94, 980, (SH - 130) / 0.5) : Math.min(SW * 0.62, 660, (SH * 0.55) / 0.42), ph = pw * (big ? 0.5 : 0.42), X = (SW - pw) / 2, Y = big ? Math.max(12, Math.min((SH - ph) / 2 - 40, SH - ph - 118)) : Math.max(10, Math.min(64, SH * 0.08));
  u.save(); u.fillStyle = 'rgba(0,0,0,0.45)'; u.fillRect(X + 6, Y + 8, pw, ph);
  u.fillStyle = '#e9dcc0'; u.fillRect(X, Y, pw, ph); u.strokeStyle = '#8a6a4a'; u.lineWidth = 3; u.strokeRect(X, Y, pw, ph);
  u.strokeStyle = 'rgba(120,90,60,0.25)'; u.lineWidth = 1; for (const fx of [0.25, 0.5, 0.75]) { u.beginPath(); u.moveTo(X + pw * fx, Y); u.lineTo(X + pw * fx, Y + ph); u.stroke(); } u.beginPath(); u.moveTo(X, Y + ph / 2); u.lineTo(X + pw, Y + ph / 2); u.stroke();
  u.fillStyle = 'rgba(140,100,60,0.12)'; u.beginPath(); u.arc(X + pw * 0.82, Y + ph * 0.7, ph * 0.12, 0, TAU); u.fill();
  const span = big ? 1100 : 800, tx = T.x / TS, x0 = clamp(tx - span * 0.28, 0, I.W - span); const mx = X + 12, my = Y + 30, mw = pw - 24, mh = ph - 78;
  u.imageSmoothingEnabled = true; u.drawImage(strip, x0 / S, 0, span / S, strip.height, mx, my, mw, mh); u.imageSmoothingEnabled = false;
  const MX = x => mx + (x / TS - x0) / span * mw, MY = y => my + (y / TS) / I.H * mh;
  u.font = `${Math.max(12, Math.round(ph / 18))}px VT323, monospace`; u.textAlign = 'center'; u.textBaseline = 'middle';
  for (const d of I.depots) { const X2 = MX(d.x); if (X2 < mx || X2 > mx + mw) continue; u.fillStyle = '#2a6a9a'; u.fillText('⚡ Volt-N-Go', X2, MY(d.y) + (d.side > 0 ? 14 : -14)); }
  for (const b of BIOMES) { const X2 = MX(b.x0 * TS); if (X2 > mx + 20 && X2 < mx + mw - 40) { u.fillStyle = '#6a4a2a'; u.fillText(b.n.toUpperCase(), X2 + 40, my + 10); u.strokeStyle = 'rgba(106,74,42,0.4)'; u.setLineDash([4, 4]); u.beginPath(); u.moveTo(X2, my); u.lineTo(X2, my + mh); u.stroke(); u.setLineDash([]); } }
  const lab = (x, y, s, c) => { const X2 = MX(x * TS); if (X2 > mx && X2 < mx + mw) { u.fillStyle = c || '#4a3a2a'; u.fillText(s, X2, MY(y * TS)); } };
  lab((TUNNEL[0] + TUNNEL[1]) / 2, RD.MID - 9, 'TUNNEL'); lab((LAKE[0] + LAKE[1]) / 2, RD.MID + 10, 'FROZEN LAKE'); lab(I.W - 34, 12, "GRANDMA'S ♥", '#c8281e'); lab(20, 22, 'HOME');
  for (const F of I.forks) { const X2 = MX((F.x + F.D) * TS); if (X2 > mx && X2 < mx + mw) { u.fillStyle = '#8a1a12'; u.fillText('dead end', X2, MY(I.deadC[F.x + F.D] * TS) + (F.side > 0 ? -10 : 10)); } }
  const ax = MX(T.x), ay = MY(T.y); u.save(); u.translate(ax, ay); u.rotate(Math.atan2(Math.sin(T.a) * mh / I.H, Math.cos(T.a) * mw / span)); u.fillStyle = '#1a1a22'; u.beginPath(); u.moveTo(12, 0); u.lineTo(-7, -7); u.lineTo(-4, 0); u.lineTo(-7, 7); u.fill(); u.restore(); u.fillStyle = '#1a1a22'; u.fillText('YOU', ax, ay - 14);
  if (this.boss && this.boss.st !== 'gone') { u.fillStyle = '#c8101a'; u.fillText('HE', MX(this.boss.x), MY(this.boss.y) - 10); u.beginPath(); u.arc(MX(this.boss.x), MY(this.boss.y), 4, 0, TAU); u.fill(); }
  // the whole trip on one line
  const oy = Y + ph - 24, ox0 = X + 30, ox1 = X + pw - 30; u.strokeStyle = '#6a4a2a'; u.lineWidth = 2; u.beginPath(); u.moveTo(ox0, oy); u.lineTo(ox1, oy); u.stroke(); const OX = x => lerp(ox0, ox1, clamp((x / TS - RD.START) / (I.spec.finish - RD.START), 0, 1));
  for (const d of I.depots) { u.fillStyle = '#2a6a9a'; u.fillRect(OX(d.x) - 2, oy - 5, 4, 10); } u.fillStyle = '#c8281e'; u.beginPath(); u.arc(OX(T.x), oy, 5, 0, TAU); u.fill(); u.fillStyle = '#4a3a2a'; u.textAlign = 'left'; u.fillText('home', ox0 - 26, oy - 12); u.textAlign = 'right'; u.fillText("grandma's", ox1 + 26, oy - 12);
  u.textAlign = 'left'; u.font = `${Math.max(14, Math.round(ph / 14))}px VT323, monospace`; u.fillStyle = '#3a2a1a'; u.fillText("THE LONG WAY TO GRANDMA GENE'S", X + 14, Y + 16); u.textAlign = 'right'; u.fillStyle = '#8a1a12'; u.fillText(Math.round((1 - this.roadDist()) * 1180) + ' km to go', X + pw - 14, Y + 16);
  if (big && P && P.seat === 'nav') { u.textAlign = 'center'; u.font = '11px Silkscreen, monospace'; u.fillStyle = '#ffffff'; u.fillText(Input.usingTouch ? 'Tap a direction to tell your driver' : 'Call it: 1 LEFT · 2 STRAIGHT · 3 RIGHT · 4 STOP · 5 TURN AROUND', SW / 2, Y + ph + 18); }
  u.restore();
};

/* ================= HUD (DOM) ================= */
Match.prototype.roadObjHTML = function () {
  const rs = this.rs, T = this.truck; const row = (done, txt, sub) => `<div class="ob ${done ? 'done' : ''}"><i>${done ? '✔' : '◻'}</i><span>${txt}${sub ? `<em>${sub}</em>` : ''}</span></div>`;
  if (rs.stage === 'cut') return row(false, 'WATCH THE TV', '');
  if (rs.stage === 'repair' || rs.stage === 'go') { const n = T.wheels.reduce((a, b) => a + b, 0); return row(T.ready, 'PATCH UP THE CAR TO LEAVE', T.ready ? '' : `Wheels bolted on: ${n}/4`) + (T.ready ? row(false, "DRIVE TO GRANDMA GENE'S HOUSE", 'Get in the truck') : ''); }
  if (rs.stage === 'drive') { const km = Math.round((1 - this.roadDist()) * 1180); let h = row(false, "DRIVE TO GRANDMA GENE'S HOUSE", `${km} km to go${T.energy < 25 ? ' · <b style="color:#ff8a7a">energy low — stop at a Volt-N-Go</b>' : ''}`); const s = this.stash; h += `<div class="ob"><i>⚙</i><span>WORKSHOP<em>${s.scrap} scrap · ${s.wire} wire · ${s.chem} chems</em></span></div>`; return h; }
  if (rs.stage === 'arrive') return row(true, "DRIVE TO GRANDMA GENE'S HOUSE", '') + row(false, "KNOCK ON GRANDMA GENE'S DOOR", '');
  return row(true, 'HOME FOR CHRISTMAS', '');
};
Match.prototype.roadHud = function (G) {
  const rs = this.rs, T = this.truck, P = this.player;
  UI.show('#hud', rs.stage !== 'cut' && rs.stage !== 'end'); UI.show('#touch', rs.stage !== 'cut' && Input.usingTouch);
  const ob = $('#objs'); UI.show('#objs', true); const h = this.roadObjHTML(); if (h !== G._obh) { G._obh = h; ob.innerHTML = h; }
  $('#alive').textContent = this.chars.filter(c => c.alive && !c.knocked).length; $('#kills').textContent = P.kills;
  const st = $('#storm'); let s = ''; if (rs.cdOn) s = "HE'S COMING " + Math.ceil(rs.cd); else if (this.boss && this.boss.st !== 'leave') s = 'HE IS CHASING YOU'; else if (rs.stage === 'drive') { const left = rs.nextHe - rs.driveT; s = Math.round((1 - this.roadDist()) * 1180) + ' KM · ⚡' + Math.floor(T.energy) + '%' + (left < 60 ? ' · ' + Math.ceil(left) + 's…' : ''); } else s = 'HOME';
  st.textContent = s; st.classList.toggle('red', !!(rs.cdOn || this.boss));
  const ni = $('#nightinfo'); if (ni) UI.show('#nightinfo', false);
  $('#touch').classList.toggle('seat', !!P.seat); $('#touch').classList.toggle('drive', P.seat === 'drive'); $('#touch').classList.toggle('nav', P.seat === 'nav'); $('#touch').classList.toggle('back', P.seat === 'b0' || P.seat === 'b1');
  const rc = $('#roadcalls'); if (rc) UI.show('#roadcalls', !!(Game.mapOpen && P.seat === 'nav')); $('#hud-tl').style.opacity = Game.mapOpen ? 0 : 1; $('#hud-bc').style.opacity = Game.mapOpen && P.seat === 'nav' ? 0.25 : 1;
  UI.show('#cmdhint', false);
  // the minimap is a proximity scanner here (the route is the navigator's job)
  const mc = $('#minimap'), g = mc.getContext('2d'), Z = 150; if (mc.width !== Z) { mc.width = Z; mc.height = Z; }
  const f = this.focus || P, view = 640, sc = Z / view, ox = f.x - view / 2, oy = f.y - view / 2, Xf = x => (x - ox) * sc, Yf = y => (y - oy) * sc;
  g.fillStyle = '#0c1018'; g.fillRect(0, 0, Z, Z); g.strokeStyle = 'rgba(74,240,255,0.15)'; g.lineWidth = 1; for (const r of [25, 50, 72]) { g.beginPath(); g.arc(Z / 2, Z / 2, r, 0, TAU); g.stroke(); }
  const sw = (performance.now() / 1000 * 2) % TAU; g.fillStyle = 'rgba(74,240,255,0.08)'; g.beginPath(); g.moveTo(Z / 2, Z / 2); g.arc(Z / 2, Z / 2, 80, sw - 0.5, sw); g.fill();
  if (T) { g.save(); g.translate(Xf(T.x), Yf(T.y)); g.rotate(T.a); g.fillStyle = '#4af0ff'; g.fillRect(-6, -3, 12, 6); g.restore(); }
  for (const m of this.mobs) { if (!m.alive || m.st === 'lamp' || m.st === 'under') continue; const X = Xf(m.x), Y = Yf(m.y); if (X < 0 || Y < 0 || X > Z || Y > Z) continue; g.fillStyle = m.type === 'wailer' ? '#7af4ff' : m.type === 'zombie' ? '#c8ff5a' : '#ff4a4a'; g.fillRect(X - 1.5, Y - 1.5, 3, 3); }
  const B = this.boss; if (B && B.st !== 'gone') { const X = clamp(Xf(B.x), 6, Z - 6), Y = clamp(Yf(B.y), 6, Z - 6); g.fillStyle = Math.sin(performance.now() / 120) > 0 ? '#ff1a1a' : '#ffffff'; g.beginPath(); g.arc(X, Y, 6, 0, TAU); g.fill(); }
  for (const d of this.I.depots) { const X = Xf(d.x), Y = Yf(d.y); if (X > -10 && X < Z + 10) { g.fillStyle = '#ffd04a'; g.font = '12px sans-serif'; g.fillText('⚡', clamp(X, 4, Z - 12), clamp(Y, 12, Z - 2)); } }
  for (const c of this.chars) if (c.alive) { g.fillStyle = c === P ? '#fff' : c.teamCol; g.fillRect(Xf(c.x) - 2, Yf(c.y) - 2, 4, 4); }
};

/* ================= online: what the host sends, what friends apply ================= */
Match.prototype.roadSnap = function () {
  const rs = this.rs, T = this.truck, R = v => Math.round(v);
  const w = { st: rs.stage, rt: R1(rs.t), dt: R1(rs.driveT), nh: R(rs.nextHe), cd: rs.cdOn ? R1(rs.cd) : -1, cp: rs.cp, wp: rs.wipes,
    tk: [R(T.x * 10) / 10, R(T.y * 10) / 10, Math.round(T.a * 1000) / 1000, R(T.vx), R(T.vy), R1(T.hp), R1(T.energy), T.wheels.join(''), R1(T.tireT), T.armor ? 1 : 0, ROAD_SEAT_ORDER.map(k => T.seats[k] ? T.seats[k].id : 0), R1(T.bump), T.ctl ? R1(T.ctl.t) : 0, T.ctl ? R1(T.ctl.s) : 0, R1(T.dizzy || 0)],
    sh: [this.stash.scrap, this.stash.wire, this.stash.chem], wl: this.wheelsLoose.map(w => w.taken ? 1 : 0).join(''), wp2: this.wheelsLoose.map(w => [R(w.x), R(w.y)]),
    cr: this.chars.map(c => (c.carry === 'wheel' ? 1 : c.carry === 'part' ? 2 : 0)).join(''), bk: T.broken ? [T.fixed || 0] : 0, sv: (this.salv || []).map(p => [R(p.x), R(p.y), p.used ? 2 : p.taken ? 1 : 0, p.kind, p.by ? p.by.id : 0]), mb: this.mobs.map(m => [m.id, MOB_TYPES.indexOf(m.type), R(m.x), R(m.y), MOB_ST.indexOf(m.st), Math.round(clamp(m.hp / m.max, 0, 1) * 100), Math.round(m.ang * 100), R1(m.t), m.flash > 0 ? 1 : 0, m.la !== undefined ? Math.round(m.la * 100) : 0]),
    rg: this.rings.map(r => [R(r.x), R(r.y), R(r.r), r.max]), fl: this.flares.map(f => [R(f.x), R(f.y), R1(f.life)]), rk: this.roadKills,
    call: rs.call ? [rs.call.d, R1(rs.call.t), rs.call.n] : null };
  const B = this.boss; if (B) w.bs = [R(B.x), R(B.y), R(B.z), Math.round(B.ang * 100), B.st, R1(B.t), R(B.spd), B.flash > 0 ? 1 : 0];
  return w;
};
Match.prototype.applyRoad = function (w) {
  const rs = this.rs, T = this.truck, me = Net.me; const was = rs.stage;
  rs.stage = w.st; rs.t = w.rt; rs.driveT = w.dt; rs.nextHe = w.nh; rs.cdOn = w.cd >= 0; if (rs.cdOn) { if (Math.ceil(w.cd) !== Math.ceil(rs.cd)) Sound.play('heartbeat', 1); rs.cd = w.cd; } rs.cp = w.cp; rs.wipes = w.wp; this.roadKills = w.rk;
  if (was !== rs.stage && rs.stage === 'repair') this.I.spec.tv.on = 0; if (rs.stage === 'cut') this.I.spec.tv.on = rs.t > 1.2 ? 1 : 0;
  const q = w.tk; const iDrive = me && me.seat === 'drive'; const mySeat = me && me.seat;
  T.hp = q[5]; T.energy = iDrive ? Math.min(T.energy, q[6] + 0.5) : q[6]; T.wheels = q[7].split('').map(Number); T.tireT = q[8]; T.armor = q[9]; T.bump = Math.max(T.bump, q[11]); T.dizzy = q[14];
  if (!iDrive) { const now = performance.now(); if (T.tT && T.ta !== undefined && now > T.tT) T.aw = clamp(angDiff(T.ta, q[2]) / ((now - T.tT) / 1000), -6, 6); T.tT = now; T.tx = q[0]; T.ty = q[1]; T.ta = q[2]; T.vx = q[3]; T.vy = q[4]; T.ctl = { t: q[12], s: q[13], h: 0 }; if (Math.hypot(T.x - q[0], T.y - q[1]) > 200) { T.x = q[0]; T.y = q[1]; T.a = q[2]; } }
  // seats
  const ids = q[10]; ROAD_SEAT_ORDER.forEach((k, i) => { const c = ids[i] ? this._cid && this._cid.get(ids[i]) || this.chars.find(x => x.id === ids[i]) : null; const old = T.seats[k]; if (old && old !== c) { if (old.seat === k) old.seat = null; } T.seats[k] = c || null; if (c) { if (c.seat !== k && c === me && Game.mapOpen && k !== 'nav' && this.chars.length > 1) Game.toggleMap(); c.seat = k; } });
  for (const c of this.chars) if (c.seat && T.seats[c.seat] !== c) c.seat = null;
  if (me && mySeat && !me.seat && me.tx !== undefined) { me.x = me.tx; me.y = me.ty; }
  this.stash.scrap = w.sh[0]; this.stash.wire = w.sh[1]; this.stash.chem = w.sh[2];
  this.wheelsLoose.forEach((wl, i) => { wl.taken = w.wl[i] === '1'; if (w.wp2[i]) { wl.x = w.wp2[i][0]; wl.y = w.wp2[i][1]; } });
  this.chars.forEach((c, i) => { c.carry = w.cr[i] === '1' ? 'wheel' : w.cr[i] === '2' ? 'part' : null; });
  if (w.bk && !T.broken) { Sound.play('powerdown', 1); this.shake(0.5); } T.broken = !!w.bk; T.fixed = w.bk ? w.bk[0] : 0;
  this.salv = (w.sv || []).map(a => ({ x: a[0], y: a[1], used: a[2] === 2, taken: a[2] === 1, kind: a[3], by: a[4] ? this.chars.find(c => c.id === a[4]) : null }));
  // mobs
  const seen = new Set();
  for (const r of w.mb) {
    seen.add(r[0]); let m = this._mid && this._mid.get(r[0]);
    if (!m) { const u = this.uid; m = new Mob(this, MOB_TYPES[r[1]], r[2], r[3]); this.uid = u; m.id = r[0]; this.mobs.push(m); (this._mid || (this._mid = new Map())).set(m.id, m); }
    m.tx = r[2]; m.ty = r[3]; const st = MOB_ST[r[4]]; if (st !== m.st) { m.st = st; } m.t = r[7]; m.hp = r[5] / 100 * m.max; m.ang = r[6] / 100; if (r[8]) m.flash = 0.06; m.la = r[9] / 100;
  }
  for (const m of this.mobs) if (!seen.has(m.id)) { m.alive = false; if (this._mid) this._mid.delete(m.id); }
  this.mobs = this.mobs.filter(m => m.alive);
  this.rings = w.rg.map(r => ({ x: r[0], y: r[1], r: r[2], max: r[3], hit: [] }));
  this.flares = w.fl.map(f => ({ x: f[0], y: f[1], life: f[2] }));
  rs.call = w.call ? { d: w.call[0], t: w.call[1], n: w.call[2] } : null;
  if (w.bs) { let B = this.boss; if (!B) { B = this.boss = new Pursuer(this, w.bs[0], w.bs[1], w.bs[3] / 100); } B.tx = w.bs[0]; B.ty = w.bs[1]; B.z = w.bs[2]; B.ang = w.bs[3] / 100; if (B.st !== w.bs[4] && w.bs[4] === 'roar') { this.shake(1); Sound.play('impact', 1); } B.st = w.bs[4]; B.t = w.bs[5]; B.spd = w.bs[6]; if (w.bs[7]) B.flash = 0.06; } else this.boss = null;
};
// the client's side: ride along, or drive the truck yourself
Match.prototype.roadClient = function (dt, k) {
  const T = this.truck, me = Net.me, rs = this.rs; rs.fade = Math.max(0, rs.fade - dt * 0.8); if (rs.big) rs.big.t -= dt; if (rs.call) rs.call.t -= dt;
  if (rs.stage !== 'cut') for (const d of this.I.spec.door) if (rs.stage !== 'repair') { d.k = Math.min(1, (d.k || 0) + dt / 1.4); if (d.k > 0.5) d.solid = 0; }
  if (me && me.seat === 'drive' && !me.knocked) T.drive(dt, this.roadSteer(k.drive)); else if (T.tx !== undefined) { // dead-reckon from the last snapshot, then ease toward it — no stop-and-jump between packets
    const age = clamp((performance.now() - (T.tT || 0)) / 1000, 0, 0.3), w = T.aw || 0, px = T.tx + T.vx * age, py = T.ty + T.vy * age, pa = T.ta + w * age; T.x += T.vx * dt; T.y += T.vy * dt; T.a += w * dt; const kk = 1 - Math.exp(-dt * 9); T.x += (px - T.x) * kk; T.y += (py - T.y) * kk; T.a = lerpAng(T.a, pa, kk); T.vf = T.vx * Math.cos(T.a) + T.vy * Math.sin(T.a); T.steerVis = lerp(T.steerVis, T.ctl.s, kk); }
  T.tick(dt);
  for (const kk2 in T.seats) { const c = T.seats[kk2]; if (c) { const p = T.seatPos(kk2); c.x = p.x; c.y = p.y; if (c !== me) { c.tx = p.x; c.ty = p.y; } } }
  if (me && me.air) { me.z = Math.max(0, me.z); }
  if (me && me.alive && !me.seat && !me.air && T.ready && T.inside(me.x, me.y, me.r)) this.roadPushOut(me);
  rs.t += dt;
  const kk = 1 - Math.exp(-dt * 12);
  for (const m of this.mobs) { if (m.tx !== undefined) { const ox = m.x, oy = m.y; m.x += (m.tx - m.x) * kk; m.y += (m.ty - m.y) * kk; m.ph += dt * (2 + Math.hypot(m.x - ox, m.y - oy) / Math.max(dt, 1e-3) * 0.08); } m.t += dt; m.flash -= dt; if (m.type === 'wailer') m.z = 10 + Math.sin(m.ph * 1.3) * 3; if (m.type === 'burrower') m.z = m.st === 'erupt' ? Math.min(1, m.t / 0.25) : m.st === 'above' ? 1 : m.st === 'dive' ? Math.max(0, 1 - m.t / 0.5) : 0; if (m.type === 'mini') m.z = m.st === 'lunge' ? Math.sin(clamp(m.t / 0.35, 0, 1) * Math.PI) * 8 : 0; }
  const B = this.boss; if (B) { if (B.tx !== undefined) { B.x += (B.tx - B.x) * kk; B.y += (B.ty - B.y) * kk; } B.ph += dt; B.flash -= dt; }
  for (const r of this.rings) r.r += 230 * dt; for (const f of this.flares) f.life -= dt; for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
  this.roadAudio(dt);
};

/* ================= hooks into the game shell ================= */
Game.roadWorkshop = function () {
  const m = this.match; if (!m || !m.road) return; const P = m.player; if (!P || (P.seat !== 'b0' && P.seat !== 'b1')) { UI.toast("Climb in the back of the truck to use the workshop", '#ffb347'); return; }
  this.wsOpen = true; this.renderWorkshop();
};
Game.renderWorkshop = function () {
  const m = this.match; if (!m || !this.wsOpen) return; const s = m.stash, P = m.player;
  const can = R => Object.keys(R.cost).every(k => (s[k] || 0) >= R.cost[k]);
  const cost = R => Object.keys(R.cost).map(k => `<span style="color:${(s[k] || 0) >= R.cost[k] ? MAT_INFO[k].c : '#ff6a6a'}">${R.cost[k]} ${MAT_INFO[k].icon}</span>`).join(' ');
  this.openModal(`<div class="mt">WORKSHOP <span class="reset">in the back of the truck</span></div>
    <div class="wsmats">${Object.keys(MAT_INFO).map(k => `<span style="color:${MAT_INFO[k].c}">${MAT_INFO[k].icon} <b>${s[k]}</b> ${MAT_INFO[k].n}</span>`).join('')}</div>
    <div class="wsgrid">${RECIPES.map(R => `<button class="wsr ${can(R) ? '' : 'no'}" data-act="craft" data-r="${R.id}"><span class="wi">${R.icon}</span><b>${R.n}</b><i>${R.d}</i><em>${cost(R)}</em></button>`).join('')}</div>
    <div class="note sm">Salvage wrecks, scrap heaps and dumpsters, open crates, and pick up what the things on the road drop. Parts go into the crew's shared stash.</div>
    <button class="btn ghost" data-act="close">CLOSE</button>`, 'wsm');
  this._wsStash = s.scrap + ',' + s.wire + ',' + s.chem;
};
(function () {
  const G = Game;
  const baseToggle = G.toggleMap;
  G.toggleMap = function () {
    const m = this.match; if (!m || !m.road) return baseToggle.call(this);
    const P = m.player; if (!this.mapOpen && m.chars.length > 1 && P.seat !== 'nav') { UI.toast(P.seat === 'drive' ? "Eyes on the road! Your navigator has the map — ask them" : 'The map is in the shotgun seat — get in front to navigate', '#ffd04a'); return; }
    this.mapOpen = !this.mapOpen; Sound.play('ui'); UI.show('#bigmap', false);
  };
  const baseBig = G.drawBigMap; G.drawBigMap = function () { if (this.match && this.match.road) return; return baseBig.call(this); };
  const baseClose = G.closeModal; G.closeModal = function () { this.wsOpen = false; return baseClose.call(this); };
  const baseMenu = G.toMenu; G.toMenu = function (first) { RoadAudio.stop(); this.wsOpen = false; if (this.dz) { this.dz = 0; this.resize(); } UI.show('#roadcalls', false); return baseMenu.call(this, first); };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return; const m = Game.match; if (!m || !m.road) return;
    if (el.dataset.act === 'craft') { const id = el.dataset.r; if (m.netClient) { if (Net.hostConn) Net.hostConn.send({ t: 'cr', r: id }); UI.toast('Building…', '#ffd04a'); setTimeout(() => Game.renderWorkshop(), 300); } else { m.roadCraft(m.player, id); Game.renderWorkshop(); } }
    if (el.dataset.act === 'rcall') { const P = m.player; if (P.seat !== 'nav') return; if (m.netClient) Net.edges.call = +el.dataset.v; else m.roadCall(P, +el.dataset.v); }
  });
})();

/* ---------------- shots and blasts hitting things on the road ---------------- */
Match.prototype.roadBulletHit = function (b) {
  if (!b.owner || b.owner.isMonster) return false;
  for (const m of this.mobs) {
    if (!m.alive || !m.vulnerable || (b.hit && b.hit.includes(m))) continue; const z = m.type === 'wailer' ? (m.z || 10) : 0; const top = m.y - m.h - z - 3, bot = m.y + 3 - z;
    if (Math.abs(b.x - m.x) < m.r + 1 + (b.size || 1) && b.y > top && b.y < bot) { m.hurt(b.dmg, b.owner, 'gun'); if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || []).push(m); return false; } b.life = 0; return true; }
  }
  const B = this.boss; if (B && (B.st === 'chase' || B.st === 'roar' || B.st === 'swipe') && Math.abs(b.x - B.x) < 42 && b.y > B.y - 105 && b.y < B.y + 4) { B.hurt(b.dmg, b.owner); b.life = 0; return true; }
  return false;
};
Match.prototype.roadExplode = function (x, y, r, dmg, owner) {
  for (const m of this.mobs) { if (!m.alive || !m.vulnerable) continue; const d = Math.sqrt(d2(m.x, m.y, x, y)); if (d < r + m.r) { m.hurt(dmg * clamp(1 - d / (r + m.r), 0.35, 1), owner, 'explosion'); if (m.alive && MOBS[m.type].mass < 2) { const a = Math.atan2(m.y - y, m.x - x); m.vx += Math.cos(a) * 160; m.vy += Math.sin(a) * 160; m.stunT = 0.6; } } }
  const B = this.boss; if (B && d2(B.x, B.y, x, y) < (r + 40) ** 2) B.hurt(dmg * 2, owner);
};
