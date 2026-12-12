import type { RefObject } from 'react';
import type { LiveTurn } from '../components/disc-stack/liveTurn';
import { MiniTurntable } from '../components/mini-turntable/MiniTurntable';
import type { SwapState } from '../components/mini-turntable/useMachineSwap';
import { SPLIT_DECK } from '../stage/layouts/duoSplit';
import { PaneBackdrop } from '../stage/PaneBackdrop';
import { PaneFrame } from '../stage/PaneFrame';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { MachineDeck } from './MachineDeck';
import type { HomeHandlers } from './Turntable';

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
}

/** 底色連摺位一齊蓋：由右屏左邊再向左一個摺位闊起（設計稿 DIM_HINGE；B-166 ①） */
const HINGE_LEFT = -SPLIT_DECK.dim.hinge;

/**
 * Duo 打開・橫右屏（CR-030；設計稿 splitMarkup() 嘅 deck）：成部唱片機（可以跨摺位伸入左屏）→ 拎住另一隻碟時嘅
 * 細唱片機。歌書同弧線歌單嘅暗層唔喺呢度：成個舞台一塊（S-892；SplitBooklet、SplitArcList）
 */
export const SplitDeck = (props: SplitDeckProps) => {
    const { view, measure } = props;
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
        </PaneFrame>
    );
};
