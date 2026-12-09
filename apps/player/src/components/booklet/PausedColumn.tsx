import { useMemo } from 'react';
import { t } from '../../i18n/t';
import { pausedCentre, pausedCurrent, pausedOffset, pausedRows } from '../../lyrics/pausedColumn';
import { plainColumn } from '../../lyrics/plainColumn';
import type { RollSource } from '../../lyrics/rollPosition';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import type { TextMeasure } from '../../utils/textMeasure';
import { ColumnEdges, clipRef, fadeRef } from '../held-tracks/ColumnEdges';
import { useColumnScroll } from '../held-tracks/useColumnScroll';
import { useSvgId } from '../svgId';
import { px } from '../svgNumber';
import { ColumnRows } from './PausedRows';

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
            // 量字用粗體（唱緊嗰句 700）：加粗都唔會出界，斷行唔會因為加粗而郁
            pausedRows(source.rows, layout, (text, size) =>
                measure(text, {
                    family: 'mixed',
                    size,
                    weight: layout.typography.weights.bold,
                    spacing: 0,
                }),
            ),
        [source, layout, measure],
    );
    const room = column.bottom - column.top;
    const current = pausedCurrent(at, source);
    const centre = pausedCentre(layout, extraUnits) - column.top;
    const scroll = useColumnScroll({
        count: rows.length,
        pitch: column.pitch,
        room,
        minThumb: 0,
        unit,
        thresholdPx: layout.list.dragThresholdPx,
        initial: pausedOffset(rows, current, { pitch: column.pitch, room, centre }),
    });
    return { column, rows, room, current, ...scroll };
};

/**
 * 暫停時歌書歌詞直排（T-141；Functional Spec D168；設計稿第 24 版補一 B pausedColumn()）：版面同冇時間標記一樣，
 * 打開時唱緊嗰句對正碟心高度（夾頭尾）；嗰句 700、最光，其他 500、`paused.other`。可以上下捲（同冇時間標記一樣）；
 * 外面以播放位置做 key：暫停時跳位 = 重新對正。淡入淡出只改 fill-opacity（T-133）；淡入前、淡走緊唔接 pointer、讀屏唔讀、Tab 唔入（S-351）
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
            role="list"
            aria-label={t('booklet.lyrics')}
            aria-hidden={props.shown ? undefined : true}
            pointerEvents={props.shown ? undefined : 'none'}
            tabIndex={props.shown ? 0 : -1}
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
