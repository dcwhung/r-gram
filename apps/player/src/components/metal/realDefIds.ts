/*
 * 擬真金屬零件（CR-019，T-143）用嘅共用漸層 id（設計稿 REAL_DEFS 嘅 rsHi、rsRim……）。
 * 放喺 RealGradients（SvgDefs 入面）；同 `DEF` 分開，免得幾條 lane 同時改同一個表
 */
export const REAL_DEF = {
    /** 右上柔光 */
    hi: 'rs-hi',
    /** 凸起圓邊：右上光、左下暗 */
    rim: 'rs-rim',
    /** 凹入圓邊：右上暗、左下光 */
    sunk: 'rs-sunk',
    /** 倒角銀圈：細掣、旋鈕、壓碟（光暗略有唔同） */
    bevel: 'rs-bevel',
    bevelKnob: 'rs-bevel-knob',
    bevelWeight: 'rs-bevel-weight',
    /** 壓碟嘅黑色嵌片 */
    inlay: 'rs-inlay',
    /** 螺絲圓頂 */
    screw: 'rs-screw',
} as const;

export type RealDefId = (typeof REAL_DEF)[keyof typeof REAL_DEF];

/** `fill` / `stroke` 用：`url(#id)` */
export const realRef = (id: RealDefId): string => `url(#${id})`;
