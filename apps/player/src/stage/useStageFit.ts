import { useSyncExternalStore } from 'react';
import type { StageMode } from './deviceClass';
import { fitDeskStage } from './fitDeskStage';
import { fitSplitStage } from './fitSplitStage';
import { fitPaneStage, fitStage, type StageFit, type StageInsets } from './fitStage';
import { DUO_OPEN_PORTRAIT_HEIGHT } from './layouts/duoOpenPortrait';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { SQUARE_DESIGN_HEIGHT } from './layouts/square';
import { listenViewport } from './viewportEvents';
import { viewportKey } from './viewportHeight';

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
 * 電腦機身（`split` + `desk`，CR-033 D240）用 fitDeskStage：留邊、唔延伸、唔讀安全區
 */
export const useStageFit = (mode: StageMode = 'portrait', desk = false): StageFit => {
    const key = useSyncExternalStore(listenViewport, viewportKey);
    const [width = 0, height = 0, top = 0, bottom = 0] = key.split(' ').map(Number);
    if (mode === 'split' && desk) return fitDeskStage(width, height);
    return FIT_FOR[mode](width, height, { top, bottom });
};
