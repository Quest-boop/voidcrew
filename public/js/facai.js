'use strict';
/* ===================== VOIDCREW — FACTIONS: minds =====================
   NPC convicts play by the same rules as you: they walk to a tree and hold USE to chop it, carry
   what they can, craft at the table, place blueprints and build them. Each faction shares a plan:
   pick good land, raise a table, plant the flag, then follow a sensible fortress layout — a walled
   square with gates, spikes outside the gates, turrets covering the corners, fire and beds inside.
   Monsters hunt by night and bash through whatever's in the way; animals graze and flee.          */
const FT = (x, y) => ({ x, y });
// the fortress layout, in tiles from the flag, in the order a sensible person builds it
const FAC_LAYOUT = (() => {
  const L = [{ k: 'table', x: 2, y: -1 }, { k: 'campfire', x: 0, y: 2 }];
  const ring = []; const R = 5;
  for (let i = -R; i <= R; i++) { ring.push([i, -R]); ring.push([i, R]); if (i > -R && i < R) { ring.push([-R, i]); ring.push([R, i]); } }
  ring.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  for (const [x, y] of ring) L.push({ k: (x === 0 && Math.abs(y) === R) || (y === 0 && Math.abs(x) === R) ? 'door' : 'wall', x, y, ring: 1 });
  L.push({ k: 'torch', x: -4, y: -4 }, { k: 'torch', x: 4, y: 4 }, { k: 'torch', x: 4, y: -4 }, { k: 'torch', x: -4, y: 4 });
  L.push({ k: 'bed', x: -2, y: 1 }, { k: 'chest', x: -2, y: -1 }, { k: 'bed', x: -3, y: 1 });
  for (const [x, y] of [[-1, -7], [0, -7], [1, -7], [-1, 7], [0, 7], [1, 7], [-7, -1], [-7, 0], [-7, 1], [7, -1], [7, 0], [7, 1]]) L.push({ k: 'spikes', x, y });
  L.push({ k: 'farm', x: 2, y: 2 }, { k: 'farm', x: 3, y: 2 }, { k: 'bed', x: -3, y: 2 });
  L.push({ k: 'UPGRADE', lvlTo: 2 });
  L.push({ k: 'turret', x: -4, y: -3 }, { k: 'turret', x: 4, y: 3 }, { k: 'turret', x: 4, y: -3 }, { k: 'turret', x: -4, y: 3 });
  L.push({ k: 'lamp', x: 0, y: -3 }, { k: 'lamp', x: 0, y: 3 });
  L.push({ k: 'REINFORCE' });
  L.push({ k: 'UPGRADE', lvlTo: 3 });
  L.push({ k: 'cannon', x: -2, y: -3 }, { k: 'cannon', x: 2, y: 3 });
  for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [-3, -6], [3, -6], [-3, 6], [3, 6]]) L.push({ k: 'spikes', x, y });
  return L;
})();
const FAC_SAY = {
  hello: ['Hey! You alone out here?', 'Another one dumped here, huh.', 'Stick together, we live longer.'],
  dusk: ['Night\'s coming — inside the walls!', 'Get back to base!', 'Torches up, it\'s getting dark.'],
  fight: ['Contact!', 'Monsters!', 'Hold the wall!', 'They\'re at the gate!'],
  need: { wood: 'Need more wood.', stone: 'Gotta find stone.', leaves: 'Grabbing leaves.', metal: 'Going for metal in the caves.' },
  built: ['Wall\'s up.', 'That\'ll hold.', 'Built it.'],
  hungry: ['Starving… going hunting.', 'Need food.']
};
const FacBrain = {
  init(c, M) { c.ai = c.ai || { skill: rand(0.3, 0.65), aggr: 0.5 }; if (c.ai.skill === undefined) c.ai.skill = 0.5; c.ai.skill = Math.min(c.ai.skill, 0.65); c.brain = { st: 'idle', think: Math.random() * 0.4, path: null, wp: 0, pgx: 0, pgy: 0, pathT: 0, stuck: 0, lx: c.x, ly: c.y, sayT: 10 + Math.random() * 20, invT: 20 + Math.random() * 30, pref: FROLE_ORDER[(c.id * 7) % 5], brave: 0.4 + Math.random() * 0.6, social: 0.35 + Math.random() * 0.65, job: null, aimErr: 0, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 0 }; },
  onHurt(c, src, M) { const B = c.brain; if (!B) return; if (src && src !== c && !src.isMonster && src.team && src.team !== c.team) { B.enemy = src; B.enemyT = 12; src.hostileTo = c.team.id; src.hostileT = M.t + 90; } if (src && src.isMonster) { B.threat = src; B.scanT = Math.min(B.scanT || 0, 0.15); } },
  onDeath(c, M) { const B = c.brain; if (B) { B.path = null; B.job = null; B.enemy = null; } },
  onJoin(c, M) { const B = c.brain; if (B) { B.job = null; B.path = null; } },
  onInvite(c, v, M) {
    const me = c.team, them = v.from.team, B = c.brain; if (!B) return M.facAnswer(v.id, false);
    let yes = me.members.length === 1 && them.members.length < FAC.MAXFAC;
    if (me.members.length === 1 && me.colony && !them.colony) yes = false;
    if (yes && me.members.length === 1) yes = Math.random() < 0.35 + B.social * 0.5 + (them.colony ? 0.2 : 0) + (them.members.length > 1 ? 0.1 : 0);
    if (me.members.length > 1 && them.colony && !me.colony && me.members.length + them.members.length <= FAC.MAXFAC && me.members[0] === c) yes = Math.random() < 0.3;
    setTimeout(() => { if (!M.over) M.facAnswer(v.id, yes); }, 700 + Math.random() * 1200);
  },
  say(c, M, list) { const B = c.brain; if (B.sayT > 0) return; B.sayT = 14 + Math.random() * 20; M.say(c, Array.isArray(list) ? pick(list) : list); },

  /* ---------- the per-frame read: returns the same input a player's hands would make ---------- */
  think(c, M, dt) {
    const B = c.brain, k = { aim: c.aim }; if (!B || c.state !== 'ground') return k; B.sayT -= dt; B.invT -= dt; B.think -= dt; B.pathT -= dt; B.enemyT = (B.enemyT || 0) - dt; B.strafeT -= dt;
    if (c.knocked) { const mate = c.team.members.find(m => m !== c && m.alive && !m.knocked); if (mate) this.go(c, M, k, mate.x, mate.y, 10); return k; }
    if (B.think <= 0) { B.think = 0.35 + Math.random() * 0.15; this.decide(c, M); }
    // fighting comes first, whatever the job
    B.scanT = (B.scanT || 0) - dt; if (B.scanT <= 0 || (B.seen && (!B.seen.alive || B.seen.dead))) { B.scanT = 0.3 + Math.random() * 0.25; const nt = this.pickThreat(c, M); if (nt !== B.seen) { B.seen = nt; B.react = nt ? 0.35 + Math.random() * 0.45 + (B.job && B.job.type !== 'defend' ? 0.25 : 0) : 0; } }
    const threat = B.seen && B.seen.alive !== false && !B.seen.dead ? B.seen : null; if (threat) { this.fight(c, M, k, threat, dt); if (!B.job || B.job.type !== 'defend') return k; }
    else this.idleWeapon(c, M, k);
    this.doJob(c, M, k, dt);
    return k;
  },
  pickThreat(c, M) {
    const B = c.brain, night = M.fx.nightOn, busy = B.job && ['gather', 'berries', 'build', 'repair', 'place', 'craft', 'deposit', 'cook'].includes(B.job.type), range = (night ? 160 : 125) * (busy ? 0.75 : 1); let best = null, bd = range * range;
    const face = c.moving ? c.moveAng : c.aim, inView = (x, y, d) => d < 42 * 42 || Math.abs(angDiff(face, Math.atan2(y - c.y, x - c.x))) < 1.0;
    if (B.threat && B.threat.alive && d2(B.threat.x, B.threat.y, c.x, c.y) < 220 * 220) { best = B.threat; bd = d2(B.threat.x, B.threat.y, c.x, c.y); } else B.threat = null; // whatever just hit me
    for (const m of M.mobs) { if (!m.alive || !m.vulnerable || (m.type === 'widow' && m.st === 'lamp')) continue; const d = d2(m.x, m.y, c.x, c.y); if (d < bd && inView(m.x, m.y, d) && (d < 40 * 40 || M.I.los(c.x, c.y - 8, m.x, m.y - 6, c.team.id))) { bd = d; best = m; } }
    if (B.enemy && (!B.enemy.alive || B.enemyT <= 0 || B.enemy.team === c.team)) B.enemy = null;
    if (B.enemy && d2(B.enemy.x, B.enemy.y, c.x, c.y) < 280 * 280 && (!best || d2(B.enemy.x, B.enemy.y, c.x, c.y) < bd)) best = B.enemy;
    if (!best) for (const o of M.chars) if (o.alive && !o.knocked && o.team !== c.team && o.hostileTo === c.team.id && o.hostileT > M.t && d2(o.x, o.y, c.x, c.y) < 140 * 140 && M.I.los(c.x, c.y - 8, o.x, o.y - 8, c.team.id)) { best = o; break; }
    if (!best && B.job && B.job.type === 'hunt' && B.job.a && B.job.a.alive && d2(B.job.a.x, B.job.a.y, c.x, c.y) < 150 * 150 && M.I.los(c.x, c.y - 8, B.job.a.x, B.job.a.y - 5, c.team.id)) best = B.job.a;
    return best;
  },
  bestGun(c) { let bi = -1, bs = -1; c.inv.forEach((s, i) => { if (!s || s.kind !== 'gun') return; const G = GUNS[s.id]; if (s.mag <= 0 && !(c.ammo[G.ammo] > 0)) return; const sc = G.dmg * G.count / G.rate; if (sc > bs) { bs = sc; bi = i; } }); return bi; },
  idleWeapon(c, M, k) { const it = M.held(c); if (it && it.kind === 'gun' && it.mag < GUNS[it.id].mag * 0.6 && c.ammo[GUNS[it.id].ammo] > 0 && c.reloadT <= 0) k.reload = true;
    // patch up when it's quiet
    if (c.hp < 55 && c.useT <= 0) { const i = c.inv.findIndex(s => s && s.kind === 'item' && (s.id === 'patch' || s.id === 'medkit')); if (i >= 0 && M.canHeal(c, c.inv[i].id)) { k.slot = i; k.fire = true; } }
    else if (c.shield < 25 && c.useT <= 0) { const i = c.inv.findIndex(s => s && s.id === 'cell'); if (i >= 0 && M.canHeal(c, 'cell')) { k.slot = i; k.fire = true; } } },
  fight(c, M, k, t, dt) {
    const B = c.brain, gi = this.bestGun(c); if (gi < 0) { // nothing to shoot with: back off toward home
      const h = c.team.colony && M.fsById.get(c.team.colony); if (h) this.go(c, M, k, h.x, h.y + 20, 14); else { const a = Math.atan2(c.y - t.y, c.x - t.x); k.mx = Math.cos(a); k.my = Math.sin(a); k.sprint = true; } return; }
    if (c.sel !== gi) k.slot = gi; const it = c.inv[gi], G = GUNS[it.id];
    const tx = t.x, ty = t.y - (t.h ? t.h * 0.5 : 8) - (t.z || 0), d = Math.hypot(tx - c.x, ty - (c.y - 8)); if (B.leadK === undefined || Math.random() < 0.02) B.leadK = rand(0.15, 0.7); const lead = d / G.speed * B.leadK;
    B.aimErr = lerp(B.aimErr || 0, (Math.random() - 0.5) * (0.42 - B.brave * 0.08) * (c.moving ? 1.3 : 1), 0.06);
    B.react = (B.react || 0) - dt; B.burst = (B.burst || 0) + dt; if (B.burst > 1.1 + Math.random()) B.burst = -0.35 - Math.random() * 0.3; // spotted it a moment ago / short pauses between bursts
    k.aim = Math.atan2(ty + (t.vy || 0) * lead - (c.y - 8), tx + (t.vx || 0) * lead - c.x) + B.aimErr;
    const inRange = d < 420 * G.life * (G.speed / 400) + 20; if (it.mag <= 0) k.reload = true; else if (inRange && B.react <= 0 && B.burst >= 0 && Math.abs(angDiff(c.aim, k.aim)) < 0.25) { k.fire = true; k.firePressed = c.fireCd <= 0; }
    // keep a sensible distance: melee monsters get kited, gunfights get strafed
    const want = t.isMonster ? (t.type === 'widow' ? 90 : 75) : 120; const a = Math.atan2(c.y - t.y, c.x - t.x);
    if (B.strafeT <= 0) { B.strafeT = 0.8 + Math.random() * 1.2; if (Math.random() < 0.3) B.strafe *= -1; }
    const home = this.homeFlag(c, M), inside = home && M.fx.nightOn && d2(c.x, c.y, home.x, home.y) < (5 * TS) ** 2;
    if (inside) { // behind the walls: hold position, don't run out into them
      const sx = Math.cos(a + Math.PI / 2) * B.strafe * 0.3; k.mx = sx; k.my = Math.sin(a + Math.PI / 2) * B.strafe * 0.3; return; }
    let mx = Math.cos(a + Math.PI / 2) * B.strafe * 0.6, my = Math.sin(a + Math.PI / 2) * B.strafe * 0.6; if (d < want) { mx += Math.cos(a); my += Math.sin(a); } else if (d > want + 70 && !t.isMonster) { mx -= Math.cos(a) * 0.7; my -= Math.sin(a) * 0.7; }
    const L = Math.hypot(mx, my) || 1; k.mx = mx / L; k.my = my / L; if (c.hp < 30 && !t.isMonster) k.sprint = true;
    if (t.isMonster && d < 30 && c.dashCd <= 0) k.dash = true;
    if (Math.random() < 0.004 && M.fx.nightOn) this.say(c, M, FAC_SAY.fight);
  },
  homeFlag(c, M) { return c.team.colony ? M.fsById.get(c.team.colony) : null; },
  /* ---------- walking: A* with the faction's own gates open, string-pulled, re-planned when stuck ---------- */
  // walk up to a structure from whichever side is open (things get built around tables and flags)
  goNear(c, M, k, s, reach) { reach = reach || 34; if (Math.hypot(s.x - c.x, s.y - c.y) <= reach && M.I.los(c.x, c.y - 4, s.x, s.y - 4, c.team.id)) { c.brain.path = null; return true; }
    const R = Math.min(reach - 3, 17) / TS, Dg = R * 0.72, side = [[0, R], [0, -R], [R, 0], [-R, 0], [Dg, Dg], [-Dg, Dg], [Dg, -Dg], [-Dg, -Dg]].map(([ox, oy]) => ({ x: s.x + ox * TS, y: s.y + oy * TS })).filter(p => !M.blocked(p.x, p.y, 5));
    const st = this.nearest(side, c) || { x: s.x, y: s.y + 16 }; return this.go(c, M, k, st.x, st.y, 4) && Math.hypot(s.x - c.x, s.y - c.y) < reach + 3; },
  go(c, M, k, x, y, arrive, near) {
    const B = c.brain; arrive = arrive || 8; const d = Math.hypot(x - c.x, y - c.y); if (d <= arrive) { B.path = null; return true; }
    if (!B.path || B.pathT <= 0 || Math.hypot(B.pgx - x, B.pgy - y) > 20) { const direct = d < 40 && M.I.clearLine(c.x, c.y, x, y, c.team.id);
      if (direct || M.I.budget > 0) { B.path = direct ? [{ x, y }] : M.I.path(c.x, c.y, x, y, d < 200 ? 1500 : 3600, c.team.id, near) || [{ x, y }]; B.wp = 0; B.pgx = x; B.pgy = y; B.pathT = 6 + Math.random() * 3; } else if (!B.path) B.path = [{ x, y }]; }
    let p = B.path[B.wp]; while (p && Math.hypot(p.x - c.x, p.y - c.y) < 7 && B.wp < B.path.length - 1) { B.wp++; p = B.path[B.wp]; }
    if (!p) return false; const dx = p.x - c.x, dy = p.y - c.y, L = Math.hypot(dx, dy) || 1; k.mx = dx / L; k.my = dy / L; if (d > 160 && c.stamina > 40) k.sprint = true; if (!k.aim || !k.fire) k.aim = Math.atan2(dy, dx);
    // stuck? (pushed by others, or a gap closed up) — sidestep, then re-plan
    B.stuckAcc = (B.stuckAcc || 0) + 0.016; if (B.stuckAcc > 0.6) { const moved = Math.hypot(c.x - B.lx, c.y - B.ly); B.lx = c.x; B.ly = c.y; B.stuckAcc = 0; if (moved < 6) { B.stuck++; B.pathT = 0; if (B.stuck > 2) { k.mx = -dy / L; k.my = dx / L; } if (B.stuck > 6) { B.stuck = 0; const J = B.job, P = c.team.plan; if (J && P) { P.skip = P.skip || new Map(); if (J.tx !== undefined) P.skip.set(J.tx + ',' + J.ty, M.t + 50); if (J.p) J.p.skipT = M.t + 30; if (J.k === 'table' || J.k === 'flag') P.siteT = 0; } B.job = null; } } else B.stuck = 0; }
    return false;
  },
  // stand right next to a thing and hold USE on it
  useAt(c, M, k, x, y, check, obj) {
    c.brain.want = check || null; const there = obj ? this.goNear(c, M, k, obj, 21) : this.go(c, M, k, x, y + 9, 16);
    if (there) { k.use = true; if (check && c.near && !check(c.near)) { const a = Math.atan2(y - c.y, x - c.x); k.mx = Math.cos(a) * 0.5; k.my = Math.sin(a) * 0.5; } return true; } return false; },

  /* ---------- deciding what to do (twice a second) ---------- */
  decide(c, M) {
    const B = c.brain, T = c.team, fx = M.fx, ph = M.facPhase(), home = this.homeFlag(c, M);
    if (!c.role) { const cr = M.crates.find(r => r.fac === T.id && r.landed && !r.open); if (cr) { B.job = { type: 'crate', p: cr }; return; } }
    if (B.job && B.job.lock && B.job.until > M.t) return;
    // night: home and hold the line
    if ((ph.p === 'night' || ph.p === 'dusk' && ph.k > 0.4) && home) { if (!B.job || B.job.type !== 'defend') { B.job = { type: 'defend' }; if (ph.p === 'dusk') this.say(c, M, FAC_SAY.dusk); } return; }
    if (ph.p === 'dusk' && !home && !B.job) { if (M.facHas(c, FSTRUCT.campfire.cost) && !M.fsl.some(s => s.fac === T.id && s.type === 'campfire' && d2(s.x, s.y, c.x, c.y) < 200 * 200)) { B.job = { type: 'place', k: 'campfire', near: { x: c.x, y: c.y } }; return; } }
    if (B.job && B.job.type === 'defend' && !(ph.p === 'night' || ph.p === 'dusk')) B.job = null;
    // eat
    if (c.hunger < 45 && !(c.res.food > 0) && !(c.res.meat > 0)) { if (!B.job || B.job.type !== 'hunt' && B.job.type !== 'berries') { const bush = this.nearest(M.I.nodesNear(c.x, c.y, 420, 'bush').filter(n => n.berry && !(n.skipT > M.t)), c); if (bush) B.job = { type: 'berries', p: bush }; else { const a = this.nearest(M.animals.filter(a => a.alive && d2(a.x, a.y, c.x, c.y) < 600 * 600), c); if (a) { B.job = { type: 'hunt', a }; this.say(c, M, FAC_SAY.hungry); } } } if (B.job) return; }
    if (c.res.meat >= 2) { const fire = this.nearest(M.fsl.filter(s => s.fac === T.id && s.type === 'campfire' && s.done), c); if (fire && d2(fire.x, fire.y, c.x, c.y) < 500 * 500) { B.job = { type: 'cook', p: fire }; return; } }
    // keep the job we have unless it's done or broken
    if (B.job && this.jobValid(c, M, B.job)) return;
    B.job = null;
    // finish any of our blueprints first
    const bp = this.nearest(M.fsl.filter(s => s.fac === T.id && !s.done && !s.dead), c); if (bp && d2(bp.x, bp.y, c.x, c.y) < 700 * 700) { B.job = { type: 'build', p: bp }; return; }
    // fix what's broken
    const hurt = M.fsl.filter(s => s.fac === T.id && s.done && s.hp < s.max * 0.6).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (hurt && M.facHas(c, M.facRepairCost(hurt))) { B.job = { type: 'repair', p: hurt }; return; }
    // be social: lonely convicts look for company (and recruit)
    if (B.invT <= 0) { B.invT = 25 + Math.random() * 30; const o = this.nearest(M.chars.filter(o => o.alive && o !== c && o.team !== c.team && !o.knocked && o.state === 'ground' && d2(o.x, o.y, c.x, c.y) < 260 * 260 && !(o.hostileTo === T.id)), c);
      if (o && (T.members.length === 1 || T.members[0] === c && T.members.length < FAC.MAXFAC && (o.team.members.length === 1 || !o.team.colony)) && Math.random() < B.social) { B.job = { type: 'recruit', o }; return; } }
    // the faction plan
    const job = this.planJob(c, M); if (job) { B.job = job; return; }
    B.job = { type: 'wander', x: c.x + rand(-120, 120), y: c.y + rand(-120, 120), until: M.t + 4 };
  },
  jobValid(c, M, j) {
    switch (j.type) {
      case 'gather': return j.p.hp > 0 && M.facLoad(c) < M.facCap(c) - 2 && (!j.want || (c.res[j.want] || 0) < j.amount);
      case 'build': return !j.p.dead && !j.p.done;
      case 'repair': return !j.p.dead && j.p.hp < j.p.max * 0.9 && M.facHas(c, M.facRepairCost(j.p));
      case 'hunt': return j.a && j.a.alive;
      case 'berries': return j.p.hp > 0;
      case 'place': return true;
      case 'wander': return M.t < j.until;
      case 'recruit': return j.o.alive && j.o.team !== c.team && (j.until || (j.until = M.t + 14)) > M.t;
      case 'defend': return true;
      default: return false;
    }
  },
  nearest(list, c) { let b = null, bd = 1e12; for (const o of list) { const d = d2(o.x, o.y, c.x, c.y); if (d < bd) { bd = d; b = o; } } return b; },
  // what the faction needs next → what this person should do about it
  planJob(c, M) {
    const T = c.team, home = this.homeFlag(c, M), P = T.plan || (T.plan = { site: null, siteT: 0, claimed: new Map() });
    for (const [key, v] of P.claimed) if (v.t < M.t || !v.c.alive || v.c.team !== T) P.claimed.delete(key);
    // a human leads? follow their colony, otherwise run our own plan
    if (!home) {
      // 1) pick land
      if (!P.site || P.siteT < M.t || !this.siteOk(P.site, M, T)) { P.site = this.findSite(c, M, T); P.siteT = M.t + 60; }
      const site = P.site; if (!site) return this.gatherJob(c, M, 'wood', 30);
      const table = M.fsl.find(s => s.fac === T.id && s.type === 'table' && !s.dead && d2(s.x, s.y, site.x, site.y) < 120 * 120);
      // 2) the table
      if (!table) { if (M.facHas(c, FSTRUCT.table.cost)) return { type: 'place', k: 'table', tx: site.tx + 2, ty: site.ty - 1, near: site }; return this.gatherFor(c, M, FSTRUCT.table.cost); }
      if (!table.done) return { type: 'build', p: table };
      // 3) the claim: craft it at the table, plant it on the site
      if (c.claims > 0) return { type: 'place', k: 'flag', tx: site.tx, ty: site.ty, near: site };
      if (T.members.some(m => m !== c && m.claims > 0)) return this.gatherFor(c, M, { wood: 30, stone: 15 });
      const claim = FRECIPES[0].cost; if (M.facHas(c, claim)) return { type: 'craft', id: 'claim', p: table };
      return this.gatherFor(c, M, claim);
    }
    // 4) the colony layout
    const lvl = home.lvl; let hasChest = M.fsl.some(s => s.fac === T.id && s.type === 'chest' && s.done);
    if (hasChest && M.facLoad(c) > M.facCap(c) * 0.8) { const ch = this.nearest(M.fsl.filter(s => s.fac === T.id && s.type === 'chest' && s.done), c); return { type: 'deposit', p: ch }; }
    for (let i = 0; i < FAC_LAYOUT.length; i++) {
      const L = FAC_LAYOUT[i];
      if (L.k === 'UPGRADE') { if (lvl >= L.lvlTo) continue; const cost = FCOLONY[L.lvlTo].cost; if (this.canTeamPay(c, T, cost)) return { type: 'upgrade', p: home }; return this.gatherFor(c, M, cost, T); }
      if (L.k === 'REINFORCE') { if (lvl < 2) continue; const w = M.fsl.filter(s => s.fac === T.id && s.done && (s.type === 'wall' || s.type === 'door') && Math.abs(s.tx - home.tx) <= 5 && Math.abs(s.ty - home.ty) <= 5); if (!w.length) continue; const tgt = this.nearest(w, c); const cost = tgt.type === 'wall' ? { stone: 7 } : { stone: 8, metal: 3 }; if (M.facHas(c, cost)) return { type: 'reinforce', p: tgt }; return this.gatherFor(c, M, cost); }
      const D = FSTRUCT[L.k]; if (D.lvl && lvl < D.lvl) continue;
      const tx = home.tx + L.x, ty = home.ty + L.y, key = tx + ',' + ty;
      if (!M.I.in(tx, ty) || M.I.get(tx, ty) !== T_FLOOR) continue;
      const s = M.I.sAt(tx, ty); if (s) { if ((s.type === L.k || L.k === 'wall' && s.type === 'swall' || L.k === 'door' && s.type === 'sdoor') && s.fac === T.id) continue; if (s.fac !== T.id || s.type !== L.k) continue; }
      if (L.k === 'table' && M.fsl.some(o => o.fac === T.id && o.type === 'table' && !o.dead)) continue;
      const cl = P.claimed.get(key); if (cl && cl.c !== c) continue; if (P.skip && P.skip.get(key) > M.t) continue;
      const n = M.I.nodeAt(tx, ty); if (n && n.hp > 0) { P.claimed.set(key, { c, t: M.t + 30 }); return { type: 'gather', p: n }; }
      if (!M.facHas(c, D.cost)) { const tk = this.gatherFor(c, M, D.cost, null, T); if (tk) { P.claimed.set(key, { c, t: M.t + 60 }); return tk; } continue; }
      P.claimed.set(key, { c, t: M.t + 40 }); return { type: 'place', k: L.k, tx, ty, near: home };
    }
    // everything's built: stockpile, hunt, keep the farms going
    if (c.hunger < 80 && M.animals.some(a => a.alive)) { const a = this.nearest(M.animals.filter(a => a.alive && d2(a.x, a.y, c.x, c.y) < 500 * 500), c); if (a) return { type: 'hunt', a }; }
    return this.gatherJob(c, M, pick(['wood', 'stone', 'stone', 'leaves', 'metal']), 30);
  },
  canTeamPay(c, T, cost) { for (const r in cost) { let have = T.stash[r] || 0; for (const m of T.members) have += m.res[r] || 0; if (have < cost[r]) return false; } for (const r in cost) if ((c.res[r] || 0) + (T.stash[r] || 0) < cost[r]) return false; return true; },
  gatherFor(c, M, cost, T) { // what are we short of? go get the most-needed thing
    let worst = null, wv = 0; for (const r in cost) { const have = (c.res[r] || 0) + (T ? T.stash[r] || 0 : 0), miss = cost[r] - have; if (miss > wv) { wv = miss; worst = r; } }
    if (!worst) return null; if (worst === 'food') worst = 'leaves'; return this.gatherJob(c, M, worst, (c.res[worst] || 0) + Math.min(wv + 4, 40));
  },
  gatherJob(c, M, want, amount) {
    if (want === 'metal' && (M.fx.nightOn || c.brain.brave < 0.55 && M.fx.night < 1)) want = 'stone';
    const kind = { wood: 'tree', stone: 'rock', leaves: 'bush', metal: 'ore' }[want]; let r = 300, n = null;
    for (; r <= 1500 && !n; r += 400) n = this.nearest(M.I.nodesNear(c.x, c.y, r, kind).filter(n => !M.I.sAt(n.tx, n.ty) && !(n.skipT > M.t) && !this.othersOn(c, M, n)), c);
    if (!n) return null; if (FAC_SAY.need[want] && Math.random() < 0.15) this.say(c, M, FAC_SAY.need[want]); return { type: 'gather', p: n, want, amount };
  },
  othersOn(c, M, n) { for (const m of c.team.members) if (m !== c && m.brain && m.brain.job && m.brain.job.p === n) return true; return false; },
  // good land: open, flat, near trees and rocks, away from other colonies, not in a cave
  siteOk(s, M, T) { for (const f of M.fsl) if (f.type === 'flag' && !f.dead && f.fac !== T.id && Math.hypot(f.x - s.x, f.y - s.y) < (FCOLONY[f.lvl].r + FCOLONY[1].r + 4) * TS) return false; const tbl = M.fsl.find(o => o.fac === T.id && o.type === 'table' && !o.dead); if (tbl && d2(tbl.x, tbl.y, s.x, s.y) > 120 * 120 && M.I.sAt(s.tx + 2, s.ty - 1) && M.I.sAt(s.tx + 2, s.ty - 1).fac !== T.id) return false; return true; },
  findSite(c, M, T) {
    const I = M.I, tbl = M.fsl.find(o => o.fac === T.id && o.type === 'table' && !o.dead); if (tbl) { const s = { tx: tbl.tx - 2, ty: tbl.ty + 1 }; s.x = I.tx(s.tx); s.y = I.tx(s.ty); if (this.siteOk(s, M, T)) return s; }
    let best = null, bs = -1e9; const cx = Math.floor(c.x / TS), cy = Math.floor(c.y / TS);
    for (let k = 0; k < 70; k++) { const tx = cx + Math.round((Math.random() - 0.5) * 50), ty = cy + Math.round((Math.random() - 0.5) * 50); if (tx < 12 || ty < 12 || tx > I.N - 12 || ty > I.N - 12) continue;
      let open = 0, bad = 0, nodes = 0; for (let oy = -6; oy <= 6; oy++) for (let ox = -6; ox <= 6; ox++) { const v = I.get(tx + ox, ty + oy); if (v !== T_FLOOR || I.cave[I.idx(tx + ox, ty + oy)] >= 0) bad++; else open++; const n = I.nodeAt(tx + ox, ty + oy); if (n && n.hp > 0) nodes++; const s = I.sAt(tx + ox, ty + oy); if (s && s.fac !== T.id) bad += 5; }
      if (bad > 22) continue; const s = { tx, ty, x: I.tx(tx), y: I.tx(ty) }; if (!this.siteOk(s, M, T)) continue;
      const res = I.nodesNear(s.x, s.y, 360); let tr = 0, rk = 0; for (const n of res) { if (n.type === 'tree') tr++; else if (n.type === 'rock') rk++; }
      const sc = open - bad * 3 - nodes * 1.5 + Math.min(tr, 25) * 0.6 + Math.min(rk, 12) * 1.2 - Math.hypot(tx - cx, ty - cy) * 0.15; if (sc > bs) { bs = sc; best = s; } }
    return best;
  },
  /* ---------- carrying out the job ---------- */
  doJob(c, M, k, dt) {
    const B = c.brain, j = B.job; B.want = null; if (!j) return;
    switch (j.type) {
      case 'crate': if (j.p.open) { B.job = null; break; } this.useAt(c, M, k, j.p.x, j.p.y, nr => nr.type === 'crate', j.p); break;
      case 'gather': case 'berries': { const n = j.p; if (n.hp <= 0) { B.job = null; break; } this.useAt(c, M, k, n.x, n.y, nr => nr.type === 'node' && nr.p === n, n); break; }
      case 'build': { const s = j.p; if (s.done || s.dead) { B.job = null; if (s.done && Math.random() < 0.2) this.say(c, M, FAC_SAY.built); break; } this.useAt(c, M, k, s.x, s.y, nr => nr.type === 'build' && nr.p === s, s); break; }
      case 'repair': { const s = j.p; if (s.dead || s.hp >= s.max * 0.9 || !M.facHas(c, M.facRepairCost(s))) { B.job = null; break; } this.useAt(c, M, k, s.x, s.y, nr => nr.type === 'repair' && nr.p === s, s); break; }
      case 'cook': { if (!(c.res.meat > 0)) { B.job = null; break; } this.useAt(c, M, k, j.p.x, j.p.y, nr => nr.type === 'cook', j.p); break; }
      case 'hunt': { const a = j.a; if (!a || !a.alive) { B.job = null; break; } if (d2(a.x, a.y, c.x, c.y) > 120 * 120) this.go(c, M, k, a.x, a.y, 100); break; }
      case 'deposit': { const s = j.p; if (!s || s.dead) { B.job = null; break; } if (this.goNear(c, M, k, s)) { M.facStore(c, true); B.job = null; } break; }
      case 'craft': { const s = j.p; if (!s || s.dead) { B.job = null; break; } if (this.goNear(c, M, k, s)) { M.facCraft(c, j.id); B.job = null; } break; }
      case 'upgrade': { const s = j.p; if (s.dead) { B.job = null; break; } if (this.goNear(c, M, k, s, 34)) { M.facUpgrade(c, s); B.job = null; } break; }
      case 'reinforce': { const s = j.p; if (s.dead) { B.job = null; break; } if (this.go(c, M, k, s.x, s.y + (c.y > s.y ? 16 : -16), 22)) { M.facReinforce(c, s); B.job = null; } break; }
      case 'place': {
        let tx = j.tx, ty = j.ty;
        if (tx === undefined) { const sp = this.freeTile(c, M, j.near || c); if (!sp) { B.job = null; break; } tx = j.tx = sp.tx; ty = j.ty = sp.ty; }
        const px = M.I.tx(tx), py = M.I.tx(ty); const why = M.facCanPlace(Object.assign({}, c, { x: px, y: py + 20 }), j.k, tx, ty);
        if (why && !/far|standing/i.test(why)) { B.job = null; if (j.k === 'flag' && c.team.plan) c.team.plan.siteT = 0; break; }
        // stand beside the spot (not on it), then place and start building
        const side = [[0, 1.4], [0, -1.4], [1.4, 0], [-1.4, 0]].map(([ox, oy]) => ({ x: px + ox * TS, y: py + oy * TS })).filter(p => !M.blocked(p.x, p.y, 5)); const st = this.nearest(side, c) || { x: px, y: py + 22 };
        if (this.go(c, M, k, st.x, st.y, 8)) { const s = M.facPlace(c, j.k, tx, ty); B.job = s && !s.done ? { type: 'build', p: s } : null; }
        break;
      }
      case 'recruit': { const o = j.o; if (this.go(c, M, k, o.x, o.y, 18)) { if (!j.sent) { j.sent = 1; this.say(c, M, FAC_SAY.hello); M.facInvite(c, o); j.until = M.t + 3; } } break; }
      case 'defend': {
        const h = this.homeFlag(c, M); if (!h) { B.job = null; break; }
        // each defender takes a post by a turret/corner; the medic stays by the fire
        const idx = c.team.members.filter(m => m.bot).indexOf(c), posts = [[-3, -3], [3, 3], [3, -3], [-3, 3], [0, -3], [0, 3]], pp = c.role === 'medic' ? [0, 1] : posts[Math.max(0, idx) % posts.length];
        if (!j.post) { const q = M.freeSpot(M.I.tx(h.tx + pp[0]), M.I.tx(h.ty + pp[1])); j.post = q; }
        if (!this.go(c, M, k, j.post.x, j.post.y, 10)) break;
        // between waves, patch the walls
        const hurt = M.fsl.filter(s => s.fac === c.team.id && s.done && s.hp < s.max * 0.75 && d2(s.x, s.y, c.x, c.y) < 140 * 140)[0]; if (hurt && !M.mobs.some(m => d2(m.x, m.y, hurt.x, hurt.y) < 60 * 60) && M.facHas(c, M.facRepairCost(hurt))) B.job = { type: 'repair', p: hurt, lock: 1, until: M.t + 5 };
        break;
      }
      case 'wander': { if (this.go(c, M, k, j.x, j.y, 12)) B.job = null; break; }
    }
  },
  freeTile(c, M, near) { const cx = Math.floor(near.x / TS), cy = Math.floor(near.y / TS); for (let r = 1; r < 5; r++) for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) { if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue; const tx = cx + ox, ty = cy + oy; if (M.I.get(tx, ty) === T_FLOOR && !M.I.sAt(tx, ty) && !(M.I.nodeAt(tx, ty) && M.I.nodeAt(tx, ty).hp > 0)) return { tx, ty }; } return null; }
};
// stone over wood: walls and gates get reinforced in place
Match.prototype.facReinforce = function (c, s) {
  if (this.netClient) { Net.hostConn && Net.hostConn.send({ t: 'frf', s: s.id }); return; }
  if (s.fac !== c.team.id || s.dead || !s.done || (s.type !== 'wall' && s.type !== 'door')) return; const col = c.team.colony && this.fsById.get(c.team.colony); if (!col || col.lvl < 2) return;
  const to = s.type === 'wall' ? 'swall' : 'sdoor', cost = to === 'swall' ? { stone: 7 } : { stone: 8, metal: 3 }; if (!this.facPay(c, cost)) { this.tell(c, 'toast', ['Need ' + this.facCostTxt(cost), '#ff8a7a']); return; }
  s.type = to; s.max = Math.round(FSTRUCT[to].hp * (c.role === 'builder' ? 1.25 : 1)); s.hp = s.max; this.fx.dirty.add(s); this.nev({ t: 'fsy', i: s.id, y: to }); Sound.play('gate', this.vol(s.x, s.y));
  for (let i = 0; i < 10; i++) this.spawnParticle(s.x + rand(-8, 8), s.y - rand(0, 14), { vx: rand(-40, 40), vy: rand(-50, 0), life: 0.5, size: 1, col: '#a8a6b4', grav: 200 });
};

