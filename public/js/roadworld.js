'use strict';
/* ===================== VOIDCREW — A LONG ROAD: the world =====================
   One very long strip of frozen country, ~11,800 tiles from your garage to Grandma Gene's porch.
   Too big to paint up front, so the ground is painted in chunks just ahead of the truck and the
   old ones are thrown away. Every tile is painted from a hash of its position, so the same seed
   paints the same road on every friend's screen, in any order.                                   */
const RD = { H: 56, CW: 48, W: 11820, START: 44, ROADW: 2.7, MID: 28, KEEP: 6 };
const RG = { SNOW: 30, ROAD: 31, SHOULDER: 32, ICE: 33, GRAVEL: 34, WOOD: 35, CONC: 36, TILE: 37, PAVE: 38, BRIDGE: 39 };
const RM = { ROCK: 10, WOOD: 11, BRICK: 12, CONC: 13, RUIN: 14 };
const BIOMES = [
  { n: 'Hollow Pines', x0: 0, snow: ['#dfe6f2', '#d8e0ee', '#e6ecf6'], shade: '#b9c4dc', rock: ['#565a6c', '#686c80', '#eef2fa'], ruin: '#6a4a3a', amb: '#d0a2ae', mood: 'frost' },
  { n: 'Rustbelt Flats', x0: 2300, snow: ['#d2cbca', '#c8c0be', '#dad4d2'], shade: '#a89a98', rock: ['#5a4a46', '#6e5a52', '#e2dad6'], ruin: '#5a4034', amb: '#b08a9a', mood: 'wilds' },
  { n: 'Frostwood', x0: 4700, snow: ['#d4e0f2', '#cad8ee', '#dce6f6'], shade: '#a2b4da', rock: ['#46506a', '#56627e', '#eef4fc'], ruin: '#3a3a4a', amb: '#8a86b4', mood: 'frost' },
  { n: 'Neon Necropolis', x0: 7100, snow: ['#b8bccc', '#b0b4c6', '#c2c6d6'], shade: '#8a8ea6', rock: ['#3a3c4e', '#4a4c62', '#cfd2e0'], ruin: '#2a2c3c', amb: '#7a70a8', mood: 'orbit' },
  { n: 'Silverpeak Pass', x0: 9500, snow: ['#e6eefa', '#dee8f8', '#eef4fc'], shade: '#b4c2e4', rock: ['#5a6078', '#6e7690', '#f6f9ff'], ruin: '#4a4a5a', amb: '#7c84b8', mood: 'frost' }
];
const FORK_X = [760, 1180, 2160, 2620, 3220, 4120, 4560, 6150, 6700, 7350, 8250, 8760, 9350, 10560, 11000];
const DEPOT_X = [1680, 3700, 5760, 7880, 9900];
const TUNNEL = [10120, 10330], LAKE = [5180, 5330];
function biomeOf(x) { let b = 0; for (let i = 0; i < BIOMES.length; i++) if (x >= BIOMES[i].x0) b = i; return b; }
function hsh(x, y, s) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

