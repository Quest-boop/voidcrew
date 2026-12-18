const { chromium, devices } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.playFlow()); await p.waitForTimeout(500); await p.screenshot({ path: '/home/claude/vis/fac/m0_menu.png' });
  await p.tap('[data-g="fac"]'); await p.waitForTimeout(400); await p.tap('#modal [data-act="start"]');
  await p.waitForFunction(() => Game.match && Game.match.player); await p.waitForTimeout(2500); await p.screenshot({ path: '/home/claude/vis/fac/m1_drop.png' });
  await p.waitForFunction(() => { const m = Game.match; return m.crates.some(c => c.fac === m.player.team.id && c.landed); }, null, { timeout: 40000 });
  await p.evaluate(() => { const m = Game.match, P = m.player, cr = m.crates.find(c => c.fac === P.team.id); P.x = cr.x + 12; P.y = cr.y + 3; });
  await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/vis/fac/m2_crate.png' });
  // hold the USE button
  const use = await p.$('#touch [data-tb="use"]'); const bb = await use.boundingBox(); console.log('use box', JSON.stringify(bb));
  const cdp = await ctx.newCDPSession(p); const tp = (type, x, y, id = 1) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id }] });
  await tp('touchStart', bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(1500); await tp('touchEnd');
  await p.waitForTimeout(500); console.log('role', await p.evaluate(() => Game.match.player.role), 'usingTouch', await p.evaluate(() => Input.usingTouch));
  await p.evaluate(() => { const P = Game.match.player; Object.assign(P.res, { wood: 60, stone: 30 }); });
  // BUILD → pick wall → aim with right stick → PLACE
  const bt = await (await p.$('#touch [data-tb="fbuild"]')).boundingBox(); console.log('build btn', JSON.stringify(bt));
  await tp('touchStart', bt.x + 20, bt.y + 20); await p.waitForTimeout(80); await tp('touchEnd'); await p.waitForTimeout(400);
  await p.tap('#facbuild [data-k="wall"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: '/home/claude/vis/fac/m3_build.png' });
  const pl = await p.$('#touch [data-tb="fplace"]'); const pb = pl && await pl.boundingBox(); console.log('place btn', JSON.stringify(pb));
  for (let i = 0; i < 3; i++) { if (pb) { await tp('touchStart', pb.x + pb.width / 2, pb.y + pb.height / 2); await p.waitForTimeout(80); await tp('touchEnd'); } await p.evaluate(() => { const P = Game.match.player; P.x += 16; }); await p.waitForTimeout(300); }
  console.log('structs', await p.evaluate(() => { const m = Game.match; return m.fsl.filter(s => s.fac === m.player.team.id).map(s => s.type).join(','); }), await p.evaluate(() => Game.match.bm.why));
  await p.screenshot({ path: '/home/claude/vis/fac/m4_placed.png' });
  // portrait
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(800); await p.screenshot({ path: '/home/claude/vis/fac/m5_portrait.png' });
  console.log(errs.join('\n')); await b.close();
})();
