const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => Game.startMatch('solos', { night: true, seed: 4242 })); await p.waitForTimeout(1200);
  await p.evaluate(() => { const m = Game.match; window.ff = to => { while (m.t < to) m.update(1 / 30); }; const c = m.player; m.jump(c); ff(36); c.state = 'ground'; c.z = 0;
    const q = m.I.nearestWalk(m.mapPx / 2 + 300, m.mapPx / 2); c.x = q.x; c.y = q.y; c.inv[0] = { kind: 'gun', id: 'rifle', rar: 3, mag: 30, att: {} }; c.sel = 0; c.ammo.med = 200; c.hp = 5000;
    for (const o of m.chars) if (o !== c) { o.x = 60; o.y = 60; }
    const M = m.monster; M.x = c.x + 200; M.y = c.y - 60; M.state = 'roam'; M.goal = { x: c.x + 90, y: c.y + 10 }; M.goalT = m.t + 99; M.tgt = null; M.perceive = () => {}; M.decide = () => {}; m.focus = c; for (const L of M.legs) L.st = 'free';
    window.aimAt = () => Math.atan2(M.y - 6 - (c.y - 8), M.x - c.x); PlayerCtl.read = () => ({ aim: aimAt() }); });
  const sh = async (n, ms) => { await p.waitForTimeout(ms); const box = await p.evaluate(() => { const m = Game.match, M = m.monster; return [(M.x - m.cx) * Game.PS, (M.y - m.cy) * Game.PS]; }); await p.screenshot({ path: `/home/claude/vis/night/${n}.png`, clip: { x: Math.max(0, box[0] - 330), y: Math.max(0, box[1] - 230), width: 660, height: 420 } }); };
  await sh('30crawl', 600); await sh('31crawl', 350); await sh('32arrive', 1500); await sh('33idle', 1800);
  await p.evaluate(() => { const m = Game.match, c = m.player, M = m.monster; M.goal = { x: c.x + 230, y: c.y }; });
  await sh('34moveaway', 1200);
  await p.evaluate(() => { const m = Game.match, c = m.player, M = m.monster; M.state = 'hunt'; M.tgt = c; M.seenT = 1e9; M.shoot(c); });
  await sh('35shoot', 250); await sh('36wrap', 700); await sh('37reel', 900); await sh('38chew', 900);
  console.log(await p.evaluate(() => { const g = Game.match.monster.grab; return g ? g.state : 'none'; }));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
