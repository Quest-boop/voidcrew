'use strict';
/* ===================== VOIDCREW — FACTIONS =====================
   Convicts dumped on a prison planet. Get a role and a kit, gather wood, stone and leaves, build a
   Manufacture Table, craft a Colony Claim, plant it on unowned land and turn it into a fortress
   before night falls — because at night the monsters come out. NPC convicts do all of this too.   */
const FAC = { PLAYERS: 16, NIGHTS: 5, DAY: 210, DUSK: 16, NIGHT: 140, DAWN: 16, REACH: 4.2, MAXFAC: 6 };
FAC.CYCLE = FAC.DAY + FAC.DUSK + FAC.NIGHT + FAC.DAWN;
const FRES = {
  wood: { n: 'Wood', col: '#c08a52', icon: '▮' }, stone: { n: 'Stone', col: '#a8a6b4', icon: '◆' }, leaves: { n: 'Leaves', col: '#6ac85a', icon: '❦' },
  metal: { n: 'Metal', col: '#7ac8ff', icon: '▣' }, food: { n: 'Food', col: '#ff7a5a', icon: '●' }, meat: { n: 'Raw meat', col: '#d84a5a', icon: '◖' }
};
const FBULK = ['wood', 'stone', 'leaves', 'metal'];
const FROLES = {
  builder: { n: 'Builder', icon: '⚒', col: '#ffb347', perks: ['Carries twice as much', 'Builds and repairs 2× faster', 'Walls you build are 25% tougher'], guns: [['smg', 2]], ammo: { light: 150 }, res: { wood: 30, stone: 15 }, tools: ['hammer', 'axe'], items: [['patch', 2]] },
  gatherer: { n: 'Gatherer', icon: '⛏', col: '#6ac85a', perks: ['Harvests 1.8× faster', '+1 extra from every harvest', 'Berry bushes show on your map'], guns: [['pistol', 2]], ammo: { light: 90 }, res: { leaves: 10, food: 6 }, tools: ['axe', 'pick'], items: [['patch', 2]] },
  hunter: { n: 'Hunter', icon: '➶', col: '#ff7a5a', perks: ['Moves 15% faster', '+35% damage to animals and monsters', 'Animals drop extra meat'], guns: [['rifle', 2]], ammo: { med: 180 }, res: { food: 6 }, tools: ['axe'], items: [['patch', 2]] },
  medic: { n: 'Medic', icon: '✚', col: '#ff7ad9', perks: ['Heals allies near you', 'Revives 2× faster', 'Med supplies cost half to craft'], guns: [['smg', 1]], ammo: { light: 150 }, res: { leaves: 12, food: 4 }, tools: ['pick'], items: [['patch', 6], ['medkit', 1]] },
  guardian: { n: 'Guardian', icon: '⛨', col: '#4af0ff', perks: ['Spawns with a shield that slowly recharges', 'Takes 20% less damage', 'Turrets near you fire 50% faster'], guns: [['scatter', 2], ['pistol', 1]], ammo: { shells: 32, light: 60 }, res: { stone: 10 }, tools: ['hammer'], items: [['cell', 3]] }
};
const FROLE_ORDER = ['builder', 'gatherer', 'hunter', 'guardian', 'medic'];
// structures: cost, health, build time (s), whether they block bodies/shots, colony level needed
const FSTRUCT = {
  table: { n: 'Manufacture Table', cost: { wood: 14, stone: 8 }, hp: 260, build: 3, solid: 1, blocksShots: 0, icon: '⚙', cat: 'core', desc: 'Craft tools, ammo, guns — and the Colony Claim' },
  flag: { n: 'Colony Flag', cost: {}, hp: 1200, build: 2, solid: 1, blocksShots: 0, icon: '⚑', cat: 'core', desc: 'Your colony. Upgrade it to grow your land', item: 'claim' },
  wall: { n: 'Wood Wall', cost: { wood: 5 }, hp: 320, build: 1.2, solid: 1, blocksShots: 1, icon: '▥', cat: 'def', desc: 'Keeps monsters out' },
  door: { n: 'Wood Gate', cost: { wood: 8 }, hp: 360, build: 1.8, solid: 1, door: 1, blocksShots: 1, icon: '⊟', cat: 'def', desc: 'Opens for your faction only' },
  spikes: { n: 'Spike Trap', cost: { wood: 4, stone: 2 }, hp: 180, build: 1, solid: 0, icon: '⋀', cat: 'def', desc: 'Hurts and slows anything hostile that steps on it' },
  torch: { n: 'Torch', cost: { wood: 2, leaves: 1 }, hp: 50, build: 0.5, solid: 0, light: 92, icon: '♨', cat: 'util', desc: 'Light in the dark' },
  campfire: { n: 'Campfire', cost: { wood: 6, stone: 5 }, hp: 160, build: 2, solid: 0, light: 135, icon: '♣', cat: 'util', desc: 'Heals your faction nearby · cook raw meat' },
  bed: { n: 'Bed', cost: { wood: 8, leaves: 8 }, hp: 160, build: 2.5, solid: 0, icon: '▭', cat: 'util', desc: 'Your faction respawns here' },
  chest: { n: 'Storage Crate', cost: { wood: 12, stone: 2 }, hp: 260, build: 2, solid: 1, blocksShots: 1, icon: '▤', cat: 'util', desc: 'Shared faction storage' },
  farm: { n: 'Berry Patch', cost: { wood: 4, leaves: 6 }, hp: 90, build: 1.5, solid: 0, icon: '✿', cat: 'util', desc: 'Grows food over time' },
  swall: { n: 'Stone Wall', cost: { stone: 7, wood: 1 }, hp: 950, build: 2.2, solid: 1, blocksShots: 1, icon: '▦', cat: 'def', lvl: 2, desc: 'Three times as tough as wood' },
  sdoor: { n: 'Iron Gate', cost: { stone: 8, metal: 3 }, hp: 950, build: 2.6, solid: 1, door: 1, blocksShots: 1, icon: '⊞', cat: 'def', lvl: 2, desc: 'A gate that holds' },
  turret: { n: 'Sentry Turret', cost: { stone: 12, metal: 8, wood: 4 }, hp: 450, build: 4, solid: 1, blocksShots: 0, icon: '⌖', cat: 'def', lvl: 2, light: 40, range: 150, desc: 'Shoots monsters and intruders on its own' },
  lamp: { n: 'Floodlight', cost: { stone: 4, metal: 2, wood: 2 }, hp: 200, build: 1.5, solid: 1, blocksShots: 0, light: 190, icon: '☀', cat: 'util', lvl: 2, desc: 'Lights up a big area' },
  cannon: { n: 'Mortar', cost: { stone: 20, metal: 16, wood: 6 }, hp: 650, build: 5, solid: 1, blocksShots: 0, icon: '◉', cat: 'def', lvl: 3, range: 250, desc: 'Long-range artillery · splash damage' }
};
const FBUILD_ORDER = ['table', 'wall', 'door', 'spikes', 'torch', 'campfire', 'bed', 'chest', 'farm', 'swall', 'sdoor', 'turret', 'lamp', 'cannon'];
const FCOLONY = [null, { r: 11, hp: 1200 }, { r: 15, hp: 1800, cost: { wood: 50, stone: 50, leaves: 20, metal: 6 } }, { r: 19, hp: 2600, cost: { wood: 60, stone: 110, metal: 24 } }];
// the Manufacture Table's recipes
const FRECIPES = [
  { id: 'claim', n: 'Colony Claim', cost: { wood: 25, stone: 20, leaves: 15 }, desc: 'Plant it on unowned land to found a colony', icon: '⚑' },
  { id: 'axe', n: 'Axe', cost: { wood: 6, stone: 4 }, desc: 'Chop trees 1.8× faster', icon: '🪓', tool: 1 },
  { id: 'pick', n: 'Pickaxe', cost: { wood: 6, stone: 6 }, desc: 'Mine rock and ore 1.8× faster', icon: '⛏', tool: 1 },
  { id: 'hammer', n: 'Hammer', cost: { wood: 8, stone: 4 }, desc: 'Build and repair 1.5× faster', icon: '⚒', tool: 1 },
  { id: 'a_light', n: 'Light cells ×30', cost: { stone: 4, metal: 1 }, ammo: ['light', 30], icon: '▪' },
  { id: 'a_med', n: 'Pulse cells ×30', cost: { stone: 4, metal: 2 }, ammo: ['med', 30], icon: '▪' },
  { id: 'a_shells', n: 'Shells ×8', cost: { stone: 3, metal: 2 }, ammo: ['shells', 8], icon: '▪' },
  { id: 'patch', n: 'Nano Patch ×2', cost: { leaves: 6 }, item: ['patch', 2], med: 1, icon: '✚' },
  { id: 'medkit', n: 'Med Kit', cost: { leaves: 14, metal: 2 }, item: ['medkit', 1], med: 1, icon: '✚' },
  { id: 'cell', n: 'Shield Cell', cost: { metal: 3, leaves: 2 }, item: ['cell', 1], icon: '◆' },
  { id: 'nade', n: 'Plasma Grenade', cost: { stone: 4, metal: 3 }, item: ['nade', 1], icon: '◉' },
  { id: 'g_pistol', n: 'Plasma Pistol', cost: { wood: 6, stone: 6, metal: 3 }, gun: 'pistol', icon: '⌐' },
  { id: 'g_smg', n: 'Ion SMG', cost: { wood: 6, metal: 10 }, gun: 'smg', icon: '⌐' },
  { id: 'g_rifle', n: 'Pulse Rifle', cost: { wood: 8, stone: 6, metal: 14 }, gun: 'rifle', icon: '⌐' },
  { id: 'g_scatter', n: 'Scatter Cannon', cost: { wood: 10, metal: 12 }, gun: 'scatter', icon: '⌐' }
];
const FAC_NAMES = ['Rust Saints', 'Iron Debt', 'The Unpardoned', 'Gravel Kings', 'Sunless Few', 'Ninth Cell', 'Ashborn', 'The Lifers', 'Cold Ledger', 'Blackwater Lot', 'Night Shift', 'Burnt Orchard', 'The Parolees', 'Hollow Crown', 'Stone Choir', 'Last Bell'];
const FAC_COLS = ['#4af0ff', '#ff7ad9', '#ffd04a', '#5aff8a', '#ff8a3a', '#b48aff', '#ff4a5a', '#3a8aff', '#c8ff5a', '#ffffff', '#ffb3c8', '#4affc8', '#ffe08a', '#8aa4ff', '#ff6ac8', '#a8ff8a'];

