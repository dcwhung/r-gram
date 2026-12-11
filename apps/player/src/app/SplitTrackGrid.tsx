import { useMemo } from 'react';
import { TrackGrid } from '../components/held-tracks/TrackGrid';
import type { StageLayout } from '../stage/layouts';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { gridTop, splitColumnView } from './splitColumn';
import { useColumnEntrance } from './useColumnEntrance';
import { useSettledColumn } from './useSettledColumn';

interface SplitTrackGridProps {
    layout: StageLayout;
    view: HomeView;
    measure: TextMeasure;
}

/**
 * Duo 打開・橫左屏嘅分欄歌單欄（CR-030 T-091d）：同手機歌單欄（TopLists TrackColumn）一樣嘅規則同過場——
 * 快擰途中唔 render，停定先出（useSettledColumn）；以碟同出現次數做 key（換碟、唔係拎住時打開字母盤 =
 * 重新逐行飄落，useColumnEntrance）。分別：一直顯示（設計稿 COLUMN_ALWAYS），播緊時喺歌名下面（gridTop）
 */
export const SplitTrackGrid = ({ layout, view, measure }: SplitTrackGridProps) => {
    const { album, accent, mvOpen, dial } = view;
    // 行只喺碟、專輯色、字母盤開收變先重新整（播放時間每秒更新 view，唔使重新量字）
    const derived = useMemo(
        () => splitColumnView({ album, accent, mvOpen, dial: { open: dial.open } }),
        [album, accent, mvOpen, dial.open],
    );
    const disc = dial.entries[dial.current];
    const column = useSettledColumn(derived, disc?.albumId ?? null);
    const entrance = useColumnEntrance(dial.open, view.holding);
    return (
        column && (
            <TrackGrid
                key={`${column.albumId}:${entrance}`}
                layout={layout}
                held={column}
                top={gridTop(view, layout.heldTracks)}
                albumTitle={disc?.title ?? ''}
                measure={measure}
            />
        )
    );
};
