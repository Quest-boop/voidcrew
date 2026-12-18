const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage();
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort()); await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  for (let k = 0; k < 4; k++) {
    const r = await p.evaluate((k) => { Sound.muted = true; Game.startMatch('duos', { seed: 100 + k }); return null; }, k); await p.waitForTimeout(800);
    const out = await p.evaluate(() => { const m = Game.match, c = m.player; m.jump(c); while (m.t < 60) m.update(1 / 30); c.state = 'ground'; c.shield = 0; m.damage(c, 500, null, 'gun'); m.damage(c, 500, null, 'gun'); const mate = c.team.members[1]; let t0 = m.t, got = -1; while (m.t < t0 + 70 && !c.alive && mate.alive) { m.update(1 / 30); if (got < 0 && mate.cards.length) got = m.t - t0; } const cd = m.loot.find(l => l.kind === 'card' && l.owner === c); return { mode: mate.ai.mode, hp: Math.round(mate.hp), mateInStorm: m.inStorm(mate.x, mate.y), tgt: !!mate.ai.tgt, cardInStorm: cd ? m.inStorm(cd.x, cd.y) : 'none', cardSafe: cd ? BotAI.safeSpot(m, cd.x, cd.y, 10) : 'none', dist: cd ? Math.round(Math.hypot(cd.x - mate.x, cd.y - mate.y)) : 0, life: cd ? Math.round(cd.life) : 0, rebooted: c.alive, after: Math.round(m.t - t0), cardAt: Math.round(got), mateAlive: mate.alive }; });
    console.log(JSON.stringify(out)); await p.evaluate(() => Game.toMenu());
  }
  await b.close();
})();
