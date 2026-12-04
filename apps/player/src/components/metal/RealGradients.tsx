import { REAL_DEF } from './realDefIds';

type GradientStop = readonly [offset: number, color: string, opacity?: number];

/** 斜向漸層嘅方向（objectBoundingBox）：由右上到左下 */
interface Direction {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

/** 圓邊（rim、sunk）：右上 → 左下 */
const EDGE: Direction = { x1: 0.6, y1: 0, x2: 0.4, y2: 1 };
/** 倒角（細掣、旋鈕） */
const BEVEL: Direction = { x1: 0.67, y1: 0.03, x2: 0.33, y2: 0.97 };
/** 倒角（壓碟） */
const BEVEL_WEIGHT: Direction = { x1: 0.71, y1: 0.05, x2: 0.29, y2: 0.95 };

/* 數值同設計稿第 25 版 realistic.js REAL_DEFS 一樣 */
const LINEAR: readonly { id: string; at: Direction; stops: readonly GradientStop[] }[] = [
    {
        id: REAL_DEF.rim,
        at: EDGE,
        stops: [
            [0, '#fff', 0.95],
            [0.35, '#fff', 0],
            [0.65, '#000', 0],
            [1, '#000', 0.25],
        ],
    },
    {
        id: REAL_DEF.sunk,
        at: EDGE,
        stops: [
            [0, '#000', 0.38],
            [0.4, '#000', 0],
            [0.7, '#fff', 0],
            [1, '#fff', 0.9],
        ],
    },
    {
        id: REAL_DEF.bevel,
        at: BEVEL,
        stops: [
            [0, '#fff'],
            [0.45, '#c2c4c6'],
            [1, '#74767a'],
        ],
    },
    {
        id: REAL_DEF.bevelKnob,
        at: BEVEL,
        stops: [
            [0, '#fff'],
            [0.45, '#c6c8ca'],
            [1, '#7d7f82'],
        ],
    },
    {
        id: REAL_DEF.bevelWeight,
        at: BEVEL_WEIGHT,
        stops: [
            [0, '#fff'],
            [0.4, '#c9cbcd'],
            [1, '#7b7d80'],
        ],
    },
];

const RADIAL: readonly {
    id: string;
    cx: number;
    cy: number;
    r: number;
    stops: readonly GradientStop[];
}[] = [
    {
        id: REAL_DEF.hi,
        cx: 0.58,
        cy: 0.3,
        r: 0.56,
        stops: [
            [0, '#fff', 0.4],
            [1, '#fff', 0],
        ],
    },
    {
        id: REAL_DEF.inlay,
        cx: 0.62,
        cy: 0.22,
        r: 1,
        stops: [
            [0, '#4c4d50'],
            [0.38, '#1b1c1e'],
            [0.78, '#050506'],
        ],
    },
    {
        id: REAL_DEF.screw,
        cx: 0.62,
        cy: 0.28,
        r: 0.95,
        stops: [
            [0, '#fdfdfc'],
            [0.55, '#b9bbbc'],
            [1, '#7b7d80'],
        ],
    },
];

const Stops = ({ stops }: { stops: readonly GradientStop[] }) => (
    <>
        {stops.map(([offset, color, opacity]) => (
            <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
        ))}
    </>
);

/** 擬真金屬零件嘅漸層（CR-019 T-145；設計稿 REAL_DEFS）：放喺共用 SvgDefs */
export const RealGradients = () => (
    <>
        {LINEAR.map(({ id, at, stops }) => (
            <linearGradient key={id} id={id} {...at}>
                <Stops stops={stops} />
            </linearGradient>
        ))}
        {RADIAL.map(({ id, stops, ...at }) => (
            <radialGradient key={id} id={id} {...at}>
                <Stops stops={stops} />
            </radialGradient>
        ))}
    </>
);
