/*
 * 截圖基準共用：影之前等字體；`expect.soft`：一格唔同照影埋同一個 test 其他格。
 * 設定（容差、收埋會變嘅部分、固定字體、DSF 1）喺 playwright.config.ts 同 screenshot.css。
 */
import type { Page } from '@playwright/test';
import { MOTION } from '../../src/config/motion';
import { expect, test } from '../fixtures/test';
import type { E2eDevice } from '../projects';

/** 截圖前等字體同畫面定落嚟（Preload 期間已經畫好紋理；toHaveScreenshot 自己會等兩張一樣） */
const settle = (page: Page) => page.evaluate(() => document.fonts.ready.then(() => undefined));

/**
 * 截圖 test 唔 retry（review S-1012）：像素差異 retry 都唔會自己好返，淨係拖長 CI。
 * 每個 visual spec 檔頂：`test.describe.configure({ retries: VISUAL_RETRIES })`；流程 spec 照用 config 嘅 retries
 */
export const VISUAL_RETRIES = 0;

/**
 * 個別裝置要遮住嘅零件（QA CUI-0005）：Duo 打開・直嘅唱片壓（軸心金屬蓋）同電視音量旋鈕用拉絲金屬紋理
 *（textures 嘅 <image>）。同一張紋理圖（逐 byte 一樣）、同一個 DOM，Chromium 都會隨機揀兩種縮放濾鏡之一，
 * 揀咗就成頁唔變（強制重畫、重建圖層、raster 參數都改唔到）；每點只差 1–3 級，但 100–200 點超過容差。
 * 遮住呢兩件（Playwright mask），其他照比；紋理本身有單元測試（textures/*.test）
 */
const MASKS_BY_PROJECT: Readonly<Record<string, readonly string[]>> = {
    'duo-open-portrait': ['[data-part="weight"]', '[data-part="tv-volume"]'],
};

const masksFor = (page: Page) =>
    (MASKS_BY_PROJECT[test.info().project.name] ?? []).map((selector) => page.locator(selector));

export const shoot = async (page: Page, name: string) => {
    await settle(page);
    await expect.soft(page, name).toHaveScreenshot(`${name}.png`, { mask: masksFor(page) });
};

/**
 * 有啲過場由 timer 開始（例如擰碟停定先出細唱片機嘅字、換碟之後碟名淡入）：開始之前畫面唔郁，
 * toHaveScreenshot 嘅「兩張一樣」會太早當定咗。所以先等冇有限長度嘅動畫喺度行，再等一段最長單一過場嘅時間
 *（電視升起 MOTION.scene.tvRiseMs），先至影。
 */
const QUIET_MS = MOTION.scene.tvRiseMs;
const QUIET_TIMEOUT_MS = 10_000;

const runningFiniteAnimations = (page: Page) =>
    page.evaluate(
        () =>
            document
                .getAnimations()
                .filter(
                    (animation) =>
                        animation.playState === 'running' &&
                        animation.effect?.getComputedTiming().endTime !== Infinity,
                ).length,
    );

const waitForQuiet = async (page: Page) => {
    await expect.poll(() => runningFiniteAnimations(page), { timeout: QUIET_TIMEOUT_MS }).toBe(0);
    await page.waitForTimeout(QUIET_MS);
    await expect.poll(() => runningFiniteAnimations(page), { timeout: QUIET_TIMEOUT_MS }).toBe(0);
};

/** 狀態變完（連 timer 開始嘅過場）先影；Preload、「請打直」（一直有動畫）用 shoot */
export const shootSettled = async (page: Page, name: string) => {
    await waitForQuiet(page);
    await shoot(page, name);
};

/**
 * 第 18–20 版其餘靜態格（長歌名、拎住另一隻碟、長歌單、歌少嘅碟、♥、版本掣）淨係影高身手機：
 * 呢啲格驗嘅係內容同狀態，唔係裝置版面（裝置版面由 cells.spec 每個裝置影）；基準唔使乘 8
 */
export const EXTRA_CELLS_DEVICE = 'phone-tall';

export const skipUnlessExtraCellsDevice = (device: E2eDevice) =>
    test.skip(
        device.name !== EXTRA_CELLS_DEVICE,
        `第 18–20 版其餘靜態格淨係喺 ${EXTRA_CELLS_DEVICE} 影`,
    );
