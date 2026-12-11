import { SPLIT_DECK, SPLIT_SPAN } from '../stage/layouts/duoSplit';
import { PaneFrame } from '../stage/PaneFrame';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import type { ListMotion } from './SplitListCover';
import { ArcList } from './TopLists';
import type { HomeHandlers } from './Turntable';

/** 暗層由舞台左邊（右屏座標）起：蓋埋左屏同摺位 */
const STAGE_LEFT = -SPLIT_SPAN.rightPaneX;

type ListHandlers = Pick<HomeHandlers, 'onCloseList' | 'onFocusListTrack' | 'onPlayListTrack'>;

interface SplitArcListProps {
    view: HomeView;
    measure: TextMeasure;
    /** 弧線歌單（useArcListHandlers：收返先行收起過場、交 focus） */
    listHandlers: ListHandlers;
    motion: ListMotion;
}

/**
 * Duo 打開・橫弧線歌單（T-091e；圍住右屏隻碟）自己一層右屏，喺左屏控件上面：暗層由舞台左邊蓋到右邊、中間留
 * 唱片夾個窿，成個舞台得一塊，兩屏相接冇髮絲線（S-892，用戶 2026-12-11）；歌名喺暗層上面，伸過摺位嗰截都唔壓暗。
 * 左屏「暗位」同白字喺再上面（SplitListCover，D221）
 */
export const SplitArcList = ({ view, measure, listHandlers, motion }: SplitArcListProps) =>
    view.list && (
        <PaneFrame side="right" spill>
            <ArcList
                layout={SPLIT_DECK}
                view={view}
                measure={measure}
                listHandlers={listHandlers}
                motion={motion}
                veilLeft={STAGE_LEFT}
            />
        </PaneFrame>
    );
