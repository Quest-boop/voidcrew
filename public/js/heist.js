'use strict';
/* ===================== VOIDCREW — DROPSHIP HEIST =====================
   "This is the dropship." Vote to go on, see the prize, fly your shuttle to an empty airlock,
   fight down four decks of halls and little rooms, open the vault — and something comes out of
   the vent. KILL IT. Then carry the vaultcore all the way back to your shuttle.                  */
const HEIST_MSG = 'This is the dropship.';
Object.assign(ROAD_SFX, {
  clink: (T, N, v) => { T(2400, 0.05, 'square', 0.03 * v); T(3200, 0.04, 'square', 0.02 * v, 1, 0.02); },
  crack: (T, N, v) => { N(0.25, 0.3 * v, 900, 'lowpass'); T(90, 0.2, 'sawtooth', 0.1 * v, 0.6); },
  lock: (T, N, v) => { T(1600, 0.05, 'square', 0.03 * v); T(2000, 0.05, 'square', 0.03 * v, 1, 0.07); },
  tick: (T, N, v) => { T(rand(2600, 3400), 0.02, 'square', 0.015 * v); },
  vent: (T, N, v) => { for (let i = 0; i < 8; i++) N(0.04, 0.2 * v, 1200, 'bandpass', 3, i * 0.11); T(60, 1, 'sawtooth', 0.08 * v, 0.8); },
  type2: (T, N, v) => { T(rand(800, 1000), 0.025, 'square', 0.02 * v); },
  fw_hiss: (T, N, v) => { N(0.6, 0.25 * v, 3000, 'highpass'); },
  fw_burst: (T, N, v) => { N(0.5, 0.6 * v, 500, 'lowpass'); T(70, 0.6, 'sawtooth', 0.2 * v, 0.5); },
  fw_scream: (T, N, v) => { T(180, 1.4, 'sawtooth', 0.15 * v, 0.4); T(420, 1.2, 'square', 0.06 * v, 0.5); N(1.2, 0.35 * v, 1600, 'bandpass', 1.5, 0, 400); },
  killit: (T, N, v) => { T(55, 1.2, 'sawtooth', 0.25 * v, 0.7); T(82, 1.2, 'square', 0.12 * v, 0.7); N(0.8, 0.5 * v, 400, 'lowpass'); },
  lift: (T, N, v) => { T(80, 1.6, 'sawtooth', 0.06 * v, 1.5); N(1.6, 0.08 * v, 300, 'lowpass'); },
  hatch: (T, N, v) => { N(0.5, 0.3 * v, 800, 'lowpass'); T(120, 0.4, 'square', 0.05 * v, 0.4); }
});

/* ================= setup ================= */
Match.prototype.initHeist = function () {
  const I = this.I, S = I.spec; this.phase = 'play'; this.ship.k = 1; this.supplyAt = []; this.storm.state = 'idle';
  I.props.forEach((p, i) => p.pi = i);
  this.mobs = []; this.rings = []; this.flares = []; this.decoys = []; this.cues = []; this.monster = null; this.spits = []; this.acid = []; this.wyrm = null; this.truck = null;
  this.hs = { stage: 'intro1', t: 0, st: 0, votes: [], pilot: 0, deck: 0, port: -1, wipes: 0, fade: 1, big: null, core: 'pedestal', coreBy: 0, coreX: S.pedestal.x, coreY: S.pedestal.y, vault: false, spawned: new Set(), wipeT: 0, cp: null, waveT: 0, typed: 0, kills: 0 };
  this.initSpace();
  this.chars.forEach((c, i) => { c.state = 'ground'; c.hidden = false; c.z = 0; c.landT = -99; c.carry = null; c.air = null; c.x = SP.start.x; c.y = SP.start.y; c.lightOn = false;
    c.inv = [{ kind: 'gun', id: 'rifle', rar: 2, mag: 30, att: {} }, { kind: 'gun', id: 'smg', rar: 1, mag: 30, att: {} }, { kind: 'item', id: 'patch', n: 3 }, { kind: 'item', id: 'nade', n: 2 }, null]; c.sel = 0; c.ammo.med = 240; c.ammo.light = 240; });
  this.cam.x = 0; this.cam.y = 0;
};
Match.prototype.heistDeckX = function (d) { return [(2 + d * HS.DW) * TS, (2 + d * HS.DW + HS.DW - 4) * TS]; };
Match.prototype.heistBig = function (title, sub, icon, dur) { this.hs.big = { title, sub, icon, t: dur, max: dur }; this.nev({ t: 'hbg', a: [title, sub, icon, dur] }); };

