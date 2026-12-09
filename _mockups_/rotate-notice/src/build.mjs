// Build ../index.html：esbuild 打包 preview-entry.tsx（連 app 嘅真元件、CSS、字體、圖）入單一 html。
// Run: node src/build.mjs   (from _mockups_/rotate-notice)；esbuild 用 repo 根嘅 node_modules
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = dirname(fileURLToPath(import.meta.url));
const APP_FONTS = join(SRC, '../../../apps/player/src/assets/fonts');
const FONT_FACES = [
    ['RB Slab', 800, 'rokkitt-extrabold-latin1.woff2'],
    ['RB Slab Light', 300, 'rokkitt-light-latin1.woff2'],
];
import { existsSync, readdirSync } from 'node:fs';
/** repo 有幾個 import 大細楷同檔名唔同（macOS 冇事，Linux 搵唔到）：搵唔到就大細楷唔分搵一次 */
const EXTS = ['.ts', '.tsx', '.css', ''];
const caseInsensitive = {
    name: 'case-insensitive',
    setup(b) {
        b.onResolve({ filter: /^\./ }, (args) => {
            const base = join(args.resolveDir, args.path);
            const dir = dirname(base), name = base.slice(dir.length + 1);
            if (!existsSync(dir)) return undefined;
            const files = readdirSync(dir);
            const found = (match) => {
                for (const ext of EXTS) {
                    const hit = files.find((f) => match(f, name + ext));
                    if (hit && !(ext === '' && !/\.\w+$/.test(hit))) return { path: join(dir, hit) };
                }
                return undefined;
            };
            // 先要大細楷完全一樣（repo 有 shapes.ts 同 Shapes.tsx 並存），搵唔到先唔分大細楷
            return found((f, want) => f === want) ?? found((f, want) => f.toLowerCase() === want.toLowerCase());
        });

    },
};
const b64 = (path) => readFileSync(path).toString('base64');

const result = await build({
    entryPoints: [join(SRC, 'preview-entry.tsx')],
    bundle: true, write: false, outdir: join(SRC, '.out'), minify: true, format: 'iife', jsx: 'automatic',
    loader: { '.png': 'dataurl', '.woff2': 'dataurl', '.jpg': 'dataurl', '.svg': 'dataurl' },
    define: { ICON: JSON.stringify(`data:image/png;base64,${b64(join(SRC, 'app-icon.png'))}`), 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error', plugins: [caseInsensitive],
});
const js = result.outputFiles.find((f) => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
const css = result.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
const fonts = FONT_FACES.map(([f, w, file]) => `@font-face{font-family:'${f}';font-weight:100 900;src:local('ITC Lubalin Graph Std Book'),local('LubalinGraphStd-Book'),local('ITC Lubalin Graph Std'),url(data:font/woff2;base64,${b64(join(APP_FONTS, file))}) format('woff2')}`).join('\n');
const html = readFileSync(join(SRC, 'template.html'), 'utf8').replace('/*__FONTS__*/', () => fonts).replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
writeFileSync(join(SRC, '../index.html'), html);
console.log(`built index.html (${Math.round(html.length / 1024)} KB)`);
