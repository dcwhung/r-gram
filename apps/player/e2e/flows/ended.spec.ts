/*
 * 流程 f（T-040 P3b；Functional Spec D99）：播完最後一首 → 歌停、唱片夾變返 play → 3 秒後「放低隻碟」，
 * 同「未揀歌嘅主頁」一樣（歌名冇咗、碟名下面嘅歌單欄出返、唱片夾播第一首）。
 * 揀最後一首：㩒碟面開弧線歌單 → ↑（頭尾相接，第一首上面係最後一首）→ 㩒唱片夾播框入面嗰首。
 * 假音檔得 3 秒（fixtures/network.ts），唔使 seek。時間喺頁面入面量（`ended` 事件 → 歌名冇咗）。
 */
import type { Page } from '@playwright/test';
import { MOTION } from '../../src/config/motion';
import { t } from '../../src/i18n/t';
import { albumAt, bootApp, controls, songTitle } from '../fixtures/app';
import { press, pressOnHit } from '../fixtures/gestures';
import { readEnded } from '../fixtures/mediaProbe';
import { AUDIO_SECONDS } from '../fixtures/network';
import { expect, test } from '../fixtures/test';
import { skipUnlessInteractive } from './skips';
import { audioUrl, expectAudioPlaying } from './steps';

const { endedReleaseMs } = MOTION.input;
/** 量度誤差（timer、React render、rAF 輪詢）：早過 3 秒唔准，遲少少得 */
const EARLY_MS = 100;
const LATE_MS = 1_500;
const MS_PER_SEC = 1_000;
/** 等播完：歌長 + 開場 + 寬限 */
const ENDED_TIMEOUT_MS = AUDIO_SECONDS * MS_PER_SEC + 10_000;

const album = albumAt(0);
const lastTrack = album.tracks.at(-1) as (typeof album.tracks)[number];

/**
 * 喺頁面入面等放低隻碟（rAF 輪詢）：左上（Duo 打開・直：機蓋卡）嘅歌名冇咗。回傳嗰刻嘅 performance.now()。
 * 唔用歌單欄：Duo 打開・橫同電腦嘅歌單欄一直都喺度
 */
const releasedAt = (page: Page) =>
    page
        .waitForFunction(
            (title) =>
                document.querySelector(`[aria-label="${title}"]`) ? null : performance.now(),
            lastTrack.title,
            { polling: 'raf', timeout: ENDED_TIMEOUT_MS + endedReleaseMs },
        )
        .then((handle) => handle.jsonValue() as Promise<number>);

test.describe('flow: end of the last track', () => {
    test.beforeEach(({ device }) => skipUnlessInteractive(device));

    test('returns to the no-song home about 3 s after the last track ends (D99)', async ({
        page,
        device,
    }) => {
        await bootApp(page);
        const ui = controls(page);
        await pressOnHit(page, device, ui.discFace);
        await expect(ui.arcList()).toBeFocused();
        await page.keyboard.press('ArrowUp');
        const lastRow = t('list.track', { no: lastTrack.no, title: lastTrack.title });
        await expect(ui.arcList().getByRole('option', { name: lastRow })).toHaveAttribute(
            'aria-selected',
            'true',
        );
        await press(device, ui.sleeveIdle(0, lastTrack));
        await expectAudioPlaying(page, audioUrl(0, lastTrack.no));
        await expect(songTitle(page, lastTrack.title)).toBeAttached();

        const released = releasedAt(page);
        await expect
            .poll(async () => (await readEnded(page)).length, { timeout: ENDED_TIMEOUT_MS })
            .toBeGreaterThan(0);
        const [ended] = await readEnded(page);
        expect(ended?.src).toBe(audioUrl(0, lastTrack.no));
        // 播完嗰 3 秒：唱片夾已經係 play，但仲未放低隻碟
        await expect(ui.sleevePlaying).toHaveCount(0);
        const waited = (await released) - (ended?.at ?? 0);
        expect(waited).toBeGreaterThanOrEqual(endedReleaseMs - EARLY_MS);
        expect(waited).toBeLessThan(endedReleaseMs + LATE_MS);

        await expect(ui.column()).toBeVisible();
        await expect(songTitle(page, lastTrack.title)).toHaveCount(0);
        await expect(ui.sleeveIdle()).toBeEnabled();
    });
});
