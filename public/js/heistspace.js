'use strict';
/* ===================== VOIDCREW — DROPSHIP HEIST: outside =====================
   The DSV-9 Cerberus drifting over a gas giant, your little shuttle, the debris field,
   patrol drones with searchlights, and six airlocks — most of them with someone inside.          */
const SP = { HX0: -1260, HX1: 1260, HY: 300, start: { x: -5300, y: -1050 }, top: 138, acc: 95 };
const SPACE_PORT = p => ({ x: lerp(-1030, 930, p.fx), y: p.side * (SP.HY + 26) });
const SPACE_DOCK = p => { const q = SPACE_PORT(p); return { x: q.x, y: q.y + p.side * 26 }; };

const HullArt = {
  c: null,
  build(ports) {
    if (this.c) return this.c; const W = 2640, H = 800, ox = 1320, oy = 400; const [c, g] = mkCanvas(W, H); const R = mkRng(99);
    const X = x => x + ox, Y = y => y + oy; const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.fill(); };
    const shape = s => [[-1220, -270 * s], [-1060, -300 * s], [880, -300 * s], [1120, -170 * s], [1250, -40 * s], [1250, 40 * s], [1120, 170 * s], [880, 300 * s], [-1060, 300 * s], [-1220, 270 * s]];
    // engine block
    for (const ey of [-190, 0, 190]) { poly([[-1300, ey - 70], [-1200, ey - 80], [-1200, ey + 80], [-1300, ey + 70]], '#2a2e3a'); poly([[-1310, ey - 52], [-1290, ey - 58], [-1290, ey + 58], [-1310, ey + 52]], '#14161c'); }
    poly(shape(1.02), '#1a1c24'); poly(shape(1), '#4a5266');
    // panel grid + plating variation
    g.save(); g.beginPath(); shape(1).forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.clip();
    for (let x = -1260; x < 1260; x += 48) for (let y = -300; y < 300; y += 40) { const v = R(); g.fillStyle = v < 0.2 ? '#525a70' : v < 0.35 ? '#444c60' : v < 0.4 ? '#3a4254' : '#4a5266'; g.fillRect(X(x) + 1, Y(y) + 1, 46, 38); if (R() < 0.08) { g.fillStyle = '#2a2e3a'; g.fillRect(X(x) + 6, Y(y) + 8, 34, 4); } if (R() < 0.05) { g.fillStyle = '#6a3a2a'; g.fillRect(X(x) + R() * 30, Y(y) + R() * 30, 8, 5); } }
    g.fillStyle = '#353b4c'; for (let x = -1260; x < 1260; x += 48) g.fillRect(X(x), Y(-300), 1, 600); for (let y = -300; y < 300; y += 40) g.fillRect(X(-1260), Y(y), 2520, 1);
    // hazard stripes, side armor bands, the spine with cargo
    for (const sy of [-1, 1]) { g.fillStyle = '#2e3444'; g.fillRect(X(-1060), Y(sy * 300 - (sy > 0 ? 34 : 0)), 1940, 34); for (let x = -1060; x < 880; x += 22) { g.fillStyle = '#c8a024'; g.fillRect(X(x), Y(sy * 300 - (sy > 0 ? 6 : 0)), 10, 6); } }
    g.fillStyle = '#5a6478'; g.fillRect(X(-1000), Y(-64), 1840, 128); g.fillStyle = '#6a7488'; g.fillRect(X(-1000), Y(-64), 1840, 6); g.fillStyle = '#3a4254'; g.fillRect(X(-1000), Y(58), 1840, 6);
    for (let x = -950; x < 760; x += 70) { if (R() < 0.25) continue; const col = pick(['#c86a2a', '#2a6ac8', '#5a8a3a', '#8a8a92', '#a83a3a']); for (const yy of [-50, 6]) { if (R() < 0.3) continue; g.fillStyle = shade(col, -0.3); g.fillRect(X(x), Y(yy), 60, 44); g.fillStyle = col; g.fillRect(X(x) + 2, Y(yy) + 2, 56, 40); g.fillStyle = shade(col, -0.15); for (let k = 6; k < 56; k += 6) g.fillRect(X(x) + 2 + k, Y(yy) + 2, 1, 40); } }
    // window strips
    for (const sy of [-1, 1]) for (let x = -1000; x < 850; x += 11) { if (R() < 0.12) continue; g.fillStyle = R() < 0.55 ? '#ffe0a0' : '#2a3040'; g.fillRect(X(x), Y(sy * 230) - 2, 6, 4); }
    for (const sy of [-1, 1]) for (let x = -900; x < 800; x += 9) { if (R() < 0.4) continue; g.fillStyle = R() < 0.5 ? '#9ad8ff' : '#2a3040'; g.fillRect(X(x), Y(sy * 150) - 1, 4, 3); }
    // bridge
    g.fillStyle = '#2a3446'; g.beginPath(); g.ellipse(X(1020), Y(0), 120, 90, 0, 0, TAU); g.fill(); g.fillStyle = '#4ab0d8'; g.beginPath(); g.ellipse(X(1030), Y(0), 96, 66, 0, 0, TAU); g.fill(); g.fillStyle = '#9ae8ff'; g.beginPath(); g.ellipse(X(1000), Y(-22), 50, 18, -0.2, 0, TAU); g.fill(); g.strokeStyle = '#1a2230'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(X(940), Y(k * 26)); g.lineTo(X(1120), Y(k * 26)); g.stroke(); }
    // radar + antenna arrays + the reactor vent stack + the vault (armored dome amidships)
    g.fillStyle = '#6a7488'; g.beginPath(); g.arc(X(640), Y(-150), 46, 0, TAU); g.fill(); g.fillStyle = '#8a94a8'; g.beginPath(); g.arc(X(640), Y(-150), 36, 0, TAU); g.fill(); g.fillStyle = '#3a4254'; g.beginPath(); g.arc(X(640), Y(-150), 8, 0, TAU); g.fill();
    g.strokeStyle = '#8a94a8'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(X(-500 + k * 40), Y(110)); g.lineTo(X(-500 + k * 40), Y(180)); g.stroke(); g.fillStyle = '#c8d0e0'; g.fillRect(X(-504 + k * 40), Y(176), 8, 4); }
    g.fillStyle = '#3a3e50'; g.beginPath(); g.arc(X(360), Y(130), 70, 0, TAU); g.fill(); g.fillStyle = '#4a4e62'; g.beginPath(); g.arc(X(360), Y(130), 58, 0, TAU); g.fill(); g.strokeStyle = '#c8a024'; g.lineWidth = 3; g.beginPath(); g.arc(X(360), Y(130), 50, 0, TAU); g.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.fillStyle = '#2a2e3a'; g.fillRect(X(360 + Math.cos(a) * 40) - 4, Y(130 + Math.sin(a) * 40) - 4, 8, 8); }
    for (let k = 0; k < 4; k++) { g.fillStyle = '#2a2e3a'; g.fillRect(X(-800 + k * 60), Y(-170), 40, 70); g.fillStyle = '#4a3a2a'; for (let q = 0; q < 70; q += 7) g.fillRect(X(-800 + k * 60) + 2, Y(-170) + q, 36, 2); }
    g.restore();
    // docking collars
    for (const p of ports) { const q = SPACE_PORT(p); g.fillStyle = '#1a1c24'; g.fillRect(X(q.x) - 24, Y(q.y) - 22, 48, 44); g.fillStyle = '#5a6478'; g.fillRect(X(q.x) - 22, Y(q.y) - 20, 44, 40); g.fillStyle = '#3a4254'; g.fillRect(X(q.x) - 14, Y(q.y) + p.side * 10 - 6, 28, 12); g.fillStyle = '#c8a024'; for (let k = -22; k < 22; k += 8) g.fillRect(X(q.x) + k, Y(q.y) + p.side * 18 - 2, 4, 4); g.fillStyle = '#2a3040'; g.fillRect(X(q.x) - 18, Y(q.y) - p.side * 12 - 3, 36, 6); }
    g.fillStyle = '#c8ccd8'; g.font = 'bold 34px monospace'; g.fillText('DSV-9  CERBERUS', X(-760), Y(-250) + 12); g.fillStyle = '#c8a024'; g.fillRect(X(-760), Y(-230), 330, 4);
    this.c = c; this.ox = ox; this.oy = oy; return c;
  }
};
function drawShuttle(g, s, t, thr) {
  g.save(); g.translate(s.x, s.y); g.rotate(s.a);
  if (thr > 0.05) { for (const sy of [-6, 6]) { const L = 8 + thr * 14 + Math.random() * 4; const gr = g.createLinearGradient(-12, 0, -12 - L, 0); gr.addColorStop(0, 'rgba(160,230,255,0.95)'); gr.addColorStop(1, 'rgba(60,120,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-11, sy - 2.5); g.lineTo(-11 - L, sy); g.lineTo(-11, sy + 2.5); g.fill(); } }
  g.fillStyle = '#1a1c24'; g.fillRect(-13, -10, 10, 6); g.fillRect(-13, 4, 10, 6); g.fillStyle = '#6a7488'; g.fillRect(-12, -9, 8, 4); g.fillRect(-12, 5, 8, 4); g.fillStyle = '#ffb347'; g.fillRect(-12, -9, 2, 4); g.fillRect(-12, 5, 2, 4);
  g.fillStyle = '#1a1c24'; g.beginPath(); g.moveTo(-10, -6); g.lineTo(8, -5); g.lineTo(15, 0); g.lineTo(8, 5); g.lineTo(-10, 6); g.closePath(); g.fill();
  g.fillStyle = '#c8ccd8'; g.beginPath(); g.moveTo(-9, -5); g.lineTo(7, -4); g.lineTo(13, 0); g.lineTo(7, 4); g.lineTo(-9, 5); g.closePath(); g.fill();
  g.fillStyle = '#9aa0ae'; g.fillRect(-9, 1, 15, 3); g.fillStyle = '#4af0ff'; g.beginPath(); g.ellipse(6, -0.5, 4, 2.4, 0, 0, TAU); g.fill(); g.fillStyle = '#c8f4ff'; g.fillRect(5, -2, 2, 1);
  g.fillStyle = '#ff8a2a'; g.fillRect(-6, -1, 8, 1); if (Math.sin(t * 6) > 0) { g.fillStyle = '#ff3a3a'; g.fillRect(-11, -10, 1, 1); g.fillStyle = '#5aff8a'; g.fillRect(-11, 9, 1, 1); }
  g.restore();
}
function drawVaultCore(g, x, y, s, t, a) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a === undefined ? 1 : a;
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#9af8ff'); gr.addColorStop(1, 'rgba(74,240,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill();
  for (let k = 0; k < 3; k++) { g.save(); g.rotate(t * (0.8 + k * 0.5) * (k % 2 ? -1 : 1) + k); g.scale(1, 0.35 + k * 0.2); g.strokeStyle = k === 1 ? '#ffd04a' : '#c8a024'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 13 + k * 3, 0, TAU); g.stroke(); g.fillStyle = '#fff4c8'; g.fillRect(13 + k * 3 - 1, -1, 2, 2); g.restore(); }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 6 + Math.sin(t * 5) * 0.6, 0, TAU); g.fill(); g.fillStyle = '#4af0ff'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(-1, -2, 2, 2);
  g.restore(); g.globalAlpha = 1;
}

