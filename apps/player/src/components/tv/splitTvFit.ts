/*
 * Duo 打開・橫嘅電視框（純函數；T-091f）：舞台縮放（`fitSplitStage`）→ 電視框嘅縮放。
 * 框入面用手機電視嘅座標（1 個電視單位 = SPLIT_TV_SCALE 舞台單位），所以 Tv 元件同手機一樣讀 StageContext。
 */
import type { StageFit } from '../../stage/fitStage';
import { SPLIT_TV_FRAME, SPLIT_TV_FRAME_HEIGHT, SPLIT_TV_SCALE } from '../../stage/layouts/splitTv';

/** 框冇多出嚟嘅高度（腳企喺框底）；延伸換算做電視單位 */
export const splitTvFit = (stage: StageFit): StageFit => ({
    unit: stage.unit * SPLIT_TV_SCALE,
    heightUnits: SPLIT_TV_FRAME_HEIGHT,
    extraUnits: 0,
    offsetX: stage.offsetX + SPLIT_TV_FRAME.x * stage.unit,
    offsetY: stage.offsetY,
    bleedTop: stage.bleedTop / SPLIT_TV_SCALE,
    bleedBottom: stage.bleedBottom / SPLIT_TV_SCALE,
});