/* ================= setup ================= */
Match.prototype.initFac = function () {
  const I = this.I, R = mkRng(this.seed + 77); this.phase = 'play'; this.storm.state = 'idle'; this.supplyAt = []; this.ship.k = 1;
  this.mobs = []; this.animals = []; this.cues = []; this.flares = []; this.rings = []; this.fsl = []; this.fsById = new Map(); this.crates = []; this.invites = []; this.shells = [];
  this.fx = { stage: 'drop', t: 0, clock: 18, night: 0, nightOn: false, fade: 1, big: null, sid: 1, lastFacId: 0, mobT: 0, animT: 0, caveT: 0, dirty: new Set(), nodeDirty: [], score: {} };
  // factions: the human party is one faction; everyone else starts on their own
  const humans = this.chars.filter(c => c.isPlayer || c.remote || c.human || (c.team === this.chars[0].team));
  const t0 = this.chars[0].team; this.teams = []; let fi = 0;
  const mkFac = (members, name) => { const T = { id: fi, members, place: 0, out: false, fac: true, name: name || FAC_NAMES[fi % FAC_NAMES.length], col: FAC_COLS[fi % FAC_COLS.length], colony: null, stash: { wood: 0, stone: 0, leaves: 0, metal: 0, food: 0, meat: 0 }, plan: null }; fi++; for (const c of members) { c.team = T; c.teamCol = T.col; } this.teams.push(T); return T; };
  mkFac(t0.members.slice(), FAC_NAMES[0]);
  for (const c of this.chars) if (c.team === t0 && !this.teams[0].members.includes(c)) this.teams[0].members.push(c);
  for (const c of this.chars) if (!this.teams[0].members.includes(c)) mkFac([c]);
  this.fx.lastFacId = fi;
  // drop zones: the party lands together in open meadow, everyone else scattered over the planet
  const spots = [], far = (x, y, d) => spots.every(s => d2(s.x, s.y, x, y) > d * d);
  const open = (x, y) => { if (I.gt[I.idx(x, y)] === FG.FOREST || I.gt[I.idx(x, y)] === FG.SAND) return false; for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) if (I.get(x + ox, y + oy) !== T_FLOOR || I.cave[I.idx(x + ox, y + oy)] >= 0 || I.nodeAt(x + ox, y + oy)) return false; return true; };
  for (const T of this.teams) { let p = null; for (let k = 0; k < 300 && !p; k++) { const q = I.randomLandPoint(R, open); if (far(q.x, q.y, k < 200 ? 520 : 260)) p = q; } p = p || I.randomLandPoint(R); spots.push(p); T.drop = p;
    T.members.forEach((c, i) => { const a = i / Math.max(1, T.members.length) * TAU; const q = this.freeSpot(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 10); c.x = q.x; c.y = q.y; c.state = 'fall'; c.z = 230 + i * 24 + R() * 30; c.hidden = false; c.vx = c.vy = 0;
      c.inv = [null, null, null, null, null]; for (const a2 in c.ammo) c.ammo[a2] = 0; c.res = { wood: 0, stone: 0, leaves: 0, metal: 0, food: 0, meat: 0 }; c.tools = {}; c.role = null; c.hunger = 100; c.claims = 0; c.respT = 0; c.facJoinT = 0; }); }
  for (const c of this.chars) if (c.bot) FacBrain.init(c, this);
  const P = this.player; this.cam.x = P.x; this.cam.y = P.y;
  // the prison transport that flies over the party
  const pd = this.teams[0].drop, ang = R() * TAU; this.fx.ship = { x: pd.x - Math.cos(ang) * 600, y: pd.y - Math.sin(ang) * 600 - 80, vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420, a: ang };
  Music.setMood('hub');
};
/* ================= the frame ================= */
Match.prototype.updateFac = function (dt) { this.I.budget = 4;
  this.t += dt; const fx = this.fx; fx.t += dt; fx.fade = Math.max(0, fx.fade - dt * 0.8); if (fx.big) fx.big.t -= dt;
  for (const f of this.feed) f.t -= dt;
  this.updateFx(dt);
  if (this.hitstop > 0) { this.hitstop -= dt; this.updateCamera(dt); return; }
  this.facStory(dt);
  if (fx.stage !== 'end') this.facClock(dt);
  const freeze = fx.stage === 'end';
  for (const c of this.chars) {
    if (!c.alive) { if (!this.netClient) this.facRespawnTick(c, dt); continue; }
    let k = freeze ? {} : c.isPlayer ? FacCtl.read(c, this, dt) : c.remote ? Net.inputFor(c, this) : c.bot ? FacBrain.think(c, this, dt) : {};
    this.facCharTick(c, k, dt);
    this.I.mover = c; this.updateChar(c, k, dt); this.I.mover = null;
    if (c.remote) Net.follow(c, this);
  }
  this.separate();
  this.updateBullets(dt); this.updateNades(dt); this.updateRockets(dt); this.updateLoot(dt); this.updateShells(dt);
  this.facStructTick(dt); this.facNodesTick(dt); this.facCrates(dt);
  this.facSpawner(dt);
  for (const m of this.mobs) if (m.alive) { this.I.mover = m; this.updateMob(m, dt); this.I.mover = null; }
  this.mobs = this.mobs.filter(m => m.alive); this.mobSeparate();
  for (const a of this.animals) if (a.alive) this.updateAnimal(a, dt); this.animals = this.animals.filter(a => a.alive || a.deadT < 6);
  for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
  this.sounds = this.sounds.filter(s => this.t - s.t < 2.5);
  this.updateCamera(dt);
  if (Net.role === 'host' && Net.m === this) Net.hostTick(dt);
  const f = this.focus; let n = 0; if (f) for (const m of this.mobs) if (d2(m.x, m.y, f.x, f.y) < 260 * 260) n++; Music.intensity = lerp(Music.intensity, clamp(n / 5 + (fx.nightOn ? 0.35 : 0), 0, 1), dt);
};
// the opening: the transport drops you, the pilot sneers, a crate parachutes in
Match.prototype.facStory = function (dt) {
  const fx = this.fx, s = fx.ship;
  if (s) { s.x += s.vx * dt; s.y += s.vy * dt; if (fx.t > 5) fx.ship = null; }
  if (fx.stage === 'drop') {
    if (fx.t > 0.6 && !fx.said) { fx.said = 1; fx.line = { txt: 'This is for your crime scum!', t: 0 }; Sound.play('call', 1); Sound.play('whoosh', 0.8); }
    if (fx.line) fx.line.t += dt;
    if (this.chars.every(c => !c.alive || c.state !== 'fall') && fx.t > 2) { fx.stage = 'crate'; fx.t = 0; if (!this.netClient) for (const T of this.teams) this.facDropCrate(T); }
  } else if (fx.stage === 'crate') { if (fx.line) fx.line.t += dt; if (fx.t > 5) { fx.stage = 'play'; fx.t = 0; } }
};
Match.prototype.facDropCrate = function (T) { const c0 = T.members.find(c => c.alive) || T.members[0]; if (!c0) return; const q = this.freeSpot(c0.x + 26, c0.y + 6); const cr = { id: this.uid++, x: q.x, y: q.y, z: 260, fac: T.id, open: false, landed: false }; this.crates.push(cr); this.nev({ t: 'fcr', c: [cr.id, Math.round(cr.x), Math.round(cr.y), T.id] }); };
Match.prototype.facCrates = function (dt) { for (const cr of this.crates) { if (cr.landed) continue; cr.z = Math.max(0, cr.z - 120 * dt); if (cr.z === 0) { cr.landed = true; Sound.play('thump', this.vol(cr.x, cr.y) + 0.2); this.shake(0.25, cr.x, cr.y); for (let i = 0; i < 14; i++) this.spawnParticle(cr.x + rand(-8, 8), cr.y, { vx: rand(-60, 60), vy: rand(-30, 10), life: 0.6, size: 2, col: '#c8b8a0', type: 'smoke', drag: 3 }); } } };
// opening the crate hands every faction member nearby a role and the kit for it
Match.prototype.facOpenCrate = function (cr, opener) {
  if (cr.open) return; cr.open = true; this.nev({ t: 'fco', i: cr.id }); Sound.play('reload', 1); Sound.play('pickup', 0.8);
  const T = this.teams[cr.fac]; if (!T) return; const taken = new Set(T.members.filter(c => c.role).map(c => c.role));
  for (const c of T.members) { if (!c.alive || c.role) continue; let role = FROLE_ORDER.find(r => !taken.has(r)) || FROLE_ORDER[(this.uid + c.id) % 5]; if (c.bot && c.brain && c.brain.pref && !taken.has(c.brain.pref)) role = c.brain.pref; taken.add(role); this.facGiveRole(c, role); }
};
Match.prototype.facGiveRole = function (c, role) {
  const R = FROLES[role]; c.role = role; c.tools = {}; for (const t of R.tools) c.tools[t] = 1;
  let si = 0; c.inv = [null, null, null, null, null];
  for (const [id, rar] of R.guns) c.inv[si++] = { kind: 'gun', id, rar, mag: GUNS[id].mag, att: {} };
  for (const [id, n] of R.items) if (si < 5) c.inv[si++] = { kind: 'item', id, n };
  for (const a in R.ammo) c.ammo[a] = (c.ammo[a] || 0) + R.ammo[a];
  for (const r in R.res) c.res[r] = (c.res[r] || 0) + R.res[r];
  if (role === 'guardian') c.shield = 50; c.sel = 0;
  this.nev({ t: 'frl', i: c.id, r: role });
  if (c.isPlayer) this.facRoleCard(role); else if (c.remote) Net.evTo(c, { t: 'frc', r: role });
};
Match.prototype.facRoleCard = function (role) { this.fx.roleCard = { role, t: 6 }; Sound.play('levelup', 0.9); };

