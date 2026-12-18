// drives the whole road with an autopilot to measure trip time, catch errors, and take screenshots along the way
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const SHOTS = process.argv[2] !== 'noshots';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n').slice(1,3).join(' | '))); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load')) errs.push('console: ' + m.text()); });
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1200);
  await p.evaluate(() => { Save.data.lastGame = 'road'; Game.launch('solos', { road: true }); }); await p.waitForTimeout(2500);
  const S = async n => { if (!SHOTS) return; await p.waitForTimeout(250); await p.screenshot({ path: `/home/claude/vis/road2/${n}.png` }); };
  await p.evaluate(() => {
    const m = Game.match; window.M = m; m.rs.t = 99; m.update(1 / 30);
    window.auto = (M) => { const T = M.truck; const ahead = 90 + Math.abs(T.vf) * 0.55; const tx = Math.floor((T.x + ahead) / TS); let c = M.I.roadC[Math.min(tx, M.I.W - 1)]; if (isNaN(c)) c = RD.MID; const want = Math.atan2(c * TS - T.y, ahead); const da = angDiff(T.a, want); const curv = Math.abs(da); return { t: curv > 0.6 ? 0.4 : 1, s: clamp(da * 3, -1, 1), h: 0 }; };
    RoadCtl.read = (c, M) => ({ drive: window.pilot ? auto(M) : { t: 0, s: 0, h: 0 }, aim: M.truck.a });
    window.ff = (secs, stop) => { const end = M.t + secs; let n = 0; const t0 = performance.now(); while (M.t < end && !M.over && !(stop && stop())) { M.update(1 / 30); n++; if (n % 3 === 0) { M.render(Game.g); } } return (performance.now() - t0) / n; };
  });
  // wheels: carry each to its hub
  await S('10garage');
  const rep = await p.evaluate(() => { const T = M.truck, P = M.player; for (let i = 0; i < 4; i++) { const w = M.wheelsLoose.find(w => !w.taken); P.x = w.x; P.y = w.y + 6; M.roadComplete(P, { type: 'wheel', p: w }); ff(0.2); const h = T.hubPos(i); P.x = h.x; P.y = h.y; if (i === 1) window.carryShot = 1; M.roadComplete(P, { type: 'hub', p: i }); } ff(3); return M.rs.stage + ' ready ' + T.ready; });
  console.log('repair ->', rep); await S('11patched');
  await p.evaluate(() => { const P = M.player; M.roadSeat(P, 'drive'); P.hp = 1e6; window.pilot = 1; ff(4); });
  await S('12leaving');
  const t0 = await p.evaluate(() => M.t);
  const marks = [[700, 'fork1'], [1660, 'depot1'], [3000, 'rust'], [5200, 'lake'], [6500, 'woods'], [7600, 'neon'], [10200, 'tunnel'], [11200, 'pass']]; let mi = 0;
  let last = 0, stuckN = 0, frameMs = [];
  for (let k = 0; k < 400; k++) {
    const r = await p.evaluate(() => { const ms = ff(8, () => M.rs.stage !== 'drive' && M.rs.stage !== 'go'); const T = M.truck; T.energy = Math.max(T.energy, 30); T.hp = Math.max(T.hp, 50); T.broken = false; M.player.hp = 1e6; M.player.knocked = false; if (M.player.seat !== 'drive') { if (M.truck.seats.drive) M.truck.seats.drive.seat = null; M.truck.seats.drive = null; M.player.seat = null; M.player.air = null; M.roadSeat(M.player, 'drive'); } return { x: T.x / TS, y: T.y / TS, t: M.t, st: M.rs.stage, ms, mobs: M.mobs.length, boss: M.boss ? M.boss.st : '', cd: M.rs.cdOn, sp: Math.round(T.vf), e: Math.round(T.energy), hp: Math.round(T.hp), wipes: M.rs.wipes, chunks: M.I.chunks.size }; });
    frameMs.push(r.ms);
    if (k % 8 === 0 || r.boss || r.cd) console.log(JSON.stringify(r));
    while (mi < marks.length && r.x > marks[mi][0]) { await S('2' + mi + '_' + marks[mi][1]); mi++; }
    if (r.cd && !globalThis.cdShot) { globalThis.cdShot = 1; await S('30_hescoming'); }
    if (r.boss === 'chase' && !globalThis.bossShot) { globalThis.bossShot = 1; await S('31_boss'); }
    if (Math.abs(r.x - last) < 3) { stuckN++; if (stuckN > 2) { console.log('STUCK at', r.x.toFixed(0), r.y.toFixed(1)); await S('99_stuck_' + Math.round(r.x)); await p.evaluate(() => { const T = M.truck; const tx = Math.floor(T.x / TS) + 12; T.x = tx * TS; T.y = M.I.roadC[tx] * TS; T.a = 0; T.vx = T.vy = 0; }); stuckN = 0; } } else stuckN = 0;
    last = r.x; if (r.st !== 'drive' && r.st !== 'go') { console.log('stage', r.st, 'drive time', ((r.t - t0) / 60).toFixed(2), 'min'); break; }
  }
  await S('40_arrive');
  console.log('avg ms per sim step (incl. render every 3rd):', (frameMs.reduce((a, b) => a + b, 0) / frameMs.length).toFixed(2), 'max', Math.max(...frameMs).toFixed(2));
  const end = await p.evaluate(() => { const P = M.player; M.roadUnseat(P); const d = M.I.spec.gdoor; P.x = d.x; P.y = d.y + 14; ff(0.5); M.roadComplete(P, { type: 'knock' }); ff(3); return M.rs.stage; });
  await S('41_grandma'); console.log('end stage', end);
  await p.evaluate(() => ff(7)); await p.waitForTimeout(1500); await S('42_results');
  console.log(errs.slice(0, 10).join('\n') || 'NO ERRORS'); await b.close();
})();
