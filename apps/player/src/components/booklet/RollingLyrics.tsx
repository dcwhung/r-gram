import type { LyricLine } from '@r-gram/catalog';
import { useMemo, useRef } from 'react';
import { t } from '../../i18n/t';
import { usePlaybackClock } from '../../lyrics/PlaybackClock';
import { rollLines } from '../../lyrics/rollLayout';
import { rollPosition, rollRows } from '../../lyrics/rollPosition';
import type { StageLayout } from '../../stage/layouts';
import type { TextMeasure } from '../../utils/textMeasure';
import { useSvgId } from '../svgId';
import { BookletFrame } from './BookletParts';
import { RollLineView } from './RollLineView';
import { RollMask } from './RollMask';
import { type RollModel, useRoll } from './useRoll';

/** 框入面嗰句用粗體量（同 TimedLyrics 一樣） */
const BOLD = 700;

interface RollingLyricsProps {
    layout: StageLayout;
    lines: readonly LyricLine[];
    measure: TextMeasure;
    playing: boolean;
    /** 全長（秒）；未知 = 最後一句一直留喺框入面 */
    durationSec: number | null;
    /** 已播（秒；store 嘅，一秒一格、跳位即刻變）：暫停時變咗先行一格（W-086） */
    positionSec: number;
    /** 減少動態效果：同一個排法，每個有時間嘅行即時跳到框正中（設計稿第 23 版補二） */
    reduced: boolean;
}

const useModel = (lines: readonly LyricLine[], layout: StageLayout, measure: TextMeasure) =>
    useMemo<RollModel>(() => {
        const source = rollRows(lines);
        const bold = (text: string, size: number) =>
            measure(text, { family: 'mixed', size, weight: BOLD, spacing: 0 });
        const texts = source.rows.map((row) => row.text);
        return { lines: rollLines(texts, layout, bold), source };
    }, [lines, layout, measure]);

/**
 * 有時間標記嘅歌詞連續捲動（T-135；CR-016 D149–D152；設計稿第 23 版「歌詞連續捲動」）：好似片尾字幕咁一路向上行，
 * 每句開始唱嗰刻到達框正中；入框逐漸變光、變大、變粗。框線（高度喺兩句之間連續變）+ 全部句（每句一組）。
 * 位置同光暗每格由 useRoll 直接改（transform、fill-opacity），唔經 render。右邊淡出用一個固定 mask。
 * 打開歌書時同 TimedLyrics 一樣：框由唱片壓碟伸出、每句由框沿弧線轉出嚟。座標：句以碟心做 0
 */
export const RollingLyrics = (props: RollingLyricsProps) => {
    const { layout, lines, measure } = props;
    const clock = usePlaybackClock();
    const model = useModel(lines, layout, measure);
    const root = useRef<SVGGElement>(null);
    const maskId = useSvgId('roll-mask');
    const { playing, durationSec, reduced, positionSec } = props;
    useRoll(root, model, layout, clock, { playing, durationSec, reduced, positionSec });
    const { roll } = layout.booklet.lyrics;
    // 打開嗰刻嘅位置：開場時每句由框沿弧線轉出嚟幾多度
    const opening = rollPosition(clock(), model.source, durationSec, roll.maxTravelS, reduced);
    const { disc, arc } = layout;
    return (
        <g ref={root} data-part="lyrics-roll" pointerEvents="none">
            <BookletFrame layout={layout} height={layout.booklet.frame.height} />
            <g
                role="group"
                aria-label={t('booklet.lyrics')}
                transform={`translate(${disc.x} ${disc.y})`}
            >
                <RollMask id={maskId} layout={layout}>
                    {model.lines.map((line, index) => (
                        <RollLineView
                            key={index}
                            line={line}
                            index={index}
                            layout={layout}
                            spread={(index - opening) * arc.stepDeg}
                        />
                    ))}
                </RollMask>
            </g>
        </g>
    );
};
