'use strict';
/* ===================== VOIDCREW ROYALE — the island: procedural but hand-crafted-feeling alien map ===================== */
const TS = 16, WALLH = 10, MAPN = 140;
const T_DEEP = 0, T_FLOOR = 1, T_WALL = 2, T_PIT = 3, T_ICE = 4, T_SHALLOW = 5;
const G_GRASS = 0, G_JUNGLE = 1, G_SNOW = 2, G_ICE = 3, G_ASH = 4, G_METAL = 5, G_ROAD = 6, G_SAND = 7, G_PLAZA = 8, G_BRIDGE = 9, G_HIVE = 10, G_RUIN = 11, G_PAD = 12;
const M_ROCK = 0, M_METAL = 1, M_HULL = 2, M_HIVE = 3, M_RUIN = 4;
const R_PLAINS = 0, R_JUNGLE = 1, R_FROST = 2, R_EMBER = 3, R_CITY = 4;
const REGION = [
  { n: 'Prism Plains', rock: ['#3a2c5a', '#4a3a72', '#6a5a9a'], pit: 'toxic', amb: '#7e74b0' },
  { n: 'Neon Jungle', rock: ['#183424', '#2c6034', '#9dff5a'], pit: 'toxic', amb: '#6e6aa0' },
  { n: 'Frostveil', rock: ['#1c1848', '#2a2668', '#e8fcff'], pit: 'chasm', amb: '#7e8ac8' },
  { n: 'Ember Wastes', rock: ['#24160f', '#34221a', '#ff9a3a'], pit: 'lava', amb: '#8a6a6a' },
  { n: 'Nova Colony', rock: ['#3a3f4c', '#474d5c', '#ff8a3a'], pit: 'toxic', amb: '#807aa8' }
];
const POI_DEFS = [
  { n: 'Nova Colony', type: 'town', fx: 0.5, fy: 0.5, w: 30, h: 26, loot: 1.1 },
  { n: 'Crash Site', type: 'crash', fx: 0.24, fy: 0.52, w: 22, h: 14, loot: 1.3 },
  { n: 'Glowshroom Grove', type: 'grove', fx: 0.25, fy: 0.27, w: 20, h: 18, loot: 0.9 },
  { n: 'Hive Hollow', type: 'hive', fx: 0.43, fy: 0.16, w: 18, h: 14, loot: 1.5 },
  { n: 'Neon Gardens', type: 'gardens', fx: 0.6, fy: 0.28, w: 18, h: 14, loot: 0.9 },
  { n: 'Cryo Labs', type: 'lab', fx: 0.76, fy: 0.24, w: 22, h: 16, loot: 1.3 },
  { n: 'Frozen Temple', type: 'temple', fx: 0.84, fy: 0.45, w: 16, h: 16, loot: 1.4 },
  { n: 'Magma Works', type: 'mine', fx: 0.75, fy: 0.75, w: 22, h: 18, loot: 1.2 },
  { n: 'Ember Falls', type: 'outpost', fx: 0.6, fy: 0.86, w: 14, h: 10, loot: 1 },
  { n: 'Starport', type: 'port', fx: 0.26, fy: 0.76, w: 26, h: 18, loot: 1.1 },
  { n: 'Comms Array', type: 'array', fx: 0.45, fy: 0.72, w: 16, h: 12, loot: 1 }
];

function lerpA(a, b, t) { return a + angDiff(a, b) * t; }
function vnoise(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi); const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return lerp(lerp(a, b, xf), lerp(c, d, xf), yf); };
  return (x, y) => (n2(x, y) * 0.55 + n2(x * 2.1, y * 2.1) * 0.3 + n2(x * 4.3, y * 4.3) * 0.15);
}

