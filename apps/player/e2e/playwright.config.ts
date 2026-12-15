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
import { type E2eDevice, type E2eOptions, E2E_DEVICES } from './projects';

const CI = Boolean(process.env.CI);
const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;
/** e2e build 嘅輸出（相對 apps/player；gitignore 嘅 `dist/` 已經包埋） */
const OUT_DIR = 'e2e/dist';
/** Preload 有最短時間（旗淡出），加埋 CI 機慢：一個 test 嘅上限 */
const TEST_TIMEOUT_MS = 60_000;
const SERVER_TIMEOUT_MS = 60_000;
/** 一個 tap／click 等掣可以㩒嘅上限：流程卡住時唔使等成個 test timeout */
const ACTION_TIMEOUT_MS = 10_000;
const CI_RETRIES = 2;
/**
 * 成個 run 嘅上限：webServer 或者 Preload 卡住時唔使等 test × retry 逐個 timeout（review S-1004）。
 * 正常一次 run 唔使一分鐘；CI job 自己仲有 `timeout-minutes`（ci.yml）包埋 build 同裝瀏覽器
 */
const GLOBAL_TIMEOUT_MS = 10 * 60_000;
/** 同裝置無關嘅 spec（假主機、robots、manifest）：只喺 `any-device` project 跑一次（review S-1005） */
const DEVICE_INDEPENDENT = 'device-independent/**';
/** `any-device` project 用嘅裝置（視窗大細冇關係，揀普通手機） */
const ANY_DEVICE_NAME = 'phone';

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

/** 一個裝置嘅瀏覽器設定（視窗、觸控）同 fixtures/test.ts 嘅 `device` */
const browserFor = (device: E2eDevice) => ({
    browserName: 'chromium' as const,
    viewport: { width: device.width, height: device.height },
    hasTouch: device.touch,
    isMobile: device.touch,
    device,
});

const anyDevice = E2E_DEVICES.find((device) => device.name === ANY_DEVICE_NAME);
if (!anyDevice) throw new Error(`E2E device "${ANY_DEVICE_NAME}" is missing in projects.ts`);

export default defineConfig<E2eOptions>({
    testDir: '.',
    testMatch: '**/*.spec.ts',
    outputDir: 'test-results',
    timeout: TEST_TIMEOUT_MS,
    globalTimeout: GLOBAL_TIMEOUT_MS,
    fullyParallel: true,
    forbidOnly: CI,
    retries: CI ? CI_RETRIES : 0,
    reporter: CI
        ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
        : 'list',
    use: {
        baseURL: BASE_URL,
        actionTimeout: ACTION_TIMEOUT_MS,
        trace: 'off',
        // Service Worker 唔註冊：佢自己發嘅請求唔一定經 route（hermetic），亦唔使等 precache
        serviceWorkers: 'block',
        launchOptions: { executablePath },
    },
    projects: [
        ...E2E_DEVICES.map((device) => ({
            name: device.name,
            testIgnore: DEVICE_INDEPENDENT,
            use: browserFor(device),
        })),
        { name: 'any-device', testMatch: DEVICE_INDEPENDENT, use: browserFor(anyDevice) },
    ],
    webServer: {
        command: `npx vite preview --mode ${E2E_MODE} --outDir ${OUT_DIR} --port ${PORT} --strictPort`,
        cwd: APP_DIR,
        url: BASE_URL,
        reuseExistingServer: !CI,
        timeout: SERVER_TIMEOUT_MS,
    },
});
