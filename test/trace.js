const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/#2', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  const res = await p.evaluate(() => {
    const trial = +location.hash.slice(1) || 2; const m = new Match({ mode: 'solos', attract: true, seed: 100 + trial }); const I = m.I;
    for (const c of m.chars) { c.state = 'dead'; c.alive = false; }
    const bot = m.chars[0]; bot.alive = true; bot.state = 'ground'; bot.inv[0] = { kind: 'gun', id: 'rifle', rar: 1, mag: 30, att: {} }; bot.ammo.med = 90; bot.ai.lootUntil = 0;
    m.loot = []; m.lootGrid = new Map(); m.pods = []; m.boxes = [];
    const b = I.buildings.filter(b => b.w >= 7 && b.h >= 6)[trial % 10];
    const wx = (b.x + Math.floor(b.w / 2)) * 16 + 8, inY = (b.y + 1) * 16 + 8, outY = (b.y - 1) * 16 + 8;
    const pos = I.nearestWalk(wx, inY), pod = I.nearestWalk(wx, outY);
    bot.x = pos.x; bot.y = pos.y; m.pods.push({ x: pod.x, y: pod.y, open: false, rich: 1 });
    const map = []; for (let y = b.y - 3; y < b.y + b.h + 1; y++) { let s = ''; for (let x = b.x - 2; x < b.x + b.w + 2; x++) { const tx = Math.floor(pod.x / 16), ty = Math.floor(pod.y / 16); s += (x === tx && y === ty) ? 'P' : (x === Math.floor(bot.x / 16) && y === Math.floor(bot.y / 16)) ? 'B' : '.#~^.~'[I.get(x, y)]; } map.push(s); }
    const log = [];
    for (let i = 0; i < 300; i++) { m.update(1 / 30); if (i % 6 === 0 && i < 120) log.push(`${(i / 30).toFixed(1)} tile=${Math.floor(bot.x / 16)},${Math.floor(bot.y / 16)} mode=${bot.ai.mode} path=${bot.ai.path ? bot.ai.path.length + '@' + bot.ai.pi : 'none'} pos=${bot.x.toFixed(1)},${bot.y.toFixed(1)} bad=${bot.ai.bad ? bot.ai.bad.size : 0} goalTile=${bot.ai.goal ? Math.floor(bot.ai.goal.x / 16) + ',' + Math.floor(bot.ai.goal.y / 16) : '-'} stuck=${bot.ai.stuck.toFixed(1)}`); }
    return { map, log, pathEnd: bot.ai.path ? bot.ai.path.slice(-3).map(i => (i % I.N) + ',' + ((i / I.N) | 0)) : null };
  });
  console.log(res.map.join('\n')); console.log(res.log.join('\n')); console.log('path end', res.pathEnd);
  await b.close();
})();
