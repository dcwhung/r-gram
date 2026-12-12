/*
 * 擬真 MV 電視（CR-019 D174；設計稿第 25 版 realistic.js `TV_PX`、`TV_SHAPES`、`TV_SCREEN`、`tvSetReal`、
 * `tvGlassReal`）：機身、深凹面板、拱形邊框同玻璃、機身下面嗰條。
 *
 * 全部係設計稿嘅「預覽 px」，原點 = 機身左上。元件喺外面包 `scale(k)`（k = 幾何表 `tv.w` ÷ `TV_SKIN.w`），
 * 所以濾鏡、線粗都照抄預覽數。零件（旋鈕、掣、天線、腳、控制板）喺 `tvParts.ts`。
 *
 * 落影位移（`TvShadow`、`DropSpec`）：dx 照舊寫正數（向右），畫嘅時候用 `metal/light` 嘅 `shadowX` 反轉
 * （光喺右上，影落左下；同 `metalParts` 一樣）。高光錯位同內陰影（`InsetSpec`）照設計稿嘅方向，唔反轉。
 */
import type { InsetSpec } from '../../../components/textures/realFilters';

/** 一塊落影（成個形狀移位再模糊）：預覽 px；`std` = feGaussianBlur stdDeviation */
export interface TvShadow {
    dx: number;
    dy: number;
    std: number;
    color: string;
    opacity?: number;
}

/** 顯像管弧面（設計稿 barrel 嘅參數）：闊、高、左右拱、上下拱、圓角、圓角高 */
export interface BarrelSpec {
    w: number;
    h: number;
    bulgeX: number;
    bulgeY: number;
    corner: number;
    cornerH: number;
}

/** 一條有模糊嘅光線（玻璃反光） */
export interface TvGleam {
    d: string;
    opacity: number;
    width: number;
    std: number;
    round: boolean;
}

/** 機身同黑色面板（`TvBody`）：手機 TV_SKIN；HomeView 正面控制板款 SQUARE_TV_SKIN（T-093f） */
export interface TvBodySkin {
    w: number;
    h: number;
    corner: number;
    shell: {
        shadows: readonly TvShadow[];
        thickness: readonly { dy: number; color: string }[];
        insets: readonly InsetSpec[];
        edge: { color: string; width: number };
        lines: readonly { inset: number; corner: number; color: string; width: number }[];
    };
    front: {
        box: { x: number; y: number; w: number; h: number; corner: number };
        lips: readonly { dx: number; dy: number; color: string }[];
        topShade: { dy: number; std: number; color: string };
        edge: { color: string; width: number };
        insets: readonly InsetSpec[];
    };
}

