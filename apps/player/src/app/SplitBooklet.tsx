import { Booklet } from '../components/booklet/Booklet';
import { VersionText } from '../components/info-block/VersionText';
import type { VeilShape } from '../components/booklet/BookletParts';
import { SPLIT_BOOK, SPLIT_CONTROLS, SPLIT_DECK, SPLIT_SPAN } from '../stage/layouts/duoSplit';
import { PaneBackdrop } from '../stage/PaneBackdrop';
import type { TextMeasure } from '../utils/textMeasure';
import { creditsLowered } from './bookletView';
import type { HomeView } from './homeView';
import { MachineButtons } from './MachineButtons';
import { TopInfo } from './TopInfo';
import type { HomeHandlers } from './Turntable';
import type { BookletClosing } from './useBookletClosing';

interface SplitBookletProps {
    view: HomeView;
    measure: TextMeasure;
    handlers: Pick<HomeHandlers, 'onMv' | 'onMode' | 'onFavourite'>;
    booklet: BookletClosing;
    /** 有新版本等緊：版本號喺版本掣入面（左屏歌書開住冇畫），呢度唔寫 */
    updating: boolean;
}

/**
 * 歌書暗層（S-892，用戶 2026-12-11）：成個舞台一塊（左屏、摺位、右屏唱機），兩屏暗層相接唔會有髮絲線；
 * 左屏碟心係虛擬唔開窿（SPLIT_BOOK.dimHole），右屏唱片夾留窿（播／停照睇得到、照㩒得，決定 5）
 */
const STAGE_VEIL: VeilShape = {
    right: SPLIT_SPAN.width,
    hole: SPLIT_BOOK.dimHole,
    holeFrom: { layout: SPLIT_DECK, dx: SPLIT_SPAN.rightPaneX },
};

/** 左上白字嘅過場（同手機 TopGroup 歌書嘅一樣：booklet.css） */
const infoClass = (closing: boolean) =>
    closing ? 'booklet-info booklet-info--out' : 'booklet-info booklet-info--in';

/**
 * Duo 打開・橫左屏歌書（CR-030；設計稿 splitMarkup() 歌書、splitPanel()、SPLIT_BOOK）：
 *（BOOK_NO_BG：唔畫底色，半透明暗層透出底下伸過嚟嘅唱機）→ 歌書（暗層唔開窿：碟心係虛擬；曲詞編監；
 * 歌詞沿虛擬碟心嘅弧線排，或者直身一欄）→ 頂部白字碟名同歌資訊（PANEL_INFO；心形㩒得）→ 三粒細掣
 *（喺暗層上面，i 著燈，㩒返就收起）。過場、focus、收返同手機一樣（Booklet、useBookletClosing）
 */
export const SplitBooklet = ({ view, measure, handlers, booklet, updating }: SplitBookletProps) =>
    view.booklet && (
        <>
            {SPLIT_BOOK.backdrop && <PaneBackdrop />}
            <Booklet
                layout={SPLIT_BOOK}
                booklet={view.booklet}
                glow={view.glow}
                measure={measure}
                closing={booklet.closing}
                onClose={booklet.close}
                playing={view.playing}
                durationSec={view.durationSec}
                positionSec={view.positionSec}
                paused={view.paused}
                creditsLowered={creditsLowered(view)}
                veil={STAGE_VEIL}
            />
            {SPLIT_BOOK.panelInfo && (
                <g className={infoClass(booklet.closing)}>
                    <TopInfo
                        layout={SPLIT_BOOK}
                        view={view}
                        measure={measure}
                        listOpen={false}
                        onFavourite={handlers.onFavourite}
                        dark
                    />
                    {updating ? null : <VersionText version={SPLIT_BOOK.info.version} dark />}
                </g>
            )}
            <MachineButtons
                layout={SPLIT_CONTROLS}
                view={view}
                onBooklet={booklet.press}
                handlers={handlers}
            />
        </>
    );
