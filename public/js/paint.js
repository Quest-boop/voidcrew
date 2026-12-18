'use strict';
/* ===================== VOIDCREW ROYALE — island painter: tiles, walls, water, minimap ===================== */
Island.prototype.paint = function () {
  const N = this.N; const [base, g] = mkCanvas(N * TS, N * TS + TS); const [top, gt] = mkCanvas(N * TS, N * TS + TS);
  this.base = base; this.baseG = g; this.top = top;
  const R = mkRng(this.seed + 5); const ri = (a, b) => Math.floor(a + R() * (b - a + 1));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = this.idx(x, y), v = this.t[i], px = x * TS, py = y * TS;
    if (v === T_DEEP) continue;
    if (v === T_SHALLOW) { this.paintWater(g, px, py, x, y, R, ri); continue; }
    if (v === T_PIT) { this.paintPit(g, px, py, x, y); continue; }
    this.paintFloor(g, px, py, this.gt[i], x, y, R, ri, v);
  }
  // soften borders between natural ground types
  const nat = gtp => gtp === G_GRASS || gtp === G_JUNGLE || gtp === G_SNOW || gtp === G_ASH || gtp === G_SAND;
  const baseC = { [G_GRASS]: '#3b3466', [G_JUNGLE]: '#3b2350', [G_SNOW]: '#c8d2f0', [G_ASH]: '#4a3a34', [G_SAND]: '#a88ac0' };
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const i = this.idx(x, y); if (this.t[i] !== T_FLOOR || !nat(this.gt[i])) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = this.idx(x + dx, y + dy); if (this.t[j] !== T_FLOOR || !nat(this.gt[j]) || this.gt[j] === this.gt[i]) continue;
      g.fillStyle = baseC[this.gt[j]];
      for (let k = 0; k < 22; k++) { const d = Math.floor(Math.pow(R(), 1.8) * 9); const a = Math.floor(R() * 16); const px = x * TS + (dx ? (dx > 0 ? 15 - d : d) : a), py = y * TS + (dy ? (dy > 0 ? 15 - d : d) : a); g.fillRect(px, py, 1 + (R() < 0.3 ? 1 : 0), 1); }
    }
  }
  // pads markings
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (this.gt[this.idx(x, y)] === G_PAD && this.gt[this.idx(x - 1, y)] !== G_PAD && this.gt[this.idx(x, y - 1)] !== G_PAD) { const cx = x * TS + 40, cy = y * TS + 40; g.strokeStyle = '#ffd04a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 30, 0, TAU); g.stroke(); g.fillStyle = '#ffd04a'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', cx, cy); } }
  // coast foam + wall faces + caps + edge lips
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = this.idx(x, y), v = this.t[i], px = x * TS, py = y * TS, s = this.get(x, y + 1);
    if (v !== T_DEEP && v !== T_SHALLOW && s === T_SHALLOW) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px, py + TS, TS, 3); }
    if (v === T_SHALLOW) { const foam = '#d8f4ff'; g.fillStyle = foam; for (const [dx, dy, w, h] of [[0, -1, TS, 1], [0, 1, TS, 1], [-1, 0, 1, TS], [1, 0, 1, TS]]) { const nv = this.get(x + dx, y + dy); if (nv === T_DEEP) { g.globalAlpha = 0.5; g.fillRect(px + (dx > 0 ? TS - 1 : 0), py + (dy > 0 ? TS - 1 : 0), w, h); g.globalAlpha = 1; } } }
    if (v === T_WALL && s !== T_WALL) this.paintFace(g, px, py + TS - WALLH, i, x, y, R, ri);
    if (v === T_WALL) this.paintCap(gt, px, py - WALLH, i, x, y, R, ri);
  }
  g.fillStyle = 'rgba(0,0,0,0.3)';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (this.get(x, y) === T_WALL && this.walkT(x, y + 1)) g.fillRect(x * TS, y * TS + TS, TS, 3); if (this.get(x, y) === T_WALL && this.walkT(x + 1, y)) g.fillRect(x * TS + TS, y * TS, 2, TS); }
};
Island.prototype.paintFloor = function (g, px, py, gtp, x, y, R, ri, v) {
  const P = (c) => { g.fillStyle = c; };
  switch (gtp) {
    case G_GRASS: {
      P(pick(['#3b3466', '#3f386e', '#372f60'])); g.fillRect(px, py, TS, TS);
      for (let k = 0; k < 7; k++) { P(pick(['#4e4588', '#2e2850', '#5a52a0'])); g.fillRect(px + ri(0, 15), py + ri(0, 15), 1, ri(1, 2)); }
      if (R() < 0.18) { P('#3ac8b0'); const sx = px + ri(2, 13), sy = py + ri(3, 13); g.fillRect(sx, sy, 1, 2); g.fillRect(sx + 1, sy - 1, 1, 2); g.fillRect(sx + 2, sy, 1, 2); }
      if (R() < 0.05) { P('#ff7ad9'); g.fillRect(px + ri(2, 13), py + ri(2, 13), 1, 1); }
      break;
    }
    case G_JUNGLE: {
      P(pick(['#3b2350', '#40265a', '#36204a'])); g.fillRect(px, py, TS, TS);
      for (let k = 0; k < 9; k++) { P(pick(['#4e2f6a', '#2c1a3c', '#5a3a7a'])); g.fillRect(px + ri(0, 15), py + ri(0, 15), ri(1, 2), 1); }
      if (R() < 0.15) { P('#5aff6a'); const mx = px + ri(2, 12), my = py + ri(2, 12); g.fillRect(mx, my, 1, 1); g.fillRect(mx + 2, my + 1, 1, 1); P('#2e6a3a'); g.fillRect(mx + 1, my + 1, 1, 1); }
      if (R() < 0.1) { P('#2a4a2a'); g.fillRect(px + ri(0, 10), py + ri(0, 12), ri(3, 6), 2); }
      break;
    }
    case G_SNOW: {
      P(pick(['#c8d2f0', '#bec8ea', '#d0daf4'])); g.fillRect(px, py, TS, TS);
      for (let k = 0; k < 5; k++) { P('#a8b4e0'); g.fillRect(px + ri(0, 14), py + ri(0, 15), ri(2, 3), 1); }
      if (R() < 0.3) { P('#ffffff'); g.fillRect(px + ri(0, 15), py + ri(0, 15), 1, 1); }
      if (R() < 0.06) { P('#7a8ac8'); g.fillRect(px + ri(2, 12), py + ri(2, 12), 2, 1); }
      break;
    }
    case G_ICE: {
      P(pick(['#6fb8e6', '#79c2ee', '#68b0e0'])); g.fillRect(px, py, TS, TS);
      P('#bfe8ff'); for (let k = 0; k < 3; k++) { const sx = ri(0, 12), sy = ri(0, 14); g.fillRect(px + sx, py + sy, 3, 1); g.fillRect(px + sx + 1, py + sy - 1, 1, 1); }
      P('#4a8ac0'); let cx = px + ri(2, 13), cy = py + ri(2, 13); for (let k = 0; k < 5; k++) { g.fillRect(cx, cy, 1, 1); cx += ri(-1, 1); cy += ri(0, 1); }
      break;
    }
    case G_ASH: {
      P(pick(['#4a3a34', '#52403a', '#44342e'])); g.fillRect(px, py, TS, TS);
      for (let k = 0; k < 6; k++) { P('#5c4a42'); g.fillRect(px + ri(0, 14), py + ri(0, 14), 2, 1); }
      if (R() < 0.35) { let cx = px + ri(1, 14), cy = py + ri(1, 14); for (let k = 0; k < ri(3, 8); k++) { P(k % 3 === 0 ? '#ff7a2a' : '#8a2e10'); g.fillRect(cx, cy, 1, 1); cx = clamp(cx + ri(-1, 1), px, px + 15); cy = clamp(cy + ri(-1, 1), py, py + 15); } }
      break;
    }
    case G_METAL: case G_PAD: {
      P(gtp === G_PAD ? '#3a3a4a' : pick(['#2b2e38', '#30333f', '#282b34'])); g.fillRect(px, py, TS, TS);
      P('#1d1f27'); g.fillRect(px, py, TS, 1); g.fillRect(px, py, 1, TS); P('#383c48'); g.fillRect(px + 1, py + 1, TS - 1, 1);
      if ((x + y * 3) % 4 === 0) { P('#20232b'); for (let k = 3; k < 14; k += 3) g.fillRect(px + 3, py + k, 10, 1); }
      else { P('#3c404e'); g.fillRect(px + 2, py + 2, 1, 1); g.fillRect(px + 13, py + 2, 1, 1); g.fillRect(px + 2, py + 13, 1, 1); g.fillRect(px + 13, py + 13, 1, 1); }
      if (R() < 0.04) { P('#ff8a3a'); g.fillRect(px + 3, py + 7, 10, 1); }
      break;
    }
    case G_ROAD: {
      P(pick(['#2a2a38', '#2c2c3a'])); g.fillRect(px, py, TS, TS);
      for (let k = 0; k < 4; k++) { P('#34344a'); g.fillRect(px + ri(0, 14), py + ri(0, 15), 2, 1); }
      const rd = (dx, dy) => this.gt[this.idx(clamp(x + dx, 0, this.N - 1), clamp(y + dy, 0, this.N - 1))] === G_ROAD;
      P('#5a5a70'); if (!rd(0, -1)) g.fillRect(px, py, TS, 1); if (!rd(0, 1)) g.fillRect(px, py + TS - 1, TS, 1); if (!rd(-1, 0)) g.fillRect(px, py, 1, TS); if (!rd(1, 0)) g.fillRect(px + TS - 1, py, 1, TS);
      if (rd(0, -1) && rd(0, 1) && rd(-1, 0) && rd(1, 0) && (x + y) % 2 === 0) { P('#c8a24a'); g.fillRect(px + 7, py + 6, 2, 4); }
      break;
    }
    case G_SAND: {
      P(pick(['#a88ac0', '#b094c8', '#a084b8'])); g.fillRect(px, py, TS, TS);
      for (let k = 0; k < 6; k++) { P(pick(['#c0a8d8', '#8a6ea0'])); g.fillRect(px + ri(0, 15), py + ri(0, 15), 1, 1); }
      if (R() < 0.05) { P('#ff7ad9'); g.fillRect(px + ri(2, 12), py + ri(2, 12), 2, 1); }
      break;
    }
    case G_PLAZA: {
      P('#3e3e56'); g.fillRect(px, py, TS, TS); P('#4a4a66'); g.fillRect(px + 1, py + 1, 7, 7); g.fillRect(px + 9, py + 9, 6, 6); P('#36364c'); g.fillRect(px + 9, py + 1, 6, 7); g.fillRect(px + 1, py + 9, 7, 6);
      if (R() < 0.05) { P('#4af0ff'); g.fillRect(px + 7, py + 7, 2, 2); }
      break;
    }
    case G_BRIDGE: {
      P('#4a3a30'); g.fillRect(px, py, TS, TS); P('#5e4a3c'); for (let k = 0; k < TS; k += 4) g.fillRect(px, py + k, TS, 3); P('#2a1e18'); for (let k = 3; k < TS; k += 4) g.fillRect(px, py + k, TS, 1);
      P('#8a92a8'); if (!this.walkT(x - 1, y) || this.get(x - 1, y) === T_SHALLOW) g.fillRect(px, py, 2, TS); if (!this.walkT(x + 1, y) || this.get(x + 1, y) === T_SHALLOW) g.fillRect(px + TS - 2, py, 2, TS);
      break;
    }
    case G_HIVE: {
      P(pick(['#4a1e3a', '#521f40', '#441a34'])); g.fillRect(px, py, TS, TS);
      P('#7a2a5a'); let cx = px + ri(0, 15), cy = py + ri(0, 15); for (let k = 0; k < 8; k++) { g.fillRect(cx, cy, 1, 1); cx = clamp(cx + ri(-1, 1), px, px + 15); cy = clamp(cy + ri(-1, 1), py, py + 15); }
      if (R() < 0.2) { P('#9dff3a'); g.fillRect(px + ri(2, 13), py + ri(2, 13), 1, 1); }
      break;
    }
    case G_RUIN: {
      P('#2a3866'); g.fillRect(px, py, TS, TS); P(pick(['#3a4a7a', '#3e4e82'])); g.fillRect(px + 1, py + 1, 14, 6); g.fillRect(px + 1, py + 8, 6, 7); g.fillRect(px + 8, py + 8, 7, 7);
      P('#5a6aa0'); g.fillRect(px + 1, py + 1, 14, 1); if (R() < 0.1) { P('#a08aff'); g.fillRect(px + 5, py + 4, 2, 1); }
      break;
    }
  }
  if (v === T_ICE && gtp !== G_ICE) { g.fillStyle = 'rgba(160,220,255,0.6)'; g.fillRect(px, py, TS, TS); }
};
Island.prototype.paintWater = function (g, px, py, x, y, R, ri) {
  const jung = this.reg[this.idx(x, y)] === R_JUNGLE && this.gt[this.idx(x, y)] === G_JUNGLE;
  g.fillStyle = jung ? '#1a4a44' : '#2a5a9a'; g.fillRect(px, py, TS, TS);
  g.fillStyle = jung ? '#245a50' : '#3468aa'; for (let k = 0; k < 3; k++) g.fillRect(px + ri(0, 12), py + ri(0, 15), ri(2, 4), 1);
};
Island.prototype.paintPit = function (g, px, py, x, y) {
  const k = REGION[this.reg[this.idx(x, y)]].pit; g.fillStyle = k === 'lava' ? '#c8340a' : k === 'chasm' ? '#04050f' : '#163a24'; g.fillRect(px, py, TS, TS);
};
Island.prototype.paintFace = function (g, px, py, i, x, y, R, ri) {
  const m = this.mat[i], reg = this.reg[i], h = WALLH;
  let face = '#23262f', hi = '#323642', lo = '#15171d';
  if (m === M_ROCK) { const rc = REGION[reg].rock; face = shade(rc[0], -0.2); hi = rc[0]; lo = shade(rc[0], -0.5); }
  if (m === M_HIVE) { face = '#3a1030'; hi = '#5a1a4a'; lo = '#200818'; } if (m === M_RUIN) { face = '#1c2058'; hi = '#2a3076'; lo = '#0f1238'; }
  g.fillStyle = face; g.fillRect(px, py, TS, h); g.fillStyle = lo; g.fillRect(px, py, TS, 1); g.fillRect(px, py + h - 1, TS, 1);
  if (m === M_METAL || m === M_HULL) {
    g.fillStyle = '#1a1c23'; g.fillRect(px + 7, py + 1, 1, h - 2); g.fillRect(px + 15, py + 1, 1, h - 2); g.fillStyle = hi; g.fillRect(px, py + 1, TS, 1);
    g.fillStyle = m === M_HULL ? '#ff8a3a' : ((x + y) % 3 === 0 ? '#ff8a3a' : '#2a7a8a'); g.fillRect(px + 1, py + 3, 5, 1); g.fillRect(px + 9, py + 3, 5, 1);
    if (R() < 0.15) { g.fillStyle = '#5aff8a'; g.fillRect(px + ri(2, 12), py + 6, 2, 1); }
    if (m === M_METAL && R() < 0.12) { g.fillStyle = '#0a2a30'; g.fillRect(px + 3, py + 4, 9, 4); g.fillStyle = '#4af0ff'; g.fillRect(px + 4, py + 5, ri(2, 7), 1); }
  } else if (m === M_HIVE) { g.fillStyle = '#7a2a5a'; for (let k = 0; k < 3; k++) g.fillRect(px + ri(0, 14), py + 1, 1, ri(3, 8)); if (R() < 0.4) { g.fillStyle = '#9dff3a'; g.fillRect(px + ri(2, 13), py + ri(3, 7), 1, 1); } }
  else if (m === M_RUIN) { g.fillStyle = hi; g.fillRect(px, py + 4, TS, 1); g.fillRect(px + 7, py, 1, 4); if (R() < 0.3) { g.fillStyle = '#a08aff'; g.fillRect(px + 5, py + 6, 3, 1); } }
  else {
    g.fillStyle = hi; for (let k = 0; k < 4; k++) g.fillRect(px + ri(0, 14), py + ri(1, 7), ri(1, 3), 1);
    if (reg === R_JUNGLE) for (let k = 0; k < 3; k++) if (R() < 0.6) { const vx = px + ri(0, 15), L = ri(2, 9); g.fillStyle = '#2f6a2a'; g.fillRect(vx, py, 1, L); g.fillStyle = '#7dff5a'; g.fillRect(vx, py + L, 1, 1); }
    if (reg === R_FROST && R() < 0.4) { const cx = px + ri(2, 12); g.fillStyle = '#7af4ff'; g.fillRect(cx, py + h - 4, 1, 3); g.fillRect(cx + 1, py + h - 6, 1, 5); g.fillStyle = '#e8fcff'; g.fillRect(cx + 1, py + h - 6, 1, 2); }
    if (reg === R_EMBER && R() < 0.4) { let cx = px + ri(2, 13), cy = py + 2; for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#ff7a2a' : '#a0360e'; g.fillRect(cx, cy, 1, 1); cx += ri(-1, 1); cy++; } }
    if (reg === R_PLAINS && R() < 0.3) { g.fillStyle = '#4af0ff'; g.fillRect(px + ri(2, 13), py + ri(3, 7), 1, 2); }
  }
};
Island.prototype.paintCap = function (g, px, py, i, x, y, R, ri) {
  const m = this.mat[i], reg = this.reg[i]; const Wl = (a, b) => this.get(a, b) === T_WALL;
  const n = Wl(x, y - 1), s = Wl(x, y + 1), e = Wl(x + 1, y), w = Wl(x - 1, y);
  let capA = '#3a3f4c', capB = '#474d5c', tip = '#ff8a3a';
  if (m === M_ROCK) { [capA, capB, tip] = REGION[reg].rock; }
  if (m === M_HULL) { capA = '#4a5064'; capB = '#5a6278'; } if (m === M_HIVE) { capA = '#5a1a48'; capB = '#7a2a5a'; tip = '#9dff3a'; } if (m === M_RUIN) { capA = '#2c3176'; capB = '#3c4396'; tip = '#a08aff'; }
  g.fillStyle = capA; g.fillRect(px, py, TS, TS);
  if (m === M_METAL || m === M_HULL) {
    g.fillStyle = capB; g.fillRect(px + 2, py + 2, TS - 4, TS - 4); g.fillStyle = shade(capA, -0.3); g.fillRect(px + 2, py + TS - 3, TS - 4, 1);
    g.fillStyle = '#6a7080'; g.fillRect(px + 3, py + 3, 1, 1); g.fillRect(px + TS - 4, py + 3, 1, 1);
    if (R() < (m === M_HULL ? 0.2 : 0.07)) { g.fillStyle = '#ff8a3a'; g.fillRect(px + 4, py + 6, 8, 4); g.fillStyle = '#ffb36a'; g.fillRect(px + 4, py + 6, 8, 1); }
    else if (R() < 0.07) { g.fillStyle = '#5aff8a'; g.fillRect(px + 6, py + 7, 4, 2); }
  } else if (m === M_HIVE) { for (let k = 0; k < 5; k++) { g.fillStyle = R() < 0.5 ? capB : '#3a0e2e'; g.fillRect(px + ri(0, 12), py + ri(0, 12), ri(2, 4), ri(2, 4)); } if (R() < 0.3) { g.fillStyle = tip; g.fillRect(px + ri(3, 12), py + ri(3, 12), 2, 2); } }
  else if (m === M_RUIN) { g.fillStyle = capB; g.fillRect(px + 1, py + 1, 6, 6); g.fillRect(px + 9, py + 9, 6, 6); if (!n) { g.fillStyle = '#e8f4ff'; g.fillRect(px, py, TS, 2); } if (R() < 0.15) { g.fillStyle = tip; g.fillRect(px + 6, py + 6, 3, 3); } }
  else if (reg === R_JUNGLE) { for (let k = 0; k < 5; k++) { const lx = px + ri(0, 12), ly = py + ri(0, 12); g.fillStyle = '#10241a'; g.fillRect(lx + 1, ly + 2, 4, 3); g.fillStyle = capB; g.fillRect(lx, ly, 4, 3); g.fillStyle = '#3e8a40'; g.fillRect(lx, ly, 2, 1); } for (let k = 0; k < 3; k++) if (R() < 0.6) { g.fillStyle = tip; g.fillRect(px + ri(1, 14), py + ri(1, 14), 1, 1); } }
  else if (reg === R_FROST) { for (let k = 0; k < 5; k++) { g.fillStyle = capB; g.fillRect(px + ri(0, 12), py + ri(0, 12), ri(2, 5), ri(2, 4)); } if (!n) { g.fillStyle = '#e8f4ff'; g.fillRect(px, py, TS, 2); g.fillStyle = '#bfd8ff'; g.fillRect(px + ri(0, 10), py + 2, ri(2, 6), 1); } }
  else if (reg === R_EMBER) { for (let k = 0; k < 6; k++) { g.fillStyle = R() < 0.5 ? capB : '#3a2820'; g.fillRect(px + ri(0, 13), py + ri(0, 13), ri(2, 4), ri(2, 4)); } if (R() < 0.25) { let cx = px + ri(2, 13), cy = py + ri(2, 13); for (let k = 0; k < 5; k++) { g.fillStyle = tip; g.fillRect(cx, cy, 1, 1); cx = clamp(cx + ri(-1, 1), px, px + 15); cy = clamp(cy + ri(-1, 1), py, py + 15); } } }
  else { for (let k = 0; k < 5; k++) { g.fillStyle = R() < 0.5 ? capB : shade(capA, -0.2); g.fillRect(px + ri(0, 12), py + ri(0, 12), ri(2, 5), ri(2, 4)); } if (R() < 0.15) { g.fillStyle = '#4af0ff'; g.fillRect(px + ri(3, 11), py + ri(3, 11), 2, 3); g.fillStyle = '#e8fcff'; g.fillRect(px + ri(3, 11), py + ri(3, 11), 1, 1); } }
  g.fillStyle = OUT;
  if (!n) g.fillRect(px, py, TS, 1); if (!w) g.fillRect(px, py, 1, TS); if (!e) g.fillRect(px + TS - 1, py, 1, TS);
  if (!s) { g.fillStyle = shade(capA, 0.35); g.fillRect(px + (w ? 0 : 1), py + TS - 1, TS - (w ? 0 : 1) - (e ? 0 : 1), 1); }
  if (!n) { g.fillStyle = shade(capA, 0.4); g.fillRect(px + (w ? 0 : 1), py + 1, TS - (w ? 0 : 1) - (e ? 0 : 1), 1); }
  if (!w) { g.fillStyle = shade(capA, 0.2); g.fillRect(px + 1, py + 1, 1, TS - 2); }
  if (!e) { g.fillStyle = shade(capA, -0.4); g.fillRect(px + TS - 2, py + 1, 1, TS - 2); }
};
Island.prototype.buildMini = function () {
  const N = this.N; const [c, g] = mkCanvas(N, N); const img = g.createImageData(N, N); const d = img.data;
  const col = { [G_GRASS]: '#4a4280', [G_JUNGLE]: '#3a2a5a', [G_SNOW]: '#c8d2f0', [G_ICE]: '#7ac0ea', [G_ASH]: '#5a4a44', [G_METAL]: '#6a7088', [G_ROAD]: '#2a2a38', [G_SAND]: '#b094c8', [G_PLAZA]: '#5a5a78', [G_BRIDGE]: '#6a5040', [G_HIVE]: '#6a2a50', [G_RUIN]: '#4a5a90', [G_PAD]: '#5a5a6a' };
  for (let i = 0; i < N * N; i++) {
    const v = this.t[i]; let c2;
    if (v === T_DEEP) c2 = '#121848'; else if (v === T_SHALLOW) c2 = '#2a5a9a'; else if (v === T_PIT) { const k = REGION[this.reg[i]].pit; c2 = k === 'lava' ? '#e8541a' : k === 'chasm' ? '#0a0a1a' : '#2a8a4a'; }
    else if (v === T_WALL) c2 = this.mat[i] === M_ROCK ? shade(REGION[this.reg[i]].rock[1], 0.15) : '#a8b0c8'; else c2 = col[this.gt[i]] || '#444';
    const [r, gg, b] = hex2rgb(c2); d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (const p of this.props) if (p.solid && (p.type === 'tree')) { g.fillStyle = 'rgba(20,60,40,0.8)'; g.fillRect(Math.floor(p.x / TS), Math.floor(p.y / TS), 1, 1); }
  this.mini = c;
};
/* animated ocean beneath the island */
Island.prototype.drawOcean = function (g, cx, cy, vw, vh, t) {
  g.fillStyle = '#121848'; g.fillRect(0, 0, vw, vh);
  const ox = -((cx * 0.9 + t * 4) % 24 + 24) % 24, oy = -((cy * 0.9) % 16 + 16) % 16;
  g.fillStyle = '#1a2260'; for (let y = oy; y < vh; y += 16) for (let x = ox + ((Math.floor((y - oy) / 16) % 2) * 12); x < vw; x += 24) g.fillRect(Math.round(x), Math.round(y + Math.sin(t * 1.5 + x * 0.1) * 1.5), 8, 1);
  g.fillStyle = '#4af0ff'; for (let k = 0; k < 20; k++) { const x = ((k * 97 + Math.floor(cx * 0.9)) % vw + vw) % vw, y = ((k * 53 + Math.floor(cy * 0.9)) % vh + vh) % vh; if (Math.sin(t * 2 + k) > 0.6) g.fillRect(Math.round(x), Math.round(y), 1, 1); }
};
/* animated water / lava / toxic tiles in view */
Island.prototype.drawLiquids = function (g, cx, cy, vw, vh, t) {
  const x0 = Math.max(0, Math.floor(cx / TS)), y0 = Math.max(0, Math.floor(cy / TS)), x1 = Math.min(this.N - 1, Math.floor((cx + vw) / TS)), y1 = Math.min(this.N - 1, Math.floor((cy + vh) / TS) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = this.idx(x, y), v = this.t[i]; const px = x * TS - cx, py = y * TS - cy;
    if (v === T_SHALLOW) {
      const ph = t * 1.6 + x * 0.7 + y * 0.4; g.fillStyle = 'rgba(160,220,255,0.35)';
      g.fillRect(px + ((Math.sin(ph) * 0.5 + 0.5) * 10) | 0, py + 4, 5, 1); g.fillRect(px + ((Math.cos(ph * 0.8) * 0.5 + 0.5) * 10) | 0, py + 11, 4, 1);
    } else if (v === T_PIT) {
      const k = REGION[this.reg[i]].pit; if (k === 'chasm') { if (this.get(x, y - 1) !== T_PIT) { g.fillStyle = '#2a3076'; g.fillRect(px, py, TS, 3); } continue; }
      const lava = k === 'lava', base = lava ? '#c8340a' : '#163a24', hi = lava ? '#ffd04a' : '#4aff7a';
      g.fillStyle = base; g.fillRect(px, py, TS, TS);
      for (let yy = 0; yy < TS; yy += 2) { const w = Math.sin((x * TS + yy * 3) * 0.08 + t * (lava ? 1.4 : 2) + y); if (w > 0.2) { g.fillStyle = shade(base, 0.35); g.fillRect(px + ((yy * 5 + Math.floor(t * 6)) % 12), py + yy, 5, 1); } }
      for (let q = 0; q < 4; q++) { const ph = t * 0.8 + q * 1.7 + x * 0.9 + y * 1.3; g.fillStyle = q < 2 ? hi : '#fff'; g.fillRect(px + ((Math.sin(ph) * 0.5 + 0.5) * 12 | 0), py + ((Math.cos(ph * 0.7 + q) * 0.5 + 0.5) * 13 | 0), q === 0 ? 3 : 1, 1); }
      const crust = lava ? '#2a0e06' : '#0c2010'; g.fillStyle = crust;
      if (this.get(x, y - 1) !== T_PIT) g.fillRect(px, py, TS, 3); if (this.get(x - 1, y) !== T_PIT) g.fillRect(px, py, 1, TS); if (this.get(x + 1, y) !== T_PIT) g.fillRect(px + TS - 1, py, 1, TS);
    }
  }
};
