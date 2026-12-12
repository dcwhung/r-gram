import { Booklet } from '../components/booklet/Booklet';
import { useFocusReturn } from '../components/focusTrap';
import { px } from '../components/svgNumber';
import type { StageLayout } from '../stage/layouts';
import { useStageFitContext } from '../stage/StageContext';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { TopInfo } from './TopInfo';
import type { HomeHandlers } from './Turntable';
import { creditsLowered, hasIntroNote, hasOriginLine } from './bookletView';
import { LidBooklet } from './LidBooklet';
import { hasLidBooklet } from './lidView';
import { MachineButtons } from './MachineButtons';
import type { BookletClosing } from './useBookletClosing';

/** i 掣（三粒細掣入面 icon = info 嗰粒） */
export const INFO_BUTTON = '[data-icon="info"]';

interface BookletLayerProps {
    layout: StageLayout;
    view: HomeView;
    measure: TextMeasure;
    handlers: Pick<HomeHandlers, 'onMv' | 'onMode'>;
    booklet: BookletClosing;
    /** 㩒歌名後面嘅心形（Duo 打開・直機蓋歌書嘅白字；手機嘅白字喺 TopGroup） */
    onFavourite: () => void;
    /** 有新版本等緊（Duo 打開・直機蓋歌書唔寫版本號） */
    updating: boolean;
}

type PhoneBookletProps = Pick<BookletLayerProps, 'layout' | 'view' | 'measure' | 'booklet'>;

/** 手機（同闔上・直）：暗層下面墊一份黑字左上資訊 → 歌書 */
const PhoneBooklet = ({ layout, view, measure, booklet }: PhoneBookletProps) =>
    view.booklet && (
        <>
            <g data-part="booklet-info-ghost" aria-hidden="true">
                <TopInfo layout={layout} view={view} measure={measure} listOpen={false} />
            </g>
            <Booklet
                layout={layout}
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
                introNote={hasIntroNote(view)}
                originLine={hasOriginLine(view)}
            />
        </>
    );

/**
 * 唱片機中間嗰層（設計稿第 18 版 scene() 嘅次序）：歌書開住時，暗層下面墊一份黑字左上資訊（白字喺 TopGroup
 * 最頂淡入）→ 歌書（暗層、曲詞編監、歌詞）→ 三粒細掣（永遠喺歌書上面：i 著燈、㩒返就收起；MV、播放模式照用）。
 * Duo 打開・直（T-167e；設計稿 openPortraitInner()）：三粒細掣喺唱盤，喺機蓋歌書（LidBooklet）同佢嘅漸變下面。
 * 細掣跟唱片機貼底，所以喺貼頂組入面加返多出嚟嘅高度；弧線歌單（之後）蓋住佢哋（S-074）。
 */
export const BookletLayer = (props: BookletLayerProps) => {
    const { layout, view, measure, handlers, booklet } = props;
    const { extraUnits } = useStageFitContext();
    // 歌書收埋之後 focus 交返 i 掣（同電視收埋交返 MV 掣一樣）；開 MV 取代歌書就唔郁（focus 喺電視）
    const ref = useFocusReturn<SVGGElement>(view.bookletOpen, INFO_BUTTON, view.mvOpen);
    const buttons = (
        <g ref={ref} transform={`translate(0 ${px(extraUnits)})`}>
            <MachineButtons
                layout={layout}
                view={view}
                onBooklet={booklet.press}
                handlers={handlers}
            />
        </g>
    );
    if (hasLidBooklet(layout)) {
        return (
            <>
                {buttons}
                <LidBooklet
                    {...{ layout, view, measure, booklet }}
                    onFavourite={props.onFavourite}
                    updating={props.updating}
                />
            </>
        );
    }
    return (
        <>
            <PhoneBooklet {...{ layout, view, measure, booklet }} />
            {buttons}
        </>
    );
};
