import { DESIGN_WIDTH } from '../../stage/fitStage';
import { FULL_TURN_DEG } from '../../utils/math';

/*
 * 擬真材質（CR-019，設計稿第 25 版）嘅色標表：數值同 _mockups_/home-turntable/src/realistic.js 嘅 TEX_* 一樣。
 * 色標 = [顏色, 位置]：錐形漸變位置係 0–1（一圈）；放射漸變位置係預覽 px（同紋理半徑一個單位）
 */
export type Stop = readonly [color: string, at: number];
export type Stops = readonly Stop[];

/** CSS repeating-*-gradient：一個週期入面嘅色標 */
export interface RepeatingStops {
    period: number;
    points: Stops;
}

/** 設計稿 deg360()：角度 → 一圈嘅分數 */
const turns = (list: Stops): Stops => list.map(([color, deg]) => [color, deg / FULL_TURN_DEG]);

export const TEX_ALU: Stops = [
    ['#fafaf8', 0],
    ['#b4b6b8', 0.09],
    ['#ededeb', 0.18],
    ['#9a9c9e', 0.27],
    ['#e4e4e2', 0.37],
    ['#c4c6c8', 0.46],
    ['#fbfbf9', 0.54],
    ['#a6a8aa', 0.64],
    ['#e8e8e6', 0.73],
    ['#b0b2b4', 0.82],
    ['#f1f1ef', 0.91],
    ['#fafaf8', 1],
];

export const TEX_HAIR: RepeatingStops = {
    period: 1.7,
    points: [
        ['rgba(255,255,255,.14)', 0],
        ['rgba(255,255,255,.14)', 0.5],
        ['rgba(0,0,0,.06)', 0.5],
        ['rgba(0,0,0,.06)', 1.1],
        ['rgba(255,255,255,0)', 1.1],
        ['rgba(255,255,255,0)', 1.7],
    ],
};

export const TEX_KNURL: RepeatingStops = {
    period: 3,
    points: [
        ['#f6f6f4', 0],
        ['#f6f6f4', 1],
        ['#6c6e71', 1.7],
        ['#6c6e71', 2.6],
        ['#f6f6f4', 3],
    ],
};

export const TEX_SHADE: Stops = [
    ['rgba(255,255,255,.5)', 0],
    ['rgba(0,0,0,.38)', 0.25],
    ['rgba(255,255,255,.35)', 0.5],
    ['rgba(0,0,0,.42)', 0.75],
    ['rgba(255,255,255,.5)', 1],
];

/** 黑膠扇形反光（角度） */
export const TEX_SHEEN: Stops = turns([
    ['rgba(255,255,255,.13)', 0],
    ['rgba(255,255,255,0)', 20],
    ['rgba(255,255,255,0)', 34],
    ['rgba(255,255,255,.22)', 50],
    ['rgba(255,255,255,.42)', 57],
    ['rgba(255,255,255,.2)', 65],
    ['rgba(255,255,255,0)', 86],
    ['rgba(255,255,255,0)', 126],
    ['rgba(255,255,255,.11)', 150],
    ['rgba(255,255,255,0)', 174],
    ['rgba(255,255,255,0)', 204],
    ['rgba(255,255,255,.2)', 222],
    ['rgba(255,255,255,.5)', 232],
    ['rgba(255,255,255,.58)', 237],
    ['rgba(255,255,255,.24)', 246],
    ['rgba(255,255,255,0)', 272],
    ['rgba(255,255,255,0)', 304],
    ['rgba(255,255,255,.13)', 330],
    ['rgba(255,255,255,.04)', 345],
    ['rgba(255,255,255,.13)', 360],
]);

/** 黑膠光面（角度） */
export const TEX_GLOSS: Stops = turns([
    ['rgba(255,255,255,.04)', 0],
    ['rgba(255,255,255,0)', 22],
    ['rgba(255,255,255,0)', 36],
    ['rgba(255,255,255,.12)', 57],
    ['rgba(255,255,255,0)', 82],
    ['rgba(255,255,255,0)', 208],
    ['rgba(255,255,255,.17)', 235],
    ['rgba(255,255,255,0)', 266],
    ['rgba(255,255,255,0)', 310],
    ['rgba(255,255,255,.04)', 332],
    ['rgba(255,255,255,.04)', 360],
]);

export const TEX_PLATTER: Stops = [
    ['#f6f6f4', 0],
    ['#a9abad', 0.09],
    ['#e9e9e7', 0.17],
    ['#8f9193', 0.27],
    ['#dcdcda', 0.36],
    ['#b5b7b9', 0.46],
    ['#f8f8f6', 0.55],
    ['#9c9ea0', 0.66],
    ['#e2e2e0', 0.76],
    ['#adafb1', 0.87],
    ['#f6f6f4', 1],
];

/** 唱盤邊幼紋：預覽週期 0.4°；點陣只得 1400 px，用 0.8°（一樣睇到係拉絲，唔會起摩爾紋） */
export const TEX_PLATTER_FINE: RepeatingStops = {
    period: 0.8,
    points: [
        ['rgba(255,255,255,.18)', 0],
        ['rgba(255,255,255,.18)', 0.24],
        ['rgba(0,0,0,.08)', 0.24],
        ['rgba(0,0,0,.08)', 0.52],
        ['rgba(255,255,255,0)', 0.52],
        ['rgba(255,255,255,0)', 0.8],
    ],
};

