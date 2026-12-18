// flow: lifts need the crew, vault door, core steal → boss (killed quickly) → loot → escape → express lift → hangar → undock → win
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,4).join(' | ')));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  const S = n => p.screenshot({ path: `/home/claude/vis/heist/${n}.png` });
  await p.evaluate(() => Game.startMatch('solos', { heist: true })); await p.waitForFunction(() => Game.match && Game.match.hs, null, { timeout: 15000 }).catch(e => console.log('NOSTART', errs));
  const st = () => p.evaluate(() => { const m = Game.match; return JSON.stringify({ st: m.hs.stage, deck: m.hs.deck, core: m.hs.core, vault: m.hs.vault, wipes: m.hs.wipes, carry: m.player.carry, P: [m.player.x | 0, m.player.y | 0], mobs: m.mobs.length, over: m.over, mode: Game.mode }); });
  const tp = (x, y) => p.evaluate(([x, y]) => { const m = Game.match, c = m.player, q = m.freeSpot(x, y); c.x = q.x; c.y = q.y; }, [x, y]);
  const hold = async (ms) => { await p.keyboard.down('e'); await p.waitForTimeout(ms); await p.keyboard.up('e'); };
  await p.evaluate(() => { const m = Game.match; m.heistBoard(m.I.spec.ports.find(q => !q.occupied)); m.player.iframe = 9999; setInterval(() => { const P = Game.match && Game.match.player; if (P) { P.hp = 100; P.knocked = false; } }, 50); });
  for (let d = 0; d < 3; d++) {
    const L = await p.evaluate(dd => { const l = Game.match.I.liftOf(dd, true); return [l.x, l.y, l.con.x, l.con.y]; }, d);
    await tp(L[2], L[3] + 6); await p.waitForTimeout(200); await hold(1500); await p.waitForTimeout(1800); console.log('lift', d, await st());
  }
  await S('40deck3');
  const sp = await p.evaluate(() => { const S = Game.match.I.spec; return { ped: [S.pedestal.x, S.pedestal.y], con: [S.vaultCon.x, S.vaultCon.y], ex: [S.express.x, S.express.y], exc: S.express }; });
  await p.evaluate(() => { Game.match.mobs = []; });
  await tp(sp.con[0], sp.con[1] + 8); await hold(2700); await p.waitForTimeout(2200); console.log('vault', await st());
  await tp(sp.ped[0], sp.ped[1] + 18); await p.waitForTimeout(200); await hold(2600); await p.waitForTimeout(500); console.log('steal', await st());
  await p.waitForTimeout(4500); await p.evaluate(() => { const B = Game.match.wyrm; B.hp = 1; B.phase = 3; B.hurt(50, Game.match.player, 'weak'); });
  await p.waitForTimeout(3500); console.log('killed', await st()); await S('41loot');
  await tp(sp.ped[0], sp.ped[1] + 18); await hold(1200); await p.waitForTimeout(800); console.log('took', await st()); await S('42escape');
  await tp(sp.ex[0], sp.ex[1] - 4); await p.waitForTimeout(300); const lc = await p.evaluate(() => { const p = Game.match.I.props.find(p => p.express); return [p.x, p.y]; });
  await tp(lc[0], lc[1] + 10); await p.waitForTimeout(200); console.log('near', await p.evaluate(() => JSON.stringify(Game.match.player.near && Game.match.player.near.type)));
  await hold(1600); await p.waitForTimeout(2000); console.log('express', await st()); await S('43hangar');
  await p.waitForTimeout(3000); await S('44hangarfight'); console.log(await st());
  const port = await p.evaluate(() => { const m = Game.match, q = m.I.spec.ports[m.hs.port]; return [q.x, q.y]; });
  await p.evaluate(() => { Game.match.mobs = []; }); await tp(port[0], port[1]); await hold(1600); await p.waitForTimeout(1500); console.log('undock', await st()); await S('45outro');
  await p.waitForTimeout(5000); console.log('end', await st()); await S('46results');
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
