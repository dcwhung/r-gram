import { useSyncExternalStore } from 'react';
import {
    COARSE_POINTER_QUERY,
    DESK_POINTER_QUERY,
    isDesk,
    stageMode,
    type StageMode,
    type ViewportInfo,
} from './deviceClass';
import { listenViewport } from './viewportEvents';
import { readViewportSize } from './viewportHeight';

type PointerQuery = Partial<EventTarget> & { matches: boolean };

/** 舊瀏覽器（同 jsdom）可能冇 matchMedia，或者回嘅結果冇 addEventListener */
const pointerQuery = (query: string): PointerQuery | undefined =>
    typeof window.matchMedia === 'function' ? window.matchMedia(query) : undefined;

/** 主要輸入：手指（「請打直」）同滑鼠／觸控板（電腦機身，CR-033） */
const POINTER_QUERIES = [COARSE_POINTER_QUERY, DESK_POINTER_QUERY];

/** 轉機、視窗大細、主要輸入改變都通知 */
export const subscribeViewport = (onChange: () => void) => {
    const queries = POINTER_QUERIES.map(pointerQuery);
    const stopViewport = listenViewport(onChange);
    queries.forEach((query) => query?.addEventListener?.('change', onChange));
    return () => {
        stopViewport();
        queries.forEach((query) => query?.removeEventListener?.('change', onChange));
    };
};

/** 而家嘅 viewport（同舞台縮放同一個來源，B-166 ②）同主要輸入 */
export const currentViewport = (): ViewportInfo => ({
    ...readViewportSize(),
    coarsePointer: pointerQuery(COARSE_POINTER_QUERY)?.matches ?? false,
    finePointer: pointerQuery(DESK_POINTER_QUERY)?.matches ?? false,
});

const snapshot = (): StageMode => stageMode(currentViewport());

/** 用邊個舞台（直度、Duo 打開・橫、「請打直」；CR-030 T-091a）：跟住轉機、視窗大細同主要輸入 */
export const useStageMode = (): StageMode => useSyncExternalStore(subscribeViewport, snapshot);

const deskSnapshot = (): boolean => isDesk(currentViewport());

/** 畫唔畫電腦機身（CR-033 D243）：同 useStageMode 一樣跟住視窗大細同主要輸入，唔使重新載入 */
export const useDeskFrame = (): boolean => useSyncExternalStore(subscribeViewport, deskSnapshot);
