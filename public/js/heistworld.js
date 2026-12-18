'use strict';
/* ===================== VOIDCREW — DROPSHIP HEIST: the ship =====================
   Four decks of the DSV-9 Cerberus, side by side on one map and joined by lifts:
   0 Hangar Deck (airlocks, cargo) · 1 Crew Deck · 2 Engineering · 3 Vault Deck.
   Lots of narrow halls and little rooms, very few open spaces — until the vault.       */
const HS = { DW: 72, H: 64, COLS: 7, ROWS: 5, CW: 9, CH: 10, Y0: 5 };
const HG = { PLATE: 50, GRATE: 51, CARGO: 52, CARPET: 53, TILE: 54, VAULT: 55, LIFT: 56, AIRLOCK: 57 };
const HM = { HULL: 20, PANEL: 21, ENGINE: 22, VAULT: 23 };
const DECKS = [
  { n: 'HANGAR DECK', sub: 'Cargo · Airlocks', floor: '#3a4050', floor2: '#323846', wall: '#4a5468', trim: '#ffb347', light: '#e8f0ff', amb: '#767c96' },
  { n: 'CREW DECK', sub: 'Quarters · Mess · Med bay', floor: '#3c3a46', floor2: '#34323e', wall: '#54506a', trim: '#4af0ff', light: '#ffe8c8', amb: '#76728e' },
  { n: 'ENGINEERING', sub: 'Reactor · Coolant · Servers', floor: '#32363c', floor2: '#2a2e34', wall: '#4a4e58', trim: '#ff6a3a', light: '#ffc89a', amb: '#6c687a' },
  { n: 'VAULT DECK', sub: 'Security · The Vault', floor: '#2a2834', floor2: '#24222e', wall: '#3e3a50', trim: '#ffd04a', light: '#c8d8ff', amb: '#6e6c8c' }
];
const ROOMS = [
  ['cargo', 'storage', 'maint', 'locker', 'suitroom', 'cargo', 'maint'],
  ['cabin', 'cabin', 'med', 'lounge', 'hydro', 'office', 'shower', 'cabin'],
  ['server', 'coolant', 'power', 'workshop', 'pipes', 'server', 'power'],
  []
];

