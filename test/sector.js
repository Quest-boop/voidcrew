const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const mode = process.argv[2] || 'duos';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push('console: ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const S = n => p.screenshot({ path: `/home/claude/vis/sector/${n}.png` });
  await p.click('[data-act=play]'); await p.waitForTimeout(800); await S('00modes');
  await p.click('[data-g=sector]'); await p.waitForTimeout(300); await S('01picker');
  await p.click(`[data-m=${mode}]`); await p.click('[data-act=start]'); await p.waitForTimeout(2500); await S('02start');
  const info = () => p.evaluate(() => { const m = Game.match, M = m.monster, c = m.player; const ob = m.obj; return `P${+ob.power.done}C${+ob.comms.done}(${ob.comms.prog.toFixed(0)})K${+ob.keys.done}F${+ob.fuel.done}(${ob.fuel.prog.toFixed(0)}) near=${c.near ? c.near.type : "-"} t=${m.t.toFixed(1)} alive=${m.chars.filter(x => x.alive).length}/${m.chars.length} hp=${c.hp | 0} mon=${M ? M.state : '-'} objs=${m.objCount()} keys=${m.obj.keys.got}/${m.obj.keys.need} cards=${m.obj.keys.cards.length} amb=${m.I.ambush.length} over=${m.over}`; });
  console.log(await info());
  await p.evaluate(() => { const m = Game.match; window.ff = to => { while (m.t < to && !m.over) m.update(1 / 30); }; window.tp = (x, y) => { const c = m.player; const q = m.I.nearestWalk(x, y); c.x = q.x; c.y = q.y; for (const o of c.team.members) if (o !== c) { o.x = q.x + 10; o.y = q.y + 6; } for (let i = 0; i < 30; i++) m.updateCamera(0.1); }; window.hold = (secs) => { const m = Game.match, c = m.player; const mon = m.monster; const mu = mon && mon.update; if (mon) { mon.release(); mon.update = () => {}; } const real = PlayerCtl.read; PlayerCtl.read = () => ({ use: true, usePressed: true, aim: c.aim }); const t0 = m.t; while (m.t < t0 + secs && !m.over) m.update(1 / 30); PlayerCtl.read = real; if (mon) mon.update = mu; }; });
  // substation
  await p.evaluate(() => { const m = Game.match, o = m.obj; tp(o.power.panel.x, o.power.panel.y + 10); }); await p.waitForTimeout(600); await S('03substation');
  await p.evaluate(() => { const o = Game.match.obj; hold(1.2); });
  console.log('read', await p.evaluate(() => Game.match.obj.power.read));
  // wrong box first
  await p.evaluate(() => { const m = Game.match, o = m.obj, wrong = o.power.order[1]; tp(wrong.x, wrong.y + 10); hold(2); });
  console.log('after wrong step', await p.evaluate(() => Game.match.obj.power.step));
  await p.evaluate(() => { const m = Game.match, o = m.obj; for (const bx of o.power.order.slice()) { tp(bx.x, bx.y + 10); hold(2); } });
  console.log('power', await p.evaluate(() => Game.match.obj.power.done)); await p.waitForTimeout(500); await S('04power');
  // comms
  await p.evaluate(() => { const o = Game.match.obj; tp(o.comms.x, o.comms.y + 12); }); await p.waitForTimeout(400); await S('05comms');
  await p.evaluate(() => { const m = Game.match; m.player.hp = 9999; if (m.monster) { m.monster.x = 60; m.monster.y = 60; m.monster.release(); } hold(36); }); console.log(await info(), await p.evaluate(() => Game.match.obj.comms.prog.toFixed(1)));
  // fuel
  await p.evaluate(() => { const o = Game.match.obj; tp(o.fuel.valve.x, o.fuel.valve.y + 12); }); await p.waitForTimeout(500); await S('06fuel');
  await p.evaluate(() => { const c = Game.match.player; c.hp = 9999; hold(11); }); console.log(await info());
  // keycards
  await p.evaluate(() => { const m = Game.match, o = m.obj; for (const k of o.keys.cards) { tp(k.x, k.y); ff(m.t + 0.2); } const g = o.keys.gate; tp(g.panel.x, g.panel.y + 10); hold(3.5); window.gdbg = { act: m.player.act && m.player.act.prog, use: (() => { const c = m.player; const k = { use: true, usePressed: false }; const t = m.interactables(c); return t && t.type; })(), far2: m.crewAlive().filter(x => !x.knocked && d2(x.x, x.y, g.x, g.y) > 150 * 150).length, pw: o.power.done, got: o.keys.got, need: o.keys.need, near: m.player.near && m.player.near.type, pd: Math.round(Math.hypot(m.player.x - g.panel.x, m.player.y - g.panel.y)), far: m.chars.map(c => Math.round(Math.hypot(c.x - g.x, c.y - g.y))) }; });
  console.log('gate', JSON.stringify(await p.evaluate(() => window.gdbg)));
  console.log(await info()); await p.waitForTimeout(400); await S('07gate');
  // extraction
  await p.evaluate(() => { const m = Game.match, o = m.obj; ff(m.t + 3); m.player.hp = 9999; m.chars.forEach(c => c.hp = 9999); ff(m.t + 50); tp(o.ext.pad.x, o.ext.pad.y); if (m.monster) m.monster.update = () => {}; }); await p.waitForTimeout(300); await S('08pad');
  await p.evaluate(() => { const m = Game.match; ff(m.t + 8); }); await p.waitForTimeout(3500); await S('09result'); console.log(await info());
  console.log(errs.slice(0, 6).join('\n') || 'NO ERRORS'); await b.close();
})();
