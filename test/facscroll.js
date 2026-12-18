const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [];
  // desktop: wheel over the build menu
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.launch('solos', { fac: true })); await p.waitForFunction(() => Game.match && Game.match.player && Game.match.fx.stage !== 'drop', null, { timeout: 30000 });
  await p.keyboard.press('b'); await p.waitForTimeout(400);
  const bx = await (await p.$('#facbuild .fbl')).boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2);
  const sel0 = await p.evaluate(() => Game.match.player.sel);
  for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(50); }
  await p.waitForTimeout(1200); // survive two panel refreshes
  console.log('desktop scrollLeft', await p.evaluate(() => document.querySelector('#facbuild .fbl').scrollLeft), 'max', await p.evaluate(() => { const l = document.querySelector('#facbuild .fbl'); return l.scrollWidth - l.clientWidth; }), 'weapon slot changed?', sel0 !== await p.evaluate(() => Game.match.player.sel));
  await p.screenshot({ path: '/home/claude/vis/fac/sc_desktop.png' });
  // table panel scroll
  await p.evaluate(() => { const m = Game.match, P = m.player; const s = m.facAddStruct('table', Math.floor(P.x / TS) + 2, Math.floor(P.y / TS), P.team.id, 1); m.facFinish(s, P); m.facOpenUI('table', s); });
  await p.waitForTimeout(400); const g = await (await p.$('#modal .fcg')).boundingBox(); await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(60); } await p.waitForTimeout(1300);
  console.log('table list scrollTop', await p.evaluate(() => { const g = document.querySelector('#modal .fcg'); return g.scrollTop + ' of ' + (g.scrollHeight - g.clientHeight); }));
  await p.close();
  // phone: finger-drag the build menu (portrait = sideways list, landscape = column)
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.goto('http://localhost:8766/?nosplash=1'); await q.waitForTimeout(1200); await q.evaluate(() => { Input.usingTouch = true; Game.launch('solos', { fac: true }); });
    await q.waitForFunction(() => Game.match && Game.match.player && Game.match.fx.stage !== 'drop', null, { timeout: 30000 });
    await q.evaluate(() => FacUI.toggleBuild(Game.match, true)); await q.waitForTimeout(600);
    const l = await (await q.$('#facbuild .fbl')).boundingBox(); const cdp = await ctx.newCDPSession(q);
    const vert = w > h; const x0 = l.x + l.width / 2, y0 = l.y + l.height / 2;
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', x0 + (vert ? 0 : 100), y0 + (vert ? 60 : 0)); for (let i = 1; i <= 12; i++) { await T('touchMove', x0 + (vert ? 0 : 100 - i * 18), y0 + (vert ? 60 - i * 12 : 0)); await q.waitForTimeout(16); } await T('touchEnd');
    await q.waitForTimeout(1300);
    console.log(w + 'x' + h, 'touch scroll', JSON.stringify(await q.evaluate(() => { const l = document.querySelector('#facbuild .fbl'); return { left: l.scrollLeft, top: l.scrollTop, maxL: l.scrollWidth - l.clientWidth, maxT: l.scrollHeight - l.clientHeight }; })));
    await q.screenshot({ path: `/home/claude/vis/fac/sc_${w}.png` }); await ctx.close();
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
