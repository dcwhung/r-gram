/*
 * 擬真 MV 電視嘅零件（CR-019 D169；設計稿第 25 版 realistic.js `tvAntennaReal`、`tvLegArt`、`TV_LEGS_PX`、
 * `TV_PANEL_PX`、`tvKnobReal`、`tvButtonReal`）。預覽 px，規則同 `tv.ts`：
 * 落影 dx 寫正數（向右），畫嘅時候 `shadowX` 反轉；高光錯位、內陰影照設計稿方向。
 */
import type { InsetSpec } from '../../../components/textures/realFilters';
import type { DropSpec } from './metalParts';
import type { TvShadow } from './tv';

/** 天線一節：由 from 到 to（天線座標：底座中心做原點），幾層線由外到內 */
interface AntennaSegment {
    from: readonly [number, number];
    to: readonly [number, number];
    color: string;
    width: number;
}

export interface AntennaRod {
    /** 成支（最幼嗰節伸到球頭） */
    d: string;
    /** 反光線錯位（預覽 px） */
    shine: { dx: number; dy: number };
    /** 粗嘅兩節、接位環 */
    segments: readonly AntennaSegment[];
    ball: readonly [number, number];
}

const ROD_BODY = { edge: '#3a3d40', body: '#c9cbcd', shine: '#ffffff' } as const;

const lower = (
    from: readonly [number, number],
    to: readonly [number, number],
    shineFrom: readonly [number, number],
    shineTo: readonly [number, number],
): AntennaSegment[] => [
    { from, to, color: ROD_BODY.edge, width: 4 },
    { from, to, color: ROD_BODY.body, width: 3 },
    { from: shineFrom, to: shineTo, color: ROD_BODY.shine, width: 1 },
];

