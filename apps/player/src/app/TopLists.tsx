import { ArcTrackList } from '../components/arc-list/ArcTrackList';
import { HeldTrackList } from '../components/held-tracks/HeldTrackList';
import type { StageLayout } from '../stage/layouts';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { SplitTrackGrid } from './SplitTrackGrid';
import { TopInfo as Info } from './TopInfo';
import type { HomeHandlers } from './Turntable';
import { useColumnEntrance } from './useColumnEntrance';
import { useSettledColumn } from './useSettledColumn';

interface PartProps {
    layout: StageLayout;
    view: HomeView;
    measure: TextMeasure;
}

type ArcListProps = PartProps & {
    listHandlers: Pick<HomeHandlers, 'onCloseList' | 'onFocusListTrack' | 'onPlayListTrack'>;
    /** 行緊打開（in，useListEntrance，D127）或者收返（out，T-163）嘅過場；冇 = null */
    motion: 'in' | 'out' | null;
    /** 暗層左邊由邊度起（Duo 打開・橫右屏 = −摺位闊，CR-030；冇 = 0） */
    veilLeft?: number;
};

/** 弧線歌單（T-037）：以碟做 key（換碟 = 新嘅捲動位置） */
export const ArcList = ({ layout, view, measure, listHandlers, motion, veilLeft }: ArcListProps) =>
    view.list && (
        <ArcTrackList
            key={view.list.albumId}
            layout={layout}
            list={view.list}
            albumTitle={view.album?.title ?? ''}
            measure={measure}
            onClose={listHandlers.onCloseList}
            onFocusTrack={listHandlers.onFocusListTrack}
            onPlay={listHandlers.onPlayListTrack}
            entering={motion === 'in'}
            closing={motion === 'out'}
            veilLeft={veilLeft}
        />
    );

type ColumnProps = PartProps & { collapsing: boolean };

/**
 * 碟名下面嘅歌單欄（B-086）：版面有分欄（Duo 打開・直機蓋，T-167d）就用分欄歌單欄（SplitTrackGrid），
 * 否則係手機一欄（PhoneColumn）。幾時出兩樣都跟 `trackColumn`；㩒咗碟面 = 先收起（D127）
 */
export const TrackColumn = (props: ColumnProps) =>
    props.layout.heldTracks.grid ? <SplitTrackGrid {...props} /> : <PhoneColumn {...props} />;

/**
 * 手機歌單欄：快擰途中唔 render，停定先出（useSettledColumn）；以碟同出現次數做 key（換碟、
 * 唔係拎住時打開字母盤 = 新嘅捲動、新嘅飄落，useColumnEntrance）
 */
const PhoneColumn = ({ layout, view, measure, collapsing }: ColumnProps) => {
    const disc = view.dial.entries[view.dial.current];
    const column = useSettledColumn(view.trackColumn, disc?.albumId ?? null);
    const entrance = useColumnEntrance(view.dial.open, view.holding);
    return (
        column && (
            <HeldTrackList
                key={`${column.albumId}:${entrance}`}
                layout={layout}
                held={column}
                albumTitle={disc?.title ?? ''}
                measure={measure}
                collapsing={collapsing}
            />
        )
    );
};

/**
 * 弧線歌單打開期間墊喺暗層下面嘅黑字（D127；設計稿第 21 版 ghostOnly(info(…, 'album'))）：淨係碟名同年份，
 * 歌名嗰部分收埋（白字嗰份淡入時由框入面嗰首取代）。淨係畫面
 */
export const ListInfoGhost = ({ layout, view, measure }: PartProps) => (
    <g data-part="list-info-ghost" className="list-info-ghost" aria-hidden="true">
        <Info
            layout={layout}
            view={{ ...view, songHidden: true }}
            measure={measure}
            listOpen={false}
        />
    </g>
);
