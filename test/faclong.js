const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n')));
  await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
  await p.evaluate(() => { Game.launch('solos', { fac: true, seed: 31337 }); });
  await p.waitForFunction(() => Game.match && Game.match.player);
  const rep = () => p.evaluate(() => { const m = Game.match, out = { clock: Math.round(m.fx.clock), night: m.fx.night, on: m.fx.nightOn, stage: m.fx.stage, mobs: m.mobs.length, alive: m.chars.filter(c => c.alive).length, dead: m.chars.filter(c => !c.alive).length, teams: [] };
    for (const T of m.teams) { if (!T.members.length) continue; const col = T.colony && m.fsById.get(T.colony); const st = m.fsl.filter(s => s.fac === T.id && s.done); const cnt = {}; for (const s of st) cnt[s.type] = (cnt[s.type] || 0) + 1; out.teams.push(`${T.name}[${T.members.length}${T.members.some(c => c.isPlayer) ? 'P' : ''}] lv${col ? col.lvl : 0} ${Object.entries(cnt).map(([k, v]) => k + v).join(' ')} st:${T.members.map(c => c.brain ? c.brain.st + (c.brain.job ? ':' + c.brain.job.type : '') : '').join('/')}`); }
    return out; });
  const t0 = Date.now(); let last = 0;
  for (let k = 0; k < 400; k++) {
    const r = await p.evaluate(() => { const m = Game.match; const a = performance.now(); for (let i = 0; i < 600; i++) { if (m.fx.stage === 'end') break; m.update(1 / 60); } return { ms: performance.now() - a, end: m.fx.stage === 'end' }; });
    if (r.ms / 600 > last) last = r.ms / 600;
    if (k % 25 === 0 || r.end) { const o = await rep(); console.log(`--- t=${o.clock} night ${o.night}${o.on ? ' (NIGHT)' : ''} mobs ${o.mobs} alive ${o.alive} dead ${o.dead} ms/tick ${(r.ms / 600).toFixed(2)}`); console.log(o.teams.join('\n')); if (errs.length) { console.log(errs.slice(0, 6).join('\n')); errs.length = 0; } }
    if (r.end) break;
    if (k === 60 || k === 130) { await p.evaluate(() => { const m = Game.match, T = m.teams.find(T => T.colony && !T.members.some(c => c.isPlayer)); if (T) { const f = m.fsById.get(T.colony); m.player.x = f.x; m.player.y = f.y + 40; } }); await p.evaluate(() => Game.match.render && Game.loopOnce && Game.loopOnce()); await p.waitForTimeout(400); await p.screenshot({ path: `/home/claude/vis/fac/long_${k}.png` }); }
  }
  console.log('worst ms/tick', last.toFixed(2), 'wall', Date.now() - t0);
  await p.evaluate(() => { const m = Game.match; m.player.god = false; });
  console.log(errs.slice(0, 10).join('\n'));
  await b.close();
})();
