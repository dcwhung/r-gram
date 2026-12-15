/*
 * E2E 用邊個 Chromium（review C-007）：截圖基準同比較一定要用同一個 binary，唔同版本每格差幾十至幾千點。
 * 一律用 @playwright/test 1.63.0 自己嘅完整 Chromium（Chrome for Testing 153.0.8010.12）：
 *   CI：`npx playwright install --with-deps --no-shell chromium`，config 用 `channel: 'chromium'`
 *   雲端 sandbox：`PLAYWRIGHT_BROWSERS_PATH=<scratchpad> npx playwright install --no-shell chromium` 裝去 scratchpad，
 *     跑嗰陣用同一個 PLAYWRIGHT_BROWSERS_PATH（同 CI 行同一條路）。預裝嘅 /opt/pw-browsers/chromium 係 158，唔用
 *   PW_CHROMIUM_PATH：直接指定 binary（例如已經下載咗嘅 153）；版本照驗
 * 升 @playwright/test 就要改 EXPECTED_CHROMIUM_VERSION，連新 binary 重新影晒基準（見 .claude/CLAUDE.md「播放端 E2E」）。
 */
import { chromium } from '@playwright/test';

/** @playwright/test 1.63.0 對應嘅 Chromium（playwright-core browsers.json：chromium v1243） */
export const EXPECTED_CHROMIUM_VERSION = '153.0.8010.12';

/** 指定 binary（可選）；冇就由 Playwright 自己嘅 registry 揀 */
export const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

/** 冇指定 binary 就用完整 Chromium，唔用 headless 預設嘅 chromium-headless-shell（截圖差幾千點） */
export const channel = executablePath ? undefined : 'chromium';

/** 用錯版本嘅講法：講清楚點解要停同點樣裝啱嗰個 */
const mismatchMessage = (actual: string) =>
    [
        `E2E Chromium 版本唔啱：而家係 ${actual}，截圖基準係用 ${EXPECTED_CHROMIUM_VERSION} 生成。`,
        '唔同版本嘅截圖每格差幾十至幾千點（review C-007），比較同更新基準都冇意義，所以唔跑。',
        '雲端 sandbox：PLAYWRIGHT_BROWSERS_PATH=<scratchpad>/pw153 npx playwright install --no-shell chromium，',
        '再用同一個 PLAYWRIGHT_BROWSERS_PATH 跑（唔好設 PW_CHROMIUM_PATH=/opt/pw-browsers/chromium，嗰個係 158）。',
        'CI：npx playwright install --with-deps --no-shell chromium。',
    ].join('\n');

/** 開一次瀏覽器讀版本；唔係基準嗰個版本就即刻 fail（playwright.config.ts 嘅 globalSetup） */
export const assertChromiumVersion = async () => {
    const browser = await chromium.launch({ channel, executablePath });
    const actual = browser.version();
    await browser.close();
    if (actual !== EXPECTED_CHROMIUM_VERSION) throw new Error(mismatchMessage(actual));
};
