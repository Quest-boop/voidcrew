'use strict';
/* ===================== VOIDCREW — creature art, take two =====================
   Every enemy redrawn with real secondary motion: springs for flesh and heads, verlet ropes
   for tentacles, cloth, tails and cables, and legs that plant their feet and step.
   The physics lives on the creature object itself (m._fx), so it costs nothing off screen.      */

/* ---------- tiny physics kit ---------- */
const MFX = {
  dt(m, t) { const f = m._fx || (m._fx = {}); const d = f.lt === undefined ? 1 / 60 : clamp(t - f.lt, 0, 0.05); f.lt = t; return d; },
  // damped spring towards a target value
  spring(m, key, target, dt, k, d) { const f = m._fx; let s = f[key]; if (!s) s = f[key] = { x: target, v: 0 }; if (!isFinite(s.x)) { s.x = target; s.v = 0; } const a = (target - s.x) * (k || 140) - s.v * (d || 14); s.v += a * dt; s.x += s.v * dt; return s.x; },
  // verlet rope hanging from (ax, ay) in world space
  rope(m, key, ax, ay, n, len, dt, grav, damp, dir) {
    const f = m._fx; let c = f[key];
    if (!c || c.length !== n || Math.abs(c[0].x - ax) > n * len * 4 || Math.abs(c[0].y - ay) > n * len * 4) { const dx = dir ? Math.cos(dir) : 0, dy = dir ? Math.sin(dir) : 1; c = f[key] = Array.from({ length: n }, (_, i) => ({ x: ax + dx * i * len, y: ay + dy * i * len, px: ax + dx * i * len, py: ay + dy * i * len })); }
    const g2 = (grav === undefined ? 90 : grav) * dt * dt, dm = damp === undefined ? 0.9 : damp;
    c[0].x = ax; c[0].y = ay; c[0].px = ax; c[0].py = ay;
    for (let i = 1; i < n; i++) { const p = c[i], vx = (p.x - p.px) * dm, vy = (p.y - p.py) * dm; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g2; }
    for (let it = 0; it < 3; it++) for (let i = 1; i < n; i++) { const a = c[i - 1], b = c[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, k = (d - len) / d; if (i === 1) { b.x -= dx * k; b.y -= dy * k; } else { a.x += dx * k * 0.5; a.y += dy * k * 0.5; b.x -= dx * k * 0.5; b.y -= dy * k * 0.5; } }
    return c;
  },
  // a foot that stays planted until the body drifts too far from its rest spot, then hops over
  foot(m, key, rx, ry, reach, dt, speed, lift) {
    const f = m._fx; let p = f[key]; if (!p || Math.abs(p.x - rx) > reach * 6 || Math.abs(p.y - ry) > reach * 6) p = f[key] = { x: rx, y: ry, ox: rx, oy: ry, tx: rx, ty: ry, k: 1 };
    if (p.k >= 1 && d2(p.x, p.y, rx, ry) > reach * reach) { p.ox = p.x; p.oy = p.y; p.tx = rx + (rx - p.x) * 0.35; p.ty = ry + (ry - p.y) * 0.35; p.k = 0; }
    let h = 0; if (p.k < 1) { p.k = Math.min(1, p.k + dt * (speed || 7)); const e = p.k * p.k * (3 - 2 * p.k); p.x = lerp(p.ox, p.tx, e); p.y = lerp(p.oy, p.ty, e); h = Math.sin(p.k * Math.PI) * (lift || 3); }
    return { x: p.x, y: p.y, h };
  },
  // two-bone leg/arm: hip→knee→foot with a set bend direction
  ik(ax, ay, bx, by, l1, l2, bend) { const dx = bx - ax, dy = by - ay; let d = Math.hypot(dx, dy) || 1e-4; const r = Math.min(d, l1 + l2 - 0.01); const a = Math.atan2(dy, dx), c = clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1), k = a + Math.acos(c) * (bend || 1); return [ax + Math.cos(k) * l1, ay + Math.sin(k) * l1]; }
};
/* ---------- shaded shapes ---------- */
const MOUT = '#0b0a12';
function mLimb(g, pts, w, col, hi, F) { const P = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); }; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = MOUT; g.lineWidth = w + 2; P(); g.stroke(); g.strokeStyle = F ? '#fff' : col; g.lineWidth = w; P(); g.stroke(); if (hi && w >= 2 && !F) { g.strokeStyle = hi; g.lineWidth = Math.max(1, w * 0.3); g.save(); g.translate(-w * 0.18, -w * 0.22); P(); g.stroke(); g.restore(); } }
function mRope(g, c, w0, w1, col, F, out) { for (let pass = out === false ? 1 : 0; pass < 2; pass++) for (let i = 1; i < c.length; i++) { const k = i / (c.length - 1), w = lerp(w0, w1, k); g.strokeStyle = pass ? (F ? '#fff' : col) : MOUT; g.lineWidth = pass ? w : w + 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(c[i - 1].x, c[i - 1].y); g.lineTo(c[i].x, c[i].y); g.stroke(); } }
function mBlob(g, x, y, rx, ry, rot, base, dark, light, F) {
  g.fillStyle = MOUT; g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, rot, 0, TAU); g.fill();
  g.fillStyle = F ? '#fff' : dark; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
  if (F) return; g.fillStyle = base; g.beginPath(); g.ellipse(x - rx * 0.08, y - ry * 0.14, rx * 0.88, ry * 0.8, rot, 0, TAU); g.fill();
  if (light) { g.fillStyle = light; g.beginPath(); g.ellipse(x - rx * 0.32, y - ry * 0.42, rx * 0.36, ry * 0.26, rot - 0.3, 0, TAU); g.fill(); }
}
function mPoly(g, pts, col, F, outline) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (outline !== false) { g.strokeStyle = MOUT; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); } g.fillStyle = F ? '#fff' : col; g.fill(); }
function mGlowDot(g, x, y, r, col, a) { g.globalAlpha = a === undefined ? 0.35 : a; g.fillStyle = col; g.beginPath(); g.arc(x, y, r * 2.2, 0, TAU); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x - r * 0.4), Math.round(y - r * 0.5), 1, 1); }
function mShadow(g, x, y, w, h, a) { g.fillStyle = `rgba(8,8,24,${a || 0.32})`; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.fill(); }

