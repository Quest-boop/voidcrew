const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | '))); await p.goto('http://localhost:8766/?nosplash=1&net=local'); await p.waitForTimeout(1500); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); });
  await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1500);
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1500);
  await A.evaluate(() => { Game.closeModal(); Game.cmPlay(ModeAI.compose('duos king of the hill in the snow, shotguns only, fast movement').recipe); }); await A.waitForTimeout(5000);
  const info = p => p.evaluate(() => { const m = Game.match; if (!m) return 'no match'; const P = m.player; return { role: Net.role, cm: m.cm && m.cm.name, obj: m.cm && m.cm.obj, speed: m.cm && m.cm.rules.speed, team: P.team.members.map(c => c.name).join('+'), zone: !!(m.cs && m.cs.zone), score: m.cs ? CustomMode.standings(m).slice(0, 3).map(x => x[1]).join('/') : '', tl: m.cs && Math.round(m.cs.timeLeft), alive: P.alive, guns: [...new Set(m.chars.flatMap(c => (c.inv || []).filter(i => i && i.kind === 'gun').map(i => i.id)))].join(',') }; });
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  // everybody jumps, then let it run
  await A.evaluate(() => { const m = Game.match; for (const c of m.chars) if (c.state === 'ship' && !c.remote) m.jump(c); });
  await B.bringToFront(); await B.keyboard.press('Space'); await A.bringToFront();
  for (let i = 0; i < 12; i++) { await A.waitForTimeout(1000); }
  console.log('A later', JSON.stringify(await info(A))); console.log('B later', JSON.stringify(await info(B)));
  // the client dies → respawns
  await A.evaluate(() => { const m = Game.match, c = m.chars.find(c => c.name === 'Bravo'); m.damage(c, 999, null, 'fall'); });
  await A.waitForTimeout(1000); console.log('B dead?', await B.evaluate(() => Game.match.player.alive));
  await A.waitForTimeout(4500); console.log('B back?', await B.evaluate(() => { const P = Game.match.player; return P.alive + ' ' + P.state + ' ' + Math.round(P.x); }));
  await B.bringToFront(); await B.waitForTimeout(800); await B.screenshot({ path: '/home/claude/vis/cm_net_B.png' }); await A.bringToFront();
  // host team wins → both see results
  await A.evaluate(() => { const m = Game.match; CustomMode.addScore(m, m.player.team, 999); }); await A.waitForTimeout(5000);
  console.log('end A', await A.evaluate(() => Game.mode + ' ' + document.querySelector('#results').innerText.slice(0, 60).replace(/\n/g, ' | ')));
  await B.bringToFront(); await B.waitForTimeout(2500); console.log('end B', await B.evaluate(() => Game.mode + ' ' + document.querySelector('#results').innerText.slice(0, 60).replace(/\n/g, ' | ')));
  console.log(errs.slice(0, 12).join('\n') || 'NO ERRORS'); await b.close();
})();
