const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(n + ' console: ' + m.text().slice(0, 300)); }); await p.route(/sdk\.crazygames|fonts\.g|menu-bg|jsdelivr|workers\.dev|google/, r => r.abort()); await p.goto('http://localhost:8766/?net=local', { waitUntil: 'load' }); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); });
  await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1500);
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1500);
  await A.evaluate(() => { Game.closeModal(); Save.data.lastGame = 'heist'; Game.launch('duos', { heist: true }); }); await A.waitForTimeout(4000);
  const S = (p, n) => p.screenshot({ path: `/home/claude/vis/heist/n_${n}.png` });
  const info = p => p.evaluate(() => { const m = Game.match; if (!m) return 'no match ' + Game.mode; const P = m.player, sh = m.sp.ship; return { role: Net.role, n: m.chars.length, st: m.hs.stage, votes: m.hs.votes.length, pilot: m.hs.pilot, me: P.name + '#' + P.id, deck: m.hs.deck, sh: [sh.x | 0, sh.y | 0], P: [P.x | 0, P.y | 0], mobs: m.mobs.length, wy: m.wyrm ? m.wyrm.st + ':' + (m.wyrm.hp | 0) : null, core: m.hs.core, carry: m.chars.map(c => c.carry).join(',') }; });
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  await A.waitForTimeout(4000); await S(B, '1vote');
  await A.bringToFront(); await A.keyboard.press('Space'); await A.waitForTimeout(500); console.log('after A votes', JSON.stringify(await info(A)));
  await B.bringToFront(); await B.keyboard.press('Space'); await B.waitForTimeout(600); await A.bringToFront(); await A.waitForTimeout(600); console.log('after B votes', JSON.stringify(await info(A)));
  await A.waitForTimeout(6500); console.log('flight?', JSON.stringify(await info(A)));
  // B takes the pilot seat and flies
  await B.bringToFront(); await B.keyboard.press('e'); await B.waitForTimeout(400); await B.keyboard.down('w'); await B.waitForTimeout(2500); await B.keyboard.up('w');
  await A.bringToFront(); await A.waitForTimeout(500); console.log('A sees', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B))); await S(B, '2pilot');
  // A shoots debris
  await A.mouse.move(800, 300); await A.mouse.down(); await A.waitForTimeout(800); await A.mouse.up(); await S(A, '3gunner');
  // B flies to dock (teleport on B's side, it's authoritative)
  await B.bringToFront(); await B.evaluate(() => { const m = Game.match, port = m.I.spec.ports.find(q => !q.occupied), q = SPACE_DOCK(port); const sh = m.sp.ship; sh.x = q.x; sh.y = q.y + port.side * 30; sh.vx = sh.vy = 0; });
  await B.waitForTimeout(800); await A.bringToFront(); await A.waitForTimeout(3500); console.log('docked A', JSON.stringify(await info(A))); console.log('docked B', JSON.stringify(await info(B)));
  await S(B, '4deckB');
  // jump to the boss on the host
  await A.evaluate(() => { const m = Game.match, S = m.I.spec; m.hs.deck = 3; m.hs.vault = true; m.mobs = []; m.chars.forEach((c, i) => { const q = m.freeSpot(S.pedestal.x + (i ? 30 : -30), S.pedestal.y + 40); c.x = q.x; c.y = q.y; }); m.heistBossIntro(m.player); });
  await B.evaluate(() => { const m = Game.match, S = m.I.spec, P = m.player, q = m.freeSpot(S.pedestal.x + 30, S.pedestal.y + 40); P.x = q.x; P.y = q.y; });
  await A.waitForTimeout(2500); await S(B, '5bossintroB'); await A.waitForTimeout(3000); await S(B, '6bossB'); console.log('boss A', JSON.stringify(await info(A))); console.log('boss B', JSON.stringify(await info(B)));
  await B.bringToFront(); await B.mouse.move(550, 200); await B.mouse.down(); await B.waitForTimeout(1500); await B.mouse.up(); await A.bringToFront(); await A.waitForTimeout(500);
  console.log('after B shoots', JSON.stringify(await info(A)));
  await A.evaluate(() => { const B = Game.match.wyrm; B.hp = 1; B.phase = 3; B.hurt(50, Game.match.player, 'weak'); }); await A.waitForTimeout(4000);
  const ped = await A.evaluate(() => { const S = Game.match.I.spec; return [S.pedestal.x, S.pedestal.y]; });
  await A.evaluate(([x, y]) => { const c = Game.match.chars.find(c => c.name === 'Bravo'); c.x = x; c.y = y + 18; }, ped); await B.evaluate(([x, y]) => { const P = Game.match.player; P.x = x; P.y = y + 18; }, ped);
  await B.bringToFront(); await B.waitForTimeout(300); await B.keyboard.down('e'); await B.waitForTimeout(1300); await B.keyboard.up('e'); await A.bringToFront(); await A.waitForTimeout(600);
  console.log('B took core?', JSON.stringify(await info(A))); await B.bringToFront(); await B.waitForTimeout(500); await S(B, '7carryB'); console.log('B', JSON.stringify(await info(B)));
  console.log(errs.slice(0, 12).join('\n') || 'NO ERRORS'); await b.close();
})();
