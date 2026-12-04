/**
 * 舞台底色（CR-019 D172；設計稿第 25 版 realistic.js `REAL_PAPER`）：暖象牙色放射漸變，光心喺右上。
 * `stops` = [顏色, 位置]；`at` = 光心（以舞台做 0–1）；`size` = 橢圓（以舞台闊、高做 1）；
 * `veil`、`veilBlur` = MV 背景嘅象牙色薄紗透明度同模糊（設計單位）。CSS 嗰份喺 tokens.css（測試對數）。
 * 幼紋（`grain`）係紋理基建嘅事（T-143），唔喺呢度。
 */
export const PAPER = {
    stops: [
        ['#fefcf7', 0],
        ['#f7f3ea', 0.42],
        ['#ece6d9', 1],
    ],
    at: { x: 0.64, y: 0.16 },
    size: { x: 1.3, y: 0.85 },
    veil: 0.6,
    veilBlur: 14,
} as const;
