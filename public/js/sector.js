'use strict';
/* ===================== VOIDCREW ROYALE — DEAD SECTOR =====================
   Solo / co-op stealth horror. A ruined colony city, no rival squads — only your crew,
   four objectives, an extraction, and the thing in the vents.                          */
const SECTOR = { N: 100, B: 18, release: 8, ventCd: [16, 28], keys: { 1: 3, 2: 4, 3: 4, 4: 5 } };
const JUNC_COLS = [['RED', '#ff4a4a'], ['CYAN', '#4af0ff'], ['AMBER', '#ffb347'], ['GREEN', '#5aff8a']];

/* ---------------- the city ---------------- */
class Sector extends Island {
  gen() {
    const N = this.N, B = SECTOR.B;
    for (let i = 0; i < N * N; i++) { this.t[i] = T_FLOOR; this.gt[i] = G_PLAZA; this.reg[i] = R_CITY; this.mat[i] = M_RUIN; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 3 || y < 3 || x >= N - 4 || y >= N - 4) { const i = this.idx(x, y); this.t[i] = T_WALL; this.mat[i] = M_RUIN; this.res[i] = 2; }
    // street grid
    const lines = []; for (let k = 0; k <= 5; k++) lines.push(3 + k * B);
    for (const s of lines) for (let o = 0; o < 3; o++) for (let q = 3; q < N - 4; q++) { if (s + o < N - 4) { this.gt[this.idx(s + o, q)] = G_ROAD; this.gt[this.idx(q, s + o)] = G_ROAD; } }
    this.ambush = []; this.ceil = []; this.doorSpots = [];
    // assign blocks
    const blocks = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) blocks.push({ r, c, x: lines[c] + 3, y: lines[r] + 3, w: B - 3, h: B - 3 });
    const at = (r, c) => blocks.find(b => b.r === r && b.c === c);
    const used = new Set(); const take = b => { used.add(b); return b; };
    const gateB = take(at(0, this.ri(1, 3)));
    const spawnB = take(at(4, this.ri(1, 3)));
    const sides = blocks.filter(b => !used.has(b) && b.r >= 1 && b.r <= 3);
    const pickB = (pred) => { const c = sides.filter(b => !used.has(b) && pred(b)); return take(c.length ? c[this.ri(0, c.length - 1)] : sides.find(b => !used.has(b))); };
    const subB = pickB(b => b.c <= 1); const fuelB = pickB(b => b.c >= 3); const commsB = pickB(b => b.c === 2 || b.r === 1);
    this.spec = {};
    this.genGate(gateB); this.genSpawn(spawnB); this.genSubstation(subB); this.genFuel(fuelB); this.genComms(commsB);
    for (const b of blocks) if (!used.has(b)) this.genCityBlock(b);
    // rubble choking the streets: tight sightlines and detours
    for (let k = 0; k < 26; k++) {
      const s = pick(lines.slice(1, 5)), q = this.ri(6, N - 10), horiz = this.r() < 0.5;
      const x = horiz ? q : s + this.ri(0, 1), y = horiz ? s + this.ri(0, 1) : q; if (this.near(x, y, this.spec.spawnPt, 6) || this.near(x, y, this.spec.gatePt, 8)) continue;
      if (this.r() < 0.55) { for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + 2; xx++) if (this.get(xx, yy) === T_FLOOR && this.gt[this.idx(xx, yy)] === G_ROAD) { const i = this.idx(xx, yy); this.t[i] = T_WALL; this.mat[i] = M_RUIN; } }
      else this.prop('rover', this.tx(x), this.tx(y) + 4, { col: pick(['#5a5048', '#4a4a5a', '#6a3a2a']), solid: 9, wreck: 1 });
    }
    // street corners next to buildings make perfect blind-corner ambushes
    for (const s1 of lines) for (const s2 of lines) for (const [ox, oy] of [[-1, -1], [3, -1], [-1, 3], [3, 3]]) { const x = s1 + ox, y = s2 + oy; if (this.in(x, y) && this.get(x, y) === T_WALL) { const fx = s1 + clamp(ox, 0, 2), fy = s2 + clamp(oy, 0, 2); if (this.walkT(fx, fy)) this.ambush.push({ x: this.tx(fx), y: this.tx(fy), kind: 'corner' }); } }
    // sparse, failing street lamps
    for (const s of lines.slice(1, 5)) for (let q = 8; q < N - 8; q += this.ri(9, 15)) { const x = s + (this.r() < 0.5 ? 0 : 2), y = q; if (this.walkT(x, y) && this.r() < 0.6) { this.prop('lamp', this.tx(x), this.tx(y), { col: '#ffe0b0', solid: 3 }); this.lights.push({ x: this.tx(x), y: this.tx(y) - 12, r: 46, col: '#ffe0b0', seed: x * y, flick: this.r() < 0.5 ? 1 : 0 }); } }
    this.pois = [{ n: 'Transit Gate', cx: gateB.x + 7, cy: gateB.y + 7 }, { n: 'Insertion', cx: spawnB.x + 7, cy: spawnB.y + 7 }, { n: 'Substation', cx: subB.x + 7, cy: subB.y + 7 }, { n: 'Fuel Depot', cx: fuelB.x + 7, cy: fuelB.y + 7 }, { n: 'Comms Relay', cx: commsB.x + 7, cy: commsB.y + 7 }];
    this.fixConnectivity();
    this.decorate();
    // failing lights: most building lamps are dead, the rest stutter
    this.lights = this.lights.filter(l => !l.wall || this.r() < 0.45); for (const l of this.lights) if (l.wall) { l.flick = this.r() < 0.6 ? 1 : 0; l.r = 40; }
    // scarce supplies
    this.lootSpots = this.lootSpots.filter(() => this.r() < 0.45); this.podSpots = this.podSpots.filter(() => this.r() < 0.18); this.ammoSpots = this.ammoSpots.filter(() => this.r() < 0.6);
    // vents: grates in rooms & alleys, ceiling drop points in rooms, jammed doors
    for (const b of this.buildings) {
      if (b.special) continue; const tiles = []; for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (this.walkT(x, y) && this.reach[this.idx(x, y)]) tiles.push([x, y]);
      if (!tiles.length) continue;
      const [gx, gy] = pick(tiles); this.prop('grate', this.tx(gx), this.tx(gy)); this.ambush.push({ x: this.tx(gx), y: this.tx(gy), kind: 'vent' });
      for (let k = 0; k < 2; k++) { const [cx, cy] = pick(tiles); this.ambush.push({ x: this.tx(cx), y: this.tx(cy), kind: 'ceiling' }); }
      // doorways
      for (let x = b.x; x < b.x + b.w; x++) for (const y of [b.y, b.y + b.h - 1]) if (this.walkT(x, y) && this.walkT(x + 1, y) && this.get(x - 1, y) === T_WALL) { this.prop('door', this.tx(x) + 8, this.tx(y), { horiz: 1 }); this.ambush.push({ x: this.tx(x) + 8, y: this.tx(y) + (y === b.y ? -10 : 10), kind: 'door' }); }
      for (let y = b.y; y < b.y + b.h; y++) for (const x of [b.x, b.x + b.w - 1]) if (this.walkT(x, y) && this.walkT(x, y + 1) && this.get(x, y - 1) === T_WALL) { this.prop('door', this.tx(x), this.tx(y) + 8, { horiz: 0 }); this.ambush.push({ x: this.tx(x) + (x === b.x ? -10 : 10), y: this.tx(y) + 8, kind: 'door' }); }
    }
    for (let k = 0; k < 14; k++) { const s = pick(lines), q = this.ri(6, N - 8); const x = this.r() < 0.5 ? s + 1 : q, y = x === s + 1 ? q : s + 1; if (this.walkT(x, y) && this.reach[this.idx(x, y)]) { this.prop('grate', this.tx(x), this.tx(y), { street: 1 }); this.ambush.push({ x: this.tx(x), y: this.tx(y), kind: 'vent' }); } }
    this.ambush = this.ambush.filter(a => { const tx = Math.floor(a.x / TS), ty = Math.floor(a.y / TS); return this.walkT(tx, ty) && this.reach[this.idx(tx, ty)]; });
    this.props = this.props.filter(p => !p.solid || this.walkT(Math.floor(p.x / TS), Math.floor(p.y / TS)));
  }
  near(x, y, p, r) { return p && Math.abs(x - p[0]) < r && Math.abs(y - p[1]) < r; }
  ruin(b) { for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { const i = this.idx(x, y); if (this.t[i] === T_FLOOR && this.r() < 0.35) this.gt[i] = G_RUIN; } for (let k = 0; k < 2; k++) { const x = this.ri(b.x + 1, b.x + b.w - 3), y = this.ri(b.y + 2, b.y + b.h - 3); const i = this.idx(x, y); if (this.t[i] === T_FLOOR) { this.t[i] = T_WALL; this.mat[i] = M_RUIN; } } }
  rooms(b) {
    // split a big building into a warren of rooms with narrow doorways
    if (b.w >= 11) { const dx = b.x + this.ri(4, b.w - 5); const gap = this.ri(b.y + 1, b.y + b.h - 3); for (let y = b.y + 1; y < b.y + b.h - 1; y++) if (y !== gap && y !== gap + 1 && this.get(dx, y) === T_FLOOR) { const i = this.idx(dx, y); this.t[i] = T_WALL; this.mat[i] = M_METAL; } }
    if (b.h >= 11) { const dy = b.y + this.ri(4, b.h - 5); const gap = this.ri(b.x + 1, b.x + b.w - 3); for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (x !== gap && x !== gap + 1 && this.get(x, dy) === T_FLOOR) { const i = this.idx(x, dy); this.t[i] = T_WALL; this.mat[i] = M_METAL; } }
  }
  genCityBlock(k) {
    const r = this.r();
    if (r < 0.4) { const b = this.building(k.x + 1, k.y + 1, k.w - 2, k.h - 2, { doors: 3, light: pick(['#ffe0b0', '#4af0ff', '#ffb347']) }); this.rooms(b); if (this.r() < 0.5) this.ruin(b); }
    else if (r < 0.8) { const split = this.ri(6, 8); const v = this.r() < 0.5;
      const b1 = v ? this.building(k.x, k.y + 1, split, k.h - 2, { doors: 2 }) : this.building(k.x + 1, k.y, k.w - 2, split, { doors: 2 });
      const b2 = v ? this.building(k.x + split + 1, k.y + 1, k.w - split - 1, k.h - 2, { doors: 2 }) : this.building(k.x + 1, k.y + split + 1, k.w - 2, k.h - split - 1, { doors: 2 });
      for (const b of [b1, b2]) { if (this.r() < 0.4) this.ruin(b); if (b.w >= 9 || b.h >= 9) this.rooms(b); } }
    else { // collapsed plaza: debris, wrecks and a half-standing shell
      for (let n = 0; n < 7; n++) { const x = this.ri(k.x + 1, k.x + k.w - 3), y = this.ri(k.y + 1, k.y + k.h - 3); if (this.r() < 0.6) { for (let yy = y; yy < y + this.ri(1, 2); yy++) for (let xx = x; xx < x + this.ri(1, 3); xx++) { const i = this.idx(xx, yy); this.t[i] = T_WALL; this.mat[i] = M_RUIN; } } else this.prop('crate', this.tx(x), this.tx(y), { col: pick(['#4a5064', '#5a4030']), solid: 6 }); }
      const b = this.building(k.x + 3, k.y + 3, 8, 7, { doors: 2, mat: M_RUIN, floor: G_RUIN }); this.ruin(b); }
  }
  genSpawn(k) {
    const cx = k.x + 7, cy = k.y + k.h - 2; this.spec.spawnPt = [cx, cy];
    this.prop('shuttle', this.tx(cx - 3), this.tx(cy - 3), { solid: 12, wreck: 1 }); this.lights.push({ x: this.tx(cx), y: this.tx(cy - 1), r: 60, col: '#ff6a3a', seed: 3, fire: 1 });
    for (let n = 0; n < 3; n++) this.building(k.x + n * 5, k.y + 1, 5, 6, { doors: 1, doorSides: ['s'], divide: false });
  }
  genGate(k) {
    // a fenced transit yard: landing pad inside, a heavy gate on the south side
    for (let y = k.y; y < k.y + k.h; y++) for (let x = k.x; x < k.x + k.w; x++) { const i = this.idx(x, y); const edge = x === k.x || x === k.x + k.w - 1 || y === k.y || y === k.y + k.h - 1; this.res[i] = 2; if (edge) { this.t[i] = T_WALL; this.mat[i] = M_HULL; } else this.gt[i] = G_PAD; }
    const gx = k.x + 5, gy = k.y + k.h - 1; const bars = [];
    for (let q = 0; q < 5; q++) { const i = this.idx(gx + q, gy); this.t[i] = T_FLOOR; this.gt[i] = G_METAL; bars.push(this.prop('gatebar', this.tx(gx + q), this.tx(gy) + 4, { solid: 8 })); }
    this.spec.gate = { x: this.tx(gx + 2), y: this.tx(gy) + 4, bars, panel: { x: this.tx(gx + 6), y: this.tx(gy + 1) + 4 } }; this.spec.gatePt = [gx + 2, gy];
    this.prop('gatepanel', this.spec.gate.panel.x, this.spec.gate.panel.y, { solid: 4 });
    this.spec.pad = { x: this.tx(k.x + 7), y: this.tx(k.y + 6) };
    for (const [dx, dy] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) { this.prop('padlight', this.spec.pad.x + dx * TS, this.spec.pad.y + dy * TS); }
  }
  genSubstation(k) {
    const b = this.building(k.x + 1, k.y + 1, 13, 12, { doors: 1, mat: M_METAL, floor: G_METAL, divide: false, light: '#ffb347' }); b.special = 'sub';
    // pillars and switchgear: blind spots everywhere
    for (const [px, py] of [[4, 4], [8, 4], [4, 8], [8, 8]]) { const i = this.idx(b.x + px, b.y + py); this.t[i] = T_WALL; this.mat[i] = M_METAL; }
    const spots = [[2, 2], [11, 2], [2, 10], [11, 10], [6, 6]]; const boxes = [];
    const cols = JUNC_COLS.slice(); for (let i = cols.length - 1; i > 0; i--) { const j = this.ri(0, i); [cols[i], cols[j]] = [cols[j], cols[i]]; }
    for (let n = 0; n < 4; n++) { const [sx, sy] = spots[n]; const p = this.prop('junction', this.tx(b.x + sx), this.tx(b.y + sy) + 2, { solid: 5, cname: cols[n][0], col: cols[n][1], on: false }); boxes.push(p); }
    const pn = this.prop('breaker', this.tx(b.x + 6), this.tx(b.y + 10) + 2, { solid: 5 });
    this.spec.sub = { b, boxes, panel: pn };
    this.lights = this.lights.filter(l => !(l.x > b.x * TS && l.x < (b.x + b.w) * TS && l.y > b.y * TS && l.y < (b.y + b.h) * TS)); // pitch dark inside until power returns
  }
  genFuel(k) {
    for (let y = k.y; y < k.y + k.h; y++) for (let x = k.x; x < k.x + k.w; x++) { this.gt[this.idx(x, y)] = G_METAL; this.res[this.idx(x, y)] = 1; }
    // a broken fence
    for (let x = k.x; x < k.x + k.w; x++) for (const y of [k.y, k.y + k.h - 1]) if (this.r() < 0.6 && (x - k.x) % 6 !== 3) { const i = this.idx(x, y); this.t[i] = T_WALL; this.mat[i] = M_METAL; }
    const tanks = [[3, 3], [11, 3], [3, 11], [11, 11]]; for (const [tx, ty] of tanks) this.prop('tank', this.tx(k.x + tx), this.tx(k.y + ty), { solid: 11 });
    const vx = k.x + 7, vy = k.y + 7; this.prop('pipe', this.tx(vx - 4), this.tx(vy), { len: 8 });
    this.spec.fuel = { valve: { x: this.tx(vx), y: this.tx(vy) + 2 }, leak: { x: this.tx(vx - 2), y: this.tx(vy) } };
    this.prop('valve', this.spec.fuel.valve.x, this.spec.fuel.valve.y, { solid: 4 });
    for (let n = 0; n < 3; n++) this.prop('crate', this.tx(k.x + this.ri(2, 12)), this.tx(k.y + this.ri(6, 9)), { col: '#7a5020', solid: 6 });
    this.spec.fuel.flares = { x: this.tx(k.x + 2), y: this.tx(k.y + 7) };
  }
  genComms(k) {
    const b = this.building(k.x + 3, k.y + 4, 9, 8, { doors: 2, divide: false, floor: G_METAL, light: '#4af0ff' }); b.special = 'comms';
    this.prop('dish', this.tx(k.x + 2), this.tx(k.y + 2), { solid: 10 }); this.prop('pylon', this.tx(k.x + 13), this.tx(k.y + 2), { solid: 6 });
    this.spec.comms = { x: this.tx(b.x + 4), y: this.tx(b.y + 3) + 2 }; this.prop('terminal', this.spec.comms.x, this.spec.comms.y, { solid: 5 });
  }
  placeStations() { }
}