/* ================= time of day ================= */
Match.prototype.facPhase = function () { const c = this.fx.clock % FAC.CYCLE; if (c < FAC.DAY) return { p: 'day', k: c / FAC.DAY }; if (c < FAC.DAY + FAC.DUSK) return { p: 'dusk', k: (c - FAC.DAY) / FAC.DUSK }; if (c < FAC.DAY + FAC.DUSK + FAC.NIGHT) return { p: 'night', k: (c - FAC.DAY - FAC.DUSK) / FAC.NIGHT }; return { p: 'dawn', k: (c - FAC.DAY - FAC.DUSK - FAC.NIGHT) / FAC.DAWN }; };
// 0 = bright noon … 1 = full dark
Match.prototype.facDark = function () { const ph = this.facPhase(); return ph.p === 'day' ? 0 : ph.p === 'dusk' ? ph.k : ph.p === 'night' ? 1 : 1 - ph.k; };
Match.prototype.facClock = function (dt) {
  const fx = this.fx; if (fx.stage !== 'play' && fx.stage !== 'crate') return; fx.clock += dt; const ph = this.facPhase();
  const nightOn = ph.p === 'night' || ph.p === 'dusk' && ph.k > 0.6; const cyc = Math.floor(fx.clock / FAC.CYCLE);
  if (ph.p === 'dusk' && !fx.warned && !this.netClient) { fx.warned = cyc + 1; this.tellAll('banner', [fx.night + 1 === FAC.NIGHTS ? 'THE LAST NIGHT IS COMING' : 'NIGHT IS COMING', 'Get behind your walls — the monsters come out in the dark', '#ff8a3a', 3.5]); Sound.play('alarm', 0.6); }
  if (nightOn && !fx.nightOn) { fx.nightOn = true; fx.night = cyc + 1; fx.mobT = 2; Music.setMood('ember'); Sound.play('howl', 0.8); if (!this.netClient) this.tellAll('toast', [fx.night === FAC.NIGHTS ? 'BLOOD MOON — survive until dawn' : `Night ${fx.night} of ${FAC.NIGHTS}`, '#ff3a3a']); }
  if (!nightOn && fx.nightOn) { fx.nightOn = false; fx.warned = 0; Music.setMood('hub'); if (!this.netClient) { this.tellAll('banner', [`DAWN · NIGHT ${fx.night} SURVIVED`, fx.night >= FAC.NIGHTS ? 'You made it.' : 'The monsters flee the light', '#ffd04a', 3]); for (const m of this.mobs) if (m.night) m.flee = true; } if (fx.night >= FAC.NIGHTS && !this.netClient) this.facEnd(); }
};

