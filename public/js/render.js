'use strict';
/* ===================== VOIDCREW ROYALE — match renderer ===================== */
Match.prototype.render = function (g) {
  if (this.fac) return this.renderFac(g);
  if (this.heist) return this.renderHeist(g);
  if (this.road) return this.renderRoad(g);
  this.frame = (this.frame || 0) + 1;
  const I = this.I, t = this.t, IW = Game.IW, IH = Game.IH, cx = this.cx, cy = this.cy;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  I.drawOcean(g, cx, cy, IW, IH, t);
  g.save(); g.translate(-cx, -cy); g.drawImage(I.base, 0, 0); g.restore();
  I.drawLiquids(g, cx, cy, IW, IH, t);
  const inView = (x, y, m) => x > cx - m && x < cx + IW + m && y > cy - m && y < cy + IH + m * 2;
  g.save(); g.translate(-cx, -cy);
  // ground: shadows of things in the sky
  const S = this.ship;
  if (S.k < 1 && inView(S.x + 60, S.y + 90, 80)) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(S.x + 60, S.y + 90, 44, 18, S.ang, 0, TAU); g.fill(); }
  for (const c of this.chars) if (c.state === 'fall' && inView(c.x, c.y, 30)) { const s = clamp(1 - c.z / 260, 0.2, 1); g.fillStyle = `rgba(0,0,0,${0.15 + s * 0.3})`; g.beginPath(); g.ellipse(c.x, c.y, 3 + s * 4, 1.5 + s * 2, 0, 0, TAU); g.fill(); }
  for (const d of this.drops) if (inView(d.x, d.y, 30)) { g.strokeStyle = '#ffb347'; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(d.x + 0.5, d.y + 0.5, 14, 6, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  for (const n of this.nades) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(Math.round(n.x) - 2, Math.round(n.y) + 3, 4, 2); }
  // y-sorted drawables interleaved with wall-cap rows
  const rows = {}; const ry0 = Math.floor((cy - 20) / TS), ry1 = Math.floor((cy + IH + 50) / TS);
  const push = (y, k, o) => { let r = Math.floor(y / TS); if (r < ry0) r = ry0; if (r > ry1) r = ry1; (rows[r] || (rows[r] = [])).push({ y, k, o }); };
  for (const p of I.props) if (inView(p.x, p.y, 50)) push(p.y, 'prop', p);
  for (const it of this.loot) if (!it.taken && inView(it.x, it.y, 20)) push(it.y + 2, 'loot', it);
  for (const p of this.pods) if (inView(p.x, p.y, 20)) push(p.y, 'pod', p);
  for (const b of this.boxes) if (inView(b.x, b.y, 20)) push(b.y, 'box', b);
  for (const s of I.stations) if (inView(s.x, s.y, 40)) push(s.y, 'station', s);
  for (const c of this.chars) if (c.alive && c.state === 'ground' && inView(c.x, c.y, 30)) push(c.y + (c.knocked ? -4 : 0), 'char', c);
  for (const p of this.parts) if ((p.type === 'shell') && inView(p.x, p.y, 10)) push(p.y, 'shell', p);
  for (const n of this.nades) push(n.y, 'nade', n);
  if (this.night) {
    const m = this.monster;
    if (m) { if (m.state === 'shattered') { for (const ch of m.chunks) if (inView(ch.x, ch.y, 20)) push(ch.y, 'chunk', ch); } else if (m.state !== 'vent' && inView(m.x, m.y, 80)) push(m.y, 'monster', m); }
    for (const f of this.flares) if (inView(f.x, f.y, 20)) push(f.y, 'flare', f);
    for (const d of this.decoys) if (inView(d.x, d.y, 20)) push(d.y, 'decoy', d);
  }
  const top = I.top, tw = top.width, th = top.height;
  for (let r = ry0; r <= ry1; r++) {
    let sy = r * TS - WALLH, sh = TS, dy = sy; if (sy < 0) { sh += sy; dy -= sy; sy = 0; }
    if (sh > 0 && sy < th) { const sx = Math.max(0, cx), sw = Math.min(tw - sx, IW + 2); if (sw > 0) g.drawImage(top, sx, sy, sw, Math.min(sh, th - sy), sx, dy, sw, Math.min(sh, th - sy)); }
    const list = rows[r]; if (!list) continue; list.sort((a, b) => a.y - b.y);
    for (const it of list) this.drawItem(g, it.k, it.o, t);
  }
  if (this.night) this.drawGrabFront(g);
  if (this.sector) this.renderSectorWorld(g);
  // smoke / debris particles
  for (const p of this.parts) {
    if (p.glow || p.type === 'shell' || p.type === 'flash' || p.type === 'ring') continue; const k = p.life / p.max;
    if (p.type === 'smoke') { const s = Math.round(p.size * (1 + (1 - k) * 1.5)); g.globalAlpha = k * 0.45; g.fillStyle = p.col; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); g.globalAlpha = 1; }
    else { g.fillStyle = p.col; g.globalAlpha = Math.min(1, k * 2); g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; }
  }
  g.restore();

  // ---------- lighting ----------
  const L = Game.lightG, LC = Game.lightC;
  const ph = Math.max(0, this.storm.phase); let amb = mix('#aaa2d4', '#6a5e92', clamp(ph / 5, 0, 1));
  amb = mix(amb, REGION[I.regionAt(cx + IW / 2, cy + IH / 2)].amb, 0.3);
  if (!Save.data.settings.lights) amb = '#c8c0e0';
  if (this.night) amb = this.sector ? (this.powerOn ? '#2a2836' : '#211e2c') : this.storm.phase >= 4 ? '#2a1c30' : '#2a2638';
  L.globalCompositeOperation = 'source-over'; L.fillStyle = amb; L.fillRect(0, 0, IW, IH);
  if (this.night) {
    L.globalCompositeOperation = 'lighter'; L.save(); L.translate(-cx, -cy);
    for (const l of I.lightsIn(cx, cy, cx + IW, cy + IH)) { if (this.sector && !(l.fire || l.pit)) { if (l.x < cx - l.r || l.x > cx + IW + l.r || l.y < cy - l.r || l.y > cy + IH + l.r) continue; const on = !l.flick || Math.sin(t * 9 + l.seed * 7) * Math.sin(t * 2.3 + l.seed) > -0.25; if (on) drawGlow(L, l.x, l.y, l.r * (this.powerOn ? 1.2 : 0.95), l.col, this.powerOn ? 0.7 : 0.5); continue; } if (!(l.fire || l.pit) || l.x < cx - l.r || l.x > cx + IW + l.r || l.y < cy - l.r || l.y > cy + IH + l.r) continue; drawGlow(L, l.x, l.y, l.r * 0.8 * (0.85 + Math.random() * 0.2), l.col, 0.45); }
    for (const l of this.dyn) drawGlow(L, l.x, l.y, l.r * 1.2, l.col, Math.min(1, l.life / l.max * 1.4));
    for (const b of this.bullets) drawGlow(L, b.x, b.y, 22, b.col, 0.7);
    for (const r of this.rockets) drawGlow(L, r.x, r.y, 60, '#ff9a3a', 0.9);
    for (const p of this.pods) if (!p.open && p.supply && inView(p.x, p.y, 40)) drawGlow(L, p.x, p.y - 6, 60, '#ffb347', 0.6);
    this.renderNightLights(L, inView);
    if (this.sector) this.renderSectorLights(L, inView);
    L.restore();
  } else if (Save.data.settings.lights) {
    L.globalCompositeOperation = 'lighter'; L.save(); L.translate(-cx, -cy);
    for (const l of I.lightsIn(cx, cy, cx + IW, cy + IH)) {
      if (l.x < cx - l.r || l.x > cx + IW + l.r || l.y < cy - l.r || l.y > cy + IH + l.r) continue;
      if (l.station) { const st = I.stations.find(s => Math.abs(s.x - l.x) < 2 && Math.abs(s.y - 14 - l.y) < 2); if (st && !st.active) continue; }
      const fl = l.fire ? 0.8 + Math.random() * 0.25 : 0.94 + 0.06 * Math.sin(t * 8 + l.seed * 3) * (l.pit ? 2 : 1);
      drawGlow(L, l.x, l.y, l.r * fl, l.col, 0.8);
    }
    for (const l of this.dyn) drawGlow(L, l.x, l.y, l.r, l.col, l.life / l.max);
    for (const c of this.chars) { if (!c.alive || c.state !== 'ground' || !inView(c.x, c.y, 60)) continue; drawGlow(L, c.x, c.y - 8, c === this.focus ? 44 : 28, '#9aa4c4', c === this.focus ? 0.6 : 0.35); if (c.knocked) drawGlow(L, c.x, c.y - 4, 30, '#ff3a3a', 0.5 + Math.sin(t * 8) * 0.3); }
    for (const b of this.bullets) drawGlow(L, b.x, b.y, 16, b.col, 0.6);
    for (const r of this.rockets) drawGlow(L, r.x, r.y, 40, '#ff9a3a', 0.8);
    for (const it of this.loot) if (!it.taken && it.rar >= 2 && inView(it.x, it.y, 40)) drawGlow(L, it.x, it.y - 4, 18 + it.rar * 5, RARITY[it.rar].c, 0.5);
    for (const p of this.pods) if (!p.open && inView(p.x, p.y, 40)) drawGlow(L, p.x, p.y - 6, p.supply ? 60 : 30, p.supply ? '#ffb347' : '#ffd04a', 0.6);
    L.restore();
  }
  g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0); g.globalCompositeOperation = 'source-over';

  // ---------- the Void storm ----------
  const st = this.storm;
  if (st.state !== 'idle') {
    g.save(); g.translate(-cx, -cy);
    g.fillStyle = 'rgba(110,40,190,0.36)'; g.beginPath(); g.rect(cx - 10, cy - 10, IW + 20, IH + 20); g.arc(st.x, st.y, Math.max(1, st.r), 0, TAU, true); g.fill('evenodd');
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(200,106,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(st.x, st.y, Math.max(1, st.r), 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,122,217,0.25)'; g.lineWidth = 6; g.beginPath(); g.arc(st.x, st.y, Math.max(1, st.r + 3), 0, TAU); g.stroke();
    // lightning flecks along the wall
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + t * 0.05 + Math.sin(i * 7) ; const r = st.r + Math.sin(t * 3 + i) * 6; const x = st.x + Math.cos(a) * r, y = st.y + Math.sin(a) * r; if (inView(x, y, 10)) { g.fillStyle = i % 3 ? '#c86aff' : '#fff'; g.fillRect(Math.round(x), Math.round(y), 2, 2); } }
    g.globalCompositeOperation = 'source-over';
    if (st.state === 'wait' || st.state === 'shrink') { g.strokeStyle = 'rgba(255,255,255,0.45)'; g.setLineDash([4, 4]); g.lineWidth = 1; g.beginPath(); g.arc(st.tx, st.ty, Math.max(1, st.tr), 0, TAU); g.stroke(); g.setLineDash([]); }
    g.restore();
  }

  // ---------- additive bloom ----------
  g.globalCompositeOperation = 'lighter'; g.save(); g.translate(-cx, -cy);
  for (const b of this.bullets) { const tx = b.x - b.vx * 0.022, ty = b.y - b.vy * 0.022; pxLine(g, tx, ty, b.x, b.y, b.col, b.size); drawGlow(g, b.x, b.y, 7 + b.size * 2, b.col, 0.8); g.fillStyle = '#fff'; g.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
  for (const r of this.rockets) { drawGlow(g, r.x, r.y, 12, '#ff9a3a', 1); g.fillStyle = '#fff'; g.fillRect(Math.round(r.x) - 1, Math.round(r.y) - 1, 3, 3); }
  for (const bm of this.beams) { const k = bm.life / 0.12; let ex = bm.x, ey = bm.y; for (let i = 0; i < 90; i++) { ex += Math.cos(bm.a) * 5; ey += Math.sin(bm.a) * 5; if (this.shotBlocked(ex, ey)) break; } g.globalAlpha = k; pxLine(g, bm.x, bm.y - 1, ex, ey - 1, bm.col, 3); pxLine(g, bm.x, bm.y, ex, ey, '#ffffff', 1); g.globalAlpha = 1; }
  for (const p of this.parts) {
    if (!p.glow && p.type !== 'flash' && p.type !== 'ring') continue; const k = p.life / p.max;
    if (p.type === 'flash') drawGlow(g, p.x, p.y, p.size * (0.6 + k * 0.6), p.col, k);
    else if (p.type === 'ring') { const r = p.r0 * (1 - k * k); g.globalAlpha = k; g.strokeStyle = p.col; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5, r, r * 0.62, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    else if (p.type === 'spark') { g.globalAlpha = Math.min(1, k * 2); pxLine(g, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.x, p.y, p.col); g.globalAlpha = 1; }
    else { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.col; g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size); g.globalAlpha = 1; }
  }
  const seeTeam = this.player ? this.player.team : this.focus && this.focus.team; const litOK = (x, y) => !this.night || !seeTeam || this.litFor(seeTeam, x, y);
  for (const it of this.loot) { if (it.taken || !inView(it.x, it.y, 80) || (this.night && !litOK(it.x, it.y - 4))) continue; const rc = it.rar !== undefined ? RARITY[it.rar].c : it.kind === 'card' ? '#4af0ff' : null; if (!rc) continue; drawGlow(g, it.x, it.y, 6 + (it.rar || 0) * 2, rc, 0.35 + Math.sin(t * 3 + it.seed) * 0.1); if (it.kind === 'gun' && it.rar >= 3 || it.kind === 'card') { g.globalAlpha = 0.22 + Math.sin(t * 3 + it.seed) * 0.08; g.fillStyle = rc; g.fillRect(Math.round(it.x) - 1, Math.round(it.y) - 60, 3, 56); g.globalAlpha = 1; } }
  for (const p of this.pods) if (p.supply && !p.open) { g.globalAlpha = 0.3; g.fillStyle = '#ffb347'; g.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 120, 4, 112); g.globalAlpha = 1; }
  if (this.night) this.renderNightBloom(g, inView);
  for (const c of this.chars) if (c.alive && c.state === 'ground' && !c.knocked && Math.sin(c.aim) > -0.5 && inView(c.x, c.y, 10) && (!this.night || c.team === seeTeam || litOK(c.x, c.y - 8))) drawGlow(g, c.x + (Math.cos(c.aim) >= 0 ? 1 : 0), c.y - 14, 5, c.look.skin.visor, 0.5);
  for (const c of this.chars) if (c.alive && c.look.skin.glow && c.state === 'ground' && inView(c.x, c.y, 10) && (!this.night || c.team === seeTeam || litOK(c.x, c.y - 8))) drawGlow(g, c.x, c.y - 8, 10, c.look.skin.glow, 0.3 + (c.look.skin.anim === 'pulse' ? Math.sin(t * 4) * 0.2 : 0));
  for (const n of this.nades) if (Math.sin(n.fuse * 30) > 0) drawGlow(g, n.x, n.y - n.z, 8, '#ff3a3a', 0.9);
  g.restore(); g.globalCompositeOperation = 'source-over';

  // ---------- sky layer: skydivers, supply drops, dropship, clouds ----------
  g.save(); g.translate(-cx, -cy);
  for (const d of this.drops) { if (!inView(d.x, d.y - d.z, 60)) continue; const y = d.y - d.z * 0.6 - 10; g.strokeStyle = '#c8d0e0'; g.beginPath(); g.moveTo(d.x - 7, y - 4); g.lineTo(d.x - 10, y - 20); g.moveTo(d.x + 7, y - 4); g.lineTo(d.x + 10, y - 20); g.stroke(); g.fillStyle = OUT; g.beginPath(); g.ellipse(d.x, y - 22, 15, 7, 0, Math.PI, TAU); g.fill(); g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(d.x, y - 22, 14, 6, 0, Math.PI, TAU); g.fill(); drawPod(g, { x: d.x, y }, t); }
  const fallers = this.chars.filter(c => c.state === 'fall' && inView(c.x, c.y - 30, 40)).sort((a, b) => a.y - b.y);
  for (const c of fallers) { const y = c.y - 10 - c.z * 0.12; drawAstronaut(g, c.x, y, { look: c.look, aim: c.aim, moving: true, moveAng: c.moveAng, phase: c.phase, recoil: 0, flash: 0, t, fall: true, noShadow: true, teamCol: this.player && c.team === this.player.team ? c.teamCol : null }); if (c.z < 70) { g.globalCompositeOperation = 'lighter'; drawGlow(g, c.x, y + 2, 10, '#ffb347', 0.7); g.globalCompositeOperation = 'source-over'; } }
  if (S.k < 1 && inView(S.x, S.y, 80)) drawBus(g, S.x, S.y, S.ang, t);
  g.restore();
  const f = this.focus; const high = f && (f.state === 'ship' || (f.state === 'fall' && f.z > 60));
  this.cloudA = lerp(this.cloudA || 0, high ? 1 : 0, 0.03);
  if (this.cloudA > 0.02) { g.globalAlpha = this.cloudA * 0.5; for (let i = 0; i < 7; i++) { const x = ((i * 173 - cx * 1.6 - t * 30) % (IW + 300) + IW + 300) % (IW + 300) - 150, y = ((i * 97 - cy * 1.6) % (IH + 200) + IH + 200) % (IH + 200) - 100; g.drawImage(glowSprite(i % 2 ? '#e8e0ff' : '#c8b8f0', 90), x - 90, y - 90); } g.globalAlpha = 1; }
  if (f && f.alive && f.state === 'ground' && this.inStorm(f.x, f.y)) { g.fillStyle = 'rgba(120,40,200,0.18)'; g.fillRect(0, 0, IW, IH); }
  g.drawImage(Game.vignette, 0, 0);
};

