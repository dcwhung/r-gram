// Usage: node measure.cjs t1 t2 ... — prints each visible headline/sub/tagline: left, right (px) at that time
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto('file://' + path.resolve(__dirname, '../compose/index.html')); await p.evaluate(() => window.ready);
  for (const t of process.argv.slice(2).map(Number)) {
    await p.evaluate((x) => window.renderAt(x), t);
    const r = await p.evaluate(() => [...document.querySelectorAll('.headline, .sub, .tagline, .label')].filter((e) => e.offsetParent && e.getClientRects().length).map((e) => {
      const spans = [...e.querySelectorAll('span')]; const rs = (spans.length ? spans : [e]).map((s) => s.getBoundingClientRect()).filter((q) => q.width);
      const L = Math.min(...rs.map((q) => q.left)), R = Math.max(...rs.map((q) => q.right)), T = Math.min(...rs.map((q) => q.top)), B = Math.max(...rs.map((q) => q.bottom));
      return `${e.className.padEnd(14)} ${Math.round(L)}-${Math.round(R)} y${Math.round(T)}-${Math.round(B)} fs${getComputedStyle(e).fontSize} "${e.textContent.slice(0, 40)}"`;
    }));
    console.log('t=' + t); r.forEach((l) => console.log('  ' + l));
  }
  await b.close();
})();
