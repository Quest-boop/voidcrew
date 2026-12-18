'use strict';
/* ===================== VOIDCREW ROYALE — online matches =====================
   The party leader's device hosts the match: it runs the whole simulation (bots, damage, loot, storm, monster)
   exactly like an offline match. Party members build the identical world from the same seed, move their own
   astronaut locally (instant, no rubber-banding), send their inputs ~30×/s, and draw everything else from
   ~20 snapshots/s plus events (shots, loot, explosions, sounds, banners).                                     */
const ST_CODES = ['ship', 'fall', 'ground', 'dead'];
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R1 = v => Math.round(v * 10) / 10;

const Net = {
  role: null, m: null, peers: [], hostConn: null, me: null, evq: [], acc: 0, tick: 0,
  seeded(seed, fn) { const orig = Math.random; Math.random = mulberry(seed); try { return fn(); } finally { Math.random = orig; } },
  active() { return this.role === 'host' ? this.peers.some(p => !p.ended && p.conn.open) : this.role === 'client'; },

  /* ================= HOST ================= */
  // the leader pressed DROP IN with friends in the party
  partyStart(mode, opts) {
    const peers = []; for (const mem of Party.members) { if (mem.code === Party.code) continue; const c = Party.conns.get(mem.code); if (c && c.open) peers.push({ conn: c, code: mem.code, name: mem.name, eq: mem.eq }); }
    if (!peers.length) return false;
    const seed = (Math.random() * 1e9) | 0;
    Game.startMatch(mode, Object.assign({}, opts, { seed, ranked: false, net: { role: 'host', peers } }));
    return true;
  },
  hostBegin(m, peers) {
    this.role = 'host'; this.m = m; this.peers = peers; this.evq = []; this.acc = 0; this.tick = 0; m.net = 'host';
    const host = m.player, size = m.mode.size; const used = new Set([host]);
    // party members join the leader's team first (as many as fit), then whole teams of their own
    const freeBots = team => team.members.filter(c => !used.has(c) && !c.isPlayer);
    let ti = m.teams.indexOf(host.team);
    for (const p of peers) {
      let slot = null;
      for (let k = 0; k < m.teams.length && !slot; k++) { const t = m.teams[(ti + k) % m.teams.length]; const f = freeBots(t); if (f.length) { slot = f[0]; ti = (ti + k) % m.teams.length; } }
      if (!slot) { p.ended = true; p.conn.send({ t: 'nostart', why: 'full' }); continue; }
      used.add(slot); this.makeRemote(m, slot, p);
      if (size === 1) ti = (ti + 1) % m.teams.length;
    }
    if (m.coop) { m.chars = m.chars.filter(c => c.isPlayer || c.remote); for (const t of m.teams) t.members = t.members.filter(c => m.chars.includes(c)); }
    const roster = m.chars.filter(c => c.isPlayer || c.remote).map(c => ({ id: c.id, n: c.name, eq: c.isPlayer ? Save.data.eq : c.netPeer.eq }));
    for (const p of peers) if (p.char) p.conn.send({ t: 'start', seed: m.seed, mode: m.o.mode, night: !!m.night && !m.sector, sector: !!m.sector, road: !!m.road, heist: !!m.heist, fac: !!m.fac, custom: m.cm || null, keep: m.coop ? m.chars.map(c => c.id) : null, you: m.chars.indexOf(p.char), roster, ver: NET_VER });
    this.hostTick(0.06, true);
  },
  makeRemote(m, c, p) {
    c.remote = true; c.bot = false; c.ai = null; c.name = p.name; c.look = lookFromEq(p.eq || Save.data.eq); c.netPeer = p; p.char = c; p.inp = {}; p.edge = {}; p.pos = null;
    p.conn.onClose(() => { if (p.char && p.char.remote) this.dropPeer(p); });
  },
  dropPeer(p) {
    const c = p.char, m = this.m; p.ended = true; if (!c || !c.remote) return; c.remote = false; c.netPeer = null;
    if (m && m.fac) { c.remote = false; c.netPeer = null; c.bot = true; c.human = false; FacBrain.init(c, m); if (m.feedMsg) m.feedMsg(`${m.nameTag(c)} left — an NPC takes over`); return; }
    if (m && m.heist) { c.alive = false; c.state = 'dead'; c.hidden = true; if (c.carry === 'core') m.heistDropCore(c); if (m.hs.pilot === c.id) m.hs.pilot = 0; if (m.feedMsg) m.feedMsg(`${m.nameTag(c)} left the heist`); return; }
    if (m && m.road && m.truck) { if (c.seat) m.roadUnseat(c, true); c.alive = false; c.state = 'dead'; c.hidden = true; if (m.feedMsg) m.feedMsg(`${m.nameTag(c)} left the trip`); return; }
    if (c.alive && m && !m.over) { c.bot = true; c.name += ' (left)'; BotAI.init(c, m); if (m.feedMsg) m.feedMsg(`${m.nameTag(c)} disconnected`); }
  },
  hostRecvConn(conn, msg) {
    if (this.role !== 'host') return false; const p = this.peers.find(q => q.conn === conn); if (!p) return false;
    if (msg.t === 'in') {
      const c = msg.c || {};
      for (const f of ['mx', 'my', 'aim', 'fire', 'ads', 'sprint', 'use', 'dive', 'throwDist', 'drive']) p.inp[f] = c[f];
      if (c.call) p.edge.call = c.call; if (c.honk) p.edge.honk = true; if (msg.tk && msg.tk[0] !== undefined) { const o = p.tk; const now = performance.now(); if (o && p.tkT && now > p.tkT) p.tkW = clamp(angDiff(o[2], msg.tk[2]) / ((now - p.tkT) / 1000), -6, 6); p.tkT = now; } p.tk = msg.tk || null;
      for (const f of ['firePressed', 'usePressed', 'reload', 'quickNade', 'toggleLight', 'jumpP', 'dash']) if (c[f]) p.edge[f] = true;
      if (c.quickThrow) p.edge.quickThrow = c.quickThrow; if (c.slot !== undefined && c.slot !== null) p.edge.slot = c.slot;
      if (msg.p) p.pos = msg.p;
      return true;
    }
    if (msg.t === 'bye') { this.dropPeer(p); return true; }
    if (msg.t && msg.t[0] === 'f' && msg.t.length === 3 && this.m && this.m.fac && p.char) { this.m.facMsg(p.char, msg); return true; }
    if (msg.t === 'hv') { if (this.m && this.m.heist && p.char) this.m.heistVote(p.char); return true; }
    if (msg.t === 'cr') { if (this.m && this.m.road && p.char) this.m.roadCraft(p.char, msg.r); return true; }
    if (msg.t === 'pi') { conn.send({ t: 'po', k: msg.k }); return true; }
    return false;
  },
  inputFor(c, m) {
    const p = c.netPeer; if (!p) return {}; const k = Object.assign({}, p.inp, p.edge); p.edge = {};
    if (k.jumpP && c.state === 'ship') m.jump(c);
    return k;
  },
  // remote players move on their own screen; the host trusts that while they're walking freely
  follow(c, m) {
    const p = c.netPeer, s = p && p.pos; if (!s || c.state !== 'ground' || !c.alive || c.grabbed || c.seat || c.air) return;
    if (m.monster && m.monster.eat && m.monster.eat.victim === c) return;
    if (!isFinite(s[0]) || !isFinite(s[1])) return; const d = Math.hypot(s[0] - c.x, s[1] - c.y);
    const lim = 40 + 170 * Math.min(1.5, m.t - (p.posT === undefined ? m.t : p.posT)); // generous if the host itself hitched
    if (d < lim && !m.blocked(s[0], s[1], c.r) && (d < 20 || m.noWall(c.x, c.y, s[0], s[1]))) { c.x = s[0]; c.y = s[1]; p.posT = m.t; }
  },
  ev(e) { if (this.role === 'host') this.evq.push(e); },
  evTo(c, e) { const p = c && c.netPeer; if (p && this.role === 'host') (p.pq || (p.pq = [])).push(e); },
  hostTick(dt, force) {
    const m = this.m; if (!m) return; this.acc += dt; if (this.acc < 0.05 && !force) return; this.acc = 0; this.tick++;
    const world = this.worldSnap(m); const evs = this.evq; this.evq = [];
    for (const p of this.peers) {
      if (p.ended || !p.char || !p.conn.open) continue;
      if (p.conn.busy && p.conn.busy() && this.tick % 2) { (p.lag = p.lag || []).push(...evs); continue; }
      const me = p.char; const chars = [];
      for (const c of m.chars) { const near = c === me || c.team === me.team || d2(c.x, c.y, me.x, me.y) < 820 * 820 || c.state === 'fall'; if (!near && this.tick % 5) continue; chars.push(this.charRow(c)); }
      const ev = (p.lag || []).concat(evs, p.pq || []); p.lag = null; p.pq = null;
      p.conn.send({ t: 's', w: world, c: chars, me: this.ownSnap(me, m), ev });
    }
  },
  charRow(c) {
    const it = c.inv[c.sel]; const held = !it ? '' : it.kind === 'gun' ? 'g|' + it.id + '|' + it.rar + '|' + Object.keys(it.att || {}).filter(k => it.att[k]).join(',') : 'i|' + it.id;
    const f = (c.alive ? 1 : 0) | (c.knocked ? 2 : 0) | (c.moving ? 4 : 0) | (c.ads ? 8 : 0) | (c.sprint ? 16 : 0) | (c.reloadT > 0 ? 32 : 0) | (c.useT > 0 ? 64 : 0) | (c.lightOn ? 128 : 0) | (c.grabbed ? 256 : 0) | (c.hidden ? 512 : 0) | (c.air ? 1024 : 0);
    return [c.id, Math.round(c.x), Math.round(c.y), Math.round(c.z), Math.round(c.aim * 100), Math.max(0, ST_CODES.indexOf(c.state)), Math.ceil(c.hp), Math.ceil(c.shield), f, c.sel, held, Math.round(c.moveAng * 100), Math.ceil(c.knockHp || 0), c.kills];
  },
  ownSnap(c, m) {
    return { inv: c.inv, ammo: c.ammo, pouch: c.pouch, cards: c.cards.map(x => x.id), st: Math.round(c.stamina), rt: R1(c.reloadT), rd: R1(c.reloadDur || 1), ut: R1(c.useT), ud: R1(c.useDur), ui: c.useItem ? c.useItem.id : '', dmg: Math.round(c.dmg), gs: c.grabbed ? c.grabbed.state : '', sel: c.sel };
  },
  worldSnap(m) {
    const S = m.storm, w = { t: R1(m.t), ph: m.phase, sk: R1(m.ship.k * 1000) / 1000, al: m.aliveCount, tl: m.teamsLeft,
      st: [Math.round(S.x), Math.round(S.y), Math.round(S.r), Math.round(S.tx), Math.round(S.ty), Math.round(S.tr), S.state, S.phase, R1(S.t)],
      dr: m.drops.map(d => [Math.round(d.x), Math.round(d.y), Math.round(d.z)]),
      rk: m.rockets.map(r => [Math.round(r.x), Math.round(r.y), Math.round(r.vx), Math.round(r.vy)]),
      nd: m.nades.map(n => [Math.round(n.x), Math.round(n.y), Math.round(n.z), n.type || '']),
      sta: m.I.stations.map(s => s.active ? 1 : 0).join('') };
    if (m.night) { w.fl = m.flares.map(f => [Math.round(f.x), Math.round(f.y), R1(f.life)]); w.dc = m.decoys.map(d => [Math.round(d.x), Math.round(d.y), R1(d.life)]); w.mh = m.monsterHUD || '';
      if (m.meteor) { const e = m.meteor; w.met = [Math.round(e.tx), Math.round(e.ty), Math.round(e.sx), Math.round(e.sy), R1(e.k * 100) / 100, e.hit ? 1 : 0]; }
      const M = m.monster; if (M) w.mon = { x: Math.round(M.x), y: Math.round(M.y), vx: Math.round(M.vx), vy: Math.round(M.vy), s: M.state, ms: R1(M.mass * 10) / 10, ma: R1(M.mouthA), gp: R1(M.gape * 10) / 10, f: M.flash > 0 ? 1 : 0, sg: Math.round(M.stagger), lh: R1(m.t - M.lastHit), en: M.enraged ? 1 : 0, sd: M.seed,
        g: M.grab ? [Math.round(M.grab.x), Math.round(M.grab.y), M.grab.state, R1(M.grab.wrap || 0), M.grab.victim.id] : null, ch: M.state === 'shattered' ? M.chunks.map(c => [Math.round(c.x), Math.round(c.y), c.r]) : null, ra: R1(M.reformAt - m.t), am: M.ambAnim ? [M.ambAnim.kind, R1(M.ambAnim.t)] : null, tg: M.tgt ? M.tgt.id : 0 }; }
    if (m.road && m.rs) w.rd = m.roadSnap();
    if (m.heist && m.hs) w.hs = m.heistSnap();
    if (m.fac && m.fx) w.fx = m.facSnap();
    if (m.sector && m.obj) { const o = m.obj; w.ob = { pr: o.power.read ? 1 : 0, ps: o.power.step, pb: o.power.boxes.map(b => b.on ? 1 : 0).join(''), cp: R1(o.comms.prog), fp: R1(o.fuel.prog), d: (o.power.done ? 1 : 0) | (o.comms.done ? 2 : 0) | (o.keys.done ? 4 : 0) | (o.fuel.done ? 8 : 0), kg: o.keys.got, kc: o.keys.cards.map(c => c.taken ? 1 : 0).join(''), ko: o.keys.open ? 1 : 0, ec: o.ext.called ? 1 : 0, eta: R1(o.ext.eta), el: o.ext.landed ? 1 : 0, ez: Math.round(o.ext.shipZ), pw: m.powerOn ? 1 : 0 }; }
    return w;
  },
  // a team is out (or won): tell the people on it
  endTeam(team, win, place) {
    const m = this.m; if (this.role !== 'host' || !m) return;
    for (const p of this.peers) { const c = p.char; if (p.ended || !c || c.team !== team) continue; p.ended = true; p.conn.send({ t: 'end', r: { custom: m.cm ? m.cm.name : undefined, score: m.cm && m.cs ? m.cs.score.get(team) || 0 : undefined, win, place, teams: m.teams.length, kills: c.kills, dmg: Math.round(c.dmg), mode: m.o.mode, ranked: false, time: m.t, night: !!m.night, sector: !!m.sector, road: !!m.road, dist: m.road ? (win ? 1 : m.roadDist()) : 0, wipes: m.road ? m.rs.wipes : m.heist ? m.hs.wipes : 0, heist: !!m.heist, deck: m.heist ? (win ? 4 : m.hs.deck) : 0, objs: m.sector ? m.objCount() : 0 } }); }
  },
  endAll(win) { const m = this.m; if (!m) return; for (const t of new Set(this.peers.filter(p => p.char).map(p => p.char.team))) this.endTeam(t, win, win ? 1 : 0); },
  stop() {
    if (this.role === 'host') for (const p of this.peers) if (!p.ended && p.conn.open) p.conn.send({ t: 'hostleft' });
    if (this.role === 'client' && this.hostConn && this.hostConn.open) this.hostConn.send({ t: 'bye' });
    this.role = null; this.m = null; this.peers = []; this.hostConn = null; this.me = null; this.evq = [];
  },

  /* ================= CLIENT ================= */
  clientStartFromParty(conn, msg) {
    if (msg.ver !== NET_VER) { UI.toast('The leader has a different version of the game', '#ff4a6a'); return; }
    if (Game.mode === 'match') { try { Game.match = null; } catch (e) { } }
    Game.closeModal && Game.closeModal(); UI.show('#results', false);
    Game.startMatch(msg.mode, { night: msg.night, sector: msg.sector, road: !!msg.road, heist: !!msg.heist, fac: !!msg.fac, custom: msg.custom || undefined, seed: msg.seed, ranked: false, net: { role: 'client', conn, msg } });
  },
  clientBegin(m, conn, msg) {
    this.role = 'client'; this.m = m; this.hostConn = conn; m.net = 'client'; m.netClient = true; this.inAcc = 0; this.edges = {};
    if (msg.keep) { const keep = new Set(msg.keep); m.chars = m.chars.filter(c => keep.has(c.id)); for (const t of m.teams) t.members = t.members.filter(c => keep.has(c.id)); }
    const me = m.chars[msg.you]; this.me = me;
    for (const c of m.chars) { c.bot = false; c.ai = null; c.isPlayer = c === me; c.remote = false; c.tx = c.x; c.ty = c.y; }
    for (const r of msg.roster) { const c = m.chars.find(x => x.id === r.id); if (!c) continue; c.name = r.n; if (r.eq) c.look = lookFromEq(r.eq); c.human = true; }
    me.name = Save.data.name; me.look = lookFromEq(Save.data.eq);
    m.player = me; m.focus = me; m.monster = null;
  },
  clientRecv(msg) {
    const m = this.m; if (!m || this.role !== 'client') return;
    if (msg.t === 's') this.applySnap(m, msg);
    else if (msg.t === 'end') { this.ended = true; { const em = Game.match; setTimeout(() => Game.match === em && Game.endMatch(msg.r), 1200); } if (msg.r.win) { UI.banner(msg.r.heist ? 'HEIST COMPLETE' : msg.r.sector ? 'EXTRACTED' : msg.r.night ? '#1 SURVIVOR' : '#1 VOID CHAMPION', '', '#ffd04a', 3); Sound.play('win'); } else Sound.play('lose'); }
    else if (msg.t === 'hostleft') this.hostGone();
  },
  hostGone() { const m = this.m; if (this.role !== 'client' || !m) return; if (!this.ended && Game.mode === 'match') { UI.toast('The host left — the match has ended', '#ff4a6a'); this.ended = true; setTimeout(() => Game.endMatch({ win: false, place: m.player.team.place || 0, teams: m.teams.length, kills: m.player.kills, dmg: Math.round(m.player.dmg), mode: m.o.mode, ranked: false, time: m.t, night: !!m.night, sector: !!m.sector, road: !!m.road, dist: m.road ? m.roadDist() : 0, wipes: m.road ? m.rs.wipes : 0, objs: m.sector ? m.objCount() : 0, left: true }), 600); } },
  sendInput(k, c, dt) {
    for (const f of ['firePressed', 'usePressed', 'reload', 'quickNade', 'toggleLight', 'jumpP', 'honk', 'dash']) if (k[f]) this.edges[f] = true;
    if (k.call) this.edges.call = k.call;
    if (k.slot !== undefined) this.edges.slot = k.slot; if (k.quickThrow) this.edges.quickThrow = k.quickThrow;
    this.inAcc += dt; if (this.inAcc < 1 / 30) return; this.inAcc = 0;
    const T = this.m && this.m.truck; const drv = T && c.seat === 'drive';
    const cc = { drive: k.drive ? { t: R1(k.drive.t), s: R1(k.drive.s), h: k.drive.h ? 1 : 0 } : undefined, mx: R1(k.mx || 0), my: R1(k.my || 0), aim: k.aim !== undefined ? Math.round(k.aim * 100) / 100 : undefined, fire: !!k.fire, ads: !!k.ads, sprint: !!k.sprint, use: !!k.use, dive: !!k.dive, throwDist: k.throwDist ? Math.round(k.throwDist) : undefined };
    Object.assign(cc, this.edges); this.edges = {};
    this.hostConn.send({ t: 'in', c: cc, p: c.state === 'ground' && !c.seat && !c.air ? [Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10] : null, tk: drv ? [Math.round(T.x * 10) / 10, Math.round(T.y * 10) / 10, Math.round(T.a * 1000) / 1000, Math.round(T.vx), Math.round(T.vy), 1] : (this.m && this.m.heist ? this.m.heistTk(c) : null) });
  },
  applySnap(m, s) {
    const w = s.w; m.t = w.t; m.phase = w.ph; m.ship.k = w.sk; m.aliveCount = w.al; m.teamsLeft = w.tl;
    if (m.ship.k < 1) { m.ship.x = lerp(m.ship.ax, m.ship.bx, m.ship.k); m.ship.y = lerp(m.ship.ay, m.ship.by, m.ship.k); }
    const S = m.storm; [S.x, S.y, S.r, S.tx, S.ty, S.tr, S.state, S.phase, S.t] = w.st;
    m.drops = w.dr.map(d => ({ x: d[0], y: d[1], z: d[2] }));
    m.rockets = w.rk.map(r => ({ x: r[0], y: r[1], vx: r[2], vy: r[3], life: 1 }));
    m.nades = w.nd.map(n => ({ x: n[0], y: n[1], z: n[2], type: n[3] || undefined, fuse: 1 }));
    if (w.sta) m.I.stations.forEach((st, i) => st.active = w.sta[i] === '1');
    // characters
    for (const r of s.c) {
      if (!m._cid) { m._cid = new Map(); for (const x of m.chars) m._cid.set(x.id, x); } const c = m._cid.get(r[0]); if (!c) continue;
      const wasAlive = c.alive, wasKn = c.knocked, oldHp = c.hp + c.shield, st = ST_CODES[r[5]], f = r[8];
      const mine = c === this.me;
      c.tx = r[1]; c.ty = r[2]; c.z = r[3];
      if (!mine) { c.taim = r[4] / 100; if (Math.abs(c.x - c.tx) + Math.abs(c.y - c.ty) > 120 || c.state !== st) { c.x = c.tx; c.y = c.ty; } }
      else if (st !== 'ground' || c.state !== 'ground' || (f & 256) || (f & 1024) || c.air || Math.hypot(c.x - c.tx, c.y - c.ty) > (m.road ? 90 : 56) || (f & 2) !== (c.knocked ? 2 : 0)) { if (!(m.road && c.seat)) { c.x = c.tx; c.y = c.ty; } }
      c.air = f & 1024 ? (c.air || { z: c.z }) : null; if (c.air) c.spin = (c.spin || 0) + 0.3;
      c.state = st; c.hp = r[6]; c.shield = r[7]; c.alive = !!(f & 1); c.knocked = !!(f & 2); c.hidden = !!(f & 512);
      if (!mine) { c.moving = !!(f & 4); c.ads = !!(f & 8); c.sprint = !!(f & 16); c.reloadT = f & 32 ? 0.5 : 0; c.useT = f & 64 ? 0.5 : 0; c.lightOn = !!(f & 128); c.moveAng = r[11] / 100; c.sel = r[9];
        const h = r[10]; if (!h) c.inv[c.sel] = null; else { const p = h.split('|'); if (p[0] === 'g') { const att = {}; for (const k of (p[3] || '').split(',')) if (k) att[k] = 1; c.inv[c.sel] = { kind: 'gun', id: p[1], rar: +p[2], att, mag: 1 }; } else c.inv[c.sel] = { kind: 'item', id: p[1], n: 1 }; } }
      c.grabbed = f & 256 ? (c.grabbed || { state: 'hold' }) : null; c.knockHp = r[12]; c.kills = r[13];
      if (c.hp + c.shield < oldHp - 1 && c.alive && st === 'ground') { c.flash = 0.1; for (let i = 0; i < 3; i++) m.spawnParticle(c.x, c.y - 8, { vx: rand(-60, 60), vy: rand(-70, 10), life: 0.3, size: 1, col: '#ff5a6a', grav: 200 }); if (mine) { UI.hurtFlash(); m.shake(0.15); Sound.play('hurt', 0.6); } }
      if (wasAlive && !c.alive) { Sound.play('bigkill', m.vol(c.x, c.y)); for (let i = 0; i < 20; i++) { const a = rand(TAU); m.spawnParticle(c.x, c.y - 8, { vx: Math.cos(a) * rand(30, 140), vy: Math.sin(a) * rand(30, 140), life: rand(0.4, 1), size: randi(1, 2), col: pick([c.look.skin.suit, '#fff', '#ff5a6a']), grav: 120 }); } }
      if (!wasKn && c.knocked) Sound.play('down', m.vol(c.x, c.y));
    }
    // my own astronaut: inventory and timers come from the host
    const me = this.me, o = s.me; if (me && o) { me.inv = o.inv; me.ammo = o.ammo; me.pouch = o.pouch; me.cards = o.cards.map(id => m.chars.find(x => x.id === id)).filter(Boolean); me.stamina = o.st; me.reloadT = o.rt; me.reloadDur = o.rd; me.useT = o.ut; me.useDur = o.ud || 1; me.useItem = o.ui ? { id: o.ui } : null; me.dmg = o.dmg; if (me.sel !== o.sel && !this.selT) me.sel = o.sel; me.grabbed = o.gs ? { state: o.gs } : null; }
    if (this.selT) this.selT--;
    if (m.night) this.applyNight(m, w);
    if (m.sector && w.ob) this.applySector(m, w.ob);
    if (m.road && w.rd) m.applyRoad(w.rd);
    if (m.heist && w.hs) m.applyHeist(w.hs);
    if (m.fac && w.fx) m.applyFac(w.fx);
    for (const e of s.ev || []) this.applyEv(m, e);
  },
  applyNight(m, w) {
    m.flares = (w.fl || []).map(f => ({ x: f[0], y: f[1], life: f[2] })); m.decoys = (w.dc || []).map(d => ({ x: d[0], y: d[1], life: d[2], tick: 1 })); m.monsterHUD = w.mh || '';
    if (w.met) { const [tx, ty, sx, sy, k, hit] = w.met; if (!m.meteor) { m.meteor = { tx, ty, sx, sy, k, hit: false, t0: m.t }; Sound.play('meteor_in', 0.9); } m.meteor.k = k; if (hit && !m.meteor.hit) { m.meteor.k = 1; m.meteorImpact(); } }
    const W = w.mon;
    if (!W) { m.monster = null; return; }
    let M = m.monster; if (!M) { M = m.monster = new Fleshweaver(m, W.x, W.y); M.seed = W.sd; M.cx = W.x; M.cy = W.y; }
    M.cx = W.x; M.cy = W.y; M.vx = W.vx; M.vy = W.vy; if (M.state !== W.s) { M.st = 0; if (W.s === 'reform' || W.s === 'emerge' || (M.state === 'vent' && W.s !== 'vent')) { M.x = W.x; M.y = W.y; } } M.state = W.s; M.mass = W.ms; M.mouthA = W.ma; M.gape = W.gp; if (W.f) M.flash = 0.06; M.stagger = W.sg; M.lastHit = m.t - W.lh; M.enraged = !!W.en;
    M.tgt = W.tg ? m.chars.find(c => c.id === W.tg) : null;
    if (W.g) { const v = m.chars.find(c => c.id === W.g[4]); M.grab = M.grab || { ph: rand(TAU), mon: M }; Object.assign(M.grab, { x: W.g[0], y: W.g[1], state: W.g[2], wrap: W.g[3], victim: v || M.grab.victim }); } else M.grab = null;
    if (W.ch) { M.chunks = W.ch.map((c, i) => Object.assign(M.chunks[i] || { ph: rand(TAU) }, { x: c[0], y: c[1], r: c[2] })); } else M.chunks = [];
    M.reformAt = m.t + W.ra; M.ambAnim = W.am ? { kind: W.am[0], t: W.am[1] } : null;
  },
  applySector(m, b) {
    const o = m.obj; o.power.read = !!b.pr; o.power.step = b.ps; o.power.boxes.forEach((x, i) => x.on = b.pb[i] === '1'); o.comms.prog = b.cp; o.fuel.prog = b.fp;
    const was = m.objCount(); o.power.done = !!(b.d & 1); o.comms.done = !!(b.d & 2); o.keys.done = !!(b.d & 4); o.fuel.done = !!(b.d & 8);
    o.keys.got = b.kg; o.keys.cards.forEach((c, i) => c.taken = b.kc[i] === '1');
    if (b.ko && !o.keys.open) { o.keys.open = true; for (const bar of o.keys.gate.bars) { bar.open = true; bar.solid = 0; } m.I.buildPropGrid(); }
    o.ext.called = !!b.ec; o.ext.eta = b.eta; o.ext.landed = !!b.el; o.ext.shipZ = b.ez; if (b.pw && !m.powerOn) { m.powerOn = true; m.I.lights.forEach(l => { if (l.flick) l.flick = 0; }); }
    if (m.objCount() > was) Sound.play('win', 0.4);
  },
  applyEv(m, e) {
    switch (e.t) {
      case 'sh': { const c = m.chars.find(x => x.id === e.o); const G = GUNS[e.g]; if (!G) break;
        for (const b of e.b) m.bullets.push({ x: b[0], y: b[1], px: b[0], py: b[1], vx: b[2], vy: b[3], life: b[4], size: b[5], col: G.col, vis: true });
        if (c && c !== this.me) { c.recoil = 1; c.flash = 0.05; c.lastShot = m.t; }
        const b0 = e.b[0]; if (b0) { const v = m.vol(b0[0], b0[1]); if (v > 0.02 && !(c === this.me)) Sound.play(G.snd, v * (e.q ? 0.55 : 1) * 0.7); m.spawnParticle(b0[0], b0[1], { life: 0.06, size: G.count > 1 ? 16 : 10, col: G.col, glow: 1, type: 'flash' }); m.light(b0[0], b0[1], G.count > 1 ? 90 : 60, G.col, 0.07); if (e.g === 'lance') m.beams.push({ x: b0[0], y: b0[1], a: Math.atan2(b0[3], b0[2]), life: 0.12, col: G.col }); }
        break; }
      case 'ex': m.explode(e.x, e.y, e.r, 0, null); break;
      case 'la': { const a = e.a; const it = { uid: a[0], kind: a[1], id: a[2], x: a[7], y: a[8], vx: a[9], vy: a[10], seed: rand(100) }; if (a[3] !== null) it.rar = a[3]; if (a[4] !== null) it.n = a[4]; if (a[5] !== null) it.mag = a[5]; if (a[6]) it.att = a[6]; if (a[11]) { it.owner = m.chars.find(c => c.id === a[11]); it.teamCol = a[12]; it.life = a[13]; }
        if (it.kind === 'card' && !it.owner) break; m.loot.push(it); m.gridAdd(it); break; }
      case 'lt': { const it = m.lootByUid(e.u); if (it && !it.taken) m.takeLoot(it); break; }
      case 'po': { const p = m.pods[e.i]; if (p && !p.open) { p.open = true; Sound.play('artifact', m.vol(p.x, p.y) * 0.8); for (let i = 0; i < 14; i++) m.spawnParticle(p.x, p.y - 8, { vx: rand(-60, 60), vy: rand(-90, -10), life: 0.7, size: 1, col: '#ffd04a', glow: 1, grav: 120 }); } break; }
      case 'bo': { const b = m.boxes[e.i]; if (b && !b.open) { b.open = true; Sound.play('reload', m.vol(b.x, b.y)); } break; }
      case 'pa': m.pods.push({ x: e.x, y: e.y, open: false, rich: 3, supply: true }); break;
      case 'sd': m.hearAt(e.n, e.x, e.y, e.r, e.v, e.c); break;
      case 'fd': m.feedMsg(e.h); break;
      case 'ui': try { UI[e.f].apply(UI, e.a || []); } catch (er) { } break;
      case 'tx': m.text(e.x, e.y, e.s, e.c, e.b); m.hitmark = 0.15; Sound.play('hit', 0.5); break;
      case 'sp': m.splat(e.x, e.y, e.c, e.n); break;
      case 'md': { const mb = m._mid && m._mid.get(e.i); if (mb) { if (!e.q) m.mobDeathFx(mb); mb.alive = false; m._mid.delete(e.i); m.mobs = m.mobs.filter(x => x.alive); } break; }
      case 'th': m.shake(e.s, m.truck.x, m.truck.y); m.truck.flash = 0.08; Sound.play('thump', m.vol(m.truck.x, m.truck.y) * 0.8); break;
      case 'rp': { const p = m.I.props[e.i]; if (p) { if (e.o) p.open = true; if (e.s !== undefined) p.salv = e.s; } break; }
      case 'rb': m.rs.big = { title: e.a[0], sub: e.a[1], icon: e.a[2], t: e.a[3], max: e.a[3] }; break;
      case 'rc': Sound.play('call', 0.9); break;
      case 'rw': m.rs.fade = 1.8; Sound.play('revive', 0.8); break;
      case 'cmc': if (typeof CustomMode !== 'undefined') CustomMode.coreFx(m, e.x, e.y); break;
      case 'fs+': { const a = e.s; if (!m.fsById.get(a[0])) m.facAddStruct(a[1], a[2], a[3], a[4], a[5] / 100, a[0]); break; }
      case 'fs-': { const s = m.fsById.get(e.i); if (s) m.facKillStruct(s); break; }
      case 'fsy': { const s = m.fsById.get(e.i); if (s) s.type = e.y; break; }
      case 'fsf': { for (const s of m.fsl) if (s.fac === e.a) s.fac = e.b; break; }
      case 'fcr': { const c = e.c; if (!m.crates.some(x => x.id === c[0])) m.crates.push({ id: c[0], x: c[1], y: c[2], z: 260, fac: c[3], open: false, landed: false }); break; }
      case 'fco': { const cr = m.crates.find(x => x.id === e.i); if (cr) { cr.open = true; Sound.play('reload', m.vol(cr.x, cr.y)); } break; }
      case 'frl': { const c = m.chars.find(x => x.id === e.i); if (c) c.role = e.r; break; }
      case 'frc': m.facRoleCard(e.r); break;
      case 'fui': { const s = m.fsById.get(e.s); if (s) m.facOpenUI(e.k, s); break; }
      case 'fiv': FacUI.invite(e); break;
      case 'fsh': { const a = e.a; m.shells.push({ x: a[0], y: a[1], sx: a[0], sy: a[1], tx: a[2], ty: a[3], t: 0, T: a[4] / 100 }); Sound.play('rocket', m.vol(a[0], a[1])); break; }
      case 'frs': { const c = m.chars.find(x => x.id === e.i); if (c) { c.respT = 0; } break; }
      case 'fad': { const a = m.animals.find(x => x.id === e.i); if (a) { a.alive = false; a.deadT = 0; Sound.play('splat', m.vol(a.x, a.y)); } break; }
      case 'hbg': m.hs.big = { title: e.a[0], sub: e.a[1], icon: e.a[2], t: e.a[3], max: e.a[3] }; break;
      case 'hl': Sound.play('lift', 1); break;
      case 'hac': { const p = m.I.props[e.i]; if (p) p.cd = e.cd; Sound.play('reload', m.vol(p.x, p.y)); break; }
      case 'hrs': m.hs.fade = 1.8; m.I.spec.pillars.forEach(p => { p.hp = 1; p.solid = 11; }); break;
      case 'hb': { const b = e.b; m.bullets.push({ x: b[0], y: b[1], px: b[0], py: b[1], vx: b[2], vy: b[3], dmg: 0, life: 0.9, col: b[4], size: 1, owner: {}, mob: 1 }); Sound.play('rifle', m.vol(b[0], b[1]) * 0.5); break; }
      case 'wp': { const p = m.I.spec.pillars[e.i]; if (p) { p.hp = 0; p.solid = 0; m.shake(0.8, p.x, p.y); Sound.play('crack', 1); Sound.play('boom', 0.8); for (let k = 0; k < 30; k++) m.spawnParticle(p.x + rand(-10, 10), p.y - rand(0, 40), { vx: rand(-120, 120), vy: rand(-140, 20), life: rand(0.5, 1.2), size: randi(1, 3), col: pick(['#4a4654', '#5a5664', '#2a2834']), grav: 260 }); } break; }
      case 'sd2': { const d = m.sp && m.sp.debris.find(x => x.id === e.i); if (d && !d.dead) { d.dead = true; const p = m.debrisPos(d); m.spaceFx(p.x, p.y, d.rock ? '#8a7a6a' : '#8a8e9a', 18); Sound.play('crack', 0.6); } break; }
      case 'sdd': { const d = m.sp && m.sp.drones.find(x => x.id === e.i); if (d && !d.dead) { d.dead = true; const p = m.dronePos(d); m.spaceFx(p.x, p.y, '#ff6a2a', 30); Sound.play('boom', 0.8); } break; }
      case 'sbl': { if (m.sp) m.sp.bullets.push({ x: e.b[0], y: e.b[1], vx: e.b[2], vy: e.b[3], life: 0.9 }); Sound.play('rifle', 0.3); break; }
      case 'rk': Sound.play('thump', 0.8); setTimeout(() => Sound.play('door', 1), 900); break;
    }
  }
};

