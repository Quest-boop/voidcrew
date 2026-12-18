const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort()); await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  await p.evaluate(() => Game.startMatch('solos', { sector: true, seed: 5 })); await p.waitForTimeout(1200);
  for (const kind of ['vent', 'ceiling', 'door']) {
    await p.evaluate((kind) => { const m = Game.match, c = m.player; c.hp = 1e6; while (m.t < 12) m.update(1 / 30); const M = m.monster; const a = m.I.ambush.filter(x => x.kind === kind)[3]; const q = m.I.nearestWalk(a.x - 70, a.y + 10); c.x = q.x; c.y = q.y; c.aim = Math.atan2(a.y - c.y, a.x - c.x); PlayerCtl.read = () => ({ aim: c.aim }); for (let i = 0; i < 30; i++) m.updateCamera(0.1); m.cam.trauma = 0; M.release(); M.state = 'vent'; M.ambTgt = c; M.ventFrom = { x: a.x + 300, y: a.y }; M.ventTo = a; M.ventDur = 3; M.ventT = 0.01; m.update(1 / 30); m.update(1 / 30); m.update(1 / 30); }, kind);
    await p.waitForTimeout(120); await p.screenshot({ path: `/home/claude/vis/sector/amb_${kind}.png`, clip: { x: 340, y: 160, width: 600, height: 400 } });
    await p.evaluate(() => { const m = Game.match; m.monster.update = m.monster.update; }); await p.waitForTimeout(500); await p.screenshot({ path: `/home/claude/vis/sector/amb_${kind}2.png`, clip: { x: 340, y: 160, width: 600, height: 400 } });
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
