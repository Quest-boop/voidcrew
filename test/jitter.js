const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const night = process.argv[2] === 'night', mode = process.argv[3] || 'solos';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  const r = await p.evaluate(([night, mode]) => {
    Sound.muted = true; const m = new Match({ mode, night, attract: true });
    let flips = 0, fightSec = 0, modeSw = 0, stormIn = 0, stormSec = 0, moveFlips = 0, cards = 0, cardStorm = 0;
    const st = new Map();
    while (m.t < 260 && m.teamsLeft > 1) {
      m.update(1 / 30);
      for (const c of m.chars) {
        if (!c.alive || c.state !== 'ground' || !c.ai) continue; let s = st.get(c); if (!s) { s = { aim: c.aim, da: 0, mode: c.ai.mode, ins: false, mv: c.moveAng, mvd: 0 }; st.set(c, s); }
        const da = angDiff(s.aim, c.aim); if (Math.abs(da) > 0.02) { if (s.da && Math.sign(da) !== Math.sign(s.da) && Math.abs(da) > 0.25 && Math.abs(s.da) > 0.25) flips++; s.da = da; } s.aim = c.aim;
        if (c.moving) { const dm = angDiff(s.mv, c.moveAng); if (Math.abs(dm) > 2.4) moveFlips++; s.mv = c.moveAng; }
        if (c.ai.mode === 'fight') fightSec += 1 / 30;
        if (c.ai.mode !== s.mode) { modeSw++; s.mode = c.ai.mode; }
        const ins = m.storm.state !== 'idle' && m.inStorm(c.x, c.y); if (ins && !s.ins) stormIn++; if (ins) stormSec += 1 / 30; s.ins = ins;
        if (c.ai.mode === 'card' && c.ai.goal && m.inStorm(c.ai.goal.x, c.ai.goal.y)) cardStorm++;
      }
    }
    return { end: Math.round(m.t), aimFlips: flips, moveReversals: moveFlips, fightSec: Math.round(fightSec), modeSwitches: modeSw, stormEntries: stormIn, stormSec: Math.round(stormSec), cardGoalInStormTicks: cardStorm };
  }, [night, mode]);
  console.log(JSON.stringify(r)); console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
