import { DESIGN_WIDTH } from '../fitStage';

/*
 * Duo 打開・橫舞台嘅闊高（設計單位；設計稿 _mockups_/iphone-duo 嘅 SPLIT）。獨立細檔：裝置判斷（`deviceClass`）
 * 同舞台縮放只要比例，唔使 import 成條打開・橫版面表鏈（B-150 ①）。幾何表 `duoSplit.ts` 嘅 `SPLIT` 由呢度攞
 */
export const SPLIT_SIZE = {
    width: DESIGN_WIDTH,
    height: 755,
} as const;
