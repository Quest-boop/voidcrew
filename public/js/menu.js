'use strict';
/* ===================== VOIDCREW ROYALE — game shell, menus, shop, locker, ranks, HUD ===================== */
const $ = s => document.querySelector(s);
const SQUAD_CMDS = [{ id: 'follow', label: 'Follow me' }, { id: 'free', label: 'Stay close (default)' }, { id: 'hold', label: 'Hold this spot' }, { id: 'roam', label: 'Loot on your own' }, { id: 'attack', label: 'Attack my target' }, { id: 'heals', label: 'Need heals!' }, { id: 'ammo', label: 'Need ammo!' }];
const UI = {
  inviteCard() {
    const inv = Party.invites[Party.invites.length - 1]; if (!inv) return;
    if (Game.mode === 'match') { UI.toast(inv.name + ' invited you to a party — open PARTY after your match', '#4af0ff'); return; }
    let el = $('#invcard'); el.innerHTML = `<b>${esc(inv.name)}</b> invited you to their party<div><button class="btn sm" data-act="paccept" data-code="${inv.code}">JOIN</button><button class="btn sm ghost" data-act="pdecline" data-code="${inv.code}">DECLINE</button></div>`; UI.show('#invcard', true);
    clearTimeout(this._ict); this._ict = setTimeout(() => UI.show('#invcard', false), 20000);
  },
  _p: '', _pc: '',
  banner(title, sub, col, dur) { const b = $('#banner'); b.innerHTML = `<div class="bt" style="color:${col};text-shadow:0 0 18px ${col}">${esc(title)}</div><div class="bs">${esc(sub || '')}</div>`; b.style.setProperty('--dur', (dur || 3.2) + 's'); b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); },
  hurtFlash(storm) { const h = $('#hurt'); h.classList.toggle('storm', !!storm); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); },
  prompt(s, col) { if (s === this._p && col === this._pc) return; this._p = s; this._pc = col; const p = $('#prompt'); p.textContent = s; p.style.opacity = s ? 1 : 0; p.style.borderColor = p.style.color = col || '#ffd04a'; },
  show(id, on) { $(id).classList.toggle('hidden', !on); },
  toast(s, col) { const t = $('#toast'); t.textContent = s; t.style.color = col || '#fff'; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); },
  feed(list) { $('#feed').innerHTML = list.filter(f => f.t > 0).map(f => `<div>${f.html}</div>`).join(''); },
  shards() { $('#shards').textContent = Save.data.shards.toLocaleString(); const d = Save.data; $('#lvl').textContent = d.level; $('#xpbar').style.width = (100 * d.xp / xpForLevel(d.level)) + '%'; const r = rankOf(d.rp); $('#rankmini').textContent = r.name; $('#rankmini').style.color = r.c; }
};

/* little pixel character preview used in the menu, shop and locker */
function drawPreview(cv, look, t, opts) {
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height);
  opts = opts || {}; const aim = opts.aim !== undefined ? opts.aim : 0.35 + Math.sin(t * 0.7) * 0.25;
  drawAstronaut(g, cv.width / 2, cv.height - 4, { look, aim, moving: !!opts.walk, moveAng: 0, phase: t * 9, recoil: 0, flash: 0, gun: opts.gun === undefined ? 'rifle' : opts.gun, t, noShadow: false });
}
function eqLook() { return lookFromEq(Save.data.eq); }

