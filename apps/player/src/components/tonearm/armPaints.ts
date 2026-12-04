import type { ArmPaint } from './armDefIds';
import type { ShapeSpec } from './shapes';

/*
 * 擬真唱臂嘅漸層同 pattern（設計稿第 25 版 REAL_DEFS 嘅 rg-cw … rg-scale，數值原樣）。
 * 線性漸層用 userSpaceOnUse（零件自己嘅預覽座標）；放射漸層用 objectBoundingBox
 */
type GradientStop = readonly [offset: number, color: string];

export type ArmPaintSpec =
    | {
          kind: 'linear';
          x1: number;
          y1: number;
          x2: number;
          y2: number;
          stops: readonly GradientStop[];
      }
    | { kind: 'radial'; cx: number; cy: number; r: number; stops: readonly GradientStop[] }
    | { kind: 'pattern'; width: number; height: number; shapes: readonly ShapeSpec[] };

/** 橫向漸層（x1 → x2，y 0） */
const across = (half: number, stops: readonly GradientStop[]): ArmPaintSpec => ({
    kind: 'linear',
    x1: -half,
    y1: 0,
    x2: half,
    y2: 0,
    stops,
});

/** 直向漸層（y1 → y2，x 0） */
const down = (half: number, stops: readonly GradientStop[]): ArmPaintSpec => ({
    kind: 'linear',
    x1: 0,
    y1: -half,
    x2: 0,
    y2: half,
    stops,
});

/** 光喺右上嘅圓頂（軸心帽、螺絲） */
const dome = (stops: readonly GradientStop[]): ArmPaintSpec => ({
    kind: 'radial',
    cx: 0.62,
    cy: 0.28,
    r: 0.85,
    stops,
});

export const ARM_PAINT_SPECS: Readonly<Record<ArmPaint, ArmPaintSpec>> = {
    cw: across(15.5, [
        [0, '#2f3134'],
        [0.08, '#84878b'],
        [0.24, '#d4d6d8'],
        [0.62, '#ffffff'],
        [0.76, '#c2c4c7'],
        [0.92, '#6c6f73'],
        [1, '#34363a'],
    ]),
    ring: across(5.2, [
        [0, '#3a3c3f'],
        [0.2, '#b9bbbe'],
        [0.6, '#ffffff'],
        [0.85, '#909397'],
        [1, '#3f4144'],
    ]),
    dark: across(4.7, [
        [0, '#0e0f10'],
        [0.3, '#2a2b2e'],
        [0.62, '#6a6d71'],
        [0.8, '#2a2b2e'],
        [1, '#0c0c0d'],
    ]),
    headSilver: down(8, [
        [0, '#ffffff'],
        [0.15, '#e3e5e7'],
        [0.6, '#b9bcbf'],
        [1, '#84878a'],
    ]),
    collarSilver: down(5, [
        [0, '#55585b'],
        [0.25, '#ffffff'],
        [0.5, '#c3c6c9'],
        [0.8, '#7b7e82'],
        [1, '#3a3c3f'],
    ]),
    hub: dome([
        [0, '#ffffff'],
        [0.35, '#d4d6d8'],
        [0.75, '#8a8d90'],
        [1, '#505356'],
    ]),
    screw: dome([
        [0, '#a4a7aa'],
        [0.6, '#4c4e51'],
        [1, '#1e1f21'],
    ]),
    knurlH: {
        kind: 'pattern',
        width: 4,
        height: 1.3,
        shapes: [
            { tag: 'rect', x: 0, y: 0, width: 4, height: 0.55, fill: '#000', opacity: 0.3 },
            { tag: 'rect', x: 0, y: 0.65, width: 4, height: 0.3, fill: '#fff', opacity: 0.4 },
        ],
    },
    knurl: {
        kind: 'pattern',
        width: 1.4,
        height: 4,
        shapes: [
            { tag: 'rect', x: 0, y: 0, width: 0.6, height: 4, fill: '#000', opacity: 0.3 },
            { tag: 'rect', x: 0.7, y: 0, width: 0.3, height: 4, fill: '#fff', opacity: 0.45 },
        ],
    },
    brush: {
        kind: 'pattern',
        width: 6,
        height: 0.9,
        shapes: [
            { tag: 'rect', x: 0, y: 0, width: 6, height: 0.3, fill: '#000', opacity: 0.09 },
            { tag: 'rect', x: 0, y: 0.45, width: 6, height: 0.2, fill: '#fff', opacity: 0.3 },
        ],
    },
    thread: {
        kind: 'pattern',
        width: 4,
        height: 1.2,
        shapes: [{ tag: 'rect', x: 0, y: 0, width: 4, height: 0.5, fill: '#000', opacity: 0.32 }],
    },
    scale: {
        kind: 'pattern',
        width: 2.2,
        height: 5,
        shapes: [{ tag: 'rect', x: 0, y: 0, width: 0.5, height: 3, fill: '#fff', opacity: 0.8 }],
    },
};