class Island {
  constructor(seed, opt) {
    opt = opt || {}; const NN = opt.n || MAPN; this.night = !!opt.night;
    this.seed = seed; this.rng = mkRng(seed); this.N = NN; this.W = NN; this.H = NN;
    const N = NN; this.t = new Uint8Array(N * N); this.gt = new Uint8Array(N * N); this.mat = new Uint8Array(N * N); this.reg = new Uint8Array(N * N);
    this.res = new Uint8Array(N * N); // reserved (POI / building) tiles
    this.props = []; this.lights = []; this.buildings = []; this.pois = []; this.lootSpots = []; this.podSpots = []; this.ammoSpots = []; this.stations = [];
    this.gen();
    this.buildPropGrid(); this.buildLightGrid();
    this.paint();
    this.buildMini();
    this.astar = { g: new Float32Array(N * N), f: new Float32Array(N * N), par: new Int32Array(N * N), st: new Uint32Array(N * N), stamp: 1, heap: new Int32Array(N * N * 4) };
  }
  r() { return this.rng(); } ri(a, b) { return Math.floor(a + this.rng() * (b - a + 1)); }
  idx(x, y) { return y * this.N + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.N && y < this.N; }
  get(x, y) { return this.in(x, y) ? this.t[y * this.N + x] : T_DEEP; }
  set(x, y, v) { if (this.in(x, y)) this.t[y * this.N + x] = v; }
  walkT(x, y) { const v = this.get(x, y); return v === T_FLOOR || v === T_ICE || v === T_SHALLOW; }
  solid(px, py) { return !this.walkT(Math.floor(px / TS), Math.floor(py / TS)); }
  wallAt(px, py) { return this.get(Math.floor(px / TS), Math.floor(py / TS)) === T_WALL; }
  tileAt(px, py) { return this.get(Math.floor(px / TS), Math.floor(py / TS)); }
  regionAt(px, py) { const x = Math.floor(px / TS), y = Math.floor(py / TS); return this.in(x, y) ? this.reg[this.idx(x, y)] : 0; }
  los(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), n = Math.ceil(L / 6); for (let i = 1; i < n; i++) { const t = i / n; if (this.wallAt(ax + dx * t, ay + dy * t + 6)) return false; } return true; }

  /* ================= generation ================= */
  gen() {
    const N = this.N, noise = vnoise(this.seed), warp = vnoise(this.seed + 77), rk = vnoise(this.seed + 191);
    // land
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const nx = x / N - 0.5, ny = y / N - 0.5; const d = Math.sqrt(nx * nx + ny * ny) * 2;
      const h = noise(x * 0.05, y * 0.05) * 0.95 + (1 - d * 1.15);
      this.t[this.idx(x, y)] = (h > 0.5 || d < 0.6) && d < 0.97 ? T_FLOOR : T_DEEP;
    }
    // remove tiny islands: keep the main landmass
    this.keepMain(T_FLOOR, T_DEEP);
    // regions
    const C = [[0.3, 0.68, R_PLAINS], [0.3, 0.3, R_JUNGLE], [0.72, 0.28, R_FROST], [0.72, 0.72, R_EMBER]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = this.idx(x, y); const wx = x + (warp(x * 0.05, y * 0.05) - 0.5) * 30, wy = y + (warp(x * 0.05 + 9, y * 0.05 + 9) - 0.5) * 30;
      let best = 0, bd = 1e9; for (const [cx, cy, r] of C) { const d = (wx - cx * N) ** 2 + (wy - cy * N) ** 2; if (d < bd) { bd = d; best = r; } }
      if ((x - N / 2) ** 2 + (y - N / 2) ** 2 < 16 * 16) best = R_CITY;
      this.reg[i] = best;
      this.gt[i] = [G_GRASS, G_JUNGLE, G_SNOW, G_ASH, G_PLAZA][best];
    }
    // beaches + shallows
    const distW = this.distTo(v => v === T_DEEP);
    for (let i = 0; i < N * N; i++) {
      if (this.t[i] === T_FLOOR && distW[i] <= 2) this.gt[i] = this.reg[i] === R_FROST ? G_SNOW : G_SAND;
    }
    const distL = this.distTo(v => v !== T_DEEP);
    for (let i = 0; i < N * N; i++) if (this.t[i] === T_DEEP && distL[i] <= 2) { this.t[i] = T_SHALLOW; this.gt[i] = G_SAND; }
    // POIs (reserve space first)
    for (const def of POI_DEFS) {
      let cx = Math.round(def.fx * N + (this.r() - 0.5) * 8), cy = Math.round(def.fy * N + (this.r() - 0.5) * 8);
      for (let k = 0; k < 40; k++) { if (this.areaLand(cx, cy, def.w, def.h)) break; cx += Math.sign(N / 2 - cx); cy += Math.sign(N / 2 - cy); }
      const p = { n: def.n, type: def.type, x: cx - (def.w >> 1), y: cy - (def.h >> 1), w: def.w, h: def.h, cx, cy, loot: def.loot };
      this.pois.push(p);
      for (let y = p.y - 2; y < p.y + p.h + 2; y++) for (let x = p.x - 2; x < p.x + p.w + 2; x++) if (this.in(x, y)) this.res[this.idx(x, y)] = 1;
    }
    // rivers and ridges
    for (let k = 0; k < 4; k++) this.river(k);
    for (let k = 0, nr = Math.round(9 * (N / 140) ** 2); k < nr; k++) this.ridge();
    // natural rock formations, lava, chasms, lakes
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = this.idx(x, y); if (this.t[i] !== T_FLOOR || this.res[i] || this.gt[i] === G_SAND) continue;
      const v = rk(x * 0.11, y * 0.11), reg = this.reg[i];
      if (v > 0.68 && reg !== R_CITY) { this.t[i] = T_WALL; this.mat[i] = M_ROCK; }
      else if (v < 0.3 && reg === R_EMBER) this.t[i] = T_PIT;
      else if (v < 0.3 && reg === R_FROST) { this.t[i] = T_ICE; this.gt[i] = G_ICE; }
      else if (v > 0.64 && reg === R_FROST) this.t[i] = T_PIT;
      else if (v < 0.28 && reg === R_JUNGLE) { this.t[i] = T_SHALLOW; this.gt[i] = G_JUNGLE; }
    }
    // POI construction
    for (const p of this.pois) this['poi_' + p.type](p);
    // roads (MST between POIs)
    const P = this.pois; const inT = [0], edges = [];
    while (inT.length < P.length) { let best = null; for (const a of inT) for (let b = 0; b < P.length; b++) { if (inT.includes(b)) continue; const d = Math.hypot(P[a].cx - P[b].cx, P[a].cy - P[b].cy); if (!best || d < best[2]) best = [a, b, d]; } inT.push(best[1]); edges.push(best); }
    edges.push([1, 9], [5, 6], [7, 8]);
    for (const [a, b] of edges) this.road(P[a].cx, P[a].cy, P[b].cx, P[b].cy);
    // scattered cabins
    for (let k = 0, n = 0, nc = Math.round(14 * (N / 140) ** 2); k < 600 && n < nc; k++) {
      const x = this.ri(8, N - 16), y = this.ri(8, N - 16), w = this.ri(6, 8), h = this.ri(5, 7);
      if (!this.areaFree(x - 2, y - 2, w + 4, h + 4)) continue;
      this.building(x, y, w, h, { doors: 2, poi: null }); n++;
      for (let yy = y - 2; yy < y + h + 2; yy++) for (let xx = x - 2; xx < x + w + 2; xx++) this.res[this.idx(xx, yy)] = 1;
    }
    this.fixConnectivity();
    this.decorate();
    this.placeStations();
  }
  keepMain(v, other) {
    const N = this.N, seen = new Uint8Array(N * N); let best = null;
    for (let s = 0; s < N * N; s++) {
      if (seen[s] || this.t[s] !== v) continue; const comp = [s]; seen[s] = 1;
      for (let qi = 0; qi < comp.length; qi++) { const i = comp[qi], x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!this.in(nx, ny)) continue; const j = this.idx(nx, ny); if (!seen[j] && this.t[j] === v) { seen[j] = 1; comp.push(j); } } }
      if (!best || comp.length > best.length) { if (best) for (const i of best) this.t[i] = other; best = comp; } else for (const i of comp) this.t[i] = other;
    }
  }
  distTo(pred) {
    const N = this.N, d = new Int16Array(N * N).fill(-1), q = []; for (let i = 0; i < N * N; i++) if (pred(this.t[i])) { d[i] = 0; q.push(i); }
    for (let qi = 0; qi < q.length; qi++) { const i = q[qi], x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!this.in(nx, ny)) continue; const j = this.idx(nx, ny); if (d[j] < 0) { d[j] = d[i] + 1; q.push(j); } } }
    return d;
  }
  areaLand(cx, cy, w, h) { for (let y = cy - (h >> 1) - 1; y < cy + (h >> 1) + 1; y += 2) for (let x = cx - (w >> 1) - 1; x < cx + (w >> 1) + 1; x += 2) if (this.get(x, y) !== T_FLOOR) return false; return true; }
  areaFree(x0, y0, w, h) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (!this.in(x, y)) return false; const i = this.idx(x, y); if (this.t[i] !== T_FLOOR || this.res[i] || this.gt[i] === G_ROAD) return false; } return true; }
  ridge() {
    const N = this.N; let x = this.ri(12, N - 12), y = this.ri(12, N - 12); let a = this.r() * TAU; const len = this.ri(10, 26);
    for (let s = 0; s < len; s++) {
      a += (this.r() - 0.5) * 0.6; x += Math.cos(a); y += Math.sin(a); if (s % 9 === 5) continue; // leave passes
      const w = this.r() < 0.5 ? 1 : 2;
      for (let oy = -w; oy <= w; oy++) for (let ox = -w; ox <= w; ox++) { if (ox * ox + oy * oy > w * w + 0.5) continue; const xx = Math.round(x) + ox, yy = Math.round(y) + oy; if (!this.in(xx, yy)) continue; const i = this.idx(xx, yy); if (this.res[i] || this.t[i] !== T_FLOOR || this.reg[i] === R_CITY || this.gt[i] === G_SAND) continue; this.t[i] = T_WALL; this.mat[i] = M_ROCK; }
    }
  }
  river(k) {
    const N = this.N; const a0 = k / 4 * TAU + this.r() * 0.8; let x = N / 2 + Math.cos(a0) * N * 0.47, y = N / 2 + Math.sin(a0) * N * 0.47;
    for (let g = 0; g < 40 && this.get(Math.round(x), Math.round(y)) === T_DEEP; g++) { x -= Math.cos(a0); y -= Math.sin(a0); }
    let a = a0 + Math.PI;
    for (let s = 0; s < 70; s++) {
      a += (this.r() - 0.5) * 0.45; a = lerpA(a, Math.atan2(N / 2 - y, N / 2 - x), 0.08); x += Math.cos(a); y += Math.sin(a);
      const tx = Math.round(x), ty = Math.round(y); if (!this.in(tx, ty)) break; if ((tx - N / 2) ** 2 + (ty - N / 2) ** 2 < 22 * 22) break;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const xx = tx + ox, yy = ty + oy; if (!this.in(xx, yy)) continue; const i = this.idx(xx, yy); if (this.res[i] || this.t[i] === T_DEEP) continue;
        const reg = this.reg[i];
        if (reg === R_EMBER) this.t[i] = T_PIT; else if (reg === R_FROST) { this.t[i] = T_ICE; this.gt[i] = G_ICE; } else { this.t[i] = T_SHALLOW; this.gt[i] = reg === R_JUNGLE ? G_JUNGLE : G_SAND; }
      }
    }
  }
  road(ax, ay, bx, by) {
    const pts = [[ax, ay], [this.r() < 0.5 ? bx : ax, this.r() < 0.5 ? ay : by], [bx, by]];
    if (pts[1][0] === ax && pts[1][1] === ay) pts[1] = [bx, ay];
    for (let s = 0; s < 2; s++) {
      let [x, y] = pts[s]; const [x2, y2] = pts[s + 1]; let guard = 0;
      while ((x !== x2 || y !== y2) && guard++ < 400) {
        for (let o = -1; o <= 1; o++) { const xx = x + (y === y2 ? 0 : o), yy = y + (y === y2 ? o : 0); this.paveTile(xx, yy); }
        if (x !== x2) x += Math.sign(x2 - x); else y += Math.sign(y2 - y);
      }
    }
  }
  paveTile(x, y) {
    if (!this.in(x, y)) return; const i = this.idx(x, y); if (this.res[i] === 2) return; // building
    const v = this.t[i]; if (v === T_DEEP) return;
    if (v === T_SHALLOW || v === T_PIT || v === T_ICE && this.gt[i] === G_ICE) { this.t[i] = T_FLOOR; this.gt[i] = G_BRIDGE; return; }
    if (v === T_WALL && this.mat[i] !== M_ROCK) return;
    this.t[i] = T_FLOOR; if (this.gt[i] !== G_PLAZA && this.gt[i] !== G_METAL && this.gt[i] !== G_PAD) this.gt[i] = G_ROAD;
  }
  building(x0, y0, w, h, o) {
    o = o || {}; const mat = o.mat === undefined ? M_METAL : o.mat; const floor = o.floor === undefined ? G_METAL : o.floor;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (!this.in(x, y)) continue; const i = this.idx(x, y); this.res[i] = 2;
      const edge = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1;
      if (edge) { this.t[i] = T_WALL; this.mat[i] = mat; this.gt[i] = floor; } else { this.t[i] = T_FLOOR; this.gt[i] = floor; }
    }
    // doors (2 wide) on chosen sides
    const sides = ['s', 'n', 'e', 'w']; const nd = o.doors || 2; const used = [];
    for (let k = 0; k < nd; k++) {
      const sd = o.doorSides ? o.doorSides[k] : sides[(k + this.ri(0, 3)) % 4]; if (used.includes(sd) && !o.doorSides) continue; used.push(sd);
      const dw = o.wide ? 4 : 2;
      if (sd === 's' || sd === 'n') { const dx = this.ri(x0 + 1, x0 + w - 1 - dw); const yy = sd === 's' ? y0 + h - 1 : y0; for (let q = 0; q < dw; q++) { this.t[this.idx(dx + q, yy)] = T_FLOOR; this.mark(dx + q, yy + (sd === 's' ? 1 : -1)); } }
      else { const dy = this.ri(y0 + 1, y0 + h - 1 - dw); const xx = sd === 'e' ? x0 + w - 1 : x0; for (let q = 0; q < dw; q++) { this.t[this.idx(xx, dy + q)] = T_FLOOR; this.mark(xx + (sd === 'e' ? 1 : -1), dy + q); } }
    }
    // interior divider
    if (o.divide !== false && w >= 9 && h >= 7 && this.r() < 0.7) {
      if (w >= h) { const dx = x0 + Math.floor(w / 2); const gap = this.ri(y0 + 1, y0 + h - 3); for (let y = y0 + 1; y < y0 + h - 1; y++) if (y !== gap && y !== gap + 1) { this.t[this.idx(dx, y)] = T_WALL; this.mat[this.idx(dx, y)] = mat; } }
      else { const dy = y0 + Math.floor(h / 2); const gap = this.ri(x0 + 1, x0 + w - 3); for (let x = x0 + 1; x < x0 + w - 1; x++) if (x !== gap && x !== gap + 1) { this.t[this.idx(x, dy)] = T_WALL; this.mat[this.idx(x, dy)] = mat; } }
    }
    const b = { x: x0, y: y0, w, h, poi: o.poi || null, rich: o.rich || 1 };
    this.buildings.push(b);
    // lights on interior north wall
    for (let x = x0 + 2; x < x0 + w - 2; x += 4) if (this.get(x, y0) === T_WALL && this.walkT(x, y0 + 1)) this.lights.push({ x: x * TS + 8, y: y0 * TS + TS + 3, r: 48, col: o.light || pick(['#4af0ff', '#ffe0b0', '#ffb347']), wall: 1, seed: this.r() * 10 });
    return b;
  }
  mark(x, y) { if (!this.in(x, y)) return; const i = this.idx(x, y); if (this.t[i] === T_WALL && this.mat[i] === M_ROCK) this.t[i] = T_FLOOR; if (this.t[i] === T_PIT || this.t[i] === T_DEEP) { this.t[i] = T_FLOOR; this.gt[i] = G_BRIDGE; } }
  clearArea(p, gt) { for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { if (!this.in(x, y)) continue; const i = this.idx(x, y); if (this.t[i] !== T_DEEP) { this.t[i] = T_FLOOR; if (gt !== undefined) this.gt[i] = gt; } } }
  prop(type, x, y, o) { const p = Object.assign({ type, x, y, seed: this.ri(0, 999) }, o || {}); this.props.push(p); return p; }
  tx(x) { return x * TS + 8; }

  /* ---------- named locations ---------- */
  poi_town(p) {
    this.clearArea(p, G_PLAZA);
    const cx = p.cx, cy = p.cy;
    for (let x = p.x; x < p.x + p.w; x++) for (let o = -1; o <= 1; o++) { const i = this.idx(x, cy + o); this.gt[i] = G_ROAD; }
    for (let y = p.y; y < p.y + p.h; y++) for (let o = -1; o <= 1; o++) { const i = this.idx(cx + o, y); this.gt[i] = G_ROAD; }
    const q = [[p.x + 1, p.y + 1], [cx + 3, p.y + 1], [p.x + 1, cy + 3], [cx + 3, cy + 3]];
    for (const [qx, qy] of q) {
      const qw = (cx - 2) - p.x - 1, qh = (cy - 2) - p.y - 1;
      const w1 = this.ri(7, Math.min(11, qw)), h1 = this.ri(6, Math.min(9, qh));
      this.building(qx, qy, w1, h1, { doors: 2, poi: p, light: '#ffe0b0' });
      if (qw - w1 >= 6) this.building(qx + w1 + 1, qy, Math.min(7, qw - w1 - 1), this.ri(5, Math.min(7, qh)), { doors: 2, poi: p });
      if (qh - h1 >= 6 && this.r() < 0.7) this.building(qx, qy + h1 + 1, this.ri(6, w1), Math.min(6, qh - h1 - 1), { doors: 2, poi: p });
    }
    // plaza monument and street lamps
    this.prop('monument', this.tx(cx), this.tx(cy) + 6, { solid: 9 }); this.lights.push({ x: this.tx(cx), y: this.tx(cy) - 10, r: 80, col: '#c86aff', seed: 1 });
    for (let x = p.x + 2; x < p.x + p.w - 1; x += 6) for (const yy of [cy - 2, cy + 2]) { this.prop('lamp', this.tx(x), this.tx(yy), { col: '#ffe0b0', solid: 3 }); this.lights.push({ x: this.tx(x), y: this.tx(yy) - 12, r: 56, col: '#ffe0b0', seed: x }); }
    for (let k = 0; k < 4; k++) this.prop('rover', this.tx(p.x + this.ri(3, p.w - 4)), this.tx(cy + (k % 2 ? 1 : -1)) + 4, { col: pick(['#ffb347', '#4af0ff', '#ff4a6a', '#5aff8a']), solid: 9 });
  }
  poi_crash(p) {
    this.clearArea(p);
    const cx = p.cx, cy = p.cy, rx = p.w / 2 - 1, ry = p.h / 2 - 1;
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; const i = this.idx(x, y);
      if (d < 1) { this.gt[i] = G_METAL; this.res[i] = 2; }
      if (d > 0.72 && d < 1.0 && this.r() > 0.22) { this.t[i] = T_WALL; this.mat[i] = M_HULL; }
    }
    for (const dx of [-rx, rx]) for (let o = -1; o <= 1; o++) this.set(Math.round(cx + dx * 0.95), cy + o, T_FLOOR);
    for (let o = -2; o <= 2; o++) { this.set(cx + o, Math.round(cy + ry * 0.92), T_FLOOR); this.set(cx + o, Math.round(cy - ry * 0.92), T_FLOOR); }
    for (let y = cy - 2; y <= cy + 2; y++) { const i = this.idx(cx - 3, y); if (y !== cy) { this.t[i] = T_WALL; this.mat[i] = M_HULL; } }
    this.buildings.push({ x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4, poi: p, rich: 1.3 });
    for (let k = 0; k < 6; k++) { const x = this.tx(p.x + this.ri(-2, p.w + 2)), y = this.tx(p.y + this.ri(-2, p.h + 2)); this.prop('rock', x, y, { r: this.ri(4, 7), col: '#4a5064', solid: 5 }); this.lights.push({ x, y: y - 6, r: 40, col: '#ff7a2a', seed: k, fire: 1 }); }
  }
  poi_grove(p) {
    this.clearArea(p);
    for (let k = 0; k < 3; k++) { const bx = p.x + 2 + k * 6, by = p.y + (k % 2 ? 10 : 2); this.building(bx, by, 6, 5, { doors: 1, poi: p, divide: false, light: '#ff7ad9' }); }
    for (let k = 0; k < 12; k++) { const x = this.tx(p.x + this.ri(0, p.w - 1)), y = this.tx(p.y + this.ri(0, p.h - 1)); if (this.res[this.idx(Math.floor(x / TS), Math.floor(y / TS))] === 2) continue; const col = pick(['#ff7ad9', '#4af0ff', '#c86aff', '#ffd04a']); this.prop('tree', x, y, { kind: 'shroom', col, solid: 5 }); this.lights.push({ x, y: y - 24, r: 60, col, seed: k }); }
  }
  poi_hive(p) {
    this.clearArea(p, G_HIVE);
    const cx = p.cx, cy = p.cy;
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      const d = ((x - cx) / (p.w / 2)) ** 2 + ((y - cy) / (p.h / 2)) ** 2; const i = this.idx(x, y);
      if (d < 1) { this.gt[i] = G_HIVE; this.res[i] = 2; }
      if ((d > 0.78 && d < 1) || (d < 0.3 && d > 0.18 && this.r() > 0.35)) { if (!(Math.abs(y - cy) <= 1 || Math.abs(x - cx) <= 1)) { this.t[i] = T_WALL; this.mat[i] = M_HIVE; } }
    }
    this.buildings.push({ x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4, poi: p, rich: 1.6 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const x = this.tx(Math.round(cx + Math.cos(a) * p.w * 0.32)), y = this.tx(Math.round(cy + Math.sin(a) * p.h * 0.32)); this.prop('egg', x, y, { solid: 4 }); this.lights.push({ x, y: y - 6, r: 40, col: '#9dff3a', seed: k }); }
  }
  poi_gardens(p) {
    this.clearArea(p, G_GRASS);
    for (let k = 0; k < 6; k++) { const x = this.tx(p.x + 3 + (k % 3) * 6), y = this.tx(p.y + 4 + Math.floor(k / 3) * 7); this.prop('dome', x, y, { solid: 14 }); this.lights.push({ x, y: y - 8, r: 50, col: '#7affc0', seed: k }); }
    this.building(p.x + p.w - 7, p.y + 2, 6, 5, { doors: 2, poi: p, divide: false });
    this.building(p.x + p.w - 7, p.y + p.h - 6, 6, 5, { doors: 2, poi: p, divide: false });
  }
  poi_lab(p) {
    this.clearArea(p, G_SNOW);
    this.building(p.x + 1, p.y + 1, 14, 10, { doors: 3, poi: p, rich: 1.3, light: '#7af4ff' });
    this.building(p.x + 16, p.y + 2, 6, 6, { doors: 2, poi: p, divide: false, light: '#7af4ff' });
    this.building(p.x + 4, p.y + 12, 8, 4, { doors: 2, poi: p, divide: false });
    for (let k = 0; k < 3; k++) { const x = this.tx(p.x + 17 + k * 2), y = this.tx(p.y + 11); this.prop('tank', x, y, { col: '#d8e8ff', solid: 7 }); }
  }
  poi_temple(p) {
    this.clearArea(p, G_RUIN);
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      const i = this.idx(x, y); this.res[i] = 2; const edge = x === p.x || y === p.y || x === p.x + p.w - 1 || y === p.y + p.h - 1;
      if (edge && this.r() > 0.18 && Math.abs(x - p.cx) > 1 && Math.abs(y - p.cy) > 1) { this.t[i] = T_WALL; this.mat[i] = M_RUIN; }
      if (!edge && (x - p.x) % 4 === 2 && (y - p.y) % 4 === 2 && Math.abs(x - p.cx) > 2) { this.t[i] = T_WALL; this.mat[i] = M_RUIN; }
    }
    this.buildings.push({ x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2, poi: p, rich: 1.5 });
    this.prop('rune', this.tx(p.cx), this.tx(p.cy) + 6, { solid: 5 }); this.lights.push({ x: this.tx(p.cx), y: this.tx(p.cy) - 8, r: 90, col: '#a08aff', seed: 2 });
  }
  poi_mine(p) {
    this.clearArea(p, G_ASH);
    this.building(p.x + 1, p.y + 1, 9, 7, { doors: 2, poi: p, light: '#ffb347' });
    this.building(p.x + 12, p.y + 2, 9, 6, { doors: 2, poi: p, light: '#ffb347' });
    this.building(p.x + 6, p.y + 10, 10, 7, { doors: 3, poi: p, rich: 1.2, light: '#ffb347' });
    for (let k = 0; k < 4; k++) { const x = this.tx(p.x + 2 + k * 5), y = this.tx(p.y + 9); this.prop('drill', x, y, { solid: 7 }); this.lights.push({ x, y: y - 8, r: 44, col: '#ffd04a', seed: k }); }
    for (let k = 0; k < 2; k++) this.prop('tank', this.tx(p.x + 18 + k * 2), this.tx(p.y + 12), { col: '#ff8a3a', solid: 7 });
  }
  poi_outpost(p) {
    this.clearArea(p, G_ASH);
    this.building(p.x + 1, p.y + 1, 7, 6, { doors: 2, poi: p });
    this.building(p.x + 8, p.y + 3, 6, 6, { doors: 2, poi: p, divide: false });
    this.prop('pylon', this.tx(p.x + 4), this.tx(p.y + 8), { solid: 4, seed: 3 });
  }
  poi_port(p) {
    this.clearArea(p, G_PLAZA);
    for (let k = 0; k < 3; k++) { const px = p.x + 3 + k * 7, py = p.y + p.h - 5; for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) this.gt[this.idx(x, y)] = G_PAD; this.prop('shuttle', this.tx(px), this.tx(py) + 6, { col: pick(['#e83a3a', '#3a8aff', '#ffb347']), solid: 15 }); this.lights.push({ x: this.tx(px), y: this.tx(py), r: 60, col: '#ffe0b0', seed: k }); }
    this.building(p.x + 1, p.y + 1, 12, 8, { doors: 2, poi: p, wide: true, doorSides: ['s', 'e'], rich: 1.2 });
    this.building(p.x + 14, p.y + 1, 11, 8, { doors: 2, poi: p, wide: true, doorSides: ['s', 'w'] });
    this.prop('pylon', this.tx(p.x + p.w - 2), this.tx(p.y + 10), { solid: 4, seed: 7 });
  }
  poi_array(p) {
    this.clearArea(p, G_PLAZA);
    for (let k = 0; k < 3; k++) { const x = this.tx(p.x + 3 + k * 5), y = this.tx(p.y + 4); this.prop('dish', x, y, { solid: 7 }); this.lights.push({ x, y: y - 22, r: 40, col: '#ff3a3a', seed: k }); }
    this.building(p.x + 3, p.y + 6, 10, 5, { doors: 2, poi: p, rich: 1.2 });
  }

  fixConnectivity() {
    const N = this.N; const start = this.idx(N >> 1, N >> 1);
    const flood = () => { const seen = new Uint8Array(N * N); const q = [start]; seen[start] = 1; for (let qi = 0; qi < q.length; qi++) { const i = q[qi], x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!this.in(nx, ny)) continue; const j = this.idx(nx, ny); if (!seen[j] && this.walkT(nx, ny)) { seen[j] = 1; q.push(j); } } } return seen; };
    if (!this.walkT(N >> 1, N >> 1)) this.t[start] = T_FLOOR;
    for (let pass = 0; pass < 30; pass++) {
      const seen = flood(); let fixed = false;
      for (let i = 0; i < N * N && !fixed; i++) {
        if (seen[i] || !this.walkT(i % N, (i / N) | 0)) continue;
        // carve a path from this pocket toward the map centre
        let x = i % N, y = (i / N) | 0; let guard = 0;
        while (!seen[this.idx(x, y)] && guard++ < 200) {
          if (Math.abs(x - (N >> 1)) > Math.abs(y - (N >> 1))) x += Math.sign((N >> 1) - x); else y += Math.sign((N >> 1) - y);
          const j = this.idx(x, y); const v = this.t[j];
          if (v === T_WALL) { if (this.mat[j] === M_ROCK || this.res[j] !== 2) this.t[j] = T_FLOOR; else { this.t[j] = T_FLOOR; } }
          else if (v === T_PIT || v === T_DEEP) { this.t[j] = T_FLOOR; this.gt[j] = G_BRIDGE; }
        }
        fixed = true;
      }
      if (!fixed) break;
    }
    this.reach = flood();
  }
  decorate() {
    const N = this.N;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = this.idx(x, y); if (this.t[i] !== T_FLOOR || this.res[i] || !this.reach[i]) continue;
      const g = this.gt[i]; if (g === G_ROAD || g === G_BRIDGE || g === G_PLAZA || g === G_METAL) continue;
      const r = this.r(), px = this.tx(x) + this.ri(-4, 4), py = this.tx(y) + this.ri(-3, 5); const reg = this.reg[i];
      const near = (dx, dy) => this.walkT(x + dx, y + dy);
      const open = near(1, 0) && near(-1, 0) && near(0, 1) && near(0, -1);
      if (reg === R_JUNGLE) {
        if (r < 0.05 && open) this.prop('tree', px, py, { kind: 'canopy', col: pick(['#1f5a3a', '#2a6a3a', '#1a4a40']), solid: 5, fruit: this.r() < 0.3 ? '#ff7ad9' : null });
        else if (r < 0.1) this.prop('fern', px, py); else if (r < 0.13) { const col = pick(['#6dff8a', '#ff7ad9', '#ffd04a']); this.prop('plant', px, py, { h: this.ri(6, 12), col }); this.lights.push({ x: px, y: py - 8, r: 34, col, seed: r * 99 }); }
      } else if (reg === R_PLAINS) {
        if (r < 0.018 && open) this.prop('tree', px, py, { kind: 'palm', solid: 4 });
        else if (r < 0.032 && open) this.prop('rock', px, py, { r: this.ri(5, 9), col: '#5a4a7a', solid: 7, glow: this.r() < 0.4 ? '#4af0ff' : null });
        else if (r < 0.06) this.prop('fern', px, py); else if (r < 0.07) { this.prop('crystal', px, py); this.lights.push({ x: px, y: py - 6, r: 36, col: '#4af0ff', seed: r * 50 }); }
      } else if (reg === R_FROST) {
        if (r < 0.025 && open) this.prop('tree', px, py, { kind: 'crystaltree', solid: 5 });
        else if (r < 0.045 && open) this.prop('rock', px, py, { r: this.ri(5, 9), col: '#3a4a8a', solid: 7, snow: true });
        else if (r < 0.07) { this.prop('crystal', px, py); this.lights.push({ x: px, y: py - 6, r: 40, col: '#7af4ff', seed: r * 50 }); }
      } else if (reg === R_EMBER) {
        if (r < 0.03 && open) this.prop('rock', px, py, { r: this.ri(5, 9), col: '#3a2620', solid: 7, glow: '#ff7a2a' });
        else if (r < 0.05) this.prop('vent', px, py); else if (r < 0.06) this.prop('bones', px, py);
      } else if (r < 0.02 && open) this.prop('crate', px, py, { col: pick(['#4a5064', '#a05a2a', '#3a5a6a']), solid: 6 });
    }
    // pits glow
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = this.idx(x, y); if (this.t[i] === T_PIT && (x + y) % 2 === 0) { const k = REGION[this.reg[i]].pit; if (k !== 'chasm') this.lights.push({ x: this.tx(x), y: this.tx(y), r: k === 'lava' ? 44 : 32, col: k === 'lava' ? '#ff7a2a' : '#6dff8a', seed: x * y, pit: 1 }); } }
    // building interiors: furniture, loot, pods, ammo
    for (const b of this.buildings) {
      const tiles = []; for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) if (this.walkT(x, y) && this.reach[this.idx(x, y)]) tiles.push([x, y]);
      if (!tiles.length) continue;
      const nLoot = clamp(Math.round(tiles.length / 9 * b.rich), 1, 7);
      for (let k = 0; k < nLoot; k++) { const [x, y] = pick(tiles); this.lootSpots.push({ x: this.tx(x) + this.ri(-3, 3), y: this.tx(y) + this.ri(-3, 3), rich: b.rich * (b.poi ? b.poi.loot : 0.9) }); }
      if (this.r() < 0.75 * b.rich) { const [x, y] = pick(tiles); this.podSpots.push({ x: this.tx(x), y: this.tx(y) + 4, rich: b.rich }); }
      if (this.r() < 0.5) { const [x, y] = pick(tiles); this.ammoSpots.push({ x: this.tx(x), y: this.tx(y) + 4 }); }
      for (const [x, y] of tiles) if (this.get(x, y - 1) === T_WALL && this.r() < 0.12) this.prop(this.r() < 0.5 ? 'console' : 'crate', this.tx(x), this.tx(y) + 2, { col: pick(['#4a5064', '#a05a2a', '#3a5a6a']), solid: 5 });
    }
    // outdoor POI loot + random field loot
    for (const p of this.pois) for (let k = 0; k < 5; k++) { const x = p.x + this.ri(0, p.w - 1), y = p.y + this.ri(0, p.h - 1); if (this.walkT(x, y) && this.reach[this.idx(x, y)]) this.lootSpots.push({ x: this.tx(x), y: this.tx(y), rich: p.loot }); }
    for (let k = 0; k < 70; k++) { const x = this.ri(4, N - 5), y = this.ri(4, N - 5); const i = this.idx(x, y); if (this.t[i] === T_FLOOR && this.reach[i]) (k % 4 === 0 ? this.podSpots : this.lootSpots).push({ x: this.tx(x), y: this.tx(y) + 2, rich: 0.8 }); }
    // keep the solid props off important stuff
    this.props = this.props.filter(p => { const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS); return this.walkT(tx, ty) || !p.solid; });
  }
  placeStations() {
    const spots = [[0.38, 0.4], [0.62, 0.4], [0.38, 0.62], [0.62, 0.62], [0.2, 0.4], [0.8, 0.6], [0.5, 0.2], [0.5, 0.84]];
    for (const [fx, fy] of spots) {
      let best = null; for (let k = 0; k < 60; k++) { const x = Math.round(fx * this.N + (this.r() - 0.5) * 14), y = Math.round(fy * this.N + (this.r() - 0.5) * 14); const i = this.idx(x, y); if (this.t[i] === T_FLOOR && this.reach[i] && !this.res[i] && this.walkT(x + 1, y) && this.walkT(x - 1, y) && this.walkT(x, y + 1)) { best = [x, y]; break; } }
      if (best) { this.stations.push({ x: this.tx(best[0]), y: this.tx(best[1]), active: true }); this.lights.push({ x: this.tx(best[0]), y: this.tx(best[1]) - 14, r: 50, col: '#4af0ff', seed: 9, station: 1 }); }
    }
  }

  /* ---------- spatial grids ---------- */
  buildPropGrid() {
    // tiles mostly covered by a solid prop are avoided by the route planner
    this.pblock = new Uint8Array(this.N * this.N);
    for (const p of this.props) { if (!p.solid) continue; const r = p.solid + 3; for (let y = Math.floor((p.y - r) / TS); y <= Math.floor((p.y + r) / TS); y++) for (let x = Math.floor((p.x - r) / TS); x <= Math.floor((p.x + r) / TS); x++) { if (!this.in(x, y)) continue; if (d2(x * TS + 8, y * TS + 8, p.x, p.y - 2) <= r * r) this.pblock[this.idx(x, y)] = 1; } }

    const C = 32, n = Math.ceil(this.N * TS / C); this.pg = { C, n, cells: Array.from({ length: n * n }, () => []) };
    for (const p of this.props) { if (!p.solid) continue; const r = p.solid + 18; for (let y = Math.floor((p.y - r) / C); y <= Math.floor((p.y + r) / C); y++) for (let x = Math.floor((p.x - r) / C); x <= Math.floor((p.x + r) / C); x++) if (x >= 0 && y >= 0 && x < n && y < n) this.pg.cells[y * n + x].push(p); }
  }
  propHit(x, y, r) {
    const G = this.pg; const cx = Math.floor(x / G.C), cy = Math.floor(y / G.C); if (!(cx >= 0 && cy >= 0 && cx < G.n && cy < G.n)) return null;
    for (const p of G.cells[cy * G.n + cx]) { const rr = p.solid + r; if (d2(x, y, p.x, p.y - 2) < rr * rr) return p; }
    return null;
  }
  buildLightGrid() {
    const C = 256, n = Math.ceil(this.N * TS / C); this.lg = { C, n, cells: Array.from({ length: n * n }, () => []) };
    for (const l of this.lights) { const x = clamp(Math.floor(l.x / C), 0, n - 1), y = clamp(Math.floor(l.y / C), 0, n - 1); this.lg.cells[y * n + x].push(l); }
  }
  lightsIn(x0, y0, x1, y1) {
    const G = this.lg, out = []; for (let y = clamp(Math.floor((y0 - 100) / G.C), 0, G.n - 1); y <= clamp(Math.floor((y1 + 100) / G.C), 0, G.n - 1); y++) for (let x = clamp(Math.floor((x0 - 100) / G.C), 0, G.n - 1); x <= clamp(Math.floor((x1 + 100) / G.C), 0, G.n - 1); x++) for (const l of G.cells[y * G.n + x]) out.push(l);
    return out;
  }

  /* ---------- A* pathfinding for bots ---------- */
  path(sx, sy, gx, gy, maxNodes) {
    const N = this.N, A = this.astar; maxNodes = maxNodes || 5000;
    sx = clamp(sx, 0, N - 1); sy = clamp(sy, 0, N - 1); gx = clamp(gx, 0, N - 1); gy = clamp(gy, 0, N - 1);
    if (!this.walkT(gx, gy)) return null;
    const stamp = ++A.stamp; const start = this.idx(sx, sy), goal = this.idx(gx, gy);
    const H = (i) => { const x = i % N, y = (i / N) | 0; const dx = Math.abs(x - gx), dy = Math.abs(y - gy); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
    const heap = A.heap; let hn = 0;
    const push = i => { let k = hn++; heap[k] = i; while (k > 0) { const p = (k - 1) >> 1; if (A.f[heap[p]] <= A.f[i]) break; heap[k] = heap[p]; heap[p] = i; k = p; } };
    const pop = () => { const top = heap[0]; const last = heap[--hn]; let k = 0; if (hn > 0) { heap[0] = last; for (; ;) { const l = k * 2 + 1, r = l + 1; let m = k; if (l < hn && A.f[heap[l]] < A.f[heap[m]]) m = l; if (r < hn && A.f[heap[r]] < A.f[heap[m]]) m = r; if (m === k) break; const tmp = heap[k]; heap[k] = heap[m]; heap[m] = tmp; k = m; } } return top; };
    A.st[start] = stamp; A.g[start] = 0; A.f[start] = H(start); A.par[start] = -1; push(start);
    let n = 0, best = start, bestH = H(start);
    while (hn > 0 && n++ < maxNodes) {
      const i = pop(); if (i === goal) { best = i; break; }
      const x = i % N, y = (i / N) | 0; const hi = H(i); if (hi < bestH) { bestH = hi; best = i; }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (!this.in(nx, ny) || !this.walkT(nx, ny)) continue;
        const j = this.idx(nx, ny); if (this.pblock[j] && j !== goal) continue;
        if (dx && dy && (!this.walkT(x + dx, y) || !this.walkT(x, y + dy) || this.pblock[this.idx(x + dx, y)] || this.pblock[this.idx(x, y + dy)])) continue; const c = (dx && dy ? 1.414 : 1) * (this.t[j] === T_SHALLOW ? 2.2 : 1);
        const ng = A.g[i] + c;
        if (A.st[j] === stamp && ng >= A.g[j]) continue;
        A.st[j] = stamp; A.g[j] = ng; A.f[j] = ng + H(j) * 1.05; A.par[j] = i; push(j);
        if (hn >= heap.length - 8) { hn = 0; break; }
      }
    }
    const out = []; let c = best; let guard = 0; while (c !== -1 && c !== start && guard++ < 4000) { out.push(c); c = A.par[c]; }
    out.reverse(); return out.length ? out : null;
  }
  randomLandPoint(rng, inside) {
    for (let k = 0; k < 200; k++) { const x = Math.floor(rng() * this.N), y = Math.floor(rng() * this.N); const i = this.idx(x, y); if (this.t[i] === T_FLOOR && this.reach[i] && (!inside || inside(this.tx(x), this.tx(y)))) return { x: this.tx(x), y: this.tx(y) }; }
    return { x: this.N * TS / 2, y: this.N * TS / 2 };
  }
  nearestWalk(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = tx + dx, y = ty + dy; if (this.in(x, y) && this.reach[this.idx(x, y)] && this.walkT(x, y)) return { x: this.tx(x), y: this.tx(y) }; }
    return { x: px, y: py };
  }
}
