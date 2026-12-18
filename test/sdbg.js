const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('console', m => console.log('C:', m.type(), m.text().slice(0, 200)));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.startMatch('solos', { sector: true, seed: 77 })); await p.waitForTimeout(3000);
  console.log(await p.evaluate(() => { const m = Game.match, c = m.player; return JSON.stringify({ cx: m.cx, cy: m.cy, x: c.x, y: c.y, st: c.state, alive: c.alive, focus: m.focus === c, mode: Game.mode, paused: Game.paused, cam: m.cam, IW: Game.IW, frame: m.frame }); }));
  await p.waitForTimeout(500);
  console.log(await p.evaluate(() => Game.match.frame));
  await p.screenshot({ path: '/home/claude/vis/sector/dbg.png' });
  await b.close();
})();
