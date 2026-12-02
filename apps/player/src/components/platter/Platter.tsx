import type { StageLayout } from '../../stage/layouts';
import { DEF, ref } from '../metal/defIds';
import { Metal, Shadow } from '../metal/Metal';
import { px } from '../svgNumber';

/** 轉盤嘅形狀（設計稿 platter()）。轉盤半徑喺幾何表 `platter.r` */
const PLATTER_SHAPE = {
    /** 落影：偏移、深淺 */
    shadow: { dx: 0, dy: 14, opacity: 0.22 },
    /** 車床鋁面：車床紋角度、斜邊（以轉盤半徑做 1） */
    surface: { rot: 12, bevel: 0.007 },
    /** 淺色面：由轉盤邊縮入幾多 */
    faceInset: 6,
} as const;

/**
 * 鋼中軸嘅形狀（設計稿第 21 版補一 spindlePin()）。「× pin」= 以幾何表 `spindlePin` 做 1：
 * 鋼針半徑、落影偏移同深淺、邊線、左上反光點嘅位置（向左、向上）同半徑
 */
const PIN_SHAPE = {
    r: 0.85,
    shadow: { dx: 2, dy: 4, opacity: 0.35 },
    outline: { colour: '#4d4f55', width: 1.2 },
    glint: { left: 0.25, up: 0.28, r: 0.2, opacity: 0.8 },
} as const;

type PlatterLayout = Pick<StageLayout, 'disc' | 'platter' | 'spindlePin'>;

/** 轉盤中軸（鋼針，T-119、D124）：剛好穿過黑膠嘅細孔；壓碟淡出就見到 */
const SpindlePin = ({ disc, spindlePin }: Pick<PlatterLayout, 'disc' | 'spindlePin'>) => {
    const { r, shadow, outline, glint } = PIN_SHAPE;
    const radius = px(spindlePin * r);
    return (
        <g data-part="spindle-pin">
            <Shadow cx={disc.x} cy={disc.y} r={radius} {...shadow} />
            <circle
                data-part="pin-steel"
                cx={disc.x}
                cy={disc.y}
                r={radius}
                fill={ref(DEF.ball)}
                stroke={outline.colour}
                strokeWidth={outline.width}
            />
            <circle
                data-part="pin-glint"
                cx={px(disc.x - spindlePin * glint.left)}
                cy={px(disc.y - spindlePin * glint.up)}
                r={px(spindlePin * glint.r)}
                fill="#fff"
                opacity={glint.opacity}
            />
        </g>
    );
};

/** 轉盤：淺色車床鋁面，碟放上去只見到外面一圈；正中有鋼中軸 */
export const Platter = ({ layout }: { layout: PlatterLayout }) => {
    const { disc, platter } = layout;
    const { shadow, surface, faceInset } = PLATTER_SHAPE;
    const centre = { cx: disc.x, cy: disc.y };
    return (
        <>
            <Shadow {...centre} r={platter.r} {...shadow} large />
            <Metal {...centre} r={platter.r} {...surface} shadow={false} />
            <circle {...centre} r={platter.r - faceInset} fill="#f6f6f4" opacity=".5" />
            <SpindlePin disc={disc} spindlePin={layout.spindlePin} />
        </>
    );
};
