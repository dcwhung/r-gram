/**
 * 光源（CR-019 D167、R8；設計稿第 25 版 `shadowReal`）：光喺右上，落影落左下。
 * 設計稿零件嘅落影位移照舊寫向右下（dx 正數），畫嘅時候 x 乘 `shadowSignX` 反轉。
 */
export const LIGHT = {
    shadowSignX: -1,
} as const;

/** 設計稿嘅落影 x 位移 → 跟光源方向嘅位移 */
export const shadowX = (dx: number): number => dx * LIGHT.shadowSignX;
