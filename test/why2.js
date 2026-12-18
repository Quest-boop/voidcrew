const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    Game.mode = 'x'; const m = new Match({ mode: 'solos', attract: true, seed: 917 }); const starts = []; const prev = new Map();
    const firstShot = new Map();
    const of = m.fire.bind(m); m.fire = (c, it, pr) => { if (!firstShot.has(c) && c.ai.tgt) { const t = c.ai.tgt; firstShot.set(c, 1); starts.push({ t: Math.round(m.t), d: Math.round(Math.hypot(t.x - c.x, t.y - c.y)), hurt: c.ai.hurtBy === t && m.t - c.ai.hurtT < 5, mode: c.ai.mode, inLoot: m.t < c.ai.lootUntil, aggr: c.ai.aggr.toFixed(2), tgtShotMeFirst: firstShot.has(t) }); } return of(c, it, pr); };
    for (let i = 0; i < 60 * 60; i++) m.update(1 / 60);
    return starts;
  });
  const near = r.filter(s => s.d < 75).length, hurt = r.filter(s => s.hurt).length;
  console.log('first shots', r.length, 'close(<75)', near, 'after being hurt', hurt);
  for (const s of r.slice(0, 25)) console.log(JSON.stringify(s));
  await b.close();
})();
