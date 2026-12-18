'use strict';
/* ===================== VOIDCREW ROYALE — online: who's online, parties & invites =====================
   Same setup as Stickman Royale: no game server. Players find each other through PeerJS (free public broker)
   and connect peer-to-peer with WebRTC. When a direct path is blocked (school / mobile networks) the data goes
   through a relay: your Cloudflare TURN Worker hands out short-lived relay passwords (see CF_TURN_URL).
   Works from CrazyGames, your own site, and a downloaded .html file.
   `?net=local` swaps in a same-browser transport (BroadcastChannel) for testing several tabs offline.          */
const NET_VER = 'vc6'; // bump when online messages change: different versions never meet
const ICE_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:free.expressturn.com:3478' },
  { urls: ['turn:free.expressturn.com:3478?transport=udp', 'turn:free.expressturn.com:3478?transport=tcp'], username: '000000002111948328', credential: 'Cb00NtYH1cjpqZULDIFaePBO2PI=' }, // ExpressTURN free plan (backup)
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }
];
// your Cloudflare relay Worker (shared with Stickman Royale): asked for fresh relay passwords when the game starts
const CF_TURN_URL = 'https://stickman-turn.romancooperalexa.workers.dev/';
const CFTurn = {
  ok: false,
  async load() {
    if (!CF_TURN_URL || !window.fetch) return;
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 3000);
      const r = await fetch(CF_TURN_URL, { signal: ctl.signal, cache: 'no-store' }); clearTimeout(tm);
      if (!r.ok) return; const j = await r.json(), list = (j && j.iceServers ? [].concat(j.iceServers) : []).filter(x => x && x.urls); if (!list.length) return;
      const old = ICE_SERVERS.filter(x => !String(x.urls).includes('peerjs.com') && !String(x.urls).includes('cloudflare.com'));
      ICE_SERVERS.length = 0; ICE_SERVERS.push(...list, ...old); this.ok = true;
    } catch (e) { }
  }
};

