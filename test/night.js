const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  const S = n => p.screenshot({ path: `/home/claude/vis/night/${n}.png` });
  await p.click('[data-act="play"]'); await p.waitForTimeout(900); await S('00modes');
  await p.click('[data-g="night"]'); await p.waitForTimeout(500); await S('01sizes');
  await p.click('[data-m="duos"]'); await p.click('[data-act="start"]'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const m = Game.match; const c = m.player; BotAI.init(c, m); PlayerCtl.read = (c, M, dt) => BotAI.control(c, M, dt); window.ff = (to) => { const m = Game.match; while (m.t < to && !m.over) m.update(1 / 30); }; });
  const info = () => p.evaluate(() => { const m = Game.match; const c = m.player, M = m.monster; return `t=${m.t.toFixed(1)} me=${c.state} hp=${c.hp | 0} alive=${m.aliveCount} mon=${M ? M.state + ' mass=' + M.mass.toFixed(2) + ' stag=' + (M.stagger | 0) + ' d=' + Math.round(Math.hypot(M.x - c.x, M.y - c.y)) : '-'} N=${m.I.N}`; });
  await p.evaluate(() => ff(12)); await p.waitForTimeout(300); await S('02drop'); console.log(await info());
  await p.evaluate(() => ff(27.8)); await p.evaluate(() => { const m = Game.match; m.focus = m.player; }); await p.waitForTimeout(200);
  // move the camera subject next to the impact so we see it
  await p.evaluate(() => { const m = Game.match, c = m.player; if (c.state === 'ground' && m.meteor) { c.x = m.meteor.tx - 120; c.y = m.meteor.ty + 30; } });
  await p.evaluate(() => ff(28.9)); await p.waitForTimeout(150); await S('03meteor'); console.log(await info());
  await p.evaluate(() => ff(30.05)); await p.waitForTimeout(120); await S('04impact');
  await p.evaluate(() => ff(31.4)); await p.waitForTimeout(1800); await S('05unleash'); console.log(await info());
  await p.evaluate(() => ff(34)); await p.waitForTimeout(300); await S('06emerged');
  // let it hunt the player
  await p.evaluate(() => { const m = Game.match, c = m.player, M = m.monster; M.x = c.x + 90; M.y = c.y + 10; M.tgt = c; M.seenT = m.t; M.last = { x: c.x, y: c.y }; M.state = 'hunt'; c.aim = 0; });
  await p.waitForTimeout(1500); await S('07hunt'); console.log(await info());
  await p.waitForTimeout(2500); await S('08hunt2'); console.log(await info());
  await p.evaluate(() => { const M = Game.match.monster; if (M.active()) M.onHit(999, Game.match.player, 'gun', 2); });
  await p.waitForTimeout(700); await S('09shatter'); console.log(await info());
  await p.evaluate(() => ff(Game.match.t + 24)); await p.waitForTimeout(500); console.log(await info());
  await p.evaluate(() => ff(150)); await p.waitForTimeout(400); await S('10mid'); console.log(await info());
  await p.evaluate(() => ff(400)); await p.waitForTimeout(400); await S('11late'); console.log(await info());
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS');
  await b.close();
})();
