// Makes dist/voidcrew-royale-crazygames.zip — upload this to the CrazyGames developer portal.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const pub = path.join(__dirname, 'public'), dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
const zip = path.join(dist, 'voidcrew-royale-crazygames.zip'); try { fs.unlinkSync(zip); } catch (e) { }
execSync(`cd "${pub}" && zip -r -q "${zip}" index.html style.css js media`);
console.log('Built', path.relative(__dirname, zip), (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');

// Also: one self-contained .html file (styles, code and the menu video inside) — send it to friends,
// everyone opens it in their browser and plays online together, exactly like the Stickman Royale file.
{
  let html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
  html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + fs.readFileSync(path.join(pub, 'style.css'), 'utf8') + '\n</style>');
  html = html.replace(/<script src="js\/([a-z0-9]+)\.js"><\/script>/g, (_, n) => '<script>\n' + fs.readFileSync(path.join(pub, 'js', n + '.js'), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>');
  const vid = path.join(pub, 'media', 'menu-bg.mp4');
  if (fs.existsSync(vid)) html = html.replace('src="media/menu-bg.mp4"', 'src="data:video/mp4;base64,' + fs.readFileSync(vid).toString('base64') + '"');
  const out = path.join(dist, 'VOIDCREW-ROYALE.html'); fs.writeFileSync(out, html);
  console.log('Built', path.relative(__dirname, out), (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
}
