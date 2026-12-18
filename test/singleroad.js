const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|peerjs|jsdelivr|workers\.dev/, r => r.abort());
  await p.goto('file:///home/claude/voidcrew-royale/dist/VOIDCREW-ROYALE.html', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  await p.click('[data-act=play]'); await p.waitForTimeout(500); await p.click('[data-g=road]'); await p.waitForTimeout(300); await p.click('[data-act=start]'); await p.waitForTimeout(6000);
  console.log(await p.evaluate(() => Game.match && Game.match.road && Game.match.rs.stage + ' ' + typeof RoadWorld));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
