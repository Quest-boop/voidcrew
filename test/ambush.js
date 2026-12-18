const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push(m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort()); await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  for (const mode of ['solos', 'quads']) {
    await p.evaluate((mode) => Game.startMatch(mode, { sector: true }), mode); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      Sound.muted = true; const m = Game.match, c = m.player; window.__pr = window.__pr || PlayerCtl.read; c.hp = 1e6; BotAI.init(c, m); c.ai.followPlayer = false; PlayerCtl.read = (c, M, dt) => BotAI.control(c, M, dt);
      const kinds = {}; const ao = Fleshweaver.prototype.ambushOut; Fleshweaver.prototype.ambushOut = function () { kinds[this.ventTo.kind] = (kinds[this.ventTo.kind] || 0) + 1; return ao.call(this); };
      let grabs = 0, maxD = 0, shat = 0, prev = ''; while (m.t < 240 && !m.over) { m.update(1 / 30); const M = m.monster; if (M) { if (M.grab && !M._g) grabs++; M._g = !!M.grab; if (M.state === 'shattered' && prev !== 'shattered') shat++; prev = M.state; } }
      Fleshweaver.prototype.ambushOut = ao; PlayerCtl.read = window.__pr || PlayerCtl.read;
      return { t: Math.round(m.t), kinds, grabs, shat, alive: m.chars.filter(x => x.alive).length + '/' + m.chars.length, over: m.over };
    });
    console.log(mode, JSON.stringify(r)); await p.evaluate(() => Game.toMenu());
  }
  console.log(errs.slice(0, 5).join('\n') || 'NO ERRORS'); await b.close();
})();
