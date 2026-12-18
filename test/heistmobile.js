const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const [w, h, tag] of [[844, 390, 'land'], [390, 844, 'port']]) {
  const m = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
  const errs = []; m.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await m.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await m.goto('http://localhost:8766/', { waitUntil: 'load' }); await m.waitForTimeout(1500);
  const S = n => m.screenshot({ path: `/home/claude/vis/heist/p_${tag}_${n}.png` });
  await m.tap('[data-act=play]'); await m.waitForTimeout(400); await S('0modes'); await m.tap('[data-g=heist]'); await m.waitForTimeout(300); await S('1picker'); await m.tap('[data-act=start]'); await m.waitForFunction(() => Game.match && Game.match.hs);
  await m.waitForTimeout(5800); await S('2vote'); await m.tap('#heistvote'); await m.waitForTimeout(400); console.log(tag, 'after vote:', await m.evaluate(() => Game.match.hs.stage));
  await m.waitForTimeout(6600); await m.evaluate(() => { window.M = Game.match; Input.usingTouch = true; });
  await m.tap('[data-tb=use]'); await m.waitForTimeout(300); console.log(tag, 'pilot:', await m.evaluate(() => M.hs.pilot));
  await m.evaluate(() => { Input.move.x = 1; Input.move.y = 0.2; }); await m.waitForTimeout(2500); await S('3fly'); console.log(tag, 'ship v', await m.evaluate(() => Math.round(Math.hypot(M.sp.ship.vx, M.sp.ship.vy))));
  await m.evaluate(() => { Input.move.x = 0; Input.move.y = 0; Input.tb.brake = true; }); await m.waitForTimeout(1200); console.log(tag, 'after brake v', await m.evaluate(() => Math.round(Math.hypot(M.sp.ship.vx, M.sp.ship.vy)))); await m.evaluate(() => { Input.tb.brake = false; });
  await m.evaluate(() => { const port = M.I.spec.ports.find(q => !q.occupied), q = SPACE_DOCK(port); const sh = M.sp.ship; sh.x = q.x; sh.y = q.y + port.side * 30; sh.vx = sh.vy = 0; }); await m.waitForTimeout(4200); await S('4deck');
  await m.evaluate(() => { const S = M.I.spec; M.hs.deck = 3; M.hs.vault = true; M.mobs = []; const q = M.freeSpot(S.pedestal.x, S.pedestal.y + 40); M.player.x = q.x; M.player.y = q.y; M.heistBossIntro(M.player); }); await m.waitForTimeout(2600); await S('5killit'); await m.waitForTimeout(3000); await S('6boss');
  console.log(tag, errs.slice(0, 6).join('\n') || 'NO ERRORS'); await m.close(); }
  await b.close();
})();
