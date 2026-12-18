const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  for (const mode of ['solos', 'quads']) {
    await p.evaluate((mode) => { if (Game.mode !== 'menu') Game.toMenu(); Game.startMatch(mode); }, mode); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const m = Game.match; m.player.isPlayer = false; m.player.bot = true; BotAI.init(m.player, m); m.player.ai.followPlayer = false; m.player.ai.land = m.I.randomLandPoint(Math.random);
      const log = []; const t0 = performance.now(); let frames = 0;
      for (let i = 0; i < 60 * 600 && m.teamsLeft > 1; i++) { m.update(1 / 60); frames++; if (i % (60 * 30) === 0) log.push(`${Math.round(m.t)}s alive=${m.aliveCount} teams=${m.teamsLeft} storm=${m.storm.state}${m.storm.phase} armed=${m.chars.filter(c => c.alive && c.inv.some(x => x && x.kind === 'gun')).length}`); }
      const ms = (performance.now() - t0) / frames;
      const stats = { revives: 0 }; return { log, end: Math.round(m.t), teamsLeft: m.teamsLeft, msPerUpdate: ms.toFixed(2), kills: m.chars.reduce((a, c) => a + c.kills, 0), feed: m.feed.slice(0, 4).map(f => f.html.replace(/<[^>]+>/g, '')) }; });
    console.log(mode, JSON.stringify(r, null, 0));
  }
  console.log(errs.slice(0, 4).join('\n') || 'NO ERRORS'); await b.close();
})();
