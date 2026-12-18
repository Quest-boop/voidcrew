const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.startMatch('solos', { road: true })); await p.waitForFunction(() => Game.match && Game.match.rs);
  await p.evaluate(() => { const m = Game.match; window.M = m; m.rs.t = 99; m.update(1 / 30); for (let i = 0; i < 4; i++) m.truck.wheels[i] = 1; });
  await p.waitForTimeout(3500);
  const st = () => p.evaluate(() => JSON.stringify({ st: M.rs.stage, ready: M.truck.ready, seat: M.player.seat, vf: Math.round(M.truck.vf), x: Math.round(M.truck.x), e: M.truck.energy | 0, mode: Game.mode, paused: Game.paused }));
  console.log(await st());
  await p.evaluate(() => { const T = M.truck, x = 1400; T.x = x * TS; T.y = M.I.roadC[x] * TS; T.a = 0; M.roadSeat(M.player, 'drive'); M.player.hp = 1e9; M.mobs = []; });
  await p.keyboard.down('w'); await p.waitForTimeout(3000); console.log(await st()); await p.keyboard.up('w');
  await b.close();
})();
