import { useMemo } from 'react';
import { ColumnCollapse } from '../components/held-tracks/ColumnParts';
import { TrackGrid } from '../components/held-tracks/TrackGrid';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { type GridColumnLayout, gridTop, splitColumnView } from './splitColumn';
import { useColumnEntrance } from './useColumnEntrance';
import { useSettledColumn } from './useSettledColumn';

interface SplitTrackGridProps {
    /** 有 `heldTracks.grid` 嘅版面：打開・橫左屏（SPLIT_CONTROLS，一直出）或者打開・直（DUO_OPEN_PORTRAIT，跟手機） */
    layout: GridColumnLayout;
    view: HomeView;
    measure: TextMeasure;
    /** 㩒咗碟面：欄先收起，收埋先開弧線歌單（D127；打開・直，useListOpener）。打開・橫唔收 */
    collapsing?: boolean;
}

/**
 * Duo 分欄歌單欄（CR-030 T-091d 打開・橫左屏、T-167d 打開・直機蓋）：同手機歌單欄（TopLists TrackColumn）一樣嘅
 * 規則同過場——快擰途中唔 render，停定先出（useSettledColumn）；以碟同出現次數做 key（換碟、唔係拎住時打開字母盤 =
 * 重新逐行飄落，useColumnEntrance）；㩒碟面先收起（ColumnCollapse，D127）。打開・橫一直出（splitColumnView）；
 * 打開・直跟手機（view.trackColumn）；
 * 欄頂讓位畀歌名或者細唱片機（gridTop）
 */
export const SplitTrackGrid = ({
    layout,
    view,
    measure,
    collapsing = false,
}: SplitTrackGridProps) => {
    const { album, accent, mvOpen, dial } = view;
    const always = layout.columnAlways === true;
    // 打開・橫左屏自己整欄：行只喺碟、專輯色、MV、字母盤開收變先重新整（播放時間每秒更新 view，唔使重新量字）。
    // 打開・直跟手機：直接用 view.trackColumn，幾時出同行嘅內容同一個來源（S-937）
    const derived = useMemo(
        () =>
            always ? splitColumnView({ album, accent, mvOpen, dial: { open: dial.open } }) : null,
        [always, album, accent, mvOpen, dial.open],
    );
    const source = always ? derived : view.trackColumn;
    const disc = dial.entries[dial.current];
    const column = useSettledColumn(source, disc?.albumId ?? null);
    const entrance = useColumnEntrance(dial.open, view.holding);
    const top = gridTop(view, layout.heldTracks);
    return (
        column && (
            <ColumnCollapse collapsing={collapsing} top={top}>
                <TrackGrid
                    key={`${column.albumId}:${entrance}`}
                    layout={layout}
                    held={column}
                    top={top}
                    albumTitle={disc?.title ?? ''}
                    measure={measure}
                />
            </ColumnCollapse>
        )
    );
};
