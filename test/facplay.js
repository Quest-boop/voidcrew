const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  // through the menu: play → Factions card → DROP IN
  await p.evaluate(() => Game.playFlow()); await p.waitForTimeout(600);
  await p.screenshot({ path: '/home/claude/vis/fac/p0_menu.png' });
  const card = await p.$('[data-g="fac"]'); console.log('card', !!card);
  if (card) { await card.click(); await p.waitForTimeout(500); await p.screenshot({ path: '/home/claude/vis/fac/p1_modal.png' }); await p.click('#modal [data-act="start"]'); }
  await p.waitForFunction(() => Game.match && Game.match.fac && Game.match.player, null, { timeout: 15000 });
  await p.waitForFunction(() => { const m = Game.match; return m.crates.some(c => c.fac === m.player.team.id && c.landed); }, null, { timeout: 40000 }); console.log('crate landed at', await p.evaluate(() => Game.match.t.toFixed(1)));
  const spot = (type, dx, dy) => p.evaluate(([type, dx, dy]) => { const m = Game.match, P = m.player, I = m.I; const bx = Math.floor(P.x / TS) + dx, by = Math.floor(P.y / TS) + dy; for (let r = 0; r < 4; r++) for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) { const tx = bx + ox, ty = by + oy; if (!m.facCanPlace(P, type, tx, ty)) { const gx = I.tx(tx), gy = I.tx(ty); return [(gx - m.cx) * Game.PS, (gy - 6 - m.cy) * Game.PS + 3, tx, ty]; } } return null; }, [type, dx, dy]);
  const st = () => p.evaluate(() => { const m = Game.match, P = m.player; return { role: P.role, res: JSON.stringify(P.res), claims: P.claims, structs: m.fsl.filter(s => s.fac === P.team.id).map(s => s.type + (s.done ? '' : '*')).join(','), col: P.team.colony, panel: m.facPanel && m.facPanel.kind, bm: m.bm && m.bm.type, near: P.near && (P.near.label || P.near.type) }; });
  await p.evaluate(() => { const m = Game.match, P = m.player, cr = m.crates.find(c => c.fac === P.team.id); P.x = cr.x + 12; P.y = cr.y + 3; });
  await p.waitForTimeout(300); await p.keyboard.down('e'); await p.waitForTimeout(2200); await p.keyboard.up('e'); await p.waitForTimeout(300);
  console.log('after crate', JSON.stringify(await st()));
  // give enough for everything so the flow can be checked quickly
  await p.evaluate(() => { const P = Game.match.player; Object.assign(P.res, { wood: 70, stone: 40, leaves: 20 }); });
  // B → pick table → click to place a tile to the right
  await p.keyboard.press('b'); await p.waitForTimeout(300);
  await p.click('#facbuild [data-k="table"]'); await p.waitForTimeout(200);
  let sp = await spot('table', 2, 0); await p.mouse.move(sp[0], sp[1]); await p.waitForTimeout(200); await p.screenshot({ path: '/home/claude/vis/fac/p2_ghost.png' });
  await p.mouse.click(sp[0], sp[1]); await p.waitForTimeout(300);
  console.log('placed', JSON.stringify(await st()), await p.evaluate(() => Game.match.bm.why || ''));
  // walk to the blueprint and hold E to build it
  await p.evaluate(() => { const m = Game.match, P = m.player, s = m.fsl.find(o => o.fac === P.team.id && o.type === 'table'); if (s) { P.x = s.x; P.y = s.y + 18; } });
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); console.log('paused after esc (should be false)?', await p.evaluate(() => Game.paused), 'panel', await p.evaluate(() => FacUI.open));
  await p.keyboard.down('e'); await p.waitForTimeout(4500); await p.keyboard.up('e'); await p.waitForTimeout(300);
  console.log('built', JSON.stringify(await st()));
  // open the table, craft a claim
  await p.keyboard.down('e'); await p.waitForTimeout(700); await p.keyboard.up('e'); await p.waitForTimeout(400);
  await p.screenshot({ path: '/home/claude/vis/fac/p3_table.png' });
  console.log('panel', JSON.stringify(await st()));
  const cl = await p.$('#modal [data-i="claim"]'); if (cl) await cl.click(); await p.waitForTimeout(400);
  await p.click('#modal [data-fx="pclose"]').catch(() => {}); await p.waitForTimeout(200);
  console.log('crafted', JSON.stringify(await st()));
  // plant the flag
  await p.keyboard.press('b'); await p.waitForTimeout(300); await p.click('#facbuild [data-k="flag"]').catch(e => console.log('no flag btn')); sp = await spot('flag', -2, 1); await p.mouse.move(sp[0], sp[1]); await p.waitForTimeout(200); await p.mouse.click(sp[0], sp[1]); await p.waitForTimeout(500);
  console.log('flag', JSON.stringify(await st()), await p.evaluate(() => Game.match.bm.why || ''));
  await p.evaluate(() => { const m = Game.match, P = m.player, s = m.fsl.find(o => o.fac === P.team.id && o.type === 'flag'); if (s) { P.x = s.x + 4; P.y = s.y + 18; } });
  await p.keyboard.down('e'); await p.waitForTimeout(3000); await p.keyboard.up('e'); await p.waitForTimeout(500);
  console.log('flag built', JSON.stringify(await st()));
  // walls around
  await p.evaluate(() => { const P = Game.match.player; Object.assign(P.res, { wood: 120, stone: 60 }); });
  if (!(await p.evaluate(() => FacUI.open))) await p.keyboard.press('b'); await p.waitForTimeout(200); await p.click('#facbuild [data-k="wall"]');
  for (let i = 0; i < 5; i++) { sp = await spot('wall', -2 + i, 3); if (sp) { await p.mouse.move(sp[0], sp[1]); await p.waitForTimeout(60); await p.mouse.click(sp[0], sp[1]); } await p.waitForTimeout(120); }
  await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/vis/fac/p4_walls.png' });
  console.log('walls', JSON.stringify(await st()));
  await p.mouse.click(700, 360, { button: 'right' }); await p.waitForTimeout(200); console.log('bm after right', await p.evaluate(() => Game.match.bm.type));
  // night look with the player's base
  await p.evaluate(() => { const m = Game.match; m.fx.clock = FAC.DAY + FAC.DUSK + 30; }); await p.waitForTimeout(3000); await p.screenshot({ path: '/home/claude/vis/fac/p5_night.png' });
  console.log(errs.join('\n')); await b.close();
})();
