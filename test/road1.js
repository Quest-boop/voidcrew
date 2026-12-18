const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push('console: ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const S = n => p.screenshot({ path: `/home/claude/vis/road/${n}.png` });
  await p.click('[data-act=play]'); await p.waitForTimeout(900); await S('00modes');
  await p.click('[data-g=road]'); await p.waitForTimeout(300); await S('01picker');
  const t0 = Date.now(); await p.click('[data-act=start]'); await p.waitForTimeout(2200); console.log('gen+start ms', Date.now() - t0);
  await S('02cut0'); await p.waitForTimeout(2500); await S('03cut1'); await p.waitForTimeout(2500); await S('04cut2');
  console.log(await p.evaluate(() => { const m = Game.match; return JSON.stringify({ st: m.rs.stage, t: m.rs.t.toFixed(1), props: m.I.props.length, lights: m.I.lights.length, enc: m.I.encounters.length, cps: m.I.checkpoints.length, chunks: m.I.chunks.size }); }));
  await p.waitForTimeout(4500); await S('05repair');
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS'); await b.close();
})();