/* ================= per-character upkeep: hunger, role perks, auto-eat ================= */
Match.prototype.facCap = function (c) { return c.role === 'builder' ? 160 : 80; };
Match.prototype.facLoad = function (c) { let n = 0; for (const r of FBULK) n += c.res[r] || 0; return n; };
Match.prototype.facAdd = function (c, r, n) { if (FBULK.includes(r)) { const room = Math.max(0, this.facCap(c) - this.facLoad(c)); n = Math.min(n, room); } else n = Math.min(n, 40 - (c.res[r] || 0)); if (n <= 0) return 0; c.res[r] = (c.res[r] || 0) + n; if (c.isPlayer) this.text(c.x + rand(-4, 4), c.y - 26, '+' + n + ' ' + FRES[r].n.toLowerCase(), FRES[r].col); else if (c.remote) Net.evTo(c, { t: 'tx', x: Math.round(c.x), y: Math.round(c.y - 26), s: '+' + n + ' ' + FRES[r].n.toLowerCase(), c: FRES[r].col }); return n; };
Match.prototype.facHas = function (c, cost, mul) { for (const r in cost) if ((c.res[r] || 0) < Math.ceil(cost[r] * (mul || 1))) return false; return true; };
Match.prototype.facPay = function (c, cost, mul) { if (!this.facHas(c, cost, mul)) return false; for (const r in cost) c.res[r] -= Math.ceil(cost[r] * (mul || 1)); return true; };
Match.prototype.facCharTick = function (c, k, dt) {
  if (this.netClient) return; if (this.fx.stage === 'drop') return;
  c.hunger = Math.max(0, (c.hunger === undefined ? 100 : c.hunger) - dt * 100 / 330);
  if (c.hunger < 55) { if (c.res.food > 0) { c.res.food--; c.hunger = Math.min(100, c.hunger + 22); this.facEatFx(c); } else if (c.hunger < 25 && c.res.meat > 0) { c.res.meat--; c.hunger = Math.min(100, c.hunger + 10); this.facEatFx(c); } }
  if (c.hunger <= 0 && !c.knocked) { c.starveT = (c.starveT || 0) + dt; if (c.starveT > 2) { c.starveT = 0; this.damage(c, 3, null, 'storm'); if (c.isPlayer) UI.toast('You are starving — find berries or hunt', '#ff8a5a'); } }
  if (c.role === 'guardian' && this.t - c.lastHurt > 6 && c.shield < 50) c.shield = Math.min(50, c.shield + 4 * dt);
  if (c.role === 'medic' && !c.knocked) { c.medT = (c.medT || 0) - dt; if (c.medT <= 0) { c.medT = 1; for (const m of c.team.members) if (m.alive && !m.knocked && m.hp < 100 && d2(m.x, m.y, c.x, c.y) < 70 * 70) { m.hp = Math.min(100, m.hp + 2); if (Math.random() < 0.5) this.spawnParticle(m.x + rand(-4, 4), m.y - 12, { vy: -20, life: 0.5, size: 1, col: '#ff7ad9', glow: 1 }); } } }
  // spikes and campfires under your feet
  const s = this.I.sAt(Math.floor(c.x / TS), Math.floor(c.y / TS)); if (s && s.done && s.type === 'spikes' && s.fac !== c.team.id) { k.sprint = false; c.vx *= 0.9; c.vy *= 0.9; c.spikeT = (c.spikeT || 0) - dt; if (c.spikeT <= 0) { c.spikeT = 0.5; this.damage(c, 8, null, 'spikes'); this.facHurtStruct(s, 6, null); } }
};
Match.prototype.facEatFx = function (c) { if (c === this.focus) Sound.play('pickup', 0.5); for (let i = 0; i < 4; i++) this.spawnParticle(c.x + rand(-3, 3), c.y - 14, { vy: -25, life: 0.5, size: 1, col: '#ffd04a', glow: 1 }); };

