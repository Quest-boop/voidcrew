const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.launch('solos', { fac: true })); await p.waitForFunction(() => Game.match && Game.match.player && Game.match.fx.stage !== 'drop', null, { timeout: 30000 }); await p.waitForTimeout(500);
  await p.evaluate(() => { const m = Game.match, P = m.player; P.inv = [{ kind: 'gun', id: 'pistol', mag: 12, att: {}, rar: 1 }, { kind: 'gun', id: 'smg', mag: 30, att: {}, rar: 1 }, null, null, null]; P.sel = 0; P.ammo = P.ammo || {}; });
  await p.mouse.move(640, 360);
  for (let i = 0; i < 20; i++) { await p.mouse.wheel(0, 4); await p.waitForTimeout(16); }
  await p.waitForTimeout(200); console.log('after 20 small trackpad scrolls, slot', await p.evaluate(() => Game.match.player.sel));
  await p.keyboard.down('Control'); for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 30); await p.waitForTimeout(16); } await p.keyboard.up('Control');
  await p.waitForTimeout(400); console.log('after pinch zoom, slot', await p.evaluate(() => Game.match.player.sel));
  await p.waitForTimeout(500); for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(200); }
  console.log('after 3 mouse-wheel notches, slot', await p.evaluate(() => Game.match.player.sel));
  const mag0 = await p.evaluate(() => { const P = Game.match.player; return P.inv[P.sel] && P.inv[P.sel].mag; });
  await p.mouse.down(); await p.waitForTimeout(400); await p.evaluate(() => { window._fc = 0; window._k = null; const f = Match.prototype.fire; Match.prototype.fire = function (...a) { window._fc++; return f.apply(this, a); }; const r = FacCtl.read; FacCtl.read = function (...a) { const k = r.apply(this, a); window._k = JSON.stringify(k); return k; }; }); await p.waitForTimeout(300); console.log('fc', await p.evaluate(() => [window._fc, window._k, Game.match.held(Game.match.player)])); console.log('dbg', JSON.stringify(await p.evaluate(() => { const P = Game.match.player, el = document.elementFromPoint(640, 360); return { mdown: Input.mdown, el: el && (el.id || el.className || el.tagName), gun: P.inv[P.sel], G: !!GUNS[P.inv[P.sel].id], alive: P.alive, paused: Game.paused, mode: Game.mode }; }))); await p.mouse.up(); await p.waitForTimeout(100); console.log('held fire', mag0, '->', await p.evaluate(() => { const P = Game.match.player; return P.inv[P.sel].mag + ' fireCd ' + P.fireCd + ' reload ' + P.reloadT + ' phase ' + Game.match.phase + ' st ' + P.state; }));
  const m1 = await p.evaluate(() => { const P = Game.match.player; P.fireCd = 0; return P.inv[P.sel].mag; }); await p.waitForTimeout(500);
  await p.mouse.click(800, 300); await p.waitForTimeout(150);
  console.log('quick tap-click fired:', m1, '->', await p.evaluate(() => { const P = Game.match.player; return P.inv[P.sel] && P.inv[P.sel].mag; }), 'usingTouch', await p.evaluate(() => Input.usingTouch));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