/** 黑膠分軌（預覽 px，R5） */
export const TRACK_GAPS = [119, 151, 178, 208, 232] as const;
/** 每條分軌嘅色標：位置係相對分軌半徑 */
export const TRACK_GAP_PROFILE: Stops = [
    ['rgba(0,0,0,0)', -0.4],
    ['rgba(0,0,0,.8)', 0],
    ['rgba(255,255,255,.08)', 0.9],
    ['rgba(0,0,0,0)', 1.4],
];

/** 黑膠、內圈光面、碟芯（預覽 px） */
export const VINYL_PX = { r: 254.7, inner: 100.5, label: 84 } as const;
/** 黑膠底色（CSS circle 預設 farthest-corner：半徑 × √2）；中間色標喺 0.55 */
export const VINYL_BASE = { colors: ['#1b1b1d', '#0c0c0d', '#060607'], mid: 0.55 } as const;
/** 粗坑紋、幼坑紋（repeating-radial-gradient，預覽 px） */
export const VINYL_GROOVES: RepeatingStops = {
    period: 7.1,
    points: [
        ['rgba(0,0,0,0)', 0],
        ['rgba(0,0,0,.22)', 1.9],
        ['rgba(0,0,0,0)', 3.7],
        ['rgba(255,255,255,.03)', 5.3],
        ['rgba(0,0,0,0)', 7.1],
    ],
};
export const VINYL_FINE_GROOVES: RepeatingStops = {
    period: 1.5,
    points: [
        ['rgba(0,0,0,.34)', 0],
        ['rgba(0,0,0,.34)', 0.4],
        ['rgba(255,255,255,.06)', 0.75],
        ['rgba(255,255,255,0)', 1.1],
        ['rgba(255,255,255,0)', 1.5],
    ],
};
export const VINYL_LIP: Stops = [
    ['rgba(0,0,0,0)', 248.4],
    ['rgba(12,12,13,.96)', 249.1],
    ['rgba(26,26,28,.96)', 252.4],
    ['rgba(82,82,86,.9)', 253.7],
    ['#09090a', 254.7],
];
/** 內圈光面底色 */
export const VINYL_INNER_FILL = '#0d0d0e';
export const VINYL_INNER_RIM: Stops = [
    ['rgba(0,0,0,0)', 94.9],
    ['rgba(0,0,0,.75)', 95.4],
    ['rgba(255,255,255,.12)', 96.2],
    ['rgba(0,0,0,0)', 96.8],
    ['rgba(0,0,0,0)', 99.2],
    ['rgba(255,255,255,.14)', 99.8],
    ['rgba(0,0,0,.7)', 100.5],
];

/** 唱臂底座（R 33.7）兩圈車紋 */
export const ARM_BASE_R = 33.7;
export const ARM_BASE_RINGS: Stops = [
    ['rgba(0,0,0,0)', 13.4],
    ['rgba(0,0,0,.4)', 14],
    ['rgba(255,255,255,.7)', 14.9],
    ['rgba(0,0,0,0)', 15.6],
    ['rgba(0,0,0,0)', 30.4],
    ['rgba(255,255,255,.85)', 31.2],
    ['rgba(0,0,0,.18)', 32.2],
    ['rgba(0,0,0,.45)', 33.7],
];

/** 唱盤邊（R 260.7）邊唇 */
export const PLATTER_R = 260.7;
export const PLATTER_LIP: Stops = [
    ['rgba(0,0,0,0)', 254.2],
    ['rgba(0,0,0,.6)', 254.9],
    ['rgba(0,0,0,0)', 256.4],
    ['rgba(255,255,255,0)', 258.3],
    ['rgba(255,255,255,.9)', 259.2],
    ['rgba(70,70,72,.75)', 260.2],
    ['rgba(40,40,42,.8)', 260.7],
];

/** 錐形漸變嘅起點（CSS conic-gradient from X deg） */
export const CONIC_FROM = { alu: 35, shade: 20, platter: 300, none: 0 } as const;

/**
 * 點陣大細（px 見方）：設計稿用嘅數，當係 dpr 3 嘅大細；其他裝置按比例（textureCache）。
 * grain = 幼紋 tile（取代每格跑嘅 feTurbulence，R-043）
 */
export const TEXTURE_PX = { small: 512, big: 1400, grain: 256 } as const;

/** 未畫好之前頂住嘅平色（每款紋理嘅大約平均色；唔閃白） */
export const TEXTURE_FALLBACK = {
    alu: '#d6d7d7',
    shadeAlu: '#c3c4c5',
    knurl: '#b4b5b6',
    armBase: '#d2d3d3',
    platter: '#cbcccd',
    vinyl: '#0e0e0f',
} as const;

/** 設計稿第 25 版嘅預覽闊度（px）：預覽 px × (DESIGN_WIDTH / PREVIEW_WIDTH) = 設計單位 */
const PREVIEW_WIDTH = 393;
/** 預覽 1 px 有幾多設計單位（設計稿 RS） */
export const PREVIEW_TO_DESIGN = DESIGN_WIDTH / PREVIEW_WIDTH;
/** 幼紋：每預覽 px 1.7 個週期 */
const GRAIN_FREQUENCY_PER_PREVIEW_PX = 1.7;

/**
 * 底色幼紋（設計稿 REAL_PAPER.grain、rsGrain）：tile 闊（設計單位）、疊上去嘅不透明度、
 * feTurbulence 同 feColorMatrix（暖啡色，alpha = 1.3 × 噪聲 − 0.5）
 */
export const GRAIN = {
    tile: TEXTURE_PX.grain,
    opacity: 0.36,
    frequency: GRAIN_FREQUENCY_PER_PREVIEW_PX / PREVIEW_TO_DESIGN,
    octaves: 2,
    seed: 11,
    matrix: '0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 1.3 -0.5',
} as const;