export const TV_PARTS = {
    /** 三節伸縮天線：原點 = 底座中心（機身座標 at） */
    antenna: {
        at: { x: 183.1, y: -4.3 },
        shadow: { dx: 4, dy: 5, std: 1.6, color: '#000', opacity: 0.28, width: 2.4 } as const,
        rod: [
            { color: '#45474b', width: 2.8 },
            { color: '#b9bcbf', width: 2 },
            { color: '#ffffff', width: 0.8 },
        ],
        rods: [
            {
                d: 'M-3.7 0-76.3-103',
                shine: { dx: 0.5, dy: -0.2 },
                segments: [
                    ...lower([-3.7, 0], [-32.7, -41.2], [-3.1, -0.3], [-32.1, -41.5]),
                    { from: [-31, -38.7], to: [-32.7, -41.2], color: '#6a6d71', width: 4.4 },
                    { from: [-53.8, -71], to: [-55.3, -73.2], color: '#7b7e82', width: 3 },
                ],
                ball: [-76.3, -103],
            },
            {
                d: 'M3.7 0 73-117.7',
                shine: { dx: 0.5, dy: 0.2 },
                segments: [
                    ...lower([3.7, 0], [31.4, -47], [4.3, 0.3], [32, -46.7]),
                    { from: [29.9, -44.4], to: [31.4, -47], color: '#6a6d71', width: 4.4 },
                    { from: [50.7, -79.8], to: [52.1, -82.2], color: '#7b7e82', width: 3 },
                ],
                ball: [73, -117.7],
            },
        ] satisfies readonly AntennaRod[],
        ball: { r: 3.4, stroke: '#3a3d40', width: 0.4 },
        /** 底座（機身座標）：圓角座、頂光線、兩粒螺絲 */
        base: {
            d: 'M167.1 1.2V-2.3Q167.1-5.5 170.3-5.5H195.9Q199.1-5.5 199.1-2.3V1.2z',
            top: -5.5,
            stroke: { color: '#3f4245', width: 0.5 },
            shine: { d: 'M168.8-4.3H197.4', opacity: 0.9, width: 0.5 },
            screws: { xs: [179.6, 186.6], y: -2.7, r: 1.5, color: '#2c2e30' },
        },
    },
    /** 圓錐機腳（R7）：頂中心（機身座標）、外撇幾多度；貼地影 */
    legs: {
        at: [
            { x: 62, y: 324.7, skew: -11, floorDx: 8.8 },
            { x: 304.3, y: 324.7, skew: 11, floorDx: -1.1 },
        ],
        /** 腳底（腳自己座標，包埋弧位） */
        bottom: 28.1,
        outline: 'M-13.8 0H13.8L7.3 25.5Q0 28.1-7.3 25.5z',
        edge: { color: '#1c1d1f', width: 0.4 },
        /** 模糊咗嘅光暗條（blur 0.5） */
        streaks: [
            { d: 'M-13.8 0H-9.9L-5.1 27H-7.4z', color: '#26282a', opacity: 0.5 },
            { d: 'M13.8 0H11.9L6.2 27H7.4z', color: '#26282a', opacity: 0.42 },
            { d: 'M2.1 0H7.5L4 27H1.1z', color: '#ffffff', opacity: 0.96 },
        ],
        streakStd: 0.5,
        sharpShine: { d: 'M-11.9 0H-10.7L-5.6 27H-6.2z', opacity: 0.28 },
        foot: 'M-9.31 17.6Q0 20.8 9.31 17.6L7.3 25.5Q0 28.1-7.3 25.5z',
        footShade: { d: 'M-9.31 17.6Q0 20.8 9.31 17.6L8.95 19.2Q0 22.4-8.95 19.2z', opacity: 0.5 },
        ring: 'M-9.85 15.5Q0 18.8 9.85 15.5L9.31 17.6Q0 20.8-9.31 17.6z',
        ringEdge: { color: '#2c2e30', width: 0.3 },
        ringShine: { d: 'M-9.8 15.75Q0 19.05 9.8 15.75', opacity: 0.8, width: 0.35 },
        ringShade: { d: 'M-10.1 14.7Q0 18 10.1 14.7L9.85 15.6Q0 18.9-9.85 15.6z', opacity: 0.28 },
        /** 機底遮住腳頂嘅暗、腳底嘅暗（漸層喺 TvSkinDefs） */
        occlusion: { x: -15, y: 0, w: 30, h: 13 },
        low: { x: -15, y: 20.5, w: 30, h: 8.5 },
        floor: { cy: 352.3, rx: 13, ry: 2.5, std: 1.3, opacity: 0.6 },
    },
    /** 控制板（機身座標 at）：落影、黑框、光邊、內光暗、喇叭柵 */
    panel: {
        at: { x: 292.8, y: 15.7 },
        w: 58.3,
        h: 234.7,
        corner: 9,
        shadow: { dx: 1.5, dy: 3, std: 2, color: 'rgba(0,0,0,.85)' } satisfies TvShadow,
        frames: [
            { grow: 1.7, corner: 10.7, color: '#000' },
            { grow: 0.8, corner: 9.8, color: 'rgba(255,255,255,.3)' },
        ],
        insets: [
            { dx: 0, dy: 1.2, blur: 0, color: '#ffffff', opacity: 0.16 },
            { dx: 0, dy: -2.4, blur: 3, color: '#000000', opacity: 0.75 },
        ] satisfies readonly InsetSpec[],
        grille: { x: 8.7, top: 8.7, span: 40.8, pitch: 5.5, w: 41.3, slot: 2.3, shine: 0.45 },
        grilleShineOpacity: 0.16,
    },
    /** 黑色刻度盤旋鈕（tvKnobReal）：以旋鈕中心做原點 */
    dial: {
        r: 25.8,
        drop: { dx: 2, dy: 4, blur: 6, color: 'rgba(0,0,0,.95)' } satisfies DropSpec,
        edge: { color: 'rgba(255,255,255,.32)', width: 0.7 },
        rim: { r: 25.1, width: 1.4, opacity: 0.25 },
        ticks: {
            every: 6,
            long: { from: 18.4, to: 23.2, width: 1 },
            short: { from: 19.6, to: 22.6, width: 0.6 },
            color: '#e9e6dc',
            opacity: 0.9,
        },
        cap: {
            r: 16.8,
            drops: [
                { dx: 2.4, dy: 5, blur: 6, color: 'rgba(0,0,0,.95)' },
                { dx: 0.6, dy: 1.4, blur: 1.6, color: '#000' },
            ] satisfies readonly DropSpec[],
            edge: { color: '#000', width: 0.6 },
        },
        face: 14,
        /**
         * 把手：照抄設計稿打橫嘅數（指示坑喺右，漸層由上到下橫跨把手）；畫嘅時候轉 turn + zeroDeg
         * （app 以「向上」做 0°，旋鈕角度不變）。落影喺畫面方向（唔跟把手轉）
         */
        handle: {
            body: { x: -12.5, y: -3.3, width: 25, height: 6.6, rx: 3.3 },
            stroke: { color: 'rgba(0,0,0,.5)', width: 0.5 },
            shadow: { dx: 0.6, dy: 1.4, std: 0.9, color: '#000', opacity: 0.6 } satisfies TvShadow,
            shine: { d: 'M-11-2.7H11', width: 0.6 },
            notch: { x: 3.9, y: -0.8, width: 6.4, height: 1.6, rx: 0.8, color: '#1b1c1e' },
            notchShine: { d: 'M4.3 1.05H9.9', opacity: 0.8, width: 0.5 },
            /** 設計稿把手打橫（指示坑喺 +x = 0°）；app 嘅 turn 0 = 向上，所以再轉 −90° */
            zeroDeg: -90,
        },
    },
    /** ▶ ❚❚ ■（tvButtonReal）：倒角銀圈 + 凹面拉絲鋁；著燈 = view.glow 光圈 + 圈 + icon */
    button: {
        r: 14.5,
        halo: { grow: 1.2, width: 4.8, opacity: 0.62, std: 2.4 },
        litDrop: { dx: 1.6, dy: 3.4, blur: 5, color: 'rgba(40,35,25,.3)' } satisfies DropSpec,
        ring: { grow: 0.75, width: 1.5 },
        drops: [
            { dx: 2.4, dy: 5, blur: 7, color: 'rgba(40,35,25,.5)' },
            { dx: 0.6, dy: 1.4, blur: 1.6, color: 'rgba(0,0,0,.5)' },
        ] satisfies readonly DropSpec[],
        bevel: { color: 'rgba(0,0,0,.35)', width: 0.5 },
        rim: { inset: 0.5, width: 1 },
        face: 12.3,
        /** icon 喺 12 × 12 嘅格（左上 = 中心 − iconHalf）；凹刻 = 白色錯位 */
        iconHalf: 6,
        emboss: { dx: 0.35, dy: 0.5, color: '#fff', opacity: 0.9 },
        icon: '#232426',
    },
} as const;
