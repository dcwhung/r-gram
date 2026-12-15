/*
 * 測試瀏覽器嘅系統字體（e2e/fonts.conf，經 FONTCONFIG_FILE 傳畀 Chromium）。
 * fonts.conf 寫錯（例如 XML 註解入面有兩個連住嘅減號）fontconfig 唔會令 Chromium 開唔到，淨係靜靜雞用返
 * 部機全部字體：截圖喺每部機都唔同（review C-007 嘅真正原因）。所以 globalSetup 先用 fc-list 驗一次。
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const FONTCONFIG_FILE = fileURLToPath(new URL('../fonts.conf', import.meta.url));

/** fonts.conf 淨係俾佢見到呢個檔（WenQuanYi Zen Hei 嘅 .ttc） */
const ONLY_FONT_FILE = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc';

/** fc-list 嘅輸出：每行一隻字體，`<檔案>: <名>:style=…` */
const listFonts = () =>
    execFileSync('fc-list', {
        env: { ...process.env, FONTCONFIG_FILE },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
    });

/** 用 fonts.conf 嘅 fontconfig 淨係見到 WenQuanYi Zen Hei，否則即刻 fail（連 fontconfig 嘅錯誤） */
export const assertTestFonts = () => {
    const lines = listFonts().split('\n').filter(Boolean);
    const others = lines.filter((line) => !line.startsWith(`${ONLY_FONT_FILE}:`));
    if (lines.length > 0 && others.length === 0) return;
    throw new Error(
        [
            `e2e/fonts.conf 冇生效：測試瀏覽器應該淨係見到 ${ONLY_FONT_FILE}，而家見到 ${lines.length} 隻字體。`,
            '可能係 fonts.conf 唔係合法 XML（註解入面唔可以有兩個連住嘅減號），或者部機冇裝 fonts-wqy-zenhei。',
            '截圖會跟部機嘅字體變（review C-007），所以唔跑。喺 apps/player 用呢句驗（要絕對路徑）：FONTCONFIG_FILE="$PWD/e2e/fonts.conf" fc-list',
        ].join('\n'),
    );
};
