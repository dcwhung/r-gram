/*
 * 黑膠 + 圓標嘅擬真畫法（CR-019 D172；設計稿第 25 版 realistic.js `vinylLabelArtReal()`、`discShadeReal()`）。
 * 數值係預覽 px，以黑膠半徑 `VINYL_PX.r`（254.7）量；畫嘅時候 × 碟面半徑 ART ／ 254.7 換成碟面單位。
 * 坑紋、分軌、反光、內圈光面喺 T-143 嘅 `vinyl` 紋理（一張靜止點陣），呢度只係紋理以外嘅線同影。
 */

/** 一條圈：由某個半徑縮入幾多、線粗、不透明度 */
export interface RingSpec {
    inset: number;
    width: number;
    opacity: number;
}

export const VINYL_REAL = {
    /**
     * 圓標落喺黑膠上嘅影：圓標邊外 gap 嘅一條黑圈（粗 width、不透明度 opacity），模糊 blur（stdDeviation）。
     * 設計稿用模糊濾鏡；app 用放射漸變畫同一個橫切面（碟疊入面嘅碟唔可以有模糊濾鏡，T-131）
     */
    labelShadow: { gap: 1.2, width: 2, blur: 1.5, opacity: 0.6 },
    /** 圓標邊：凹位光暗（rsSunk）一圈、黑邊一圈 */
    labelSunk: { inset: 0.3, width: 1.6, opacity: 0.5 } satisfies RingSpec,
    labelEdge: { inset: 0, width: 0.7, opacity: 0.85 } satisfies RingSpec,
    /** 碟邊：入少少一條白光、最外一條黑線 */
    rimGlint: { inset: 0.8, width: 0.8, opacity: 0.16 } satisfies RingSpec,
    outline: { inset: 0, width: 0.5, opacity: 1 } satisfies RingSpec,
} as const;

/**
 * 碟嘅落影（設計稿 `discShadeReal()`：預覽 `-1.2px 2.2px 3px`）：碟貼住唱盤，影細而實。
 * 位移喺 `components/disc/discArt`（T-144）；呢度係模糊（stdDeviation）同不透明度。三款碟一樣
 */
export const DISC_SHADE = { blur: 1.5, opacity: 0.65 } as const;
