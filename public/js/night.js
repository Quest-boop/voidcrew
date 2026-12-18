'use strict';
/* ===================== VOIDCREW ROYALE — SURVIVE THE NIGHT =====================
   PvPvE horror royale: a pitch-black, bigger island, flashlights on every gun, and an apex
   horror that crashes down in a meteor 30 seconds in. For now the horror is always the
   Fleshweaver (Carrion-inspired biomass). Players never get told what it is.            */
const NIGHT = { release: 30, meteorFall: 3.2, stun: 25, mapN: 176 };

/* ---------------- flashlights ---------------- */
// beam shape of a character's light: gun beams are narrow and long, an empty hand only has the suit lamp
Match.prototype.beamOf = function (c) {
  if (!c.alive || c.state !== 'ground' || c.knocked || !c.lightOn) return null;
  const it = this.held(c); let range, half, pow;
  if (it && it.kind === 'gun') { range = 128 + it.rar * 11 + (it.att && it.att.scope ? 26 : 0); half = c.ads ? 0.2 : 0.31; pow = 1; if (c.ads) range *= 1.22; }
  else { range = 62; half = 0.55; pow = 0.55; }
  // flicker + dip while swapping weapons
  const f = 0.9 + 0.1 * Math.sin(this.t * 23 + c.id * 1.7) * Math.sin(this.t * 7.3 + c.id); let k = f;
  if (((this.t * 3.1 + c.id * 0.37) % 9) < 0.08) k *= 0.35; // the odd stutter
  if (c.lightDip > 0) k *= 0.25 + (1 - c.lightDip / 0.4) * 0.75;
  const a = c.aim, ox = c.x + Math.cos(a) * 9, oy = c.y - 7 + Math.sin(a) * 9;
  return { ox, oy, a, range, half, pow: pow * k };
};
// is world point (x, y at chest height) inside c's beam?
Match.prototype.inBeam = function (c, x, y, pad) {
  const b = this.beamOf(c); if (!b) return false; const dx = x - b.ox, dy = y - b.oy, d = Math.hypot(dx, dy);
  if (d > b.range + (pad || 0)) return false; if (d > 14 && Math.abs(angDiff(b.a, Math.atan2(dy, dx))) > b.half + (pad ? 0.06 : 0)) return false;
  return this.I.los(b.ox, b.oy, x, y);
};
// lit for the eyes of team `team`: their beams, flares, explosions/muzzle flashes, or right next to them
Match.prototype.litFor = function (team, x, y) {
  for (const m of team.members) { if (!m.alive || m.state !== 'ground') continue; if (d2(m.x, m.y, x, y) < 34 * 34) return true; if (this.inBeam(m, x, y)) return true; }
  for (const f of this.flares) if (d2(f.x, f.y, x, y) < 150 * 150) return true;
  for (const l of this.dyn) if (l.r > 40 && d2(l.x, l.y, x, y) < (l.r * 0.6) ** 2) return true;
  if (this.crater && this.t - this.crater.t < 25 && d2(this.crater.x, this.crater.y, x, y) < 80 * 80) return true;
  return false;
};
Match.prototype.beamPoly = function (c) {
  const b = this.beamOf(c); if (!b) return null; if (c._bpF === this.frame) return c._bp;
  const I = this.I, pts = [b.ox, b.oy + 6], n = 15;
  for (let i = 0; i <= n; i++) {
    const a = b.a - b.half + (i / n) * b.half * 2, ca = Math.cos(a), sa = Math.sin(a); let r = 6;
    for (; r < b.range; r += 5) if (I.wallAt(b.ox + ca * r, b.oy + sa * r + 7)) { r += 4; break; }
    pts.push(b.ox + ca * r, b.oy + sa * r + 6);
  }
  c._bpF = this.frame; c._bp = { b, pts }; return c._bp;
};

/* ---------------- setup & per-frame ---------------- */
Match.prototype.initNight = function () {
  this.flares = []; this.decoys = []; this.cues = []; this.monster = null; this.meteor = null; this.crater = null; this.quake = 0;
  this.decoySrc = { name: 'decoy', team: { id: -2, members: [] }, isDecoy: true };
  for (const c of this.chars) c.lightOn = true;
  this.monsterHUD = '';
};
Match.prototype.updateNight = function (dt) {
  // meteor + release
  if (!this.sector && !this.meteor && this.t >= NIGHT.release - NIGHT.meteorFall) this.startMeteor();
  if (this.meteor && !this.meteor.hit) {
    const m = this.meteor; m.k = Math.min(1, (this.t - m.t0) / NIGHT.meteorFall);
    if (Math.random() < 0.9) for (let i = 0; i < 2; i++) { const p = this.meteorPos(m.k - rand(0, 0.02)); this.spawnParticle(p.x + rand(-3, 3), p.y + rand(-3, 3), { vx: rand(-20, 20), vy: rand(-20, 20), life: rand(0.5, 1.1), size: randi(2, 4), col: pick(['#3a2a30', '#5a3a2a', '#2a2026']), type: 'smoke', drag: 1 }); }
    if (m.k >= 1) this.meteorImpact();
  }
  if (this.meteor && this.meteor.hit && !this.monster && this.t >= this.meteor.hitT + 1.1) this.releaseMonster();
  if (this.quake > 0) { this.quake -= dt; this.cam.trauma = Math.max(this.cam.trauma, 0.75); }
  // flares & decoys
  for (const f of this.flares) {
    f.life -= dt; if (Math.random() < 0.8) this.spawnParticle(f.x + rand(-1, 1), f.y - 3, { vx: rand(-15, 15), vy: rand(-45, -15), life: rand(0.3, 0.7), size: 1, col: pick(['#ffd04a', '#ff7a3a', '#fff']), glow: 1, grav: 40 });
    if (Math.random() < 0.15) this.spawnParticle(f.x, f.y - 4, { vx: rand(-6, 6), vy: rand(-20, -8), life: rand(1, 2), size: randi(2, 4), col: '#6a3a3a', type: 'smoke', drag: 1 });
  }
  this.flares = this.flares.filter(f => f.life > 0);
  for (const d of this.decoys) {
    d.life -= dt; d.tick -= dt;
    if (d.tick <= 0) { d.tick = 0.7; this.sounds.push({ x: d.x, y: d.y, t: this.t, by: this.decoySrc, r: 900, decoy: true }); this.hearAt('clatter', d.x, d.y, 520, 0.8); }
  }
  this.decoys = this.decoys.filter(d => d.life > 0);
  // bleeding: wounded astronauts leave crimson drops the horror can follow
  for (const c of this.chars) {
    if (c.lightDip > 0) c.lightDip -= dt;
    if (!c.alive || c.state !== 'ground') continue;
    if ((c.hp < 35 || c.knocked) && c.moving && Math.random() < dt * 4) { const g = this.I.baseG; g.globalAlpha = 0.55; g.fillStyle = c.knocked ? '#5a0a14' : '#7a1020'; g.fillRect(Math.round(c.x + rand(-2, 2)), Math.round(c.y + rand(-1, 1)), 1, 1); g.globalAlpha = 1; }
  }
  if (this.monster) this.monster.update(dt);
  for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
  // HUD line
  const P = this.player; let h = '';
  if (P && !this.attract) {
    if (!this.monster) { const left = Math.ceil(NIGHT.release - this.t); h = left > 0 ? 'SOMETHING IS COMING · ' + left : ''; }
    else { const M = this.monster; if (M.state === 'shattered' && M.seenShatter) h = 'IT REFORMS IN ' + Math.max(0, Math.ceil(M.reformAt - this.t)); else if (M.enraged) h = 'IT IS ENRAGED'; }
  }
  this.monsterHUD = h;
  if (this.sector) this.updateSector(dt);
};
// play a sound placed in the world: volume by distance from the camera's subject, stereo by side; optional on-screen cue
Match.prototype.hearAt = function (name, x, y, range, v, cue) {
  if (Net.role === 'host' && Net.m === this && !(this.focus && d2(x, y, this.focus.x, this.focus.y) < range * range)) { this.nev({ t: 'sd', n: name, x: Math.round(x), y: Math.round(y), r: range, v, c: cue }); return; }
  const f = this.focus; if (!f || this.attract && !this.focus) return;
  const d = Math.sqrt(d2(x, y, f.x, f.y)); const k = clamp(1 - d / range, 0, 1); if (k <= 0.01) return;
  const pan = clamp((x - f.x) / 260, -1, 1); Sound.playAt(name, (v || 1) * k, pan);
  this.nev({ t: 'sd', n: name, x: Math.round(x), y: Math.round(y), r: range, v, c: cue });
  if (cue && !this.attract) this.cues.push({ a: Math.atan2(y - f.y, x - f.x), t: 1.4, max: 1.4, k: Math.min(1, k * 1.6), col: cue });
};

