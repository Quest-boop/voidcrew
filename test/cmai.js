const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  const prompts = ['Zombie horde in a blizzard, shotguns only, 3 nights', 'Sniper king of the hill at sunset', 'Neon deathmatch, fast movement, first to 20 kills', 'Blood moon survival with friends, no building, huge waves', 'Rocket chaos on a toxic island with infinite ammo', 'Build a colony in the snow, easy monsters',
    'i want a game where u collect gems in the rain with duos and no storm', 'scary horror game with one monster hunting you in the dark', 'drive a truck through a snowy road', 'rob a spaceship heist', 'pistols only one shot kills cowboy western sunset', 'zombeis at nite with dogs, lots of zombies, 5 nights', 'chill casual game with no bots called Sunday Funday', 'asdf qwerty', 'squads team deathmatch 30 kills 10 minutes in a volcano', 'stealth sneaky mission in the city'];
  const out = await p.evaluate(ps => ps.map(t => { const r = ModeAI.compose(t); const x = r.recipe; return `${t}\n   → ${x.name} | ${x.base}${x.obj ? '/' + x.obj : ''} theme=${x.theme} guns=${x.guns} mobs=${x.mobs} team=${x.team} bots=${x.bots}${x.botCount !== undefined ? '(' + x.botCount + ')' : ''} skill=${x.skill} rules=${JSON.stringify(x.rules)}${x.target ? ' target=' + x.target : ''}${x.minutes ? ' min=' + x.minutes : ''}${x.nights ? ' nights=' + x.nights : ''} unknown=${r.unknown.join(',')}`; }), prompts);
  console.log(out.join('\n'));
  console.log('share roundtrip', await p.evaluate(() => { const r = ModeAI.compose('neon deathmatch').recipe; const c = CustomMode.code(r); const d = CustomMode.decode(c); return c.length + ' ' + (d && d.name === r.name && d.base === r.base) + ' bad:' + CustomMode.decode('VC-garbage!!') + ' evil:' + JSON.stringify(CustomMode.decode(CustomMode.code({ base: '<script>', name: '<img onerror=x>', rules: { speed: 999 } })).name); }));
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
