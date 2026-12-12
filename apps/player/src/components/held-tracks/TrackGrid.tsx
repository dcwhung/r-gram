import { useMemo, useState } from 'react';
import type { TrackColumnView } from '../../app/heldTracksView';
import { MOTION } from '../../config/motion';
import { t } from '../../i18n/t';
import type { HeldTracksGridLayout, StageLayout } from '../../stage/layouts';
import { cssVars } from '../../utils/cssVars';
import type { TextMeasure } from '../../utils/textMeasure';
import { truncateLine } from '../../utils/truncateLine';
import { useSvgId } from '../svgId';
import { EmptyText } from './ColumnParts';
import { GridColumn, useGridFloat } from './GridColumn';
import { GridRow } from './GridRow';
import './heldTracks.css';
import { SolidHalo, TitleHalo } from './TitleHalo';
import { gridEntranceDelays, trackGrid } from './trackGrid';
import { fontsOf } from './useShownTitles';

interface TrackGridProps {
    /** 要有 `heldTracks.grid`（Duo 打開・橫左屏、打開・直機蓋）；冇就唔畫 */
    layout: StageLayout;
    held: TrackColumnView;
    /** 欄頂（未揀歌貼住碟名；播緊喺歌名下面，app/splitColumn gridTop） */
    top: number;
    /** 顯示緊嘅碟嘅碟名（成欄嘅無障礙名） */
    albumTitle: string;
    measure: TextMeasure;
}

const ENTRANCE = {
    staggerMs: MOTION.scene.columnRowStaggerMs,
    spreadMs: MOTION.scene.columnRowSpreadMs,
};

/** 飄落嘅起點（同手機歌單欄一樣，CSS 變數；設計單位 = SVG 入面嘅 px） */
const entranceStyle = ({ heldTracks }: StageLayout) =>
    cssVars({
        '--enter-dx': `${heldTracks.entrance.dx}px`,
        '--enter-dy': `${heldTracks.entrance.dy}px`,
    });

/** 每行嘅位置同截好嘅歌名：只喺行、欄頂、版面或者量字函數變先計 */
const useCells = (
    layout: StageLayout,
    grid: HeldTracksGridLayout,
    held: TrackColumnView,
    top: number,
    measure: TextMeasure,
) =>
    useMemo(() => {
        const { cells, titleRoom } = trackGrid(held.rows.length, layout.heldTracks, grid, top);
        const font = fontsOf(layout).title;
        return cells.flatMap((cell) => {
            const row = held.rows[cell.index];
            if (!row) return [];
            const title = truncateLine(row.title, titleRoom, (text) => measure(text, font));
            return [{ cell, row, title }];
        });
    }, [layout, grid, held.rows, top, measure]);

type GridBodyProps = TrackGridProps & { grid: HeldTracksGridLayout; floats: number };
type Cell = ReturnType<typeof useCells>[number];

/** 按欄分組（左 → 右） */
const byColumn = (rows: readonly Cell[]): Cell[][] =>
    rows.reduce<Cell[][]>((columns, row) => {
        (columns[row.cell.col] ??= []).push(row);
        return columns;
    }, []);

const GridBody = ({ layout, grid, held, top, albumTitle, measure, floats }: GridBodyProps) => {
    const rows = useCells(layout, grid, held, top, measure);
    // 字母盤開住時出現（換碟、停定、打開字母盤）= 逐行飄落；mount 嗰陣計一次（同手機 useColumnMotion）。
    // 欄頂轉過位就淨係逐欄飄（B-164 ①：兩種起點偏移唔疊埋）
    const [delays] = useState(() =>
        held.dialOpen ? gridEntranceDelays(rows.length, ENTRANCE) : null,
    );
    const rowDelays = floats > 0 ? null : delays;
    const id = useSvgId('track-grid');
    const haloId = (col: number) => (col < grid.solidHaloFrom ? id : `${id}-solid`);
    return (
        <g
            data-part="track-grid"
            className="held-tracks"
            role="list"
            aria-label={t('list.label', { album: albumTitle })}
            style={entranceStyle(layout)}
        >
            <defs>
                <TitleHalo id={id} halo={layout.heldTracks.halo} />
                <SolidHalo id={`${id}-solid`} halo={layout.heldTracks.halo} />
            </defs>
            {byColumn(rows).map((column, col) => (
                <GridColumn key={col} col={col} floats={floats}>
                    {column.map(({ cell, row, title }) => (
                        <GridRow
                            key={row.id}
                            {...{ layout, cell, row, title }}
                            accent={held.accent}
                            haloId={haloId(cell.col)}
                            enterDelayMs={rowDelays?.[cell.index] ?? null}
                        />
                    ))}
                </GridColumn>
            ))}
        </g>
    );
};

/**
 * 分欄歌單欄（CR-030 T-091d、T-167d；Duo 設計稿 trackGrid()、TRACKLIST）：Duo 打開・橫左屏、打開・直機蓋碟名下面，
 * 每欄最多 grid.rows 行、最多 grid.cols 欄；第 solidHaloFrom 欄之前歌名白邊漸變，之後實色（打開・直全部漸變）。
 * 純睇、唔捲（放唔落嘅歌唔畫）：行唔㩒得、唔入 Tab 次序。冇歌 = 一行灰字。
 * 以碟同出現次數做 key render（同手機歌單欄一樣：換碟、打開字母盤 = 重新飄落）。
 * 欄頂轉位（B-154）：版面有 `grid.floatTop`（打開・橫）就逐欄由右上飄去新位（GridColumn）；冇（打開・直）即時跳（S-938）
 */
export const TrackGrid = (props: TrackGridProps) => {
    const { layout, held, top } = props;
    const grid = layout.heldTracks.grid;
    const floats = useGridFloat(top, grid?.floatTop ?? false);
    if (!grid) return null;
    if (held.rows.length === 0) {
        const shifted = { ...layout, heldTracks: { ...layout.heldTracks, top } };
        return (
            <g style={entranceStyle(layout)}>
                <GridColumn col={0} floats={floats}>
                    <EmptyText layout={shifted} text={held.emptyText} />
                </GridColumn>
            </g>
        );
    }
    return <GridBody {...props} grid={grid} floats={floats} />;
};
