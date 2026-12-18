const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage(); await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  const r = await p.evaluate(() => {
    Sound.muted = true; const m = new Match({ mode: 'duos', night: true, attract: true });
    const T = {}; const wrap = (o, k, n) => { const f = o[k]; o[k] = function () { const t = performance.now(); const r = f.apply(this, arguments); T[n] = (T[n] || 0) + performance.now() - t; return r; }; };
    wrap(BotAI, 'think', 'think'); wrap(BotAI, 'control', 'control'); wrap(BotAI, 'steer', 'steer'); const pf = m.I.path; const PC = {}; m.I.path = function () { const t = performance.now(); const r = pf.apply(this, arguments); const md = (window.__c && window.__c.ai.mode) || '?'; PC[md] = PC[md] || [0, 0]; PC[md][0]++; PC[md][1] += performance.now() - t; return r; }; const st = BotAI.steer; BotAI.steer = function (c) { window.__c = c; return st.apply(this, arguments); }; window.PC = PC; wrap(m, 'updateNight', 'night'); wrap(m, 'inBeam', 'inBeam'); wrap(BotAI, 'bestLoot', 'bestLoot'); wrap(m, 'update', 'update');
    while (m.t < 200 && m.teamsLeft > 1) m.update(1 / 30);
    for (const k in T) T[k] = Math.round(T[k]); for (const k in PC) PC[k][1] = Math.round(PC[k][1]); return { T, PC, frames: Math.round(m.t * 30) };
  });
  console.log(JSON.stringify(r)); await b.close();
})();
