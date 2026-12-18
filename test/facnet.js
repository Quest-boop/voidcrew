const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' | '))); await p.goto('http://localhost:8766/?nosplash=1&net=local'); await p.waitForTimeout(1500); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); });
  await A.waitForTimeout(4000);
  const bcode = await B.evaluate(() => Party.code); await A.evaluate(c => Party.invite(c), bcode); await A.waitForTimeout(1500);
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1500);
  await A.evaluate(() => { Game.closeModal(); Save.data.lastGame = 'fac'; Game.launch('duos', { fac: true }); }); await A.waitForTimeout(5000);
  const S = (p, n) => p.screenshot({ path: `/home/claude/vis/fac/n_${n}.png` });
  const info = p => p.evaluate(() => { const m = Game.match; if (!m) return 'no match ' + Game.mode; const P = m.player; return { role: Net.role, fac: m.fac, n: m.chars.length, me: P.name, myRole: P.role, team: P.team.name, mates: P.team.members.map(c => c.name).join('+'), stage: m.fx.stage, clock: Math.round(m.fx.clock), structs: m.fsl.length, mobs: m.mobs.length, anim: m.animals.length, res: JSON.stringify(P.res) }; });
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  await A.waitForFunction(() => { const m = Game.match; return m.crates.some(c => c.fac === m.player.team.id && c.landed); }, null, { timeout: 40000 });
  // both open the crate
  for (const P of [A, B]) { await P.bringToFront(); await P.evaluate(() => { const m = Game.match, me = m.player, cr = m.crates.find(c => c.fac === me.team.id); if (cr) { me.x = cr.x + (Net.role === 'host' ? 12 : -12); me.y = cr.y + 3; } }); await P.waitForTimeout(300); await P.keyboard.down('e'); await P.waitForTimeout(1400); await P.keyboard.up('e'); }
  await A.bringToFront(); await A.waitForTimeout(800);
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  // B (client) places a table blueprint and builds it
  await A.evaluate(() => { const c = Game.match.chars.find(c => c.name === 'Bravo'); Object.assign(c.res, { wood: 60, stone: 40, leaves: 20 }); });
  await A.waitForTimeout(800);
  await B.bringToFront(); const sp = await B.evaluate(() => { const m = Game.match, P = m.player, I = m.I; for (let r = 1; r < 4; r++) for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) { const tx = Math.floor(P.x / TS) + ox, ty = Math.floor(P.y / TS) + oy; if (!m.facCanPlace(P, 'table', tx, ty)) { m.facPlace(P, 'table', tx, ty); return [tx, ty]; } } return null; });
  console.log('B placed table at', sp); await A.bringToFront(); await A.waitForTimeout(600);
  await B.bringToFront(); await B.evaluate(() => { const m = Game.match, P = m.player, s = m.fsl.find(o => o.type === 'table' && o.fac === P.team.id); if (s) { P.x = s.x; P.y = s.y + 18; } });
  await B.keyboard.down('e'); for (let i = 0; i < 5; i++) { await A.bringToFront(); await A.waitForTimeout(300); await B.bringToFront(); await B.waitForTimeout(500); } await B.keyboard.up('e');
  await A.bringToFront(); await A.waitForTimeout(800);
  console.log('structs A', await A.evaluate(() => Game.match.fsl.map(s => s.type + (s.done ? '' : '*') + '@' + s.fac).join(',')), ' B', await B.evaluate(() => Game.match.fsl.map(s => s.type + (s.done ? '' : '*') + '@' + s.fac).join(',')));
  // client opens the table UI and crafts a claim
  await B.bringToFront(); await B.keyboard.down('e'); await B.waitForTimeout(700); await B.keyboard.up('e'); await A.bringToFront(); await A.waitForTimeout(500); await B.bringToFront(); await B.waitForTimeout(500);
  console.log('B panel', await B.evaluate(() => Game.match.facPanel && Game.match.facPanel.kind));
  const cl = await B.$('#modal [data-i="claim"]'); if (cl) await cl.click(); await A.bringToFront(); await A.waitForTimeout(800); await B.bringToFront(); await B.waitForTimeout(400);
  console.log('B claims (client view)', await B.evaluate(() => Game.match.player.claims), 'host view', await A.evaluate(() => Game.match.chars.find(c => c.name === 'Bravo').claims));
  await S(B, '1client');
  // night: sync of mobs + render on client
  await A.bringToFront(); await A.evaluate(() => { Game.match.fx.clock = FAC.DAY + FAC.DUSK + 5; }); await A.waitForTimeout(6000);
  console.log('night A', JSON.stringify(await info(A))); console.log('night B', JSON.stringify(await info(B)));
  await B.bringToFront(); await B.waitForTimeout(1500); await S(B, '2night');
  console.log(errs.slice(0, 12).join('\n') || 'NO ERRORS'); await b.close();
})();
