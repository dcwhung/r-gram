import { TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { type LinearDef, SHELL_BRUSH, type Stop, TV_DEF, TV_LINEARS, TV_RADIALS } from './tvDefIds';

const Stops = ({ stops }: { stops: readonly Stop[] }) =>
    stops.map(([offset, colour, opacity]) => (
        <stop key={offset} offset={offset} stopColor={colour} stopOpacity={opacity} />
    ));

const Linear = ({ id, to, user, stops }: LinearDef) => {
    const ends = user
        ? { x1: user[0], y1: user[1], x2: user[2], y2: user[3], gradientUnits: 'userSpaceOnUse' }
        : { x1: 0, y1: 0, x2: to?.[0] ?? 0, y2: to?.[1] ?? 1 };
    return (
        <linearGradient id={id} {...ends}>
            <Stops stops={stops} />
        </linearGradient>
    );
};

/**
 * 擬真電視（CR-019 D174，T-148）嘅漸層、外殼拉絲 pattern、機腳 clipPath：放喺共用 SvgDefs，成頁一次。
 * 電視收埋時都喺度（幾十個 `<stop>`，唔使等電視升起先砌）
 */
export const TvSkinDefs = () => (
    <>
        {TV_LINEARS.map((gradient) => (
            <Linear key={gradient.id} {...gradient} />
        ))}
        {TV_RADIALS.map(({ id, cx, cy, r, stops }) => (
            <radialGradient key={id} id={id} cx={cx} cy={cy} r={r}>
                <Stops stops={stops} />
            </radialGradient>
        ))}
        <pattern
            id={TV_DEF.shellBrush}
            width={SHELL_BRUSH.w}
            height={SHELL_BRUSH.h}
            patternUnits="userSpaceOnUse"
        >
            {SHELL_BRUSH.lines.map(({ y, h, color, opacity }) => (
                <rect
                    key={y}
                    y={y}
                    width={SHELL_BRUSH.w}
                    height={h}
                    fill={color}
                    opacity={opacity}
                />
            ))}
        </pattern>
        <clipPath id={TV_DEF.legClip}>
            <path d={TV_PARTS.legs.outline} />
        </clipPath>
    </>
);
