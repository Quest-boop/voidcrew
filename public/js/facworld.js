'use strict';
/* ===================== VOIDCREW — FACTIONS: the prison planet =====================
   A big continent (240×240 tiles) painted lazily in 2D chunks: meadows, forests, rocky highlands,
   rivers, lakes, mountain ranges with caves bored through them. Trees, rocks, bushes and ore are
   resource nodes; built structures live on their own tile grid (sg) so walls are crisp squares.   */
const FW = { N: 240, CC: 32, KEEP: 20 };
const FG = { MEADOW: 60, PRAIRIE: 61, FOREST: 62, STONE: 63, SAND: 64, CAVE: 65, MUD: 66, FLOWERS: 67 };
const FBIO = [
  { n: 'Greenreach Meadows', amb: '#ffffff' },
  { n: 'Tanglewood', amb: '#f0f4ff' },
  { n: 'Greystep Highlands', amb: '#f4f4ff' },
  { n: 'The Hollows', amb: '#8a84a8' }
];
class FacWorld {
  constructor(seed) {
    this.seed = seed; this.rng = mkRng(seed * 7 + 11); const N = FW.N; this.N = N; this.W = N; this.H = N;
    this.t = new Uint8Array(N * N); this.gt = new Uint8Array(N * N); this.reg = new Uint8Array(N * N); this.mat = new Uint8Array(N * N); this.cave = new Int8Array(N * N).fill(-1);
    this.props = []; this.lights = []; this.buildings = []; this.pois = []; this.lootSpots = []; this.podSpots = []; this.ammoSpots = []; this.stations = []; this.spec = {}; this.caves = [];
    this.sg = new Map(); this.mover = null;
    this.gen();
    this.reach = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) this.reach[i] = this.t[i] === T_FLOOR || this.t[i] === T_SHALLOW ? 1 : 0;
    this.buildGrids(); this.chunks = new Map(); this.mini = this.buildMini();
    const self = this; this.baseG = { _a: 1, _f: '#000', set globalAlpha(v) { this._a = v; }, get globalAlpha() { return this._a; }, set fillStyle(v) { this._f = v; }, get fillStyle() { return this._f; },
      fillRect(x, y, w, h) { const C = FW.CC * TS, ch = self.chunks.get(self.ckey(Math.floor(x / C), Math.floor(y / C))); if (!ch || !ch.done) return; ch.g.globalAlpha = this._a; ch.g.fillStyle = this._f; ch.g.fillRect(x - ch.x0, y - ch.y0, w, h); ch.g.globalAlpha = 1; } };
  }
  r() { return this.rng(); } ri(a, b) { return Math.floor(a + this.rng() * (b - a + 1)); }
  idx(x, y) { return y * this.N + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.N && y < this.N; }
  get(x, y) { return this.in(x, y) ? this.t[y * this.N + x] : T_DEEP; }
  set(x, y, v) { if (this.in(x, y)) this.t[y * this.N + x] = v; }
  walkT(x, y) { const v = this.get(x, y); return v === T_FLOOR || v === T_SHALLOW; }
  // structures: solid unless it's a door/gate of the faction that's moving right now
  sAt(x, y) { return this.sg.get(y * this.N + x); }
  sBlocks(s, mv) { if (!s || !s.done || s.dead) return false; const D = FSTRUCT[s.type]; if (!D.solid) return false; if (D.door && mv && mv.team && s.fac === mv.team.id) return false; return true; }
  solid(px, py) { const x = Math.floor(px / TS), y = Math.floor(py / TS); if (!this.walkT(x, y)) return true; return this.sBlocks(this.sg.get(y * this.N + x), this.mover); }
  wallAt(px, py) { return this.get(Math.floor(px / TS), Math.floor(py / TS)) === T_WALL; }
  tileAt(px, py) { return this.get(Math.floor(px / TS), Math.floor(py / TS)); }
  regionAt(px, py) { const x = Math.floor(px / TS), y = Math.floor(py / TS); return this.in(x, y) ? this.reg[this.idx(x, y)] : 0; }
  inCave(px, py) { const x = Math.floor(px / TS), y = Math.floor(py / TS); return this.in(x, y) && this.cave[this.idx(x, y)] >= 0; }
  los(ax, ay, bx, by, mv) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), n = Math.ceil(L / 6); for (let i = 1; i < n; i++) { const t = i / n, px = ax + dx * t, py = ay + dy * t, x = Math.floor(px / TS), y = Math.floor((py + 6) / TS); if (this.get(x, y) === T_WALL) return false; const s = this.sg.get(y * this.N + x); if (s && s.done && FSTRUCT[s.type].blocksShots && !(mv && s.fac === mv)) return false; } return true; }
  tx(x) { return x * TS + 8; }
  nearestWalk(px, py) { let bx = Math.floor(px / TS), by = Math.floor(py / TS); for (let r = 0; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = bx + dx, y = by + dy; if (this.walkT(x, y) && !this.sBlocks(this.sAt(x, y), null)) return { x: this.tx(x), y: this.tx(y) }; } return { x: px, y: py }; }
  randomLandPoint(rng, inside) { for (let k = 0; k < 400; k++) { const x = Math.floor((rng || this.rng)() * this.N), y = Math.floor((rng || this.rng)() * this.N); if (this.t[this.idx(x, y)] === T_FLOOR && this.cave[this.idx(x, y)] < 0 && (!inside || inside(x, y))) return { x: this.tx(x), y: this.tx(y) }; } return { x: this.tx(this.N >> 1), y: this.tx(this.N >> 1) }; }
  drawOcean() { } drawLiquids() { } buildPropGrid() { }

  /* ================= generation ================= */
  gen() {
    const N = this.N, C = N / 2, E = vnoise(this.seed + 101), M = vnoise(this.seed + 202), D = vnoise(this.seed + 303), R = this.rng;
    this.E = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = this.idx(x, y), dx = (x - C) / C, dy = (y - C) / C, r = Math.hypot(dx, dy);
      const land = 1 - Math.pow(r, 2.4) * 1.15 + (E(x / 30, y / 30) - 0.5) * 0.6;
      const e = E(x / 19 + 40, y / 19 + 40), m = M(x / 26, y / 26);
      this.E[i] = e;
      if (land < 0.12) { this.t[i] = T_DEEP; this.gt[i] = FG.SAND; continue; }
      this.t[i] = T_FLOOR;
      if (land < 0.2) { this.gt[i] = FG.SAND; continue; }
      if (e > 0.7 && r < 0.86) { this.t[i] = T_WALL; this.mat[i] = 1; this.reg[i] = 2; this.gt[i] = FG.STONE; continue; }
      if (e > 0.6) { this.gt[i] = FG.STONE; this.reg[i] = 2; continue; }
      if (e < 0.24 && r < 0.75) { this.t[i] = e < 0.2 ? T_DEEP : T_SHALLOW; this.gt[i] = FG.MUD; continue; }
      if (m > 0.56) { this.gt[i] = FG.FOREST; this.reg[i] = 1; }
      else { this.gt[i] = m < 0.4 ? FG.PRAIRIE : D(x / 6, y / 6) > 0.72 ? FG.FLOWERS : FG.MEADOW; this.reg[i] = 0; }
    }
    // rivers: winding, shallow enough to wade (slow), with a deep middle that breaks up for fords
    for (let k = 0; k < 3; k++) {
      const a = R() * TAU, riv = new Set(); let x = C + Math.cos(a) * 18, y = C + Math.sin(a) * 18, dir = a + (R() - 0.5);
      for (let len = 0; len < 460; len++) { dir += (R() - 0.5) * 0.45 + (E(x / 10, y / 10) - 0.5) * 0.25; x += Math.cos(dir); y += Math.sin(dir); if (!this.in(x | 0, y | 0)) break; const ti = this.idx(x | 0, y | 0); if (this.t[ti] === T_DEEP && !riv.has(ti) && len > 8) break;
        for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) { const xx = (x | 0) + ox, yy = (y | 0) + oy; if (!this.in(xx, yy) || ox * ox + oy * oy > 5) continue; const i = this.idx(xx, yy); if (this.t[i] === T_DEEP && !riv.has(i)) continue; if (riv.has(i) && this.t[i] === T_DEEP) continue; this.t[i] = T_SHALLOW; this.gt[i] = FG.MUD; this.reg[i] = 0; riv.add(i); }
        if (len % 28 > 6) { const i = this.idx(x | 0, y | 0); this.t[i] = T_DEEP; riv.add(i); } }
    }
    // caves: rock massifs with tunnels and chambers bored through them
    const caveSpots = []; for (let tries = 0; tries < 400 && caveSpots.length < 6; tries++) { const x = this.ri(30, N - 31), y = this.ri(30, N - 31); if (Math.hypot(x - C, y - C) > C * 0.72) continue; if (caveSpots.some(q => Math.hypot(q.x - x, q.y - y) < 42)) continue; if (this.t[this.idx(x, y)] === T_DEEP) continue; caveSpots.push({ x, y }); }
    caveSpots.forEach((q, ci) => this.carveCave(q.x, q.y, ci));
    this.fixConnectivity();
    // shore sand next to water
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = this.idx(x, y); if (this.t[i] !== T_FLOOR || this.cave[i] >= 0) continue; let w = false; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.t[this.idx(x + ox, y + oy)] === T_DEEP) w = true; if (w && this.gt[i] !== FG.STONE) this.gt[i] = FG.SAND; }
    this.placeNodes();
  }
  carveCave(cx, cy, ci) {
    const R = this.rng, rad = this.ri(13, 17);
    // the massif
    for (let y = cy - rad - 3; y <= cy + rad + 3; y++) for (let x = cx - rad - 3; x <= cx + rad + 3; x++) { if (!this.in(x, y)) continue; const wob = vnoise(this.seed + ci * 31)(x / 5, y / 5); const d = Math.hypot(x - cx, (y - cy) * 1.1) + (wob - 0.5) * 9 + (hsh(x, y, this.seed) - 0.5) * 1.5; if (d > rad) continue; const i = this.idx(x, y); if (this.t[i] === T_DEEP) continue; this.t[i] = T_WALL; this.mat[i] = 2; this.reg[i] = 3; this.gt[i] = FG.CAVE; }
    // chambers joined by tunnels, plus a way in
    const chambers = []; for (let k = 0; k < 3; k++) { const a = R() * TAU, d = k === 0 ? 0 : rad * 0.45; chambers.push({ x: Math.round(cx + Math.cos(a) * d), y: Math.round(cy + Math.sin(a) * d * 0.9), r: k === 0 ? 4.5 : 3.4 }); }
    const ea = R() * TAU, ent = { x: Math.round(cx + Math.cos(ea) * (rad + 3)), y: Math.round(cy + Math.sin(ea) * (rad + 3)) };
    const dig = (x, y, r) => { for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) { if (!this.in(xx, yy) || Math.hypot(xx - x, yy - y) > r) continue; const i = this.idx(xx, yy); if (this.t[i] === T_DEEP) continue; const inside = Math.hypot(xx - cx, yy - cy) < rad - 0.5; this.t[i] = T_FLOOR; this.gt[i] = inside ? FG.CAVE : this.gt[i] === FG.CAVE ? FG.STONE : this.gt[i]; if (inside) { this.cave[i] = ci; this.reg[i] = 3; } } };
    const tunnel = (a, b) => { const L = Math.hypot(b.x - a.x, b.y - a.y); let wob = 0; for (let s = 0; s <= L; s += 0.5) { const t = s / L; wob += (R() - 0.5) * 0.4; dig(a.x + (b.x - a.x) * t + Math.sin(t * 6 + ci) * 1.5, a.y + (b.y - a.y) * t + wob, 1.4); } };
    for (const ch of chambers) dig(ch.x, ch.y, ch.r); tunnel(chambers[0], chambers[1]); tunnel(chambers[0], chambers[2]); tunnel(chambers[1], ent);
    this.caves.push({ id: ci, x: this.tx(cx), y: this.tx(cy), rad: rad * TS, chambers: chambers.map(c => ({ x: this.tx(c.x), y: this.tx(c.y), r: c.r * TS })), ent: { x: this.tx(ent.x), y: this.tx(ent.y) }, name: ['Hollow Deep', 'Gnawing Pit', 'Echo Warren', 'Blackvein Cave', 'The Maw', 'Glowworm Grotto'][ci % 6] });
  }
  // every floor tile must be reachable from the middle — dig through rock / bridge water where needed
  fixConnectivity() {
    const N = this.N; for (let pass = 0; pass < 12; pass++) {
      const seen = new Uint8Array(N * N); let sx = N >> 1, sy = N >> 1; const start = this.nearestWalk(this.tx(sx), this.tx(sy)); sx = Math.floor(start.x / TS); sy = Math.floor(start.y / TS);
      const q = [this.idx(sx, sy)]; seen[q[0]] = 1; while (q.length) { const i = q.pop(), x = i % N, y = (i / N) | 0; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + ox, yy = y + oy; if (!this.in(xx, yy)) continue; const j = this.idx(xx, yy); if (seen[j] || !this.walkT(xx, yy)) continue; seen[j] = 1; q.push(j); } }
      let lost = -1, best = 0; for (let i = 0; i < N * N; i++) if (this.walkT(i % N, (i / N) | 0) && !seen[i]) { lost = i; break; }
      if (lost < 0) return;
      // flood the lost pocket; if it's tiny, fill it in; otherwise cut a path to the nearest reached tile
      const pocket = [lost], ps = new Uint8Array(N * N); ps[lost] = 1; for (let k = 0; k < pocket.length && pocket.length < 4000; k++) { const i = pocket[k], x = i % N, y = (i / N) | 0; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + ox, yy = y + oy; if (!this.in(xx, yy)) continue; const j = this.idx(xx, yy); if (ps[j] || !this.walkT(xx, yy)) continue; ps[j] = 1; pocket.push(j); } }
      if (pocket.length < 40) { for (const i of pocket) { this.t[i] = T_WALL; this.mat[i] = 1; } pass--; if (pass < -40) return; continue; }
      const a = pocket[0], ax = a % N, ay = (a / N) | 0; let bx = -1, by = -1, bd = 1e9; for (let i = 0; i < N * N; i += 3) if (seen[i]) { const x = i % N, y = (i / N) | 0, d = (x - ax) ** 2 + (y - ay) ** 2; if (d < bd) { bd = d; bx = x; by = y; } }
      if (bx < 0) return; const L = Math.hypot(bx - ax, by - ay); for (let s = 0; s <= L; s += 0.5) { const x = Math.round(ax + (bx - ax) * s / L), y = Math.round(ay + (by - ay) * s / L); for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) { const xx = x + ox, yy = y + oy; if (!this.in(xx, yy)) continue; const i = this.idx(xx, yy); if (this.t[i] === T_WALL) { this.t[i] = T_FLOOR; if (this.gt[i] !== FG.CAVE) this.gt[i] = FG.STONE; } else if (this.t[i] === T_DEEP) { this.t[i] = T_SHALLOW; this.gt[i] = FG.MUD; } } }
    }
  }
  // trees, bushes, rocks and ore — the stuff you harvest
  placeNodes() {
    const N = this.N, D = vnoise(this.seed + 404); this.nodes = [];
    const free = (x, y) => this.t[this.idx(x, y)] === T_FLOOR && !this.nodeAt(x, y);
    this.nodeGrid = new Map();
    for (let y = 2; y < N - 2; y += 2) for (let x = 2; x < N - 2; x += 2) {
      const jx = x + (hsh(x, y, this.seed + 1) < 0.5 ? 0 : 1), jy = y + (hsh(x, y, this.seed + 2) < 0.5 ? 0 : 1); if (!this.in(jx, jy)) continue; const i = this.idx(jx, jy);
      if (this.t[i] !== T_FLOOR) continue; const g = this.gt[i], h = hsh(jx, jy, this.seed + 3), cl = D(jx / 9, jy / 9);
      if (this.cave[i] >= 0) { if (h < 0.45 && this.caveWallNear(jx, jy)) this.addNode('ore', jx, jy); continue; }
      if (g === FG.SAND || g === FG.MUD) { if (h < 0.015) this.addNode('rock', jx, jy); continue; }
      if (g === FG.FOREST) { if (h < 0.3 + cl * 0.2) this.addNode('tree', jx, jy); else if (h < 0.42) this.addNode('bush', jx, jy); else if (h < 0.44) this.addNode('rock', jx, jy); }
      else if (g === FG.STONE) { if (h < 0.16) this.addNode('rock', jx, jy); else if (h < 0.19) this.addNode('tree', jx, jy, 'pine'); else if (h < 0.21) this.addNode('bush', jx, jy); }
      else { const grove = cl > 0.62; if (h < (grove ? 0.22 : 0.035)) this.addNode('tree', jx, jy); else if (h < (grove ? 0.3 : 0.12)) this.addNode('bush', jx, jy); else if (h < (grove ? 0.31 : 0.14)) this.addNode('rock', jx, jy); }
    }
    // keep a little open space around each cave entrance
    for (const cv of this.caves) for (const n of this.nodes) if (!n.gone && d2(n.x, n.y, cv.ent.x, cv.ent.y) < 40 * 40) n.gone = 1;
    this.nodes = this.nodes.filter(n => !n.gone); this.nodeGrid = new Map(); for (const n of this.nodes) this.nodeGrid.set(this.idx(n.tx, n.ty), n);
    this.props = this.nodes; this.nodes.forEach((n, i) => n.pi = i);
  }
  caveWallNear(x, y) { for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.get(x + ox, y + oy) === T_WALL) return true; return false; }
  nodeAt(x, y) { return this.nodeGrid && this.nodeGrid.get(this.idx(x, y)); }
  addNode(kind, x, y, variant) {
    const h = hsh(x, y, this.seed + 9), g = this.gt[this.idx(x, y)];
    const n = { type: kind, node: 1, tx: x, ty: y, x: this.tx(x), y: this.tx(y) + 4, seed: (h * 999) | 0, regrow: 0 };
    if (kind === 'tree') { n.variant = variant || (g === FG.STONE ? 'pine' : g === FG.FOREST ? (h < 0.55 ? 'pine' : h < 0.85 ? 'oak' : 'bloom') : (h < 0.6 ? 'oak' : h < 0.85 ? 'bloom' : 'pine')); n.hp = n.max = 5; n.solid = 5; n.sz = 0.85 + h * 0.4; }
    if (kind === 'rock') { n.hp = n.max = 5; n.solid = 7; n.sz = 0.8 + h * 0.5; }
    if (kind === 'bush') { n.berry = h < 0.45; n.hp = n.max = 3; n.solid = 0; }
    if (kind === 'ore') { n.hp = n.max = 4; n.solid = 6; }
    this.nodes.push(n); this.nodeGrid.set(this.idx(x, y), n); return n;
  }

  /* ================= grids for fast lookups ================= */
  buildGrids() {
    const C = 32; this.pgC = C; this.pgW = Math.ceil(this.N * TS / C); this.pg = new Map();
    for (const p of this.props) this.gridProp(p);
    const B = 256; this.bkB = B; this.bkW = Math.ceil(this.N * TS / B); this.bk = new Map(); for (const p of this.props) this.bucket(p);
    this.lightBk = new Map();
  }
  gridProp(p) { if (!p.solid) return; const C = this.pgC, r = p.solid + 18; for (let y = Math.floor((p.y - r) / C); y <= Math.floor((p.y + r) / C); y++) for (let x = Math.floor((p.x - r) / C); x <= Math.floor((p.x + r) / C); x++) { const k = y * this.pgW + x; let a = this.pg.get(k); if (!a) { a = []; this.pg.set(k, a); } if (!a.includes(p)) a.push(p); } }
  bucket(p) { const k = Math.floor(p.y / this.bkB) * this.bkW + Math.floor(p.x / this.bkB); let a = this.bk.get(k); if (!a) { a = []; this.bk.set(k, a); } a.push(p); }
  propHit(x, y, r) { const a = this.pg.get(Math.floor(y / this.pgC) * this.pgW + Math.floor(x / this.pgC)); if (!a) return null; for (const p of a) { if (!p.solid || p.hp <= 0) continue; const rr = p.solid + r; if (d2(x, y, p.x, p.y - 2) < rr * rr) return p; } return null; }
  propsIn(x0, y0, x1, y1) { if (y1 === undefined) { y0 = 0; y1 = this.N * TS; } const B = this.bkB, out = []; for (let by = Math.max(0, Math.floor(y0 / B)); by <= Math.floor(y1 / B); by++) for (let bx = Math.max(0, Math.floor(x0 / B)); bx <= Math.floor(x1 / B); bx++) { const a = this.bk.get(by * this.bkW + bx); if (a) for (const p of a) out.push(p); } return out; }
  nodesNear(x, y, r, kind) { const out = []; for (const p of this.propsIn(x - r, y - r, x + r, y + r)) if ((!kind || p.type === kind) && p.hp > 0 && d2(p.x, p.y, x, y) < r * r) out.push(p); return out; }
  lightsIn() { return []; }

  /* ================= A* over tiles (structures count: your own doors are open to you) ================= */
  path(sx, sy, gx, gy, maxNodes, mvTeam, near) {
    this.budget = (this.budget === undefined ? 4 : this.budget) - 1;
    const N = this.N, s = Math.floor(sx / TS) + Math.floor(sy / TS) * N, g0x = Math.floor(gx / TS), g0y = Math.floor(gy / TS);
    if (!this._g) { this._g = new Float32Array(N * N); this._from = new Int32Array(N * N); this._mark = new Uint32Array(N * N); this._stamp = 1; this._heap = []; }
    const G = this._g, F = this._from, MK = this._mark, st = ++this._stamp, heap = this._heap; heap.length = 0;
    const pass = i => { const x = i % N, y = (i / N) | 0; if (!this.walkT(x, y)) return false; const ss = this.sg.get(i); if (ss && ss.done && !ss.dead) { const D = FSTRUCT[ss.type]; if (D.solid && mvTeam !== -2 && !(D.door && mvTeam !== undefined && ss.fac === mvTeam)) return false; } const nd = this.nodeAt(x, y); if (nd && nd.hp > 0 && nd.type !== 'bush' && !goalOk(i)) return false; return true; };
    const scost = i => { if (mvTeam !== -2) return 0; const ss = this.sg.get(i); return ss && ss.done && !ss.dead && FSTRUCT[ss.type].solid ? 3 + ss.hp / 60 : 0; };
    const goalOk = i => { const x = i % N, y = (i / N) | 0; return near ? Math.abs(x - g0x) <= near && Math.abs(y - g0y) <= near : x === g0x && y === g0y; };
    const hcost = i => { const x = i % N, y = (i / N) | 0; return Math.hypot(x - g0x, y - g0y); };
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    MK[s] = st; G[s] = 0; F[s] = -1; push(s, hcost(s)); let found = -1, n = 0, best = s, bestH = hcost(s); const lim = maxNodes || 4000;
    while (heap.length && n < lim) { const [, i] = pop(); n++; if (goalOk(i)) { found = i; break; } const h = hcost(i); if (h < bestH) { bestH = h; best = i; }
      const x = i % N, y = (i / N) | 0;
      for (let d = 0; d < 8; d++) { const ox = [1, -1, 0, 0, 1, 1, -1, -1][d], oy = [0, 0, 1, -1, 1, -1, 1, -1][d], xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue; const j = yy * N + xx; if (!pass(j) && !goalOk(j)) continue; if (d >= 4 && (!pass(y * N + xx) || !pass(yy * N + x))) continue;
        const cost = G[i] + (d >= 4 ? 1.414 : 1) + (this.t[j] === T_SHALLOW ? 1.5 : 0) + scost(j); if (MK[j] === st && G[j] <= cost) continue; MK[j] = st; G[j] = cost; F[j] = i; push(j, cost + hcost(j)); } }
    const end = found >= 0 ? found : best; if (end === s && found < 0) return null;
    const out = []; for (let i = end; i !== -1 && i !== s; i = F[i]) out.push({ x: (i % N) * TS + 8, y: ((i / N) | 0) * TS + 8 }); out.reverse();
    // string-pull: drop waypoints we can walk straight past
    const sm = []; let ax = sx, ay = sy; for (let k = 0; k < out.length; k++) { const nx = out[k + 1]; if (nx && this.clearLine(ax, ay, nx.x, nx.y, mvTeam)) continue; sm.push(out[k]); ax = out[k].x; ay = out[k].y; }
    sm.partial = found < 0; return sm;
  }
  clearLine(ax, ay, bx, by, mvTeam) { const L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 5); for (let i = 1; i <= n; i++) { const t = i / n; for (const [ox, oy] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) { const x = Math.floor((ax + (bx - ax) * t + ox) / TS), y = Math.floor((ay + (by - ay) * t + oy) / TS); if (!this.walkT(x, y)) return false; const s = this.sg.get(y * this.N + x); if (s && s.done && !s.dead && FSTRUCT[s.type].solid && !(FSTRUCT[s.type].door && s.fac === mvTeam)) return false; } const p = this.propHit(ax + (bx - ax) * t, ay + (by - ay) * t, 5); if (p) return false; } return true; }

  /* ================= chunked painting (2D) ================= */
  ckey(cx, cy) { return cy * 1000 + cx; }
  chunk(cx, cy) {
    const key = this.ckey(cx, cy); let ch = this.chunks.get(key); if (ch) { ch.used = performance.now(); return ch; }
    const S = FW.CC * TS; const [base, g] = mkCanvas(S, S + TS); const [top, gt] = mkCanvas(S, S + TS);
    ch = { key, cx, cy, x0: cx * S, y0: cy * S, base, g, top, gt, row: 0, done: false, used: performance.now() }; this.chunks.set(key, ch);
    if (this.chunks.size > FW.KEEP) { let old = null; for (const c of this.chunks.values()) if (c !== ch && (!old || c.used < old.used)) old = c; if (old) this.chunks.delete(old.key); }
    return ch;
  }
  paintRows(ch, n) { const x0 = ch.cx * FW.CC, y0 = ch.cy * FW.CC; for (let k = 0; k < n && ch.row < FW.CC; k++, ch.row++) { const y = y0 + ch.row; if (y >= this.N) { ch.row = FW.CC; break; } for (let x = x0; x < Math.min(this.N, x0 + FW.CC); x++) this.paintTile(ch, x, y); } if (ch.row >= FW.CC) ch.done = true; }
  prepare(cx, cy, IW, IH) {
    const S = FW.CC * TS, a0 = Math.max(0, Math.floor((cx - 8) / S)), a1 = Math.min(Math.ceil(this.N / FW.CC) - 1, Math.floor((cx + IW + 8) / S)), b0 = Math.max(0, Math.floor((cy - 8) / S)), b1 = Math.min(Math.ceil(this.N / FW.CC) - 1, Math.floor((cy + IH + 24) / S));
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const ch = this.chunk(a, b); if (!ch.done) this.paintRows(ch, FW.CC); }
    // pre-paint one neighbour a few rows a frame so walking into new ground never hitches
    const nb = [[a1 + 1, b0], [a0 - 1, b0], [a0, b1 + 1], [a0, b0 - 1]]; for (const [a, b] of nb) { if (a < 0 || b < 0 || a * FW.CC >= this.N || b * FW.CC >= this.N) continue; const ch = this.chunk(a, b); if (!ch.done) { this.paintRows(ch, 4); break; } }
    return [a0, a1, b0, b1];
  }
  paintTile(ch, x, y) {
    const i = this.idx(x, y), v = this.t[i], px = x * TS - ch.x0, py = y * TS - ch.y0, g = ch.g;
    if (v === T_DEEP || v === T_SHALLOW) { this.paintWater(g, px, py, x, y, v); return; }
    this.paintGround(g, px, py, x, y, this.gt[i]);
    if (v === T_WALL && this.get(x, y + 1) !== T_WALL) this.paintCliff(g, px, py + TS - WALLH, x, y);
    if (v === T_WALL) this.paintCap(ch.gt, px, py - WALLH + TS, x, y);
    if (v !== T_WALL && this.get(x, y - 1) === T_WALL) { g.fillStyle = 'rgba(20,20,40,0.28)'; g.fillRect(px, py, TS, 5); g.fillStyle = 'rgba(20,20,40,0.14)'; g.fillRect(px, py + 5, TS, 4); }
  }
  paintGround(g, px, py, x, y, gtp) {
    const H = k => hsh(x, y, k + this.seed), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    const v = H(1), cave = this.cave[this.idx(x, y)] >= 0;
    if (gtp === FG.MEADOW || gtp === FG.FLOWERS || gtp === FG.PRAIRIE) {
      const base = gtp === FG.PRAIRIE ? ['#7c9a48', '#86a452', '#728e42'] : ['#4e9a4c', '#57a454', '#468c46'];
      P(base[(v * 3) | 0], 0, 0, TS, TS);
      for (let k = 0; k < 6; k++) { const bx = (H(k + 10) * 15) | 0, by = (H(k + 20) * 14) | 0; P(gtp === FG.PRAIRIE ? '#9ab45a' : '#68b862', bx, by, 1, 2); P(gtp === FG.PRAIRIE ? '#5e7a36' : '#3a7a3c', bx + 1, by + 1, 1, 1); }
      if (gtp === FG.FLOWERS) for (let k = 0; k < 3; k++) { const c = ['#ffd04a', '#ff7ad9', '#ffffff', '#8ad8ff'][(H(k + 30) * 4) | 0]; const bx = (H(k + 40) * 14) | 0, by = (H(k + 50) * 14) | 0; P(c, bx, by, 2, 2); P('#fff8c0', bx, by, 1, 1); }
      if (H(60) < 0.05) { P('#7a6a5a', 6, 9, 4, 2); P('#9a8a7a', 6, 9, 2, 1); }
    } else if (gtp === FG.FOREST) {
      P(['#2e6a3a', '#346e3e', '#2a6034'][(v * 3) | 0], 0, 0, TS, TS);
      for (let k = 0; k < 5; k++) { const bx = (H(k + 10) * 15) | 0, by = (H(k + 20) * 15) | 0; P(H(k + 70) < 0.5 ? '#5a4a2e' : '#24502e', bx, by, 2, 1); }
      if (H(61) < 0.12) { P('#7aaa4a', (H(62) * 12) | 0, (H(63) * 12) | 0, 3, 2); }
      if (H(64) < 0.03) { P('#e8d8c8', 7, 6, 2, 3); P('#d84a3a', 6, 5, 4, 2); P('#ffffff', 7, 5, 1, 1); }
    } else if (gtp === FG.STONE) {
      P(cave ? '#3a3644' : ['#7a7886', '#827f8e', '#72707e'][(v * 3) | 0], 0, 0, TS, TS);
      if (!cave && H(11) < 0.4) { P('#6a6878', (H(12) * 12) | 0, (H(13) * 12) | 0, 5, 1); }
      for (let k = 0; k < 3; k++) P(cave ? '#4a4656' : '#9a98a6', (H(k + 20) * 15) | 0, (H(k + 30) * 15) | 0, 1, 1);
      if (!cave && H(14) < 0.25) { P('#5a9a4a', (H(15) * 13) | 0, (H(16) * 13) | 0, 2, 2); }
    } else if (gtp === FG.CAVE) {
      P(['#2e2a36', '#322e3a', '#2a2632'][(v * 3) | 0], 0, 0, TS, TS);
      for (let k = 0; k < 4; k++) P(H(k + 40) < 0.5 ? '#3e3a48' : '#24202c', (H(k + 20) * 15) | 0, (H(k + 30) * 15) | 0, 2, 1);
      if (H(41) < 0.05) { P('#5aff8a', (H(42) * 14) | 0, (H(43) * 14) | 0, 1, 1); }
    } else if (gtp === FG.SAND) {
      P(['#d8c88e', '#dccc94', '#d2c286'][(v * 3) | 0], 0, 0, TS, TS);
      for (let k = 0; k < 3; k++) P('#c4b47a', (H(k + 20) * 15) | 0, (H(k + 30) * 15) | 0, 2, 1);
      if (H(44) < 0.03) { P('#f4e8d8', 5, 7, 3, 2); }
    } else { P(['#5a4a34', '#62523a', '#54442e'][(v * 3) | 0], 0, 0, TS, TS); for (let k = 0; k < 3; k++) P('#4a3a26', (H(k + 20) * 15) | 0, (H(k + 30) * 15) | 0, 2, 1); }
    // soft blend toward differently-coloured neighbours so biome edges aren't a grid
    for (const [ox, oy, sx, sy, w, h] of [[1, 0, 14, 0, 2, TS], [-1, 0, 0, 0, 2, TS], [0, 1, 0, 14, TS, 2], [0, -1, 0, 0, TS, 2]]) { if (!this.in(x + ox, y + oy)) continue; const n = this.gt[this.idx(x + ox, y + oy)]; if (n === gtp || this.t[this.idx(x + ox, y + oy)] !== T_FLOOR) continue; g.globalAlpha = 0.35; P(this.groundCol(n), sx, sy, w, h); g.globalAlpha = 1; }
  }
  groundCol(gtp) { return { 60: '#4e9a4c', 61: '#7c9a48', 62: '#2e6a3a', 63: '#7a7886', 64: '#d8c88e', 65: '#2e2a36', 66: '#5a4a34', 67: '#4e9a4c' }[gtp] || '#4e9a4c'; }
  paintWater(g, px, py, x, y, v) {
    const H = k => hsh(x, y, k + this.seed), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    const deep = v === T_DEEP; let near = 0; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.get(x + ox, y + oy); if (n === T_FLOOR || n === T_WALL) near++; }
    P(deep ? (near ? '#2a6a9a' : '#1e5486') : '#3e8ab4', 0, 0, TS, TS);
    if (!deep) { P('#4e9ac0', (H(1) * 10) | 0, (H(2) * 12) | 0, 5, 1); if (H(3) < 0.2) { P('#6a5a3a', (H(4) * 12) | 0, (H(5) * 12) | 0, 3, 2); } }
    else { if (H(6) < 0.35) P('#2e74a6', (H(7) * 10) | 0, (H(8) * 13) | 0, 6, 1); }
    for (const [ox, oy, sx, sy, w, h] of [[1, 0, 14, 0, 2, TS], [-1, 0, 0, 0, 2, TS], [0, 1, 0, 14, TS, 2], [0, -1, 0, 0, TS, 2]]) { const n = this.get(x + ox, y + oy); if (n === T_FLOOR) { P('#bfe8f8', sx, sy, w, h); } }
  }
  paintCliff(g, px, py, x, y) {
    const cave = this.mat[this.idx(x, y)] === 2, H = k => hsh(x, y, k + this.seed), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    P(cave ? '#3a3446' : '#625c72', 0, 0, TS, WALLH); P(cave ? '#4a445a' : '#746e86', 0, 0, TS, 2); P(cave ? '#2a2434' : '#4e4a5e', 0, WALLH - 2, TS, 2);
    for (let k = 0; k < 2; k++) P(cave ? '#2e2a3a' : '#544e64', (H(k + 3) * 13) | 0, 3 + k * 3, 3 + ((H(k + 9) * 3) | 0), 1);
    if (!cave && H(5) < 0.3) P('#4e8a4a', (H(6) * 12) | 0, 0, 3, 2);
  }
  paintCap(g, px, py, x, y) {
    const cave = this.mat[this.idx(x, y)] === 2, H = k => hsh(x, y, k + this.seed), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    P(cave ? '#4a4458' : '#8a849a', 0, 0, TS, TS); P(cave ? '#544e64' : '#9a94aa', 1, 1, TS - 2, 3);
    for (let k = 0; k < 3; k++) P(cave ? '#3e3a4c' : '#7a748c', (H(k + 3) * 13) | 0, (H(k + 13) * 13) | 0, 3, 2);
    if (!cave && H(7) < 0.45) { P('#5a9a52', (H(8) * 12) | 0, (H(9) * 12) | 0, 4, 3); P('#6aae5e', (H(8) * 12) | 0, (H(9) * 12) | 0, 2, 1); }
    if (cave && H(10) < 0.1) { P('#7af4ff', (H(11) * 13) | 0, (H(12) * 13) | 0, 1, 2); }
    for (const [ox, oy, sx, sy, w, h] of [[1, 0, 15, 0, 1, TS], [-1, 0, 0, 0, 1, TS], [0, -1, 0, 0, TS, 1]]) if (this.get(x + ox, y + oy) !== T_WALL) P(cave ? '#2a2434' : '#5a546a', sx, sy, w, h);
  }
  buildMini() {
    const N = this.N, [c, g] = mkCanvas(N, N), img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const v = this.t[i], gt = this.gt[i]; let col = [78, 154, 76]; if (v === T_DEEP) col = [30, 84, 134]; else if (v === T_SHALLOW) col = [62, 138, 180]; else if (v === T_WALL) col = this.mat[i] === 2 ? [60, 52, 72] : [122, 116, 138]; else if (this.cave[i] >= 0) col = [40, 36, 50]; else { const h = this.groundCol(gt); col = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
      img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); for (const n of this.nodes) if (n.type === 'tree') { g.fillStyle = '#1e4a26'; g.fillRect(n.tx, n.ty, 1, 1); }
    return c;
  }
}
