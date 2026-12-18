const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2000);
  const res = await p.evaluate(() => {
    const out = [];
    for (let trial = 0; trial < 20; trial++) {
      const m = new Match({ mode: 'solos', attract: true, seed: 100 + trial }); const I = m.I;
      for (const c of m.chars) { c.state = 'dead'; c.alive = false; }
      const bot = m.chars[0]; bot.alive = true; bot.state = 'ground'; bot.inv[0] = { kind: 'gun', id: 'rifle', rar: 1, mag: 30, att: {} }; bot.ammo.med = 90; bot.ai.lootUntil = 0;
      m.loot = []; m.lootGrid = new Map(); m.pods = []; m.boxes = [];
      const b = I.buildings.filter(b => b.w >= 7 && b.h >= 6)[trial % 10];
      const inside = trial % 2 === 0;
      // inside: bot in the room, pod just outside the north wall. outside: bot north of the wall, pod inside.
      const wx = (b.x + Math.floor(b.w / 2)) * 16 + 8, inY = (b.y + 1) * 16 + 8, outY = (b.y - 1) * 16 + 8;
      const pos = I.nearestWalk(wx, inside ? inY : outY), pod = I.nearestWalk(wx, inside ? outY : inY);
      bot.x = pos.x; bot.y = pos.y; m.pods.push({ x: pod.x, y: pod.y, open: false, rich: 1 });
      let t = 0; for (; t < 30 && !m.pods[0].open; t += 1 / 30) m.update(1 / 30);
      out.push({ trial, inside, opened: m.pods[0].open, secs: +t.toFixed(1), dist: Math.round(Math.hypot(bot.x - pod.x, bot.y - pod.y)), mode: bot.ai.mode, wallBetween: !I.los(pos.x, pos.y, pod.x, pod.y) });
    }
    return out;
  });
  for (const r of res) console.log(JSON.stringify(r));
  console.log(errs.slice(0, 3).join('\n') || 'NO ERRORS'); await b.close();
})();
