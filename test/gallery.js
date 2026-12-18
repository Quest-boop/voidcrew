const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => { Save.data.settings.zoom = 2; Game.startMatch('solos', { road: true }); }); await p.waitForFunction(() => Game.match && Game.match.rs);
  await p.evaluate(() => { const m = Game.match; window.M = m; m.rs.t = 99; m.update(1 / 30); for (let i = 0; i < 4; i++) m.truck.wheels[i] = 1; });
  await p.waitForTimeout(3000);
  // drive somewhere open, park, spawn a lineup
  await p.evaluate(() => { const T = M.truck, x = 1300; T.x = x * TS; T.y = M.I.roadC[x] * TS; M.player.x = T.x; M.player.y = T.y + 60; M.player.hp = 1e9; M.mobs = []; Game.resize(); });
  await p.evaluate(() => { M.rs.big = null; const up = Match.prototype.updateMob; window._up = up; Match.prototype.updateMob = function (m, dt) { if (!window.FREEZE) return up.call(this, m, dt); m.t += dt; m.flash -= dt; m.ph += dt * (2 + (m.walk || 0) * 0.08); m.vx = m.walk || 0; m.x = m.x0 + Math.sin(this.t * 0.8 + m.id) * (m.walk ? 10 : 0); }; window.FREEZE = 1; });
  const shot = async (n, types, st) => { await p.evaluate(([types, st]) => { M.mobs = []; M.rs.big = null; const P = M.player; types.forEach((ty, i) => { const m = new Mob(M, ty, P.x - 75 + i * 45, P.y - 34); m.x0 = m.x; m.walk = 60; m.ang = 0; m.home = { x: m.x, y: m.y }; if (ty === 'wailer') m.z = 10; if (ty === 'burrower') m.z = 1; if (st && st[i]) { m.st = st[i]; m.t = st[i] === 'crouch' ? 3 : 0.3; } m.walk = (st && st[i] === 'charge') ? 160 : m.walk; M.mobs.push(m); }); M.player.hidden = false; }, [types, st]); await p.waitForTimeout(1400); await p.screenshot({ path: `/home/claude/vis/mobs/${n}.png` }); };
  await shot('road_a', ['mini', 'zombie', 'runner', 'hound'], ['idle', 'walk', 'sway', 'run']);
  await shot('road_b', ['widow', 'wailer', 'burrower', 'zombie'], ['stalk', 'drift', 'erupt', 'windup']);
  await shot('road_c', ['runner', 'mini', 'hound', 'runner'], ['charge', 'lunge', 'run', 'crouch']);
  // HE
  await p.evaluate(() => { M.mobs = []; const P = M.player; M.boss = new Pursuer(M, P.x + 120, P.y - 20, Math.PI); M.boss.z = 0; M.boss.st = 'chase'; M.boss.spd = 150; });
  await p.waitForTimeout(1200); await p.screenshot({ path: '/home/claude/vis/mobs/he.png' });
  console.log('road ok', errs.length);
  // heist guards
  await p.evaluate(() => { Game.toMenu(); Game.startMatch('solos', { heist: true }); }); await p.waitForFunction(() => Game.match && Game.match.hs);
  await p.evaluate(() => { const m = Game.match; window.M = m; m.heistBoard(m.I.spec.ports.find(q => !q.occupied)); m.hs.big = null; });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const S = M.I.spec, P = M.player; M.hs.deck = 3; M.hs.vault = true; const q = M.freeSpot(S.pedestal.x, S.pedestal.y + 50); P.x = q.x; P.y = q.y; window.HP = setInterval(() => { P.hp = 100; P.knocked = false; }, 30); M.mobs = []; ['sentry', 'drone', 'enforcer', 'turret', 'sentry', 'enforcer'].forEach((t, i) => { const mb = M.heistSpawn(t, P.x - 100 + (i % 4) * 60, P.y - 50 - Math.floor(i / 4) * 40); mb.x0 = mb.x; mb.walk = i < 4 ? 50 : 0; mb.ang = 0; if (i === 4) mb.st = 'aim'; if (i === 5) { mb.st = 'blast'; } mb.z = t === 'drone' ? 13 : 0; }); });
  await p.waitForTimeout(2500); await p.screenshot({ path: '/home/claude/vis/mobs/heist.png' });
  await p.evaluate(() => { M.mobs = []; M.heistBossIntro(M.player); }); await p.waitForTimeout(7000); await p.screenshot({ path: '/home/claude/vis/mobs/wyrm.png' });
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS'); await b.close();
})();