/* ================= A LONG ROAD creatures ================= */
drawMob = function (g, m, t) {
  const dt = MFX.dt(m, t), F = m.flash > 0, x = m.x, y = m.y, ph = m.ph || 0, fl = Math.cos(m.ang) < 0 ? -1 : 1, sp = Math.hypot(m.vx || 0, m.vy || 0);
  const lean = MFX.spring(m, 'lean', clamp((m.vx || 0) / 220, -0.35, 0.35), dt, 90, 10);
  switch (m.type) {
    /* ---- Fleshling: a skinless, jiggling knot of meat on six grasping tendrils ---- */
    case 'mini': {
      const z = m.z || 0, S = 1.3, lunge = m.st === 'lunge', latch = m.st === 'latch';
      const sq = MFX.spring(m, 'sq', lunge ? 1.4 : latch ? 0.85 : 1 + Math.sin(ph * 6) * 0.06, dt, 220, 9);
      if (!latch) mShadow(g, x, y + 1, 7 * S, 2.6 * S);
      const by = y - (5 + Math.abs(Math.sin(ph * 3)) * 1.5) * S - z;
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; const ax = x + Math.cos(a) * 4 * S, ay = by + Math.sin(a) * 2.5 * S + 2; const c = MFX.rope(m, 'tt' + k, ax, ay, 5, 2.3 * S, dt, latch ? 40 : 160, 0.86, a + 0.6); const tip = c[4]; if (!latch && tip.y > y - z + 1) { tip.y = y - z + 1 + Math.sin(a) * 2; tip.py = tip.y; } c[2].x += Math.sin(t * 9 + k * 1.7) * 0.25; mRope(g, c, 2.2 * S * 0.75, 0.8, k % 2 ? '#8a1626' : '#a01c2c', F); }
      g.save(); g.translate(x, by); g.rotate(lean * 0.6); g.scale(sq, 2 - sq);
      mBlob(g, 0, 0, 6 * S, 4.6 * S, 0, '#b0263a', '#5a0a16', '#e8607a', F);
      if (!F) { g.strokeStyle = '#ff8aa0'; g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6); g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-5 + k * 3, -3); g.quadraticCurveTo(-3 + k * 3, 0, -4 + k * 4, 3); g.stroke(); } g.globalAlpha = 1; }
      const open = lunge || latch ? 2 + Math.abs(Math.sin(ph * 10)) * 2.5 : 1.2; g.fillStyle = '#16020a'; g.beginPath(); g.ellipse(fl * 3, 1, 2.4, open, 0, 0, TAU); g.fill(); g.fillStyle = '#f4e8dc'; for (let k = 0; k < 4; k++) g.fillRect(Math.round(fl * 3 - 2 + k * 1.2), Math.round(1 - open + (k % 2) * open * 1.7), 1, 1);
      g.fillStyle = '#ffd04a'; for (const [ex, ey] of [[-2, -3], [-4, -1.5], [0, -3.6]]) mGlowDot(g, ex * fl, ey, 0.8, '#ffd04a', 0.25);
      g.restore(); break;
    }
    /* ---- Bloated: a swollen corpse in a torn parka; the belly wobbles, the huge arm swings on its own weight ---- */
    case 'zombie': {
      mShadow(g, x, y + 1, 13, 4.5);
      const walk = sp > 6 ? Math.sin(ph * 2.2) : 0, up = m.st === 'windup' ? clamp(m.t / 0.6, 0, 1) : m.st === 'smash' ? 1 - clamp(m.t / 0.15, 0, 1) : 0;
      const belly = MFX.spring(m, 'belly', Math.abs(walk) * 2.2 + (m.st === 'smash' ? -3 : 0), dt, 70, 4), headL = MFX.spring(m, 'head', walk * 2 + lean * 8, dt, 60, 6);
      g.save(); g.translate(x, y); g.scale(fl, 1);
      // legs: heavy, splayed, feet drag
      for (const s of [-1, 1]) { const st = walk * s; mLimb(g, [[s * 3, -10], [s * 4 + st * 2, -5], [s * 3.5 + st * 3, 0]], 4, '#2e2e3a', '#4a4a5a', F); mPoly(g, [[s * 3.5 + st * 3 - 3, -1], [s * 3.5 + st * 3 + 3, -1], [s * 3.5 + st * 3 + 3.5, 1], [s * 3.5 + st * 3 - 3, 1]], '#1a1a22', F); }
      g.rotate(m.st === 'windup' ? -0.15 : 0.1 + Math.abs(walk) * 0.05);
      // the back arm (small, withered)
      const bc = MFX.rope(m, 'barm', x - 6 * fl, y - 20, 3, 4.5, dt, 120, 0.85); mLimb(g, [[-6, -20], [(bc[1].x - x) * fl, bc[1].y - y], [(bc[2].x - x) * fl, bc[2].y - y]], 2.2, '#5a6a4a', null, F);
      // torn parka tails swinging
      for (let k = 0; k < 3; k++) { const c = MFX.rope(m, 'pk' + k, x + (-7 + k * 2.5) * fl, y - 11, 3, 2.6, dt, 140, 0.84); mRope(g, c.map(p => ({ x: (p.x - x) * fl, y: p.y - y })), 2.6, 1.2, k % 2 ? '#2a3a4a' : '#3a4a5a', F); }
      mBlob(g, 0, -16 - belly * 0.2, 9.5 + belly * 0.35, 10.2 - belly * 0.25, 0, '#86966e', '#4e5a40', '#b4c494', F);
      // parka over the shoulder
      mPoly(g, [[-10, -21], [-3, -27], [3, -24], [-2, -13], [-10, -10]], '#3a4a5c', F); if (!F) { g.fillStyle = '#2a3646'; g.fillRect(-8, -18, 3, 1); g.fillRect(-7, -15, 3, 1); g.fillStyle = '#c8b878'; g.fillRect(-4, -25, 2, 1); }
      // boils that pulse
      if (!F) for (const [px, py, s0] of [[4, -18, 0], [2, -11, 1], [6, -14, 2], [0, -21, 3]]) { const s = 1.4 + Math.sin(t * 3 + s0) * 0.5; g.fillStyle = '#5a6a3a'; g.beginPath(); g.arc(px, py, s + 0.8, 0, TAU); g.fill(); g.fillStyle = '#d8e070'; g.beginPath(); g.arc(px - 0.3, py - 0.3, s, 0, TAU); g.fill(); g.fillStyle = '#fff8c0'; g.fillRect(px - 1, py - 1, 1, 1); }
      // sunken little head, lagging behind the body
      g.save(); g.translate(2 + headL * 0.4, -29); g.rotate(headL * 0.05); mBlob(g, 0, 0, 4.2, 3.8, 0, '#8a9a72', '#56643e', '#b0c090', F); if (!F) { g.fillStyle = '#c8ff5a'; mGlowDot(g, 1.5, -0.8, 0.7, '#c8ff5a', 0.3); mGlowDot(g, 3.4, -0.6, 0.6, '#c8ff5a', 0.3); g.fillStyle = '#1a1a10'; g.fillRect(1, 1.6, 3, 1); } g.restore();
      // drool
      if (!F) { const dc = MFX.rope(m, 'drool', x + 5 * fl, y - 27, 3, 1.6 + Math.sin(t * 2) * 0.4, dt, 60, 0.9); g.globalAlpha = 0.7; mRope(g, dc.map(p => ({ x: (p.x - x) * fl, y: p.y - y })), 1, 0.6, '#c8e8a0', false, false); g.globalAlpha = 1; }
      // THE arm: a two-bone IK reach whose fist lags on a spring
      const aa = lerp(0.9, -2.3, up), hxT = 6 + Math.cos(aa) * 15, hyT = -20 + Math.sin(aa) * 15 + (up ? 0 : walk * 2);
      const hx = MFX.spring(m, 'fx', hxT, dt, 120, 9), hy = MFX.spring(m, 'fy', hyT, dt, 120, 9); const [ex, ey] = MFX.ik(6, -20, hx, hy, 9, 9, up ? -1 : 1);
      mLimb(g, [[6, -20], [ex, ey], [hx, hy]], 5, '#7a8a62', '#a8b888', F); mBlob(g, hx, hy, 4.4, 4, 0, '#a2b286', '#5a6a46', '#c8d8a8', F); if (!F) { g.fillStyle = '#4a5a3a'; for (let k = -1; k <= 1; k++) g.fillRect(Math.round(hx + k * 1.5), Math.round(hy + 1), 1, 2); }
      g.restore();
      if (m.st === 'windup') { g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 30); g.strokeStyle = '#ff4a4a'; g.lineWidth = 1; g.beginPath(); g.ellipse(x + Math.cos(m.ang) * 14, y + Math.sin(m.ang) * 10, 26, 12, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      break;
    }
    /* ---- Handless runner: pale, too thin, bandaged stumps that flop; the whole body sways like a reed ---- */
    case 'runner': {
      mShadow(g, x, y + 1, 6, 2);
      const crouch = m.st === 'crouch', charge = m.st === 'charge', stum = m.st === 'stumble';
      const swayT = charge ? Math.sin(ph * 2.4) * 0.6 : crouch ? Math.sin(t * 40) * 0.06 : stum ? Math.sin(ph) * 0.35 : Math.sin(ph * 1.25) * 0.32;
      const sway = MFX.spring(m, 'sway', swayT + (charge ? 0.45 : 0), dt, 80, 7), sq = MFX.spring(m, 'sq', crouch ? 0.62 : 1, dt, 160, 10);
      const run = charge ? Math.sin(ph * 3) : stum ? Math.sin(ph * 1.6) * 0.5 : 0;
      g.save(); g.translate(x, y); g.scale(fl, 1);
      for (const s of [-1, 1]) { const st = run * s; const fx = s * 1.5 + st * 4, fy = 0; const [kx, ky] = MFX.ik(s * 1, -11 * sq, fx, fy, 6 * sq, 6, 1); mLimb(g, [[s * 1, -11 * sq], [kx + 1.5, ky], [fx, fy]], 2, s > 0 ? '#c4c0b6' : '#a8a49a', null, F); }
      g.rotate(sway);
      const top = -19 * sq; mPoly(g, [[-2.4, top], [2.4, top], [2.8, -10 * sq], [-2.6, -10 * sq]], '#cfcbc2', F); if (!F) { g.fillStyle = '#a49e94'; g.fillRect(-2, Math.round(top + 4), 1, 3); g.fillRect(1, Math.round(top + 6), 1, 2); g.fillStyle = '#7a1a1a'; g.fillRect(0, Math.round(top + 2), 1, 1); }
      // hospital-gown rags flutter
      for (let k = 0; k < 2; k++) { const c = MFX.rope(m, 'rag' + k, x + (-1.5 + k * 3) * fl, y - 10 * sq, 3, 2.2, dt, 120, 0.82); mRope(g, c.map(p => ({ x: (p.x - x) * fl, y: p.y - y })), 2, 1, '#9a9a88', F); }
      // arms end in bandaged stumps that flop on ropes (the body's sway throws them around)
      for (const s of [-1, 1]) { const ar = crouch ? 2.6 : charge ? 2.4 + Math.sin(ph * 3) * 0.4 : 1.4 + Math.sin(ph * 1.25) * 0.3; const sx = s * 2.4, sy = top + 2; const ex = sx + Math.cos(ar) * 4 * -s * 0.6, ey = sy + Math.sin(ar) * 4; mLimb(g, [[sx, sy], [ex, ey]], 1.8, '#bcb8ae', null, F); const c = MFX.rope(m, 'band' + s, x + (ex * Math.cos(sway) - ey * Math.sin(sway)) * fl, y + ex * Math.sin(sway) + ey * Math.cos(sway), 3, 1.8, dt, 110, 0.8); g.save(); g.rotate(-sway); mRope(g, c.map(p => ({ x: (p.x - x) * fl, y: p.y - y })), 1.6, 0.8, '#d8d0b8', F); g.restore(); if (!F) { g.fillStyle = '#7a2020'; g.fillRect(Math.round(ex) - 1, Math.round(ey), 2, 1); } }
      const nk = crouch ? top - 2 : -24; mLimb(g, [[0, top], [1, nk + 2]], 1.6, '#c8c4bc', null, F);
      const headTilt = MFX.spring(m, 'ht', charge ? -0.3 : 0.5 + Math.sin(ph * 0.7) * 0.25, dt, 50, 5);
      g.save(); g.translate(1, nk - 2); g.rotate(headTilt); mBlob(g, 0, 0, 3.2, 4.2, 0, '#dcd8d0', '#a8a49a', '#f4f0e8', F);
      if (!F) { const mo = charge ? 3.2 : crouch ? 1.5 : 1; g.fillStyle = '#100808'; g.beginPath(); g.ellipse(1.6, 1.2, 1.3, mo, 0, 0, TAU); g.fill(); if (charge) { g.fillStyle = '#8a1a1a'; g.fillRect(1, 1, 1, 2); } g.fillStyle = '#0a0808'; g.fillRect(-1, -2, 1, 2); g.fillRect(1, -2, 1, 2); g.fillStyle = '#ffffff'; g.fillRect(1, -2, 1, 1); }
      // lank hair
      for (let k = 0; k < 3; k++) { const hc = MFX.rope(m, 'hair' + k, x + (1 + (-1.5 + k * 1.5)) * fl, y + nk - 5, 3, 1.6, dt, 100, 0.8); g.restore(); g.save(); g.translate(x, y); g.scale(fl, 1); mRope(g, hc.map(p => ({ x: (p.x - x) * fl, y: p.y - y })), 1, 0.6, '#3a3430', F, false); g.translate(1, nk - 2); }
      g.restore(); g.restore();
      if (crouch) { const k = clamp(m.t / 5, 0, 1); g.globalAlpha = 0.25 + k * 0.5; g.strokeStyle = '#ff3a3a'; g.lineWidth = 1; g.beginPath(); g.arc(x, y - 8, 10 + (1 - k) * 8, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.globalAlpha = 1; }
      break;
    }
    /* ---- Lantern Widow: a street lamp that stands up on four planted legs; the lamp swings on its cable ---- */
    case 'widow': {
      if (m.st === 'lamp') { drawRoadProp(g, { type: 'lamp', x: Math.round(x), y: Math.round(y), seed: m.id, widow: 1 }, t); break; }
      mShadow(g, x, y + 1, 11, 3);
      const un = m.st === 'unfold' ? clamp(m.t / 0.8, 0, 1) : 1, bodyY = y - 9 - 2 * un + Math.sin(ph * 2) * 0.8;
      for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1, f = k % 2 ? 1 : -1; const rx = x + s * (14 + f * 4) * un + (m.vx || 0) * 0.08, ry = y + f * 3; const ft = MFX.foot(m, 'lg' + k, rx, ry, 6, dt, 8, 4); const hx = x + s * 2, hy = bodyY + 1; const [kx, ky] = MFX.ik(hx, hy, ft.x, ft.y - ft.h, 12 * un + 2, 12 * un + 2, s > 0 ? -1 : 1); mLimb(g, [[hx, hy], [kx, ky - 4], [ft.x, ft.y - ft.h]], 1.8, '#1e1e2a', '#3a3a4a', F); if (!F) { g.fillStyle = '#4a4a5a'; g.fillRect(Math.round(kx) - 1, Math.round(ky - 5), 3, 2); g.fillStyle = '#8a8e9a'; g.fillRect(Math.round(ft.x), Math.round(ft.y - ft.h), 1, 1); } }
      mBlob(g, x, bodyY, 5.5, 4.2, 0, '#2e2636', '#1a141e', '#4a405a', F); if (!F) { g.fillStyle = '#3a3040'; g.fillRect(Math.round(x - 3), Math.round(bodyY - 3), 6, 1); g.fillStyle = '#100810'; g.fillRect(Math.round(x - 1), Math.round(bodyY), 3, 4); g.fillStyle = '#e8e0d0'; g.fillRect(Math.round(x - 1), Math.round(bodyY), 1, 2); g.fillRect(Math.round(x + 1), Math.round(bodyY + 3), 1, 1); }
      // the post and the swinging lamp
      const topX = x + fl * 3 * un, topY = bodyY - 20 * un; mLimb(g, [[x, bodyY - 1], [x + fl * 1.5, bodyY - 10 * un], [topX, topY]], 2, '#2a2a36', '#4a4a5a', F);
      const lc = MFX.rope(m, 'lampc', topX + fl * 4, topY, 3, 3 * un + 0.5, dt, 160, 0.92); mRope(g, [{ x: topX, y: topY }].concat(lc), 1, 1, '#2a2a36', F);
      const L = lc[2]; mPoly(g, [[L.x - 4, L.y], [L.x + 4, L.y], [L.x + 3, L.y + 2], [L.x - 3, L.y + 2]], '#3a3a46', F); if (!F) { const fl2 = 0.8 + 0.2 * Math.sin(t * 13 + m.id); g.fillStyle = `rgba(255,216,144,${fl2})`; g.fillRect(Math.round(L.x) - 2, Math.round(L.y) + 2, 5, 5); g.fillStyle = '#fff4d0'; g.fillRect(Math.round(L.x) - 1, Math.round(L.y) + 3, 2, 2); g.globalAlpha = 0.18 * fl2; g.fillStyle = '#ffd890'; g.beginPath(); g.moveTo(L.x - 3, L.y + 6); g.lineTo(L.x - 12, L.y + 26); g.lineTo(L.x + 12, L.y + 26); g.lineTo(L.x + 3, L.y + 6); g.fill(); g.globalAlpha = 1; }
      if (m.st === 'lash') { const k = clamp(m.t / 0.45, 0, 1), Ln = m.t < 0.45 ? 20 * k : 70 * (1 - clamp((m.t - 0.45) / 0.4, 0, 1)) + 10; g.globalAlpha = m.t < 0.45 ? 0.35 : 1; const wob = Math.sin(t * 30) * (m.t < 0.45 ? 0 : 3); mLimb(g, [[x, bodyY], [x + Math.cos(m.la) * Ln * 0.5 - Math.sin(m.la) * wob, bodyY - 4 + Math.sin(m.la) * Ln * 0.5 + Math.cos(m.la) * wob], [x + Math.cos(m.la) * Ln, bodyY + Math.sin(m.la) * Ln]], m.t < 0.45 ? 1 : 2, m.t < 0.45 ? '#ff4a4a' : '#1e1e2a', null, F); g.globalAlpha = 1; }
      break;
    }
    /* ---- Rustjaw: a scrap-metal hound; spine flexes with its gallop, ears and tail-chain whip behind ---- */
    case 'hound': {
      mShadow(g, x, y + 1, 10, 3);
      const running = m.st === 'run' || m.st === 'bite', gait = running ? ph * 2.6 : ph * 0.9, S = 1.35;
      const pitch = MFX.spring(m, 'pitch', running ? Math.sin(gait) * 0.12 : 0, dt, 120, 10);
      g.save(); g.translate(x, y); g.scale(fl * S, S);
      // tail: a short length of chain
      const tc = MFX.rope(m, 'tail', x - 8 * fl * S, y - 10 * S, 5, 2.2 * S, dt, 60, 0.86, Math.PI); mRope(g, tc.map(p => ({ x: (p.x - x) / S * fl, y: (p.y - y) / S })), 1.4, 1, '#8a8e98', F); if (!F) { g.fillStyle = '#c8ccd6'; tc.forEach((p, i) => { if (i % 2) g.fillRect(Math.round((p.x - x) / S * fl), Math.round((p.y - y) / S), 1, 1); }); }
      // legs: gallop pairs, far side darker
      for (const [lx, o, far] of [[-6, 0, 1], [5, 0.9, 1], [-4, 1.6, 0], [7, 2.5, 0]]) { const a = Math.sin(gait + o) * (running ? 0.9 : 0.3), lift = Math.max(0, Math.cos(gait + o)) * (running ? 2.5 : 0.5); const hip = [lx, -7], foot = [lx + Math.sin(a) * 4, -lift]; const [kx, ky] = MFX.ik(hip[0], hip[1], foot[0], foot[1], 4, 4, lx < 0 ? 1 : -1); mLimb(g, [hip, [kx, ky], foot], 1.6, far ? '#4a4e58' : '#7a7e88', null, F); }
      g.rotate(pitch);
      // body plates
      mPoly(g, [[-9, -12], [7, -13], [8, -7], [-9, -6]], '#5a3a2a', F); if (!F) { g.fillStyle = '#8a5a3a'; g.fillRect(-7, -13, 6, 3); g.fillRect(0, -14, 6, 3); g.fillStyle = '#b87a4a'; g.fillRect(-6, -13, 2, 1); g.fillRect(2, -14, 3, 1); g.fillStyle = '#3a2418'; g.fillRect(-9, -7, 17, 1); g.fillStyle = '#c8ccd6'; for (const rx2 of [-8, -3, 2, 6]) g.fillRect(rx2, -10, 1, 1); g.fillStyle = '#6a3a1a'; g.fillRect(-4, -9, 2, 1); g.fillRect(3, -8, 3, 1); }
      // exposed core
      g.fillStyle = '#2a1a14'; g.fillRect(-2, -9, 4, 2); g.fillStyle = Math.sin(t * 8) > 0 ? '#4af0ff' : '#2a8ab0'; g.fillRect(-1, -9, 2, 1);
      // head and the hinged jaw
      const jaw = MFX.spring(m, 'jaw', m.st === 'bite' ? 3.5 : 1 + Math.abs(Math.sin(t * 3)) * 0.5, dt, 300, 14);
      mPoly(g, [[6, -15], [13, -14], [14, -10], [6, -9]], '#6a6e78', F); mPoly(g, [[7, -10 + jaw * 0.2], [14, -10 + jaw], [13, -8 + jaw], [7, -8]], '#4a4e58', F);
      if (!F) { g.fillStyle = '#e8e8ec'; for (let k = 0; k < 3; k++) { g.fillRect(8 + k * 2, -10, 1, 1); g.fillRect(8 + k * 2, -10 + jaw, 1, 1); } g.fillStyle = '#fff4c8'; mGlowDot(g, 11.5, -12.5, 0.9, '#ffd04a', 0.35); }
      // ears: loose sheet-metal flaps
      const ear = MFX.spring(m, 'ear', running ? -0.6 + Math.sin(gait * 2) * 0.3 : 0.2, dt, 90, 6); g.save(); g.translate(7, -15); g.rotate(-0.9 + ear); mPoly(g, [[0, 0], [-4, -1], [-1, 2]], '#8a5a3a', F); g.restore();
      g.restore(); break;
    }
    /* ---- Wailer: a drowned ghost; long hair and the hem of its dress stream behind it like water ---- */
    case 'wailer': {
      const z = m.z || 10, inh = m.st === 'inhale' ? clamp(m.t / 0.9, 0, 1) : 0, scr = m.st === 'scream';
      mShadow(g, x, y + 1, 8, 2.5, 0.2);
      const top = y - z - 22 - inh * 4, drift = MFX.spring(m, 'drift', -(m.vx || 0) * 0.06, dt, 30, 4);
      g.globalAlpha = 0.9;
      // trailing hem: many ropes, weightless and slow
      for (let k = 0; k < 7; k++) { const ax = x - 7 + k * 2.3, ay = top + 10 + Math.abs(k - 3) * 0.6; const c = MFX.rope(m, 'hem' + k, ax, ay, 5, 2.8 + Math.sin(t * 2 + k) * 0.3, dt, 22, 0.94); c[4].x += Math.sin(t * 3 + k) * 0.4 + drift * 0.3; mRope(g, c, 3.2, 0.6, k % 2 ? '#a8ccd6' : '#c4e2ea', F, false); }
      mPoly(g, [[x - 6, top + 6], [x, top - 2], [x + 6, top + 6], [x + 7, top + 14], [x - 7, top + 14]], '#b8d8e0', F, false);
      mBlob(g, x, top + 6, 4.6, 6 + inh * 3, 0, '#e0f4f8', '#9ac0cc', '#ffffff', F);
      g.globalAlpha = 1;
      // hair
      for (let k = 0; k < 5; k++) { const c = MFX.rope(m, 'hr' + k, x - 4 + k * 2, top + 1, 6, 2.4, dt, 30, 0.93); c[5].x += drift + Math.sin(t * 2.4 + k) * 0.5; mRope(g, c, 1.4, 0.6, '#1a242a', F, false); }
      if (!F) { g.fillStyle = '#05080c'; g.fillRect(Math.round(x - 3), Math.round(top + 3), 2, Math.round(4 + inh * 2)); g.fillRect(Math.round(x + 1), Math.round(top + 3), 2, Math.round(4 + inh * 2)); const mo = scr ? 8 : 3 + inh * 3; g.beginPath(); g.ellipse(x, top + 11 + inh * 2, 1.5 + (scr ? 1.5 : inh), mo / 2, 0, 0, TAU); g.fill(); if (scr) { g.strokeStyle = 'rgba(122,244,255,0.6)'; g.lineWidth = 1; for (let k = 1; k <= 2; k++) { g.beginPath(); g.ellipse(x, top + 11, 4 * k + (t * 30 % 4), 3 * k, 0, 0, TAU); g.stroke(); } } }
      break;
    }
    /* ---- Burrower: a ringed worm that bursts from the snow; segments ripple on springs ---- */
    case 'burrower': {
      if (m.st === 'under' || m.st === 'rumble') {
        const r = m.st === 'rumble' ? 10 + m.t * 10 : 7; g.fillStyle = 'rgba(140,130,150,0.5)'; g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = '#eef2fa'; g.beginPath(); g.ellipse(x, y - 1, r * 0.8, r * 0.32, 0, 0, TAU); g.fill();
        g.strokeStyle = '#5a4a44'; g.lineWidth = 1; for (let k = 0; k < (m.st === 'rumble' ? 7 : 3); k++) { const a = k * 2.1 + Math.floor(t * (m.st === 'rumble' ? 16 : 4)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.45); g.stroke(); }
        if (m.st === 'rumble' && Math.random() < 0.3 && m.M) m.M.spawnParticle(x + rand(-r, r), y, { vx: rand(-30, 30), vy: rand(-60, -20), life: 0.5, size: 1, col: '#eef2fa', grav: 200 });
        break;
      }
      const z = m.z || 0, H = 28 * z;
      g.fillStyle = '#100a10'; g.beginPath(); g.ellipse(x, y, 15, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#e8eef8'; g.beginPath(); g.ellipse(x, y + 2, 16, 4, 0, 0, Math.PI); g.fill();
      for (let k = 0; k < 6; k++) { const sy = y - (k / 6) * H, w = 9.5 - k * 0.6, sw = MFX.spring(m, 'bw' + k, Math.sin(t * 3 + k * 0.8) * 2.2 * z * (1 + k * 0.15), dt, 60 - k * 6, 5); mBlob(g, x + sw, sy - 3, w, 4.2, 0, k % 2 ? '#8a4e76' : '#7a3e66', '#4a2a42', '#b47aa0', F); if (!F) { g.fillStyle = '#3a2a3a'; g.fillRect(Math.round(x + sw - w + 1), Math.round(sy - 4), 3, 2); g.fillRect(Math.round(x + sw + w - 4), Math.round(sy - 4), 3, 2); g.fillStyle = '#e8d8e0'; g.fillRect(Math.round(x + sw - 1), Math.round(sy - 7), 2, 1); } }
      const snap = MFX.spring(m, 'snap', Math.abs(Math.sin(t * 7)), dt, 240, 8), sw0 = MFX.spring(m, 'bw5', 0, 0, 60, 5); const hy = y - H - 6, open = 4 + snap * 5 * z;
      mBlob(g, x + sw0, hy, 11.5, 7.5, 0, '#6a2e56', '#3a1630', '#9a5a86', F); g.fillStyle = '#2a0a14'; g.beginPath(); g.ellipse(x + sw0, hy, 8, open * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = '#7a0a2a'; g.beginPath(); g.ellipse(x + sw0, hy + 1, 4, open * 0.3, 0, 0, TAU); g.fill();
      g.fillStyle = '#f0e8dc'; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.fillRect(Math.round(x + sw0 + Math.cos(a) * 8), Math.round(hy + Math.sin(a) * open * 0.6), 1, 2); }
      break;
    }
  }
  if (F && m.type !== 'widow') { g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - m.h / 2, m.r + 2, m.h / 2 + 2, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
};

/* ================= HE: the antlered giant, with a coat that actually trails and lights that sag ================= */
const _drawPursuerOld = drawPursuer;
drawPursuer = function (g, B, t) {
  if (B.st === 'gone') return; const dt = MFX.dt(B, t), x = B.x, y = B.y, z = B.z || 0, F = B.flash > 0, fl = Math.cos(B.ang) < 0 ? -1 : 1, C = c => F ? '#ffffff' : c;
  const gait = B.st === 'chase' ? B.ph * (2 + B.spd / 70) : B.ph * 0.8;
  const sh = clamp(1 - z / 500, 0.2, 1); mShadow(g, x, y + 2, 58 * sh, 16 * sh, 0.45 * sh);
  const yy = y - z, rear = B.st === 'roar' ? Math.sin(clamp(B.t / 0.4, 0, 1) * Math.PI) * 14 : 0, sw = B.st === 'swipe' ? clamp(B.t / 0.38, 0, 1) : 0;
  const breath = Math.sin(t * (B.st === 'chase' ? 6 : 2)) * 1.5, bodyY = -58 - Math.sin(gait * 2) * 3 - rear + breath * 0.3;
  const sag = MFX.spring(B, 'sag', Math.sin(gait * 2) * 4, dt, 40, 4);
  // coat strips first (world-space ropes behind the body)
  for (let k = 0; k < 8; k++) { const ax = x + (-32 + k * 3) * fl, ay = yy + bodyY - 6 + k * 2; const c = MFX.rope(B, 'coat' + k, ax, ay, 6, 6 + (k % 3), dt, 260, 0.9, fl > 0 ? Math.PI * 0.85 : Math.PI * 0.15); mRope(g, c, 3.4, 1.2, k % 2 ? '#1a1422' : '#251c30', F); }
  g.save(); g.translate(x, yy); g.scale(fl, 1);
  // back legs that plant
  for (let k = 0; k < 4; k++) { const side = k % 2 ? 1 : -1, o = k < 2 ? 0 : Math.PI, ph = gait + o + (side > 0 ? 0.5 : 0); const fx = -28 + (k < 2 ? -10 : 8) + Math.sin(ph) * 22, lift = Math.max(0, Math.cos(ph)) * 10; const hipx = -18 + (k < 2 ? -8 : 4), hipy = bodyY + 8; const [kx, ky] = MFX.ik(hipx, hipy, fx, side * 6 - lift, 30, 34, 1); mLimb(g, [[hipx, hipy], [kx - 8, ky], [fx, side * 6 - lift]], k % 2 ? 3.6 : 4.2, k % 2 ? '#120e16' : '#1e1826', '#3a3046', F); g.fillStyle = C('#d8d0c0'); g.fillRect(Math.round(kx - 9), Math.round(ky - 1), 3, 3); mLimb(g, [[fx, side * 6 - lift], [fx + 4, side * 6 - lift + 1]], 1.6, '#d8d0c0', null, F); }
  // torso: ribcage over a sunken belly that breathes
  mBlob(g, -12, bodyY + sag * 0.2, 31 + breath * 0.4, 13.5, -0.18, '#2a2236', '#120e18', '#3e3452', F);
  const beat = 0.6 + 0.4 * Math.abs(Math.sin(t * (B.st === 'chase' ? 7 : 3)));
  if (!F) { g.fillStyle = `rgba(255,90,42,${beat})`; g.beginPath(); g.ellipse(-6, bodyY + 2, 7, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd08a'; g.fillRect(-8, bodyY + 1, 3, 2); }
  g.strokeStyle = C('#d8d0c0'); g.lineWidth = 1.6; for (let k = 0; k < 7; k++) { const rx = -24 + k * 5; g.beginPath(); g.moveTo(rx, bodyY - 9); g.quadraticCurveTo(rx + 3 + breath * 0.3, bodyY + 4, rx + 1, bodyY + 10 + breath * 0.2); g.stroke(); }
  g.fillStyle = C('#e8e0d0'); for (let k = 0; k < 9; k++) g.fillRect(-38 + k * 5, bodyY - 13 + Math.abs(k - 4), 2, 3);
  // arms
  for (const side of [-1, 1]) { const ph = gait + (side > 0 ? Math.PI : 0); const reach = sw ? lerp(0, 34, sw) : 0; const sx = 8, sy = bodyY - 4 + side * 2; const hxT = 36 + Math.sin(ph) * 14 + reach, hyT = side * 5 - Math.max(0, Math.cos(ph)) * 8 - reach * 0.8; const hx = MFX.spring(B, 'ah' + side, hxT, dt, 90, 9), hy = MFX.spring(B, 'av' + side, hyT, dt, 90, 9); const [ex, ey] = MFX.ik(sx, sy, hx, hy, 30, 30, -1); mLimb(g, [[sx, sy], [ex, ey], [hx, hy]], side > 0 ? 4 : 4.6, side > 0 ? '#1a1422' : '#241c2e', '#3e3452', F); for (let c = 0; c < 3; c++) mLimb(g, [[hx, hy], [hx + 9 + c * 2, hy - 3 + c * 3], [hx + 13 + c * 3, hy + 2 + c * 3]], 1.4, '#ece4d4', null, F); }
  // neck + skull
  const nod = MFX.spring(B, 'nod', Math.sin(gait * 2 + 1) * 3 - rear * 0.5, dt, 50, 5); const hx = 34, hy = bodyY - 26 + nod;
  mLimb(g, [[10, bodyY - 6], [22, bodyY - 18], [hx - 4, hy + 4]], 6.5, '#1e1826', '#3a3046', F); g.fillStyle = C('#d8d0c0'); for (let k = 0; k < 4; k++) g.fillRect(12 + k * 5, Math.round(bodyY - 9 - k * 4), 2, 2);
  mPoly(g, [[hx - 8, hy - 6], [hx + 8, hy - 5], [hx + 18, hy + 1], [hx + 16, hy + 4], [hx + 4, hy + 6], [hx - 7, hy + 4]], '#ece4d4', F);
  if (!F) { g.fillStyle = '#b8b0a0'; g.fillRect(hx + 4, hy + 2, 12, 1); g.fillRect(hx - 6, hy - 4, 6, 1); }
  const jaw = MFX.spring(B, 'jaw', B.st === 'roar' || B.st === 'swipe' ? 8 : 2 + Math.sin(t * 4), dt, 200, 10); mPoly(g, [[hx - 2, hy + 4], [hx + 15, hy + 4 + jaw], [hx + 12, hy + 6 + jaw], [hx - 3, hy + 7]], '#d8d0c0', F);
  if (!F) { g.fillStyle = '#0a0610'; g.beginPath(); g.ellipse(hx + 1, hy - 1, 3, 3, 0, 0, TAU); g.fill(); mGlowDot(g, hx + 1, hy - 1, 1, '#ffffff', 0.4); g.fillStyle = '#3a3040'; g.fillRect(hx + 13, hy, 2, 1); }
  // antlers
  const bulbs = []; const sway = MFX.spring(B, 'ant', -(B.vx || 0) * 0.004 * fl + Math.sin(gait * 2) * 0.03, dt, 30, 3);
  for (const s of [-1, 1]) {
    const bx = hx - 4 + s * 3, by = hy - 6; const pts = [[bx, by], [bx - 6 + sway * 10, by - 14], [bx - 4 + sway * 20, by - 28], [bx - 12 + sway * 28, by - 40]]; mLimb(g, pts, 2.6, s > 0 ? '#d0c8b8' : '#aaa292', null, F);
    for (const [i, L, a] of [[1, 10, -0.9], [2, 12, 0.7], [2, 9, -1.6], [3, 8, 0.3]]) { const [px, py] = pts[i]; const ex = px + Math.cos(a - 1.57) * L * (s > 0 ? 1 : 0.85), ey = py + Math.sin(a - 1.57) * L; mLimb(g, [[px, py], [ex, ey]], 1.5, '#d0c8b8', null, F); bulbs.push([ex, ey]); }
    for (let k = 0; k < 3; k++) { const [px, py] = pts[k + 1]; bulbs.push([px + 2, py + 3]); }
  }
  // the light string sags between tips like a real cable
  g.strokeStyle = '#2a3a2a'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < bulbs.length; i++) { const [ax, ay] = bulbs[i - 1], [bx2, by2] = bulbs[i]; if (i === 1) g.moveTo(ax, ay + 2); g.quadraticCurveTo((ax + bx2) / 2, Math.max(ay, by2) + 6 + Math.sin(t * 3 + i) * 1.5, bx2, by2 + 2); } g.stroke();
  const cols = ['#ff3a3a', '#5aff6a', '#ffd04a', '#4ab0ff']; bulbs.forEach(([bx2, by2], i) => { const on = Math.sin(t * 5 + i * 1.7) > -0.3 && (i * 7) % 5 !== 0; g.fillStyle = on ? cols[i % 4] : '#3a3a3a'; g.fillRect(Math.round(bx2) - 1, Math.round(by2) + 1, 2, 3); if (on) { g.globalAlpha = 0.25; g.beginPath(); g.arc(bx2, by2 + 2.5, 3, 0, TAU); g.fill(); g.globalAlpha = 1; } });
  g.restore();
  B._bulbs = bulbs.map(([bx2, by2]) => [x + bx2 * fl, yy + by2]); B._eye = [x + hx * fl, yy + hy - 1]; B._heart = [x - 6 * fl, yy + bodyY + 2];
};

/* ================= DROPSHIP HEIST guards ================= */
drawHeistMob = function (g, m, t) {
  const dt = MFX.dt(m, t), x = m.x, y = m.y, F = m.flash > 0, fl = Math.cos(m.ang) < 0 ? -1 : 1, sp = Math.hypot(m.vx || 0, m.vy || 0), C = c => F ? '#ffffff' : c;
  const laser = (ox, oy, len, col) => { g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 40); g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(m.ang) * len, oy + Math.sin(m.ang) * len); g.stroke(); g.globalAlpha = 1; };
  const aimA = m.ang, aimDx = Math.cos(aimA), aimDy = Math.sin(aimA);
  switch (m.type) {
    /* ---- Sentry: a lanky security android; plates shift as it walks, antenna whips, rifle recoils on a spring ---- */
    case 'sentry': {
      mShadow(g, x, y + 1, 6.5, 2.2); const walk = sp > 10 ? Math.sin(m.ph * 3) : 0, bob = Math.abs(walk) * 0.8;
      const rec = MFX.spring(m, 'rec', m.st === 'burst' ? -2.5 * Math.abs(Math.sin(t * 40)) : 0, dt, 400, 18), tilt = MFX.spring(m, 'tilt', clamp((m.vx || 0) / 300, -0.15, 0.15), dt, 80, 9);
      // antenna (world rope)
      const ac = MFX.rope(m, 'ant', x - 2 * fl, y - 23 - bob, 4, 2, dt, -40, 0.85, -Math.PI / 2); mRope(g, ac, 1, 0.6, '#5a5e6a', F, false); if (!F) { g.fillStyle = Math.sin(t * 6 + m.id) > 0 ? '#ff3a3a' : '#5a1a1a'; g.fillRect(Math.round(ac[3].x), Math.round(ac[3].y), 1, 1); }
      g.save(); g.translate(x, y); g.scale(fl, 1);
      for (const s of [-1, 1]) { const st = walk * s; const ft = [s * 1.8 + st * 2.4, 0]; const [kx, ky] = MFX.ik(s * 1.8, -9 - bob, ft[0], ft[1], 5, 5, -1); mLimb(g, [[s * 1.8, -9 - bob], [kx, ky], ft], 2, s > 0 ? '#4a4e5a' : '#3a3e48', '#6a6e7a', F); mPoly(g, [[ft[0] - 1.5, -1], [ft[0] + 2.5, -1], [ft[0] + 2.5, 0.8], [ft[0] - 1.5, 0.8]], '#1e2028', F); }
      g.rotate(tilt);
      // backpack + torso plates
      mPoly(g, [[-6, -17 - bob], [-3, -17 - bob], [-3, -10 - bob], [-6, -10 - bob]], '#4a4e5a', F);
      mPoly(g, [[-4, -17 - bob], [4, -17 - bob], [4.5, -9 - bob], [-4, -9 - bob]], '#d8dce6', F); if (!F) { g.fillStyle = '#ffb347'; g.fillRect(-4, Math.round(-13 - bob), 8, 1); g.fillStyle = '#a8acb8'; g.fillRect(-4, Math.round(-10 - bob), 8, 1); g.fillStyle = '#f4f6fa'; g.fillRect(-3, Math.round(-16 - bob), 3, 1); g.fillStyle = '#5a5e6a'; g.fillRect(-1, Math.round(-15 - bob), 2, 2); }
      // head + visor
      mPoly(g, [[-3, -23 - bob], [3, -23 - bob], [3.5, -17 - bob], [-3, -17 - bob]], '#eef0f6', F); g.fillStyle = '#12141a'; g.fillRect(-2, Math.round(-21 - bob), 6, 2); g.fillStyle = m.st === 'aim' || m.st === 'burst' ? '#ff3a3a' : '#ff8a5a'; g.fillRect(0, Math.round(-21 - bob), 3, 1); if (!F && (m.st === 'aim' || m.st === 'burst')) mGlowDot(g, 2, -20.5 - bob, 0.6, '#ff3a3a', 0.35);
      // arms holding the rifle along the aim line
      const ga = Math.atan2(aimDy, Math.abs(aimDx)); g.save(); g.translate(1 + rec * 0.6, -14 - bob); g.rotate(ga); mLimb(g, [[-3, 0], [2, 1], [5, 0]], 1.6, '#c8ccd6', null, F); mPoly(g, [[0 + rec, -1.5], [10 + rec, -1.5], [10 + rec, 0.5], [0 + rec, 0.8]], '#3a3e48', F); if (!F) { g.fillStyle = '#1a1c24'; g.fillRect(Math.round(8 + rec), -1, 3, 1); g.fillStyle = '#ffb347'; g.fillRect(Math.round(3 + rec), -1, 2, 1); } if (m.st === 'burst' && Math.sin(t * 40) > 0.3) { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(12, -0.5, 1.8, 0, TAU); g.fill(); } g.restore();
      g.restore(); if (m.st === 'aim') laser(x + aimDx * 8, y - 14, 150, '#ff3a3a'); break;
    }
    /* ---- Drone: a hovering sphere on twin rotors; it tilts into its motion and wobbles back on a spring ---- */
    case 'drone': {
      const z = m.z || 13; mShadow(g, x, y + 1, 5, 2, 0.2);
      const tx = MFX.spring(m, 'tx', clamp((m.vx || 0) / 160, -0.5, 0.5), dt, 60, 5), bobS = MFX.spring(m, 'bob', Math.sin(t * 4 + m.id) * 1.5, dt, 50, 4); const yy = y - z + bobS;
      g.save(); g.translate(x, yy); g.rotate(tx);
      for (const s of [-1, 1]) { mLimb(g, [[0, -1], [s * 7, -3]], 1.4, '#4a4e5a', null, F); const sp2 = t * 40 + s; g.globalAlpha = 0.45; g.fillStyle = '#c8d0e6'; g.beginPath(); g.ellipse(s * 7, -4, 5 * Math.abs(Math.cos(sp2)) + 1, 1, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = C('#2a2c36'); g.fillRect(s * 7 - 1, -4, 2, 2); }
      mBlob(g, 0, 0, 5, 4.4, 0, '#4a4e5a', '#22242c', '#8a8e9a', F); if (!F) { g.fillStyle = '#ffb347'; g.fillRect(-5, 1, 10, 1); }
      const eye = m.st === 'aim' ? '#ffffff' : '#ff3a3a'; g.fillStyle = '#0a0a10'; g.beginPath(); g.arc(Math.cos(m.ang) * 2, Math.sin(m.ang) * 1, 2, 0, TAU); g.fill(); g.fillStyle = eye; mGlowDot(g, Math.cos(m.ang) * 2.2, Math.sin(m.ang) * 1.1, 0.9, eye, 0.4);
      g.restore();
      // a dangling sensor cable
      const dc = MFX.rope(m, 'cab', x, yy + 4, 3, 2, dt, 120, 0.85); mRope(g, dc, 1, 0.6, '#5a5e6a', F, false);
      if (m.st === 'aim') laser(x, yy, 120, '#ff3a6a');
      break;
    }
    /* ---- Enforcer: a riot mech; every footfall shakes its frame, the shield arm lags, a tabard flaps ---- */
    case 'enforcer': {
      mShadow(g, x, y + 2, 13, 4.2); const walk = sp > 8 ? Math.sin(m.ph * 2) : 0;
      const sq = MFX.spring(m, 'sq', m.st === 'stomp' ? Math.sin(clamp(m.t / 0.5, 0, 1) * Math.PI) * 4 : Math.abs(walk) * 1.4, dt, 220, 12);
      const shield = MFX.spring(m, 'shd', walk * 1.5 + (m.st === 'blast' ? -2 : 0), dt, 70, 7);
      g.save(); g.translate(x, y); g.scale(fl, 1);
      for (const s of [-1, 1]) { const st = walk * s; const ft = [s * 4 + st * 3, 0]; const [kx, ky] = MFX.ik(s * 4, -11, ft[0], ft[1] - Math.max(0, st) * 1.5, 6, 6, -1); mLimb(g, [[s * 4, -11], [kx, ky], [ft[0], ft[1] - Math.max(0, st) * 1.5]], 4, s > 0 ? '#3a3c46' : '#2a2c34', '#5a5e6a', F); mPoly(g, [[ft[0] - 3.5, -1.5], [ft[0] + 4, -1.5], [ft[0] + 4.5, 1], [ft[0] - 3.5, 1]], '#1a1c22', F); }
      // tabard flaps
      const tb = MFX.rope(m, 'tab', x + 0, y - 12 + sq * 0.4, 3, 2.6, dt, 160, 0.82); mRope(g, tb.map(p => ({ x: (p.x - x) * fl, y: p.y - y })), 4, 3, '#8a2a2a', F);
      // armored body
      mPoly(g, [[-10, -27 + sq], [7, -27 + sq], [8, -11 + sq * 0.3], [-9, -11 + sq * 0.3]], '#5a5e6a', F); if (!F) { g.fillStyle = '#6e7280'; g.fillRect(-9, Math.round(-27 + sq), 16, 2); g.fillStyle = '#ffd04a'; for (let k = -9; k < 7; k += 4) g.fillRect(k, Math.round(-13 + sq * 0.3), 2, 2); g.fillStyle = '#3a3e48'; g.fillRect(-9, Math.round(-19 + sq * 0.6), 16, 1); g.fillStyle = '#8a8e9a'; g.fillRect(-7, Math.round(-25 + sq), 2, 2); g.fillRect(3, Math.round(-25 + sq), 2, 2); }
      // shoulder lamp + helmet
      mPoly(g, [[-5, -32 + sq], [4, -32 + sq], [4, -26 + sq], [-5, -26 + sq]], '#3a3e48', F); g.fillStyle = '#ff3a3a'; g.fillRect(-1, Math.round(-30 + sq), 5, 1); if (!F) mGlowDot(g, 3, -29.5 + sq, 0.7, '#ff3a3a', 0.4);
      // shotgun arm
      mLimb(g, [[2, -20 + sq], [8, -17 + sq], [12, -17 + sq]], 3, '#4a4e5a', '#6e7280', F); mPoly(g, [[9, -19 + sq], [17, -19 + sq], [17, -16 + sq], [9, -16 + sq]], '#2a2c34', F);
      // shield, swinging a beat behind the body
      const glow = m.st === 'blast' ? 0.5 + 0.5 * Math.sin(t * 30) : 0.35; g.save(); g.translate(11, -17 + sq + shield * 0.5); g.rotate(shield * 0.04); mPoly(g, [[-2, -11], [3, -11], [3, 11], [-2, 11]], '#3a4a6a', F); if (!F) { g.fillStyle = `rgba(122,200,255,${glow})`; g.fillRect(-1, -10, 3, 20); g.fillStyle = '#c8e8ff'; g.fillRect(-1, -10, 1, 4); g.fillStyle = '#ffd04a'; g.fillRect(-2, -1, 5, 1); } g.restore();
      g.restore();
      if (m.st === 'blast' && m.t < 0.65) { g.globalAlpha = 0.22 + 0.22 * Math.sin(t * 30); g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(x, y - 14); g.arc(x, y - 14, 110, m.ang - 0.28, m.ang + 0.28); g.fill(); g.globalAlpha = 1; }
      break;
    }
    /* ---- Turret: a ceiling-drop gun pod; the barrels kick back on a spring and smoke ---- */
    case 'turret': {
      mShadow(g, x, y + 1, 8, 3);
      mPoly(g, [[-7, -7], [7, -7], [8, 0], [-8, 0]], '#2a2c34', F); if (!F) { g.fillStyle = '#3a3e48'; g.fillRect(-7, -7, 14, 2); g.fillStyle = '#ffb347'; for (let k = -7; k < 7; k += 3) g.fillRect(k, -2, 2, 1); }
      const kick = MFX.spring(m, 'kick', m.st === 'burst' ? -3 * Math.abs(Math.sin(t * 30)) : 0, dt, 500, 20);
      g.save(); g.translate(x, y - 11); g.rotate(m.ang); mBlob(g, 0, 0, 5.5, 4.5, 0, '#6a6e7a', '#3a3e48', '#9a9eaa', F); mPoly(g, [[3 + kick, -3.5], [12 + kick, -3.5], [12 + kick, -1.5], [3 + kick, -1.5]], '#1a1c22', F); mPoly(g, [[3 + kick, 1.5], [12 + kick, 1.5], [12 + kick, 3.5], [3 + kick, 3.5]], '#1a1c22', F);
      const eye = m.st === 'aim' ? '#ffffff' : '#ff3a3a'; g.fillStyle = eye; mGlowDot(g, -1, 0, 1, eye, 0.4); g.restore();
      if (m.st === 'burst' && Math.random() < 0.3 && m.M) m.M.spawnParticle(x + Math.cos(m.ang) * 12, y - 11 + Math.sin(m.ang) * 12, { vx: rand(-10, 10), vy: -20, life: 0.6, size: 2, col: '#6a6e7a', type: 'smoke', drag: 2 });
      if (m.st === 'aim') laser(x, y - 11, 180, '#ff3a3a');
      break;
    }
  }
  if (F) { g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - (m.h || 16) / 2 - (m.z || 0), (m.r || 6) + 2, (m.h || 16) / 2 + 2, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
};
