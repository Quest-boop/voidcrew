const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join('|'))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) errs.push('CE ' + m.text().slice(0, 300)); });
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  const tests = [['kills', 'Sunset pistols only one shot kills deathmatch first to 8 kills'], ['koth', 'Sniper king of the hill at sunset fast movement'], ['scav', 'collect gems in the rain with duos'], ['last', 'rocket chaos on a toxic island with infinite ammo and fast storm'], ['horde', 'zombie horde in a blizzard shotguns only 2 nights'], ['colony', 'build a colony in the snow easy monsters'], ['night', 'scary horror one monster hunting in the dark, neon'], ['road', 'drive a truck through a snowy road'], ['heist', 'rob a spaceship heist with infinite ammo'], ['sector', 'stealth sneaky city at sunset']];
  for (const [n, t] of tests) {
    await p.evaluate(t => { Game.toMenu && Game.toMenu(); const r = ModeAI.compose(t).recipe; Game.cmPlay(r); }, t);
    await p.waitForFunction(() => Game.match && Game.match.player && Game.mode === 'match', null, { timeout: 20000 });
    await p.waitForTimeout(1500);
    const info = await p.evaluate(() => { const m = Game.match; m.player.god = true; if (m.phase === 'ship') { for (const c of m.chars) if (c.state === 'ship') m.jump(c); }
      for (let i = 0; i < 60 * 40; i++) m.update(1 / 60);
      const cs = m.cs, guns = new Set(); for (const c of m.chars) for (const it of c.inv || []) if (it && it.kind === 'gun') guns.add(it.id);
      return { name: m.cm.name, base: m.cm.base, obj: m.cm.obj, players: m.chars.length, alive: m.chars.filter(c => c.alive).length, guns: [...guns].join(','), storm: m.storm && m.storm.state, scores: cs ? CustomMode.standings(m).slice(0, 3).map(x => x[1]).join('/') : '', target: cs && cs.target, zone: !!(cs && cs.zone), cores: cs ? cs.cores.length : 0, nobuild: !!FAC.NOBUILD, nights: FAC.NIGHTS, day: FAC.DAY, speed: m.cm.rules.speed || 1, respawned: m.chars.filter(c => c.spawnT).length, hud: document.getElementById('hudmode').textContent };
    });
    await p.waitForTimeout(1500); await p.screenshot({ path: `/home/claude/vis/cm_${n}.png` });
    console.log(n, JSON.stringify(info));
  }
  // play to the end of a kill race and check the results screen
  await p.evaluate(() => { Game.toMenu && Game.toMenu(); Game.cmPlay(ModeAI.compose('deathmatch first to 5 kills').recipe); });
  await p.waitForFunction(() => Game.match && Game.match.player && Game.mode === 'match'); await p.waitForTimeout(1000);
  await p.evaluate(() => { const m = Game.match; CustomMode.addScore(m, m.player.team, 5); }); await p.waitForTimeout(4500);
  console.log('end mode', await p.evaluate(() => Game.mode), await p.evaluate(() => (document.querySelector('#results') || {}).innerText.slice(0, 120).replace(/\n/g, ' | ')));
  await p.screenshot({ path: '/home/claude/vis/cm_end.png' });
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
