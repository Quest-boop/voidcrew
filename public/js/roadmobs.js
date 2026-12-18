'use strict';
/* ===================== VOIDCREW — A LONG ROAD: the things on the road =====================
   Fleshlings (little carrion), Bloated (big zombies), Handless runners, and four of our own:
   the Lantern Widow (a street lamp that isn't), Rustjaw scrap-hounds that chew your tyres,
   the Wailer (a floating scream), and the Gravemaw that swims under the snow.
   And every eight minutes on the road... HE comes.                                              */
const MOBS = {
  mini: { n: 'Fleshling', hp: 32, r: 6, h: 8, spd: 108, aggro: 300, mass: 0.2 },
  zombie: { n: 'Bloated', hp: 260, r: 10, h: 26, spd: 40, aggro: 260, mass: 3 },
  runner: { n: 'Handless', hp: 75, r: 6, h: 22, spd: 182, aggro: 290, mass: 0.8 },
  widow: { n: 'Lantern Widow', hp: 150, r: 8, h: 30, spd: 74, aggro: 70, mass: 1.2 },
  hound: { n: 'Rustjaw', hp: 55, r: 7, h: 12, spd: 164, aggro: 340, mass: 0.6 },
  wailer: { n: 'Wailer', hp: 95, r: 8, h: 24, spd: 56, aggro: 330, mass: 0.3 },
  burrower: { n: 'Gravemaw', hp: 170, r: 12, h: 24, spd: 128, aggro: 320, mass: 2 }
};
const MOB_TYPES = Object.keys(MOBS);
const MOB_ST = ['idle', 'chase', 'lunge', 'latch', 'recover', 'walk', 'windup', 'smash', 'sway', 'crouch', 'charge', 'stumble', 'lamp', 'unfold', 'hunt', 'lash', 'prowl', 'run', 'bite', 'drift', 'inhale', 'scream', 'under', 'rumble', 'erupt', 'above', 'dive', 'dead', 'stun'];
const MOBTEAM = { id: -1, members: [], out: false };
const BOSS = { spd: 196, life: 80, lose: 880 };

class Mob {
  constructor(M, type, x, y) {
    const D = MOBS[type]; this.M = M; this.type = type; this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.hp = D.hp; this.max = D.hp; this.r = D.r; this.h = D.h;
    this.id = M.uid++; this.team = MOBTEAM; this.isMonster = true; this.alive = true; this.name = D.n; this.dmg = 0; this.kills = 0; this.ang = rand(TAU); this.ph = rand(10); this.flash = 0; this.t = 0; this.cd = rand(0.5, 1.5); this.z = 0;
    this.st = { mini: 'idle', zombie: 'idle', runner: 'sway', widow: 'lamp', hound: 'prowl', wailer: 'drift', burrower: 'under' }[type]; this.home = { x, y };
  }
  grow() { }
  get vulnerable() { return this.alive && !(this.type === 'burrower' && (this.st === 'under' || this.st === 'dive' && this.t > 0.3)); }
  setSt(s) { if (this.st !== s) { this.st = s; this.t = 0; } }
  hurt(dmg, by, kind) {
    const M = this.M; if (!this.vulnerable || M.netClient) return; this.hp -= dmg; this.flash = 0.08; this.lastHit = M.t;
    if (by && by.isPlayer) { M.text(this.x + rand(-3, 3), this.y - this.h - 6, Math.round(dmg), '#ffffff', dmg >= 50); M.hitmark = 0.15; Sound.play('hit', 0.7); }
    else if (by && by.remote) Net.evTo(by, { t: 'tx', x: Math.round(this.x), y: Math.round(this.y - this.h - 6), s: Math.round(dmg), c: '#ffffff', b: dmg >= 50 });
    if (by && !by.isMonster) { by.dmg += dmg; this.angry = by; }
    for (let i = 0; i < 3; i++) M.spawnParticle(this.x, this.y - this.h / 2, { vx: rand(-60, 60), vy: rand(-70, 10), life: 0.35, size: 1, col: this.blood(), grav: 200 });
    if (this.type === 'widow' && this.st === 'lamp') { this.setSt('unfold'); }
    if (this.type === 'runner' && this.st === 'sway') { this.tgt = by && by.alive ? by : this.tgt; this.setSt('crouch'); M.hearAt('groan', this.x, this.y, 500, 0.8); }
    if (this.hp <= 0) this.die(by);
  }
  blood() { return { mini: '#a8202e', zombie: '#6a7a3a', runner: '#7a1a1a', widow: '#3a2a4a', hound: '#ffd04a', wailer: '#7af4ff', burrower: '#7a2a4a' }[this.type]; }
  die(by) {
    const M = this.M; if (!this.alive) return; this.alive = false; this.st = 'dead';
    if (by && !by.isMonster) by.kills++; M.roadKills = (M.roadKills || 0) + 1;
    M.nev({ t: 'md', i: this.id }); M.mobDeathFx(this);
    // what's left behind
    const drop = (id, n) => M.dropItem({ kind: 'mat', id, n }, this.x + rand(-6, 6), this.y + rand(-4, 4), true);
    const r = Math.random();
    if (this.type === 'hound') drop('scrap', randi(1, 2)); else if (this.type === 'zombie') { if (r < 0.5) drop('chem', 1); if (r < 0.3) M.dropItem({ kind: 'ammo', id: pick(['light', 'med']), n: 15 }, this.x, this.y, true); }
    else if (this.type === 'widow') drop('wire', 2); else if (this.type === 'burrower') { drop('chem', 2); drop('scrap', 1); } else if (this.type === 'wailer') { if (r < 0.5) drop('wire', 1); } else if (this.type === 'mini' && r < 0.15) drop('chem', 1); else if (this.type === 'runner' && r < 0.35) drop('scrap', 1);
    if (this.latch && this.latch.c) this.latch.c.latched = Math.max(0, (this.latch.c.latched || 1) - 1);
  }
}

