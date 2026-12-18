const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => { Save.data.settings.zoom = -1; Save.data.lastGame = 'road'; Game.launch('solos', { road: true }); }); await p.waitForTimeout(2500);
  for (const [i, dx] of [[0, 70], [0, 112], [2, 60]]) {
    await p.evaluate(([i, dx]) => { const M = Game.match; M.rs.t = 99; M.update(1 / 30); M.rs.stage = 'drive'; M.rs.big = null; M.truck.wheels = [1, 1, 1, 1]; const F = M.I.forks[i]; const x = F.x + dx; M.truck.x = x * TS; M.truck.y = M.I.roadC[x] * TS; M.player.x = M.truck.x; M.player.y = M.truck.y + 40; M.mobs = []; for (const e of M.I.encounters) e.done = true; for (let k = 0; k < 10; k++) M.update(1 / 30); }, [i, dx]);
    await p.waitForTimeout(500); await p.screenshot({ path: `/home/claude/vis/road/f_${i}_${dx}.png` });
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