export const TV_SKIN = {
    /** 機身（預覽 px）；k = 幾何表 tv.w ÷ w */
    w: 366.2,
    h: 326.7,
    corner: 14,
    /** 機底貼地嘅影（橢圓）：中心比機身中心移 dx（向右寫），落影 */
    ground: { dx: 10.3, cy: 353.7, rx: 170, ry: 5, std: 6, color: '#2a2117', opacity: 0.3 },
    /** 外殼：兩層落影、底部厚度（向下移嘅兩層）、拉絲暖銀、內光暗、外邊同兩條內線 */
    shell: {
        shadows: [
            { dx: 8, dy: 18, std: 6.5, color: 'rgba(50,40,25,.26)' },
            { dx: 2, dy: 5, std: 2, color: 'rgba(0,0,0,.26)' },
        ] satisfies readonly TvShadow[],
        thickness: [
            { dy: 3.6, color: '#645f56' },
            { dy: 2.2, color: '#8d897f' },
        ],
        insets: [
            { dx: 0, dy: 2.4, blur: 1.6, color: '#ffffff', opacity: 1 },
            { dx: 2.2, dy: 0, blur: 2, color: '#ffffff', opacity: 0.7 },
            { dx: -2.6, dy: 0, blur: 3, color: '#000000', opacity: 0.2 },
            { dx: 0, dy: -3.2, blur: 3, color: '#000000', opacity: 0.32 },
        ] satisfies readonly InsetSpec[],
        edge: { color: 'rgba(0,0,0,.45)', width: 0.6 },
        lines: [
            { inset: 3.2, corner: 11.5, color: 'rgba(255,255,255,.85)', width: 0.7 },
            { inset: 3.55, corner: 11.2, color: 'rgba(0,0,0,.2)', width: 0.6 },
        ],
    },
    /** 黑色面板（深凹）：底下兩條光邊（向下、向右錯位）、頂部暗邊、四邊內陰影 */
    front: {
        box: { x: 9.8, y: 9.4, w: 347, h: 247, corner: 10 },
        lips: [
            { dx: 0, dy: 1.6, color: 'rgba(255,255,255,.95)' },
            { dx: 1.4, dy: 0, color: 'rgba(255,255,255,.6)' },
        ],
        topShade: { dy: -1.4, std: 0.5, color: 'rgba(0,0,0,.4)' },
        edge: { color: '#000', width: 0.7 },
        insets: [
            { dx: 0, dy: 3.4, blur: 5, color: '#000000', opacity: 1 },
            { dx: 2.4, dy: 0, blur: 4, color: '#000000', opacity: 0.8 },
            { dx: -1.6, dy: 0, blur: 3, color: '#000000', opacity: 0.6 },
            { dx: 0, dy: -1.2, blur: 0, color: '#ffffff', opacity: 0.09 },
        ] satisfies readonly InsetSpec[],
    },
    /** 顯像管：米色邊框（上下向外拱）→ 光邊 → 內斜面 → 玻璃底；`at` = 邊框左上 */
    bezel: {
        at: { x: 15.1, y: 14 },
        shape: { w: 273, h: 237.7, bulgeX: 1.4, bulgeY: 3, corner: 24, cornerH: 23 },
        shadow: { dx: 2.2, dy: 4, std: 2.6, color: '#000', opacity: 0.9 } satisfies TvShadow,
        stroke: { color: '#141414', width: 0.6 },
        edge: {
            shape: { w: 271, h: 235.7, bulgeX: 1.4, bulgeY: 3, corner: 23.5, cornerH: 22.5 },
            at: { x: 1, y: 1 },
            width: 1.5,
        },
        lip: {
            shape: { w: 260.4, h: 227.7, bulgeX: 2, bulgeY: 4.5, corner: 26, cornerH: 24 },
            at: { x: 6.3, y: 5 },
            stroke: { color: '#000', opacity: 0.3, width: 0.5 },
        },
        /** 玻璃底（黑），喺邊框入面 glass.at − bezel.at */
        back: { fill: '#050506', stroke: '#040404', width: 2.4 },
    },
    /** 玻璃（R6：左右拱 2.4、上下拱 5.5）：`at` = 玻璃左上（機身座標） */
    glass: {
        at: { x: 27.1, y: 23.7 },
        shape: { w: 249, h: 218.3, bulgeX: 2.4, bulgeY: 5.5, corner: 26, cornerH: 24 },
        /** 畫面四邊微彎嘅遮罩（喺片上面） */
        edgeMasks: [
            { d: 'M3 39H246V46.4Q124.5 39 3 46.4z', fill: '#0c0c0d' },
            { d: 'M3 180.2H246V172.6Q124.5 180 3 172.6z', fill: '#0a0a0b' },
            { d: 'M3 39H7.2Q3.4 109.5 7.2 180H3z', fill: '#0b0b0c' },
            { d: 'M246 39H241.8Q245.6 109.5 241.8 180H246z', fill: '#0b0b0c' },
        ],
        /** 玻璃邊嘅暗影（粗線沿玻璃邊模糊） */
        rimShade: { width: 20, std: 6, opacity: 0.95 },
        /** 左上柔光 */
        spec: { cx: 84, cy: 36, rx: 118, ry: 54 },
        /** 跟弧度嘅反光線（頂兩條、底一條、左邊一條） */
        gleams: [
            { d: 'M30 18C92 10 157 10 219 18', opacity: 0.14, width: 10, std: 2.6, round: true },
            { d: 'M32 16.8C93 9 156 9 217 16.8', opacity: 0.62, width: 1.5, std: 0.6, round: true },
            {
                d: 'M42 203.6C97 210.4 152 210.4 207 203.6',
                opacity: 0.09,
                width: 5,
                std: 2.6,
                round: true,
            },
            {
                d: 'M10.5 44C6.6 92 6.6 128 10.5 176',
                opacity: 0.1,
                width: 4,
                std: 2.6,
                round: false,
            },
        ] satisfies readonly TvGleam[],
        /** 掃描線（喺片上面，跟開機縮放）：每 pitch 一條 line 高、黑色幾多 */
        scan: { pitch: 2, line: 0.7 },
    },
    /** 機身下面嗰條：凹槽進度線、指示燈、字嘅白色錯位、凹刻虛線 */
    strip: {
        groove: {
            h: 1.8,
            rx: 1,
            minW: 1.6,
            shine: { dy: 0.7, color: 'rgba(255,255,255,.95)' },
            track: '#8f9193',
            inset: {
                dx: 0,
                dy: 0.6,
                blur: 0.6,
                color: '#000000',
                opacity: 0.5,
            } satisfies InsetSpec,
        },
        led: {
            r: 3.3,
            halo: { r: 4.7, opacity: 0.6, std: 2.5 },
            stroke: { color: 'rgba(120,70,0,.55)', width: 0.6 },
            glint: { dx: -0.6, dy: -1, r: 1.1, opacity: 0.7 },
        },
        emboss: { dy: 0.7, color: '#fff', opacity: 0.85 },
        dashes: {
            dy: 42.9,
            w: 188.4,
            pattern: '5.6 3.1',
            shine: { dy: 1.2, opacity: 0.7 },
            line: { dy: 0.5, color: '#7d7f82' },
        },
    },
} as const;

/** 每預覽 px 幾多設計單位（設計稿 tvK） */
export const tvSkinK = (tvWidth: number): number => tvWidth / TV_SKIN.w;
