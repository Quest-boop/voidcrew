'use strict';
/* ===================== VOIDCREW — A LONG ROAD: the truck =====================
   A big, poor, patched-up future pickup: faded teal paint, rust running down the doors, a bed with a
   workbench and a roll cage, suitcases and a Christmas tree strapped to the roof. Drawn by stacking
   ~36 thin top-down slices on top of each other (sprite stacking), so it turns in proper 3D.        */
const TRUCK = { L: 60, Wd: 26, top: 220, acc: 175, brake: 340, rev: 80, drag: 24, drain: 100 / 285, wheelLX: [-18, -18, 19, 19], wheelLY: [-13.5, 13.5, -13.5, 13.5] };
const SEATS = { drive: [10, -6], nav: [10, 6], b0: [-14, -6], b1: [-14, 6] };
const SEAT_DOORS = { drive: [8, -24], nav: [8, 24], b0: [-40, -6], b1: [-40, 6] };
const SEAT_NAMES = { drive: 'DRIVE', nav: 'RIDE SHOTGUN · MAP', b0: 'CLIMB IN BACK · WORKSHOP', b1: 'CLIMB IN BACK · WORKSHOP' };

class Truck {
  constructor(M, x, y, a) {
    this.M = M; this.x = x; this.y = y; this.a = a; this.vx = 0; this.vy = 0; this.hp = 100; this.energy = 100;
    this.wheels = [0, 0, 0, 0]; this.seats = { drive: null, nav: null, b0: null, b1: null }; this.tireT = 0; this.ctl = { t: 0, s: 0, h: 0 };
    this.vf = 0; this.steerVis = 0; this.armor = 0; this.lightsOn = true; this.bump = 0; this.hitT = 0;
  }
  get ready() { return this.wheels.every(w => w); }
  get speed() { return Math.hypot(this.vx, this.vy); }
  W(lx, ly, x, y, a) { x = x === undefined ? this.x : x; y = y === undefined ? this.y : y; a = a === undefined ? this.a : a; const c = Math.cos(a), s = Math.sin(a); return { x: x + c * lx - s * ly, y: y + s * lx + c * ly }; }
  toLocal(px, py) { const c = Math.cos(this.a), s = Math.sin(this.a), dx = px - this.x, dy = py - this.y; return { lx: dx * c + dy * s, ly: -dx * s + dy * c }; }
  inside(px, py, r) { const l = this.toLocal(px, py); return Math.abs(l.lx) < TRUCK.L / 2 + r && Math.abs(l.ly) < TRUCK.Wd / 2 + r; }
  seatPos(k) { const s = SEATS[k]; return this.W(s[0], s[1]); }
  doorPos(k) { const s = SEAT_DOORS[k]; return this.W(s[0], s[1]); }
  hubPos(i) { return this.W(TRUCK.wheelLX[i], TRUCK.wheelLY[i] + Math.sign(TRUCK.wheelLY[i]) * 9); }
  occupants() { return Object.values(this.seats).filter(Boolean); }
  hits(x, y, a) {
    const I = this.M.I;
    for (const lx of [-30, -15, 0, 15, 30]) for (const ly of [-13, 13]) { const p = this.W(lx, ly, x, y, a); if (I.solid(p.x, p.y + 4) || I.propHit(p.x, p.y + 4, 1)) return p; }
    for (const ly of [-6, 6]) for (const lx of [-31, 31]) { const p = this.W(lx, ly, x, y, a); if (I.solid(p.x, p.y + 4) || I.propHit(p.x, p.y + 4, 1)) return p; }
    return null;
  }
  surface() { const I = this.M.I, g = I.gtAt(this.x, this.y), t = I.tileAt(this.x, this.y); return { road: g === RG.ROAD || g === RG.BRIDGE, ice: t === T_ICE || g === RG.ICE, lot: g === RG.CONC || g === RG.SHOULDER || g === RG.PAVE || g === RG.WOOD || g === RG.TILE }; }
  /* the driving model: forward speed + sideways slip, grip depends on the ground */
  drive(dt, ctl) {
    ctl = ctl || { t: 0, s: 0, h: 0 }; this.ctl = ctl; const M = this.M;
    if (!this.ready) { this.vx = this.vy = 0; return; }
    const sf = this.surface(); let top = sf.road ? TRUCK.top : sf.lot ? 190 : sf.ice ? 200 : 118;
    if (this.tireT > 0) top *= 0.72; if (this.energy <= 0) top *= 0.5; // out of energy: limps along at half speed if (this.hp < 25) top *= 0.88;
    const c = Math.cos(this.a), s = Math.sin(this.a); let vf = this.vx * c + this.vy * s, vl = -this.vx * s + this.vy * c;
    const t = this.broken ? Math.min(ctl.t, 0) : ctl.t; // broken down: no power, it just rolls to a stop
    if (t > 0) { if (vf < -5) vf += TRUCK.brake * dt * t; else vf += TRUCK.acc * (this.energy <= 0 ? 0.55 : 1) * t * dt * Math.max(0.08, 1 - Math.pow(Math.max(0, vf) / top, 2)) * (vf < 70 ? 1.3 : 1); this.energy = Math.max(0, this.energy - TRUCK.drain * t * dt * (this.M.roadMul || 1)); }
    else if (t < 0) { if (vf > 5) vf -= TRUCK.brake * dt * -t; else vf = Math.max(-TRUCK.rev, vf - 120 * dt * -t); }
    else vf -= Math.sign(vf) * Math.min(Math.abs(vf), TRUCK.drag * (this.broken ? 0.55 : 1) * dt * (1 + Math.abs(vf) / 110));
    if (vf > top) vf -= (vf - top) * Math.min(1, 2.2 * dt);
    if (ctl.h) vf *= Math.exp(-1.4 * dt);
    const grip = sf.ice ? 1.5 : ctl.h ? 2.4 : 8.5; vl *= Math.exp(-grip * dt);
    const k = clamp(Math.abs(vf) / 60, 0, 1) * (1.95 - 0.95 * clamp(Math.abs(vf) / TRUCK.top, 0, 1));
    this.steerVis = lerp(this.steerVis, ctl.s, 1 - Math.exp(-10 * dt));
    const na = this.a + ctl.s * k * Math.sign(vf || 1) * dt * (sf.ice ? 0.85 : 1) * (ctl.h ? 1.4 : 1);
    const nc = Math.cos(na), ns = Math.sin(na); let nvx = nc * vf - ns * vl, nvy = ns * vf + nc * vl;
    // move with collision
    const nx = this.x + nvx * dt, ny = this.y + nvy * dt; let hit = this.hits(nx, ny, na);
    if (!hit) { this.x = nx; this.y = ny; this.a = na; }
    else {
      let moved = false;
      if (!this.hits(nx, ny, this.a)) { this.x = nx; this.y = ny; moved = true; }
      else if (!this.hits(nx, this.y, this.a)) { this.x = nx; nvy *= 0.3; moved = true; }
      else if (!this.hits(this.x, ny, this.a)) { this.y = ny; nvx *= 0.3; moved = true; }
      if (!this.hits(this.x, this.y, na)) this.a = na;
      const imp = Math.abs(vf); if (!moved || imp > 60) { const keep = moved ? 0.75 : -0.22; nvx *= keep; nvy *= keep; if (imp > 70 && this.hitT <= 0) this.crash(imp, hit); }
    }
    this.vx = nvx; this.vy = nvy; this.vf = this.vx * Math.cos(this.a) + this.vy * Math.sin(this.a);
    this.x = clamp(this.x, 40, (M.I.W - 2) * TS); this.y = clamp(this.y, 40, (RD.H - 2) * TS);
  }
  crash(imp, at) {
    const M = this.M; this.hitT = 0.4; const dmg = (imp - 70) * 0.07 * (this.armor ? 0.6 : 1); if (!M.netClient) this.hp = Math.max(0, this.hp - dmg);
    M.shake(clamp(imp / 300, 0.15, 0.6), this.x, this.y); Sound.play('thump', M.vol(this.x, this.y)); Sound.play('clatter', M.vol(this.x, this.y) * 0.6);
    for (let i = 0; i < 12; i++) M.spawnParticle(at.x, at.y, { vx: rand(-90, 90), vy: rand(-110, 10), life: 0.4, size: 1, col: pick(['#ffd04a', '#fff', '#ff8a3a']), glow: 1, type: 'spark', drag: 3 });
    for (let i = 0; i < 6; i++) M.spawnParticle(at.x, at.y, { vx: rand(-40, 40), vy: rand(-50, 0), life: 0.8, size: randi(2, 3), col: '#d8e0ee', type: 'smoke', drag: 2 });
    if (imp > 140) for (const k of ['b0', 'b1']) { const c = this.seats[k]; if (c && Math.random() < (imp - 140) / 160) M.roadThrow(c, Math.atan2(this.vy, this.vx), 120, 6); }
  }
  tick(dt) {
    this.hitT -= dt; this.tireT = Math.max(0, this.tireT - dt); this.bump = Math.max(0, this.bump - dt * 3);
    const M = this.M, sp = this.speed;
    // exhaust, snow spray, damage smoke
    if (this.ready) {
      const ex = this.W(-4, 15); if (Math.random() < 0.25 + Math.abs(this.ctl.t) * 0.5) M.spawnParticle(ex.x, ex.y - 27, { vx: rand(-8, 8) - this.vx * 0.2, vy: rand(-28, -14), life: rand(0.6, 1.1), size: randi(2, 3), col: Math.random() < 0.5 ? '#7a7e90' : '#9aa0b0', type: 'smoke', drag: 1 });
      if (sp > 80 && Math.random() < sp / 300) { const sf = this.surface(); for (const i of [0, 1]) { const w = this.W(-24, i ? 13 : -13); M.spawnParticle(w.x, w.y, { vx: -this.vx * 0.15 + rand(-20, 20), vy: -this.vy * 0.15 + rand(-30, -5), life: 0.5, size: randi(1, 2), col: sf.road ? '#8a8ea0' : '#eef2fa', grav: 60, drag: 2 }); } }
      if (this.ctl.h && sp > 60) for (const i of [0, 1]) { const w = this.W(-18, i ? 13 : -13); M.splatAt && M.splatAt(w.x, w.y + 3, '#2a2c34'); }
    }
    if (this.broken && Math.random() < 0.5) { const h = this.W(26, rand(-6, 6)); M.spawnParticle(h.x, h.y - 14, { vx: rand(-10, 10), vy: rand(-40, -20), life: 1.6, size: randi(3, 5), col: pick(['#2a2630', '#3a3440', '#1a1820']), type: 'smoke', drag: 1 }); if (Math.random() < 0.12) M.spawnParticle(h.x, h.y - 10, { vx: rand(-60, 60), vy: rand(-80, -20), life: 0.3, size: 1, col: '#ffd04a', glow: 1, type: 'spark', grav: 200 }); }
    if (this.hp < 50 && Math.random() < (this.hp < 25 ? 0.6 : 0.25)) { const h = this.W(24, 0); M.spawnParticle(h.x + rand(-4, 4), h.y - 16, { vx: rand(-6, 6) - this.vx * 0.3, vy: rand(-30, -15), life: 1.2, size: randi(2, 4), col: this.hp < 25 ? '#3a3440' : '#8a8ea0', type: 'smoke', drag: 1 }); if (this.hp < 25 && Math.random() < 0.4) M.spawnParticle(h.x + rand(-3, 3), h.y - 14, { vy: rand(-40, -20), life: 0.4, size: 1, col: pick(['#ffd04a', '#ff6a2a']), glow: 1 }); }
  }
}

