const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => { Game.startMatch('quads'); return 1; }); await p.waitForTimeout(1500);
  const out = await p.evaluate(() => { const m = Game.match; m.jump(m.player); const log = []; for (let i = 0; i < 60 * 60; i++) { m.update(1 / 60); for (const c of m.chars) if (c.alive && (isNaN(c.x) || isNaN(c.y) || isNaN(c.vx))) { log.push({ i, name: c.name, st: c.state, mode: c.ai && c.ai.mode, x: c.x, vx: c.vx, kx: c.kx, aim: c.aim }); } if (log.length) break; } return log.slice(0, 3); });
  console.log(JSON.stringify(out)); console.log(errs.slice(0, 3).join('\n'));
  await b.close();
})();
