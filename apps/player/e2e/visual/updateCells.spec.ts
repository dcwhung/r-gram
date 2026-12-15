/*
 * 截圖基準：第 20 版版本掣四格（T-109；淨係高身手機，shoot.ts）：有新版本時嘅主頁、歌單開住、字母盤開住、
 * 拎住另一隻碟。暗層下面嘅版本掣照畫、唔係掣（W-058）。「有新版本」由 fakeUpdate.ts 假 Service Worker 做；
 * 膠囊入面嘅版本號喺影相時收埋（screenshot.css），膠囊照影。
 */
import { t } from '../../src/i18n/t';
import { bootApp, controls } from '../fixtures/app';
import { closeDial, turnDialTo } from '../fixtures/dial';
import { installFakeUpdate } from '../fixtures/fakeUpdate';
import { pressOnHit } from '../fixtures/gestures';
import { expect, test } from '../fixtures/test';
import { holdDisc, playFirstTrack } from '../flows/steps';
import {
    hideTvVolatileParts,
    shootSettled,
    skipUnlessExtraCellsDevice,
    VISUAL_RETRIES,
} from './shoot';

const OTHER_DISC = 1;

test.describe.configure({ retries: VISUAL_RETRIES });
test.beforeEach(({ page }) => hideTvVolatileParts(page));

test.describe('screenshot baselines: update button', () => {
    test.beforeEach(({ device }) => skipUnlessExtraCellsDevice(device));

    test('the version button when an update is waiting', async ({ page, device }) => {
        await installFakeUpdate(page);
        await bootApp(page);
        const ui = controls(page);
        const update = page.getByRole('button', { name: t('update.applyLabel') });
        await expect(update).toBeVisible();
        await shootSettled(page, 'update-home');

        await pressOnHit(page, device, ui.discFace);
        await expect(ui.arcList()).toBeVisible();
        await expect(update).toHaveCount(0);
        await shootSettled(page, 'update-list');
        await pressOnHit(page, device, ui.listVeil);
        await expect(ui.arcList()).toHaveCount(0);

        await turnDialTo(page, ui.dial, OTHER_DISC);
        await shootSettled(page, 'update-dial');
        await turnDialTo(page, ui.dial, 0);
        await closeDial(page, device);
        await expect(update).toBeVisible();

        await playFirstTrack(page, device);
        await holdDisc(page, device, OTHER_DISC);
        await expect(update).toBeVisible();
        await shootSettled(page, 'update-holding');
    });
});