/* ---------------- meteor ---------------- */
Match.prototype.startMeteor = function () {
  // a random spot on land, inside the first safe zone, not on top of the ship path's start
  let q = null; for (let k = 0; k < 40 && !q; k++) { const p = this.I.randomLandPoint(this.rng); if (d2(p.x, p.y, this.mapPx / 2, this.mapPx / 2) < (this.mapPx * 0.38) ** 2 && !this.I.wallAt(p.x, p.y)) q = p; }
  q = q || this.I.nearestWalk(this.mapPx / 2, this.mapPx / 2);
  const a = rand(-0.5, 0.5) - Math.PI / 2 - 0.6;
  this.meteor = { t0: this.t, k: 0, tx: q.x, ty: q.y, sx: q.x - Math.cos(a) * 1300, sy: q.y - Math.sin(a) * 1300, hit: false };
  if (!this.attract) { Sound.play('meteor_in', 0.9); this.feedMsg('<b style="color:#ff9a5a">Something is falling from the sky…</b>'); }
};
Match.prototype.meteorPos = function (k) { const m = this.meteor; k = clamp(k, 0, 1); const e = k * k; return { x: lerp(m.sx, m.tx, e), y: lerp(m.sy, m.ty, e), z: (1 - e) * 420 }; };
Match.prototype.meteorImpact = function () {
  const m = this.meteor; m.hit = true; m.hitT = this.t; const x = m.tx, y = m.ty;
  this.quake = 1.0; this.cam.trauma = 1; this.hitstop = Math.max(this.hitstop, 0.06);
  if (!this.attract) { Sound.play('impact', Math.max(0.55, this.vol(x, y) + 0.3)); try { if (navigator.vibrate) navigator.vibrate([400, 80, 500]); } catch (e) { }
    try { for (const gp of (navigator.getGamepads ? navigator.getGamepads() : [])) if (gp && gp.vibrationActuator) gp.vibrationActuator.playEffect('dual-rumble', { duration: 1000, strongMagnitude: 1, weakMagnitude: 0.8 }); } catch (e) { } }
  this.light(x, y, 420, '#ff8a3a', 1.6); this.light(x, y, 200, '#fff0c0', 0.5);
  this.spawnParticle(x, y - 6, { life: 0.4, size: 140, col: '#ffe0a0', glow: 1, type: 'flash' });
  for (let i = 0; i < 3; i++) this.parts.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.6 + i * 0.25, max: 0.6 + i * 0.25, size: 1, col: i ? '#ff7a3a' : '#ffd04a', glow: 1, grav: 0, drag: 0, type: 'ring', r0: 120 + i * 60 });
  for (let i = 0; i < 90; i++) { const a = rand(TAU), s = rand(60, 320); this.spawnParticle(x, y - 4, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - 40, life: rand(0.5, 1.6), size: randi(1, 3), col: pick(['#ffd04a', '#ff8a3a', '#ff4a2a', '#fff']), glow: 1, grav: 160, type: 'spark', drag: 1.5 }); }
  for (let i = 0; i < 40; i++) { const a = rand(TAU), s = rand(10, 90); this.spawnParticle(x + rand(-10, 10), y - 4, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - rand(10, 40), life: rand(1.8, 3.5), size: randi(4, 8), col: pick(['#2a2026', '#3a2a2a', '#4a3a3a']), type: 'smoke', drag: 0.6 }); }
  // the crater, burnt into the ground for the rest of the match
  const g = this.I.baseG; g.globalAlpha = 1;
  for (let r = 30; r > 0; r -= 2) { g.fillStyle = r > 24 ? '#2a2026' : r > 12 ? '#1a1418' : '#0a0608'; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, TAU); g.fill(); }
  g.fillStyle = '#ff6a2a'; for (let i = 0; i < 40; i++) { const a = rand(TAU), r = rand(4, 22); g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62), 1, 1); }
  g.fillStyle = '#4a3a3a'; for (let i = 0; i < 70; i++) { const a = rand(TAU), r = rand(30, 52); g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62), randi(1, 2), 1); }
  this.crater = { x, y, t: this.t };
  for (const c of this.chars) { if (!c.alive || c.state !== 'ground') continue; const d = Math.sqrt(d2(c.x, c.y, x, y)); if (d < 90) { const a = Math.atan2(c.y - y, c.x - x); this.damage(c, 70 * (1 - d / 110), null, 'meteor', a, 260); } }
  this.sounds.push({ x, y, t: this.t, by: this.decoySrc, r: 1600 });
};
Match.prototype.releaseMonster = function () {
  const c = this.crater; this.monster = new Fleshweaver(this, c.x, c.y);
  if (!this.attract) {
    this.tellAll('unleash', []); Sound.play('unleash', 0.8);
    setTimeout(() => { if (this.monster) this.hearAt('fw_screech', this.monster.x, this.monster.y, 2600, 1, '#ff3a3a'); }, 300);
    this.feedMsg('<b style="color:#ff3a3a">Something crawled out of the crater…</b>');
  }
};

/* ---------------- throwables (flare / decoy) ---------------- */
Match.prototype.throwItem = function (c, id, dist) {
  const it = c.inv.find(i => i && i.id === id); if (!it) return; it.n--; if (it.n <= 0) c.inv[c.inv.indexOf(it)] = null;
  dist = clamp(dist || 110, 20, 170); const T = 0.75; c.fireCd = 0.6;
  this.nades.push({ x: c.x, y: c.y - 6, z: 8, vx: Math.cos(c.aim) * dist / T, vy: Math.sin(c.aim) * dist / T, vz: 110, fuse: 0.95, owner: c, type: id });
  Sound.play('throw', this.vol(c.x, c.y)); c.recoil = 0.8;
};
Match.prototype.landThrowable = function (n) {
  if (n.type === 'flare') { this.flares.push({ x: n.x, y: n.y, life: 14, owner: n.owner }); this.hearAt('flare', n.x, n.y, 500, 0.8); this.light(n.x, n.y, 120, '#ffd04a', 0.4); }
  else if (n.type === 'decoy') { this.decoys.push({ x: n.x, y: n.y, life: 11, tick: 0 }); }
};

/* ============================================================================
   THE FLESHWEAVER — a writhing crimson mass of sinew, tendrils and blinking eyes
   ============================================================================ */
