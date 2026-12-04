import { type AntennaRod, TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';

/* 設計稿第 25 版 tvAntennaReal()：三節伸縮天線（預覽 px，原點 = 底座中心） */
const { antenna } = TV_PARTS;
const { base } = antenna;

/** 一支：幼嗰節（三層線）→ 粗嘅兩節同接位環 → 球頭 */
const Rod = ({ d, shine, segments, ball }: AntennaRod) => (
    <g fill="none">
        {antenna.rod.map(({ color, width }, i) => (
            <path
                key={color}
                d={d}
                stroke={color}
                strokeWidth={width}
                strokeLinecap="round"
                transform={
                    i === antenna.rod.length - 1 ? `translate(${shine.dx} ${shine.dy})` : undefined
                }
            />
        ))}
        {segments.map(({ from, to, color, width }) => (
            <path
                key={`${from.join()}-${color}`}
                d={`M${from.join(' ')}L${to.join(' ')}`}
                stroke={color}
                strokeWidth={width}
            />
        ))}
        <circle
            cx={ball[0]}
            cy={ball[1]}
            r={antenna.ball.r}
            fill={tvRef(TV_DEF.ball)}
            stroke={antenna.ball.stroke}
            strokeWidth={antenna.ball.width}
        />
    </g>
);

/** 天線：以底座中心做原點（`.tv-antenna` 升起之後先彈出、收埋之前先縮返）；落影落左下 */
const Rods = () => (
    <g transform={`translate(${antenna.at.x} ${antenna.at.y})`}>
        <g className="tv-antenna" data-part="tv-antenna">
            <ShadowOf shadow={antenna.shadow}>
                <g fill="none" stroke={antenna.shadow.color} strokeWidth={antenna.shadow.width}>
                    {antenna.rods.map(({ d }) => (
                        <path key={d} d={d} />
                    ))}
                </g>
            </ShadowOf>
            {antenna.rods.map((rod) => (
                <Rod key={rod.d} {...rod} />
            ))}
        </g>
    </g>
);

/** 底座：圓角座、頂光線、兩粒螺絲（機身座標） */
const Base = () => (
    <>
        <path
            d={base.d}
            fill={tvRef(TV_DEF.base)}
            stroke={base.stroke.color}
            strokeWidth={base.stroke.width}
        />
        <path
            d={base.shine.d}
            stroke="#fff"
            strokeOpacity={base.shine.opacity}
            strokeWidth={base.shine.width}
        />
        {base.screws.xs.map((x) => (
            <circle key={x} cx={x} cy={base.screws.y} r={base.screws.r} fill={base.screws.color} />
        ))}
    </>
);

export const TvAntenna = () => (
    <>
        <Rods />
        <Base />
    </>
);
