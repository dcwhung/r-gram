/*
 * 截圖基準（T-040 P3b；用戶 2026-12-14：基準由 app 自己生成，唔同設計稿比；設計稿對照由 QA 人手做）。
 * 每個裝置 project 一個 test，順住行一次影主要嘅靜態格（`expect.soft`：一格唔同照影埋其他格）：
 *   preload → home-idle → arc-list → dial-open → home-playing → booklet → mv
 * 手機打橫淨係 preload 同「請打直」。電腦（`desktop`）嘅機身同枱面（CR-033）畫喺舞台入面，每格成個 viewport
 * 都影埋，唔使另外一格。基準喺 `__screenshots__/<project>/<格>.png`（playwright.config.ts），
 * 淨影 viewport；時間、版本號、WebGL 旗幟喺影相時收埋（screenshot.css）。重新生成：`npm run e2e:update -w apps/player`。
 * 第 18–20 版其餘靜態格（長歌名、拎住另一隻碟、長歌單、歌少嘅碟、♥、版本掣）淨係高身手機：
 * holdingCells、listCells、updateCells（shoot.ts）。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { bootApp, controls, PRELOAD } from '../fixtures/app';
import { closeDial, turnDialTo } from '../fixtures/dial';
import { CATALOG_URL } from '../fixtures/env';
import { press, pressOnHit } from '../fixtures/gestures';
import { readMedia } from '../fixtures/mediaProbe';
import { expect, test } from '../fixtures/test';
import { playFirstTrack, PLAYED_SEC } from '../flows/steps';
import type { E2eDevice } from '../projects';
import { hideTvVolatileParts, shoot, shootSettled, VISUAL_RETRIES } from './shoot';

/** 未畫好嘅紋理：TextureDefs 用同一個 id（rt-…）放平色圓頂住 */
const TEXTURE_FALLBACK = 'circle[id^="rt-"]';

/**
 * Preload：截住 catalog 回應（page 嘅 route 行先過 context 嗰個），Preload 停喺「載入中」影相，再放行
 *（fallback → hermetic 網絡照答），等到主頁出
 */
const holdPreload = async (page: Page) => {
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
        release = resolve;
    });
    await page.route(CATALOG_URL.href, async (route) => {
        await released;
        await route.fallback();
    });
    await bootApp(page, { waitForHome: false });
    await expect(page.locator(PRELOAD)).toBeVisible();
    // Preload 期間逐款畫紋理（warmTextures）：畫好之前係平色圓（TextureDefs 嘅 fallback）；
    // 部機忙時會影到畫咗一半（phone-landscape 偶發），所以等晒先影
    await expect(page.locator(TEXTURE_FALLBACK)).toHaveCount(0);
    await shoot(page, 'preload');
    release();
    await bootApp(page, { navigate: false });
};

const shootArcList = async (page: Page, device: E2eDevice) => {
    const ui = controls(page);
    await pressOnHit(page, device, ui.discFace);
    await expect(ui.arcList()).toBeVisible();
    await shootSettled(page, 'arc-list');
    await pressOnHit(page, device, ui.listVeil);
    await expect(ui.arcList()).toHaveCount(0);
};

/** 字母盤開住（擰去第二隻碟），影完擰返第一隻、收埋 */
const shootDial = async (page: Page, device: E2eDevice) => {
    const ui = controls(page);
    await turnDialTo(page, ui.dial, 1);
    await expect(ui.dial).toHaveAttribute('aria-valuenow', '1');
    await shootSettled(page, 'dial-open');
    await turnDialTo(page, ui.dial, 0);
    await closeDial(page, device);
    await expect(ui.sleeveIdle()).toBeEnabled();
};

const shootPlaying = async (page: Page, device: E2eDevice) => {
    const ui = controls(page);
    await playFirstTrack(page, device);
    await shootSettled(page, 'home-playing');

    await press(device, ui.bookletButton);
    await expect(page.getByRole('dialog')).toBeVisible();
    await shootSettled(page, 'booklet');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await press(device, ui.mvButton);
    await expect(page.getByRole('group', { name: t('mv.tv') })).toBeVisible();
    await expect
        .poll(async () => (await readMedia(page, 'video'))?.currentTime ?? 0)
        .toBeGreaterThan(PLAYED_SEC);
    // 假 MV 有 60 秒：等電視升起嘅過場行完先影，唔會影到播完收埋
    await shootSettled(page, 'mv');
};

test.describe.configure({ retries: VISUAL_RETRIES });
test.beforeEach(({ page }) => hideTvVolatileParts(page));

test.describe('screenshot baselines', () => {
    test('main cells', async ({ page, device }) => {
        await holdPreload(page);
        if (device.stageMode === 'rotate') {
            await expect(page.getByRole('alert')).toContainText(t('rotate.reason'));
            await shoot(page, 'rotate-notice');
            return;
        }
        await shootSettled(page, 'home-idle');
        await shootArcList(page, device);
        await shootDial(page, device);
        await shootPlaying(page, device);
    });
});
