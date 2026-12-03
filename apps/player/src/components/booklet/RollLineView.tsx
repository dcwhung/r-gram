import { type CSSProperties, memo } from 'react';
import type { RollLine } from '../../lyrics/rollLayout';
import type { StageLayout } from '../../stage/layouts';
import { px } from '../svgNumber';

const Text = ({
    text,
    size,
    y = 0,
    bold,
}: {
    text: string;
    size: number;
    y?: number;
    bold: boolean;
}) => (
    <text
        className={bold ? 'lyric-text lyric-text--focus' : 'lyric-text'}
        y={px(y)}
        dominantBaseline="central"
        style={{ fontSize: size }}
    >
        {text}
    </text>
);

interface RollLineViewProps {
    line: RollLine;
    index: number;
    layout: StageLayout;
    /** 打開歌書時由框嗰度沿弧線轉出嚟幾多度（同 TimedLyrics 一樣嘅開場） */
    spread: number;
}

/**
 * 連續捲動嘅一句（T-135；設計稿第 23 版 rollMarkup()）：位置、大細、兩份嘅 fill-opacity 每格由 useRoll 直接改
 *（唔經 render）。一列句：粗（strong）同幼（plain）兩份；多列句：框入面嘅幾列（strong，粗）同框外嘅一列（plain，幼）。
 * 讀屏只讀一份全文（另一份 aria-hidden）。空白格冇字、照佔位。一開始收埋，mount 嗰下就排好位
 */
export const RollLineView = memo(function RollLineView({
    line,
    index,
    layout,
    spread,
}: RollLineViewProps) {
    const wrapped = line.rows.length > 1;
    // 空白格（T-135，用戶 2026-12-03）：佔一格位，冇字
    const blank = line.text === '';
    const { long, arc } = layout.booklet.lyrics;
    const top = -((line.rows.length - 1) * long.pitch) / 2;
    return (
        <g className="booklet-line" style={{ '--spread': `${px(spread)}deg` } as CSSProperties}>
            <g data-roll-line={index} visibility="hidden">
                <g data-roll-part="strong" aria-hidden={wrapped || undefined}>
                    {blank
                        ? null
                        : line.rows.map((row, at) => (
                              <Text
                                  key={at}
                                  text={row}
                                  size={line.size}
                                  y={top + at * long.pitch}
                                  bold
                              />
                          ))}
                </g>
                <g data-roll-part="plain" aria-hidden={wrapped ? undefined : true}>
                    {blank ? null : (
                        <Text
                            text={line.text}
                            size={wrapped ? arc.other : line.size}
                            bold={false}
                        />
                    )}
                </g>
            </g>
        </g>
    );
});