/* ---------------- the space part of the match ---------------- */
Match.prototype.initSpace = function () {
  const R = mkRng(this.seed + 5), S = this.sp = { debris: [], drones: [], bullets: [], bolts: [], spot: 0, alarm: 0, boltT: 0, cam: { x: -1200, y: 0, z: 1.2 }, stars: [], ship: { x: SP.start.x, y: SP.start.y, a: 0.15, vx: 0, vy: 0, hp: 100, thr: 0, dock: null, dockT: 0 } };
  for (let k = 0; k < 85; k++) { const x = lerp(-4700, -1350, R()), y = lerp(-1500, 1500, R()); if (d2(x, y, SP.start.x, SP.start.y) < 260 * 260) continue; S.debris.push({ id: k, x0: x, y0: y, vx: (R() - 0.5) * 14, vy: (R() - 0.5) * 14, r: 6 + R() * 18, rot: R() * TAU, vr: (R() - 0.5) * 0.8, rock: R() < 0.65, hp: 3, dead: false, pts: Array.from({ length: 9 }, () => 0.7 + R() * 0.4) }); }
  for (let k = 0; k < 26; k++) { const a = R() * TAU, rr = 1400 + R() * 600; S.debris.push({ id: 200 + k, x0: Math.cos(a) * rr, y0: Math.sin(a) * rr * 0.55, vx: (R() - 0.5) * 10, vy: (R() - 0.5) * 10, r: 6 + R() * 12, rot: R() * TAU, vr: (R() - 0.5), rock: R() < 0.5, hp: 3, dead: false, pts: Array.from({ length: 9 }, () => 0.7 + R() * 0.4) }); }
  for (let k = 0; k < 3; k++) S.drones.push({ id: k, a0: k / 3 * TAU, sp: 0.085 + k * 0.012, rx: 1500 + k * 80, ry: 520 + k * 40, hp: 8, dead: false, sweep: R() * 6 });
  for (let k = 0; k < 260; k++) S.stars.push({ x: R(), y: R(), b: R(), l: R() < 0.6 ? 0.04 : R() < 0.8 ? 0.1 : 0.2 });
};
Match.prototype.debrisPos = function (d) { const t = this.hs.st; return { x: d.x0 + d.vx * t, y: d.y0 + d.vy * t, a: d.rot + d.vr * t }; };
Match.prototype.dronePos = function (d) { const t = this.hs.st, a = d.a0 + t * d.sp; const x = Math.cos(a) * d.rx, y = Math.sin(a) * d.ry; const look = a + Math.PI / 2 + Math.sin(t * 0.7 + d.sweep) * 0.9; return { x, y, look }; };
Match.prototype.updateSpace = function (dt) {
  const S = this.sp, hs = this.hs, sh = S.ship, P = this.I.spec.ports;
  hs.st += dt;
  // the pilot (whoever grabbed the controls) — everyone else mans the guns
  for (const c of this.chars) {
    if (!c.alive) continue; const k = c.isPlayer ? HeistCtl.read(c, this, dt) : c.remote ? Net.inputFor(c, this) : {};
    c.x = sh.x; c.y = sh.y; c.state = 'ground';
    if (hs.stage !== 'flight') continue;
    if (k.usePressed && !hs.pilot && !sh.dock) { hs.pilot = c.id; this.tellAll('toast', [c.name + ' took the controls', '#4af0ff']); Sound.play('ui'); }
    if (hs.pilot === c.id) { c._drive = k.drive; } else { c.aim = k.aim !== undefined ? k.aim : c.aim; c.gunCd = (c.gunCd || 0) - dt; if (k.fire && c.gunCd <= 0) { c.gunCd = 0.16; this.spaceShoot(c); } }
  }
  if (hs.stage !== 'flight') return;
  const pc = this.chars.find(c => c.id === hs.pilot), remote = pc && pc.remote && pc.netPeer && pc.netPeer.tk;
  if (sh.dock) { this.dockStep(dt); }
  else if (remote) { const q = pc.netPeer.tk; if (isFinite(q[0])) { sh.x = q[0]; sh.y = q[1]; sh.a = q[2]; sh.vx = q[3]; sh.vy = q[4]; sh.thr = q[5] || 0; } this.spaceCollide(dt); }
  else { this.flyShuttle(dt, pc ? pc._drive : null); this.spaceCollide(dt); }
  // searchlights
  let lit = false; for (const d of S.drones) { if (d.dead) continue; const p = this.dronePos(d), dx = sh.x - p.x, dy = sh.y - p.y, dist = Math.hypot(dx, dy); if (dist < 300 && Math.abs(angDiff(p.look, Math.atan2(dy, dx))) < 0.32) lit = true; }
  S.spot = clamp(S.spot + (lit ? dt : -dt * 0.6), 0, 1.6); if (S.spot >= 1.6 && !S.spotted) { S.spotted = 5; S.alarm++; this.tellAll('banner', ['SPOTTED!', 'Patrol drones are firing — get out of the light', '#ff3a3a', 2]); Sound.play('alarm', 1); }
  if (S.spotted > 0) { S.spotted -= dt; S.boltT -= dt; if (S.boltT <= 0) { S.boltT = 0.7; for (const d of S.drones) { if (d.dead) continue; const p = this.dronePos(d); if (d2(p.x, p.y, sh.x, sh.y) < 700 * 700) { const a = Math.atan2(sh.y - p.y, sh.x - p.x) + rand(-0.06, 0.06); S.bolts.push({ x: p.x, y: p.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, life: 2 }); Sound.play('rifle', 0.4); } } } if (S.spotted <= 0) { S.spotted = 0; S.spot = 0.6; } }
  for (const b of S.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (d2(b.x, b.y, sh.x, sh.y) < 14 * 14 && !sh.dock) { b.life = 0; this.shuttleHurt(6); } } S.bolts = S.bolts.filter(b => b.life > 0);
  for (const b of S.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; for (const d of S.debris) { if (d.dead) continue; const p = this.debrisPos(d); if (d2(b.x, b.y, p.x, p.y) < d.r * d.r) { b.life = 0; d.hp--; this.spaceFx(b.x, b.y, d.rock ? '#a89a8a' : '#c8ccd8', 4); if (d.hp <= 0) { d.dead = true; this.spaceFx(p.x, p.y, d.rock ? '#8a7a6a' : '#8a8e9a', 18); Sound.play('crack', 0.6); this.nev({ t: 'sd2', i: d.id }); } break; } } for (const d of S.drones) { if (d.dead) continue; const p = this.dronePos(d); if (d2(b.x, b.y, p.x, p.y) < 12 * 12) { b.life = 0; d.hp--; this.spaceFx(b.x, b.y, '#ffb347', 5); if (d.hp <= 0) { d.dead = true; this.spaceFx(p.x, p.y, '#ff6a2a', 30); Sound.play('boom', 0.8); this.nev({ t: 'sdd', i: d.id }); this.tellAll('toast', ['Patrol drone down!', '#5aff8a']); } } } } S.bullets = S.bullets.filter(b => b.life > 0);
  // docking: an empty airlock takes you in; a manned one sends you away
  if (!sh.dock) for (const p of P) { const q = SPACE_DOCK(p); if (d2(sh.x, sh.y, q.x, q.y) < 46 * 46) { const sp = Math.hypot(sh.vx, sh.vy); if (p.occupied) { if (!sh.warnT || hs.st - sh.warnT > 2) { sh.warnT = hs.st; this.tellAll('banner', ['THAT AIRLOCK IS MANNED', 'Lights on, someone inside — find an empty, dark one', '#ff8a7a', 2.5]); Sound.play('deny', 1); } const a = Math.atan2(sh.y - q.y, sh.x - q.x); sh.vx += Math.cos(a) * 60; sh.vy += Math.sin(a) * 60; } else if (sp < 85) { sh.dock = p; sh.dockT = 0; sh.dx0 = sh.x; sh.dy0 = sh.y; sh.da0 = sh.a; Sound.play('gate', 1); this.tellAll('toast', ['Docking clamps engaged…', '#5aff8a']); } else if (!sh.fastT || hs.st - sh.fastT > 1.5) { sh.fastT = hs.st; this.tellAll('toast', ['Too fast to dock — slow down', '#ffb347']); } } }
};
Match.prototype.flyShuttle = function (dt, d) {
  const sh = this.sp.ship; d = d || { t: 0, s: 0, h: 0 };
  if (d.dir !== undefined) { const da = angDiff(sh.a, d.dir); sh.a += clamp(da * 4, -3, 3) * dt; d.t = Math.abs(da) < 1.2 ? d.mag : d.mag * 0.25; } else sh.a += d.s * 2.7 * dt;
  sh.thr = lerp(sh.thr, Math.max(0, d.t), 1 - Math.exp(-8 * dt));
  if (d.t > 0) { sh.vx += Math.cos(sh.a) * SP.acc * d.t * dt; sh.vy += Math.sin(sh.a) * SP.acc * d.t * dt; }
  if (d.t < 0 || d.h) { const k = Math.exp(-2.2 * dt); sh.vx *= k; sh.vy *= k; } else { const k = Math.exp(-0.35 * dt); sh.vx *= k; sh.vy *= k; }
  const sp = Math.hypot(sh.vx, sh.vy); if (sp > SP.top) { sh.vx *= SP.top / sp; sh.vy *= SP.top / sp; }
  sh.x += sh.vx * dt; sh.y += sh.vy * dt;
};
Match.prototype.spaceCollide = function (dt) {
  const S = this.sp, sh = S.ship; for (const d of S.debris) { if (d.dead) continue; const p = this.debrisPos(d), R = d.r + 9; const dx = sh.x - p.x, dy = sh.y - p.y, dist = Math.hypot(dx, dy); if (dist < R) { const nx = dx / dist, ny = dy / dist, vn = sh.vx * nx + sh.vy * ny; if (vn < 0) { sh.vx -= 1.6 * vn * nx; sh.vy -= 1.6 * vn * ny; if (!this.netClient) this.shuttleHurt(Math.max(3, -vn * 0.12)); this.spaceFx(p.x + nx * d.r, p.y + ny * d.r, '#ffd04a', 10); Sound.play('thump', 0.8); this.shake(0.3); } sh.x = p.x + nx * R; sh.y = p.y + ny * R; } }
  // the hull itself
  const hx = clamp(sh.x, SP.HX0 + 40, SP.HX1 - 40); if (sh.x > SP.HX0 - 10 && sh.x < SP.HX1 && Math.abs(sh.y) < SP.HY + 6) { const sy = Math.sign(sh.y) || 1; sh.y = sy * (SP.HY + 6); sh.vy = Math.abs(sh.vy) * sy * 0.4; }
};
Match.prototype.shuttleHurt = function (n) { const sh = this.sp.ship; if (this.netClient || sh.dock) return; sh.hp = Math.max(0, sh.hp - n); sh.flash = 0.1; if (sh.hp <= 0 && !sh.dead) { sh.dead = 1; this.spaceFx(sh.x, sh.y, '#ff6a2a', 40); Sound.play('boom', 1); this.tellAll('banner', ['SHUTTLE DESTROYED', 'Trying that again…', '#ff3a3a', 2.5]); this.hs.wipes++; setTimeout(() => { if (this.over) return; const S = this.sp; S.ship = { x: SP.start.x, y: SP.start.y, a: 0.15, vx: 0, vy: 0, hp: 100, thr: 0, dock: null }; S.spot = 0; S.spotted = 0; S.bolts = []; }, 1500); } };
Match.prototype.spaceShoot = function (c) { const S = this.sp, sh = S.ship, a = c.aim; const b = { x: sh.x + Math.cos(a) * 12, y: sh.y + Math.sin(a) * 12, vx: Math.cos(a) * 520 + sh.vx, vy: Math.sin(a) * 520 + sh.vy, life: 0.9, col: c.teamCol || '#5aff8a' }; S.bullets.push(b); Sound.play('rifle', 0.35); this.nev({ t: 'sbl', b: [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy)] }); };
Match.prototype.spaceFx = function (x, y, col, n) { for (let k = 0; k < n; k++) { const a = rand(TAU); this.parts.push({ x, y, z: 0, vx: Math.cos(a) * rand(20, 120), vy: Math.sin(a) * rand(20, 120), vz: 0, life: rand(0.4, 1), max: 1, size: randi(1, 3), col, glow: Math.random() < 0.5 ? 1 : 0, grav: 0, drag: 1.5, type: '' }); } };
Match.prototype.dockStep = function (dt) {
  const sh = this.sp.ship, p = sh.dock, q = SPACE_DOCK(p); sh.dockT += dt; const k = easeOut(clamp(sh.dockT / 1.6, 0, 1)); const face = p.side < 0 ? Math.PI / 2 : -Math.PI / 2;
  sh.x = lerp(sh.dx0, q.x, k); sh.y = lerp(sh.dy0, q.y, k); sh.a = lerpAng(sh.da0, face, k); sh.vx = sh.vy = 0; sh.thr = 0.2 * (1 - k);
  if (sh.dockT > 1.6 && !sh.clamped) { sh.clamped = 1; Sound.play('thump', 1); this.shake(0.4); }
  if (sh.dockT > 2.4 && this.hs.stage === 'flight') this.heistBoard(p);
};

