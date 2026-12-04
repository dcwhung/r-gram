import type { CSSProperties } from 'react';
import { useMemo } from 'react';
import { t } from '../../i18n/t';
import { type ColumnRow, pausedCurrent, pausedOffset, pausedRows } from '../../lyrics/pausedColumn';
import { type PlainColumn, plainColumn } from '../../lyrics/plainColumn';
import type { RollSource } from '../../lyrics/rollPosition';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import type { TextMeasure } from '../../utils/textMeasure';
import { ColumnEdges, clipRef, fadeRef } from '../held-tracks/ColumnEdges';
import { useColumnScroll } from '../held-tracks/useColumnScroll';
import { useSvgId } from '../svgId';
import { px } from '../svgNumber';

/** 量字用粗體（唱緊嗰句 700）：加粗都唔會出界，斷行唔會因為加粗而郁 */
const MEASURE_WEIGHT = 700;
const HALF_ROW = 0.5;

interface PausedColumnProps {
    layout: StageLayout;
    /** rollRows 之後嘅項（句、合併咗嘅空白格） */
    source: RollSource;
    /** 暫停嗰刻嘅播放位置（秒） */
    t: number;
    /** 交叉淡入淡出：false = 透明（淡入前、淡走緊） */
    shown: boolean;
    measure: TextMeasure;
}

const useColumn = ({ layout, source, t: at, measure }: PausedColumnProps) => {
    const { extraUnits, unit } = useStageFitContext();
    const column = plainColumn(layout, extraUnits);
    const rows = useMemo(
        () =>
            pausedRows(source.rows, layout, (text, size) =>
                measure(text, { family: 'mixed', size, weight: MEASURE_WEIGHT, spacing: 0 }),
            ),
        [source, layout, measure],
    );
    const room = column.bottom - column.top;
    const current = pausedCurrent(at, source);
    const scroll = useColumnScroll({
        count: rows.length,
        pitch: column.pitch,
        room,
        minThumb: 0,
        unit,
        thresholdPx: layout.list.dragThresholdPx,
        initial: pausedOffset(rows, current, column.pitch, room),
    });
    return { column, rows, room, current, ...scroll };
};

interface RowsProps {
    column: PlainColumn;
    rows: readonly ColumnRow[];
    current: number;
    /** 每列嘅 fill-opacity：唱緊嗰句、其他 */
    alpha: { now: number; other: number };
}

/** 每列一組（data-column-item = 屬於第幾項）；唱緊嗰句 aria-current、粗、最光 */
const ColumnRows = ({ column, rows, current, alpha }: RowsProps) =>
    rows.map((row, index) => {
        const now = row.item === current;
        const style: CSSProperties = { fillOpacity: now ? alpha.now : alpha.other };
        return (
            <g key={index} data-column-item={row.item} aria-current={now || undefined}>
                {row.text ? (
                    <text
                        className={
                            now
                                ? 'booklet-paused-text booklet-paused-text--now'
                                : 'booklet-paused-text'
                        }
                        x={column.x + row.indent}
                        y={px(column.top + column.pitch * (index + HALF_ROW))}
                        dominantBaseline="central"
                        fontSize={column.size}
                        style={style}
                    >
                        {row.text}
                    </text>
                ) : null}
            </g>
        );
    });

/**
 * 暫停時歌書歌詞直排（T-141；Functional Spec D168；設計稿第 24 版補一 B pausedColumn()）：版面同冇時間標記一樣，
 * 打開時唱緊嗰句喺欄正中；嗰句 700、最光，其他 500、`paused.other`。可以上下捲（同冇時間標記一樣）；
 * 外面以播放位置做 key：暫停時跳位 = 重新對正。淡入淡出只改 fill-opacity（T-133）；淡走緊唔接 pointer、讀屏唔讀
 */
export const PausedColumn = (props: PausedColumnProps) => {
    const { column, rows, room, current, metrics, listRef, handlers } = useColumn(props);
    const id = useSvgId('paused-lyrics');
    const { plain, paused } = props.layout.booklet.lyrics;
    const alpha = props.shown ? { now: 1, other: paused.other } : { now: 0, other: 0 };
    const area = { x: column.x, y: column.top, width: column.right - column.x, height: px(room) };
    return (
        <g
            ref={listRef}
            data-part="lyrics-paused"
            className="booklet-plain"
            role="document"
            aria-label={t('booklet.lyrics')}
            aria-hidden={props.shown ? undefined : true}
            pointerEvents={props.shown ? undefined : 'none'}
            tabIndex={0}
            {...handlers}
        >
            <ColumnEdges id={id} top={column.top} room={room} fade={plain.fade} metrics={metrics} />
            <rect className="booklet-plain-hit" {...area} />
            <g clipPath={clipRef(id)} mask={fadeRef(id)} pointerEvents="none">
                {/* WebKit：有 mask 嘅組會剪到入面字嘅框（Latin 字體高），墊一個透明全範圍長方形 */}
                <rect data-part="paused-extent" {...area} fill="transparent" />
                <g data-part="paused-rows" transform={`translate(0 ${px(-metrics.scroll)})`}>
                    <ColumnRows column={column} rows={rows} current={current} alpha={alpha} />
                </g>
            </g>
        </g>
    );
};
