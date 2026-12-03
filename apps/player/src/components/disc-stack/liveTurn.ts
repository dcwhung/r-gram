/*
 * 擰緊旋鈕時碟疊嘅小數位置（設計稿第 22 版補三 stackPos）：旋鈕（經 DialControls）寫、碟疊讀；冇擰 = null（碟疊跟而家隻碟）。
 * 一個細外部 store（useSyncExternalStore）：每次手指郁淨係碟疊 re-render，唔使成部唱片機 re-render。
 */
import { useSyncExternalStore } from 'react';

export interface LiveTurn {
    read: () => number | null;
    write: (position: number | null) => void;
    subscribe: (listener: () => void) => () => void;
}

export const createLiveTurn = (): LiveTurn => {
    let position: number | null = null;
    const listeners = new Set<() => void>();
    return {
        read: () => position,
        write: (next) => {
            if (next === position) return;
            position = next;
            listeners.forEach((listener) => listener());
        },
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
};

const NO_SUBSCRIPTION = () => () => undefined;
const NOT_TURNING = () => null;

/** 而家擰緊嘅碟疊位置；冇 store（測試、未接）或者冇擰 = null */
export const useLiveTurn = (live: LiveTurn | undefined): number | null =>
    useSyncExternalStore(live?.subscribe ?? NO_SUBSCRIPTION, live?.read ?? NOT_TURNING);