/* ---------------- match setup ---------------- */
Match.prototype.initSector = function () {
  const I = this.I, S = I.spec; this.phase = 'play'; this.ship.k = 1; this.supplyAt = []; this.monsterHUD = '';
  const sp = { x: I.tx(S.spawnPt[0]), y: I.tx(S.spawnPt[1]) };
  this.chars.forEach((c, i) => {
    c.state = 'ground'; c.hidden = false; c.z = 0; c.landT = -99; const q = this.freeSpot(sp.x + (i - 1.5) * 14, sp.y); c.x = q.x; c.y = q.y; c.aim = -Math.PI / 2;
    c.inv = [{ kind: 'gun', id: 'pistol', rar: 1, mag: 12, att: {} }, { kind: 'item', id: 'flare', n: 2 }, { kind: 'item', id: 'patch', n: 2 }, null, null]; c.sel = 0; c.ammo.light = 48; c.lightOn = true;
    if (c.bot) { c.ai.mode = 'idle'; c.ai.order = 'follow'; }
  });
  this.cam.x = sp.x; this.cam.y = sp.y; this.cx = Math.round(sp.x - Game.IW / 2); this.cy = Math.round(sp.y - Game.IH / 2);
  const crew = this.chars.length;
  const order = S.sub.boxes.map(b => b).sort(() => this.rng() - 0.5);
  this.obj = {
    power: { done: false, read: false, order, step: 0, boxes: S.sub.boxes, panel: S.sub.panel },
    comms: { done: false, prog: 0, need: 34, x: S.comms.x, y: S.comms.y, pingT: 0 },
    keys: { done: false, cards: [], need: SECTOR.keys[crew] || 3, got: 0, gate: S.gate, open: false },
    fuel: { done: false, prog: 0, need: 10, valve: S.fuel.valve, leak: S.fuel.leak, noiseT: 0 },
    ext: { called: false, eta: 0, pad: S.pad, shipZ: 260, landed: false, board: 0 }
  };
  // keycards in rooms well apart from each other
  const rooms = I.buildings.filter(b => !b.special && b.w > 4 && b.h > 4);
  for (let k = 0; k < 60 && this.obj.keys.cards.length < this.obj.keys.need; k++) {
    const b = rooms[(this.rng() * rooms.length) | 0]; const q = I.nearestWalk(I.tx(b.x + 1 + ((this.rng() * (b.w - 2)) | 0)), I.tx(b.y + 1 + ((this.rng() * (b.h - 2)) | 0)));
    if (d2(q.x, q.y, sp.x, sp.y) < 260 * 260) continue; if (this.obj.keys.cards.some(c => d2(c.x, c.y, q.x, q.y) < 330 * 330)) continue;
    this.obj.keys.cards.push({ x: q.x, y: q.y, taken: false, ph: rand(TAU), beepT: rand(3) });
  }
  // flare crate at the depot, a couple of med kits near insertion
  for (let n = 0; n < 3; n++) this.dropItem({ kind: 'item', id: 'flare', n: 2 }, S.fuel.flares.x + rand(-6, 6), S.fuel.flares.y + rand(-4, 4));
  this.dropItem({ kind: 'ammo', id: 'light', n: 36 }, sp.x + 20, sp.y - 20);
  this.sectorT = 0; this.ventCdBase = crew > 1 ? 0.8 : 1;
  Music.setMood('ember');
};
Match.prototype.objCount = function () { const o = this.obj; return (o.power.done ? 1 : 0) + (o.comms.done ? 1 : 0) + (o.keys.done ? 1 : 0) + (o.fuel.done ? 1 : 0); };
Match.prototype.crewAlive = function () { return this.chars.filter(c => c.alive); };
Match.prototype.objDone = function (key, title, sub) {
  this.obj[key].done = true; Sound.play('win', 0.5); this.tellAll('banner', [title, sub, '#5aff8a', 3]);
  this.feedMsg(`<b style="color:#5aff8a">✔ ${title}</b>`);
  if (this.objCount() >= 4 && !this.obj.ext.called) this.extractAt = this.t + 2.5;
};
Match.prototype.callExtraction = function () {
  const e = this.obj.ext; if (e.called || this.over) return; e.called = true; e.eta = 55;
  this.tellAll('banner', ['EXTRACTION CALLED', 'Dropship lands at the transit pad in 55 seconds — survive', '#ffd04a', 4]); Sound.play('alarm', 0.8);
  if (this.monster) { this.monster.enraged = true; this.hearAt('fw_screech', this.monster.x, this.monster.y, 3000, 1, '#ff3a3a'); }
};

