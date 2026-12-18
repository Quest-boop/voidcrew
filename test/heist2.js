const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,4).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push('console: ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  const S = n => p.screenshot({ path: `/home/claude/vis/heist/${n}.png` });
  await p.evaluate(() => Game.startMatch('solos', { heist: true })); await p.waitForTimeout(1500);
  await p.waitForTimeout(1400); await S('20intro1'); 
  await p.evaluate(() => { const m = Game.match; m.heistBoard(m.I.spec.ports.find(q => !q.occupied)); m.hs.big = null; m.player.iframe = 9999; m.player.hp = 1e6; }); await p.waitForTimeout(1500);
  const tp = (x, y) => p.evaluate(([x, y]) => { const m = Game.match, c = m.player, q = m.freeSpot(x, y); c.x = q.x; c.y = q.y; m.cam.x = c.x; m.cam.y = c.y; }, [x, y]);
  const cells = await p.evaluate(() => { const m = Game.match, I = m.I; return I.spec.decks.slice(0, 3).map(D => D.cells.filter(c => c.kind !== 'hall').slice(0, 30).map(c => [I.tx(c.cx), I.tx(c.cy), c.type || c.kind])); });
  let n = 0;
  for (let d = 0; d < 3; d++) { const list = cells[d]; for (const i of [0, 3, 7, 11]) { const c = list[i % list.length]; await p.evaluate(dd => { Game.match.hs.deck = dd; }, d); await tp(c[0], c[1]); await p.waitForTimeout(700); await S(`21deck${d}_${i}_${c[2]}`); n++; } }
  // vault deck
  await p.evaluate(() => { const m = Game.match; m.hs.deck = 3; m.mobs = []; }); const sp = await p.evaluate(() => { const S = Game.match.I.spec; return { ped: [S.pedestal.x, S.pedestal.y], con: [S.vaultCon.x, S.vaultCon.y] }; });
  await tp(sp.con[0] - 140, sp.con[1] + 10); await p.waitForTimeout(800); await S('30security');
  await tp(sp.con[0], sp.con[1] + 20); await p.waitForTimeout(500); await p.evaluate(() => { const m = Game.match; m.hs.vault = true; m.mobs = []; }); await p.waitForTimeout(2200); await S('31vaultopen');
  await tp(sp.ped[0], sp.ped[1] + 40); await p.waitForTimeout(800); await S('32vault');
  await p.evaluate(() => { const m = Game.match; m.heistBossIntro(m.player); }); await p.waitForTimeout(400); await S('33bi_a'); await p.waitForTimeout(800); await S('34bi_b'); await p.waitForTimeout(1200); await S('35bi_c'); await p.waitForTimeout(1600); await S('36boss');
  for (let k = 0; k < 4; k++) { await p.waitForTimeout(2500); await S('37boss' + k); console.log(await p.evaluate(() => { const B = Game.match.wyrm; return B.st + ' ph' + B.phase + ' hp' + (B.hp|0) + ' ' + Game.match.hs.stage; })); }
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
