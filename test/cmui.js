const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [];
  for (const [w, h, mob] of [[1280, 720, false], [390, 844, true]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8766/?nosplash=1'); await p.waitForTimeout(1200);
    await p.evaluate(() => { Save.data.cmodes = []; Game.playFlow(); }); await p.waitForTimeout(500); await p.screenshot({ path: `/home/claude/vis/cmui_${w}_0.png` });
    await (mob ? p.tap('.cmbar') : p.click('.cmbar')); await p.waitForTimeout(400);
    await p.fill('#cmtext', 'zombie horde in a blizzard with shotguns, survive 3 nights with my friends, lots of zombies');
    await p.keyboard.press('Enter'); await p.waitForTimeout(2600); await p.screenshot({ path: `/home/claude/vis/cmui_${w}_1.png`, fullPage: false });
    await (mob ? p.tap('#modal [data-act="cinstall"]') : p.click('#modal [data-act="cinstall"]')); await p.waitForTimeout(500);
    console.log(w, 'installed', await p.evaluate(() => CustomMode.list().map(r => r.name).join(',')), 'typing B/E in box did not start game:', await p.evaluate(() => Game.mode));
    // share → import roundtrip
    await (mob ? p.tap('#modal [data-act="cshare"]') : p.click('#modal [data-act="cshare"]')); await p.waitForTimeout(300);
    const code = await p.inputValue('#cmcode'); await (mob ? p.tap('#modal [data-act="cimport"]') : p.click('#modal [data-act="cimport"]')); await p.waitForTimeout(400);
    console.log(w, 'code', code.slice(0, 20) + '…', 'now installed', await p.evaluate(() => CustomMode.list().length));
    await p.screenshot({ path: `/home/claude/vis/cmui_${w}_2.png` });
    await (mob ? p.tap('#modal [data-act="cplay"]') : p.click('#modal [data-act="cplay"]')); await p.waitForFunction(() => Game.mode === 'match' && Game.match && Game.match.player, null, { timeout: 20000 });
    await p.waitForTimeout(3000); await p.screenshot({ path: `/home/claude/vis/cmui_${w}_3.png` });
    console.log(w, 'playing', await p.evaluate(() => Game.match.cm.name + ' base=' + Game.match.cm.base + ' lastGame=' + Save.data.lastGame));
    await ctx.close();
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await b.close();
})();