/* ================= monsters ================= */
const FMOB = {
  zombie: { dmg: 30, sdmg: 90, reach: 16, cd: 1.6 }, runner: { dmg: 14, sdmg: 20, reach: 10, cd: 0.9 }, hound: { dmg: 10, sdmg: 14, reach: 10, cd: 0.7 },
  mini: { dmg: 6, sdmg: 8, reach: 8, cd: 0.6 }, widow: { dmg: 18, sdmg: 30, reach: 58, cd: 1.8 }, burrower: { dmg: 26, sdmg: 60, reach: 26, cd: 3.2 }
};
Match.prototype.facMobTarget = function (m) {
  let best = null, bd = (m.cave ? 170 : m.night ? 720 : 300) ** 2;
  for (const c of this.chars) { if (!c.alive || c.state !== 'ground') continue; if (m.cave && !this.I.inCave(c.x, c.y) && d2(c.x, c.y, m.home.x, m.home.y) > 240 * 240) continue; const d = d2(c.x, c.y, m.x, m.y) * (c.knocked ? 1.4 : 1); if (d < bd) { bd = d; best = c; } }
  if (!best && m.night) { let fd = 1400 * 1400; for (const s of this.fsl) if (s.type === 'flag' && !s.dead) { const d = d2(s.x, s.y, m.x, m.y); if (d < fd) { fd = d; best = s; } } }
  return best;
};
Match.prototype.updateFacMob = function (m, dt) {
  const D = MOBS[m.type], F = FMOB[m.type] || FMOB.zombie, I = this.I; m.t += dt; m.cd -= dt; m.flash -= dt; m.ph += dt * (2 + Math.hypot(m.vx, m.vy) * 0.06);
  if (this.netClient) return;
  // dawn: night creatures bolt for the dark and fade
  if (m.flee) { m.fleeT = (m.fleeT || 0) + dt; const c = this.focus; const a = c ? Math.atan2(m.y - c.y, m.x - c.x) : m.ang; this.mobSteer(m, m.x + Math.cos(a) * 100, m.y + Math.sin(a) * 100, D.spd * 0.9, dt); this.mobMove(m, dt); if (Math.random() < 0.3) this.spawnParticle(m.x + rand(-4, 4), m.y - rand(0, m.h), { vy: -30, life: 0.6, size: 2, col: '#3a3040', type: 'smoke', drag: 1 }); if (m.fleeT > 7) { m.alive = false; this.nev({ t: 'md', i: m.id, q: 1 }); } return; }
  m.seek = (m.seek || 0) - dt; if (m.seek <= 0 || m.tgt && (m.tgt.alive === false || m.tgt.dead)) { m.seek = 0.6 + Math.random() * 0.4; m.tgt = this.facMobTarget(m); }
  const t = m.tgt;
  if (!t) { // idle: drift around home
    if (m.type === 'widow' && m.cave) { if (m.st !== 'lamp' && m.t > 3) m.setSt('lamp'); return; }
    if (!m.wx || d2(m.x, m.y, m.wx, m.wy) < 100) { const q = this.I.nearestWalk(m.home.x + rand(-80, 80), m.home.y + rand(-80, 80)); m.wx = q.x; m.wy = q.y; }
    this.mobSteer(m, m.wx, m.wy, D.spd * 0.3, dt); this.mobMove(m, dt); if (m.type === 'zombie') m.st = 'walk'; else if (m.type === 'hound') m.st = 'prowl'; else if (m.type === 'runner') m.st = 'sway'; else if (m.type === 'burrower') m.st = 'under'; return;
  }
  const tx = t.x, ty = t.y, d = Math.hypot(tx - m.x, ty - m.y), a = Math.atan2(ty - m.y, tx - m.x); m.ang = a;
  // the wall in front of me, if any
  const ax = m.x + Math.cos(a) * (m.r + 8), ay = m.y + Math.sin(a) * (m.r + 8), ws = I.sAt(Math.floor(ax / TS), Math.floor(ay / TS)); const wall = ws && ws.done && FSTRUCT[ws.type].solid ? ws : null;
  const spdMul = { zombie: 1, runner: 1, hound: 1, mini: 1, widow: 1, burrower: 1 }[m.type] * (m.night ? 1 + (this.fx.night - 1) * 0.04 : 1);
  // ---- attacking ----
  if (m.st === 'windup' || m.st === 'smash' || m.st === 'lash' || m.st === 'rumble' || m.st === 'erupt' || m.st === 'bite' || m.st === 'lunge' || m.st === 'crouch') return this.facMobAttack(m, t, dt, F, wall);
  if (m.cd <= 0) {
    const tgtS = t.type && FSTRUCT[t.type] ? t : null, reach = F.reach + m.r + (tgtS ? 8 : t.r || 4);
    if (wall && (m.stuckT || 0) > 0.25) { m.atk = wall; return this.facMobStart(m, F); }
    if (d < reach + (m.type === 'runner' ? 40 : m.type === 'hound' ? 30 : 0) && (m.type === 'widow' || I.los(m.x, m.y - 6, tx, ty - 6, -1) || d < reach)) { m.atk = t; return this.facMobStart(m, F, d); }
  }
  // ---- closing in: straight at them, with a path around cliffs and water (walls get bashed, not avoided) ----
  let gx = tx, gy = ty;
  if ((m.stuckT || 0) > 0.6 && !wall || m.path) { m.pathT = (m.pathT || 0) - dt; if (m.pathT <= 0 && I.budget > 0) { m.path = I.path(m.x, m.y, tx, ty, m.cave ? 900 : 1800, -2) || null; m.pathI = 0; m.pathT = 2.5 + Math.random(); } if (m.path && m.path.length) { let p = m.path[m.pathI]; while (p && Math.hypot(p.x - m.x, p.y - m.y) < 8 && m.pathI < m.path.length - 1) p = m.path[++m.pathI]; if (p) { gx = p.x; gy = p.y; } if (m.pathI >= m.path.length - 1 && d < 80) m.path = null; } }
  const sp = D.spd * spdMul * (m.type === 'hound' ? (d < 200 ? 1 : 0.75) : m.type === 'runner' ? (d < 220 ? 0.9 : 0.5) : m.type === 'mini' ? 0.95 : m.type === 'burrower' ? 0.6 : 1) * (this.facSpikeSlow(m) ? 0.45 : 1);
  const ox = m.x, oy = m.y; this.mobSteer(m, gx, gy, sp, dt); this.mobMove(m, dt);
  const moved = Math.hypot(m.x - ox, m.y - oy); m.stuckT = moved < sp * dt * 0.3 ? (m.stuckT || 0) + dt : Math.max(0, (m.stuckT || 0) - dt * 2);
  m.st = { zombie: 'walk', runner: d < 220 ? 'charge' : 'sway', hound: 'run', mini: 'idle', widow: 'stalk', burrower: 'under' }[m.type];
  m.cueT = (m.cueT || 0) - dt; if (m.cueT <= 0) { m.cueT = 3 + Math.random() * 4; const snd = { zombie: 'groan', runner: 'scream', hound: 'howl', mini: 'widow', widow: 'widow', burrower: 'rumble' }[m.type]; if (d < 360) this.hearAt(snd, m.x, m.y, 420, 0.6); }
};
Match.prototype.facSpikeSlow = function (m) { const s = this.I.sAt(Math.floor(m.x / TS), Math.floor(m.y / TS)); if (s && s.done && s.type === 'spikes') { m.spikeT = (m.spikeT || 0) - 1 / 60; if (m.spikeT <= 0) { m.spikeT = 0.4; m.hurt(12, null, 'spikes'); this.facHurtStruct(s, 8, m); } return true; } return false; };
Match.prototype.facMobStart = function (m, F, d) {
  const st = { zombie: 'windup', runner: 'crouch', hound: 'bite', mini: 'lunge', widow: 'lash', burrower: 'rumble' }[m.type]; m.setSt(st); m.cd = F.cd;
  if (m.type === 'widow' && m.atk) m.la = Math.atan2(m.atk.y - m.y, m.atk.x - m.x);
  if (m.type === 'runner') m.t = 4.2; // short crouch, then the lunge
  if (m.type === 'mini' && m.atk) { const a = Math.atan2(m.atk.y - m.y, m.atk.x - m.x); m.vx = Math.cos(a) * 190; m.vy = Math.sin(a) * 190; }
  if (m.type === 'zombie') this.hearAt('groan', m.x, m.y, 300, 0.8);
};
Match.prototype.facMobAttack = function (m, t, dt, F, wall) {
  const tgt = m.atk || t, hit = (dmg, sdmg, reach) => { if (!tgt) return; if (tgt.type && FSTRUCT[tgt.type]) { if (d2(tgt.x, tgt.y, m.x, m.y) < (reach + 14) ** 2) this.facHurtStruct(tgt, sdmg * (m.night ? 1 + (this.fx.night - 1) * 0.12 : 1), m); return; } if (tgt.alive && d2(tgt.x, tgt.y, m.x, m.y) < (reach + m.r + 6) ** 2 && (!tgt.state || tgt.state === 'ground')) this.damage(tgt, dmg, m, 'monster', Math.atan2(tgt.y - m.y, tgt.x - m.x), 60); };
  switch (m.st) {
    case 'windup': if (m.t > 0.55) { m.setSt('smash'); hit(F.dmg, F.sdmg, F.reach + 6); Sound.play('thump', this.vol(m.x, m.y)); this.shake(0.25, m.x, m.y); for (let i = 0; i < 8; i++) this.spawnParticle(m.x + Math.cos(m.ang) * 16, m.y + Math.sin(m.ang) * 10, { vx: rand(-60, 60), vy: rand(-60, 0), life: 0.5, size: 2, col: '#8a7a6a', type: 'smoke', drag: 3 }); } break;
    case 'smash': if (m.t > 0.45) m.setSt('walk'); break;
    case 'crouch': if (m.t > 4.6) { m.setSt('charge'); m.lunge = 0.35; const a = tgt ? Math.atan2(tgt.y - m.y, tgt.x - m.x) : m.ang; m.vx = Math.cos(a) * 300; m.vy = Math.sin(a) * 300; this.hearAt('scream', m.x, m.y, 400, 0.7); m.hitDone = 0; } break;
    case 'charge': if (m.lunge > 0) { m.lunge -= dt; this.mobMove(m, dt); if (!m.hitDone && tgt && d2(tgt.x, tgt.y, m.x, m.y) < (F.reach + m.r + 8) ** 2) { m.hitDone = 1; hit(F.dmg, F.sdmg, F.reach + 6); } } else m.setSt('sway'); break;
    case 'bite': if (m.t > 0.18 && !m.hitDone) { m.hitDone = 1; hit(F.dmg, F.sdmg, F.reach + 4); Sound.play('crack', this.vol(m.x, m.y) * 0.5); } if (m.t > 0.4) { m.hitDone = 0; m.setSt('run'); } break;
    case 'lunge': m.vx *= Math.exp(-4 * dt); m.vy *= Math.exp(-4 * dt); this.mobMove(m, dt); if (!m.hitDone && tgt && d2(tgt.x, tgt.y, m.x, m.y) < (F.reach + m.r + 5) ** 2) { m.hitDone = 1; hit(F.dmg, F.sdmg, F.reach); } if (m.t > 0.5) { m.hitDone = 0; m.setSt('idle'); } break;
    case 'lash': if (m.t > 0.45 && !m.hitDone) { m.hitDone = 1; const a = m.la; if (tgt) { const dd = Math.hypot(tgt.x - m.x, tgt.y - m.y), da = Math.abs(angDiff(a, Math.atan2(tgt.y - m.y, tgt.x - m.x))); if (dd < 70 && da < 0.5) hit(F.dmg, F.sdmg, 70); } Sound.play('widow', this.vol(m.x, m.y)); } if (m.t > 0.85) { m.hitDone = 0; m.setSt('stalk'); } break;
    case 'rumble': if (tgt) { this.mobSteer(m, tgt.x, tgt.y, MOBS.burrower.spd * 0.5, dt); this.mobMove(m, dt); } if (m.t > 0.9) { m.setSt('erupt'); m.z = 0; Sound.play('boom', this.vol(m.x, m.y) * 0.7); this.shake(0.3, m.x, m.y); for (const c of this.chars) if (c.alive && c.state === 'ground' && d2(c.x, c.y, m.x, m.y) < 30 * 30) this.damage(c, F.dmg, m, 'monster', Math.atan2(c.y - m.y, c.x - m.x), 140); const s = this.I.sAt(Math.floor(m.x / TS), Math.floor(m.y / TS)); if (s) this.facHurtStruct(s, F.sdmg, m); } break;
    case 'erupt': m.z = Math.min(1, m.t / 0.25) * (m.t < 1.6 ? 1 : Math.max(0, 1 - (m.t - 1.6) / 0.4)); if (m.t > 2) { m.setSt('under'); m.z = 0; } break;
    default: m.setSt('idle');
  }
};

