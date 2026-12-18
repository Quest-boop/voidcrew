const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const mode = process.argv[2] || 'solos', runs = +(process.argv[3] || 3);
  const all = await p.evaluate(([mode, runs]) => {
    Game.mode = 'x'; const res = [];
    for (let r = 0; r < runs; r++) {
      const m = new Match({ mode, attract: true, seed: 900 + r * 17 });
      const S = { kills: {}, killDist: [], deaths: { gun: 0, storm: 0, 'bled out': 0, boom: 0 }, firstGun: [], stuck: 0, stuckModes: {}, inPit: 0, surv: [], dmgGun: {}, shots: {}, hits: {}, unarmedDeaths: 0, healUses: 0, revives: 0, reboots: 0, podsOpened: 0, end: 0, lootLeft: 0, landSpread: [] };
      const oe = m.eliminate.bind(m); m.eliminate = (t, src, kind) => { if (t.alive) { S.deaths[kind] = (S.deaths[kind] || 0) + 1; const k = src && src !== t ? src : null; if (k) { const it = m.held(k); const g = it && it.kind === 'gun' ? it.id : kind; S.kills[g] = (S.kills[g] || 0) + 1; S.killDist.push(Math.round(Math.hypot(k.x - t.x, k.y - t.y))); } if (!t.inv.some(x => x && x.kind === 'gun')) S.unarmedDeaths++; } return oe(t, src, kind); };
      const od = m.damage.bind(m); m.damage = (t, amt, src, kind, a, kn) => { const d = od(t, amt, src, kind, a, kn); if (src && kind === 'gun') { const it = m.held(src); if (it && it.kind === 'gun') { S.dmgGun[it.id] = (S.dmgGun[it.id] || 0) + d; S.hits[it.id] = (S.hits[it.id] || 0) + 1; } } return d; };
      const of = m.fire.bind(m); m.fire = (c, it, pr) => { const before = it.mag; of(c, it, pr); if (it.mag < before) S.shots[it.id] = (S.shots[it.id] || 0) + GUNS[it.id].count; };
      const ofh = m.finishHeal.bind(m); m.finishHeal = c => { S.healUses++; return ofh(c); };
      const orb = m.reboot.bind(m); m.reboot = (c, st) => { S.reboots++; return orb(c, st); };
      const oop = m.openPod.bind(m); m.openPod = (pd, by) => { S.podsOpened++; return oop(pd, by); };
      const last = new Map(); const gotGun = new Set();
      for (let i = 0; i < 60 * 900 && m.teamsLeft > 1; i++) {
        m.update(1 / 60);
        if (i % 30 === 0) {
          for (const c of m.chars) {
            if (!c.alive || c.state !== 'ground') continue;
            if (!gotGun.has(c) && c.inv.some(x => x && x.kind === 'gun')) { gotGun.add(c); S.firstGun.push(Math.round(m.t - (c.landT || 0))); }
            const L = last.get(c); if (L && Math.hypot(L.x - c.x, L.y - c.y) < 2 && c.ai && !['idle', 'hold', 'heal', 'fight', 'revive', 'reboot', 'pod', 'crawl'].includes(c.ai.mode) && c.ai.goal) { L.n++; if (L.n === 10) { S.stuck++; S.stuckModes[c.ai.mode] = (S.stuckModes[c.ai.mode] || 0) + 1; } } else last.set(c, { x: c.x, y: c.y, n: 0 });
          }
        }
        if (i % (60 * 30) === 0) S.surv.push(m.aliveCount);
        for (const c of m.chars) if (c.state === 'ground' && !c.landT) c.landT = m.t;
      }
      for (const t of m.teams) for (const c of t.members) if (c.state === 'ground' || c.state === 'dead') {}
      S.end = Math.round(m.t); S.revives = 0; S.lootLeft = m.loot.filter(l => !l.taken).length;
      S.killDistMedian = S.killDist.sort((a, b) => a - b)[S.killDist.length >> 1]; delete S.killDist;
      S.firstGunMedian = S.firstGun.sort((a, b) => a - b)[S.firstGun.length >> 1]; S.noGunEver = 40 - S.firstGun.length; delete S.firstGun;
      S.acc = {}; for (const k in S.shots) S.acc[k] = ((S.hits[k] || 0) / S.shots[k]).toFixed(2);
      for (const k in S.dmgGun) S.dmgGun[k] = Math.round(S.dmgGun[k]); delete S.hits;
      res.push(S);
    }
    return res;
  }, [mode, runs]);
  for (const r of all) console.log(JSON.stringify(r));
  console.log(errs.slice(0, 3).join('\n') || 'NO ERRORS'); await b.close();
})();