class Fleshweaver {
  constructor(M, x, y) {
    this.M = M; this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.alive = true; this.isMonster = true;
    this.name = 'something in the dark'; this.team = { id: -1, members: [], out: false }; this.kills = 0; this.dmg = 0;
    this.mass = 1; this.state = 'emerge'; this.st = 0; this.stagger = 0; this.lastHit = -99; this.flash = 0;
    this.tgt = null; this.seenT = -99; this.last = null; this.goal = null; this.goalT = 0; this.inv = null;
    this.atkCd = 0; this.lungeCd = 2; this.lungeT = 0; this.grab = null; this.grabCd = 4; this.eat = null; this.maulT = 0;
    this.chunks = []; this.reformAt = 0; this.ph = rand(10); this.smear = 0; this.slitherT = 0; this.screechT = rand(18, 30);
    this.enraged = false; this.blind = 0; this.thinkT = 0; this.lit = false; this.heard = null; this.dmgBy = new Map();
    this.seed = rand(100); this.gape = 0.1; this.mouthA = 0; this.legs = []; this.legsFor(); this.mouths = []; for (let i = 0; i < 4; i++) this.mouths.push({ a: rand(TAU), d: rand(0.35, 0.7), s: rand(0.5, 0.85), ph: rand(TAU) });
    this.eyes = []; for (let i = 0; i < 6; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * 0.8; this.eyes.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 - 0.1, s: Math.random() < 0.3 ? 2 : 1, blink: rand(8), ph: rand(TAU) }); }
  }
  get r() { return 13 + 6 * this.mass; }
  /* ---------- tentacle legs: it drags itself along by gripping the ground and walls ---------- */
  legsFor() { const n = Math.min(13, 8 + Math.round((this.mass - 1) * 4)); while (this.legs.length < n) { const i = this.legs.length; this.legs.push({ i, st: 'free', ax: this.x, ay: this.y, tx: this.x, ty: this.y - 4, fx: this.x, fy: this.y, t: 0, dur: 0.2, ph: rand(TAU), cd: rand(0, 0.4) }); } }
  reach() { return this.r * 2.5 + 22; }
  plantLeg(L, dirA, dist, I) {
    let ax = this.x + Math.cos(dirA) * dist, ay = this.y + Math.sin(dirA) * dist * 0.85;
    if (I) { for (let r = this.r * 0.8; r < dist; r += 4) { const px = this.x + Math.cos(dirA) * r, py = this.y + Math.sin(dirA) * r * 0.85; if (I.wallAt(px, py)) { ax = px - Math.cos(dirA) * 2; ay = py - Math.sin(dirA) * 2; break; } } } // grips walls when it can
    L.fx = L.tx; L.fy = L.ty; L.ax = ax; L.ay = ay; L.st = 'reach'; L.t = 0; L.dur = 0.11 + dist / 1100; L.ph = rand(TAU);
  }
  animate(dt) {
    const M = this.M, I = M && M.I; this.legsFor(); const R = this.r, reach = this.reach();
    const sp = Math.hypot(this.vx, this.vy), va = Math.atan2(this.vy, this.vx); const n = this.legs.length;
    let flying = 0; for (const L of this.legs) if (L.st === 'reach') flying++;
    const maxFly = sp > 70 ? 4 : sp > 20 ? 3 : 1;
    for (const L of this.legs) {
      L.cd -= dt;
      if (this.state === 'shattered') { L.st = 'free'; L.tx = this.x; L.ty = this.y; continue; }
      if (L.st === 'reach') {
        L.t += dt / L.dur; const k = Math.min(1, L.t), e = 1 - (1 - k) * (1 - k);
        const mx = (L.fx + L.ax) / 2 + Math.sin(L.ph) * 14 * (1 - k), my = (L.fy + L.ay) / 2 - 10 * Math.sin(k * Math.PI); // arcs through the air
        L.tx = (1 - e) * (1 - e) * L.fx + 2 * (1 - e) * e * mx + e * e * L.ax; L.ty = (1 - e) * (1 - e) * L.fy + 2 * (1 - e) * e * my + e * e * L.ay;
        if (k >= 1) { L.st = 'planted'; L.cd = rand(0.15, 0.4); if (M && M.hearAt && Math.random() < 0.25) M.hearAt('squelch', L.ax, L.ay, 220, 0.35); }
        continue;
      }
      if (L.st === 'probe') { L.t += dt; const a = L.pa + Math.sin(L.t * 1.6 + L.ph) * 0.5; const d = R * 1.6 + Math.sin(L.t * 2.3) * 8; L.tx = this.x + Math.cos(a) * d; L.ty = this.y + Math.sin(a) * d * 0.85 - 12 - Math.sin(L.t * 3) * 4; if (L.t > L.dur) { L.st = 'free'; } continue; }
      const dx = L.ax - this.x, dy = L.ay - this.y, d = Math.hypot(dx, dy);
      const behind = sp > 15 && (dx * Math.cos(va) + dy * Math.sin(va)) < -R * 0.5;
      const need = L.st === 'free' || d > reach || (behind && d > R * 1.1) || (sp < 8 && L.cd < -3 && Math.random() < dt * 0.4);
      if (need && (flying < maxFly || L.st === 'free' || d > reach * 1.25) && L.cd <= 0) {
        flying++;
        let a, dist;
        if (sp > 15) { const slot = (L.i / Math.max(1, n - 1) - 0.5); a = va + slot * 2.6 + rand(-0.25, 0.25); dist = reach * rand(0.6, 0.92); }
        else { a = (L.i / n) * TAU + Math.sin(L.ph) * 0.3 + rand(-0.3, 0.3); dist = reach * rand(0.45, 0.75); }
        // now and then one tentacle lifts and tastes the air instead
        if (sp < 8 && L.st === 'planted' && Math.random() < 0.18 && !this.legs.some(o => o.st === 'probe')) { L.st = 'probe'; L.t = 0; L.dur = rand(1.4, 2.6); L.pa = this.tgt ? Math.atan2(this.tgt.y - this.y, this.tgt.x - this.x) : rand(TAU); continue; }
        this.plantLeg(L, a, dist, I);
      } else if (L.st === 'planted') { L.tx = L.ax; L.ty = L.ay; }
      else { L.tx = L.ax; L.ty = L.ay; }
    }
  }
  // lunge: the front tentacles all slap down near the prey and the body is yanked after them
  lungeLegs(tx, ty) { const I = this.M && this.M.I; const a = Math.atan2(ty - this.y, tx - this.x), d = Math.min(this.reach(), Math.hypot(tx - this.x, ty - this.y) + 10); let k = 0; for (const L of this.legs) { if (k >= 5) break; if (L.st === 'probe') continue; this.plantLeg(L, a + (k - 2) * 0.32, d * rand(0.85, 1.05), I); L.dur *= 0.6; k++; } }
  mouthPos() { const R = this.r; return { x: this.x + Math.cos(this.mouthA) * R * 0.5, y: this.y - 6 + Math.sin(this.mouthA) * R * 0.38 }; }
  active() { return this.state !== 'shattered' && this.state !== 'emerge' && this.state !== 'reform' && this.state !== 'vent'; }
  spd() { return (this.enraged ? 1.25 : 1) * (this.state === 'hunt' ? 98 : this.state === 'investigate' ? 80 : 56); }

  /* ---------- senses ---------- */
  perceive() {
    const M = this.M, I = M.I; let best = null, bs = 1e9, why = '';
    const near = 58 * Math.sqrt(this.mass);
    this.lit = false;
    for (const c of M.chars) {
      if (!c.alive || c.state !== 'ground') continue; const d = Math.sqrt(d2(c.x, c.y, this.x, this.y));
      if (d > 900) continue;
      if (this.blind > 0 && M.flares.some(f => d2(f.x, f.y, c.x, c.y) < 150 * 150)) continue; // can't see into flare light
      let s = null;
      if (this.distract && d > 70) continue;
      if (M.inBeam(c, this.x, this.y - 6, this.r)) { s = d - 400; why = 'lit'; this.lit = true; if (this.lungeCd > 1.2 && d < 130) this.lungeCd = 0.4; }
      else if (d < near) s = d - 150;
      else if ((c.hp < 35 || c.knocked) && d < 380) s = d - 60;
      else if (this.enraged && d < 700) s = d;
      else if (c.sprint && d < 150) s = d;
      else if ((c.reloadT > 0 && d < 100) || (c.useT > 0 && d < 85)) s = d;
      else if (c.lightOn && d < 240 && I.los(this.x, this.y - 6, c.x, c.y - 7)) s = d + 60;      // a beam sweeping across open ground
      else if (c === this.tgt && M.t - this.seenT < 1.2 && d < 260) s = d;                     // keeps tabs on its prey
      if (s === null) continue; if (c === this.tgt) s -= 40; if (c.grabbed && c.grabbed.mon === this) s -= 200;
      if (s < bs) { bs = s; best = c; }
    }
    if (best) { if (best !== this.tgt && this.state !== 'hunt') this.found(best); this.tgt = best; this.seenT = M.t; this.last = { x: best.x, y: best.y }; this.state = this.eat ? 'eat' : 'hunt'; return; }
    // noises: unsuppressed gunfire and explosions carry far; suppressed shots only nearby; decoys are irresistible
    let hs = null, hd = 1e9;
    for (const s of M.sounds) {
      if (M.t - s.t > 0.6) continue; const d = Math.sqrt(d2(s.x, s.y, this.x, this.y));
      const R = s.decoy ? 1150 : s.r >= 1000 ? 1600 : s.r >= 600 ? 1200 : s.r >= 500 ? 1000 : 230;
      if (d < R) { const sc = d - (s.decoy ? 600 : 0); if (sc < hd) { hd = sc; hs = s; } }
    }
    if (hs && this.distract) hs = null;
    if (hs) { this.heard = { x: hs.x, y: hs.y, t: M.t }; if (this.state !== 'hunt' || M.t - this.seenT > 2) { this.state = 'investigate'; this.goal = { x: hs.x + rand(-20, 20), y: hs.y + rand(-20, 20) }; this.goalT = M.t + 14; } }
  }
  found(c) {
    const M = this.M; if (M.t - (this.lastFoundT || -99) > 6) { this.lastFoundT = M.t; M.hearAt('fw_shriek', this.x, this.y, 700, 0.8, '#ff3a3a'); }
  }
  onHit(amt, src, kind, rar) {
    if (!this.active()) return; const M = this.M;
    let mul = kind === 'explosion' ? 1.6 : kind === 'lance' ? 1.35 : 1; mul *= 1 + (rar || 0) * 0.08;
    this.stagger += amt * mul; this.lastHit = M.t; this.flash = 0.08;
    if (src && src.alive && !src.isMonster) { this.tgt = src; this.seenT = M.t; this.last = { x: src.x, y: src.y }; if (this.state !== 'eat') this.state = 'hunt'; this.dmgBy.set(src, (this.dmgBy.get(src) || 0) + amt); src.dmg += amt * 0.25; }
    if (src && src.isPlayer) { M.text(this.x + rand(-6, 6), this.y - 18 - this.r, Math.round(amt * mul), '#ff7a7a'); M.hitmark = 0.15; Sound.play('hit', 0.6); }
    else if (src && src.remote) Net.evTo(src, { t: 'tx', x: Math.round(this.x), y: Math.round(this.y - 18 - this.r), s: Math.round(amt * mul), c: '#ff7a7a' });
    for (let i = 0; i < 3; i++) M.spawnParticle(this.x + rand(-5, 5), this.y - 8, { vx: rand(-70, 70), vy: rand(-80, 10), life: 0.4, size: 1, col: pick(['#a8202e', '#5a0a14', '#ff5a5a']), grav: 200 });
    if (Math.random() < 0.3) M.hearAt('squelch', this.x, this.y, 500, 0.7);
    if (this.stagger >= this.threshold()) this.shatter(src);
  }
  threshold() { return 230 + 70 * (this.mass - 1); }

  /* ---------- update ---------- */
  update(dt) {
    const M = this.M; this.st += dt; this.ph += dt; this.flash -= dt; this.maulT -= dt; this.blind -= dt;
    { const tgt = this.grab ? this.grab.victim : this.tgt; const want = tgt && (this.state === 'hunt' || this.grab) ? Math.atan2(tgt.y - this.y, tgt.x - this.x) : Math.hypot(this.vx, this.vy) > 10 ? Math.atan2(this.vy, this.vx) : this.mouthA; this.mouthA = lerpAng(this.mouthA, want, dt * 4);
      const gw = this.maulT > 0 || (this.grab && this.grab.state === 'chew') ? 1 : this.grab && this.grab.state === 'hold' ? 0.75 : this.state === 'hunt' ? 0.4 + 0.12 * Math.sin(this.ph * 5) : 0.12 + 0.06 * Math.sin(this.ph * 1.3); this.gape += (gw - this.gape) * (1 - Math.exp(-dt * 8)); }
    this.animate(dt);
    if (this.ambAnim) { this.ambAnim.t -= dt; if (this.ambAnim.t <= 0) this.ambAnim = null; }
    if (M.sector && this.state !== 'shattered' && this.state !== 'reform' && this.state !== 'emerge' && this.sectorTick(dt)) return;
    if (!this.enraged && M.storm.phase >= 4 && this.state !== 'emerge') { this.enraged = true; M.tellAll('banner', ['IT IS ENRAGED', 'The Void has driven it mad', '#ff2a2a', 3]); M.hearAt('fw_screech', this.x, this.y, 3000, 1, '#ff3a3a'); }
    if (M.t - this.lastHit > 1.5) this.stagger = Math.max(0, this.stagger - 14 * dt);
    if (this.state === 'emerge') { if (this.st > 2.2) { this.state = 'roam'; this.st = 0; } this.wetSounds(dt, 0.3); return; }
    if (this.state === 'shattered') { this.updateChunks(dt); return; }
    if (this.state === 'reform') { if (this.st > 1.4) { this.state = 'roam'; this.st = 0; this.goal = null; } return; }
    this.thinkT -= dt; if (this.thinkT <= 0) { this.thinkT = 0.2; this.perceive(); this.decide(); }
    this.atkCd -= dt; this.lungeCd -= dt; this.grabCd -= dt;
    // flares burn it: get out of the light
    if (M.sector) { const fl2 = M.flares.filter(f => f.life > 1 && d2(f.x, f.y, this.x, this.y) < 950 * 950).sort((a, b) => d2(a.x, a.y, this.x, this.y) - d2(b.x, b.y, this.x, this.y))[0]; this.distract = fl2 || null;
      if (fl2 && !(this.state === 'hunt' && this.tgt && d2(this.tgt.x, this.tgt.y, this.x, this.y) < 70 * 70)) { if (this.grab) this.release(); this.state = 'investigate'; this.orbA = (this.orbA || 0) + dt * 0.7; this.goal = { x: fl2.x + Math.cos(this.orbA) * 115, y: fl2.y + Math.sin(this.orbA) * 115 }; this.goalT = M.t + 2; this.tgt = null; } }
    const fl = M.sector ? null : M.flares.find(f => d2(f.x, f.y, this.x, this.y) < 140 * 140);
    if (fl) { this.blind = 2.5; const a = Math.atan2(this.y - fl.y, this.x - fl.x); this.goal = { x: this.x + Math.cos(a) * 200, y: this.y + Math.sin(a) * 200 }; if (this.grab) this.release(); if (Math.random() < dt * 0.8) M.hearAt('fw_shriek', this.x, this.y, 600, 0.6); }
    // eating a downed astronaut
    if (this.eat) {
      const v = this.eat.victim; this.eat.t += dt; this.vx *= 0.8; this.vy *= 0.8;
      if (!v.alive) this.eat = null;
      else { v.x += (this.x - v.x) * dt * 2; v.y += (this.y + 2 - v.y) * dt * 2; if (Math.random() < dt * 5) { M.hearAt('squelch', this.x, this.y, 450, 0.8); M.spawnParticle(v.x, v.y - 4, { vx: rand(-60, 60), vy: rand(-90, -20), life: 0.5, size: 1, col: pick(['#a8202e', '#5a0a14']), grav: 220 }); }
        if (this.eat.t > 2.2) { M.eliminate(v, this, 'eaten'); this.eat = null; } }
      if (!this.eat) { this.state = 'roam'; this.goal = null; }
      return;
    }
    // movement
    let tx = this.goal ? this.goal.x : this.x, ty = this.goal ? this.goal.y : this.y;
    if (this.state === 'hunt' && this.tgt && this.tgt.alive) { const fresh = M.t - this.seenT < 3.5; tx = fresh ? this.tgt.x : this.last.x; ty = fresh ? this.tgt.y : this.last.y; if (!fresh) { this.state = 'investigate'; this.goal = this.last; this.goalT = M.t + 8; } }
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
    let sp = this.spd() * (this.grab && this.grab.state === 'hold' ? 0.2 : 1);
    const I = M.I, tile = I.tileAt(this.x, this.y); if (tile === T_WALL || tile === T_DEEP) sp *= M.sector ? 0.4 : 0.5; // squeezing through vents & cracks / swimming
    // surges forward when its front tentacles have a grip, slows while they re-plant
    let front = 0, va = Math.atan2(dy, dx); for (const L of this.legs) if (L.st === 'planted' && ((L.ax - this.x) * Math.cos(va) + (L.ay - this.y) * Math.sin(va)) > 0) front++;
    sp *= 0.72 + 0.5 * Math.min(1, front / 3);
    if (this.state === 'roam') sp *= 0.85 + 0.15 * Math.sin(this.ph * 0.6); // unhurried, stop-and-go stalking
    if (d > 3) {
      const a = va + Math.sin(this.ph * 0.45 + this.seed) * (this.state === 'hunt' ? 0.06 : 0.22);
      const k = 1 - Math.exp(-dt * (this.lungeT > 0 ? 1.5 : 3.2)); this.vx += (Math.cos(a) * sp - this.vx) * k; this.vy += (Math.sin(a) * sp - this.vy) * k;
    } else { this.vx *= Math.exp(-dt * 6); this.vy *= Math.exp(-dt * 6); }
    if (this.lungeT > 0) { this.lungeT -= dt; }
    this.x = clamp(this.x + this.vx * dt, 30, M.mapPx - 30); this.y = clamp(this.y + this.vy * dt, 30, M.mapPx - 30);
    // biomass smears
    this.smear += Math.hypot(this.vx, this.vy) * dt; if (this.smear > 7) { this.smear = 0; const g = I.baseG; g.globalAlpha = 0.45; for (let i = 0; i < 4 + this.mass * 2; i++) { g.fillStyle = Math.random() < 0.7 ? '#2a0610' : '#4a0a18'; g.fillRect(Math.round(this.x + rand(-this.r * 0.7, this.r * 0.7)), Math.round(this.y + rand(-2, 3)), randi(1, 3), 1); } g.globalAlpha = 1; }
    this.wetSounds(dt, Math.hypot(this.vx, this.vy) / 100);
    // attacks
    const t = this.tgt;
    if (this.state === 'hunt' && t && t.alive && t.state === 'ground' && this.blind <= 0) {
      const td = Math.sqrt(d2(t.x, t.y, this.x, this.y)); const reach = this.r + 9;
      if (t.knocked && td < reach + 4) { this.eat = { victim: t, t: 0 }; this.state = 'eat'; if (this.grab) this.release(); M.hearAt('fw_shriek', this.x, this.y, 700, 0.7); return; }
      if (td < reach && this.atkCd <= 0) this.maul(t);
      else if (this.lungeCd <= 0 && td > 30 && td < 115 && M.I.los(this.x, this.y - 6, t.x, t.y - 6)) { const a = Math.atan2(t.y - this.y, t.x - this.x); this.lungeLegs(t.x, t.y); this.vx = Math.cos(a) * 290; this.vy = Math.sin(a) * 290; this.lungeT = 0.35; this.lungeCd = this.enraged ? 2.4 : 3.6; M.hearAt('tendril', this.x, this.y, 500, 0.8); }
      else if (!this.grab && this.grabCd <= 0 && td > 40 && td < 200 + 40 * this.mass && M.I.los(this.x, this.y - 6, t.x, t.y - 6)) {
        const iso = !t.team.members.some(m => m !== t && m.alive && d2(m.x, m.y, t.x, t.y) < 80 * 80);
        if (iso || Math.random() < 0.4) this.shoot(t); else this.grabCd = 1.5;
      }
    }
    // knocked astronauts nearby are a meal
    if (this.state !== 'hunt' || !t || !t.alive) for (const c of M.chars) if (c.alive && c.knocked && d2(c.x, c.y, this.x, this.y) < 260 * 260) { this.tgt = c; this.seenT = M.t; this.last = { x: c.x, y: c.y }; this.state = 'hunt'; break; }
    this.updateGrab(dt);
    // the rare screech that carries across the island
    this.screechT -= dt; if (this.screechT <= 0) { this.screechT = rand(22, 48) * (this.enraged ? 0.5 : 1); M.hearAt('fw_screech', this.x, this.y, 1500, 1, '#ff3a3a'); }
  }
  wetSounds(dt, k) {
    const M = this.M; this.slitherT -= dt; if (this.slitherT > 0 || k < 0.15) return; this.slitherT = clamp(0.62 - k * 0.3, 0.28, 0.6);
    M.hearAt('slither', this.x, this.y, 300, 0.95 * Math.min(1, k + 0.3), '#a8202e');
  }
  decide() {
    const M = this.M; if (this.state === 'hunt' && this.tgt && this.tgt.alive) return;
    if (this.state === 'hunt') this.state = 'roam';
    if (this.state === 'investigate') { if (M.t > this.goalT || (this.goal && d2(this.goal.x, this.goal.y, this.x, this.y) < 20 * 20 && Math.random() < 0.15)) { this.state = 'roam'; this.goal = null; } else if (this.goal && d2(this.goal.x, this.goal.y, this.x, this.y) < 20 * 20) this.goal = { x: this.goal.x + rand(-50, 50), y: this.goal.y + rand(-50, 50) }; return; }
    if (!this.goal || M.t > this.goalT || d2(this.goal.x, this.goal.y, this.x, this.y) < 24 * 24) {
      const S = M.storm, alive = M.chars.filter(c => c.alive && c.state === 'ground');
      let p = null;
      if (alive.length && (Math.random() < 0.65 || this.enraged)) { const c = this.enraged ? alive.sort((a, b) => d2(a.x, a.y, this.x, this.y) - d2(b.x, b.y, this.x, this.y))[0] : pick(alive); const a = rand(TAU), r = this.enraged ? 30 : rand(160, 320); p = { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }; }
      if (!p) p = M.I.randomLandPoint(Math.random, (x, y) => S.state === 'idle' || !M.inStorm(x, y));
      this.goal = { x: clamp(p.x, 40, M.mapPx - 40), y: clamp(p.y, 40, M.mapPx - 40) }; this.goalT = M.t + rand(9, 16);
    }
  }
  maul(t) {
    const M = this.M; this.atkCd = this.enraged ? 0.8 : 1.0; this.maulT = 0.3; const a = Math.atan2(t.y - this.y, t.x - this.x);
    M.damage(t, 22 * (0.85 + 0.15 * this.mass) * (this.enraged ? 1.2 : 1), this, 'monster', a, 140);
    M.hearAt('maul', this.x, this.y, 500, 1); if (t === M.focus) M.shake(0.35);
    for (let i = 0; i < 8; i++) M.spawnParticle(t.x, t.y - 8, { vx: Math.cos(a + rand(-0.8, 0.8)) * rand(40, 140), vy: Math.sin(a + rand(-0.8, 0.8)) * rand(40, 140) - 30, life: 0.5, size: 1, col: pick(['#ff3a4a', '#a8202e']), grav: 220 });
  }
  grow() { this.mass = Math.min(2.2, this.mass + 0.15); const M = this.M; M.hearAt('fw_screech', this.x, this.y, 1300, 0.9, '#ff3a3a'); this.legsFor(); if (this.mouths.length < 7) this.mouths.push({ a: rand(TAU), d: rand(0.35, 0.7), s: rand(0.5, 0.8), ph: rand(TAU) }); if (this.eyes.length < 10) for (let i = 0; i < 2; i++) { const a = rand(TAU), r = Math.sqrt(Math.random()) * 0.8; this.eyes.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8 - 0.1, s: 1, blink: rand(8), ph: rand(TAU) }); } }

  /* ---------- tendril grapple ---------- */
  shoot(t) {
    const M = this.M; this.grabCd = this.enraged ? 5 : 8; const mp = this.mouthPos();
    this.grab = { victim: t, x: mp.x, y: mp.y, state: 'shoot', hp: 35 + 15 * this.mass, max: 35 + 15 * this.mass, travel: 0, mon: this, wrap: 0, ph: rand(TAU) };
    M.hearAt('tendril', this.x, this.y, 650, 1);
  }
  release() { if (!this.grab) return; const v = this.grab.victim; if (v.grabbed === this.grab) v.grabbed = null; this.grab = null; }
  updateGrab(dt) {
    const g = this.grab; if (!g) return; const M = this.M, v = g.victim; const mp = this.mouthPos();
    if (!v.alive || v.state !== 'ground' || (g.state !== 'shoot' && v.knocked)) { const kn = v.alive && v.knocked; this.release(); if (kn) { this.tgt = v; this.state = 'hunt'; } return; }
    if (g.state === 'shoot') {
      const dx = v.x - g.x, dy = v.y - 8 - g.y, d = Math.hypot(dx, dy) || 1, s = 540 * dt;
      g.x += dx / d * Math.min(s, d); g.y += dy / d * Math.min(s, d); g.travel += Math.min(s, d);
      if (M.I.wallAt(g.x, g.y + 8) || g.travel > 260 + 40 * this.mass) { this.grab = null; this.grabCd = 3; return; }
      if (d < 7) { g.state = 'hold'; g.wrap = 0; v.grabbed = g; v.useT = 0; M.hearAt('squelch', v.x, v.y, 500, 1); M.tell(v, 'banner', ['GRABBED!', 'Shoot the tentacle to break free', '#ff3a3a', 1.6]); if (v.isPlayer) { M.shake(0.3); } else if (v.bot && M.player && v.team === M.player.team) M.say(v, pick(["It's got me!", 'HELP! Shoot it!', 'Get it off me!'])); }
      return;
    }
    g.x = v.x; g.y = v.y - 8; g.wrap = Math.min(1, g.wrap + dt * 3);
    if (g.state === 'hold') {
      // reel the victim in towards the mouth (the body creeps towards them too)
      const a = Math.atan2(mp.y + 6 - v.y, mp.x - v.x), d = Math.sqrt(d2(v.x, v.y, mp.x, mp.y + 6));
      const pull = (g.wrap < 1 ? 20 : 78) * dt; M.move(v, Math.cos(a) * pull, Math.sin(a) * pull);
      g.dot = (g.dot || 0) + dt; if (g.dot > 0.5) { g.dot = 0; M.damage(v, 3, this, 'monster'); }
      if (d < this.r * 0.55 + 4) { g.state = 'chew'; g.t = 0; g.bites = 0; M.hearAt('maul', this.x, this.y, 600, 1); M.tell(v, 'banner', ["IT'S EATING YOU", 'Shoot it — fast!', '#ff2a2a', 1.4]); if (v.isPlayer) { M.shake(0.5); } }
      return;
    }
    // chew: held in the jaws, bitten again and again, then spat out if still alive
    g.t += dt; v.x += (mp.x - v.x) * Math.min(1, dt * 10); v.y += (mp.y + 6 - v.y) * Math.min(1, dt * 10); v.vx = v.vy = 0;
    if (g.t > 0.35 * (g.bites + 1)) { g.bites++; this.maulT = 0.25; M.damage(v, 12 * (0.9 + 0.1 * this.mass), this, 'monster', this.mouthA, 0); M.hearAt('maul', this.x, this.y, 500, 0.9); if (v === M.focus) M.shake(0.3); for (let i = 0; i < 6; i++) M.spawnParticle(v.x, v.y - 6, { vx: rand(-90, 90), vy: rand(-110, -20), life: 0.5, size: 1, col: pick(['#ff3a4a', '#a8202e', '#5a0a14']), grav: 240 }); }
    if (g.t > 1.45 && v.alive && !v.knocked) { this.release(); const a = this.mouthA; v.kx += Math.cos(a) * 220; v.ky += Math.sin(a) * 220; this.atkCd = 1.6; this.grabCd = Math.max(this.grabCd, 6); }
  }
  limbStart() { return this.mouthPos(); }
  // bullets that touch the tendril
  limbHit(b) {
    const g = this.grab; if (!g || g.state === 'chew') return false; const mp = this.mouthPos(); const sd = segDist(mp.x, mp.y, g.x, g.y, b.x, b.y);
    if (sd > 4 + this.mass) return false; const M = this.M; g.hp -= b.dmg; this.stagger += b.dmg * 0.35;
    for (let i = 0; i < 3; i++) M.spawnParticle(b.x, b.y, { vx: rand(-60, 60), vy: rand(-70, 0), life: 0.35, size: 1, col: pick(['#ff5a5a', '#a8202e']), grav: 200 });
    if (b.owner && b.owner.isPlayer) { M.hitmark = 0.12; Sound.play('hit', 0.5); }
    if (g.hp <= 0) this.sever(b.owner);
    return true;
  }
  sever(by) {
    const M = this.M, g = this.grab; if (!g) return; const v = g.victim;
    const mp0 = this.mouthPos(); for (let i = 0; i <= 10; i++) { const x = lerp(mp0.x, g.x, i / 10), y = lerp(mp0.y, g.y, i / 10); for (let k = 0; k < 2; k++) M.spawnParticle(x, y, { vx: rand(-50, 50), vy: rand(-80, -10), life: rand(0.4, 0.8), size: randi(1, 2), col: pick(['#a8202e', '#5a0a14', '#ff5a5a']), grav: 240 }); }
    M.splat(g.x, g.y + 7, '#5a0a14', 10); this.release(); this.grabCd = 10; this.stagger += 70; this.lastHit = M.t;
    M.hearAt('sever', this.x, this.y, 700, 1); M.hearAt('fw_shriek', this.x, this.y, 800, 0.8, '#ff3a3a');
    if (v.isPlayer || (by && by.isPlayer)) { UI.banner('TENTACLE SEVERED', v.isPlayer ? 'You broke free — run!' : v.name + ' is free!', '#ffb347', 1.6); }
    if (v.bot && M.player && v.team === M.player.team) M.say(v, pick(['Thanks!', "I'm free!", 'That was close!']));
    if (this.stagger >= this.threshold()) this.shatter(by);
  }

  /* ---------- shatter & reform (the 25 s stun) ---------- */
  shatter(by) {
    const M = this.M; this.release(); this.eat = null; this.state = 'shattered'; this.st = 0; this.stagger = 0; this.reformAt = M.t + NIGHT.stun; this.reformPt = null; this.tgt = null;
    const away = by ? Math.atan2(this.y - by.y, this.x - by.x) : rand(TAU);
    this.chunks = []; const n = 6 + Math.round(this.mass * 2);
    for (let i = 0; i < n; i++) { const a = away + rand(-1.4, 1.4); const s = rand(120, 190); this.chunks.push({ x: this.x + rand(-6, 6), y: this.y + rand(-4, 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s, ph: rand(TAU), r: randi(2, 4), wait: rand(0, 1) }); }
    M.hearAt('shatter', this.x, this.y, 900, 1); M.hearAt('fw_shriek', this.x, this.y, 1200, 1, '#ff3a3a');
    M.light(this.x, this.y, 110, '#ff3a3a', 0.4); M.shake(0.4, this.x, this.y);
    for (let i = 0; i < 50; i++) { const a = rand(TAU), s = rand(40, 200); M.spawnParticle(this.x, this.y - 8, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - 40, life: rand(0.5, 1.1), size: randi(1, 3), col: pick(['#a8202e', '#5a0a14', '#ff5a5a', '#2a0610']), grav: 220 }); }
    M.splat(this.x, this.y, '#3a0610', 26);
    // it leaves something behind: a rare attachment, sometimes heals
    M.dropItem({ kind: 'att', id: pick(Object.keys(ATTACH)), rar: Math.random() < 0.35 ? 4 : 3 }, this.x, this.y, true);
    if (Math.random() < 0.5) M.dropItem({ kind: 'item', id: Math.random() < 0.5 ? 'medkit' : 'battery', n: 1 }, this.x, this.y, true);
    this.mass = Math.max(1, this.mass - 0.1);
    const P = M.player; this.seenShatter = !!(P && P.alive && d2(P.x, P.y, this.x, this.y) < 500 * 500);
    for (const c of M.chars) if (c.remote && c.alive && d2(c.x, c.y, this.x, this.y) < 500 * 500) M.tell(c, 'banner', ['IT SHATTERED!', 'Run — it reforms in ' + NIGHT.stun + ' seconds', '#ff5a3a', 2.4]);
    if (this.seenShatter && !M.attract) UI.banner('IT SHATTERED!', 'Run — it reforms in ' + NIGHT.stun + ' seconds', '#ff5a3a', 2.4);
    if (by && by.isPlayer) M.feedMsg('<b style="color:#ff7a5a">You tore it apart — for now</b>');
    for (const c of M.chars) if (c.bot && c.alive && d2(c.x, c.y, this.x, this.y) < 300 * 300 && M.player && c.team === M.player.team) M.say(c, pick(['It broke apart! Move!', 'Go go go!', "It'll be back — run!"]), rand(0, 0.6));
  }
  updateChunks(dt) {
    const M = this.M, left = this.reformAt - M.t;
    if (!this.reformPt && left < 7) {
      // somewhere dark, well away from everyone
      let best = null, bs = -1; for (let k = 0; k < 24; k++) { const p = M.I.randomLandPoint(Math.random, (x, y) => M.storm.state === 'idle' || !M.inStorm(x, y)); let nd = 1e9; for (const c of M.chars) if (c.alive && c.state === 'ground') nd = Math.min(nd, d2(c.x, c.y, p.x, p.y)); if (nd > bs && nd < 900 * 900) { bs = nd; best = p; } if (nd > 450 * 450 && nd < 800 * 800) { best = p; break; } }
      this.reformPt = best || { x: this.x, y: this.y };
      // chunks crawl to the meeting point (they are fast, skittering things)
      for (const ch of this.chunks) { ch.tx = this.reformPt.x + rand(-6, 6); ch.ty = this.reformPt.y + rand(-4, 4); }
    }
    for (const ch of this.chunks) {
      ch.ph += dt * 14;
      if (this.reformPt) { const dx = ch.tx - ch.x, dy = ch.ty - ch.y, d = Math.hypot(dx, dy); const need = d / Math.max(0.5, left - 0.6); const sp = Math.min(Math.max(need, 60), 900); if (d > 2) { ch.x += dx / d * Math.min(d, sp * dt); ch.y += dy / d * Math.min(d, sp * dt); } }
      else { ch.vx *= Math.exp(-dt * 1.2); ch.vy *= Math.exp(-dt * 1.2); ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.wait -= dt; if (ch.wait <= 0) { ch.wait = rand(0.6, 1.8); const a = rand(TAU); ch.vx += Math.cos(a) * 50; ch.vy += Math.sin(a) * 50; } }
      ch.x = clamp(ch.x, 20, M.mapPx - 20); ch.y = clamp(ch.y, 20, M.mapPx - 20);
      if (Math.random() < dt * 0.6) M.hearAt('chitter', ch.x, ch.y, 240, 0.6);
    }
    if (left <= 0) {
      const p = this.reformPt || { x: this.x, y: this.y }; this.x = p.x; this.y = p.y; this.vx = this.vy = 0; this.chunks = []; this.state = 'reform'; this.st = 0; this.goal = null;
      M.hearAt('reform', this.x, this.y, 1400, 1); M.hearAt('fw_screech', this.x, this.y, 1800, 1, '#ff3a3a'); this.seenShatter = false;
    }
  }
}