/* ================= animals ================= */
const FANIM = { deer: { hp: 45, spd: 128, r: 6, meat: 3, flee: 150 }, boar: { hp: 90, spd: 108, r: 7, meat: 4, flee: 0 }, critter: { hp: 14, spd: 118, r: 3, meat: 1, flee: 110 } };
Match.prototype.addAnimal = function (type, x, y, id) { const D = FANIM[type]; const a = { id: id || this.uid++, type, x, y, vx: 0, vy: 0, hp: D.hp, max: D.hp, r: D.r, h: 10, alive: true, ang: rand(TAU), ph: rand(6), st: 'graze', t: rand(3), flash: 0, deadT: 0, wx: x, wy: y, isAnimal: true, name: type }; this.animals.push(a); return a; };
Match.prototype.updateAnimal = function (a, dt) {
  const D = FANIM[a.type]; a.t += dt; a.flash -= dt; a.ph += dt * (1 + Math.hypot(a.vx, a.vy) * 0.08); if (this.netClient) return;
  let fx = 0, fy = 0, scared = false;
  if (D.flee) for (const c of this.chars) { if (!c.alive || c.state !== 'ground') continue; const d = Math.hypot(c.x - a.x, c.y - a.y); if (d < D.flee * (c.sprint ? 1.3 : 1)) { scared = true; fx += (a.x - c.x) / (d + 1); fy += (a.y - c.y) / (d + 1); } }
  for (const m of this.mobs) { const d = Math.hypot(m.x - a.x, m.y - a.y); if (d < 120) { scared = true; fx += (a.x - m.x) / (d + 1); fy += (a.y - m.y) / (d + 1); } }
  let sp = 0, tx = a.x, ty = a.y;
  if (a.type === 'boar' && a.angry && a.angry.alive && d2(a.angry.x, a.angry.y, a.x, a.y) < 260 * 260) { tx = a.angry.x; ty = a.angry.y; sp = D.spd * 1.15; a.st = 'charge'; a.cd = (a.cd || 0) - dt; if (a.cd <= 0 && d2(tx, ty, a.x, a.y) < 16 * 16) { a.cd = 1.1; this.damage(a.angry, 12, a, 'monster', Math.atan2(ty - a.y, tx - a.x), 120); Sound.play('thump', this.vol(a.x, a.y)); } }
  else if (scared) { const L = Math.hypot(fx, fy) || 1; tx = a.x + fx / L * 60; ty = a.y + fy / L * 60; sp = D.spd; a.st = 'run'; }
  else { if (a.t > 4 || d2(a.x, a.y, a.wx, a.wy) < 64) { a.t = 0; if (Math.random() < 0.5) { a.wx = a.x; a.wy = a.y; } else { const q = this.I.nearestWalk(a.x + rand(-90, 90), a.y + rand(-90, 90)); a.wx = q.x; a.wy = q.y; } } tx = a.wx; ty = a.wy; sp = d2(a.x, a.y, a.wx, a.wy) > 64 ? D.spd * 0.28 : 0; a.st = sp ? 'walk' : 'graze'; }
  const dx = tx - a.x, dy = ty - a.y, L = Math.hypot(dx, dy) || 1; const wantx = sp ? dx / L * sp : 0, wanty = sp ? dy / L * sp : 0; a.vx += (wantx - a.vx) * (1 - Math.exp(-6 * dt)); a.vy += (wanty - a.vy) * (1 - Math.exp(-6 * dt)); if (Math.abs(a.vx) > 4) a.ang = a.vx < 0 ? Math.PI : 0;
  const nx = a.x + a.vx * dt, ny = a.y + a.vy * dt; this.I.mover = null; if (!this.blocked(nx, a.y, a.r) && this.I.tileAt(nx, a.y) === T_FLOOR) a.x = nx; else { a.vx *= -0.5; a.wx = a.x; } if (!this.blocked(a.x, ny, a.r) && this.I.tileAt(a.x, ny) === T_FLOOR) a.y = ny; else { a.vy *= -0.5; a.wy = a.y; }
};
Match.prototype.hurtAnimal = function (a, dmg, by) {
  if (!a.alive || this.netClient) return; if (by && by.role === 'hunter') dmg *= 1.35; a.hp -= dmg; a.flash = 0.08; if (a.type === 'boar' && by && by.alive !== undefined) a.angry = by;
  for (let i = 0; i < 3; i++) this.spawnParticle(a.x, a.y - 6, { vx: rand(-50, 50), vy: rand(-60, 0), life: 0.35, size: 1, col: '#c83a3a', grav: 200 });
  if (by && by.isPlayer) { this.text(a.x, a.y - 16, Math.round(dmg), '#ffffff'); this.hitmark = 0.15; Sound.play('hit', 0.6); }
  if (a.hp <= 0) { a.alive = false; a.deadT = 0; const n = FANIM[a.type].meat + (by && by.role === 'hunter' ? 2 : 0); this.dropItem({ kind: 'sack', res: { meat: n } }, a.x, a.y, true); this.nev({ t: 'fad', i: a.id }); Sound.play('splat', this.vol(a.x, a.y)); }
};

