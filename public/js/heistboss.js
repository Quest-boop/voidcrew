'use strict';
/* ===================== VOIDCREW — DROPSHIP HEIST: guards and the thing in the vault =====================
   Ship security: Sentry androids (aim, then burst), hover Drones, shielded Enforcer mechs, wall Turrets.
   And the Vault Wyrm: a twelve-segment armored centipede on a physics chain, fourteen legs that plant and
   step on their own. Three phases: bait it into pillars, seal the vents, then finish it.                    */
Object.assign(MOBS, {
  sentry: { n: 'Sentry', hp: 85, r: 6, h: 21, spd: 72, aggro: 240, mass: 1, heist: 1 },
  drone: { n: 'Drone', hp: 40, r: 5, h: 8, spd: 118, aggro: 240, mass: 0.3, heist: 1 },
  enforcer: { n: 'Enforcer', hp: 320, r: 10, h: 27, spd: 44, aggro: 230, mass: 3, heist: 1 },
  turret: { n: 'Turret', hp: 70, r: 7, h: 14, spd: 0, aggro: 240, mass: 9, heist: 1 }
});
for (const t of ['sentry', 'drone', 'enforcer', 'turret']) if (!MOB_TYPES.includes(t)) MOB_TYPES.push(t);
for (const s of ['patrol', 'engage', 'aim', 'burst', 'blast', 'stomp']) if (!MOB_ST.includes(s)) MOB_ST.push(s);
(function () {
  const base = Mob.prototype.blood; Mob.prototype.blood = function () { return { sentry: '#ffb347', drone: '#ff5a4a', enforcer: '#ffd04a', turret: '#ffb347' }[this.type] || base.call(this); };
  const mk = Mob; const init = { sentry: 'patrol', drone: 'patrol', enforcer: 'patrol', turret: 'patrol' };
  const bu = Match.prototype.updateMob; Match.prototype.updateMob = function (m, dt) { if (MOBS[m.type].heist) return this.updateHeistMob(m, dt); return bu.call(this, m, dt); };
  Mob.heistInit = m => { if (init[m.type]) m.st = init[m.type]; };
})();
Match.prototype.heistShoot = function (m, a, n, spread, dmg, spd, col, off) {
  const ox = m.x + Math.cos(a) * (off || 8), oy = m.y - (m.type === 'drone' ? (m.z || 12) + 4 : m.type === 'turret' ? 10 : 14) + Math.sin(a) * (off || 8) * 0.6;
  for (let k = 0; k < n; k++) { const aa = a + (n > 1 ? (k / (n - 1) - 0.5) * spread : rand(-spread, spread)); const b = { x: ox, y: oy + 7, px: ox, py: oy + 7, vx: Math.cos(aa) * spd, vy: Math.sin(aa) * spd, dmg, life: 0.9, col, knock: 30, pierce: 0, owner: m, hit: null, size: 1, mob: 1 }; this.bullets.push(b); this.nev({ t: 'hb', b: [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), col] }); }
  this.spawnParticle(ox, oy + 7, { life: 0.07, size: 14, col, type: 'flash', glow: 1 }); this.light(ox, oy, 34, col, 0.06); Sound.play('rifle', this.vol(m.x, m.y) * 0.55);
};
Match.prototype.heistTarget = function (m, range) {
  let best = null, bd = range * range; if (m.tgt && m.tgt.alive && !m.tgt.knocked && m.tgt.state === 'ground') { const d = d2(m.tgt.x, m.tgt.y, m.x, m.y); if (d < range * range * 2.2) { best = m.tgt; bd = d * 0.6; } }
  for (const c of this.chars) { if (!c.alive || c.state !== 'ground' || c.knocked || c.hidden) continue; const d = d2(c.x, c.y, m.x, m.y); if (d < bd && (m.seen || this.I.los(m.x, m.y - 10, c.x, c.y - 10))) { bd = d; best = c; } }
  return best;
};
Match.prototype.updateHeistMob = function (m, dt) {
  const D = MOBS[m.type]; m.t += dt; m.cd -= dt; m.flash -= dt; if (m.st === 'idle' || m.st === 'chase') m.st = 'patrol';
  if (m.stunT > 0) { m.stunT -= dt; m.vx *= Math.exp(-5 * dt); m.vy *= Math.exp(-5 * dt); this.mobMove(m, dt); return; }
  const tg = this.heistTarget(m, m.angry ? D.aggro * 1.5 : D.aggro); if (tg && tg !== m.tgt) { if (!m.tgt) this.hearAt(m.type === 'drone' ? 'call' : 'groan', m.x, m.y, 300, 0.4); m.tgt = tg; m.seen = 6; }
  if (!tg) m.tgt = null; m.seen = Math.max(0, (m.seen || 0) - dt);
  const los = tg && this.I.los(m.x, m.y - 10, tg.x, tg.y - 10); if (los) { m.lx = tg.x; m.ly = tg.y; m.seen = 6; }
  const a = tg ? Math.atan2(tg.y - 8 - (m.y - 10), tg.x - m.x) : m.ang, d = tg ? Math.sqrt(d2(tg.x, tg.y, m.x, m.y)) : 0;
  if (m.type === 'drone') m.z = 13 + Math.sin(m.ph * 2) * 2;
  if (!tg && m.lx === undefined) { // patrolling
    if (m.type === 'turret') { m.ang += dt * 0.6 * Math.sin(m.t * 0.3); return; }
    if (!m.wx || m.t > 3) { m.t = 0; m.wx = m.home.x + rand(-40, 40); m.wy = m.home.y + rand(-30, 30); }
    this.mobSteer(m, m.wx, m.wy, m.type === 'drone' ? 40 : 26, dt); this.mobMove(m, dt); return;
  }
  if (!tg && m.lx !== undefined) { if (m.type !== 'turret') { const dd = this.mobSteer(m, m.lx, m.ly, D.spd, dt); this.mobMove(m, dt); if (dd < 20) m.lx = undefined; } else m.lx = undefined; return; }
  m.st = m.st === 'patrol' ? 'engage' : m.st;
  switch (m.type) {
    case 'sentry': {
      if (m.st === 'aim') { m.ang = a; m.vx *= 0.8; m.vy *= 0.8; this.mobMove(m, dt); if (m.t > 0.45) { m.setSt('burst'); m.shots = 0; } break; }
      if (m.st === 'burst') { m.ang = lerpAng(m.ang, a, 0.3); if (m.t > m.shots * 0.1 && m.shots < 3) { m.shots++; if (los) this.heistShoot(m, m.ang + rand(-0.05, 0.05), 1, 0.04, 7, 330, '#ff5a4a'); } if (m.t > 0.4) { m.setSt('engage'); m.cd = rand(1.3, 2.0); } this.mobMove(m, dt); break; }
      const want = d > 170 || !los ? 1 : d < 95 ? -1 : 0; m.side = m.side || (Math.random() < 0.5 ? 1 : -1); if (Math.random() < dt * 0.4) m.side *= -1;
      const sx = Math.cos(a) * want + Math.cos(a + Math.PI / 2) * m.side * 0.7, sy = Math.sin(a) * want + Math.sin(a + Math.PI / 2) * m.side * 0.7;
      if (!los) this.mobSteer(m, m.lx, m.ly, D.spd, dt); else { this.mobSteer(m, m.x + sx * 40, m.y + sy * 40, D.spd * 0.8, dt); }
      this.mobMove(m, dt); m.ang = los ? a : m.ang; if (los && m.cd <= 0 && d < 260) { m.setSt('aim'); this.hearAt('lock', m.x, m.y, 260, 0.5); }
      break;
    }
    case 'drone': {
      if (m.st === 'aim') { m.ang = a; m.vx *= 0.9; m.vy *= 0.9; this.mobMove(m, dt); if (m.t > 0.3) { if (los) this.heistShoot(m, a, 1, 0.03, 6, 300, '#ff3a6a'); m.setSt('engage'); m.cd = rand(0.9, 1.3); } break; }
      const oa = Math.atan2(m.y - tg.y, m.x - tg.x) + dt * 1.2 * (m.side || 1); m.side = m.side || (Math.random() < 0.5 ? 1 : -1);
      let ok = 1; for (; ok > 0.15; ok -= 0.17) { const px = tg.x + Math.cos(oa) * 95 * ok, py = tg.y + Math.sin(oa) * 70 * ok; if (this.I.walkT(Math.floor(px / TS), Math.floor(py / TS)) && !this.blocked(px, py, 6) && this.I.los(px, py - 10, tg.x, tg.y - 10)) break; } ok = Math.max(ok, 0.15); // orbit spot inside a wall? pull it in until it's open floor
      this.mobSteer(m, tg.x + Math.cos(oa) * 95 * ok, tg.y + Math.sin(oa) * 70 * ok, D.spd, dt); this.mobMove(m, dt); m.ang = a;
      if (los && m.cd <= 0 && d < 220) m.setSt('aim'); break;
    }
    case 'enforcer': {
      m.ang = lerpAng(m.ang, a, 1 - Math.exp(-(m.st === 'blast' ? 0.5 : 1.3) * dt));
      if (m.st === 'blast') { m.vx *= 0.8; m.vy *= 0.8; this.mobMove(m, dt); if (m.t > 0.65 && !m.fired) { m.fired = true; this.heistShoot(m, m.ang, 7, 0.55, 6, 280, '#ffb347', 12); Sound.play('scatter', this.vol(m.x, m.y)); this.shake(0.15, m.x, m.y); } if (m.t > 1) { m.setSt('engage'); m.fired = false; m.cd = 2.1; } break; }
      if (m.st === 'stomp') { if (m.t > 0.5 && !m.fired) { m.fired = true; Sound.play('stomp', this.vol(m.x, m.y) + 0.2); this.shake(0.3, m.x, m.y); this.parts.push({ x: m.x, y: m.y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.3, max: 0.3, size: 1, col: '#ffd04a', glow: 1, grav: 0, drag: 0, type: 'ring', r0: 34 }); for (const c of this.chars) if (c.alive && c.state === 'ground' && d2(c.x, c.y, m.x, m.y) < 34 * 34) this.mobHitChar(m, c, 20, 280); } if (m.t > 0.9) { m.setSt('engage'); m.fired = false; m.cd = 1.4; } break; }
      if (!los) this.mobSteer(m, m.lx, m.ly, D.spd, dt); else if (d > 70) this.mobSteer(m, tg.x, tg.y, D.spd, dt); else { m.vx *= 0.9; m.vy *= 0.9; }
      this.mobMove(m, dt); m.ang = lerpAng(m.ang, a, 1 - Math.exp(-1.3 * dt));
      if (m.cd <= 0 && d < 30) { m.setSt('stomp'); m.fired = false; } else if (m.cd <= 0 && los && d < 120 && Math.abs(angDiff(m.ang, a)) < 0.5) { m.setSt('blast'); m.fired = false; this.hearAt('charge', m.x, m.y, 260, 0.6); }
      break;
    }
    case 'turret': {
      m.ang = m.ang + clamp(angDiff(m.ang, a), -2.6 * dt, 2.6 * dt);
      if (m.st === 'aim') { if (m.t > 0.4) { m.setSt('burst'); m.shots = 0; } break; }
      if (m.st === 'burst') { if (m.t > m.shots * 0.12 && m.shots < 2) { m.shots++; if (los) this.heistShoot(m, m.ang, 1, 0.03, 6, 340, '#ff5a4a', 10); } if (m.t > 0.3) { m.setSt('engage'); m.cd = 1.2; } break; }
      if (los && m.cd <= 0 && d < 250 && Math.abs(angDiff(m.ang, a)) < 0.3) m.setSt('aim'); break;
    }
  }
};
// enforcers carry a front shield: hit them from the side or behind
Match.prototype.heistShield = function (m, b) { if (m.type !== 'enforcer') return 1; const hitA = Math.atan2(-b.vy, -b.vx); return Math.abs(angDiff(m.ang, hitA)) < 1.05 ? 0.22 : 1; };