Match.prototype.drawItem = function (g, k, o, t) {
  switch (k) {
    case 'prop': if (SECTOR_PROPS[o.type]) drawSectorProp(g, o, t); else if (o.type === 'tree') drawTree(g, o, t); else if (o.type === 'rock') drawRock(g, o); else if (o.type === 'dish' || o.type === 'shuttle' || o.type === 'rover' || o.type === 'tank' || o.type === 'pylon' || o.type === 'dome' || o.type === 'monument' || o.type === 'egg') drawBigProp(g, o, t); else drawProp(g, o, t, null); break;
    case 'loot': drawLoot(g, o, t); break;
    case 'pod': drawPod(g, o, t); break;
    case 'box': drawAmmoBox(g, o); break;
    case 'station': drawStation(g, o, t); break;
    case 'char': {
      const it = this.held(o); const gun = it && it.kind === 'gun' ? GUNS[it.id].look : null;
      const mate = this.player && o.team === this.player.team && o !== this.player;
      drawAstronaut(g, o.x, o.y, { look: o.look, aim: o.aim, phase: o.phase, moving: o.moving, moveAng: o.moveAng, recoil: o.recoil, flash: o.flash, gun, att: it && it.kind === 'gun' ? it.att : null, ads: o.ads, t, knocked: o.knocked, blink: o.blink, teamCol: mate || o === this.player && this.mode.size > 1 ? o.teamCol : null, using: o.useT > 0 ? o.useT / o.useDur : 0, reload: o.reloadT > 0 && o.reloadDur ? 1 - o.reloadT / o.reloadDur : 0, useCol: o.useItem ? ITEMS[o.useItem.id].col : null, alpha: o.iframe > 0 ? 0.7 : 1 });
      if (!it && !o.knocked) { /* empty hands */ }
      break;
    }
    case 'monster': drawFleshweaver(g, o, t); break;
    case 'chunk': drawChunk(g, o, t); break;
    case 'flare': { const x = Math.round(o.x), y = Math.round(o.y); g.fillStyle = OUT; g.fillRect(x - 1, y - 4, 3, 5); g.fillStyle = '#c83a2a'; g.fillRect(x, y - 3, 1, 3); g.fillStyle = '#fff'; g.fillRect(x, y - 5, 1, 1); break; }
    case 'decoy': { const x = Math.round(o.x), y = Math.round(o.y); g.fillStyle = OUT; g.fillRect(x - 3, y - 4, 7, 5); g.fillStyle = '#6a6a7a'; g.fillRect(x - 2, y - 3, 5, 3); g.fillStyle = Math.sin(t * 12) > 0 ? '#ffd04a' : '#5a4a2a'; g.fillRect(x, y - 3, 1, 1); break; }
    case 'shell': g.fillStyle = o.col; g.fillRect(Math.round(o.x), Math.round(o.y - o.z), o.size + (o.z > 1 ? 1 : 0), o.size); break;
    case 'nade': { const x = Math.round(o.x), y = Math.round(o.y - o.z); g.fillStyle = OUT; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#4a7a3a'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = '#ffd04a'; g.fillRect(x, y - 2, 1, 1); break; }
  }
};

/* full-resolution overlay */
Match.prototype.renderUI = function (u) {
  const PS = Game.PS, cx = this.cx, cy = this.cy, t = this.t, SW = innerWidth, SH = innerHeight;
  const sx = x => (x - cx) * PS, sy = y => (y - cy) * PS;
  u.textAlign = 'center'; u.textBaseline = 'middle'; u.lineJoin = 'round';
  for (const d of this.texts) { const a = Math.min(1, d.life * 2.5), sc = d.big ? 1 + Math.max(0, d.life - 0.7) * 2 : 1; u.globalAlpha = a; u.font = `${Math.round((d.big ? 17 : 12) * sc)}px Silkscreen, monospace`; u.lineWidth = 4; u.strokeStyle = '#0b0c14'; u.strokeText(d.str, sx(d.x), sy(d.y)); u.fillStyle = d.col; u.fillText(d.str, sx(d.x), sy(d.y)); }
  u.globalAlpha = 1;
  if (this.attract) return;
  const P = this.player;
  if (this.heist && this.renderHeistUI(u, sx, sy)) { UI.prompt(''); return; }
  if (this.fac) this.renderFacUI(u, sx, sy);
  if (this.road) { if (this.rs.stage === 'cut') { this.renderRoadCut(u); UI.prompt(''); return; } this.renderRoadUI(u, sx, sy); }
  if (this.night) {
    // where did that sound come from? arcs on the edge of the screen
    for (const q of this.cues) { const k = q.t / q.max, R = Math.min(SW, SH) * 0.42; u.save(); u.translate(SW / 2, SH / 2); u.globalAlpha = k * q.k; u.strokeStyle = q.col; u.lineWidth = 6; u.shadowColor = q.col; u.shadowBlur = 14; u.beginPath(); u.arc(0, 0, R + (1 - k) * 20, q.a - 0.28, q.a + 0.28); u.stroke(); u.restore(); }
    u.globalAlpha = 1;
    // how close it is to breaking: shown while your crew is shooting it
    const m = this.monster;
    if (m && m.active() && this.t - m.lastHit < 2.5 && m.stagger > 1 && P) { const X = sx(m.x), Y = sy(m.y - m.r * 2 - 12), w = 60, k = clamp(m.stagger / m.threshold(), 0, 1); u.fillStyle = 'rgba(0,0,0,0.7)'; u.fillRect(X - w / 2 - 2, Y - 4, w + 4, 8); u.fillStyle = k > 0.75 ? '#ffd04a' : '#ff3a3a'; u.fillRect(X - w / 2, Y - 2, w * k, 4); }
    if (P && P.alive && P.state === 'ground') { u.font = '11px Silkscreen, monospace'; u.textAlign = 'left'; u.fillStyle = P.lightOn ? '#fff4dc' : '#7a7a8a'; u.fillText((P.lightOn ? '◉ LIGHT ON' : '○ LIGHT OFF') + (Input.usingTouch ? '' : '  [F]'), 14, SH - (SH > SW ? 112 : 18)); u.textAlign = 'center'; }
    if (this.sector) this.renderSectorUI(u, sx, sy);
    if (P && P.grabbed && P.alive) { u.font = '15px Silkscreen, monospace'; u.fillStyle = Math.sin(t * 12) > 0 ? '#ff3a3a' : '#fff'; u.fillText(P.grabbed.state === 'chew' ? 'IT\'S EATING YOU — SHOOT IT!' : 'SHOOT THE TENTACLE!', SW / 2, SH * 0.62); }
  }
  // teammates: names, knocked markers, off-screen arrows
  u.font = '11px Silkscreen, monospace';
  for (const c of P.team.members) {
    if (c === P || !c.alive || c.state === 'ship') continue; const fy = c.state === 'fall' ? c.y - 10 - c.z * 0.12 : c.y; const X = sx(c.x), Y = sy(fy - 26);
    const onScreen = X > 20 && X < SW - 20 && Y > 20 && Y < SH - 20;
    if (onScreen) { u.lineWidth = 3; u.strokeStyle = '#0b0c14'; u.strokeText(c.name, X, Y); u.fillStyle = c.knocked ? '#ff4a6a' : c.teamCol; u.fillText(c.name, X, Y); if (c.knocked) { u.font = '16px Silkscreen, monospace'; u.fillStyle = `rgba(255,60,70,${0.6 + Math.sin(t * 8) * 0.4})`; u.fillText('✚', X, Y - 14); u.font = '11px Silkscreen, monospace'; } }
    else { const ex = clamp(X, 30, SW - 30), ey = clamp(Y, 30, SH - 30); const a = Math.atan2(Y - SH / 2, X - SW / 2); u.save(); u.translate(ex, ey); u.fillStyle = '#0b0c14'; u.beginPath(); u.arc(0, 0, 12, 0, TAU); u.fill(); u.strokeStyle = c.knocked ? '#ff4a6a' : c.teamCol; u.lineWidth = 2; u.stroke(); u.rotate(a); u.fillStyle = u.strokeStyle; u.beginPath(); u.moveTo(17, 0); u.lineTo(11, -5); u.lineTo(11, 5); u.fill(); u.restore(); u.fillStyle = u.strokeStyle; u.fillText(c.knocked ? '✚' : c.name[0].toUpperCase(), ex, ey + 1); }
  }
  // speech bubbles (teammates' callouts and replies to your orders)
  u.font = '12px Silkscreen, monospace';
  for (const c of this.chars) {
    if (!c.alive || !c.bubble || c.state !== 'ground') continue; const X = sx(c.x), Y = sy(c.y - 30) - 22; if (X < -50 || X > SW + 50 || Y < -30 || Y > SH + 30) continue;
    const txt = c.bubble.text, w = u.measureText(txt).width + 14, a = Math.min(1, c.bubble.t * 3); u.globalAlpha = a;
    u.fillStyle = '#0b0c14'; u.fillRect(X - w / 2 - 2, Y - 11, w + 4, 22); u.fillStyle = '#f2f4ff'; u.fillRect(X - w / 2, Y - 9, w, 18);
    u.beginPath(); u.moveTo(X - 4, Y + 9); u.lineTo(X + 4, Y + 9); u.lineTo(X, Y + 15); u.fill();
    u.fillStyle = c.teamCol; u.fillRect(X - w / 2, Y - 9, 3, 18); u.fillStyle = '#1a1c26'; u.fillText(txt, X + 1, Y + 0.5); u.globalAlpha = 1;
  }
  u.font = '11px Silkscreen, monospace';
  // reboot cards of teammates on the ground + stations when carrying
  for (const it of this.loot) if (it.kind === 'card' && !it.taken && it.owner.team === P.team) { const X = sx(it.x), Y = sy(it.y - 30); if (X > 0 && X < SW && Y > 0 && Y < SH) { u.fillStyle = '#4af0ff'; u.fillText('REBOOT CARD ' + Math.ceil(it.life) + 's', X, Y); } }
  if (P.cards && P.cards.length) for (const s of this.I.stations) if (s.active) { const X = sx(s.x), Y = sy(s.y - 40); const ex = clamp(X, 30, SW - 30), ey = clamp(Y, 60, SH - 60); u.fillStyle = '#4af0ff'; u.font = '18px Silkscreen, monospace'; u.fillText('⟳', ex, ey); u.font = '11px Silkscreen, monospace'; }
  // interaction prompt + progress
  if (P.alive && P.state === 'ground' && P.near) {
    const n = P.near; const X = sx(n.x), Y = sy(n.y - 14);
    if (P.act && P.act.prog > 0) ring(u, X, Y, 15, P.act.prog, '#ffd04a');
    const key = Input.usingTouch ? '' : (n.type === 'loot' || n.inst ? '[E] ' : 'HOLD [E] ');
    let label = n.label ? n.label : this.sector && this.obj && ['breaker', 'junction', 'comms', 'fuel', 'gate'].includes(n.type) ? this.sectorLabel(n) : n.type === 'loot' ? 'Pick up ' + this.itemName(n.it) : n.type === 'pod' ? 'Open supply pod' : n.type === 'box' ? 'Open ammo crate' : n.type === 'revive' ? 'Revive ' + n.m.name : 'Reboot ' + P.cards.map(c => c.name).join(', ');
    const rc = n.type === 'loot' && n.it.rar !== undefined ? RARITY[n.it.rar].c : '#ffd04a';
    UI.prompt(key + label, rc);
  } else UI.prompt(this.road ? this.roadPrompt() : '');
  if (P.state === 'ship' && this.ship.k > 0.06) UI.prompt(Input.usingTouch ? 'TAP JUMP TO DROP' : 'PRESS SPACE TO DROP', '#ffd04a');
  if (P.state === 'fall') { u.font = '13px Silkscreen, monospace'; u.fillStyle = '#fff'; u.fillText('ALT ' + Math.round(P.z * 4) + ' m', SW / 2, SH * 0.72); }
  if (!P.alive && !this.over) { u.font = '14px Silkscreen, monospace'; u.fillStyle = '#ffd04a'; u.fillText(this.focus && this.focus !== P ? 'SPECTATING ' + this.focus.name.toUpperCase() : 'ELIMINATED', SW / 2, SH * 0.82); }
  // revive ring on me
  if (P.knocked) { const rv = P.team.members.find(m => m.act && m.act.type === 'revive' && m.act.m === P); u.font = '13px Silkscreen, monospace'; u.fillStyle = '#ff4a6a'; u.fillText(this.coop ? (this.chars.length > 1 ? 'YOU ARE DOWN — A CREWMATE CAN REVIVE YOU' : 'YOU ARE DOWN…') : 'BLEEDING OUT ' + Math.ceil(P.knockHp / 4) + 's', SW / 2, SH * 0.7); if (rv) ring(u, sx(P.x), sy(P.y - 18), 15, rv.act.prog, '#5aff8a'); }
  // aim assist: faint brackets on whoever it's helping you hit
  if (Save.data.settings.aimAssist && AimAssist.tgt && (AimAssist.blend || 0) > 0.4 && P.alive && P.state === 'ground') { const T = AimAssist.tgt, X = sx(T.x), Y = sy((T.y || 0) - 8), r = 14 * PS / 3; u.globalAlpha = 0.5 * AimAssist.blend; u.strokeStyle = '#ffd04a'; u.lineWidth = 2; u.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { u.moveTo(X + a * r, Y + b * r * 0.6); u.lineTo(X + a * r, Y + b * r); u.lineTo(X + a * r * 0.6, Y + b * r); } u.stroke(); u.globalAlpha = 1; }
  // crosshair
  if (!Input.usingTouch && P.alive && P.state === 'ground' && !P.knocked && !(this.coop && (P.seat === 'drive' || P.seat === 'nav' || P.carry || Game.mapOpen))) {
    const it = this.held(P); const X = Input.mx, Y = Input.my;
    if (it && it.kind === 'gun') {
      const st = gunStats(it); const spr = 4 + st.spread * 50 * (P.ads ? 0.45 : 1) * (P.moving ? 1.25 : 1) + P.recoil * 6;
      u.strokeStyle = '#0b0c14'; u.lineWidth = 4; xh(u, X, Y, spr); u.strokeStyle = P.reloadT > 0 ? '#ffb347' : '#fff'; u.lineWidth = 2; xh(u, X, Y, spr);
      if (P.reloadT > 0) ring(u, X, Y, spr + 9, 1 - P.reloadT / st.reload, '#ffb347');
    } else { u.fillStyle = '#fff'; u.fillRect(X - 2, Y - 2, 4, 4); }
    if (this.hitmark > 0) { u.strokeStyle = '#ff4a6a'; u.lineWidth = 2; u.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { u.moveTo(X + a * 6, Y + b * 6); u.lineTo(X + a * 12, Y + b * 12); } u.stroke(); }
  }
  if (P.useT > 0) { u.font = '12px Silkscreen, monospace'; u.fillStyle = ITEMS[P.useItem.id].col; u.fillText('USING ' + ITEMS[P.useItem.id].name.toUpperCase() + ' ' + (P.useDur - P.useT).toFixed(1) + 's', SW / 2, SH * 0.68); }
};
function ring(u, x, y, r, k, col) { u.lineWidth = 5; u.strokeStyle = '#0b0c14'; u.beginPath(); u.arc(x, y, r, 0, TAU); u.stroke(); u.lineWidth = 3; u.strokeStyle = col; u.beginPath(); u.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0, 1)); u.stroke(); }
function xh(u, X, Y, s) { u.beginPath(); u.moveTo(X - s - 6, Y); u.lineTo(X - s, Y); u.moveTo(X + s, Y); u.lineTo(X + s + 6, Y); u.moveTo(X, Y - s - 6); u.lineTo(X, Y - s); u.moveTo(X, Y + s); u.lineTo(X, Y + s + 6); u.stroke(); }