/* ================= harvesting, building, crafting: all through the usual hold-E ================= */
Match.prototype.facHarvestTime = function (c, n) {
  const base = { tree: 1.6, rock: 1.8, bush: 0.8, ore: 2.3 }[n.type] || 1.5; let m = 1;
  if (n.type === 'tree' && c.tools.axe) m *= 1.8; if ((n.type === 'rock' || n.type === 'ore') && c.tools.pick) m *= 1.8; if (n.type === 'ore' && !c.tools.pick) m *= 0.5; if (c.role === 'gatherer') m *= 1.8;
  return base / m;
};
Match.prototype.facBuildMul = function (c) { return (c.role === 'builder' ? 2 : 1) * (c.tools.hammer ? 1.5 : 1); };
Match.prototype.facInteractables = function (c, out) {
  if (this.fx.stage === 'drop' || c.state !== 'ground') return; const I = this.I, near = (x, y, r) => d2(c.x, c.y, x, y) < r * r;
  for (const cr of this.crates) if (cr.landed && !cr.open && cr.fac === c.team.id && near(cr.x, cr.y, 24)) out.push({ type: 'crate', fac: 1, p: cr, x: cr.x, y: cr.y, hold: 0.8, d: -200, label: 'Open the supply crate' });
  for (const n of I.nodesNear(c.x, c.y, 26)) { if (n.hp <= 0) continue; const lbl = { tree: 'Chop the tree', rock: 'Mine the rock', bush: n.berry ? 'Pick berries & leaves' : 'Gather leaves', ore: 'Mine the ore' }[n.type]; out.push({ type: 'node', fac: 1, p: n, x: n.x, y: n.y, hold: this.facHarvestTime(c, n), d: d2(c.x, c.y, n.x, n.y), label: lbl }); }
  const tx = Math.floor(c.x / TS), ty = Math.floor(c.y / TS);
  for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const s = I.sAt(tx + ox, ty + oy); if (!s || s.dead || !near(s.x, s.y, 26)) continue; const own = s.fac === c.team.id, d = d2(c.x, c.y, s.x, s.y);
    if (!s.done) { if (own) out.push({ type: 'build', fac: 1, p: s, x: s.x, y: s.y, hold: FSTRUCT[s.type].build * (1 - s.prog) / this.facBuildMul(c) + 0.05, d: d - 60, label: 'Build the ' + FSTRUCT[s.type].n.toLowerCase(), cont: 1 }); continue; }
    if (!own) continue;
    if (s.hp < s.max * 0.92 && !this.fx.nightOn || s.hp < s.max * 0.6) { const c1 = this.facRepairCost(s); if (this.facHas(c, c1)) out.push({ type: 'repair', fac: 1, p: s, x: s.x, y: s.y, hold: 1.2 / this.facBuildMul(c), d: d - 20, label: 'Repair (' + this.facCostTxt(c1) + ')' }); }
    if (s.type === 'table') out.push({ type: 'table', fac: 1, p: s, x: s.x, y: s.y, hold: 0.01, inst: 1, d: d - 40, label: 'Use the Manufacture Table' });
    if (s.type === 'flag') out.push({ type: 'flag', fac: 1, p: s, x: s.x, y: s.y, hold: 0.01, inst: 1, d: d - 40, label: 'Colony (level ' + s.lvl + ')' });
    if (s.type === 'chest') out.push({ type: 'chest', fac: 1, p: s, x: s.x, y: s.y, hold: 0.01, inst: 1, d: d - 40, label: 'Storage' });
    if (s.type === 'campfire' && c.res.meat > 0) out.push({ type: 'cook', fac: 1, p: s, x: s.x, y: s.y, hold: 1.5, d: d - 50, label: `Cook ${c.res.meat} raw meat` });
    if (s.type === 'farm' && s.grown >= 1) out.push({ type: 'farm', fac: 1, p: s, x: s.x, y: s.y, hold: 0.8, d: d - 50, label: 'Pick berries' });
  }
  // invite: someone from another faction standing near you
  if (c.team.members.length < FAC.MAXFAC) for (const o of this.chars) { if (o === c || !o.alive || o.knocked || o.team === c.team || !near(o.x, o.y, 22) || o.state !== 'ground') continue; if (this.invites.some(v => v.from === c && v.to === o)) continue; out.push({ type: 'invite', fac: 1, p: o, x: o.x, y: o.y, hold: 0.35, d: d2(c.x, c.y, o.x, o.y) + 30, label: `Invite ${o.name} to ${c.team.name}` }); }
};
Match.prototype.facHold = function (c, tgt, k, dt) {
  if (tgt.inst) { if (k.usePressed) { if (c.isPlayer) this.facOpenUI(tgt.type, tgt.p); else if (c.remote) Net.evTo(c, { t: 'fui', k: tgt.type, s: tgt.p.id }); } return true; }
  if (tgt.type === 'build' && k.use) { const s = tgt.p; s.prog = Math.min(1, s.prog + dt / FSTRUCT[s.type].build * this.facBuildMul(c)); s.by = c.id; this.fx.dirty.add(s); if (Math.random() < 0.25) { this.spawnParticle(s.x + rand(-7, 7), s.y - rand(0, 14), { vx: rand(-40, 40), vy: rand(-60, -10), life: 0.35, size: 1, col: '#ffd04a', glow: 1, type: 'spark', grav: 160 }); } c.buildSnd = (c.buildSnd || 0) - dt; if (c.buildSnd <= 0) { c.buildSnd = 0.32; Sound.play('ratchet', this.vol(s.x, s.y) * 0.5); } c.useT = 0; if (s.prog >= 1) this.facFinish(s, c); return true; }
  return false;
};
Match.prototype.facComplete = function (c, tgt) {
  const p = tgt.p;
  switch (tgt.type) {
    case 'crate': this.facOpenCrate(p, c); return;
    case 'node': this.facHarvest(c, p); return;
    case 'repair': { const cost = this.facRepairCost(p); if (!this.facPay(c, cost)) return; p.hp = Math.min(p.max, p.hp + p.max * 0.35); this.fx.dirty.add(p); Sound.play('ratchet', this.vol(p.x, p.y)); return; }
    case 'cook': { const n = c.res.meat; c.res.meat = 0; const got = this.facAdd(c, 'food', n * 2); Sound.play('fizz', this.vol(p.x, p.y)); if (c.isPlayer) UI.toast(`Cooked ${n} meat → ${got} food`, '#ffb347'); return; }
    case 'farm': { if (p.grown < 1) return; p.grown = 0; this.fx.dirty.add(p); this.facAdd(c, 'food', 4); Sound.play('pickup', this.vol(p.x, p.y)); return; }
    case 'invite': this.facInvite(c, p); return;
  }
};
Match.prototype.facRepairCost = function (s) { const D = FSTRUCT[s.type], k = (1 - s.hp / s.max) * 0.5, out = {}; for (const r in D.cost) out[r] = Math.max(1, Math.ceil(D.cost[r] * k)); if (!Object.keys(out).length) out.wood = 4; return out; };
Match.prototype.facCostTxt = function (cost) { return Object.keys(cost).map(r => cost[r] + ' ' + FRES[r].n.toLowerCase()).join(', '); };
Match.prototype.facHarvest = function (c, n) {
  if (n.hp <= 0) return; n.hp--; const extra = c.role === 'gatherer' ? 1 : 0; const v = this.vol(n.x, n.y);
  if (n.type === 'tree') { this.facAdd(c, 'wood', 4 + extra); if (Math.random() < 0.65) this.facAdd(c, 'leaves', 1 + extra); Sound.play('thump', v * 0.7); n.shake = 0.3; for (let i = 0; i < 8; i++) this.spawnParticle(n.x + rand(-10, 10), n.y - rand(16, 34), { vx: rand(-20, 20), vy: rand(-10, 30), life: 1, size: 1, col: pick(['#4e9a4c', '#6ac85a', '#2e6a3a']), grav: 40, drag: 1 }); }
  else if (n.type === 'rock') { this.facAdd(c, 'stone', 4 + extra); Sound.play('crack', v * 0.6); for (let i = 0; i < 8; i++) this.spawnParticle(n.x + rand(-6, 6), n.y - 6, { vx: rand(-60, 60), vy: rand(-80, -10), life: 0.5, size: 1, col: '#a8a6b4', grav: 220 }); }
  else if (n.type === 'ore') { this.facAdd(c, 'metal', 2 + extra); this.facAdd(c, 'stone', 1); Sound.play('crack', v * 0.6); for (let i = 0; i < 8; i++) this.spawnParticle(n.x + rand(-6, 6), n.y - 6, { vx: rand(-60, 60), vy: rand(-80, -10), life: 0.5, size: 1, col: '#7ac8ff', glow: 1, grav: 220 }); }
  else if (n.type === 'bush') { this.facAdd(c, 'leaves', 3 + extra); if (n.berry) this.facAdd(c, 'food', 2 + extra); Sound.play('pickup', v * 0.5); }
  if (n.hp <= 0) { n.regrow = { tree: 150, rock: 200, ore: 260, bush: 80 }[n.type]; if (n.type === 'tree') { Sound.play('crack', v); this.shake(0.15, n.x, n.y); n.fallT = 0; n.fallDir = c.x < n.x ? 1 : -1; } }
  this.fx.nodeDirty.push(n);
};
Match.prototype.facNodesTick = function (dt) {
  if (this.netClient) return; const fx = this.fx; fx.regT = (fx.regT || 0) - dt; if (fx.regT > 0) return; fx.regT = 1;
  for (const n of this.I.props) { if (n.hp > 0 || !n.regrow) continue; n.regrow -= 1; if (n.regrow <= 0) { const tx = n.tx, ty = n.ty; if (this.I.sAt(tx, ty) || this.chars.some(c => c.alive && d2(c.x, c.y, n.x, n.y) < 20 * 20)) { n.regrow = 10; continue; } n.hp = n.max; n.regrow = 0; fx.nodeDirty.push(n); } }
};