/* ---------------- drawing ---------------- */
function pxDisc(g, cx, cy, r, ry, col) { g.fillStyle = col; const R = Math.max(1, r), RY = Math.max(1, ry); for (let y = -Math.floor(RY); y <= RY; y++) { const w = Math.floor(R * Math.sqrt(Math.max(0, 1 - (y * y) / (RY * RY)))); if (w <= 0 && Math.abs(y) > 0) continue; g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
/* a thick, tapering, living tentacle from (x0,y0) to (x1,y1); wig = how much it writhes */
function fwRope(g, x0, y0, x1, y1, w0, w1, wig, ph, t, sag) {
  const n = 12, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; const P = [];
  for (let i = 0; i <= n; i++) { const f = i / n; const wave = Math.sin(f * 9 - t * 9 + ph) * wig * Math.sin(f * Math.PI) + Math.sin(f * Math.PI) * (sag || 0); P.push([x0 + dx * f + nx * wave, y0 + dy * f + ny * wave + Math.sin(f * Math.PI) * Math.min(10, L * 0.08)]); }
  g.lineCap = 'round'; g.lineJoin = 'round';
  const pass = (col, add, off) => { g.strokeStyle = col; for (let i = 0; i < n; i++) { const f = i / n; g.lineWidth = Math.max(1, w0 + (w1 - w0) * f + add); g.beginPath(); g.moveTo(P[i][0], P[i][1] + off); g.lineTo(P[i + 1][0], P[i + 1][1] + off); g.stroke(); } };
  pass('#12020a', 2, 0); pass('#6e0f1e', 0, 0); pass('#a81f30', -Math.max(1, w0 * 0.55), -0.6);
  g.fillStyle = '#d8505c'; for (let i = 2; i < n; i += 3) g.fillRect(Math.round(P[i][0]), Math.round(P[i][1] - w0 * 0.3), 1, 1); // wet glints
  return P;
}
function fwClaw(g, x, y, a, s) { g.strokeStyle = '#12020a'; g.lineWidth = 1; for (let k = -1; k <= 1; k++) { const b = a + k * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s * 0.7); g.stroke(); } g.fillStyle = '#8a1424'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); }
function fwBlob(m, t, R) {
  const n = 28, pts = [], sp = clamp(Math.hypot(m.vx, m.vy) / 120, 0, 1), va = Math.atan2(m.vy, m.vx);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU; let r = R * (1 + 0.1 * Math.sin(t * 2.2 + i * 1.9 + m.seed) + 0.07 * Math.sin(t * 3.4 - i * 2.7) + 0.05 * Math.sin(t * 0.9 + i * 0.6));
    r *= 1 + 0.3 * sp * Math.max(0, Math.cos(a - va)) - 0.12 * sp * Math.max(0, -Math.cos(a - va));
    for (const L of m.legs) if (L.st === 'planted') { const la = Math.atan2(L.ay - m.y, L.ax - m.x), c = Math.cos(a - la); if (c > 0.7) r += R * 0.09 * (c - 0.7) / 0.3; } // flesh strains toward the grip
    if (m.gape > 0.5) { const c = Math.cos(a - m.mouthA); if (c > 0.6) r += R * 0.18 * (m.gape - 0.5) * (c - 0.6) / 0.4; }
    pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.8]);
  }
  return pts;
}
function fwPoly(g, x, y, pts, k, ox, oy, col) { g.fillStyle = col; g.beginPath(); pts.forEach(([px, py], i) => { const X = x + ox + px * k, Y = y + oy + py * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); }
function fwMouth(g, x, y, w, h, ang, teethCol) {
  // a ringed maw full of jagged teeth
  g.save(); g.translate(x, y);
  g.fillStyle = '#12020a'; g.beginPath(); g.ellipse(0, 0, w + 1, h + 1, ang * 0.15, 0, TAU); g.fill();
  g.fillStyle = '#2a0008'; g.beginPath(); g.ellipse(0, 0, w, h, ang * 0.15, 0, TAU); g.fill();
  if (h > 2) { g.fillStyle = '#5a0614'; g.beginPath(); g.ellipse(0, h * 0.3, w * 0.55, h * 0.4, 0, 0, TAU); g.fill(); }
  const nT = Math.max(6, Math.round(w * 1.4));
  for (let i = 0; i < nT; i++) { const a = i / nT * TAU; const ex = Math.cos(a) * w, ey = Math.sin(a) * h; const len = 1 + (i % 2) + (w > 6 ? 1 : 0); g.fillStyle = teethCol; g.fillRect(Math.round(ex - Math.cos(a) * 0.5), Math.round(ey - Math.sin(a) * 0.5), 1, 1); g.fillRect(Math.round(ex - Math.cos(a) * len), Math.round(ey - Math.sin(a) * len), 1, 1); g.fillStyle = '#8a7868'; g.fillRect(Math.round(ex - Math.cos(a) * (len - 1) + 0.5), Math.round(ey - Math.sin(a) * (len - 1)), 1, 1); }
  g.restore();
}
function drawFleshweaver(g, m, t) {
  let k = 1; if (m.state === 'emerge') k = clamp(m.st / 2.2, 0.15, 1); if (m.state === 'reform') k = clamp(m.st / 1.4, 0.2, 1);
  let drop = 0, squash = 1; const am = m.ambAnim; if (am) { const f = clamp(am.t / 0.6, 0, 1); if (am.kind === 'ceiling') drop = f * f * 70; else if (am.kind === 'vent') k *= 1 - f * 0.7; else if (am.kind === 'door') squash = 1 - f * 0.75; }
  if (squash !== 1 || drop) { g.save(); g.translate(m.x, m.y); g.scale(1, squash); g.translate(-m.x, -m.y - drop / squash); }
  const R = m.r * k, x = m.x, y = m.y, by = y - 6 * k; const breathe = 1 + Math.sin(t * 1.7 + m.seed) * 0.03;
  // shadow pool
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x, y + 3, R * 1.25, R * 0.55, 0, 0, TAU); g.fill();
  // tentacles behind the body
  const legW = (2.6 + m.mass * 1.4) * k;
  const drawLegs = front => { for (const L of m.legs) { if (L.st === 'free') continue; if ((L.ty > by) !== front) continue; const la = Math.atan2(L.ty - by, L.tx - x); const bx = x + Math.cos(la) * R * 0.7, byy = by + Math.sin(la) * R * 0.55; const wig = L.st === 'reach' ? 5 : L.st === 'probe' ? 3 : 1.2; fwRope(g, bx, byy, L.tx, L.ty, legW, 1.2, wig, L.ph, t, L.st === 'planted' ? Math.sin(t * 1.3 + L.ph) * 2 : 0); if (L.st === 'planted') fwClaw(g, L.tx, L.ty, la, 3 + m.mass); } };
  drawLegs(false);
  // the mass itself: layered, glistening meat
  const pts = fwBlob(m, t, R * breathe);
  fwPoly(g, x, by, pts, 1 + 2 / R, 0, 0, '#12020a');
  fwPoly(g, x, by, pts, 1, 0, 0, m.flash > 0 ? '#ffd0d0' : '#5e0c1a');
  fwPoly(g, x, by, pts, 0.86, -R * 0.06, -R * 0.1, m.flash > 0 ? '#ffe0e0' : '#7e1222');
  fwPoly(g, x, by, pts, 0.62, -R * 0.14, -R * 0.2, m.flash > 0 ? '#fff' : '#a3202f');
  fwPoly(g, x, by, pts, 0.32, -R * 0.22, -R * 0.3, m.flash > 0 ? '#fff' : '#c4364a');
  // lumpy growths around the rim
  for (let i = 0; i < 6 + Math.round(m.mass * 2); i++) { const a = i * 2.39 + m.seed + Math.sin(t * 0.8 + i) * 0.15, d = R * (0.72 + 0.08 * Math.sin(t * 1.9 + i * 3)); const lx = x + Math.cos(a) * d, ly = by + Math.sin(a) * d * 0.8, lr = R * (0.2 + 0.05 * Math.sin(t * 2.4 + i)); pxDisc(g, lx, ly, lr + 1, lr * 0.85 + 1, '#12020a'); pxDisc(g, lx, ly, lr, lr * 0.85, '#6e0f1e'); pxDisc(g, lx - lr * 0.3, ly - lr * 0.3, lr * 0.5, lr * 0.4, '#b02a3a'); }
  // veins
  g.strokeStyle = 'rgba(40,0,10,0.55)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = i * 1.7 + m.seed; g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.15, by + Math.sin(a) * R * 0.12); g.quadraticCurveTo(x + Math.cos(a + 0.5) * R * 0.5, by + Math.sin(a + 0.5) * R * 0.4, x + Math.cos(a + 0.2) * R * 0.85, by + Math.sin(a + 0.2) * R * 0.66); g.stroke(); }
  // wet highlights
  g.fillStyle = '#ffc0c0'; for (let i = 0; i < 7; i++) { const a = i * 2.1 + t * 0.2, d = R * (0.25 + 0.4 * ((i * 0.37) % 1)); g.fillRect(Math.round(x + Math.cos(a) * d - R * 0.15), Math.round(by + Math.sin(a) * d * 0.7 - R * 0.25), 1, 1); }
  // smaller toothed mouths scattered over the body, slowly breathing open and shut
  for (const mo of m.mouths) { const a = mo.a + Math.sin(t * 0.3 + mo.ph) * 0.2; const mx = x + Math.cos(a) * R * mo.d, my = by + Math.sin(a) * R * mo.d * 0.75; if (Math.abs(angDiff(a, m.mouthA)) < 0.7) continue; const open = 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.4 + mo.ph)); fwMouth(g, mx, my, R * 0.18 * mo.s + 1, Math.max(0.6, R * 0.13 * mo.s * open), a, '#e8dccb'); }
  // eyes peering out between the folds
  const tg = m.grab ? m.grab.victim : m.tgt, look = tg ? Math.atan2(tg.y - m.y, tg.x - m.x) : t * 0.25;
  for (const e of m.eyes) { const ex = Math.round(x + e.x * R * 0.8), ey = Math.round(by + e.y * R * 0.66 - R * 0.1); if (((t + e.blink) % 5) < 0.14) { g.fillStyle = '#3a0610'; g.fillRect(ex - 1, ey, 3, 1); continue; } g.fillStyle = '#12000a'; g.fillRect(ex - 2, ey - 2, 4, 4); g.fillStyle = '#ffe48a'; g.fillRect(ex - 1, ey - 1, 2, 2); g.fillStyle = '#c8102a'; g.fillRect(ex - 1 + (Math.cos(look) > 0 ? 1 : 0), ey - 1 + (Math.sin(look) > 0 ? 1 : 0), 1, 1); }
  // the main maw, facing what it wants
  const mp = { x: x + Math.cos(m.mouthA) * R * 0.5, y: by + Math.sin(m.mouthA) * R * 0.38 };
  fwMouth(g, mp.x, mp.y, R * (0.34 + 0.12 * m.gape), Math.max(1, R * 0.42 * m.gape), m.mouthA, '#f2e6d2');
  // the grabbing tentacle: long, thick, writhing while it flies, taut while it reels you in
  if (m.grab) { const gr = m.grab, taut = gr.state === 'shoot' ? 6 : gr.state === 'hold' ? 1.6 : 0.6; fwRope(g, mp.x, mp.y, gr.x, gr.y + 2, legW + 1.5, 2.2, taut, gr.ph, t, 0); if (gr.state !== 'shoot') fwCoils(g, gr.x, gr.y + 2, gr.wrap, t, false); else fwClaw(g, gr.x, gr.y, Math.atan2(gr.y - mp.y, gr.x - mp.x), 4); }
  drawLegs(true);
  if (squash !== 1 || drop) g.restore();
}
// coils wrapped around a grabbed astronaut (back half drawn with the monster, front half drawn over the victim)
function fwCoils(g, x, y, wrap, t, front) {
  const turns = 3; g.lineCap = 'round';
  for (let i = 0; i < turns; i++) {
    if (wrap < i / turns) break; const cy = y - 2 - i * 4, rw = 6 - i * 0.6, rh = 2.4;
    const a0 = front ? 0 : Math.PI, a1 = a0 + Math.PI * Math.min(1, (wrap - i / turns) * turns);
    g.strokeStyle = '#12020a'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(x, cy, rw, rh, Math.sin(t * 2 + i) * 0.1, a0, a1); g.stroke();
    g.strokeStyle = front ? '#a81f30' : '#5e0c1a'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, cy, rw, rh, Math.sin(t * 2 + i) * 0.1, a0, a1); g.stroke();
  }
}
Match.prototype.drawGrabFront = function (g) { const m = this.monster; if (!m || !m.grab || m.grab.state === 'shoot') return; const gr = m.grab; fwCoils(g, gr.x, gr.y + 2, gr.wrap, this.t, true); };
function drawChunk(g, ch, t) {
  const x = Math.round(ch.x), y = Math.round(ch.y);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - ch.r, y + 1, ch.r * 2, 1);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.sin(ch.ph + i) * 0.6; pxLine(g, x, y - 1, x + Math.cos(a) * (ch.r + 3), y + Math.sin(a) * (ch.r + 1), '#5a0a14', 1); }
  pxDisc(g, x, y - ch.r, ch.r + 1, ch.r, '#12020a'); pxDisc(g, x, y - ch.r, ch.r, ch.r - 0.5, '#8a1424'); g.fillStyle = '#d8404e'; g.fillRect(x - 1, y - ch.r * 2 + 1, 1, 1);
  g.fillStyle = '#ffe48a'; g.fillRect(x, y - ch.r - 1, 1, 1);
}

