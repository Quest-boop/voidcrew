const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + e.stack));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => {
    Game.mode = 'x'; document.querySelectorAll('#menu,#ui,#bgvid').forEach(e => e.style.display = 'none');
    const c = document.createElement('canvas'); c.width = 320; c.height = 120; c.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:480px;image-rendering:pixelated;z-index:999;background:#3b3466'; document.body.appendChild(c);
    const g = c.getContext('2d'); g.fillStyle = '#3b3466'; g.fillRect(0, 0, 320, 120);
    const look = lookFromEq(Save.data.eq), look2 = { skin: COS.s_void, pack: COS.p_rocket, wrap: COS.w_gold }, look3 = { skin: COS.s_rex, pack: COS.p_wings, wrap: COS.w_neon };
    const poses = [
      ['idle R', { look, aim: 0.2, gun: 'rifle', t: 0.3 }], ['aim L', { look, aim: Math.PI - 0.3, gun: 'rifle', t: 0.3 }], ['aim down', { look, aim: 1.4, gun: 'scatter', t: 0.3 }], ['aim up', { look, aim: -1.5, gun: 'rifle', t: 0.3 }],
      ['walk a', { look: look2, aim: 0.3, gun: 'smg', moving: true, moveAng: 0, phase: 1.2, t: 1 }], ['walk b', { look: look2, aim: 0.3, gun: 'smg', moving: true, moveAng: 0, phase: 4.3, t: 1 }],
      ['reload', { look: look3, aim: 0.2, gun: 'rifle', reload: 0.5, t: 1 }], ['heal', { look: look3, aim: 0.2, gun: null, using: 0.6, useCol: '#7af4ff', t: 1 }],
      ['unarmed a', { look, aim: 0.3, moving: true, moveAng: 0, phase: 1.3, t: 1 }], ['unarmed b', { look, aim: 0.3, moving: true, moveAng: 0, phase: 4.4, t: 1 }],
      ['pistol', { look: look2, aim: -0.4, gun: 'pistol', t: 1 }], ['lance ads', { look: { skin: COS.s_star, pack: COS.p_orb, wrap: COS.w_void }, aim: 0.1, gun: 'lance', ads: true, t: 1 }],
      ['fall', { look: look3, aim: 0.5, fall: true, moving: true, t: 1 }], ['knocked', { look, knocked: true, moving: true, t: 1.1 }], ['shroom', { look: { skin: COS.s_shroom, pack: COS.p_dish, wrap: COS.w_candy }, aim: 0.9, gun: 'launcher', t: 1 }]
    ];
    poses.forEach(([n, o], i) => { const x = 14 + (i % 8) * 38, y = 30 + Math.floor(i / 8) * 55; drawAstronaut(g, x, y, Object.assign({ phase: 0, recoil: 0, flash: 0 }, o)); g.fillStyle = '#fff'; g.font = '6px monospace'; g.fillText(n, x - 12, y + 9); });
  });
  await p.screenshot({ path: '/home/claude/shots/poses.png', clip: { x: 0, y: 0, width: 1280, height: 480 } });
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
