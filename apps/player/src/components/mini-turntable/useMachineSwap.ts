import { useEffect, useState } from 'react';
import { MOTION } from '../../config/motion';
import { durationFor } from '../../utils/motion';
import { useSwapInstant } from '../tonearm/useSwapInstant';

/** 大唱片機 ↔ 細唱片機嘅過場（D142）：冇郁、去（縮細）、返（放大） */
export const SWAP_PHASE = {
    STILL: 'still',
    SHRINKING: 'shrinking',
    GROWING: 'growing',
} as const;

export type SwapPhase = (typeof SWAP_PHASE)[keyof typeof SWAP_PHASE];

export interface MachineSwap {
    phase: SwapPhase;
    /** 返去時字母盤收埋（㩒細唱片機）：真嘅唱片機放大返正中（碟即時到位），手上隻碟由替身滑走 */
    closed: boolean;
    /** 字母盤收埋返去時手上嗰隻碟（滑返碟疊嘅替身）；冇 = null */
    heldAlbumId: string | null;
}

/** 畀畫面用：連「真嘅轉盤同細唱片機即時出現／消失」 */
export interface SwapState extends MachineSwap {
    instant: boolean;
}

/** 返去而字母盤收埋（㩒細唱片機）：真嘅唱片機（轉盤、碟、壓碟）由細唱片機位置放大返正中，碟即時到位 */
export const growsInPlace = ({ phase, closed }: MachineSwap): boolean =>
    phase === SWAP_PHASE.GROWING && closed;

/** 用唱片機替身做過場（去細唱片機；字母盤開住轉返載入嘅碟）：替身嘅方向；冇 = null */
export const standInPhase = (swap: MachineSwap): Exclude<SwapPhase, 'still'> | null =>
    swap.phase === SWAP_PHASE.STILL || growsInPlace(swap) ? null : swap.phase;

interface SwapMemory extends MachineSwap {
    holding: boolean;
    /** 載入嘅碟：換咗（入機播、放低）就唔係去或者返 */
    loaded: string | null;
    /** 最後顯示嘅碟（拎住時跟住旋鈕變；返去時就係手上嗰隻） */
    shown: string | null;
    /** 每次開始一段過場加一：計時跟佢，唔跟中途換碟 */
    run: number;
}

const STILL = { phase: SWAP_PHASE.STILL, closed: false, heldAlbumId: null } as const;

/** 冇過場（例如測試、冇接 useMachineSwap 嘅地方） */
export const NO_SWAP: SwapState = { ...STILL, instant: false };

interface Inputs {
    holding: boolean;
    dialOpen: boolean;
    shown: string | null;
    loaded: string | null;
}

/**
 * 拎住開始或者完咗：同一隻載入嘅碟先係去細唱片機或者返去（入機播、放低隻碟唔係）。
 * 減少動態效果：即時，唔開始
 */
const nextSwap = (state: SwapMemory, { holding, dialOpen, shown, loaded }: Inputs): SwapMemory => {
    const sameDisc = loaded !== null && loaded === state.loaded;
    if (!sameDisc || durationFor(MOTION.scene.miniReturnMs) === 0) {
        return { ...state, ...STILL, holding, shown, loaded };
    }
    const base = { holding, shown, loaded, run: state.run + 1 };
    if (holding) return { ...base, ...STILL, phase: SWAP_PHASE.SHRINKING };
    const closed = !dialOpen;
    return { ...base, phase: SWAP_PHASE.GROWING, closed, heldAlbumId: closed ? state.shown : null };
};

/** 過場時長到咗就停（只停自己嗰段：中途轉咗向就係新一段） */
const useSwapEnd = (
    state: SwapMemory,
    setState: (update: (latest: SwapMemory) => SwapMemory) => void,
) => {
    const { run, phase } = state;
    useEffect(() => {
        if (phase === SWAP_PHASE.STILL) return undefined;
        const timer = setTimeout(
            () => setState((latest) => (latest.run === run ? { ...latest, ...STILL } : latest)),
            durationFor(MOTION.scene.miniReturnMs),
        );
        return () => clearTimeout(timer);
    }, [run, phase, setState]);
};

/**
 * 大唱片機 ↔ 細唱片機嘅過場（T-127；Functional Spec D142；設計稿第 22 版補一 startGoingMini()、returnToMachine()）：
 * 開始拎住另一隻碟 = 唱片機替身縮去細唱片機（shrinking）；放低 = 倒轉放大返正中（growing），各 miniReturnMs。
 * 第一次 render 唔算；中途轉向即刻由新方向開始。`instant`：過場期間同完咗之後兩格，真嘅轉盤同細唱片機即時
 * 出現／消失（由替身代替；設計稿 data-going、data-returning="prep"）
 */
export const useMachineSwap = (
    holding: boolean,
    dialOpen: boolean,
    shownAlbumId: string | null,
    loadedAlbumId: string | null,
): SwapState => {
    const [state, setState] = useState<SwapMemory>({
        ...STILL,
        holding,
        shown: shownAlbumId,
        loaded: loadedAlbumId,
        run: 0,
    });
    const inputs = { holding, dialOpen, shown: shownAlbumId, loaded: loadedAlbumId };
    // React「render 期間調整 state」：同一次 commit 已經用到新值
    if (state.holding !== holding) setState(nextSwap(state, inputs));
    else if (state.shown !== shownAlbumId || state.loaded !== loadedAlbumId) {
        setState({ ...state, shown: shownAlbumId, loaded: loadedAlbumId });
    }
    useSwapEnd(state, setState);
    const settling = useSwapInstant(`${state.run}:${state.phase}`);
    const { phase, closed, heldAlbumId } = state;
    return { phase, closed, heldAlbumId, instant: phase !== SWAP_PHASE.STILL || settling };
};