/* ================= structures ================= */
Match.prototype.facCanPlace = function (c, type, tx, ty) {
  const I = this.I, D = FSTRUCT[type]; if (!D) return 'Unknown';
  if (!I.in(tx, ty) || I.get(tx, ty) !== T_FLOOR) return 'Can\'t build here';
  if (Math.hypot(I.tx(tx) - c.x, I.tx(ty) - c.y) > FAC.REACH * TS + 8) return 'Too far away';
  if (I.sAt(tx, ty)) return 'Something is already here'; const n = I.nodeAt(tx, ty); if (n && n.hp > 0) return 'Clear the ' + (n.type === 'tree' ? 'tree' : n.type === 'bush' ? 'bush' : 'rock') + ' first';
  const own = this.facColonyAt(I.tx(tx), I.tx(ty));
  if (own && own.fac !== c.team.id) return 'That land belongs to ' + this.teams[own.fac].name;
  if (D.lvl) { const col = c.team.colony && this.fsById.get(c.team.colony); if (!col) return 'Needs a colony (level ' + D.lvl + ')'; if (col.lvl < D.lvl) return 'Upgrade your colony to level ' + D.lvl; }
  if (type === 'flag') { if (I.inCave(I.tx(tx), I.tx(ty))) return 'You can\'t claim a cave'; if (c.team.colony) return 'Your faction already has a colony'; for (const s of this.fsl) if (s.type === 'flag' && !s.dead && Math.hypot(s.x - I.tx(tx), s.y - I.tx(ty)) < (FCOLONY[s.lvl].r + FCOLONY[1].r + 3) * TS) return 'Too close to ' + this.teams[s.fac].name + '\'s colony'; }
  if (D.solid) { const px = I.tx(tx), py = I.tx(ty); for (const o of this.chars) if (o.alive && Math.abs(o.x - px) < 12 && Math.abs(o.y - py) < 12) return 'Someone is standing there'; for (const m of this.mobs) if (Math.abs(m.x - px) < 12 && Math.abs(m.y - py) < 12) return 'Something is in the way'; }
  if (type === 'flag') { if (!(c.claims > 0)) return 'Craft a Colony Claim at a Manufacture Table'; }
  else if (!this.facHas(c, D.cost)) return 'Need ' + this.facCostTxt(D.cost);
  return null;
};
Match.prototype.facPlace = function (c, type, tx, ty) {
  if (this.netClient) { Net.hostConn && Net.hostConn.send({ t: 'fbp', y: type, x: tx, z: ty }); return true; }
  const why = this.facCanPlace(c, type, tx, ty); if (why) { this.tell(c, 'toast', [why, '#ff8a7a']); return false; }
  if (type === 'flag') c.claims--; else this.facPay(c, FSTRUCT[type].cost);
  const s = this.facAddStruct(type, tx, ty, c.team.id, 0); s.by = c.id; Sound.play('place', this.vol(s.x, s.y) + 0.2); Sound.play('ui', this.vol(s.x, s.y) * 0.5);
  if (type === 'torch' || type === 'spikes') this.facFinish(s, c);
  return s;
};
Match.prototype.facAddStruct = function (type, tx, ty, fac, prog, id) {
  const D = FSTRUCT[type], s = { id: id || this.fx.sid++, type, tx, ty, x: this.I.tx(tx), y: this.I.tx(ty), fac, hp: D.hp, max: D.hp, prog: prog || 0, done: false, dead: false, cd: rand(1), lvl: type === 'flag' ? 1 : 0, grown: 0, ang: rand(TAU), flash: 0 };
  if (id && id >= this.fx.sid) this.fx.sid = id + 1;
  this.fsl.push(s); this.fsById.set(s.id, s); this.I.sg.set(this.I.idx(tx, ty), s); if (!this.netClient) this.nev({ t: 'fs+', s: [s.id, type, tx, ty, fac, Math.round(s.prog * 100)] });
  if (prog >= 1) this.facFinish(s, null, true); return s;
};
Match.prototype.facFinish = function (s, c, quiet) {
  s.prog = 1; s.done = true; const D = FSTRUCT[s.type]; const tough = c && c.role === 'builder' && (s.type === 'wall' || s.type === 'swall' || s.type === 'door' || s.type === 'sdoor') ? 1.25 : 1;
  s.max = Math.round((s.type === 'flag' ? FCOLONY[s.lvl].hp : D.hp) * tough); s.hp = s.max; this.fx.dirty.add(s);
  if (D.solid) for (const o of this.chars.concat(this.mobs)) if (o.alive && Math.abs(o.x - s.x) < 9 + o.r && Math.abs(o.y - s.y) < 9 + o.r) { const q = this.freeSpot(o.x, o.y); o.x = q.x; o.y = q.y; }
  if (s.type === 'flag') { const T = this.teams[s.fac]; T.colony = s.id; if (!quiet && !this.netClient) { this.tellAll('toast', [`${T.name} founded a colony`, T.col]); if (c && c.isPlayer) UI.banner('COLONY FOUNDED', 'This land is yours. Build walls before night.', T.col, 3); else if (c && c.remote) this.tell(c, 'banner', ['COLONY FOUNDED', 'This land is yours. Build walls before night.', T.col, 3]); } }
  if (!quiet) { Sound.play('gate', this.vol(s.x, s.y) * 0.6); for (let i = 0; i < 10; i++) this.spawnParticle(s.x + rand(-8, 8), s.y - rand(0, 10), { vx: rand(-40, 40), vy: rand(-40, 0), life: 0.6, size: 2, col: '#c8b8a0', type: 'smoke', drag: 3 }); }
};
Match.prototype.facHurtStruct = function (s, dmg, by) {
  if (this.netClient || s.dead) return; if (!s.done) dmg *= 2; s.hp -= dmg; s.flash = 0.08; s.lastHit = this.t; this.fx.dirty.add(s);
  if (s.hp <= 0) this.facKillStruct(s, by);
};
Match.prototype.facKillStruct = function (s, by) {
  if (s.dead) return; s.dead = true; this.I.sg.delete(this.I.idx(s.tx, s.ty)); this.fsById.delete(s.id); this.fsl = this.fsl.filter(o => o !== s);
  if (!this.netClient) this.nev({ t: 'fs-', i: s.id });
  Sound.play(s.type === 'wall' || s.type === 'door' ? 'crack' : 'boom', this.vol(s.x, s.y)); this.shake(0.2, s.x, s.y);
  for (let i = 0; i < 18; i++) this.spawnParticle(s.x + rand(-8, 8), s.y - rand(0, 16), { vx: rand(-90, 90), vy: rand(-120, -20), life: rand(0.5, 1), size: randi(1, 3), col: pick(s.type === 'swall' || s.type === 'sdoor' ? ['#8a8898', '#6a6878'] : ['#8a5a32', '#a87a4a', '#5a3a22']), grav: 260 });
  if (s.type === 'flag') { const T = this.teams[s.fac]; if (T && T.colony === s.id) { const other = this.fsl.find(o => o.type === 'flag' && o.fac === T.id && !o.dead); T.colony = other ? other.id : null;
    if (!this.netClient) { const keep = T.members.find(m => m.alive && m.isPlayer) || T.members.find(m => m.alive) || T.members[0]; if (keep && !other) keep.claims = (keep.claims || 0) + 1;
      for (const m of T.members) { if (m.isPlayer) UI.banner('YOUR FLAG HAS FALLEN', other ? 'You still hold another colony' : 'Your colony claim was saved — plant it again (Build → Flag)', '#ff4a4a', 3.5); else if (m.remote) this.tell(m, 'banner', ['YOUR FLAG HAS FALLEN', other ? 'You still hold another colony' : 'Your colony claim was saved — plant it again (Build → Flag)', '#ff4a4a', 3.5]); }
      if (this.feedMsg) this.feedMsg(`${esc(T.name)} lost their colony flag`); } } }
};
Match.prototype.facColonyAt = function (x, y) { for (const s of this.fsl) if (s.type === 'flag' && s.done && !s.dead && d2(s.x, s.y, x, y) < (FCOLONY[s.lvl].r * TS) ** 2) return s; return null; };
Match.prototype.facUpgrade = function (c, flag) {
  if (this.netClient) { Net.hostConn && Net.hostConn.send({ t: 'fup', s: flag.id }); return; }
  if (flag.fac !== c.team.id || flag.lvl >= 3) return; const cost = FCOLONY[flag.lvl + 1].cost;
  if (!this.facPayTeam(c, cost)) { this.tell(c, 'toast', ['Need ' + this.facCostTxt(cost), '#ff8a7a']); return; }
  flag.lvl++; flag.max = FCOLONY[flag.lvl].hp; flag.hp = flag.max; this.fx.dirty.add(flag); Sound.play('levelup', 1);
  this.tellAll('toast', [`${c.team.name}'s colony reached level ${flag.lvl}`, c.team.col]); if (c.isPlayer) UI.banner('COLONY LEVEL ' + flag.lvl, flag.lvl === 2 ? 'Stone walls, iron gates, turrets & floodlights unlocked' : 'Mortars unlocked · your land grew', c.team.col, 3);
  else if (c.remote) this.tell(c, 'banner', ['COLONY LEVEL ' + flag.lvl, flag.lvl === 2 ? 'Stone walls, iron gates, turrets & floodlights unlocked' : 'Mortars unlocked · your land grew', c.team.col, 3]);
};
// pay from your own pockets first, then the faction's storage
Match.prototype.facPayTeam = function (c, cost) { const st = c.team.stash; for (const r in cost) if ((c.res[r] || 0) + (st[r] || 0) < cost[r]) return false; for (const r in cost) { const a = Math.min(c.res[r] || 0, cost[r]); c.res[r] -= a; st[r] -= cost[r] - a; } return true; };
Match.prototype.facCraft = function (c, id) {
  if (this.netClient) { Net.hostConn && Net.hostConn.send({ t: 'fcf', i: id }); return; }
  const R = FRECIPES.find(r => r.id === id); if (!R) return; const mul = R.med && c.role === 'medic' ? 0.5 : 1;
  if (!this.facHas(c, R.cost, mul)) { this.tell(c, 'toast', ['Need ' + this.facCostTxt(R.cost), '#ff8a7a']); return; }
  if (R.tool && c.tools[R.id]) { this.tell(c, 'toast', ['You already have one', '#9aa4c4']); return; }
  if (R.gun && c.inv.filter(Boolean).length >= 5 && !c.inv.some(s => !s)) { this.tell(c, 'toast', ['Your hands are full', '#ff8a7a']); return; }
  if (R.item && !c.inv.some(s => !s || s.id === R.item[0])) { this.tell(c, 'toast', ['Your hands are full', '#ff8a7a']); return; }
  this.facPay(c, R.cost, mul);
  if (R.id === 'claim') { c.claims = (c.claims || 0) + 1; if (c.isPlayer) UI.banner('COLONY CLAIM', 'Open BUILD and place your flag on unowned land', '#ffd04a', 3); }
  else if (R.tool) c.tools[R.id] = 1;
  else if (R.ammo) c.ammo[R.ammo[0]] = Math.min(AMMO[R.ammo[0]].max, (c.ammo[R.ammo[0]] || 0) + R.ammo[1]);
  else if (R.item) { const i = c.inv.findIndex(s => s && s.id === R.item[0]); if (i >= 0) c.inv[i].n += R.item[1]; else c.inv[c.inv.findIndex(s => !s)] = { kind: 'item', id: R.item[0], n: R.item[1] }; }
  else if (R.gun) { const i = c.inv.findIndex(s => !s); c.inv[i] = { kind: 'gun', id: R.gun, rar: 1, mag: GUNS[R.gun].mag, att: {} }; }
  Sound.play('ratchet', this.vol(c.x, c.y) + 0.3); if (c.isPlayer) UI.toast('Crafted: ' + R.n, '#5aff8a'); else if (c.remote) this.tell(c, 'toast', ['Crafted: ' + R.n, '#5aff8a']);
};
Match.prototype.facStore = function (c, put) {
  if (this.netClient) { Net.hostConn && Net.hostConn.send({ t: 'fst', p: put ? 1 : 0 }); return; }
  const st = c.team.stash; if (put) { for (const r of FBULK.concat(['meat'])) { st[r] = (st[r] || 0) + (c.res[r] || 0); c.res[r] = 0; } }
  else { for (const r of FBULK) { const n = Math.min(st[r] || 0, Math.max(0, this.facCap(c) - this.facLoad(c))); st[r] -= n; c.res[r] += n; } }
  Sound.play('reload', 0.6);
};
// structures that do things on their own: turrets, mortars, campfires, farms
Match.prototype.facStructTick = function (dt) {
  for (const s of this.fsl) { s.flash -= dt; if (!s.done) continue;
    if (s.type === 'farm') { if (!this.netClient && s.grown < 1) { s.grown = Math.min(1, s.grown + dt / 70); if (s.grown >= 1) this.fx.dirty.add(s); } }
    if (this.netClient) { if (s.type === 'turret' || s.type === 'cannon') { const tgt = s.tgtId ? this.mobs.find(m => m.id === s.tgtId) : null; if (tgt) s.ang = lerpAng(s.ang, Math.atan2(tgt.y - 6 - s.y, tgt.x - s.x), 1 - Math.exp(-dt * 10)); } continue; }
    if (s.type === 'campfire') { s.cd -= dt; if (s.cd <= 0) { s.cd = 1; for (const c of this.chars) if (c.alive && !c.knocked && c.team.id === s.fac && c.hp < 100 && d2(c.x, c.y, s.x, s.y) < 56 * 56) c.hp = Math.min(100, c.hp + 3); } }
    if (s.type === 'turret' || s.type === 'cannon') this.facTurret(s, dt);
  }
};
Match.prototype.facTurret = function (s, dt) {
  const D = FSTRUCT[s.type], T = this.teams[s.fac]; s.cd -= dt * (T && T.members.some(c => c.alive && c.role === 'guardian' && d2(c.x, c.y, s.x, s.y) < 120 * 120) ? 1.5 : 1);
  s.seek = (s.seek || 0) - dt; if (s.seek <= 0) { s.seek = 0.3; let best = null, bd = D.range * D.range; const consider = o => { const d = d2(o.x, o.y, s.x, s.y); if (d < bd && (s.type === 'cannon' || this.I.los(s.x, s.y - 10, o.x, o.y - 8, s.fac))) { bd = d; best = o; } };
    for (const m of this.mobs) if (m.alive && m.vulnerable && !(m.type === 'widow' && m.st === 'lamp')) consider(m);
    if (!best) for (const c of this.chars) if (c.alive && !c.knocked && c.team.id !== s.fac && this.facColonyAt(c.x, c.y) && this.facColonyAt(c.x, c.y).fac === s.fac && c.hostileTo === s.fac && c.hostileT > this.t) consider(c);
    s.tgt = best; s.tgtId = best ? best.id : 0; }
  const t = s.tgt; if (!t || !t.alive) return; const a = Math.atan2(t.y - 6 - s.y, t.x - s.x); s.ang = lerpAng(s.ang, a, 1 - Math.exp(-dt * 10));
  if (s.cd > 0 || Math.abs(angDiff(s.ang, a)) > 0.25) return;
  const own = this.facTurretOwner(s);
  if (s.type === 'turret') { s.cd = 0.32; const sp = 420, ox = s.x + Math.cos(s.ang) * 10, oy = s.y - 12 + Math.sin(s.ang) * 6; this.bullets.push({ x: ox, y: oy, px: ox, py: oy, vx: Math.cos(s.ang + rand(-0.03, 0.03)) * sp, vy: Math.sin(s.ang + rand(-0.03, 0.03)) * sp, dmg: 11, life: 0.5, col: '#ffd04a', size: 1, owner: own, gun: 'smg', knock: 20 }); Sound.play('rifle', this.vol(s.x, s.y) * 0.5); this.light(ox, oy, 30, '#ffd04a', 0.05); s.kick = 1; }
  else { s.cd = 2.6; const d = Math.hypot(t.x - s.x, t.y - s.y); this.shells.push({ x: s.x, y: s.y - 16, sx: s.x, sy: s.y - 16, tx: t.x + (t.vx || 0) * d / 160, ty: t.y + (t.vy || 0) * d / 160, t: 0, T: 0.6 + d / 260, owner: own }); Sound.play('rocket', this.vol(s.x, s.y)); this.shake(0.12, s.x, s.y); s.kick = 1; this.nev({ t: 'fsh', a: [Math.round(s.x), Math.round(s.y - 16), Math.round(t.x), Math.round(t.y), Math.round((0.6 + d / 260) * 100)] }); }
  this.fx.dirty.add(s);
};
Match.prototype.facTurretOwner = function (s) { const T = this.teams[s.fac]; return { team: T, name: (T ? T.name : '') + ' turret', isPlayer: false, bot: false, dmg: 0, kills: 0, x: s.x, y: s.y, turret: 1 }; };
Match.prototype.updateShells = function (dt) { for (const sh of this.shells) { sh.t += dt; if (sh.t >= sh.T) { sh.done = 1; if (!this.netClient) this.explode(sh.tx, sh.ty, 34, 70, sh.owner); else { Sound.play('boom', this.vol(sh.tx, sh.ty)); this.shake(0.2, sh.tx, sh.ty); } } } this.shells = this.shells.filter(s => !s.done); };

