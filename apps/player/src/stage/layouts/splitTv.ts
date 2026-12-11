import { DESIGN_WIDTH } from '../fitStage';
import { TV_BOX } from './duoPane';
import { SPLIT, SPLIT_WIDTH_PX } from './duoSplit';
import { PHONE_LAYOUT } from './phone';
import type { StageLayout } from './types';

/*
 * Duo 打開・橫嘅 MV 電視（CR-030 D220、T-091f；共用決定 #3：電視佔滿左右兩屏）。
 * 設計稿 SPLIT_TV 係側板款電視（realistic.js tvSetRealSide：控件喺右邊直板、屏幕用盡高度），播放端未有嗰套擬真零件：
 * 暫時用手機電視（同一套元件、行為、感應範圍），連天線同腳縮到舞台高度，左右置中。電視喺自己嘅框入面用手機座標
 *（框 = 1080 × SPLIT_TV_FRAME_HEIGHT 個電視單位，縮 SPLIT_TV_SCALE 擺喺舞台；同 PaneFrame 一樣做法）
 */

/** 框嘅高度（電視單位）：天線最高 340 + 機身連腳 992（TV_BOX） */
export const SPLIT_TV_FRAME_HEIGHT = TV_BOX.antenna + TV_BOX.body;
/** 1 個電視單位 = 幾多舞台單位：框高 = 舞台高 755 */
export const SPLIT_TV_SCALE = SPLIT.height / SPLIT_TV_FRAME_HEIGHT;

const frameWidth = DESIGN_WIDTH * SPLIT_TV_SCALE;

/** 框喺舞台嘅左邊同闊（舞台單位）：左右置中 */
export const SPLIT_TV_FRAME = { x: (DESIGN_WIDTH - frameWidth) / 2, width: frameWidth } as const;

export const SPLIT_TV: StageLayout = {
    ...PHONE_LAYOUT,
    id: 'splitTv',
    // 天線頂貼住框頂，腳企喺框底（同手機一樣，機身頂 = 天線高度）
    tv: { ...PHONE_LAYOUT.tv, y: TV_BOX.antenna },
    // 44pt：框闊 1080 個電視單位 = 876 px × SPLIT_TV_SCALE
    clearance: { ...PHONE_LAYOUT.clearance, viewportPt: SPLIT_WIDTH_PX * SPLIT_TV_SCALE },
};
