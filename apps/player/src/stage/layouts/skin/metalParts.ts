/*
 * 擬真金屬零件（CR-019 D167、D171；設計稿第 25 版 realistic.js `buttonReal`、`knobReal`、`tickReal`、
 * `screwsReal`、`recordWeightReal`、`realFace`）嘅畫法數字。
 *
 * 設計稿喺預覽 px 畫零件，再乘每件零件自己嘅 k（= 零件半徑 ÷ 預覽半徑，即係每預覽 px 幾多設計單位）。
 * 呢度照抄預覽 px，元件先乘 k：`previewR` 就係計 k 嗰個預覽半徑。
 * 落影（`drops`）嘅 dx 照舊寫向右（正數），畫嘅時候用 `metal/light` 嘅 `shadowX` 反轉（光喺右上，影落左下）。
 * 凹刻、凸刻嘅白色錯位（`emboss`、`highlight`、`shine`）係高光，唔係落影：照設計稿嘅方向，唔反轉。
 */

/** 一個圓形落影（CSS box-shadow）：預覽 px；blur 係 CSS 嘅 blur（= 2 × stdDeviation） */
export interface DropSpec {
    dx: number;
    dy: number;
    blur: number;
    color: string;
}

/** 拉絲鋁圓面（設計稿 realFace）：圓邊光暗喺邊縮入 rimInset、線粗 rimWidth；外邊一條暗線 */
export const REAL_FACE = {
    rimInset: 0.5,
    rimWidth: 1.1,
    edge: { width: 0.6, color: 'rgba(0,0,0,.42)' },
} as const;

/** 細掣（buttonReal）：倒角銀圈 → 拉絲鋁面 → 凹刻 icon（白色錯位 + 深色 icon） */
export const BUTTON_REAL = {
    previewR: 16.3,
    drops: [
        { dx: 2.5, dy: 4.5, blur: 7, color: 'rgba(60,50,30,.3)' },
        { dx: 0.6, dy: 1.2, blur: 1.6, color: 'rgba(0,0,0,.38)' },
    ],
    bevel: { stroke: 'rgba(0,0,0,.28)', width: 0.5 },
    face: 14.1,
    emboss: { dx: 0.35, dy: 0.5, color: '#fff', opacity: 0.9 },
    icon: '#232426',
    /** 停用：蓋一個象牙色圓（比掣大 grow 個設計單位） */
    disabled: { grow: 1, opacity: 0.62 },
} as const;

/** 大旋鈕（knobReal）：滾花外圈 → 倒角 → 拉絲鋁面 → 刻坑指針（專輯色） */
export const KNOB_REAL = {
    previewR: 28,
    /** 旋鈕外面兩圈：光邊、暖色淺影 */
    outerRings: [
        { r: 2.3, width: 0.6, color: 'rgba(255,255,255,.75)' },
        { r: 1.3, width: 1.4, color: 'rgba(120,105,80,.10)' },
    ],
    drops: [
        { dx: 7, dy: 11, blur: 15, color: 'rgba(60,48,28,.34)' },
        { dx: 2, dy: 3.5, blur: 4, color: 'rgba(0,0,0,.34)' },
    ],
    knurlEdge: { width: 0.6, color: 'rgba(0,0,0,.5)' },
    bevel: {
        r: 24.3,
        drop: { dx: 0, dy: 0.8, blur: 1.6, color: 'rgba(0,0,0,.45)' },
        stroke: 'rgba(0,0,0,.45)',
        width: 0.5,
    },
    face: 22.7,
    /** 指針：由 from 畫到 to；白色錯位喺指針自己嘅座標（跟指針轉） */
    pointer: {
        from: 9.3,
        to: 20.7,
        width: 2.2,
        highlight: { dy: 0.6, color: '#fff', opacity: 0.9 },
    },
} as const;

/** 刻度線（tickReal）：深色線 + 畫面方向右下嘅白色錯位（設計單位，唔跟刻度轉） */
export const TICK_REAL = {
    color: '#4a4740',
    emboss: { dx: 1, dy: 1.4, color: '#fff', opacity: 0.9 },
} as const;

/** 螺絲（screwsReal）：圓頂 + 一字坑；坑嘅角度逐粒唔同（輪住用） */
export const SCREW_REAL = {
    r: 11,
    previewR: 4.3,
    halo: { grow: 1.6, color: 'rgba(120,105,80,.10)' },
    drop: { dx: 0.7, dy: 1.1, blur: 1.4, color: 'rgba(0,0,0,.35)' },
    edge: { width: 0.6, color: 'rgba(0,0,0,.38)' },
    /** 坑：半長（× r）、線粗（預覽 px）；高光線：半長（× r）、向下移、線粗（預覽 px） */
    slot: { halfLength: 0.86, width: 0.95, color: '#45474a' },
    shine: { halfLength: 0.8, dy: 0.62, width: 0.35, color: '#fff', opacity: 0.85 },
    slotDeg: [35, -28, -40],
} as const;

/** 唱片壓碟（recordWeightReal）：拉絲鋁 → 滾花 → 倒角 → 黑色嵌片（▶ ❚❚ 同進度圈喺 WeightFace，不變） */
export const WEIGHT_REAL = {
    previewR: 28.5,
    drop: { dx: 3, dy: 5, blur: 9, color: 'rgba(0,0,0,.5)' },
    rim: { inset: 0.4, width: 0.9 },
    edge: { width: 0.6, color: 'rgba(0,0,0,.55)' },
    knurl: { r: 25, width: 0.5, color: 'rgba(0,0,0,.45)' },
    bevel: {
        r: 20,
        drop: { dx: 0, dy: 0.8, blur: 1.5, color: 'rgba(0,0,0,.4)' },
        stroke: 'rgba(0,0,0,.5)',
        width: 0.5,
    },
    inlay: { width: 0.6, sunkInset: 0.6, sunkWidth: 1.2, sunkOpacity: 0.6 },
} as const;
