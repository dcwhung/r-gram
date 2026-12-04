import { scaleAngle } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { TICK_REAL } from '../../stage/layouts/skin/metalParts';
import { px } from '../svgNumber';
import { KNOB_SHAPE } from './knobShape';

interface KnobScaleProps {
    layout: StageLayout;
    /** 格數（真碟數，有 ♥ 再加一） */
    positions: number;
    current: number;
    accent: string;
    /** 最尾一格係 ♥；冇（冇收藏，D141）= 多畫一條收埋嘅 ♥ 刻度喺弧尾，收藏第一首時淡入 */
    heartShown?: boolean;
}

const { ticks } = KNOB_SHAPE;

interface TickProps {
    layout: StageLayout;
    pos: number;
    deg: number;
    on: boolean;
    shown: boolean;
    accent: string;
}

/**
 * 一條刻度線（設計稿第 25 版 tickReal()）：深色線（而家嗰格用專輯色，D176）+ 白色錯位（凸刻）。
 * 兩條都喺旋鈕中心轉 deg（CSS 過場：格數變就轉去新角度，D141），由內圈畫到外圈；
 * 錯位喺畫面方向（右下），所以加喺 translate，唔跟刻度轉
 */
const Tick = ({ layout, pos, deg, on, shown, accent }: TickProps) => {
    const { knob, scale } = layout;
    const { emboss } = TICK_REAL;
    const long = pos % ticks.longEvery === 0;
    const d = `M${scale.inner} 0H${on || long ? scale.long : scale.outer}`;
    const width = on ? ticks.onWidth : long ? ticks.longWidth : ticks.shortWidth;
    const at = (dx: number, dy: number) => ({
        transform: `translate(${px(knob.x + dx)}px, ${px(knob.y + dy)}px) rotate(${px(deg)}deg)`,
    });
    const common = { className: 'scale-tick', 'data-shown': shown, d, strokeWidth: width };
    return (
        <>
            <path
                data-part="scale-tick-emboss"
                style={at(emboss.dx, emboss.dy)}
                stroke={emboss.color}
                strokeOpacity={emboss.opacity}
                strokeLinecap="round"
                {...common}
            />
            <path
                data-part="scale-tick"
                data-on={on}
                data-long={long}
                style={at(0, 0)}
                stroke={on ? accent : TICK_REAL.color}
                strokeLinecap="round"
                {...common}
            />
        </>
    );
};

/**
 * 刻度弧（設計稿 knobScale()、stAngle()；第 25 版凸刻 tickReal()）：每格一條刻度線（連 ♥ 嗰格），每 4 格一條長線；而家嗰格用專輯色、長兼粗。
 * 弧固定，碟平均分佈（scaleAngle）：冇 ♥ 時真碟鋪滿成條弧（D141）。刻度線唔係感應目標（揀碟靠擰旋鈕）。
 */
export const KnobScale = ({
    layout,
    positions,
    current,
    accent,
    heartShown = true,
}: KnobScaleProps) => {
    const slots = heartShown ? positions : positions + 1;
    return (
        <g data-part="knob-scale" aria-hidden="true" pointerEvents="none">
            {Array.from({ length: slots }, (_, pos) => (
                <Tick
                    key={pos}
                    layout={layout}
                    pos={pos}
                    deg={pos < positions ? scaleAngle(layout, pos, positions) : layout.scale.toDeg}
                    on={pos === current}
                    shown={pos < positions}
                    accent={accent}
                />
            ))}
        </g>
    );
};
