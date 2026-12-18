// autopilot "perfect" boss fight: bait charges into pillars, shoot sacs, seal vents. Measures the time to kill.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const N = +(process.argv[2] || 1);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,4).join(' | ')));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => Game.startMatch('solos', { heist: true })); await p.waitForTimeout(1600);
  const res = await p.evaluate(async (N) => {
    const m = Game.match, S = m.I.spec, P = m.player; m.heistBoard(S.ports.find(q => !q.occupied)); m.hs.big = null; m.hs.deck = 3; m.hs.vault = true; m.mobs = [];
    const q = m.freeSpot(S.pedestal.x, S.pedestal.y + 40); P.x = q.x; P.y = q.y; P.ammo.med = 9999; P.ammo.light = 9999;
    m.heistBossIntro(P); if (N > 1) { m.wyrm.max = Math.round(WYRM.hp * (0.6 + 0.4 * N)); m.wyrm.hp = m.wyrm.max; }
    const log = []; let lastPh = 1, sealing = null; const t0 = m.t; let hits = 0;
    const orig = HeistCtl.read; HeistCtl.read = function (c, M, dt) {
      const B = M.wyrm; if (!B || M.hs.stage !== 'boss') return { aim: c.aim };
      c.iframe = 99; c.hp = 100; const k = { mx: 0, my: 0, fire: false, use: false };
      const it = M.held(c); if (it && it.kind === 'gun' && it.mag === 0) k.reload = true;
      let goal = null;
      if (B.phase === 2 && !B.exposed && B.st !== 'stun') { const v = S.vents.find(v => !v.main && !v.sealed); if (v) { goal = { x: v.con.x, y: v.con.y + 12 }; if (d2(c.x, c.y, goal.x, goal.y) < 14 * 14) { k.use = true; k.usePressed = !c.act; } } }
      if (!goal && !B.hidden && (B.phase !== 2 || B.st === 'stun' || B.exposed)) {
        // stand behind the nearest standing pillar from the wyrm
        const pils = S.pillars.filter(p => p.hp > 0);
        if (pils.length && B.st !== 'stun' && B.st !== 'dying') { const pl = pils.reduce((a, b) => d2(a.x, a.y, c.x, c.y) < d2(b.x, b.y, c.x, c.y) ? a : b); const a = Math.atan2(pl.y - B.y, pl.x - B.x); goal = { x: pl.x + Math.cos(a) * 26, y: pl.y + Math.sin(a) * 22 }; }
        else goal = { x: B.x + 70, y: B.y + 30 };
      }
      if (goal) { const dx = goal.x - c.x, dy = goal.y - c.y, d = Math.hypot(dx, dy); if (d > 6) { k.mx = dx / d; k.my = dy / d; k.sprint = d > 60; } }
      if (!B.hidden && B.st !== 'dead' && !k.use) { const weak = (B.exposed || B.st === 'stun'); const s = weak ? WYRM.weak.map(i => B.segs[i]).reduce((a, b) => d2(a.x, a.y, c.x, c.y) < d2(b.x, b.y, c.x, c.y) ? a : b) : B.segs[1]; k.aim = Math.atan2(s.y - WYRM.H - (c.y - 8), s.x - c.x); k.fire = true; k.firePressed = true; } else k.aim = c.aim;
      return k;
    };
    while (m.t - t0 < 240) { await new Promise(r => setTimeout(r, 250)); const B = m.wyrm; if (!B) break; if (B.phase !== lastPh) { log.push(`P${B.phase} at ${(m.t - t0).toFixed(1)}s`); lastPh = B.phase; } if (B.st === 'dead' || B.st === 'dying' || m.hs.stage === 'loot') { log.push(`dead at ${(m.t - t0).toFixed(1)}s`); break; } }
    HeistCtl.read = orig; const B = m.wyrm; return { log, hp: B ? (B.hp | 0) + '/' + B.max : '-', st: B && B.st, stuns: B && B.pillarStuns, pil: S.pillars.filter(p => p.hp > 0).length, sealed: S.vents.filter(v => v.sealed).length };
  }, N);
  console.log(JSON.stringify(res)); console.log(errs.slice(0, 6).join('\n') || 'NO ERRORS'); await b.close();
})();
