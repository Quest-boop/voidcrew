const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => Game.startMatch('solos', { night: true, seed: 4242 })); await p.waitForTimeout(1200);
  await p.evaluate(() => { const m = Game.match; window.ff = to => { while (m.t < to) m.update(1 / 30); }; const c = m.player; m.jump(c); ff(40); c.state = 'ground'; c.z = 0;
    const q = m.I.nearestWalk(m.mapPx / 2 + 300, m.mapPx / 2); c.x = q.x; c.y = q.y; c.inv[0] = { kind: 'gun', id: 'rifle', rar: 3, mag: 30, att: {} }; c.sel = 0; c.ammo.med = 200;
    for (const o of m.chars) if (o !== c && d2(o.x, o.y, c.x, c.y) < 600 * 600) { o.x = 50; o.y = 50; }
    const M = m.monster; M.x = c.x + 70; M.y = c.y + 6; M.state = 'roam'; M.goal = { x: M.x, y: M.y }; M.tgt = null; m.focus = c;
    PlayerCtl.read = () => ({ aim: 0.08 }); c.aim = 0.08; for (let i = 0; i < 40; i++) m.updateCamera(0.1); m.cam.trauma = 0; Game.pause(true); UI.show('#pause', false); });
  await p.waitForTimeout(4500);
  await p.waitForTimeout(500); await p.screenshot({ path: '/home/claude/vis/night/20lit.png' });
  await p.evaluate(() => { const m = Game.match, c = m.player; c.aim = Math.PI; });
  await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/vis/night/21dark.png' });
  await p.evaluate(() => { const m = Game.match, c = m.player, M = m.monster; c.aim = 0.08; M.mass = 2; M.state = 'hunt'; M.tgt = c; M.maulT = 0.3; M.shoot(c); M.grab.state = 'hold'; M.grab.x = c.x; M.grab.y = c.y - 7; c.grabbed = M.grab; M.x = c.x + 85; });
  await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/vis/night/22grab.png' });
  await p.evaluate(() => { const m = Game.match, M = m.monster; M.release(); M.shatter(m.player); Game.pause(false); UI.show('#pause', false); ff(m.t + 0.8); for (let i = 0; i < 20; i++) m.updateCamera(0.1); m.cam.trauma = 0; Game.pause(true); UI.show('#pause', false); });
  await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/vis/night/23chunks.png' });
  console.log(errs.join('\n') || 'NO ERRORS');
  await b.close();
})();
