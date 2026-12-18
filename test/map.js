const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 2048, height: 2048 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + e.stack));
  await p.goto('http://localhost:8766/maptest.html#' + (process.argv[2] || 1234)); await p.waitForTimeout(2500);
  console.log(JSON.stringify(await p.evaluate(() => ({ ms: window.genMs, ...window.info }))), errs.join('\n'));
  await p.screenshot({ path: '/home/claude/shots/map_full.png' });
  await p.screenshot({ path: '/home/claude/shots/map_zoom.png', clip: { x: 800, y: 800, width: 700, height: 450 } });
  await b.close();
})();