/* ---------------- per-frame ---------------- */
Match.prototype.updateSector = function (dt) {
  const o = this.obj, P = this.player; this.sectorT += dt;
  if (!this.monster && this.sectorT > SECTOR.release) {
    // it's already here: somewhere far off, in the vents
    let best = null, bd = -1; for (const a of this.I.ambush) { const d = Math.min(...this.chars.map(c => d2(c.x, c.y, a.x, a.y))); if (d > bd) { bd = d; best = a; } }
    this.monster = new Fleshweaver(this, best.x, best.y); this.monster.state = 'roam'; this.monster.mass = 1 + (this.chars.length - 1) * 0.2; this.monster.ventCd = rand(14, 20);
    this.hearAt('fw_screech', best.x, best.y, 4000, 0.8, '#ff3a3a'); this.tellAll('banner', ['IT KNOWS YOU ARE HERE', 'Keep your light low. Listen for the vents.', '#ff3a3a', 3.5]);
  }
  // keycards: pick up by walking over them; they beep faintly so you can track them down
  for (const c of o.keys.cards) {
    if (c.taken) continue; c.beepT -= dt;
    if (c.beepT <= 0) { c.beepT = 2.6; this.hearAt('beep', c.x, c.y, 380, 0.6); }
    for (const m of this.chars) if (m.alive && !m.knocked && m.state === 'ground' && d2(m.x, m.y, c.x, c.y) < 14 * 14) { c.taken = true; o.keys.got++; Sound.play('pickup', 0.9); this.tellAll('banner', ['KEYCARD ' + o.keys.got + '/' + o.keys.need, o.keys.got >= o.keys.need ? 'Head to the transit gate — together' : 'Keep searching', '#4af0ff', 2]); if (false) UI.banner('KEYCARD ' + o.keys.got + '/' + o.keys.need, o.keys.got >= o.keys.need ? 'Head to the transit gate — together' : 'Keep searching', '#4af0ff', 2); this.feedMsg(`${this.nameTag(m)} found a keycard`); break; }
  }
  // comms: decrypting screams across the sector
  if (o.comms.active && !o.comms.done) { o.comms.pingT -= dt; if (o.comms.pingT <= 0) { o.comms.pingT = 2.2; this.sounds.push({ x: o.comms.x, y: o.comms.y, t: this.t, by: this.decoySrc, r: 900 }); this.hearAt('ping', o.comms.x, o.comms.y, 900, 0.9); } }
  o.comms.active = false;
  // the fuel leak: hissing, spraying, and loud while you work the valve
  if (!o.fuel.done) { if (Math.random() < 0.6) this.spawnParticle(o.fuel.leak.x + rand(-2, 2), o.fuel.leak.y - 4, { vx: rand(-30, 30), vy: rand(-70, -30), life: rand(0.4, 0.9), size: 1, col: pick(['#c8b048', '#8a7a30', '#e8d070']), grav: 160 }); o.fuel.hissT = (o.fuel.hissT || 0) - dt; if (o.fuel.hissT <= 0) { o.fuel.hissT = 1.1; this.hearAt('hiss', o.fuel.leak.x, o.fuel.leak.y, 300, 0.5); } }
  // crew bots gather on the player at the gate and the pad
  if (P && P.alive) {
    const atGate = !o.keys.open && d2(P.x, P.y, o.keys.gate.x, o.keys.gate.y) < 110 * 110, atPad = o.ext.called && d2(P.x, P.y, o.ext.pad.x, o.ext.pad.y) < 120 * 120;
    if ((atGate || atPad) && !this.gatherT) { this.gatherT = 1; P.team.members.filter(m => m.bot && m.alive).forEach((m, k) => BotAI.order(m, this, 'follow', k)); }
    if (!atGate && !atPad) this.gatherT = 0;
  }
  // extraction
  if (this.extractAt && this.t >= this.extractAt) { this.extractAt = 0; this.callExtraction(); }
  const e = o.ext; if (e.called && !this.over) {
    e.eta -= dt; if (e.eta <= 8 && !e.landed) { e.shipZ = Math.max(0, e.shipZ - dt * 34); if (Math.random() < dt * 2) this.hearAt('thrust', e.pad.x, e.pad.y, 1400, 0.5); }
    if (e.eta <= 0 && !e.landed) { e.landed = true; e.shipZ = 0; this.tellAll('banner', ['DROPSHIP DOWN', 'Get your crew on the pad!', '#ffd04a', 3]); this.sounds.push({ x: e.pad.x, y: e.pad.y, t: this.t, by: this.decoySrc, r: 1400 }); }
    if (e.landed) {
      const R = 78, alive = this.crewAlive(), onPad = c => d2(c.x, c.y, e.pad.x, e.pad.y) < R * R;
      // crew bots run for the ship once it's down
      alive.forEach((m, k) => { if (m.bot && m.ai && !m.knocked) { m.ai.order = 'hold'; const a = k * 2.1; m.ai.hold = { x: e.pad.x + Math.cos(a) * 18, y: e.pad.y + Math.sin(a) * 12 }; } });
      if (alive.length && alive.every(onPad)) e.board += dt; else e.board = Math.max(0, e.board - dt * 0.5);
      if (e.board > 2.2) this.extracted();
    }
  }
  // HUD line
  const m = this.monster; let h = '';
  if (m && m.state === 'shattered' && m.seenShatter) h = 'IT REFORMS IN ' + Math.max(0, Math.ceil(m.reformAt - this.t));
  else if (e.called) h = e.landed ? 'BOARD THE DROPSHIP' : 'EXTRACTION IN ' + Math.max(0, Math.ceil(e.eta));
  else if (m && m.state === 'vent' && P && m.ventTo && d2(m.ventTo.x, m.ventTo.y, P.x, P.y) < 260 * 260 && m.ventT < 2.5) h = 'THE VENTS ARE RATTLING';
  this.monsterHUD = h;
};
Match.prototype.extracted = function () {
  if (this.over) return; this.over = true; const P = this.player;
  UI.banner('EXTRACTED', 'You escaped Dead Sector', '#5aff8a', 4); Sound.play('win'); if (Net.m === this) Net.endAll(true);
  for (const c of this.chars) if (c.alive) c.hidden = true;
  setTimeout(() => Game.match === this && Game.endMatch({ sector: true, night: true, win: true, place: 1, teams: 1, kills: 0, dmg: Math.round(P.dmg), mode: this.o.mode, ranked: false, time: this.t, objs: 4, teamKills: 0 }), 2200);
};
Match.prototype.sectorLost = function () {
  if (this.over) return; this.over = true; const P = this.player; Sound.play('lose'); if (Net.m === this) Net.endAll(false);
  setTimeout(() => Game.match === this && Game.endMatch({ sector: true, night: true, win: false, place: 0, teams: 1, kills: 0, dmg: Math.round(P.dmg), mode: this.o.mode, ranked: false, time: this.t, objs: this.objCount(), teamKills: 0 }), 2600);
};

