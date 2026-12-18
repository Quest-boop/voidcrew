const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  await p.evaluate(() => { Save.data.shards = 5000; UI.shards(); });
  await p.click('[data-act=shop]'); await p.waitForTimeout(600); await p.screenshot({ path: '/home/claude/shots/f1_shop.png' });
  await p.click('#modal [data-act=buy]'); await p.waitForTimeout(300);
  await p.click('#modal [data-act=close]'); await p.click('[data-act=locker]'); await p.waitForTimeout(500); await p.screenshot({ path: '/home/claude/shots/f2_locker.png' });
  await p.click('#modal [data-act=close]'); await p.click('[data-act=career]'); await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/shots/f3_career.png' });
  await p.click('#modal [data-act=close]');
  await p.click('[data-act=play]'); await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/shots/f4_modes.png' });
  await p.click('[data-g=br]'); await p.click('[data-m=duos]'); await p.click('[data-act=start]'); await p.waitForTimeout(1500);
  // drop the player straight into the action with a good gun
  await p.evaluate(() => { const m = Game.match; m.jump(m.player); const c = m.player; c.state = 'ground'; c.z = 0; const q = m.I.nearestWalk(m.I.pois[0].cx * 16, m.I.pois[0].cy * 16 + 40); c.x = q.x; c.y = q.y;
    c.inv[0] = { kind: 'gun', id: 'rifle', rar: 3, mag: 30, att: { scope: 2, grip: 1 } }; c.inv[1] = { kind: 'gun', id: 'scatter', rar: 4, mag: 5, att: {} }; c.inv[2] = { kind: 'item', id: 'medkit', n: 2 }; c.inv[3] = { kind: 'item', id: 'nade', n: 3 }; c.ammo.med = 120; c.ammo.shells = 20; c.shield = 60;
    const mate = c.team.members[1]; m.jump(mate); mate.state = 'ground'; mate.z = 0; mate.x = c.x + 20; mate.y = c.y; mate.inv[0] = { kind: 'gun', id: 'smg', rar: 2, mag: 30, att: {} }; mate.ammo.light = 100;
    // enemy nearby
    const e = m.chars.find(o => o.team !== c.team); m.jump(e); e.state = 'ground'; e.z = 0; e.x = c.x + 120; e.y = c.y - 20; e.inv[0] = { kind: 'gun', id: 'rifle', rar: 1, mag: 30, att: {} }; e.ammo.med = 60; });
  await p.mouse.move(900, 330); await p.mouse.down(); await p.waitForTimeout(700);
  await p.screenshot({ path: '/home/claude/shots/f5_fight.png' }); await p.mouse.up();
  // get knocked, then see if bot teammate revives
  const kn = await p.evaluate(() => new Promise(res => { const m = Game.match, c = m.player; for (const o of m.chars) if (o.team !== c.team && o.alive) { o.x = 10; o.y = 10; o.state = 'ship'; } c.shield = 0; m.damage(c, 500, null, 'gun'); const knocked = c.knocked; setTimeout(() => res({ knocked, after: c.knocked, hp: Math.round(c.hp) }), 9000); }));
  console.log('knock/revive', JSON.stringify(kn));
  await p.screenshot({ path: '/home/claude/shots/f6_after_revive.png' });
  // eliminate player -> card -> teammate reboots
  const rb = await p.evaluate(() => new Promise(res => { const m = Game.match, c = m.player; c.shield = 0; m.damage(c, 500, null, 'gun'); m.damage(c, 500, null, 'gun'); const dead = !c.alive; setTimeout(() => res({ dead, alive: c.alive, mateCards: c.team.members[1].cards.length, mateMode: c.team.members[1].ai.mode }), 25000); }));
  console.log('reboot', JSON.stringify(rb));
  await p.screenshot({ path: '/home/claude/shots/f7_reboot.png' });
  // end the match -> results
  await p.evaluate(() => { const m = Game.match; for (const t of m.teams) if (t !== m.player.team) for (const c of t.members) if (c.alive) m.eliminate(c, m.player, 'gun'); });
  await p.waitForTimeout(3500); await p.screenshot({ path: '/home/claude/shots/f8_results.png' });
  console.log('mode', await p.evaluate(() => Game.mode), errs.slice(0, 5).join('\n') || 'NO ERRORS');
  await b.close();
})();
