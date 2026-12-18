const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => { Save.data.lastGame = 'road'; Game.launch('solos', { road: true }); }); await p.waitForTimeout(2500);
  console.log(await p.evaluate(() => { const M = Game.match, T = M.truck, P = M.player; M.rs.t = 99; M.update(1/30); T.wheels = [1,1,1,1]; M.update(1/30); M.roadSeat(P, 'drive'); const out = []; for (let i = 0; i < 5; i++) { P._drive = null; RoadCtl.read = () => ({ drive: { t: 1, s: 0, h: 0 }, aim: T.a }); M.update(1/30); out.push([T.x, T.y, T.a, T.vx, T.vy, T.vf, JSON.stringify(T.ctl), P.seat, M.rs.stage].join(' ')); } return out.join('\n'); }));
  console.log(errs.join('\n')); await b.close();
})();