class HeistShip extends RoadWorld {
  constructor(seed) { super(seed, { W: HS.DW * 4 + 2, H: HS.H }); }
  gen() {
    const W = this.W, H = this.H; this.spec = { decks: [], ports: [], lifts: [], vents: [], pillars: [], consoles: [], groups: [], ammo: [] }; this.doors = [];
    for (let i = 0; i < W * H; i++) { this.t[i] = T_WALL; this.mat[i] = HM.HULL; this.gt[i] = HG.PLATE; this.res[i] = 2; }
    for (let d = 0; d < 4; d++) { const x0 = 2 + d * HS.DW; for (let y = 0; y < H; y++) for (let x = x0 - 2; x < x0 + HS.DW - 2 && x < W; x++) this.reg[this.idx(x, y)] = d; }
    for (let d = 0; d < 3; d++) this.genMaze(d);
    this.genVault();
    for (const l of this.lights) l.seed = l.seed || this.r() * 10;
  }
  carve(x, y, gtp, d) { if (!this.in(x, y)) return; const i = this.idx(x, y); this.t[i] = T_FLOOR; this.gt[i] = gtp || this.gt[i]; if (d !== undefined) this.reg[i] = d; }
  rect(x0, y0, w, h, gtp, d) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.carve(x, y, gtp, d); }
  wallT(x, y, m) { if (!this.in(x, y)) return; const i = this.idx(x, y); this.t[i] = T_WALL; this.mat[i] = m || HM.PANEL; }
  /* ---------- the maze decks ---------- */
  genMaze(d) {
    const x0 = 2 + d * HS.DW, gx = x0 + 2, gy = HS.Y0 + 2, C = HS.COLS, R = HS.ROWS, CW = HS.CW, CH = HS.CH, D = { deck: d, cells: [], rooms: [] }; this.spec.decks[d] = D;
    const cell = (i, j) => i < 0 || j < 0 || i >= C || j >= R ? null : D.cells[j * C + i];
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) D.cells.push({ i, j, x: gx + i * CW, y: gy + j * CH, kind: 'room', links: [], cx: gx + i * CW + 4, cy: gy + j * CH + 5 });
    // big rooms: 2x2 (cargo bay / reactor) or 2x1 (mess hall)
    const big = d === 0 ? { i: 3, j: 1, w: 2, h: 2, type: 'cargobay' } : d === 1 ? { i: 2, j: 2, w: 2, h: 1, type: 'mess' } : { i: 3, j: 1, w: 2, h: 2, type: 'reactor' };
    for (let j = big.j; j < big.j + big.h; j++) for (let i = big.i; i < big.i + big.w; i++) { const c = cell(i, j); c.kind = 'big'; c.big = big; }
    // spanning tree (DFS) + some loops
    const seen = new Set(), stack = [cell(0, 2)]; seen.add(stack[0]); const edges = [];
    while (stack.length) { const c = stack[stack.length - 1]; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => cell(c.i + a, c.j + b)).filter(n => n && !seen.has(n)); const opts = nb; if (!opts.length) { stack.pop(); continue; } const n = opts[this.ri(0, opts.length - 1)]; seen.add(n); edges.push([c, n]); stack.push(n); }
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const c = cell(i, j); for (const n of [cell(i + 1, j), cell(i, j + 1)]) if (n && !edges.some(([a, b]) => (a === c && b === n) || (a === n && b === c)) && this.r() < 0.22) edges.push([c, n]); }
    // halls vs rooms
    for (const c of D.cells) if (c.kind === 'room' && this.r() < 0.36) c.kind = 'hall';
    cell(0, 2).kind = 'room'; cell(C - 1, 2).kind = 'room';
    const floorFor = c => d === 2 ? (c.kind === 'hall' ? HG.GRATE : HG.PLATE) : d === 0 && c.kind !== 'hall' ? HG.CARGO : HG.PLATE;
    // carve
    for (const c of D.cells) {
      if (c.kind === 'room') { const w = this.ri(5, 7), h = this.ri(5, 6); c.rx = c.x + 1 + Math.floor((7 - w) / 2); c.ry = c.y + 2 + Math.floor((6 - h) / 2); c.rw = w; c.rh = h; this.rect(c.rx, c.ry, w, h, floorFor(c), d); }
      else if (c.kind === 'hall') { this.rect(c.cx - 1, c.cy - 1, 3, 3, floorFor(c), d); }
    }
    const B = big; for (const c of D.cells) if (c.kind === 'big') { c.cy = c.cy; } const bx = gx + B.i * CW + 1, by = gy + B.j * CH + 2, bw = B.w * CW - 2, bh = B.h * CH - 3; this.rect(bx, by, bw, bh, d === 2 ? HG.GRATE : d === 1 ? HG.TILE : HG.CARGO, d); B.rx = bx; B.ry = by; B.rw = bw; B.rh = bh;
    for (const [a, b] of edges) {
      if (a.kind === 'big' && b.kind === 'big') continue;
      const gt = d === 2 ? HG.GRATE : HG.PLATE;
      const doorAt = (c, dx, dy) => { const r = c.kind === 'big' ? c.big : c.kind === 'room' ? c : null; if (!r) return; if (dx) this.door(dx > 0 ? r.rx + r.rw : r.rx - 1, c.cy, 0, d); else this.door(c.cx, dy > 0 ? r.ry + r.rh : r.ry - 1, 1, d); };
      if (a.j === b.j) { const [l, r] = a.i < b.i ? [a, b] : [b, a]; for (let x = l.cx; x <= r.cx; x++) for (let k = -1; k <= 1; k++) if (this.t[this.idx(x, l.cy + k)] === T_WALL) this.carve(x, l.cy + k, gt, d); doorAt(l, 1, 0); doorAt(r, -1, 0); }
      else { const [u, v] = a.j < b.j ? [a, b] : [b, a]; for (let y = u.cy; y <= v.cy; y++) for (let k = -1; k <= 1; k++) if (this.t[this.idx(u.cx + k, y)] === T_WALL) this.carve(u.cx + k, y, gt, d); doorAt(u, 0, 1); doorAt(v, 0, -1); }
      a.links.push(b); b.links.push(a);
    }
    // fill the rooms
    const types = ROOMS[d].slice(); let ti = 0;
    for (const c of D.cells) {
      if (c.kind !== 'room') { if (c.kind === 'hall') { if (this.r() < 0.45) this.light(this.tx(c.cx), this.tx(c.cy) - 6, 44, DECKS[d].light, { dim: 1, flick: this.r() < 0.3 ? 1 : 0 }); if (this.r() < 0.3) this.prop('wallvent', this.tx(c.cx), this.tx(c.cy - 1) - 4, {}); } continue; }
      let type = types[ti++ % types.length]; if (c.i === 0 && c.j === 2 && d > 0) type = 'liftin'; if (c.i === C - 1 && c.j === 2) type = 'liftout';
      c.type = type; D.rooms.push(c); this.furnish(c, type, d);
    }
    this.furnishBig(B, d);
    // deck 0: six airlocks on the hull, three up top, three underneath
    if (d === 0) {
      const ports = [[1, -1], [3, -1], [5, -1], [2, 1], [4, 1], [6, 1]];
      ports.forEach(([i, side], k) => {
        const c = cell(i, side < 0 ? 0 : R - 1); const ax = c.cx - 2, ay = side < 0 ? gy - 5 : gy + R * CH; this.rect(ax, ay + (side < 0 ? 0 : 1), 5, 4, HG.AIRLOCK, 0);
        for (let y = side < 0 ? ay + 4 : c.cy; side < 0 ? y <= c.cy : y <= ay + 1; y++) for (let q = -1; q <= 1; q++) if (this.t[this.idx(c.cx + q, y)] === T_WALL) this.carve(c.cx + q, y, HG.PLATE, 0);
        const hy = side < 0 ? ay - 1 : ay + 5; for (let q = -1; q <= 1; q++) this.prop('hatch', this.tx(c.cx + q), this.tx(hy) + (side < 0 ? 6 : -2), { side, k: 0, q });
        const port = { k, side, fx: (c.cx - x0) / (HS.DW - 4), x: this.tx(c.cx), y: this.tx(side < 0 ? ay + 2 : ay + 3), occupied: false }; this.spec.ports.push(port);
        this.light(port.x, port.y - 8, 40, '#ff8a3a', { flick: 0 }); this.prop('suitrack', this.tx(ax), this.tx(side < 0 ? ay + 1 : ay + 2), { solid: 4 });
      });
      const occ = [0, 1, 2, 3, 4, 5].sort(() => this.r() - 0.5).slice(0, 4); for (const k of occ) this.spec.ports[k].occupied = true;
    }
    // guards
    for (const c of D.rooms.concat(D.cells.filter(c => c.kind === 'hall'))) {
      if (c.type === 'liftin' || (d === 0 && c.j !== 2 && c.i <= 1 && this.r() < 0.5)) continue; if (this.r() > [0.42, 0.55, 0.6][d]) continue;
      const pool = [['sentry', 'sentry', 'drone'], ['sentry', 'sentry', 'drone', 'turret'], ['sentry', 'enforcer', 'drone', 'turret', 'sentry']][d]; const type = pick(pool);
      this.spec.groups.push({ deck: d, x: this.tx(c.cx), y: this.tx(c.cy), type, n: type === 'drone' ? this.ri(1, 2) : type === 'sentry' ? this.ri(1, 2) : 1 });
    }
    if (d >= 1) this.spec.groups.push({ deck: d, x: this.tx(bx + bw / 2), y: this.tx(by + bh / 2), type: d === 2 ? 'enforcer' : 'sentry', n: d === 2 ? 1 : 3 });
    this.spec.groups.push({ deck: d, x: this.tx(bx + 3), y: this.tx(by + 3), type: 'sentry', n: 2 });
  }
  door(x, y, horiz, d) { const p = { x: this.tx(x), y: this.tx(y) + (horiz ? 6 : 0), horiz, k: 0, deck: d, blk: [] }; if (this.doors.some(o => Math.abs(o.x - p.x) < 40 && Math.abs(o.y - p.y) < 40)) return; this.doors.push(p); this.prop('sdoor', p.x, p.y, { horiz, door: p });
    // the door fills the whole 3-wide hall: invisible blockers that go solid while it's shut
    for (let k = -1; k <= 1; k++) p.blk.push(this.prop('doorblk', horiz ? this.tx(x + k) : this.tx(x), horiz ? this.tx(y) + 4 : this.tx(y + k) + 2, { solid: 8, flat: 1, invis: 1 })); }
  furnish(c, type, d) {
    const X = c.rx, Y = c.ry, w = c.rw, h = c.rh, P = (t, x, y, o) => this.prop(t, this.tx(x), this.tx(y), o), L = DECKS[d].light; const cx = X + Math.floor(w / 2), cy = Y + Math.floor(h / 2);
    const lightCol = { med: '#c8fff0', hydro: '#9aff7a', server: '#4af0ff', power: '#ffb347', lounge: '#ff9ad8', shower: '#c8e8ff', coolant: '#7ac8ff', liftin: '#ffd04a', liftout: '#ffd04a' }[type] || L;
    this.light(this.tx(cx), this.tx(Y) - 2, 56, lightCol, { flick: this.r() < 0.18 ? 1 : 0 });
    const wallN = y => y === Y; const crate = (x, y, rich) => this.crates.push(P('hcrate', x, y, { solid: 5, open: false, rich: rich || 1 }));
    switch (type) {
      case 'cargo': for (let k = 0; k < 3; k++) P('container', X + 1 + k * 2, Y + 1 + (k % 2) * (h - 3), { solid: 9, col: pick(['#c86a2a', '#2a6ac8', '#5a8a3a', '#8a8a92']) }); crate(X + w - 2, Y + h - 2); break;
      case 'storage': for (let x = X; x < X + w; x += 2) P('shelf2', x, Y, { solid: 6 }); crate(cx, Y + h - 2); break;
      case 'maint': P('pipes', X, Y, { solid: 0, w }); P('toolbench', cx, Y + 1, { solid: 7 }); P('canister', X + w - 1, Y + h - 1, { solid: 4 }); crate(X, Y + h - 1); break;
      case 'locker': for (let x = X; x < X + w; x++) P('locker', x, Y, { solid: 5, open: this.r() < 0.3 }); P('bench', cx, cy + 1, { solid: 6 }); if (this.r() < 0.6) this.crates.push(P('gunrack', X + w - 1, Y + h - 1, { solid: 5, open: false, rich: 1.4 })); break;
      case 'suitroom': for (let x = X; x < X + w; x += 2) P('suitrack', x, Y, { solid: 4 }); crate(cx, Y + h - 1); break;
      case 'cabin': P('bunk', X, Y + 1, { solid: 8 }); P('bunk', X + w - 1, Y + 1, { solid: 8 }); P('locker', cx, Y, { solid: 5 }); P('holopic', cx, Y + h - 1, {}); if (this.r() < 0.5) crate(cx, cy + 1, 0.8); break;
      case 'med': P('medpod', X + 1, Y + 1, { solid: 8 }); P('medpod', X + w - 2, Y + 1, { solid: 8 }); P('medcab', cx, Y, { solid: 5 }); this.crates.push(P('medcrate', cx, Y + h - 2, { solid: 5, open: false, rich: 1.2, med: 1 })); break;
      case 'lounge': P('sofa', cx, Y + h - 2, { solid: 9 }); P('holotable', cx, cy - 1, { solid: 8 }); P('plant', X, Y, { solid: 4 }); P('plant', X + w - 1, Y, { solid: 4 }); break;
      case 'hydro': for (let x = X; x < X + w; x += 3) for (let y = Y; y < Y + h - 1; y += 3) P('planter', x + 1, y + 1, { solid: 7 }); break;
      case 'office': P('desk', X + 1, Y + 1, { solid: 7 }); P('desk', X + w - 2, Y + 1, { solid: 7 }); P('console', cx, Y, { solid: 5 }); crate(cx, Y + h - 1, 0.8); break;
      case 'shower': for (let x = X; x < X + w; x += 2) P('shower', x, Y, { solid: 0 }); P('bench', cx, Y + h - 2, { solid: 6 }); break;
      case 'server': for (let y = Y; y < Y + h; y += 2) { P('rack', X, y, { solid: 6 }); P('rack', X + w - 1, y, { solid: 6 }); } crate(cx, cy); break;
      case 'coolant': P('tank', X + 1, Y + 1, { solid: 10 }); P('tank', X + w - 2, Y + 1, { solid: 10 }); P('pipes', X, Y + h - 1, { w }); crate(cx, Y + h - 2); break;
      case 'power': P('generator', cx, cy, { solid: 11 }); this.light(this.tx(cx), this.tx(cy) - 10, 50, '#ffb347', { flick: 1 }); crate(X, Y + h - 1); break;
      case 'workshop': P('toolbench', X + 1, Y + 1, { solid: 7 }); P('toolbench', X + w - 2, Y + 1, { solid: 7 }); this.crates.push(P('gunrack', cx, Y + h - 1, { solid: 5, open: false, rich: 1.6 })); break;
      case 'pipes': P('pipes', X, Y, { w }); P('pipes', X, Y + h - 1, { w }); P('valve', cx, cy, { solid: 4 }); break;
      case 'liftin': case 'liftout': { const lift = { deck: d, out: type === 'liftout', x: this.tx(cx), y: this.tx(cy), rx: X, ry: Y, rw: w, rh: h }; this.spec.lifts.push(lift); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) this.gt[this.idx(x, y)] = HG.LIFT; P('liftcon', cx, Y, { solid: 5, lift }); lift.con = { x: this.tx(cx), y: this.tx(Y) + 10 }; this.spec.ammo.push(P('ammobox', X + w - 1, Y + h - 1, { solid: 5, cd: 0 })); break; }
    }
  }
  furnishBig(B, d) {
    const X = B.rx, Y = B.ry, w = B.rw, h = B.rh, P = (t, x, y, o) => this.prop(t, this.tx(x), this.tx(y), o);
    if (B.type === 'cargobay') { for (let k = 0; k < 6; k++) P('container', X + 2 + (k % 3) * 5, Y + 3 + Math.floor(k / 3) * 7, { solid: 12, col: pick(['#c86a2a', '#2a6ac8', '#5a8a3a', '#8a8a92', '#a83a3a']), big: 1 }); P('loader', X + w - 3, Y + h - 3, { solid: 11 }); for (let k = 0; k < 3; k++) this.light(this.tx(X + 3 + k * 5), this.tx(Y), 70, '#e8f0ff', {}); this.crates.push(P('hcrate', X + 1, Y + h - 2, { solid: 5, open: false, rich: 1.4 })); }
    else if (B.type === 'mess') { for (let k = 0; k < 3; k++) P('mtable', X + 3 + k * 5, Y + 3, { solid: 10 }); P('counter2', X + w - 3, Y, { solid: 6 }); P('vending', X, Y, { solid: 6 }); this.light(this.tx(X + w / 2), this.tx(Y), 80, '#ffe8c8', {}); this.crates.push(P('medcrate', X + 1, Y + h - 1, { solid: 5, open: false, rich: 1, med: 1 })); }
    else { P('reactor', X + w / 2 - 0.5, Y + h / 2, { solid: 26, big: 1 }); for (const [a, b] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) P('tank', X + a, Y + b, { solid: 10 }); this.light(this.tx(X + w / 2), this.tx(Y + h / 2) - 20, 150, '#4af0ff', { reactor: 1 }); this.crates.push(P('gunrack', X + 1, Y + h / 2, { solid: 5, open: false, rich: 1.8 })); }
  }
  /* ---------- the vault deck ---------- */
  genVault() {
    const d = 3, x0 = 2 + d * HS.DW, Y = HS.Y0, P = (t, x, y, o) => this.prop(t, this.tx(x0 + x), this.tx(Y + y), o), R = (x, y, w, h, g) => this.rect(x0 + x, Y + y, w, h, g, d), S = this.spec;
    S.decks[3] = { deck: 3, rooms: [], cells: [] };
    R(1, 21, 8, 9, HG.PLATE); // arrival lift
    const lift = { deck: 3, out: false, x: this.tx(x0 + 5), y: this.tx(Y + 25), rx: x0 + 1, ry: Y + 21, rw: 8, rh: 9 }; S.lifts.push(lift); for (let y = 24; y <= 26; y++) for (let x = 4; x <= 6; x++) this.gt[this.idx(x0 + x, Y + y)] = HG.LIFT; P('liftcon', 5, 21, { solid: 5, lift }); lift.con = { x: this.tx(x0 + 5), y: this.tx(Y + 21) + 10 };
    this.light(this.tx(x0 + 5), this.tx(Y + 21), 50, '#ffd04a', {});
    R(9, 24, 22, 3, HG.PLATE); // security corridor
    for (const x of [14, 22]) { P('scanner', x, 24, {}); this.light(this.tx(x0 + x), this.tx(Y + 24) - 4, 40, '#ff3a3a', { flick: 1 }); }
    R(12, 13, 9, 7, HG.PLATE); R(16, 20, 3, 4, HG.PLATE); // guard room
    P('desk', 14, 14, { solid: 7 }); P('console', 18, 13, { solid: 5 }); P('locker', 13, 13, { solid: 5 }); this.light(this.tx(x0 + 16), this.tx(Y + 13), 50, '#c8d8ff', {});
    R(22, 30, 9, 7, HG.PLATE); R(25, 27, 3, 3, HG.PLATE); // armory
    for (let x = 22; x < 31; x += 3) this.crates.push(P('gunrack', x + 1, 30, { solid: 5, open: false, rich: 2 })); this.crates.push(P('medcrate', 30, 36, { solid: 5, open: false, med: 1, rich: 1.4 })); this.light(this.tx(x0 + 26), this.tx(Y + 30), 50, '#ffe8c8', {});
    R(31, 21, 6, 9, HG.VAULT); // antechamber
    P('console', 33, 21, { solid: 5, vaultdoor: 1 }); S.vaultCon = { x: this.tx(x0 + 33), y: this.tx(Y + 21) + 10 };
    // the vault: one big open room with pillars
    const vx = 38, vy = 8, vw = 29, vh = 35; R(vx, vy, vw, vh, HG.VAULT); for (let y = 22; y < 29; y++) this.carve(x0 + 37, Y + y, HG.VAULT, d);
    S.vault = { x0: this.tx(x0 + vx) - 8, y0: this.tx(Y + vy) - 8, x1: this.tx(x0 + vx + vw) - 8, y1: this.tx(Y + vy + vh) - 8, cx: this.tx(x0 + vx + 14), cy: this.tx(Y + vy + 17) };
    S.vdoor = []; for (let y = 22; y < 29; y++) S.vdoor.push(P('vaultdoor', 37, y, { solid: 9, k: 0, top: y === 22, bot: y === 28 }));
    for (const [px, py] of [[44, 15], [52, 13], [60, 15], [44, 35], [52, 37], [60, 35]]) S.pillars.push(P('pillar2', px, py, { solid: 11, hp: 1 }));
    S.pedestal = P('pedestal', 52, 25, { solid: 9 });
    for (const [ax, ay] of [[40, 16], [65, 22], [41, 38], [47, 9]]) S.ammo.push(P('ammobox', ax, ay, { solid: 5, cd: 0 })); S.ammo.push(P('ammobox', 7, 22, { solid: 5, cd: 0 }));
    const vent = (x, y, side, main) => { const v = { x: this.tx(x0 + x), y: this.tx(Y + y), side, main: !!main, sealed: false, k: 0 }; S.vents.push(v); P('bigvent', x, y, { vent: v }); return v; };
    vent(52, vy - 1 + 1, 'n', true); const v1 = vent(41, vy, 'n'), v2 = vent(63, vy, 'n'), v3 = vent(vx + vw - 1, 34, 'e');
    for (const [v, cx, cy] of [[v1, 39, 10], [v2, 65, 10], [v3, 65, 38]]) { const c = P('ventcon', cx, cy, { solid: 4, vent: v }); v.con = c; S.consoles.push(c); }
    for (let k = 0; k < 4; k++) { this.light(this.tx(x0 + vx + 4 + k * 7), this.tx(Y + vy), 110, '#c8d8ff', { vault: 1 }); this.light(this.tx(x0 + vx + 4 + k * 7), this.tx(Y + vy + vh - 2), 100, '#a8b8ff', { vault: 1 }); }
    this.light(S.pedestal.x, S.pedestal.y - 14, 90, '#7af4ff', { core: 1 });
    S.express = { x: this.tx(x0 + 60), y: this.tx(Y + 40), rx: x0 + 57, ry: Y + 38, rw: 7, rh: 4 }; for (let y = 39; y <= 41; y++) for (let x = 58; x <= 62; x++) this.gt[this.idx(x0 + x, Y + y)] = HG.LIFT; P('liftcon', 60, 37, { solid: 0, express: 1 });
    S.groups.push({ deck: 3, x: this.tx(x0 + 16), y: this.tx(Y + 16), type: 'sentry', n: 2 }, { deck: 3, x: this.tx(x0 + 20), y: this.tx(Y + 25), type: 'turret', n: 1 }, { deck: 3, x: this.tx(x0 + 27), y: this.tx(Y + 33), type: 'enforcer', n: 1 }, { deck: 3, x: this.tx(x0 + 29), y: this.tx(Y + 25), type: 'sentry', n: 2 }, { deck: 3, x: this.tx(x0 + 33), y: this.tx(Y + 27), type: 'drone', n: 2 });
    this.door(x0 + 16, Y + 20, 1, 3); this.door(x0 + 26, Y + 27, 1, 3); this.door(x0 + 10, Y + 25, 0, 3);
  }
  // spawn points for the airlock you came in through, a lift, etc.
  liftOf(d, out) { return this.spec.lifts.find(l => l.deck === d && l.out === out); }

  /* ================= painting: plating, grates, hull panels ================= */
  paintGround(g, px, py, x, y, gtp, v) {
    const D = DECKS[this.reg[this.idx(x, y)]] || DECKS[0], H = k => hsh(x, y, k + 77), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    switch (gtp) {
      case HG.GRATE: P('#1a1c22', 0, 0, 16, 16); for (let k = 1; k < 16; k += 3) { P('#3a3e48', 0, k, 16, 1); } for (let k = 2; k < 16; k += 5) P('#2a2e36', k, 0, 1, 16); P('#4a505c', 0, 0, 16, 1); if (H(1) < 0.15) P('rgba(74,240,255,0.25)', 4 + ((H(2) * 8) | 0), 6, 2, 1); break;
      case HG.CARGO: { const s = ((x + y) & 1); P(s ? D.floor : D.floor2, 0, 0, 16, 16); P('#2a2e38', 0, 15, 16, 1); P('#2a2e38', 15, 0, 1, 16); P('#4a5262', 0, 0, 16, 1); if (x % 6 === 0) for (let k = 0; k < 16; k += 4) P('#c8a024', k, 0, 2, 2); if (H(3) < 0.12) P('rgba(10,10,20,0.35)', 3, 5, 8, 5); break; }
      case HG.CARPET: P('#3a2a4a', 0, 0, 16, 16); for (let k = 0; k < 4; k++) P('#4a3a5a', ((H(k) * 14) | 0), ((H(k + 4) * 14) | 0), 2, 1); break;
      case HG.TILE: { const a = (x + y) & 1; P(a ? '#c8d0d8' : '#b0b8c4', 0, 0, 16, 16); P(a ? '#d8e0e8' : '#c0c8d4', 1, 1, 14, 1); P('rgba(0,0,0,0.12)', 0, 15, 16, 1); break; }
      case HG.VAULT: { P('#22202c', 0, 0, 16, 16); P('#2a2834', 1, 1, 14, 14); P('#34303e', 1, 1, 14, 1); if (x % 4 === 0) P('rgba(255,208,74,0.35)', 0, 0, 1, 16); if (y % 4 === 0) P('rgba(255,208,74,0.35)', 0, 0, 16, 1); if (H(5) < 0.06) P('#3a3648', 5, 7, 5, 2); break; }
      case HG.LIFT: { P('#2a2e38', 0, 0, 16, 16); P('#3a404e', 1, 1, 14, 14); for (let k = 0; k < 16; k += 4) P('#ffd04a', k, 0, 2, 1); P('#1a1c24', 0, 15, 16, 1); P('#5a6070', 7, 7, 2, 2); break; }
      case HG.AIRLOCK: { P('#323848', 0, 0, 16, 16); for (let k = 0; k < 16; k += 4) { P(((k + x * 16) / 4 | 0) % 2 ? '#c8a024' : '#1a1c22', k, 0, 4, 2); } P('#4a5262', 0, 2, 16, 1); P('#262a34', 0, 15, 16, 1); break; }
      default: { P(H(1) < 0.5 ? D.floor : D.floor2, 0, 0, 16, 16); P(shade(D.floor, 0.12), 0, 0, 16, 1); P(shade(D.floor, -0.25), 0, 15, 16, 1); P(shade(D.floor, -0.25), 15, 0, 1, 16); P(shade(D.floor, 0.06), 0, 0, 1, 16);
        P(shade(D.floor, -0.15), 2, 2, 1, 1); P(shade(D.floor, -0.15), 13, 2, 1, 1); P(shade(D.floor, -0.15), 2, 13, 1, 1); P(shade(D.floor, -0.15), 13, 13, 1, 1);
        if (H(2) < 0.14) P(shade(D.floor, -0.1), 4, 6, 8, 4); if (H(3) < 0.05) P(D.trim, 6, 7, 4, 1); if (H(4) < 0.06) P('rgba(10,10,20,0.3)', 3 + ((H(5) * 6) | 0), 4 + ((H(6) * 6) | 0), 5, 4); }
    }
  }
  paintWallFace(g, px, py, x, y) {
    const D = DECKS[this.reg[this.idx(x, y)]] || DECKS[0], H = k => hsh(x, y, k + 900), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); }, h = WALLH;
    P(shade(D.wall, -0.12), 0, 0, 16, h); P(shade(D.wall, 0.08), 0, 0, 16, 2); P(shade(D.wall, -0.35), 0, h - 1, 16, 1); P(shade(D.wall, -0.3), x % 2 ? 0 : 15, 0, 1, h);
    P(shade(D.wall, -0.25), 3, 3, 1, 1); P(shade(D.wall, -0.25), 12, 3, 1, 1);
    if (x % 3 === 0) { P('#14161c', 4, 3, 8, 4); P(H(1) < 0.6 ? D.trim : '#2a2e38', 5, 4, H(2) < 0.5 ? 6 : 3, 1); P(H(3) < 0.5 ? '#5aff8a' : '#4af0ff', 5, 6, 1, 1); }
    else if (x % 3 === 1 && H(4) < 0.4) { P('#1a1c24', 2, 2, 12, 5); for (let k = 3; k < 13; k += 2) P('#3a404e', k, 3, 1, 3); }
    P(D.trim, 0, h - 3, 16, 1);
  }
  paintWallCap(g, px, py, x, y) {
    const D = DECKS[this.reg[this.idx(x, y)]] || DECKS[0], H = k => hsh(x, y, k + 1300), P = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(px + a, py + b, w, h); };
    const Wl = (a, b) => this.get(a, b) === T_WALL; const n = Wl(x, y - 1), s = Wl(x, y + 1), e = Wl(x + 1, y), w = Wl(x - 1, y);
    const interior = n && s && e && w && Wl(x - 1, y - 1) && Wl(x + 1, y + 1);
    P(interior ? '#14161c' : shade(D.wall, -0.45), 0, 0, 16, 16);
    if (!interior) { P(shade(D.wall, -0.3), 2, 2, 12, 12); if (H(1) < 0.3) { P('#2a2e38', 3, 6, 10, 2); P('#5a6070', 3, 6, 10, 1); } if (H(2) < 0.15) P(D.trim, 7, 7, 2, 2); }
    else if (H(3) < 0.08) { P('#1e2028', 4, 4, 8, 8); }
    g.fillStyle = OUT; if (!n) g.fillRect(px, py, TS, 1); if (!w) g.fillRect(px, py, 1, TS); if (!e) g.fillRect(px + TS - 1, py, 1, TS);
    if (!s) { P(shade(D.wall, 0.15), w ? 0 : 1, 15, 16 - (w ? 0 : 1) - (e ? 0 : 1), 1); }
    if (!n) { P(shade(D.wall, 0.1), w ? 0 : 1, 1, 16 - (w ? 0 : 1) - (e ? 0 : 1), 1); }
  }
}
