import { useSyncExternalStore } from 'react';
import type { StageMode } from './deviceClass';
import { fitSplitStage } from './fitSplitStage';
import { fitPaneStage, fitStage, type StageFit, type StageInsets } from './fitStage';
import { DUO_OPEN_PORTRAIT_HEIGHT } from './layouts/duoOpenPortrait';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { listenViewport } from './viewportEvents';
import { viewportKey } from './viewportHeight';

/** HomeView 正方形舞台高度（設計單位；闊度固定 1080；設計稿 `_mockups_/home-view/` 嘅 H，P-7 共用決定 #2） */
const SQUARE_DESIGN_HEIGHT = 1080;

type FitFor = (width: number, height: number, insets: StageInsets) => StageFit;

/**
 * 每個舞台模式嘅縮放：Duo 打開・橫 1080 × 755（fitSplitStage；CR-030 T-091f）、闔上・直 1080 × 1552、
 * 打開・直 1080 × 1546、HomeView 正方形 1080 × 1080（fitPaneStage；T-166a、T-093a）；
 * 直度同「請打直」用手機版 1080 × 1920
 */
const FIT_FOR: Record<StageMode, FitFor> = {
    portrait: fitStage,
    rotate: fitStage,
    split: fitSplitStage,
    closed: (width, height, insets) => fitPaneStage(width, height, DUO_PANE_HEIGHT, insets),
    openPortrait: (width, height, insets) =>
        fitPaneStage(width, height, DUO_OPEN_PORTRAIT_HEIGHT, insets),
    square: (width, height, insets) => fitPaneStage(width, height, SQUARE_DESIGN_HEIGHT, insets),
};

/**
 * 跟住 viewport 大細同安全區計舞台縮放。快照係字串（viewportKey），再計返 fit；
 * 主畫面 app 嘅高度用全螢幕（stage/viewportHeight.ts），iOS 跳嚟跳去嘅 innerHeight 唔會令舞台跟住跳。
 */
export const useStageFit = (mode: StageMode = 'portrait'): StageFit => {
    const key = useSyncExternalStore(listenViewport, viewportKey);
    const [width = 0, height = 0, top = 0, bottom = 0] = key.split(' ').map(Number);
    return FIT_FOR[mode](width, height, { top, bottom });
};