/* ---------------- the client's side of a match ---------------- */
Match.prototype.lootByUid = function (u) { if (!this._lu || this._luN !== this.loot.length) { this._lu = new Map(); for (const it of this.loot) this._lu.set(it.uid, it); this._luN = this.loot.length; } return this._lu.get(u); };
Match.prototype.nev = function (e) { if (Net.role === 'host' && Net.m === this) Net.ev(e); };
Match.prototype.lootEv = function (it) {
  if (!(Net.role === 'host' && Net.m === this)) return;
  Net.ev({ t: 'la', a: [it.uid, it.kind, it.id || null, it.rar !== undefined ? it.rar : null, it.n !== undefined ? it.n : null, it.mag !== undefined ? it.mag : null, it.att || null, Math.round(it.x), Math.round(it.y), Math.round(it.vx || 0), Math.round(it.vy || 0), it.owner ? it.owner.id : 0, it.teamCol || '', it.life ? Math.round(it.life) : 0] });
};
// tell one character's player something (banner, toast, hurt flash)
Match.prototype.tell = function (c, f, args) { if (!c) return; if (c.isPlayer && !this.attract) { try { UI[f].apply(UI, args); } catch (e) { } } else if (c.remote && Net.role === 'host') Net.evTo(c, { t: 'ui', f, a: args }); };
Match.prototype.tellAll = function (f, args) { if (!this.attract) { try { UI[f].apply(UI, args); } catch (e) { } } this.nev({ t: 'ui', f, a: args }); };
Match.prototype.clientUpdate = function (dt) {
  const me = Net.me; this.t += dt; this.updateFx(dt);
  // loot thrown on the ground still slides
  for (const it of this.loot) { if (it.taken) continue; if (it.vx || it.vy) { const nx = it.x + it.vx * dt, ny = it.y + it.vy * dt; if (!this.I.solid(nx, ny)) { this.gridDel(it); it.x = nx; it.y = ny; this.gridAdd(it); } it.vx *= Math.exp(-dt * 5); it.vy *= Math.exp(-dt * 5); if (Math.abs(it.vx) + Math.abs(it.vy) < 3) { it.vx = 0; it.vy = 0; } } if (it.kind === 'card') { it.life -= dt; if (it.owner && it.owner.alive) this.takeLoot(it); } }
  // shots fly (they only look real here: hits are decided by the host)
  for (const b of this.bullets) { b.px = b.x; b.py = b.y; b.life -= dt; const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 5)); for (let s = 0; s < steps && b.life > 0; s++) { b.x += b.vx * dt / steps; b.y += b.vy * dt / steps; if (this.shotBlocked(b.x, b.y)) { b.life = 0; for (let i = 0; i < 3; i++) this.spawnParticle(b.x, b.y, { vx: rand(-80, 80), vy: rand(-80, 80), life: 0.2, size: 1, col: b.col, glow: 1, type: 'spark', drag: 4 }); } } }
  this.bullets = this.bullets.filter(b => b.life > 0);
  if (Math.random() < 0.02) this.loot = this.loot.filter(i => !i.taken);
  for (const r of this.rockets) { r.x += r.vx * dt; r.y += r.vy * dt; if (Math.random() < 0.6) this.spawnParticle(r.x, r.y, { vx: rand(-10, 10), vy: rand(-10, 10), life: 0.5, size: 2, col: '#8a8090', type: 'smoke', drag: 2 }); }
  // me: move on my own screen, send what I'm doing to the host
  if (me) {
    me.fireCd -= dt; me.flash -= dt; me.recoil = Math.max(0, me.recoil - dt * 9); me.iframe = (me.iframe || 0) - dt; if (me.bubble) { me.bubble.t -= dt; if (me.bubble.t <= 0) me.bubble = null; }
    const k = me.alive ? (this.fac ? FacCtl.read(me, this, dt) : this.heist ? HeistCtl.read(me, this, dt) : PlayerCtl.read(me, this, dt)) : {};
    const hsp = this.heist && this.hs && ['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(this.hs.stage);
    if (me.alive && me.state === 'ground' && !hsp) {
      if (!me.grabbed && !(this.heist && (this.hs.stage === 'bossintro' || this.hs.stage === 'lift')) && !(this.road && (me.seat || me.air || this.rs.stage === 'cut' || this.rs.stage === 'end'))) { this.I.mover = me; this.moveChar(me, k, dt); this.I.mover = null; }
      if (k.aim !== undefined) me.aim = k.aim;
      if (k.slot !== undefined && k.slot >= 0 && k.slot < 5 && me.inv[k.slot] !== undefined) { me.sel = k.slot; Net.selT = 6; me.lightDip = 0.4; }
      if (k.toggleLight) { me.lightOn = !me.lightOn; Sound.play('lighton', 0.7); }
      if (k.fire && me.inv[me.sel] && me.inv[me.sel].kind === 'gun' && me.fireCd <= 0 && me.reloadT <= 0 && me.inv[me.sel].mag > 0) { const G = GUNS[me.inv[me.sel].id]; if (G.auto || k.firePressed) { me.fireCd = G.rate; me.recoil = 1; const st = gunStats(me.inv[me.sel]); Sound.play(G.snd, st.quiet ? 0.55 : 1); this.cam.kx -= Math.cos(me.aim) * st.kick; this.cam.ky -= Math.sin(me.aim) * st.kick; this.shake(G.shake * 0.5); } }
      const tgt = this.interactables(me); me.near = tgt;
      if (tgt && k.use && tgt.type !== 'loot' && tgt.hold < 50) { if (!me.act || me.act.type !== tgt.type) me.act = Object.assign({ prog: 0 }, tgt); me.act.prog = Math.min(1, me.act.prog + dt / tgt.hold); } else if (me.act) { me.act.prog = Math.max(0, me.act.prog - dt * 3); if (me.act.prog <= 0) me.act = null; }
    } else { me.near = null; me.act = null; }
    if (me.alive) Net.sendInput(k, me, dt);
    if (this.road) this.roadClient(dt, k);
    if (this.heist) this.heistClient(dt, k);
    if (this.fac) this.facClient(dt, k);
  }
  // everyone else glides towards where the host says they are
  const kk = 1 - Math.exp(-dt * 14);
  for (const c of this.chars) {
    if (c === me && c.state === 'ground' && c.alive && !(this.road && (c.air || c.seat)) && !(this.heist && this.hs && ['intro1', 'vote', 'intro2', 'flight', 'outro'].includes(this.hs.stage))) continue;
    if (this.road && c.seat) continue;
    if (c.tx === undefined) continue; const ox = c.x, oy = c.y; c.x += (c.tx - c.x) * kk; c.y += (c.ty - c.y) * kk; if (c.taim !== undefined) c.aim = lerpAng(c.aim, c.taim, kk);
    c.flash -= dt; c.recoil = Math.max(0, c.recoil - dt * 9); if (c.bubble) { c.bubble.t -= dt; if (c.bubble.t <= 0) c.bubble = null; }
    const sp = Math.hypot(c.x - ox, c.y - oy) / Math.max(dt, 1e-3); if (c.moving && sp > 3) c.phase += dt * (6 + sp * 0.09);
    if (c.state === 'fall' && Math.random() < 0.6) { const cols = (c.look.trail || COS.t_vapor).cols; this.spawnParticle(c.x + rand(-2, 2), c.y - 10 - c.z * 0.12, { vx: 0, vy: 0, life: 0.9, size: 2, col: pick(cols), type: 'smoke', drag: 1.5 }); }
  }
  // the monster: position from the host, its tentacles animate here
  const M = this.monster; if (M) { if (M.cx !== undefined) { M.x += (M.cx - M.x) * kk; M.y += (M.cy - M.y) * kk; } M.st += dt; M.ph += dt; M.flash -= dt; M.maulT -= dt; if (M.ambAnim) { M.ambAnim.t -= dt; if (M.ambAnim.t <= 0) M.ambAnim = null; } if (M.state !== 'vent') M.animate(dt); for (const ch of M.chunks) ch.ph += dt * 14; }
  for (const f of this.flares || []) f.life -= dt;
  if (this.meteor && !this.meteor.hit) this.meteor.k = Math.min(1, this.meteor.k + dt / NIGHT.meteorFall);
  if (this.quake > 0) { this.quake -= dt; this.cam.trauma = Math.max(this.cam.trauma, 0.75); }
  for (const q of this.cues || []) q.t -= dt; if (this.cues) this.cues = this.cues.filter(q => q.t > 0);
  // spectate a teammate once I'm out
  if (me && !me.alive) { if (!this.focus || !this.focus.alive || this.focus === me) { const mate = me.team.members.find(x => x.alive) || this.chars.find(x => x.alive); this.focus = mate || me; } } else this.focus = me;
  this.frame = (this.frame || 0) + 1;
  this.updateCamera(dt);
};