/* ---------------- objective interactions ---------------- */
Match.prototype.sectorInteractables = function (c, out) {
  const o = this.obj; if (!o) return; const near = (x, y, r) => d2(c.x, c.y, x, y) < r * r && this.noWall(c.x, c.y, x, y);
  if (!o.power.done) {
    if (near(o.power.panel.x, o.power.panel.y, 24)) out.push({ type: 'breaker', p: o.power.panel, x: o.power.panel.x, y: o.power.panel.y, hold: 0.8, d: -40 });
    for (const b of o.power.boxes) if (!b.on && near(b.x, b.y, 24)) out.push({ type: 'junction', p: b, x: b.x, y: b.y, hold: 1.5, d: -50 });
  }
  if (!o.comms.done && near(o.comms.x, o.comms.y, 26)) out.push({ type: 'comms', p: o.comms, x: o.comms.x, y: o.comms.y, hold: 99, d: -60 });
  if (!o.fuel.done && near(o.fuel.valve.x, o.fuel.valve.y, 24)) out.push({ type: 'fuel', p: o.fuel, x: o.fuel.valve.x, y: o.fuel.valve.y, hold: 99, d: -60 });
  if (!o.keys.open && near(o.keys.gate.panel.x, o.keys.gate.panel.y, 26)) out.push({ type: 'gate', p: o.keys.gate, x: o.keys.gate.panel.x, y: o.keys.gate.panel.y, hold: 3, d: -70 });
};
// continuous objectives (comms / fuel) and the gate rules; returns true if it handled this frame
Match.prototype.sectorHold = function (c, tgt, k, dt) {
  const o = this.obj;
  if (tgt.type === 'comms') {
    if (!o.power.done) { if (k.usePressed) this.tell(c, 'toast', ['No power — restore the substation first', '#ffb347']); return true; }
    if (k.use) { o.comms.prog = Math.min(o.comms.need, o.comms.prog + dt); o.comms.active = true; if (Math.random() < 0.3) this.spawnParticle(o.comms.x + rand(-4, 4), o.comms.y - 12, { vy: -20, life: 0.5, size: 1, col: '#4af0ff', glow: 1 }); if (o.comms.prog >= o.comms.need) this.objDone('comms', 'RESCUE PING SENT', 'Command heard you. So did something else.'); }
    return true;
  }
  if (tgt.type === 'fuel') {
    if (k.use) { o.fuel.prog = Math.min(o.fuel.need, o.fuel.prog + dt); o.fuel.noiseT -= dt; if (o.fuel.noiseT <= 0) { o.fuel.noiseT = 1.3; this.sounds.push({ x: o.fuel.valve.x, y: o.fuel.valve.y, t: this.t, by: this.decoySrc, r: 560 }); this.hearAt('clatter', o.fuel.valve.x, o.fuel.valve.y, 560, 0.9); }
      if (o.fuel.prog >= o.fuel.need) this.objDone('fuel', 'FUEL LINE SEALED', 'The depot is safe to fly from'); }
    return true;
  }
  if (tgt.type === 'gate') {
    if (!o.power.done) { if (k.usePressed) this.tell(c, 'toast', ['The gate has no power', '#ffb347']); return true; }
    if (o.keys.got < o.keys.need) { if (k.usePressed) this.tell(c, 'toast', [`Gate locked — keycards ${o.keys.got}/${o.keys.need}`, '#ffb347']); return true; }
    const far = this.crewAlive().filter(m => !m.knocked && d2(m.x, m.y, o.keys.gate.x, o.keys.gate.y) > 150 * 150);
    if (far.length) { if (k.usePressed) this.tell(c, 'toast', ['Your whole crew has to be at the gate', '#ffb347']); c.act = null; return true; }
    return false; // normal hold-to-complete
  }
  return false;
};
Match.prototype.sectorComplete = function (c, tgt) {
  const o = this.obj;
  if (tgt.type === 'breaker') { o.power.read = true; Sound.play('ui'); this.nev({ t: 'ui', f: 'banner', a: ['REROUTE ORDER', o.power.order.map(b => b.cname).join(' → '), '#ffb347', 3.5] }); UI.banner('REROUTE ORDER', o.power.order.map(b => b.cname).join(' → '), '#ffb347', 3.5); this.feedMsg('Breaker order: ' + o.power.order.map(b => `<b style="color:${b.col}">${b.cname}</b>`).join(' → ')); return; }
  if (tgt.type === 'junction') {
    const b = tgt.p, want = o.power.order[o.power.step];
    if (b === want) { b.on = true; o.power.step++; Sound.play('shield', 0.6); this.light(b.x, b.y - 8, 50, b.col, 0.5); for (let i = 0; i < 10; i++) this.spawnParticle(b.x, b.y - 8, { vx: rand(-50, 50), vy: rand(-60, 0), life: 0.4, size: 1, col: b.col, glow: 1, grav: 120 });
      if (o.power.step >= 4) { this.objDone('power', 'POWER RESTORED', 'Comms and the transit gate are online'); this.I.lights.forEach(l => { if (l.flick) l.flick = 0; l.r = (l.r || 40) * 1.15; }); this.powerOn = true; } }
    else { // wrong cable: a bang that carries through the whole block
      for (const bx of o.power.boxes) bx.on = false; o.power.step = 0; this.hearAt('sparkpop', b.x, b.y, 900, 1); this.sounds.push({ x: b.x, y: b.y, t: this.t, by: this.decoySrc, r: 750 });
      this.light(b.x, b.y - 8, 90, '#c8e8ff', 0.25); for (let i = 0; i < 24; i++) this.spawnParticle(b.x, b.y - 8, { vx: rand(-120, 120), vy: rand(-120, 20), life: 0.5, size: 1, col: pick(['#fff', '#c8e8ff', '#ffd04a']), glow: 1, grav: 200, type: 'spark' });
      this.damage(c, 8, null, 'shock'); if (c.remote) this.tell(c, 'banner', ['WRONG ROUTE', 'Follow the breaker order', '#ff4a4a', 2]); if (c.isPlayer) UI.banner('WRONG ROUTE', o.power.read ? 'Follow the breaker order' : 'Find the breaker panel for the order', '#ff4a4a', 2); }
    return;
  }
  if (tgt.type === 'gate') {
    o.keys.open = true; for (const bar of o.keys.gate.bars) { bar.open = true; bar.solid = 0; } this.I.buildPropGrid(); this.hearAt('gate', o.keys.gate.x, o.keys.gate.y, 1200, 1); this.sounds.push({ x: o.keys.gate.x, y: o.keys.gate.y, t: this.t, by: this.decoySrc, r: 900 });
    o.keys.done = true; this.objDone('keys', 'TRANSIT GATE OPEN', 'The landing pad is clear');
  }
};

