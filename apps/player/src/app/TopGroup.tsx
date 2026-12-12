import { VersionText } from '../components/info-block/VersionText';
import { Screws } from '../components/metal/Screws';
import { MiniTurntable } from '../components/mini-turntable/MiniTurntable';
import { UpdateButton } from '../components/update-button/UpdateButton';
import type { StageLayout } from '../stage/layouts';
import type { TextMeasure } from '../utils/textMeasure';
import { BookletLayer } from './BookletLayer';
import { hasLidBooklet } from './lidView';
import type { HomeView } from './homeView';
import { TopInfo as Info } from './TopInfo';
import { ArcList, ListInfoGhost, TrackColumn } from './TopLists';
import { type HomeHandlers, isLowerHalf } from './Turntable';
import type { BookletClosing } from './useBookletClosing';
import { useListEntrance } from './useListEntrance';
import { useNowCard } from './useNowCard';

interface TopGroupProps {
    layout: StageLayout;
    view: HomeView;
    measure: TextMeasure;
    /** 㩒細唱片機（已經包好 focus 交接） */
    onReturnToLoaded: () => void;
    /**
     * 弧線歌單（T-037）：收返、捲到停低、Enter／Space 播框入面嗰首（行唔㩒得，W-051）；
     * 收返同播已經包好 focus 交接
     */
    listHandlers: Pick<HomeHandlers, 'onCloseList' | 'onFocusListTrack' | 'onPlayListTrack'>;
    /** 㩒左上歌名後面嘅心形（T-070） */
    onFavourite: () => void;
    /** 有新版本等緊（T-109）：版本號變成掣，㩒 = 即刻更新；冇 = 照舊顯示版本號 */
    update?: UpdateAction | null;
    /** 三粒細掣嘅 MV、播放模式（i 掣經 `booklet.press`） */
    chrome: Pick<HomeHandlers, 'onMv' | 'onMode'>;
    /** 歌書開收（T-072：收返有過場） */
    booklet: BookletClosing;
    /** 弧線歌單收緊（T-163；useListClosing）：行收起過場 */
    listClosing?: boolean;
    /** 㩒咗碟面：歌單欄收緊起，收埋先開弧線歌單（D127；useListOpener） */
    collapsing: boolean;
    /** 細唱片機即時出現／消失（T-127：去同返由唱片機替身做過場） */
    miniInstant?: boolean;
}

export interface UpdateAction {
    onApply: () => void;
}

/** 弧線歌單嘅過場：打開（in）、收返（out，T-163）；冇 = null */
type ListMotion = 'in' | 'out' | null;

/** 左上資訊嘅過場 class：弧線歌單、歌書打開時淡入，收返緊淡出（白字；黑字墊喺暗層下面） */
const infoMotion = (view: HomeView, list: ListMotion, closing: boolean) => {
    if (list) return `list-info-${list}`;
    if (!view.booklet) return undefined;
    return closing ? 'booklet-info booklet-info--out' : 'booklet-info booklet-info--in';
};

interface InfoLayerProps {
    parts: Pick<TopGroupProps, 'layout' | 'view' | 'measure' | 'onFavourite'>;
    /** 弧線歌單、歌書嘅過場 class（infoMotion） */
    motion: string | undefined;
    /** 冇新版本：右上顯示版本號（有新版本時係版本掣） */
    versionShown: boolean;
    /**
     * 收埋（Duo 打開・直歌書喺機蓋出：機蓋嘅字由機蓋歌書自己畫，設計稿 hideInfo）。照 mount 住：
     * 機蓋歌資訊卡要知道上一次係歌書（閂返 = 卡入場，useNowCard）
     */
    hidden?: boolean;
}

/**
 * 左上資訊同右上版本號（歌單、歌書開住係白字）。Duo 打開・直播緊、暫停時歌名嗰部分係機蓋歌資訊卡
 *（T-167c，useNowCard）
 */
const InfoLayer = ({ parts, motion, versionShown, hidden = false }: InfoLayerProps) => {
    const { layout, view } = parts;
    const card = useNowCard(layout, view);
    if (hidden) return null;
    const dark = view.listOpen || view.booklet !== null;
    return (
        <g className={motion}>
            <Info {...parts} listOpen={view.listOpen} dark={view.booklet !== null} card={card} />
            {versionShown ? <VersionText version={layout.info.version} dark={dark} /> : null}
        </g>
    );
};

/**
 * 主頁貼頂組（FR-039；設計稿第 18–20 版 scene() 次序）：頂部螺絲 →（有新版本：版本掣，T-109）→
 * 右上角細唱片機（T-048）→（弧線歌單打開期間：暗層下面一份黑字碟名，D127）→
 * 歌書（T-072：暗層蓋住唱片機、螺絲同版本掣）→ 三粒細掣（喺歌書上面）→
 * 弧線歌單（T-037：暗層蓋住唱片機、細唱片機、螺絲同細掣）→ 碟名下面嘅歌單欄（B-086；喺泊位嘅唱臂上面）→
 * 左上資訊同右上版本號（歌單、歌書開住係白字；有新版本時版本號變咗版本掣，喺暗層下面）
 */
export const TopGroup = (props: TopGroupProps) => {
    const { layout, view, measure, onReturnToLoaded, update, booklet } = props;
    const entering = useListEntrance(view.listOpen);
    const listMotion: ListMotion = props.listClosing ? 'out' : entering ? 'in' : null;
    const parts = { layout, view, measure, onFavourite: props.onFavourite };
    return (
        <>
            <g data-part="screws">
                <Screws points={layout.screws.points.filter((point) => !isLowerHalf(point))} />
            </g>
            {update && (
                <UpdateButton
                    layout={layout}
                    measure={measure}
                    onPress={update.onApply}
                    covered={view.listOpen || view.bookletOpen || view.mvOpen}
                />
            )}
            {view.mini && (
                <MiniTurntable
                    layout={layout}
                    mini={view.mini}
                    measure={measure}
                    onPress={onReturnToLoaded}
                    covered={view.listOpen}
                    instant={props.miniInstant}
                />
            )}
            {listMotion && <ListInfoGhost layout={layout} view={view} measure={measure} />}
            <BookletLayer
                layout={layout}
                view={view}
                measure={measure}
                handlers={props.chrome}
                booklet={booklet}
                onFavourite={props.onFavourite}
                updating={Boolean(update)}
            />
            <ArcList {...parts} listHandlers={props.listHandlers} motion={listMotion} />
            <TrackColumn {...parts} collapsing={props.collapsing} />
            <InfoLayer
                parts={parts}
                motion={infoMotion(view, listMotion, booklet.closing)}
                versionShown={!update}
                hidden={hasLidBooklet(layout) && view.booklet !== null}
            />
        </>
    );
};
