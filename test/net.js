const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const game = process.argv[2] || 'br', mode = process.argv[3] || 'duos';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1100, height: 640 } });
  const errs = []; const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push(n + ' console: ' + m.text().slice(0, 300)); }); await p.route(/sdk\.crazygames|fonts\.g|menu-bg|jsdelivr|workers\.dev/, r => r.abort()); await p.goto('http://localhost:8766/?net=local', { waitUntil: 'load' }); return p; };
  const A = await mk('A'); await A.evaluate(() => { Save.data.name = 'Alpha'; }); await A.waitForTimeout(800); const B = await mk('B'); await B.evaluate(() => { Save.data.name = 'Bravo'; Party.rename(); }); const C = await mk('C'); await C.evaluate(() => { Save.data.name = 'Charlie'; Party.rename(); });
  await A.waitForTimeout(4500);
  const st = async p => p.evaluate(() => ({ code: Party.code, status: Party.status, list: Party.list.map(e => e.name), count: document.getElementById('onlinecount').textContent, members: Party.members.map(m => m.name) }));
  console.log('A', JSON.stringify(await st(A))); console.log('B', JSON.stringify(await st(B)));
  await A.click('[data-act=party]'); await A.waitForTimeout(400); await A.screenshot({ path: '/home/claude/vis/net/a_panel.png' });
  const bcode = (await st(B)).code, ccode = (await st(C)).code;
  await A.evaluate(c => Party.invite(c), bcode); await A.evaluate(c => Party.invite(c), ccode); await A.waitForTimeout(2000);
  await B.screenshot({ path: '/home/claude/vis/net/b_invite.png' });
  await B.evaluate(() => Party.accept(Party.invites[0].code)); await C.evaluate(() => Party.accept(Party.invites[0].code)); await A.waitForTimeout(1800);
  console.log('A party', JSON.stringify((await st(A)).members), 'B party', JSON.stringify((await st(B)).members));
  await A.screenshot({ path: '/home/claude/vis/net/a_panel2.png' });
  await A.evaluate(([g, m]) => { Game.closeModal(); Save.data.lastGame = g; Game.launch(m, { night: g === 'night', sector: g === 'sector' }); }, [game, mode]);
  await A.waitForTimeout(3000);
  const info = p => p.evaluate(() => { const m = Game.match; if (!m) return 'no match ' + Game.mode; const P = m.player; return { role: Net.role, t: Math.round(m.t), me: P.name, st: P.state, x: Math.round(P.x), y: Math.round(P.y), hp: P.hp, team: P.team.id, mates: P.team.members.map(c => c.name + (c.remote ? '(R)' : c.isPlayer ? '(me)' : '')), alive: m.aliveCount, inv: P.inv.map(i => i && i.id).join(','), loot: m.loot.filter(i => !i.taken).length, mon: m.monster ? m.monster.state : '-' }; });
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  const LA = await A.evaluate(() => Game.match.loot.map(i => i.uid + ':' + i.kind + ':' + (i.id || '') + ':' + Math.round(i.x) + ':' + (i.taken ? 'T' : ''))); const LB = await B.evaluate(() => Game.match.loot.map(i => i.uid + ':' + i.kind + ':' + (i.id || '') + ':' + Math.round(i.x) + ':' + (i.taken ? 'T' : '')));
  console.log('init loot A', LA.length, 'B', LB.length, 'first diff', LA.findIndex((v, i) => v !== LB[i]), LA[LA.findIndex((v, i) => v !== LB[i])], LB[LA.findIndex((v, i) => v !== LB[i])]);
  // everyone jumps (sector starts on the ground)
  for (const p of [A, B, C]) { await p.bringToFront(); await p.keyboard.press('Space'); }
  await A.waitForTimeout(6000);
  // B walks right for 2s and should arrive on host too
  await B.bringToFront(); await B.keyboard.down('d'); await B.waitForTimeout(2000); await B.keyboard.up('d');
  await A.waitForTimeout(500);
  const bpos = await B.evaluate(() => { const P = Game.match.player; return [Math.round(P.x), Math.round(P.y), P.state, P.id]; });
  const onA = await A.evaluate(id => { const c = Game.match.chars.find(x => x.id === id); return [Math.round(c.x), Math.round(c.y), c.state, c.name, c.remote]; }, bpos[3]);
  console.log('B self', JSON.stringify(bpos), 'B on host', JSON.stringify(onA));
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B))); console.log('C', JSON.stringify(await info(C)));
  await A.screenshot({ path: '/home/claude/vis/net/a_game.png' }); await B.screenshot({ path: '/home/claude/vis/net/b_game.png' });
  // fast-forward the host to see loot/kill sync
  await A.waitForTimeout(15000);
  console.log('A', JSON.stringify(await info(A))); console.log('B', JSON.stringify(await info(B)));
  await B.screenshot({ path: '/home/claude/vis/net/b_game2.png' });
  const ua = await A.evaluate(() => Game.match.loot.filter(i => !i.taken).map(i => i.uid)); const ub = await B.evaluate(() => Game.match.loot.filter(i => !i.taken).map(i => i.uid + ':' + i.kind + ':' + Math.round(i.x) + ':' + Math.round(i.y)));
  const sa = new Set(ua); console.log('only on B', ub.filter(u => !sa.has(+u.split(':')[0])).join(' ')); const sb = new Set(ub.map(u => +u.split(':')[0])); console.log('only on A', ua.filter(u => !sb.has(u)).join(' '));
  console.log('A max uid', await A.evaluate(() => Math.max(...Game.match.loot.map(i => i.uid))), 'B max uid', await B.evaluate(() => Math.max(...Game.match.loot.map(i => i.uid))));
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