/* ---------------- transport ---------------- */
const NET_CHUNK = 12000;
const IO = {
  kind: /[?&]net=local/.test(location.search) ? 'local' : 'peer', peerReady: null,
  loadPeer() {
    if (window.Peer) return Promise.resolve(true);
    if (!this.peerReady) this.peerReady = new Promise(res => {
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
      s.onload = () => res(!!window.Peer); s.onerror = () => res(false); document.head.appendChild(s); setTimeout(() => res(!!window.Peer), 9000);
    });
    return this.peerReady;
  },
  // claim an id: resolves to an endpoint, 'taken', or null (no connection)
  open(id) { return this.kind === 'local' ? LocalIO.open(id) : this.openPeer(id); },
  async openPeer(id) {
    if (!await this.loadPeer()) return null;
    return new Promise(res => {
      let done = false; const p = new window.Peer(id, { debug: 0, config: { iceServers: ICE_SERVERS, sdpSemantics: 'unified-plan' } });
      const ep = { id, p, cbs: [], pend: new Map(), why: new Map(), onConn(cb) { this.cbs.push(cb); }, destroy() { try { p.destroy(); } catch (e) { } } };
      p.on('open', () => { if (!done) { done = true; res(ep); } });
      p.on('connection', c => c.on('open', () => { const w = wrapConn(c); for (const cb of ep.cbs) cb(w); }));
      p.on('error', e => {
        if (!done) { done = true; try { p.destroy(); } catch (x) { } res(e.type === 'unavailable-id' ? 'taken' : null); return; }
        if (e.type === 'peer-unavailable') for (const [k, f] of ep.pend) if (String(e.message || '').includes(k)) { ep.why.set(k, 'missing'); f(null); ep.pend.delete(k); }
      });
      p.on('disconnected', () => { try { p.reconnect(); } catch (e) { } });
      ep.connect = (to, ms = 10000) => new Promise(r2 => {
        ep.why.delete(to); let ok = false; const c = p.connect(to, { serialization: 'json', reliable: true });
        const fin = v => { if (ok) return; ok = true; ep.pend.delete(to); r2(v); };
        ep.pend.set(to, v => { try { c.close(); } catch (e) { } fin(v); });
        c.on('open', () => fin(wrapConn(c))); c.on('error', () => { if (!ep.why.has(to)) ep.why.set(to, 'error'); fin(null); });
        setTimeout(() => { if (!ok) { if (!ep.why.has(to)) ep.why.set(to, 'timeout'); try { c.close(); } catch (e) { } fin(null); } }, ms);
      });
      setTimeout(() => { if (!done) { done = true; try { p.destroy(); } catch (e) { } res(null); } }, 9000);
    });
  }
};
// PeerJS refuses single JSON messages over ~16KB: big ones go out in pieces
function wrapConn(c) {
  let seq = 0; const parts = new Map();
  const w = { peer: c.peer, open: true, fns: [], cls: [],
    send(o) { if (!this.open) return; try { const s = JSON.stringify(o); if (s.length <= NET_CHUNK) { c.send(o); return; } const id = ++seq, n = Math.ceil(s.length / NET_CHUNK); for (let i = 0; i < n; i++) c.send({ t: '~', id, i, n, s: s.slice(i * NET_CHUNK, (i + 1) * NET_CHUNK) }); } catch (e) { } },
    on(f) { this.fns.push(f); }, onClose(f) { this.cls.push(f); }, close() { try { c.close(); } catch (e) { } gone(); },
    busy() { const dc = c.dataChannel; return !!(dc && dc.bufferedAmount > 64000); } };
  const gone = () => { if (!w.open) return; w.open = false; for (const f of w.cls) try { f(); } catch (e) { } };
  c.on('data', d => {
    if (d && d.t === '~') { let p = parts.get(d.id); if (!p) { p = { got: 0, s: new Array(d.n) }; parts.set(d.id, p); } if (p.s[d.i] === undefined) { p.s[d.i] = d.s; p.got++; } if (p.got < d.n) return; parts.delete(d.id); let m; try { m = JSON.parse(p.s.join('')); } catch (e) { return; } for (const f of w.fns) f(m); return; }
    for (const f of w.fns) f(d);
  });
  c.on('close', gone);
  c.on('error', () => { const dc = c.dataChannel; if (!c.open || (dc && (dc.readyState === 'closed' || dc.readyState === 'closing'))) gone(); });
  const pc = c.peerConnection; if (pc && pc.addEventListener) pc.addEventListener('iceconnectionstatechange', () => { if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') gone(); });
  return w;
}
// same-browser transport for tests (several tabs, one BroadcastChannel)
const LocalIO = {
  bc: null, owned: new Map(), conns: new Map(), claims: new Map(), pendAcc: new Map(),
  chan() { if (this.bc) return this.bc; this.bc = new BroadcastChannel('voidcrew-net'); this.bc.onmessage = e => this.recv(e.data); addEventListener('beforeunload', () => { for (const id of this.owned.keys()) this.bc.postMessage({ t: 'gone', id }); }); return this.bc; },
  recv(m) {
    if (m.t === 'claim') { if (this.owned.has(m.id)) this.bc.postMessage({ t: 'taken', id: m.id, n: m.n }); }
    else if (m.t === 'taken') { const c = this.claims.get(m.n); if (c) c.taken = true; }
    else if (m.t === 'conn') { const ep = this.owned.get(m.to); if (!ep) return; const w = this.mk(m.cid, m.from, 'b'); for (const cb of ep.cbs) cb(w); this.bc.postMessage({ t: 'acc', cid: m.cid }); }
    else if (m.t === 'acc') { const f = this.pendAcc.get(m.cid); if (f) { this.pendAcc.delete(m.cid); f(); } }
    else if (m.t === 'msg') { const w = this.conns.get(m.cid); if (w && w.open && m.from !== w.side) for (const f of w.fns) f(m.d); }
    else if (m.t === 'close') { const w = this.conns.get(m.cid); if (w && w.open) { w.open = false; for (const f of w.cls) f(); } }
    else if (m.t === 'gone') { for (const w of this.conns.values()) if (w.peer === m.id && w.open) { w.open = false; for (const f of w.cls) f(); } }
  },
  mk(cid, peer, side) { const L = this, w = { peer, cid, side, open: true, fns: [], cls: [], send(o) { if (this.open) L.bc.postMessage({ t: 'msg', cid, from: side, d: o }); }, busy() { return false; }, on(f) { this.fns.push(f); }, onClose(f) { this.cls.push(f); }, close() { if (!this.open) return; this.open = false; L.bc.postMessage({ t: 'close', cid }); for (const f of this.cls) f(); } }; this.conns.set(cid, w); return w; },
  open(id) {
    this.chan();
    return new Promise(res => {
      const n = Math.random().toString(36).slice(2), c = { taken: false }; this.claims.set(n, c); this.bc.postMessage({ t: 'claim', id, n });
      setTimeout(() => { this.claims.delete(n); if (c.taken || this.owned.has(id)) { res('taken'); return; }
        const L = this, ep = { id, cbs: [], why: new Map(), onConn(cb) { this.cbs.push(cb); }, destroy() { L.owned.delete(id); L.bc.postMessage({ t: 'gone', id }); }, connect(to, ms) { return L.connect(to, id, ms || 1200).then(w => { if (!w) ep.why.set(to, 'missing'); return w; }); } };
        this.owned.set(id, ep); res(ep); }, 250);
    });
  },
  connect(to, from, ms) { return new Promise(res => { const cid = Math.random().toString(36).slice(2); const t = setTimeout(() => { this.pendAcc.delete(cid); res(null); }, ms); this.pendAcc.set(cid, () => { clearTimeout(t); res(this.mk(cid, to, 'a')); }); this.bc.postMessage({ t: 'conn', to, from, cid }); }); }
};

/* ---------------- you, who's online, invites & the party ---------------- */
const pidOf = code => `voidcrew-${NET_VER}-p-${code}`;
const DIR_ID = `voidcrew-${NET_VER}-dir`, PARTY_MAX = 8;
const Party = {
  code: null, members: [], leader: null, status: 'offline', ep: null, conns: new Map(), invites: [], list: [],
  me() { const d = Save.data; return { code: this.code, name: d.name, eq: d.eq, level: d.level }; },
  isLeader() { return !this.leader || this.leader === this.code; },
  inParty() { return this.members.length > 1; },
  online() { return this.status === 'online'; },
  othersOnline() { return Math.max(0, this.list.filter(e => e.code !== this.code).length); },
  init() {
    const d = Save.data; if (!d.pcode) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; d.pcode = Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join(''); Save.save(); }
    this.code = d.pcode; this.members = [this.me()]; this.leader = this.code;
    if (!this.started) { this.started = true; CFTurn.load(); setTimeout(() => this.start(), 300); addEventListener('pagehide', () => { try { this.leave(true); Dir.stop(); if (this.ep) this.ep.destroy(); } catch (e) { } }); }
  },
  async start() {
    if (this.status !== 'offline') return; this.status = 'connecting'; this.changed();
    let ep = await IO.open(pidOf(this.code));
    if (ep === 'taken') { // this game is open twice (two tabs): the second copy gets its own id for this session
      this.code = this.code.slice(0, 4) + Math.random().toString(36).slice(2, 4).toUpperCase(); this.members = [this.me()]; this.leader = this.code; ep = await IO.open(pidOf(this.code));
    }
    if (!ep || ep === 'taken') { this.status = 'offline'; this.changed(); setTimeout(() => this.start(), 20000); return; }
    this.ep = ep; this.status = 'online'; this.changed();
    ep.onConn(c => c.on(m => this.recv(c, m)));
    Dir.start();
  },
  // ---- messages between players ----
  recv(c, m) {
    if (!m || !m.t) return;
    if (m.t === 'inv' && m.ver === NET_VER) { // someone invited you
      if (this.invites.some(i => i.code === m.from.code)) return;
      this.invites.push({ code: m.from.code, name: String(m.from.name).slice(0, 16), t: Date.now() }); Sound.play('ui'); this.changed(); UI.inviteCard && UI.inviteCard();
    }
    else if (m.t === 'pjoin') { // a player accepted my invite
      if (!this.isLeader() || this.members.length >= PARTY_MAX || m.ver !== NET_VER) { c.send({ t: 'pno', why: m.ver !== NET_VER ? 'ver' : 'full' }); return; }
      const mem = Object.assign({}, m.me, { name: String(m.me.name).slice(0, 16) }); this.members = this.members.filter(x => x.code !== mem.code).concat(mem); this.conns.set(mem.code, c);
      c.onClose(() => { if (this.conns.get(mem.code) === c) { this.conns.delete(mem.code); this.members = this.members.filter(x => x.code !== mem.code); this.broadcast(); this.changed(); if (!(Game.match && Game.match.net)) UI.toast(mem.name + ' left the party', '#ffb347'); } });
      c.send({ t: 'pok' }); this.broadcast(); this.changed(); UI.toast(mem.name + ' joined your party!', '#5aff8a'); Sound.play('buy', 0.6);
    }
    else if (m.t === 'pleave') { const code = m.code; this.members = this.members.filter(x => x.code !== code); this.conns.delete(code); this.broadcast(); this.changed(); }
    else if (Net.role === 'host' && Net.hostRecvConn(c, m)) { }
    else if (m.t === 'pname') { const mm = this.members.find(x => x.code === m.code); if (mm) { mm.name = String(m.name).slice(0, 16); mm.eq = m.eq || mm.eq; this.broadcast(); this.changed(); } }
  },
  async invite(code) {
    if (!this.ep) { UI.toast('Not connected yet — try again in a moment', '#ffb347'); return; }
    if (!this.isLeader()) { UI.toast('Only the party leader can invite', '#ffb347'); return; }
    if (this.members.length >= PARTY_MAX) { UI.toast('Your party is full', '#ffb347'); return; }
    const c = await this.ep.connect(pidOf(code), 8000);
    if (!c) { UI.toast("Couldn't reach that player", '#ff4a6a'); return; }
    c.send({ t: 'inv', from: this.me(), ver: NET_VER }); UI.toast('Invite sent!', '#5aff8a'); setTimeout(() => c.close(), 1500);
  },
  async accept(code) {
    this.invites = this.invites.filter(i => i.code !== code); this.changed();
    if (Game.mode !== 'menu') { UI.toast('Finish your match first', '#ffb347'); return; }
    this.leave(true);
    const c = await this.ep.connect(pidOf(code), 10000);
    if (!c) { UI.toast("Couldn't reach their game — ask them to invite you again", '#ff4a6a'); return; }
    let done = false;
    c.on(m => {
      if (m.t === 'pok') { done = true; this.leaderConn = c; this.leader = code; UI.toast('You joined the party! The leader picks the mode.', '#5aff8a'); this.changed(); }
      else if (m.t === 'pno') { done = true; UI.toast(m.why === 'ver' ? 'They have a different version of the game — get the same file' : 'That party is full', '#ff4a6a'); c.close(); }
      else if (m.t === 'party') { this.members = m.members; this.leader = m.leader; this.mode = m.mode; this.changed(); }
      else if (m.t === 'kick') { c.close(); UI.toast('You were removed from the party', '#ffb347'); }
      else if (m.t === 'start') { Net.clientStartFromParty(c, m); }
      else if (Net.role === 'client' && Net.hostConn === c) Net.clientRecv(m);
    });
    c.onClose(() => { if (this.leaderConn === c) { this.leaderConn = null; this.reset(); if (Net.role === 'client' && Net.hostConn === c) Net.hostGone(); else UI.toast('The party ended', '#ffb347'); } });
    c.send({ t: 'pjoin', me: this.me(), ver: NET_VER });
    setTimeout(() => { if (!done) { UI.toast('No answer from the party leader', '#ff4a6a'); c.close(); } }, 6000);
  },
  decline(code) { this.invites = this.invites.filter(i => i.code !== code); this.changed(); },
  kick(code) { const c = this.conns.get(code); if (c) { c.send({ t: 'kick' }); setTimeout(() => c.close(), 300); } this.members = this.members.filter(x => x.code !== code); this.conns.delete(code); this.broadcast(); this.changed(); },
  leave(quiet) {
    if (this.leaderConn) { try { this.leaderConn.send({ t: 'pleave', code: this.code }); } catch (e) { } const c = this.leaderConn; this.leaderConn = null; setTimeout(() => c.close(), 200); }
    if (this.isLeader()) for (const c of this.conns.values()) { try { c.send({ t: 'kick' }); } catch (e) { } setTimeout(() => c.close(), 200); }
    this.conns.clear(); this.reset(); if (!quiet) UI.toast('You left the party', '#ffb347');
  },
  reset() { this.members = [this.me()]; this.leader = this.code; this.changed(); },
  broadcast() { const m = { t: 'party', members: this.members.map(x => ({ code: x.code, name: x.name, eq: x.eq, level: x.level })), leader: this.code, mode: Save.data.lastGame + ':' + Save.data.lastMode }; for (const c of this.conns.values()) c.send(m); },
  rename() { const me = this.members.find(x => x.code === this.code); if (me) me.name = Save.data.name; if (this.leaderConn) this.leaderConn.send({ t: 'pname', code: this.code, name: Save.data.name, eq: Save.data.eq }); else this.broadcast(); Dir.sendHere(); this.changed(); },
  setMode() { if (this.isLeader()) this.broadcast(); },
  inviteLink() { try { return location.href.split('#')[0]; } catch (e) { return ''; } },
  showInviteButton() { },
  changed() { if (typeof Game !== 'undefined' && Game.renderParty) Game.renderParty(); if (typeof Game !== 'undefined' && Game.partyOpen) Game.renderPartyPanel(); }
};

/* "Who's online": the first player online hosts a small directory that everyone else checks into */
const Dir = {
  conn: null, host: null, busy: false,
  status() { return typeof Game === 'undefined' ? 'menu' : Game.mode === 'match' ? 'match' : 'menu'; },
  hereMsg() { return { t: 'here', me: { code: Party.code, name: Save.data.name, st: this.status(), p: Party.inParty() ? Party.members.length : 1 } }; },
  async start() {
    if (!this.watch) this.watch = setInterval(() => this.check(), 6000);
    if (this.busy || this.conn || this.host || !Party.ep) return; this.busy = true;
    try {
      const ep = Party.ep, c = await ep.connect(DIR_ID, IO.kind === 'local' ? 1200 : 10000);
      if (c) { this.attach(c); return; }
      if ((ep.why ? ep.why.get(DIR_ID) : 'missing') !== 'missing' && IO.kind !== 'local') { this.retry(15000); return; }
      const own = await IO.open(DIR_ID);
      if (own && own !== 'taken') this.becomeHost(own); else this.retry(400 + Math.random() * 800);
    } finally { this.busy = false; }
  },
  check() { if (!Party.ep) return; if (this.conn) { if (performance.now() - (this.lastWho || 0) > 50000) { const c = this.conn; this.conn = null; c.close(); this.retry(500); } else this.sendHere(); } else if (!this.host && !this.busy) this.start(); else if (this.host) this.hostTick(); },
  sendHere() { if (this.conn) this.conn.send(this.hereMsg()); else if (this.host) { this.host.who.set(Party.code, Object.assign(this.hereMsg().me, { self: true, t: performance.now() })); this.host.dirty = true; this.hostTick(); } },
  retry(ms) { clearTimeout(this.rt); this.rt = setTimeout(() => this.start(), ms); },
  attach(c) { this.conn = c; this.lastWho = performance.now(); c.send(this.hereMsg()); c.on(m => { if (m.t === 'who') { this.lastWho = performance.now(); Party.list = m.list; Party.changed(); } }); c.onClose(() => { if (this.conn === c) { this.conn = null; Party.list = []; Party.changed(); this.retry(800 + Math.random() * 2000); } }); },
  becomeHost(ep) {
    const H = this.host = { ep, who: new Map(), dirty: true }; H.who.set(Party.code, Object.assign(this.hereMsg().me, { self: true, t: performance.now() }));
    ep.onConn(c => { c.on(m => { if (m.t !== 'here' || !m.me || !m.me.code) return; if (!H.who.has(m.me.code) && H.who.size >= 200) return; const old = H.who.get(m.me.code); const e = { code: String(m.me.code).slice(0, 8), name: String(m.me.name).slice(0, 16), st: m.me.st === 'match' ? 'match' : 'menu', p: +m.me.p || 1, c, t: performance.now() }; c.code = e.code; H.who.set(e.code, e); if (!old || old.name !== e.name || old.st !== e.st || old.p !== e.p) H.dirty = true; }); c.onClose(() => { const e = c.code && H.who.get(c.code); if (e && e.c === c) { H.who.delete(c.code); H.dirty = true; } }); });
    H.timer = setInterval(() => this.hostTick(), 1500); this.hostTick();
  },
  hostTick() {
    const H = this.host; if (!H) return; const now = performance.now();
    const mine = H.who.get(Party.code); const me = this.hereMsg().me; if (!mine || mine.name !== me.name || mine.st !== me.st || mine.p !== me.p) { H.who.set(Party.code, Object.assign(me, { self: true, t: now })); H.dirty = true; }
    for (const [k, e] of H.who) if (e.c && (!e.c.open || now - e.t > 40000)) { H.who.delete(k); H.dirty = true; }
    if (now - (H.beat || 0) > 15000) { H.beat = now; H.dirty = true; }
    if (!H.dirty) return; H.dirty = false;
    const list = [...H.who.values()].map(e => ({ code: e.code, name: e.name, st: e.st, p: e.p }));
    Party.list = list; Party.changed();
    for (const e of H.who.values()) if (e.c && e.c.open) e.c.send({ t: 'who', list });
  },
  stop() { clearInterval(this.watch); if (this.host) { clearInterval(this.host.timer); this.host.ep.destroy(); this.host = null; } if (this.conn) { this.conn.close(); this.conn = null; } }
};
