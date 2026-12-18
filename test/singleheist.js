const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('file:///home/claude/voidcrew-royale/dist/VOIDCREW-ROYALE.html', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.click('[data-act=play]'); await p.waitForTimeout(500); await p.click('[data-g=heist]'); await p.waitForTimeout(300); await p.click('[data-act=start]');
  await p.waitForFunction(() => Game.match && Game.match.hs); await p.waitForTimeout(6000); await p.keyboard.press('Space'); await p.waitForTimeout(7000);
  console.log(await p.evaluate(() => Game.match.hs.stage)); await p.keyboard.press('e'); await p.keyboard.down('w'); await p.waitForTimeout(1500); await p.keyboard.up('w');
  console.log(await p.evaluate(() => JSON.stringify([Game.match.hs.pilot, Math.round(Game.match.sp.ship.x)])));
  await p.screenshot({ path: '/home/claude/vis/heist/single.png' });
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