/* ---------------- the model: build the stack of slices once ---------------- */
const TruckArt = {
  slices: null, Z: 37, U: 64, V: 30,
  build() {
    if (this.slices) return this.slices; const U = this.U, V = this.V, out = [];
    const H = (u, v, k) => hsh(u, v, k + 4711);
    const teal = ['#4a8a84', '#47857f', '#508f89'], tealD = '#3a6e6a', rust = ['#8a4a22', '#6a3418', '#9a5a2a'];
    for (let z = 0; z < this.Z; z++) {
      const [c, g] = mkCanvas(U, V); const P = (col, u0, v0, w, h) => { g.fillStyle = col; g.fillRect(u0, v0, w, h); };
      const wheelArea = (u, v) => (v < 5 || v > 24) && ((u >= 8 && u <= 20) || (u >= 45 && u <= 57));
      const dim = 0.62 + 0.38 * Math.min(1, z / 16); const D = col => shade(col, -(1 - dim));
      // chassis
      if (z >= 3 && z < 5) { P(D('#24262e'), 3, 5, 58, 20); P(D('#3a3c46'), 20, 13, 24, 4); }
      // lower body
      if (z >= 5 && z < 11) {
        for (let u = 1; u < 63; u++) for (let v = 3; v < 27; v++) { if (z < 9 && wheelArea(u, v)) continue; const edge = v === 3 || v === 26 || u === 1 || u === 62; let col = z < 7 ? tealD : teal[(H(u, v, 1) * 3) | 0]; if (edge) { if (H(u, v, 9) < 0.16 || (H(u, 0, 7) < 0.12 && z > 6)) col = rust[(H(u, z, 2) * 3) | 0]; else if (z < 7 && H(u, z, 3) < 0.35) col = '#c8d0e0'; } g.fillStyle = D(col); g.fillRect(u, v, 1, 1); }
        // wheel arches darker
        for (const u0 of [7, 44]) { P(D('#2a3a3a'), u0, 3, 15, 1); P(D('#2a3a3a'), u0, 26, 15, 1); }
      }
      if (z >= 5 && z < 9) { P(D('#6a6e78'), 61, 2, 3, 26); if (z === 8) for (let v = 2; v < 28; v += 4) { P('#ff8a2a', 62, v, 2, 2); } }
      if (z >= 6 && z < 9) { P(D('#1a1c22'), 62, 10, 1, 10); P(D('#a8b0c0'), 62, 11, 1, 1); P(D('#a8b0c0'), 62, 14, 1, 1); P(D('#a8b0c0'), 62, 17, 1, 1); }
      if (z >= 8 && z < 10) { P('#fff4c8', 62, 4, 2, 5); P('#fff4c8', 62, 21, 2, 5); P('#ff3a3a', 0, 3, 2, 4); P('#ff3a3a', 0, 23, 2, 4); }
      if (z >= 9 && z < 11) P('#d8d0a0', 0, 12, 1, 6);
      // bed floor (diamond plate) at z 11
      if (z === 11) { for (let u = 2; u < 36; u++) for (let v = 4; v < 26; v++) { g.fillStyle = ((u + v) % 4 === 0 || (u - v) % 4 === 0) ? '#6a6058' : '#5a5048'; g.fillRect(u, v, 1, 1); } for (let k = 0; k < 6; k++) P('rgba(130,70,30,0.6)', 3 + ((H(k, 0, 5) * 30) | 0), 5 + ((H(k, 1, 5) * 18) | 0), 3, 2); P('rgba(230,236,248,0.6)', 4, 22, 6, 3); }
      // bed rails + tailgate
      if (z >= 11 && z < 15) { for (let u = 1; u < 36; u++) for (const v of [3, 4, 25, 26]) { let col = teal[(H(u, v, z) * 3) | 0]; if (H(u, v, 11) < 0.2 || (v === 3 || v === 26) && H(u, 1, 13) < 0.15) col = rust[(H(u, z, 4) * 3) | 0]; g.fillStyle = col; g.fillRect(u, v, 1, 1); } if (z < 14) for (let v = 3; v < 27; v++) { g.fillStyle = H(0, v, z) < 0.15 ? rust[0] : tealD; g.fillRect(1, v, 2, 1); } }
      // workbench, crates and a toolbox in the bed
      if (z >= 11 && z < 16) { P(z === 15 ? '#8a6a44' : '#5a4430', 4, 6, 9, 7); if (z === 15) { P('#6a5034', 4, 9, 9, 1); P('#7a7e88', 10, 7, 2, 2); P('#c83a2a', 6, 7, 3, 1); } }
      if (z >= 11 && z < 17) { P(z === 16 ? '#9a7448' : '#7a5a3a', 4, 17, 8, 7); if (z === 16) { P('#5a4028', 4, 20, 8, 1); P('#5a4028', 7, 17, 1, 7); } }
      if (z >= 11 && z < 14) { P(z === 13 ? '#c83a2a' : '#8a2a22', 15, 20, 6, 4); if (z === 13) P('#d8d8e0', 17, 20, 2, 1); }
      // cab
      if (z >= 11 && z < 22) {
        const glass = z >= 14 && z < 20;
        for (let u = 36; u < 53; u++) for (let v = 3; v < 27; v++) {
          const edge = v === 3 || v === 26 || u === 36 || u === 52; let col = teal[(H(u, v, 21) * 3) | 0];
          if (glass && edge) { const pillar = u === 36 || u === 37 || u === 44 || u === 51 || u === 52 && (v < 5 || v > 24); col = pillar ? tealD : (((u + v + z) % 7) === 0 ? '#c8f4ff' : '#4ab0c8'); }
          else if (edge && H(u, 2, 17) < 0.14 && z < 15) col = rust[(H(u, z, 6) * 3) | 0];
          if (z === 21) { col = H(u, v, 31) < 0.06 ? rust[1] : '#5a9a94'; if (u >= 40 && u <= 46 && v >= 8 && v <= 14) col = (u === 40 || u === 46 || v === 8 || v === 14) ? '#6a6e78' : '#8a8e98'; }
          g.fillStyle = col; g.fillRect(u, v, 1, 1);
        }
        if (z === 12 || z === 13) { P(tealD, 44, 3, 1, 1); P(tealD, 44, 26, 1, 1); P('#c8ccd8', 46, 3, 2, 1); P('#c8ccd8', 46, 26, 2, 1); }
        if (z >= 15 && z < 17) { P(D('#3a3c46'), 47, 0, 3, 3); P(D('#3a3c46'), 47, 27, 3, 3); }
      }
      // hood
      if (z >= 11 && z < 14) { for (let u = 53; u < 62; u++) for (let v = 4; v < 26; v++) { let col = teal[(H(u, v, 41) * 3) | 0]; if (H(u, v, 43) < 0.07) col = rust[(H(u, v, 45) * 3) | 0]; if (z === 13 && (v === 9 || v === 20) && u > 54 && u < 60) col = '#1a1c22'; g.fillStyle = z < 13 ? D(col) : col; g.fillRect(u, v, 1, 1); } if (z === 13) { P('#4af0ff', 56, 9, 2, 1); P('#4af0ff', 56, 20, 2, 1); P('#a8b0c0', 60, 13, 1, 4); } }
      // roll cage + torn tarp over the front of the bed
      if (z >= 15 && z < 24) { P('#8a8e98', 34, 3, 2, 2); P('#8a8e98', 34, 25, 2, 2); if (z < 22) { P('#8a8e98', 1, 3, 2, 2); P('#8a8e98', 1, 25, 2, 2); } }
      if (z === 22) { P('#9aa0aa', 1, 3, 35, 1); P('#9aa0aa', 1, 26, 35, 1); for (let u = 22; u < 36; u++) for (let v = 4; v < 26; v++) { if (H(u, v, 51) < 0.12 || (u < 25 && H(u, v, 52) < 0.5)) continue; g.fillStyle = (u + ((H(u, 0, 53) * 2) | 0)) % 5 === 0 ? '#5a4a2e' : '#6a5a38'; g.fillRect(u, v, 1, 1); } }
      if (z === 23) P('#9aa0aa', 34, 3, 2, 24);
      // ion exhaust stack
      if (z >= 11 && z < 27) { P(z === 26 ? '#4af0ff' : '#a8b0c0', 32, 27, 2, 2); if (z % 4 === 0) P('#6a7080', 32, 27, 2, 1); }
      // roof rack + luggage + the Christmas tree
      if (z === 22) { P('#3a3c46', 37, 4, 15, 1); P('#3a3c46', 37, 25, 15, 1); P('#3a3c46', 38, 4, 1, 22); P('#3a3c46', 50, 4, 1, 22); }
      if (z >= 23 && z < 28) { P(z === 27 ? '#c84a3a' : '#a83a32', 38, 5, 8, 8); if (z === 27) { P('#6a2a24', 38, 8, 8, 1); P('#d8c8a0', 41, 5, 2, 1); } }
      if (z >= 23 && z < 27) { P(z === 26 ? '#4a6aaa' : '#3a5a9a', 46, 6, 5, 6); if (z === 26) P('#2a3a6a', 48, 6, 1, 6); }
      if (z >= 23 && z < 26) { P(z === 25 ? '#6a7a48' : '#5a6a3a', 38, 15, 12, 10); if (z === 25) { P('#4a5a2a', 38, 19, 12, 1); P('#3a3a2a', 43, 15, 2, 10); } }
      if (z >= 26 && z < 30) { P(z === 29 ? '#c09a6a' : '#b08a5a', 45, 13, 6, 7); if (z === 29) P('#e0d0a8', 45, 16, 6, 1); }
      if (z >= 29 && z < 33) { const r = z === 32 ? 2 : z === 31 ? 3 : 4; P('#5a3a22', 33, 13, 4, 3); for (let u = 36; u < 57; u++) { const w = Math.max(0, Math.round((57 - u) / 21 * r * 1.6)); if (w) { g.fillStyle = (u + z) % 3 ? '#2a5a3a' : '#3a7a4a'; g.fillRect(u, 14.5 - w, 1, w * 2); } } if (z === 32) { P('#e8eef8', 42, 13, 2, 1); P('#e8eef8', 49, 14, 1, 1); P('#d82a2a', 46, 13, 2, 3); } }
      if (z === 30) { P('#c8b890', 41, 9, 1, 12); P('#c8b890', 49, 10, 1, 10); }
      if (z >= 22 && z < 36) { P('#3a3c46', 51, 4, 1, 1); if (z === 35) P('#ff3a3a', 51, 4, 1, 1); }
      out.push(c);
    }
    // wheel and cinder-block stacks
    this.wheel = []; this.block = [];
    for (let z = 0; z < 8; z++) { const [c, g] = mkCanvas(12, 6); g.fillStyle = z === 7 ? '#2e2e38' : '#1c1c24'; g.fillRect(0, 0, 12, 6); g.fillStyle = '#34343e'; for (let u = 0; u < 12; u += 2) g.fillRect(u, 0, 1, 6); if (z >= 2 && z <= 5) { g.fillStyle = '#9aa0ae'; g.fillRect(4, 0, 4, 1); g.fillRect(4, 5, 4, 1); } this.wheel.push(c); }
    for (let z = 0; z < 6; z++) { const [c, g] = mkCanvas(8, 6); g.fillStyle = z === 5 ? '#a8a8b0' : '#8a8a94'; g.fillRect(0, 0, 8, 6); g.fillStyle = '#6a6a74'; g.fillRect(2, 2, 4, 2); this.block.push(c); }
    this.slices = out; return out;
  }
};
// world-space draw: `pass` 'low' (up to the bed floor) or 'high' (everything above), so riders stand inside the bed
function drawTruck(g, T, pass, t) {
  const S = TruckArt.build(), x = Math.round(T.x), y = Math.round(T.y), a = T.a; const bob = T.bump > 0 ? Math.sin(t * 40) * T.bump : 0;
  const slice = (img, z, ox, oy, w, h) => { g.save(); g.translate(x, y - z + bob); g.rotate(a); g.drawImage(img, ox, oy, w || img.width, h || img.height); g.restore(); };
  if (pass === 'low') {
    // shadow
    g.save(); g.translate(x + 3, y + 3); g.rotate(a); g.fillStyle = 'rgba(10,12,30,0.35)'; g.fillRect(-33, -16, 66, 32); g.fillStyle = 'rgba(10,12,30,0.2)'; g.fillRect(-35, -18, 70, 36); g.restore();
    for (let i = 0; i < 4; i++) {
      const lx = TRUCK.wheelLX[i], ly = TRUCK.wheelLY[i];
      if (T.wheels[i]) { const st = i >= 2 ? T.steerVis * 0.45 : 0; for (let z = 0; z < 8; z++) { g.save(); g.translate(x, y - z + bob); g.rotate(a); g.translate(lx, ly); g.rotate(st); g.drawImage(TruckArt.wheel[z], -6, -3); g.restore(); } }
      else for (let z = 0; z < 6; z++) { g.save(); g.translate(x, y - z); g.rotate(a); g.translate(lx, ly); g.drawImage(TruckArt.block[z], -4, -3); g.restore(); }
    }
    for (let z = 3; z <= 11; z++) slice(S[z], z + (T.ready ? 0 : -2), -32, -15);
  } else {
    for (let z = 12; z < S.length; z++) slice(S[z], z + (T.ready ? 0 : -2), -32, -15);
    if (T.flash > 0) { g.globalAlpha = T.flash * 4; g.save(); g.translate(x, y - 12); g.rotate(a); g.fillStyle = '#fff'; g.fillRect(-32, -15, 64, 30); g.restore(); g.globalAlpha = 1; }
  }
}
// headlight cones + glow for the light pass (additive)
function drawTruckLights(L, T, t) {
  if (!T.ready) { drawGlow(L, T.x, T.y - 20, 30, '#4af0ff', 0.3); return; }
  const f = T.W(34, 0); const c = Math.cos(T.a), s = Math.sin(T.a);
  if (T.lightsOn) {
    const len = 230, spread = 0.36;
    for (const side of [-1, 1]) {
      const hp = T.W(31, side * 8); const g2 = L.createRadialGradient(hp.x, hp.y - 9, 4, hp.x, hp.y - 9, len); g2.addColorStop(0, 'rgba(255,244,200,0.7)'); g2.addColorStop(0.45, 'rgba(255,240,190,0.26)'); g2.addColorStop(1, 'rgba(255,240,190,0)');
      L.fillStyle = g2; L.beginPath(); L.moveTo(hp.x, hp.y - 9); const a0 = T.a - spread + side * 0.05, a1 = T.a + spread + side * 0.05; for (let k = 0; k <= 8; k++) { const aa = lerp(a0, a1, k / 8); L.lineTo(hp.x + Math.cos(aa) * len, hp.y - 9 + Math.sin(aa) * len); } L.closePath(); L.fill();
      drawGlow(L, hp.x, hp.y - 9, 22, '#fff4c8', 0.9);
    }
  }
  for (const side of [-1, 1]) { const tp = T.W(-31, side * 10); drawGlow(L, tp.x, tp.y - 9, T.ctl.t < 0 ? 40 : 18, '#ff3a3a', T.ctl.t < 0 ? 0.9 : 0.55); }
  const ex = T.W(-1, 13); drawGlow(L, ex.x, ex.y - 27, 14, '#4af0ff', 0.6);
  drawGlow(L, T.x, T.y - 18, 44, '#9ab4c8', 0.35);
}

