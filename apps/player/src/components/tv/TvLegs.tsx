import { TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { shadowX } from '../metal/light';
import { ratio } from '../svgNumber';
import { Blurred } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';

/* 設計稿第 25 版 tvLegArt()、TV_LEGS_PX：圓錐機腳（粗一半、短三分一、外撇 11°；預覽 px） */
const { legs } = TV_PARTS;

const box = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => ({
    x,
    y,
    width: w,
    height: h,
});

/** 一隻腳（腳自己座標，頂中心 = 0, 0）：金屬錐 → 光暗條 → 黑色膠腳、接位環 → 頂底暗位；SVG clipPath 剪形 */
const LegArt = () => (
    <>
        <g clipPath={tvRef(TV_DEF.legClip)}>
            <path d={legs.outline} fill={tvRef(TV_DEF.legMetal)} />
            <Blurred std={legs.streakStd}>
                {legs.streaks.map(({ d, color, opacity }) => (
                    <path key={d} d={d} fill={color} opacity={opacity} />
                ))}
            </Blurred>
            <path d={legs.sharpShine.d} fill="#fff" opacity={legs.sharpShine.opacity} />
            <path d={legs.foot} fill={tvRef(TV_DEF.legFoot)} />
            <path d={legs.footShade.d} fill="#000" opacity={legs.footShade.opacity} />
            <path
                d={legs.ring}
                fill={tvRef(TV_DEF.legRing)}
                stroke={legs.ringEdge.color}
                strokeWidth={legs.ringEdge.width}
            />
            <path
                d={legs.ringShine.d}
                fill="none"
                stroke="#fff"
                strokeOpacity={legs.ringShine.opacity}
                strokeWidth={legs.ringShine.width}
            />
            <path d={legs.ringShade.d} fill="#000" opacity={legs.ringShade.opacity} />
            <rect {...box(legs.occlusion)} fill={tvRef(TV_DEF.legOcclusion)} />
            <rect {...box(legs.low)} fill={tvRef(TV_DEF.legLow)} />
        </g>
        <path d={legs.outline} fill="none" stroke={legs.edge.color} strokeWidth={legs.edge.width} />
    </>
);

/** 兩隻腳（喺機身後面）+ 腳底貼地影（落影跟光源） */
export const TvLegs = () =>
    legs.at.map(({ x, y, skew, floorDx }) => (
        <g key={x} data-part="tv-leg">
            <Blurred std={legs.floor.std} fill="#000" opacity={legs.floor.opacity}>
                <ellipse
                    cx={ratio(x + shadowX(floorDx))}
                    cy={legs.floor.cy}
                    rx={legs.floor.rx}
                    ry={legs.floor.ry}
                />
            </Blurred>
            <g transform={`translate(${x} ${y}) skewX(${skew})`}>
                <LegArt />
            </g>
        </g>
    ));
