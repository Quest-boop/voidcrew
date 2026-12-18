const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(n + ' console: ' + m.text().slice(0, 300)); }); await p.route(/sdk\.crazygames|fonts\.g|menu-bg|jsdelivr|workers\.dev/, r => r.abort()); await p.goto('http://localhost:8766/?net=local', { waitUntil: 'load' }); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); });
  await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1500);
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1500);
  await A.evaluate(() => { Game.closeModal(); Save.data.lastGame = 'road'; Game.launch('duos', { road: true }); }); await A.waitForTimeout(4500);
  await A.evaluate(() => { const m = Game.match; m.rs.t = 99; for (let i = 0; i < 4; i++) m.truck.wheels[i] = 1; }); await A.waitForTimeout(4000);
  await A.evaluate(() => { const m = Game.match; m.roadSeat(m.player, 'drive'); const T = m.truck; T.x = 1400 * TS; T.y = m.I.roadC[1400] * TS; m.update(1 / 30); m.rs.stage = 'drive'; T.hp = 0; m.mobs = []; }); await A.bringToFront(); await A.waitForTimeout(9000);
  const info = p => p.evaluate(() => { const m = Game.match; return JSON.stringify({ role: Net.role, st: m.rs.stage, broken: m.truck.broken, fixed: m.truck.fixed, salv: (m.salv || []).map(s => (s.taken ? 'T' : s.used ? 'U' : '-') + s.kind).join(','), carry: m.chars.map(c => c.carry).join(',') }); });
  console.log('A', await info(A)); console.log('B', await info(B));
  // B picks up a part
  const sp = await A.evaluate(() => { const s = Game.match.salv[0]; return [s.x, s.y]; });
  await A.evaluate(([x, y]) => { const c = Game.match.chars.find(c => c.name === 'Bravo'); c.x = x; c.y = y + 4; }, sp); await B.evaluate(([x, y]) => { const P = Game.match.player; P.x = x; P.y = y + 4; }, sp);
  await B.bringToFront(); await B.waitForTimeout(300); await B.keyboard.down('e'); await B.waitForTimeout(1000); await B.keyboard.up('e'); await A.bringToFront(); await A.waitForTimeout(600);
  console.log('A after B pickup', await info(A)); await B.bringToFront(); await B.waitForTimeout(400); console.log('B', await info(B)); await B.screenshot({ path: '/home/claude/vis/fix/n_bk.png' });
  console.log(errs.slice(0, 8).join('\n') || 'NO ERRORS'); await b.close();
})();
