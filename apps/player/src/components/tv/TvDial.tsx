import { polar } from '../../stage/geometry';
import type { TvLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { FULL_TURN_DEG } from '../../utils/math';
import { RealDrop, RealFace, RealRing } from '../metal/RealFace';
import { REAL_DEF, realRef } from '../metal/realDefIds';
import { ratio } from '../svgNumber';
import { RealTex } from '../textures/RealTex';
import { ShadowOf } from './TvEffects';
import { TV_DEF, tvRef } from './tvDefIds';

/* 設計稿第 25 版 tvKnobReal()：黑色刻度盤 + 滾花銀帽 + 拉絲鋁面 + 凸起把手（預覽 px，原點 = 旋鈕中心） */
const { dial } = TV_PARTS;
const { handle, ticks } = dial;
/** 預覽座標入面畫，k = 1 */
const UNIT = 1;
const ORIGIN = { x: 0, y: 0 };

/** 刻度：每 every 格一條長嘅 */
const Ticks = ({ count }: { count: number }) => (
    <g stroke={ticks.color} strokeOpacity={ticks.opacity} strokeLinecap="round">
        {Array.from({ length: count }, (_, i) => {
            const mark = i % ticks.every === 0 ? ticks.long : ticks.short;
            const deg = (i * FULL_TURN_DEG) / count;
            const from = polar(ORIGIN, mark.from, deg);
            const to = polar(ORIGIN, mark.to, deg);
            const d = `M${ratio(from.x)} ${ratio(from.y)}L${ratio(to.x)} ${ratio(to.y)}`;
            return <path key={i} d={d} strokeWidth={mark.width} />;
        })}
    </g>
);

/** 黑色刻度盤：落影、盤、光邊、刻度 */
const Plate = ({ count }: { count: number }) => (
    <>
        <RealDrop cx={0} cy={0} r={dial.r} drop={dial.drop} k={UNIT} />
        <circle
            r={dial.r}
            fill={tvRef(TV_DEF.dial)}
            stroke={dial.edge.color}
            strokeWidth={dial.edge.width}
        />
        <RealRing
            cx={0}
            cy={0}
            r={dial.rim.r}
            stroke={realRef(REAL_DEF.rim)}
            width={dial.rim.width}
            opacity={dial.rim.opacity}
        />
        <Ticks count={count} />
    </>
);

/** 滾花銀帽 + 拉絲鋁面 */
const Cap = () => (
    <>
        {dial.cap.drops.map((drop) => (
            <RealDrop key={drop.blur} cx={0} cy={0} r={dial.cap.r} drop={drop} k={UNIT} />
        ))}
        <RealTex name="knurl" cx={0} cy={0} r={dial.cap.r} />
        <RealRing
            cx={0}
            cy={0}
            r={dial.cap.r}
            stroke={dial.cap.edge.color}
            width={dial.cap.edge.width}
        />
        <RealFace cx={0} cy={0} r={dial.face} k={UNIT} />
    </>
);

const { body, notch } = handle;
const HandleShape = () => (
    <rect x={body.x} y={body.y} width={body.width} height={body.height} rx={body.rx} />
);

/** 把手（設計稿打橫嘅數；外面轉 turn，呢度再轉 zeroDeg，令 turn 0 = 指示坑向上） */
const Handle = () => (
    <g data-part="tv-dial-handle" transform={`rotate(${handle.zeroDeg})`}>
        <g
            fill={tvRef(TV_DEF.handle)}
            stroke={handle.stroke.color}
            strokeWidth={handle.stroke.width}
        >
            <HandleShape />
        </g>
        <path
            data-part="tv-dial-shine"
            d={handle.shine.d}
            stroke="#fff"
            strokeWidth={handle.shine.width}
            strokeLinecap="round"
        />
        <rect
            data-part="tv-dial-notch"
            x={notch.x}
            y={notch.y}
            width={notch.width}
            height={notch.height}
            rx={notch.rx}
            fill={notch.color}
        />
        <path
            d={handle.notchShine.d}
            stroke="#fff"
            strokeOpacity={handle.notchShine.opacity}
            strokeWidth={handle.notchShine.width}
        />
    </g>
);

interface TvDialFaceProps {
    tv: TvLayout;
    /** 旋鈕中心 x；冇 = 音量旋鈕嘅 `knobs.x`（HomeView 快轉／倒轉喺 seekX，T-093f） */
    x?: number;
    y: number;
    /** 把手轉咗幾多度（0 = 向上） */
    turn: number;
}

/** 一粒大旋鈕嘅樣：盤同帽唔轉；把手落影喺畫面方向（光喺右上，落左下），把手本身跟 turn 轉 */
export const TvDialFace = ({ tv, x = tv.knobs.x, y, turn }: TvDialFaceProps) => {
    const { ticks: count, faceScale = 1 } = tv.knobs;
    const k = ratio(tvSkinK(tv.w) * faceScale);
    const spin = `rotate(${ratio(turn)}) scale(${k})`;
    return (
        <>
            <g transform={`translate(${x} ${y}) scale(${k})`}>
                <Plate count={count} />
                <Cap />
                <ShadowOf shadow={handle.shadow}>
                    <g transform={`rotate(${ratio(turn + handle.zeroDeg)})`}>
                        <HandleShape />
                    </g>
                </ShadowOf>
            </g>
            <g data-part="tv-dial-grip" transform={`translate(${x} ${y}) ${spin}`}>
                <Handle />
            </g>
        </>
    );
};
