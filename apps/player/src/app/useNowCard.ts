import { useState } from 'react';
import type { NowCardInfo, NowCardPhase } from '../components/info-block/NowCard';
import { rotateView } from '../components/rotate-notice/rotateView';
import type { StageLayout } from '../stage/layouts';
import type { DuoOpenPortraitLayout } from '../stage/layouts/splitTypes';
import type { HomeView } from './homeView';
import {
    FIRST_CARD_STEP,
    type LidCardMode,
    lidCardMode,
    nextCardPhase,
    type NowCardStep,
} from './nowCardView';

/** 有機蓋歌資訊卡嘅版面（Duo 打開・直）；手機、其他姿勢冇 */
const hasNowCard = (layout: StageLayout): layout is DuoOpenPortraitLayout => 'nowCard' in layout;

const modeOf = (view: HomeView): LidCardMode =>
    lidCardMode({
        loaded: view.mini !== null,
        holding: view.holding,
        listOpen: view.listOpen,
        booklet: view.booklet !== null,
        dialOpen: view.dial.open,
    });

/** 記住上一次 render 嘅模式同階段，模式一變就計下一個階段（React「由上一次 render 嘅值計」做法） */
const useCardPhase = (mode: LidCardMode): NowCardPhase | null => {
    const [step, setStep] = useState<NowCardStep>(() => ({
        mode,
        phase: nextCardPhase(FIRST_CARD_STEP, mode),
    }));
    if (step.mode === mode) return step.phase;
    const next = { mode, phase: nextCardPhase(step, mode) };
    setStep(next);
    return next.phase;
};

/**
 * Duo 打開・直機蓋歌資訊卡（T-167c）：播緊、暫停時用卡；開字母盤舊卡淡出落；閂歌書、收字母盤卡入場。
 * 卡嘅內容同橫向提示頁一樣跟載入嘅歌（`rotateView`）。冇卡 = null（用原本左上排法）
 */
export const useNowCard = (layout: StageLayout, view: HomeView): NowCardInfo | null => {
    const nowCard = hasNowCard(layout) ? layout.nowCard : null;
    const phase = useCardPhase(nowCard ? modeOf(view) : 'off');
    const shown = nowCard && phase ? rotateView(view) : null;
    return nowCard && phase && shown ? { layout: nowCard, view: shown, phase } : null;
};
