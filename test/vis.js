const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.screenshot({ path: '/home/claude/vis/00menu.png' });
  await p.evaluate(() => Game.startMatch('duos', { seed: 777 })); await p.waitForTimeout(1500); await p.evaluate(() => { const m = Game.match; const c = m.player; BotAI.init(c, m); c.ai.persona = PERSONAS.casual; PlayerCtl.read = (c, M, dt) => BotAI.control(c, M, dt); });
  const shots = [[3,'01ship'],[14,'02fall'],[10,'03landed'],[20,'04loot'],[30,'05mid'],[30,'06storm'],[30,'07late'],[30,'08later']];
  for (const [s, n] of shots) {
    await p.waitForTimeout(s * 1000);
    const info = await p.evaluate(() => { const m = Game.match; if (!m) return 'nomatch ' + Game.mode; const c = m.player; return `t=${m.t|0} st=${c.state} hp=${c.hp|0}/${c.shield|0} alive=${m.chars.filter(x=>x.alive).length} inv=${c.inv.map(i=>i&&i.id).join(',')} mode=${c.ai.mode} kills=${c.kills}`; });
    console.log(n, info);
    await p.screenshot({ path: `/home/claude/vis/${n}.png` });
    if (n === '03landed') { await p.waitForTimeout(4000); await p.evaluate(() => { const m = Game.match, c = m.player; if (c.state !== 'ground') return; const poi = m.I.pois[2]; const q = m.I.nearestWalk(poi.cx * 16, poi.cy * 16); c.x = q.x; c.y = q.y; m.dropItem({ kind: 'gun', id: 'rifle', rar: 2, mag: 30 }, c.x, c.y); m.dropItem({ kind: 'ammo', id: 'med', n: 120 }, c.x, c.y); }); }
  }
  console.log(errs.slice(0, 5).join('\n') || 'NO ERRORS');
  await b.close();
})();