/* ================= the frame (offline + host) ================= */
Match.prototype.updateHeist = function (dt) {
  this.t += dt; const hs = this.hs; hs.t += dt; hs.fade = Math.max(0, hs.fade - dt * 0.9); if (hs.big) hs.big.t -= dt;
  for (const f of this.feed) f.t -= dt;
  const space = ['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(hs.stage);
  if (space) { for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-(p.drag || 0) * dt); p.vy *= Math.exp(-(p.drag || 0) * dt); p.life -= dt; } this.parts = this.parts.filter(p => p.life > 0); this.heistStory(dt); this.updateSpace(dt); this.spaceCam(dt); if (Net.role === 'host' && Net.m === this) Net.hostTick(dt); return; }
  this.updateFx(dt);
  if (this.hitstop > 0) { this.hitstop -= dt; this.updateCamera(dt); return; }
  this.heistStory(dt);
  const frozen = hs.stage === 'bossintro' || hs.stage === 'lift';
  for (const c of this.chars) {
    if (!c.alive) continue; let k = c.isPlayer ? HeistCtl.read(c, this, dt) : c.remote ? Net.inputFor(c, this) : {};
    if (frozen) k = { aim: c.aim };
    c.dizzy = Math.max(0, (c.dizzy || 0) - dt);
    if (c.air) { this.updateAir(c, dt); continue; }
    if (c.carry === 'core') { k.fire = false; k.firePressed = false; k.sprint = false; k.quickNade = false; }
    this.updateChar(c, k, dt);
    if (c.remote) Net.follow(c, this);
    if (c.carry === 'core' && c.knocked) this.heistDropCore(c);
  }
  this.separate(); this.wyrmPush();
  this.updateBullets(dt); this.updateNades(dt); this.updateRockets(dt); this.updateLoot(dt);
  for (const f of this.flares) f.life -= dt; this.flares = this.flares.filter(f => f.life > 0);
  this.heistSpawner(dt);
  for (const m of this.mobs) if (m.alive) this.updateMob(m, dt);
  this.mobs = this.mobs.filter(m => m.alive); this.mobSeparate();
  if (this.wyrm && hs.stage !== 'bossintro') this.wyrm.update(dt); else if (this.wyrm && hs.stage === 'bossintro') this.wyrm.update(dt);
  this.updateSpits(dt); this.heistDoors(dt);
  for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
  this.heistWipeCheck(dt);
  if (hs.lock && (hs.stage === 'bossintro' || hs.stage === 'boss')) { hs.gT = (hs.gT || 0) - dt; if (hs.gT <= 0) { hs.gT = 0.5; this.heistGather(); } }
  this.sounds = this.sounds.filter(s => this.t - s.t < 2.5);
  this.updateCamera(dt);
  if (Net.role === 'host' && Net.m === this) Net.hostTick(dt);
  let n = 0; const f = this.focus; if (f) for (const m of this.mobs) if (d2(m.x, m.y, f.x, f.y) < 260 * 260) n++; Music.intensity = lerp(Music.intensity, clamp(n / 4 + (this.wyrm && this.wyrm.st !== 'dead' ? 1 : 0) + (hs.stage === 'escape' ? 0.6 : 0), 0, 1), dt);
};
/* ---------------- story beats ---------------- */
Match.prototype.heistStory = function (dt) {
  const hs = this.hs, S = this.I.spec, humans = this.chars.filter(c => c.alive);
  switch (hs.stage) {
    case 'intro1': { const n = Math.floor(clamp((hs.t - 0.3) / 0.07, 0, HEIST_MSG.length)); if (n !== hs.typed) { hs.typed = n; if (HEIST_MSG[n - 1] !== ' ') Sound.play('type2', 0.9); } if (Math.floor(hs.t / 1.25) !== hs.shot) { hs.shot = Math.floor(hs.t / 1.25); if (hs.shot > 0 && hs.shot < 4) Sound.play('whoosh', 0.8); } if (hs.t > 5.2) { hs.stage = 'vote'; hs.t = 0; Sound.play('ui'); } break; }
    case 'vote': { if (!this.netClient && (Input.hit(' ') || Input.tb.vote === 'tap' || Input.tb.jump === 'tap')) this.heistVote(this.player); if (humans.length && humans.every(c => hs.votes.includes(c.id))) { hs.stage = 'intro2'; hs.t = 0; Sound.play('whoosh', 1); } break; }
    case 'intro2': { if (hs.t > 0.5 && !hs.slam) { hs.slam = 1; Sound.play('impact', 0.8); this.shake(0.4); } if (hs.t > 2.6 && !hs.core) { hs.core = 1; Sound.play('artifact', 1); } if (hs.t > 6.2) { hs.stage = 'flight'; hs.t = 0; hs.fade = 1; this.heistBig('FLY TO THE DROPSHIP', this.chars.length > 1 ? 'Someone take the controls (E / PILOT) — everyone else shoots the debris' : 'Take the controls (E / PILOT) and dock at an EMPTY airlock', '🚀', 5); } break; }
    case 'flight': break;
    case 'bossintro': { if (hs.t > 3.8) { hs.stage = 'boss'; hs.t = 0; this.heistBig('KILL IT', 'Bait its charge into a pillar to crack its armor', '☠', 2.6); } break; }
    case 'outro': { const sh = this.sp.ship; sh.dock = null; sh.a = lerpAng(sh.a, Math.atan2(-1, -0.2), 0.03); sh.vx += Math.cos(sh.a) * 120 * dt; sh.vy += Math.sin(sh.a) * 120 * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.thr = 1; if (hs.t > 5 && !this.over) this.heistWin(); break; }
  }
};
Match.prototype.heistVote = function (c) { const hs = this.hs; if (!c || hs.stage !== 'vote' || hs.votes.includes(c.id)) return; hs.votes.push(c.id); Sound.play('ui'); };
Match.prototype.spaceCam = function (dt) {
  const hs = this.hs, cam = this.sp.cam, t = hs.t, IW = Game.IW;
  if (hs.stage === 'intro1') { const shots = [{ x: -1150, y: -170, z: 0.78, dx: 240 }, { x: -420, y: 190, z: 0.62, dx: 280 }, { x: 380, y: 110, z: 0.72, dx: -220 }, { x: 960, y: -10, z: 0.58, dx: 160 }]; const k = Math.min(3, Math.floor(t / 1.25)), u = (t - k * 1.25) / 1.25, s = shots[k]; cam.x = s.x + s.dx * u; cam.y = s.y; cam.z = s.z + u * 0.08; }
  else if (hs.stage === 'vote') { cam.x = Math.sin(this.t * 0.1) * 500; cam.y = Math.cos(this.t * 0.13) * 80; cam.z = lerp(cam.z, 0.42, 0.03); }
  else if (hs.stage === 'intro2') { const fit = IW / 2900, k = easeInOut(clamp(t / 1.5, 0, 1)); cam.x = lerp(cam.x, 0, 0.1); cam.y = lerp(cam.y, 0, 0.1); cam.z = lerp(1.1, fit, k); }
  else if (hs.stage === 'outro') { const sh = this.sp.ship; cam.z = lerp(cam.z, Math.max(0.3, IW / 2400), 1 - Math.exp(-1.5 * dt)); cam.x = lerp(cam.x, sh.x * 0.45, 1 - Math.exp(-2 * dt)); cam.y = lerp(cam.y, sh.y * 0.45, 1 - Math.exp(-2 * dt)); }
  else { const sh = this.sp.ship; const want = Math.max(0.55, Math.min(0.85, IW / 620)); cam.z = lerp(cam.z, hs.stage === 'outro' ? 0.4 : want, 1 - Math.exp(-2 * dt)); cam.x = lerp(cam.x, sh.x + sh.vx * 0.8, 1 - Math.exp(-4 * dt)); cam.y = lerp(cam.y, sh.y + sh.vy * 0.8, 1 - Math.exp(-4 * dt)); }
};
// you're through the hatch
Match.prototype.heistBoard = function (p) {
  const hs = this.hs; hs.stage = 'deck'; hs.t = 0; hs.deck = 0; hs.port = p.k; hs.fade = 1.4; Sound.play('hatch', 1);
  this.chars.forEach((c, i) => { const q = this.freeSpot(p.x + (i - 1.5) * 10, p.y + (i % 2) * 8); c.x = q.x; c.y = q.y; c.vx = c.vy = 0; });
  hs.cp = { deck: 0, x: p.x, y: p.y };
  for (const h of this.I.props) if (h.type === 'hatch' && Math.abs(h.x - p.x) < 30 && Math.abs(h.y - p.y) < 80) h.open = 1;
  if (this.sp.alarm > 0) for (let k = 0; k < this.sp.alarm * 2; k++) this.heistSpawn('sentry', p.x + rand(-60, 60), p.y + p.side * -rand(120, 200));
  this.heistDeckBanner(0); Music.setMood('orbit');
};
Match.prototype.heistDeckBanner = function (d) { const D = DECKS[d]; this.heistBig(D.n, d < 3 ? `Deck ${d + 1} of 4 · ${D.sub} · find the lift down` : 'Get into the vault', ['⛭', '☰', '⚙', '◈'][d], 4); };
/* ---------------- guards ---------------- */
Match.prototype.heistSpawn = function (type, x, y) { if (this.mobs.length >= 40) return null; const q = this.I.nearestWalk(x, y); const m = new Mob(this, type, q.x, q.y); m.st = MOBS[type].heist ? 'patrol' : m.st; if (type === 'turret') { m.x = q.x; m.y = q.y; } this.mobs.push(m); return m; };
Match.prototype.heistSpawner = function (dt) {
  const hs = this.hs, S = this.I.spec; hs.spawnT = (hs.spawnT || 0) - dt; if (hs.spawnT > 0) return; hs.spawnT = 0.3;
  if (hs.stage === 'deck') S.groups.forEach((G, i) => { if (G.deck !== hs.deck || hs.spawned.has(i)) return; if (this.chars.some(c => c.alive && d2(c.x, c.y, G.x, G.y) < 340 * 340)) { hs.spawned.add(i); for (let k = 0; k < G.n; k++) this.heistSpawn(G.type, G.x + rand(-20, 20), G.y + rand(-16, 16)); } });
  if (hs.stage === 'escape' && hs.deck === 0) {
    hs.waveT -= 0.3; const alive = this.mobs.filter(m => MOBS[m.type].heist).length;
    if (hs.waveT <= 0 && alive < 9) { hs.waveT = 6.5; const lead = this.chars.filter(c => c.alive).reduce((a, b) => a.x > b.x ? a : b, this.chars[0]); const D = this.I.spec.decks[0]; const spots = D.cells.filter(c => c.kind !== 'big' && d2(this.I.tx(c.cx), this.I.tx(c.cy), lead.x, lead.y) > 200 * 200 && d2(this.I.tx(c.cx), this.I.tx(c.cy), lead.x, lead.y) < 420 * 420); for (let k = 0; k < 3 && spots.length; k++) { const c = pick(spots); this.heistSpawn(pick(['sentry', 'sentry', 'drone', 'enforcer']), this.I.tx(c.cx), this.I.tx(c.cy)); } this.hearAt('alarm', lead.x, lead.y, 50, 0.25); }
  }
};
// sliding doors open for anyone near (visual)
Match.prototype.heistDoors = function (dt) { const live = this.chars.filter(c => c.alive); for (const d of this.I.doors) { if (!live.some(c => Math.abs(d.x - c.x) < 420 && Math.abs(d.y - c.y) < 320) && d.k === 0) continue; let near = false; for (const c of live) if (d2(c.x, c.y, d.x, d.y) < 42 * 42) { near = true; break; } if (!near) for (const m of this.mobs) if (d2(m.x, m.y, d.x, d.y) < 34 * 34) { near = true; break; } const was = d.k; d.k = clamp(d.k + (near ? dt * 6 : -dt * 3), 0, 1); for (const b of d.blk || []) b.solid = d.k > 0.55 ? 0 : 8; if (was === 0 && d.k > 0 && this.focus && d2(d.x, d.y, this.focus.x, this.focus.y) < 200 * 200) Sound.play('hiss', 0.25); } this.heistVaultDoor(dt); for (const p of this.I.spec.ammo) if (p.cd > 0) p.cd -= dt; };
// the vault door: opens once overridden, slams shut while the wyrm is loose
Match.prototype.heistVaultDoor = function (dt) { const hs = this.hs, open = hs.vault && !hs.lock; for (const v of this.I.spec.vdoor) { const was = v.k || 0; v.k = open ? Math.min(1, was + dt / 1.8) : Math.max(0, was - dt / 0.45); v.solid = v.k > 0.6 ? 0 : 9; if (was > 0 && v.k === 0 && v.top) { Sound.play('gate', 1); Sound.play('thump', 1); this.shake(0.5, v.x, v.y); } } };
Match.prototype.inVault = function (c) { const V = this.I.spec.vault; return c.x > V.x0 + 4 && c.x < V.x1 + 8 && c.y > V.y0 && c.y < V.y1 + 12; };
Match.prototype.heistGather = function () { if (this.netClient) return; const inside = this.chars.filter(c => c.alive && this.inVault(c)); const S = this.I.spec; for (const c of this.chars) { if (!c.alive || this.inVault(c)) continue; const mate = inside.find(x => !x.knocked) || inside[0]; const base = mate || { x: S.pedestal.x, y: S.pedestal.y + 50 }; const q = this.freeSpot(base.x + rand(-14, 14), base.y + rand(6, 14)); if (!this.inVault(q)) continue; c.x = q.x; c.y = q.y; c.vx = c.vy = 0; c.air = null; c.iframe = 1; this.tell(c, 'toast', ['The vault sealed — you were pulled in with your crew', '#ff8a7a']); for (let k = 0; k < 16; k++) this.spawnParticle(c.x + rand(-6, 6), c.y - rand(0, 20), { vy: -40, life: 0.6, size: 1, col: '#4af0ff', glow: 1 }); Sound.play('scan', 0.8); } };
Match.prototype.wyrmPush = function () { const B = this.wyrm; if (!B || B.hidden || B.st === 'dead') return; for (const c of this.chars) { if (!c.alive || c.air) continue; for (const s of B.segs) { const dx = c.x - s.x, dy = c.y - s.y, R = s.r * 0.9 + c.r, d = Math.hypot(dx, dy); if (d < R && d > 0.01) { const q = { x: s.x + dx / d * R, y: s.y + dy / d * R }; if (!this.blocked(q.x, q.y, c.r)) { c.x = q.x; c.y = q.y; } } } } };
Match.prototype.updateSpits = function (dt) {
  for (const s of this.spits) { s.t += dt; const k = s.t / s.T; s.x = lerp(s.sx, s.tx, k); s.y = lerp(s.sy, s.ty, k) - Math.sin(k * Math.PI) * 40; if (k >= 1) { s.done = 1; this.acid.push({ x: s.tx, y: s.ty, life: 3.6, r: 20, tick: 0 }); Sound.play('splat', this.vol(s.tx, s.ty)); this.splat(s.tx, s.ty, '#5aff8a', 8); } }
  this.spits = this.spits.filter(s => !s.done);
  for (const a of this.acid) { a.life -= dt; a.tick -= dt; if (a.tick <= 0 && !this.netClient) { a.tick = 0.5; for (const c of this.chars) if (c.alive && c.state === 'ground' && !c.air && d2(c.x, c.y, a.x, a.y) < a.r * a.r) this.damage(c, 5, this.wyrm, 'mob'); } if (Math.random() < 0.2) this.spawnParticle(a.x + rand(-a.r, a.r) * 0.7, a.y + rand(-6, 6), { vy: -15, life: 0.6, size: 1, col: '#8aff6a', glow: 1 }); }
  this.acid = this.acid.filter(a => a.life > 0);
};
/* ---------------- interactions ---------------- */
Match.prototype.heistInteractables = function (c, out) {
  const hs = this.hs, S = this.I.spec; if (c.air || hs.stage === 'bossintro' || hs.stage === 'lift') return; const near = (x, y, r) => d2(c.x, c.y, x, y) < r * r;
  for (const p of this.I.propsIn(c.x - 40, c.x + 40)) {
    if (!near(p.x, p.y, 22)) continue;
    if ((p.type === 'hcrate' || p.type === 'gunrack' || p.type === 'medcrate') && !p.open && this.noWall(c.x, c.y, p.x, p.y)) out.push({ type: 'hcrate', heist: 1, p, x: p.x, y: p.y, hold: 0.7, d: d2(c.x, c.y, p.x, p.y), label: p.type === 'gunrack' ? 'Open the weapon rack' : p.type === 'medcrate' ? 'Open the med cabinet' : 'Open the crate' });
    if (p.type === 'ammobox' && this.noWall(c.x, c.y, p.x, p.y)) out.push({ type: 'ammo', heist: 1, p, x: p.x, y: p.y, hold: 0.5, d: d2(c.x, c.y, p.x, p.y) - 30, label: p.cd > 0 ? 'Ammo cache recharging… ' + Math.ceil(p.cd) + 's' : 'Grab ammo' });
    if (p.type === 'liftcon' && p.lift && p.lift.out && hs.stage === 'deck' && p.lift.deck === hs.deck) out.push({ type: 'lift', heist: 1, p, x: p.x, y: p.y, hold: 1.2, d: -50, label: 'Take the lift down' });
    if (p.vaultdoor && !hs.vault && hs.deck === 3) out.push({ type: 'vdoor', heist: 1, p, x: p.x, y: p.y, hold: 2.4, d: -50, label: 'Override the vault door' });
    if (p.type === 'ventcon' && hs.stage === 'boss' && this.wyrm && this.wyrm.phase === 2 && !p.vent.sealed) out.push({ type: 'vent', heist: 1, p, x: p.x, y: p.y, hold: 1.4, d: -80, label: 'Seal the vent' });
    if (p.express && hs.stage === 'escape' && hs.deck === 3) out.push({ type: 'express', heist: 1, p, x: p.x, y: p.y, hold: 1.2, d: -60, label: 'Express lift to the hangar' });
  }
  const ped = S.pedestal;
  if (hs.deck === 3 && hs.vault && hs.core === 'pedestal' && near(ped.x, ped.y, 28) && (hs.stage === 'deck' || hs.stage === 'loot')) out.push({ type: 'core', heist: 1, x: ped.x, y: ped.y, hold: hs.stage === 'loot' ? 0.8 : 3, d: -100, label: hs.stage === 'loot' ? 'Take the vaultcore' : 'Steal the vaultcore' });
  if (hs.core === 'floor' && !c.carry && near(hs.coreX, hs.coreY, 22)) out.push({ type: 'corefloor', heist: 1, x: hs.coreX, y: hs.coreY, hold: 0.5, d: -100, label: 'Pick up the vaultcore' });
  if (hs.stage === 'escape' && hs.deck === 0) { const p = S.ports[hs.port]; if (near(p.x, p.y, 30)) out.push({ type: 'undock', heist: 1, x: p.x, y: p.y, hold: 1.2, d: -100, label: 'Get in the shuttle — undock' }); }
};
Match.prototype.heistHold = function (c, tgt, k, dt) {
  if (tgt.type === 'core' && this.hs.stage === 'deck' && c.act && c.act.prog > 0.62) { c.act = null; this.heistBossIntro(c); return true; }
  return false;
};
Match.prototype.crewIn = function (rx, ry, rw, rh) { const all = this.chars.filter(c => c.alive && !c.knocked); const inn = all.filter(c => c.x > rx * TS - 4 && c.x < (rx + rw) * TS + 4 && c.y > ry * TS - 4 && c.y < (ry + rh) * TS + 10); return [inn.length, all.length]; };
Match.prototype.heistComplete = function (c, tgt) {
  const hs = this.hs, S = this.I.spec;
  switch (tgt.type) {
    case 'ammo': { const p = tgt.p; if (p.cd > 0) { this.tell(c, 'toast', ['Recharging — ' + Math.ceil(p.cd) + 's', '#ffb347']); return; } const got = this.heistRefill(c, 1); if (!got) { this.tell(c, 'toast', ['Your ammo is full', '#9aa4c4']); return; } p.cd = 22; this.nev({ t: 'hac', i: p.pi, cd: 22 }); Sound.play('reload', this.vol(p.x, p.y) + 0.3); Sound.play('pickup', this.vol(p.x, p.y)); this.text(c.x, c.y - 24, '+AMMO', '#4af0ff'); return; }
    case 'hcrate': { const p = tgt.p; if (p.open) return; p.open = true; this.nev({ t: 'rp', i: p.pi, o: 1 }); Sound.play('reload', this.vol(p.x, p.y)); this.heistLoot(p, c); return; }
    case 'lift': { const L = tgt.p.lift, [n, all] = this.crewIn(L.rx, L.ry, L.rw, L.rh); if (n < all) { this.tell(c, 'toast', [`Everyone has to be on the lift (${n}/${all})`, '#ffb347']); return; } this.heistLift(hs.deck + 1); return; }
    case 'vdoor': { if (hs.vault) return; hs.vault = true; Sound.play('gate', 1); Sound.play('alarm', 0.6); this.tellAll('toast', ['Vault door overridden — it’s opening', '#ffd04a']); this.heistBig('STEAL THE VAULTCORE', 'It’s on the pedestal in the middle of the vault', '◈', 4); return; }
    case 'core': { if (hs.stage === 'loot' && hs.core === 'pedestal') { this.heistTakeCore(c); } return; }
    case 'corefloor': { if (hs.core !== 'floor') return; this.heistTakeCore(c); return; }
    case 'vent': { const v = tgt.p.vent; if (v.sealed) return; v.sealed = true; Sound.play('gate', 1); Sound.play('thump', 0.8); this.shake(0.3, v.x, v.y); const n = S.vents.filter(v => !v.main && v.sealed).length; this.tellAll('toast', [`Vent sealed (${n}/3)`, '#5aff8a']); const B = this.wyrm; if (B && B.hidden) { B.hp -= B.max * 0.05; B.flash = 0.1; this.hearAt('fw_shriek', v.x, v.y, 900, 1, '#ff3a3a'); for (let k = 0; k < 14; k++) this.spawnParticle(v.x, v.y, { vx: rand(-60, 60), vy: rand(-40, 60), life: 0.4, size: 1, col: '#7af4ff', glow: 1, type: 'spark', drag: 3 }); } return; }
    case 'express': { const E = S.express, [n, all] = this.crewIn(E.rx, E.ry, E.rw, E.rh); if (n < all) { this.tell(c, 'toast', [`Everyone on the platform (${n}/${all})`, '#ffb347']); return; } if (hs.core !== 'held' || !this.chars.some(x => x.carry === 'core' && x.x > E.rx * TS - 4 && x.x < (E.rx + E.rw) * TS + 4)) { this.tell(c, 'toast', ['Bring the vaultcore!', '#ffb347']); return; } this.heistExpress(); return; }
    case 'undock': { const p = S.ports[hs.port]; const all = this.chars.filter(x => x.alive && !x.knocked), inn = all.filter(x => d2(x.x, x.y, p.x, p.y) < 60 * 60); if (inn.length < all.length) { this.tell(c, 'toast', [`Everyone into the airlock (${inn.length}/${all.length})`, '#ffb347']); return; } if (!inn.some(x => x.carry === 'core')) { this.tell(c, 'toast', ['You need the vaultcore!', '#ffb347']); return; } this.heistOutro(); return; }
  }
};
// top up the ammo for every gun a player carries (k: how many boxes per gun, at least a magazine-and-a-half)
Match.prototype.heistRefill = function (c, k) { let got = 0; const seen = new Set(); for (const s of c.inv) { if (!s || s.kind !== 'gun') continue; const a = GUNS[s.id].ammo; if (seen.has(a)) continue; seen.add(a); const A = AMMO[a], add = Math.min(A.max - (c.ammo[a] || 0), Math.max(A.box * 3, Math.round(A.max * 0.5)) * k); if (add > 0) { c.ammo[a] = (c.ammo[a] || 0) + add; got += add; } } return got; };
Match.prototype.heistLowAmmoTopUp = function (min) { for (const c of this.chars) { if (!c.alive) continue; for (const s of c.inv) { if (!s || s.kind !== 'gun') continue; const a = GUNS[s.id].ammo; c.ammo[a] = Math.max(c.ammo[a] || 0, Math.round(AMMO[a].max * min)); } } };
Match.prototype.heistLoot = function (p, c) {
  const x = p.x, y = p.y + 8, rich = p.rich || 1;
  if (p.type === 'gunrack') { const id = pick(['rifle', 'smg', 'scatter', 'lance', 'launcher', 'rifle']); this.dropItem({ kind: 'gun', id, rar: randi(1, 3), mag: 0, att: {} }, x, y, true); this.dropItem({ kind: 'ammo', id: GUNS[id].ammo, n: AMMO[GUNS[id].ammo].box * 2 }, x, y, true); return; }
  if (p.type === 'medcrate') { this.dropItem({ kind: 'item', id: Math.random() < 0.4 ? 'medkit' : 'patch', n: Math.random() < 0.4 ? 1 : 3 }, x, y, true); this.dropItem({ kind: 'item', id: 'cell', n: 2 }, x, y, true); return; }
  const held = c && c.inv.filter(s => s && s.kind === 'gun'); for (const g of (held && held.length ? held : [{ id: 'rifle' }])) this.dropItem({ kind: 'ammo', id: GUNS[g.id].ammo, n: AMMO[GUNS[g.id].ammo].box * 3 }, x, y, true);
  if (Math.random() < 0.5 * rich) this.dropItem({ kind: 'item', id: pick(['patch', 'cell', 'nade']), n: 2 }, x, y, true);
};
Match.prototype.heistLift = function (d) {
  const hs = this.hs, L = this.I.liftOf(d, false); hs.stage = 'lift'; hs.t = 0; Sound.play('lift', 1); this.nev({ t: 'hl' });
  setTimeout(() => { if (this.over) return; hs.deck = d; hs.stage = 'deck'; hs.t = 0; hs.fade = 1.2; this.chars.forEach((c, i) => { if (!c.alive) return; c.knocked = false; c.hp = Math.max(c.hp, 50); const q = this.freeSpot(L.x + (i - 1.5) * 10, L.y + (i % 2) * 8); c.x = q.x; c.y = q.y; c.vx = c.vy = 0; }); const [x0, x1] = this.heistDeckX(d); this.mobs = this.mobs.filter(m => m.x > x0 && m.x < x1); this.heistLowAmmoTopUp(0.5); hs.cp = { deck: d, x: L.x, y: L.y }; this.heistDeckBanner(d); }, 1300);
};
Match.prototype.heistBossIntro = function (c) {
  const hs = this.hs, S = this.I.spec; hs.stage = 'bossintro'; hs.t = 0; hs.introBy = c.id; const main = S.vents.find(v => v.main);
  hs.lock = true; this.heistGather(); this.tellAll('toast', ['THE VAULT DOOR SLAMS SHUT', '#ff3a3a']);
  this.wyrm = new Wyrm(this, main, this.chars.filter(x => x.alive).length); Sound.play('vent', 1); Sound.play('fw_burst', 1); this.shake(0.8);
  setTimeout(() => Sound.play('killit', 1), 900); for (let k = 0; k < 30; k++) this.spawnParticle(main.x + rand(-14, 14), main.y + rand(0, 10), { vx: rand(-90, 90), vy: rand(0, 140), life: 0.9, size: randi(1, 3), col: pick(['#6a6e7a', '#3a3e48', '#8a8e98']), grav: 200 });
  hs.cp = { deck: 3, x: S.pedestal.x - 60, y: S.pedestal.y + 70, boss: 1 }; Music.setMood('ember'); Music.intensity = 1;
};
Match.prototype.heistBossDead = function () { const hs = this.hs; hs.stage = 'loot'; hs.t = 0; hs.lock = false; setTimeout(() => { if (this.hs.stage === 'loot') this.heistBig('THE VAULTCORE IS YOURS', 'Grab it from the pedestal — then get out', '◈', 4); }, 2400); };
Match.prototype.heistTakeCore = function (c) {
  const hs = this.hs; c.carry = 'core'; hs.core = 'held'; hs.coreBy = c.id; Sound.play('artifact', 1); Sound.play('pickup', 1);
  if (hs.stage === 'loot') { hs.stage = 'escape'; hs.t = 0; Sound.play('alarm', 1); this.heistBig('GET OUT!', 'The whole ship is awake. Take the express lift up to the hangar', '⚠', 5); const E = this.I.spec.express; hs.cp = { deck: 3, x: E.x, y: E.y - 40, esc: 1 }; }
  else this.tellAll('toast', [c.name + ' has the vaultcore', '#4af0ff']);
};
Match.prototype.heistDropCore = function (c) { const hs = this.hs; c.carry = null; hs.core = 'floor'; hs.coreX = c.x; hs.coreY = c.y + 4; hs.coreBy = 0; this.tellAll('toast', ['The vaultcore was dropped!', '#ff8a7a']); };
Match.prototype.heistExpress = function () {
  const hs = this.hs; hs.stage = 'lift'; hs.t = 0; Sound.play('lift', 1); this.nev({ t: 'hl' }); const L = this.I.liftOf(0, true);
  setTimeout(() => { if (this.over) return; hs.deck = 0; hs.stage = 'escape'; hs.t = 0; hs.fade = 1.2; hs.waveT = 3; this.chars.forEach((c, i) => { if (!c.alive) return; c.knocked = false; c.hp = Math.max(c.hp, 60); const q = this.freeSpot(L.x + (i - 1.5) * 10, L.y + (i % 2) * 8); c.x = q.x; c.y = q.y; }); this.mobs = []; this.heistLowAmmoTopUp(0.6); hs.cp = { deck: 0, x: L.x, y: L.y, esc: 1 }; this.heistBig('BACK TO THE SHUTTLE', 'Fight through the hangar deck to your airlock', '🚀', 4); }, 1300);
};
Match.prototype.heistOutro = function () { const hs = this.hs; hs.stage = 'outro'; hs.t = 0; hs.fade = 1.2; const sh = this.sp.ship, p = this.I.spec.ports[hs.port], q = SPACE_DOCK(p); sh.x = q.x; sh.y = q.y; sh.vx = 0; sh.vy = p.side * 40; sh.a = p.side < 0 ? -Math.PI / 2 : Math.PI / 2; sh.dead = 0; Sound.play('hatch', 1); Sound.play('thrust', 1); this.mobs = []; this.wyrm && (this.wyrm.hidden = true); };
Match.prototype.heistWin = function () { if (this.over) return; this.over = true; const P = this.player; Sound.play('win'); if (Net.m === this) Net.endAll(true); setTimeout(() => Game.match === this && Game.endMatch({ heist: true, win: true, place: 1, teams: 1, kills: P.kills, dmg: Math.round(P.dmg), mode: this.o.mode, ranked: false, time: this.t, wipes: this.hs.wipes, deck: 4 }), 400); };
/* ---------------- going down, starting over ---------------- */
Match.prototype.heistWipeCheck = function (dt) {
  const hs = this.hs; if (!['deck', 'boss', 'escape', 'loot'].includes(hs.stage)) return;
  const up = this.chars.filter(c => c.alive && !c.knocked); if (up.length) { hs.wipeT = 0; return; } hs.wipeT += dt; if (hs.wipeT < (this.chars.length > 1 ? 1.5 : 2.4)) return;
  hs.wipeT = 0; hs.wipes++; hs.fade = 1.8; const cp = hs.cp, S = this.I.spec;
  this.chars.forEach((c, i) => { if (!c.alive) return; c.knocked = false; c.hp = 100; c.knockHp = 0; c.air = null; c.z = 0; c.carry = null; c.iframe = 2; const q = this.freeSpot(cp.x + (i - 1.5) * 12, cp.y + (i % 2) * 8); c.x = q.x; c.y = q.y; });
  this.mobs = []; this.spits = []; this.acid = []; this.heistLowAmmoTopUp(0.75);
  S.groups.forEach((G, i) => { if (G.deck === hs.deck) hs.spawned.delete(i); });
  if (cp.boss) { this.wyrm = new Wyrm(this, S.vents.find(v => v.main), this.chars.filter(c => c.alive).length); this.wyrm.setSt('roar'); this.wyrm.place(S.vents.find(v => v.main)); for (let k = 0; k < 6; k++) this.wyrm.physics(0.1, true); for (const p of S.pillars) { p.hp = 1; p.solid = 11; } for (const v of S.vents) v.sealed = false; hs.stage = 'boss'; this.nev({ t: 'hrs' }); }
  if (cp.esc) { hs.core = 'held'; const c = this.chars.find(c => c.alive); c.carry = 'core'; hs.coreBy = c.id; hs.waveT = 4; }
  this.tellAll('banner', ['TRY AGAIN', cp.boss ? 'Back in the vault' : 'From the last lift', '#4af0ff', 2.5]); Sound.play('revive', 0.8);
};

