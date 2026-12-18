const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); p.on('console', m => { if (m.type() === 'error') errs.push('CE ' + m.text()); });
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1500);
  await p.evaluate(() => { Save.data.lastGame = 'fac'; Game.launch('solos', { fac: true, seed: 777 }); });
  const shot = async (n, t) => { await p.waitForTimeout(t); await p.screenshot({ path: `/home/claude/vis/fac/${n}.png` }); };
  await shot('b1_drop', 1600); await shot('b2_line', 2000);
  await shot('b3_crate', 6000);
  const st = await p.evaluate(() => { const m = Game.match; const P = m.player; const cr = m.crates.find(c => c.fac === P.team.id); return { stage: m.fx.stage, crate: cr && { x: cr.x, y: cr.y, landed: cr.landed, open: cr.open }, P: { x: P.x, y: P.y, st: P.state }, chars: m.chars.length, teams: m.teams.length }; });
  console.log(JSON.stringify(st));
  // walk the player to the crate and open it
  await p.evaluate(() => { const m = Game.match, P = m.player, cr = m.crates.find(c => c.fac === P.team.id); P.x = cr.x + 10; P.y = cr.y + 4; });
  await p.keyboard.down('e'); await p.waitForTimeout(2500); await p.keyboard.up('e');
  await shot('b4_role', 400);
  console.log(JSON.stringify(await p.evaluate(() => { const P = Game.match.player; return { role: P.role, res: P.res, inv: P.inv.map(i => i && (i.id || i.kind)), tools: P.tools }; })));
  errs.length && console.log(errs.slice(0, 8).join('\n'));
  // sim speed: run the NPC world for a while at high speed
  const t0 = Date.now();
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { const m = Game.match; for (let i = 0; i < 600; i++) m.update(1 / 60); }); }
  console.log('sim 80s game took', Date.now() - t0, 'ms');
  console.log(JSON.stringify(await p.evaluate(() => { const m = Game.match; return { clock: Math.round(m.fx.clock), roles: m.chars.map(c => c.role).join(','), structs: m.fsl.length, done: m.fsl.filter(s => s.done).length, types: [...new Set(m.fsl.map(s => s.type))], jobs: m.chars.filter(c => c.bot).map(c => c.fb && c.fb.job ? c.fb.job.k : '-').join(','), wood: m.chars.filter(c => c.bot).map(c => c.res.wood).join(','), mobs: m.mobs.length, anim: m.animals.length }; })));
  await shot('b5_after', 300);
  errs.length && console.log(errs.slice(0, 12).join('\n'));
  await b.close();
})();
