/*
 * 唱盤邊嘅擬真畫法（CR-019 D172；設計稿第 25 版 realistic.js `platterReal()`）。拉絲錐形漸變、幼紋同邊唇
 * 喺 T-143 嘅 `platter` 紋理；呢度係下面兩層落影。數值係預覽 px，以唱盤半徑 `PLATTER_R`（260.7）量，
 * 畫嘅時候 × 唱盤半徑 ／ 260.7。
 */

/** 一層落影（設計稿 realDrop()，CSS box-shadow）：位移已經向左下（光源喺右上）；blur = CSS blur（stdDeviation × 2） */
export interface PlatterDrop {
    dx: number;
    dy: number;
    blur: number;
    colour: string;
    opacity: number;
}

export const PLATTER_REAL = {
    /** 遠啲、暖色、好散嘅一層；近啲、黑色、細嘅一層 */
    drops: [
        { dx: -12, dy: 18, blur: 34, colour: '#3c301c', opacity: 0.3 },
        { dx: -3, dy: 6, blur: 9, colour: '#000', opacity: 0.24 },
    ] satisfies readonly PlatterDrop[],
} as const;