const Game = {
  mode: 'boot', PS: 3, IW: 480, IH: 270, match: null, paused: false, last: 0, menuT: 0,
  async boot() {
    this.canvas = $('#game'); this.g = this.canvas.getContext('2d'); this.ui = $('#ui'); this.ug = this.ui.getContext('2d');
    CG.loadingStart(); await CG.init(); CG.loadingStart();
    Save.load(); Party.init();
    Input.init(this.canvas); this.bindUI(); this.bindTouch();
    addEventListener('resize', () => this.resize()); this.resize();
    this.setupVideo();
    this.toMenu(true);
    if (document.fonts && document.fonts.ready) { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch (e) { } }
    CG.loadingStop(); $('#loading').classList.add('hidden');
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'match' && !this.paused) this.pause(true); });
    requestAnimationFrame(ts => this.loop(ts));
  },
  setupVideo() {
    const v = $('#bgvid'); this.videoOK = false; if (!v) return;
    const ok = () => { if (this.videoOK) return; this.videoOK = true; document.body.classList.add('hasvideo'); };
    v.addEventListener('playing', ok); v.addEventListener('timeupdate', () => { if (v.currentTime > 0.05) ok(); });
    if (!v.paused && v.readyState >= 2) ok();
    v.addEventListener('error', () => { this.videoOK = false; document.body.classList.remove('hasvideo'); });
    const s = v.querySelector('source'); if (s) s.addEventListener('error', () => { this.videoOK = false; document.body.classList.remove('hasvideo'); });
    try { const p = v.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
  },
  zoomBy(dz) { const s = Save.data.settings; const z = clamp((s.zoom || 0) + dz, -1, 2); if (z === (s.zoom || 0)) return; s.zoom = z; Save.save(); this.resize(); UI.toast('Zoom: ' + ['FAR', 'NORMAL', 'CLOSE', 'CLOSER'][z + 1], '#4af0ff'); },
  resize() {
    const W = innerWidth, H = innerHeight;
    this.PS = Math.max(2, Math.round(Math.min(W / 480, H / 270))); if (W < 700 && H < 700) this.PS = 2;
    const z = Save.data && Save.data.settings ? Save.data.settings.zoom || 0 : 0; this.PS = Math.max(2, this.PS + z + (this.mode === 'match' ? this.dz || 0 : 0)); // zoom: bigger pixels = closer camera
    this.IW = Math.ceil(W / this.PS); this.IH = Math.ceil(H / this.PS);
    const c = this.canvas; c.width = this.IW; c.height = this.IH; c.style.width = this.IW * this.PS + 'px'; c.style.height = this.IH * this.PS + 'px'; this.g.imageSmoothingEnabled = false;
    const dpr = Math.min(2, devicePixelRatio || 1); this.dpr = dpr; this.ui.width = Math.round(W * dpr); this.ui.height = Math.round(H * dpr); this.ui.style.width = W + 'px'; this.ui.style.height = H + 'px';
    [this.lightC, this.lightG] = mkCanvas(this.IW, this.IH);
    const [vc, vg] = mkCanvas(this.IW, this.IH); const grd = vg.createRadialGradient(this.IW / 2, this.IH / 2, Math.min(this.IW, this.IH) * 0.35, this.IW / 2, this.IH / 2, Math.max(this.IW, this.IH) * 0.75);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.5)'); vg.fillStyle = grd; vg.fillRect(0, 0, this.IW, this.IH); this.vignette = vc;
  },
  loop(ts) {
    const dt = Math.min(0.05, (ts - (this.last || ts)) / 1000); this.last = ts;
    try { this.frame(dt); } catch (e) { console.error(e); }
    Input.endFrame(); requestAnimationFrame(t => this.loop(t));
  },
  frame(dt) {
    const g = this.g, u = this.ug; u.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); u.clearRect(0, 0, innerWidth, innerHeight);
    this.menuT += dt;
    if (this.mode === 'match' && this.match) {
      const m = this.match;
      const team = m.mode.size > 1;
      if (m.fac && (FacUI.open || (m.bm && m.bm.type)) && Input.hit('escape') && $('#modal').classList.contains('hidden') && !this.paused) { if (m.bm && m.bm.type) { m.bm.type = null; FacUI.syncBuild(m); } else FacUI.toggleBuild(m, false); Input.pressed.escape = false; }
      if (team && !m.coop && !m.fac && !m.netClient && !this.paused && (Input.hit('t') || Input.tb.squad === 'tap')) this.toggleCmds();
      if (m.road) { const want = m.player && m.player.seat ? -1 : 0; if ((this.dz || 0) !== want && this.PS + want >= 2) { this.dz = want; this.resize(); } if (this.wsOpen && Math.random() < 0.1) { const s = m.stash; if (s.scrap + ',' + s.wire + ',' + s.chem !== this._wsStash) this.renderWorkshop(); } if (this.wsOpen && m.player && m.player.seat !== 'b0' && m.player.seat !== 'b1') this.closeModal(); }
      if (this.cmdOpen) { for (let i = 1; i <= SQUAD_CMDS.length; i++) if (Input.hit(String(i))) { this.giveOrder(SQUAD_CMDS[i - 1].id); break; } if (Input.hit('escape')) { this.toggleCmds(false); Input.pressed.escape = false; } }
      if (Input.hit('escape') && this._fromPause && !$('#modal').classList.contains('hidden')) this.closeModal();
      else if ((Input.hit('escape') || Input.hit('p') || Input.tb.pause === 'tap') && !m.over && $('#modal').classList.contains('hidden')) this.pause(!this.paused);
      if (Input.hit('m') || Input.hit('tab') || Input.tb.map === 'tap') this.toggleMap();
      if (Input.hit('=') || Input.hit('+')) this.zoomBy(1); if (Input.hit('-') || Input.hit('_')) this.zoomBy(-1);
      if (!this.paused || m.net) m.update(dt);
      m.render(g); m.renderUI(u);
      this.hudT = (this.hudT || 0) - dt; if (this.hudT <= 0) { this.hudT = 0.1; this.updateHud(m); }
      if (this.mapOpen) this.drawBigMap();
    } else if (this.mode === 'menu' || this.mode === 'results') {
      if (Net.role === 'host' && Net.m && Net.active()) Net.m.update(dt); // keep the match running for friends still playing
      // live attract-mode match behind the menu when the video is not available
      if (!this.videoOK) {
        if (!this.attract || this.attract.restartLater || this.attract.t > 240) this.attract = new Match({ mode: 'quads', attract: true });
        this.attract.update(dt); this.attract.render(g);
      } else { g.fillStyle = '#05040f'; g.fillRect(0, 0, this.IW, this.IH); }
      if (this.mode === 'menu') { const pv = $('#preview'); if (pv && !document.hidden) drawPreview(pv, eqLook(), this.menuT, { walk: false }); }
      if (this.shopOpen) this.animShop();
    }
    document.body.classList.toggle('nocursor', this.mode === 'match' && !this.paused && !this.mapOpen && !this.cmdOpen && !Input.usingTouch);
  },

  /* ---------------- menu ---------------- */
  toMenu(first) {
    if (Net.role) Net.stop(); document.body.classList.remove('nightmode'); document.body.classList.remove('sectormode'); document.body.classList.remove('roadmode'); document.body.classList.remove('heistmode'); document.body.classList.remove('facmode'); document.body.classList.remove('facbuild'); UI.show('#facres', false); UI.show('#facbuild', false); UI.show('#facinv', false); FacUI.open = false; document.body.classList.remove('heistfly'); this.mode = 'menu'; this.match = null; this.paused = false; this.mapOpen = false; this.cmdOpen = false; UI.show('#cmds', false);
    ['#hud', '#touch', '#results', '#pause', '#modal', '#bigmap'].forEach(id => UI.show(id, false)); UI.prompt('');
    UI.show('#menu', true); document.body.classList.add('inmenu'); UI.shards(); this.renderParty(); Music.setMood('hub'); Music.intensity = 0;
    const v = $('#bgvid'); if (v) { try { const p = v.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
  },
  renderParty() {
    const el = $('#party'); if (!el) return; const ms = Party.members, n = Party.othersOnline();
    const oc = $('#onlinecount'); if (oc) oc.textContent = Party.online() ? `Online + ${n} other${n === 1 ? '' : 's'}` : Party.status === 'connecting' ? 'Connecting…' : 'Offline';
    el.innerHTML = `<div class="plabel">PARTY <i>${Party.inParty() ? ms.length + ' players' : 'just you'}</i></div><div class="pmem">${ms.map(m => `<span class="pm" title="${esc(m.name)}"><b>${esc(m.name)}</b>${m.code === Party.leader ? '<i>★</i>' : ''}</span>`).join('')}</div>
      <button class="pinv" data-act="party">${Party.inParty() ? '☰ PARTY' : '+ START PARTY'}${Party.invites.length ? ` <em>${Party.invites.length}</em>` : ''}</button>`;
    if (this.partyOpen) this.renderPartyPanel();
  },
  openPartyPanel() { this.partyOpen = true; this.openModal('<div id="ppanel"></div>', 'partym'); this.renderPartyPanel(); },
  renderPartyPanel() {
    if (document.activeElement && document.activeElement.id === 'ppname') { if (!this._pblur) { this._pblur = true; document.activeElement.addEventListener('blur', () => { this._pblur = false; setTimeout(() => this.renderPartyPanel(), 200); }, { once: true }); } return; }
    const box = $('#ppanel'); if (!box || $('#modal').classList.contains('hidden')) { this.partyOpen = false; return; }
    const inP = new Set(Party.members.map(m => m.code)); const others = Party.list.filter(e => e.code !== Party.code);
    const nameVal = ($('#ppname') && document.activeElement === $('#ppname')) ? $('#ppname').value : Save.data.name;
    box.innerHTML = `<div class="mt">PARTY</div>
      <div class="prow"><label>YOUR NAME</label><input id="ppname" maxlength="16" value="${esc(nameVal)}"><button class="btn sm" data-act="pname">SAVE</button></div>
      ${Party.invites.length ? `<div class="psec">INVITES</div>${Party.invites.map(i => `<div class="pline inv"><b>${esc(i.name)}</b><span>invited you</span><button class="btn sm" data-act="paccept" data-code="${i.code}">JOIN</button><button class="btn sm ghost" data-act="pdecline" data-code="${i.code}">✕</button></div>`).join('')}` : ''}
      <div class="psec">IN YOUR PARTY · ${Party.members.length}/${PARTY_MAX}</div>
      ${Party.members.map(m => `<div class="pline"><b>${esc(m.name)}</b><span>${m.code === Party.leader ? '★ leader' : ''}${m.code === Party.code ? ' (you)' : ''}</span>${Party.isLeader() && m.code !== Party.code ? `<button class="btn sm ghost" data-act="pkick" data-code="${m.code}">KICK</button>` : ''}</div>`).join('')}
      ${Party.inParty() ? `<button class="btn sm ghost" data-act="pleave">LEAVE PARTY</button>` : ''}
      <div class="psec">ONLINE NOW · ${others.length}</div>
      <div class="plist">${!Party.online() ? `<div class="pnone">${Party.status === 'connecting' ? 'Connecting to the online lobby…' : 'Offline — check your internet connection'}</div>` : others.length ? others.map(e => `<div class="pline"><b>${esc(e.name)}</b><span>${e.st === 'match' ? 'in a match' : 'in the menu'}${e.p > 1 ? ' · party of ' + e.p : ''}</span>${inP.has(e.code) ? '<span class="ok">in party</span>' : Party.isLeader() ? `<button class="btn sm" data-act="pinvite" data-code="${e.code}">INVITE</button>` : ''}</div>`).join('') : '<div class="pnone">Nobody else is online right now. Send a friend the game file and have them open it!</div>'}</div>
      <div class="note sm">${Party.isLeader() ? 'Invite friends, then hit PLAY and pick any mode — empty slots fill with bots.' : 'Your party leader picks the mode and starts the match.'}</div>
      <button class="btn ghost" data-act="close">CLOSE</button>`;
  },
  openModal(html, cls) { const m = $('#modal'); m.className = cls || ''; $('#modal .mbox').innerHTML = html; UI.show('#modal', true); Sound.play('ui'); },
  closeModal() { UI.show('#modal', false); this.shopOpen = false; this.partyOpen = false; Sound.play('uiback'); if (this._fromPause) { this._fromPause = false; if (this.mode === 'match' && this.paused) UI.show('#pause', true); } },
  /* ---------- PLAY → game mode select ---------- */
  /* ---------- Player-made modes: the AI mode designer ---------- */
  customStudio(text, result) {
    const L = CustomMode.list(), ex = ['Zombie horde in a blizzard, shotguns only, 3 nights', 'Sniper king of the hill at sunset', 'Neon deathmatch, fast movement, first to 20 kills', 'Blood moon survival with friends, no building, huge waves', 'Rocket chaos on a toxic island with infinite ammo', 'Build a colony in the snow, easy monsters'];
    const card = r => `<div class="cmcard"><div class="cmh"><b>${esc(r.name)}</b><span>${esc(CM_TOOLS[0].opts.find(o => o.id === r.base).label)}${r.obj ? ' · ' + esc(CM_TOOLS[1].opts.find(o => o.id === r.obj).label) : ''}</span></div><p>${esc(r.desc)}</p>
      <div class="cmrow"><button class="btn sm gold" data-act="cplay" data-id="${r.id}">▶ PLAY</button><button class="btn sm ghost" data-act="cshare" data-id="${r.id}">SHARE</button><button class="btn sm ghost" data-act="cedit" data-id="${r.id}">EDIT</button><button class="btn sm ghost cmdel" data-act="cdel" data-id="${r.id}">✕</button></div></div>`;
    let res = '';
    if (result) { const r = result.recipe; this.cmDraft = r;
      res = `<div class="cmlog">${result.steps.map((s, i) => `<div class="cml" style="animation-delay:${i * 0.16}s"><i>${s.icon}</i><span>${s.t}${s.s ? `<em>${esc(s.s)}</em>` : ''}</span></div>`).join('')}</div>
      ${result.matched <= 1 ? '<div class="note sm">I didn\'t recognise much in that description, so I filled in the gaps myself. Try words like a theme (snow, neon, blood moon), a goal (deathmatch, king of the hill, zombies) or weapons (shotguns, snipers).</div>' : ''}
      ${result.unknown.length ? `<div class="note sm">I don't have presets for: ${result.unknown.map(w => '<b>' + esc(w) + '</b>').join(', ')} — so those parts are left out.</div>` : ''}
      <div class="cmresult" style="animation-delay:${result.steps.length * 0.16}s">${card(Object.assign({}, r, { id: 'draft' })).replace(/data-act="cplay" data-id="draft"/, 'data-act="cplaydraft"').replace(/<button class="btn sm ghost" data-act="cshare"[^>]*>SHARE<\/button>/, '').replace(/<button class="btn sm ghost" data-act="cedit"[^>]*>EDIT<\/button>/, '').replace(/<button class="btn sm ghost cmdel"[^>]*>✕<\/button>/, '<button class="btn sm" data-act="cinstall">⬇ INSTALL</button><button class="btn sm ghost" data-act="cagain">↻ TRY AGAIN</button>')}</div>`; }
    this.openModal(`<div class="mt cmt">✨ PLAYER-MADE MODES</div>
      <div class="note sm">Describe the game mode you want. The mode designer AI picks from its preset tools — worlds, goals, themes, weapons, monsters and rules — to build it. It runs right in your game, free.</div>
      <textarea id="cmtext" maxlength="280" placeholder="e.g. a zombie horde at night in the snow, shotguns only, survive 3 nights with my friends">${esc(text || '')}</textarea>
      <div class="cmex">${ex.map(e => `<button class="chip" data-act="cex" data-t="${esc(e)}">${esc(e)}</button>`).join('')}</div>
      <button class="btn big gold" data-act="cmake">✨ CREATE MODE</button>
      ${res}
      <div class="cmsec">INSTALLED MODES (${L.length})</div>
      ${L.length ? L.map(card).join('') : '<div class="note sm">Nothing installed yet. Create a mode and press INSTALL to keep it here.</div>'}
      <div class="cmimp"><input id="cmcode" placeholder="Paste a friend's mode code (VC-…)" maxlength="2000"><button class="btn sm" data-act="cimport">ADD</button></div>
      <button class="btn ghost" data-act="play">BACK</button>`, 'cmm');
    const ta = $('#cmtext'); if (ta) { ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.cmMake(); } }); if (!result) setTimeout(() => { try { ta.focus(); } catch (e) { } }, 50); }
    const ci = $('#cmcode'); if (ci) ci.addEventListener('keydown', e => e.stopPropagation());
  },
  cmMake(again) {
    const t = (($('#cmtext') || {}).value || '').trim(); if (t.length < 3) { UI.toast('Describe your mode first', '#ffb347'); return; }
    this.cmTries = again ? (this.cmTries || 0) + 1 : 0; const res = ModeAI.compose(t, this.cmTries * 7919); Sound.play('levelup', 0.5); this.customStudio(t, res);
    const r = document.querySelector('.cmresult'); if (r) setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
  },
  cmPlay(r) {
    r = CustomMode.clean(r); if (!r) return; const d = Save.data; d.lastGame = 'custom'; d.lastCustom = r; d.lastMode = CustomMode.teamMode(r); Save.save();
    if (Party.inParty() && !Party.isLeader()) { UI.toast('Your party leader picks the mode and starts the match', '#4af0ff'); return; }
    this.launch(d.lastMode, CustomMode.flags(r));
  },
  lastFlags() { const d = Save.data; if (d.lastGame === 'custom' && d.lastCustom) { const r = CustomMode.clean(d.lastCustom); if (r) return CustomMode.flags(r); } return { night: d.lastGame === 'night', sector: d.lastGame === 'sector', road: d.lastGame === 'road', heist: d.lastGame === 'heist', fac: d.lastGame === 'fac' }; },
  playFlow() {
    const d = Save.data;
    this.openModal(`<div class="gmt">SELECT GAME MODE</div>
      <button class="cmbar" data-act="cstudio"><b>✨ PLAYER-MADE MODES</b><span>Describe any game mode in your own words — the built-in AI builds it for you${CustomMode.list().length ? ' · ' + CustomMode.list().length + ' installed' : ''}</span><i>NEW</i></button>
      <div class="gmodes">
        <button class="gmc road hero" data-act="game" data-g="road"><canvas class="gmart" data-art="road" width="520" height="210"></canvas>
          <span class="gtag gold">★ MAIN STORY · CO-OP</span><div class="gmi"><b>A LONG ROAD</b><i>Grandma Gene wants you home for Christmas. Patch up the old truck and drive the long, haunted road there — and every 8 minutes, HE comes.</i><em>SOLO OR CO-OP · ~17 MIN JOURNEY</em></div></button>
        <button class="gmc fac" data-act="game" data-g="fac"><canvas class="gmart" data-art="fac" width="200" height="112"></canvas>
          <span class="gtag orange">NEW · SURVIVAL</span><div class="gmi"><b>FACTIONS</b><i>Dumped on a huge planet for your crimes. Gather, build, claim land for a colony — and survive the night.</i><em>SOLO OR PARTY · NPC FACTIONS</em></div></button>
        <button class="gmc br" data-act="game" data-g="br"><canvas class="gmart" data-art="br" width="200" height="112"></canvas>
          <span class="gtag">CLASSIC</span><div class="gmi"><b>BATTLE ROYALE</b><i>40 astronauts drop onto an alien island. Loot, fight, outrun the Void — be the last crew standing.</i><em>SOLOS · DUOS · TRIOS · QUADS</em></div></button>
        <button class="gmc night" data-act="game" data-g="night"><canvas class="gmart" data-art="night" width="200" height="112"></canvas>
          <span class="gtag red">PVPVE</span><div class="gmi"><b>SURVIVE THE NIGHT</b><i>A pitch-black island. Only your gun light. 30 seconds in, something crashes from the sky — and it hunts everyone.</i><em>LAST CREW ALIVE WINS</em></div></button>
        <button class="gmc sector" data-act="game" data-g="sector"><canvas class="gmart" data-art="sector" width="200" height="112"></canvas>
          <span class="gtag teal">NEW · CO-OP</span><div class="gmi"><b>DEAD SECTOR</b><i>Stealth horror in a ruined colony city. No rivals — just your crew, four objectives, and the thing in the vents.</i><em>SOLO OR CO-OP · ESCAPE TO WIN</em></div></button>
        <button class="gmc heist" data-act="game" data-g="heist"><canvas class="gmart" data-art="heist" width="200" height="112"></canvas>
          <span class="gtag green">NEW · CO-OP HEIST</span><div class="gmi"><b>DROPSHIP HEIST</b><i>Fly your shuttle to a giant dropship, fight down four decks of halls and little rooms, steal the vaultcore — and kill what lives in the vents.</i><em>SOLO OR CO-OP · BOSS FIGHT</em></div></button>
      </div>
      <button class="btn ghost" data-act="close">BACK</button>`, 'gm');
    this.gmT = 0; this.gmLoop();
  },
  gmLoop() {
    const cvs = [...document.querySelectorAll('.gmart')]; if (!cvs.length || $('#modal').classList.contains('hidden')) { this.gmArt = null; return; }
    if (!this.gmArt) { this.gmArt = { look: [0, 1, 2, 3].map(() => randomLook()), mon: new Fleshweaver({}, 150, 74), last: performance.now() }; this.gmArt.mon.state = 'hunt'; this.gmArt.mon.mass = 1.2; }
    const now = performance.now(), dt = Math.min(0.05, (now - this.gmArt.last) / 1000); this.gmArt.last = now; this.gmT += dt; this.gmArt.dt = dt;
    for (const cv of cvs) { const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; if (cv.dataset.art === 'br') drawBRArt(g, cv.width, cv.height, this.gmT, this.gmArt); else if (cv.dataset.art === 'night') drawNightArt(g, cv.width, cv.height, this.gmT, this.gmArt); else if (cv.dataset.art === 'road') drawRoadArt(g, cv.width, cv.height, this.gmT, this.gmArt); else if (cv.dataset.art === 'heist') drawHeistArt(g, cv.width, cv.height, this.gmT, this.gmArt); else if (cv.dataset.art === 'fac') drawFacArt(g, cv.width, cv.height, this.gmT); else drawSectorArt(g, cv.width, cv.height, this.gmT, this.gmArt); }
    requestAnimationFrame(() => this.gmLoop());
  },
  offlineModes(game) {
    const d = Save.data; game = game || d.lastGame || 'br'; d.lastGame = game; const night = game === 'night', sector = game === 'sector';
    if (sector) return this.sectorModes();
    if (game === 'road') return this.roadModes();
    if (game === 'heist') return this.heistModes();
    if (game === 'fac') return this.facModes();
    const card = (k, ic) => `<button class="mode ${d.lastMode === k ? 'sel' : ''}" data-act="pickmode" data-m="${k}"><span class="ic">${ic}</span><b>${MODES[k].n.toUpperCase()}</b><i>${MODES[k].size === 1 ? (night ? 'Alone in the dark' : 'Every astronaut for themselves') : 'Teams of ' + MODES[k].size + ' · bots fill your squad'}</i></button>`;
    const r = rankOf(d.rp);
    this.openModal(`<div class="mt ${night ? 'nightt' : ''}">${night ? 'SURVIVE THE NIGHT' : 'BATTLE ROYALE'}</div>
      ${night ? `<div class="note night">The island is pitch black — your gun light is all you get (<b>F</b> toggles it). Gunfire, sprinting and light draw the thing to you. Shoot it enough and it <b>shatters for ${NIGHT.stun}s</b> — use that time to run. Last crew alive wins.</div>` : ''}
      <div class="modes">${card('solos', '◉')}${card('duos', '◉◉')}${card('trios', '◉◉◉')}${card('quads', '◉◉◉◉')}</div>
      ${night ? '' : `<div class="toggle"><button class="${!d.ranked ? 'on' : ''}" data-act="ranked" data-v="0">CASUAL</button><button class="${d.ranked ? 'on' : ''}" data-act="ranked" data-v="1">RANKED <i style="color:${r.c}">${r.name}</i></button></div>`}
      <button class="btn big ${night ? 'red' : ''}" data-act="start">▶ DROP IN</button><button class="btn ghost" data-act="play">BACK</button>`, night ? 'nightm' : '');
  },
  sectorModes() {
    const d = Save.data; const nm = { solos: 'SOLO', duos: 'DUO', trios: 'TRIO', quads: 'SQUAD' };
    const card = (k, ic) => `<button class="mode ${d.lastMode === k ? 'sel' : ''}" data-act="pickmode" data-m="${k}"><span class="ic">${ic}</span><b>${nm[k]}</b><i>${MODES[k].size === 1 ? 'Just you and the dark' : 'Crew of ' + MODES[k].size + ' · bots join you'}</i></button>`;
    this.openModal(`<div class="mt sectort">DEAD SECTOR</div>
      <div class="note sector">Sneak through a dead colony city and complete <b>4 objectives</b> to call extraction: <b>restore power</b> at the substation, <b>send a rescue ping</b> from the comms relay (loud!), <b>find the keycards</b> and open the transit gate together, and <b>seal the fuel leak</b> — throw flares to lure it away. Kill your light (<b>F</b>), walk instead of sprint, and listen for the vents.</div>
      <div class="modes">${card('solos', '◉')}${card('duos', '◉◉')}${card('trios', '◉◉◉')}${card('quads', '◉◉◉◉')}</div>
      <button class="btn big teal" data-act="start">▶ ENTER THE SECTOR</button><button class="btn ghost" data-act="play">BACK</button>`, 'sectorm');
  },
  roadModes() {
    const n = Party.inParty() ? Party.members.length : 1;
    this.openModal(`<div class="mt roadt">A LONG ROAD</div>
      <div class="note road"><b>Grandma Gene wants you home for Christmas.</b> Patch up the broken-down truck in your garage, then drive the long road to her house — about 17 minutes if you never take a wrong turn.<br><br>
      <b>Driver</b> steers (WASD / left stick). <b>Navigator</b> rides shotgun with the map and calls the turns — the road forks, and the wrong way is a dead end. Everyone else rides in the <b>back</b>: shoot, and build guns, flares and repairs at the <b>workshop</b> from parts you salvage. Stop at <b>Volt-N-Go</b> stations to charge the truck.<br><br>
      <b style="color:#ff4a4a">Every 8 minutes: He's coming.</b> When the countdown hits zero, get in and floor it.</div>
      <div class="note sm">${n > 1 ? `Your party of ${n} rides together.` : 'Alone? You can read the map while you drive (M / MAP). Invite friends from PARTY to ride with you.'}${n > 4 ? ' <b style="color:#ff8a7a">The truck seats 4.</b>' : ''}</div>
      <button class="btn big gold" data-act="start">▶ HIT THE ROAD</button><button class="btn ghost" data-act="play">BACK</button>`, 'roadm');
  },
  facModes() {
    const n = Party.inParty() ? Party.members.length : 1;
    this.openModal(`<div class="mt fact">FACTIONS</div>
      <div class="note fac"><b>A penal transport dumps you on a huge, wild planet — "This is for your crime scum!"</b><br><br>
      Open your supply crate for a <b>role</b> and a kit (Builder, Gatherer, Hunter, Medic or Guardian). Chop trees for <b>wood</b>, mine rocks for <b>stone</b>, pick bushes for <b>leaves</b>. Build a <b>Manufacture Table</b>, craft a <b>Colony Claim</b> and plant your flag on unowned land.<br><br>
      Then build: walls, gates, spikes, beds, turrets, mortars. <b style="color:#ff8a3a">Days are calm — but at night the monsters come out</b>, and only your walls keep them off you. The caves hold metal… and things that never sleep. Survive ${FAC.NIGHTS} nights.</div>
      <div class="note sm">${n > 1 ? `Your party of ${n} lands together as one faction.` : 'You land alone.'} Up to ${FAC.PLAYERS} convicts — NPCs fill every empty spot, start alone, and build colonies of their own. Recruit anyone by walking up and holding E.</div>
      <button class="btn big orange" data-act="start">▶ DROP IN</button><button class="btn ghost" data-act="play">BACK</button>`, 'facm');
  },
  heistModes() {
    const n = Party.inParty() ? Party.members.length : 1;
    this.openModal(`<div class="mt heistt">DROPSHIP HEIST</div>
      <div class="note heist"><b>Steal the vaultcore from the DSV-9 Cerberus.</b> One of you takes the <b>pilot seat</b> and flies the shuttle to the dropship — dock <b>slowly</b> at an airlock with <b>nobody inside</b>, and stay out of the patrol drones' searchlights. Everyone else shoots debris out of the way.<br><br>
      Inside, fight down <b>four decks</b> of narrow halls and little rooms. Every lift needs the whole crew on it. Override the vault door, take the core off the pedestal…<br><br>
      <b style="color:#ff4a4a">…and something comes out of the vent.</b> Bait its charge into the pillars, seal the vents, shoot the glowing sacs — then carry the core all the way back to your shuttle.</div>
      <div class="note sm">${n > 1 ? `Your party of ${n} goes in together.` : 'Solo works fine. Invite friends from PARTY to pull the job together.'}${n > 4 ? ' <b style="color:#ff8a7a">The shuttle holds 4.</b>' : ''}</div>
      <button class="btn big green" data-act="start">▶ START THE HEIST</button><button class="btn ghost" data-act="play">BACK</button>`, 'heistm');
  },
  launch(mode, o) {
    if (Party.inParty() && !Party.isLeader()) { UI.toast('Your party leader picks the mode and starts the match', '#4af0ff'); return; }
    if ((o.road || o.heist || o.fac) && !Party.inParty()) mode = 'solos';
    if (Party.inParty()) {
      const n = Party.members.length;
      if (o.sector && n > 4) { UI.toast('Dead Sector crews hold up to 4 players', '#ffb347'); return; }
      if (o.road && n > 4) { UI.toast('The truck only seats 4 — make a smaller party', '#ffb347'); return; }
      if (o.heist && n > 4) { UI.toast('The shuttle only holds 4 — make a smaller party', '#ffb347'); return; }
      if (o.sector && MODES[mode].size < n) mode = ['solos', 'duos', 'trios', 'quads'][n - 1];
      if (o.fac && n > 6) { UI.toast('A faction starts with up to 6 people — make a smaller party', '#ffb347'); return; }
      if (o.road || o.heist) mode = ['solos', 'duos', 'trios', 'quads'][n - 1];
      if (o.fac) mode = n <= 4 ? ['solos', 'duos', 'trios', 'quads'][n - 1] : 'quads';
      if (Net.partyStart(mode, o)) return;
    }
    this.startMatch(mode, o);
  },
  startMatch(mode, o) {
    o = o || {}; this.closeModal(); UI.show('#menu', false); $('#fade').classList.add('on'); UI.show('#gen', true);
    Save.data.lastMode = mode; Save.save();
    setTimeout(() => {
      const fac = o.fac !== undefined ? !!o.fac : Save.data.lastGame === 'fac'; const heist = !fac && (o.heist !== undefined ? !!o.heist : Save.data.lastGame === 'heist'); const road = !heist && !fac && (o.road !== undefined ? !!o.road : Save.data.lastGame === 'road'); const sector = !road && !heist && !fac && (o.sector !== undefined ? o.sector : Save.data.lastGame === 'sector'); const night = !sector && !road && !heist && !fac && (o.night !== undefined ? o.night : Save.data.lastGame === 'night'); Save.data.lastGame = fac ? 'fac' : heist ? 'heist' : road ? 'road' : sector ? 'sector' : night ? 'night' : 'br'; Save.save();
      const custom = o.custom ? CustomMode.clean(o.custom) : null; if (custom) { Save.data.lastGame = 'custom'; Save.data.lastCustom = custom; Save.save(); }
      const make = () => new Match({ mode, night, sector, road, heist, fac, custom, ranked: o.net ? false : o.ranked !== undefined ? o.ranked : Save.data.ranked, seed: o.seed });
      if (o.net) Net.stop();
      this.match = o.net ? Net.seeded(o.seed, make) : make();
      if (o.net && o.net.role === 'host') Net.hostBegin(this.match, o.net.peers); else if (o.net) Net.clientBegin(this.match, o.net.conn, o.net.msg);
      this.attract = null; this.mode = 'match'; this.paused = false; document.body.classList.remove('inmenu');
      UI.show('#gen', false); UI.show('#hud', true); UI.show('#touch', Input.usingTouch); $('#fade').classList.remove('on');
      $('#hudmode').textContent = (o.net ? '🌐 ' : '') + (custom ? '✨ ' + custom.name.toUpperCase() : fac ? 'FACTIONS' : heist ? 'DROPSHIP HEIST · ' + ({ solos: 'SOLO', duos: 'CREW OF 2', trios: 'CREW OF 3', quads: 'CREW OF 4' })[mode] : road ? 'A LONG ROAD · ' + ({ solos: 'SOLO', duos: 'CREW OF 2', trios: 'CREW OF 3', quads: 'CREW OF 4' })[mode] : sector ? 'DEAD SECTOR · ' + ({ solos: 'SOLO', duos: 'DUO', trios: 'TRIO', quads: 'SQUAD' })[mode] : (night ? 'SURVIVE THE NIGHT · ' : '') + MODES[mode].n.toUpperCase() + (this.match.ranked ? ' · RANKED' : ''));
      $('#touch').classList.toggle('night', night || sector); document.body.classList.toggle('nightmode', night || sector); document.body.classList.toggle('sectormode', sector); document.body.classList.toggle('roadmode', road); $('#touch').classList.toggle('road', road); document.body.classList.toggle('heistmode', heist); document.body.classList.toggle('facmode', fac); $('#touch').classList.toggle('fac', fac); FacUI.open = false; UI.show('#facbuild', false); UI.show('#facinv', false); UI.show('#facres', false); $('#touch').classList.toggle('heist', heist);
      UI.feed([]); CG.gameplayStart(); Music.setMood(heist ? 'orbit' : fac ? 'hub' : 'ember');
      const v = $('#bgvid'); if (v) try { v.pause(); } catch (e) { }
      if (road || heist || fac) { /* the cutscenes do the talking */ }
      else if (sector) UI.banner('DEAD SECTOR', 'Complete 4 objectives, then get out. Stay quiet.', '#4af0ff', 3.5);
      else if (night) UI.banner('SURVIVE THE NIGHT', 'Something is coming. Keep your light low.', '#ff5a4a', 3);
      else UI.banner('BOARDING THE DROPSHIP', MODES[mode].players + ' astronauts · ' + this.match.teams.length + ' ' + (MODES[mode].size > 1 ? 'squads' : 'players'), '#4af0ff', 2.5);
    }, 380);
  },
  pause(on) { this.paused = on; UI.show('#pause', on); if (on) CG.gameplayStop(); else CG.gameplayStart(); },
  quitMatch() { this.pause(false); const m = this.match; if (!m) return; if (m.player && m.player.alive) { m.player.alive = true; } Game.endMatch({ fac: m.fac, nights: m.fac ? m.fx.night - (m.fx.nightOn ? 1 : 0) : 0, heist: m.heist, deck: m.heist ? m.hs.deck : 0, road: m.road, dist: m.road ? m.roadDist() : 0, wipes: m.road ? m.rs.wipes : m.heist ? m.hs.wipes : 0, sector: m.sector, objs: m.sector ? m.objCount() : 0, night: m.night, win: false, place: m.player.team.place || m.teamsLeft, teams: m.teams.length, kills: m.player.kills, dmg: Math.round(m.player.dmg), mode: m.o.mode, ranked: m.ranked, time: m.t, quit: true }); },
  endMatch(r) {
    if (this.mode !== 'match') return; this.mode = 'results'; CG.gameplayStop(); this.mapOpen = false; UI.show('#bigmap', false); this.cmdOpen = false; UI.show('#cmds', false);
    if (this.match && this.match.cm && !r.custom) r.custom = this.match.cm.name;
    const d = Save.data; d.stats.matches++; d.stats.kills += r.kills; d.stats.damage += r.dmg; d.stats.bestKills = Math.max(d.stats.bestKills, r.kills);
    const frac = r.place / r.teams; if (r.win) d.stats.wins++; if (r.place <= 5 && !r.sector) d.stats.top5++;
    let xp = 100 + r.kills * 50 + Math.round(r.time) + (r.win ? 500 : r.place <= 5 ? 200 : r.place <= 10 ? 100 : 0);
    let sh = 25 + r.kills * 15 + (r.win ? 200 : r.place <= 5 ? 60 : r.place <= 10 ? 30 : 0);
    if (r.sector) { xp = 100 + Math.round(r.time) + (r.objs || 0) * 150 + (r.win ? 600 : 0); sh = 25 + (r.objs || 0) * 40 + (r.win ? 250 : 0); }
    if (r.road) { xp = 100 + Math.round(r.time) + Math.round((r.dist || 0) * 1200) + (r.win ? 900 : 0); sh = 30 + Math.round((r.dist || 0) * 260) + (r.win ? 300 : 0); }
    if (r.fac) { xp = 120 + Math.round(r.time * 0.8) + r.kills * 20 + (r.nights || 0) * 250 + (r.win ? 800 : 0); sh = 40 + r.kills * 6 + (r.nights || 0) * 60 + (r.win ? 300 : 0); }
    if (r.heist) { xp = 100 + Math.round(r.time) + r.kills * 30 + (r.deck || 0) * 150 + (r.win ? 1000 : 0); sh = 30 + r.kills * 8 + (r.win ? 350 : 0); }
    let rpDelta = 0; const before = rankOf(d.rp);
    if (r.ranked) { const pts = r.win ? 80 : r.place <= 3 ? 50 : r.place <= 5 ? 35 : r.place <= 10 ? 20 : frac <= 0.5 ? 8 : 0; rpDelta = pts + r.kills * 12 - before.tier * 6; if (r.quit) rpDelta = Math.min(rpDelta, -10); d.rp = Math.max(0, d.rp + rpDelta); }
    d.shards += sh; d.xp += xp; let lvls = 0; while (d.xp >= xpForLevel(d.level)) { d.xp -= xpForLevel(d.level); d.level++; lvls++; d.shards += 100; }
    Save.save(); this.lastRes = Object.assign({ xp, sh, rpDelta, lvls }, r);
    if (r.win) CG.happytime();
    UI.show('#hud', false); UI.show('#touch', false); UI.prompt('');
    const after = rankOf(d.rp);
    UI.show('#facres', false); UI.show('#facbuild', false); UI.show('#facinv', false); document.body.classList.remove('fbopen', 'facbuild');
    const cArena = r.custom && !(r.fac || r.heist || r.road || r.sector || r.night); const title = cArena ? (r.win ? 'VICTORY' : '#' + r.place + ' OF ' + r.teams) : r.fac ? (r.place ? (r.win ? 'TOP FACTION' : 'SURVIVED') : 'LEFT THE PLANET') : r.heist ? (r.win ? 'HEIST COMPLETE' : 'THE JOB WENT WRONG') : r.road ? (r.win ? 'HOME FOR CHRISTMAS' : 'STRANDED ON THE ROAD') : r.sector ? (r.win ? 'EXTRACTED' : 'LOST IN THE DARK') : r.win ? (r.night ? '#1 SURVIVOR' : '#1 VOID CHAMPION') : '#' + r.place;
    let h = `<div class="rplace ${r.win ? 'win' : ''}">${title}</div><div class="rsub">${r.custom ? '✨ ' + esc(r.custom) + (r.score !== undefined ? ' · your score ' + r.score : '') + (cArena ? '' : '<br>') : ''}${cArena ? '' : r.fac ? (r.place ? `Your faction placed #${r.place} of ${r.teams}<br>` : '') + (r.rank ? r.rank.slice(0, 3).map((x, i) => `${i + 1}. ${esc(x[0])} (${x[1]})`).join(' · ') : 'Nights survived: ' + (r.nights || 0)) : r.heist ? (r.win ? 'The vaultcore is yours.' + (r.wipes ? ` (${r.wipes} close call${r.wipes > 1 ? 's' : ''})` : ' Flawless.') : 'You made it to ' + ((DECKS[r.deck] || DECKS[0]).n.toLowerCase()) + '.') : r.road ? (r.win ? 'Grandma Gene is so happy you came.' + (r.wipes ? ` (${r.wipes} time${r.wipes > 1 ? 's' : ''} you nearly didn't)` : ' Not a single scratch!') : `You made it ${Math.round((r.dist || 0) * 100)}% of the way`) : r.sector ? (r.win ? 'You made it out of Dead Sector' : 'Objectives completed: ' + (r.objs || 0) + '/4') : r.win ? (r.night ? 'You survived the night!' : 'Your crew is the last one standing!') : 'out of ' + r.teams + (MODES[r.mode].size > 1 ? ' squads' : ' players')}</div>
      <div class="rgrid"><div><b>${r.fac ? (r.nights || 0) : r.heist ? r.kills : r.road ? Math.round((r.dist || 0) * 1180) + ' km' : r.sector ? (r.objs || 0) + '/4' : r.kills}</b><i>${r.fac ? 'NIGHTS' : r.heist ? 'TAKEDOWNS' : r.road ? 'DRIVEN' : r.sector ? 'OBJECTIVES' : 'ELIMINATIONS'}</i></div><div><b>${r.dmg}</b><i>DAMAGE</i></div><div><b>${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}</b><i>${r.road ? 'TRIP TIME' : 'SURVIVED'}</i></div></div>
      <div class="rrew"><span>+${xp} XP${lvls ? ` · LEVEL UP! (${d.level})` : ''}</span><span class="sh">+<b id="shgain">${sh}</b> ✦</span></div>`;
    if (r.ranked) h += `<div class="rrank" style="--rc:${after.c}"><span class="badge" style="background:${after.c}">${after.name}</span><b class="${rpDelta >= 0 ? 'up' : 'down'}">${rpDelta >= 0 ? '+' : ''}${rpDelta} RP</b>${after.tier !== before.tier || after.div !== before.div ? `<em>${after.floor > before.floor ? 'PROMOTED!' : 'Demoted'}</em>` : ''}</div>`;
    h += `<div class="rbtns">${CG.ok() && sh > 0 ? `<button class="btn alt" data-act="double">▶ WATCH AD · DOUBLE STAR SHARDS</button>` : ''}<button class="btn big" data-act="again">PLAY AGAIN</button><button class="btn" data-act="lobby">BACK TO LOBBY</button></div>`;
    $('#results .rbox').innerHTML = h; UI.show('#results', true); UI.shards();
  },
  async doubleReward(btn) { btn.disabled = true; const ok = await CG.ad('rewarded'); if (ok && this.lastRes) { Save.data.shards += this.lastRes.sh; Save.save(); $('#shgain').textContent = this.lastRes.sh * 2; btn.textContent = 'SHARDS DOUBLED!'; Sound.play('buy'); UI.shards(); } else btn.textContent = 'AD UNAVAILABLE'; },
  async afterMatch(again) { UI.show('#results', false); await CG.ad('midgame'); if (again) { this.toMenu(); if (Party.inParty() && !Party.isLeader()) { UI.toast('Waiting for your party leader to start the next match', '#4af0ff'); return; } this.launch(Save.data.lastMode, this.lastFlags()); } else this.toMenu(); },

  /* ---------------- HUD ---------------- */
  updateHud(m) {
    const P = m.player; const f = P.alive ? P : (m.focus || P);
    $('#hpf').style.width = f.hp + '%'; $('#shf').style.width = f.shield + '%'; $('#hpv').textContent = Math.ceil(f.hp); $('#shv').textContent = Math.ceil(f.shield);
    { const ub = $('[data-tb=use]'); if (ub) ub.classList.toggle('hot', !!(P.near || P.seat)); if (!m.road && !m.heist && !m.fac) UI.show('#touch', Input.usingTouch && P.alive !== undefined); }
    $('#alive').textContent = m.aliveCount; $('#kills').textContent = P.kills; $('#touch').classList.toggle('inship', P.state === 'ship'); $('#touch').classList.toggle('team', m.mode.size > 1); UI.show('#cmdhint', m.mode.size > 1 && !m.netClient && !Input.usingTouch && !this.cmdOpen);
    const s = m.storm; let st = '';
    if (m.phase === 'ship' || s.state === 'idle') st = 'DROP PHASE'; else if (s.state === 'pre') st = 'VOID FORMS IN ' + Math.ceil(12 - s.t); else if (s.state === 'wait') st = 'VOID CLOSES IN ' + Math.ceil(m.phases[s.phase].wait - s.t); else if (s.state === 'shrink') st = 'VOID CLOSING ' + Math.ceil(m.phases[s.phase].shrink - s.t); else st = 'FINAL ZONE';
    $('#storm').textContent = st; $('#storm').classList.toggle('red', s.state === 'shrink');
    const ob = $('#objs'); if (ob) { UI.show('#objs', !!m.sector); if (m.sector) { const h = m.sectorObjHTML(); if (h !== this._obh) { this._obh = h; ob.innerHTML = h; } } }
    if (m.sector) { $('#storm').textContent = 'CREW ' + m.chars.filter(c => c.alive).length + '/' + m.chars.length; }
    const ni = $('#nightinfo'); if (ni) { ni.textContent = m.night ? m.monsterHUD : ''; UI.show('#nightinfo', !!(m.night && m.monsterHUD)); }
    // hotbar
    const hb = P.inv.map((it, i) => {
      if (!it) return `<div class="slot ${i === P.sel ? 'sel' : ''}" data-slot="${i}"><span class="k">${i + 1}</span></div>`;
      const rc = it.rar !== undefined ? RARITY[it.rar].c : '#c8d0e0';
      if (it.kind === 'gun') { const G = GUNS[it.id], stt = gunStats(it); const att = Object.keys(it.att || {}).filter(k => it.att[k]).map(k => `<i style="background:${ATTACH[k].col}" title="${ATTACH[k].name}"></i>`).join(''); return `<div class="slot ${i === P.sel ? 'sel' : ''}" data-slot="${i}" style="--rc:${rc}"><span class="k">${i + 1}</span><span class="gn">${G.name.split(' ').pop()}</span><span class="am">${it.mag}<small>/${P.ammo[G.ammo]}</small></span><span class="atts">${att}</span></div>`; }
      const I = ITEMS[it.id]; return `<div class="slot ${i === P.sel ? 'sel' : ''}" data-slot="${i}" style="--rc:${I.col}"><span class="k">${i + 1}</span><span class="ico" style="color:${I.col}">${I.icon}</span><span class="gn">${I.name.split(' ').pop()}</span><span class="am">x${it.n}</span></div>`;
    }).join('');
    if (hb !== this._hb) { this._hb = hb; $('#hotbar').innerHTML = hb; }
    const cur = m.held(P); $('#heldname').textContent = cur ? (cur.kind === 'gun' ? RARITY[cur.rar].n + ' ' + GUNS[cur.id].name : ITEMS[cur.id].name) : 'Unarmed'; $('#heldname').style.color = cur && cur.rar !== undefined ? RARITY[cur.rar].c : '#c8d0e0';
    // team
    if (m.mode.size > 1) $('#team').innerHTML = P.team.members.filter(x => x !== P).map(c => `<div class="tm ${!c.alive ? 'dead' : c.knocked ? 'kn' : ''}"><span class="dot" style="background:${c.teamCol}"></span><span class="nm">${esc(c.name)}${c.alive && c.ai && c.ai.order && c.ai.order !== 'free' ? `<span class="ord">${c.ai.order.toUpperCase()}</span>` : ''}</span><span class="bars"><i class="h" style="width:${c.alive ? (c.knocked ? c.knockHp : c.hp) : 0}%"></i><i class="s" style="width:${c.alive && !c.knocked ? c.shield : 0}%"></i></span>${!c.alive ? (m.loot.some(l => l.kind === 'card' && l.owner === c && !l.taken) || m.chars.some(x => x.cards.includes(c)) ? '<em>CARD</em>' : '<em>OUT</em>') : c.knocked ? '<em>DOWN</em>' : ''}</div>`).join(''); else $('#team').innerHTML = '';
    if (m.road) { if (m.mode.size > 1) $('#team').innerHTML = P.team.members.filter(x => x !== P).map(c => `<div class="tm ${!c.alive ? 'dead' : c.knocked ? 'kn' : ''}"><span class="dot" style="background:${c.teamCol}"></span><span class="nm">${esc(c.name)}<span class="ord">${c.seat ? { drive: 'DRIVING', nav: 'NAVIGATING', b0: 'IN BACK', b1: 'IN BACK' }[c.seat] : c.knocked ? 'DOWN' : 'ON FOOT'}</span></span><span class="bars"><i class="h" style="width:${c.alive ? c.hp : 0}%"></i></span></div>`).join(''); m.roadHud(this); return; }
    if (m.heist) return m.heistHud(this);
    if (m.fac) return m.facHud(this);
    // minimap
    const mc = $('#minimap'), g = mc.getContext('2d'); const S = 150; if (mc.width !== S) { mc.width = S; mc.height = S; }
    const fx = (m.focus || P).state === 'ship' ? m.ship.x : (m.focus || P).x, fy = (m.focus || P).state === 'ship' ? m.ship.y : (m.focus || P).y;
    const view = 700, sc = S / view, ox = fx - view / 2, oy = fy - view / 2; const k = m.I.N / m.mapPx;
    g.fillStyle = '#121848'; g.fillRect(0, 0, S, S); g.imageSmoothingEnabled = false;
    g.drawImage(m.I.mini, ox * k, oy * k, view * k, view * k, 0, 0, S, S);
    this.drawStorm(g, m, x => (x - ox) * sc, y => (y - oy) * sc, sc);
    if (m.ship.k < 1) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo((m.ship.ax - ox) * sc, (m.ship.ay - oy) * sc); g.lineTo((m.ship.bx - ox) * sc, (m.ship.by - oy) * sc); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffd04a'; g.fillRect((m.ship.x - ox) * sc - 3, (m.ship.y - oy) * sc - 3, 6, 6); }
    for (const c of P.team.members) if (c.alive && c.state !== 'ship') { g.fillStyle = c === P ? '#fff' : c.teamCol; const X = (c.x - ox) * sc, Y = (c.y - oy) * sc; if (c === P) { g.save(); g.translate(X, Y); g.rotate(c.aim); g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-4, 4); g.fill(); g.restore(); } else g.fillRect(X - 2, Y - 2, 4, 4); }
    for (const st2 of m.I.stations) { g.fillStyle = st2.active ? '#4af0ff' : '#5a1a1a'; g.fillRect((st2.x - ox) * sc - 2, (st2.y - oy) * sc - 2, 4, 4); }
    for (const p of m.pods) if (p.supply && !p.open) { g.fillStyle = '#ffb347'; g.fillRect((p.x - ox) * sc - 3, (p.y - oy) * sc - 3, 6, 6); }
  },
  drawStorm(g, m, X, Y, sc) {
    const s = m.storm; if (s.state === 'idle') return;
    g.save(); g.fillStyle = 'rgba(140,60,220,0.35)'; g.beginPath(); g.rect(-10, -10, 2000, 2000); g.arc(X(s.x), Y(s.y), Math.max(0.5, s.r * sc), 0, TAU, true); g.fill('evenodd');
    g.strokeStyle = '#c86aff'; g.lineWidth = 2; g.beginPath(); g.arc(X(s.x), Y(s.y), Math.max(0.5, s.r * sc), 0, TAU); g.stroke();
    if (s.state === 'wait' || s.state === 'shrink') { g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.arc(X(s.tx), Y(s.ty), Math.max(0.5, s.tr * sc), 0, TAU); g.stroke(); g.setLineDash([]); }
    g.restore();
  },
  toggleCmds(on) {
    this.cmdOpen = on === undefined ? !this.cmdOpen : on; UI.show('#cmds', this.cmdOpen); Sound.play('ui');
    if (this.cmdOpen) { const m = this.match; const lead = m.player.team.members.find(x => x.bot && x.alive); const cur = lead && lead.ai ? (lead.ai.order || 'free') : 'free'; $('#cmdlist').innerHTML = SQUAD_CMDS.map((c, i) => `<button data-cmd="${c.id}" class="${c.id === cur ? 'cur' : ''}"><i>${Input.usingTouch ? '›' : i + 1}</i>${c.label}</button>`).join(''); }
  },
  giveOrder(id) { if (this.match) this.match.command(id); this.toggleCmds(false); },
  toggleMap() { this.mapOpen = !this.mapOpen; UI.show('#bigmap', this.mapOpen); Sound.play('ui'); },
  drawBigMap() {
    const m = this.match, cv = $('#bigmapc'), g = cv.getContext('2d'); const S = Math.min(innerWidth, innerHeight) * 0.86 | 0; if (cv.width !== S) { cv.width = S; cv.height = S; }
    g.imageSmoothingEnabled = false; g.drawImage(m.I.mini, 0, 0, S, S); const sc = S / m.mapPx;
    this.drawStorm(g, m, x => x * sc, y => y * sc, sc);
    g.font = `${Math.max(10, S / 55 | 0)}px Silkscreen, monospace`; g.textAlign = 'center'; for (const p of m.I.pois) { g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(p.n.toUpperCase(), p.cx * TS * sc, p.cy * TS * sc); g.fillStyle = '#fff'; g.fillText(p.n.toUpperCase(), p.cx * TS * sc, p.cy * TS * sc); }
    if (m.ship.k < 1) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(m.ship.ax * sc, m.ship.ay * sc); g.lineTo(m.ship.bx * sc, m.ship.by * sc); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(m.ship.x * sc, m.ship.y * sc, 6, 0, TAU); g.fill(); }
    for (const s of m.I.stations) { g.fillStyle = s.active ? '#4af0ff' : '#5a1a1a'; g.fillRect(s.x * sc - 3, s.y * sc - 3, 6, 6); }
    for (const c of m.player.team.members) if (c.alive && c.state !== 'ship') { g.fillStyle = c === m.player ? '#fff' : c.teamCol; g.beginPath(); g.arc(c.x * sc, c.y * sc, 5, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); }
  },

  /* ---------------- item shop ---------------- */
  shopItems() {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); const R = mkRng(day * 7919 + 13);
    const pool = COSMETICS.filter(c => c.price > 0); const sh = pool.slice().sort(() => R() - 0.5);
    const featured = sh.filter(c => c.rar >= 3).slice(0, 2); const daily = sh.filter(c => !featured.includes(c)).slice(0, 6);
    return { featured, daily };
  },
  openShop() {
    const { featured, daily } = this.shopItems(); const d = Save.data;
    const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0); const left = mid - now; const hh = Math.floor(left / 36e5), mm = Math.floor(left % 36e5 / 6e4);
    const card = (c, big) => { const own = d.owned.includes(c.id); return `<div class="sitem ${big ? 'big' : ''} r${c.rar}" style="--rc:${RARITY[c.rar].c}"><canvas class="spv" data-id="${c.id}" width="${big ? 48 : 40}" height="${big ? 40 : 34}"></canvas><div class="sn">${esc(c.name)}</div><div class="st">${RARITY[c.rar].n} ${COS_TYPES[c.type].replace(/s$/, '')}</div>${own ? '<button class="btn sm on" disabled>OWNED</button>' : `<button class="btn sm ${d.shards >= c.price ? '' : 'off'}" data-act="buy" data-id="${c.id}">✦ ${c.price}</button>`}</div>`; };
    this.openModal(`<div class="mt">ITEM SHOP <span class="reset">New items in ${hh}h ${mm}m</span></div><div class="sec">FEATURED</div><div class="sgrid feat">${featured.map(c => card(c, true)).join('')}</div><div class="sec">DAILY</div><div class="sgrid">${daily.map(c => card(c)).join('')}</div><div class="note sm">Earn ✦ Star Shards by playing matches. Everything is cosmetic.</div><button class="btn ghost" data-act="close">BACK</button>`, 'wide');
    this.shopOpen = true;
  },
  animShop() { for (const cv of document.querySelectorAll('canvas.spv')) { const c = COS[cv.dataset.id]; if (!c) continue; this.drawCosPreview(cv, c, this.menuT); } },
  drawCosPreview(cv, c, t) {
    const look = Object.assign({}, eqLook()); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    if (c.type === 'trail') { g.clearRect(0, 0, cv.width, cv.height); for (let i = 0; i < 14; i++) { g.fillStyle = c.cols[i % c.cols.length]; const x = (i * 3 + t * 20) % cv.width; g.fillRect(cv.width - x, cv.height / 2 + Math.sin(i + t * 3) * 6, 2, 2); } look.trail = c; drawAstronaut(g, cv.width / 2, cv.height - 8, { look, aim: 0.3, moving: true, fall: true, phase: t * 9, t, noShadow: true }); return; }
    look[c.type === 'suit' ? 'skin' : c.type] = c;
    drawPreview(cv, look, t, { gun: c.type === 'wrap' ? 'lance' : 'rifle', aim: c.type === 'pack' ? Math.PI * 0.5 + 0.9 + Math.sin(t) * 0.6 : undefined });
  },
  openLocker(tab) {
    tab = tab || this.lockTab || 'suit'; this.lockTab = tab; const d = Save.data;
    const items = COSMETICS.filter(c => c.type === tab && d.owned.includes(c.id));
    this.openModal(`<div class="mt">LOCKER</div><div class="tabs">${Object.keys(COS_TYPES).map(k => `<button class="${k === tab ? 'on' : ''}" data-act="ltab" data-t="${k}">${COS_TYPES[k].toUpperCase()}</button>`).join('')}</div>
      <div class="sgrid">${items.map(c => `<div class="sitem r${c.rar} ${d.eq[tab] === c.id ? 'eq' : ''}" style="--rc:${RARITY[c.rar].c}"><canvas class="spv" data-id="${c.id}" width="40" height="34"></canvas><div class="sn">${esc(c.name)}</div><div class="st">${RARITY[c.rar].n}</div><button class="btn sm ${d.eq[tab] === c.id ? 'on' : ''}" data-act="equip" data-id="${c.id}">${d.eq[tab] === c.id ? 'EQUIPPED' : 'EQUIP'}</button></div>`).join('')}</div>
      <div class="note sm">Get more in the Item Shop.</div><button class="btn ghost" data-act="close">BACK</button>`, 'wide');
    this.shopOpen = true;
  },
  openCareer() {
    const d = Save.data, r = rankOf(d.rp), st = d.stats; const pct = r.next ? (d.rp - r.floor) / (r.next - r.floor) * 100 : 100;
    const ladder = []; for (let t = 0; t < 5; t++) for (let k = 0; k < 3; k++) ladder.push({ n: RANK_TIERS[t].n + ' ' + ['I', 'II', 'III'][k], c: RANK_TIERS[t].c, at: t * 300 + k * 100 }); ladder.push({ n: 'Nebula', c: RANK_TIERS[5].c, at: 1500 }, { n: 'Void', c: RANK_TIERS[6].c, at: 2200 });
    this.openModal(`<div class="mt">CAREER</div><div class="career"><div class="rk"><div class="bigbadge" style="--rc:${r.c}"><span>${r.name.split(' ')[0][0]}</span></div><b style="color:${r.c}">${r.name}</b><div class="rpbar"><i style="width:${pct}%;background:${r.c}"></i></div><small>${d.rp} RP${r.next ? ' · ' + (r.next - d.rp) + ' to next rank' : ' · top rank'}</small><small>Play RANKED to climb. Bots get tougher as you rise.</small></div>
      <div class="ladder">${ladder.map(l => `<div class="${d.rp >= l.at ? 'got' : ''}" style="--rc:${l.c}"><span></span>${l.n}<i>${l.at}</i></div>`).join('')}</div></div>
      <div class="sec">STATS · LEVEL ${d.level}</div><div class="stats">${[['Matches', st.matches], ['Victories', st.wins], ['Top 5', st.top5], ['Eliminations', st.kills], ['Most kills in a match', st.bestKills], ['Total damage', st.damage.toLocaleString()]].map(([a, b]) => `<div><b>${b}</b><i>${a}</i></div>`).join('')}</div>
      <button class="btn ghost" data-act="close">BACK</button>`, 'wide');
  },
  openSettings() {
    const d = Save.data, s = d.settings;
    this.openModal(`<div class="mt">SETTINGS</div><label class="fld">PLAYER NAME<input id="pname" maxlength="16" value="${esc(d.name)}"></label>
      <div class="tgl"><span>Sound</span><button data-act="set" data-k="sound" class="${s.sound ? 'on' : ''}">${s.sound ? 'ON' : 'OFF'}</button></div>
      <div class="tgl"><span>Dynamic lighting (turn off for low-end devices)</span><button data-act="set" data-k="lights" class="${s.lights ? 'on' : ''}">${s.lights ? 'ON' : 'OFF'}</button></div>
      <div class="tgl"><span>Aim assist (helps on trackpads & phones)</span><button data-act="set" data-k="aimAssist" class="${s.aimAssist ? 'on' : ''}">${s.aimAssist ? 'ON' : 'OFF'}</button></div>
      <div class="tgl rng ${s.aimAssist ? '' : 'dim'}"><span>Aim assist strength <b id="aimv">${s.aimStr}%</b></span><input type="range" id="aimstr" min="10" max="100" step="5" value="${s.aimStr}"></div>
      <div class="tgl"><span>Camera zoom</span><span class="zbtns">${[[-1, 'FAR'], [0, 'NORMAL'], [1, 'CLOSE'], [2, 'CLOSER']].map(([v, n]) => `<button data-act="zoom" data-v="${v}" class="${(s.zoom || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</span></div>
      <div class="keys"><b>Controls</b><br>WASD move · Mouse aim · Left click fire / use · Right click aim down sights · Shift sprint<br>E interact, pick up, revive, reboot · R reload · 1-5 / wheel / Q switch · H heal · G grenade · M map · Esc pause · = / − zoom<br>Space: jump out of the dropship, then <b>dash</b> (short thruster burst, ~1s cooldown)</div>
      ${this.mode === 'match' ? '' : '<button class="btn danger sm" data-act="reset">RESET PROGRESS</button>'}<button class="btn ghost" data-act="close">${this.mode === 'match' ? 'BACK TO GAME' : 'BACK'}</button>`);
  },
  bindUI() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]'); if (!el) return; Sound.init(); Sound.resume(); const a = el.dataset.act, d = Save.data;
      switch (a) {
        case 'play': this.playFlow(); break;
        case 'party': this.openPartyPanel(); break;
        case 'pinvite': Party.invite(el.dataset.code); break;
        case 'paccept': Party.accept(el.dataset.code); UI.show('#invcard', false); this.closeModal(); break;
        case 'pdecline': Party.decline(el.dataset.code); UI.show('#invcard', false); break;
        case 'pkick': Party.kick(el.dataset.code); break;
        case 'pleave': Party.leave(); break;
        case 'pname': { const v = ($('#ppname') || {}).value || ''; const nv = v.replace(/[^\w\- ]/g, '').trim().slice(0, 16); if (nv) { Save.data.name = nv; Save.save(); Party.rename(); UI.toast('Name saved: ' + nv, '#5aff8a'); this.renderPartyPanel(); } break; }
        case 'online': this.onlineInfo(); break;
        case 'offline': this.offlineModes(); break;
        case 'cstudio': this.customStudio(); break;
        case 'cex': { const ta = $('#cmtext'); if (ta) { ta.value = el.dataset.t; ta.focus(); } break; }
        case 'cmake': this.cmMake(); break;
        case 'cagain': this.cmMake(true); break;
        case 'cinstall': if (this.cmDraft && CustomMode.install(this.cmDraft)) { UI.toast('Installed: ' + this.cmDraft.name, '#5aff8a'); this.cmDraft = null; this.customStudio(); } break;
        case 'cplaydraft': if (this.cmDraft) { CustomMode.install(this.cmDraft); this.cmPlay(this.cmDraft); } break;
        case 'cplay': { const r = CustomMode.list().find(x => x.id === el.dataset.id); if (r) this.cmPlay(r); break; }
        case 'cedit': { const r = CustomMode.list().find(x => x.id === el.dataset.id); if (r) this.customStudio(r.prompt || r.name); break; }
        case 'cdel': { const r = CustomMode.list().find(x => x.id === el.dataset.id); if (r && el.dataset.sure) { CustomMode.remove(r.id); this.customStudio(); } else if (r) { el.dataset.sure = 1; el.textContent = 'DELETE?'; } break; }
        case 'cshare': { const r = CustomMode.list().find(x => x.id === el.dataset.id); if (!r) break; const code = CustomMode.code(r); const ci = $('#cmcode'); if (ci) { ci.value = code; ci.select(); } try { navigator.clipboard.writeText(code).then(() => UI.toast('Mode code copied — send it to a friend', '#5aff8a'), () => UI.toast('Copy the code from the box below', '#ffd04a')); } catch (e) { UI.toast('Copy the code from the box below', '#ffd04a'); } break; }
        case 'cimport': { const r = CustomMode.decode(($('#cmcode') || {}).value); if (!r) { UI.toast("That code doesn't look right", '#ff8a7a'); break; } r.id = Math.random().toString(36).slice(2, 10); CustomMode.install(r); UI.toast('Added: ' + r.name, '#5aff8a'); this.customStudio(); break; }
        case 'game': Save.data.lastGame = el.dataset.g; Save.save(); this.offlineModes(el.dataset.g); break;
        case 'pickmode': d.lastMode = el.dataset.m; Save.save(); Party.setMode(d.lastMode); this.offlineModes(); break;
        case 'ranked': d.ranked = el.dataset.v === '1'; Save.save(); this.offlineModes(); break;
        case 'start': this.launch(d.lastMode, this.lastFlags()); break;
        case 'close': this.closeModal(); break;
        case 'shop': this.openShop(); break;
        case 'locker': this.openLocker(); break;
        case 'ltab': this.openLocker(el.dataset.t); break;
        case 'career': this.openCareer(); break;
        case 'settings': this.openSettings(); break;
        case 'psettings': this._fromPause = true; UI.show('#pause', false); this.openSettings(); break;
        case 'buy': { const c = COS[el.dataset.id]; if (d.owned.includes(c.id)) break; if (d.shards < c.price) { Sound.play('deny'); UI.toast('Not enough Star Shards — play matches to earn more', '#ff4a6a'); break; } d.shards -= c.price; d.owned.push(c.id); d.eq[c.type] = c.id; Save.save(); Sound.play('buy'); UI.toast(c.name + ' unlocked & equipped!', RARITY[c.rar].c); UI.shards(); this.openShop(); break; }
        case 'equip': { const c = COS[el.dataset.id]; d.eq[c.type] = c.id; Save.save(); Sound.play('ui'); this.openLocker(c.type); break; }
        case 'zoom': { d.settings.zoom = +el.dataset.v; Save.save(); this.resize(); Sound.play('ui'); if ($('#modal').classList.contains('hidden')) UI.toast('Zoom: ' + ['FAR', 'NORMAL', 'CLOSE', 'CLOSER'][d.settings.zoom + 1], '#4af0ff'); else this.openSettings(); break; }
        case 'zoomin': case 'zoomout': this.zoomBy(a === 'zoomin' ? 1 : -1); break;
        case 'set': { const k = el.dataset.k; d.settings[k] = !d.settings[k]; if (k === 'sound') { Sound.muted = !d.settings.sound; Sound.applyMute(); } Save.save(); this.openSettings(); break; }
        case 'reset': if (this._ra && Date.now() - this._ra < 4000) { Save.reset(); Party.init(); UI.shards(); this.closeModal(); UI.toast('Progress reset', '#ff4a6a'); } else { this._ra = Date.now(); UI.toast('Tap RESET again to erase everything', '#ff4a6a'); } break;
        case 'invite': case 'copyinvite': { const link = Party.inviteLink(); Party.showInviteButton(); try { navigator.clipboard.writeText(link).then(() => UI.toast('Invite link copied!', '#5aff8a'), () => UI.toast(link, '#4af0ff')); } catch (er) { UI.toast(link, '#4af0ff'); } if (!Party.online()) setTimeout(() => UI.toast('Friends can join once online play launches', '#4af0ff'), 1600); break; }
        case 'resume': this.pause(false); break;
        case 'quit': this.quitMatch(); break;
        case 'sound': Sound.muted = !Sound.muted; Sound.applyMute(); d.settings.sound = !Sound.muted; Save.save(); $('#psnd').textContent = Sound.muted ? 'SOUND: OFF' : 'SOUND: ON'; break;
        case 'double': this.doubleReward(el); break;
        case 'again': this.afterMatch(true); break;
        case 'lobby': this.afterMatch(false); break;
        case 'map': this.toggleMap(); break;
      }
    });
    document.addEventListener('input', e => { if (e.target.id === 'aimstr') { Save.data.settings.aimStr = +e.target.value; Save.save(); const v = $('#aimv'); if (v) v.textContent = e.target.value + '%'; } });
    document.addEventListener('change', e => { if (e.target.id === 'pname') { const v = e.target.value.replace(/[^\w\- ]/g, '').trim().slice(0, 16); if (v) { Save.data.name = v; Save.save(); Party.rename(); this.renderParty(); } } });
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') this.closeModal(); });
    $('#cmds').addEventListener('pointerdown', e => { const b = e.target.closest('[data-cmd]'); if (b) { e.preventDefault(); e.stopPropagation(); this.giveOrder(b.dataset.cmd); } });
    $('#hotbar').addEventListener('pointerdown', e => { const s = e.target.closest('[data-slot]'); if (s) { Input.tb.slot = +s.dataset.slot; e.preventDefault(); } });
    $('#minimap').addEventListener('pointerdown', () => this.toggleMap());
    $('#bigmap').addEventListener('pointerdown', () => this.toggleMap());
    Sound.muted = !Save.data.settings.sound;
  },
  bindTouch() {
    // floating twin sticks: touch anywhere on the left to move, anywhere on the right (not on a button) to aim.
    // drag the right stick past halfway to fire; a quick tap on the right fires one shot at the nearest target.
    const layer = $('#touch'); const sticks = { L: null, R: null }, RAD = () => innerHeight < 520 ? 46 : 56;
    const knob = (side, ox, oy, x, y) => { const el = $(side === 'L' ? '#stickL' : '#stickR'), w = el.offsetWidth || 120, r = RAD(); if (ox === null) { el.style.opacity = side === 'L' ? 0.4 : 0.22; el.style.left = side === 'L' ? '7vw' : 'auto'; el.style.right = side === 'R' ? (innerHeight < 520 ? '200px' : '230px') : 'auto'; el.style.top = 'auto'; el.style.bottom = innerHeight < 520 ? '40px' : '70px'; el.firstElementChild.style.transform = 'translate(0px,0px)'; return; } el.style.opacity = 0.9; el.style.left = (ox - w / 2) + 'px'; el.style.right = 'auto'; el.style.top = (oy - w / 2) + 'px'; el.style.bottom = 'auto'; const dx = x - ox, dy = y - oy, L = Math.hypot(dx, dy), k = L > r ? r / L : 1; el.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; };
    knob('L', null); knob('R', null);
    const upd = (side, t) => { const s = sticks[side], r = RAD(); let dx = t.clientX - s.ox, dy = t.clientY - s.oy; let L = Math.hypot(dx, dy);
      // the left stick follows your thumb if you drag past the edge, so it never feels "stuck"
      if (side === 'L' && L > r * 1.25) { const k = (L - r * 1.25) / L; s.ox += dx * k; s.oy += dy * k; dx = t.clientX - s.ox; dy = t.clientY - s.oy; L = Math.hypot(dx, dy); }
      s.max = Math.max(s.max || 0, L); const m = clamp((L - 5) / (r - 5), 0, 1), e = side === 'L' ? Math.pow(m, 0.85) : m; const nx = L ? dx / L * e : 0, ny = L ? dy / L * e : 0;
      if (side === 'L') { Input.move.x = nx; Input.move.y = ny; } else { if (L > 6) { Input.aim.x = nx; Input.aim.y = ny; } Input.aim.active = L > 8; Input.aim.fire = m > 0.5; }
      knob(side, s.ox, s.oy, t.clientX, t.clientY); };
    layer.addEventListener('touchstart', e => {
      Input.usingTouch = true; Input.lastTouch = performance.now(); Sound.init(); Sound.resume();
      for (const t of e.changedTouches) {
        const b = t.target.closest && t.target.closest('button[data-tb]');
        if (b) { const k = b.dataset.tb; Input.tb[k] = k === 'use' || k === 'brake' ? 'press' : k === 'ads' ? !Input.tb.ads : 'tap'; b.classList.toggle('pr', k === 'ads' ? !!Input.tb.ads : true); b._tid = t.identifier; if (navigator.vibrate) try { navigator.vibrate(8); } catch (er) { } continue; }
        if (t.target.closest && (t.target.closest('#hotbar') || t.target.closest('#minimap') || t.target.closest('.tpause') || t.target.closest('#roadcalls') || t.target.closest('#heistvote') || t.target.closest('.fxui'))) continue;
        const side = t.clientX < innerWidth * 0.42 ? 'L' : 'R'; if (sticks[side]) continue; sticks[side] = { id: t.identifier, ox: t.clientX, oy: t.clientY, t0: performance.now(), max: 0 }; upd(side, t);
      }
      if (!e.target.closest('#hotbar') && !e.target.closest('#minimap') && !e.target.closest('.fxui')) e.preventDefault();
    }, { passive: false });
    layer.addEventListener('touchmove', e => { for (const t of e.changedTouches) for (const s of ['L', 'R']) if (sticks[s] && sticks[s].id === t.identifier) upd(s, t); if (!(e.target.closest && (e.target.closest('.fxui') || e.target.closest('#modal')))) e.preventDefault(); }, { passive: false });
    const end = e => { Input.lastTouch = performance.now(); for (const t of e.changedTouches) { for (const s of ['L', 'R']) if (sticks[s] && sticks[s].id === t.identifier) { const st = sticks[s]; sticks[s] = null; knob(s, null); if (s === 'L') { Input.move.x = 0; Input.move.y = 0; } else { if (performance.now() - st.t0 < 230 && st.max < 16) Input.tb.tapshot = 'tap'; Input.aim.active = false; Input.aim.fire = false; } } layer.querySelectorAll('button[data-tb]').forEach(b => { if (b._tid === t.identifier) { if (b.dataset.tb !== 'ads') b.classList.remove('pr'); if (b.dataset.tb === 'use') Input.tb.use = Input.tb.use === 'press' ? 'tap' : false; if (b.dataset.tb === 'brake') Input.tb.brake = false; b._tid = null; } }); } };
    layer.addEventListener('touchend', end); layer.addEventListener('touchcancel', end);
  }
};
window.addEventListener('load', () => Game.boot());
