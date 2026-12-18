const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(n + ' console: ' + m.text().slice(0, 300)); }); await p.route(/sdk\.crazygames|fonts\.g|menu-bg|jsdelivr|workers\.dev/, r => r.abort()); await p.goto('http://localhost:8766/?net=local', { waitUntil: 'load' }); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); });
  await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1500);
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1500);
  await A.evaluate(() => { Game.closeModal(); Save.data.lastGame = 'road'; Game.launch('duos', { road: true }); }); await A.waitForTimeout(4500);
  const TP = async (x, y) => { await A.evaluate(([x, y]) => { const c = Game.match.chars.find(c => c.name === 'Bravo'); c.x = x; c.y = y; }, [x, y]); await B.evaluate(([x, y]) => { const P = Game.match.player; P.x = x; P.y = y; }, [x, y]); };
  const S = (p, n) => p.screenshot({ path: `/home/claude/vis/road/n_${n}.png` });
  const info = p => p.evaluate(() => { const m = Game.match; if (!m) return 'no match ' + Game.mode; const P = m.player, T = m.truck; return { role: Net.role, n: m.chars.length, st: m.rs.stage, t: m.rs.t.toFixed(1), me: P.name, seat: P.seat, x: Math.round(P.x), y: Math.round(P.y), tx: Math.round(T.x), ty: Math.round(T.y), wheels: T.wheels.join(''), mobs: m.mobs.length, boss: m.boss ? m.boss.st : '', stash: JSON.stringify(m.stash), call: m.rs.call ? m.rs.call.d : 0 }; });
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  await S(B, '1cut');
  await A.bringToFront(); await A.keyboard.press('e'); await A.waitForTimeout(1200);
  console.log('after skip B', JSON.stringify(await info(B)));
  // B walks to a wheel and holds E
  const w = await A.evaluate(() => { const w = Game.match.wheelsLoose[0]; return [w.x, w.y]; });
  await TP(w[0], w[1] + 8); await B.bringToFront(); await B.waitForTimeout(400); await B.keyboard.down('e'); await B.waitForTimeout(900); await B.keyboard.up('e'); await B.waitForTimeout(500);
  console.log('B carrying on host:', await A.evaluate(() => Game.match.chars.map(c => c.name + ':' + c.carry).join(' ')));
  await S(B, '2carry');
  // host finishes the truck (B's wheel bolted by B at hub 0)
  const hub = await A.evaluate(() => { const h = Game.match.truck.hubPos(0); return [h.x, h.y]; });
  await TP(hub[0], hub[1]); await B.waitForTimeout(400); await B.keyboard.down('e'); await B.waitForTimeout(2000); await B.keyboard.up('e'); await B.waitForTimeout(400);
  console.log('wheels after B bolts:', await A.evaluate(() => Game.match.truck.wheels.join('')));
  await A.evaluate(() => { const m = Game.match; for (let i = 0; i < 4; i++) m.truck.wheels[i] = 1; }); await A.waitForTimeout(3000);
  // B drives; sample both screens every frame
  await A.evaluate(() => { Game.match.rs.stage = 'drive'; });
  const dd = await A.evaluate(() => { const d = Game.match.truck.doorPos('drive'); return [d.x, d.y]; }); await TP(dd[0], dd[1]); await B.waitForTimeout(500); await B.bringToFront(); await B.keyboard.press('e'); await B.waitForTimeout(800);
  console.log('B seat', await B.evaluate(() => Game.match.player.seat));
  const rec = p => p.evaluate(() => new Promise(res => { const out = []; const t0 = performance.now(); const f = () => { const T = Game.match.truck; out.push([performance.now() - t0, T.x, T.y, T.a]); if (performance.now() - t0 < 4000) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); }));
  await B.keyboard.down('w');
  await B.waitForTimeout(1500);
  const [ra, rb] = await Promise.all([rec(A), rec(B)]);
  await B.keyboard.up('w');
  const an = (r, n) => { let back = 0, maxBack = 0, jerks = 0, sp = []; for (let i = 1; i < r.length; i++) { const dx = r[i][1] - r[i - 1][1], dy = r[i][2] - r[i - 1][2], a = r[i][3]; const along = dx * Math.cos(a) + dy * Math.sin(a); const dt = (r[i][0] - r[i - 1][0]) / 1000; sp.push(along / Math.max(dt, 1e-3)); if (along < -0.05) { back++; maxBack = Math.max(maxBack, -along); } }
    for (let i = 2; i < sp.length; i++) if (Math.abs(sp[i] - sp[i - 1]) > 60) jerks++; const avg = sp.reduce((a, b) => a + b, 0) / sp.length; console.log(n, 'frames', r.length, 'avg speed', avg.toFixed(0), 'backward frames', back, 'max back px', maxBack.toFixed(2), 'speed jerks>60', jerks); };
  an(ra, 'HOST view (remote driver)'); an(rb, 'CLIENT view (own driving)');
  // now the host drives and the client watches
  await B.keyboard.press('e'); await B.waitForTimeout(600); await A.evaluate(() => { const m = Game.match; m.roadUnseat && m.chars.forEach(c => { if (c.seat) m.roadUnseat(c); }); m.roadSeat(m.player, 'drive'); }); await A.bringToFront(); await A.waitForTimeout(300);
  await A.keyboard.down('w'); await A.waitForTimeout(1500); const [ra2, rb2] = await Promise.all([rec(A), rec(B)]); await A.keyboard.up('w');
  an(ra2, 'HOST view (own driving)'); an(rb2, 'CLIENT view (host drives)');
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS'); await b.close();
})();
