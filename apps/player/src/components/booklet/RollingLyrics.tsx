import type { LyricLine } from '@r-gram/catalog';
import { useMemo, useRef } from 'react';
import { t } from '../../i18n/t';
import { usePlaybackClock } from '../../lyrics/PlaybackClock';
import { rollItems } from '../../lyrics/rollLayout';
import { rollPosition, rollRows } from '../../lyrics/rollPosition';
import type { StageLayout } from '../../stage/layouts';
import type { TextMeasure } from '../../utils/textMeasure';
import { BookletFrame } from './BookletParts';
import { RollLineView } from './RollLineView';
import { type RollModel, useRoll } from './useRoll';

/** 斷行用框入面嘅字量：粗體（設計稿補三：44 粗） */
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
        const items = rollItems(
            source.rows.map((row) => row.text),
            layout,
            bold,
        );
        // 每項佔幾格（分咗幾列）：捲動位置用格計（T-138）
        const rows = source.rows.map((row, index) => ({
            ...row,
            span: items[index]?.rows.length ?? 1,
        }));
        return { items, source: { rows } };
    }, [lines, layout, measure]);

/**
 * 有時間標記嘅歌詞連續捲動（T-135、T-138；CR-016、CR-017；設計稿第 23 版補三「歌詞連續捲動」）：好似片尾字幕咁一路
 * 向上行，每句開始唱嗰刻佢幾列嘅中心到達框正中；入框逐漸變光、變大、變粗。長句按字數分列，每列一格沿弧線
 *（框內框外一樣）；框線高度喺兩項之間連續變。位置同光暗每格由 useRoll 直接改（transform、fill-opacity），唔經 render。
 * 所有列都喺行闊之內（唔使右邊淡出）。打開歌書時框由唱片壓碟伸出、每列由框沿弧線轉出嚟。座標：列以碟心做 0
 */
export const RollingLyrics = (props: RollingLyricsProps) => {
    const { layout, lines, measure } = props;
    const clock = usePlaybackClock();
    const model = useModel(lines, layout, measure);
    const root = useRef<SVGGElement>(null);
    const { playing, durationSec, reduced, positionSec } = props;
    useRoll(root, model, layout, clock, { playing, durationSec, reduced, positionSec });
    const { roll } = layout.booklet.lyrics;
    // 打開嗰刻嘅位置（格）：開場時每列由框沿弧線轉出嚟幾多度
    const opening = rollPosition(clock(), model.source, durationSec, roll.maxTravelS, reduced);
    const { disc } = layout;
    return (
        <g ref={root} data-part="lyrics-roll" pointerEvents="none">
            <BookletFrame layout={layout} height={layout.booklet.frame.height} />
            <g
                role="group"
                aria-label={t('booklet.lyrics')}
                transform={`translate(${disc.x} ${disc.y})`}
            >
                {model.items.map((item, index) => (
                    <RollLineView
                        key={index}
                        item={item}
                        index={index}
                        layout={layout}
                        opening={opening}
                    />
                ))}
            </g>
        </g>
    );
};
