const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(n + ' console: ' + m.text().slice(0, 300)); }); await p.route(/sdk\.crazygames|fonts\.g|menu-bg|jsdelivr|workers\.dev/, r => r.abort()); await p.goto('http://localhost:8766/?net=local', { waitUntil: 'load' }); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); });
  await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1500);
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1500);
  await A.evaluate(() => { Game.closeModal(); Save.data.lastGame = 'road'; Game.launch('duos', { road: true }); }); await A.waitForTimeout(4500);
  const TP = async (x, y) => { await A.evaluate(([x, y]) => { const c = Game.match.chars.find(c => c.name === 'Bravo'); c.x = x; c.y = y; }, [x, y]); await B.evaluate(([x, y]) => { const P = Game.match.player; P.x = x; P.y = y; }, [x, y]); };
  const S = (p, n) => p.screenshot({ path: `/home/claude/vis/road/n_${n}.png` });
  const info = p => p.evaluate(() => { const m = Game.match; if (!m) return 'no match ' + Game.mode; const P = m.player, T = m.truck; return { role: Net.role, n: m.chars.length, st: m.rs.stage, t: m.rs.t.toFixed(1), me: P.name, seat: P.seat, x: Math.round(P.x), y: Math.round(P.y), tx: Math.round(T.x), ty: Math.round(T.y), wheels: T.wheels.join(''), mobs: m.mobs.length, boss: m.boss ? m.boss.st : '', stash: JSON.stringify(m.stash), call: m.rs.call ? m.rs.call.d : 0 }; });
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  await S(B, '1cut');
  await A.bringToFront(); await A.keyboard.press('e'); await A.waitForTimeout(1200);
  console.log('after skip B', JSON.stringify(await info(B)));
  // B walks to a wheel and holds E
  const w = await A.evaluate(() => { const w = Game.match.wheelsLoose[0]; return [w.x, w.y]; });
  await TP(w[0], w[1] + 8); await B.bringToFront(); await B.waitForTimeout(400); await B.keyboard.down('e'); await B.waitForTimeout(900); await B.keyboard.up('e'); await B.waitForTimeout(500);
  console.log('B carrying on host:', await A.evaluate(() => Game.match.chars.map(c => c.name + ':' + c.carry).join(' ')));
  await S(B, '2carry');
  // host finishes the truck (B's wheel bolted by B at hub 0)
  const hub = await A.evaluate(() => { const h = Game.match.truck.hubPos(0); return [h.x, h.y]; });
  await TP(hub[0], hub[1]); await B.waitForTimeout(400); await B.keyboard.down('e'); await B.waitForTimeout(2000); await B.keyboard.up('e'); await B.waitForTimeout(400);
  console.log('wheels after B bolts:', await A.evaluate(() => Game.match.truck.wheels.join('')));
  await A.evaluate(() => { const m = Game.match; for (let i = 0; i < 4; i++) m.truck.wheels[i] = 1; }); await A.waitForTimeout(3000);
  // B gets in the shotgun seat with E at the door; A drives
  const nd = await A.evaluate(() => { const d = Game.match.truck.doorPos('nav'); return [d.x, d.y]; });
  await TP(nd[0], nd[1]); await B.waitForTimeout(500); await B.keyboard.press('e'); await B.waitForTimeout(600);
  await A.evaluate(() => { const m = Game.match; m.roadSeat(m.player, 'drive'); });
  await A.bringToFront(); await A.keyboard.down('w'); await A.waitForTimeout(3500); await A.keyboard.up('w'); await A.waitForTimeout(300);
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  await B.bringToFront(); await B.keyboard.press('m'); await B.waitForTimeout(400); await B.keyboard.press('3'); await B.waitForTimeout(150);
  await A.bringToFront(); await A.waitForTimeout(400); console.log('call on host', await A.evaluate(() => JSON.stringify(Game.match.rs.call))); await B.bringToFront(); await B.waitForTimeout(300);
  await S(B, '3navmap'); await S(A, '3drivercall');
  await S(A, '3drivercall2'); await B.keyboard.press('m');
  // B moves to the back and crafts flares
  await A.evaluate(() => { const m = Game.match, T = m.truck; T.vx = T.vy = 0; }); await A.waitForTimeout(300);
  await B.keyboard.press('e'); await B.waitForTimeout(500);
  const bd = await A.evaluate(() => { const d = Game.match.truck.doorPos('b0'); return [d.x, d.y]; }); await TP(bd[0], bd[1]); await B.waitForTimeout(500); await B.keyboard.press('e'); await B.waitForTimeout(600);
  await B.keyboard.press('c'); await B.waitForTimeout(500); await S(B, '4workshop');
  await B.click('[data-r=flare]'); await B.waitForTimeout(800);
  console.log('after craft: host stash', await A.evaluate(() => JSON.stringify(Game.match.stash)), 'B inv', await B.evaluate(() => Game.match.player.inv.map(i => i ? i.id + (i.n ? 'x' + i.n : '') : '-').join(',')));
  await B.evaluate(() => Game.closeModal());
  // B drives (client-authoritative truck)
  await A.evaluate(() => { const m = Game.match; m.roadUnseat(m.player); }); await A.waitForTimeout(400);
  await B.keyboard.press('e'); await B.waitForTimeout(400); const dd = await A.evaluate(() => { const d = Game.match.truck.doorPos('drive'); return [d.x, d.y]; }); await TP(dd[0], dd[1]); await B.waitForTimeout(500); await B.keyboard.press('e'); await B.waitForTimeout(600);
  const before = await A.evaluate(() => Math.round(Game.match.truck.x));
  await B.keyboard.down('w'); await B.waitForTimeout(3000); await B.keyboard.up('w'); await B.waitForTimeout(400);
  console.log('host truck x before/after B drives', before, await A.evaluate(() => Math.round(Game.match.truck.x)), 'B sees', await B.evaluate(() => Math.round(Game.match.truck.x)), 'B seat', await B.evaluate(() => Game.match.player.seat));
  // monsters + HE show up on the client
  await A.evaluate(() => { const m = Game.match, T = m.truck; for (const t of MOB_TYPES) m.roadSpawnMob(t, T.x + 80 + Math.random() * 60, T.y + (Math.random() - 0.5) * 60); m.rs.driveT = m.rs.nextHe - 10.5; m.rs.stage = 'drive'; });
  await A.waitForTimeout(2500); await S(B, '5mobs_cd'); console.log('B', JSON.stringify(await info(B)));
  await A.waitForTimeout(10000); await S(B, '6he'); console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
