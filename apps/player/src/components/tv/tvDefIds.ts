/*
 * 擬真電視（CR-019 D169）自己嘅漸層、pattern 同 clipPath 嘅 id 同色標（設計稿第 25 版 realistic.js
 * REAL_DEFS 入面 rsShell、rsTv*、rsTube、tv-*）。畫喺 TvSkinDefs（共用 SvgDefs 入面）；id 一律 `rg-tv-*`
 */
export const TV_DEF = {
    shell: 'rg-tv-shell',
    shellBrush: 'rg-tv-shell-brush',
    front: 'rg-tv-front',
    panel: 'rg-tv-panel',
    dial: 'rg-tv-dial',
    handle: 'rg-tv-handle',
    bezel: 'rg-tv-bezel',
    bezelEdge: 'rg-tv-bezel-edge',
    lip: 'rg-tv-lip',
    tube: 'rg-tv-tube',
    vignette: 'rg-tv-vignette',
    spec: 'rg-tv-spec',
    legMetal: 'rg-tv-leg-metal',
    legRing: 'rg-tv-leg-ring',
    legFoot: 'rg-tv-leg-foot',
    legOcclusion: 'rg-tv-leg-occ',
    legLow: 'rg-tv-leg-low',
    legClip: 'rg-tv-leg-clip',
    base: 'rg-tv-base',
    ball: 'rg-tv-ball',
    /** 玻璃形狀（喺片上面嗰層 TvGlassOver 定義） */
    glassClip: 'rg-tv-glass-clip',
} as const;

export const tvRef = (id: string): string => `url(#${id})`;

/** 色標：位置、顏色、不透明度 */
export type Stop = readonly [offset: number, colour: string, opacity?: number];

/** objectBoundingBox 嘅漸層：由 (0, 0) 到 `to`；`user` = 用零件自己座標（x1 y1 x2 y2） */
export interface LinearDef {
    id: string;
    to?: readonly [number, number];
    user?: readonly [number, number, number, number];
    stops: readonly Stop[];
}

export interface RadialDef {
    id: string;
    cx: number;
    cy: number;
    r: number;
    stops: readonly Stop[];
}

const DOWN = [0, 1] as const;
const ACROSS = [1, 0] as const;

export const TV_LINEARS: readonly LinearDef[] = [
    {
        id: TV_DEF.shell,
        to: DOWN,
        stops: [
            [0, '#fdfcf9'],
            [0.05, '#e6e4de'],
            [0.5, '#d6d4ce'],
            [1, '#bbb8b0'],
        ],
    },
    {
        id: TV_DEF.front,
        to: DOWN,
        stops: [
            [0, '#26272a'],
            [0.4, '#151617'],
            [1, '#0c0c0d'],
        ],
    },
    {
        id: TV_DEF.panel,
        to: DOWN,
        stops: [
            [0, '#202124'],
            [1, '#141516'],
        ],
    },
    {
        id: TV_DEF.handle,
        to: DOWN,
        stops: [
            [0, '#fff'],
            [0.35, '#cfd1d3'],
            [1, '#86888b'],
        ],
    },
    {
        id: TV_DEF.bezel,
        to: DOWN,
        stops: [
            [0, '#fffdf6'],
            [0.28, '#f3eee1'],
            [0.74, '#ddd6c5'],
            [1, '#bdb5a2'],
        ],
    },
    {
        id: TV_DEF.bezelEdge,
        to: DOWN,
        stops: [
            [0, '#fff', 1],
            [0.4, '#fff', 0],
            [0.62, '#000', 0],
            [1, '#000', 0.4],
        ],
    },
    {
        id: TV_DEF.lip,
        to: DOWN,
        stops: [
            [0, '#8f8776'],
            [0.12, '#bdb6a5'],
            [0.45, '#e6e1d4'],
            [0.85, '#fbf8ef'],
            [1, '#fffef9'],
        ],
    },
    {
        id: TV_DEF.legMetal,
        to: ACROSS,
        stops: [
            [0, '#5f6265'],
            [0.2, '#a1a4a7'],
            [0.48, '#d9dbdc'],
            [0.64, '#f1f2f2'],
            [0.82, '#b2b5b8'],
            [1, '#6a6d70'],
        ],
    },
    {
        id: TV_DEF.legRing,
        to: ACROSS,
        stops: [
            [0, '#5c5f62'],
            [0.3, '#eeeeed'],
            [0.62, '#ffffff'],
            [0.82, '#a7a9ac'],
            [1, '#4f5255'],
        ],
    },
    {
        id: TV_DEF.legFoot,
        to: ACROSS,
        stops: [
            [0, '#030304'],
            [0.34, '#1b1c1e'],
            [0.63, '#434447'],
            [0.8, '#17181a'],
            [1, '#000000'],
        ],
    },
    {
        id: TV_DEF.legOcclusion,
        user: [0, 4.5, 0, 11],
        stops: [
            [0, '#000', 0.8],
            [1, '#000', 0],
        ],
    },
    {
        id: TV_DEF.legLow,
        user: [0, 20.5, 0, 28],
        stops: [
            [0, '#000', 0],
            [1, '#000', 0.55],
        ],
    },
    {
        id: TV_DEF.base,
        to: DOWN,
        stops: [
            [0, '#fafaf9'],
            [0.5, '#b9bbbd'],
            [1, '#77797c'],
        ],
    },
];

export const TV_RADIALS: readonly RadialDef[] = [
    {
        id: TV_DEF.dial,
        cx: 0.5,
        cy: 0.5,
        r: 0.707,
        stops: [
            [0, '#232427'],
            [0.62, '#101011'],
            [1, '#000'],
        ],
    },
    {
        id: TV_DEF.tube,
        cx: 0.46,
        cy: 0.4,
        r: 0.9,
        stops: [
            [0, '#232427'],
            [0.6, '#0c0c0d'],
            [1, '#020203'],
        ],
    },
    {
        id: TV_DEF.vignette,
        cx: 0.5,
        cy: 0.5,
        r: 0.72,
        stops: [
            [0.5, '#000', 0],
            [1, '#000', 0.75],
        ],
    },
    {
        id: TV_DEF.spec,
        cx: 0.5,
        cy: 0.5,
        r: 0.5,
        stops: [
            [0, '#fff', 0.2],
            [1, '#fff', 0],
        ],
    },
    {
        id: TV_DEF.ball,
        cx: 0.62,
        cy: 0.3,
        r: 0.8,
        stops: [
            [0, '#ffffff'],
            [0.45, '#c2c4c6'],
            [1, '#55585b'],
        ],
    },
];

/** 外殼橫向拉絲（rsShellBrush）：每 h 一組，白線、暗線 */
export const SHELL_BRUSH = {
    w: 4,
    h: 1.7,
    lines: [
        { y: 0, h: 0.5, color: '#fff', opacity: 0.2 },
        { y: 0.5, h: 0.6, color: '#000', opacity: 0.045 },
    ],
} as const;
