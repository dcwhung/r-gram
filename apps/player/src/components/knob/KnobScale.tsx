import { scaleAngle } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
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

/** 一條刻度線：喺旋鈕中心轉 deg（CSS 過場：格數變就轉去新角度，D141），由內圈畫到外圈 */
const Tick = ({ layout, pos, deg, on, shown, accent }: TickProps) => {
    const { knob, scale } = layout;
    const long = pos % ticks.longEvery === 0;
    return (
        <path
            data-part="scale-tick"
            data-on={on}
            data-long={long}
            data-shown={shown}
            className="scale-tick"
            style={{
                transform: `translate(${px(knob.x)}px, ${px(knob.y)}px) rotate(${px(deg)}deg)`,
            }}
            d={`M${scale.inner} 0H${on || long ? scale.long : scale.outer}`}
            stroke={on ? accent : ticks.color}
            strokeWidth={on ? ticks.onWidth : long ? ticks.longWidth : ticks.shortWidth}
            strokeLinecap="round"
        />
    );
};

/**
 * 刻度弧（設計稿 knobScale()、stAngle()）：每格一條刻度線（連 ♥ 嗰格），每 4 格一條長線；而家嗰格用專輯色、長兼粗。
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
