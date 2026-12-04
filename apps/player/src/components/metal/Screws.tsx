import type { Point } from '../../stage/layouts';
import { SCREW_REAL } from '../../stage/layouts/skin/metalParts';
import { px, ratio } from '../svgNumber';
import { RealDrop } from './RealFace';
import { REAL_DEF, realRef } from './realDefIds';

const { r, previewR, halo, drop, edge, slot, shine, slotDeg } = SCREW_REAL;
/** 每預覽 px 幾多設計單位（設計稿 screwsReal 嘅 k） */
const K = r / previewR;

/** 一字坑：深色坑 + 下面一條高光（喺螺絲自己嘅座標，跟坑轉） */
const Slot = () => {
    const half = r * slot.halfLength;
    const shineHalf = r * shine.halfLength;
    return (
        <>
            <path
                d={`M${px(-half)} 0H${px(half)}`}
                stroke={slot.color}
                strokeWidth={px(slot.width * K)}
            />
            <path
                data-part="screw-shine"
                d={`M${px(-shineHalf)} ${px(shine.dy * K)}H${px(shineHalf)}`}
                stroke={shine.color}
                strokeOpacity={shine.opacity}
                strokeWidth={ratio(shine.width * K)}
            />
        </>
    );
};

/** 一字螺絲（設計稿第 25 版 screwsReal()；CR-019 D167）：淺影圈 → 落影 → 圓頂 → 一字坑；光喺右上 */
export const Screw = ({ x, y, deg }: Point & { deg: number }) => (
    <g data-part="screw">
        <circle cx={x} cy={y} r={px(r + halo.grow * K)} fill={halo.color} />
        <RealDrop cx={x} cy={y} r={r} drop={drop} k={K} />
        <circle
            cx={x}
            cy={y}
            r={r}
            fill={realRef(REAL_DEF.screw)}
            stroke={edge.color}
            strokeWidth={px(edge.width * K)}
        />
        <g transform={`translate(${x} ${y}) rotate(${deg})`}>
            <Slot />
        </g>
    </g>
);

/** 螺絲（左上、左下、右上）：坑嘅角度逐粒輪住用（設計稿 SCREW_SLOT_DEG） */
export const Screws = ({ points }: { points: readonly Point[] }) => (
    <>
        {points.map((point, index) => (
            <Screw
                key={`${point.x}:${point.y}`}
                {...point}
                deg={slotDeg[index % slotDeg.length] ?? 0}
            />
        ))}
    </>
);