/* ---------------- drawing the guards ---------------- */
function drawHeistMob(g, m, t) {
  const x = Math.round(m.x), y = Math.round(m.y), F = m.flash > 0, C = c => F ? '#ffffff' : c, fl = Math.cos(m.ang) < 0 ? -1 : 1, P = (c, a, b, w, h) => { g.fillStyle = C(c); g.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
  const laser = (len, col) => { g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 40); g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(x + Math.cos(m.ang) * 6, y - 14 + Math.sin(m.ang) * 4); g.lineTo(x + Math.cos(m.ang) * len, y - 14 + Math.sin(m.ang) * len); g.stroke(); g.globalAlpha = 1; };
  switch (m.type) {
    case 'sentry': {
      shadowE(g, x, y + 1, 6, 2); const walk = Math.hypot(m.vx, m.vy) > 10 ? Math.sin(m.ph * 3) : 0;
      g.save(); g.translate(x, y); g.scale(fl, 1);
      g.fillStyle = C('#3a3e48'); g.fillRect(-3 + walk * 1.5, -8, 2, 8); g.fillRect(1 - walk * 1.5, -8, 2, 8); g.fillStyle = C('#1e2028'); g.fillRect(-4 + walk * 1.5, -1, 3, 1); g.fillRect(1 - walk * 1.5, -1, 3, 1);
      g.fillStyle = C('#d8dce6'); g.fillRect(-4, -16, 8, 8); g.fillStyle = C('#ffb347'); g.fillRect(-4, -12, 8, 1); g.fillStyle = C('#a8acb8'); g.fillRect(-4, -9, 8, 1); g.fillStyle = C('#5a5e6a'); g.fillRect(-1, -15, 2, 2);
      g.fillStyle = C('#e8ecf4'); g.fillRect(-3, -22, 6, 6); g.fillStyle = C('#1a1c24'); g.fillRect(-2, -20, 5, 2); g.fillStyle = m.st === 'aim' || m.st === 'burst' ? '#ff3a3a' : '#ff8a5a'; g.fillRect(0, -20, 3, 1);
      g.fillStyle = C('#3a3e48'); g.fillRect(2, -14, 8, 2); g.fillStyle = C('#1a1c24'); g.fillRect(8, -14, 3, 1); g.fillStyle = C('#c8ccd6'); g.fillRect(-5, -15, 2, 5);
      g.restore(); if (m.st === 'aim') laser(150, '#ff3a3a'); break;
    }
    case 'drone': {
      const z = m.z || 13; shadowE(g, x, y + 1, 5, 2, 0.2); const yy = y - z;
      g.strokeStyle = C('#5a5e6a'); g.lineWidth = 1; g.beginPath(); g.ellipse(x, yy - 1, 8, 3, 0, 0, TAU); g.stroke(); const sp = t * 30; for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(200,210,230,0.35)'; g.fillRect(Math.round(x + Math.cos(sp + k * Math.PI) * 7) - 1, Math.round(yy - 1 + Math.sin(sp + k * Math.PI) * 2.5), 3, 1); }
      g.fillStyle = C('#2a2c36'); g.beginPath(); g.ellipse(x, yy, 5, 4, 0, 0, TAU); g.fill(); g.fillStyle = C('#4a4e5a'); g.beginPath(); g.ellipse(x, yy - 1, 4, 2.5, 0, 0, TAU); g.fill();
      g.fillStyle = m.st === 'aim' ? '#ffffff' : '#ff3a3a'; g.fillRect(x + Math.round(Math.cos(m.ang) * 2) - 1, yy, 2, 2); g.fillStyle = C('#8a8e9a'); g.fillRect(x, yy - 7, 1, 3); if (Math.sin(t * 6 + m.id) > 0.6) { g.fillStyle = '#ff3a3a'; g.fillRect(x, yy - 8, 1, 1); }
      if (m.st === 'aim') { g.globalAlpha = 0.5; g.strokeStyle = '#ff3a6a'; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + Math.cos(m.ang) * 120, yy + Math.sin(m.ang) * 120); g.stroke(); g.globalAlpha = 1; }
      break;
    }
    case 'enforcer': {
      shadowE(g, x, y + 2, 12, 4); const walk = Math.hypot(m.vx, m.vy) > 8 ? Math.sin(m.ph * 2) : 0, sq = m.st === 'stomp' ? Math.sin(clamp(m.t / 0.5, 0, 1) * Math.PI) * 3 : 0;
      g.save(); g.translate(x, y); g.scale(fl, 1);
      g.fillStyle = C('#2a2c34'); g.fillRect(-7 + walk * 2, -10, 5, 10); g.fillRect(2 - walk * 2, -10, 5, 10); g.fillStyle = C('#1a1c22'); g.fillRect(-8 + walk * 2, -1, 7, 2); g.fillRect(1 - walk * 2, -1, 7, 2);
      g.fillStyle = C('#5a5e6a'); g.fillRect(-9, -26 - sq, 16, 16); g.fillStyle = C('#ffd04a'); for (let k = -9; k < 7; k += 4) g.fillRect(k, -12 - sq, 2, 2); g.fillStyle = C('#6a6e7a'); g.fillRect(-9, -26 - sq, 16, 2); g.fillStyle = C('#3a3e48'); g.fillRect(-4, -31 - sq, 8, 5); g.fillStyle = '#ff3a3a'; g.fillRect(-1, -29 - sq, 5, 1);
      // shield
      const glow = m.st === 'blast' ? 0.5 + 0.5 * Math.sin(t * 30) : 0.3; g.fillStyle = C('#3a4a6a'); g.fillRect(8, -28 - sq, 4, 22); g.fillStyle = `rgba(122,200,255,${glow})`; g.fillRect(9, -27 - sq, 2, 20);
      g.fillStyle = C('#4a4e5a'); g.fillRect(4, -18 - sq, 9, 4); g.fillStyle = C('#1a1c22'); g.fillRect(12, -17 - sq, 3, 2);
      g.restore(); if (m.st === 'blast' && m.t < 0.65) { g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 30); g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(x, y - 14); g.arc(x, y - 14, 110, m.ang - 0.28, m.ang + 0.28); g.fill(); g.globalAlpha = 1; } break;
    }
    case 'turret': {
      shadowE(g, x, y + 1, 7, 3); P('#2a2c34', -6, -6, 12, 6); P('#3a3e48', -6, -7, 12, 2); P('#ffb347', -6, -2, 12, 1);
      g.save(); g.translate(x, y - 10); g.rotate(m.ang); g.fillStyle = C('#5a5e6a'); g.fillRect(-5, -4, 9, 8); g.fillStyle = C('#1a1c22'); g.fillRect(3, -3, 8, 2); g.fillRect(3, 1, 8, 2); g.fillStyle = m.st === 'aim' ? '#ffffff' : '#ff3a3a'; g.fillRect(-1, -1, 2, 2); g.restore();
      if (m.st === 'aim') { g.globalAlpha = 0.5; g.strokeStyle = '#ff3a3a'; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + Math.cos(m.ang) * 180, y - 10 + Math.sin(m.ang) * 180); g.stroke(); g.globalAlpha = 1; }
      break;
    }
  }
}

