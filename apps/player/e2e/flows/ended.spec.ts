/*
 * 流程 f（T-040 P3b；Functional Spec D99）：播完最後一首 → 歌停、唱片夾變返 play → 3 秒後「放低隻碟」，
 * 同「未揀歌嘅主頁」一樣（歌名冇咗、碟名下面嘅歌單欄出返、唱片夾播第一首）。
 * 揀最後一首：steps.ts 嘅 playLastTrack（弧線歌單 → ↑ → 唱片夾）。
 * 假音檔得 3 秒（fixtures/network.ts），唔使 seek。時間喺頁面入面量（`ended` 事件 → 歌名冇咗）。
 * 截圖（Technical Spec D99 測試行；review W-182）：淨喺 EXTRA_CELLS_DEVICE，同 cells.spec 嘅 `home-idle`
 * 基準比（同一個檔名 = 同一張 PNG，唔使另加基準）。`--update-snapshots` 時唔比：`home-idle` 淨係由 cells.spec 寫。
 */
import type { Page, TestInfo } from '@playwright/test';
import { MOTION } from '../../src/config/motion';
import { bootApp, controls, songTitle } from '../fixtures/app';
import { readEnded } from '../fixtures/mediaProbe';
import { AUDIO_SECONDS } from '../fixtures/network';
import { expect, test } from '../fixtures/test';
import type { E2eDevice } from '../projects';
import { EXTRA_CELLS_DEVICE, shootSettled } from '../visual/shoot';
import { skipUnlessInteractive } from './skips';
import { audioUrl, lastTrackOf, playLastTrack } from './steps';

const { endedReleaseMs } = MOTION.input;
/** 量度誤差（timer、React render、rAF 輪詢）：早過 3 秒唔准，遲少少得 */
const EARLY_MS = 100;
const LATE_MS = 1_500;
const MS_PER_SEC = 1_000;
/** 等播完：歌長 + 開場 + 寬限 */
const ENDED_TIMEOUT_MS = AUDIO_SECONDS * MS_PER_SEC + 10_000;

const lastTrack = lastTrackOf(0);
/** cells.spec 影嘅「未揀歌嘅主頁」基準 */
const HOME_IDLE_CELL = 'home-idle';

/**
 * `--update-snapshots`（all／changed）會改寫基準：呢個時候唔比，免得寫走 cells.spec 嗰張。
 * 預設係 'missing'（基準喺度就照比），所以唔可以用 `=== 'none'`
 */
const REWRITING_SNAPSHOTS: ReadonlyArray<TestInfo['config']['updateSnapshots']> = [
    'all',
    'changed',
];

/** 淨喺 EXTRA_CELLS_DEVICE 比截圖；重新生成基準時唔比 */
const comparesHomeIdle = (device: E2eDevice, testInfo: TestInfo) =>
    device.name === EXTRA_CELLS_DEVICE &&
    !REWRITING_SNAPSHOTS.includes(testInfo.config.updateSnapshots);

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
    }, testInfo) => {
        await bootApp(page);
        const ui = controls(page);
        await playLastTrack(page, device);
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
        if (comparesHomeIdle(device, testInfo)) await shootSettled(page, HOME_IDLE_CELL);
    });
});
