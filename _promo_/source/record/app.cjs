// Shared: open the local production build under the real production origin (Worker CORS only allows it).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const DIST = process.env.RG_DIST || path.resolve(__dirname, '../../../apps/player/dist'); // RG_DIST: record another build (e.g. the laptop take)
const ORIGIN = 'https://rgram.vercel.app';
const FONT_PATH = '/promo-font/';
const FONT_FILE = process.env.RG_FONT_FILE; // commercial font: never in the repo; point at a local copy
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain', '.ico': 'image/x-icon' };

async function mount(ctx) {
  await ctx.route(`${ORIGIN}/**`, (route) => {
    let p = new URL(route.request().url()).pathname;
    if (p.startsWith(FONT_PATH) && FONT_FILE) return route.fulfill({ status: 200, body: fs.readFileSync(FONT_FILE), contentType: 'font/otf' });
    let f = path.join(DIST, p);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
    route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
  });
}
async function launch() { return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', ...(process.env.RG_FORCE_DSF ? [`--force-device-scale-factor=${process.env.RG_FORCE_DSF}`] : [])] }); }
module.exports = { mount, launch, ORIGIN };