/* ---------------- the hunter in the vents ---------------- */
// called from Fleshweaver.update in Dead Sector
Fleshweaver.prototype.sectorTick = function (dt) {
  const M = this.M; this.ventCd = (this.ventCd || 15) - dt * (M.ventCdBase || 1) * (this.enraged ? 1.6 : 1);
  if (this.state === 'vent') {
    this.ventT -= dt; const k = 1 - this.ventT / this.ventDur; const px = lerp(this.ventFrom.x, this.ventTo.x, k), py = lerp(this.ventFrom.y, this.ventTo.y, k);
    this.x = px; this.y = py; this.rattleT = (this.rattleT || 0) - dt;
    if (this.rattleT <= 0) { this.rattleT = this.ventT < 2 ? 0.25 : rand(0.5, 0.9); M.hearAt('rattle', px, py, 330, this.ventT < 2 ? 1 : 0.6, '#c8c8d8'); }
    const a = this.ventTo; if (this.ventT < 1.6) { // the tell, right before it comes out
      if (a.kind === 'ceiling' && Math.random() < 0.6) M.spawnParticle(a.x + rand(-6, 6), a.y - 40 + rand(-4, 4), { vy: rand(30, 60), life: 0.7, size: 1, col: '#8a8090', grav: 80 });
      if (a.kind === 'vent' && Math.random() < 0.3) M.spawnParticle(a.x + rand(-4, 4), a.y, { vx: rand(-20, 20), vy: rand(-30, -10), life: 0.4, size: 1, col: '#5a5a6a', grav: 100 });
      if (a.kind === 'door' && Math.random() < 0.25) M.spawnParticle(a.x + rand(-6, 6), a.y + 2, { vx: rand(-15, 15), vy: 0, life: 0.8, size: 1, col: '#3a0610', drag: 2 });
    }
    if (this.ventT <= 0) this.ambushOut();
    return true;
  }
  if (this.state === 'lurk') { // waiting just around a blind corner
    this.vx *= 0.8; this.vy *= 0.8; this.lurkT -= dt; const t = this.ambTgt;
    if (!t || !t.alive || this.lurkT <= 0 || d2(t.x, t.y, this.x, this.y) < 75 * 75 || this.lit) { this.state = 'hunt'; this.tgt = t; this.seenT = M.t; this.last = t ? { x: t.x, y: t.y } : null; this.lungeCd = 0; this.grabCd = Math.min(this.grabCd, 0.6); M.hearAt('fw_shriek', this.x, this.y, 600, 1, '#ff3a3a'); }
    return true;
  }
  if (this.landT > 0) { this.landT -= dt; }
  // going into the vents to set up an ambush
  if (this.ventCd <= 0 && !this.grab && !this.eat && (this.state === 'roam' || this.state === 'investigate' || (this.state === 'hunt' && M.t - this.seenT > 2))) {
    const crew = M.chars.filter(c => c.alive && c.state === 'ground'); if (!crew.length) return false;
    const seen = crew.some(c => M.inBeam(c, this.x, this.y - 6, this.r) || d2(c.x, c.y, this.x, this.y) < 120 * 120);
    if (seen) { this.ventCd = 3; return false; }
    // pick a victim: the loneliest, then the best ambush spot near them that they can't see
    const t = crew.slice().sort((a, b) => crew.filter(o => o !== b && d2(o.x, o.y, b.x, b.y) < 100 * 100).length - crew.filter(o => o !== a && d2(o.x, o.y, a.x, a.y) < 100 * 100).length || Math.random() - 0.5)[0];
    let best = null, bs = -1e9;
    for (const a of M.I.ambush) {
      const d = Math.sqrt(d2(a.x, a.y, t.x, t.y)); if (d < 55 || d > 175) continue;
      const vis = M.I.los(t.x, t.y - 7, a.x, a.y - 6), lit = M.inBeam(t, a.x, a.y - 6), behind = Math.abs(angDiff(t.aim, Math.atan2(a.y - t.y, a.x - t.x)));
      if (a.kind === 'corner' && vis) continue; if (lit) continue;
      const s = behind * 40 - Math.abs(d - 110) * 0.6 + (a.kind === 'corner' ? 25 : a.kind === 'ceiling' ? 20 : 0) + (a.kind === this.lastAmb ? -45 : 0) + rand(0, 30) + (crew.some(o => o !== t && d2(o.x, o.y, a.x, a.y) < 70 * 70) ? -80 : 0);
      if (s > bs) { bs = s; best = a; }
    }
    this.ventCd = rand(SECTOR.ventCd[0], SECTOR.ventCd[1]); if (!best) return false;
    this.release(); this.state = 'vent'; this.ambTgt = t; this.ventFrom = { x: this.x, y: this.y }; this.ventTo = best;
    this.ventDur = this.ventT = clamp(Math.sqrt(d2(this.x, this.y, best.x, best.y)) / 240, 2.5, 7) + rand(0, 1.5);
    M.hearAt('squelch', this.x, this.y, 400, 0.9); for (let i = 0; i < 10; i++) M.spawnParticle(this.x, this.y - 4, { vx: rand(-50, 50), vy: rand(-60, 0), life: 0.5, size: 1, col: pick(['#a8202e', '#5a0a14']), grav: 200 });
    return true;
  }
  return false;
};
Fleshweaver.prototype.ambushOut = function () {
  const M = this.M, a = this.ventTo, t = this.ambTgt; this.x = a.x; this.y = a.y; this.vx = this.vy = 0; for (const L of this.legs) { L.st = 'free'; L.tx = this.x; L.ty = this.y; }
  this.ambKind = a.kind; this.lastAmb = a.kind; this.st = 0;
  if (a.kind === 'corner') { this.state = 'lurk'; this.lurkT = rand(4, 7); return; }
  this.state = 'hunt'; this.tgt = t; this.seenT = M.t; this.last = t ? { x: t.x, y: t.y } : null; this.lungeCd = a.kind === 'ceiling' ? 0.6 : 0.2; this.grabCd = Math.min(this.grabCd, 1);
  this.landT = 0.6; this.ambAnim = { kind: a.kind, t: 0.6 };
  if (a.kind === 'vent') { M.hearAt('grate', a.x, a.y, 600, 1, '#ff3a3a'); for (let i = 0; i < 16; i++) M.spawnParticle(a.x, a.y - 4, { vx: rand(-90, 90), vy: rand(-140, -40), life: 0.6, size: 1, col: pick(['#8a8a9a', '#5a5a6a', '#a8202e']), grav: 260 }); const g = M.I.props.find(p => p.type === 'grate' && d2(p.x, p.y, a.x, a.y) < 4); if (g) g.broken = true; }
  else if (a.kind === 'ceiling') { M.hearAt('thump', a.x, a.y, 600, 1, '#ff3a3a'); M.shake(0.4, a.x, a.y); for (let i = 0; i < 18; i++) M.spawnParticle(a.x + rand(-10, 10), a.y - rand(0, 30), { vx: rand(-40, 40), vy: rand(20, 90), life: 0.7, size: randi(1, 2), col: pick(['#8a8090', '#5a5060']), grav: 120 }); }
  else if (a.kind === 'door') M.hearAt('slither', a.x, a.y, 500, 1, '#ff3a3a');
  M.hearAt('fw_shriek', a.x, a.y, 700, 1, '#ff3a3a');
  if (t && t.bot && M.player && t.team === M.player.team) M.say(t, pick(['WHAT—', "IT'S HERE!", 'Behind me!']));
};

