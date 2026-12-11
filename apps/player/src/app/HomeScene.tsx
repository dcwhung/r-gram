import { swapView } from '../components/mini-turntable/swapView';
import { useMachineSwap } from '../components/mini-turntable/useMachineSwap';
import { Tv, type TvHandlers } from '../components/tv/Tv';
import { PlaybackClock } from '../lyrics/PlaybackClock';
import { PHONE_LAYOUT, type StageLayout } from '../stage/layouts';
import { StageSvg } from '../stage/StageSvg';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { TopGroup, type UpdateAction } from './TopGroup';
import { type HomeHandlers, Turntable } from './Turntable';
import { useBookletClosing } from './useBookletClosing';
import { fadingView, useFavouritesSwap } from './useFavouritesSwap';
import { useListOpener } from './useListOpener';
import { useSpindleFocus } from './useSpindleFocus';
import type { TvView } from './tvView';
import { useTvFocusReturn } from './useTvFocusReturn';
import './homeScene.css';

export type { HomeHandlers } from './Turntable';

interface HomeSceneProps {
    view: HomeView;
    handlers: HomeHandlers;
    /** 量文字闊度（左上資訊縮字用） */
    measure: TextMeasure;
    layout?: StageLayout;
    /** 有新版本等緊（T-109）：右上版本號變成掣 */
    update?: UpdateAction | null;
    /** MV 電視（T-060）；收埋咗 = null */
    tv?: TvView | null;
    tvHandlers?: TvHandlers | null;
    /** 而家播到邊（秒，比 view 嘅時間準）：歌書跟歌行用（T-082）；冇畀 = 0 */
    clock?: () => number;
}

/** 冇 controller（測試）：位置當 0 */
const NO_CLOCK = () => 0;

type MachineProps = Pick<HomeSceneProps, 'view' | 'handlers' | 'measure' | 'update'> & {
    layout: StageLayout;
};

/**
 * 大唱片機 ↔ 細唱片機嘅過場（T-127）同過場期間嘅顯示（唱臂、左上歌名、細唱片機）；
 * 播緊時㩒 ♥：先淡出唱臂、細掣、歌名再換碟（T-164）
 */
const useSwap = (shown: HomeView, onFavourites: () => void) => {
    const favourites = useFavouritesSwap(
        shown.loadedAlbumId !== null && !shown.dial.open,
        onFavourites,
    );
    const swap = useMachineSwap(
        shown.holding,
        shown.dial.open,
        shown.album?.id ?? null,
        shown.loadedAlbumId,
    );
    const view = fadingView(swapView(shown, swap), favourites.fading);
    return { swap, view, onFavourites: favourites.press };
};

/** 唱片機：貼頂組 + 貼底組（同一個 SVG 畫布） */
const Machine = ({ view: shown, handlers, measure, layout, update }: MachineProps) => {
    const { swap, view, onFavourites } = useSwap(shown, handlers.onFavourites);
    const { spindleRef, focusSpindleAfter } = useSpindleFocus();
    // 㩒碟面：有歌單欄就先收起，收埋先開弧線歌單（D127）
    const opener = useListOpener(spindleRef, {
        hasColumn: view.trackColumn !== null,
        onOpenList: handlers.onOpenList,
    });
    const booklet = useBookletClosing(view.bookletOpen, handlers.onBooklet);
    // 收返歌單（S-074、T-037）：focus 交返碟面；揀咗歌播：交畀唱片夾（播放／暫停）
    const listHandlers = {
        onCloseList: opener.closeList(handlers.onCloseList),
        onFocusListTrack: handlers.onFocusListTrack,
        onPlayListTrack: (trackId: string) =>
            focusSpindleAfter(() => handlers.onPlayListTrack(trackId))(),
    };
    return (
        <StageSvg
            top={
                <TopGroup
                    layout={layout}
                    view={view}
                    measure={measure}
                    onReturnToLoaded={focusSpindleAfter(handlers.onReturnToLoaded)}
                    listHandlers={listHandlers}
                    onFavourite={handlers.onFavourite}
                    update={update}
                    chrome={handlers}
                    booklet={booklet}
                    collapsing={opener.collapsing}
                    miniInstant={swap.instant}
                />
            }
            bottom={
                <Turntable
                    layout={layout}
                    view={view}
                    measure={measure}
                    handlers={{ ...handlers, onOpenList: opener.openList, onFavourites }}
                    spindleRef={spindleRef}
                    faceRef={opener.faceRef}
                    collapsing={opener.collapsing}
                    swap={swap}
                />
            }
        />
    );
};

/**
 * 主頁（設計稿「未揀歌」「播緊」「暫停」「MV 收返之後」；Functional Spec US-002、FR-039）。
 * 貼頂組：頂部螺絲、右上角細唱片機（拎住另一隻碟時，T-048）、碟名下面嘅歌單欄（T-049）、左上資訊、
 * 右上版本號（有新版本時變成掣，T-109）；貼底組：唱片機。
 * 高身手機多出嚟嘅高度喺兩組中間。
 * 弧線歌單（T-037）同歌書（T-072；連三粒細掣，佢哋喺歌書上面）喺貼頂組；歌書收返有過場（useBookletClosing）。
 * MV 電視（T-060）喺成個唱片機上面：開住時背後嗰層 inert（唔入 Tab 次序、㩒唔到、讀屏唔讀；D95 暗層規則），
 * 收埋之後 focus 交返 MV 掣。
 */
export const HomeScene = ({
    layout = PHONE_LAYOUT,
    tv = null,
    tvHandlers = null,
    clock = NO_CLOCK,
    ...machine
}: HomeSceneProps) => {
    const layer = useTvFocusReturn(tv !== null);
    return (
        <PlaybackClock.Provider value={clock}>
            <div ref={layer} className="home-layer" data-part="home-layer" inert={tv !== null}>
                <Machine layout={layout} {...machine} />
            </div>
            {tv && tvHandlers && (
                <Tv layout={layout} tv={tv} handlers={tvHandlers} measure={machine.measure} />
            )}
        </PlaybackClock.Provider>
    );
};
