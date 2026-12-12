import { memo } from 'react';
import type { RollItem } from '../../lyrics/rollLayout';
import { rollSpread } from '../../lyrics/rollPose';
import type { StageLayout } from '../../stage/layouts';
import { cssVars } from '../../utils/cssVars';
import { px } from '../svgNumber';

const Text = ({ text, size, bold }: { text: string; size: number; bold: boolean }) => (
    <text
        className={bold ? 'lyric-text lyric-text--focus' : 'lyric-text'}
        dominantBaseline="central"
        style={{ fontSize: size }}
    >
        {text}
    </text>
);

interface RollLineViewProps {
    item: RollItem;
    index: number;
    layout: StageLayout;
    /** 打開歌書嗰刻嘅捲動位置（格）：開場時每列由中心沿弧線轉出嚟 */
    opening: number;
}

/**
 * 連續捲動嘅一句（T-135、T-138；設計稿第 23 版補三 rollMarkup()）：每列一組（每列一格），粗（strong）同幼（plain）
 * 兩份字，都用 arc.now 畫，大細用 scale。位置、大細、兩份嘅 fill-opacity 每格由 useRoll 直接改（唔經 render）。
 * 讀屏讀粗嗰份（幼嗰份 aria-hidden），一列一列讀落去。空白格一格、冇字。一開始收埋，mount 嗰下就排好位
 */
export const RollLineView = memo(function RollLineView({
    item,
    index,
    layout,
    opening,
}: RollLineViewProps) {
    const size = layout.booklet.lyrics.arc.now;
    return (
        <g data-roll-line={index}>
            {item.rows.map((row, at) => {
                const spread = rollSpread(item.slot0 + at - opening, layout);
                return (
                    <g
                        key={at}
                        className="booklet-line"
                        style={cssVars({ '--spread': `${px(spread)}deg` })}
                    >
                        <g data-roll-row={at} visibility="hidden">
                            <g data-roll-part="strong">
                                {row ? <Text text={row} size={size} bold /> : null}
                            </g>
                            <g data-roll-part="plain" aria-hidden="true">
                                {row ? <Text text={row} size={size} bold={false} /> : null}
                            </g>
                        </g>
                    </g>
                );
            })}
        </g>
    );
});
