/*
 * 流程 e（T-040 P3b）：MV 電視。播有 MV 嗰首（假 catalog 第一隻碟第一首，假主機答 6 KB 嘅 WebM）→
 * 㩒「觀看 MV」→ 電視升起（role="group"）、`<video>` 播緊假 MV → 㩒 ■「關閉電視」→ 電視收埋、片停。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { albumAt, bootApp, controls, FEATURED_TRACK } from '../fixtures/app';
import { videoPathFor } from '../fixtures/catalog';
import { FAKE_ORIGIN } from '../fixtures/env';
import { press } from '../fixtures/gestures';
import { readMedia } from '../fixtures/mediaProbe';
import { expect, test } from '../fixtures/test';
import { skipUnlessInteractive } from './skips';
import { PLAYED_SEC, playFirstTrack } from './steps';

const mvUrl = `${FAKE_ORIGIN}${videoPathFor(albumAt(0).id, FEATURED_TRACK.no)}`;

const tv = (page: Page) => page.getByRole('group', { name: t('mv.tv') });

test.describe('flow: MV', () => {
    test.beforeEach(({ device }) => skipUnlessInteractive(device));

    test('the TV rises, plays the fake MV and goes away on stop', async ({ page, device }) => {
        await bootApp(page);
        await playFirstTrack(page, device);

        await press(device, controls(page).mvButton);
        await expect(tv(page)).toBeVisible();
        await expect
            .poll(() => readMedia(page, 'video'))
            .toMatchObject({ src: mvUrl, paused: false });
        await expect
            .poll(async () => (await readMedia(page, 'video'))?.currentTime ?? 0)
            .toBeGreaterThan(PLAYED_SEC);

        await press(device, tv(page).getByRole('button', { name: t('mv.stop') }));
        await expect(tv(page)).toHaveCount(0);
        await expect.poll(async () => (await readMedia(page, 'video'))?.paused).toBe(true);
        await expect(controls(page).mvButton).toBeVisible();
    });
});
