import type { StageLayout } from '../../stage/layouts';
import { PLATTER_REAL, type PlatterDrop } from '../../stage/layouts/skin/platter';
import { DEF, ref } from '../metal/defIds';
import { Shadow } from '../metal/Metal';
import { px } from '../svgNumber';
import { useBlurFilter } from '../textures/realFilters';
import { RealTex } from '../textures/RealTex';
import { PLATTER_R } from '../textures/stops';

/** CSS box-shadow 嘅 blur 係 stdDeviation 兩倍 */
const BLUR_PER_DEVIATION = 2;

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

/** 一層落影（設計稿 realDrop()）：k = 設計單位／預覽 px */
const Drop = ({
    disc,
    r,
    k,
    drop,
}: {
    disc: StageLayout['disc'];
    r: number;
    k: number;
    drop: PlatterDrop;
}) => (
    <circle
        data-part="platter-drop"
        cx={px(disc.x + drop.dx * k)}
        cy={px(disc.y + drop.dy * k)}
        r={r}
        fill={drop.colour}
        opacity={drop.opacity}
        filter={useBlurFilter(px((drop.blur * k) / BLUR_PER_DEVIATION))}
    />
);

/**
 * 轉盤（設計稿第 25 版 platterReal()）：兩層向左下嘅落影（光源喺右上）+ T-141 `platter` 紋理（拉絲錐形漸變、
 * 幼紋、邊唇；一張靜止點陣）；碟放上去只見到外面一圈；正中有鋼中軸
 */
export const Platter = ({ layout }: { layout: PlatterLayout }) => {
    const { disc, platter } = layout;
    const k = platter.r / PLATTER_R;
    return (
        <>
            {PLATTER_REAL.drops.map((drop) => (
                <Drop key={drop.blur} disc={disc} r={platter.r} k={k} drop={drop} />
            ))}
            <RealTex name="platter" cx={disc.x} cy={disc.y} r={platter.r} />
            <SpindlePin disc={disc} spindlePin={layout.spindlePin} />
        </>
    );
};
