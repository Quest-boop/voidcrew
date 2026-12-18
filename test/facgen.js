const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 900, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.route(/sdk\.crazygames|fonts\.g|menu-bg|peerjs|jsdelivr|workers\.dev|google/, r => r.abort());
  await p.goto('http://localhost:8766/', { waitUntil: 'load' }); await p.waitForTimeout(800);
  for (const seed of [123, 98765, 4242]) {
    const r = await p.evaluate(seed => { window.FSTRUCT = window.FSTRUCT || {}; const t0 = performance.now(); const W = new FacWorld(seed); const t1 = performance.now(); const cnt = {}; for (const n of W.nodes) cnt[n.type + (n.variant ? ':' + n.variant : '')] = (cnt[n.type + (n.variant ? ':' + n.variant : '')] || 0) + 1; const c = document.createElement('canvas'); c.width = 720; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(W.mini, 0, 0, 720, 720); for (const cv of W.caves) { g.strokeStyle = '#ff3a3a'; g.strokeRect(cv.ent.x / 16 * 3 - 4, cv.ent.y / 16 * 3 - 4, 8, 8); } let walk = 0; for (let i = 0; i < W.N * W.N; i++) if (W.walkT(i % W.N, (i / W.N) | 0)) walk++;
      // connectivity check
      const N = W.N, seen = new Uint8Array(N * N), st = W.nearestWalk(W.tx(N >> 1), W.tx(N >> 1)), s0 = Math.floor(st.y / 16) * N + Math.floor(st.x / 16), q = [s0]; seen[s0] = 1; let n = 1; while (q.length) { const i = q.pop(), x = i % N, y = (i / N) | 0; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + ox, yy = y + oy; if (!W.in(xx, yy)) continue; const j = yy * N + xx; if (seen[j] || !W.walkT(xx, yy)) continue; seen[j] = 1; n++; q.push(j); } }
      return { ms: (t1 - t0) | 0, nodes: W.nodes.length, cnt, caves: W.caves.length, walk, reached: n, png: c.toDataURL() }; }, seed);
    require('fs').writeFileSync(`/home/claude/vis/fac/map_${seed}.png`, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; console.log(seed, JSON.stringify(r));
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
