import { repeatStops } from './repeatStops';
import {
    ARM_BASE_R,
    ARM_BASE_RINGS,
    CONIC_FROM,
    PLATTER_LIP,
    PLATTER_R,
    type RepeatingStops,
    type Stops,
    TEX_ALU,
    TEX_GLOSS,
    TEX_HAIR,
    TEX_KNURL,
    TEX_PLATTER,
    TEX_PLATTER_FINE,
    TEX_SHADE,
    TEX_SHEEN,
    TEXTURE_PX,
    TRACK_GAP_PROFILE,
    TRACK_GAPS,
    VINYL_BASE,
    VINYL_FINE_GROOVES,
    VINYL_GROOVES,
    VINYL_INNER_FILL,
    VINYL_INNER_RIM,
    VINYL_LIP,
    VINYL_PX,
} from './stops';
import { FULL_TURN_DEG, HALF_TURN_DEG } from '../../utils/math';

/** 錐形漸變：`from` = CSS conic-gradient 起點（度）；色標位置 0–1；`clip` = 只畫喺呢個半徑入面 */
export interface ConicLayer {
    kind: 'conic';
    from: number;
    stops: Stops;
    clip?: number;
}

/** 放射漸變（CSS circle）：色標位置係 px（同紋理半徑一個單位）；`clip` 同上 */
export interface RadialLayer {
    kind: 'radial';
    stops: Stops;
    clip?: number;
}

export type TextureLayer = ConicLayer | RadialLayer;

/** 一款圓形紋理：px = dpr 3 嘅點陣大細；radius = 設計稿嘅半徑（預覽 px，放射色標用） */
export interface DiscTexture {
    kind: 'disc';
    px: number;
    radius: number;
    layers: readonly TextureLayer[];
}

/** 底色幼紋 tile */
export interface GrainTexture {
    kind: 'grain';
    px: number;
}

export type TextureSpec = DiscTexture | GrainTexture;

const QUARTER_TURN_DEG = 90;
/** 冇放射層嘅紋理唔使半徑 */
const NO_RADIUS = 1;

/** CSS conic-gradient(from X) 0° 喺 12 點；canvas createConicGradient 0 喺 3 點 */
export const conicStartRad = (fromDeg: number): number =>
    ((fromDeg - QUARTER_TURN_DEG) * Math.PI) / HALF_TURN_DEG;

const conic = (from: number, stops: Stops, clip?: number): ConicLayer =>
    clip === undefined ? { kind: 'conic', from, stops } : { kind: 'conic', from, stops, clip };
const radial = (stops: Stops, clip?: number): RadialLayer =>
    clip === undefined ? { kind: 'radial', stops } : { kind: 'radial', stops, clip };
/** 設計稿 texRepeatConic */
const repeatConic = ({ period, points }: RepeatingStops): ConicLayer =>
    conic(CONIC_FROM.none, repeatStops(period, points, FULL_TURN_DEG));
/** 設計稿 texRepeatRadial：重複到 `until` px */
const repeatRadial = ({ period, points }: RepeatingStops, until: number): RadialLayer =>
    radial(repeatStops(period, points, until).map(([color, at]) => [color, at * until]));

const disc = (px: number, layers: TextureLayer[], radius = NO_RADIUS): DiscTexture => ({
    kind: 'disc',
    px,
    radius,
    layers,
});

/** 黑膠底色：CSS circle 預設 farthest-corner（半徑 × √2） */
const vinylBase = (): RadialLayer => {
    const corner = VINYL_PX.r * Math.SQRT2;
    const [centre, mid, edge] = VINYL_BASE.colors;
    return radial([
        [centre, 0],
        [mid, corner * VINYL_BASE.mid],
        [edge, corner],
    ]);
};

const trackGaps = (): RadialLayer =>
    radial(TRACK_GAPS.flatMap((r) => TRACK_GAP_PROFILE.map(([color, at]) => [color, r + at])));

/** 黑膠：底色 → 反光 → 粗坑紋 → 幼坑紋 → 光面 → 分軌 → 邊唇；內圈光面另外蓋上 */
const vinyl = (): DiscTexture =>
    disc(
        TEXTURE_PX.big,
        [
            vinylBase(),
            conic(CONIC_FROM.none, TEX_SHEEN),
            repeatRadial(VINYL_GROOVES, VINYL_PX.r),
            repeatRadial(VINYL_FINE_GROOVES, VINYL_PX.r),
            conic(CONIC_FROM.none, TEX_GLOSS),
            trackGaps(),
            radial(VINYL_LIP),
            radial(
                [
                    [VINYL_INNER_FILL, 0],
                    [VINYL_INNER_FILL, VINYL_PX.inner],
                ],
                VINYL_PX.inner,
            ),
            conic(CONIC_FROM.none, TEX_SHEEN, VINYL_PX.inner),
            radial(VINYL_INNER_RIM, VINYL_PX.inner),
        ],
        VINYL_PX.r,
    );

const alu = (): ConicLayer => conic(CONIC_FROM.alu, TEX_ALU);
const shade = (): ConicLayer => conic(CONIC_FROM.shade, TEX_SHADE);

/** 設計稿 buildRealTextures：每款由底畫到面 */
export const TEXTURE_SPECS = {
    alu: disc(TEXTURE_PX.small, [alu(), repeatConic(TEX_HAIR)]),
    shadeAlu: disc(TEXTURE_PX.small, [alu(), shade()]),
    knurl: disc(TEXTURE_PX.small, [repeatConic(TEX_KNURL), shade()]),
    // 唱臂底座：拉絲鋁 + 髮絲紋 + 兩圈車紋
    armBase: disc(
        TEXTURE_PX.small,
        [alu(), repeatConic(TEX_HAIR), radial(ARM_BASE_RINGS)],
        ARM_BASE_R,
    ),
    // 唱盤邊：拉絲錐形漸變 + 幼紋 + 邊唇
    platter: disc(
        TEXTURE_PX.big,
        [
            conic(CONIC_FROM.platter, TEX_PLATTER),
            repeatConic(TEX_PLATTER_FINE),
            radial(PLATTER_LIP),
        ],
        PLATTER_R,
    ),
    vinyl: vinyl(),
    grain: { kind: 'grain', px: TEXTURE_PX.grain },
} as const satisfies Record<string, TextureSpec>;

export type TextureKey = keyof typeof TEXTURE_SPECS;
/** 用 <use href="#rt-…"> 貼嘅紋理（幼紋係 <pattern>，唔喺度） */
export type TextureName = Exclude<TextureKey, 'grain'>;

export const TEXTURE_NAMES: readonly TextureName[] = [
    'alu',
    'shadeAlu',
    'knurl',
    'armBase',
    'platter',
    'vinyl',
];
export const TEXTURE_KEYS: readonly TextureKey[] = [...TEXTURE_NAMES, 'grain'];
