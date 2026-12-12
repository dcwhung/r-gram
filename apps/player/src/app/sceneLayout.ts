/*
 * 每個舞台模式用邊份版面表（T-166c；CR-030 D220）。數值喺 stage/layouts，呢度只揀表。
 */
import type { StageMode } from '../stage/deviceClass';
import { PHONE_LAYOUT, type PreloadLayout, type StageLayout } from '../stage/layouts';
import { DUO_PANE } from '../stage/layouts/duoPane';
import { SPLIT_PRELOAD } from '../stage/layouts/duoSplit';

/**
 * 直度主頁（HomeScene）同預先砌黑膠（VinylLayerWarmup）用嘅版面：Duo 闔上・直 = DUO_PANE；
 * 其他（手機、「請打直」下面、未接入嘅打開・直）= 手機。Duo 打開・橫兩屏有自己嘅表（SplitHome）
 */
export const sceneLayout = (mode: StageMode): StageLayout =>
    mode === 'closed' ? DUO_PANE : PHONE_LAYOUT;

/** Preload：打開・橫成個舞台一個（SPLIT_PRELOAD）；其他跟主頁嘅版面 */
export const preloadLayout = (mode: StageMode): PreloadLayout =>
    mode === 'split' ? SPLIT_PRELOAD : sceneLayout(mode).preload;
