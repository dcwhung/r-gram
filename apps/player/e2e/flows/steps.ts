/*
 * 流程同截圖共用嘅步驟：㩒唱片夾播第一隻碟第一首、等開場完真係出聲；擰去另一隻碟拎住佢。
 */
import type { Page } from '@playwright/test';
import { albumAt, controls, FEATURED_TRACK } from '../fixtures/app';
import { audioPathFor } from '../fixtures/catalog';
import { closeDial, turnDialTo } from '../fixtures/dial';
import { FAKE_ORIGIN } from '../fixtures/env';
import { press } from '../fixtures/gestures';
import { readMedia } from '../fixtures/mediaProbe';
import { expect } from '../fixtures/test';
import type { E2eDevice } from '../projects';

/** 播咗之後位置最少行到呢度（秒）：開場完、真係播緊，唔係停喺 0 */
export const PLAYED_SEC = 0.3;

/** 第 `albumIndex` 隻碟第 `no` 首喺假主機嘅音檔網址 */
export const audioUrl = (albumIndex: number, no: number) =>
    `${FAKE_ORIGIN}${audioPathFor(albumAt(albumIndex).id, no)}`;

/** `<audio>` 播緊（位置已經行過 PLAYED_SEC） */
export const expectAudioPlaying = async (page: Page, src: string) => {
    await expect.poll(() => readMedia(page, 'audio')).toMatchObject({ src, paused: false });
    // 落針開場（唱臂入、落針）完先真係出聲：之前 `<audio>` 停喺 0（audioEngine cue）
    await expect
        .poll(async () => (await readMedia(page, 'audio'))?.currentTime ?? 0)
        .toBeGreaterThan(PLAYED_SEC);
};

type Track = typeof FEATURED_TRACK;

/**
 * 主頁㩒唱片夾：播第一隻碟嘅第一首（有 MV 同歌詞嗰首），等到真係出聲。
 * `track`：catalog 換過歌名（catalogOverride.ts）時傳換咗嗰首，唱片夾個名跟佢
 */
export const playFirstTrack = async (
    page: Page,
    device: E2eDevice,
    track: Track = FEATURED_TRACK,
) => {
    const ui = controls(page);
    await press(device, ui.sleeveIdle(0, track));
    await expect(ui.sleevePlaying).toBeVisible();
    await expectAudioPlaying(page, audioUrl(0, track.no));
};

/**
 * 擰去第 `index` 隻碟、鬆手：吸附喺嗰隻碟（aria-valuenow、碟名）；再㩒外面收字母盤（D132）。
 * 播緊時 = 手上拎住另一隻碟（細唱片機）
 */
export const holdDisc = async (page: Page, device: E2eDevice, index: number) => {
    const ui = controls(page);
    await turnDialTo(page, ui.dial, index);
    await expect(ui.dial).toHaveAttribute('aria-valuenow', String(index));
    await expect(ui.dial).toHaveAttribute('aria-valuetext', albumAt(index).title);
    await closeDial(page, device);
    await expect(ui.sleeveIdle(index)).toBeEnabled();
    await expect(ui.column(index)).toBeVisible();
};
