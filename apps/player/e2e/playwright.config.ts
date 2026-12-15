/*
 * 播放端 E2E（T-040）。用法（apps/player）：
 *   npm run e2e         = build:e2e（`vite build --mode e2e` → e2e/dist，讀 .env.e2e）+ e2e:test
 *   npm run e2e:test    = 淨跑 Playwright（要先 build:e2e）
 * webServer 用 `vite preview` 出 e2e/dist；catalog、封面、音檔由 fixtures/network.ts 喺瀏覽器入面假裝，冇真網絡。
 *   npm run e2e:update  = 重新生成截圖基準（`--update-snapshots=changed`：淨寫唔同咗同未有嘅；會先 build:e2e）
 * 瀏覽器：一律用完整 Chromium（唔用 chromium-headless-shell，review C-007）。雲端 sandbox 用
 * `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`（唔好跑 playwright install）；CI 由
 * `npx playwright install --with-deps --no-shell chromium` 裝 @playwright/test 對應嘅版本，再用 `channel: 'chromium'`。
 * 截圖基準（visual/cells.spec.ts）喺 `__screenshots__/<project>/`，由 app 自己生成（用戶 2026-12-14），
 * 一定要用 sandbox／CI 嗰個 Linux 完整 Chromium（headless）生成；字體由 fonts.conf 鎖死（見嗰個檔）。
 */
import { fileURLToPath } from 'node:url';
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
/** 流程 spec 喺 CI 嘅 retry（截圖 spec 唔 retry：visual/shoot.ts `VISUAL_RETRIES`） */
const CI_RETRIES = 2;
/**
 * 成個 run 嘅上限：webServer 或者 Preload 卡住時唔使等 test × retry 逐個 timeout（review S-1004）。
 * CI 綠嘅時候成個 run 約 6 分鐘（2 個 worker；sandbox 約 5 分鐘）。截圖 test 唔 retry（visual/shoot.ts
 * `VISUAL_RETRIES`）：之前全部截圖 fail 再 retry 兩次會撞到呢個上限（review S-1012）。
 * CI job 自己仲有 `timeout-minutes`（ci.yml）包埋 build 同裝瀏覽器
 */
const GLOBAL_TIMEOUT_MS = 10 * 60_000;
/** 同裝置無關嘅 spec（假主機、robots、manifest）：只喺 `any-device` project 跑一次（review S-1005） */
const DEVICE_INDEPENDENT = 'device-independent/**';
/** `any-device` project 用嘅裝置（視窗大細冇關係，揀普通手機） */
const ANY_DEVICE_NAME = 'phone';

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
/**
 * 冇指定 binary（CI）就用完整 Chromium（`channel: 'chromium'`），唔用 Playwright headless 預設嘅
 * chromium-headless-shell：sandbox 嘅 /opt/pw-browsers/chromium 都係完整 Chromium（review C-007）。
 * ⚠️ 但係版本唔同（sandbox = Chrome for Testing 158.0.8127.88 + wrapper；CI = Playwright 1.63 嘅 153.0.8010.12），
 * sandbox 生成嘅截圖基準喺 CI 仲係對唔上：C-007 未解決，見 .claude/CLAUDE.md「播放端 E2E」
 */
const channel = executablePath ? undefined : 'chromium';
/** 測試瀏覽器淨係見到一隻系統字體（fonts.conf）：截圖唔受每部機裝咗乜字體影響 */
const FONTCONFIG_FILE = fileURLToPath(new URL('./fonts.conf', import.meta.url));
/** 固定 1 倍：截圖基準細啲、唔跟機變 */
const DEVICE_SCALE_FACTOR = 1;
/**
 * 截圖比較嘅容差（toHaveScreenshot）。基準同比較要用同一個 Linux 完整 Chromium（headless）、
 * 同一隻字體（fonts.conf）、軟件繪圖；收埋會郁嘅嘢（screenshot.css）之後連續重影都逐點一樣，所以收得好緊：
 *   SCREENSHOT_THRESHOLD：每點顏色差幾多先當唔同（pixelmatch 嘅 YIQ，0–1；Playwright 預設 0.2）。
 *     0.02 ≈ 每個色版差 1–2 級都當一樣（唔同 CPU 嘅 Skia 捨入），但細字轉色（例如 #55524c → #75524c）會當唔同
 *   SCREENSHOT_MAX_DIFF_PIXELS：成張圖最多幾多點唔同。用絕對數，唔用比例：上面嗰種細字轉色每格得 43–111 點，
 *     比例 0.1% 喺手機已經係 329 點，會漏
 */
const SCREENSHOT_THRESHOLD = 0.02;
const SCREENSHOT_MAX_DIFF_PIXELS = 20;
/** 截圖基準：`__screenshots__/<project>/<格>.png`（唔分平台：只用 Linux Chromium 生成同比較） */
const SNAPSHOT_PATH = '{testDir}/__screenshots__/{projectName}/{arg}{ext}';
/** 影相嗰陣先注入嘅 CSS（收埋時間、版本號、WebGL 旗幟） */
const SCREENSHOT_CSS = fileURLToPath(new URL('./visual/screenshot.css', import.meta.url));

/** 一個裝置嘅瀏覽器設定（視窗、觸控）同 fixtures/test.ts 嘅 `device` */
const browserFor = (device: E2eDevice) => ({
    browserName: 'chromium' as const,
    channel,
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: DEVICE_SCALE_FACTOR,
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
    snapshotPathTemplate: SNAPSHOT_PATH,
    expect: {
        toHaveScreenshot: {
            animations: 'disabled',
            caret: 'hide',
            scale: 'css',
            threshold: SCREENSHOT_THRESHOLD,
            maxDiffPixels: SCREENSHOT_MAX_DIFF_PIXELS,
            stylePath: SCREENSHOT_CSS,
        },
    },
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
        launchOptions: { executablePath, env: { ...process.env, FONTCONFIG_FILE } },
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
