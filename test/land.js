const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    Game.mode = 'x'; const m = new Match({ mode: 'solos', attract: true, seed: 917 }); const lands = [];
    for (let i = 0; i < 60 * 40; i++) { m.update(1 / 60); for (const c of m.chars) if (c.state === 'ground' && !c.landed) { c.landed = 1; lands.push({ x: c.x, y: c.y, miss: Math.round(Math.hypot(c.x - c.ai.land.x, c.y - c.ai.land.y)), t: Math.round(m.t) }); } }
    const nn = lands.map(a => Math.round(Math.min(...lands.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.y - b.y)))));
    const spots = m.landSpots.map(a => Math.round(Math.min(...m.landSpots.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.y - b.y)))));
    return { miss: lands.map(l => l.miss).sort((a, b) => a - b), nn: nn.sort((a, b) => a - b), spots: spots.sort((a, b) => a - b), ship: [m.ship.ax, m.ship.ay, m.ship.bx, m.ship.by].map(Math.round) };
  });
  console.log('miss (landed vs intended):', r.miss.join(','));
  console.log('nearest neighbour at landing:', r.nn.join(','));
  console.log('intended spots spacing:', r.spots.join(','));
  await b.close();
})();
