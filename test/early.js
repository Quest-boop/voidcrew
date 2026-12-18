const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    Game.mode = 'x'; const m = new Match({ mode: 'solos', attract: true, seed: 917 }); const ev = [];
    const oe = m.eliminate.bind(m); m.eliminate = (t, src, kind) => { if (t.alive && src) ev.push({ t: Math.round(m.t), kind, d: Math.round(Math.hypot(src.x - t.x, src.y - t.y)), kMode: src.ai.mode, vMode: t.ai.mode, kLoot: m.t < src.ai.lootUntil, vLoot: m.t < t.ai.lootUntil, kPers: src.persona, vPers: t.persona, vHurtBy: t.ai.hurtBy === src, kHp: Math.round(src.hp + src.shield), kKills: src.kills, landed: Math.round(m.t - (t.landT || 0)) }); return oe(t, src, kind); };
    // who's in the ship / landing time distribution
    const lands = [];
    for (let i = 0; i < 60 * 70; i++) { m.update(1 / 60); for (const c of m.chars) if (c.state === 'ground' && !c.landT) { c.landT = m.t; lands.push(Math.round(m.t)); } }
    // how clustered are landings? count chars within 150px of each other at t=40
    return { ev, lands: lands.sort((a, b) => a - b) };
  });
  console.log('landing times', r.lands.join(','));
  for (const e of r.ev) console.log(JSON.stringify(e));
  await b.close();
})();