class RoadWorld {
  constructor(seed, opt) {
    opt = opt || {}; this.seed = seed; this.rng = mkRng(seed); this.road = !opt.W;
    const W = opt.W || RD.W, H = opt.H || RD.H; this.W = W; this.H = H; this.N = W; // N is the row stride (the rest of the game indexes y*N+x)
    this.t = new Uint8Array(W * H); this.gt = new Uint8Array(W * H); this.mat = new Uint8Array(W * H); this.reg = new Uint8Array(W * H); this.res = new Uint8Array(W * H);
    this.props = []; this.lights = []; this.buildings = []; this.pois = []; this.lootSpots = []; this.podSpots = []; this.ammoSpots = []; this.stations = [];
    this.encounters = []; this.depots = []; this.checkpoints = []; this.crates = []; this.spec = {};
    this.END = W - 46;
    this.gen();
    this.reach = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const v = this.t[i]; this.reach[i] = v === T_FLOOR || v === T_ICE ? 1 : 0; }
    this.buildGrids();
    this.chunks = new Map(); this.paintQ = [];
    const self = this; this.baseG = { _a: 1, _f: '#000', set globalAlpha(v) { this._a = v; }, get globalAlpha() { return this._a; }, set fillStyle(v) { this._f = v; }, get fillStyle() { return this._f; },
      fillRect(x, y, w, h) { const ch = self.chunks.get(Math.floor(x / (RD.CW * TS))); if (!ch || !ch.done) return; ch.g.globalAlpha = this._a; ch.g.fillStyle = this._f; ch.g.fillRect(x - ch.x0, y, w, h); ch.g.globalAlpha = 1; } };
  }
  r() { return this.rng(); } ri(a, b) { return Math.floor(a + this.rng() * (b - a + 1)); }
  idx(x, y) { return y * this.N + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
  get(x, y) { return this.in(x, y) ? this.t[y * this.N + x] : T_WALL; }
  set(x, y, v) { if (this.in(x, y)) this.t[y * this.N + x] = v; }
  walkT(x, y) { const v = this.get(x, y); return v === T_FLOOR || v === T_ICE || v === T_SHALLOW; }
  solid(px, py) { return !this.walkT(Math.floor(px / TS), Math.floor(py / TS)); }
  wallAt(px, py) { return this.get(Math.floor(px / TS), Math.floor(py / TS)) === T_WALL; }
  tileAt(px, py) { return this.get(Math.floor(px / TS), Math.floor(py / TS)); }
  gtAt(px, py) { const x = Math.floor(px / TS), y = Math.floor(py / TS); return this.in(x, y) ? this.gt[this.idx(x, y)] : 0; }
  regionAt() { return 99; }
  biomeAtPx(px) { return biomeOf(clamp(Math.floor(px / TS), 0, this.W - 1)); }
  los(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), n = Math.ceil(L / 6); for (let i = 1; i < n; i++) { const t = i / n; if (this.wallAt(ax + dx * t, ay + dy * t + 6)) return false; } return true; }
  tx(x) { return x * TS + 8; }
  path() { return null; }
  nearestWalk(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    for (let r = 0; r < 24; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = tx + dx, y = ty + dy; if (this.in(x, y) && this.walkT(x, y)) return { x: this.tx(x), y: this.tx(y) }; }
    return { x: px, y: py };
  }
  randomLandPoint(rng) { for (let k = 0; k < 200; k++) { const x = Math.floor(rng() * this.W), y = Math.floor(rng() * this.H); if (this.walkT(x, y)) return { x: this.tx(x), y: this.tx(y) }; } return { x: 800, y: RD.MID * TS }; }
  drawOcean() { } drawLiquids() { }

  /* ================= the route ================= */
  sep(u, L) { return 11.5 * smooth01(u / 30) * smooth01((L - u) / 30); }
  centerY(x) {
    const mid = RD.MID; let amp = 1;
    for (const F of this.forks) { const d = x < F.x ? F.x - x : x > F.x + F.L ? x - (F.x + F.L) : 0; amp = Math.min(amp, smooth01(d / 70)); }
    for (const dx of DEPOT_X) amp = Math.min(amp, smooth01((Math.abs(x - dx) - 26) / 60));
    amp = Math.min(amp, smooth01((x - 120) / 90), smooth01((this.END - 160 - x) / 120));
    if (x > TUNNEL[0] - 40 && x < TUNNEL[1] + 40) amp *= 0.35;
    const b = biomeOf(x); const A = b === 4 ? 11 : b === 2 ? 11.5 : 10.5;
    // winding: a long swing, a quicker bend on top, and the odd sharp kink
    let w = A * Math.sin(x / 64 + this.p1) + 4.6 * Math.sin(x / 27 + this.p2) + 2.2 * Math.sin(x / 13.5 + this.p3) * (0.5 + 0.5 * Math.sin(x / 210 + this.p1 * 2));
    w = 16.5 * Math.tanh(w / 16.5);
    let y = mid + amp * w;
    for (const F of this.forks) if (x >= F.x && x <= F.x + F.L) y = mid + F.side * this.sep(x - F.x, F.L);
    return y;
  }
  pave(x, cy, bridge) {
    for (let y = Math.floor(cy - 5); y <= Math.ceil(cy + 5); y++) {
      if (!this.in(x, y)) continue; const d = Math.abs(y + 0.5 - cy), i = this.idx(x, y);
      if (d < RD.ROADW) { this.t[i] = bridge ? T_FLOOR : this.t[i] === T_ICE ? T_ICE : T_FLOOR; this.gt[i] = this.gt[i] === RG.ICE ? RG.ICE : RG.ROAD; this.res[i] = Math.max(this.res[i], 1); }
      else if (d < RD.ROADW + 1.4 && this.gt[i] !== RG.ROAD) { if (this.t[i] === T_WALL) this.t[i] = T_FLOOR; if (this.gt[i] !== RG.ICE) this.gt[i] = RG.SHOULDER; this.res[i] = Math.max(this.res[i], 1); }
    }
  }
  /* ================= generation ================= */
  gen() {
    const W = this.W, H = this.H; const nz = vnoise(this.seed + 11), nz2 = vnoise(this.seed + 29);
    this.p1 = this.r() * TAU; this.p2 = this.r() * TAU; this.p3 = this.r() * TAU;
    this.forks = FORK_X.map((x, i) => ({ x, L: 150, D: 92 + this.ri(0, 24), side: this.r() < 0.5 ? -1 : 1, i }));
    // ground, biomes and the cliffs that hem the valley in
    for (let x = 0; x < W; x++) {
      const b = biomeOf(x), pass = b === 4 ? 3.2 : 0;
      const e1 = 2 + nz(x * 0.05, 3) * 3 + pass, e2 = H - 3 - nz(x * 0.05, 9) * 3 - pass;
      for (let y = 0; y < H; y++) { const i = this.idx(x, y); this.reg[i] = b; this.gt[i] = RG.SNOW; if (y < e1 || y > e2 || x < 1 || x > W - 2) { this.t[i] = T_WALL; this.mat[i] = RM.ROCK; } else this.t[i] = T_FLOOR; }
    }
    // frozen lake in the woods: the road runs straight across the ice
    for (let x = LAKE[0] - 20; x < LAKE[1] + 20; x++) for (let y = 4; y < H - 4; y++) { const i = this.idx(x, y); const cx = (LAKE[0] + LAKE[1]) / 2, k = Math.pow((x - cx) / ((LAKE[1] - LAKE[0]) / 2 + 12), 2) + Math.pow((y - RD.MID) / 22, 2); if (k < 1 + (nz2(x * 0.1, y * 0.1) - 0.5) * 0.4 && this.t[i] === T_FLOOR) { this.t[i] = T_ICE; this.gt[i] = RG.ICE; this.res[i] = 1; } }
    // the true route and the dead ends
    this.roadC = new Float32Array(W).fill(NaN); this.deadC = new Float32Array(W).fill(NaN);
    for (let x = RD.START; x <= this.END + 8; x++) this.roadC[x] = this.centerY(x);
    for (const F of this.forks) for (let x = F.x; x <= F.x + F.D; x++) this.deadC[x] = RD.MID - F.side * this.sep(x - F.x, F.L);
    // the tunnel through Silverpeak: solid rock right up to the shoulders
    for (let x = TUNNEL[0]; x <= TUNNEL[1]; x++) for (let y = 0; y < H; y++) { const i = this.idx(x, y); if (Math.abs(y + 0.5 - this.roadC[x]) > RD.ROADW + 1.2) { this.t[i] = T_WALL; this.mat[i] = RM.ROCK; this.res[i] = 2; } }
    for (let x = RD.START; x <= this.END + 8; x++) this.pave(x, this.roadC[x], false);
    for (const F of this.forks) for (let x = F.x; x <= F.x + F.D; x++) this.pave(x, this.deadC[x], false);
    // forks: the two branches are split by a ravine (or a rock wall); the wrong one ends at a collapsed bridge
    for (const F of this.forks) {
      const b = biomeOf(F.x), rock = b === 1 || b === 4;
      for (let x = F.x + 4; x <= F.x + F.L - 4; x++) {
        const yt = this.roadC[x], dead = x <= F.x + F.D; let y0, y1;
        if (dead) { const yd = this.deadC[x]; y0 = Math.min(yt, yd) + RD.ROADW + 1.4; y1 = Math.max(yt, yd) - RD.ROADW - 1.4; }
        else if (F.side > 0) { y0 = 0; y1 = yt - RD.ROADW - 1.4; } else { y0 = yt + RD.ROADW + 1.4; y1 = H; }
        for (let y = Math.ceil(y0); y < Math.floor(y1); y++) { if (!this.in(x, y)) continue; const i = this.idx(x, y); if (this.t[i] === T_WALL && this.mat[i] === RM.ROCK && (y < 4 || y > H - 5)) continue; if (rock) { this.t[i] = T_WALL; this.mat[i] = RM.ROCK; } else { this.t[i] = T_PIT; } this.res[i] = 2; this.gt[i] = RG.SNOW; }
      }
      // the collapsed bridge at the end of the dead branch
      const ex = F.x + F.D; for (let x = ex - 3; x <= ex + 6; x++) for (let y = 0; y < H; y++) { const i = this.idx(x, y); if (Math.abs(y + 0.5 - this.deadC[ex]) < RD.ROADW + 2.5 && (this.gt[i] === RG.ROAD || this.gt[i] === RG.SHOULDER || this.t[i] === T_FLOOR) && !(Math.abs(y + 0.5 - this.roadC[x]) < RD.ROADW + 2)) { this.t[i] = T_PIT; this.gt[i] = RG.SNOW; this.res[i] = 2; } }
      const ey = this.deadC[ex] * TS;
      for (let k = -2; k <= 2; k++) this.prop('rail', (ex - 4) * TS + 8, ey + k * 13, { broken: 1 });
      this.prop('barricade', (ex - 7) * TS, ey - 18, { solid: 7 }); this.prop('barricade', (ex - 8) * TS, ey + 16, { solid: 7 });
      this.prop('closed', (ex - 9) * TS, ey + 2, { solid: 4 });
      this.encounters.push({ x: (ex - 14) * TS, y: ey, type: 'mini', n: 5, nest: 1 }, { x: (ex - 10) * TS, y: ey + 10, type: biomeOf(ex) >= 2 ? 'runner' : 'zombie', n: 1 });
      this.prop('nest', (ex - 13) * TS, ey + 4, {});
      // a weathered signpost before the split: the arrows are scratched out
      const sx = F.x - 14, sy = this.roadC[sx]; this.prop('forksign', sx * TS + 8, (sy + F.side * -(RD.ROADW + 1.6)) * TS, { solid: 3 });
      this.checkpoints.push({ x: (F.x + F.L + 12) * TS, y: this.roadC[F.x + F.L + 12] * TS, a: 0, n: F.i === FORK_X.length - 1 ? 'past the last fork' : 'past fork ' + (F.i + 1) });
    }
    this.buildHome();
    for (let i = 0; i < DEPOT_X.length; i++) this.buildDepot(DEPOT_X[i], i);
    this.buildGrandma();
    this.decorate(nz2);
    this.placeEncounters();
    this.checkpoints.sort((a, b) => a.x - b.x);
    this.pois.push({ n: 'Home', cx: 20, cy: 30 }, { n: "Grandma Gene's", cx: this.W - 34, cy: 16 });
  }
  wallRect(x0, y0, w, h, mat, floor, res) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (!this.in(x, y)) continue; const i = this.idx(x, y); this.res[i] = res || 2; const edge = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1; this.t[i] = edge ? T_WALL : T_FLOOR; this.mat[i] = mat; this.gt[i] = floor; }
  }
  floorAt(x, y, gtp) { const i = this.idx(x, y); this.t[i] = T_FLOOR; this.gt[i] = gtp; }
  wallAtT(x, y, mat) { const i = this.idx(x, y); this.t[i] = T_WALL; this.mat[i] = mat; }
  prop(type, x, y, o) { const p = Object.assign({ type, x, y, seed: this.ri(0, 999) }, o || {}); this.props.push(p); return p; }
  light(x, y, r, col, o) { const l = Object.assign({ x, y, r, col, seed: this.r() * 10 }, o || {}); this.lights.push(l); return l; }

  /* ---------- home: the house, the TV, the garage with the broken-down truck ---------- */
  buildHome() {
    const S = this.spec;
    for (let x = 1; x < 50; x++) for (let y = 4; y < RD.H - 4; y++) { const i = this.idx(x, y); if (this.t[i] === T_WALL) this.t[i] = T_FLOOR; this.res[i] = Math.max(this.res[i], 1); }
    // the house: bedroom + kitchen at the back, living room at the front
    this.wallRect(6, 19, 19, 18, RM.WOOD, RG.WOOD);
    for (let y = 20; y < 27; y++) this.wallAtT(15, y, RM.WOOD); this.floorAt(15, 23, RG.WOOD); this.floorAt(15, 24, RG.WOOD);
    for (let x = 7; x < 24; x++) this.wallAtT(x, 27, RM.WOOD); for (const x of [10, 11, 19, 20]) this.floorAt(x, 27, RG.WOOD);
    for (let y = 20; y < 27; y++) for (let x = 16; x < 24; x++) this.gt[this.idx(x, y)] = RG.TILE;
    for (const x of [13, 14]) this.floorAt(x, 36, RG.WOOD); // front door
    // the garage, sharing the east wall
    this.wallRect(24, 22, 18, 14, RM.CONC, RG.CONC);
    for (let y = 22; y < 36; y++) if (y >= 22 && y <= 35) { this.wallAtT(24, y, RM.WOOD); } for (const y of [31, 32]) this.floorAt(24, y, RG.WOOD);
    const doorY = [25, 26, 27, 28, 29, 30, 31, 32]; for (const y of doorY) this.floorAt(41, y, RG.CONC);
    S.door = doorY.map(y => this.prop('gdoor', 41 * TS + 8, y * TS + 8, { solid: 8, k: 0 }));
    // driveway down to the road
    for (let x = 42; x < 50; x++) for (let y = 24; y < 34; y++) { const i = this.idx(x, y); this.t[i] = T_FLOOR; this.gt[i] = RG.CONC; this.res[i] = 1; }
    // living room
    S.tv = this.prop('tv', 13 * TS + 8, 28 * TS + 4, { solid: 5, on: 0 });
    this.prop('fireplace', 18 * TS + 8, 28 * TS + 2, { solid: 7 }); this.light(18 * TS + 8, 28 * TS - 2, 46, '#ff8a3a', { fire: 1 });
    this.prop('xmastree', 22 * TS + 6, 29 * TS + 6, { solid: 6 }); this.light(22 * TS + 6, 29 * TS - 6, 40, '#ffd04a', { xmas: 1 });
    this.prop('rug', 13 * TS + 8, 31 * TS + 8, { flat: 1 }); this.prop('couch', 13 * TS + 8, 34 * TS + 2, { solid: 9 });
    this.prop('lampin', 9 * TS, 34 * TS, { solid: 3 }); this.light(9 * TS, 34 * TS - 14, 42, '#ffd890');
    this.prop('photo', 8 * TS + 8, 28 * TS - 2, {});
    // kitchen + bedroom
    this.prop('fridge', 17 * TS, 20 * TS + 10, { solid: 6 }); for (let x = 19; x <= 22; x++) this.prop('counter', x * TS + 8, 20 * TS + 10, { solid: 6 });
    this.prop('table', 20 * TS + 8, 24 * TS + 4, { solid: 7 }); this.light(20 * TS, 23 * TS, 44, '#ffe0b0');
    this.prop('bed', 9 * TS + 8, 21 * TS + 12, { solid: 9 }); this.prop('dresser', 13 * TS, 20 * TS + 10, { solid: 5 }); this.light(11 * TS, 22 * TS, 36, '#ffc890', { dim: 1 });
    // garage
    this.prop('workbench', 29 * TS, 23 * TS + 8, { solid: 7 }); this.prop('toolwall', 33 * TS, 23 * TS + 2, {}); this.prop('shelf', 37 * TS + 8, 23 * TS + 8, { solid: 6 });
    this.prop('oilcan', 39 * TS + 8, 34 * TS + 6, { solid: 3 }); this.light(33 * TS, 26 * TS, 70, '#e8f4ff', { flick: 1 });
    S.truck = { x: 33 * TS + 4, y: 28.6 * TS, a: 0 };
    S.wheels = [[26.6, 24.2], [26.8, 33.6], [31.5, 34.2], [38.4, 33.8]].map(([x, y]) => ({ x: x * TS, y: y * TS }));
    S.spawn = { x: 13.5 * TS, y: 31.3 * TS };
    // the yard: snowman, mailbox, fence, a lamp
    this.prop('snowman', 9 * TS, 40 * TS, { solid: 5 }); this.prop('mailbox', 44 * TS, 36 * TS, { solid: 3 }); this.prop('lamp', 47 * TS, 23 * TS, { solid: 3 }); this.light(47 * TS, 23 * TS - 26, 64, '#ffe6b0');
    for (let x = 4; x < 40; x += 2) { if (x === 12 || x === 14) continue; this.prop('fence', x * TS + 8, 43 * TS, { solid: 4 }); }
    // christmas lights along the front of the house
    for (let x = 7; x < 24; x++) this.light(x * TS + 8, 36 * TS + 4, 10, ['#ff4a4a', '#5aff8a', '#ffd04a', '#4af0ff'][x % 4], { xmas: 2 });
    this.prop('sign', 49 * TS, 21 * TS, { solid: 3, txt: "GRANDMA GENE'S", sub: '1,180 km' });
    this.checkpoints.push({ x: 50 * TS, y: RD.MID * TS, a: 0, n: 'home' });
  }
  /* ---------- an energy station: pumps under a canopy, a little shop, dumpsters ---------- */
  buildDepot(DX, k) {
    const c = this.roadC[DX], side = c < RD.MID ? 1 : -1; const edge = c + side * (RD.ROADW + 1.4);
    const y0 = Math.round(side > 0 ? edge : edge - 14), y1 = y0 + 14;
    for (let x = DX - 16; x <= DX + 16; x++) for (let y = y0; y <= y1; y++) { if (!this.in(x, y)) continue; const i = this.idx(x, y); if (this.gt[i] === RG.ROAD) continue; this.t[i] = T_FLOOR; this.gt[i] = RG.CONC; this.res[i] = Math.max(this.res[i], 1); this.reg[i] = biomeOf(DX); }
    const py = Math.round(side > 0 ? edge + 4 : edge - 4) * TS + 8;
    const pumps = [this.prop('pump', (DX - 5) * TS, py, { solid: 6 }), this.prop('pump', (DX + 5) * TS, py, { solid: 6 })];
    const canopy = this.prop('canopy', DX * TS, py, { w: 15 * TS, h: 7 * TS });
    for (const dx of [-7, 7]) this.prop('cpost', (DX + dx) * TS, py + 2, { solid: 3 });
    for (const dx of [-5, 0, 5]) this.light((DX + dx) * TS, py - 6, 60, '#e8f4ff', { flick: dx === 0 ? 1 : 0 });
    // the shop
    const sy = side > 0 ? Math.round(edge) + 8 : Math.round(edge) - 14; const b = { x: DX - 6, y: sy, w: 12, h: 7 };
    this.wallRect(b.x, b.y, b.w, b.h, RM.BRICK, RG.TILE);
    const dy = side > 0 ? b.y : b.y + b.h - 1; for (const x of [DX - 1, DX]) this.floorAt(x, dy, RG.TILE);
    for (let x = b.x + 2; x < b.x + b.w - 2; x += 3) this.prop('shelf', x * TS + 8, (b.y + 3) * TS + 8, { solid: 6, store: 1 });
    const crates = [];
    for (let n = 0; n < 3; n++) { const cx = b.x + 1 + ((n * 4 + 1) % (b.w - 2)), cy = side > 0 ? b.y + b.h - 2 : b.y + 1; crates.push(this.prop('crate', cx * TS + 8, cy * TS + 8, { solid: 5, open: false, rich: 1.2 })); }
    this.light(DX * TS, (b.y + 3) * TS, 60, '#c8f0ff', { flick: 1 });
    this.prop('dumpster', (DX + 10) * TS, (side > 0 ? sy + 2 : sy + 4) * TS, { solid: 9, salv: 3 }); this.prop('dumpster', (DX - 11) * TS, (side > 0 ? sy + 3 : sy + 3) * TS, { solid: 9, salv: 3 });
    const sign = this.prop('depotsign', (DX - 14) * TS, Math.round(edge) * TS + 8, { solid: 4 }); this.light((DX - 14) * TS, Math.round(edge) * TS - 30, 70, k % 2 ? '#ff4a9a' : '#4af0ff', { neon: 1 });
    const d = { x: DX * TS, y: py, side, pumps, canopy, crates, shop: b, k, lot: { x0: (DX - 16) * TS, x1: (DX + 16) * TS, y0: y0 * TS, y1: y1 * TS }, sign };
    this.depots.push(d); this.crates.push(...crates);
    this.checkpoints.push({ x: DX * TS, y: c * TS, a: 0, n: 'the ' + ['first', 'second', 'third', 'fourth', 'last'][k] + ' energy station', depot: k });
    this.pois.push({ n: 'Volt-N-Go', cx: DX, cy: c + side * 6 });
  }
  /* ---------- Grandma Gene's: a little house glowing with Christmas lights ---------- */
  buildGrandma() {
    const S = this.spec, GX = this.W - 44, cy = this.roadC[this.END];
    for (let x = GX - 30; x < this.W - 2; x++) for (let y = 4; y < RD.H - 4; y++) { const i = this.idx(x, y); if (this.t[i] === T_WALL && this.res[i] !== 2) this.t[i] = T_FLOOR; this.res[i] = Math.max(this.res[i], 1); }
    // cul-de-sac at the end of the road
    for (let x = this.END - 6; x < this.END + 10; x++) for (let y = Math.floor(cy - 7); y < cy + 7; y++) { if (d2(x, y, this.END + 2, cy) < 7.5 * 7.5) { this.floorAt(x, y, RG.ROAD); } }
    const hx = this.END - 6, hy = Math.round(cy) - 19; this.wallRect(hx, hy, 18, 11, RM.WOOD, RG.WOOD);
    for (const x of [hx + 8, hx + 9]) this.floorAt(x, hy + 10, RG.WOOD);
    for (let x = hx + 8; x < hx + 10; x++) for (let y = hy + 11; y < Math.round(cy) - 3; y++) this.floorAt(x, y, RG.CONC);
    S.gdoor = { x: (hx + 9) * TS, y: (hy + 10) * TS + 10 };
    this.prop('wreath', S.gdoor.x, (hy + 10) * TS + 2, {});
    for (let x = hx; x < hx + 18; x++) { this.light(x * TS + 8, (hy + 11) * TS - 2, 11, ['#ff4a4a', '#5aff8a', '#ffd04a', '#4af0ff', '#ff7ad9'][x % 5], { xmas: 2 }); }
    for (let y = hy; y < hy + 11; y += 2) { this.light(hx * TS, y * TS + 8, 10, ['#ff4a4a', '#5aff8a', '#ffd04a'][y % 3], { xmas: 2 }); this.light((hx + 18) * TS, y * TS + 8, 10, ['#ffd04a', '#ff4a4a', '#5aff8a'][y % 3], { xmas: 2 }); }
    for (const dx of [3, 6, 12, 15]) this.light((hx + dx) * TS, (hy + 10) * TS + 4, 40, '#ffd890', { window: 1 });
    this.prop('xmastree', (hx - 4) * TS, (hy + 9) * TS, { solid: 6, big: 1 }); this.light((hx - 4) * TS, (hy + 9) * TS - 14, 70, '#ffd04a', { xmas: 1 });
    this.prop('snowman', (hx + 21) * TS, (hy + 12) * TS, { solid: 5, hat: 1 }); this.prop('snowman', (hx + 23) * TS, (hy + 13) * TS + 6, { solid: 4, small: 1 });
    this.prop('sign', (this.END - 14) * TS, (cy + 4) * TS, { solid: 3, txt: 'WELCOME HOME', sub: 'Merry Christmas', warm: 1 });
    this.prop('chimney', (hx + 14) * TS, hy * TS + 4, {});
    for (let x = hx - 6; x < hx + 26; x += 2) if (x < hx - 1 || x > hx + 18) this.prop('fence', x * TS + 8, (hy + 14) * TS, { solid: 4, white: 1 });
    S.grandma = { x: S.gdoor.x, y: S.gdoor.y - 4 };
    S.finish = this.END - 30;
  }
  /* ---------- props, ruins, lamps, wrecks — dense enough off-road that the road is the way ---------- */
  decorate(nz) {
    const W = this.W, H = this.H;
    // little ruined houses / city blocks beside the road
    for (let x = 140; x < W - 300; x += this.ri(60, 140)) {
      const b = biomeOf(x); if (DEPOT_X.some(d => Math.abs(d - x) < 60) || this.forks.some(F => x > F.x - 40 && x < F.x + F.L + 30) || (x > TUNNEL[0] - 30 && x < TUNNEL[1] + 30) || (x > LAKE[0] - 40 && x < LAKE[1] + 40)) continue;
      if (b === 4 || b === 2 && this.r() < 0.6) continue;
      const side = this.r() < 0.5 ? -1 : 1, w = b === 3 ? this.ri(9, 14) : this.ri(7, 10), h = b === 3 ? this.ri(7, 10) : this.ri(6, 8);
      const c = this.roadC[x]; const y0 = side > 0 ? Math.round(c + RD.ROADW + 4) : Math.round(c - RD.ROADW - 4 - h);
      if (y0 < 4 || y0 + h > H - 4) continue; let ok = true; for (let yy = y0 - 1; yy <= y0 + h && ok; yy++) for (let xx = x - 1; xx <= x + w && ok; xx++) if (this.res[this.idx(xx, yy)] >= 1 || this.t[this.idx(xx, yy)] !== T_FLOOR) ok = false;
      if (!ok) continue;
      const mat = b === 3 ? RM.RUIN : b === 1 ? (this.r() < 0.5 ? RM.BRICK : RM.CONC) : RM.WOOD;
      this.wallRect(x, y0, w, h, mat, b === 3 ? RG.PAVE : RG.WOOD);
      const dx = x + this.ri(2, w - 3), dy = side > 0 ? y0 : y0 + h - 1; this.floorAt(dx, dy, RG.WOOD); this.floorAt(dx + 1, dy, RG.WOOD);
      // broken: holes in the walls and snow drifted inside
      for (let n = 0; n < 3; n++) { const hx = x + this.ri(1, w - 2), hy = this.r() < 0.5 ? y0 : y0 + h - 1; if (this.r() < 0.5) this.floorAt(hx, hy, RG.SNOW); }
      const bb = { x, y: y0, w, h }; this.buildings.push(bb);
      const crate = this.prop('crate', (x + this.ri(1, w - 2)) * TS + 8, (y0 + this.ri(1, h - 2)) * TS + 8, { solid: 5, open: false, rich: 0.8 }); this.crates.push(crate);
      if (b === 0 && this.r() < 0.7) { for (let xx = x; xx < x + w; xx++) this.light(xx * TS + 8, (side > 0 ? y0 : y0 + h) * TS + (side > 0 ? -2 : 2), 10, ['#ff4a4a', '#5aff8a', '#ffd04a', '#4af0ff'][xx % 4], { xmas: 2, flick: this.r() < 0.3 ? 1 : 0 }); }
      if (b === 3) for (let n = 0; n < 2; n++) this.light((x + this.ri(1, w - 2)) * TS, (side > 0 ? y0 + h : y0) * TS, 30, pick(['#ff4a9a', '#4af0ff', '#c86aff']), { neon: 1, flick: 1 });
      if (b === 0 && this.r() < 0.6) this.prop('mailbox', (dx) * TS, (side > 0 ? y0 - 2 : y0 + h + 1) * TS, { solid: 3 });
    }
    // per-tile scatter
    for (let x = 52; x < W - 2; x++) {
      const b = biomeOf(x); const inLake = x > LAKE[0] - 25 && x < LAKE[1] + 25;
      for (let y = 3; y < H - 3; y++) {
        const i = this.idx(x, y); if (this.t[i] !== T_FLOOR || this.res[i]) continue; const r = hsh(x, y, this.seed), px = x * TS + 8 + ((hsh(x, y, 7) * 8) | 0) - 4, py = y * TS + 8 + ((hsh(x, y, 8) * 8) | 0) - 4;
        const open = this.walkT(x + 1, y) && this.walkT(x - 1, y) && this.walkT(x, y + 1) && this.walkT(x, y - 1);
        const dense = 0.6 + nz(x * 0.04, y * 0.12) * 0.9;
        if (b === 0) { if (r < 0.026 * dense && open) this.prop('pine', px, py, { s: 0.8 + hsh(x, y, 3) * 0.5, solid: 5 }); else if (r < 0.032) this.prop('deadtree', px, py, { solid: 3 }); else if (r < 0.037 && open) this.prop('rock', px, py, { rr: 5 + ((hsh(x, y, 5) * 4) | 0), solid: 6 }); else if (r < 0.04 && open) this.prop('wreck', px, py, { col: pick(['#5a6a8a', '#7a3a32', '#4a5a4a', '#8a8070']), solid: 10, salv: 2, a: hsh(x, y, 4) * TAU }); else if (r < 0.046) this.prop('bush', px, py, {}); }
        else if (b === 1) { if (r < 0.012 && open) this.prop('scrap', px, py, { solid: 7, salv: 2 }); else if (r < 0.018 && open) this.prop('wreck', px, py, { col: pick(['#6a3a2a', '#5a5a4a', '#7a5a3a']), solid: 10, salv: 2, a: hsh(x, y, 4) * TAU, rust: 1 }); else if (r < 0.025) this.prop('deadtree', px, py, { solid: 3 }); else if (r < 0.031 && open) this.prop('rock', px, py, { rr: 5 + ((hsh(x, y, 5) * 4) | 0), solid: 6 }); else if (r < 0.033 && open) { this.prop('barrel', px, py, { solid: 5, fire: 1 }); this.light(px, py - 8, 46, '#ff8a3a', { fire: 1 }); } else if (r < 0.04) this.prop('debris', px, py, {}); }
        else if (b === 2) { if (inLake) { if (r < 0.01 && open) this.prop('rock', px, py, { rr: 6, solid: 6 }); continue; } if (r < 0.055 * dense && open) this.prop('pine', px, py, { s: 0.9 + hsh(x, y, 3) * 0.7, solid: 6, dark: 1 }); else if (r < 0.064 && open) this.prop('rock', px, py, { rr: 5 + ((hsh(x, y, 5) * 5) | 0), solid: 6 }); else if (r < 0.068) this.prop('log', px, py, { solid: 5 }); else if (r < 0.074) this.prop('deadtree', px, py, { solid: 3 }); }
        else if (b === 3) { if (r < 0.01 && open) this.prop('wreck', px, py, { col: pick(['#3a3a4a', '#5a2a3a', '#2a4a5a']), solid: 10, salv: 2, a: hsh(x, y, 4) * TAU, burnt: hsh(x, y, 9) < 0.4 }); else if (r < 0.016 && open) this.prop('barricade', px, py, { solid: 7 }); else if (r < 0.02 && open) { this.prop('neon', px, py, { solid: 3, col: pick(['#ff4a9a', '#4af0ff', '#c86aff', '#ffd04a']), txt: pick(['OPEN', 'BAR', 'HOTEL', 'NOODLE', 'CLINIC', '24H']) }); } else if (r < 0.026) this.prop('debris', px, py, {}); else if (r < 0.03 && open) this.prop('scrap', px, py, { solid: 7, salv: 2 }); }
        else { if (x > TUNNEL[0] - 4 && x < TUNNEL[1] + 4) continue; if (r < 0.024 * dense && open) this.prop('rock', px, py, { rr: 6 + ((hsh(x, y, 5) * 6) | 0), solid: 7, snowy: 1 }); else if (r < 0.034 && open) this.prop('pine', px, py, { s: 0.7 + hsh(x, y, 3) * 0.5, solid: 5 }); else if (r < 0.038) this.prop('drift', px, py, {}); }
      }
    }
    for (const p of this.props) if (p.type === 'neon') this.light(p.x, p.y - 26, 40, p.col, { neon: 1, flick: hsh(p.x, p.y, 2) < 0.4 ? 1 : 0 });
    // things right on the roadside: lamps, pylons, guardrails, wrecks to salvage, overpass pillars
    for (let x = 60; x < this.END - 20; x++) {
      const b = biomeOf(x), c = this.roadC[x]; if (isNaN(c)) continue;
      if (this.forks.some(F => x > F.x - 6 && x < F.x + F.L + 4)) continue; if (DEPOT_X.some(d => Math.abs(d - x) < 20)) continue;
      const inT = x > TUNNEL[0] && x < TUNNEL[1];
      if (inT) { if (x % 22 === 0) { const s = x % 44 ? -1 : 1; this.light(x * TS, (c + s * (RD.ROADW + 1.2)) * TS, 44, '#ffb347', { flick: hsh(x, 1, 3) < 0.5 ? 1 : 0, tunnel: 1 }); } continue; }
      if ((b === 0 || b === 3) && x % 34 === 0) { const s = hsh(x, 3, 1) < 0.5 ? -1 : 1; const y = (c + s * (RD.ROADW + 1.6)) * TS; if (this.walkT(x, Math.floor(y / TS))) { this.prop('lamp', x * TS, y, { solid: 3, dead: hsh(x, 4, 1) < 0.35 }); if (hsh(x, 4, 1) >= 0.35) this.light(x * TS, y - 26, 60, b === 3 ? '#c8a0ff' : '#ffe6b0', { flick: hsh(x, 5, 1) < 0.3 ? 1 : 0 }); } }
      if (b === 1 && x % 52 === 0) { const s = hsh(x, 6, 1) < 0.5 ? -1 : 1; const y = (c + s * (RD.ROADW + 5)) * TS; if (this.walkT(x, Math.floor(y / TS))) this.prop('pylon', x * TS, y, { solid: 6 }); }
      if (b === 4 && hsh(x, 7, 1) < 0.85) { for (const s of [-1, 1]) if (hsh(x, s + 9, 2) < 0.55) this.prop('rail', x * TS + 8, (c + s * (RD.ROADW + 0.9)) * TS, { solid: 0 }); }
      if (b === 3 && x % 90 === 0) { for (const s of [-1, 1]) this.prop('pillar', x * TS, (c + s * (RD.ROADW + 2.2)) * TS, { solid: 9 }); this.prop('overpass', x * TS, c * TS, { flat: 1 }); }
      if (hsh(x, 11, 3) < 0.006) { const s = hsh(x, 12, 1) < 0.5 ? -1 : 1; this.prop('wreck', x * TS, (c + s * (RD.ROADW + 0.4)) * TS, { col: pick(['#5a6a8a', '#7a3a32', '#4a5a4a', '#8a8070', '#3a3a4a']), solid: 10, salv: 2, a: (hsh(x, 13, 1) - 0.5) * 0.6 + (hsh(x, 14, 1) < 0.5 ? 0 : Math.PI), rust: b === 1 }); }
      if (b === 1 && hsh(x, 15, 3) < 0.004) { const s = hsh(x, 16, 1) < 0.5 ? -1 : 1; this.prop('scrap', x * TS, (c + s * (RD.ROADW + 2)) * TS, { solid: 7, salv: 2 }); }
      if (b === 2 && hsh(x, 17, 3) < 0.012) { const s = hsh(x, 18, 1) < 0.5 ? -1 : 1; this.prop('marker', x * TS, (c + s * (RD.ROADW + 1.1)) * TS, {}); }
      if (hsh(x, 19, 4) < 0.0045) { const s = hsh(x, 20, 1) < 0.5 ? -1 : 1; const it = this.prop('crate', x * TS, (c + s * (RD.ROADW + 1.8)) * TS, { solid: 5, open: false, rich: 0.6, road: 1 }); this.crates.push(it); }
      if (hsh(x, 21, 5) < 0.0025) this.prop('pothole', x * TS, (c + (hsh(x, 22, 1) - 0.5) * 3) * TS, { flat: 1 });
    }
    // tunnel mouths
    for (const tx of TUNNEL) this.prop('tunnelmouth', tx * TS, this.roadC[tx] * TS, { flat: 1, end: tx === TUNNEL[1] ? 1 : 0 });
    this.props = this.props.filter(p => { if (!p.solid) return true; const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS); return this.walkT(tx, ty); });
    // clear anything solid off the actual driving surface
    this.props = this.props.filter(p => { if (!p.solid || p.type === 'gdoor' || p.type === 'barricade' && p.y) return true; const g = this.gtAt(p.x, p.y); return g !== RG.ROAD || p.type === 'wreck' && false; });
  }
  placeEncounters() {
    const W = this.W; const weights = [
      { mini: 3, zombie: 3, runner: 2, widow: 1 },
      { hound: 3, zombie: 2, mini: 2, runner: 2, burrower: 2 },
      { widow: 3, runner: 3, mini: 2, burrower: 2, zombie: 1 },
      { wailer: 3, hound: 2, zombie: 2, runner: 2, mini: 2 },
      { burrower: 3, wailer: 2, runner: 3, zombie: 2, hound: 1, mini: 1 }];
    const N = { mini: [4, 7], zombie: [1, 3], runner: [1, 2], widow: [1, 2], hound: [3, 4], wailer: [1, 2], burrower: [1, 1] };
    for (let x = 220; x < this.END - 280;) {
      const b = biomeOf(x); x += this.ri(85, 150) - b * 6;
      if (DEPOT_X.some(d => Math.abs(d - x) < 70)) continue;
      if (this.forks.some(F => x > F.x - 10 && x < F.x + F.L)) continue;
      const wt = weights[b]; let tot = 0; for (const k in wt) tot += wt[k]; let r = this.r() * tot, type = 'mini'; for (const k in wt) { r -= wt[k]; if (r <= 0) { type = k; break; } }
      if (x > TUNNEL[0] && x < TUNNEL[1]) type = 'mini';
      const c = this.roadC[x]; if (isNaN(c)) continue; const s = this.r() < 0.5 ? -1 : 1;
      let off = type === 'zombie' ? (this.r() < 0.6 ? (this.r() - 0.5) * 3 : s * (RD.ROADW + 3)) : type === 'widow' ? s * (RD.ROADW + 1.5) : type === 'burrower' ? s * 4 : s * (RD.ROADW + 4 + this.r() * 7);
      const [a, bb] = N[type]; this.encounters.push({ x: x * TS, y: (c + off) * TS, type, n: this.ri(a, bb) + (b >= 3 && type === 'mini' ? 2 : 0) });
      if (b >= 2 && this.r() < 0.35) { const t2 = this.r() < 0.5 ? 'runner' : 'mini'; this.encounters.push({ x: (x + 8) * TS, y: (c - s * (RD.ROADW + 5)) * TS, type: t2, n: N[t2][0] }); }
    }
  }
  /* ---------- spatial lookups ---------- */
  buildGrids() {
    const C = 32; this.pgC = C; this.pgW = Math.ceil(this.W * TS / C); this.pg = new Map();
    for (const p of this.props) this.gridProp(p);
    const CH = RD.CW * TS; this.propCols = new Map(); this.lightCols = new Map();
    for (const p of this.props) { const k = Math.floor(p.x / CH); (this.propCols.get(k) || this.propCols.set(k, []).get(k)).push(p); }
    for (const l of this.lights) { const k = Math.floor(l.x / CH); (this.lightCols.get(k) || this.lightCols.set(k, []).get(k)).push(l); }
  }
  gridProp(p) { if (!p.solid) return; const C = this.pgC, r = p.solid + 18; for (let y = Math.floor((p.y - r) / C); y <= Math.floor((p.y + r) / C); y++) for (let x = Math.floor((p.x - r) / C); x <= Math.floor((p.x + r) / C); x++) { const k = y * this.pgW + x; let a = this.pg.get(k); if (!a) { a = []; this.pg.set(k, a); } if (!a.includes(p)) a.push(p); } }
  propHit(x, y, r) {
    const a = this.pg.get(Math.floor(y / this.pgC) * this.pgW + Math.floor(x / this.pgC)); if (!a) return null;
    for (const p of a) { if (!p.solid) continue; const rr = p.solid + r; if (d2(x, y, p.x, p.y - 2) < rr * rr) return p; } return null;
  }
  buildPropGrid() { } // props change solidity in place (garage door) — the grid checks p.solid live
  propsIn(x0, x1) { const CH = RD.CW * TS, out = []; for (let k = Math.floor(x0 / CH); k <= Math.floor(x1 / CH); k++) { const a = this.propCols.get(k); if (a) out.push(...a); } return out; }
  lightsIn(x0, y0, x1, y1) { const CH = RD.CW * TS, out = []; for (let k = Math.floor((x0 - 100) / CH); k <= Math.floor((x1 + 100) / CH); k++) { const a = this.lightCols.get(k); if (a) for (const l of a) if (l.y > y0 - 120 && l.y < y1 + 120) out.push(l); } return out; }
  addLight(l) { this.lights.push(l); const k = Math.floor(l.x / (RD.CW * TS)); (this.lightCols.get(k) || this.lightCols.set(k, []).get(k)).push(l); return l; }
  addProp(p) { this.props.push(p); this.gridProp(p); const k = Math.floor(p.x / (RD.CW * TS)); (this.propCols.get(k) || this.propCols.set(k, []).get(k)).push(p); return p; }

  /* ================= chunked painting ================= */
  chunk(k) {
    let ch = this.chunks.get(k); if (ch) { ch.used = performance.now(); return ch; }
    const w = RD.CW * TS, h = this.H * TS + TS; const [base, g] = mkCanvas(w, h); const [top, gt] = mkCanvas(w, h);
    ch = { k, x0: k * w, base, g, top, gt, row: 0, done: false, used: performance.now() }; this.chunks.set(k, ch);
    if (this.chunks.size > RD.KEEP) { let old = null; for (const c of this.chunks.values()) if (c !== ch && (!old || c.used < old.used)) old = c; if (old) this.chunks.delete(old.k); }
    return ch;
  }
  paintRows(ch, n) {
    const x0 = ch.k * RD.CW, x1 = Math.min(this.W, x0 + RD.CW);
    for (let k = 0; k < n && ch.row < this.H; k++, ch.row++) { const y = ch.row; for (let x = x0; x < x1; x++) this.paintTile(ch, x, y); }
    if (ch.row >= this.H) ch.done = true;
  }
  // make sure the chunks in view are painted; paint the ones just ahead a few rows per frame
  prepare(cx, IW, ahead) {
    const CH = RD.CW * TS, k0 = Math.floor((cx - 8) / CH), k1 = Math.floor((cx + IW + 8) / CH);
    for (let k = k0; k <= k1; k++) { if (k < 0 || k * RD.CW >= this.W) continue; const ch = this.chunk(k); if (!ch.done) this.paintRows(ch, this.H); }
    const dir = ahead >= 0 ? 1 : -1; for (let s = 1; s <= 2; s++) { const k = dir > 0 ? k1 + s : k0 - s; if (k < 0 || k * RD.CW >= this.W) continue; const ch = this.chunk(k); if (!ch.done) { this.paintRows(ch, 6); break; } }
    return [k0, k1];
  }
  paintTile(ch, x, y) {
    const i = this.idx(x, y), v = this.t[i], px = x * TS - ch.x0, py = y * TS, g = ch.g;
    if (v === T_PIT) { this.paintPit(g, px, py, x, y); return; }
    this.paintGround(g, px, py, x, y, this.gt[i], v);
    if (v === T_WALL && this.get(x, y + 1) !== T_WALL) this.paintWallFace(g, px, py + TS - WALLH, x, y);
    if (v === T_WALL) this.paintWallCap(ch.gt, px, py - WALLH + TS, x, y);
    if (v !== T_WALL && this.get(x, y - 1) === T_WALL) { g.fillStyle = 'rgba(40,50,90,0.22)'; g.fillRect(px, py, TS, 4); g.fillStyle = 'rgba(40,50,90,0.12)'; g.fillRect(px, py + 4, TS, 3); }
  }
  paintGround(g, px, py, x, y, gtp, v) {
    const B = BIOMES[this.reg[this.idx(x, y)]], H = (k) => hsh(x, y, k + this.seed);
    const P = c => { g.fillStyle = c; };
    switch (gtp) {
      case RG.SNOW: case RG.SHOULDER: {
        P(B.snow[(H(1) * 3) | 0]); g.fillRect(px, py, TS, TS);
        for (let k = 0; k < 3; k++) { P(H(10 + k) < 0.5 ? B.shade : B.snow[2]); g.fillRect(px + ((H(20 + k) * 13) | 0), py + ((H(30 + k) * 15) | 0), 2 + ((H(40 + k) * 4) | 0), 1); }
        if (H(2) < 0.45) { P('#ffffff'); g.fillRect(px + ((H(3) * 15) | 0), py + ((H(4) * 15) | 0), 1, 1); }
        const bi = this.reg[this.idx(x, y)];
        if (bi === 1 && H(5) < 0.35) { const c = H(6) < 0.5 ? '#8a5636' : '#6a3a22'; P(c); let cx = px + ((H(7) * 12) | 0) + 2, cy = py + ((H(8) * 12) | 0) + 2; for (let k = 0; k < 7; k++) { g.fillRect(cx, cy, 2, 1); cx = clamp(cx + ((hsh(x, y, 50 + k) * 3) | 0) - 1, px, px + 14); cy = clamp(cy + ((hsh(x, y, 60 + k) * 3) | 0) - 1, py, py + 15); } }
        if (bi === 3 && H(5) < 0.3) { P('#6a6e84'); g.fillRect(px + ((H(7) * 10) | 0), py + ((H(8) * 13) | 0), 5, 2); if (H(9) < 0.25) { P(H(11) < 0.5 ? '#ff4a9a' : '#4af0ff'); g.fillRect(px + ((H(12) * 14) | 0), py + ((H(13) * 14) | 0), 1, 1); } }
        if (bi === 2 && H(5) < 0.12) { P('#3a5a4a'); g.fillRect(px + ((H(7) * 14) | 0), py + ((H(8) * 14) | 0), 1, 1); }
        if (bi === 4 && H(5) < 0.1) { P(B.rock[1]); g.fillRect(px + ((H(7) * 12) | 0), py + ((H(8) * 13) | 0), 3, 2); }
        if (gtp === RG.SHOULDER) { P('rgba(70,72,90,0.35)'); for (let k = 0; k < 5; k++) g.fillRect(px + ((H(70 + k) * 15) | 0), py + ((H(80 + k) * 15) | 0), 1, 1); P('rgba(120,126,150,0.25)'); g.fillRect(px, py + ((H(90) * 12) | 0) + 2, TS, 1); }
        break;
      }
      case RG.ROAD: case RG.BRIDGE: {
        const c1 = this.roadC[x], c2 = this.deadC[x]; const cen = (yy) => { const a = isNaN(c1) ? 99 : yy - c1, b = isNaN(c2) ? 99 : yy - c2; return Math.abs(a) < Math.abs(b) ? a : b; };
        const bi = this.reg[this.idx(x, y)];
        P(bi === 3 ? '#34363f' : H(1) < 0.5 ? '#3a3c47' : '#383a44'); g.fillRect(px, py, TS, TS);
        for (let k = 0; k < 4; k++) { P(H(10 + k) < 0.5 ? '#42444f' : '#30323b'); g.fillRect(px + ((H(20 + k) * 14) | 0), py + ((H(30 + k) * 15) | 0), 2, 1); }
        if (H(2) < 0.18) { P('#2a2b33'); let cx = px + ((H(3) * 14) | 0), cy = py + ((H(4) * 14) | 0); for (let k = 0; k < 8; k++) { g.fillRect(cx, cy, 1, 1); cx = clamp(cx + ((hsh(x, y, 100 + k) * 3) | 0) - 1, px, px + 15); cy = clamp(cy + (hsh(x, y, 110 + k) < 0.6 ? 1 : 0), py, py + 15); } }
        if (H(5) < 0.05) { P('#2c3a4a'); g.fillRect(px + 4, py + 5, 7, 4); P('#8ab4d4'); g.fillRect(px + 5, py + 6, 4, 1); }
        for (let r = 0; r < TS; r++) {
          const d = cen(y + (r + 0.5) / TS), ad = Math.abs(d), wx = x * TS;
          if (ad < 0.09 && ((wx >> 3) & 3) < 2) { P(H(6) < 0.25 ? '#8a7a4a' : '#d8b04a'); g.fillRect(px, py + r, TS, 1); }
          else if (ad > RD.ROADW - 0.36 && ad < RD.ROADW - 0.25) { P(H(7) < 0.3 ? '#8a8e9e' : '#c8ccd8'); g.fillRect(px, py + r, TS, 1); }
          else if (Math.abs(ad - 1.25) < 0.16) { P('rgba(20,22,30,0.35)'); g.fillRect(px, py + r, TS, 1); }
          if (ad > RD.ROADW - 0.75) { const k = (ad - (RD.ROADW - 0.75)) / 0.75; P(B.snow[1]); for (let q = 0; q < 16; q++) if (hsh(wx + q, y * TS + r, 77) < k * 0.9) g.fillRect(px + q, py + r, 1, 1); }
        }
        break;
      }
      case RG.ICE: {
        P(H(1) < 0.5 ? '#8fb8da' : '#88b2d6'); g.fillRect(px, py, TS, TS);
        P('#a8cce8'); for (let k = 0; k < 2; k++) g.fillRect(px + ((H(2 + k) * 12) | 0), py + ((H(4 + k) * 15) | 0), 4, 1);
        if (H(6) < 0.4) { P('#d8eefc'); let cx = px + ((H(7) * 14) | 0), cy = py + ((H(8) * 14) | 0); for (let k = 0; k < 7; k++) { g.fillRect(cx, cy, 1, 1); cx = clamp(cx + 1, px, px + 15); cy = clamp(cy + ((hsh(x, y, 120 + k) * 3) | 0) - 1, py, py + 15); } }
        if (H(9) < 0.12) { P('#6a94c0'); g.fillRect(px + ((H(10) * 10) | 0), py + ((H(11) * 12) | 0), 5, 3); }
        if (!isNaN(this.roadC[x]) && Math.abs(y + 0.5 - this.roadC[x]) < RD.ROADW) { P('rgba(60,70,100,0.25)'); for (let r = 0; r < TS; r++) { const d = Math.abs(y + (r + 0.5) / TS - this.roadC[x]); if (Math.abs(d - 1.25) < 0.2) g.fillRect(px, py + r, TS, 1); } }
        break;
      }
      case RG.CONC: case RG.GRAVEL: {
        P(H(1) < 0.5 ? '#7e828e' : '#787c88'); g.fillRect(px, py, TS, TS);
        P('#6a6e7a'); if (x % 3 === 0) g.fillRect(px, py, 1, TS); if (y % 3 === 0) g.fillRect(px, py, TS, 1);
        for (let k = 0; k < 3; k++) { P(H(10 + k) < 0.5 ? '#8a8e9a' : '#70747e'); g.fillRect(px + ((H(20 + k) * 14) | 0), py + ((H(30 + k) * 15) | 0), 2, 1); }
        if (H(2) < 0.08) { P('rgba(20,20,30,0.45)'); g.fillRect(px + 3, py + 4, 8, 5); g.fillRect(px + 5, py + 3, 4, 7); }
        if (H(3) < 0.25 && this.reg[this.idx(x, y)] !== 0) { P(BIOMES[this.reg[this.idx(x, y)]].snow[0]); g.fillRect(px + ((H(4) * 10) | 0), py + ((H(5) * 12) | 0), 6, 3); }
        break;
      }
      case RG.WOOD: {
        P('#6a4a34'); g.fillRect(px, py, TS, TS);
        for (let r = 0; r < TS; r += 4) { P((((y * 4 + r / 4) | 0) % 3) ? '#7a5638' : '#704e34'); g.fillRect(px, py + r, TS, 3); P('#4a3222'); g.fillRect(px + (((hsh(x, y * 4 + r, 9) * 16) | 0)), py + r, 1, 3); }
        P('#5a3e2a'); for (let r = 3; r < TS; r += 4) g.fillRect(px, py + r, TS, 1);
        if (H(2) < 0.2) { P('#8a6644'); g.fillRect(px + ((H(3) * 12) | 0), py + ((H(4) * 4) | 0) * 4 + 1, 3, 1); }
        break;
      }
      case RG.TILE: { const a = ((x + y) & 1); P(a ? '#d8d0c0' : '#b8ac98'); g.fillRect(px, py, TS, TS); P(a ? '#e6dece' : '#c6baa6'); g.fillRect(px + 1, py + 1, TS - 2, 1); P('rgba(0,0,0,0.12)'); g.fillRect(px, py + TS - 1, TS, 1); if (H(2) < 0.1) { P('#8a8070'); g.fillRect(px + 4, py + 6, 6, 1); } break; }
      case RG.PAVE: { P('#4c4e5e'); g.fillRect(px, py, TS, TS); P('#5a5c6e'); g.fillRect(px + 1, py + 1, 6, 6); g.fillRect(px + 9, py + 9, 6, 6); P('#44465a'); g.fillRect(px + 9, py + 1, 6, 6); g.fillRect(px + 1, py + 9, 6, 6); P(BIOMES[3].snow[1]); if (H(2) < 0.4) g.fillRect(px + ((H(3) * 12) | 0), py + ((H(4) * 12) | 0), 4, 2); if (H(5) < 0.06) { P(H(6) < 0.5 ? '#ff4a9a' : '#4af0ff'); g.fillRect(px + 7, py + 7, 2, 1); } break; }
      default: P(B.snow[0]); g.fillRect(px, py, TS, TS);
    }
    if (v === T_ICE && gtp !== RG.ICE) { g.fillStyle = 'rgba(160,210,255,0.35)'; g.fillRect(px, py, TS, TS); }
  }
  paintPit(g, px, py, x, y) {
    const above = this.get(x, y - 1) !== T_PIT, below = this.get(x, y + 1) !== T_PIT, B = BIOMES[this.reg[this.idx(x, y)]];
    let dep = 0; for (let k = 1; k <= 4 && this.get(x, y - k) === T_PIT; k++) dep = k;
    const base = ['#55607e', '#4a5470', '#424b66', '#3b435c', '#353d55'][dep]; g.fillStyle = base; g.fillRect(px, py, TS, TS);
    g.fillStyle = shade(base, 0.12); for (let k = 0; k < 3; k++) g.fillRect(px + ((hsh(x, y, 10 + k) * 12) | 0), py + ((hsh(x, y, 20 + k) * 15) | 0), 3 + ((hsh(x, y, 30 + k) * 5) | 0), 1);
    g.fillStyle = 'rgba(200,214,240,0.18)'; if (hsh(x, y, 40) < 0.35) g.fillRect(px + ((hsh(x, y, 41) * 12) | 0), py + ((hsh(x, y, 42) * 14) | 0), 4, 1);
    if (dep >= 3 && hsh(x, y, 43) < 0.2) { g.fillStyle = 'rgba(140,180,220,0.25)'; g.fillRect(px + ((hsh(x, y, 44) * 10) | 0), py + 6, 6, 2); }
    if (above) { const grd = ['#e8eef8', '#c6d0e4', '#6a7490', '#4a5270', '#353c56', '#262c42', '#1a1e30', '#12152a', '#0c0e1c']; for (let r = 0; r < grd.length; r++) { g.fillStyle = grd[r]; g.fillRect(px, py + r, TS, 1); } g.fillStyle = B.rock[0]; for (let k = 0; k < 4; k++) g.fillRect(px + ((hsh(x, y, 40 + k) * 14) | 0), py + 3 + ((hsh(x, y, 50 + k) * 4) | 0), 2, 1); g.fillStyle = '#f4f8ff'; for (let k = 0; k < 3; k++) { const ix = px + ((hsh(x, y, 60 + k) * 15) | 0); g.fillRect(ix, py + 2, 1, 2 + ((hsh(x, y, 70 + k) * 3) | 0)); } }
    else if (hsh(x, y, 3) < 0.1) { g.fillStyle = '#1a2a44'; g.fillRect(px + ((hsh(x, y, 4) * 12) | 0), py + ((hsh(x, y, 5) * 12) | 0), 2, 1); }
    if (below) { g.fillStyle = '#1a1e30'; g.fillRect(px, py + TS - 2, TS, 2); }
    if (this.get(x - 1, y) !== T_PIT) { g.fillStyle = '#2a3046'; g.fillRect(px, py, 2, TS); } if (this.get(x + 1, y) !== T_PIT) { g.fillStyle = '#1a1e30'; g.fillRect(px + TS - 2, py, 2, TS); }
  }
  paintWallFace(g, px, py, x, y) {
    const m = this.mat[this.idx(x, y)], B = BIOMES[this.reg[this.idx(x, y)]], H = k => hsh(x, y, k + 300), h = WALLH;
    if (m === RM.ROCK) {
      g.fillStyle = shade(B.rock[0], -0.15); g.fillRect(px, py, TS, h); g.fillStyle = B.rock[1]; for (let k = 0; k < 4; k++) g.fillRect(px + ((H(k) * 14) | 0), py + 1 + ((H(k + 5) * 7) | 0), 2 + ((H(k + 9) * 3) | 0), 1);
      g.fillStyle = shade(B.rock[0], -0.45); g.fillRect(px, py + h - 1, TS, 1); g.fillRect(px + ((H(20) * 15) | 0), py + 2, 1, h - 3);
      g.fillStyle = B.rock[2]; g.fillRect(px, py, TS, 1); for (let k = 0; k < 3; k++) if (H(30 + k) < 0.6) { const ix = px + ((H(40 + k) * 15) | 0); g.fillStyle = '#e8f4ff'; g.fillRect(ix, py + 1, 1, 1 + ((H(50 + k) * 4) | 0)); }
    } else if (m === RM.WOOD) {
      for (let r = 0; r < h; r += 3) { g.fillStyle = ((r / 3 + y) % 2) ? '#7a5a46' : '#6a4c3a'; g.fillRect(px, py + r, TS, 3); g.fillStyle = '#4a3428'; g.fillRect(px, py + r + 2, TS, 1); }
      if (x % 4 === 1 && H(1) < 0.75) { g.fillStyle = '#2a1e18'; g.fillRect(px + 3, py + 2, 10, 6); g.fillStyle = H(2) < 0.7 ? '#ffd890' : '#3a4a6a'; g.fillRect(px + 4, py + 3, 8, 4); g.fillStyle = '#2a1e18'; g.fillRect(px + 7, py + 3, 1, 4); g.fillRect(px + 4, py + 5, 8, 1); g.fillStyle = '#e8eef8'; g.fillRect(px + 3, py + 1, 10, 1); }
      g.fillStyle = '#e8eef8'; g.fillRect(px, py, TS, 1);
    } else if (m === RM.BRICK) {
      g.fillStyle = '#7a3a30'; g.fillRect(px, py, TS, h); g.fillStyle = '#5a2a24'; for (let r = 2; r < h; r += 3) g.fillRect(px, py + r, TS, 1); for (let r = 0; r < h; r += 3) { const o = ((r / 3) & 1) * 4; for (let q = o; q < TS; q += 8) g.fillRect(px + q, py + r, 1, 2); }
      if (x % 5 === 2) { g.fillStyle = '#1a2030'; g.fillRect(px + 2, py + 2, 12, 5); g.fillStyle = H(3) < 0.5 ? '#c8f0ff' : '#4a5a70'; g.fillRect(px + 3, py + 3, 10, 3); }
      g.fillStyle = '#e0e6f0'; g.fillRect(px, py, TS, 1);
    } else if (m === RM.CONC) {
      g.fillStyle = '#7a7e88'; g.fillRect(px, py, TS, h); g.fillStyle = '#6a6e78'; g.fillRect(px + (x % 2 ? 0 : 15), py, 1, h); g.fillStyle = '#5a5e68'; g.fillRect(px, py + h - 1, TS, 1);
      if (H(4) < 0.3) { g.fillStyle = 'rgba(60,50,40,0.5)'; g.fillRect(px + ((H(5) * 12) | 0), py + 2, 2, h - 3); }
      g.fillStyle = '#e0e6f0'; g.fillRect(px, py, TS, 1);
    } else {
      g.fillStyle = '#2a2c3c'; g.fillRect(px, py, TS, h); g.fillStyle = '#1a1c28'; g.fillRect(px, py + h - 1, TS, 1);
      if (x % 3 === 1) { g.fillStyle = '#10121a'; g.fillRect(px + 3, py + 2, 10, 5); if (H(6) < 0.3) { g.fillStyle = pick(['#ff4a9a', '#4af0ff', '#c86aff']); g.fillRect(px + 4, py + 3, 3 + ((H(7) * 6) | 0), 1); } }
      g.fillStyle = '#c8ccdc'; g.fillRect(px, py, TS, 1);
    }
  }
  paintWallCap(g, px, py, x, y) {
    const m = this.mat[this.idx(x, y)], B = BIOMES[this.reg[this.idx(x, y)]], H = k => hsh(x, y, k + 500);
    const Wl = (a, b) => this.get(a, b) === T_WALL; const n = Wl(x, y - 1), s = Wl(x, y + 1), e = Wl(x + 1, y), w = Wl(x - 1, y);
    let capA, capB;
    if (m === RM.ROCK) { capA = B.rock[1]; capB = shade(B.rock[1], 0.12); }
    else if (m === RM.WOOD) { capA = '#4a3428'; capB = '#5a4030'; } else if (m === RM.BRICK) { capA = '#6a3a30'; capB = '#7a4a3a'; } else if (m === RM.CONC) { capA = '#686c76'; capB = '#787c86'; } else { capA = '#2a2c3a'; capB = '#363848'; }
    g.fillStyle = capA; g.fillRect(px, py, TS, TS);
    if (m === RM.ROCK) { g.fillStyle = capB; for (let k = 0; k < 5; k++) g.fillRect(px + ((H(k) * 12) | 0), py + ((H(k + 6) * 12) | 0), 3 + ((H(k + 12) * 3) | 0), 2); g.fillStyle = shade(B.rock[0], -0.2); for (let k = 0; k < 3; k++) g.fillRect(px + ((H(24 + k) * 13) | 0), py + ((H(28 + k) * 13) | 0), 2, 1); g.fillStyle = B.rock[2]; for (let k = 0; k < 3; k++) if (H(40 + k) < 0.7) g.fillRect(px + ((H(44 + k) * 11) | 0), py + ((H(48 + k) * 12) | 0), 4 + ((H(52 + k) * 4) | 0), 2 + ((H(56 + k) * 2) | 0)); if (!n) { g.fillStyle = B.rock[2]; g.fillRect(px, py + 1, TS, 2); } }
    else { g.fillStyle = capB; g.fillRect(px + 2, py + 2, TS - 4, TS - 4); g.fillStyle = 'rgba(236,242,252,0.85)'; for (let k = 0; k < 4; k++) g.fillRect(px + ((H(k) * 11) | 0), py + ((H(k + 6) * 12) | 0), 4 + ((H(k + 12) * 4) | 0), 2); }
    g.fillStyle = OUT; if (!n) g.fillRect(px, py, TS, 1); if (!w) g.fillRect(px, py, 1, TS); if (!e) g.fillRect(px + TS - 1, py, 1, TS);
    if (!s) { g.fillStyle = shade(capA, 0.3); g.fillRect(px + (w ? 0 : 1), py + TS - 1, TS - (w ? 0 : 1) - (e ? 0 : 1), 1); }
    if (!n) { g.fillStyle = '#ffffff'; g.fillRect(px + (w ? 0 : 1), py + 1, TS - (w ? 0 : 1) - (e ? 0 : 1), 1); }
  }
  // the navigator's paper map: a long strip, drawn once
  buildMapStrip() {
    if (this.mapStrip) return this.mapStrip; const S = 4, W = Math.ceil(this.W / S), H = Math.ceil(this.H / S) * 2; const [c, g] = mkCanvas(W, H);
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const tx = x * S, ty = Math.floor(y * S / 2); let col = [232, 220, 196];
      const v = this.get(tx, ty); if (v === T_WALL) col = this.mat[this.idx(tx, ty)] === RM.ROCK ? [168, 150, 128] : [120, 100, 90]; else if (v === T_PIT) col = [92, 80, 76]; else if (v === T_ICE) col = [176, 200, 214];
      const n = (hsh(x, y, 3) - 0.5) * 14; const o = (y * W + x) * 4; d[o] = col[0] + n; d[o + 1] = col[1] + n; d[o + 2] = col[2] + n; d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const Y = yy => yy / S * 2; g.lineCap = 'round';
    const line = (arr, x0, x1, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let st = false; for (let x = x0; x <= x1; x += 2) { const c = arr[x]; if (isNaN(c)) { st = false; continue; } const X = x / S, YY = Y(c); if (!st) { g.moveTo(X, YY); st = true; } else g.lineTo(X, YY); } g.stroke(); };
    line(this.roadC, RD.START, this.END, '#5a4a3a', 3); for (const F of this.forks) line(this.deadC, F.x, F.x + F.D, '#5a4a3a', 3);
    line(this.roadC, RD.START, this.END, '#f4ead8', 1);
    for (const F of this.forks) { line(this.deadC, F.x, F.x + F.D, '#f4ead8', 1); const ex = (F.x + F.D) / S, ey = Y(this.deadC[F.x + F.D]); g.strokeStyle = '#c8281e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex - 3, ey - 3); g.lineTo(ex + 3, ey + 3); g.moveTo(ex + 3, ey - 3); g.lineTo(ex - 3, ey + 3); g.stroke(); }
    // the route, inked by hand in red marker
    g.globalAlpha = 0.75; line(this.roadC, RD.START, this.END, '#d0281e', 1.6); g.globalAlpha = 1;
    this.mapStrip = c; this.mapScale = S; return c;
  }
}