/* ---------------- shared movement ---------------- */
Match.prototype.mobSteer = function (m, tx, ty, spd, dt, wob) {
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1; let a = Math.atan2(dy, dx) + (wob || 0);
  const probe = (aa) => !this.blocked(m.x + Math.cos(aa) * (m.r + 8), m.y + Math.sin(aa) * (m.r + 8), m.r * 0.6);
  if (!probe(a)) { for (const o of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { const aa = a + o * (m.side || 1); if (probe(aa)) { a = aa; break; } } m.side = m.side || (Math.random() < 0.5 ? 1 : -1); }
  const k = 1 - Math.exp(-8 * dt); m.vx += (Math.cos(a) * spd - m.vx) * k; m.vy += (Math.sin(a) * spd - m.vy) * k; return d;
};
Match.prototype.mobMove = function (m, dt, ghost) {
  const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt;
  if (ghost) { m.x = nx; m.y = ny; }
  else { if (!this.blocked(nx, m.y, m.r * 0.6)) m.x = nx; else { m.vx *= -0.3; } if (!this.blocked(m.x, ny, m.r * 0.6)) m.y = ny; else { m.vy *= -0.3; } }
  if (Math.hypot(m.vx, m.vy) > 8) m.ang = lerpAng(m.ang, Math.atan2(m.vy, m.vx), 1 - Math.exp(-10 * dt));
  m.ph += dt * (2 + Math.hypot(m.vx, m.vy) * 0.08);
};
// who can this thing go for? people on foot, or the truck if anyone's in it
Match.prototype.mobTarget = function (m, range) {
  let best = null, bd = range * range; const T = this.truck;
  if (m.tgt && (m.tgt === 'truck' ? T.occupants().length : m.tgt.alive && !m.tgt.seat && m.tgt.state === 'ground')) { const p = m.tgt === 'truck' ? T : m.tgt; const d = d2(p.x, p.y, m.x, m.y); if (d < range * range * 1.8) { best = m.tgt; bd = d * 0.7; } }
  for (const c of this.chars) { if (!c.alive || c.seat || c.state !== 'ground' || c.hidden) continue; const d = d2(c.x, c.y, m.x, m.y) * (c.knocked ? 1.6 : 1); if (d < bd) { bd = d; best = c; } }
  if (T && T.ready && T.occupants().length) { const d = Math.max(0, Math.sqrt(d2(T.x, T.y, m.x, m.y)) - 20) ** 2; if (d < bd) { bd = d; best = 'truck'; } }
  return best;
};
Match.prototype.tpos = function (tg) { return tg === 'truck' ? this.truck : tg; };
Match.prototype.mobReach = function (m, tg, r) { if (tg === 'truck') return this.truck.inside(m.x, m.y, r); return d2(tg.x, tg.y, m.x, m.y) < (r + 4) * (r + 4); };
Match.prototype.mobHitChar = function (m, c, dmg, knock) {
  const a = Math.atan2(c.y - m.y, c.x - m.x); this.damage(c, dmg, m, 'mob', a, knock || 80);
};
Match.prototype.truckHurt = function (amt, by, shake) {
  const T = this.truck; if (this.netClient) return; T.hp = Math.max(0, T.hp - amt * (T.armor ? 0.65 : 1)); T.flash = 0.08; this.shake(shake || 0.15, T.x, T.y);
  Sound.play('thump', this.vol(T.x, T.y) * 0.8); this.nev({ t: 'th', s: R1(shake || 0.15) });
};

/* ---------------- per-type behaviour ---------------- */
Match.prototype.updateMob = function (m, dt) {
  const D = MOBS[m.type], T = this.truck; m.t += dt; m.cd -= dt; m.flash -= dt;
  if (m.stunT > 0) { m.stunT -= dt; m.vx *= Math.exp(-5 * dt); m.vy *= Math.exp(-5 * dt); this.mobMove(m, dt); return; }
  const dizzy = m.dizzy > 0 ? (m.dizzy -= dt, 1) : 0;
  switch (m.type) {
    case 'mini': {
      if (m.st === 'latch') {
        const L = m.latch; m.t2 = (m.t2 || 0) + dt;
        if (L.c) { const c = L.c; if (!c.alive || c.seat || m.t > 3.6) { this.unlatch(m); break; } m.x = c.x + L.ox; m.y = c.y + L.oy; if (m.t2 > 0.5) { m.t2 = 0; this.mobHitChar(m, c, 4, 10); } }
        else { if (m.t > 6 || !T.ready) { this.unlatch(m); break; } const p = T.W(L.lx, L.ly); m.x = p.x; m.y = p.y; if (m.t2 > 0.6) { m.t2 = 0; this.truckHurt(1.2, m, 0.05); for (const k of ['b0', 'b1']) { const c = T.seats[k]; if (c && d2(c.x, c.y, m.x, m.y) < 26 * 26) this.mobHitChar(m, c, 3, 0); } } }
        m.ph += dt * 14; break;
      }
      const tg = this.mobTarget(m, D.aggro); m.tgt = tg;
      if (!tg) { if (m.t > 1.2) { m.setSt('idle'); m.wx = m.home.x + rand(-40, 40); m.wy = m.home.y + rand(-30, 30); m.t = 0; } if (m.wx !== undefined) this.mobSteer(m, m.wx, m.wy, 30, dt); this.mobMove(m, dt); break; }
      const p = this.tpos(tg);
      if (m.st === 'lunge') {
        this.mobMove(m, dt); m.z = Math.sin(clamp(m.t / 0.35, 0, 1) * Math.PI) * 8;
        if (this.mobReach(m, tg, m.r)) { m.z = 0; if (tg === 'truck') { const l = T.toLocal(m.x, m.y); m.latch = { lx: clamp(l.lx, -28, 28), ly: clamp(l.ly, -12, 12) }; } else { m.latch = { c: tg, ox: rand(-4, 4), oy: rand(-10, -4) }; tg.latched = (tg.latched || 0) + 1; this.mobHitChar(m, tg, 6, 30); } m.setSt('latch'); this.hearAt('squelch', m.x, m.y, 260, 0.6); break; }
        if (m.t > 0.4) { m.z = 0; m.setSt('recover'); m.cd = 0.8; } break;
      }
      if (m.st === 'recover') { m.vx *= Math.exp(-6 * dt); m.vy *= Math.exp(-6 * dt); this.mobMove(m, dt); if (m.t > 0.45) m.setSt('chase'); break; }
      m.st = 'chase'; const d = this.mobSteer(m, p.x, p.y, D.spd * (dizzy ? 0.5 : 1), dt, Math.sin(m.ph * 1.7) * 0.6); this.mobMove(m, dt);
      if (d < (tg === 'truck' ? 44 : 34) && m.cd <= 0) { const a = Math.atan2(p.y - m.y, p.x - m.x); m.vx = Math.cos(a) * 270 + (tg === 'truck' ? T.vx : 0); m.vy = Math.sin(a) * 270 + (tg === 'truck' ? T.vy : 0); m.setSt('lunge'); if (Math.random() < 0.5) this.hearAt('chitter', m.x, m.y, 260, 0.6); }
      break;
    }
    case 'zombie': {
      const tg = this.mobTarget(m, m.angry ? 420 : D.aggro); m.tgt = tg;
      if (m.st === 'windup') { m.vx *= 0.85; m.vy *= 0.85; this.mobMove(m, dt); if (m.t > 0.75) { m.setSt('smash'); this.roadSmash(m); } break; }
      if (m.st === 'smash') { if (m.t > 0.6) m.setSt('walk'); break; }
      if (!tg) { m.setSt('idle'); m.vx *= 0.9; m.vy *= 0.9; this.mobMove(m, dt); if (Math.random() < dt * 0.15) this.hearAt('groan', m.x, m.y, 260, 0.4); break; }
      const p = this.tpos(tg); if (m.st === 'idle') { m.setSt('walk'); this.hearAt('groan', m.x, m.y, 420, 0.8); }
      const d = this.mobSteer(m, p.x, p.y, D.spd * (m.angry ? 1.5 : 1) * (dizzy ? 0.5 : 1), dt); this.mobMove(m, dt);
      if ((tg === 'truck' ? T.inside(m.x, m.y, 18) : d < 30) && m.cd <= 0) { m.setSt('windup'); m.cd = 1.6; m.ang = Math.atan2(p.y - m.y, p.x - m.x); this.hearAt('roar', m.x, m.y, 400, 0.6); }
      break;
    }
    case 'runner': {
      if (m.st === 'sway' || m.st === 'idle') {
        m.vx *= 0.9; m.vy *= 0.9; this.mobMove(m, dt); m.ph += dt * 1.2;
        if (m.cd <= 0) { const tg = this.mobTarget(m, D.aggro); if (tg && this.I.los(m.x, m.y - 10, this.tpos(tg).x, this.tpos(tg).y - 10)) { m.tgt = tg; m.setSt('crouch'); this.hearAt('groan', m.x, m.y, 520, 0.9); } }
        break;
      }
      if (m.st === 'crouch') { // five seconds of shaking, building up...
        m.vx *= 0.8; m.vy *= 0.8; const p = this.tpos(m.tgt || 'truck'); if (p) m.ang = Math.atan2(p.y - m.y, p.x - m.x);
        if (Math.random() < 0.3) this.spawnParticle(m.x + rand(-4, 4), m.y, { vx: rand(-20, 20), vy: rand(-20, -5), life: 0.4, size: 1, col: '#dfe6f2', grav: 60 });
        if (m.t > 5) { const tg = this.mobTarget(m, 600) || m.tgt; if (!tg || (tg !== 'truck' && !tg.alive)) { m.setSt('sway'); m.cd = 1; break; } m.tgt = tg; m.setSt('charge'); this.hearAt('scream', m.x, m.y, 900, 1, '#ff3a3a'); }
        break;
      }
      if (m.st === 'charge') {
        const tg = m.tgt, p = this.tpos(tg); if (!p || (tg !== 'truck' && (!tg.alive || tg.seat))) { m.setSt('stumble'); break; }
        const want = Math.atan2(p.y + (tg === 'truck' ? T.vy * 0.25 : 0) - m.y, p.x + (tg === 'truck' ? T.vx * 0.25 : 0) - m.x); m.ca = m.ca === undefined ? want : m.ca + clamp(angDiff(m.ca, want), -2.4 * dt, 2.4 * dt);
        const sp = D.spd * (dizzy ? 0.6 : 1); m.vx = Math.cos(m.ca) * sp; m.vy = Math.sin(m.ca) * sp; this.mobMove(m, dt); m.ph += dt * 6;
        if (Math.random() < dt * 2.5) this.hearAt('scream', m.x, m.y, 600, 0.5);
        if (tg === 'truck' ? T.inside(m.x, m.y, 4) : d2(p.x, p.y, m.x, m.y) < 13 * 13) { this.roadRam(m, tg); m.setSt('stumble'); m.ca = undefined; break; }
        if (m.t > 3.4) { m.setSt('stumble'); m.ca = undefined; }
        break;
      }
      if (m.st === 'stumble') { m.vx *= Math.exp(-3 * dt); m.vy *= Math.exp(-3 * dt); this.mobMove(m, dt); if (m.t > 1.6) { m.setSt('sway'); m.cd = 2.2; } break; }
      m.setSt('sway'); break;
    }
    case 'widow': {
      if (m.st === 'lamp') { const T2 = T && T.ready && T.speed > 20 && T.inside(m.x, m.y, 70); let near = T2; for (const c of this.chars) if (c.alive && !c.seat && c.state === 'ground' && d2(c.x, c.y, m.x, m.y) < 70 * 70) near = true; if (near) { m.setSt('unfold'); this.hearAt('widow', m.x, m.y, 500, 1, '#ffd04a'); } break; }
      if (m.st === 'unfold') { if (m.t > 0.8) m.setSt('hunt'); break; }
      const tg = this.mobTarget(m, 360); m.tgt = tg; if (!tg) { m.vx *= 0.9; m.vy *= 0.9; this.mobMove(m, dt); break; }
      const p = this.tpos(tg);
      if (m.st === 'lash') { m.vx *= 0.8; m.vy *= 0.8; if (m.t > 0.45 && !m.struck) { m.struck = true; const ex = m.x + Math.cos(m.la) * 70, ey = m.y - 10 + Math.sin(m.la) * 70; Sound.play('tendril', this.vol(m.x, m.y));
          if (tg === 'truck') { if (T.inside(ex, ey, 14) || T.inside(m.x + Math.cos(m.la) * 40, m.y + Math.sin(m.la) * 40, 10)) { this.truckHurt(6, m, 0.25); T.vx *= 0.75; T.vy *= 0.75; } }
          else for (const c of this.chars) { if (!c.alive || c.seat || c.state !== 'ground') continue; if (segDist(m.x, m.y - 10, ex, ey, c.x, c.y - 8) < 12) { this.mobHitChar(m, c, 22, 40); c.kx -= Math.cos(m.la) * 140; c.ky -= Math.sin(m.la) * 140; } } }
        if (m.t > 0.85) { m.setSt('hunt'); m.struck = false; m.cd = 1.3; } break; }
      const d = this.mobSteer(m, p.x, p.y, D.spd * (dizzy ? 0.5 : 1), dt); this.mobMove(m, dt);
      if (d < (tg === 'truck' ? 80 : 62) && m.cd <= 0) { m.setSt('lash'); m.la = Math.atan2(p.y - 8 - (m.y - 10), p.x - m.x); }
      break;
    }
    case 'hound': {
      const tg = this.mobTarget(m, m.angry ? 460 : D.aggro); m.tgt = tg;
      if (!tg) { m.setSt('prowl'); const a = m.ph * 0.4; this.mobSteer(m, m.home.x + Math.cos(a) * 30, m.home.y + Math.sin(a) * 20, 40, dt); this.mobMove(m, dt); break; }
      if (m.st === 'prowl') { m.setSt('run'); this.hearAt('howl', m.x, m.y, 600, 0.8); }
      if (m.st === 'bite') { m.vx *= 0.7; m.vy *= 0.7; if (tg === 'truck') { const h = T.hubPos(m.wh); m.x = lerp(m.x, h.x, 0.5); m.y = lerp(m.y, h.y, 0.5); } this.mobMove(m, dt, true); if (m.t > 0.35) m.setSt('run'); break; }
      if (tg === 'truck') {
        if (m.wh === undefined) m.wh = Math.random() < 0.5 ? 0 : 1; const h = T.hubPos(m.wh); const d = this.mobSteer(m, h.x + T.vx * 0.15, h.y + T.vy * 0.15, D.spd * (dizzy ? 0.6 : 1), dt); this.mobMove(m, dt);
        if (d < 14 && m.cd <= 0 && T.speed < 215) { m.cd = 1.2; m.setSt('bite'); T.tireT = 6; this.truckHurt(3, m, 0.08); Sound.play('maul', this.vol(m.x, m.y) * 0.8); for (let i = 0; i < 8; i++) this.spawnParticle(h.x, h.y - 3, { vx: rand(-80, 80), vy: rand(-80, 0), life: 0.3, size: 1, col: pick(['#ffd04a', '#fff']), glow: 1, type: 'spark', drag: 3 }); }
      } else { const p = tg; const d = this.mobSteer(m, p.x, p.y, D.spd * 0.8 * (dizzy ? 0.6 : 1), dt, Math.sin(m.ph * 0.9) * 0.3); this.mobMove(m, dt); if (d < 16 && m.cd <= 0) { m.cd = 0.9; m.setSt('bite'); this.mobHitChar(m, p, 10, 60); Sound.play('maul', this.vol(m.x, m.y) * 0.7); } }
      break;
    }
    case 'wailer': {
      const tg = this.mobTarget(m, D.aggro); m.tgt = tg; m.z = 10 + Math.sin(m.ph * 1.3) * 3;
      if (!tg) { this.mobSteer(m, m.home.x + Math.sin(m.ph * 0.3) * 30, m.home.y, 20, dt); this.mobMove(m, dt, true); break; }
      const p = this.tpos(tg), d = Math.sqrt(d2(p.x, p.y, m.x, m.y)); const a = Math.atan2(p.y - m.y, p.x - m.x);
      if (m.st === 'inhale') { m.vx *= 0.9; m.vy *= 0.9; this.mobMove(m, dt, true); if (m.t > 0.9) { m.setSt('scream'); this.rings.push({ x: m.x, y: m.y - 14, r: 6, max: 175, by: m, hit: [] }); this.hearAt('wail', m.x, m.y, 900, 1, '#7af4ff'); for (const o of this.mobs) if (o !== m && o.alive && d2(o.x, o.y, m.x, m.y) < 420 * 420) { o.angry = o.angry || (tg !== 'truck' ? tg : null); if (o.type === 'widow' && o.st === 'lamp') o.setSt('unfold'); } } break; }
      if (m.st === 'scream') { if (m.t > 0.6) { m.setSt('drift'); m.cd = rand(3.4, 4.4); } break; }
      const want = d > 190 ? 1 : d < 140 ? -1 : 0; const sa = a + Math.PI / 2; m.vx += ((Math.cos(a) * want + Math.cos(sa) * 0.6) * D.spd - m.vx) * (1 - Math.exp(-2 * dt)); m.vy += ((Math.sin(a) * want + Math.sin(sa) * 0.6) * D.spd - m.vy) * (1 - Math.exp(-2 * dt));
      if (tg === 'truck' && d > 200) { m.vx += T.vx * 0.6 * dt * 3; m.vy += T.vy * 0.6 * dt * 3; }
      this.mobMove(m, dt, true); if (m.cd <= 0 && d < 260) m.setSt('inhale');
      break;
    }
    case 'burrower': {
      const tg = this.mobTarget(m, D.aggro); m.tgt = tg; const p = tg ? this.tpos(tg) : null;
      if (m.st === 'under') { m.z = 0;
        if (!p) { m.vx *= 0.95; m.vy *= 0.95; this.mobMove(m, dt); break; }
        const d = this.mobSteer(m, p.x, p.y, D.spd * (dizzy ? 0.6 : 1), dt); this.mobMove(m, dt);
        if (Math.random() < 0.5) this.spawnParticle(m.x + rand(-6, 6), m.y + rand(-2, 3), { vx: rand(-15, 15), vy: rand(-25, -5), life: 0.5, size: 1, col: pick(['#e8eef8', '#8a7a70', '#c8d0e0']), grav: 80 });
        if ((tg === 'truck' ? T.inside(m.x, m.y, 2) : d < 14) && m.cd <= 0) { m.setSt('rumble'); this.hearAt('rumble', m.x, m.y, 500, 1, '#ff8a3a'); }
        break; }
      if (m.st === 'rumble') { if (tg === 'truck') { m.x = lerp(m.x, T.x, 0.1); m.y = lerp(m.y, T.y, 0.1); } else if (p) { m.x = lerp(m.x, p.x, 0.05); m.y = lerp(m.y, p.y, 0.05); } if (this.focus && d2(m.x, m.y, this.focus.x, this.focus.y) < 220 * 220) this.cam.trauma = Math.max(this.cam.trauma, 0.25); if (Math.random() < 0.8) this.spawnParticle(m.x + rand(-14, 14), m.y + rand(-6, 6), { vx: rand(-30, 30), vy: rand(-60, -20), life: 0.5, size: randi(1, 2), col: pick(['#e8eef8', '#7a6a60']), grav: 160 }); if (m.t > 0.7) { m.setSt('erupt'); this.roadErupt(m); } break; }
      if (m.st === 'erupt') { m.z = Math.min(1, m.t / 0.25); if (m.t > 0.4) m.setSt('above'); break; }
      if (m.st === 'above') { m.z = 1; m.vx = m.vy = 0; if (p && tg !== 'truck' && d2(p.x, p.y, m.x, m.y) < 28 * 28 && m.cd <= 0) { m.cd = 0.8; this.mobHitChar(m, p, 20, 90); Sound.play('maul', this.vol(m.x, m.y)); } if (m.t > 3.2) { m.setSt('dive'); this.hearAt('squelch', m.x, m.y, 300, 0.8); } break; }
      if (m.st === 'dive') { m.z = Math.max(0, 1 - m.t / 0.5); if (m.t > 0.6) { m.setSt('under'); m.cd = 2.5; } break; }
      m.setSt('under'); break;
    }
  }
  // the truck shoves through little things and gets stopped by big ones
  if (T && T.ready && m.alive && !(m.type === 'burrower' && m.st !== 'above') && m.st !== 'latch' && m.type !== 'wailer' && T.inside(m.x, m.y, m.r * 0.5)) {
    const l = T.toLocal(m.x, m.y), sp = Math.abs(T.vf);
    if (sp > 70 && !(m.type === 'widow' && m.st === 'lamp')) {
      const dmg = sp * (T.armor ? 0.55 : 0.4); const was = m.hp; m.hurt(dmg, T.seats.drive || null, 'truck'); const mass = MOBS[m.type].mass;
      T.vx *= clamp(1 - mass * 0.18, 0.3, 0.97); T.vy *= clamp(1 - mass * 0.18, 0.3, 0.97); if (mass >= 1) { this.truckHurt(mass * 2.5, m, 0.2 + mass * 0.08); T.bump = 0.6; }
      Sound.play('splat', this.vol(m.x, m.y)); this.splatAt(m.x, m.y + 2, m.blood(), 10);
      if (m.alive) { const a = Math.atan2(m.y - T.y, m.x - T.x); m.vx = Math.cos(a) * sp * 0.8; m.vy = Math.sin(a) * sp * 0.8; m.stunT = 1.1; if (m.st === 'charge') { m.setSt('stumble'); m.ca = undefined; } }
    } else { const push = (TRUCK.Wd / 2 + m.r * 0.5) - Math.abs(l.ly); if (Math.abs(l.ly) > 6) { const s = Math.sign(l.ly) || 1; const q = T.W(l.lx, s * (TRUCK.Wd / 2 + m.r * 0.5 + 1)); m.x = q.x; m.y = q.y; } else { const s = Math.sign(l.lx) || 1; const q = T.W(s * (TRUCK.L / 2 + m.r * 0.5 + 1), l.ly); m.x = q.x; m.y = q.y; } }
  }
};
Match.prototype.unlatch = function (m) { if (m.latch && m.latch.c) m.latch.c.latched = Math.max(0, (m.latch.c.latched || 1) - 1); m.latch = null; m.setSt('recover'); m.cd = 1; m.vx = rand(-60, 60); m.vy = rand(-60, 60); };
Match.prototype.roadSmash = function (m) {
  const T = this.truck, ex = m.x + Math.cos(m.ang) * 14, ey = m.y + Math.sin(m.ang) * 10;
  this.shake(0.35, ex, ey); Sound.play('stomp', this.vol(ex, ey) + 0.2); Sound.play('thump', this.vol(ex, ey));
  for (let i = 0; i < 12; i++) this.spawnParticle(ex, ey, { vx: rand(-80, 80), vy: rand(-90, -10), life: 0.6, size: randi(1, 2), col: pick(['#e8eef8', '#c8d0e0', '#8a7a70']), grav: 220 });
  this.parts.push({ x: ex, y: ey, z: 0, vx: 0, vy: 0, vz: 0, life: 0.3, max: 0.3, size: 1, col: '#e8eef8', glow: 0, grav: 0, drag: 0, type: 'ring', r0: 30 });
  for (const c of this.chars) if (c.alive && !c.seat && c.state === 'ground' && d2(c.x, c.y, ex, ey) < 28 * 28) { this.mobHitChar(m, c, 28, 280); }
  if (T.ready && T.inside(ex, ey, 10)) { this.truckHurt(9, m, 0.4); T.bump = 0.8; for (const k of ['b0', 'b1']) { const c = T.seats[k]; if (c && Math.random() < 0.3) this.roadThrow(c, m.ang, 140, 8); } }
};
// a runner slams into someone: they fly
Match.prototype.roadRam = function (m, tg) {
  const T = this.truck; Sound.play('maul', this.vol(m.x, m.y) + 0.2); this.shake(0.4, m.x, m.y);
  if (tg === 'truck') { this.truckHurt(10, m, 0.55); T.bump = 1; const a = Math.atan2(T.y - m.y, T.x - m.x); T.vx += Math.cos(a) * 40; T.vy += Math.sin(a) * 40; for (const k of ['b0', 'b1', 'nav']) { const c = T.seats[k]; if (c && k !== 'nav' && Math.random() < 0.7) { this.damage(c, 10, m, 'mob'); this.roadThrow(c, a, 230, 22); } } }
  else { const a = Math.atan2(tg.y - m.y, tg.x - m.x); this.damage(tg, 18, m, 'mob', a, 0); this.roadThrow(tg, a, 240, 20); }
  for (let i = 0; i < 10; i++) this.spawnParticle(m.x, m.y - 8, { vx: rand(-90, 90), vy: rand(-100, 0), life: 0.4, size: 1, col: '#fff', type: 'spark', drag: 3, glow: 1 });
};
Match.prototype.roadErupt = function (m) {
  const T = this.truck; this.shake(0.6, m.x, m.y); Sound.play('impact', this.vol(m.x, m.y) * 0.6); Sound.play('fw_shriek', this.vol(m.x, m.y) * 0.8);
  for (let i = 0; i < 26; i++) { const a = rand(TAU); this.spawnParticle(m.x, m.y - 4, { vx: Math.cos(a) * rand(40, 160), vy: Math.sin(a) * rand(30, 110) - 60, life: rand(0.5, 1), size: randi(1, 3), col: pick(['#e8eef8', '#8a7a70', '#5a4a44', '#c8d0e0']), grav: 260 }); }
  this.splatAt(m.x, m.y + 2, '#3a2a2a', 18);
  for (const c of this.chars) if (c.alive && !c.seat && c.state === 'ground' && d2(c.x, c.y, m.x, m.y) < 32 * 32) { this.mobHitChar(m, c, 30, 0); this.roadThrow(c, Math.atan2(c.y - m.y, c.x - m.x) || rand(TAU), 150, 30); }
  if (T.ready && T.inside(m.x, m.y, 8)) { this.truckHurt(14, m, 0.7); T.bump = 1.2; T.vx *= 0.4; T.vy *= 0.4; for (const k of ['b0', 'b1']) { const c = T.seats[k]; if (c && Math.random() < 0.5) this.roadThrow(c, rand(TAU), 120, 28); } }
};

/* ---------------- HE ---------------- */
class Pursuer {
  constructor(M, x, y, a) { this.M = M; this.x = x; this.y = y; this.ang = a; this.vx = 0; this.vy = 0; this.z = 520; this.st = 'fall'; this.t = 0; this.spd = 0; this.slow = 0; this.cd = 0; this.ph = 0; this.farT = 0; this.life = 0; this.isMonster = true; this.name = 'HE'; this.team = MOBTEAM; this.dmg = 0; this.kills = 0; this.alive = true; this.flash = 0; this.legs = null; this.id = -9; }
  grow() { }
  setSt(s) { this.st = s; this.t = 0; }
  hurt(dmg, by) { if (this.M.netClient) return; this.slow = Math.min(0.24, this.slow + dmg * 0.0016); this.flash = 0.06; if (by && by.isPlayer) { this.M.text(this.x + rand(-10, 10), this.y - 90, '✕', '#ff5a4a'); this.M.hitmark = 0.15; Sound.play('hit', 0.5); } for (let i = 0; i < 2; i++) this.M.spawnParticle(this.x + rand(-10, 10), this.y - 60, { vx: rand(-50, 50), vy: rand(-50, 20), life: 0.3, size: 1, col: '#2a1a2a', grav: 200 }); }
  update(dt) {
    const M = this.M, T = M.truck; this.t += dt; this.ph += dt; this.flash -= dt; this.cd -= dt; this.slow = Math.max(0, this.slow - dt * 0.07); this.life += dt;
    if (this.st === 'fall') { this.z = Math.max(0, 520 * (1 - this.t / 1.1)); if (this.t >= 1.1) { this.z = 0; this.setSt('roar'); M.pursuerLand(this); } return; }
    if (this.st === 'roar') { if (this.t > 1.5) { this.setSt('chase'); } return; }
    if (this.st === 'leave') { this.z += dt * 420; this.x += this.vx * dt; this.y += this.vy * dt; if (this.t > 1.4) this.setSt('gone'); return; }
    if (this.st === 'gone') return;
    // who: the truck (if anyone's in it), or whoever is still on foot
    let tg = T.ready && T.occupants().length ? T : null; let bd = tg ? d2(T.x, T.y, this.x, this.y) : 1e12;
    for (const c of M.chars) if (c.alive && !c.seat && c.state === 'ground') { const d = d2(c.x, c.y, this.x, this.y); if (d < bd * 0.6 || !tg) { if (d < bd || !tg) { tg = c; bd = d; } } }
    if (!tg) tg = T; const dist = Math.sqrt(bd);
    // ends: outran, too long, or you reached the lights of Grandma's valley
    if (dist > BOSS.lose) this.farT += dt; else this.farT = Math.max(0, this.farT - dt * 0.5);
    if (this.farT > 8 || this.life > BOSS.life || T.x > (M.I.spec.finish - 220) * TS) { M.pursuerLeave(this, this.farT > 8 ? 'lost' : this.life > BOSS.life ? 'tired' : 'lights'); return; }
    // he runs along the road, leaping anything in the way
    const want = Math.min(BOSS.spd, 60 + this.t * 70) * (1 - this.slow); this.spd = lerp(this.spd, want, 1 - Math.exp(-2 * dt));
    let tx = tg.x + (tg.vx || 0) * 0.3, ty = tg.y + (tg.vy || 0) * 0.3;
    if (dist > 140) { const cx = clamp(Math.floor((this.x + Math.cos(this.ang) * 60) / TS), 0, M.I.W - 1); const rc = M.I.roadC[cx]; if (!isNaN(rc) && Math.abs(tg.x - this.x) > 100) { tx = this.x + Math.sign(tg.x - this.x) * 120; ty = rc * TS; } }
    const a = Math.atan2(ty - this.y, tx - this.x); this.ang = lerpAng(this.ang, a, 1 - Math.exp(-3.2 * dt));
    this.vx = Math.cos(this.ang) * this.spd; this.vy = Math.sin(this.ang) * this.spd; this.x += this.vx * dt; this.y = clamp(this.y + this.vy * dt, 40, (RD.H - 2) * TS);
    if (Math.random() < dt * 0.35) M.hearAt('he_growl', this.x, this.y, 1200, 1, '#ff3a3a');
    // claws
    if (this.st === 'swipe') { if (this.t > 0.38 && !this.struck) { this.struck = true; M.pursuerSwipe(this); } if (this.t > 0.8) { this.setSt('chase'); this.struck = false; } }
    else if (this.cd <= 0) { const reach = tg === T ? T.inside(this.x + Math.cos(this.ang) * 30, this.y + Math.sin(this.ang) * 30, 26) : dist < 44; if (reach) { this.setSt('swipe'); this.cd = 1.6; M.hearAt('he_roar', this.x, this.y, 900, 1, '#ff3a3a'); } }
    if (this.st === 'chase' && Math.random() < 0.4) M.spawnParticle(this.x + rand(-20, 20), this.y + rand(-4, 4), { vx: rand(-30, 30) - this.vx * 0.1, vy: rand(-40, -10), life: 0.6, size: randi(1, 3), col: pick(['#e8eef8', '#c8d0e0']), grav: 120 });
  }
}
Match.prototype.pursuerLand = function (B) {
  this.shake(1, B.x, B.y); Sound.play('impact', 1); Sound.play('unleash', 0.9); this.hearAt('he_roar', B.x, B.y, 3000, 1, '#ff3a3a');
  for (let i = 0; i < 50; i++) { const a = rand(TAU); this.spawnParticle(B.x, B.y, { vx: Math.cos(a) * rand(60, 260), vy: Math.sin(a) * rand(40, 160) - 40, life: rand(0.6, 1.3), size: randi(2, 4), col: pick(['#e8eef8', '#c8d0e0', '#8a8ea0']), type: 'smoke', drag: 2 }); }
  this.parts.push({ x: B.x, y: B.y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.6, max: 0.6, size: 1, col: '#ffffff', glow: 1, grav: 0, drag: 0, type: 'ring', r0: 120 });
  this.splatAt(B.x, B.y, '#1a1a2a', 30);
  for (const c of this.chars) if (c.alive && !c.seat && c.state === 'ground' && d2(c.x, c.y, B.x, B.y) < 110 * 110) { this.damage(c, 20, B, 'mob'); this.roadThrow(c, Math.atan2(c.y - B.y, c.x - B.x), 260, 24); }
  this.tellAll('banner', ['HE IS HERE', 'DRIVE. FULL SPEED. DO NOT STOP.', '#ff2a2a', 3]);
};
Match.prototype.pursuerSwipe = function (B) {
  const T = this.truck; const hx = B.x + Math.cos(B.ang) * 40, hy = B.y + Math.sin(B.ang) * 40; Sound.play('maul', 1); Sound.play('thump', 1); this.shake(0.9);
  for (let i = 0; i < 18; i++) this.spawnParticle(hx, hy - 10, { vx: rand(-120, 120), vy: rand(-120, 20), life: 0.4, size: 1, col: pick(['#ffd04a', '#fff']), type: 'spark', drag: 3, glow: 1 });
  if (T.ready && T.inside(hx, hy, 28)) { this.truckHurt(22, B, 0.9); T.bump = 1.4; const a = B.ang + rand(-0.5, 0.5); T.vx += Math.cos(a) * 70; T.vy += Math.sin(a) * 70; for (const k of ['b0', 'b1']) { const c = T.seats[k]; if (c && Math.random() < 0.6) { this.damage(c, 25, B, 'mob'); this.roadThrow(c, a + rand(-1, 1), 200, 30); } } }
  for (const c of this.chars) if (c.alive && !c.seat && c.state === 'ground' && d2(c.x, c.y, hx, hy) < 46 * 46) { this.damage(c, 60, B, 'mob'); this.roadThrow(c, B.ang, 280, 34); }
};
Match.prototype.pursuerLeave = function (B, why) {
  B.setSt('leave'); B.vx = Math.cos(B.ang + Math.PI) * 120; B.vy = -60; this.hearAt('he_roar', B.x, B.y, 3000, 0.8, '#ff3a3a');
  this.tellAll('banner', [why === 'lights' ? "HE WON'T FOLLOW YOU HERE" : why === 'lost' ? 'YOU LOST HIM' : 'HE FELL BACK', '...for now.', '#ff8a7a', 3]); Music.intensity = 0;
};

/* ---------------- drawing ---------------- */
function mobRope(g, pts, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
function drawMob(g, m, t) {
  const x = Math.round(m.x), y = Math.round(m.y), ph = m.ph, F = m.flash > 0, fl = Math.cos(m.ang) < 0 ? -1 : 1;
  const C = (c) => F ? '#ffffff' : c;
  g.fillStyle = 'rgba(10,12,30,0.3)';
  switch (m.type) {
    case 'mini': {
      g.save(); g.translate(x, y); g.scale(1.3, 1.3); g.translate(-x, -y);
      const z = m.z || 0, sq = m.st === 'lunge' ? 1.35 : 1, bob = Math.sin(ph * 3) * 1;
      if (m.st !== 'latch') { g.beginPath(); g.ellipse(x, y + 1, 6, 2.5, 0, 0, TAU); g.fill(); }
      const by = y - 5 - z + bob;
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.sin(ph * 4 + k) * 0.4; const L = 6 + Math.sin(ph * 5 + k * 2) * 2; mobRope(g, [[x, by], [x + Math.cos(a) * L * 0.6, by + Math.sin(a) * L * 0.4 + 2], [x + Math.cos(a + 0.4) * L, y - z + Math.sin(a) * 2 + 1]], 1.5, C('#7a1420')); }
      g.fillStyle = C('#5a0a14'); g.beginPath(); g.ellipse(x, by + 1, 6 * sq, 4.5 / sq, m.ang * 0.2, 0, TAU); g.fill();
      g.fillStyle = C('#a8202e'); g.beginPath(); g.ellipse(x, by, 5.5 * sq, 4 / sq, m.ang * 0.2, 0, TAU); g.fill();
      g.fillStyle = C('#e0485a'); g.fillRect(x - 3, by - 3, 3, 1); g.fillStyle = '#ff9aa8'; g.fillRect(x - 2, by - 3, 1, 1);
      const open = m.st === 'lunge' || m.st === 'latch' ? 2 + Math.abs(Math.sin(ph * 10)) * 2 : 1; g.fillStyle = '#1a0206'; g.fillRect(x + fl * 2 - 1, by - open / 2, 2, open + 1); g.fillStyle = '#f4e8dc'; g.fillRect(x + fl * 2 - 1, by - open / 2, 1, 1); g.fillRect(x + fl * 2, by + open / 2, 1, 1);
      g.fillStyle = '#ffd04a'; g.fillRect(x - fl * 2, by - 2, 1, 1); g.fillRect(x - fl * 3 + fl, by - 1, 1, 1);
      g.restore(); break;
    }
    case 'zombie': {
      g.beginPath(); g.ellipse(x, y + 1, 12, 4, 0, 0, TAU); g.fill();
      const walk = m.st === 'walk' ? Math.sin(ph * 2.2) : 0, lean = m.st === 'windup' ? -0.15 : 0.1 + Math.abs(walk) * 0.05, up = m.st === 'windup' ? clamp(m.t / 0.6, 0, 1) : m.st === 'smash' ? 1 - clamp(m.t / 0.15, 0, 1) : 0;
      g.save(); g.translate(x, y); g.scale(fl, 1);
      // legs
      g.fillStyle = C('#2a2a34'); g.fillRect(-5 + walk * 2, -9, 4, 9); g.fillRect(1 - walk * 2, -9, 4, 9); g.fillStyle = C('#1a1a22'); g.fillRect(-6 + walk * 2, -1, 5, 2); g.fillRect(1 - walk * 2, -1, 5, 2);
      g.rotate(lean);
      // bloated body + torn parka
      g.fillStyle = C('#6a7a5a'); g.beginPath(); g.ellipse(0, -16, 9, 10, 0, 0, TAU); g.fill();
      g.fillStyle = C('#8a9a74'); g.beginPath(); g.ellipse(1, -15, 7, 8, 0, 0, TAU); g.fill();
      g.fillStyle = C('#3a4a5a'); g.beginPath(); g.moveTo(-9, -20); g.lineTo(-2, -26); g.lineTo(2, -22); g.lineTo(-4, -10); g.lineTo(-9, -12); g.fill(); g.fillStyle = C('#2a3a4a'); g.fillRect(-8, -18, 3, 1); g.fillRect(-7, -14, 2, 1);
      g.fillStyle = C('#c8d070'); for (const [px, py] of [[4, -18], [2, -12], [6, -14], [-1, -20]]) g.fillRect(px, py, 2, 2); g.fillStyle = C('#5a3a3a'); g.fillRect(3, -16, 4, 1); g.fillRect(3, -14, 4, 1);
      // small sunken head
      g.fillStyle = C('#7a8a66'); g.fillRect(-1, -30, 7, 6); g.fillStyle = C('#5a6a4a'); g.fillRect(-1, -25, 7, 1); g.fillStyle = '#c8ff5a'; g.fillRect(3, -28, 1, 1); g.fillRect(5, -28, 1, 1); g.fillStyle = '#1a1a10'; g.fillRect(3, -26, 3, 1);
      // the huge arm
      const ax = 6, ay = -20; const aa = lerp(0.9, -2.3, up); const ex = ax + Math.cos(aa) * 9, ey = ay + Math.sin(aa) * 9, hx = ex + Math.cos(aa + (up ? -0.3 : 0.3)) * 9, hy = ey + Math.sin(aa + (up ? -0.3 : 0.3)) * 9;
      mobRope(g, [[ax, ay], [ex, ey], [hx, hy]], 4, C('#7a8a66')); g.fillStyle = C('#9aaa84'); g.beginPath(); g.arc(hx, hy, 4, 0, TAU); g.fill(); g.fillStyle = C('#5a6a4a'); g.fillRect(hx - 2, hy, 4, 1);
      mobRope(g, [[-6, -20], [-8, -14], [-7, -9]], 2, C('#5a6a4a'));
      g.restore();
      if (m.st === 'windup') { g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 30); g.strokeStyle = '#ff4a4a'; g.beginPath(); g.ellipse(x + Math.cos(m.ang) * 14, y + Math.sin(m.ang) * 10, 26, 12, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      break;
    }
    case 'runner': {
      g.beginPath(); g.ellipse(x, y + 1, 6, 2, 0, 0, TAU); g.fill();
      const crouch = m.st === 'crouch', charge = m.st === 'charge', stum = m.st === 'stumble';
      const sway = charge ? Math.sin(ph * 2.4) * 0.6 : crouch ? Math.sin(t * 40) * 0.05 : stum ? Math.sin(ph) * 0.35 : Math.sin(ph * 1.25) * 0.32;
      const sq = crouch ? 0.62 : 1; const lean = charge ? 0.45 : 0;
      g.save(); g.translate(x, y); g.scale(fl, 1); g.rotate(sway + lean);
      const run = charge ? Math.sin(ph * 3) : 0;
      mobRope(g, [[-1, 0], [-2 + run * 3, -6 * sq], [-1, -11 * sq]], 2, C('#a8a49c')); mobRope(g, [[2, 0], [3 - run * 3, -6 * sq], [1, -11 * sq]], 2, C('#bcb8b0'));
      g.fillStyle = C('#c8c4bc'); g.fillRect(-2, Math.round(-19 * sq), 4, Math.round(9 * sq)); g.fillStyle = C('#9a968e'); g.fillRect(-2, Math.round(-15 * sq), 1, 3); g.fillRect(1, Math.round(-13 * sq), 1, 2);
      const ar = crouch ? 2.6 : charge ? 2.4 + Math.sin(ph * 3) * 0.4 : 1.4 + Math.sin(ph * 1.25) * 0.3; for (const s of [-1, 1]) { const sx = s * 2, sy = -17 * sq; const ex = sx + Math.cos(ar + (s > 0 ? 0 : 0.3)) * 5 * -s * 0.6, ey = sy + Math.sin(ar) * 5; mobRope(g, [[sx, sy], [ex, ey]], 1.6, C('#b8b4ac')); g.fillStyle = '#5a1a1a'; g.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2); }
      const nk = crouch ? -21 * sq : -24; mobRope(g, [[0, -19 * sq], [1, nk + 2]], 1.6, C('#c8c4bc'));
      g.save(); g.translate(1, nk - 2); g.rotate(charge ? -0.3 : 0.5 + Math.sin(ph * 0.7) * 0.2);
      g.fillStyle = C('#d8d4cc'); g.beginPath(); g.ellipse(0, 0, 3, 4, 0, 0, TAU); g.fill();
      const mo = charge ? 3 : crouch ? 1.5 : 1; g.fillStyle = '#100808'; g.beginPath(); g.ellipse(1.5, 1, 1.2, mo, 0, 0, TAU); g.fill(); if (charge) { g.fillStyle = '#8a1a1a'; g.fillRect(1, 1, 1, 2); }
      g.fillStyle = '#ffffff'; g.fillRect(1, -2, 1, 1); g.fillRect(-1, -2, 1, 1); g.restore();
      g.restore();
      if (crouch) { const k = clamp(m.t / 5, 0, 1); g.globalAlpha = 0.25 + k * 0.5; g.strokeStyle = '#ff3a3a'; g.beginPath(); g.arc(x, y - 8, 10 + (1 - k) * 8, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.globalAlpha = 1; }
      break;
    }
    case 'widow': {
      if (m.st === 'lamp') { drawRoadProp(g, { type: 'lamp', x, y, seed: m.id, widow: 1 }, t); break; }
      g.beginPath(); g.ellipse(x, y + 1, 10, 3, 0, 0, TAU); g.fill();
      const un = m.st === 'unfold' ? clamp(m.t / 0.8, 0, 1) : 1, walk = Math.sin(ph * 2);
      for (let k = 0; k < 4; k++) { const s = k < 2 ? -1 : 1, f = k % 2 ? 1 : -1; const kx = x + s * 11 * un, ky = y - 18 - 4 * un + (k % 2 ? walk : -walk) * 2; const fx = x + s * (15 + f * 4) * un, fy = y + f * 3; mobRope(g, [[x, y - 8], [kx, ky], [fx, fy]], 1.5, C('#1a1a24')); g.fillStyle = C('#3a3a4a'); g.fillRect(Math.round(kx) - 1, Math.round(ky) - 1, 2, 2); }
      g.fillStyle = C('#2a2230'); g.beginPath(); g.ellipse(x, y - 9, 5, 4, 0, 0, TAU); g.fill(); g.fillStyle = C('#3a3040'); g.fillRect(x - 3, y - 12, 6, 2);
      const ny = y - 9 - 22 * un; mobRope(g, [[x, y - 10], [x + fl * 2, y - 18 * un], [x + fl * 4 * un, ny]], 2, C('#2a2a34'));
      g.fillStyle = '#3a3a44'; g.fillRect(x + fl * 4 * un - 3, ny - 1, 7, 2); g.fillStyle = '#ffd890'; g.fillRect(x + fl * 4 * un - 2, ny + 1, 5, 5); g.fillStyle = '#fff4d0'; g.fillRect(x + fl * 4 * un - 1, ny + 2, 2, 2); g.fillStyle = '#3a3a44'; g.fillRect(x + fl * 4 * un - 3, ny + 6, 7, 1);
      g.fillStyle = '#100810'; g.fillRect(x - 1, y - 9, 3, 5); g.fillStyle = '#e8e0d0'; g.fillRect(x - 1, y - 9, 1, 2); g.fillRect(x + 1, y - 6, 1, 2);
      if (m.st === 'lash') { const k = clamp(m.t / 0.45, 0, 1), L = m.t < 0.45 ? 20 * k : 70 * (1 - clamp((m.t - 0.45) / 0.4, 0, 1)) + 10; g.globalAlpha = m.t < 0.45 ? 0.35 : 1; mobRope(g, [[x, y - 10], [x + Math.cos(m.la) * L * 0.5, y - 14 + Math.sin(m.la) * L * 0.5], [x + Math.cos(m.la) * L, y - 10 + Math.sin(m.la) * L]], m.t < 0.45 ? 1 : 2, m.t < 0.45 ? '#ff4a4a' : C('#1a1a24')); g.globalAlpha = 1; }
      break;
    }
    case 'hound': {
      g.beginPath(); g.ellipse(x, y + 1, 9, 3, 0, 0, TAU); g.fill();
      const run = m.st === 'run' || m.st === 'bite' ? Math.sin(ph * 2.6) : Math.sin(ph) * 0.3;
      g.save(); g.translate(x, y); g.scale(fl * 1.4, 1.4);
      for (const [lx, o] of [[-6, 0], [-3, 1.6], [4, 0.8], [7, 2.4]]) { const a = run * (o > 1 ? -1 : 1) * 0.6; mobRope(g, [[lx, -7], [lx + Math.sin(a) * 3, -3], [lx + Math.sin(a) * 4, 0]], 1.5, C('#7a7e88')); }
      g.fillStyle = C('#5a3a2a'); g.fillRect(-8, -11, 15, 5); g.fillStyle = C('#8a5a3a'); g.fillRect(-7, -12, 6, 3); g.fillRect(0, -12, 6, 3); g.fillStyle = C('#a86a3a'); g.fillRect(-6, -12, 2, 1); g.fillRect(2, -12, 3, 1); g.fillStyle = C('#3a2a22'); g.fillRect(-8, -7, 15, 1);
      g.fillStyle = '#c83a2a'; g.fillRect(-2, -8, 4, 1); g.fillStyle = '#4af0ff'; g.fillRect(-1, -8, 1, 1);
      mobRope(g, [[-8, -10], [-11, -12 - run], [-13, -11]], 1, C('#7a7e88'));
      const jaw = m.st === 'bite' ? 3 : 1; g.fillStyle = C('#6a6e78'); g.fillRect(6, -13, 7, 4); g.fillStyle = C('#4a4e58'); g.fillRect(7, -9 + jaw - 1, 6, 2); g.fillStyle = '#e8e8ec'; for (let k = 0; k < 3; k++) { g.fillRect(8 + k * 2, -10, 1, 1); g.fillRect(8 + k * 2, -9 + jaw - 1, 1, 1); }
      g.fillStyle = '#fff4c8'; g.fillRect(11, -13, 2, 2); g.fillStyle = '#ffd04a'; g.fillRect(8, -13, 2, 1);
      g.restore(); break;
    }
    case 'wailer': {
      const z = m.z || 10, inh = m.st === 'inhale' ? clamp(m.t / 0.9, 0, 1) : 0, scr = m.st === 'scream';
      g.fillStyle = 'rgba(10,12,30,0.2)'; g.beginPath(); g.ellipse(x, y + 1, 8, 2.5, 0, 0, TAU); g.fill();
      const top = y - z - 22 - inh * 4; g.globalAlpha = 0.88;
      g.fillStyle = C('#b8d8e0'); g.beginPath(); g.moveTo(x - 6, top + 6); g.quadraticCurveTo(x, top - 3, x + 6, top + 6); for (let k = 0; k <= 6; k++) { const hx = x + 8 - k * 16 / 6, hy = y - z + Math.sin(ph * 4 + k) * 2 + (k % 2) * 3; g.lineTo(hx, hy); } g.closePath(); g.fill();
      g.fillStyle = C('#d8f0f4'); g.beginPath(); g.ellipse(x, top + 7, 4.5, 6 + inh * 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#05080c'; g.fillRect(x - 3, top + 3, 2, 4 + inh * 2); g.fillRect(x + 1, top + 3, 2, 4 + inh * 2);
      const mo = scr ? 8 : 3 + inh * 3; g.beginPath(); g.ellipse(x, top + 11 + inh * 2, 1.5 + (scr ? 1.5 : inh), mo / 2, 0, 0, TAU); g.fill();
      break;
    }
    case 'burrower': {
      if (m.st === 'under' || m.st === 'rumble') {
        const r = m.st === 'rumble' ? 10 + m.t * 10 : 7; g.fillStyle = 'rgba(140,130,150,0.5)'; g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = '#eef2fa'; g.beginPath(); g.ellipse(x, y - 1, r * 0.8, r * 0.32, 0, 0, TAU); g.fill();
        g.strokeStyle = '#5a4a44'; g.lineWidth = 1; for (let k = 0; k < (m.st === 'rumble' ? 7 : 3); k++) { const a = k * 2.1 + Math.floor(t * (m.st === 'rumble' ? 16 : 4)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.45); g.stroke(); }
        break;
      }
      const z = m.z || 0, H = 28 * z, snap = Math.abs(Math.sin(t * 7));
      g.fillStyle = '#100a10'; g.beginPath(); g.ellipse(x, y, 14, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#e8eef8'; g.beginPath(); g.ellipse(x, y + 2, 15, 4, 0, 0, Math.PI); g.fill();
      for (let k = 0; k < 5; k++) { const sy = y - (k / 5) * H, w = 9 - k * 0.6 + Math.sin(t * 5 + k) * 0.6, sw = Math.sin(t * 3 + k * 0.8) * 2 * z; g.fillStyle = C(k % 2 ? '#7a4a6a' : '#6a3a5a'); g.beginPath(); g.ellipse(x + sw, sy - 3, w, 4, 0, 0, TAU); g.fill(); g.fillStyle = C('#3a2a3a'); g.fillRect(Math.round(x + sw - w + 1), Math.round(sy - 4), 3, 2); g.fillRect(Math.round(x + sw + w - 4), Math.round(sy - 4), 3, 2); }
      const hy = y - H - 6, open = 4 + snap * 5 * z; g.fillStyle = C('#5a2a4a'); g.beginPath(); g.ellipse(x, hy, 11, 7, 0, 0, TAU); g.fill();
      g.fillStyle = '#2a0a14'; g.beginPath(); g.ellipse(x, hy, 8, open * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = '#5a0a1a'; g.beginPath(); g.ellipse(x, hy + 1, 4, open * 0.3, 0, 0, TAU); g.fill();
      g.fillStyle = '#f0e8dc'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.fillRect(Math.round(x + Math.cos(a) * 8), Math.round(hy + Math.sin(a) * open * 0.6), 1, 2); }
      break;
    }
  }
  if (m.flash > 0 && m.type !== 'widow') { g.globalAlpha = 0.3; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - m.h / 2, m.r + 2, m.h / 2 + 2, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
}
// HE: an emaciated giant on six limbs, an elk skull wearing a crown of tangled Christmas lights
function drawPursuer(g, B, t) {
  if (B.st === 'gone') return; const x = Math.round(B.x), y = Math.round(B.y), z = B.z || 0, F = B.flash > 0; const fl = Math.cos(B.ang) < 0 ? -1 : 1;
  const C = c => F ? '#ffffff' : c; const gait = B.st === 'chase' ? B.ph * (2 + B.spd / 70) : B.ph * 0.8;
  const sh = clamp(1 - z / 500, 0.2, 1); g.fillStyle = `rgba(8,6,20,${0.45 * sh})`; g.beginPath(); g.ellipse(x, y + 2, 58 * sh, 16 * sh, 0, 0, TAU); g.fill();
  const yy = y - z, rear = B.st === 'roar' ? Math.sin(clamp(B.t / 0.4, 0, 1) * Math.PI) * 14 : 0, sw = B.st === 'swipe' ? clamp(B.t / 0.38, 0, 1) : 0;
  g.save(); g.translate(x, yy); g.scale(fl, 1);
  const bodyY = -58 - Math.sin(gait * 2) * 3 - rear;
  // four long back legs
  for (let k = 0; k < 4; k++) { const side = k % 2 ? 1 : -1, o = k < 2 ? 0 : Math.PI, ph = gait + o + (side > 0 ? 0.5 : 0); const fx = -28 + (k < 2 ? -10 : 8) + Math.sin(ph) * 22, fy = side * 6 + 0, lift = Math.max(0, Math.cos(ph)) * 10; const hipx = -18 + (k < 2 ? -8 : 4), hipy = bodyY + 8; const kx = (hipx + fx) / 2 - 16, ky = hipy - 22; mobRope(g, [[hipx, hipy], [kx, ky], [fx, fy - lift]], 3, C(k % 2 ? '#141018' : '#1e1826')); g.fillStyle = C('#d8d0c0'); g.fillRect(Math.round(kx) - 1, Math.round(ky) - 1, 3, 3); }
  // tattered coat strips trailing behind
  for (let k = 0; k < 6; k++) { const sx = -30 + k * 3, sy = bodyY - 6 + k * 2; mobRope(g, [[sx, sy], [sx - 14 - Math.sin(t * 6 + k) * 5, sy + 6], [sx - 26 - Math.sin(t * 7 + k * 2) * 8, sy + 14 + Math.sin(t * 5 + k) * 4]], 2.5, C(k % 2 ? '#1a1422' : '#241c2e')); }
  // torso
  g.fillStyle = C('#1e1826'); g.beginPath(); g.ellipse(-12, bodyY, 30, 13, -0.18, 0, TAU); g.fill();
  g.fillStyle = C('#2a2236'); g.beginPath(); g.ellipse(-8, bodyY - 3, 24, 9, -0.18, 0, TAU); g.fill();
  // ribs with the glowing heart
  const beat = 0.6 + 0.4 * Math.abs(Math.sin(t * (B.st === 'chase' ? 7 : 3)));
  g.fillStyle = `rgba(255,90,42,${beat})`; g.beginPath(); g.ellipse(-6, bodyY + 2, 7, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd08a'; g.fillRect(-8, bodyY + 1, 3, 2);
  g.strokeStyle = C('#d8d0c0'); g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const rx = -22 + k * 5; g.beginPath(); g.moveTo(rx, bodyY - 8); g.quadraticCurveTo(rx + 3, bodyY + 4, rx + 1, bodyY + 10); g.stroke(); }
  g.fillStyle = C('#d8d0c0'); for (let k = 0; k < 8; k++) g.fillRect(-36 + k * 5, bodyY - 12 + Math.abs(k - 4), 2, 2);
  // the two great arms with long claws
  for (const side of [-1, 1]) { const ph = gait + (side > 0 ? Math.PI : 0); const reach = sw ? lerp(0, 34, sw) : 0; const sx = 8, sy = bodyY - 4 + side * 2; const hx = 36 + Math.sin(ph) * 14 + reach, hy = (side * 5) - Math.max(0, Math.cos(ph)) * 8 - reach * 0.8; const ex = (sx + hx) / 2 + 6, ey = Math.min(sy, hy) - 14; mobRope(g, [[sx, sy], [ex, ey], [hx, hy]], 4, C(side > 0 ? '#1a1422' : '#241c2e')); for (let c = 0; c < 3; c++) mobRope(g, [[hx, hy], [hx + 9 + c * 2, hy - 3 + c * 3], [hx + 12 + c * 3, hy + 2 + c * 3]], 1.5, C('#e8e0d0')); }
  // neck and the skull
  const hx = 34, hy = bodyY - 26 + Math.sin(gait * 2 + 1) * 2 - rear * 0.5; mobRope(g, [[10, bodyY - 6], [22, bodyY - 18], [hx - 4, hy + 4]], 6, C('#1e1826')); for (let k = 0; k < 4; k++) g.fillRect(12 + k * 5, Math.round(bodyY - 9 - k * 4), 2, 2);
  g.fillStyle = C('#e8e0d0'); g.beginPath(); g.moveTo(hx - 8, hy - 6); g.lineTo(hx + 8, hy - 5); g.lineTo(hx + 18, hy + 1); g.lineTo(hx + 16, hy + 4); g.lineTo(hx + 4, hy + 6); g.lineTo(hx - 7, hy + 4); g.closePath(); g.fill();
  g.fillStyle = C('#b8b0a0'); g.fillRect(hx + 4, hy + 2, 12, 1); const jaw = B.st === 'roar' || B.st === 'swipe' ? 7 : 2 + Math.sin(t * 4) * 1; g.fillStyle = C('#d8d0c0'); g.beginPath(); g.moveTo(hx - 2, hy + 4); g.lineTo(hx + 15, hy + 4 + jaw); g.lineTo(hx + 12, hy + 6 + jaw); g.lineTo(hx - 3, hy + 7); g.fill();
  g.fillStyle = '#0a0610'; g.beginPath(); g.ellipse(hx + 1, hy - 1, 3, 3, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(hx, hy - 2, 2, 2); g.fillStyle = '#3a3040'; g.fillRect(hx + 13, hy, 2, 1);
  // antlers, wrapped in a tangle of dead Christmas lights
  const bulbs = [];
  for (const s of [-1, 1]) {
    const bx = hx - 4 + s * 3, by = hy - 6; const pts = [[bx, by], [bx - 6, by - 14], [bx - 4, by - 28], [bx - 12, by - 40]]; mobRope(g, pts, 2.5, C(s > 0 ? '#c8c0b0' : '#a8a090'));
    for (const [i, L, a] of [[1, 10, -0.9], [2, 12, 0.7], [2, 9, -1.6], [3, 8, 0.3]]) { const [px, py] = pts[i]; const ex = px + Math.cos(a - 1.57) * L * (s > 0 ? 1 : 0.85), ey = py + Math.sin(a - 1.57) * L; mobRope(g, [[px, py], [ex, ey]], 1.5, C('#c8c0b0')); bulbs.push([ex, ey]); }
    for (let k = 0; k < 3; k++) { const [px, py] = pts[k + 1]; bulbs.push([px + 2, py + 3]); }
  }
  g.strokeStyle = '#2a3a2a'; g.lineWidth = 1; g.beginPath(); bulbs.forEach(([bx, by], i) => i ? g.lineTo(bx, by + 2) : g.moveTo(bx, by + 2)); g.stroke();
  const cols = ['#ff3a3a', '#5aff6a', '#ffd04a', '#4ab0ff']; bulbs.forEach(([bx, by], i) => { const on = Math.sin(t * 5 + i * 1.7) > -0.3 && (i * 7) % 5 !== 0; g.fillStyle = on ? cols[i % 4] : '#3a3a3a'; g.fillRect(Math.round(bx) - 1, Math.round(by) + 1, 2, 3); });
  g.restore();
  B._bulbs = bulbs.map(([bx, by]) => [x + bx * fl, yy + by]); B._eye = [x + (hx) * fl, yy + hy - 1]; B._heart = [x - 6 * fl, yy + bodyY + 2];
}
