const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1200, height: 700 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort()); await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.click('[data-act=settings]'); await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/vis/net/settings.png' });
  await p.click('[data-act=set][data-k=aimAssist]'); await p.click('[data-act=zoom][data-v="1"]'); await p.waitForTimeout(200);
  console.log(await p.evaluate(() => JSON.stringify(Save.data.settings) + ' PS=' + Game.PS));
  await p.evaluate(() => Game.startMatch('solos', { seed: 9 })); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const m = Game.match, c = m.player; m.jump(c); while (m.t < 30) m.update(1 / 30); c.state = 'ground'; c.inv[0] = { kind: 'gun', id: 'rifle', rar: 2, mag: 30, att: {} }; c.sel = 0;
    const e = m.chars.find(o => o !== c && o.alive); const q = m.I.nearestWalk(c.x + 100, c.y); e.x = c.x + 100; e.y = c.y; e.state = 'ground';
    const res = []; for (const off of [0.05, 0.2, 0.5]) { const a = AimAssist.apply(c, m, off, 1 / 30); let a2 = off; for (let i = 0; i < 10; i++) a2 = AimAssist.apply(c, m, off, 1 / 30); res.push([off, +a2.toFixed(3)]); } return res; });
  console.log('aim before -> after (target at ~0):', JSON.stringify(r));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
