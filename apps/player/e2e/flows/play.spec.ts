/*
 * 流程 a（T-040 P3b；Technical Spec「E2E 截圖（T-040）」CR-008 流程第一步）：開 app → 等 Preload → 㩒唱片夾 →
 * 播第一隻碟嘅第一首。驗 DOM 同媒體狀態，唔驗像素：唱片夾變「暫停」、`<audio>` 播緊假主機嘅靜音 WAV、
 * 位置向前行、Media Session 係 playing。
 */
import { bootApp, controls, FEATURED_TRACK, songTitle } from '../fixtures/app';
import { press } from '../fixtures/gestures';
import { readMedia } from '../fixtures/mediaProbe';
import { expect, test } from '../fixtures/test';
import { skipUnlessInteractive } from './skips';
import { audioUrl, expectAudioPlaying } from './steps';

test.describe('flow: play', () => {
    test.beforeEach(({ device }) => skipUnlessInteractive(device));

    test('tapping the sleeve plays the first track from the fake host', async ({
        page,
        device,
        problems,
    }) => {
        await bootApp(page);
        const ui = controls(page);
        expect(await readMedia(page, 'audio')).toBeNull();

        await press(device, ui.sleeveIdle());

        await expect(ui.sleevePlaying).toBeVisible();
        const src = audioUrl(0, FEATURED_TRACK.no);
        await expectAudioPlaying(page, src);
        await expect
            .poll(() => page.evaluate(() => navigator.mediaSession.playbackState))
            .toBe('playing');
        // 左上嘅歌名（SVG text 分行，名喺 aria-label）
        await expect(songTitle(page, FEATURED_TRACK.title)).toBeVisible();
        expect(problems.network.served).toContain(new URL(src).pathname);
        expect(problems.consoleErrors).toEqual([]);
        expect(problems.pageErrors).toEqual([]);
    });
});
