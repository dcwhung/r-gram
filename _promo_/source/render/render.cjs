// Usage: node render.cjs <outDir> [fps] [times...]  — no times = full sequence at fps.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const PAGE = 'file://' + path.resolve(__dirname, '../compose/index.html');
const JPEG_QUALITY = 95;
(async () => {
  const [out, fpsArg, ...times] = process.argv.slice(2);
  const fps = Number(fpsArg || 60);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto(PAGE); await p.evaluate(() => window.ready);
  const list = times.length ? times.map(Number) : Array.from({ length: Math.round((await p.evaluate(() => window.DURATION)) * fps) }, (_, i) => i / fps);
  for (let i = 0; i < list.length; i++) {
    await p.evaluate((t) => window.renderAt(t), list[i]);
    const name = times.length ? `t${list[i].toFixed(2)}.jpg` : `${String(i).padStart(5, '0')}.jpg`;
    await p.screenshot({ path: path.join(out, name), type: 'jpeg', quality: JPEG_QUALITY });
    if (!times.length && i % 300 === 0) console.log('frame', i);
  }
  await b.close();
})();
