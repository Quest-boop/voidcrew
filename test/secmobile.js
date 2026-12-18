const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [];
  for (const [name, vp] of [['land', { width: 844, height: 390 }], ['port', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort()); await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
    await p.tap('[data-act=play]'); await p.waitForTimeout(600); await p.screenshot({ path: `/home/claude/vis/sector/m_${name}_modes.png` });
    await p.tap('[data-g=sector]'); await p.waitForTimeout(300); await p.screenshot({ path: `/home/claude/vis/sector/m_${name}_picker.png` }); await p.tap('[data-m=trios]'); await p.tap('[data-act=start]'); await p.waitForTimeout(5000);
    await p.screenshot({ path: `/home/claude/vis/sector/m_${name}_game.png` });
    await ctx.close();
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
