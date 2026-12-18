const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.evaluate(() => { Game.mode = 'record'; document.querySelectorAll('#menu,#ui').forEach(e => e.style.display = 'none');
    window.REC = { m: new Match({ mode: 'quads', attract: true, seed: 4242 }) }; const m = REC.m;
    m.direct = function (dt) { this.dirT = (this.dirT || 0) - dt; if (this.dirT > 0 && this.focus && this.focus.alive && this.focus.state !== 'ship') return; this.dirT = 4.5; let best = null, bs = -1; for (const c of this.chars) { if (!c.alive || c.state === 'ship') continue; let s = (this.t - c.lastShot < 1.5 ? 6 : 0) + (c.state === 'fall' ? 3 : 0) + Math.random(); for (const o of this.chars) if (o.alive && o.team !== c.team && d2(o.x, o.y, c.x, c.y) < 150 * 150) s += 2; if (s > bs) { bs = s; best = c; } } if (best) this.focus = best; };
  });
  let n = 0; const dir = '/home/claude/rec/';
  async function grab(frames, skipBefore) {
    for (let k = 0; k < frames; k += 30) {
      const imgs = await p.evaluate(([cnt]) => { const m = REC.m, out = []; for (let i = 0; i < cnt; i++) { m.update(1 / 30); m.render(Game.g); out.push(Game.canvas.toDataURL('image/png').split(',')[1]); } return out; }, [Math.min(30, frames - k)]);
      for (const s of imgs) fs.writeFileSync(dir + String(n++).padStart(5, '0') + '.png', Buffer.from(s, 'base64'));
    }
  }
  // scene 1: dropship over the island + skydivers
  await p.evaluate(() => { const m = REC.m; for (let i = 0; i < 30 * 2; i++) m.update(1 / 30); });
  await grab(30 * 9);
  // scene 2+: fast-forward into the action, follow firefights
  for (const ff of [16, 10, 14]) {
    await p.evaluate(([ff]) => { const m = REC.m; for (let i = 0; i < 30 * ff; i++) m.update(1 / 30); m.dirT = 0; m.direct(0); m.cam.x = m.focus.x; m.cam.y = m.focus.y; }, [ff]);
    await grab(30 * 6);
  }
  console.log('frames', n, errs.slice(0, 3));
  await b.close();
})();