/* ---------------- drawing ---------------- */
function drawSectorProp(g, o, t) {
  const x = Math.round(o.x), y = Math.round(o.y);
  switch (o.type) {
    case 'grate': { g.fillStyle = '#12141c'; g.fillRect(x - 6, y - 4, 12, 8); if (o.broken) { g.fillStyle = '#05060a'; g.fillRect(x - 5, y - 3, 10, 6); g.fillStyle = '#3a0610'; g.fillRect(x - 3, y - 1, 6, 2); } else { g.fillStyle = '#3a3e4c'; for (let i = -5; i < 6; i += 2) g.fillRect(x + i, y - 3, 1, 6); g.fillStyle = '#5a5e6c'; g.fillRect(x - 6, y - 4, 12, 1); } break; }
    case 'door': { g.fillStyle = '#2a2e3a'; if (o.horiz) { g.fillRect(x - 16, y - 3, 9, 6); g.fillStyle = '#4a5064'; g.fillRect(x - 16, y - 3, 9, 1); g.fillStyle = '#ffb347'; g.fillRect(x - 9, y - 1, 1, 1); } else { g.fillRect(x - 3, y - 16, 6, 9); g.fillStyle = '#4a5064'; g.fillRect(x - 3, y - 16, 6, 1); } break; }
    case 'junction': { g.fillStyle = OUT; g.fillRect(x - 5, y - 14, 10, 14); g.fillStyle = '#3a3e4c'; g.fillRect(x - 4, y - 13, 8, 12); g.fillStyle = o.on ? o.col : shade(o.col, -0.55); g.fillRect(x - 3, y - 11, 6, 3); g.fillStyle = '#1a1c24'; g.fillRect(x - 3, y - 6, 6, 4); if (o.on) { g.fillStyle = o.col; g.fillRect(x - 2, y - 5, 4, 1); } else if (Math.sin(t * 20 + x) > 0.95) { g.fillStyle = '#fff'; g.fillRect(x + 2, y - 4, 1, 1); } break; }
    case 'breaker': { g.fillStyle = OUT; g.fillRect(x - 6, y - 15, 12, 15); g.fillStyle = '#4a4e5c'; g.fillRect(x - 5, y - 14, 10, 13); JUNC_COLS.forEach((c, i) => { g.fillStyle = c[1]; g.fillRect(x - 4 + i * 2 + (i > 1 ? 1 : 0), y - 12, 1, 4); }); g.fillStyle = '#ffd04a'; g.fillRect(x - 4, y - 6, 8, 1); break; }
    case 'terminal': { g.fillStyle = OUT; g.fillRect(x - 7, y - 16, 14, 16); g.fillStyle = '#2a3040'; g.fillRect(x - 6, y - 15, 12, 14); g.fillStyle = Math.sin(t * 6) > 0 ? '#4af0ff' : '#2a8aa0'; g.fillRect(x - 5, y - 14, 10, 6); g.fillStyle = '#5aff8a'; g.fillRect(x - 4, y - 5, 8, 2); break; }
    case 'valve': { g.fillStyle = OUT; g.fillRect(x - 5, y - 9, 10, 9); g.fillStyle = '#c83a2a'; g.fillRect(x - 4, y - 8, 8, 2); g.fillRect(x - 1, y - 8, 2, 7); g.fillStyle = '#7a7a8a'; g.fillRect(x - 2, y - 3, 4, 3); break; }
    case 'pipe': { g.fillStyle = OUT; g.fillRect(x - 2, y - 5, (o.len || 8) * TS, 6); g.fillStyle = '#6a6a7a'; g.fillRect(x - 1, y - 4, (o.len || 8) * TS - 2, 4); g.fillStyle = '#8a8a9a'; g.fillRect(x - 1, y - 4, (o.len || 8) * TS - 2, 1); g.fillStyle = '#4a3a10'; g.fillRect(x + TS * 2 - 2, y - 4, 3, 4); break; }
    case 'gatebar': { if (o.open) { g.fillStyle = '#2a2e3a'; g.fillRect(x - 7, y - 2, 14, 3); break; } g.fillStyle = OUT; g.fillRect(x - 8, y - 22, 16, 22); g.fillStyle = '#4a5064'; g.fillRect(x - 7, y - 21, 14, 20); g.fillStyle = '#ffd04a'; for (let i = 0; i < 3; i++) g.fillRect(x - 7, y - 18 + i * 6, 14, 2); g.fillStyle = '#2a2e3a'; for (let i = 0; i < 3; i++) g.fillRect(x - 7 + i * 5, y - 16 + i * 6, 3, 2); break; }
    case 'gatepanel': { g.fillStyle = OUT; g.fillRect(x - 5, y - 14, 10, 14); g.fillStyle = '#3a3e4c'; g.fillRect(x - 4, y - 13, 8, 12); g.fillStyle = '#ff4a4a'; g.fillRect(x - 3, y - 11, 6, 3); g.fillStyle = '#ffd04a'; g.fillRect(x - 2, y - 6, 4, 2); break; }
    case 'padlight': { g.fillStyle = OUT; g.fillRect(x - 2, y - 3, 4, 4); g.fillStyle = Math.sin(t * 4 + x) > 0 ? '#ffd04a' : '#5a4a2a'; g.fillRect(x - 1, y - 2, 2, 2); break; }
    default: return false;
  }
  return true;
}
const SECTOR_PROPS = { grate: 1, door: 1, junction: 1, breaker: 1, terminal: 1, valve: 1, pipe: 1, gatebar: 1, gatepanel: 1, padlight: 1 };
Match.prototype.renderSectorWorld = function (g) {
  const o = this.obj, t = this.t; if (!o) return;
  for (const c of o.keys.cards) if (!c.taken) { const x = Math.round(c.x), y = Math.round(c.y - 3 + Math.sin(t * 3 + c.ph)); g.fillStyle = OUT; g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle = '#4af0ff'; g.fillRect(x - 3, y - 2, 6, 4); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 1, 3, 1); }
  // fuel puddle
  if (!o.fuel.done) { g.globalAlpha = 0.5; g.fillStyle = '#5a5020'; g.beginPath(); g.ellipse(o.fuel.leak.x + 4, o.fuel.leak.y + 6, 14 + Math.sin(t) * 1, 5, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  // dropship coming down onto the pad
  const e = o.ext; if (e.called && e.eta < 8) { const sx = e.pad.x, sy = e.pad.y - e.shipZ * 0.7; g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(sx, e.pad.y + 10, 44 * (1 - e.shipZ / 400), 16, 0, 0, TAU); g.fill(); g.save(); g.translate(sx, sy); g.scale(0.8, 0.8); drawBus(g, 0, 0, -Math.PI / 2, t); g.restore(); }
  // monster dropping from the ceiling: shadow first
  const m = this.monster; if (m && m.ambAnim && m.ambAnim.kind === 'ceiling' && m.ambAnim.t > 0) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(m.x, m.y + 3, m.r * (1.4 - m.ambAnim.t), m.r * 0.5, 0, 0, TAU); g.fill(); }
};
Match.prototype.renderSectorLights = function (L, inView) {
  const o = this.obj, t = this.t; if (!o) return;
  for (const b of o.power.boxes) if (inView(b.x, b.y, 40)) drawGlow(L, b.x, b.y - 10, b.on ? 34 : 12, b.col, b.on ? 0.8 : 0.35);
  if (inView(o.power.panel.x, o.power.panel.y, 40)) drawGlow(L, o.power.panel.x, o.power.panel.y - 10, 16, '#ffd04a', 0.4);
  if (inView(o.comms.x, o.comms.y, 60)) drawGlow(L, o.comms.x, o.comms.y - 12, this.powerOn ? 46 : 14, '#4af0ff', this.powerOn ? 0.8 : 0.3);
  for (const c of o.keys.cards) if (!c.taken && inView(c.x, c.y, 30) && Math.sin(t * 5 + c.ph) > 0.2) drawGlow(L, c.x, c.y - 4, 14, '#4af0ff', 0.7);
  if (!o.fuel.done && inView(o.fuel.valve.x, o.fuel.valve.y, 40)) drawGlow(L, o.fuel.valve.x, o.fuel.valve.y - 6, 14, '#ff4a2a', 0.5);
  if (inView(o.keys.gate.panel.x, o.keys.gate.panel.y, 40)) drawGlow(L, o.keys.gate.panel.x, o.keys.gate.panel.y - 10, 18, o.keys.open ? '#5aff8a' : '#ff4a4a', 0.6);
  if (o.ext.called) { const p = o.ext.pad; if (inView(p.x, p.y, 120)) drawGlow(L, p.x, p.y, 110, '#ffd04a', 0.35 + 0.15 * Math.sin(t * 4)); }
};
/* objective markers at the edge of the screen */
Match.prototype.renderSectorUI = function (u, sx, sy) {
  const o = this.obj, P = this.player; if (!o || !P) return; const SW = innerWidth, SH = innerHeight; const t = this.t;
  const marks = [];
  if (!o.power.done) marks.push({ x: o.power.panel.x, y: o.power.panel.y, txt: 'POWER', col: '#ffb347' });
  if (!o.comms.done) marks.push({ x: o.comms.x, y: o.comms.y, txt: 'COMMS', col: '#4af0ff' });
  if (!o.fuel.done) marks.push({ x: o.fuel.valve.x, y: o.fuel.valve.y, txt: 'FUEL', col: '#ff6a3a' });
  if (!o.keys.open && o.keys.got >= o.keys.need) marks.push({ x: o.keys.gate.panel.x, y: o.keys.gate.panel.y, txt: 'GATE', col: '#5aff8a' });
  if (o.ext.called) marks.push({ x: o.ext.pad.x, y: o.ext.pad.y, txt: 'EXTRACT', col: '#ffd04a' });
  u.font = '10px Silkscreen, monospace';
  for (const m of marks) {
    const X = sx(m.x), Y = sy(m.y - 20); const on = X > 30 && X < SW - 30 && Y > 30 && Y < SH - 30; const d = Math.round(Math.sqrt(d2(P.x, P.y, m.x, m.y)) / 16);
    const ex = clamp(X, 34, SW - 34), ey = clamp(Y, 70, SH - 90);
    u.globalAlpha = on ? 0.85 : 0.65; u.fillStyle = 'rgba(0,0,0,0.6)'; u.fillRect(ex - 28, ey - 9, 56, 18); u.fillStyle = m.col; u.fillText(m.txt + ' ' + d + 'm', ex, ey + 1);
    if (!on) { const a = Math.atan2(Y - SH / 2, X - SW / 2); u.beginPath(); u.moveTo(ex + Math.cos(a) * 34, ey + Math.sin(a) * 18); u.lineTo(ex + Math.cos(a + 2.6) * 26, ey + Math.sin(a + 2.6) * 14); u.lineTo(ex + Math.cos(a - 2.6) * 26, ey + Math.sin(a - 2.6) * 14); u.fill(); }
  }
  u.globalAlpha = 1;
  // keycard signal strength
  const left = o.keys.cards.filter(c => !c.taken); if (left.length) { const nd = Math.min(...left.map(c => Math.sqrt(d2(c.x, c.y, P.x, P.y)))); const s = nd < 140 ? 'STRONG' : nd < 300 ? 'MEDIUM' : nd < 520 ? 'WEAK' : 'NONE'; u.font = '11px Silkscreen, monospace'; u.textAlign = 'left'; u.fillStyle = s === 'STRONG' ? '#4af0ff' : s === 'NONE' ? '#5a6070' : '#8ac8d8'; u.fillText('KEYCARD SIGNAL: ' + s, 14, SH - (SH > SW ? 130 : 36)); u.textAlign = 'center'; }
  // progress rings for continuous objectives
  const n = P.near; if (n && (n.type === 'comms' || n.type === 'fuel')) { const p = n.type === 'comms' ? o.comms.prog / o.comms.need : o.fuel.prog / o.fuel.need; ring(u, sx(n.x), sy(n.y - 14), 18, p, n.type === 'comms' ? '#4af0ff' : '#ff6a3a'); }
};
Match.prototype.sectorLabel = function (n) {
  const o = this.obj;
  switch (n.type) {
    case 'breaker': return 'Read breaker panel';
    case 'junction': return 'Reroute ' + n.p.cname + ' cable' + (o.power.read ? ` (next: ${o.power.order[o.power.step].cname})` : '');
    case 'comms': return o.power.done ? `Hold to decrypt rescue ping — ${Math.floor(o.comms.prog / o.comms.need * 100)}% (LOUD)` : 'Comms terminal — no power';
    case 'fuel': return `Hold to seal the fuel line — ${Math.floor(o.fuel.prog / o.fuel.need * 100)}% (noisy)`;
    case 'gate': return !o.power.done ? 'Transit gate — no power' : o.keys.got < o.keys.need ? `Transit gate — keycards ${o.keys.got}/${o.keys.need}` : 'Unlock the transit gate (whole crew)';
  }
  return '';
};
// HUD objective list (HTML)
Match.prototype.sectorObjHTML = function () {
  const o = this.obj; const row = (done, txt, sub, locked) => `<div class="ob ${done ? 'done' : ''} ${locked ? 'lock' : ''}"><i>${done ? '✔' : locked ? '🔒' : '◻'}</i><span>${txt}${sub ? `<em>${sub}</em>` : ''}</span></div>`;
  let h = row(o.power.done, 'RESTORE POWER', o.power.done ? '' : (o.power.read ? 'Order: ' + o.power.order.map(b => `<b style="color:${b.col}">${b.cname[0]}</b>`).join(' ') + ` · ${o.power.step}/4` : 'Find the breaker panel · ' + o.power.step + '/4'));
  h += row(o.comms.done, 'SEND RESCUE PING', o.comms.done ? '' : Math.floor(o.comms.prog / o.comms.need * 100) + '% decrypted', !o.power.done);
  h += row(o.keys.done, 'OPEN TRANSIT GATE', o.keys.done ? '' : `Keycards ${o.keys.got}/${o.keys.need} · go together`, !o.power.done);
  h += row(o.fuel.done, 'SEAL FUEL LEAK', o.fuel.done ? '' : Math.floor(o.fuel.prog / o.fuel.need * 100) + '% · lure it away with flares');
  if (o.ext.called) h += row(false, 'EXTRACT', o.ext.landed ? 'Everyone on the pad!' : Math.ceil(o.ext.eta) + 's');
  return h;
};

