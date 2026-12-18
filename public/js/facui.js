'use strict';
/* ===================== VOIDCREW — FACTIONS: hands, eyes and wires =====================
   Build mode, the HUD, the table/colony/storage panels, invites, the renderer, online sync,
   and the hooks that plug the mode into the shared engine.                                     */

/* ================= controls ================= */
const FacCtl = {
  read(c, M, dt) {
    const bm = M.bm || (M.bm = { type: null });
    if (!Game.cmdOpen && (Input.hit('b') || Input.tb.fbuild === 'tap')) { FacUI.toggleBuild(M); }
    const k = PlayerCtl.read(c, M, dt);
    if (bm.type && c.alive && c.state === 'ground') {
      FacUI.ghost(c, M);
      k.fire = false; k.firePressed = false; k.reload = false; k.ads = false; c.ads = false;
      const tap = (!Input.usingTouch && Input.hit('mouse0')) || Input.tb.fplace === 'tap';
      if (tap) { const r = M.facPlace(c, bm.type, bm.tx, bm.ty); if (r && (bm.type === 'flag' || bm.type === 'table')) bm.type = null; FacUI.syncBuild(M); }
      if ((Input.hit('mouse2') || Input.rdown) && !Input.usingTouch) { bm.type = null; FacUI.syncBuild(M); }
    }
    return k;
  }
};
/* ================= HTML panels ================= */
const FacUI = {
  open: false,
  toggleBuild(M, force) { this.open = force !== undefined ? force : !this.open; if (!this.open && M.bm) M.bm.type = null; this.syncBuild(M); Sound.play(this.open ? 'ui' : 'uiback', 0.6); },
  syncBuild(M) {
    const el = $('#facbuild'); if (!el) return; UI.show('#facbuild', this.open && M && M.fac); document.body.classList.toggle('fbopen', !!(this.open && M && M.fac)); if (!this.open) return; const P = M.player, col = P.team.colony && M.fsById.get(P.team.colony), lvl = col ? col.lvl : 0;
    const items = ['flag'].concat(FBUILD_ORDER).filter(k => k !== 'flag' || (P.claims > 0 && !P.team.colony));
    const html = `<div class="fbh"><b>BUILD</b><span>${M.bm.type ? (Input.usingTouch ? 'Aim, then tap PLACE' : 'Click to place · right-click to stop') : 'Pick something to build'}</span><button class="fbx" data-fx="close">✕</button></div><div class="fbl">` + items.map(k => {
      const D = FSTRUCT[k], locked = D.lvl && lvl < D.lvl, can = k === 'flag' ? true : M.facHas(P, D.cost);
      return `<button class="fbi ${M.bm.type === k ? 'on' : ''} ${locked ? 'lock' : ''} ${!can && !locked ? 'poor' : ''}" data-fx="pick" data-k="${k}" title="${esc(D.desc)}"><i>${D.icon}</i><b>${D.n}</b><em>${locked ? 'Colony lv ' + D.lvl : k === 'flag' ? 'Your claim' : Object.keys(D.cost).map(r => `<s style="color:${FRES[r].col}">${D.cost[r]}${FRES[r].icon}</s>`).join(' ')}</em></button>`; }).join('') + '</div>'; if (html === el._h) return; el._h = html; el.innerHTML = html; const l = el.querySelector('.fbl'); if (l) { l.scrollLeft = this.scrollX || 0; l.scrollTop = this.scrollY || 0; }
  },
  ghost(c, M) {
    const bm = M.bm, I = M.I; let wx, wy;
    if (Input.usingTouch) { const a = Input.aim.active ? Math.atan2(Input.aim.y, Input.aim.x) : c.moving ? c.moveAng : c.aim; wx = c.x + Math.cos(a) * 26; wy = c.y + Math.sin(a) * 26; }
    else { wx = Input.mx / Game.PS + M.cx; wy = Input.my / Game.PS + M.cy + 6; const d = Math.hypot(wx - c.x, wy - c.y), R = FAC.REACH * TS; if (d > R) { wx = c.x + (wx - c.x) / d * R; wy = c.y + (wy - c.y) / d * R; } }
    bm.tx = Math.floor(wx / TS); bm.ty = Math.floor(wy / TS); bm.why = M.facCanPlace(c, bm.type, bm.tx, bm.ty);
  },
  invite(v) { const el = $('#facinv'); if (!el) return; this.inv = v; el.innerHTML = `<b>${esc(v.n)}</b> invites you to join <b>${esc(v.f)}</b><em>${v.m} member${v.m > 1 ? 's' : ''}${v.c ? ' · has a colony' : ''}</em><div><button class="btn sm" data-fx="inv" data-v="1">✔ JOIN (Y)</button><button class="btn ghost sm" data-fx="inv" data-v="0">✕ NO (N)</button></div>`; UI.show('#facinv', true); Sound.play('chime', 0.8); clearTimeout(this.invT); this.invT = setTimeout(() => UI.show('#facinv', false), 20000); },
  answer(M, yes) { const v = this.inv; UI.show('#facinv', false); if (!v) return; this.inv = null; if (M.netClient) Net.hostConn && Net.hostConn.send({ t: 'fia', i: v.id, y: yes ? 1 : 0 }); else M.facAnswer(v.id, yes, M.player); }
};
Match.prototype.facShowInvite = function (v) { FacUI.invite({ id: v.id, n: v.from.name, f: v.from.team.name, m: v.from.team.members.length, c: v.from.team.colony ? 1 : 0 }); };
// table / colony / storage panels
Match.prototype.facOpenUI = function (kind, s) {
  const P = this.player; if (!P) return; this.facPanel = { kind, s }; Game.facPanel = true; this._ph = null; this.facRenderPanel();
};
Match.prototype.facRenderPanel = function () {
  const pn = this.facPanel; if (!pn) return; const P = this.player, s = pn.s, T = P.team; let html = '';
  const res = r => `<span class="fr" style="color:${FRES[r].col}">${FRES[r].icon} ${P.res[r] || 0}</span>`;
  const top = `<div class="fpres">${['wood', 'stone', 'leaves', 'metal', 'food', 'meat'].map(res).join('')}<span class="fr">⚑ ${P.claims || 0}</span></div>`;
  if (pn.kind === 'table') {
    html = `<div class="mt fact">MANUFACTURE TABLE</div>${top}<div class="fcg">` + FRECIPES.map(R => { const mul = R.med && P.role === 'medic' ? 0.5 : 1, can = this.facHas(P, R.cost, mul), own = R.tool && P.tools[R.id];
      return `<button class="fcr ${can && !own ? '' : 'poor'}" data-fx="craft" data-i="${R.id}"><i>${R.icon}</i><b>${R.n}${own ? ' ✔' : ''}</b><em>${Object.keys(R.cost).map(r => `<s style="color:${FRES[r].col}">${Math.ceil(R.cost[r] * mul)}${FRES[r].icon}</s>`).join(' ')}</em>${R.desc ? `<u>${R.desc}</u>` : ''}</button>`; }).join('') + `</div><button class="btn ghost" data-fx="pclose">CLOSE</button>`;
  } else if (pn.kind === 'flag') {
    const lv = s.lvl, nx = FCOLONY[lv + 1];
    html = `<div class="mt fact" style="color:${T.col}">${esc(T.name).toUpperCase()}</div><div class="note">Colony level <b>${lv}</b> · land radius ${FCOLONY[lv].r} tiles · flag ${Math.ceil(s.hp)}/${s.max}</div>
      <div class="fmem">${T.members.map(m => `<span style="color:${m.alive ? '#fff' : '#8a8ea8'}">${m.role ? FROLES[m.role].icon : '·'} ${esc(m.name)}${m.isPlayer ? ' (you)' : m.bot ? '' : ' 🌐'}</span>`).join('')}</div>
      <div class="note sm">Faction storage: ${['wood', 'stone', 'leaves', 'metal'].map(r => `<span style="color:${FRES[r].col}">${FRES[r].icon} ${Math.floor(T.stash[r] || 0)}</span>`).join(' · ')}</div>
      ${nx ? `<div class="note">Upgrade to level ${lv + 1}: ${Object.keys(nx.cost).map(r => `<span style="color:${FRES[r].col}">${nx.cost[r]} ${FRES[r].n.toLowerCase()}</span>`).join(', ')} (from you + storage)<br><span class="sm">${lv === 1 ? 'Unlocks stone walls, iron gates, sentry turrets and floodlights' : 'Unlocks mortars · bigger land'}</span></div><button class="btn big gold" data-fx="upg">⬆ UPGRADE COLONY</button>` : '<div class="note">Max level.</div>'}
      <div class="note sm">Recruit people: walk up to anyone not in your faction and hold E. Max ${FAC.MAXFAC} members.</div><button class="btn ghost" data-fx="pclose">CLOSE</button>`;
  } else if (pn.kind === 'chest') {
    html = `<div class="mt fact">FACTION STORAGE</div>${top}<div class="note">In storage: ${FBULK.concat(['meat']).map(r => `<span style="color:${FRES[r].col}">${FRES[r].icon} ${Math.floor(T.stash[r] || 0)}</span>`).join(' · ')}</div><button class="btn big" data-fx="put">⬇ PUT EVERYTHING IN</button><button class="btn big alt" data-fx="take">⬆ TAKE WHAT FITS</button><button class="btn ghost" data-fx="pclose">CLOSE</button>`;
  }
  if (html === this._ph && !$('#modal').classList.contains('hidden')) return; const g0 = document.querySelector('#modal .fcg'), keep = g0 ? g0.scrollTop : 0, reopen = !!this._ph && !$('#modal').classList.contains('hidden');
  this._ph = html; if (reopen) $('#modal .mbox').innerHTML = html; else Game.openModal(html, 'facm'); const g1 = document.querySelector('#modal .fcg'); if (g1 && reopen) g1.scrollTop = keep;
};
/* ================= HUD ================= */
Match.prototype.facHud = function (G) {
  const P = this.player, fx = this.fx, ph = this.facPhase(), T = P.team; if (!P.res) return;
  const cine = fx.stage === 'drop' && fx.t < 2.5;
  UI.show('#hud', !cine); UI.show('#touch', !cine && Input.usingTouch); UI.show('#facres', !cine);
  const cap = this.facCap(P), load = this.facLoad(P);
  const h = `<span class="role" style="border-color:${P.role ? FROLES[P.role].col : '#555'}">${P.role ? FROLES[P.role].icon + ' ' + FROLES[P.role].n.toUpperCase() : 'NO ROLE YET'}</span>` + ['wood', 'stone', 'leaves', 'metal'].map(r => `<span class="fr" style="color:${FRES[r].col}">${FRES[r].icon}<b>${P.res[r] || 0}</b></span>`).join('') + `<span class="fr cap ${load >= cap ? 'full' : ''}">${load}/${cap}</span><span class="fr" style="color:${FRES.food.col}">●<b>${P.res.food || 0}</b></span>${P.res.meat ? `<span class="fr" style="color:${FRES.meat.col}">◖<b>${P.res.meat}</b></span>` : ''}<span class="hun"><i style="width:${Math.round(P.hunger || 0)}%;background:${P.hunger < 25 ? '#ff4a4a' : '#ffb347'}"></i></span>${P.claims ? '<span class="fr" style="color:#ffd04a">⚑<b>' + P.claims + '</b></span>' : ''}`;
  if (h !== G._frh) { G._frh = h; $('#facres').innerHTML = h; }
  const left = ph.p === 'day' ? FAC.DAY - (fx.clock % FAC.CYCLE) : ph.p === 'dusk' ? FAC.DAY + FAC.DUSK - (fx.clock % FAC.CYCLE) : ph.p === 'night' ? FAC.DAY + FAC.DUSK + FAC.NIGHT - (fx.clock % FAC.CYCLE) : FAC.CYCLE - (fx.clock % FAC.CYCLE);
  const mm = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0'), dayN = Math.floor(fx.clock / FAC.CYCLE) + 1;
  const st = $('#storm'); st.textContent = ph.p === 'night' ? `NIGHT ${fx.night}/${FAC.NIGHTS} · ${mm} TO DAWN` : ph.p === 'dusk' ? `DUSK · NIGHT IN ${mm}` : ph.p === 'dawn' ? 'DAWN' : `DAY ${dayN} · DARK IN ${mm}`; st.classList.toggle('red', ph.p === 'night' || ph.p === 'dusk');
  $('#alive').textContent = T.members.filter(c => c.alive).length + '/' + T.members.length; $('#kills').textContent = P.kills;
  $('#team').innerHTML = `<div class="tm" style="color:${T.col}">⚑ ${esc(T.name)}${T.colony ? ' · LV ' + (this.fsById.get(T.colony) || { lvl: 1 }).lvl : ''}</div>` + T.members.filter(c => c !== P).map(c => `<div class="tm ${!c.alive ? 'dead' : c.knocked ? 'down' : ''}"><i style="background:${T.col}"></i>${c.role ? FROLES[c.role].icon + ' ' : ''}${esc(c.name)}<span class="hpm"><b style="width:${c.alive ? c.hp : 0}%"></b></span></div>`).join('');
  const ob = $('#objs'); UI.show('#objs', true); const o = this.facObjHTML(); if (o !== G._fob) { G._fob = o; ob.innerHTML = o; }
  UI.show('#nightinfo', false); UI.show('#cmdhint', false); document.body.classList.toggle('facbuild', !!(this.bm && this.bm.type)); document.body.classList.toggle('factouch', !!Input.usingTouch); $('#touch').classList.toggle('fbm', !!(this.bm && this.bm.type));
  if (FacUI.open && G._fbT !== Math.floor(this.t * 2)) { G._fbT = Math.floor(this.t * 2); FacUI.syncBuild(this); }
  if (this.facPanel && !$('#modal').classList.contains('hidden') && Math.floor(this.t * 2) !== G._fpT) { G._fpT = Math.floor(this.t * 2); const sc = $('#modal .mbox').scrollTop; this.facRenderPanel(); $('#modal .mbox').scrollTop = sc; }
  if (this.facPanel && $('#modal').classList.contains('hidden')) this.facPanel = null;
  // minimap: the planet, colonies, your people
  const mc = $('#minimap'), g = mc.getContext('2d'), Z = 150; if (mc.width !== Z) { mc.width = Z; mc.height = Z; } const I = this.I, sc = Z / I.N; g.imageSmoothingEnabled = false;
  const vw = 70, x0 = clamp(P.x / TS - vw / 2, 0, I.N - vw), y0 = clamp(P.y / TS - vw / 2, 0, I.N - vw), k = Z / vw; g.drawImage(I.mini, x0, y0, vw, vw, 0, 0, Z, Z);
  const X = x => (x / TS - x0) * k, Y = y => (y / TS - y0) * k;
  for (const s of this.fsl) { if (s.type !== 'flag' || s.dead) continue; const Tm = this.teams[s.fac]; g.strokeStyle = Tm ? Tm.col : '#fff'; g.globalAlpha = 0.8; g.beginPath(); g.arc(X(s.x), Y(s.y), FCOLONY[s.lvl].r * k, 0, TAU); g.stroke(); g.globalAlpha = 1; g.fillStyle = Tm ? Tm.col : '#fff'; g.fillRect(X(s.x) - 2, Y(s.y) - 3, 4, 4); }
  for (const s of this.fsl) if (s.fac === T.id && s.done && s.type !== 'flag') { g.fillStyle = '#c8b8a0'; g.fillRect(X(s.x) - 1, Y(s.y) - 1, 2, 2); }
  if (P.role === 'gatherer') for (const n of I.nodesNear(P.x, P.y, 560, 'bush')) if (n.berry && n.hp > 0) { g.fillStyle = '#ff4a5a'; g.fillRect(X(n.x) - 1, Y(n.y) - 1, 2, 2); }
  for (const cr of this.crates) if (!cr.open && cr.fac === T.id) { g.fillStyle = Math.sin(this.t * 6) > 0 ? '#ffd04a' : '#fff'; g.fillRect(X(cr.x) - 2, Y(cr.y) - 2, 4, 4); }
  for (const cv of I.caves) { g.fillStyle = '#ff4a4a'; g.font = '8px monospace'; g.fillText('☠', X(cv.ent.x) - 3, Y(cv.ent.y) + 3); }
  for (const c of this.chars) if (c.alive && (c.team === T || d2(c.x, c.y, P.x, P.y) < 300 * 300)) { g.fillStyle = c === P ? '#fff' : c.team === T ? T.col : '#ff8a7a'; g.fillRect(X(c.x) - 2, Y(c.y) - 2, c === P ? 4 : 3, c === P ? 4 : 3); }
  if (this.fx.nightOn) for (const m of this.mobs) if (d2(m.x, m.y, P.x, P.y) < 250 * 250) { g.fillStyle = '#ff2a2a'; g.fillRect(X(m.x) - 1, Y(m.y) - 1, 2, 2); }
};
Match.prototype.facObjHTML = function () {
  const P = this.player, T = P.team, row = (done, txt, sub) => `<div class="ob ${done ? 'done' : ''}"><i>${done ? '✔' : '◻'}</i><span>${txt}${sub ? `<em>${sub}</em>` : ''}</span></div>`, fx = this.fx;
  if (fx.stage === 'drop') return row(false, 'LANDING…', '');
  const cr = this.crates.find(c => c.fac === T.id && !c.open); if (cr && !P.role) return row(false, 'OPEN YOUR SUPPLY CRATE', 'Walk to the glowing crate and hold E');
  const table = this.fsl.some(s => s.fac === T.id && s.type === 'table' && s.done), col = T.colony && this.fsById.get(T.colony);
  let out = '';
  if (!col) {
    const B = Input.usingTouch ? 'BUILD' : 'B', tc = FSTRUCT.table.cost, cc = FRECIPES[0].cost, need = cost => Object.keys(cost).filter(r => (P.res[r] || 0) < cost[r]).map(r => `${cost[r] - (P.res[r] || 0)} more ${FRES[r].n.toLowerCase()}`).join(' · ');
    out += row(table, 'BUILD A MANUFACTURE TABLE', table ? '' : this.facHas(P, tc) ? `Press ${B} and pick the table` : 'Need ' + need(tc));
    out += row(P.claims > 0, 'CRAFT A COLONY CLAIM', P.claims > 0 ? '' : !table ? '25 wood · 20 stone · 15 leaves' : this.facHas(P, cc) ? 'Hold E at your table to craft it' : 'Need ' + need(cc));
    out += row(false, 'PLANT YOUR FLAG', P.claims > 0 ? `Press ${B} → Colony Flag, on unowned land` : 'On unowned land, out of caves');
  } else {
    const walls = this.fsl.filter(s => s.fac === T.id && s.done && FSTRUCT[s.type].blocksShots).length;
    out += row(walls >= 20, 'FORTIFY YOUR COLONY', `Walls & gates: ${walls} · upgrade the flag for turrets`);
  }
  const ph = this.facPhase(); out += row(false, ph.p === 'night' ? `SURVIVE NIGHT ${fx.night}/${FAC.NIGHTS}` : `SURVIVE ${FAC.NIGHTS} NIGHTS`, ph.p === 'night' ? 'Stay near your walls and fire' : `Nights survived: ${fx.night - (fx.nightOn ? 1 : 0)}`);
  if (T.members.length < 3) out += row(false, 'RECRUIT', 'Walk up to someone and hold E to invite them');
  if (P.hunger < 30) out += row(false, '<b style="color:#ff8a5a">FIND FOOD</b>', 'Berry bushes, or hunt animals and cook the meat');
  return out;
};
/* ================= rendering ================= */
Match.prototype.renderFac = function (g) {
  const I = this.I, t = this.t, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy, fx = this.fx, f = this.focus;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#1e5486'; g.fillRect(0, 0, IW, IH);
  const S = FW.CC * TS, [a0, a1, b0, b1] = I.prepare(cx, cy, IW, IH);
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const ch = I.chunks.get(I.ckey(a, b)); if (ch && ch.done) g.drawImage(ch.base, ch.x0 - cx, ch.y0 - cy); }
  // water shimmer
  const inView = (x, y, m) => x > cx - m && x < cx + IW + m && y > cy - m && y < cy + IH + m * 2;
  g.save(); g.translate(-cx, -cy);
  // claims: a faint border on the ground
  for (const s of this.fsl) if (s.type === 'flag' && s.done && !s.dead) { const R = FCOLONY[s.lvl].r * TS; if (!inView(s.x, s.y, R + 20)) continue; const Tm = this.teams[s.fac]; g.globalAlpha = 0.5; g.strokeStyle = Tm ? Tm.col : '#fff'; g.setLineDash([4, 4]); g.lineDashOffset = -t * 6; g.lineWidth = 1; g.beginPath(); g.arc(s.x, s.y, R, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  const rows = {}, ry0 = Math.floor((cy - 20) / TS), ry1 = Math.floor((cy + IH + 60) / TS);
  const push = (y, k, o) => { let r = Math.floor(y / TS); if (r < ry0) r = ry0; if (r > ry1) r = ry1; (rows[r] || (rows[r] = [])).push({ y, k, o }); };
  for (const n of I.propsIn(cx - 40, cy - 20, cx + IW + 40, cy + IH + 60)) if (inView(n.x, n.y, 40)) push(n.y, 'node', n);
  for (const s of this.fsl) if (inView(s.x, s.y, 30)) push(s.y + (s.type === 'spikes' || s.type === 'farm' || s.type === 'bed' ? -6 : 7), 'st', s);
  for (const cr of this.crates) if (inView(cr.x, cr.y, 40)) push(cr.y, 'crate', cr);
  for (const it of this.loot) if (!it.taken && inView(it.x, it.y, 20)) push(it.y + 2, 'loot', it);
  for (const c of this.chars) if (c.alive && (c.state === 'ground' || c.state === 'fall') && inView(c.x, c.y - (c.z || 0), 30)) push(c.y + (c.knocked ? -4 : 0), 'char', c);
  for (const m of this.mobs) if (m.alive && inView(m.x, m.y, 50)) push(m.y, 'mob', m);
  for (const a of this.animals) if (inView(a.x, a.y, 20)) push(a.y, 'anim', a);
  for (const n of this.nades) push(n.y, 'nade', n);
  for (const p of this.parts) if (p.type === 'shell' && inView(p.x, p.y, 10)) push(p.y, 'shell', p);
  const bm = this.bm; if (bm && bm.type && this.player && this.player.alive) push(I.tx(bm.ty) + 7, 'ghost', bm);
  for (let r = ry0; r <= ry1; r++) {
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const ch = I.chunks.get(I.ckey(a, b)); if (!ch || !ch.done) continue; const sy = r * TS - WALLH + TS - ch.y0; if (sy < 0 || sy >= ch.top.height) continue; g.drawImage(ch.top, 0, sy, ch.top.width, TS, ch.x0, r * TS - WALLH, ch.top.width, TS); }
    const list = rows[r]; if (!list) continue; list.sort((a, b) => a.y - b.y);
    for (const it of list) this.drawFacItem(g, it.k, it.o, t);
  }
  for (const sh of this.shells) { const k = sh.t / sh.T, x = lerp(sh.sx, sh.tx, k), y = lerp(sh.sy, sh.ty, k) - Math.sin(k * Math.PI) * 70; g.fillStyle = '#1a1c22'; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); shadowE(g, lerp(sh.sx, sh.tx, k), lerp(sh.sy, sh.ty, k) + 8, 3, 1, 0.3); }
  for (const p of this.parts) { if (p.glow || p.type === 'shell' || p.type === 'flash' || p.type === 'ring') continue; const k = p.life / p.max; if (p.type === 'smoke') { const s = Math.round(p.size * (1 + (1 - k) * 1.5)); g.globalAlpha = k * 0.45; g.fillStyle = p.col; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); g.globalAlpha = 1; } else { g.fillStyle = p.col; g.globalAlpha = Math.min(1, k * 2); g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; } }
  if (fx.ship) drawPrisonShip(g, fx.ship, t);
  g.restore();
  this.renderFacLight(g, inView);
  g.globalCompositeOperation = 'lighter'; g.save(); g.translate(-cx, -cy);
  for (const b of this.bullets) { const tx = b.x - b.vx * 0.022, ty = b.y - b.vy * 0.022; pxLine(g, tx, ty, b.x, b.y, b.col, b.size || 1); drawGlow(g, b.x, b.y, 7 + (b.size || 1) * 2, b.col, 0.8); }
  for (const r of this.rockets) drawGlow(g, r.x, r.y, 12, '#ff9a3a', 1);
  for (const p of this.parts) { if (!p.glow && p.type !== 'flash' && p.type !== 'ring') continue; const k = p.life / p.max; if (p.type === 'flash') drawGlow(g, p.x, p.y, p.size * (0.6 + k * 0.6), p.col, k); else if (p.type === 'ring') { const r = p.r0 * (1 - k * k); g.globalAlpha = k; g.strokeStyle = p.col; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5, r, r * 0.62, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } else if (p.type === 'spark') { g.globalAlpha = Math.min(1, k * 2); pxLine(g, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.x, p.y, p.col); g.globalAlpha = 1; } else { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; } }
  for (const it of this.loot) { if (it.taken || !inView(it.x, it.y, 60) || it.rar === undefined) continue; drawGlow(g, it.x, it.y, 6 + it.rar * 2, RARITY[it.rar].c, 0.3 + Math.sin(t * 3 + (it.seed || 0)) * 0.1); }
  const dark = this.facDark(); if (dark > 0.3) for (const s of this.fsl) if (s.done && (s.type === 'torch' || s.type === 'campfire') && inView(s.x, s.y, 30)) drawGlow(g, s.x, s.y + (s.type === 'torch' ? -10 : 2), 10, '#ffb347', 0.6 * dark);
  g.restore(); g.globalCompositeOperation = 'source-over';
  if (fx.nightOn && fx.night >= FAC.NIGHTS) { g.globalAlpha = 0.12; g.fillStyle = '#ff1a1a'; g.fillRect(0, 0, IW, IH); g.globalAlpha = 1; }
  g.drawImage(Game.vignette, 0, 0);
  if (fx.fade > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, fx.fade)})`; g.fillRect(0, 0, IW, IH); }
};
Match.prototype.facDoorOpen = function (s) { for (const c of this.chars) if (c.alive && c.team && c.team.id === s.fac && d2(c.x, c.y, s.x, s.y) < 22 * 22) return true; return false; };
Match.prototype.drawFacItem = function (g, k, o, t) {
  switch (k) {
    case 'node': { const f = this.focus; let fade; if (o.type === 'tree' && o.hp > 0 && f && Math.abs(f.x - o.x) < 16 && f.y < o.y - 2 && f.y > o.y - 44) fade = 0.45; if (o.shake > 0) o.shake -= 1 / 60; if (o.fallT !== undefined && o.fallT < 2) o.fallT += 1 / 60; drawFacNode(g, o, t, fade); break; }
    case 'st': { const Tm = this.teams[o.fac]; drawFacStruct(g, o, t, this, Tm ? Tm.col : '#fff'); break; }
    case 'crate': { const Tm = this.teams[o.fac]; drawFacCrate(g, o, t, Tm ? Tm.col : '#ffd04a'); break; }
    case 'loot': if (o.kind === 'sack') drawSack(g, o, t); else drawLoot(g, o, t); break;
    case 'mob': drawMob(g, o, t); break;
    case 'anim': drawAnimal(g, o, t); break;
    case 'ghost': { const P = this.player, D = FSTRUCT[o.type], gx = this.I.tx(o.tx), gy = this.I.tx(o.ty), ok = !o.why; g.globalAlpha = 0.55; drawFacStruct(g, { type: o.type, x: gx, y: gy, tx: o.tx, ty: o.ty, done: true, hp: 1, max: 1, lvl: 1, ang: P.aim, grown: 1, flash: 0, fac: P.team.id }, t, this, P.team.col); g.globalAlpha = 1; g.strokeStyle = ok ? '#5aff8a' : '#ff4a4a'; g.lineWidth = 1; g.strokeRect(gx - 7.5, gy - 7.5, 15, 15); if (D.range) { g.globalAlpha = 0.25; g.beginPath(); g.arc(gx, gy, D.range, 0, TAU); g.stroke(); g.globalAlpha = 1; } break; }
    case 'char': {
      const it = this.held(o); const gun = it && it.kind === 'gun' ? GUNS[it.id].look : null; const mate = this.player && o.team === this.player.team && o !== this.player; const z = o.z || 0;
      if (o.state === 'fall') { shadowE(g, o.x, o.y + 1, Math.max(2, 6 - z / 60), 2, 0.3); g.strokeStyle = 'rgba(220,220,230,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(o.x - 4, o.y - 14 - z); g.lineTo(o.x - 10, o.y - 30 - z); g.moveTo(o.x + 4, o.y - 14 - z); g.lineTo(o.x + 10, o.y - 30 - z); g.stroke(); g.fillStyle = o.team.col; g.beginPath(); g.ellipse(o.x, o.y - 32 - z, 13, 6, 0, Math.PI, 0); g.fill(); }
      drawAstronaut(g, o.x, o.y - z, { look: o.look, aim: o.aim, phase: o.phase, moving: o.moving, moveAng: o.moveAng, recoil: o.recoil, flash: o.flash, gun, att: it && it.kind === 'gun' ? it.att : null, ads: o.ads, t, knocked: o.knocked, blink: o.blink, teamCol: mate ? o.teamCol : null, noShadow: o.state === 'fall' });
      if (o.act && o.act.prog > 0 && o.act.prog < 1) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(Math.round(o.x - 8), Math.round(o.y - 36), 16, 3); g.fillStyle = '#ffd04a'; g.fillRect(Math.round(o.x - 7), Math.round(o.y - 35), Math.round(14 * o.act.prog), 1); }
      break;
    }
    case 'shell': g.fillStyle = o.col; g.fillRect(Math.round(o.x), Math.round(o.y - o.z), o.size + (o.z > 1 ? 1 : 0), o.size); break;
    case 'nade': { const x = Math.round(o.x), y = Math.round(o.y - o.z); g.fillStyle = OUT; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#4a7a3a'; g.fillRect(x - 1, y - 1, 3, 3); break; }
  }
};
Match.prototype.renderFacLight = function (g, inView) {
  const L = Game.lightG, LC = Game.lightC, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy, t = this.t, f = this.focus, dark = this.facDark();
  const cave = f && this.I.inCave(f.x, f.y), ph = this.facPhase();
  let amb = mix('#ffffff', '#2a2e52', dark * 0.92); if (ph.p === 'dusk' || ph.p === 'dawn') amb = mix(amb, '#c8784a', 0.35 * Math.sin(ph.k * Math.PI)); if (cave) amb = mix(amb, '#3a3450', 0.75); if (this.fx.nightOn && this.fx.night >= FAC.NIGHTS) amb = mix(amb, '#5a1a2a', 0.35);
  if (!Save.data.settings.lights) amb = mix(amb, '#ffffff', 0.5); if (amb === '#ffffff') return;
  L.globalCompositeOperation = 'source-over'; L.fillStyle = amb; L.fillRect(0, 0, IW, IH); L.globalCompositeOperation = 'lighter'; L.save(); L.translate(-cx, -cy);
  const k = Math.max(dark, cave ? 0.8 : 0);
  for (const s of this.fsl) { if (!s.done) continue; const D = FSTRUCT[s.type]; if (!D.light || !inView(s.x, s.y, D.light)) continue; const fl = s.type === 'torch' || s.type === 'campfire' ? 0.85 + Math.sin(t * 11 + s.id) * 0.08 : 1; drawGlow(L, s.x, s.y - 6, D.light * fl, s.type === 'lamp' ? '#fff4d0' : s.type === 'turret' ? '#ff6a4a' : '#ffb35a', 0.85 * k); }
  for (const c of this.chars) { if (!c.alive || !inView(c.x, c.y, 80)) continue; drawGlow(L, c.x, c.y - 8, c === f ? 70 : 44, '#c8d0ec', (c === f ? 0.55 : 0.35) * k); }
  for (const l of this.dyn) drawGlow(L, l.x, l.y, l.r * 1.1, l.col, Math.min(1, l.life / l.max * 1.3));
  for (const b of this.bullets) drawGlow(L, b.x, b.y, 18, b.col, 0.7);
  for (const m of this.mobs) if (inView(m.x, m.y, 40)) drawGlow(L, m.x, m.y - (m.h || 12) * 0.7 - (m.z || 0), 14, '#ff6a6a', 0.35 * k);
  for (const n of this.I.propsIn(cx - 40, cy - 40, cx + IW + 40, cy + IH + 40)) if (n.type === 'ore' && n.hp > 0) drawGlow(L, n.x, n.y - 6, 26, '#7af4ff', 0.5 * k);
  for (const cr of this.crates) if (!cr.open) drawGlow(L, cr.x, cr.y - 6 - cr.z, 40, '#ffd04a', 0.6);
  L.restore(); g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0); g.globalCompositeOperation = 'source-over';
};
Match.prototype.renderFacUI = function (u, sx, sy) {
  const fx = this.fx, SW = innerWidth, SH = innerHeight, t = this.t;
  if (fx.line && fx.line.t < 7) { const n = Math.floor(clamp(fx.line.t / 0.05, 0, fx.line.txt.length)), h = SH * 0.09 * clamp((7 - fx.line.t) * 2, 0, 1); u.fillStyle = '#000'; u.fillRect(0, 0, SW, h); u.fillRect(0, SH - h, SW, h); if (n > 0) { u.save(); u.font = `${Math.round(Math.min(SW / 17, 46))}px Silkscreen, monospace`; u.textAlign = 'center'; u.textBaseline = 'middle'; const j = fx.line.t < 2.5 ? 2 : 0; u.fillStyle = 'rgba(80,0,0,0.6)'; u.fillText(fx.line.txt.slice(0, n), SW / 2 + 3, SH * 0.32 + 3); u.fillStyle = '#ff5a3a'; u.shadowColor = '#ff2a1a'; u.shadowBlur = 16; u.fillText(fx.line.txt.slice(0, n), SW / 2 + rand(-j, j), SH * 0.32 + rand(-j, j)); u.restore(); u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.fillStyle = '#c8ccd6'; u.fillText('— PENAL TRANSPORT PILOT, OVER THE RADIO', SW / 2, SH * 0.32 + 34); } }
  if (fx.roleCard && fx.roleCard.t > 0) { fx.roleCard.t -= 1 / 60; const R = FROLES[fx.roleCard.role], age = 6 - fx.roleCard.t, k = easeOut(clamp(age / 0.4, 0, 1)) * clamp(fx.roleCard.t / 0.6, 0, 1), small = SH < 520;
    u.save(); u.globalAlpha = k; u.translate(SW / 2, small ? SH * 0.34 : SH * 0.36); const scl = Math.min(1, SW / 520, SH / 560); u.scale(scl, scl); const w = Math.min(SW * 0.9, 460), h = 150; u.fillStyle = 'rgba(10,10,20,0.9)'; u.fillRect(-w / 2, -h / 2, w, h); u.strokeStyle = R.col; u.lineWidth = 3; u.strokeRect(-w / 2, -h / 2, w, h);
    u.textAlign = 'center'; u.textBaseline = 'middle'; u.fillStyle = '#9aa4c4'; u.font = '11px Silkscreen, monospace'; u.fillText('YOUR ROLE', 0, -h / 2 + 16); u.font = '30px Silkscreen, monospace'; u.fillStyle = R.col; u.fillText(R.icon + ' ' + R.n.toUpperCase(), 0, -h / 2 + 46); u.font = '12px Silkscreen, monospace'; u.fillStyle = '#ffffff'; R.perks.forEach((p, i) => u.fillText('· ' + p, 0, -h / 2 + 78 + i * 18, w - 20)); u.restore(); u.globalAlpha = 1; }
  // a placement hint above the ghost
  const bm = this.bm; if (bm && bm.type && bm.why) { u.font = '11px Silkscreen, monospace'; u.textAlign = 'center'; u.fillStyle = '#ff8a7a'; u.fillText(bm.why, sx(this.I.tx(bm.tx)), sy(this.I.tx(bm.ty)) - 34); }
  // other convicts' names (your own faction's are drawn by the shared UI)
  const P = this.player; u.font = '10px Silkscreen, monospace'; u.textAlign = 'center'; u.lineWidth = 3; u.strokeStyle = '#0b0c14';
  if (P) for (const c of this.chars) { if (!c.alive || c.team === P.team || c.state !== 'ground' || d2(c.x, c.y, P.x, P.y) > 170 * 170) continue; const X = sx(c.x), Y = sy(c.y - 27); const n = (c.role ? FROLES[c.role].icon + ' ' : '') + c.name; u.strokeText(n, X, Y); u.fillStyle = '#ffc8b8'; u.fillText(n, X, Y); u.font = '8px Silkscreen, monospace'; u.strokeText(c.team.name, X, Y + 11); u.fillStyle = c.team.col; u.fillText(c.team.name, X, Y + 11); u.font = '10px Silkscreen, monospace'; }
  // colony names above flags
  u.font = '10px Silkscreen, monospace'; u.textAlign = 'center'; for (const s of this.fsl) if (s.type === 'flag' && s.done) { const X = sx(s.x), Y = sy(s.y - 40) - 10; if (X < -50 || X > SW + 50 || Y < -20 || Y > SH + 20) continue; const T = this.teams[s.fac]; u.fillStyle = 'rgba(0,0,0,0.55)'; const w = u.measureText(T.name).width + 12; u.fillRect(X - w / 2, Y - 9, w, 14); u.fillStyle = T.col; u.fillText(T.name + ' · LV' + s.lvl, X, Y + 2); }
  if (fx.stage === 'end' && fx.rank) { u.fillStyle = 'rgba(0,0,0,0.6)'; u.fillRect(0, 0, SW, SH); u.textAlign = 'center'; u.font = '34px Silkscreen, monospace'; u.fillStyle = '#ffd04a'; u.fillText('DAWN · YOU SURVIVED', SW / 2, SH * 0.3); u.font = '14px Silkscreen, monospace'; fx.rank.slice(0, 6).forEach((r, i) => { u.fillStyle = r[2]; u.fillText(`${i + 1}. ${r[0]} — ${r[1]} pts · ${r[3]} members`, SW / 2, SH * 0.4 + i * 22); }); }
  return false;
};

/* ================= online ================= */
Match.prototype.facSnap = function () {
  const fx = this.fx, R = Math.round, w = { c: R(fx.clock * 10) / 10, n: fx.night, s: fx.stage, no: fx.nightOn ? 1 : 0 };
  w.mb = this.mobs.map(m => [m.id, MOB_TYPES.indexOf(m.type), R(m.x), R(m.y), MOB_ST.indexOf(m.st), Math.round(clamp(m.hp / m.max, 0, 1) * 100), Math.round(m.ang * 100), Math.round(m.t * 10) / 10, m.flash > 0 ? 1 : 0, Math.round((m.z || 0) * 100), m.la ? Math.round(m.la * 100) : 0]);
  w.an = this.animals.map(a => [a.id, ['deer', 'boar', 'critter'].indexOf(a.type), R(a.x), R(a.y), Math.cos(a.ang) < 0 ? 1 : 0, a.alive ? 1 : 0, a.st === 'graze' ? 0 : a.st === 'walk' ? 1 : 2, a.flash > 0 ? 1 : 0]);
  if (fx.dirty.size) { w.su = []; for (const s of fx.dirty) if (!s.dead) w.su.push([s.id, R(s.hp), R(s.max), R(s.prog * 100), s.lvl, R(s.grown * 100), s.tgtId || 0, R(s.ang * 100), s.fac]); fx.dirty.clear(); }
  if (fx.nodeDirty.length) { w.nd = fx.nodeDirty.map(n => [n.pi, n.hp]); fx.nodeDirty.length = 0; }
  fx.snapN = (fx.snapN || 0) + 1; if (fx.snapN % 10 === 1) w.tm = this.teams.map(T => [T.id, T.colony || 0, T.members.map(c => c.id), T.stash ? FBULK.map(r => Math.floor(T.stash[r] || 0)) : 0]);
  w.pr = this.chars.filter(c => c.isPlayer || c.remote).map(c => [c.id, FBULK.concat(['food', 'meat']).map(r => c.res ? c.res[r] || 0 : 0), Math.round(c.hunger || 0), c.claims || 0, c.role ? FROLE_ORDER.indexOf(c.role) : -1, (c.tools.axe ? 1 : 0) | (c.tools.pick ? 2 : 0) | (c.tools.hammer ? 4 : 0), c.respT > 0 ? Math.ceil(c.respT) : 0]);
  return w;
};
Match.prototype.applyFac = function (w) {
  const fx = this.fx; fx.clock = w.c; if (w.n !== fx.night) fx.night = w.n; if (w.s !== fx.stage) { fx.stage = w.s; fx.t = 0; } const was = fx.nightOn; fx.nightOn = !!w.no; if (was !== fx.nightOn) Music.setMood(fx.nightOn ? 'ember' : 'hub');
  const seen = new Set(); this._mid = this._mid || new Map();
  for (const r of w.mb) { seen.add(r[0]); let m = this._mid.get(r[0]); if (!m) { const u = this.uid; m = new Mob(this, MOB_TYPES[r[1]], r[2], r[3]); this.uid = u; m.id = r[0]; this.mobs.push(m); this._mid.set(m.id, m); } m.tx = r[2]; m.ty = r[3]; m.st = MOB_ST[r[4]] || m.st; m.hp = r[5] / 100 * m.max; m.ang = r[6] / 100; m.t = r[7]; if (r[8]) m.flash = 0.06; m.z = r[9] / 100; if (r[10]) m.la = r[10] / 100; }
  for (const m of this.mobs) if (!seen.has(m.id)) { m.alive = false; this._mid.delete(m.id); } this.mobs = this.mobs.filter(m => m.alive);
  const sa = new Set(); this._aid = this._aid || new Map();
  for (const r of w.an) { sa.add(r[0]); let a = this._aid.get(r[0]); if (!a) { a = this.addAnimal(['deer', 'boar', 'critter'][r[1]], r[2], r[3], r[0]); this._aid.set(a.id, a); } a.tx = r[2]; a.ty = r[3]; a.ang = r[4] ? Math.PI : 0; if (a.alive && !r[5]) a.deadT = 0; a.alive = !!r[5]; a.st = ['graze', 'walk', 'run'][r[6]]; if (r[7]) a.flash = 0.06; }
  for (const a of this.animals) if (!sa.has(a.id)) { a.alive = false; a.deadT = 99; this._aid.delete(a.id); } this.animals = this.animals.filter(a => sa.has(a.id));
  if (w.su) for (const r of w.su) { const s = this.fsById.get(r[0]); if (!s) continue; s.hp = r[1]; s.max = r[2]; const p = r[3] / 100; if (p >= 1 && !s.done) this.facFinish(s, null, false); s.prog = p; s.lvl = r[4]; s.grown = r[5] / 100; s.tgtId = r[6]; s.fac = r[8]; if (s.type === 'flag' && s.done) { const T = this.teams[s.fac]; if (T) T.colony = s.id; } }
  if (w.nd) for (const [pi, hp] of w.nd) { const n = this.I.props[pi]; if (!n) continue; if (n.hp > 0 && hp <= 0 && n.type === 'tree') { n.fallT = 0; n.fallDir = 1; } if (hp < n.hp) n.shake = 0.3; n.hp = hp; }
  if (w.tm) for (const [id, col, mem, st] of w.tm) { const T = this.teams[id]; if (!T) continue; T.colony = col || null; T.members = mem.map(i => this.chars.find(c => c.id === i)).filter(Boolean); for (const c of T.members) { c.team = T; c.teamCol = T.col; } if (st) FBULK.forEach((r, i) => T.stash[r] = st[i]); }
  for (const [id, res, hun, cl, ri, tl, rt] of w.pr) { const c = this.chars.find(o => o.id === id); if (!c) continue; c.res = c.res || {}; FBULK.concat(['food', 'meat']).forEach((r, i) => c.res[r] = res[i]); c.hunger = hun; c.claims = cl; c.role = ri >= 0 ? FROLE_ORDER[ri] : null; c.tools = { axe: tl & 1, pick: tl & 2, hammer: tl & 4 }; c.respT = rt; }
};
Match.prototype.facClient = function (dt, k) {
  const fx = this.fx; fx.t += dt; fx.fade = Math.max(0, fx.fade - dt * 0.8); if (fx.big) fx.big.t -= dt; fx.clock += dt;
  if (fx.ship) { fx.ship.x += fx.ship.vx * dt; fx.ship.y += fx.ship.vy * dt; if (fx.t > 5) fx.ship = null; }
  if (fx.line) fx.line.t += dt; if (fx.stage === 'drop' && fx.t > 0.6 && !fx.said) { fx.said = 1; fx.line = { txt: 'This is for your crime scum!', t: 0 }; Sound.play('call', 1); }
  this.facCrates(dt); this.facStructTick(dt); this.updateShells(dt);
  const kk = 1 - Math.exp(-dt * 12); for (const m of this.mobs) { if (m.tx !== undefined) { const ox = m.x, oy = m.y; m.x += (m.tx - m.x) * kk; m.y += (m.ty - m.y) * kk; m.ph += dt * (2 + Math.hypot(m.x - ox, m.y - oy) / Math.max(dt, 1e-3) * 0.08); m.vx = (m.x - ox) / Math.max(dt, 1e-3); m.vy = (m.y - oy) / Math.max(dt, 1e-3); } m.flash -= dt; }
  for (const a of this.animals) { if (!a.alive) { a.deadT += dt; continue; } if (a.tx !== undefined) { const ox = a.x, oy = a.y; a.x += (a.tx - a.x) * kk; a.y += (a.ty - a.y) * kk; a.vx = (a.x - ox) / Math.max(dt, 1e-3); a.vy = (a.y - oy) / Math.max(dt, 1e-3); a.ph += dt * (1 + Math.hypot(a.vx, a.vy) * 0.08); } a.flash -= dt; }
  for (const q of this.cues) q.t -= dt; this.cues = this.cues.filter(q => q.t > 0);
};
// messages from a client to the host
Match.prototype.facMsg = function (c, msg) {
  if (!c || !c.alive && msg.t !== 'fia') return;
  if (msg.t === 'fbp' && FSTRUCT[msg.y]) this.facPlace(c, msg.y, msg.x | 0, msg.z | 0);
  else if (msg.t === 'fcf') { const tb = this.fsl.find(s => s.type === 'table' && s.done && s.fac === c.team.id && d2(s.x, s.y, c.x, c.y) < 50 * 50); if (tb) this.facCraft(c, msg.i); }
  else if (msg.t === 'fst') { const ch = this.fsl.find(s => s.type === 'chest' && s.done && s.fac === c.team.id && d2(s.x, s.y, c.x, c.y) < 50 * 50); if (ch) this.facStore(c, !!msg.p); }
  else if (msg.t === 'fup') { const f = this.fsById.get(msg.s); if (f && d2(f.x, f.y, c.x, c.y) < 60 * 60) this.facUpgrade(c, f); }
  else if (msg.t === 'frf') { const s = this.fsById.get(msg.s); if (s) this.facReinforce(c, s); }
  else if (msg.t === 'fia') this.facAnswer(msg.i, !!msg.y, c);
};

/* ================= hooks into the shared engine ================= */
(function () {
  const MP = Match.prototype;
  const bInter = MP.interactables; MP.interactables = function (c) { if (!this.fac) return bInter.call(this, c); const out = []; const near = this.lootNear(c.x, c.y, 22); for (const it of near) if (it.kind === 'gun' || (it.kind === 'item' && !this.canStack(c, it))) out.push({ type: 'loot', it, x: it.x, y: it.y, d: d2(c.x, c.y, it.x, it.y) }); for (const m of c.team.members) if (m !== c && m.alive && m.knocked && d2(c.x, c.y, m.x, m.y) < 24 * 24) out.push({ type: 'revive', m, x: m.x, y: m.y, hold: c.role === 'medic' ? 2.2 : 4.5, d: -100 }); this.facInteractables(c, out); out.sort((a, b) => a.d - b.d); if (c.bot && c.brain && c.brain.want) { const w = out.find(c.brain.want); if (w) return w; } return out[0] || null; };
  const bElim = MP.eliminate; MP.eliminate = function (t, src, kind) { if (this.fac) return this.facEliminate(t, src, kind); return bElim.call(this, t, src, kind); };
  const bDown = MP.down; MP.down = function (t, src, kind) { if (this.fac) { const mates = t.team.members.filter(m => m !== t && m.alive && !m.knocked); if (mates.length) { t.knocked = true; t.knockHp = 100; t.knockedBy = src; t.useT = 0; t.reloadT = 0; t.ads = false; Sound.play('down', this.vol(t.x, t.y)); if (t.isPlayer) UI.banner('YOU ARE KNOCKED', 'Your faction can revive you', '#ff4a6a', 2); else if (t.remote) this.tell(t, 'banner', ['YOU ARE KNOCKED', 'Your faction can revive you', '#ff4a6a']); if (t.bot) this.say(t, pick(["I'm down!", 'Help me up!'])); return; } return this.facEliminate(t, src, kind); } return bDown.call(this, t, src, kind); };
  const bDmg = MP.damage; MP.damage = function (t, amt, src, kind, ang, knock) { if (this.fac && !this.netClient) { if (t.role === 'guardian') amt *= 0.8; if (src && src.team && src.team !== t.team && !src.isMonster && !src.turret && src.alive !== undefined) { src.hostileTo = t.team.id; src.hostileT = this.t + 90; } if (this.fx.stage === 'drop') return 0; } return bDmg.call(this, t, amt, src, kind, ang, knock); };
  if (typeof BotAI !== 'undefined') { const bOH = BotAI.onHurt; BotAI.onHurt = function (t, src, M) { if (M && M.fac) return FacBrain.onHurt(t, src, M); return bOH.call(this, t, src, M); }; }
  const bShot = MP.shotBlocked; MP.shotBlocked = function (x, y) { if (!this.fac) return bShot.call(this, x, y); const I = this.I; if (I.wallAt(x, y + 7)) return 'wall'; const p = I.propHit(x, y + 7, 0); if (p) return p; return null; };
  const bHit = MP.roadBulletHit; MP.roadBulletHit = function (b) {
    if (!this.fac) return bHit.call(this, b);
    // walls and gates stop shots that aren't from their own faction — and take the damage
    const s = this.I.sAt(Math.floor(b.x / TS), Math.floor((b.y + 7) / TS)); if (s && s.done && !s.dead && FSTRUCT[s.type].blocksShots && !(b.owner && b.owner.team && b.owner.team.id === s.fac)) { if (!b.mob) this.facHurtStruct(s, b.dmg * 0.5, b.owner); b.life = 0; for (let i = 0; i < 3; i++) this.spawnParticle(b.x, b.y, { vx: rand(-60, 60), vy: rand(-60, 0), life: 0.3, size: 1, col: '#c89a62', grav: 200 }); return true; }
    if (!b.owner || b.owner.isMonster || b.mob) return false;
    for (const m of this.mobs) { if (!m.alive || !m.vulnerable || (b.hit && b.hit.includes(m))) continue; const z = m.z || 0; if (Math.abs(b.x - m.x) < m.r + 1 + (b.size || 1) && b.y > m.y - m.h - z * (m.type === 'burrower' ? 28 : 1) - 3 && b.y < m.y + 3) { m.hurt(b.dmg * (b.owner.role === 'hunter' ? 1.35 : 1), b.owner.turret ? null : b.owner, 'gun'); if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || []).push(m); return false; } b.life = 0; return true; } }
    for (const a of this.animals) { if (!a.alive) continue; if (Math.abs(b.x - a.x) < a.r + 2 && b.y > a.y - 12 && b.y < a.y + 3) { this.hurtAnimal(a, b.dmg, b.owner); b.life = 0; return true; } }
    return false;
  };
  const bExp = MP.roadExplode; MP.roadExplode = function (x, y, r, dmg, owner) { if (!this.fac) return bExp.call(this, x, y, r, dmg, owner); for (const m of this.mobs) { if (!m.alive) continue; const d = Math.sqrt(d2(m.x, m.y, x, y)); if (d < r + m.r) m.hurt(dmg * clamp(1 - d / (r + m.r), 0.35, 1), owner && owner.turret ? null : owner, 'explosion'); } for (const a of this.animals) if (a.alive && d2(a.x, a.y, x, y) < r * r) this.hurtAnimal(a, dmg * 0.7, owner); for (const s of this.fsl.slice()) if (s.done && d2(s.x, s.y, x, y) < (r + 8) ** 2 && !(owner && owner.team && owner.team.id === s.fac)) this.facHurtStruct(s, dmg * 0.8, owner); };
  const bUM = MP.updateMob; MP.updateMob = function (m, dt) { if (this.fac) return this.updateFacMob(m, dt); return bUM.call(this, m, dt); };
  const bDie = Mob.prototype.die; Mob.prototype.die = function (by) { const M = this.M; if (!M.fac) return bDie.call(this, by); if (!this.alive) return; this.alive = false; this.st = 'dead'; if (by && by.kills !== undefined && !by.isMonster) by.kills++; M.nev({ t: 'md', i: this.id }); M.mobDeathFx(this); const res = {}; const r = Math.random(); if (this.cave) { res.metal = randi(1, 3); if (r < 0.5) res.stone = 2; } else if (r < 0.45) res.metal = randi(1, 2); else if (r < 0.7) res.leaves = 2; if (Object.keys(res).length) M.dropItem({ kind: 'sack', res }, this.x, this.y, true); };
  const bPick = MP.pickup; MP.pickup = function (c, it, manual) { if (it.kind !== 'sack') return bPick.call(this, c, it, manual); if (it.taken || !c.res) return false; let left = 0; for (const r in it.res) { const got = this.facAdd(c, r, it.res[r]); it.res[r] -= got; left += it.res[r]; } if (left <= 0) this.takeLoot(it); if (c === this.focus) Sound.play('pickup', 0.6); return true; };
  const bUL = MP.updateLoot; MP.updateLoot = function (dt) { bUL.call(this, dt); if (!this.fac) return; for (const c of this.chars) { if (!c.alive || c.state !== 'ground' || c.knocked || !c.res) continue; for (const it of this.lootNear(c.x, c.y, 11)) if (!it.taken && it.kind === 'sack' && (!it.full || it.full !== this.facLoad(c))) { this.pickup(c, it, false); if (!it.taken) it.full = this.facLoad(c); } } };
  const bIN = MP.itemName; MP.itemName = function (it) { if (it.kind === 'sack') return 'Supplies'; return bIN.call(this, it); };
  const bDL = drawLoot; drawLoot = function (g, it, t) { if (it.kind === 'sack') return drawSack(g, it, t); return bDL(g, it, t); };
  const bMH = Mob.prototype.hurt; Mob.prototype.hurt = function (dmg, by, kind) { const M = this.M; if (M.fac && this.type === 'widow' && this.st === 'lamp') { this.st = 'stalk'; } return bMH.call(this, dmg, by, kind); };
  const G = Game, bTM = G.toggleMap; G.toggleMap = function () { if (this.match && this.match.fac) { this.mapOpen = !this.mapOpen; UI.show('#bigmap', this.mapOpen); Sound.play(this.mapOpen ? 'ui' : 'uiback'); return; } return bTM.call(this); };
  const bBM = G.drawBigMap; G.drawBigMap = function () { const m = this.match; if (!m || !m.fac) return bBM.call(this); const cv = $('#bigmapc'), S = Math.min(innerWidth, innerHeight) * 0.86; if (cv.width !== (S | 0)) { cv.width = S; cv.height = S; } const g = cv.getContext('2d'), I = m.I, k = S / I.N; g.imageSmoothingEnabled = false; g.drawImage(I.mini, 0, 0, S, S); const P = m.player;
    for (const s of m.fsl) if (s.type === 'flag' && !s.dead) { const T = m.teams[s.fac]; g.strokeStyle = T.col; g.lineWidth = 2; g.beginPath(); g.arc(s.x / TS * k, s.y / TS * k, FCOLONY[s.lvl].r * k, 0, TAU); g.stroke(); g.fillStyle = T.col; g.font = '12px Silkscreen, monospace'; g.textAlign = 'center'; g.fillText(T.name, s.x / TS * k, s.y / TS * k - FCOLONY[s.lvl].r * k - 4); }
    for (const cv2 of I.caves) { g.fillStyle = '#ff4a4a'; g.font = '13px monospace'; g.textAlign = 'center'; g.fillText('☠ ' + cv2.name, cv2.ent.x / TS * k, cv2.ent.y / TS * k); }
    for (const c of m.chars) if (c.alive && c.team === P.team) { g.fillStyle = c === P ? '#fff' : P.team.col; g.beginPath(); g.arc(c.x / TS * k, c.y / TS * k, c === P ? 5 : 3.5, 0, TAU); g.fill(); } };
  // the panels' buttons
  document.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (!b) return; const m = Game.match; if (!m || !m.fac) return; const P = m.player; e.preventDefault(); e.stopPropagation();
    switch (b.dataset.fx) {
      case 'close': FacUI.toggleBuild(m, false); break;
      case 'pick': { const k = b.dataset.k, D = FSTRUCT[k], col = P.team.colony && m.fsById.get(P.team.colony); if (D.lvl && (!col || col.lvl < D.lvl)) { UI.toast(col ? 'Upgrade your colony to level ' + D.lvl : 'Needs a colony', '#ff8a7a'); break; } m.bm.type = m.bm.type === k ? null : k; FacUI.syncBuild(m); Sound.play('ui', 0.6); break; }
      case 'craft': m.facCraft(P, b.dataset.i); setTimeout(() => m.facRenderPanel(), 120); break;
      case 'upg': m.facUpgrade(P, m.facPanel.s); setTimeout(() => m.facRenderPanel(), 150); break;
      case 'put': m.facStore(P, true); setTimeout(() => m.facRenderPanel(), 150); break;
      case 'take': m.facStore(P, false); setTimeout(() => m.facRenderPanel(), 150); break;
      case 'pclose': Game.closeModal(); m.facPanel = null; break;
      case 'inv': FacUI.answer(m, b.dataset.v === '1'); break;
    } }, true);
  // mouse wheel / trackpad over the build menu scrolls it (sideways when it's one row), and never switches weapons
  const bl = document.getElementById('facbuild'); if (bl) bl.addEventListener('wheel', e => { const l = bl.querySelector('.fbl'); if (!l) return; e.preventDefault(); e.stopPropagation(); const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
    if (l.scrollWidth > l.clientWidth + 2) l.scrollLeft += d; else l.scrollTop += d; FacUI.scrollX = l.scrollLeft; FacUI.scrollY = l.scrollTop; }, { passive: false });
  if (bl) bl.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('fbl')) { FacUI.scrollX = e.target.scrollLeft; FacUI.scrollY = e.target.scrollTop; } }, true);
  addEventListener('keydown', e => { const m = Game.match; if (!m || !m.fac || !FacUI.inv) return; const k = e.key.toLowerCase(); if (k === 'y') FacUI.answer(m, true); else if (k === 'n') FacUI.answer(m, false); });
})();
