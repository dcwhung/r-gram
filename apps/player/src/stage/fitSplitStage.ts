/*
 * Duo 打開・橫舞台縮放（純函數；T-091a、CR-030）。設計基準 1080 × 755（設計稿 `_mockups_/iphone-duo` 嘅 `SPLIT`）：
 * 按視窗縮放，保持比例，上下左右置中；上下延伸到螢幕邊（同 fitStage 一樣，等底色同暗層蓋到邊）。
 */
import {
    DESIGN_WIDTH,
    isUsable,
    NO_INSETS,
    type StageFit,
    type StageInsets,
    usableInsets,
} from './fitStage';

/** Duo 打開・橫設計舞台高度（設計單位） */
export const SPLIT_DESIGN_HEIGHT = 755;

const SPLIT_DESIGN_FIT: StageFit = {
    unit: 1,
    heightUnits: SPLIT_DESIGN_HEIGHT,
    extraUnits: 0,
    offsetX: 0,
    offsetY: 0,
    bleedTop: 0,
    bleedBottom: 0,
};

/** 置中時一邊嘅空位：剩低嘅位平均分兩邊 */
const HALF = 2;

export const fitSplitStage = (
    viewportWidth: number,
    viewportHeight: number,
    insets: StageInsets = NO_INSETS,
): StageFit => {
    if (!isUsable(viewportWidth) || !isUsable(viewportHeight)) return SPLIT_DESIGN_FIT;
    const { top, bottom } = usableInsets(insets, viewportHeight);
    const height = viewportHeight - top - bottom;
    const unit = Math.min(viewportWidth / DESIGN_WIDTH, height / SPLIT_DESIGN_HEIGHT);
    const offsetX = (viewportWidth - DESIGN_WIDTH * unit) / HALF;
    const offsetY = top + (height - SPLIT_DESIGN_HEIGHT * unit) / HALF;
    const bleedBottomPx = viewportHeight - offsetY - SPLIT_DESIGN_HEIGHT * unit;
    return {
        ...SPLIT_DESIGN_FIT,
        unit,
        offsetX,
        offsetY,
        bleedTop: offsetY / unit,
        bleedBottom: bleedBottomPx / unit,
    };
};
