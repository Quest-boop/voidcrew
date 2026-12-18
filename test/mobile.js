const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const m = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const errs = []; m.on('pageerror', e => errs.push(e.message));
  await m.route(/sdk\.crazygames|fonts\.g/, r => r.abort());
  await m.goto('http://localhost:8766/', { waitUntil: 'load' }); await m.waitForTimeout(3500);
  await m.screenshot({ path: '/home/claude/shots/m1_menu.png' });
  await m.tap('[data-act=play]'); await m.waitForTimeout(200); await m.tap('[data-g=br]'); await m.waitForTimeout(200);
  await m.screenshot({ path: '/home/claude/shots/m2_modes.png' });
  await m.tap('[data-act=start]'); await m.waitForTimeout(4500);
  await m.evaluate(() => { Input.usingTouch = true; const g = Game.match; g.jump(g.player); }); await m.waitForTimeout(9000);
  await m.screenshot({ path: '/home/claude/shots/m3_play.png' });
  console.log('video playing:', await m.evaluate(() => Game.videoOK), errs.slice(0, 3).join('\n') || 'NO ERRORS'); await b.close();
})();