/* ---------------- drawing space ---------------- */
Match.prototype.renderSpace = function (g) {
  const IW = Game.IW, IH = Game.IH, t = this.t, S = this.sp, hs = this.hs, cam = S.cam, z = cam.z;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const bg = g.createLinearGradient(0, 0, IW, IH); bg.addColorStop(0, '#070612'); bg.addColorStop(1, '#120a22'); g.fillStyle = bg; g.fillRect(0, 0, IW, IH);
  // gas giant far away
  const px = IW * 0.78 - cam.x * 0.015, py = IH * 0.85 - cam.y * 0.015, pr = Math.max(IW, IH) * 0.55; const pg = g.createRadialGradient(px - pr * 0.3, py - pr * 0.35, pr * 0.1, px, py, pr); pg.addColorStop(0, '#d88a5a'); pg.addColorStop(0.5, '#8a3a5a'); pg.addColorStop(1, 'rgba(30,10,40,0)'); g.fillStyle = pg; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill();
  g.globalAlpha = 0.25; for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#ffb38a' : '#5a2a4a'; g.fillRect(px - pr, py - pr * 0.6 + k * pr * 0.18, pr * 2, pr * 0.05); } g.globalAlpha = 1;
  for (const s of S.stars) { const x = ((s.x * IW * 3 - cam.x * s.l * z) % IW + IW) % IW, y = ((s.y * IH * 3 - cam.y * s.l * z) % IH + IH) % IH; g.fillStyle = s.b > 0.9 ? '#ffffff' : s.b > 0.6 ? '#c8d8ff' : '#6a6a9a'; g.fillRect(x | 0, y | 0, s.b > 0.95 ? 2 : 1, s.b > 0.95 ? 2 : 1); }
  g.save(); g.translate(IW / 2, IH / 2); g.scale(z, z); g.translate(-cam.x, -cam.y);
  const hull = HullArt.build(this.I.spec.ports); g.imageSmoothingEnabled = z < 0.95; g.drawImage(hull, -HullArt.ox, -HullArt.oy); g.imageSmoothingEnabled = false;
  // engines
  for (const ey of [-190, 0, 190]) { const L = 90 + Math.sin(t * 13 + ey) * 10; const gr = g.createLinearGradient(-1310, 0, -1310 - L, 0); gr.addColorStop(0, 'rgba(180,230,255,0.95)'); gr.addColorStop(0.4, 'rgba(90,160,255,0.6)'); gr.addColorStop(1, 'rgba(60,80,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-1310, ey - 50); g.lineTo(-1310 - L, ey); g.lineTo(-1310, ey + 50); g.fill(); }
  // running lights
  for (let k = 0; k < 14; k++) { const x = -1060 + k * 140; if (Math.sin(t * 3 - k * 0.6) > 0.6) for (const sy of [-1, 1]) { g.fillStyle = sy < 0 ? '#ff3a3a' : '#5aff8a'; g.fillRect(x, sy * 302 - 1, 3, 3); } }
  // the airlocks: lights on and someone walking past the window = manned
  for (const p of this.I.spec.ports) { const q = SPACE_PORT(p), wy = q.y - p.side * 12; if (p.occupied) { g.fillStyle = '#ffe0a0'; g.fillRect(q.x - 18, wy - 3, 36, 6); const sx = q.x - 14 + ((Math.sin(t * 0.9 + p.k * 2) + 1) / 2) * 26; g.fillStyle = '#2a2030'; g.fillRect(sx, wy - 3, 4, 6); g.fillRect(sx + 1, wy - 5, 2, 2); g.fillStyle = Math.sin(t * 4) > 0 ? '#ff3a3a' : '#6a1a1a'; g.fillRect(q.x - 2, q.y + p.side * 18 - 2, 4, 4); } else { g.fillStyle = '#141820'; g.fillRect(q.x - 18, wy - 3, 36, 6); g.fillStyle = Math.sin(t * 2 + p.k) > 0 ? '#5aff8a' : '#1a4a2a'; g.fillRect(q.x - 2, q.y + p.side * 18 - 2, 4, 4); } }
  // debris
  for (const d of S.debris) { if (d.dead) continue; const p = this.debrisPos(d); if (Math.abs(p.x - cam.x) > IW / z && Math.abs(p.y - cam.y) > IH / z) continue; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = d.rock ? '#4a4048' : '#4a5060'; g.beginPath(); d.pts.forEach((r, i) => { const a = i / d.pts.length * TAU; i ? g.lineTo(Math.cos(a) * d.r * r, Math.sin(a) * d.r * r) : g.moveTo(Math.cos(a) * d.r * r, Math.sin(a) * d.r * r); }); g.closePath(); g.fill(); g.fillStyle = d.rock ? '#6a5e64' : '#7a8090'; g.beginPath(); g.ellipse(-d.r * 0.2, -d.r * 0.25, d.r * 0.55, d.r * 0.4, 0, 0, TAU); g.fill(); if (d.rock) { g.fillStyle = '#3a3038'; g.beginPath(); g.arc(d.r * 0.25, d.r * 0.15, d.r * 0.18, 0, TAU); g.fill(); } else { g.fillStyle = '#c8a024'; g.fillRect(-d.r * 0.4, -1, d.r * 0.8, 2); } g.restore(); }
  // patrol drones + searchlights
  for (const d of S.drones) { if (d.dead) continue; const p = this.dronePos(d); g.globalCompositeOperation = 'lighter'; const lg = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 300); lg.addColorStop(0, S.spotted ? 'rgba(255,80,80,0.45)' : 'rgba(255,250,210,0.35)'); lg.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, 300, p.look - 0.32, p.look + 0.32); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2a2c36'; g.beginPath(); g.arc(p.x, p.y, 7, 0, TAU); g.fill(); g.fillStyle = '#5a5e6a'; g.fillRect(p.x - 11, p.y - 2, 22, 4); g.fillStyle = '#ff3a3a'; g.fillRect(p.x - 1, p.y - 1, 3, 3); }
  for (const b of S.bolts) { g.strokeStyle = '#ff4a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); g.stroke(); }
  for (const b of S.bullets) { g.strokeStyle = b.col || '#5aff8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); g.stroke(); }
  for (const p of this.parts) { const k = p.life / p.max; g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); } g.globalAlpha = 1;
  if (hs.stage === 'flight' || hs.stage === 'outro') { const sh = S.ship; if (!sh.dead) { drawShuttle(g, sh, t, sh.thr); if (sh.flash > 0) { sh.flash -= 1 / 60; } } }
  if (hs.stage === 'flight') for (const p of this.I.spec.ports) { if (p.occupied) continue; const q = SPACE_DOCK(p); g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 4); g.strokeStyle = '#5aff8a'; g.lineWidth = 1 / z; g.beginPath(); g.arc(q.x, q.y, 22, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  g.restore();
  g.drawImage(Game.vignette, 0, 0);
};
