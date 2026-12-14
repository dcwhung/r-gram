/*
 * 電腦唱機機身嘅縮放（純函數；CR-033 D240、T-172；設計稿 `_mockups_/iphone-duo` 嘅 `deskFit`）：
 * 機身 = Duo 打開・橫 1080 × 755 舞台；同視窗邊留「短邊 × DESK.marginRatio」，喺餘下範圍保持比例盡量大、置中。
 * 機身唔延伸到螢幕邊（bleed = 0）；電腦冇安全區，唔讀 insets。
 */
import { SPLIT_DESIGN_HEIGHT } from './fitSplitStage';
import { centreOffset, designFit, DESIGN_WIDTH, isUsable, type StageFit } from './fitStage';
import { DESK } from './layouts/desk';

export const fitDeskStage = (viewportWidth: number, viewportHeight: number): StageFit => {
    const fit = designFit(SPLIT_DESIGN_HEIGHT);
    if (!isUsable(viewportWidth) || !isUsable(viewportHeight)) return fit;
    const margin = Math.min(viewportWidth, viewportHeight) * DESK.marginRatio;
    const unit = Math.min(
        (viewportWidth - margin * 2) / DESIGN_WIDTH,
        (viewportHeight - margin * 2) / SPLIT_DESIGN_HEIGHT,
    );
    return {
        ...fit,
        unit,
        offsetX: centreOffset(viewportWidth - DESIGN_WIDTH * unit),
        offsetY: centreOffset(viewportHeight - SPLIT_DESIGN_HEIGHT * unit),
    };
};

/** 機身圓角（CSS px）= 機身闊 × DESK.cornerRatio（D239） */
export const deskCornerPx = (fit: StageFit): number => DESK.cornerUnits * fit.unit;
