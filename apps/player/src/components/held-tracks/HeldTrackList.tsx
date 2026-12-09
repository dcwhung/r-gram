import { memo } from 'react';
import type { TrackColumnView } from '../../app/heldTracksView';
import { t } from '../../i18n/t';
import type { StageLayout } from '../../stage/layouts';
import { cssVars } from '../../utils/cssVars';
import type { TextMeasure } from '../../utils/textMeasure';
import { useSvgId } from '../svgId';
import { px } from '../svgNumber';
import { clipRef, ColumnEdges, ColumnSpan, fadeRef } from './ColumnEdges';
import { ColumnBack } from './ColumnGhosts';
import { ColumnCollapse, ColumnFrame, EmptyText } from './ColumnParts';
import { rowCentre } from './columnLayout';
import { HeldTrackRow } from './HeldTrackRow';
import './heldTracks.css';
import { ScrollBar } from './ScrollBar';
import { useColumnMotion } from './useColumnMotion';
import { useHeldScroll } from './useHeldScroll';
import { type ShownRow, useShownTitles } from './useShownTitles';

interface HeldTrackListProps {
    layout: StageLayout;
    held: TrackColumnView;
    /** 顯示緊嘅碟嘅碟名（成欄嘅無障礙名） */
    albumTitle: string;
    measure: TextMeasure;
    /** 㩒咗碟面：欄先收起，收埋先開弧線歌單（D127；app/useListOpener） */
    collapsing?: boolean;
}

type RowsProps = Pick<HeldTrackListProps, 'layout' | 'held'> & {
    shown: readonly ShownRow[];
    haloId: string;
    enterDelays: readonly (number | null)[] | null;
};

/**
 * 全部行（欄外嘅都 render，讀屏讀得到成張歌單），以未捲嘅位置畫；捲動係外面一層 transform。
 * memo：捲動唔使 render 任何一行，亦唔使重新截短歌名（review W-043）
 */
const Rows = memo(function Rows({ layout, held, shown, haloId, enterDelays }: RowsProps) {
    const { top, pitch } = layout.heldTracks;
    return held.rows.map((row, index) => (
        <HeldTrackRow
            key={row.id}
            layout={layout}
            row={row}
            y={top + rowCentre(index, pitch, 0)}
            accent={held.accent}
            shown={shown[index] ?? { title: row.title, note: null }}
            haloId={haloId}
            enterDelayMs={enterDelays?.[index] ?? null}
        />
    ));
});

/** 飄落嘅起點（CSS 變數，設計單位 = SVG 入面嘅 px） */
const entranceStyle = ({ heldTracks }: StageLayout) =>
    cssVars({
        '--enter-dx': `${heldTracks.entrance.dx}px`,
        '--enter-dy': `${heldTracks.entrance.dy}px`,
    });

/**
 * 歌單欄（設計稿第 19 版 TRACKLIST、trackPanel()；backlog B-086）：碟名下面一欄黑字，冇黑色層。純睇：
 * 行唔㩒得、唔入 Tab 次序；歌多就喺欄入面捲（拖動、滾輪、欄本身攞到 focus 時用鍵盤），頂底淡出、左邊位置條。
 * 以碟做 key render（換碟捲動歸零）。欄底跟貼底組：高身手機向下伸。字母盤開住時出現 = 逐行飄落；
 * 鬆手 = 欄底縮短，讓出嚟嘅行淡出（useColumnMotion）。㩒碟面 = 先收起（ColumnCollapse，D127）。
 */
export const HeldTrackList = ({ collapsing = false, ...column }: HeldTrackListProps) => (
    <ColumnCollapse collapsing={collapsing} top={column.layout.heldTracks.top}>
        <Column {...column} />
    </ColumnCollapse>
);

/** 歌單欄本身（行、捲動、位置條；冇歌 = 一行灰字） */
const Column = ({ layout, held, albumTitle, measure }: HeldTrackListProps) => {
    const { top, fade } = layout.heldTracks;
    const { room, metrics, listRef, handlers } = useHeldScroll(layout, held);
    const shown = useShownTitles(held.rows, layout, measure);
    const motion = useColumnMotion(layout, held, room, metrics.scroll);
    // 歌多過欄高先有嘢捲：欄先入 Tab 次序（S-177）、先有 focus 外框（S-179）
    const focusable = metrics.maxScroll > 0;
    const id = useSvgId('held-tracks');
    if (held.rows.length === 0) return <EmptyText layout={layout} text={held.emptyText} />;
    return (
        <g data-part="held-tracks" className="held-tracks" style={entranceStyle(layout)}>
            <ColumnBack id={id} layout={layout} held={held} shown={shown} ghosts={motion.ghosts} />
            <ColumnEdges id={id} top={top} room={room} fade={fade} metrics={metrics} />
            <g
                ref={listRef}
                role="list"
                className="held-list"
                aria-label={t('list.label', { album: albumTitle })}
                tabIndex={focusable ? 0 : undefined}
                data-fade-top={metrics.fadeTop}
                data-fade-bottom={metrics.fadeBottom}
                clipPath={clipRef(id)}
                {...handlers}
            >
                <g mask={fadeRef(id)}>
                    <ColumnSpan top={top} room={room} />
                    <g data-part="held-scroll" transform={`translate(0 ${px(-metrics.scroll)})`}>
                        <Rows
                            layout={layout}
                            held={held}
                            shown={shown}
                            haloId={id}
                            enterDelays={motion.enterDelays}
                        />
                    </g>
                </g>
            </g>
            {focusable && <ColumnFrame layout={layout} room={room} />}
            {metrics.bar && (
                <ScrollBar
                    layout={layout}
                    top={top}
                    room={room}
                    bar={metrics.bar}
                    accent={held.accent}
                />
            )}
        </g>
    );
};
