import { useRef, useState } from 'react';
import { createLiveTurn } from '../components/disc-stack/liveTurn';
import { MiniTurntable } from '../components/mini-turntable/MiniTurntable';
import { SPLIT_CONTROLS, SPLIT_DECK } from '../stage/layouts/duoSplit';
import { PaneBackdrop } from '../stage/PaneBackdrop';
import { PaneFrame } from '../stage/PaneFrame';
import { SplitStageSvg } from '../stage/SplitStageSvg';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { MachineDeck } from './MachineDeck';
import { SplitControls } from './SplitControls';
import type { UpdateAction } from './TopGroup';
import type { HomeHandlers } from './Turntable';
import { useBookletClosing } from './useBookletClosing';
import { unlessFading } from './useFavouritesSwap';
import { useSceneSwap } from './useSceneSwap';
import { useSpindleFocus } from './useSpindleFocus';

interface SplitSceneProps {
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 有新版本等緊（T-109）：左屏右上版本號變成掣 */
    update?: UpdateAction | null;
}

/** 手機嘅 Machine 一樣：過場、focus 交接、♥ 換碟淡出（useSceneSwap），兩屏共用 */
const useSplitMachine = (shown: HomeView, handlers: HomeHandlers) => {
    const { swap, view, fading, onFavourites } = useSceneSwap(shown, handlers.onFavourites);
    const { spindleRef, focusSpindleAfter } = useSpindleFocus();
    const booklet = useBookletClosing(view.bookletOpen, handlers.onBooklet);
    const onOpenList = unlessFading(fading, handlers.onOpenList);
    const deck: HomeHandlers = { ...handlers, onOpenList, onFavourites };
    const onReturn = unlessFading(fading, focusSpindleAfter(handlers.onReturnToLoaded));
    return { swap, view, spindleRef, booklet, deck, onReturn };
};

/**
 * Duo 打開・橫主頁（CR-030 D220；設計稿 splitMarkup）：1080 × 755 舞台分兩屏，中間摺位冇嘢。
 * 次序：左屏底色 → 右屏成部唱片機（SPLIT_DECK：轉盤、碟、唱臂、拎住另一隻碟時嘅細唱片機同 heldGhost，S-810；
 * 可以跨摺位伸入左屏）→ 左屏內容（SplitControls：資訊、三粒細掣、旋鈕同字母盤、分欄歌單欄，T-091d），
 * 咁伸過嚟嘅轉盤喺左屏底色上面、左屏控件下面（字母盤開咗時旁邊嘅碟喺歌單後面見到）。
 * 擰緊時碟疊跟手指嘅位置（liveTurn）喺呢度建立：左屏旋鈕寫、右屏碟疊讀。未接入 App（T-091f）
 */
export const SplitScene = ({ view: shown, handlers, measure, update = null }: SplitSceneProps) => {
    const [liveTurn] = useState(createLiveTurn);
    const { swap, view, spindleRef, booklet, deck, onReturn } = useSplitMachine(shown, handlers);
    const faceRef = useRef<SVGPathElement>(null);
    return (
        <SplitStageSvg>
            <PaneFrame side="left">
                <PaneBackdrop />
            </PaneFrame>
            <PaneFrame side="right" spill>
                <PaneBackdrop />
                <MachineDeck
                    {...{ view, measure, liveTurn, spindleRef, faceRef, swap }}
                    handlers={deck}
                    layout={SPLIT_DECK}
                    screws={SPLIT_DECK.screws.points}
                    scrim={false}
                />
                {view.mini && (
                    <MiniTurntable
                        layout={SPLIT_DECK}
                        mini={view.mini}
                        measure={measure}
                        onPress={onReturn}
                        covered={view.listOpen}
                        instant={swap.instant}
                    />
                )}
            </PaneFrame>
            <PaneFrame side="left">
                <SplitControls
                    {...{ view, measure, liveTurn, update }}
                    layout={SPLIT_CONTROLS}
                    handlers={deck}
                    onBooklet={booklet.press}
                />
            </PaneFrame>
        </SplitStageSvg>
    );
};
