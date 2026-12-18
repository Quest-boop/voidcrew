const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  const S = n => p.screenshot({ path: `/home/claude/vis/fix/${n}.png` });
  // ---------- LONG ROAD: energy, breakdown, repair, exit ----------
  await p.evaluate(() => Game.startMatch('solos', { road: true })); await p.waitForFunction(() => Game.match && Game.match.rs);
  await p.evaluate(() => { const m = Game.match; window.M = m; m.rs.t = 99; m.update(1 / 30); for (let i = 0; i < 4; i++) m.truck.wheels[i] = 1; });
  await p.waitForTimeout(3500);
  await p.evaluate(() => { const T = M.truck, x = 1400; T.x = x * TS; T.y = M.I.roadC[x] * TS; T.a = 0; M.roadSeat(M.player, 'drive'); M.player.hp = 1e9; M.mobs = []; });
  await p.evaluate(() => { window.auto = (M) => { const T = M.truck; const ahead = 90 + Math.abs(T.vf) * 0.55; const tx = Math.floor((T.x + ahead) / TS); let c = M.I.roadC[Math.min(tx, M.I.W - 1)]; if (isNaN(c)) c = RD.MID; const want = Math.atan2(c * TS - T.y, ahead); const da = angDiff(T.a, want); return { t: 1, s: clamp(da * 3, -1, 1), h: 0 }; }; const br = RoadCtl.read; RoadCtl.read = function (c, M, dt) { const k = br.call(this, c, M, dt); if (window.AUTO && c.seat === 'drive') k.drive = auto(M); return k; }; window.AUTO = 1; });
  await p.keyboard.down('w'); await p.waitForTimeout(4000); const full = await p.evaluate(() => JSON.stringify([Math.round(M.truck.vf), M.rs.stage, M.player.seat, M.truck.ready, Math.round(M.truck.x)]));
  await p.evaluate(() => { M.truck.energy = 0; }); await p.waitForTimeout(4000); const noE = await p.evaluate(() => Math.round(M.truck.vf)); await p.keyboard.up('w');
  console.log('speed full energy', full, 'empty', noE);
  await p.evaluate(() => { M.truck.energy = 80; }); await p.keyboard.down('w'); await p.waitForTimeout(2500);
  await p.evaluate(() => { M.truck.hp = 0; M.mobs = []; }); await p.waitForTimeout(300); const b0 = await p.evaluate(() => [M.truck.broken, Math.round(M.truck.vf)]);
  await p.waitForTimeout(3000); const b1 = await p.evaluate(() => Math.round(M.truck.vf)); await p.keyboard.up('w'); console.log('broken', b0, 'after 3s still holding gas', b1);
  await p.waitForFunction(() => M.salv && M.salv.length === 3, null, { timeout: 15000 }); await S('r1_broken');
  // try to get out
  await p.keyboard.press('e'); await p.waitForTimeout(300); console.log('out of truck:', await p.evaluate(() => !M.player.seat));
  for (let i = 0; i < 3; i++) {
    await p.evaluate(i => { const s = M.salv.find(s => !s.taken && !s.used); const P = M.player; P.x = s.x; P.y = s.y + 4; M.mobs = []; }, i); await p.waitForTimeout(200);
    await p.keyboard.down('e'); await p.waitForTimeout(800); await p.keyboard.up('e'); await p.waitForTimeout(150);
    if (i === 0) await S('r2_carry');
    await p.evaluate(() => { const e = M.engineBay(); const q = M.freeSpot(e.x + 10, e.y); M.player.x = q.x; M.player.y = q.y; }); await p.waitForTimeout(250);
    await p.keyboard.down('e'); await p.waitForTimeout(1900); await p.keyboard.up('e'); await p.waitForTimeout(200);
    await p.evaluate(() => { window.AUTO = 1; });
    console.log('fitted', await p.evaluate(() => [M.truck.fixed, M.truck.broken, Math.round(M.truck.hp), M.player.carry]));
  }
  // exit while fast: needs a double press (bail)
  await p.evaluate(() => { M.roadSeat(M.player, 'drive'); M.truck.energy = 100; }); await p.keyboard.down('w'); await p.waitForTimeout(4000);
  await p.keyboard.press('e'); await p.waitForTimeout(150); const s1 = await p.evaluate(() => [!!M.player.seat, Math.round(M.truck.vf)]); await p.keyboard.press('e'); await p.waitForTimeout(400); await p.keyboard.up('w');
  console.log('fast exit: still seated after 1 press', s1, '| after 2nd press seated:', await p.evaluate(() => !!M.player.seat), 'air', await p.evaluate(() => !!M.player.air));
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.AUTO = 0; const T = M.truck; T.vx = T.vy = 0; if (M.player.seat) M.roadUnseat(M.player); M.player.air = null; const q = M.freeSpot(T.x, T.y + 80); M.player.x = q.x; M.player.y = q.y; }); await p.waitForTimeout(500);
  // dash
  const d0 = await p.evaluate(() => [M.player.x, M.player.y]); await p.keyboard.down('d'); await p.keyboard.press(' '); await p.waitForTimeout(250); await p.keyboard.up('d'); const d1 = await p.evaluate(() => [M.player.x, M.player.y]);
  console.log('dash moved', Math.round(Math.hypot(d1[0] - d0[0], d1[1] - d0[1])), 'px in 0.25s (walk ≈ 20)');
  // pause + settings
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.click('[data-act=psettings]'); await p.waitForTimeout(300); await S('r3_settings');
  console.log('settings open in game:', await p.evaluate(() => !document.querySelector('#modal').classList.contains('hidden') && !!document.querySelector('#aimstr')));
  await p.click('[data-act=close]'); await p.waitForTimeout(300); console.log('back to pause:', await p.evaluate(() => !document.querySelector('#pause').classList.contains('hidden'))); await p.click('[data-act=resume]');
  // collision: walk into a solid prop from many angles, never end up on the far side
  const res = await p.evaluate(() => { const props = M.I.propsIn(M.player.x - 2000, M.player.x + 2000).filter(q => q.solid >= 5 && q.solid <= 12); let jumps = 0, tests = 0; for (const pr of props.slice(0, 40)) for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2, P = M.player; const sx = pr.x + Math.cos(ang) * (pr.solid + 14), sy = pr.y - 2 + Math.sin(ang) * (pr.solid + 14); if (M.blocked(sx, sy, P.r)) continue; P.x = sx; P.y = sy; P.vx = P.vy = 0; P.kx = P.ky = 0; tests++; for (let f = 0; f < 50; f++) { M.moveChar(P, { mx: -Math.cos(ang), my: -Math.sin(ang) }, 1 / 60); } const side = (P.x - pr.x) * Math.cos(ang) + (P.y - pr.y + 2) * Math.sin(ang); if (side < 0) jumps++; } return { tests, jumps }; });
  console.log('collision walk-into tests', JSON.stringify(res));
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS (road)'); errs.length = 0;
  // ---------- HEIST: doors, safe zone, ammo caches, vault gate ----------
  await p.evaluate(() => { Game.toMenu(); Game.startMatch('duos', { heist: true }); }); await p.waitForFunction(() => Game.match && Game.match.hs);
  console.log('heist chars', await p.evaluate(() => Game.match.chars.length));
  await p.evaluate(() => { const m = Game.match; window.M = m; m.heistBoard(m.I.spec.ports.find(q => !q.occupied)); m.hs.big = null; });
  await p.waitForTimeout(800);
  const dr = await p.evaluate(() => { const d = M.I.doors.find(d => d.deck === 0 && d.horiz && Math.abs(d.x - M.player.x) > 300); const P = M.player; P.x = d.x + 16; P.y = d.y + 60; for (let f = 0; f < 5; f++) M.heistDoors(1 / 60); const shut = d.blk.map(b => b.solid); P.x = d.x; P.y = d.y + 30; for (let f = 0; f < 40; f++) M.heistDoors(1 / 60); return { shut, open: d.blk.map(b => b.solid), k: d.k.toFixed(2), dx: d.x, dy: d.y }; });
  console.log('door blockers shut/open', JSON.stringify(dr));
  // stand next to a door that's far from everyone, try to walk around it at the edge
  const walk = await p.evaluate(() => { const d = M.I.doors.find(d => d.deck === 0 && d.horiz); const P = M.player; P.x = d.x + 16; P.y = d.y + 40; M.chars.forEach(c => { if (c !== P) { c.x = P.x; c.y = P.y; } }); d.k = 0; d.blk.forEach(b => b.solid = 8); let crossed = false; const y0 = P.y; for (let f = 0; f < 120; f++) { M.moveChar(P, { mx: 0, my: -1 }, 1 / 60); if (P.y < d.y - 10) crossed = true; } return { crossed, y0: Math.round(y0), y: Math.round(P.y), doorY: d.y }; });
  console.log('walk at a shut door edge (no door update):', JSON.stringify(walk));
  await p.evaluate(() => { const d = M.I.doors.find(d => d.deck === 0 && d.horiz); M.player.x = d.x; M.player.y = d.y + 20; }); await p.waitForTimeout(500); await S('h1_door');
  // safe zone
  const safe = await p.evaluate(() => { const port = M.I.spec.ports[M.hs.port]; const P = M.player; P.x = port.x; P.y = port.y; const m = M.heistSpawn('sentry', P.x, P.y + 90); m.st = 'patrol'; const t = M.heistTarget(m, 400); const hp0 = P.hp; M.damage(P, 20, m, 'gun'); return { inSafe: M.heistSafe(P), target: !!t, hpLost: hp0 - P.hp }; });
  console.log('safe zone', JSON.stringify(safe)); await p.waitForTimeout(600); await S('h2_safe');
  // ammo cache
  const am = await p.evaluate(() => { const P = M.player; P.ammo.med = 0; P.ammo.light = 0; const c = M.I.spec.ammo.find(a => a.x < 72 * 4 * TS && Math.abs(a.x - P.x) < 3000); M.heistComplete(P, { type: 'ammo', p: c }); return { med: P.ammo.med, light: P.ammo.light, cd: c.cd, caches: M.I.spec.ammo.length }; });
  console.log('ammo cache', JSON.stringify(am));
  // gate: one player in the vault, one outside, steal → teleported in, door shut
  const gt = await p.evaluate(() => { const S = M.I.spec, [A, B] = M.chars; M.hs.deck = 3; M.hs.vault = true; M.mobs = []; let q = M.freeSpot(S.pedestal.x, S.pedestal.y + 30); A.x = q.x; A.y = q.y; q = M.freeSpot(S.vaultCon.x - 60, S.vaultCon.y + 20); B.x = q.x; B.y = q.y; for (let f = 0; f < 200; f++) M.heistVaultDoor(1 / 60); const before = [M.inVault(A), M.inVault(B)]; M.heistBossIntro(A); for (let f = 0; f < 60; f++) M.heistVaultDoor(1 / 60); return { before, after: [M.inVault(A), M.inVault(B)], lock: M.hs.lock, doorSolid: S.vdoor.map(v => v.solid).join(',') }; });
  console.log('vault gate', JSON.stringify(gt)); await p.waitForTimeout(3000); await S('h3_gate');
  await p.evaluate(() => { const B = M.wyrm; B.hp = 1; B.phase = 3; B.hurt(50, M.player, 'weak'); }); await p.waitForTimeout(3500); console.log('after boss: lock', await p.evaluate(() => M.hs.lock), 'stage', await p.evaluate(() => M.hs.stage));
  // drones in tight halls: run 20 s, count any inside walls
  const dz = await p.evaluate(async () => { M.hs.stage = 'deck'; M.hs.deck = 1; const L = M.I.liftOf(1, false); const P = M.player; P.x = L.x; P.y = L.y; M.mobs = []; for (let k = 0; k < 8; k++) { const c = pick(M.I.spec.decks[1].cells); M.heistSpawn('drone', M.I.tx(c.cx), M.I.tx(c.cy)); } const P2 = M.chars[1]; const c = M.I.spec.decks[1].cells.find(c => c.kind === 'hall'); P.x = M.I.tx(c.cx); P.y = M.I.tx(c.cy); let bad = 0, maxStill = 0; const t0 = performance.now(); for (let f = 0; f < 1200; f++) { P.hp = 100; P.knocked = false; M.update(1 / 60); for (const m of M.mobs) if (M.blocked(m.x, m.y, m.r * 0.6)) bad++; } return { bad, drones: M.mobs.filter(m => m.type === 'drone').length }; });
  console.log('drones in walls (frames)', JSON.stringify(dz));
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS (heist)'); await b.close();
})();
