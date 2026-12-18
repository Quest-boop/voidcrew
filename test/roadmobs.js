const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,3).join(' | ')));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => { Save.data.settings.zoom = 2; Save.data.lastGame = 'road'; Game.launch('solos', { road: true }); }); await p.waitForTimeout(2500);
  const S = n => p.screenshot({ path: `/home/claude/vis/road/m_${n}.png` });
  await p.evaluate(() => { const M = Game.match; window.M = M; M.rs.t = 99; M.update(1 / 30); M.truck.wheels = [1, 1, 1, 1]; M.rs.stage = 'drive'; const P = M.player; P.hp = 1e6;
    const x = 1300 * TS, y = M.I.roadC[1300] * TS; P.x = x; P.y = y + 30; M.truck.x = x - 200; M.truck.y = y; for (const e of M.I.encounters) e.done = true; M.I.encounters.length = 0;
    window.freeze = () => { M.updateMob = function () { }; };
    window.spawnAll = (st) => { M.mobs = []; const types = MOB_TYPES; types.forEach((ty, i) => { const m = new Mob(M, ty, P.x - 90 + i * 30, P.y - 24 + (i % 2) * 14); m.ang = Math.PI; M.mobs.push(m); if (st && st[ty]) { m.st = st[ty][0]; m.t = st[ty][1]; if (ty === 'burrower') m.z = st[ty][2] || 0; if (ty === 'wailer') m.z = 10; } }); };
    for (let i = 0; i < 20; i++) M.update(1 / 30); freeze(); });
  await p.evaluate(() => { spawnAll({ widow: ['lamp', 0], burrower: ['under', 0] }); M.update(1 / 30); M.render(Game.g); }); await p.waitForTimeout(300); await S('1idle');
  await p.evaluate(() => { spawnAll({ mini: ['lunge', 0.18], zombie: ['windup', 0.6], runner: ['crouch', 3], widow: ['hunt', 0], hound: ['run', 0], wailer: ['inhale', 0.7], burrower: ['above', 1, 1] }); for (const m of M.mobs) m.ph = 2; }); await p.waitForTimeout(300); await S('2active');
  await p.evaluate(() => { spawnAll({ mini: ['chase', 0], zombie: ['walk', 0], runner: ['charge', 1], widow: ['lash', 0.6], hound: ['bite', 0.1], wailer: ['scream', 0.2], burrower: ['rumble', 0.5] }); M.mobs[3].la = 0; }); await p.waitForTimeout(300); await S('3attack');
  // HE
  await p.evaluate(() => { M.mobs = []; const P = M.player; M.boss = new Pursuer(M, P.x - 60, P.y + 10, 0); M.boss.st = 'chase'; M.boss.z = 0; M.boss.spd = 150; M.boss.update = function () { this.ph += 1 / 60; }; }); await p.waitForTimeout(400); await S('4he');
  await p.evaluate(() => { M.boss.st = 'roar'; M.boss.t = 0.2; }); await p.waitForTimeout(200); await S('5he_roar');
  // truck close up with riders
  await p.evaluate(() => { M.boss = null; const P = M.player, T = M.truck; T.x = P.x; T.y = P.y; T.a = -0.4; M.roadSeat(P, 'b0'); }); await p.waitForTimeout(400); await S('6truck');
  await p.evaluate(() => { const T = M.truck; T.a = 2.2; }); await p.waitForTimeout(300); await S('7truck2');
  console.log(errs.slice(0, 6).join('\n') || 'NO ERRORS'); await b.close();
})();