/* ================= factions: invites, joining ================= */
Match.prototype.facInvite = function (from, to) {
  if (this.netClient) return; if (to.team === from.team || from.team.members.length >= FAC.MAXFAC) return;
  this.invites = this.invites.filter(v => !(v.to === to && v.from.team === from.team)); const v = { from, to, t: 25, id: this.uid++ }; this.invites.push(v);
  Sound.play('ui', this.vol(from.x, from.y)); this.say(from, pick(['Join us?', 'We could use you.', 'Come with us — strength in numbers.', 'Want in?']));
  if (to.isPlayer) this.facShowInvite(v); else if (to.remote) Net.evTo(to, { t: 'fiv', i: v.id, n: from.name, f: from.team.name, m: from.team.members.length, c: from.team.colony ? 1 : 0 });
  else if (to.bot) FacBrain.onInvite(to, v, this);
  if (from.isPlayer) UI.toast('Invite sent to ' + to.name, '#9aa4c4');
};
Match.prototype.facAnswer = function (id, yes, who) {
  const v = this.invites.find(v => v.id === id); if (!v) return; this.invites = this.invites.filter(o => o !== v); if (who && v.to !== who) return;
  if (!yes) { this.say(v.to, pick(['No thanks.', 'I work alone.', 'Not today.'])); if (v.from.isPlayer) UI.toast(v.to.name + ' said no', '#ff8a7a'); return; }
  this.facJoin(v.to, v.from.team);
};
Match.prototype.facJoin = function (c, T) {
  if (c.team === T || T.members.length >= FAC.MAXFAC) return; const old = c.team;
  // a solo with land brings it along only if the new faction has none
  old.members = old.members.filter(m => m !== c); T.members.push(c); c.team = T; c.teamCol = T.col; c.facJoinT = this.t;
  if (!old.members.length) { if (old.colony && !T.colony) { const f = this.fsById.get(old.colony); if (f) { for (const s of this.fsl) if (s.fac === old.id) s.fac = T.id; T.colony = old.colony; this.nev({ t: 'fsf', a: old.id, b: T.id }); } } else { for (const s of this.fsl) if (s.fac === old.id) s.fac = T.id; this.nev({ t: 'fsf', a: old.id, b: T.id }); } for (const r in old.stash) T.stash[r] = (T.stash[r] || 0) + old.stash[r]; old.out = true; }
  this.tellAll('toast', [`${c.name} joined ${T.name}`, T.col]); this.say(c, pick(['I\'m in.', 'Let\'s survive this together.', 'Count me in.', 'Alright, boss.']));
  if (c.isPlayer) UI.banner('JOINED ' + T.name.toUpperCase(), 'You are now part of this faction', T.col, 2.5); else if (c.remote) this.tell(c, 'banner', ['JOINED ' + T.name.toUpperCase(), 'You are now part of this faction', T.col, 2.5]);
  if (c.bot) FacBrain.onJoin(c, this);
};

