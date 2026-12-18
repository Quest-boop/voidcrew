const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.startMatch('solos', { heist: true })); await p.waitForFunction(() => Game.match && Game.match.hs);
  const fps = () => p.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(), worst = 0, last = t0; const f = () => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; n++; if (now - t0 < 3000) requestAnimationFrame(f); else r((n / 3).toFixed(1) + 'fps worst ' + worst.toFixed(0) + 'ms'); }; requestAnimationFrame(f); }));
  console.log('intro', await fps());
  await p.evaluate(() => { const m = Game.match; m.hs.stage = 'flight'; m.hs.t = 0; m.hs.pilot = m.player.id; }); console.log('flight', await fps());
  await p.evaluate(() => { const m = Game.match; m.heistBoard(m.I.spec.ports.find(q => !q.occupied)); m.player.iframe = 9999; setInterval(() => { m.player.hp = 100; m.player.knocked = false; }, 50); const S = m.I.spec; for (const G of S.groups.filter(g => g.deck === 0).slice(0, 4)) { for (let k = 0; k < 3; k++) m.heistSpawn(G.type, m.player.x + k * 20, m.player.y + 60); } });
  console.log('deck+mobs', await fps(), await p.evaluate(() => Game.match.mobs.length));
  await p.evaluate(() => { const m = Game.match, S = m.I.spec; m.hs.deck = 3; m.hs.vault = true; m.mobs = []; const q = m.freeSpot(S.pedestal.x, S.pedestal.y + 40); m.player.x = q.x; m.player.y = q.y; m.heistBossIntro(m.player); });
  await p.waitForTimeout(4500); console.log('boss', await fps());
  console.log(errs.slice(0, 5).join('\n') || 'NO ERRORS'); await b.close();
})();
