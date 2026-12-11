/*
 * Duo 打開・橫（CR-030 T-091c）：一屏嘅舞台縮放（純函數）。兩屏各用自己嘅 1080 × 1552 座標
 *（設計稿 pane()：viewBox 0 0 1080 1552，縮 PANE_SCALE 擺喺 SPLIT.left／SPLIT.right）。
 * 屏入面嘅元件（量 px、畫延伸到螢幕邊嘅暗層）讀返屏自己嘅數。
 */
import type { StageFit } from './fitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { PANE_SCALE, SPLIT } from './layouts/duoSplit';

/** 左屏（資訊同控件）｜右屏（唱片機） */
export type PaneSide = 'left' | 'right';

/** 屏底同舞台底之間（舞台單位）：1552 × PANE_SCALE 比 755 矮少少 */
const BELOW_PANE = SPLIT.height - SPLIT.pane.height;

/** 舞台嘅縮放（`fitSplitStage`）→ 一屏嘅縮放：1 屏單位 = PANE_SCALE 舞台單位；冇多出嚟嘅高度；延伸換算做屏單位 */
export const paneFit = (stage: StageFit, side: PaneSide): StageFit => ({
    unit: stage.unit * PANE_SCALE,
    heightUnits: DUO_PANE_HEIGHT,
    extraUnits: 0,
    offsetX: stage.offsetX + SPLIT[side].x * stage.unit,
    offsetY: stage.offsetY,
    bleedTop: stage.bleedTop / PANE_SCALE,
    bleedBottom: (stage.bleedBottom + BELOW_PANE) / PANE_SCALE,
});
