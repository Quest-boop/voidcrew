const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push('CON ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(4000);
  await p.screenshot({ path: '/home/claude/shots/r1_menu.png' });
  await p.click('[data-act=play]'); await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/shots/r2_play.png' });
  await p.click('[data-g=br]'); await p.waitForTimeout(300);
  await p.click('[data-m=squads], [data-m=quads]'); await p.waitForTimeout(200); await p.screenshot({ path: '/home/claude/shots/r3_modes.png' });
  await p.click('[data-act=start]'); await p.waitForTimeout(3000);
  await p.screenshot({ path: '/home/claude/shots/r4_ship.png' });
  await p.waitForTimeout(3000); await p.keyboard.press(' '); await p.waitForTimeout(2500);
  await p.screenshot({ path: '/home/claude/shots/r5_fall.png' });
  await p.waitForTimeout(7000);
  await p.screenshot({ path: '/home/claude/shots/r6_land.png' });
  const info = await p.evaluate(() => { const m = Game.match; return { st: m.player.state, alive: m.aliveCount, phase: m.phase, loot: m.loot.length, states: m.chars.reduce((a, c) => (a[c.state] = (a[c.state] || 0) + 1, a), {}) }; });
  console.log(JSON.stringify(info));
  // fast-forward bot sim to see fighting
  await p.evaluate(() => { const m = Game.match; for (let i = 0; i < 60 * 40; i++) m.update(1 / 60); });
  const info2 = await p.evaluate(() => { const m = Game.match; return { t: Math.round(m.t), alive: m.aliveCount, teams: m.teamsLeft, kills: m.chars.reduce((a, c) => a + c.kills, 0), storm: m.storm.state + m.storm.phase, guns: m.chars.filter(c => c.alive && c.inv.some(i => i && i.kind === 'gun')).length, mode: Game.mode, me: m.player.alive }; });
  console.log(JSON.stringify(info2));
  await p.screenshot({ path: '/home/claude/shots/r7_later.png' });
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
  console.log('fps', fps); console.log(errs.slice(0, 6).join('\n') || 'NO ERRORS');
  await b.close();
})();
