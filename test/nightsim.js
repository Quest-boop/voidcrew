const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const mode = process.argv[2] || 'solos', runs = +process.argv[3] || 2;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  for (let r = 0; r < runs; r++) {
    const res = await p.evaluate((mode) => {
      Sound.muted = true; const m = new Match({ mode, night: true, attract: true }); Game.attract = m;
      const kinds = {}; const ev = { shatter: 0, grabs: 0, severs: 0, eats: 0 }; const surv = [];
      const oe = m.eliminate.bind(m); m.eliminate = (t, src, kind) => { if (t.alive) { const k = src && src.isMonster ? 'monster' : kind || 'gun'; kinds[k] = (kinds[k] || 0) + 1; } return oe(t, src, kind); };
      let last = 0, t0 = performance.now();
      while (m.t < 700 && m.teamsLeft > 1) {
        m.update(1 / 30);
        const M = m.monster; if (M) { if (M.state === 'shattered' && M._was !== 'shattered') ev.shatter++; if (M.grab && !M._g) ev.grabs++; M._g = !!M.grab; M._was = M.state; }
        if (m.t - last >= 30) { last += 30; surv.push(m.aliveCount); }
      }
      return { end: Math.round(m.t), surv, kinds, ev, mass: m.monster ? +m.monster.mass.toFixed(2) : 0, ms: Math.round(performance.now() - t0), monKills: m.monster ? m.monster.kills : 0 };
    }, mode);
    console.log(JSON.stringify(res));
  }
  console.log(errs.slice(0, 5).join('\n') || 'NO ERRORS'); await b.close();
})();