/* ---------------- engine + ambience audio (continuous) ---------------- */
const RoadAudio = {
  nodes: null,
  start() {
    const C = Sound.ctx; if (!C || this.nodes) return;
    try {
      const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 2; const g = C.createGain(); g.gain.value = 0; f.connect(g); g.connect(Sound.sfx);
      const o1 = C.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 38; const o2 = C.createOscillator(); o2.type = 'square'; o2.frequency.value = 57; const og = C.createGain(); og.gain.value = 0.35; o1.connect(f); o2.connect(og); og.connect(f); o1.start(); o2.start();
      const wf = C.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = 0.7; const wg = C.createGain(); wg.gain.value = 0; const ws = C.createBufferSource(); ws.buffer = Sound.noiseBuf; ws.loop = true; ws.connect(wf); wf.connect(wg); wg.connect(Sound.sfx); ws.start();
      this.nodes = { f, g, o1, o2, wf, wg, ws };
    } catch (e) { this.nodes = null; }
  },
  set(T, near, inCab) {
    if (!this.nodes) this.start(); const n = this.nodes; if (!n) return; const C = Sound.ctx, t = C.currentTime;
    const sp = T ? Math.abs(T.vf || 0) : 0, on = T && T.ready && near > 0;
    n.o1.frequency.setTargetAtTime(34 + sp * 0.22 + Math.max(0, T ? T.ctl.t : 0) * 10, t, 0.08); n.o2.frequency.setTargetAtTime(51 + sp * 0.33, t, 0.08);
    n.f.frequency.setTargetAtTime(220 + sp * 2.2, t, 0.1); n.g.gain.setTargetAtTime(on ? (0.05 + Math.abs(T.ctl.t) * 0.06 + sp / 4000) * near : 0, t, 0.12);
    n.wg.gain.setTargetAtTime(Sound.muted ? 0 : 0.012 + (inCab ? sp / 9000 : 0), t, 0.3); n.wf.frequency.setTargetAtTime(400 + sp * 3, t, 0.3);
  },
  stop() { const n = this.nodes; if (!n) return; try { n.o1.stop(); n.o2.stop(); n.ws.stop(); n.g.disconnect(); n.wg.disconnect(); } catch (e) { } this.nodes = null; }
};
