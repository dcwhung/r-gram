/*
 * 流程共用嘅步驟：㩒唱片夾播第一隻碟第一首、等開場完真係出聲。
 */
import type { Page } from '@playwright/test';
import { albumAt, controls, FEATURED_TRACK } from '../fixtures/app';
import { audioPathFor } from '../fixtures/catalog';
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

/** 主頁㩒唱片夾：播第一隻碟嘅第一首（有 MV 同歌詞嗰首），等到真係出聲 */
export const playFirstTrack = async (page: Page, device: E2eDevice) => {
    const ui = controls(page);
    await press(device, ui.sleeveIdle());
    await expect(ui.sleevePlaying).toBeVisible();
    await expectAudioPlaying(page, audioUrl(0, FEATURED_TRACK.no));
};
