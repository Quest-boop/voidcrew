const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.launch('solos', { fac: true, seed: 31337 })); await p.waitForFunction(() => Game.match && Game.match.player);
  await p.evaluate(() => { const m = Game.match; m.player.god = true; for (let i = 0; i < 60 * 1300; i++) m.update(1 / 60); const T = m.teams.filter(T => T.colony && !T.members.some(c => c.isPlayer)).sort((a, b) => m.fsl.filter(s => s.fac === b.id).length - m.fsl.filter(s => s.fac === a.id).length)[0]; const f = m.fsById.get(T.colony); m.player.x = f.x + 20; m.player.y = f.y + 30; m.cam.x = m.player.x; m.cam.y = m.player.y; window._f = f; });
  for (const [n, clk] of [['day', 100], ['dusk', 212], ['night', 300], ['dawn', 372]]) {
    await p.evaluate(c => { const m = Game.match; const base = Math.floor(m.fx.clock / FAC.CYCLE) * FAC.CYCLE; m.fx.clock = base + c - 1; }, clk);
    await p.waitForTimeout(900); await p.screenshot({ path: `/home/claude/vis/fac/s_${n}.png` });
  }
  console.log(JSON.stringify(await p.evaluate(() => ({ cyc: FAC.CYCLE, dark: Game.match.facDark(), ph: Game.match.facPhase() }))));
  console.log(errs.join('\n')); await b.close();
})();