/* ================= THE VAULT WYRM ================= */
const WYRM = { N: 12, gap: 12, H: 13, R: [12, 15, 15, 14, 14, 13, 13, 12, 10, 8, 6, 4], weak: [2, 4, 6], hp: 3500 };
class Wyrm {
  constructor(M, vent, n) {
    this.M = M; this.isMonster = true; this.team = MOBTEAM; this.name = 'THE VAULT WYRM'; this.dmg = 0; this.kills = 0; this.alive = true; this.id = -7;
    this.max = Math.round(WYRM.hp * (0.6 + 0.4 * Math.max(1, n))); this.hp = this.max; this.phase = 1; this.pillarStuns = 0; this.armor = true;
    const ia = vent.side === 'e' ? Math.PI : Math.PI / 2; this.ang = ia; this.vent = vent;
    this.segs = []; for (let i = 0; i < WYRM.N; i++) this.segs.push({ x: vent.x - Math.cos(ia) * i * 2, y: vent.y - Math.sin(ia) * i * 2, px: 0, py: 0, r: WYRM.R[i], z: 0 }); for (const s of this.segs) { s.px = s.x; s.py = s.y; }
    this.legs = []; for (let i = 1; i <= 7; i++) for (const s of [-1, 1]) this.legs.push({ i, s, fx: vent.x, fy: vent.y, t: -1, ox: 0, oy: 0, tx: 0, ty: 0 });
    this.st = 'emerge'; this.t = 0; this.cd = 1.5; this.rear = 0; this.mand = 0; this.flash = 0; this.hidden = false; this.exposed = false; this.hit = new Set(); this.vx = 0; this.vy = 0; this.spd = 0; this.h = WYRM.H;
  }
  grow() { }
  get head() { return this.segs[0]; }
  get x() { return this.segs[0].x; } get y() { return this.segs[0].y; }
  setSt(s) { this.st = s; this.t = 0; }
  /* physics: drive the head, the chain follows; legs plant and step */
  steer(tx, ty, spd, dt, turn) {
    const h = this.head, want = Math.atan2(ty - h.y, tx - h.x); this.ang = this.ang + clamp(angDiff(this.ang, want), -(turn || 3) * dt, (turn || 3) * dt);
    this.spd = lerp(this.spd, spd, 1 - Math.exp(-4 * dt)); this.vx = Math.cos(this.ang) * this.spd; this.vy = Math.sin(this.ang) * this.spd;
  }
  physics(dt, ghost) {
    const M = this.M, S = this.segs, h = S[0]; let nx = h.x + this.vx * dt, ny = h.y + this.vy * dt;
    if (!ghost && M.I.solid(nx, ny)) { if (!M.I.solid(nx, h.y)) ny = h.y; else if (!M.I.solid(h.x, ny)) nx = h.x; else { nx = h.x; ny = h.y; } }
    h.px = h.x; h.py = h.y; h.x = nx; h.y = ny;
    for (let i = 1; i < S.length; i++) { const s = S[i], vx = (s.x - s.px) * 0.82, vy = (s.y - s.py) * 0.82; s.px = s.x; s.py = s.y; s.x += vx; s.y += vy; }
    for (let it = 0; it < 3; it++) for (let i = 1; i < S.length; i++) {
      const a = S[i - 1], b = S[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01; const k = (d - WYRM.gap) / d; b.x -= dx * k; b.y -= dy * k;
      if (i >= 2) { const c = S[i - 2], ex = b.x - c.x, ey = b.y - c.y, e = Math.hypot(ex, ey) || 0.01; if (e < WYRM.gap * 1.55) { const q = (WYRM.gap * 1.55 - e) / e * 0.5; b.x += ex * q; b.y += ey * q; } }
    }
    // legs: each foot stays planted until it falls too far behind, then steps ahead
    const stepping = this.legs.filter(l => l.t >= 0).length;
    for (const L of this.legs) {
      const s = S[L.i], f = S[L.i - 1], fa = Math.atan2(f.y - s.y, f.x - s.x), pa = fa + L.s * Math.PI / 2; const rx = s.x + Math.cos(pa) * (s.r + 15) + Math.cos(fa) * 4, ry = s.y + Math.sin(pa) * (s.r + 11) + Math.sin(fa) * 4;
      if (L.t >= 0) { L.t += dt / 0.13; const k = Math.min(1, L.t); L.fx = lerp(L.ox, L.tx, k); L.fy = lerp(L.oy, L.ty, k); L.lift = Math.sin(k * Math.PI) * 7; if (k >= 1) { L.t = -1; L.lift = 0; } }
      else if (d2(L.fx, L.fy, rx, ry) > 18 * 18 && stepping < 7 && !this.legs.some(o => o !== L && o.t >= 0 && o.s === L.s && Math.abs(o.i - L.i) === 1)) { L.t = 0; L.ox = L.fx; L.oy = L.fy; L.tx = rx + this.vx * 0.12; L.ty = ry + this.vy * 0.12; if (this.st !== 'hide' && Math.random() < 0.15) M.hearAt('tick', s.x, s.y, 200, 0.25); }
    }
  }
  // the nearest standing crewmate
  target() { let best = null, bd = 1e12; for (const c of this.M.chars) { if (!c.alive || c.state !== 'ground' || c.knocked) continue; const d = d2(c.x, c.y, this.x, this.y); if (d < bd) { bd = d; best = c; } } return best; }
  update(dt) {
    const M = this.M, S = this.segs, V = M.I.spec; this.t += dt; this.cd -= dt; this.flash -= dt; this.mand = lerp(this.mand, this.st === 'roar' || this.st === 'windup' || this.st === 'charge' || this.st === 'lunge' ? 1 : 0.25 + 0.2 * Math.sin(M.t * 3), 1 - Math.exp(-8 * dt));
    const tg = this.target(); const P3 = this.phase === 3;
    switch (this.st) {
      case 'emerge': { const c = V.vault; this.steer(c.cx, c.cy - 20, 55, dt); this.physics(dt, this.t < 1.2); this.rear = Math.min(1, this.t / 2); if (this.t > 2.8) { this.setSt('roar'); M.wyrmRoar(this); } break; }
      case 'roar': { this.spd *= 0.9; this.vx *= 0.9; this.vy *= 0.9; this.physics(dt); this.rear = 1; if (this.t > 1.3) { this.rear = 0; this.setSt('stalk'); this.cd = 0.8; } break; }
      case 'stalk': {
        this.rear = lerp(this.rear, 0, 0.1); if (!tg) { this.steer(V.vault.cx, V.vault.cy, 40, dt); this.physics(dt); break; }
        const d = Math.sqrt(d2(tg.x, tg.y, this.x, this.y)); const orbit = Math.atan2(this.y - tg.y, this.x - tg.x) + 0.5 * (this.side || 1); this.side = this.side || 1; if (Math.random() < dt * 0.3) this.side *= -1;
        const gx = d > 110 ? tg.x : tg.x + Math.cos(orbit) * 100, gy = d > 110 ? tg.y : tg.y + Math.sin(orbit) * 80; this.steer(gx, gy, P3 ? 118 : this.phase === 2 ? 90 : 78, dt, P3 ? 4 : 3); this.physics(dt);
        if (this.cd <= 0) { const back = this.bodyNear(tg, 30, 4); if (back && d > 40) { this.setSt('sweep'); M.hearAt('fw_hiss', this.x, this.y, 400, 0.7); } else if (d > 70 && d < 340 && (Math.random() < 0.7 || P3)) { this.setSt('windup'); this.cAng = Math.atan2(tg.y - this.y, tg.x - this.x); M.hearAt('roar', this.x, this.y, 600, 0.8, '#ff3a3a'); } else { this.setSt('spit'); } }
        break;
      }
      case 'windup': { this.vx *= 0.85; this.vy *= 0.85; this.spd *= 0.85; this.physics(dt); this.rear = Math.min(1, this.t / 0.4); if (tg) this.cAng = lerpAng(this.cAng, Math.atan2(tg.y - this.y, tg.x - this.x), 0.08); this.ang = this.cAng; if (this.t > (P3 ? 0.55 : 0.85)) { this.setSt('charge'); this.hit.clear(); this.rear = 0.2; Sound.play('fw_shriek', M.vol(this.x, this.y)); } break; }
      case 'charge': {
        const sp = P3 ? 420 : 350; this.vx = Math.cos(this.cAng) * sp; this.vy = Math.sin(this.cAng) * sp; this.ang = this.cAng; this.spd = sp; const h = this.head;
        const nx = h.x + this.vx * dt, ny = h.y + this.vy * dt;
        const pil = V.pillars.find(p => p.hp > 0 && d2(p.x, p.y - 4, nx, ny) < (h.r + p.solid) ** 2);
        if (pil) { M.wyrmPillar(this, pil); break; }
        if (M.I.solid(nx + Math.cos(this.cAng) * 8, ny + Math.sin(this.cAng) * 8)) { this.setSt('stagger'); this.spd = 0; this.vx = this.vy = 0; M.shake(0.4, h.x, h.y); Sound.play('thump', 1); break; }
        this.physics(dt); if (Math.random() < 0.7) M.spawnParticle(S[3].x + rand(-8, 8), S[3].y, { vx: rand(-30, 30), vy: rand(-40, -10), life: 0.4, size: randi(1, 2), col: '#8a8ea0', type: 'smoke', drag: 2 });
        for (const c of M.chars) if (c.alive && c.state === 'ground' && !this.hit.has(c) && d2(c.x, c.y, h.x, h.y) < (h.r + 8) ** 2) { this.hit.add(c); M.damage(c, 35, this, 'mob', this.cAng, 0); M.roadThrow(c, this.cAng + rand(-0.5, 0.5), 260, 14); }
        if (this.t > 1.25) { this.setSt(P3 && !this.second ? 'windup' : 'stalk'); this.second = !this.second && P3; this.cd = P3 ? 0.8 : 1.5; }
        break;
      }
      case 'stagger': { this.spd = 0; this.vx *= 0.8; this.vy *= 0.8; this.physics(dt); if (this.t > 1) { this.setSt('stalk'); this.cd = 1; } break; }
      case 'sweep': { this.vx *= 0.8; this.vy *= 0.8; this.physics(dt); if (this.t > 0.45 && !this.swept) { this.swept = true; Sound.play('tendril', 1); const tail = S[9]; for (let k = 0; k < 12; k++) M.spawnParticle(tail.x, tail.y - 8, { vx: rand(-90, 90), vy: rand(-60, 10), life: 0.3, size: 1, col: '#c8d0e0', type: 'spark', drag: 3 }); for (const c of M.chars) if (c.alive && c.state === 'ground' && this.bodyNear(c, 34, 5)) { M.damage(c, 22, this, 'mob'); M.roadThrow(c, Math.atan2(c.y - tail.y, c.x - tail.x), 200, 10); } } if (this.t > 0.85) { this.swept = false; this.setSt('stalk'); this.cd = P3 ? 0.7 : 1.3; } break; }
      case 'spit': { this.vx *= 0.85; this.vy *= 0.85; this.physics(dt); this.rear = Math.min(0.6, this.t); if (this.t > 0.5 && !this.spat && tg) { this.spat = true; const n = P3 ? 3 : 1; for (let k = 0; k < n; k++) M.wyrmSpit(this, tg.x + (k - (n - 1) / 2) * 28 + tg.vx * 0.4, tg.y + tg.vy * 0.4); Sound.play('squelch', 1); } if (this.t > 0.9) { this.spat = false; this.rear = 0; this.setSt('stalk'); this.cd = P3 ? 0.8 : 1.4; } break; }
      case 'stun': { this.vx *= 0.8; this.vy *= 0.8; this.spd = 0; this.physics(dt); this.rear = -0.5; if (Math.random() < 0.3) M.spawnParticle(S[1].x + rand(-6, 6), S[1].y - 16, { vy: -20, life: 0.5, size: 1, col: '#ffd04a', glow: 1 }); if (this.t > this.stunFor) { this.exposed = this.phase === 3 || !this.armor; this.rear = 0; this.afterStun(); } break; }
      case 'retreat': { const v = this.vent; this.steer(v.x, v.y, 220, dt, 6); this.physics(dt, d2(this.x, this.y, v.x, v.y) < 50 * 50); if (d2(this.x, this.y, v.x, v.y) < 18 * 18 || this.t > 3.5) { this.hidden = true; this.setSt('hide'); this.cd = 2.5; M.wyrmTell("IT'S IN THE VENTS — SEAL THEM!", 'Hold E on the 3 vent consoles. Watch for rattling vents.', '#ffb347'); } break; }
      case 'hide': { if (V.vents.filter(v => !v.main).every(v => v.sealed)) { this.flush(); break; } if (this.cd <= 0) { const open = V.vents.filter(v => !v.sealed); this.vent = pick(open); this.vent.rattle = 1.1; this.setSt('rattle'); M.hearAt('vent', this.vent.x, this.vent.y, 600, 1, '#ff3a3a'); } M.wyrmBrood(dt); break; }
      case 'rattle': { if (this.t > 1.1) { this.place(this.vent); this.hidden = false; this.setSt('lunge'); this.hit.clear(); Sound.play('fw_burst', M.vol(this.vent.x, this.vent.y)); const t2 = this.target(); this.cAng = t2 ? Math.atan2(t2.y - this.vent.y, t2.x - this.vent.x) : (this.vent.side === 'e' ? Math.PI : Math.PI / 2); } M.wyrmBrood(dt); break; }
      case 'lunge': { const back = this.t > 0.55; const a = back ? Math.atan2(this.vent.y - this.y, this.vent.x - this.x) : this.cAng; this.vx = Math.cos(a) * 300; this.vy = Math.sin(a) * 300; this.ang = a; this.physics(dt, true); const h = this.head; for (const c of M.chars) if (c.alive && c.state === 'ground' && !this.hit.has(c) && d2(c.x, c.y, h.x, h.y) < (h.r + 8) ** 2) { this.hit.add(c); M.damage(c, 25, this, 'mob'); M.roadThrow(c, a, 200, 12); } if (back && d2(h.x, h.y, this.vent.x, this.vent.y) < 20 * 20 || this.t > 1.3) { this.hidden = true; this.setSt('hide'); this.cd = 3.5; } break; }
      case 'enrage': { this.vx *= 0.8; this.vy *= 0.8; this.physics(dt); this.rear = 1; if (this.t > 1.5) { this.rear = 0; this.setSt('stalk'); this.cd = 0.5; } break; }
      case 'dying': { this.vx *= 0.9; this.vy *= 0.9; const h = this.head; if (this.t < 1.8) { this.ang += Math.sin(this.t * 20) * 0.3; this.vx = Math.cos(this.ang) * 40 * (1 - this.t / 1.8); this.vy = Math.sin(this.ang) * 40 * (1 - this.t / 1.8); } this.physics(dt); this.sink = Math.min(1, this.t / 2.2); if (Math.random() < 0.4) M.spawnParticle(S[randi(0, 9)].x, S[randi(0, 9)].y - 8, { vx: rand(-40, 40), vy: rand(-60, -10), life: 0.6, size: randi(1, 2), col: pick(['#5aff8a', '#2a6a3a']), grav: 200 }); if (this.t > 2.4) { this.setSt('dead'); } break; }
      case 'dead': break;
    }
  }
  bodyNear(c, r, from) { for (let i = from || 1; i < this.segs.length; i++) { const s = this.segs[i]; if (d2(c.x, c.y, s.x, s.y) < (s.r + r) ** 2) return true; } return false; }
  place(v) { const ia = v.side === 'e' ? Math.PI : Math.PI / 2; this.ang = ia; for (let i = 0; i < this.segs.length; i++) { const s = this.segs[i]; s.x = s.px = v.x - Math.cos(ia) * i * 3; s.y = s.py = v.y - Math.sin(ia) * i * 3; } for (const L of this.legs) { L.fx = v.x; L.fy = v.y; L.t = -1; } }
  flush() { const v = this.M.I.spec.vents.find(v => v.main); this.vent = v; this.place(v); this.hidden = false; this.ang = Math.PI / 2; this.vx = 0; this.vy = 140; this.spd = 140; this.physics(0.15, true); this.physics(0.15, true); this.stunFor = 7; this.exposed = true; this.setSt('stun'); this.M.wyrmFlushed(this); }
  afterStun() {
    if (this.phase === 1 && this.hp <= this.max * 0.65) return this.toPhase2();
    if (this.phase === 2 && this.hp <= this.max * 0.3) return this.toPhase3();
    this.setSt('stalk'); this.cd = 0.8;
  }
  toPhase2() { this.phase = 2; this.exposed = false; this.armor = false; const vs = this.M.I.spec.vents.filter(v => !v.main); this.vent = vs.reduce((a, b) => d2(a.x, a.y, this.x, this.y) < d2(b.x, b.y, this.x, this.y) ? a : b); this.setSt('retreat'); this.M.hearAt('fw_shriek', this.x, this.y, 900, 1, '#ff3a3a'); }
  toPhase3() { this.phase = 3; this.exposed = true; this.setSt('enrage'); this.M.wyrmRoar(this, true); this.M.wyrmTell('IT\'S ENRAGED', 'Finish it! Pillars still stun it', '#ff3a3a'); }
  /* taking damage: armor in phase 1, hiding in phase 2 */
  hurt(dmg, by, part) {
    const M = this.M; if (M.netClient || this.st === 'dying' || this.st === 'dead' || this.st === 'emerge' || this.hidden) return;
    let mul = 1; const exposedNow = this.exposed || this.st === 'stun';
    if (this.phase === 1) mul = part === 'weak' && exposedNow ? 2.3 : this.armor ? 0.12 : 0.45;
    else if (this.phase === 2) mul = this.st === 'lunge' ? 0.5 : part === 'weak' && exposedNow ? (this.st === 'stun' ? 2.0 : 1.2) : 0.5;
    else mul = part === 'weak' ? 1.4 : 1;
    const dealt = dmg * mul; this.hp -= dealt; this.flash = 0.06; if (by && !by.isMonster) by.dmg += dealt;
    if (by && by.isPlayer) { M.text(this.x + rand(-12, 12), this.y - 40, mul < 0.2 ? '◇' : Math.round(dealt), mul < 0.2 ? '#8a8ea0' : part === 'weak' ? '#ffb347' : '#ffffff', part === 'weak'); M.hitmark = 0.15; Sound.play(mul < 0.2 ? 'clink' : 'hit', 0.6); }
    else if (by && by.remote) Net.evTo(by, { t: 'tx', x: Math.round(this.x), y: Math.round(this.y - 40), s: mul < 0.2 ? '◇' : Math.round(dealt), c: part === 'weak' ? '#ffb347' : '#ffffff', b: part === 'weak' });
    if (this.phase === 1 && this.st !== 'stun' && this.hp <= this.max * 0.65) this.hp = this.max * 0.65 + 1; // armor holds until it's stunned
    if (this.phase === 2 && !this.exposed && this.st !== 'stun' && this.hp <= this.max * 0.45 && !V_all_sealed(M)) this.hp = Math.max(this.hp, this.max * 0.45);
    if (this.phase < 3 && this.hp <= this.max * 0.3 && this.st !== 'stun') { this.hp = Math.max(this.hp, 1); if (this.phase === 2) this.toPhase3(); }
    if (this.hp <= 0) { this.hp = 0; this.setSt('dying'); M.wyrmDie(this); }
  }
}
function V_all_sealed(M) { return M.I.spec.vents.filter(v => !v.main).every(v => v.sealed); }
Match.prototype.wyrmBrood = function (dt) {
  this.hs.broodT = (this.hs.broodT || 0) - dt; if (this.hs.broodT > 0) return; this.hs.broodT = 5;
  if (this.mobs.filter(m => m.type === 'mini' && m.alive).length >= 6) return; const open = this.I.spec.vents.filter(v => !v.sealed); const v = pick(open); for (let k = 0; k < 2; k++) { const m = new Mob(this, 'mini', v.x + rand(-6, 6), v.y + 14); this.mobs.push(m); }
  this.hearAt('chitter', v.x, v.y, 500, 0.8);
};
Match.prototype.wyrmSpit = function (B, tx, ty) { const h = B.head; this.spits.push({ x: h.x, y: h.y - 18, sx: h.x, sy: h.y - 18, tx, ty, t: 0, T: 0.8 }); };
Match.prototype.wyrmPillar = function (B, p) {
  p.hp = 0; p.solid = 0; B.spd = 0; B.vx = B.vy = 0; this.shake(1, p.x, p.y); Sound.play('impact', 1); Sound.play('fw_shriek', 0.9); this.hitstop = 0.08;
  for (let k = 0; k < 40; k++) { const a = rand(TAU); this.spawnParticle(p.x, p.y - 20, { vx: Math.cos(a) * rand(40, 200), vy: Math.sin(a) * rand(40, 140) - 60, life: rand(0.5, 1.2), size: randi(1, 3), col: pick(['#6a6e7a', '#8a8e98', '#3a3e48', '#ffd04a']), grav: 300 }); }
  B.pillarStuns++; const crack = B.phase === 1; B.stunFor = B.phase === 1 ? 4.8 : 2.6; B.exposed = true; B.setSt('stun');
  if (crack) { for (const i of WYRM.weak) { const s = B.segs[i]; for (let k = 0; k < 8; k++) this.spawnParticle(s.x, s.y - 16, { vx: rand(-80, 80), vy: rand(-100, -20), life: 0.8, size: 2, col: pick(['#2e4446', '#1e2a2c', '#4a6a6a']), grav: 300 }); } }
  this.wyrmTell(crack ? 'ARMOR CRACKED!' : 'STUNNED!', crack ? 'Shoot the glowing sacs on its back!' : 'Unload on it!', '#ffb347');
  this.nev({ t: 'wp', i: this.I.spec.pillars.indexOf(p) });
  if (B.phase === 1 && !this.I.spec.pillars.some(q => q.hp > 0)) B.armor = false;
};
Match.prototype.wyrmFlushed = function (B) { this.shake(1); Sound.play('impact', 1); Sound.play('fw_shriek', 1); this.wyrmTell('FLUSHED OUT!', 'It fell out of the vent — hit the glowing sacs!', '#ffb347'); for (let k = 0; k < 30; k++) this.spawnParticle(B.vent.x + rand(-10, 10), B.vent.y, { vx: rand(-80, 80), vy: rand(-40, 120), life: 0.8, size: randi(1, 3), col: pick(['#6a6e7a', '#3a3e48']), grav: 200 }); };
Match.prototype.wyrmRoar = function (B, big) { this.shake(big ? 0.9 : 0.6); Sound.play('fw_scream', 1); this.hearAt('he_roar', B.x, B.y, 1200, 0.7, '#ff3a3a'); this.parts.push({ x: B.x, y: B.y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.5, max: 0.5, size: 1, col: '#ff8a7a', glow: 1, grav: 0, drag: 0, type: 'ring', r0: big ? 110 : 70 }); if (big) for (const c of this.chars) if (c.alive && c.state === 'ground' && d2(c.x, c.y, B.x, B.y) < 100 * 100) this.roadThrow(c, Math.atan2(c.y - B.y, c.x - B.x), 180, 10); };
Match.prototype.wyrmTell = function (a, b, col) { this.tellAll('banner', [a, b, col, 2.4]); };
Match.prototype.wyrmDie = function (B) { this.shake(1.2); Sound.play('fw_scream', 1); Sound.play('impact', 1); this.hitstop = 0.15; this.splat(B.x, B.y, '#2a6a3a', 40); for (const m of this.mobs) if (m.type === 'mini') m.die(null); this.heistBossDead(); };

/* ---------------- drawing the Wyrm ---------------- */
function drawWyrm(g, B, t) {
  if (B.hidden) return; const S = B.segs, H = WYRM.H * (1 - (B.sink || 0)), F = B.flash > 0, dead = B.st === 'dead' || B.st === 'dying';
  const zOf = i => { const r = B.rear > 0 ? B.rear * Math.max(0, 1 - i / 5) * 20 : B.rear * Math.max(0, 1 - i / 3) * 8; return H + r; };
  // shadows
  for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; g.fillStyle = 'rgba(8,6,16,0.32)'; g.beginPath(); g.ellipse(s.x, s.y + 2, s.r + 2, s.r * 0.5, 0, 0, TAU); g.fill(); }
  const leg = L => { const s = S[L.i], f = S[L.i - 1], fa = Math.atan2(f.y - s.y, f.x - s.x), pa = fa + L.s * Math.PI / 2; const hx = s.x + Math.cos(pa) * s.r * 0.75, hy = s.y + Math.sin(pa) * s.r * 0.55 - zOf(L.i) + 4; const fx = L.fx, fy = L.fy - (L.lift || 0); const mx = (hx + fx) / 2 + Math.cos(pa) * 6, my = Math.min(hy, fy) - 12 - (dead ? -8 * (B.sink || 0) : 0);
    g.strokeStyle = F ? '#fff' : '#111a1c'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(mx, my); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(mx, my); g.lineTo(fx, fy); g.stroke();
    g.strokeStyle = '#3a5052'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, hy - 1); g.lineTo(mx, my - 1); g.stroke(); g.fillStyle = '#4a6a6a'; g.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 2, 2); g.fillStyle = '#c8c0b0'; g.fillRect(Math.round(fx), Math.round(fy) - 1, 1, 2); };
  const backLegs = B.legs.filter(L => Math.sin(Math.atan2(S[L.i - 1].y - S[L.i].y, S[L.i - 1].x - S[L.i].x) + L.s * Math.PI / 2) < 0), frontLegs = B.legs.filter(L => !backLegs.includes(L));
  for (const L of backLegs) leg(L);
  const exp = B.exposed || B.st === 'stun', pulse = 0.6 + 0.4 * Math.sin(t * 8);
  for (let i = S.length - 1; i >= 1; i--) {
    const s = S[i], z = zOf(i), y = s.y - z, a = Math.atan2(S[i - 1].y - s.y, S[i - 1].x - s.x), r = s.r;
    g.fillStyle = F ? '#fff' : dead ? '#4a2a2e' : '#6a2a3a'; g.beginPath(); g.ellipse(s.x, y + 3, r, r * 0.72, a, 0, TAU); g.fill();
    g.fillStyle = F ? '#fff' : dead ? '#141a1a' : '#1e2a2c'; g.beginPath(); g.ellipse(s.x, y, r, r * 0.7, a, 0, TAU); g.fill();
    const armored = B.armor && !(exp && WYRM.weak.includes(i));
    g.fillStyle = F ? '#fff' : armored ? '#2e4446' : '#263436'; g.beginPath(); g.ellipse(s.x - 1, y - 2, r * 0.8, r * 0.5, a, 0, TAU); g.fill();
    g.strokeStyle = armored ? '#6a8a88' : '#3a5050'; g.lineWidth = 1; g.beginPath(); g.ellipse(s.x - 1, y - 2, r * 0.8, r * 0.5, a, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.fillStyle = '#8aaaa6'; g.fillRect(Math.round(s.x - Math.cos(a) * 2) - 1, Math.round(y - 5), 2, 1);
    if (i % 2 === 0) { g.fillStyle = '#121a1a'; g.beginPath(); g.moveTo(s.x + Math.cos(a + 1.57) * r * 0.2, y - r * 0.5); g.lineTo(s.x, y - r * 0.5 - 5); g.lineTo(s.x - Math.cos(a + 1.57) * r * 0.2, y - r * 0.5); g.fill(); }
    if (WYRM.weak.includes(i) && !dead) {
      if (exp) { g.fillStyle = `rgba(255,138,58,${pulse})`; g.beginPath(); g.ellipse(s.x, y - 3, r * 0.5, r * 0.32, a, 0, TAU); g.fill(); g.fillStyle = '#ffd08a'; g.beginPath(); g.ellipse(s.x - 1, y - 4, r * 0.2, r * 0.12, a, 0, TAU); g.fill(); }
      else if (B.armor) { g.strokeStyle = 'rgba(255,138,58,0.35)'; g.beginPath(); g.moveTo(s.x - r * 0.4, y - 2); g.lineTo(s.x + r * 0.4, y - 3); g.stroke(); }
    }
    if (i === S.length - 1) { g.strokeStyle = F ? '#fff' : '#2e4446'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x, y); g.quadraticCurveTo(s.x - Math.cos(a) * 10, y - 18, s.x - Math.cos(a) * 4, y - 26); g.stroke(); g.fillStyle = '#d8ff5a'; g.fillRect(Math.round(s.x - Math.cos(a) * 4) - 1, Math.round(y - 28), 2, 3); }
  }
  for (const L of frontLegs) leg(L);
  // head: wedge skull, mandibles, eye cluster
  const h = S[0], z = zOf(0), hy = h.y - z, a = B.ang; g.save(); g.translate(h.x, hy); g.rotate(a);
  g.fillStyle = F ? '#fff' : '#162022'; g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, -8); g.lineTo(17, 0); g.lineTo(10, 8); g.lineTo(-10, 10); g.closePath(); g.fill();
  g.fillStyle = F ? '#fff' : '#2e4446'; g.beginPath(); g.moveTo(-8, -7); g.lineTo(8, -5); g.lineTo(12, 0); g.lineTo(8, 5); g.lineTo(-8, 7); g.closePath(); g.fill(); g.strokeStyle = '#6a8a88'; g.lineWidth = 1; g.beginPath(); g.moveTo(-6, 0); g.lineTo(10, 0); g.stroke();
  const mo = 0.3 + B.mand * 0.7; for (const sd of [-1, 1]) { g.strokeStyle = F ? '#fff' : '#c8c0b0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(14, sd * 5); g.quadraticCurveTo(24, sd * (6 + mo * 10), 28 - mo * 4, sd * (1 + mo * 3)); g.stroke(); }
  if (!dead) { const ey = [[6, -4], [8, -2], [9, 1], [6, 3], [4, -1], [3, 2]]; for (const [ex, ey2] of ey) { g.fillStyle = '#d8ff5a'; g.fillRect(ex, ey2, 1.5, 1.5); } }
  if (B.st === 'roar' || B.st === 'enrage') { g.fillStyle = '#3a0a14'; g.beginPath(); g.ellipse(18, 0, 4, 3 * mo, 0, 0, TAU); g.fill(); }
  g.restore();
  if (B.st === 'windup' && B.cAng !== undefined) { g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 30); g.strokeStyle = '#ff3a3a'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(h.x + Math.cos(B.cAng) * 300, h.y + Math.sin(B.cAng) * 300); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  B._glow = WYRM.weak.map(i => [S[i].x, S[i].y - zOf(i) - 3]); B._eyes = [h.x + Math.cos(a) * 6, hy];
}