/* ================= who comes out, where, and when ================= */
Match.prototype.facSpawner = function (dt) {
  if (this.netClient || this.fx.stage === 'drop') return; const fx = this.fx, I = this.I;
  // animals keep the plains alive
  fx.animT -= dt; if (fx.animT <= 0) { fx.animT = 3; const want = 30; if (this.animals.filter(a => a.alive).length < want) { const R = Math.random; for (let k = 0; k < 20; k++) { const p = I.randomLandPoint(R, (x, y) => I.gt[I.idx(x, y)] !== FG.SAND && I.gt[I.idx(x, y)] !== FG.STONE); if (this.chars.some(c => c.alive && d2(c.x, c.y, p.x, p.y) < 380 * 380)) continue; const r = R(); const type = r < 0.5 ? 'deer' : r < 0.82 ? 'boar' : 'critter'; const n = type === 'deer' ? randi(2, 3) : type === 'critter' ? randi(1, 3) : 1; for (let i = 0; i < n; i++) { const q = this.freeSpot(p.x + rand(-20, 20), p.y + rand(-20, 20)); this.addAnimal(type, q.x, q.y); } break; } } }
  // caves are never safe
  fx.caveT -= dt; if (fx.caveT <= 0) { fx.caveT = 6; for (const cv of I.caves) { const live = this.mobs.filter(m => m.cave === cv.id + 1).length; if (live >= 5) continue; if (this.chars.some(c => c.alive && d2(c.x, c.y, cv.x, cv.y) < 230 * 230)) continue; const ch = pick(cv.chambers); const type = pick(['widow', 'mini', 'mini', 'burrower', 'hound']); const n = type === 'mini' ? 3 : 1; for (let i = 0; i < n; i++) { const q = I.nearestWalk(ch.x + rand(-ch.r * 0.6, ch.r * 0.6), ch.y + rand(-ch.r * 0.6, ch.r * 0.6)); const m = new Mob(this, type, q.x, q.y); m.cave = cv.id + 1; m.home = { x: ch.x, y: ch.y }; m.hp = m.max = Math.round(m.max * 1.2); this.mobs.push(m); } } }
  // night: they come out of the dark in waves, around every group of people
  if (!fx.nightOn) return; fx.mobT -= dt; if (fx.mobT > 0) return; const blood = fx.night >= FAC.NIGHTS; fx.mobT = (blood ? 5.5 : 8 - Math.min(3, fx.night * 0.5)) / (FAC.MOBMUL || 1);
  const cap = Math.round(Math.min(52, 16 + fx.night * 6 + (blood ? 12 : 0)) * Math.min(1.6, FAC.MOBMUL || 1)); let live = this.mobs.filter(m => m.night && !m.flee).length; if (live >= cap) return;
  const anchors = []; for (const T of this.teams) { const al = T.members.filter(c => c.alive && c.state === 'ground'); if (!al.length) continue; const col = T.colony && this.fsById.get(T.colony); anchors.push(col ? { x: col.x, y: col.y, n: al.length } : { x: al[0].x, y: al[0].y, n: al.length }); }
  for (const A of anchors) { if (live >= cap) break; const n = Math.min(cap - live, randi(1, 2) + Math.floor(fx.night / 2) + (A.n > 2 ? 1 : 0) + (blood ? 2 : 0));
    const types = FAC.MOBTYPES ? FAC.MOBTYPES : fx.night <= 1 ? ['zombie', 'runner', 'hound', 'mini', 'mini'] : fx.night <= 3 ? ['zombie', 'zombie', 'runner', 'hound', 'hound', 'mini', 'mini'] : ['zombie', 'zombie', 'runner', 'hound', 'hound', 'mini', 'burrower', 'widow'];
    for (let tries = 0; tries < 12; tries++) { const a = rand(TAU), r = rand(280, 380), x = A.x + Math.cos(a) * r, y = A.y + Math.sin(a) * r; const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (I.get(tx, ty) !== T_FLOOR || I.cave[I.idx(tx, ty)] >= 0 || I.sAt(tx, ty)) continue; if (this.chars.some(c => c.alive && (c.isPlayer || c.remote) && d2(c.x, c.y, x, y) < 230 * 230)) continue; if (this.fsl.some(s => s.done && FSTRUCT[s.type].light && d2(s.x, s.y, x, y) < FSTRUCT[s.type].light * FSTRUCT[s.type].light)) continue;
      const type = pick(types); const grp = type === 'mini' ? 3 : type === 'hound' ? 2 : 1; for (let i = 0; i < grp && live < cap; i++) { const q = this.freeSpot(x + rand(-14, 14), y + rand(-14, 14)); const m = new Mob(this, type, q.x, q.y); m.night = 1; m.home = { x: q.x, y: q.y }; const hpm = 1 + (fx.night - 1) * 0.15 + (blood ? 0.25 : 0); m.hp = m.max = Math.round(m.max * hpm); if (type === 'widow') m.st = 'stalk'; this.mobs.push(m); live++; for (let k = 0; k < 6; k++) this.spawnParticle(q.x + rand(-5, 5), q.y - rand(0, 10), { vy: -30, life: 0.7, size: 2, col: '#2a2030', type: 'smoke', drag: 1 }); } break; } }
};
