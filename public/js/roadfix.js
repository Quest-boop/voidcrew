'use strict';
/* ===================== VOIDCREW — A LONG ROAD: breakdowns =====================
   Truck health hits zero → it coughs, loses power and rolls to a stop. Three spare parts are
   scattered in the scrub nearby: carry each one to the engine bay to get going again.          */
const SALV_KINDS = [
  { k: 'coil', n: 'Ignition coil', col: '#ffb347' },
  { k: 'cell', n: 'Power cell', col: '#4af0ff' },
  { k: 'plate', n: 'Engine plating', col: '#c8ccd8' }
];
Match.prototype.engineBay = function () { return this.truck.W(30, 0); };
Match.prototype.roadBreakdownTick = function (dt) {
  const T = this.truck, rs = this.rs; if (!T || !T.ready || this.netClient) return;
  if (!this.salv) this.salv = [];
  if (!T.broken && T.hp <= 0 && rs.stage === 'drive') {
    T.broken = true; T.brokeT = 0; T.fixed = 0; this.salv = [];
    Sound.play('boom', 0.8); Sound.play('clatter', 1); Sound.play('powerdown', 1); this.shake(0.6, T.x, T.y);
    this.tellAll('banner', ['THE TRUCK BROKE DOWN', 'It\'s rolling to a stop — find 3 spare parts nearby and bring them to the engine', '#ff8a3a', 4]);
    this.nev({ t: 'rbk' });
  }
  if (!T.broken) return; T.brokeT += dt;
  // once it has stopped, the parts are out there in the scrub
  if (!this.salv.length && (Math.abs(T.vf) < 14 || T.brokeT > 9)) {
    const R = mkRng((T.x | 0) * 7 + (T.y | 0)); const used = [];
    SALV_KINDS.forEach((K, i) => {
      let best = null;
      for (let n = 0; n < 40 && !best; n++) { const a = (i / 3) * TAU + R() * 1.6, r = 110 + R() * 150; const q = this.freeSpot(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r * 0.8); if (d2(q.x, q.y, T.x, T.y) > 70 * 70 && used.every(u => d2(u.x, u.y, q.x, q.y) > 60 * 60)) best = q; }
      if (!best) best = this.freeSpot(T.x + 120, T.y + (i - 1) * 60); used.push(best);
      this.salv.push({ i, kind: K.k, x: best.x, y: best.y, taken: false, used: false, by: null });
    });
    this.tellAll('toast', ['Spare parts spotted nearby — look for the glow', '#ffd04a']);
  }
};
Match.prototype.roadSalvInteract = function (c, out) {
  const T = this.truck; if (!T || !T.broken || !this.salv) return; const near = (x, y, r) => d2(c.x, c.y, x, y) < r * r;
  if (!c.carry) for (const p of this.salv) if (!p.taken && !p.used && near(p.x, p.y, 20)) out.push({ type: 'salv', road: 1, p, x: p.x, y: p.y, hold: 0.6, d: -70, label: 'Pick up the ' + SALV_KINDS.find(k => k.k === p.kind).n.toLowerCase() });
  if (c.carry === 'part') { const e = this.engineBay(); if (near(e.x, e.y, 30)) out.push({ type: 'engine', road: 1, x: e.x, y: e.y, hold: 1.6, d: -90, label: 'Fit the part into the engine' }); }
};
Match.prototype.roadSalvComplete = function (c, tgt) {
  const T = this.truck;
  if (tgt.type === 'salv') { const p = tgt.p; if (p.taken || p.used || c.carry) return true; p.taken = true; p.by = c; c.carry = 'part'; Sound.play('pickup', 0.9); this.tell(c, 'toast', ['Carry it to the front of the truck', '#ffd04a']); return true; }
  if (tgt.type === 'engine') {
    if (c.carry !== 'part') return true; c.carry = null; const p = this.salv.find(p => p.by === c && p.taken && !p.used) || this.salv.find(p => p.taken && !p.used); if (p) p.used = true;
    T.fixed = (T.fixed || 0) + 1; T.hp = Math.min(100, T.hp + 15); Sound.play('ratchet', 1); const e = this.engineBay(); for (let k = 0; k < 14; k++) this.spawnParticle(e.x + rand(-6, 6), e.y - 10, { vx: rand(-70, 70), vy: rand(-90, -10), life: 0.4, size: 1, col: pick(['#ffd04a', '#fff']), glow: 1, type: 'spark', grav: 180 });
    if (T.fixed >= SALV_KINDS.length) { T.broken = false; T.hp = Math.max(T.hp, 50); this.salv = []; Sound.play('power', 1); Sound.play('honk', 0.8); this.tellAll('banner', ['FIXED IT!', 'The engine coughs back to life — get back on the road', '#5aff8a', 3]); }
    else this.tellAll('toast', [`Part fitted (${T.fixed}/${SALV_KINDS.length})`, '#5aff8a']);
    return true;
  }
  return false;
};
function drawSalvPart(g, kind, x, y, t, carried) {
  x = Math.round(x); y = Math.round(y); const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  if (!carried) shadowE(g, x, y + 1, 6, 2);
  const bob = carried ? 0 : Math.round(Math.sin(t * 3 + x) * 1);
  if (kind === 'coil') { R(OUT, -5, -9 + bob, 10, 9); R('#6a3a1a', -4, -8 + bob, 8, 7); for (let k = 0; k < 4; k++) R('#ffb347', -4, -7 + k * 2 + bob, 8, 1); R('#2a2a34', -1, -11 + bob, 2, 3); }
  else if (kind === 'cell') { R(OUT, -4, -11 + bob, 8, 11); R('#2a3a4a', -3, -10 + bob, 6, 9); R('#4af0ff', -2, -9 + bob, 4, Math.round(4 + Math.sin(t * 4) * 1.5)); R('#c8ccd8', -1, -12 + bob, 2, 2); }
  else { R(OUT, -6, -7 + bob, 12, 7); R('#8a8e9a', -5, -6 + bob, 10, 5); R('#c8ccd8', -5, -6 + bob, 10, 1); R('#5a5e6a', -3, -4 + bob, 1, 1); R('#5a5e6a', 2, -4 + bob, 1, 1); R('#a8502a', 1, -3 + bob, 3, 1); }
}
(function () {
  // hooks into A Long Road
  const bInter = Match.prototype.roadInteractables; Match.prototype.roadInteractables = function (c, out) { bInter.call(this, c, out); if (!c.seat && !c.air && this.rs.stage !== 'cut') this.roadSalvInteract(c, out); };
  const bComp = Match.prototype.roadComplete; Match.prototype.roadComplete = function (c, tgt) { if ((tgt.type === 'salv' || tgt.type === 'engine') && this.roadSalvComplete(c, tgt)) return; return bComp.call(this, c, tgt); };
  const bDrop = Match.prototype.roadDropCarry; Match.prototype.roadDropCarry = function (c) { if (c.carry === 'part') { c.carry = null; const p = (this.salv || []).find(p => p.taken && !p.used && p.by === c) || (this.salv || []).find(p => p.taken && !p.used); if (p) { p.taken = false; p.by = null; p.x = c.x; p.y = c.y + 4; } return; } return bDrop.call(this, c); };
  const bWipe = Match.prototype.roadWipe; Match.prototype.roadWipe = function () { const T = this.truck; for (const c of this.chars) if (c.carry === 'part') c.carry = null; this.salv = []; if (T) { T.broken = false; T.fixed = 0; } return bWipe.call(this); };
  const bUpd = Match.prototype.updateRoad; Match.prototype.updateRoad = function (dt) { const r = bUpd.call(this, dt); if (!this.over) this.roadBreakdownTick(dt); return r; };
  // getting out of the truck: always possible when it's slow; at speed you bail out and tumble
  const bSeated = Match.prototype.seatedCtl; Match.prototype.seatedCtl = function (c, k, dt) {
    const T = this.truck; if (k.usePressed && !c.knocked) { const sp = Math.abs(T.vf); if (sp < 110) { this.roadUnseat(c); return; } const now = this.t; if (c._bailT && now - c._bailT < 1.6) { c._bailT = 0; const side = c.seat === 'nav' || c.seat === 'b1' ? 1 : -1; this.roadUnseat(c); this.roadThrow(c, T.a + side * Math.PI / 2 + Math.PI * 0.15 * -side, 70 + sp * 0.35, 6); return; } c._bailT = now; this.tell(c, 'toast', [c.seat === 'drive' ? 'Brake to get out — or press again to bail out' : 'Too fast — press again to jump out', '#ffb347']); k = Object.assign({}, k, { usePressed: false }); }
    return bSeated.call(this, c, k, dt);
  };
  const bUnseat = Match.prototype.roadUnseat; Match.prototype.roadUnseat = function (c, keep) {
    bUnseat.call(this, c, keep); if (keep) return;
    // never leave someone stuck inside the truck's body (they'd be shoved back and forth)
    if (this.blocked(c.x, c.y, c.r) || this.truckBodyHit && this.truckBodyHit(c.x, c.y)) { const T = this.truck; for (const [lx, ly] of [[0, -30], [0, 30], [-50, 0], [50, 0], [-40, -30], [40, 30], [-40, 30], [40, -30]]) { const p = T.W(lx, ly); if (!this.blocked(p.x, p.y, c.r) && this.I.walkT(Math.floor(p.x / TS), Math.floor(p.y / TS))) { c.x = p.x; c.y = p.y; break; } } }
    c.vx = this.truck.vx * 0.5; c.vy = this.truck.vy * 0.5;
  };
  // drawing + HUD
  const bRender = Match.prototype.renderRoad; Match.prototype.renderRoad = function (g) { const r = bRender.call(this, g); return r; };
  const bItem = Match.prototype.drawRoadItem; if (bItem) Match.prototype.drawRoadItem = function (g, k, o, t) { if (k === 'char' && o.carry === 'part') { const r = bItem.call(this, g, k, o, t); const p = (this.salv || []).find(p => p.by === o && !p.used) || { kind: 'cell' }; drawSalvPart(g, p.kind, o.x, o.y - (o.z || 0) - 16, t, true); return r; } return bItem.call(this, g, k, o, t); };
  const bUI = Match.prototype.renderRoadUI; Match.prototype.renderRoadUI = function (u, sx, sy) {
    const r = bUI.call(this, u, sx, sy); const T = this.truck, P = this.player, t = this.t, SW = innerWidth, SH = innerHeight; if (!T || !T.broken) return r;
    u.textAlign = 'center'; u.textBaseline = 'middle'; u.font = '13px Silkscreen, monospace'; u.fillStyle = Math.sin(t * 6) > 0 ? '#ff8a3a' : '#ffd04a'; u.fillText(`TRUCK BROKEN DOWN — PARTS FITTED ${T.fixed || 0}/3`, SW / 2, SH * 0.25 + 20, SW - 20);
    const mark = (x, y, txt, col) => { const X = sx(x), Y = sy(y) - Math.abs(Math.sin(t * 4)) * 8, ex = clamp(X, 40, SW - 40), ey = clamp(Y, 80, SH - 110); u.font = '11px Silkscreen, monospace'; const w = u.measureText(txt).width + 14; u.fillStyle = 'rgba(0,0,0,0.65)'; u.fillRect(ex - w / 2, ey - 22, w, 16); u.fillStyle = col; u.fillText(txt, ex, ey - 14); u.beginPath(); u.moveTo(ex - 6, ey - 4); u.lineTo(ex + 6, ey - 4); u.lineTo(ex, ey + 4); u.fill(); };
    if (P && P.carry === 'part') { const e = this.engineBay(); mark(e.x, e.y - 20, 'ENGINE', '#5aff8a'); }
    else for (const p of this.salv || []) if (!p.taken && !p.used) mark(p.x, p.y - 18, 'PART', '#ffd04a');
    return r;
  };
})();
// the parts on the ground are drawn as part of the world (sorted in with everything else)
Match.prototype.drawSalvWorld = function (g, inView, t) { for (const p of this.salv || []) { if (p.taken || p.used || !inView(p.x, p.y, 20)) continue; drawSalvPart(g, p.kind, p.x, p.y, t, false); } };
