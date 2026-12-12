import { useSyncExternalStore } from 'react';
import { COARSE_POINTER_QUERY, stageMode, type StageMode, type ViewportInfo } from './deviceClass';
import { listenViewport } from './viewportEvents';
import { readViewportSize } from './viewportHeight';

/** 舊瀏覽器（同 jsdom）可能冇 matchMedia，或者回嘅結果冇 addEventListener */
const pointerQuery = (): (Partial<EventTarget> & { matches: boolean }) | undefined =>
    typeof window.matchMedia === 'function' ? window.matchMedia(COARSE_POINTER_QUERY) : undefined;

/** 轉機、視窗大細、主要輸入改變都通知 */
export const subscribeViewport = (onChange: () => void) => {
    const query = pointerQuery();
    const stopViewport = listenViewport(onChange);
    query?.addEventListener?.('change', onChange);
    return () => {
        stopViewport();
        query?.removeEventListener?.('change', onChange);
    };
};

/** 而家嘅 viewport（同舞台縮放同一個來源，B-166 ②）同主要輸入 */
export const currentViewport = (): ViewportInfo => ({
    ...readViewportSize(),
    coarsePointer: pointerQuery()?.matches ?? false,
});

const snapshot = (): StageMode => stageMode(currentViewport());

/** 用邊個舞台（直度、Duo 打開・橫、「請打直」；CR-030 T-091a）：跟住轉機、視窗大細同主要輸入 */
export const useStageMode = (): StageMode => useSyncExternalStore(subscribeViewport, snapshot);
