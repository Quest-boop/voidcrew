const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route(/sdk\.crazygames|fonts\.g/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  await p.evaluate(() => Game.startMatch('solos')); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => { const m = Game.match; m.player.isPlayer = false; m.player.bot = true; BotAI.init(m.player, m); m.player.ai.followPlayer = false; m.player.ai.land = m.I.randomLandPoint(Math.random); m.player.ai.land = m.I.randomLandPoint(Math.random);
    const ev = []; const orig = m.eliminate.bind(m); m.eliminate = (t, src, kind) => { if (t.alive) ev.push({ t: Math.round(m.t), kind, d: src ? Math.round(Math.hypot(src.x - t.x, src.y - t.y)) : -1, gun: src && m.held(src) ? m.held(src).id : null, landT: Math.round(t.landT || 0) }); return orig(t, src, kind); };
    for (const c of m.chars) { const o = c; const ou = m.updateChar.bind(m); }
    const origU = m.updateChar.bind(m); m.updateChar = (c, k, dt) => { const was = c.state; origU(c, k, dt); if (was === 'fall' && c.state === 'ground') c.landT = m.t; };
    for (let i = 0; i < 60 * 45; i++) m.update(1 / 60);
    return ev; });
  console.log(JSON.stringify(r));
  await b.close();
})();
