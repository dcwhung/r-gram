/*
 * 流程 b、c（T-040 P3b；Technical Spec「E2E 截圖（T-040）」CR-008 流程）：
 *   b. 擰碟：擰去另一隻碟 → 鬆手吸附喺嗰隻碟 → 收字母盤 → 手上拎住另一隻碟（細唱片機出、聲冇停）
 *      → 㩒細唱片機返去（聲冇停、冇重頭播）
 *   c. 弧線歌單：㩒碟面 → 弧線歌單出、歌單欄收埋 → 㩒暗位 → 歌單欄出返；
 *      拎住另一隻碟時一樣行一次，再㩒唱片夾 = 換碟播嗰隻碟第一首
 * 擰碟用滑鼠沿旋鈕圓弧拖（fixtures/dial.ts）；其他掣觸控裝置 tap、電腦 click。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { albumAt, bootApp, controls, FEATURED_TRACK } from '../fixtures/app';
import { closeDial, turnDialTo } from '../fixtures/dial';
import { press, pressOnHit } from '../fixtures/gestures';
import { readMedia } from '../fixtures/mediaProbe';
import { expect, test } from '../fixtures/test';
import type { E2eDevice } from '../projects';
import { skipUnlessInteractive } from './skips';
import { audioUrl, expectAudioPlaying, playFirstTrack } from './steps';

/** 擰去邊隻碟（第二隻：同主頁嗰隻唔同） */
const OTHER_DISC = 1;

/** 擰去第 `index` 隻碟、鬆手：吸附喺嗰隻碟（aria-valuenow、碟名）；再㩒外面收字母盤（D132） */
const holdDisc = async (page: Page, device: E2eDevice, index: number) => {
    const ui = controls(page);
    await turnDialTo(page, ui.dial, index);
    const title = albumAt(index).title;
    await expect(ui.dial).toHaveAttribute('aria-valuenow', String(index));
    await expect(ui.dial).toHaveAttribute('aria-valuetext', title);
    await closeDial(page, device);
    await expect(ui.sleeveIdle(index)).toBeEnabled();
    await expect(ui.column(index)).toBeVisible();
};

/** 㩒碟面 → 弧線歌單；㩒暗位 → 收返，歌單欄出返 */
const openAndCloseArcList = async (page: Page, device: E2eDevice, index: number) => {
    const ui = controls(page);
    await pressOnHit(page, device, ui.discFace);
    await expect(ui.arcList(index)).toBeVisible();
    await expect(ui.arcList(index).getByRole('option').first()).toBeAttached();
    await expect(ui.column(index)).toHaveCount(0);
    await pressOnHit(page, device, ui.listVeil);
    await expect(ui.arcList(index)).toHaveCount(0);
    await expect(ui.column(index)).toBeVisible();
};

test.describe('flow: discs', () => {
    test.beforeEach(({ device }) => skipUnlessInteractive(device));

    test('turning the dial holds another disc; the mini turntable goes back', async ({
        page,
        device,
    }) => {
        await bootApp(page);
        await playFirstTrack(page, device);
        await holdDisc(page, device, OTHER_DISC);
        const back = page.getByRole('button', {
            name: t('miniTurntable.backPlaying', { title: FEATURED_TRACK.title }),
        });
        await expect(back).toBeVisible();
        const held = await readMedia(page, 'audio');
        expect(held).toMatchObject({ src: audioUrl(0, FEATURED_TRACK.no), paused: false });

        await press(device, back);
        await expect(controls(page).sleevePlaying).toBeVisible();
        const after = await readMedia(page, 'audio');
        expect(after).toMatchObject({ src: audioUrl(0, FEATURED_TRACK.no), paused: false });
        // 聲冇停、冇重頭播
        expect(after?.currentTime ?? 0).toBeGreaterThanOrEqual(held?.currentTime ?? 0);
    });

    test('the disc face opens the arc list and the dim area closes it', async ({
        page,
        device,
    }) => {
        await bootApp(page);
        await openAndCloseArcList(page, device, 0);
    });

    test('while holding another disc: arc list, then the sleeve switches disc', async ({
        page,
        device,
    }) => {
        await bootApp(page);
        await playFirstTrack(page, device);
        await holdDisc(page, device, OTHER_DISC);
        await openAndCloseArcList(page, device, OTHER_DISC);

        await press(device, controls(page).sleeveIdle(OTHER_DISC));
        await expect(controls(page).sleevePlaying).toBeVisible();
        const first = albumAt(OTHER_DISC).tracks[0];
        await expectAudioPlaying(page, audioUrl(OTHER_DISC, first?.no ?? 1));
    });
});
