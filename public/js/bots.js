'use strict';
/* ===================== VOIDCREW ROYALE — bot brains (personas adapted from Stickman Royale) ===================== */
function gunScore(it, c) {
  if (!it || it.kind !== 'gun') return 0; const G = GUNS[it.id]; let s = (G.dmg * G.count * 0.6 / G.rate + 40) * RARITY[it.rar].m;
  if (c && c.persona === 'sniper' && it.id === 'lance') s *= 2.4; if (c && c.persona === 'sweat' && it.id === 'scatter') s *= 1.5;
  if (it.id === 'pistol') s *= 0.6; return s;
}
function rangeFit(id, d) {
  switch (id) {
    case 'scatter': return d < 55 ? 3 : d < 90 ? 1.5 : 0.2; case 'smg': return d < 120 ? 2.2 : d < 180 ? 1 : 0.4; case 'pistol': return d < 150 ? 1.2 : 0.6;
    case 'rifle': return d < 40 ? 1 : d < 280 ? 2 : 1.2; case 'lance': return d > 140 ? 3 : d > 80 ? 1.2 : 0.3; case 'launcher': return d > 70 && d < 240 ? 2.4 : 0.1;
  } return 1;
}
const BotAI = {
  /* is this spot somewhere a sensible player would walk to? (not in the Void, and not about to be) */
  safeSpot(M, x, y, margin) {
    const S = M.storm; if (S.state === 'idle' || S.state === 'pre') return true; margin = margin || 18;
    if (d2(x, y, S.x, S.y) > (S.r - margin) ** 2) return false;
    if (S.state === 'shrink' || (S.state === 'wait' && S.t > M.phases[Math.max(0, S.phase)].wait * 0.4)) { if (d2(x, y, S.tx, S.ty) > (S.tr - margin) ** 2) return false; }
    return true;
  },
  init(c, M) {
    const key = pickPersona(c.bias); const P = PERSONAS[key]; c.persona = key;
    c.ai = { P, skill: rand(P.skill[0], P.skill[1]), aggr: rand(P.aggr[0], P.aggr[1]), think: rand(0, 0.4), mode: 'drop', goal: null, path: null, pi: 0, repath: 0, tgt: null, seenT: -99, last: null, err: 0.4, errPh: rand(6), strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 0, burst: 0, pause: 0, stuck: 0, sx: 0, sy: 0, reactT: 0, prevD: 1e9, jumpDelay: rand(0, 1.2), explore: null, exploreT: 0, hurtBy: null, hurtT: -99, heard: null, gotoKey: '' };
    // landing spot: squads share one; spread teams across the map like real lobbies
    const team = c.team, lead = team.members[0];
    if (M.player && team === M.player.team) { c.ai.followPlayer = true; return; }
    if (lead !== c && lead.ai && lead.ai.land) { c.ai.land = { x: lead.ai.land.x + rand(-30, 30), y: lead.ai.land.y + rand(-30, 30) }; return; }
    // spread landings like a real lobby: every squad claims its own spot, well away from the others
    M.landSpots = M.landSpots || [];
    let land = null;
    for (let k = 0; k < 60 && !land; k++) {
      let q;
      if (Math.random() < 0.55) { const p = pick(M.I.pois); q = M.I.nearestWalk((p.x + Math.random() * p.w) * TS, (p.y + Math.random() * p.h) * TS); }
      else q = M.I.randomLandPoint(Math.random);
      const need = k < 30 ? 230 : k < 50 ? 170 : 110;
      if (M.landSpots.every(s => Math.hypot(s.x - q.x, s.y - q.y) > need)) land = q;
    }
    land = land || M.I.randomLandPoint(Math.random); M.landSpots.push(land);
    c.ai.land = land;
  },
  onHurt(c, src, M) { if (!c.ai || !src || src === c) return; if (src.isMonster) { c.ai.mHurtT = M.t; return; } c.ai.hurtBy = src; c.ai.hurtT = M.t; if (!c.ai.tgt || Math.random() < 0.5) { c.ai.tgt = src; c.ai.seenT = M.t; c.ai.last = { x: src.x, y: src.y }; } },
  control(c, M, dt) {
    const A = c.ai, k = {};
    if (c.state === 'ship') {
      if (A.followPlayer) { if (M.player.state !== 'ship') { A.jumpDelay -= dt; if (A.jumpDelay <= 0) M.jump(c); } return k; }
      const d = Math.hypot(M.ship.x - A.land.x, M.ship.y - A.land.y);
      // jump once the ship is as close as it'll get to our landing spot (or close enough), so nobody gets dumped at the end
      if (M.ship.k > 0.08 && (d > A.prevD + 0.01 || d < 350)) { A.jumpDelay -= dt; if (A.jumpDelay <= 0) { M.jump(c); if (d > 850) { const a = Math.atan2(A.land.y - M.ship.y, A.land.x - M.ship.x); A.land = M.I.nearestWalk(M.ship.x + Math.cos(a) * 820, M.ship.y + Math.sin(a) * 820); } } }
      A.prevD = d; return k;
    }
    if (c.state === 'fall') {
      let tx, ty; if (A.followPlayer && M.player.alive) { tx = M.player.x + (c.team.members.indexOf(c) - 1.5) * 20; ty = M.player.y + 16; } else { tx = A.land.x; ty = A.land.y; }
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d > 8) { k.mx = dx / d * Math.min(1, d / 40); k.my = dy / d * Math.min(1, d / 40); } k.dive = d < 60 || (A.followPlayer && M.player.state === 'ground'); return k;
    }
    if (A.lootUntil === undefined) A.lootUntil = M.t + rand(18, 45) * (1.2 - A.aggr * 0.45);
    A.think -= dt; A.reactT -= dt; A.strafeT -= dt;
    if (A.think <= 0) { A.think = rand(0.12, 0.26) * A.P.react; this.think(c, M); }
    // ---- movement along path ----
    let mvx = 0, mvy = 0;
    if (A.goal) { const v = this.steer(c, M, dt); mvx = v[0]; mvy = v[1]; }
    // ---- combat ----
    const t = A.tgt; const it = M.held(c);
    if (t && t.alive && A.mode === 'fight' && !c.knocked) {
      const dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy) || 1; const vis = M.t - A.seenT < 0.35;
      // spacing + strafing
      const want = t.isMonster || t.isLimb ? 105 : this.wantDist(c, it); const close = d < want * 0.7, far = d > want * 1.3;
      if (vis) {
        if (A.strafeT <= 0) { A.strafeT = rand(0.9, 2.2) * (1.3 - A.skill * 0.4); if (Math.random() < 0.5) A.strafe *= -1; }
        const s = A.P === PERSONAS.noob ? 0.3 : 0.8;
        mvx = -dy / d * A.strafe * s + (far ? dx / d : close ? -dx / d : 0) * 0.8; mvy = dx / d * A.strafe * s + (far ? dy / d : close ? -dy / d : 0) * 0.8;
        if (t.knocked && A.aggr > 0.6) { mvx = dx / d; mvy = dy / d; }
        if (t.isLimb) { mvx *= 0.3; mvy *= 0.3; }
        if (this.blockedDir(c, M, mvx, mvy)) { if (M.t > (A.flipT || 0)) { A.flipT = M.t + 0.8; A.strafe *= -1; mvx = -mvx; mvy = -mvy; A.strafeT = Math.max(A.strafeT, 0.8); } else { mvx = (far ? dx / d : 0) * 0.5; mvy = (far ? dy / d : 0) * 0.5; } }
      }
      // aim with human-like error that settles over time
      A.err = Math.max((1 - A.skill) * 0.22 + 0.04, A.err * Math.exp(-dt * (0.9 + A.skill * 2.6)));
      const lead = (it && it.kind === 'gun' ? d / GUNS[it.id].speed : 0) * (0.3 + A.skill * 0.7);
      const ta = Math.atan2(t.y + t.vy * lead - 7 - (c.y - 7), t.x + t.vx * lead - c.x);
      const wob = Math.sin(M.t * (2.5 + A.errPh * 0.3) + A.errPh) * A.err;
      k.aim = lerpAng(c.aim, ta + wob, dt * (6 + A.skill * 10));
      if (it && it.kind === 'gun' && vis && A.reactT <= 0) {
        k.ads = d > 130 && it.id !== 'scatter';
        const st = gunStats(it); const inRange = d < 420 * st.reach * (GUNS[it.id].life / 0.8);
        const settled = Math.abs(angDiff(c.aim, ta)) < 0.12 + (1 - A.skill) * 0.25;
        if (A.pause > 0) A.pause -= dt;
        else if (inRange && settled) {
          k.fire = true; k.firePressed = true; A.burst += dt;
          const burstLen = A.P === PERSONAS.noob ? 2.5 : it.id === 'rifle' && d > 150 ? 0.25 + (1 - A.skill) * 0.3 : 0.7;
          if (A.burst > burstLen) { A.burst = 0; A.pause = rand(0.15, 0.4) * (A.P === PERSONAS.sweat ? 0.5 : 1); }
        }
        if (it.mag === 0 && d > 90) k.reload = true;
      }
    } else if (it && it.kind === 'gun' && it.mag < gunStats(it).mag * 0.5 && !t) k.reload = true;
    if (!k.aim && c.moving && A.mode !== 'fight') k.aim = lerpAng(c.aim, c.moveAng, dt * 6);
    else if (!k.aim && A.mode === 'freeze' && A.nervous) { k.aim = lerpAng(c.aim, Math.atan2(A.nervous.from.y - c.y, A.nervous.from.x - c.x) + Math.sin(M.t * 0.7 + A.errPh) * 0.35, dt * 1.6); }
    else if (!k.aim && !c.moving && !t) { if (!A.lookT || A.lookT < M.t) { A.lookT = M.t + rand(2, 4); A.lookA = c.aim + rand(-1.3, 1.3); } k.aim = lerpAng(c.aim, A.lookA, dt * 1.4); }
    // grenade at last-seen position behind cover
    if (t && t.alive && A.mode === 'fight' && M.t - A.seenT > 0.8 && M.t - A.seenT < 3 && A.last && Math.random() < dt * 0.4) {
      const dd = Math.hypot(A.last.x - c.x, A.last.y - c.y); if (dd > 50 && dd < 160 && c.inv.some(s => s && s.id === 'nade')) { k.aim = Math.atan2(A.last.y - c.y, A.last.x - c.x); c.aim = k.aim; k.quickNade = true; k.throwDist = dd; }
    }
    // healing
    if (A.mode === 'heal') { const i = A.healSlot; if (i !== undefined && c.inv[i]) { k.slot = i; k.fire = true; if (c.useT <= 0 && !M.canHeal(c, c.inv[i].id)) A.think = 0; } }
    else if (A.wantSlot !== undefined && A.wantSlot !== c.sel && c.useT <= 0) k.slot = A.wantSlot;
    // interactions
    if (A.mode === 'revive' || A.mode === 'reboot' || A.mode === 'pod') { if (A.goal && d2(c.x, c.y, A.goal.x, A.goal.y) < 18 * 18) { k.use = true; mvx = 0; mvy = 0; } }
    // never wander out into the Void while fighting/strafing: drop the outward part of the move
    const S = M.storm; if (S.state !== 'idle' && S.state !== 'pre' && A.mode !== 'rotate' && (mvx || mvy) && !M.inStorm(c.x, c.y) && M.inStorm(c.x + mvx * 16, c.y + mvy * 16)) { const ox = c.x - S.x, oy = c.y - S.y, ol = Math.hypot(ox, oy) || 1, out = (mvx * ox + mvy * oy) / ol; if (out > 0) { mvx -= ox / ol * out * 1.3; mvy -= oy / ol * out * 1.3; } }
    if (A.mode === 'freeze') { mvx = 0; mvy = 0; }
    // smooth the stick like a human thumb (kills frame-to-frame direction flips)
    const sk = 1 - Math.exp(-dt * (A.mode === 'fight' ? 7 : 9)); A.smx = (A.smx || 0) + (mvx - (A.smx || 0)) * sk; A.smy = (A.smy || 0) + (mvy - (A.smy || 0)) * sk;
    k.mx = A.smx; k.my = A.smy;
    if (A.flareNow) { A.flareNow = false; if (c.inv.some(s => s && s.id === 'flare')) { k.quickThrow = 'flare'; k.throwDist = 40; } }
    if (A.lightWant !== undefined && A.lightWant !== c.lightOn && M.night) k.toggleLight = true;
    k.sprint = !A.sneak && (A.mode === 'retreat' || A.mode === 'flee') || !t && (A.mode === 'rotate' || A.mode === 'explore' || A.mode === 'regroup' || A.mode === 'follow' && d2(c.x, c.y, M.player.x, M.player.y) > 160 * 160 || M.inStorm(c.x, c.y));
    // stuck detection
    const moved = Math.abs(c.x - A.sx) + Math.abs(c.y - A.sy); A.sx = c.x; A.sy = c.y;
    if ((Math.abs(mvx) + Math.abs(mvy)) > 0.4 && moved < 0.2) { A.stuck += dt; if (A.stuck > 0.8) { A.stuckN = (A.stuckN || 0) + 1; if (A.stuckN >= 3) { A.stuckN = 0; this.giveUp(c, M); } A.path = null; A.repath = 0; A.strafe *= -1; A.stuck = 0; A.nudge = 0.4; A.nx = rand(-1, 1); A.ny = rand(-1, 1); } } else A.stuck = Math.max(0, A.stuck - dt);
    if (A.nudge > 0) { A.nudge -= dt; k.mx = A.nx; k.my = A.ny; }
    return k;
  },
  wantDist(c, it) { const id = it && it.kind === 'gun' ? it.id : 'pistol'; const base = { scatter: 34, smg: 75, pistol: 90, rifle: 130, lance: 230, launcher: 150 }[id]; return base * (c.persona === 'stealthy' ? 1.3 : c.persona === 'sweat' ? 0.8 : 1); },
  blockedDir(c, M, mx, my) { return M.blocked(c.x + mx * 10, c.y + my * 10, c.r); },
  think(c, M) {
    const A = c.ai, P = A.P, I = M.I;
    // ---- perception ----
    const endgame = M.teamsLeft <= Math.max(3, Math.ceil(M.teams.length * 0.12));
    let best = null, bs = 1e9; const range = P.range * (c.inv.some(s => s && s.id === 'lance') ? 1.5 : 1);
    for (const o of M.chars) {
      if (!o.alive || o.team === c.team || o.state !== 'ground') continue; const d = Math.sqrt(d2(c.x, c.y, o.x, o.y)); if (d > range) continue;
      const hurt = o === A.hurtBy && M.t - A.hurtT < 5; let engage = range * (0.45 + A.aggr * 0.55) * (hurt ? 1.6 : 1) * (endgame ? 1.4 : 1); if (M.t < (A.lootUntil || 0) && !hurt) { engage = Math.min(engage, 50); if (d < 130 && d >= 50 && !(A.skip && A.skip[o.id] > M.t)) { (A.avoid = A.avoid || []).push({ x: o.x, y: o.y, until: M.t + 18 }); A.skip = A.skip || {}; A.skip[o.id] = M.t + 6; } } if (d > engage) continue;
      // real players often let a far-away fight go: cautious bots avoid enemies that aren't threatening them
      A.skip = A.skip || {}; if (!hurt && !endgame && d > 75 && o !== A.tgt && !(o.knocked && A.aggr > 0.6)) { if (A.skip[o.id] > M.t) continue; const keen = A.aggr > 0.88 && c.hp + c.shield > 70 && M.t > (A.lootUntil || 0) && (d < 120 || M.t > 130); if (!keen) { A.skip[o.id] = M.t + rand(12, 22); (A.avoid = A.avoid || []).push({ x: o.x, y: o.y, until: M.t + 20 }); continue; } }
      A.seen = A.seen || {}; if (!hurt && !(A.seen[o.id] > M.t - 4)) { const p = d < 55 ? 1 : (0.1 + A.skill * 0.22) * (o.sprint || M.t - o.lastShot < 1 ? 1.8 : 1) * (o.persona === 'stealthy' ? 0.6 : 1) * ((o.isPlayer || o.remote) && M.t - (o.landT || 0) < 40 ? 0.5 : 1); if (Math.random() > p) continue; }
      if (M.night && !hurt && d > 46 && !(A.seen[o.id] > M.t - 1.6) && !(o.lightOn && d < 240) && M.t - o.lastShot > 1.2 && !M.inBeam(c, o.x, o.y - 7) && !M.flares.some(f => d2(f.x, f.y, o.x, o.y) < 150 * 150)) continue; // can't see them in the dark
      if (!M.los(c, o)) continue; A.seen[o.id] = M.t;
      // the night makes everyone jumpy: nobody wants to start a loud gunfight from far away with that thing listening
      if (M.night && !hurt && o !== A.tgt && !(o.knocked && A.aggr > 0.7) && d > 100 + A.aggr * 40 && !(endgame && d < 170)) { if (!A.nervous || A.nervous.until < M.t) this.getNervous(c, M, o, d); continue; } const sc = d - (o.knocked ? (A.aggr > 0.6 ? 40 : -60) : 0) - (o === A.hurtBy ? 80 : 0) - (o === A.tgt ? 70 : 0); // stick with the current target unless someone is much closer
      if (sc < bs) { bs = sc; best = o; }
    }
    if (best && best !== A.tgt && A.followPlayer && Math.random() < 0.35 && (!A.calloutT || M.t - A.calloutT > 8)) { A.calloutT = M.t; M.say(c, pick(['Enemy spotted!', 'Contact!', 'Someone over here!', 'Enemy, ' + Math.round(Math.hypot(best.x - c.x, best.y - c.y) / 16) + ' tiles!'])); }
    if (best) { if (best !== A.tgt) { A.err = (1 - A.skill) * 1.0 + 0.2; A.reactT = P.react * 0.45 * (1.3 - A.skill); } A.tgt = best; A.seenT = M.t; A.last = { x: best.x, y: best.y }; }
    else if (A.tgt && (A.tgt.isMonster || A.tgt.isLimb || !A.tgt.alive || M.t - A.seenT > 6)) A.tgt = null;
    // sounds of gunfire
    if (!A.tgt) { let hs = null, hd = 1e9; for (const s of M.sounds) { if (!s.by || s.by.team === c.team) continue; const d = Math.sqrt(d2(c.x, c.y, s.x, s.y)); if (d < s.r && d < hd) { hd = d; hs = s; } } if (hs && (A.aggr > 0.6 || endgame)) A.heard = { x: hs.x, y: hs.y, t: M.t }; if (hs && M.night && hd < 320 && hd > 60 && !hs.decoy && (!A.nervous || A.nervous.until < M.t) && Math.random() < 0.6) this.getNervous(c, M, hs, hd, true); }
    // ---- choose weapon ----
    const tg = A.tgt; const dist = tg ? Math.hypot(tg.x - c.x, tg.y - c.y) : 150;
    let bw = -1, bws = 0; c.inv.forEach((s, i) => { if (!s || s.kind !== 'gun') return; const hasAmmo = s.mag > 0 || c.ammo[GUNS[s.id].ammo] > 0; if (!hasAmmo) return; const sc = gunScore(s, c) * rangeFit(s.id, dist); if (sc > bws) { bws = sc; bw = i; } });
    A.wantSlot = bw >= 0 ? bw : undefined;
    if (M.night && this.monsterThink(c, M)) return;
    // ---- decide what to do ----
    const S = M.storm; const teamKnocked = c.team.members.find(m => m !== c && m.alive && m.knocked);
    const card = c.cards.length ? null : M.loot.find(l => l.kind === 'card' && !l.taken && l.owner.team === c.team && !this.isBad(c, M, l) && (this.safeSpot(M, l.x, l.y, 10) || (d2(l.x, l.y, c.x, c.y) < 80 * 80 && c.hp > 40)) && (l.life === undefined || l.life > Math.sqrt(d2(l.x, l.y, c.x, c.y)) / 70 + 3) && d2(l.x, l.y, c.x, c.y) < 600 * 600);
    const totalHp = c.hp + c.shield; const healSlot = this.healSlot(c, M);
    const outside = S.state !== 'idle' && S.state !== 'pre' && d2(c.x, c.y, S.tx, S.ty) > (S.tr * 0.85) ** 2 && (S.state === 'shrink' || S.t > M.phases[Math.max(0, S.phase)].wait * 0.4);
    const inStormNow = S.state !== 'idle' && M.inStorm(c.x, c.y);
    // ---- squad orders (only for the player's bot teammates) ----
    const lead = A.followPlayer && M.player && M.player.alive && M.player.state === 'ground' ? M.player : null;
    if (A.order === 'attack' && !(A.orderTgt && A.orderTgt.alive && M.t < A.attackUntil)) { A.order = A.prevOrder || 'free'; A.orderTgt = null; }
    const ord = A.followPlayer ? (A.order || 'free') : 'roam';
    let anchor = null, leash = Infinity;
    if (ord === 'hold' && A.hold) { anchor = A.hold; leash = 60; }
    else if (lead && ord === 'follow') { anchor = lead; leash = 75; }
    else if (lead && (ord === 'free' || ord === 'attack')) { anchor = lead; leash = ord === 'attack' ? 600 : 180; }
    const farFromAnchor = anchor && d2(c.x, c.y, anchor.x, anchor.y) > (leash + (A.mode === 'regroup' ? 0 : 50)) ** 2;
    if (ord === 'attack' && A.orderTgt) { const o = A.orderTgt; A.tgt = o; A.last = { x: o.x, y: o.y }; if (M.los(c, o)) A.seenT = M.t; else A.seenT = Math.max(A.seenT, M.t - 2); }
    let mode = 'explore', goal = null;
    if (c.knocked) { const mate = c.team.members.find(m => m !== c && m.alive && !m.knocked); mode = 'crawl'; goal = mate ? { x: mate.x, y: mate.y } : null; }
    else if (inStormNow && !(tg && dist < 70) && !(card && d2(card.x, card.y, c.x, c.y) < 70 * 70)) { mode = 'rotate'; goal = this.safePoint(c, M); }
    else if (inStormNow && card) { mode = 'card'; goal = { x: card.x, y: card.y, ref: card }; }
    else if (teamKnocked && (!tg || dist > 180 || P === PERSONAS.sweat) && d2(c.x, c.y, teamKnocked.x, teamKnocked.y) < 450 * 450) { mode = 'revive'; goal = { x: teamKnocked.x, y: teamKnocked.y }; }
    else if (tg && M.t - A.seenT < 2.5 && A.wantSlot !== undefined) {
      mode = 'fight'; goal = A.last;
      if (anchor && ord !== 'attack' && A.last && d2(A.last.x, A.last.y, anchor.x, anchor.y) > (leash + 140) ** 2) goal = this.nearAnchor(c, M, anchor, leash);
      const theirs = tg.hp + tg.shield;
      if (totalHp < 60 && theirs > totalHp + 25 && P !== PERSONAS.sweat && !endgame && ord !== 'attack') {
        // losing this one: break line of sight, then heal up
        mode = 'retreat'; const a = Math.atan2(c.y - tg.y, c.x - tg.x); goal = this.coverPoint(c, M, tg) || M.I.nearestWalk(c.x + Math.cos(a) * 130, c.y + Math.sin(a) * 130);
        A.skip = A.skip || {}; A.skip[tg.id] = M.t + rand(8, 14); A.tgt = null; A.hurtBy = null; A.retreatT = M.t;
      }
      else if (totalHp < 45 && healSlot !== undefined && A.aggr < 0.9 && M.t - A.seenT > 0.6) { mode = 'heal'; }
      else if (totalHp < 35 && P !== PERSONAS.sweat) { mode = 'fight'; goal = this.coverPoint(c, M, tg) || A.last; }
    }
    else if (c.cards.length) { const st = I.stations.filter(s => s.active && this.safeSpot(M, s.x, s.y, 20)).sort((a, b) => d2(a.x, a.y, c.x, c.y) - d2(b.x, b.y, c.x, c.y))[0]; if (st) { mode = 'reboot'; goal = { x: st.x, y: st.y + 6 }; } }
    else if (card && !tg) { mode = 'card'; goal = { x: card.x, y: card.y, ref: card }; }
    if (mode === 'explore' && tg && A.wantSlot === undefined && dist < 140) { const a = Math.atan2(c.y - tg.y, c.x - tg.x); const L = this.bestLoot(c, M); goal = L ? { x: L.x, y: L.y, it: L.it, pod: L.pod } : M.I.nearestWalk(c.x + Math.cos(a) * 90, c.y + Math.sin(a) * 90); mode = L ? (L.pod ? 'pod' : 'loot') : 'flee'; }
    if (mode === 'explore') {
      if (healSlot !== undefined && (c.hp < 75 || c.shield < 50 && ITEMS[c.inv[healSlot].id].sh) && M.t - c.lastHurt > (M.t - (A.retreatT || -99) < 10 ? 1.2 : 2.5)) mode = 'heal';
      else if (outside) { mode = 'rotate'; goal = this.safePoint(c, M); }
      else {
        const L = this.bestLoot(c, M, anchor, anchor ? leash : 0);
        if (farFromAnchor) { mode = 'regroup'; goal = this.nearAnchor(c, M, anchor, leash); }
        else if (L) { mode = L.pod ? 'pod' : 'loot'; goal = { x: L.x, y: L.y, it: L.it, pod: L.pod, ref: L.ref }; }
        else if (!anchor && !M.night && A.heard && this.safeSpot(M, A.heard.x, A.heard.y) && M.t - A.heard.t < 6 && (A.aggr > 0.6 || endgame) && totalHp > 70 && (M.t > 90 || endgame)) { mode = 'hunt'; goal = A.heard; }
        else if (anchor) {
          // independent but nearby: wander to its own spots around the leader instead of hugging them
          if (!A.idleGoal || A.idleT < M.t || d2(A.idleGoal.x, A.idleGoal.y, anchor.x, anchor.y) > leash * leash) {
            let p = null;
            for (let k2 = 0; k2 < 12 && !p; k2++) {
              const a = ord === 'follow' ? (A.offA = A.offA === undefined ? rand(TAU) : A.offA) + rand(-0.5, 0.5) : rand(TAU);
              const r = ord === 'follow' ? rand(28, 55) : ord === 'hold' ? rand(0, 24) : rand(60, leash * 0.85);
              const q = { x: anchor.x + Math.cos(a) * r, y: anchor.y + Math.sin(a) * r };
              if (!M.blocked(q.x, q.y, c.r) && I.reach[I.idx(Math.floor(q.x / TS), Math.floor(q.y / TS))] && this.safeSpot(M, q.x, q.y)) p = q;
            }
            A.idleGoal = p || { x: anchor.x, y: anchor.y }; A.idleT = M.t + (ord === 'follow' ? rand(1.2, 2.5) : rand(5, 11));
          }
          mode = ord === 'hold' ? 'hold' : 'idle'; goal = d2(c.x, c.y, A.idleGoal.x, A.idleGoal.y) < 12 * 12 ? null : A.idleGoal;
        }
        else {
          if (!A.explore || A.exploreT < M.t || d2(c.x, c.y, A.explore.x, A.explore.y) < 30 * 30) {
            const bl = I.buildings.filter(b => this.safeSpot(M, (b.x + b.w / 2) * TS, (b.y + b.h / 2) * TS, 30) && !(A.visited && A.visited.has(b)) && !(A.avoid && A.avoid.some(v => v.until > M.t && d2((b.x + b.w / 2) * TS, (b.y + b.h / 2) * TS, v.x, v.y) < 140 * 140))); const b = bl.length && Math.random() < 0.75 ? bl.sort((a, b2) => d2((a.x + a.w / 2) * TS, (a.y + a.h / 2) * TS, c.x, c.y) - d2((b2.x + b2.w / 2) * TS, (b2.y + b2.h / 2) * TS, c.x, c.y))[Math.floor(Math.random() * Math.min(6, bl.length))] : null; if (b) (A.visited = A.visited || new Set()).add(b);
            A.explore = b ? I.nearestWalk((b.x + b.w / 2) * TS, (b.y + b.h / 2) * TS) : I.randomLandPoint(Math.random, (x, y) => this.safeSpot(M, x, y, 30) && d2(x, y, c.x, c.y) < 500 * 500); A.exploreT = M.t + 25;
            if (endgame) { const S2 = M.storm; const cx = S2.state === 'wait' || S2.state === 'shrink' ? S2.tx : S2.x, cy = S2.state === 'wait' || S2.state === 'shrink' ? S2.ty : S2.y; const rr = Math.max(30, (S2.state === 'wait' || S2.state === 'shrink' ? S2.tr : S2.r) * 0.4); A.explore = I.nearestWalk(cx + rand(-rr, rr), cy + rand(-rr, rr)); A.exploreT = M.t + 12; }
          }
          goal = A.explore;
        }
      }
    }
    if (mode === 'heal') { A.healSlot = healSlot; goal = tg ? this.coverPoint(c, M, tg) : null; }
    // jumpy in the dark: back off quietly or freeze with the light off, then carry on
    const nv = A.nervous; if (M.night && nv && nv.until > M.t && (mode === 'explore' || mode === 'loot' || mode === 'pod' || mode === 'idle' || mode === 'hunt' || mode === 'hold')) { A.lightWant = false; if (nv.act === 'freeze') { mode = 'freeze'; goal = null; } else { mode = 'sneak'; goal = nv.goal; } }
    // commit to combat decisions for a moment so bots don't flip between fighting, running and healing every tick
    const sticky = { fight: 1, retreat: 1, flee: 1, heal: 1 };
    if (sticky[A.mode] && mode !== A.mode && M.t < (A.lockUntil || 0) && !c.knocked && mode !== 'rotate' && mode !== 'revive' && !(A.mode === 'fight' && (!A.tgt || !A.tgt.alive))) return;
    if (sticky[mode] && mode !== A.mode) A.lockUntil = M.t + (mode === 'heal' ? 0.6 : 1.1);
    // pick up loot when standing on it
    if (mode === 'loot' && goal && goal.it && d2(c.x, c.y, goal.x, goal.y) < 12 * 12) { this.take(c, M, goal.it); A.think = 0.05; }
    if (mode === 'card' && goal && d2(c.x, c.y, goal.x, goal.y) < 10 * 10) A.think = 0.05;
    const key = mode + ':' + (goal ? Math.round(goal.x / 24) + ',' + Math.round(goal.y / 24) : '');
    if (key !== A.gotoKey) { A.gotoKey = key; A.path = null; A.repath = 0; }
    A.mode = mode; A.goal = goal;
  },
  /* Survive the Night: dealing with the thing in the dark */
  getNervous(c, M, from, d, sound) {
    const A = c.ai, P = A.P; const back = Math.random() < (A.aggr > 0.7 ? 0.45 : 0.7) || d < 150;
    const a = Math.atan2(c.y - from.y, c.x - from.x) + rand(-0.4, 0.4); let g = M.I.nearestWalk(c.x + Math.cos(a) * rand(110, 160), c.y + Math.sin(a) * rand(110, 160)); if (!this.safeSpot(M, g.x, g.y)) g = this.safePoint(c, M);
    A.nervous = { act: back ? 'back' : 'freeze', goal: g, from: { x: from.x, y: from.y }, until: M.t + (back ? rand(3.5, 5.5) : rand(2, 3.2)) };
    if (M.player && c.team === M.player.team && (!A.nvCall || M.t - A.nvCall > 14) && Math.random() < 0.5) { A.nvCall = M.t; M.say(c, sound ? pick(['Shots… close.', 'Did you hear that?', "Let's not go that way."]) : pick(['Someone out there…', 'I see a light.', 'Stay quiet.', "Don't shoot yet."])); }
  },
  monsterThink(c, M) {
    const A = c.ai, m = M.monster; A.sneak = false; A.lightWant = true;
    if (!m || !m.active() || c.knocked) return false;
    const md = Math.sqrt(d2(c.x, c.y, m.x, m.y));
    const g = m.grab && m.grab.state === 'hold' ? m.grab : null;
    const meGrabbed = g && g.victim === c, mateGrabbed = g && g.victim !== c && g.victim.team === c.team && d2(c.x, c.y, g.victim.x, g.victim.y) < 240 * 240;
    const onMe = m.tgt === c && m.state === 'hunt';
    let aware = md < 150 || (onMe && md < 420) || meGrabbed || mateGrabbed || M.t - (A.mHurtT || -99) < 4 || (m.lit && md < 300 && M.inBeam(c, m.x, m.y - 6, m.r));
    if (aware) A.mAwareT = M.t; else if (M.t - (A.mAwareT || -99) < 3 && md < 260) aware = true; // stays alarmed for a few seconds
    if (!aware) {
      // something is moving out there: cautious astronauts kill their light and creep
      if (md < (A.hiding ? 360 : 300) && (A.aggr < 0.75 || c.persona === 'stealthy' || c.persona === 'sniper')) { A.lightWant = false; A.sneak = true; A.hiding = true; } else A.hiding = false;
      return false;
    }
    const gun = A.wantSlot !== undefined; const mates = c.team.members.filter(x => x !== c && x.alive && !x.knocked && d2(x.x, x.y, c.x, c.y) < 130 * 130).length;
    const hp = c.hp + c.shield;
    let fight = gun && (meGrabbed || mateGrabbed || (md < 75 && c.stamina < 35) || (mates >= 1 && A.aggr > 0.45 && hp > 45) || (A.aggr > 0.75 && hp > 80) || M.t - (A.mHurtT || -99) < 1.5 && md < 90);
    if (!meGrabbed && !mateGrabbed && M.t < (A.mDecT || 0)) fight = A.mDec && gun; else { A.mDec = fight; A.mDecT = M.t + (fight ? 2.2 : 1.8); } // decide, then stick with it
    let mode, goal;
    if (fight) {
      const tgt = g && (meGrabbed || mateGrabbed) ? (() => { const mp = m.mouthPos(); return { isLimb: true, alive: true, x: (mp.x + g.x) / 2, y: (mp.y + g.y) / 2 + 7, vx: 0, vy: 0 }; })() : m;
      A.tgt = tgt; A.seenT = M.t; A.last = { x: tgt.x, y: tgt.y }; mode = 'fight';
      const a = Math.atan2(c.y - m.y, c.x - m.x); goal = md < 80 && !meGrabbed ? M.I.nearestWalk(c.x + Math.cos(a) * 70, c.y + Math.sin(a) * 70) : { x: c.x, y: c.y };
      if (!A.mCall || M.t - A.mCall > 9) { A.mCall = M.t; if (M.player && c.team === M.player.team) M.say(c, mateGrabbed ? pick(['Shoot the tentacle!', 'Hold on!', 'I got you!']) : pick(['WHAT IS THAT?!', 'Light it up!', 'Shoot it! Shoot it!', 'It\'s here!'])); }
    } else {
      if (A.tgt && (A.tgt.isMonster || A.tgt.isLimb)) A.tgt = null;
      mode = 'flee'; if (A.mode === 'flee' && A.goal && M.t < (A.fleeT || 0) && d2(A.goal.x, A.goal.y, c.x, c.y) > 40 * 40) goal = A.goal; else { const a = Math.atan2(c.y - m.y, c.x - m.x) + rand(-0.5, 0.5); goal = M.I.nearestWalk(c.x + Math.cos(a) * 230, c.y + Math.sin(a) * 230); A.fleeT = M.t + 1.6; }
      if (md < 110 && Math.random() < 0.25) A.flareNow = true;
      if (!A.mCall || M.t - A.mCall > 9) { A.mCall = M.t; if (M.player && c.team === M.player.team) M.say(c, pick(['RUN!', 'Something is here!', 'Get away from it!', 'Move, move!'])); }
    }
    if (mode === 'fight' && A.mode === 'fight' && A.goal && d2(A.goal.x, A.goal.y, goal.x, goal.y) < 30 * 30) goal = A.goal;
    const key = mode + ':' + Math.round(goal.x / 24) + ',' + Math.round(goal.y / 24); if (key !== A.gotoKey) { A.gotoKey = key; A.path = null; A.repath = 0; }
    A.mode = mode; A.goal = goal; return true;
  },
  nearAnchor(c, M, anchor, leash) { const a = Math.atan2(c.y - anchor.y, c.x - anchor.x); const r = Math.min(leash * 0.5, 90); return M.I.nearestWalk(anchor.x + Math.cos(a) * r, anchor.y + Math.sin(a) * r); },
  /* squad orders from the player */
  order(c, M, id, k) {
    const A = c.ai, P = M.player; const say = t => M.say(c, k === 0 ? t : pick(['Got it!', 'On it!', 'Copy!', 'Okay!']), k * 0.35);
    A.idleGoal = null; A.gotoKey = ''; A.think = 0;
    switch (id) {
      case 'follow': A.order = 'follow'; say(pick(['Right behind you!', 'Following!', 'On my way!'])); break;
      case 'free': A.order = 'free'; say(pick(["I'll stay close.", 'Got your back.', 'Sticking nearby.'])); break;
      case 'hold': A.order = 'hold'; A.hold = { x: c.x, y: c.y }; say(pick(['Holding this spot.', "I'll stay here.", 'Watching this area.'])); break;
      case 'roam': A.order = 'roam'; say(pick(["I'll go loot nearby.", 'Doing my own thing!', 'Gonna look around.'])); break;
      case 'attack': {
        const aim = M.aimPoint(); let best = null, bd = 1e9;
        for (const o of M.chars) { if (!o.alive || o.team === c.team || o.state !== 'ground') continue; const d = Math.hypot(o.x - aim.x, o.y - aim.y) + Math.hypot(o.x - P.x, o.y - P.y) * 0.3; if (d < bd && Math.hypot(o.x - P.x, o.y - P.y) < 450) { bd = d; best = o; } }
        if (best) { if (A.order !== 'attack') A.prevOrder = A.order || 'free'; A.order = 'attack'; A.orderTgt = best; A.attackUntil = M.t + 25; A.tgt = best; A.seenT = M.t; A.last = { x: best.x, y: best.y }; A.reactT = 0; say(pick(['Going for ' + best.name + '!', 'I see them!', 'Engaging!'])); }
        else say("I don't see anyone.");
        break;
      }
    }
  },
  healSlot(c, M) { for (const id of HEAL_ORDER) { const i = c.inv.findIndex(s => s && s.id === id); if (i >= 0 && M.canHeal(c, id)) return i; } return undefined; },
  safePoint(c, M) { const S = M.storm; const tx = S.state === 'shrink' || S.state === 'wait' ? S.tx : S.x, ty = S.state === 'shrink' || S.state === 'wait' ? S.ty : S.y; const r = (S.state === 'shrink' || S.state === 'wait' ? S.tr : S.r) * 0.55; const a = Math.atan2(c.y - ty, c.x - tx); return M.I.nearestWalk(tx + Math.cos(a) * r, ty + Math.sin(a) * r); },
  coverPoint(c, M, t) {
    // step sideways/back to break line of sight
    const a = Math.atan2(c.y - t.y, c.x - t.x);
    for (const off of [Math.PI / 2, -Math.PI / 2, Math.PI / 3, -Math.PI / 3, 0]) { const x = c.x + Math.cos(a + off) * 60, y = c.y + Math.sin(a + off) * 60; if (!M.blocked(x, y, 4) && !M.I.los(t.x, t.y - 7, x, y - 7)) return { x, y }; }
    return null;
  },
  needScore(c, M, it) {
    if (it.kind === 'gun') {
      const guns = c.inv.filter(s => s && s.kind === 'gun'); const sc = gunScore(it, c);
      const same = guns.find(g => g.id === it.id); if (same) return it.rar > same.rar ? (sc - gunScore(same, c)) / 20 + 1 : 0;   // only a rarity upgrade of a gun we already carry
      if (guns.length < 3 && c.inv.some(s => !s)) return sc / 20 + 3;
      const worst = guns.slice().sort((a, b) => gunScore(a, c) - gunScore(b, c))[0]; return worst && sc > gunScore(worst, c) * 1.15 ? (sc - gunScore(worst, c)) / 20 : 0;
    }
    if (it.kind === 'ammo') { const uses = c.inv.some(s => s && s.kind === 'gun' && GUNS[s.id].ammo === it.id); return uses && c.ammo[it.id] < AMMO[it.id].max * 0.6 ? 2 : 0; }
    if (it.kind === 'item') { if (M.canStack(c, it)) return 2.2; if (c.inv.some(s => s && s.kind === 'item' && s.id === it.id)) return 0; return c.inv.some(s => !s) ? 1.8 : 0; } // one stack of each consumable is plenty
    if (it.kind === 'att') return (c.pouch[it.id] || 0) < it.rar - 1 ? 1.5 : 0;
    return 0;
  },
  bestLoot(c, M, anchor, leash) {
    const A = c.ai; if (A.avoid) A.avoid = A.avoid.filter(v => v.until > M.t);
    const hot = (x, y) => A.avoid && A.avoid.some(v => d2(x, y, v.x, v.y) < 110 * 110);
    let best = null, bs = 0; const ok = (x, y) => (!anchor || d2(x, y, anchor.x, anchor.y) < leash * leash) && !hot(x, y) && this.safeSpot(M, x, y);
    for (const it of M.lootNear(c.x, c.y, M.t < (A.lootUntil || 0) ? 170 : 230)) { if (it.taken || it.kind === 'card' || !ok(it.x, it.y) || this.isBad(c, M, it)) continue; const n = this.needScore(c, M, it); if (n <= 0) continue; const d = Math.sqrt(d2(c.x, c.y, it.x, it.y)); const s = n / (1 + d / 60) * (M.I.los(c.x, c.y, it.x, it.y) ? 1 : 0.6); if (s > bs) { bs = s; best = { x: it.x, y: it.y, it, ref: it }; } }
    for (const p of M.pods) { if (p.open || !ok(p.x, p.y) || this.isBad(c, M, p)) continue; const d = Math.sqrt(d2(c.x, c.y, p.x, p.y)); if (d > 260) continue; const s = (p.supply ? 8 : 3) / (1 + d / 60) * (M.I.los(c.x, c.y, p.x, p.y) ? 1 : 0.6); if (s > bs) { bs = s; best = { x: p.x, y: p.y + 6, pod: p, ref: p }; } }
    if (!best) for (const b of M.boxes) { if (b.open || !ok(b.x, b.y) || this.isBad(c, M, b)) continue; const d = Math.sqrt(d2(c.x, c.y, b.x, b.y)); if (d < 160 && c.inv.some(s => s && s.kind === 'gun')) { best = { x: b.x, y: b.y + 6, pod: b, ref: b }; break; } }
    if (!best && !anchor) for (const p of M.pods) if (p.supply && !p.open && !this.isBad(c, M, p) && this.safeSpot(M, p.x, p.y) && d2(c.x, c.y, p.x, p.y) < 700 * 700) return { x: p.x, y: p.y + 6, pod: p, ref: p };
    return best;
  },
  take(c, M, it) {
    if (it.taken) return;
    if (it.kind === 'gun') {
      const guns = c.inv.map((s, i) => [s, i]).filter(([s]) => s && s.kind === 'gun');
      const same = guns.find(([s]) => s.id === it.id);
      if (same) c.sel = same[1];                                       // swap the lower-rarity copy
      else if (guns.length >= 3 || !c.inv.some(s => !s)) { let wi = -1, ws = 1e9; for (const [s, i] of guns) { const sc = gunScore(s, c); if (sc < ws) { ws = sc; wi = i; } } if (wi < 0) wi = c.inv.findIndex(s => s && s.kind === 'item' && s.id === 'nade'); c.sel = wi >= 0 ? wi : 0; }
      else { const free = c.inv.findIndex(s => !s); M.pickup(c, it, false) || (c.sel = free, M.pickup(c, it, true)); return; }
    }
    M.pickup(c, it, true);
  },
  steer(c, M, dt) {
    const A = c.ai, g = A.goal; const I = M.I;
    const dx = g.x - c.x, dy = g.y - c.y, d = Math.hypot(dx, dy); if (d < 5) return [0, 0];
    A.repath -= dt;
    // walk straight only if the whole body fits along the line (walls, water, props)
    if (d < 200 && M.clearPath(c.x, c.y, g.x, g.y, c.r)) { A.path = null; return [dx / d * Math.min(1, d / 20), dy / d * Math.min(1, d / 20)]; }
    let gx = Math.floor(g.x / TS), gy = Math.floor(g.y / TS);
    // far goals (the night island is big): path to a waypoint part of the way there, so A* stays cheap
    if (d > 420 && (!A.path || A.repath <= 0)) { const q = I.nearestWalk(c.x + dx / d * 300, c.y + dy / d * 300); gx = Math.floor(q.x / TS); gy = Math.floor(q.y / TS); }
    if (A.repath <= 0 && A.path && A.pathGoal === gy * I.N + gx && A.pi < A.path.length - 1) A.repath = rand(1.5, 2.5); // same goal, still on a good path: keep it
    if (!A.path || A.repath <= 0) {
      A.repath = rand(1.5, 2.5); A.pathGoal = gy * I.N + gx;
      if (!I.walkT(gx, gy)) { const q = I.nearestWalk(g.x, g.y); gx = Math.floor(q.x / TS); gy = Math.floor(q.y / TS); }
      A.path = I.path(Math.floor(c.x / TS), Math.floor(c.y / TS), gx, gy, 6000); A.pi = 0;
      const last = A.path && A.path[A.path.length - 1];
      const reached = last !== undefined && Math.abs((last % I.N) - gx) <= 1 && Math.abs(((last / I.N) | 0) - gy) <= 1;
      if (!reached) { this.giveUp(c, M); return [0, 0]; }
    }
    const P = A.path;
    while (A.pi < P.length - 1) { const i = P[A.pi], wx = (i % I.N) * TS + 8, wy = ((i / I.N) | 0) * TS + 8; if (d2(c.x, c.y, wx, wy) < 7 * 7) A.pi++; else break; }
    // cut corners only when the body really fits along the shortcut
    for (let j = Math.min(P.length - 1, A.pi + 5); j > A.pi; j--) { const i = P[j], wx = (i % I.N) * TS + 8, wy = ((i / I.N) | 0) * TS + 8; if (M.clearPath(c.x, c.y, wx, wy, c.r + 1)) { A.pi = j; break; } }
    const i = P[Math.min(A.pi, P.length - 1)]; const wx = (i % I.N) * TS + 8, wy = ((i / I.N) | 0) * TS + 8; const ex = wx - c.x, ey = wy - c.y, el = Math.hypot(ex, ey) || 1;
    let ax = ex / el, ay = ey / el; const p = I.propHit(c.x + ax * 9, c.y + ay * 9, c.r); if (p) { const px = c.x - p.x, py = c.y - p.y + 2, pl = Math.hypot(px, py) || 1; ax += -py / pl * 0.9 * A.strafe; ay += px / pl * 0.9 * A.strafe; }
    return [ax, ay];
  },
  // remember targets we can't get to, so we stop trying and pick something else
  giveUp(c, M) { const A = c.ai, g = A.goal; if (g && g.ref) { A.bad = A.bad || new Map(); A.bad.set(g.ref, M.t + 30); } A.path = null; A.goal = null; A.think = 0; A.gotoKey = ''; },
  isBad(c, M, ref) { const A = c.ai; return A.bad && A.bad.get(ref) > M.t; },
  pathHasProps(c, M, g) { const dx = g.x - c.x, dy = g.y - c.y, L = Math.hypot(dx, dy), n = Math.ceil(L / 8); for (let i = 1; i < n; i++) { const t = i / n; if (M.blocked(c.x + dx * t, c.y + dy * t, c.r)) return true; } return false; }
};
