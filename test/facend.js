const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join('|'))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push('CE ' + m.text()); });
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.launch('solos', { fac: true })); await p.waitForFunction(() => Game.match && Game.match.player && Game.match.fx.stage !== 'drop', null, { timeout: 30000 });
  await p.evaluate(() => { const m = Game.match, P = m.player; m.damage(P, 500, null, 'fall'); });
  await p.waitForTimeout(1500); await p.screenshot({ path: '/home/claude/vis/fac/e1_dead.png' });
  console.log('dead', JSON.stringify(await p.evaluate(() => { const P = Game.match.player; return { alive: P.alive, respT: P.respT, mode: Game.mode }; })));
  await p.waitForTimeout(8500); console.log('respawned', JSON.stringify(await p.evaluate(() => { const P = Game.match.player; return { alive: P.alive, hp: P.hp, st: P.state, x: Math.round(P.x) }; })));
  // pause menu + settings + quit
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); console.log('paused', await p.evaluate(() => Game.paused)); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // jump to the end
  await p.evaluate(() => { const m = Game.match; m.fx.night = FAC.NIGHTS; m.fx.nightOn = true; m.fx.clock = FAC.CYCLE * FAC.NIGHTS - 2; });
  await p.waitForTimeout(9000); console.log('mode', await p.evaluate(() => Game.mode)); await p.screenshot({ path: '/home/claude/vis/fac/e2_end.png' });
  await p.waitForTimeout(4000); await p.screenshot({ path: '/home/claude/vis/fac/e3_results.png' }); console.log('mode later', await p.evaluate(() => Game.mode));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
