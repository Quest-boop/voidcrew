const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 600 } }); const errs = [];
  const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(n + ': ' + m.text().slice(0, 300)); }); await p.route(/sdk\.crazygames|fonts\.g|menu-bg|jsdelivr|workers\.dev/, r => r.abort()); await p.goto('http://localhost:8766/?net=local', { waitUntil: 'load' }); return p; };
  const A = await mk('A'); await A.waitForTimeout(600); const B = await mk('B'); await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1200); await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1200);
  await A.evaluate(() => { Save.data.lastGame = 'sector'; Game.launch('duos', { sector: true }); }); await A.waitForTimeout(2500);
  await B.bringToFront();
  // B walks to the breaker panel (teleport on B: client-authoritative small steps)
  const tp = async (x, y) => { for (let i = 0; i < 400; i++) { const done = await B.evaluate(([x, y]) => { const m = Game.match, c = m.player; const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); if (d < 6) return true; const s = Math.min(d, 6); const nx = c.x + dx / d * s, ny = c.y + dy / d * s; c.x = nx; c.y = ny; return false; }, [x, y]); await B.waitForTimeout(45); if (done) break; } };
  const pan = await B.evaluate(() => { const o = Game.match.obj.power.panel; const q = Game.match.I.nearestWalk(o.x, o.y + 14); return [q.x, q.y]; });
  await A.evaluate(([x, y]) => { const c = Game.match.chars.find(q => q.remote); c.x = x; c.y = y; }, pan); await B.evaluate(([x, y]) => { const c = Game.match.player; c.x = x; c.y = y; }, pan); await B.waitForTimeout(600);
  console.log('B near', await B.evaluate(() => Game.match.player.near && Game.match.player.near.type), 'host sees B at', await A.evaluate(() => { const c = Game.match.chars.find(x => x.remote); return [Math.round(c.x), Math.round(c.y)]; }), 'target', pan);
  await B.keyboard.down('e'); await B.waitForTimeout(1600); await B.keyboard.up('e'); await B.waitForTimeout(500);
  console.log('power read (host/client):', await A.evaluate(() => Game.match.obj.power.read), await B.evaluate(() => Game.match.obj.power.read));
  // give B a rifle on the host, check it arrives and shooting works
  await A.evaluate(() => { const c = Game.match.chars.find(x => x.remote); c.inv[3] = { kind: 'gun', id: 'rifle', rar: 2, mag: 30, att: {} }; c.ammo.med = 60; if (Game.match.monster) Game.match.monster.update = () => {}; });
  await B.waitForTimeout(500); await B.keyboard.press('4'); await B.waitForTimeout(300);
  await B.mouse.move(800, 300); await B.mouse.down(); await B.waitForTimeout(900); await B.mouse.up(); await B.waitForTimeout(600);
  console.log('B inv', await B.evaluate(() => JSON.stringify(Game.match.player.inv.map(i => i && (i.id + (i.mag !== undefined ? ':' + i.mag : '')))) + ' sel ' + Game.match.player.sel), 'host mag', await A.evaluate(() => Game.match.chars.find(x => x.remote).inv[3].mag));
  await B.screenshot({ path: '/home/claude/vis/net/b_sector.png' }); await A.screenshot({ path: '/home/claude/vis/net/a_sector.png' });
  // B picks up loot: drop a medkit right at B on host
  await A.evaluate(() => { const m = Game.match, c = m.chars.find(x => x.remote); m.dropItem({ kind: 'gun', id: 'smg', rar: 1, mag: 30, att: {} }, c.x + 4, c.y); });
  await B.waitForTimeout(500); await B.keyboard.press('e'); await B.waitForTimeout(600);
  console.log('after pickup B inv', await B.evaluate(() => Game.match.player.inv.map(i => i && i.id).join(',')));
  // host leaves: B should end
  await A.evaluate(() => Game.toMenu()); await B.waitForTimeout(2500);
  console.log('B mode after host left', await B.evaluate(() => Game.mode), 'party', await B.evaluate(() => Party.members.map(m => m.name).join(',')));
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS'); await b.close();
})();
