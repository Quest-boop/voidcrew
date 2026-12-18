'use strict';
/* ===================== VOIDCREW — FACTIONS: what everything looks like ===================== */
const FART = { OUT: '#0b0a12' };
function fR(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function fE(g, c, x, y, rx, ry) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, TAU); g.fill(); }
/* ---------------- resource nodes ---------------- */
function drawFacNode(g, n, t, fade) {
  const x = Math.round(n.x + (n.shake > 0 ? Math.sin(t * 60) * n.shake * 3 : 0)), y = Math.round(n.y), s = n.sz || 1, H = k => hsh(n.tx, n.ty, k);
  if (n.type === 'tree') {
    if (n.hp <= 0) { shadowE(g, x + 1, y + 1, 6, 2); fR(g, '#4a3220', x - 4, y - 4, 8, 5); fR(g, '#8a6a42', x - 4, y - 5, 8, 2); fR(g, '#6a4a2a', x - 2, y - 5, 4, 1); if (n.fallT !== undefined && n.fallT < 1.6) { const k = Math.min(1, n.fallT / 0.6), a = n.fallDir * k * Math.PI / 2; g.save(); g.translate(x, y - 4); g.rotate(a); g.globalAlpha = n.fallT > 1 ? 1 - (n.fallT - 1) / 0.6 : 1; fR(g, '#5a3a22', -2, -30 * s, 4, 30 * s); fE(g, '#2e6a3a', 0, -32 * s, 11 * s, 9 * s); g.restore(); g.globalAlpha = 1; } return; }
    const sw = Math.sin(t * 1.3 + n.seed) * 1.2, v = n.variant;
    shadowE(g, x + 4, y + 2, 13 * s, 4 * s, 0.32);
    fR(g, FART.OUT, x - 3, y - 18 * s, 6, 19 * s); fR(g, v === 'bloom' ? '#5a3a4a' : '#5a3a22', x - 2, y - 18 * s, 4, 18 * s); fR(g, v === 'bloom' ? '#7a5a6a' : '#7a5232', x - 2, y - 18 * s, 1, 18 * s); fR(g, '#3a2414', x - 4, y - 2, 8, 2);
    g.globalAlpha = fade === undefined ? 1 : fade;
    if (v === 'pine') { const cols = ['#1e4a2e', '#2a5e38', '#367244', '#4a8a52']; for (let k = 0; k < 4; k++) { const w = (13 - k * 2.6) * s, yy = y - (12 + k * 7.5) * s; g.fillStyle = FART.OUT; g.beginPath(); g.moveTo(x - w - 1 + sw * k * 0.3, yy + 1); g.lineTo(x + sw * k * 0.4, yy - 11 * s - 1); g.lineTo(x + w + 1 + sw * k * 0.3, yy + 1); g.fill(); g.fillStyle = cols[k]; g.beginPath(); g.moveTo(x - w + sw * k * 0.3, yy); g.lineTo(x + sw * k * 0.4, yy - 11 * s); g.lineTo(x + w + sw * k * 0.3, yy); g.fill(); g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(x - w * 0.6 + sw * k * 0.3, yy - 1); g.lineTo(x + sw * k * 0.4 - 1, yy - 9 * s); g.lineTo(x - w * 0.1, yy - 1); g.fill(); } }
    else { const main = v === 'bloom' ? ['#6a3a7a', '#8a4a9a', '#b46ac8', '#e8a8f0'] : ['#2a6a34', '#3a8a42', '#56a854', '#8ad878']; const cy = y - 26 * s;
      fE(g, FART.OUT, x + sw, cy, 14 * s + 1, 11 * s + 1); fE(g, main[0], x + sw, cy, 14 * s, 11 * s); fE(g, main[1], x - 2 * s + sw, cy - 2 * s, 12 * s, 9 * s); fE(g, main[2], x - 4 * s + sw * 1.2, cy - 4 * s, 7 * s, 5 * s); fE(g, main[3], x - 6 * s + sw * 1.2, cy - 6 * s, 3 * s, 2 * s);
      for (let k = 0; k < 4; k++) fE(g, main[1], x + (H(k) - 0.5) * 20 * s + sw, cy + (H(k + 5) - 0.5) * 12 * s, 4 * s, 3 * s);
      if (v === 'bloom') for (let k = 0; k < 5; k++) fR(g, '#ffe0ff', x + (H(k + 9) - 0.5) * 22 * s + sw, cy + (H(k + 14) - 0.5) * 14 * s, 1, 1); }
    g.globalAlpha = 1; if (n.hp < n.max) { for (let k = 0; k < n.max - n.hp; k++) fR(g, '#c8a070', x - 2 + k % 2 * 2, y - 8 - k * 2, 2, 1); }
  } else if (n.type === 'rock') {
    if (n.hp <= 0) { for (let k = 0; k < 4; k++) fE(g, '#7a7886', x + (H(k) - 0.5) * 12, y - 1 + (H(k + 4) - 0.5) * 4, 2, 1.5); return; }
    const k = 0.55 + 0.45 * n.hp / n.max, w = 9 * s * k, h = 7 * s * k; shadowE(g, x + 2, y + 1, w + 2, 3);
    fE(g, FART.OUT, x, y - h * 0.8, w + 1, h + 1); fE(g, '#5e5c6c', x, y - h * 0.8, w, h); fE(g, '#7e7c8c', x - w * 0.15, y - h, w * 0.85, h * 0.75); fE(g, '#a2a0ae', x - w * 0.35, y - h * 1.25, w * 0.4, h * 0.3);
    fR(g, '#4e4c5a', x + w * 0.2, y - h * 0.9, 1, h * 0.6); fR(g, '#4e4c5a', x - w * 0.3, y - h * 0.4, w * 0.3, 1); if (H(3) < 0.4) fE(g, '#5a9a4a', x + w * 0.3, y - h * 1.3, 2, 1);
  } else if (n.type === 'bush') {
    const sw = Math.sin(t * 2 + n.seed) * 0.6; shadowE(g, x + 1, y + 1, 7, 2);
    if (n.hp <= 0) { g.strokeStyle = '#5a4a32'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (k - 1.5) * 3, y - 6); g.stroke(); } return; }
    const k = 0.6 + 0.4 * n.hp / n.max; fE(g, FART.OUT, x + sw, y - 5 * k, 8 * k + 1, 6 * k + 1); fE(g, '#2e6a34', x + sw, y - 5 * k, 8 * k, 6 * k); fE(g, '#46944a', x - 1 + sw, y - 6 * k, 6 * k, 4 * k); fE(g, '#6ac060', x - 3 + sw, y - 8 * k, 2.5, 1.6);
    if (n.berry) for (let q = 0; q < 5; q++) { fR(g, '#d83a4a', x + (H(q) - 0.5) * 12 * k + sw, y - 3 - H(q + 7) * 7 * k, 2, 2); fR(g, '#ffb0b8', x + (H(q) - 0.5) * 12 * k + sw, y - 3 - H(q + 7) * 7 * k, 1, 1); }
  } else if (n.type === 'ore') {
    if (n.hp <= 0) { for (let k = 0; k < 4; k++) fE(g, '#3a3644', x + (H(k) - 0.5) * 12, y - 1 + (H(k + 4) - 0.5) * 4, 2, 1.5); return; }
    const k = 0.6 + 0.4 * n.hp / n.max; shadowE(g, x + 2, y + 1, 10 * k, 3);
    fE(g, FART.OUT, x, y - 6 * k, 10 * k + 1, 8 * k + 1); fE(g, '#3a3446', x, y - 6 * k, 10 * k, 8 * k); fE(g, '#4e4860', x - 2, y - 8 * k, 7 * k, 5 * k);
    const gl = 0.6 + 0.4 * Math.sin(t * 2 + n.seed); g.globalAlpha = gl; for (let q = 0; q < 4; q++) { const a = H(q) * TAU, r = 5 * k; fR(g, '#7af4ff', x + Math.cos(a) * r, y - 7 * k + Math.sin(a) * r * 0.6, 2, 3); fR(g, '#e8ffff', x + Math.cos(a) * r, y - 7 * k + Math.sin(a) * r * 0.6, 1, 1); } g.globalAlpha = 1;
  }
}
/* ---------------- structures ---------------- */
function drawFacStruct(g, s, t, M, fcol) {
  const x = Math.round(s.x), y = Math.round(s.y) + 8, D = FSTRUCT[s.type], F = s.flash > 0, C = c => F ? '#ffffff' : c;
  if (!s.done) { // blueprint + scaffolding that fills up as it's built
    g.globalAlpha = 0.5; g.strokeStyle = '#4af0ff'; g.setLineDash([2, 2]); g.lineWidth = 1; g.strokeRect(x - 7.5, y - 15.5, 15, 15); g.setLineDash([]);
    const h = Math.round(16 * s.prog); fR(g, 'rgba(74,240,255,0.25)', x - 7, y - h, 14, h); g.globalAlpha = 1;
    fR(g, '#8a6a42', x - 7, y - 16, 1, 16); fR(g, '#8a6a42', x + 6, y - 16, 1, 16); fR(g, '#8a6a42', x - 7, y - 9, 14, 1); fR(g, '#8a6a42', x - 7, y - 3, 14, 1);
    g.fillStyle = '#4af0ff'; g.font = '7px monospace'; g.textAlign = 'center'; g.fillText(D.icon, x, y - 20); return;
  }
  const dmg = 1 - s.hp / s.max, crack = () => { if (dmg < 0.25) return; g.strokeStyle = 'rgba(10,8,14,0.75)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 4, y - 14); g.lineTo(x - 1, y - 9); g.lineTo(x - 3, y - 4); if (dmg > 0.55) { g.moveTo(x + 4, y - 12); g.lineTo(x + 1, y - 7); g.lineTo(x + 3, y - 2); } g.stroke(); };
  switch (s.type) {
    case 'wall': case 'swall': { const st = s.type === 'swall', I = M.I, own = I.sAt(s.tx, s.ty - 1), up = own && own.done && (own.type === 'wall' || own.type === 'swall' || own.type === 'door' || own.type === 'sdoor');
      fR(g, FART.OUT, x - 8, y - 19, 16, 20); fR(g, C(st ? '#7a7888' : '#8a5a32'), x - 8, y - 18, 16, 18);
      if (st) { for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { const ox = (r % 2 ? 4 : 0) + q * 8 - 8; fR(g, C(r % 2 ? '#8a8898' : '#9a98a8'), x + ox + 1, y - 17 + r * 4, 7, 3); } }
      else { for (let q = 0; q < 4; q++) { fR(g, C(q % 2 ? '#9a6a3c' : '#a87a4a'), x - 8 + q * 4, y - 18, 3, 18); fR(g, C('#c89a62'), x - 8 + q * 4, y - 18, 1, 18); } fR(g, C('#5a3a22'), x - 8, y - 12, 16, 1); fR(g, C('#5a3a22'), x - 8, y - 5, 16, 1); fR(g, '#c8ccd6', x - 6, y - 13, 1, 1); fR(g, '#c8ccd6', x + 5, y - 6, 1, 1); }
      fR(g, C(st ? '#b4b2c2' : '#c89a62'), x - 8, y - 19, 16, up ? 1 : 2); fR(g, fcol, x - 8, y - 3, 16, 1); crack(); break; }
    case 'door': case 'sdoor': { const st = s.type === 'sdoor'; const open = M.facDoorOpen(s); fR(g, FART.OUT, x - 8, y - 20, 16, 21); fR(g, C(st ? '#5a5868' : '#5a3a22'), x - 8, y - 20, 16, 2); fR(g, C(st ? '#5a5868' : '#5a3a22'), x - 8, y - 20, 2, 20); fR(g, C(st ? '#5a5868' : '#5a3a22'), x + 6, y - 20, 2, 20);
      const w = open ? 2 : 12; fR(g, C(st ? '#8a8898' : '#9a6a3c'), x - 6, y - 18, w, 18); if (!open) { if (st) { for (let q = 0; q < 3; q++) fR(g, '#6a6878', x - 6, y - 15 + q * 5, 12, 1); fR(g, '#c8ccd6', x + 3, y - 9, 2, 2); } else { for (let q = 0; q < 3; q++) fR(g, '#7a4a2a', x - 5 + q * 4, y - 18, 1, 18); fR(g, '#5a3a22', x - 6, y - 10, 12, 2); fR(g, '#ffd04a', x + 3, y - 9, 1, 1); } }
      else fR(g, 'rgba(10,8,14,0.4)', x - 4, y - 18, 10, 18); fR(g, fcol, x - 8, y - 21, 16, 1); crack(); break; }
    case 'spikes': { for (let k = 0; k < 5; k++) { const ox = -6 + k * 3, h = 6 + (k % 2) * 3; fR(g, FART.OUT, x + ox - 1, y - h - 1, 3, h + 1); fR(g, C('#a87a4a'), x + ox, y - h, 1, h); fR(g, '#e8e0d0', x + ox, y - h, 1, 1); } fR(g, C('#5a3a22'), x - 7, y - 3, 14, 2); break; }
    case 'torch': { fR(g, FART.OUT, x - 1, y - 16, 3, 16); fR(g, C('#6a4a2a'), x, y - 15, 1, 15); const f = Math.sin(t * 14 + s.id) * 0.5; fE(g, '#ff6a2a', x + 0.5, y - 18 + f, 2.6, 3.5); fE(g, '#ffd04a', x + 0.5, y - 18 + f, 1.4, 2.2); fR(g, '#ffffff', x, y - 18, 1, 1); break; }
    case 'campfire': { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; fE(g, C('#6a6878'), x + Math.cos(a) * 6, y - 3 + Math.sin(a) * 3, 2, 1.6); } fR(g, '#4a2a1a', x - 4, y - 4, 8, 2); fR(g, '#4a2a1a', x - 1, y - 6, 2, 5);
      for (let k = 0; k < 3; k++) { const f = Math.sin(t * (9 + k) + k) * 1.2; fE(g, k ? '#ffd04a' : '#ff6a2a', x + (k - 1) * 2, y - 7 - k + f, 2.4 - k * 0.4, 4 - k * 0.6); } if (Math.random() < 0.15 && M) M.spawnParticle(x + rand(-2, 2), y - 10, { vy: -30, vx: rand(-8, 8), life: 0.8, size: 1, col: '#ffb347', glow: 1 }); break; }
    case 'bed': { shadowE(g, x + 1, y, 7, 2); fR(g, FART.OUT, x - 7, y - 9, 14, 9); fR(g, C('#6a4a7a'), x - 6, y - 8, 12, 7); fR(g, C('#8a6a9a'), x - 6, y - 8, 12, 2); fR(g, C('#e8e0d0'), x - 6, y - 8, 4, 4); fR(g, fcol, x + 1, y - 4, 5, 1); break; }
    case 'chest': { shadowE(g, x + 1, y, 8, 2); fR(g, FART.OUT, x - 8, y - 12, 16, 12); fR(g, C('#8a5a32'), x - 7, y - 11, 14, 10); fR(g, C('#a87a4a'), x - 7, y - 11, 14, 3); fR(g, C('#5a3a22'), x - 7, y - 7, 14, 1); fR(g, '#ffd04a', x - 1, y - 8, 2, 3); fR(g, fcol, x - 7, y - 2, 14, 1); break; }
    case 'farm': { fR(g, '#4a3220', x - 7, y - 7, 14, 7); fR(g, '#5a4228', x - 7, y - 7, 14, 1); for (let k = 0; k < 3; k++) { const gx = x - 5 + k * 5, h = 2 + s.grown * 5; fE(g, '#2e6a34', gx, y - 3 - h * 0.5, 2 + s.grown * 1.4, h * 0.6); if (s.grown >= 1) { fR(g, '#d83a4a', gx - 1, y - 4 - h * 0.6, 2, 2); fR(g, '#d83a4a', gx + 1, y - 2 - h * 0.4, 1, 1); } } break; }
    case 'table': { shadowE(g, x + 1, y + 1, 9, 3); fR(g, FART.OUT, x - 9, y - 11, 18, 11); fR(g, C('#5a3a22'), x - 8, y - 5, 2, 5); fR(g, C('#5a3a22'), x + 6, y - 5, 2, 5); fR(g, C('#a87a4a'), x - 9, y - 11, 18, 5); fR(g, C('#c89a62'), x - 9, y - 11, 18, 1);
      fR(g, '#8a8e9a', x - 6, y - 14, 5, 3); fR(g, '#5a5e6a', x - 6, y - 12, 5, 1); fR(g, '#c8ccd6', x + 1, y - 13, 6, 1); fR(g, '#6a4a2a', x + 5, y - 15, 1, 3); fR(g, '#ffd04a', x + 2, y - 13, 1, 1); g.fillStyle = '#c8ccd6'; g.beginPath(); g.arc(x - 3, y - 15, 2, 0, TAU); g.fill(); break; }
    case 'flag': { const lv = s.lvl || 1; shadowE(g, x + 4, y + 1, 10, 3); for (let k = 0; k < 5; k++) fE(g, C('#7a7888'), x - 6 + k * 3, y - 2, 2.4, 2); fR(g, FART.OUT, x - 1, y - 40, 3, 40); fR(g, C('#c8ccd6'), x, y - 40, 1, 39);
      const w = 20 + lv * 2; g.fillStyle = FART.OUT; g.beginPath(); for (let i = 0; i <= w; i += 2) { const wy = Math.sin(t * 4 - i * 0.35) * 1.6 * i / w; i ? g.lineTo(x + 1 + i, y - 39 + wy - 1) : g.moveTo(x + 1, y - 40); } for (let i = w; i >= 0; i -= 2) { const wy = Math.sin(t * 4 - i * 0.35) * 1.6 * i / w; g.lineTo(x + 1 + i, y - 27 + wy + 1); } g.fill();
      g.fillStyle = F ? '#fff' : fcol; g.beginPath(); for (let i = 0; i <= w; i += 2) { const wy = Math.sin(t * 4 - i * 0.35) * 1.6 * i / w; i ? g.lineTo(x + 1 + i, y - 39 + wy) : g.moveTo(x + 1, y - 39); } for (let i = w; i >= 0; i -= 2) { const wy = Math.sin(t * 4 - i * 0.35) * 1.6 * i / w; g.lineTo(x + 1 + i, y - 28 + wy); } g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 1, y - 30, w, 2); g.fillStyle = '#fff'; for (let k = 0; k < lv; k++) g.fillRect(x + 5 + k * 4, y - 35 + Math.round(Math.sin(t * 4 - (5 + k * 4) * 0.35) * 1.6 * (5 + k * 4) / w), 2, 2); fR(g, '#ffd04a', x - 1, y - 42, 3, 2); break; }
    case 'turret': case 'cannon': { const big = s.type === 'cannon', kick = (s.kick || 0); s.kick = Math.max(0, kick - 0.1); shadowE(g, x + 1, y + 1, big ? 10 : 8, 3);
      if (big) { for (let k = 0; k < 6; k++) fE(g, C('#8a7a5a'), x - 7 + (k % 3) * 7, y - 2 - Math.floor(k / 3) * 4, 4, 2.4); } else { fR(g, FART.OUT, x - 5, y - 12, 10, 12); fR(g, C('#5a5e6a'), x - 4, y - 11, 8, 11); fR(g, C('#7a7e8a'), x - 4, y - 11, 8, 2); fR(g, fcol, x - 4, y - 4, 8, 1); }
      g.save(); g.translate(x, y - (big ? 10 : 14)); const a = s.ang; if (big) { g.rotate(Math.cos(a) < 0 ? Math.PI : 0); g.scale(1, 1); fE(g, FART.OUT, 0, 0, 7, 6); fE(g, C('#4a4e58'), 0, 0, 6, 5); g.rotate(-0.7); fR(g, FART.OUT, -3, -14 + kick * 2, 7, 14); fR(g, C('#3a3e48'), -2, -13 + kick * 2, 5, 13); fR(g, '#1a1c22', -2, -14 + kick * 2, 5, 2); }
      else { g.rotate(a); fE(g, FART.OUT, 0, 0, 5.5, 4.5); fE(g, C('#8a8e9a'), 0, 0, 4.5, 3.6); fR(g, FART.OUT, 2 - kick * 2, -2.5, 10, 2); fR(g, FART.OUT, 2 - kick * 2, 0.5, 10, 2); fR(g, C('#3a3e48'), 2 - kick * 2, -2, 9, 1); fR(g, C('#3a3e48'), 2 - kick * 2, 1, 9, 1); fR(g, s.tgtId ? '#ff3a3a' : '#5aff8a', -1, -1, 2, 2); }
      g.restore(); crack(); break; }
    case 'lamp': { fR(g, FART.OUT, x - 1, y - 24, 3, 24); fR(g, C('#5a5e6a'), x, y - 23, 1, 23); fR(g, FART.OUT, x - 6, y - 29, 12, 6); fR(g, C('#3a3e48'), x - 5, y - 28, 10, 4); fR(g, '#fff4d0', x - 4, y - 25, 8, 2); fR(g, C('#5a5e6a'), x - 3, y - 2, 6, 2); break; }
  }
  if (s.hp < s.max && s.done && M.focus && d2(s.x, s.y, M.focus.x, M.focus.y) < 90 * 90) { const w = 14, k = s.hp / s.max; fR(g, 'rgba(0,0,0,0.6)', x - w / 2 - 1, y - 26, w + 2, 3); fR(g, k > 0.5 ? '#5aff8a' : k > 0.25 ? '#ffd04a' : '#ff4a4a', x - w / 2, y - 25, w * k, 1); }
}
/* ---------------- animals ---------------- */
function drawAnimal(g, a, t) {
  const x = Math.round(a.x), y = Math.round(a.y), fl = Math.cos(a.ang) < 0 ? -1 : 1, F = a.flash > 0, C = c => F ? '#fff' : c, mv = Math.hypot(a.vx, a.vy) > 8, gait = mv ? Math.sin(a.ph * 3) : 0;
  if (!a.alive) { g.globalAlpha = Math.max(0, 1 - a.deadT / 6); shadowE(g, x, y + 1, 8, 2); fE(g, a.type === 'boar' ? '#3a2a24' : a.type === 'deer' ? '#8a5a32' : '#8a8a8a', x, y - 2, a.type === 'critter' ? 3 : 8, 3); g.globalAlpha = 1; return; }
  shadowE(g, x, y + 1, a.type === 'critter' ? 4 : 8, 2.4);
  g.save(); g.translate(x, y); g.scale(fl, 1);
  if (a.type === 'deer') { for (const [lx, o] of [[-5, 0], [-3, Math.PI], [4, Math.PI * 0.5], [6, Math.PI * 1.5]]) { const sw = mv ? Math.sin(a.ph * 3 + o) * 2 : 0; fR(g, FART.OUT, lx + sw - 0.5, -7, 2, 7); fR(g, C('#6a4224'), lx + sw, -7, 1, 7); }
    fE(g, FART.OUT, 0, -9, 8, 4.4); fE(g, C('#9a6a3a'), 0, -9, 7, 3.6); fE(g, C('#c89a62'), -1, -10, 5, 1.6); fR(g, '#e8e0d0', -7, -11, 2, 2);
    const hb = a.st === 'graze' ? 6 : 0; fR(g, FART.OUT, 5, -15 + hb, 3, 7); fR(g, C('#9a6a3a'), 6, -14 + hb, 2, 6); fE(g, FART.OUT, 8, -15 + hb, 3.4, 2.4); fE(g, C('#9a6a3a'), 8, -15 + hb, 2.6, 1.8); fR(g, '#1a1010', 9, -16 + hb, 1, 1); if (a.id % 2) { g.strokeStyle = '#d8c8a8'; g.lineWidth = 1; g.beginPath(); g.moveTo(7, -17 + hb); g.lineTo(5, -21 + hb); g.lineTo(3, -22 + hb); g.moveTo(6, -19 + hb); g.lineTo(8, -21 + hb); g.stroke(); } }
  else if (a.type === 'boar') { for (const [lx, o] of [[-5, 0], [-2, Math.PI], [3, Math.PI * 0.5], [5, Math.PI * 1.5]]) { const sw = mv ? Math.sin(a.ph * 3.4 + o) * 1.6 : 0; fR(g, FART.OUT, lx + sw - 0.5, -5, 2.5, 5); fR(g, C('#2a1e1a'), lx + sw, -5, 1.5, 5); }
    fE(g, FART.OUT, 0, -8, 9, 5.4); fE(g, C('#4a362e'), 0, -8, 8, 4.6); for (let k = 0; k < 6; k++) fR(g, C('#2a1e1a'), -6 + k * 2, -13 + (k % 2), 1, 2); fE(g, FART.OUT, 8, -7, 4, 3.4); fE(g, C('#5a463a'), 8, -7, 3.2, 2.8); fR(g, '#e8e0d0', 10, -6, 2, 1); fR(g, '#e8e0d0', 11, -7, 1, 1); fR(g, a.st === 'charge' ? '#ff3a3a' : '#1a1010', 8, -9, 1, 1); fR(g, '#c88a7a', 11, -5, 1, 1); }
  else { const hop = mv ? Math.abs(Math.sin(a.ph * 4)) * 3 : 0; fE(g, FART.OUT, 0, -3 - hop, 4, 3); fE(g, C('#9a9aa2'), 0, -3 - hop, 3.3, 2.4); fE(g, C('#c8c8d0'), -1, -4 - hop, 1.6, 1); fR(g, FART.OUT, 2, -9 - hop, 3, 5); fR(g, C('#b4b4bc'), 2, -8 - hop, 1, 4); fR(g, C('#b4b4bc'), 3.5, -8 - hop, 1, 3); fR(g, '#1a1010', 3, -4 - hop, 1, 1); fR(g, '#ffffff', -3, -3 - hop, 1, 1); }
  g.restore();
}
/* ---------------- the supply crate, the sack, the transport ---------------- */
function drawFacCrate(g, cr, t, col) {
  const x = Math.round(cr.x), y = Math.round(cr.y), z = cr.z || 0;
  if (z > 0) { const k = clamp(1 - z / 260, 0.2, 1); shadowE(g, x, y + 1, 8 * k, 3 * k, 0.3); g.strokeStyle = 'rgba(220,220,230,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6, y - 8 - z); g.lineTo(x - 12, y - 30 - z); g.moveTo(x + 6, y - 8 - z); g.lineTo(x + 12, y - 30 - z); g.stroke(); g.fillStyle = '#ff8a3a'; g.beginPath(); g.ellipse(x, y - 32 - z, 15, 7, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ffd04a'; g.beginPath(); g.ellipse(x, y - 32 - z, 15, 7, 0, Math.PI, Math.PI * 1.35); g.fill(); }
  else shadowE(g, x + 1, y + 1, 10, 3);
  const yy = y - z; fR(g, FART.OUT, x - 9, yy - 13, 18, 13); fR(g, cr.open ? '#4a4e58' : '#6a6e7a', x - 8, yy - 12, 16, 11); fR(g, '#8a8e9a', x - 8, yy - 12, 16, 2); fR(g, col, x - 8, yy - 7, 16, 2); fR(g, '#1a1c22', x - 2, yy - 9, 4, 4); fR(g, cr.open ? '#3a3e48' : '#ffd04a', x - 1, yy - 8, 2, 2);
  if (!cr.open && cr.landed && Math.sin(t * 4) > 0) { g.globalAlpha = 0.4; fR(g, '#ffd04a', x - 9, yy - 14, 18, 1); g.globalAlpha = 1; }
  if (cr.open) { fR(g, '#3a3e48', x - 8, yy - 16, 16, 3); }
}
function drawSack(g, it, t) { const x = Math.round(it.x), y = Math.round(it.y) + Math.round(Math.sin(t * 3 + (it.seed || 0)) * 0.6); shadowE(g, x, y + 1, 5, 2); fE(g, FART.OUT, x, y - 4, 5, 4.5); fE(g, '#8a6a42', x, y - 4, 4, 3.6); fE(g, '#a8845a', x - 1, y - 5, 2, 1.5); fR(g, '#5a4228', x - 1, y - 9, 2, 2); const r = it.res || {}; const top = Object.keys(r)[0]; if (top) fR(g, FRES[top].col, x - 1, y - 4, 2, 2); }
function drawPrisonShip(g, s, t) {
  g.save(); g.translate(s.x, s.y); g.rotate(s.a);
  g.fillStyle = 'rgba(10,10,30,0.25)'; g.beginPath(); g.ellipse(-6, 70, 40, 12, 0, 0, TAU); g.fill();
  const L = 18 + Math.random() * 6; for (const sy of [-10, 10]) { const gr = g.createLinearGradient(-30, 0, -30 - L, 0); gr.addColorStop(0, 'rgba(255,200,120,0.95)'); gr.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-30, sy - 3); g.lineTo(-30 - L, sy); g.lineTo(-30, sy + 3); g.fill(); }
  g.fillStyle = FART.OUT; g.beginPath(); g.moveTo(-32, -16); g.lineTo(22, -12); g.lineTo(38, 0); g.lineTo(22, 12); g.lineTo(-32, 16); g.closePath(); g.fill();
  g.fillStyle = '#5a5e6a'; g.beginPath(); g.moveTo(-30, -14); g.lineTo(21, -11); g.lineTo(35, 0); g.lineTo(21, 11); g.lineTo(-30, 14); g.closePath(); g.fill();
  g.fillStyle = '#7a7e8a'; g.fillRect(-28, -13, 48, 5); g.fillStyle = '#c8a024'; for (let k = -26; k < 18; k += 6) g.fillRect(k, 4, 3, 2); g.fillStyle = '#ff3a3a'; g.fillRect(-4, -3, 14, 6); g.fillStyle = '#ffffff'; g.font = 'bold 5px monospace'; g.fillText('PENAL', -3, 2);
  g.fillStyle = '#9ae8ff'; g.fillRect(24, -4, 7, 8); g.fillStyle = Math.sin(t * 8) > 0 ? '#ff3a3a' : '#3a0a0a'; g.fillRect(-30, -16, 2, 2); g.fillRect(-30, 14, 2, 2);
  g.restore();
}
function drawFacArt(g, W, H, t) {
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#ff8a4a'); sky.addColorStop(0.5, '#6a3a6a'); sky.addColorStop(1, '#1a1a3a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffd08a'; g.beginPath(); g.arc(W * 0.78, H * 0.55, 14, 0, TAU); g.fill();
  g.fillStyle = '#2a4a32'; g.beginPath(); g.moveTo(0, H * 0.72); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * 0.7 + Math.sin(x * 0.05) * 4); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  for (let k = 0; k < 7; k++) { const x = 10 + k * 30 + (k % 2) * 6, y = H * 0.74 + (k % 3) * 6; g.fillStyle = '#1a3a24'; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x, y - 18); g.lineTo(x + 7, y); g.fill(); }
  // a little walled colony with a flag
  const bx = W * 0.42, by = H * 0.86; g.fillStyle = '#8a5a32'; for (let k = -4; k <= 4; k++) g.fillRect(bx + k * 7, by - 10, 6, 10); g.fillStyle = '#c89a62'; g.fillRect(bx - 28, by - 11, 62, 2);
  g.fillStyle = '#c8ccd6'; g.fillRect(bx + 2, by - 34, 1, 24); g.fillStyle = '#ff8a3a'; g.beginPath(); g.moveTo(bx + 3, by - 34); for (let i = 0; i <= 14; i += 2) g.lineTo(bx + 3 + i, by - 34 + Math.sin(t * 4 - i * 0.4) * 1.5); g.lineTo(bx + 17, by - 26); g.lineTo(bx + 3, by - 26); g.fill();
  const f = Math.sin(t * 12) * 1; g.fillStyle = '#ff6a2a'; g.beginPath(); g.ellipse(bx - 14, by - 4 + f, 3, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd04a'; g.beginPath(); g.ellipse(bx - 14, by - 4 + f, 1.6, 2.4, 0, 0, TAU); g.fill();
  drawPrisonShip(g, { x: ((t * 30) % (W + 80)) - 40, y: H * 0.22, a: 0.1 }, t);
  for (let k = 0; k < 3; k++) { const ex = W * 0.15 + k * 14, ey = H * 0.8; g.fillStyle = '#ff3a3a'; g.fillRect(ex, ey, 2, 1); g.fillRect(ex + 3, ey, 2, 1); }
}

/* sounds the factions mode adds */
Object.assign(ROAD_SFX, {
  place: (T, N, v) => { N(0.08, 0.25 * v, 700, 'lowpass'); T(160, 0.1, 'triangle', 0.12 * v, 0.6); T(320, 0.05, 'square', 0.04 * v, 1, 0.06); },
  fizz: (T, N, v) => { N(0.4, 0.12 * v, 3000, 'highpass'); },
  levelup: (T, N, v) => { [523, 659, 784, 1047].forEach((f, i) => T(f, 0.16, 'square', 0.05 * v, 1, i * 0.09)); },
  rocket: (T, N, v) => { N(0.35, 0.3 * v, 500, 'lowpass'); T(70, 0.3, 'sawtooth', 0.12 * v, 0.5); }
});
