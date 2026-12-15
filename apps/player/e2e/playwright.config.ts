/*
 * 播放端 E2E（T-040）。用法（apps/player）：
 *   npm run e2e         = build:e2e（`vite build --mode e2e` → e2e/dist，讀 .env.e2e）+ e2e:test
 *   npm run e2e:test    = 淨跑 Playwright（要先 build:e2e）
 * webServer 用 `vite preview` 出 e2e/dist；catalog、封面、音檔由 fixtures/network.ts 喺瀏覽器入面假裝，冇真網絡。
 * 瀏覽器：雲端 sandbox 有 `PW_CHROMIUM_PATH` 就用嗰個（唔好跑 playwright install）；CI 由
 * `npx playwright install --with-deps chromium` 裝 @playwright/test 對應嘅版本。
 */
import { defineConfig } from '@playwright/test';
import { APP_DIR, E2E_MODE } from './fixtures/env';
import { type E2eOptions, E2E_DEVICES } from './projects';

const CI = Boolean(process.env.CI);
const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;
/** e2e build 嘅輸出（相對 apps/player；gitignore 嘅 `dist/` 已經包埋） */
const OUT_DIR = 'e2e/dist';
/** Preload 有最短時間（旗淡出），加埋 CI 機慢：一個 test 嘅上限 */
const TEST_TIMEOUT_MS = 60_000;
const SERVER_TIMEOUT_MS = 60_000;
const CI_RETRIES = 2;

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

export default defineConfig<E2eOptions>({
    testDir: '.',
    testMatch: '**/*.spec.ts',
    outputDir: 'test-results',
    timeout: TEST_TIMEOUT_MS,
    fullyParallel: true,
    forbidOnly: CI,
    retries: CI ? CI_RETRIES : 0,
    reporter: CI
        ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
        : 'list',
    use: {
        baseURL: BASE_URL,
        trace: 'off',
        // Service Worker 唔註冊：佢自己發嘅請求唔一定經 route（hermetic），亦唔使等 precache
        serviceWorkers: 'block',
        launchOptions: { executablePath },
    },
    projects: E2E_DEVICES.map((device) => ({
        name: device.name,
        use: {
            browserName: 'chromium',
            viewport: { width: device.width, height: device.height },
            hasTouch: device.touch,
            isMobile: device.touch,
            device,
        },
    })),
    webServer: {
        command: `npx vite preview --mode ${E2E_MODE} --outDir ${OUT_DIR} --port ${PORT} --strictPort`,
        cwd: APP_DIR,
        url: BASE_URL,
        reuseExistingServer: !CI,
        timeout: SERVER_TIMEOUT_MS,
    },
});
