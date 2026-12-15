/*
 * 截圖基準共用：影之前等字體；`expect.soft`：一格唔同照影埋同一個 test 其他格。
 * 設定（容差、收埋會變嘅部分、固定字體、DSF 1）喺 playwright.config.ts、screenshot.css 同 screenshotTv.css。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

const TV_CSS = readFileSync(fileURLToPath(new URL('./screenshotTv.css', import.meta.url)), 'utf8');

/**
 * 開 app 前裝（每個 visual spec 嘅 beforeEach）：screenshotTv.css 由第一次畫已經生效（QA CUI-0006，原因見嗰個檔）。
 * 影相時 stylePath 再注入同一份，冇改到任何 computed style，唔會觸發重畫
 */
export const hideTvVolatileParts = (page: Page) =>
    page.addInitScript((css) => {
        const add = () => {
            const style = document.createElement('style');
            style.textContent = css;
            document.head.append(style);
        };
        if (document.head) add();
        else document.addEventListener('DOMContentLoaded', add, { once: true });
    }, TV_CSS);

export const shoot = async (page: Page, name: string) => {
    await settle(page);
    await expect.soft(page, name).toHaveScreenshot(`${name}.png`);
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
