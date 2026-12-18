const { chromium, devices } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
  for (const [name, vp] of [['land', { width: 844, height: 390 }], ['port', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
    await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.tap('[data-act=play]'); await p.waitForTimeout(600); await p.screenshot({ path: `/home/claude/vis/night/m_${process.argv[2] || 'n'}_${name}_modes.png` });
    await p.tap(process.argv[2] === 'sector' ? '[data-g=sector]' : '[data-g=night]'); await p.waitForTimeout(300); await p.tap('[data-m=duos]'); await p.tap('[data-act=start]'); await p.waitForTimeout(1500);
    await p.evaluate(() => { const m = Game.match, c = m.player; if (!m.sector) m.jump(c); while (m.t < 36) m.update(1 / 30); c.state = 'ground'; c.z = 0; c.inv[0] = { kind: 'gun', id: 'smg', rar: 2, mag: 30, att: {} }; });
    await p.waitForTimeout(800); await p.screenshot({ path: `/home/claude/vis/night/m_${process.argv[2] || 'n'}_${name}_game.png` });
    const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
    console.log(name, 'fps', fps, await p.evaluate(() => getComputedStyle(document.querySelector('[data-tb=light]')).display));
    await ctx.close();
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
