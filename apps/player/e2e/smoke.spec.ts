/*
 * Smoke（backlog B-023；T-040 P3a）：每個裝置開一次 app，驗開到主頁、舞台位置同模式、PWA 基本嘢、冇錯誤、頁面唔捲動。
 * 畫面文字由語言檔嚟（`t()`），唔寫死。
 */
import { t } from '../src/i18n/t';
import {
    COARSE_POINTER_QUERY,
    DESK_POINTER_QUERY,
    isDesk,
    stageMode,
} from '../src/stage/deviceClass';
import { IMAGE_PATH } from './fixtures/catalog';
import { APP_VERSION, CATALOG_URL } from './fixtures/env';
import {
    DESIGN_HEIGHT_FOR,
    DESIGN_WIDTH,
    GROWS_TALLER,
    readPointer,
    readScroll,
    readStage,
} from './fixtures/stage';
import { expect, test } from './fixtures/test';

/** Preload（載入 + 旗淡出）完成嘅上限 */
const PRELOAD_TIMEOUT_MS = 30_000;
/** 量出嚟嘅 px 同計出嚟嘅差（四捨五入、sub-pixel） */
const PX_TOLERANCE = 1;
/** `--stage-height-units` 寫到小數後 4 位 */
const UNITS_TOLERANCE = 0.01;
const HTTP_OK = 200;

const PRELOAD = '[data-part="preload"]';
const HOME = '[data-part="home-layer"]';
const VERSION = '[data-part="version"]';
const DESK_FRAME = '.stage-frame--desk';

test.describe('smoke', () => {
    test('boots to the home scene with the right stage', async ({ page, device, problems }) => {
        await page.goto('/');

        await test.step('device class matches the project', async () => {
            const pointer = await readPointer(page, {
                coarse: COARSE_POINTER_QUERY,
                fine: DESK_POINTER_QUERY,
            });
            expect(pointer).toEqual({ coarsePointer: device.touch, finePointer: !device.touch });
            const viewport = { width: device.width, height: device.height, ...pointer };
            expect(stageMode(viewport)).toBe(device.stageMode);
            expect(isDesk(viewport)).toBe(device.desk);
        });

        await test.step('Preload finishes and the home scene shows', async () => {
            await expect(page.locator(PRELOAD)).toHaveCount(0, { timeout: PRELOAD_TIMEOUT_MS });
            await expect(page.locator(HOME)).toBeAttached();
        });

        await test.step('html lang is zh-Hant', async () => {
            await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant');
        });

        await test.step('stage is mounted, positioned and sets --u', async () => {
            const state = await readStage(page);
            expect(state.unitText).toMatch(/^\d+(\.\d+)?px$/);
            const unit = Number.parseFloat(state.unitText);
            expect(unit).toBeGreaterThan(0);
            const designHeight = DESIGN_HEIGHT_FOR[device.stageMode];
            if (GROWS_TALLER.has(device.stageMode)) {
                expect(state.heightUnits).toBeGreaterThanOrEqual(designHeight - UNITS_TOLERANCE);
            } else {
                expect(Math.abs(state.heightUnits - designHeight)).toBeLessThan(UNITS_TOLERANCE);
            }
            const { stage, viewport } = state;
            expect(Math.abs(stage.width - DESIGN_WIDTH * unit)).toBeLessThan(PX_TOLERANCE);
            expect(Math.abs(stage.height - state.heightUnits * unit)).toBeLessThan(PX_TOLERANCE);
            expect(stage.left).toBeGreaterThan(-PX_TOLERANCE);
            expect(stage.top).toBeGreaterThan(-PX_TOLERANCE);
            expect(stage.left + stage.width).toBeLessThan(viewport.width + PX_TOLERANCE);
            expect(stage.top + stage.height).toBeLessThan(viewport.height + PX_TOLERANCE);
            const rightGap = viewport.width - stage.left - stage.width;
            expect(Math.abs(stage.left - rightGap)).toBeLessThan(PX_TOLERANCE);
        });

        await test.step('desk body only on desktop', async () => {
            await expect(page.locator(DESK_FRAME)).toHaveCount(device.desk ? 1 : 0);
            if (device.desk) await expect(page.locator(DESK_FRAME)).toBeVisible();
        });

        await test.step('rotate notice only in phone landscape', async () => {
            const notice = page.getByRole('alert').filter({ hasText: t('rotate.reason') });
            if (device.stageMode === 'rotate') {
                await expect(notice).toBeVisible();
                await expect(notice).toContainText(t('rotate.action'));
            } else {
                await expect(notice).toHaveCount(0);
            }
        });

        await test.step('version number is visible', async () => {
            const version = page.locator(VERSION).first();
            await expect(version).toHaveText(t('app.version', { version: APP_VERSION }));
            // 「請打直」蓋住成個舞台（設計如此），版本號喺下面
            if (device.stageMode !== 'rotate') await expect(version).toBeVisible();
        });

        await test.step('page does not scroll', async () => {
            const scroll = await readScroll(page);
            expect(scroll.overflow.x).toBeLessThanOrEqual(0);
            expect(scroll.overflow.y).toBeLessThanOrEqual(0);
            expect(scroll.scrolled).toEqual({ x: 0, y: 0 });
        });

        await test.step('catalog and covers come from the fake host', () => {
            expect(problems.network.served).toContain(CATALOG_URL.pathname);
            expect(problems.network.served.some((path) => path.startsWith(IMAGE_PATH))).toBe(true);
        });

        await test.step('no console errors, page errors or blocked requests', () => {
            expect(problems.pageErrors).toEqual([]);
            expect(problems.consoleErrors).toEqual([]);
            expect(problems.network.blocked).toEqual([]);
        });
    });

    test('serves robots.txt and a parsable manifest', async ({ page, request }) => {
        const robots = await request.get('/robots.txt');
        expect(robots.status()).toBe(HTTP_OK);
        expect(await robots.text()).toMatch(/^User-agent:/im);

        await page.goto('/');
        const href = await page.locator('link[rel="manifest"]').getAttribute('href');
        expect(href).toBeTruthy();
        const manifest = await request.get(href ?? '');
        expect(manifest.status()).toBe(HTTP_OK);
        const parsed = (await manifest.json()) as { name?: string; description?: string };
        expect(parsed.name).toBe(t('app.name'));
        expect(parsed.description).toBe(t('app.description'));
    });
});
