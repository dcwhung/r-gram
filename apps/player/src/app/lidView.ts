/*
 * Duo 打開・直機蓋歌書（T-167e；設計稿 openPortraitInner() 歌書分支、LID_PANEL）用嘅細工具（純函數）
 */
import type { StageLayout } from '../stage/layouts';
import { DUO_LID } from '../stage/layouts/duoLid';
import type { DuoOpenPortraitLayout } from '../stage/layouts/splitTypes';

/** 歌書喺機蓋出（Duo 打開・直：版面有 `lidFade`）；手機、其他姿勢冇 */
export const hasLidBooklet = (layout: StageLayout): layout is DuoOpenPortraitLayout =>
    'lidFade' in layout;

export interface LidLowering {
    /** 曲詞編監落唔落一行（機蓋：唔落，`creditShift`） */
    credits: boolean;
    /** 歌詞成組落幾多（`lyricDrop`；冇落 = 0） */
    lyrics: number;
}

/**
 * D203（B-161 用戶揀 A）：左上出「原本嗰隻碟」行（creditsLowered）時，機蓋歌詞成組落一行讓位，
 * 曲詞編監喺右邊唔使落（設計稿 lyricDrop()、NO_CREDIT_SHIFT）
 */
export const lidLowering = (lowered: boolean): LidLowering => ({
    credits: lowered && DUO_LID.creditShift,
    lyrics: lowered ? DUO_LID.lyricDrop : 0,
});
