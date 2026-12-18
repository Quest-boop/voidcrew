const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => Game.startMatch('quads')); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    const m = Game.match, P = m.player; for (const c of m.chars) if (c.team !== P.team) { c.state = 'dead'; c.alive = false; }
    m.jump(P); for (let i = 0; i < 30 * 14; i++) m.update(1 / 30);
    const mates = P.team.members.filter(x => x !== P);
    const sample = (secs, move) => { const ds = []; const modes = {}; for (let i = 0; i < 30 * secs; i++) { if (move) { P.x += Math.cos(i / 40) * 1.2; if (m.blocked(P.x, P.y, 4)) P.x -= Math.cos(i / 40) * 1.2; } m.update(1 / 30); if (i % 15 === 0) for (const c of mates) { ds.push(Math.round(Math.hypot(c.x - P.x, c.y - P.y))); modes[c.ai.mode] = (modes[c.ai.mode] || 0) + 1; } } ds.sort((a, b) => a - b); return { min: ds[0], median: ds[ds.length >> 1], max: ds[ds.length - 1], modes }; };
    const out = {};
    out.free = sample(30);
    m.command('follow'); out.follow = sample(15); out.followSay = mates.map(c => c.bubble && c.bubble.text);
    m.command('hold'); const holdAt = mates.map(c => ({ x: c.x, y: c.y })); P.x += 0; out.hold = sample(10); out.holdDrift = mates.map((c, i) => Math.round(Math.hypot(c.x - holdAt[i].x, c.y - holdAt[i].y)));
    m.command('roam'); out.roam = sample(25);
    m.command('free');
    // attack: spawn an enemy near and order attack
    const e = m.chars.find(c => c.team !== P.team); e.alive = true; e.state = 'ground'; e.hp = 100; const q = m.freeSpot(P.x + 140, P.y); e.x = q.x; e.y = q.y; e.inv[0] = null; e.inv[1] = null; m.aliveCount++;
    Input.mx = (e.x - m.cx) * Game.PS; Input.my = (e.y - m.cy) * Game.PS; m.command('attack'); out.attackOrders = mates.map(c => c.ai.order);
    for (let i = 0; i < 30 * 15 && e.alive; i++) m.update(1 / 30); out.enemyDead = !e.alive; out.atk = mates.map(c => ({ mode: c.ai.mode, armed: c.ai.wantSlot !== undefined, guns: c.inv.filter(x => x && x.kind === 'gun').map(x => x.id + ':' + x.mag + '/' + c.ammo[GUNS[x.id].ammo]).join(','), d: Math.round(Math.hypot(c.x - e.x, c.y - e.y)), tgt: c.ai.tgt === e })); out.enemyHp = Math.round(e.hp);
    // heals / ammo
    mates[0].inv[3] = { kind: 'item', id: 'cell', n: 4 }; mates[0].ammo.med = 60; mates[0].x = P.x + 10; mates[0].y = P.y;
    const lootBefore = m.loot.length; m.command('heals'); m.command('ammo'); out.dropped = m.loot.length - lootBefore; out.giverSays = mates[0].bubble && mates[0].bubble.text;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  // screenshot of the orders menu
  await p.keyboard.press('t'); await p.waitForTimeout(300); await p.screenshot({ path: '/home/claude/shots/s_cmds.png' });
  await p.keyboard.press('1'); await p.waitForTimeout(600); await p.screenshot({ path: '/home/claude/shots/s_after.png' });
  console.log(errs.slice(0, 3).join('\n') || 'NO ERRORS'); await b.close();
})();
