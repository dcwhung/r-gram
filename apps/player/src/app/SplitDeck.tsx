import type { RefObject } from 'react';
import { BookletVeil } from '../components/booklet/BookletParts';
import type { LiveTurn } from '../components/disc-stack/liveTurn';
import { MiniTurntable } from '../components/mini-turntable/MiniTurntable';
import type { SwapState } from '../components/mini-turntable/useMachineSwap';
import { bleedSpan } from '../stage/fitStage';
import { SPLIT_DECK } from '../stage/layouts/duoSplit';
import { PaneBackdrop } from '../stage/PaneBackdrop';
import { PaneFrame } from '../stage/PaneFrame';
import { useStageFitContext } from '../stage/StageContext';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { MachineDeck } from './MachineDeck';
import type { ListMotion } from './SplitListCover';
import { ArcList } from './TopLists';
import type { HomeHandlers } from './Turntable';
import type { BookletClosing } from './useBookletClosing';

type ListHandlers = Pick<HomeHandlers, 'onCloseList' | 'onFocusListTrack' | 'onPlayListTrack'>;

export interface SplitDeckProps {
    view: HomeView;
    measure: TextMeasure;
    handlers: HomeHandlers;
    liveTurn: LiveTurn;
    spindleRef: RefObject<SVGGElement | null>;
    faceRef: RefObject<SVGPathElement | null>;
    swap: SwapState;
    /** 㩒細唱片機（已經包好 focus 交接） */
    onReturn: () => void;
    booklet: BookletClosing;
    /** 弧線歌單（useArcListHandlers：收返先行收起過場、交 focus） */
    listHandlers: ListHandlers;
    listMotion: ListMotion;
}

/** 底色同暗層連摺位一齊蓋：由右屏左邊再向左一個摺位闊起（設計稿 DIM_HINGE；底色 B-166 ①） */
const HINGE_LEFT = -SPLIT_DECK.dim.hinge;

/**
 * 左屏歌書開住時唱機壓暗（設計稿 splitDeck scene() 嘅 book-dim）：連摺位，中間留唱片夾個窿（播／停照用，決定 5）；
 * 㩒暗位 = 收返歌書（同手機一樣）。Tab 只停左屏歌書嗰塊暗層，呢塊唔入 Tab 次序
 */
const DeckBookletVeil = ({ booklet }: { booklet: BookletClosing }) => {
    const fit = useStageFitContext();
    const span = bleedSpan(fit, fit.extraUnits);
    return (
        <g className={booklet.closing ? 'booklet booklet--out' : 'booklet booklet--in'}>
            <BookletVeil
                layout={SPLIT_DECK}
                top={span.y}
                height={span.height}
                onClose={booklet.close}
                shape={{ left: HINGE_LEFT, focusable: false }}
            />
        </g>
    );
};

/**
 * Duo 打開・橫右屏（CR-030；設計稿 splitMarkup() 嘅 deck）：成部唱片機（可以跨摺位伸入左屏）→ 拎住另一隻碟時嘅
 * 細唱片機 →（左屏歌書開住：唱機壓暗）→（弧線歌單：圍住呢度隻碟，暗層連摺位，T-091e）
 */
export const SplitDeck = (props: SplitDeckProps) => {
    const { view, measure, booklet } = props;
    return (
        <PaneFrame side="right" spill>
            <PaneBackdrop left={HINGE_LEFT} />
            <MachineDeck
                {...{ view, measure, handlers: props.handlers, liveTurn: props.liveTurn }}
                {...{ spindleRef: props.spindleRef, faceRef: props.faceRef, swap: props.swap }}
                layout={SPLIT_DECK}
                screws={SPLIT_DECK.screws.points}
                scrim={false}
            />
            {view.mini && (
                <MiniTurntable
                    layout={SPLIT_DECK}
                    mini={view.mini}
                    measure={measure}
                    onPress={props.onReturn}
                    covered={view.listOpen}
                    instant={props.swap.instant}
                />
            )}
            {view.booklet && <DeckBookletVeil booklet={booklet} />}
            <ArcList
                layout={SPLIT_DECK}
                view={view}
                measure={measure}
                listHandlers={props.listHandlers}
                motion={props.listMotion}
                veilLeft={HINGE_LEFT}
            />
        </PaneFrame>
    );
};