/* lighting contribution for the night (drawn into the light canvas with 'lighter') */
Match.prototype.renderNightLights = function (L, inView) {
  const t = this.t;
  // flashlight cones
  for (const c of this.chars) {
    if (!c.alive || c.state !== 'ground' || !inView(c.x, c.y, 220)) continue;
    const bp = this.beamPoly(c); if (!bp) continue; const b = bp.b, p = bp.pts;
    L.save(); L.beginPath(); L.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) L.lineTo(p[i], p[i + 1]); L.closePath(); L.clip();
    drawGlow(L, b.ox, b.oy + 6, b.range * 1.15, '#fff4dc', 0.95 * b.pow); drawGlow(L, b.ox, b.oy + 6, b.range * 0.6, '#fff8e8', 0.6 * b.pow);
    L.restore();
  }
  // visors: a faint self-glow
  for (const c of this.chars) { if (!c.alive || c.state !== 'ground' || !inView(c.x, c.y, 40)) continue; const mine = c === this.focus, mate = this.player && c.team === this.player.team; drawGlow(L, c.x, c.y - 8, mine ? 46 : mate ? 26 : 14, '#8a94b4', mine ? 0.55 : mate ? 0.32 : 0.12); if (c.knocked && mate) drawGlow(L, c.x, c.y - 4, 26, '#ff4a6a', 0.4); }
  for (const f of this.flares) { const fl = 0.85 + Math.random() * 0.2; drawGlow(L, f.x, f.y - 4, 175 * fl * Math.min(1, f.life / 2 + 0.3), '#ff6a3a', 1); drawGlow(L, f.x, f.y - 4, 70 * fl, '#ffd08a', 0.9); }
  for (const d of this.decoys) if (Math.sin(t * 12) > 0) drawGlow(L, d.x, d.y - 3, 14, '#ffd04a', 0.6);
  if (this.crater) { const k = clamp(1 - (t - this.crater.t) / 60, 0.15, 1); drawGlow(L, this.crater.x, this.crater.y, 90 * k + 20, '#ff5a2a', 0.8 * k); }
  if (this.meteor && !this.meteor.hit) { const p = this.meteorPos(this.meteor.k); drawGlow(L, p.x, p.y, 120 + this.meteor.k * 200, '#ffb070', 0.7 + this.meteor.k * 0.3); }
  for (const s of this.I.stations) if (s.active && inView(s.x, s.y, 60)) drawGlow(L, s.x, s.y - 14, 34, '#4af0ff', 0.55);
};
/* volumetric beam haze + eyes in the dark (additive, after lighting) */
Match.prototype.renderNightBloom = function (g, inView) {
  const t = this.t;
  for (const c of this.chars) {
    if (!c.alive || c.state !== 'ground' || !inView(c.x, c.y, 220)) continue; const bp = this.beamPoly(c); if (!bp) continue; const b = bp.b, p = bp.pts;
    g.save(); g.beginPath(); g.moveTo(p[0], p[1] - 6); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1] - 6); g.closePath(); g.clip();
    drawGlow(g, b.ox, b.oy, b.range, '#fff0d0', 0.09 * b.pow); g.restore();
    drawGlow(g, b.ox, b.oy, 5, '#fff8e0', 0.7 * b.pow);
  }
  const m = this.monster, f = this.focus;
  if (m && f) {
    // clusters of tiny glowing eyes peeking out of the dark
    const show = (x, y, n, seed) => { const d = Math.sqrt(d2(x, y, f.x, f.y)); if (d > 330 || !inView(x, y, 20)) return; const peek = Math.sin(t * 0.8 + seed) > 0.25 || d < 90; if (!peek) return; const a = clamp(1 - d / 330, 0, 1) * 0.9; for (let i = 0; i < n; i++) { const ex = Math.round(x + Math.sin(seed * 7 + i * 2.3) * 7), ey = Math.round(y - 8 + Math.cos(seed * 5 + i * 1.7) * 4); if (((t * 1.3 + i * 0.7 + seed) % 3.7) < 0.15) continue; g.globalAlpha = a; g.fillStyle = i % 3 ? '#ff2a1a' : '#ffd04a'; g.fillRect(ex, ey, 1, 1); g.globalAlpha = a * 0.5; drawGlow(g, ex, ey, 3, '#ff2a1a', a * 0.6); } g.globalAlpha = 1; };
    if (m.state === 'shattered') m.chunks.forEach((ch, i) => show(ch.x, ch.y + 4, 2, i * 3.1)); else if (m.state !== 'emerge') show(m.x, m.y - m.r * 0.3, Math.min(9, 4 + Math.round(m.mass * 2)), 1.3);
  }
  // meteor head & trail in the sky
  if (this.meteor && !this.meteor.hit) {
    const k = this.meteor.k; const p = this.meteorPos(k), q = this.meteorPos(Math.max(0, k - 0.09));
    const hx = p.x, hy = p.y - p.z * 0.5, tx = q.x, ty = q.y - q.z * 0.5;
    for (let i = 0; i < 4; i++) { g.globalAlpha = 0.6 - i * 0.12; pxLine(g, tx + rand(-2, 2), ty + rand(-2, 2), hx, hy, i ? '#ff8a3a' : '#fff0c0', 4 - i); } g.globalAlpha = 1;
    drawGlow(g, hx, hy, 26 + k * 20, '#ffd08a', 1); drawGlow(g, hx, hy, 60 + k * 40, '#ff6a2a', 0.6);
  }
};