/* ---------------- safe zones: the airlocks and the arrival lifts ---------------- */
Match.prototype.heistSafe = function (c) {
  const hs = this.hs, S = this.I.spec; if (!hs || !['deck', 'escape', 'loot', 'lift'].includes(hs.stage)) return false;
  for (const l of S.lifts) { if (l.out && !(hs.stage === 'escape' && l.deck === 0)) continue; if (c.x > l.rx * TS - 2 && c.x < (l.rx + l.rw) * TS + 2 && c.y > l.ry * TS - 2 && c.y < (l.ry + l.rh) * TS + 8) return true; }
  if (hs.deck === 0) for (const p of S.ports) if (d2(c.x, c.y, p.x, p.y) < 62 * 62) return true;
  return false;
};
(function () {
  // guards won't pick a target that's standing in a safe zone, and their shots don't hurt there
  const bT = Match.prototype.heistTarget; Match.prototype.heistTarget = function (m, range) { const keep = []; for (const c of this.chars) if (c.alive && !c.hidden && this.heistSafe(c)) { c.hidden = true; keep.push(c); } if (m.tgt && keep.includes(m.tgt)) { m.tgt = null; m.lx = undefined; } const r = bT.call(this, m, range); for (const c of keep) c.hidden = false; return r; };
  const bD = Match.prototype.damage; Match.prototype.damage = function (t, amt, src, kind, ang, knock) { if (this.heist && src && src instanceof Mob && this.heistSafe(t)) return 0; return bD.call(this, t, amt, src, kind, ang, knock); };
  // drones: never wedge into a wall — pop back out to open floor, and give up on orbit spots that are inside walls
  const bU = Match.prototype.updateHeistMob; Match.prototype.updateHeistMob = function (m, dt) {
    const ox = m.x, oy = m.y; bU.call(this, m, dt); if (!m.alive) return;
    if (this.blocked(m.x, m.y, m.r * 0.6) || !this.I.walkT(Math.floor(m.x / TS), Math.floor(m.y / TS))) { const q = this.I.walkT(Math.floor(ox / TS), Math.floor(oy / TS)) && !this.blocked(ox, oy, m.r * 0.6) ? { x: ox, y: oy } : this.freeSpot(m.x, m.y); m.x = q.x; m.y = q.y; m.vx *= -0.5; m.vy *= -0.5; }
    if (m.type === 'drone') { const moved = Math.hypot(m.x - ox, m.y - oy); m.stuckT = moved < 8 * dt && m.st !== 'aim' ? (m.stuckT || 0) + dt : 0; if (m.stuckT > 0.8) { m.stuckT = 0; m.side = -(m.side || 1); m.wx = undefined; if (!m.tgt) m.t = 99; const q = this.freeSpot(m.x + rand(-30, 30), m.y + rand(-30, 30)); m.vx = (q.x - m.x) * 2; m.vy = (q.y - m.y) * 2; } }
  };
})();