/* ================= dying and coming back ================= */
Match.prototype.facEliminate = function (t, src, kind) {
  if (!t.alive) return; t.alive = false; t.knocked = false; t.state = 'dead'; t.hidden = true; t.act = null;
  const killer = src && src !== t ? src : t.knockedBy && t.knockedBy !== t ? t.knockedBy : null; if (killer && killer.kills !== undefined) killer.kills++;
  // a sack with half of what you carried
  const sack = {}; let any = 0; for (const r in t.res) { const n = Math.floor((t.res[r] || 0) / 2); if (n > 0) { sack[r] = n; t.res[r] -= n; any = 1; } }
  if (any) this.dropItem({ kind: 'sack', res: sack }, t.x, t.y, true);
  Sound.play('bigkill', this.vol(t.x, t.y)); this.shake(0.3, t.x, t.y);
  for (let i = 0; i < 20; i++) { const a = rand(TAU); this.spawnParticle(t.x, t.y - 8, { vx: Math.cos(a) * rand(30, 140), vy: Math.sin(a) * rand(30, 140), life: rand(0.4, 0.9), size: randi(1, 2), col: pick([t.look.skin.suit, '#ffffff', t.look.skin.trim]), glow: Math.random() < 0.4 ? 1 : 0, grav: 60, drag: 2 }); }
  if (killer && killer.isMonster) this.feedMsg(`${this.nameTag(t)} <span style="color:#ff3a3a">was killed by a ${esc(killer.name)}</span>`); else this.feedMsg(killer ? `${this.nameTag(killer)} <span class="fk">⌖</span> ${this.nameTag(t)}` : `${this.nameTag(t)} died`);
  if (killer && (killer.isPlayer || killer.remote) && !killer.isMonster) this.tell(killer, 'banner', ['ELIMINATED', t.name, '#ff4a6a', 1.4]);
  t.respT = 8; const home = this.facHome(t.team);
  this.tell(t, 'banner', ['YOU DIED', home ? 'Respawning at your colony…' : 'Dropping you back in…', '#ff4a6a', 3]);
  if (t.bot) FacBrain.onDeath(t, this);
};
Match.prototype.facHome = function (T) { const beds = this.fsl.filter(s => s.fac === T.id && s.done && (s.type === 'bed' || s.type === 'flag')); return beds.sort((a, b) => (a.type === 'bed' ? 0 : 1) - (b.type === 'bed' ? 0 : 1))[0] || null; };
Match.prototype.facRespawnTick = function (c, dt) {
  if (!(c.respT > 0)) return; c.respT -= dt; if (c.respT > 0 || this.fx.stage === 'end') return;
  const home = this.facHome(c.team); let p;
  if (home) p = this.freeSpot(home.x + rand(-14, 14), home.y + 14);
  else { const mate = c.team.members.find(m => m !== c && m.alive); p = mate ? this.freeSpot(mate.x + rand(-30, 30), mate.y + rand(-30, 30)) : this.I.randomLandPoint(Math.random); }
  c.alive = true; c.hidden = false; c.hp = 100; c.shield = c.role === 'guardian' ? 50 : 0; c.knocked = false; c.knockHp = 0; c.x = p.x; c.y = p.y; c.vx = c.vy = 0; c.hunger = Math.max(c.hunger || 0, 60); this.aliveCount = this.chars.filter(o => o.alive).length;
  if (home) { c.state = 'ground'; c.landT = this.t; for (let i = 0; i < 14; i++) this.spawnParticle(c.x + rand(-6, 6), c.y - rand(0, 20), { vy: -40, life: 0.6, size: 1, col: c.team.col, glow: 1 }); }
  else { c.state = 'fall'; c.z = 180; }
  if (!c.inv.some(s => s && s.kind === 'gun')) { c.inv[0] = { kind: 'gun', id: 'pistol', rar: 1, mag: 12, att: {} }; c.ammo.light = Math.max(c.ammo.light || 0, 60); c.sel = 0; }
  this.nev({ t: 'frs', i: c.id });
  if (c.isPlayer) UI.toast(home ? 'Back at the colony' : 'Back on the ground', '#5aff8a'); else if (c.remote) this.tell(c, 'toast', [home ? 'Back at the colony' : 'Back on the ground', '#5aff8a']);
};

/* ================= the end ================= */
Match.prototype.facScore = function (T) { const col = T.colony && this.fsById.get(T.colony); let s = T.members.length * 60 + (col ? col.lvl * 250 : 0); for (const o of this.fsl) if (o.fac === T.id && o.done) s += FSTRUCT[o.type].hp / 40; for (const c of T.members) s += c.kills * 15; return Math.round(s); };
Match.prototype.facEnd = function () { UI.show('#facres', false); UI.show('#facbuild', false); UI.show('#facinv', false); FacUI.open = false;
  if (this.over) return; this.over = true; this.fx.stage = 'end'; this.fx.t = 0; const live = this.teams.filter(T => T.members.length);
  const ranked = live.map(T => ({ T, s: this.facScore(T) })).sort((a, b) => b.s - a.s); const P = this.player, place = ranked.findIndex(r => r.T === P.team) + 1;
  this.fx.rank = ranked.map(r => [r.T.name, r.s, r.T.col, r.T.members.length]);
  Sound.play('win'); if (Net.m === this) Net.endAll(true);
  setTimeout(() => Game.match === this && Game.endMatch({ fac: true, win: place === 1, place, teams: ranked.length, kills: P.kills, dmg: Math.round(P.dmg), mode: this.o.mode, ranked: false, time: this.t, rank: this.fx.rank, nights: this.fx.night }), 2200);
};
