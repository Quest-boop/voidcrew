const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,4).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push('console: ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const S = n => p.screenshot({ path: `/home/claude/vis/heist/${n}.png` });
  await p.click('[data-act=play]'); await p.waitForTimeout(900); await S('00modes');
  await p.click('[data-g=heist]'); await p.waitForTimeout(300); await S('01picker');
  const t0 = Date.now(); await p.click('[data-act=start]'); await p.waitForTimeout(1500); console.log('start ms', Date.now() - t0, errs.slice(0,3));
  await S('02intro1a'); await p.waitForTimeout(1500); await S('03intro1b'); await p.waitForTimeout(2500); await S('04vote');
  await p.keyboard.press('Space'); await p.waitForTimeout(1200); await S('05intro2a'); await p.waitForTimeout(2200); await S('06core'); await p.waitForTimeout(3500); await S('07flight');
  await p.keyboard.press('e'); await p.waitForTimeout(300); await p.keyboard.down('w'); await p.waitForTimeout(2500); await p.keyboard.up('w'); await S('08flying');
  const st = () => p.evaluate(() => { const m = Game.match; return JSON.stringify({ st: m.hs.stage, deck: m.hs.deck, pilot: m.hs.pilot, sh: [m.sp.ship.x|0, m.sp.ship.y|0, m.sp.ship.hp], mobs: m.mobs.length, P: [m.player.x|0, m.player.y|0] }); });
  console.log(await st());
  // jump to docking
  await p.evaluate(() => { const m = Game.match, port = m.I.spec.ports.find(q => !q.occupied), q = SPACE_DOCK(port); const sh = m.sp.ship; sh.x = q.x; sh.y = q.y + port.side * 30; sh.vx = sh.vy = 0; });
  await p.waitForTimeout(3500); await S('09docked'); console.log(await st());
  await p.waitForTimeout(2000); await S('10deck0');
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
