const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1100, height: 640 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto('file:///home/claude/voidcrew-royale/dist/VOIDCREW-ROYALE.html', { waitUntil: 'load' }); await p.waitForTimeout(6000);
  console.log(await p.evaluate(() => ({ mode: Game.mode, video: !!Game.videoOK, party: Party.status, count: document.getElementById('onlinecount').textContent })));
  await p.screenshot({ path: '/home/claude/vis/net/single_menu.png' });
  await p.evaluate(() => Game.launch('solos', { fac: true })); await p.waitForTimeout(14000); console.log(await p.evaluate(() => Game.match.fx.stage + ' ' + Game.mode + ' ' + Game.match.chars.length + ' fac=' + Game.match.fac));
  console.log(errs.slice(0, 5).join('\n') || 'NO ERRORS'); await b.close();
})();