/* ---------------- UI: the unleash title ---------------- */
UI.unleash = function () {
  let el = document.getElementById('unleash'); if (!el) { el = document.createElement('div'); el.id = 'unleash'; document.body.appendChild(el); }
  const txt = 'MONSTER UNLEASHED!'; el.innerHTML = [...txt].map(ch => `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`).join(''); el.style.display = 'block';
  const spans = [...el.children], t0 = performance.now(), dur = 4200;
  const step = now => {
    const k = (now - t0) / dur; if (k >= 1) { el.style.display = 'none'; return; }
    const red = clamp(k * 1.8, 0, 1), amp = 1 + k * 9; const col = mix('#ffffff', '#ff1a1a', red);
    el.style.opacity = k < 0.06 ? k / 0.06 : k > 0.85 ? (1 - k) / 0.15 : 1; el.style.transform = `translate(-50%,-50%) scale(${1 + k * 0.12})`;
    el.style.textShadow = `0 0 ${10 + k * 30}px rgba(255,${Math.round(60 - red * 60)},${Math.round(60 - red * 60)},${0.5 + red * 0.5}), 4px 4px 0 #000`;
    for (const s of spans) { s.style.color = col; s.style.transform = `translate(${(Math.random() * 2 - 1) * amp}px,${(Math.random() * 2 - 1) * amp}px) rotate(${(Math.random() * 2 - 1) * amp * 0.8}deg)`; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

/* ---------------- game-mode card art (menu) ---------------- */
function drawBRArt(g, W, H, t, A) {
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#120a36'); sky.addColorStop(0.55, '#3a1a6a'); sky.addColorStop(1, '#ff7ad9'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 5 ? '#c8c8ff' : '#fff'; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); g.fillRect((i * 53) % W, (i * 31) % (H * 0.5), 1, 1); } g.globalAlpha = 1;
  // ringed planet
  g.fillStyle = '#4af0ff'; g.globalAlpha = 0.25; g.beginPath(); g.ellipse(W * 0.8, H * 0.25, 30, 6, -0.2, 0, TAU); g.fill(); g.globalAlpha = 1; pxDisc(g, W * 0.8, H * 0.25, 13, 13, '#7a4ad8'); pxDisc(g, W * 0.8 - 4, H * 0.25 - 4, 6, 6, '#a87aff');
  // island horizon
  g.fillStyle = '#1a0e2a'; g.fillRect(0, H * 0.78, W, H); g.fillStyle = '#2a1a4a'; for (let x = 0; x < W; x += 4) { const h = 6 + Math.sin(x * 0.07) * 4 + Math.sin(x * 0.21) * 2; g.fillRect(x, H * 0.78 - h, 4, h); }
  g.fillStyle = '#5aff8a'; for (let i = 0; i < 18; i++) g.fillRect((i * 29 + 7) % W, H * 0.78 - 2 - (i % 3), 1, 2);
  // the void storm wall
  const sx = W * 0.08 + Math.sin(t * 0.6) * 3; const sg = g.createLinearGradient(0, 0, sx + 20, 0); sg.addColorStop(0, 'rgba(200,106,255,0.75)'); sg.addColorStop(1, 'rgba(200,106,255,0)'); g.fillStyle = sg; g.fillRect(0, 0, sx + 20, H);
  // dropship
  const bx = ((t * 18 + 150) % (W + 140)) - 70; g.save(); g.translate(bx, H * 0.3); g.scale(0.55, 0.55); drawBus(g, 0, 0, 0.12, t); g.restore();
  // skydivers
  for (let i = 0; i < 4; i++) { const k = ((t * 0.25 + i * 0.27) % 1); const x = bx - 30 - i * 22 + Math.sin(t + i) * 3, y = H * 0.35 + k * H * 0.4; if (x < -10 || x > W + 10) continue; for (let j = 1; j < 6; j++) { g.globalAlpha = 0.25 - j * 0.04; g.fillStyle = '#c8f4ff'; g.fillRect(x, y - j * 3 - 6, 1, 2); } g.globalAlpha = 1; drawAstronaut(g, x, y, { look: A.look[i], aim: 0.6, moving: true, moveAng: 1.5, phase: t * 6, t, fall: true, noShadow: true }); }
}
function drawNightArt(g, W, H, t, A) {
  g.fillStyle = '#0a0812'; g.fillRect(0, 0, W, H);
  // ground texture & trees
  for (let i = 0; i < 160; i++) { g.fillStyle = i % 4 ? '#2a2040' : '#3a2a50'; g.fillRect((i * 37) % W, (i * 53) % H, 2, 1); }
  const tree = (x, y, s) => { g.fillStyle = '#1a1428'; g.fillRect(x - 1, y - 10 * s, 3, 10 * s); pxDisc(g, x, y - 14 * s, 9 * s, 7 * s, '#2a3a2a'); pxDisc(g, x - 2, y - 16 * s, 5 * s, 4 * s, '#3a5a3a'); };
  tree(18, 40, 1); tree(178, 30, 1.2); tree(120, 108, 1); tree(70, 22, 0.8);
  // the thing, slithering toward the light
  const m = A.mon; const nx = 150 + Math.sin(t * 0.5) * 14, ny = 74 + Math.sin(t * 0.8) * 5; m.vx = (nx - m.x) / (A.dt || 0.016); m.vy = (ny - m.y) / (A.dt || 0.016); m.x = nx; m.y = ny; m.ph = t; m.st = t; m.maulT = Math.sin(t * 1.3) > 0.85 ? 0.2 : 0; m.tgt = { x: 50, y: 74 }; m.mouthA = lerpAng(m.mouthA, Math.PI, 0.1); m.gape = 0.35 + 0.3 * Math.max(0, Math.sin(t * 1.3)); m.animate(A.dt || 0.016);
  drawFleshweaver(g, m, t);
  // the astronaut, gun raised
  const aim = Math.sin(t * 0.9) * 0.18 - 0.02; drawAstronaut(g, 50, 82, { look: A.look[1], aim, phase: 0, moving: false, moveAng: 0, recoil: 0, flash: 0, gun: GUNS.rifle.look, t });
  // darkness with a flashlight cut through it
  const D = A.dark || (A.dark = mkCanvas(W, H)); const [dc, dg] = D; dg.globalCompositeOperation = 'source-over'; dg.fillStyle = 'rgba(4,3,10,0.94)'; dg.fillRect(0, 0, W, H);
  dg.globalCompositeOperation = 'destination-out'; const ox = 60, oy = 75, R = 150, hf = 0.3 * (0.94 + Math.random() * 0.06);
  dg.save(); dg.beginPath(); dg.moveTo(ox, oy); dg.arc(ox, oy, R, aim - hf, aim + hf); dg.closePath(); dg.clip();
  const gr = dg.createRadialGradient(ox, oy, 0, ox, oy, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = gr; dg.fillRect(0, 0, W, H); dg.restore();
  const vg = dg.createRadialGradient(48, 74, 0, 48, 74, 18); vg.addColorStop(0, 'rgba(0,0,0,0.7)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = vg; dg.fillRect(0, 0, W, H);
  g.drawImage(dc, 0, 0);
  // beam haze + eyes in the dark
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.08; g.fillStyle = '#fff0d0'; g.beginPath(); g.moveTo(ox, oy - 6); g.arc(ox, oy - 6, R, aim - hf, aim + hf); g.fill(); g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) { if (((t * 1.3 + i * 0.7) % 3.7) < 0.15) continue; g.fillStyle = i % 2 ? '#ff2a1a' : '#ffd04a'; g.fillRect(Math.round(178 + Math.sin(i * 2.3) * 8), Math.round(52 + Math.cos(i * 1.7) * 4), 1, 1); }
  // meteor streak now and then
  const mk = (t % 6) / 1.2; if (mk < 1) { const x0 = 20 + mk * 120, y0 = mk * 40; g.globalAlpha = 1 - mk; for (let j = 0; j < 3; j++) pxLine(g, x0 - 30 + j, y0 - 10, x0, y0, j ? '#ff8a3a' : '#fff0c0', 3 - j); drawGlow(g, x0, y0, 16, '#ff8a3a', 1 - mk); g.globalAlpha = 1; }
  g.globalCompositeOperation = 'source-over';
  const vig = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(60,0,10,0.55)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);
}