/* ---------------- card art ---------------- */
function drawSectorArt(g, W, H, t, A) {
  g.fillStyle = '#0c0d14'; g.fillRect(0, 0, W, H);
  // corridor floor tiles & walls
  for (let y = 30; y < H; y += 8) for (let x = 0; x < W; x += 8) { g.fillStyle = (x / 8 + y / 8) % 2 ? '#22242e' : '#1c1e28'; g.fillRect(x, y, 8, 8); }
  g.fillStyle = '#3a3e4c'; g.fillRect(0, 18, W, 12); g.fillStyle = '#4a5064'; g.fillRect(0, 18, W, 2); g.fillStyle = '#2a2e3a'; g.fillRect(0, 30, W, 3);
  g.fillStyle = '#3a3e4c'; g.fillRect(120, 30, 10, 60); g.fillStyle = '#4a5064'; g.fillRect(120, 30, 2, 60);
  // a door jammed half open, and a vent grate with something inside
  g.fillStyle = '#2a2e3a'; g.fillRect(60, 20, 16, 12); g.fillStyle = '#05060a'; g.fillRect(64, 28, 10, 3);
  g.fillStyle = '#12141c'; g.fillRect(150, 76, 16, 10); g.fillStyle = '#3a3e4c'; for (let i = 0; i < 8; i++) g.fillRect(151 + i * 2, 77, 1, 8);
  for (let i = 0; i < 4; i++) { if (((t * 1.2 + i * 0.8) % 3) < 0.2) continue; g.fillStyle = i % 2 ? '#ff2a1a' : '#ffd04a'; g.fillRect(153 + i * 3, 80 + (i % 2), 1, 1); }
  // flickering broken lamp
  const lampOn = Math.sin(t * 13) * Math.sin(t * 3.1) > -0.2;
  drawAstronaut(g, 46, 80, { look: A.look[2], aim: -0.05 + Math.sin(t * 0.6) * 0.15, phase: t * 3, moving: true, moveAng: 0, recoil: 0, flash: 0, gun: GUNS.pistol.look, t });
  const D = A.dark2 || (A.dark2 = mkCanvas(W, H)); const [dc, dg] = D; dg.globalCompositeOperation = 'source-over'; dg.fillStyle = 'rgba(4,4,10,0.84)'; dg.fillRect(0, 0, W, H); dg.globalCompositeOperation = 'destination-out';
  const ox = 56, oy = 74, aim = -0.05 + Math.sin(t * 0.6) * 0.15; dg.save(); dg.beginPath(); dg.moveTo(ox, oy); dg.arc(ox, oy, 110, aim - 0.3, aim + 0.3); dg.closePath(); dg.clip(); const gr = dg.createRadialGradient(ox, oy, 0, ox, oy, 110); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = gr; dg.fillRect(0, 0, W, H); dg.restore();
  const sg = dg.createRadialGradient(46, 72, 0, 46, 72, 22); sg.addColorStop(0, 'rgba(0,0,0,0.85)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = sg; dg.fillRect(0, 0, W, H);
  const vg2 = dg.createRadialGradient(158, 80, 0, 158, 80, 16); vg2.addColorStop(0, 'rgba(0,0,0,0.5)'); vg2.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = vg2; dg.fillRect(0, 0, W, H);
  if (lampOn) { const lg = dg.createRadialGradient(90, 34, 0, 90, 34, 34); lg.addColorStop(0, 'rgba(0,0,0,0.8)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = lg; dg.fillRect(0, 0, W, H); }
  g.drawImage(dc, 0, 0);
  if (lampOn) { g.fillStyle = '#ffe0b0'; g.fillRect(88, 30, 4, 2); }
  for (let i = 0; i < 4; i++) { if (((t * 1.2 + i * 0.8) % 3) < 0.2) continue; g.fillStyle = i % 2 ? '#ff2a1a' : '#ffd04a'; g.fillRect(153 + i * 3, 80 + (i % 2), 1, 1); }
  const vig = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,20,30,0.45)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);
}
