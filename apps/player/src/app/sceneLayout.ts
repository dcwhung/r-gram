/*
 * 每個舞台模式用邊份版面表（T-166c；CR-030 D220）。數值喺 stage/layouts，呢度只揀表。
 */
import type { StageMode } from '../stage/deviceClass';
import { PHONE_LAYOUT, type PreloadLayout, type StageLayout } from '../stage/layouts';
import { DUO_OPEN_PORTRAIT } from '../stage/layouts/duoOpenPortrait';
import { DUO_PANE } from '../stage/layouts/duoPane';
import { SPLIT_PRELOAD } from '../stage/layouts/duoSplit';
import { SQUARE } from '../stage/layouts/square';

/** 直度舞台同 HomeView 正方形（T-093g）各自嘅表；冇列出嘅（手機、「請打直」下面）= 手機 */
const PORTRAIT_LAYOUTS: Partial<Record<StageMode, StageLayout>> = {
    closed: DUO_PANE,
    openPortrait: DUO_OPEN_PORTRAIT,
    square: SQUARE,
};

/**
 * 直度主頁（HomeScene、OpenPortraitScene）同預先砌黑膠（VinylLayerWarmup）用嘅版面：Duo 闔上・直 = DUO_PANE、
 * 打開・直 = DUO_OPEN_PORTRAIT（T-167g）、HomeView = SQUARE（T-093g；CR-031 D222）；其他（手機、「請打直」下面）= 手機。Duo 打開・橫兩屏有自己嘅表（SplitHome）
 */
export const sceneLayout = (mode: StageMode): StageLayout => PORTRAIT_LAYOUTS[mode] ?? PHONE_LAYOUT;

/** Preload：打開・橫成個舞台一個（SPLIT_PRELOAD）；其他跟主頁嘅版面 */
export const preloadLayout = (mode: StageMode): PreloadLayout =>
    mode === 'split' ? SPLIT_PRELOAD : sceneLayout(mode).preload;