/* ================= controls ================= */
const HeistCtl = {
  read(c, M, dt) {
    const hs = M.hs;
    if (['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(hs.stage)) {
      const k = { usePressed: Input.hit('e') || (Input.tb.use === 'press' || Input.tb.use === 'tap') }; if (hs.stage === 'vote' && (Input.hit(' ') || Input.tb.vote === 'tap' || Input.tb.jump === 'tap')) k.vote = true;
      if (hs.pilot === c.id) { if (Input.usingTouch) { const mx = Input.move.x, my = Input.move.y, mag = Math.min(1, Math.hypot(mx, my)); k.drive = mag > 0.2 ? { dir: Math.atan2(my, mx), mag, t: 0, s: 0, h: Input.tb.brake ? 1 : 0 } : { t: 0, s: 0, h: Input.tb.brake ? 1 : 0 }; } else { let t = 0, s = 0; if (Input.down('w') || Input.down('arrowup')) t += 1; if (Input.down('s') || Input.down('arrowdown')) t -= 1; if (Input.down('a') || Input.down('arrowleft')) s -= 1; if (Input.down('d') || Input.down('arrowright')) s += 1; k.drive = { t, s, h: Input.down(' ') ? 1 : 0 }; } }
      else { if (Input.usingTouch) { if (Input.aim.active) { k.aim = Math.atan2(Input.aim.y, Input.aim.x); k.fire = Math.hypot(Input.aim.x, Input.aim.y) > 0.5; } } else { k.aim = Math.atan2(Input.my - innerHeight / 2, Input.mx - innerWidth / 2); k.fire = Input.down('mouse0'); } }
      return k;
    }
    return PlayerCtl.read(c, M, dt);
  }
};

/* ================= drawing the inside ================= */
Match.prototype.renderHeist = function (g) {
  const hs = this.hs; if (['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(hs.stage)) return this.renderSpace(g);
  const I = this.I, t = this.t, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy; this.frame = (this.frame || 0) + 1;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#0a0a12'; g.fillRect(0, 0, IW, IH);
  const [k0, k1] = I.prepare(cx, IW, 0); for (let k = k0; k <= k1; k++) { const ch = I.chunks.get(k); if (ch && ch.done) g.drawImage(ch.base, ch.x0 - cx, -cy); }
  const inView = (x, y, m) => x > cx - m && x < cx + IW + m && y > cy - m && y < cy + IH + m * 2;
  g.save(); g.translate(-cx, -cy);
  const props = I.propsIn(cx - 60, cx + IW + 60);
  for (const p of props) if ((p.flat || p.type === 'sdoor' || p.type === 'bigvent' || p.type === 'wallvent' || p.type === 'pipes' || p.type === 'scanner') && inView(p.x, p.y, 40)) drawHeistProp(g, p, t, this);
  for (const a of this.acid) { g.globalAlpha = Math.min(1, a.life); g.fillStyle = '#2a8a3a'; g.beginPath(); g.ellipse(a.x, a.y, a.r, a.r * 0.5, 0, 0, TAU); g.fill(); g.fillStyle = '#5aff6a'; g.beginPath(); g.ellipse(a.x - 2, a.y - 1, a.r * 0.6, a.r * 0.28, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  for (const c of this.chars) if (c.alive && c.air && inView(c.x, c.y, 30)) shadowE(g, c.x, c.y + 1, 5, 2, 0.35);
  const rows = {}; const ry0 = Math.floor((cy - 20) / TS), ry1 = Math.floor((cy + IH + 60) / TS);
  const push = (y, k, o) => { let r = Math.floor(y / TS); if (r < ry0) r = ry0; if (r > ry1) r = ry1; (rows[r] || (rows[r] = [])).push({ y, k, o }); };
  for (const p of props) if (!(p.flat || p.type === 'sdoor' || p.type === 'bigvent' || p.type === 'wallvent' || p.type === 'pipes' || p.type === 'scanner') && inView(p.x, p.y, 60)) push(p.y, 'prop', p);
  for (const it of this.loot) if (!it.taken && inView(it.x, it.y, 20)) push(it.y + 2, 'loot', it);
  for (const c of this.chars) if (c.alive && c.state === 'ground' && inView(c.x, c.y, 30)) push(c.y + (c.knocked ? -4 : 0), 'char', c);
  for (const m of this.mobs) if (m.alive && inView(m.x, m.y, 60)) push(m.y, 'mob', m);
  for (const n of this.nades) push(n.y, 'nade', n);
  for (const p of this.parts) if (p.type === 'shell' && inView(p.x, p.y, 10)) push(p.y, 'shell', p);
  if (hs.core === 'floor' && inView(hs.coreX, hs.coreY, 30)) push(hs.coreY, 'core', null);
  const B = this.wyrm; if (B && !B.hidden && inView(B.x, B.y, 260)) push(B.segs[Math.floor(B.segs.length / 2)].y, 'wyrm', B);
  for (let r = ry0; r <= ry1; r++) {
    for (let k = k0; k <= k1; k++) { const ch = I.chunks.get(k); if (!ch || !ch.done) continue; const sy = r * TS - WALLH + TS; if (sy < 0 || sy >= ch.top.height) continue; g.drawImage(ch.top, 0, sy, ch.top.width, TS, ch.x0, r * TS - WALLH, ch.top.width, TS); }
    const list = rows[r]; if (!list) continue; list.sort((a, b) => a.y - b.y);
    for (const it of list) this.drawHeistItem(g, it.k, it.o, t);
  }
  for (const s of this.spits) { g.fillStyle = '#5aff6a'; g.beginPath(); g.arc(s.x, s.y, 3, 0, TAU); g.fill(); g.fillStyle = '#c8ffb0'; g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 1, 1); }
  for (const p of this.parts) { if (p.glow || p.type === 'shell' || p.type === 'flash' || p.type === 'ring') continue; const k = p.life / p.max; if (p.type === 'smoke') { const s = Math.round(p.size * (1 + (1 - k) * 1.5)); g.globalAlpha = k * 0.45; g.fillStyle = p.col; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); g.globalAlpha = 1; } else { g.fillStyle = p.col; g.globalAlpha = Math.min(1, k * 2); g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; } }
  g.restore();
  this.renderHeistLight(g, inView);
  g.globalCompositeOperation = 'lighter'; g.save(); g.translate(-cx, -cy);
  for (const b of this.bullets) { const tx = b.x - b.vx * 0.022, ty = b.y - b.vy * 0.022; pxLine(g, tx, ty, b.x, b.y, b.col, b.size || 1); drawGlow(g, b.x, b.y, 7 + (b.size || 1) * 2, b.col, 0.8); }
  for (const r of this.rockets) drawGlow(g, r.x, r.y, 12, '#ff9a3a', 1);
  for (const bm of this.beams) { const k = bm.life / 0.12; let ex = bm.x, ey = bm.y; for (let i = 0; i < 90; i++) { ex += Math.cos(bm.a) * 5; ey += Math.sin(bm.a) * 5; if (this.shotBlocked(ex, ey)) break; } g.globalAlpha = k; pxLine(g, bm.x, bm.y - 1, ex, ey - 1, bm.col, 3); pxLine(g, bm.x, bm.y, ex, ey, '#ffffff', 1); g.globalAlpha = 1; }
  for (const p of this.parts) { if (!p.glow && p.type !== 'flash' && p.type !== 'ring') continue; const k = p.life / p.max; if (p.type === 'flash') drawGlow(g, p.x, p.y, p.size * (0.6 + k * 0.6), p.col, k); else if (p.type === 'ring') { const r = p.r0 * (1 - k * k); g.globalAlpha = k; g.strokeStyle = p.col; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5, r, r * 0.62, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } else if (p.type === 'spark') { g.globalAlpha = Math.min(1, k * 2); pxLine(g, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.x, p.y, p.col); g.globalAlpha = 1; } else { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; } }
  for (const it of this.loot) { if (it.taken || !inView(it.x, it.y, 60) || it.rar === undefined) continue; drawGlow(g, it.x, it.y, 6 + it.rar * 2, RARITY[it.rar].c, 0.3 + Math.sin(t * 3 + (it.seed || 0)) * 0.1); }
  if (B && !B.hidden && B._glow && (B.exposed || B.st === 'stun')) for (const [x, y] of B._glow) drawGlow(g, x, y, 14, '#ff8a3a', 0.6 + 0.3 * Math.sin(t * 8));
  if (B && !B.hidden && B._eyes && B.st !== 'dead') drawGlow(g, B._eyes[0], B._eyes[1], 8, '#d8ff5a', 0.7);
  for (const c of this.chars) if (c.alive && c.carry === 'core') drawGlow(g, c.x, c.y - 26 - (c.z || 0), 18, '#7af4ff', 0.8);
  for (const c of this.chars) if (c.alive && c.state === 'ground' && !c.knocked && inView(c.x, c.y, 10)) drawGlow(g, c.x, c.y - 14 - (c.z || 0), 5, c.look.skin.visor, 0.5);
  g.restore(); g.globalCompositeOperation = 'source-over';
  const alarm = hs.stage === 'escape' || hs.stage === 'loot'; if (alarm) { g.globalAlpha = 0.12 + 0.1 * Math.sin(t * 6); g.fillStyle = '#ff1a1a'; g.fillRect(0, 0, IW, IH); g.globalAlpha = 1; }
  const P = this.player; if (P && P.dizzy > 0) { g.globalAlpha = Math.min(0.3, P.dizzy * 0.15); g.fillStyle = '#4af0ff'; g.fillRect(0, 0, IW, IH); g.globalAlpha = 1; }
  g.drawImage(Game.vignette, 0, 0);
  if (hs.fade > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, hs.fade)})`; g.fillRect(0, 0, IW, IH); }
  if (hs.stage === 'lift') { g.fillStyle = `rgba(0,0,0,${Math.min(1, hs.t / 0.8)})`; g.fillRect(0, 0, IW, IH); }
};
Match.prototype.drawHeistItem = function (g, k, o, t) {
  switch (k) {
    case 'prop': if (!drawHeistProp(g, o, t, this)) { if (!drawRoadProp(g, o, t)) drawProp(g, o, t, null); } break;
    case 'loot': drawLoot(g, o, t); break;
    case 'mob': if (MOBS[o.type].heist) drawHeistMob(g, o, t); else drawMob(g, o, t); break;
    case 'wyrm': drawWyrm(g, o, t); break;
    case 'core': drawVaultCore(g, this.hs.coreX, this.hs.coreY - 8, 0.4, t); break;
    case 'char': {
      const it = this.held(o); const gun = it && it.kind === 'gun' && o.carry !== 'core' ? GUNS[it.id].look : null; const mate = this.player && o.team === this.player.team && o !== this.player; const z = o.z || 0;
      if (o.air) { g.save(); g.translate(o.x, o.y - z - 8); g.rotate(Math.sin(o.spin || 0) * 0.6); g.translate(-o.x, -o.y + 8); }
      drawAstronaut(g, o.x, o.y - z, { look: o.look, aim: o.aim, phase: o.phase, moving: o.moving, moveAng: o.moveAng, recoil: o.recoil, flash: o.flash, gun, att: it && it.kind === 'gun' ? it.att : null, ads: o.ads, t, knocked: o.knocked, blink: o.blink, teamCol: mate ? o.teamCol : null, noShadow: !!o.air });
      if (o.air) g.restore();
      if (o.carry === 'core') drawVaultCore(g, o.x, o.y - 26 - z, 0.32, t);
      break;
    }
    case 'shell': g.fillStyle = o.col; g.fillRect(Math.round(o.x), Math.round(o.y - o.z), o.size + (o.z > 1 ? 1 : 0), o.size); break;
    case 'nade': { const x = Math.round(o.x), y = Math.round(o.y - o.z); g.fillStyle = OUT; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#4a7a3a'; g.fillRect(x - 1, y - 1, 3, 3); break; }
  }
};
Match.prototype.renderHeistLight = function (g, inView) {
  const L = Game.lightG, LC = Game.lightC, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy, t = this.t, I = this.I, hs = this.hs;
  const f = this.focus; const d = f ? clamp(I.reg[I.idx(clamp(Math.floor(f.x / TS), 0, I.W - 1), clamp(Math.floor(f.y / TS), 0, I.H - 1))], 0, 3) : 0; let amb = DECKS[d].amb;
  const alarm = hs.stage === 'escape' || hs.stage === 'loot'; if (alarm) amb = mix(amb, '#5a2a3a', 0.5 + 0.2 * Math.sin(t * 6)); if (!Save.data.settings.lights) amb = '#c8c0e0';
  L.globalCompositeOperation = 'source-over'; L.fillStyle = amb; L.fillRect(0, 0, IW, IH); L.globalCompositeOperation = 'lighter'; L.save(); L.translate(-cx, -cy);
  for (const l of I.lightsIn(cx, cy, cx + IW, cy + IH)) { if (l.x < cx - l.r || l.x > cx + IW + l.r || l.y < cy - l.r || l.y > cy + IH + l.r) continue; if (l.flick && Math.sin(t * 9 + l.seed * 7) * Math.sin(t * 2.3 + l.seed) < -0.3) continue; let a = l.dim ? 0.55 : 0.8; if (l.reactor) a = 0.7 + 0.25 * Math.sin(t * 2); if (l.core) a = hs.core === 'pedestal' ? 0.9 : 0; drawGlow(L, l.x, l.y, l.r * (l.reactor ? 1 + 0.08 * Math.sin(t * 2) : 1), alarm && !l.core ? '#ff4a4a' : l.col, a); }
  for (const l of this.dyn) drawGlow(L, l.x, l.y, l.r * 1.1, l.col, Math.min(1, l.life / l.max * 1.3));
  for (const c of this.chars) { if (!c.alive || !inView(c.x, c.y, 60)) continue; drawGlow(L, c.x, c.y - 8, c === this.focus ? 64 : 40, '#c8d0ec', c === this.focus ? 0.6 : 0.4); if (c.carry === 'core') drawGlow(L, c.x, c.y - 26, 70, '#7af4ff', 0.8); if (c.knocked) drawGlow(L, c.x, c.y - 4, 30, '#ff3a3a', 0.5 + Math.sin(t * 8) * 0.3); }
  for (const b of this.bullets) drawGlow(L, b.x, b.y, 18, b.col, 0.7);
  for (const m of this.mobs) if (inView(m.x, m.y, 60)) drawGlow(L, m.x, m.y - m.h * 0.7 - (m.z || 0), MOBS[m.type].heist ? 20 : 14, MOBS[m.type].heist ? '#ff5a4a' : '#ff8a8a', 0.4);
  for (const a of this.acid) drawGlow(L, a.x, a.y, a.r * 1.8, '#5aff6a', 0.45 * Math.min(1, a.life));
  if (hs.core === 'floor') drawGlow(L, hs.coreX, hs.coreY - 8, 70, '#7af4ff', 0.9);
  const B = this.wyrm; if (B && !B.hidden && B._glow && (B.exposed || B.st === 'stun')) for (const [x, y] of B._glow) drawGlow(L, x, y, 34, '#ff8a3a', 0.6);
  if (alarm) for (const lf of I.spec.lifts) { const a = t * 4; drawGlow(L, lf.x + Math.cos(a) * 20, lf.y + Math.sin(a) * 10, 60, '#ff2a2a', 0.5); }
  L.restore(); g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0); g.globalCompositeOperation = 'source-over';
};
Match.prototype.heistCam = function (tx, ty) {
  const hs = this.hs; if (hs.stage === 'bossintro') { const B = this.wyrm, by = this.chars.find(c => c.id === hs.introBy) || this.focus; if (hs.t < 0.55 || !B) return [by.x, by.y - 8]; return [B.x, B.y - 30]; }
  return [tx, ty];
};

/* ================= the screen overlay ================= */
Match.prototype.renderHeistUI = function (u, sx, sy) {
  const hs = this.hs, t = this.t, SW = innerWidth, SH = innerHeight, P = this.player, S = this.I.spec;
  const bars = (k) => { const h = SH * 0.12 * k; u.fillStyle = '#000'; u.fillRect(0, 0, SW, h); u.fillRect(0, SH - h, SW, h); return h; };
  const green = (txt, y, size) => { u.save(); u.font = `${size}px VT323, monospace`; u.textAlign = 'center'; u.textBaseline = 'middle'; u.shadowColor = '#5aff8a'; u.shadowBlur = 18; u.fillStyle = '#7aff9a'; u.fillText(txt, SW / 2, y); u.shadowBlur = 0; u.restore(); };
  if (hs.stage === 'intro1') { const flash = hs.t % 1.25 < 0.12 && hs.t > 1 ? 1 - (hs.t % 1.25) / 0.12 : 0; if (hs.t < 0.4) { u.fillStyle = `rgba(0,0,0,${1 - hs.t / 0.4})`; u.fillRect(0, 0, SW, SH); } if (flash) { u.fillStyle = `rgba(220,255,230,${flash * 0.8})`; u.fillRect(0, 0, SW, SH); } bars(0.6); green(HEIST_MSG.slice(0, hs.typed) + (Math.sin(t * 8) > 0 ? '█' : ''), SH * 0.78, Math.round(Math.min(SW / 16, 52))); for (let q = 0; q < SH; q += 3) { u.fillStyle = 'rgba(0,0,0,0.12)'; u.fillRect(0, q, SW, 1); } return true; }
  if (hs.stage === 'vote') { const h = bars(1); green(HEIST_MSG, SH * 0.5, Math.round(Math.min(SW / 18, 44))); const names = this.chars.filter(c => c.alive).map(c => (hs.votes.includes(c.id) ? '✔ ' : '') + c.name); u.font = `${Math.round(Math.min(SW / 34, 20))}px Silkscreen, monospace`; u.textAlign = 'center'; u.textBaseline = 'middle'; u.fillStyle = '#ffffff'; u.fillText('Vote next: ' + names.join('   '), SW / 2, SH - h / 2); u.fillStyle = '#7aff9a'; u.font = '12px Silkscreen, monospace'; u.fillText(Input.usingTouch ? 'TAP "VOTE NEXT"' : 'PRESS SPACE TO VOTE', SW / 2, h / 2); UI.show('#heistvote', Input.usingTouch || ('ontouchstart' in window)); return true; }
  UI.show('#heistvote', false);
  if (hs.stage === 'intro2') { const h = bars(1); if (hs.t > 0.5 && hs.t < 2.7) { const k = clamp((hs.t - 0.5) / 0.15, 0, 1), sc = 1.6 - 0.6 * k; u.save(); u.translate(SW / 2, SH / 2); u.scale(sc, sc); u.globalAlpha = k * clamp((2.7 - hs.t) / 0.3, 0, 1); u.font = `${Math.round(Math.min(SW / 11, 80))}px VT323, monospace`; u.textAlign = 'center'; u.textBaseline = 'middle'; u.shadowColor = '#5aff8a'; u.shadowBlur = 24; u.fillStyle = '#7aff9a'; u.fillText('STEAL THE VAULTCORE', 0, 0); u.restore(); }
    if (hs.t > 2.6) { const k = clamp((hs.t - 2.6) / 0.3, 0, 1), out = clamp((6.2 - hs.t) / 0.8, 0, 1); u.fillStyle = `rgba(0,0,0,${k})`; u.fillRect(0, 0, SW, SH); u.save(); u.globalAlpha = k * out; const R = Math.min(SW, SH) * 0.26; const gr = u.createRadialGradient(SW / 2, SH * 0.46, 4, SW / 2, SH * 0.46, R * 2); gr.addColorStop(0, 'rgba(74,240,255,0.35)'); gr.addColorStop(1, 'rgba(74,240,255,0)'); u.fillStyle = gr; u.fillRect(0, 0, SW, SH); u.imageSmoothingEnabled = true; drawVaultCore(u, SW / 2, SH * 0.46, R / 30, t); u.font = `${Math.round(Math.min(SW / 22, 30))}px VT323, monospace`; u.textAlign = 'center'; u.fillStyle = '#7aff9a'; u.shadowColor = '#5aff8a'; u.shadowBlur = 14; u.fillText('THE VAULTCORE', SW / 2, SH * 0.46 + R * 1.25); u.font = '12px Silkscreen, monospace'; u.fillStyle = '#9aa4c4'; u.shadowBlur = 0; u.fillText('CLASS IX SINGULARITY CELL · DECK 4 · THE VAULT', SW / 2, SH * 0.46 + R * 1.25 + 26); u.restore(); }
    return true; }
  if (hs.stage === 'flight' || hs.stage === 'outro') {
    const sh = this.sp.ship; if (hs.fade > 0) { u.fillStyle = `rgba(0,0,0,${Math.min(1, hs.fade)})`; u.fillRect(0, 0, SW, SH); }
    u.textAlign = 'center'; u.font = '12px Silkscreen, monospace';
    if (hs.stage === 'flight') {
      const pilot = this.chars.find(c => c.id === hs.pilot); u.fillStyle = '#ffffff'; u.fillText(!pilot ? (Input.usingTouch ? 'TAP USE TO TAKE THE CONTROLS' : 'PRESS E TO TAKE THE CONTROLS') : pilot === P ? (Input.usingTouch ? 'Steer with the left stick · BRAKE to slow down' : 'W thrust · A/D turn · S/SPACE brake') + ' · dock SLOWLY at an empty airlock' : 'PILOT: ' + pilot.name + ' · ' + (Input.usingTouch ? 'right stick to shoot debris' : 'mouse to shoot debris'), SW / 2, SH - 26, SW - 24);
      const bw = Math.min(260, SW * 0.4); u.fillStyle = 'rgba(0,0,0,0.6)'; u.fillRect(SW / 2 - bw / 2, 16, bw, 10); u.fillStyle = sh.hp < 35 ? '#ff4a4a' : '#4af0ff'; u.fillRect(SW / 2 - bw / 2 + 1, 17, (bw - 2) * sh.hp / 100, 8); u.fillStyle = '#c8d0e8'; u.font = '10px Silkscreen, monospace'; u.fillText('SHUTTLE HULL', SW / 2, 38);
      if (this.sp.spot > 0.05) { u.fillStyle = this.sp.spotted ? '#ff3a3a' : '#ffd04a'; u.fillText(this.sp.spotted ? 'SPOTTED — DRONES FIRING' : 'IN THE SEARCHLIGHT ' + '▮'.repeat(Math.ceil(this.sp.spot / 1.6 * 6)), SW / 2, 56); }
      // a nudge toward the dropship when it's off screen
      const cam = this.sp.cam, ex = (0 - cam.x) * cam.z * Game.PS + SW / 2, ey = (0 - cam.y) * cam.z * Game.PS + SH / 2; if (ex < 0 || ex > SW || ey < 0 || ey > SH) { const a = Math.atan2(ey - SH / 2, ex - SW / 2); u.save(); u.translate(SW / 2 + Math.cos(a) * Math.min(SW, SH) * 0.4, SH / 2 + Math.sin(a) * Math.min(SW, SH) * 0.4); u.rotate(a); u.fillStyle = '#ffd04a'; u.beginPath(); u.moveTo(14, 0); u.lineTo(-6, -9); u.lineTo(-6, 9); u.fill(); u.restore(); u.fillStyle = '#ffd04a'; u.fillText('DROPSHIP ' + Math.round(Math.hypot(sh.x, sh.y) / 16) + 'm', SW / 2 + Math.cos(a) * Math.min(SW, SH) * 0.32, SH / 2 + Math.sin(a) * Math.min(SW, SH) * 0.32); }
    }
    if (hs.stage === 'outro') { const h = bars(clamp(hs.t / 0.6, 0, 1)); const msg = 'VAULTCORE SECURED.', n = Math.floor(clamp((hs.t - 1) / 0.07, 0, msg.length)); green(msg.slice(0, n) + (Math.sin(t * 8) > 0 ? '█' : ''), SH - h / 2, Math.round(Math.min(SW / 18, 40))); }
    this.heistCard(u, SW, SH, t); return true;
  }
  // inside the ship
  const mark = (x, y, txt, col) => { const X = sx(x), Y = sy(y) - Math.abs(Math.sin(t * 4)) * 8; const ex = clamp(X, 40, SW - 40), ey = clamp(Y, 80, SH - 110); u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.textBaseline = 'middle'; const w = u.measureText(txt).width + 14; u.fillStyle = 'rgba(0,0,0,0.65)'; u.fillRect(ex - w / 2, ey - 22, w, 16); u.fillStyle = col; u.fillText(txt, ex, ey - 14); u.beginPath(); u.moveTo(ex - 6, ey - 4); u.lineTo(ex + 6, ey - 4); u.lineTo(ex, ey + 4); u.fill(); };
  if (hs.stage === 'deck' && hs.deck < 3 && this.lastLiftHint !== hs.deck) { /* the lift isn't marked: you find it */ }
  if (hs.deck === 3 && !hs.vault && hs.stage === 'deck') mark(S.vaultCon.x, S.vaultCon.y - 20, 'VAULT DOOR', '#ffd04a');
  if (hs.deck === 3 && hs.vault && hs.stage === 'deck' && hs.core === 'pedestal') mark(S.pedestal.x, S.pedestal.y - 30, 'VAULTCORE', '#7af4ff');
  if (hs.stage === 'loot' && hs.core === 'pedestal') mark(S.pedestal.x, S.pedestal.y - 30, 'TAKE IT', '#7af4ff');
  if (hs.core === 'floor') mark(hs.coreX, hs.coreY - 24, 'VAULTCORE', '#7af4ff');
  if (hs.stage === 'escape' && hs.deck === 3) mark(S.express.x, S.express.y - 20, 'EXPRESS LIFT', '#ffd04a');
  if (hs.stage === 'escape' && hs.deck === 0) { const p = S.ports[hs.port]; mark(p.x, p.y - 20, 'YOUR SHUTTLE', '#5aff8a'); }
  if (hs.stage === 'boss' && this.wyrm && this.wyrm.phase === 2 && this.wyrm.st !== 'stun') for (const v of S.vents) if (!v.main && !v.sealed) mark(v.con.x, v.con.y - 22, 'SEAL', '#ffb347');
  if (hs.stage === 'boss' && this.wyrm && this.wyrm.phase !== 2) for (const p of S.pillars) if (p.hp > 0 && Math.sin(t * 2) > 0.3 && this.wyrm.phase === 1 && this.wyrm.st === 'stalk') { const X = sx(p.x), Y = sy(p.y - 44); u.fillStyle = 'rgba(255,208,74,0.5)'; u.font = '10px Silkscreen, monospace'; u.textAlign = 'center'; u.fillText('PILLAR', X, Y); }
  // the boss bar
  if (P && P.alive && this.heistSafe(P)) { u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.fillStyle = '#5aff8a'; u.fillText('◆ SAFE ZONE — guards can\'t hurt you here', SW / 2, SH - 132); }
  const B = this.wyrm; if (B && hs.stage === 'boss' || B && hs.stage === 'bossintro' && hs.t > 3) { const w = Math.min(SW * 0.6, 520), X = SW / 2 - w / 2, Y = 74; u.fillStyle = 'rgba(0,0,0,0.7)'; u.fillRect(X - 3, Y - 3, w + 6, 16); u.fillStyle = '#3a0a14'; u.fillRect(X, Y, w, 10); u.fillStyle = B.phase === 3 ? '#ff2a2a' : B.phase === 2 ? '#ffb347' : '#c8d0e0'; u.fillRect(X, Y, w * B.hp / B.max, 10); for (const k of [0.65, 0.3]) { u.fillStyle = '#000'; u.fillRect(X + w * k - 1, Y - 2, 2, 14); } u.font = '12px Silkscreen, monospace'; u.textAlign = 'center'; u.fillStyle = '#ffffff'; u.fillText('THE VAULT WYRM' + (B.phase === 1 ? (B.armor ? ' · ARMORED' : '') : B.phase === 2 ? ' · IN THE VENTS' : ' · ENRAGED'), SW / 2, Y + 26); }
  if (hs.stage === 'bossintro') {
    const h = bars(clamp(hs.t / 0.25, 0, 1)); if (hs.t > 0.55 && hs.t < 0.7) { u.fillStyle = 'rgba(255,255,255,0.5)'; u.fillRect(0, 0, SW, SH); }
    if (hs.t > 1) { const k = clamp((hs.t - 1) / 1.8, 0, 1), j = 2 + k * 14; const col = `rgb(255,${Math.round(255 * (1 - k))},${Math.round(255 * (1 - k))})`; u.save(); u.textAlign = 'center'; u.textBaseline = 'middle'; u.font = `${Math.round(Math.min(SW / 10.5, 110) * (1 + k * 0.15))}px Silkscreen, monospace`; for (let q = 0; q < 3; q++) { u.fillStyle = q < 2 ? 'rgba(80,0,0,0.6)' : col; u.fillText('KILL IT!!!', SW / 2 + rand(-j, j) + (q < 2 ? (q ? 5 : -5) : 0), SH * 0.5 + rand(-j, j)); } u.restore(); }
    return true;
  }
  const C = hs.big; if (C && C.t > 0) this.heistCard(u, SW, SH, t);
  return false;
};
Match.prototype.heistCard = function (u, SW, SH, t) {
  const bg = this.hs.big; if (!bg || bg.t <= 0) return; const age = bg.max - bg.t, k = easeOut(clamp(age / 0.4, 0, 1)) * clamp(bg.t / 0.5, 0, 1); const small = SH < 520, cyy = small ? 58 : Math.max(SH * 0.3, 190);
  u.save(); u.translate(SW / 2, cyy - (1 - k) * 60); if (small) u.scale(0.72, 0.72); u.globalAlpha = k; const w = Math.min(SW * 0.86, 640); u.fillStyle = 'rgba(8,14,12,0.86)'; u.fillRect(-w / 2, -44, w, 88); u.strokeStyle = '#5aff8a'; u.lineWidth = 3; u.strokeRect(-w / 2, -44, w, 88); u.fillStyle = '#5aff8a'; u.fillRect(-w / 2, -44, w, 18); u.fillStyle = '#06140a'; u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.textBaseline = 'middle'; u.fillText('OBJECTIVE', 0, -35);
  u.font = `${Math.round(Math.min(26, w / 22))}px Silkscreen, monospace`; u.fillStyle = '#ffffff'; u.fillText(bg.icon + '  ' + bg.title, 0, -6); u.font = '12px Silkscreen, monospace'; u.fillStyle = '#c8e8d0'; u.fillText(bg.sub, 0, 22, w - 30); u.restore(); u.globalAlpha = 1;
};
/* ---------------- HUD ---------------- */
Match.prototype.heistObjHTML = function () {
  const hs = this.hs, row = (done, txt, sub) => `<div class="ob ${done ? 'done' : ''}"><i>${done ? '✔' : '◻'}</i><span>${txt}${sub ? `<em>${sub}</em>` : ''}</span></div>`; const S = this.I.spec;
  if (hs.stage === 'flight') return row(false, 'FLY TO THE DROPSHIP', 'Dock at an airlock with no one inside');
  if (hs.stage === 'deck' || hs.stage === 'lift') return hs.deck < 3 ? row(false, DECKS[hs.deck].n + ' · DECK ' + (hs.deck + 1) + '/4', 'Find the lift down') : row(hs.vault, 'OPEN THE VAULT', '') + row(false, 'STEAL THE VAULTCORE', '');
  if (hs.stage === 'boss' || hs.stage === 'bossintro') { const B = this.wyrm; return row(false, 'KILL IT', !B ? '' : B.phase === 1 ? 'Bait its charge into a pillar, then shoot the glowing sacs' : B.phase === 2 ? `Seal the vents: ${S.vents.filter(v => !v.main && v.sealed).length}/3` : 'Finish it!'); }
  if (hs.stage === 'loot') return row(true, 'KILL IT', '') + row(false, 'TAKE THE VAULTCORE', '');
  if (hs.stage === 'escape') return row(false, hs.deck === 3 ? 'EXPRESS LIFT TO THE HANGAR' : 'GET BACK TO YOUR SHUTTLE', hs.core === 'floor' ? '<b style="color:#ff8a7a">Pick the vaultcore back up!</b>' : 'Whoever carries the core can’t shoot');
  return '';
};
Match.prototype.heistHud = function (G) {
  const hs = this.hs, P = this.player, space = ['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(hs.stage), cine = space && hs.stage !== 'flight' || hs.stage === 'bossintro';
  UI.show('#hud', !cine); UI.show('#touch', !cine && Input.usingTouch);
  const ob = $('#objs'); UI.show('#objs', true); const held = this.held(P), low = !space && held && held.kind === 'gun' && (held.mag + (P.ammo[GUNS[held.id].ammo] || 0)) < 45; const h = this.heistObjHTML() + (low ? '<div class="ob"><i style="color:#4af0ff">◆</i><span style="color:#4af0ff">LOW AMMO<em>Grab ammo at a cache (cyan on the minimap — by every lift and in the vault)</em></span></div>' : ''); if (h !== G._obh) { G._obh = h; ob.innerHTML = h; }
  $('#alive').textContent = this.chars.filter(c => c.alive && !c.knocked).length; $('#kills').textContent = P.kills;
  const st = $('#storm'); st.textContent = hs.stage === 'flight' ? 'IN FLIGHT' : hs.stage === 'escape' ? 'ALARM — GET OUT' : hs.stage === 'boss' ? 'KILL IT' : (DECKS[hs.deck] || DECKS[0]).n; st.classList.toggle('red', hs.stage === 'escape' || hs.stage === 'boss');
  UI.show('#nightinfo', false); UI.show('#cmdhint', false); document.body.classList.toggle('heistfly', space); $('#touch').classList.toggle('flight', hs.stage === 'flight'); $('#touch').classList.toggle('pilot', hs.stage === 'flight' && hs.pilot === P.id);
  // minimap: the deck you're on
  const mc = $('#minimap'), g = mc.getContext('2d'), Z = 150; if (mc.width !== Z) { mc.width = Z; mc.height = Z; } g.fillStyle = '#080a10'; g.fillRect(0, 0, Z, Z); if (space) return;
  const I = this.I, d = hs.deck, x0 = 2 + d * HS.DW - 1; if (!this._dmini || this._dmini.d !== d) { const [c, cg] = mkCanvas(HS.DW, HS.H); const img = cg.createImageData(HS.DW, HS.H); for (let y = 0; y < HS.H; y++) for (let x = 0; x < HS.DW; x++) { const tx = x0 + x; const v = I.get(tx, y); const o = (y * HS.DW + x) * 4; const w = v === T_WALL; const col = w ? [20, 22, 30] : I.gt[I.idx(tx, y)] === HG.LIFT ? [200, 160, 40] : [74, 86, 110]; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255; } cg.putImageData(img, 0, 0); this._dmini = { d, c }; }
  const sc = Z / HS.DW; g.imageSmoothingEnabled = false; g.drawImage(this._dmini.c, 0, (Z - HS.H * sc) / 2, Z, HS.H * sc); const X = x => (x / TS - x0) * sc, Y = y => y / TS * sc + (Z - HS.H * sc) / 2;
  if (hs.deck === 3 || hs.stage === 'escape') { const S = I.spec; if (hs.stage === 'escape' && hs.deck === 0) { const p = S.ports[hs.port]; g.fillStyle = '#5aff8a'; g.fillRect(X(p.x) - 3, Y(p.y) - 3, 6, 6); } }
  for (const p of I.spec.ammo) { if (p.x < x0 * TS || p.x > (x0 + HS.DW) * TS) continue; g.fillStyle = p.cd > 0 ? '#2a5a6a' : '#4af0ff'; g.fillRect(X(p.x) - 2, Y(p.y) - 2, 4, 4); }
  for (const m of this.mobs) { if (Math.abs(m.x - P.x) > 300 || Math.abs(m.y - P.y) > 300) continue; g.fillStyle = '#ff4a4a'; g.fillRect(X(m.x) - 1, Y(m.y) - 1, 3, 3); }
  const B = this.wyrm; if (B && !B.hidden && B.st !== 'dead') { g.fillStyle = Math.sin(performance.now() / 120) > 0 ? '#ff1a1a' : '#fff'; g.beginPath(); g.arc(X(B.x), Y(B.y), 4, 0, TAU); g.fill(); }
  for (const c of this.chars) if (c.alive) { g.fillStyle = c === P ? '#fff' : c.teamCol; g.fillRect(X(c.x) - 2, Y(c.y) - 2, 4, 4); }
};

/* ================= online ================= */
Match.prototype.heistSnap = function () {
  const hs = this.hs, S = this.sp, sh = S.ship, R = Math.round, I = this.I;
  const w = { st: hs.stage, t: R1(hs.t), sst: R1(hs.st), v: hs.votes, pl: hs.pilot, dk: hs.deck, pt: hs.port, va: hs.vault ? 1 : 0, lk: hs.lock ? 1 : 0, co: [hs.core, hs.coreBy, R(hs.coreX), R(hs.coreY)], wp: hs.wipes,
    sh: [R(sh.x * 10) / 10, R(sh.y * 10) / 10, R(sh.a * 1000) / 1000, R(sh.vx), R(sh.vy), R1(sh.hp), R1(sh.thr), sh.dock ? sh.dock.k : -1, R1(sh.dockT || 0), sh.dead ? 1 : 0],
    sp: R1(S.spot), sd: S.spotted > 0 ? 1 : 0, bo: S.bolts.map(b => [R(b.x), R(b.y), R(b.vx), R(b.vy)]),
    pil: I.spec.pillars.map(p => p.hp > 0 ? 1 : 0).join(''), ve: I.spec.vents.map(v => v.sealed ? 1 : 0).join(''), cr: this.chars.map(c => c.carry === 'core' ? 1 : 0).join(''),
    mb: this.mobs.map(m => [m.id, MOB_TYPES.indexOf(m.type), R(m.x), R(m.y), MOB_ST.indexOf(m.st), Math.round(clamp(m.hp / m.max, 0, 1) * 100), Math.round(m.ang * 100), R1(m.t), m.flash > 0 ? 1 : 0, 0]),
    ac: this.acid.map(a => [R(a.x), R(a.y), R1(a.life)]), spt: this.spits.map(s => [R(s.x), R(s.y)]) };
  const B = this.wyrm; if (B) w.wy = [B.st, R1(B.t), B.phase, R(B.hp / B.max * 1000), B.hidden ? 1 : 0, B.exposed ? 1 : 0, B.armor ? 1 : 0, R1(B.rear), R(B.ang * 100), R1(B.mand), R1(B.sink || 0), B.segs.map(s => [R(s.x), R(s.y)]), B.flash > 0 ? 1 : 0, B.cAng !== undefined ? R(B.cAng * 100) : 0, B.max];
  return w;
};
Match.prototype.applyHeist = function (w) {
  const hs = this.hs, S = this.sp, sh = S.ship, me = Net.me, I = this.I; const was = hs.stage;
  hs.stage = w.st; if (was !== w.st) { hs.t = 0; if (w.st === 'deck' || w.st === 'escape' || w.st === 'flight') hs.fade = 1.2; } hs.t = w.t; hs.st = w.sst; hs.votes = w.v; hs.pilot = w.pl; hs.deck = w.dk; hs.port = w.pt; hs.vault = !!w.va; hs.lock = !!w.lk; hs.core = w.co[0]; hs.coreBy = w.co[1]; hs.coreX = w.co[2]; hs.coreY = w.co[3]; hs.wipes = w.wp;
  const iPilot = me && hs.pilot === me.id && hs.stage === 'flight'; const q = w.sh;
  if (!iPilot || q[7] >= 0) { sh.tx = q[0]; sh.ty = q[1]; sh.ta = q[2]; sh.vx = q[3]; sh.vy = q[4]; if (Math.hypot(sh.x - q[0], sh.y - q[1]) > 150) { sh.x = q[0]; sh.y = q[1]; sh.a = q[2]; } }
  sh.hp = q[5]; sh.thr = iPilot ? sh.thr : q[6]; sh.dockK = q[7]; sh.dead = q[9];
  S.spot = w.sp; S.spotted = w.sd; S.bolts = w.bo.map(b => ({ x: b[0], y: b[1], vx: b[2], vy: b[3], life: 1 }));
  I.spec.pillars.forEach((p, i) => { const up = w.pil[i] === '1'; if (!up && p.hp > 0) { p.hp = 0; p.solid = 0; } if (up) { p.hp = 1; p.solid = 11; } });
  I.spec.vents.forEach((v, i) => v.sealed = w.ve[i] === '1');
  this.chars.forEach((c, i) => { c.carry = w.cr[i] === '1' ? 'core' : null; });
  const seen = new Set();
  for (const r of w.mb) { seen.add(r[0]); let m = this._mid && this._mid.get(r[0]); if (!m) { const u = this.uid; m = new Mob(this, MOB_TYPES[r[1]], r[2], r[3]); this.uid = u; m.id = r[0]; this.mobs.push(m); (this._mid || (this._mid = new Map())).set(m.id, m); } m.tx = r[2]; m.ty = r[3]; m.st = MOB_ST[r[4]]; m.t = r[7]; m.hp = r[5] / 100 * m.max; m.ang = r[6] / 100; if (r[8]) m.flash = 0.06; }
  for (const m of this.mobs) if (!seen.has(m.id)) { m.alive = false; if (this._mid) this._mid.delete(m.id); } this.mobs = this.mobs.filter(m => m.alive);
  this.acid = w.ac.map(a => ({ x: a[0], y: a[1], life: a[2], r: 20, tick: 1 })); this.spits = w.spt.map(s => ({ x: s[0], y: s[1], t: 0, T: 99 }));
  if (w.wy) { const W = w.wy; let B = this.wyrm; if (!B) { B = this.wyrm = new Wyrm(this, I.spec.vents.find(v => v.main), 1); } if (B.st !== W[0] && W[0] === 'roar') { this.shake(0.6); Sound.play('fw_scream', 1); } B.st = W[0]; B.t = W[1]; B.phase = W[2]; B.max = W[14]; B.hp = W[3] / 1000 * B.max; B.hidden = !!W[4]; B.exposed = !!W[5]; B.armor = !!W[6]; B.rear = W[7]; B.ang = W[8] / 100; B.mand = W[9]; B.sink = W[10]; B.tsegs = W[11]; if (W[12]) B.flash = 0.06; B.cAng = W[13] / 100;
    if (B.hidden !== B._wasHidden && !B.hidden) W[11].forEach((p, i) => { B.segs[i].x = B.segs[i].px = p[0]; B.segs[i].y = B.segs[i].py = p[1]; }); B._wasHidden = B.hidden; } else this.wyrm = null;
};
Match.prototype.heistClient = function (dt, k) {
  const hs = this.hs, S = this.sp, sh = S.ship, me = Net.me; hs.t += dt; hs.st += dt; hs.fade = Math.max(0, hs.fade - dt * 0.9); if (hs.big) hs.big.t -= dt;
  const space = ['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(hs.stage);
  if (space) { if (hs.stage === 'intro1') { const n = Math.floor(clamp((hs.t - 0.3) / 0.07, 0, HEIST_MSG.length)); if (n !== hs.typed) { hs.typed = n; Sound.play('type2', 0.9); } }
    if (hs.stage === 'vote' && k.vote && !this._voted) { this._voted = 1; Net.hostConn && Net.hostConn.send({ t: 'hv' }); Sound.play('ui'); }
    if (me && hs.pilot === me.id && hs.stage === 'flight' && sh.dockK < 0) { this.flyShuttle(dt, k.drive); this.spaceCollide(dt); } else if (sh.tx !== undefined) { const kk = 1 - Math.exp(-dt * 10); sh.x += (sh.tx - sh.x) * kk; sh.y += (sh.ty - sh.y) * kk; sh.a = lerpAng(sh.a, sh.ta, kk); }
    for (const b of S.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; } S.bullets = S.bullets.filter(b => b.life > 0); for (const b of S.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; }
    if (me) { me.x = sh.x; me.y = sh.y; } this.spaceCam(dt); return; }
  this._voted = 0;
  const B = this.wyrm; if (B && B.tsegs) { const kk = 1 - Math.exp(-dt * 14); B.segs.forEach((s, i) => { const p = B.tsegs[i]; if (!p) return; const ox = s.x, oy = s.y; s.x += (p[0] - s.x) * kk; s.y += (p[1] - s.y) * kk; s.px = ox; s.py = oy; }); B.vx = (B.segs[0].x - B.segs[0].px) / Math.max(dt, 1e-3); B.vy = (B.segs[0].y - B.segs[0].py) / Math.max(dt, 1e-3); B.flash -= dt; B.legStep(dt); }
  const kk = 1 - Math.exp(-dt * 12); for (const m of this.mobs) { if (m.tx !== undefined) { const ox = m.x, oy = m.y; m.x += (m.tx - m.x) * kk; m.y += (m.ty - m.y) * kk; m.ph += dt * (2 + Math.hypot(m.x - ox, m.y - oy) / Math.max(dt, 1e-3) * 0.08); m.vx = (m.x - ox) / Math.max(dt, 1e-3); m.vy = (m.y - oy) / Math.max(dt, 1e-3); } m.t += dt; m.flash -= dt; if (m.type === 'drone') m.z = 13 + Math.sin(m.ph * 2) * 2; }
  for (const a of this.acid) a.life -= dt; this.heistDoors(dt); for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
  for (const p of this.I.spec.ammo) if (p.cd > 0) p.cd -= dt;
};
Match.prototype.heistTk = function (c) { const hs = this.hs, sh = this.sp.ship; if (hs.stage !== 'flight' || hs.pilot !== c.id || sh.dockK >= 0) return null; return [Math.round(sh.x * 10) / 10, Math.round(sh.y * 10) / 10, Math.round(sh.a * 1000) / 1000, Math.round(sh.vx), Math.round(sh.vy), Math.round(sh.thr * 10) / 10]; };
// legs need to step on the friend's screen too
Wyrm.prototype.legStep = function (dt) { const vx = this.vx, vy = this.vy; const S = this.segs; const stepping = this.legs.filter(l => l.t >= 0).length; for (const L of this.legs) { const s = S[L.i], f = S[L.i - 1], fa = Math.atan2(f.y - s.y, f.x - s.x), pa = fa + L.s * Math.PI / 2; const rx = s.x + Math.cos(pa) * (s.r + 15) + Math.cos(fa) * 4, ry = s.y + Math.sin(pa) * (s.r + 11) + Math.sin(fa) * 4; if (L.t >= 0) { L.t += dt / 0.13; const k = Math.min(1, L.t); L.fx = lerp(L.ox, L.tx, k); L.fy = lerp(L.oy, L.ty, k); L.lift = Math.sin(k * Math.PI) * 7; if (k >= 1) { L.t = -1; L.lift = 0; } } else if (d2(L.fx, L.fy, rx, ry) > 18 * 18 && stepping < 7) { L.t = 0; L.ox = L.fx; L.oy = L.fy; L.tx = rx + vx * 0.12; L.ty = ry + vy * 0.12; } } };

/* ================= hooks ================= */
(function () {
  const base = Match.prototype.roadBulletHit;
  Match.prototype.roadBulletHit = function (b) {
    if (!this.heist) return base.call(this, b); if (b.mob || !b.owner || b.owner.isMonster) return false;
    for (const m of this.mobs) { if (!m.alive || (b.hit && b.hit.includes(m))) continue; const z = m.type === 'drone' ? (m.z || 13) : 0; if (Math.abs(b.x - m.x) < m.r + 1 + (b.size || 1) && b.y > m.y - m.h - z - 3 && b.y < m.y + 3 - z) { const mul = this.heistShield(m, b); m.hurt(b.dmg * mul, b.owner, 'gun'); if (mul < 1) { Sound.play('clink', 0.6); for (let k = 0; k < 4; k++) this.spawnParticle(b.x, b.y, { vx: rand(-80, 80), vy: rand(-80, 20), life: 0.2, size: 1, col: '#7ac8ff', glow: 1, type: 'spark', drag: 3 }); } if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || []).push(m); return false; } b.life = 0; return true; } }
    const B = this.wyrm; if (B && !B.hidden && B.st !== 'dead' && B.st !== 'dying') { const H = WYRM.H; for (let i = 0; i < B.segs.length; i++) { const s = B.segs[i], zz = H + (B.rear > 0 ? B.rear * Math.max(0, 1 - i / 5) * 20 : 0); if (Math.abs(b.x - s.x) < s.r + 1 && Math.abs(b.y - (s.y - zz)) < s.r * 0.8 + 2) { B.hurt(b.dmg, b.owner, WYRM.weak.includes(i) ? 'weak' : 'body'); this.spawnParticle(b.x, b.y, { vx: rand(-60, 60), vy: rand(-60, 0), life: 0.25, size: 1, col: WYRM.weak.includes(i) && (B.exposed || B.st === 'stun') ? '#ffb347' : '#8aaaa6', glow: 1, type: 'spark', drag: 3 }); if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || []).push(B); return false; } b.life = 0; return true; } } }
    return false;
  };
  const be = Match.prototype.roadExplode; Match.prototype.roadExplode = function (x, y, r, dmg, owner) { if (!this.heist) return be.call(this, x, y, r, dmg, owner); for (const m of this.mobs) { if (!m.alive) continue; const d = Math.sqrt(d2(m.x, m.y, x, y)); if (d < r + m.r) m.hurt(dmg * clamp(1 - d / (r + m.r), 0.35, 1), owner, 'explosion'); } const B = this.wyrm; if (B && !B.hidden) for (let i = 0; i < B.segs.length; i++) { const s = B.segs[i]; if (d2(s.x, s.y, x, y) < (r + s.r) ** 2) { B.hurt(dmg * 0.7, owner, WYRM.weak.includes(i) ? 'weak' : 'body'); break; } } };
  const bd = Mob.prototype.die; Mob.prototype.die = function (by) { const M = this.M; bd.call(this, by); if (M.heist && !M.netClient && MOBS[this.type].heist) { const who = by && by.inv ? by : M.chars.find(c => c.alive); const g = who && (who.inv.filter(s => s && s.kind === 'gun')[0]); const a = g ? GUNS[(M.held(who) && M.held(who).kind === 'gun' ? M.held(who) : g).id].ammo : 'med'; M.dropItem({ kind: 'ammo', id: a, n: AMMO[a].box * (this.type === 'enforcer' ? 3 : 2) }, this.x, this.y, true); if (Math.random() < 0.3) M.dropItem({ kind: 'item', id: pick(['cell', 'patch']), n: 1 }, this.x, this.y, true); } };
  const bd2 = Mob.prototype.die; Mob.prototype.die = function (by) { const M = this.M; bd2.call(this, by); if (M.heist && !M.netClient && !MOBS[this.type].heist && Math.random() < 0.6) { const a = by && by.inv && M.held(by) && M.held(by).kind === 'gun' ? GUNS[M.held(by).id].ammo : 'med'; M.dropItem({ kind: 'ammo', id: a, n: AMMO[a].box }, this.x, this.y, true); } };
  const bdf = Match.prototype.mobDeathFx; Match.prototype.mobDeathFx = function (m) { if (!MOBS[m.type].heist) return bdf.call(this, m); Sound.play('sparkpop', this.vol(m.x, m.y)); Sound.play('boom', this.vol(m.x, m.y) * 0.5); for (let i = 0; i < 22; i++) { const a = rand(TAU); this.spawnParticle(m.x, m.y - m.h / 2, { vx: Math.cos(a) * rand(30, 150), vy: Math.sin(a) * rand(30, 120) - 30, life: rand(0.3, 0.8), size: randi(1, 2), col: pick(['#ffd04a', '#ffffff', '#ff8a3a', '#5a5e6a']), grav: 220, glow: Math.random() < 0.5 ? 1 : 0 }); } this.light(m.x, m.y, 60, '#ffb347', 0.2); this.splat(m.x, m.y, '#1a1c22', 8); };
  const G = Game, baseToggle = G.toggleMap; G.toggleMap = function () { if (this.match && this.match.heist) { UI.toast('No map on a stolen ship — the minimap shows this deck', '#7aff9a'); return; } return baseToggle.call(this); };
  document.addEventListener('click', e => { const el = e.target.closest('#heistvote'); if (!el) return; const m = Game.match; if (!m || !m.heist) return; if (m.netClient) { if (!m._voted) { m._voted = 1; Net.hostConn && Net.hostConn.send({ t: 'hv' }); } } else m.heistVote(m.player); Sound.play('ui'); });
})();
