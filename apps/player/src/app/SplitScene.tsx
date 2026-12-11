import { useState } from 'react';
import { createLiveTurn, type LiveTurn } from '../components/disc-stack/liveTurn';
import { useFocusReturn } from '../components/focusTrap';
import { SPLIT_CONTROLS } from '../stage/layouts/duoSplit';
import { PaneBackdrop } from '../stage/PaneBackdrop';
import { PaneFrame } from '../stage/PaneFrame';
import { SplitStageSvg } from '../stage/SplitStageSvg';
import type { TextMeasure } from '../utils/textMeasure';
import { INFO_BUTTON } from './BookletLayer';
import { DialControls } from './DialControls';
import type { HomeView } from './homeView';
import { SplitBooklet } from './SplitBooklet';
import { SplitControls } from './SplitControls';
import { SplitDeck } from './SplitDeck';
import { SplitArcList } from './SplitArcList';
import { type ListMotion, SplitListCover } from './SplitListCover';
import type { UpdateAction } from './TopGroup';
import type { HomeHandlers } from './Turntable';
import { useArcListHandlers } from './useArcListHandlers';
import { useBookletClosing } from './useBookletClosing';
import { unlessFading } from './useFavouritesSwap';
import { useListEntrance } from './useListEntrance';
import { useListOpener } from './useListOpener';
import { useSceneSwap } from './useSceneSwap';
import { useSpindleFocus } from './useSpindleFocus';

interface SplitSceneProps {
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 有新版本等緊（T-109）：左屏右上版本號變成掣 */
    update?: UpdateAction | null;
}

/**
 * 手機嘅 Machine 一樣：過場、focus 交接、♥ 換碟淡出（useSceneSwap），兩屏共用；弧線歌單收返先行過場再交 focus
 *（useArcListHandlers）。D127（先收歌單欄）分屏唔用：歌單欄喺左屏、弧線歌單喺右屏，㩒碟面直接開
 *（設計稿 openList() 嘅 posture === 'split'）
 */
const useSplitMachine = (shown: HomeView, handlers: HomeHandlers) => {
    const { swap, view, fading, onFavourites } = useSceneSwap(shown, handlers.onFavourites);
    const { spindleRef, focusSpindleAfter } = useSpindleFocus();
    const opener = useListOpener(spindleRef, { hasColumn: false, onOpenList: handlers.onOpenList });
    const booklet = useBookletClosing(view.bookletOpen, handlers.onBooklet);
    const closeList = opener.closeList(handlers.onCloseList);
    const arc = useArcListHandlers(view.listOpen, handlers, { closeList, focusSpindleAfter });
    const entering = useListEntrance(view.listOpen);
    const listMotion: ListMotion = arc.closing ? 'out' : entering ? 'in' : null;
    const onOpenList = unlessFading(fading, opener.openList);
    const deck: HomeHandlers = { ...handlers, onOpenList, onSpindle: arc.onSpindle, onFavourites };
    const onReturn = unlessFading(fading, focusSpindleAfter(handlers.onReturnToLoaded));
    return {
        swap,
        view,
        spindleRef,
        faceRef: opener.faceRef,
        booklet,
        deck,
        onReturn,
        arc,
        listMotion,
    };
};

type SplitMachine = ReturnType<typeof useSplitMachine>;
interface LeftPaneProps {
    machine: SplitMachine;
    measure: TextMeasure;
    liveTurn: LiveTurn;
    update: UpdateAction | null;
}

/**
 * 左屏上面嗰層（喺右屏唱機上面）：平時 = 控件（SplitControls）；歌書開住 = 歌書（取代控件，設計稿 layer 'book'）；
 * 弧線歌單開住 = 控件上面：成個舞台一塊暗層同歌名（SplitArcList，S-892），再上面左屏「暗位」同白字（D221；W-132）。
 * 歌書收埋之後 focus 交返 i 掣（同手機 BookletLayer 一樣；i 掣由歌書層搬返控件，所以喺呢度包住兩層）
 */
const LeftPanes = ({ machine, measure, liveTurn, update }: LeftPaneProps) => {
    const { view, deck, booklet } = machine;
    const layer = useFocusReturn<SVGGElement>(view.bookletOpen, INFO_BUTTON, view.mvOpen);
    const updating = update !== null;
    return (
        <g ref={layer}>
            {!view.booklet && (
                <PaneFrame side="left">
                    <g aria-hidden={view.listOpen || undefined}>
                        <SplitControls
                            {...{ view, measure, liveTurn, update }}
                            layout={SPLIT_CONTROLS}
                            handlers={deck}
                            onBooklet={booklet.press}
                        />
                    </g>
                </PaneFrame>
            )}
            <SplitArcList
                {...{ view, measure }}
                listHandlers={machine.arc.list}
                motion={machine.listMotion}
            />
            {(view.booklet || view.listOpen) && (
                <PaneFrame side="left" spill>
                    <SplitBooklet {...{ view, measure, booklet, updating }} handlers={deck} />
                    {view.listOpen && (
                        <SplitListCover
                            {...{ view, measure, updating }}
                            motion={machine.listMotion}
                            onClose={machine.arc.list.onCloseList}
                        />
                    )}
                </PaneFrame>
            )}
        </g>
    );
};

/**
 * Duo 打開・橫主頁（CR-030 D220；設計稿 splitMarkup）：1080 × 755 舞台分兩屏，中間摺位冇嘢。
 * 次序：左屏底色（歌書開住：連旋鈕，喺暗層下面）→ 右屏成部唱片機（SplitDeck：可以跨摺位伸入左屏）→
 * 左屏內容（LeftPanes：控件；歌書或者弧線歌單 = 成個舞台一塊暗層，S-892）。
 * 擰緊時碟疊跟手指嘅位置（liveTurn）喺呢度建立：左屏旋鈕寫、右屏碟疊讀。App 經 SplitHome 接入（T-091f）
 */
export const SplitScene = ({ view: shown, handlers, measure, update = null }: SplitSceneProps) => {
    const [liveTurn] = useState(createLiveTurn);
    const machine = useSplitMachine(shown, handlers);
    const { view } = machine;
    return (
        <SplitStageSvg>
            <PaneFrame side="left">
                <PaneBackdrop />
                {view.booklet && (
                    <DialControls
                        layout={SPLIT_CONTROLS}
                        view={view}
                        handlers={machine.deck}
                        liveTurn={liveTurn}
                    />
                )}
            </PaneFrame>
            <SplitDeck
                {...{ view, measure, liveTurn, spindleRef: machine.spindleRef }}
                {...{ faceRef: machine.faceRef, swap: machine.swap }}
                handlers={machine.deck}
                onReturn={machine.onReturn}
            />
            <LeftPanes {...{ machine, measure, liveTurn, update }} />
        </SplitStageSvg>
    );
};
