/*
 * 「最新嘅值」（A-010）：計時器、document listener、memo 咗嘅子元件嘅 callback 喺之前嗰次 render 砌，
 * 要讀最新嘅 props。原本 `components/knob/useLatest`（ref）同 `components/arc-list/useStable`
 *（穩定 callback）各寫一次；而家同一個 ref，`useStable` 只係包多層。
 */
import { type RefObject, useCallback, useEffect, useRef } from 'react';

/** 最新嘅值（ref）：每次 render 之後更新 */
export const useLatest = <T>(value: T): RefObject<T> => {
    const latest = useRef(value);
    useEffect(() => {
        latest.current = value;
    });
    return latest;
};

/** 外面嘅 callback 每次 render 都係新嘅：包一層穩定嘅，行（memo）唔使跟住 re-render */
export const useStable = <A extends unknown[]>(callback: (...args: A) => void) => {
    const latest = useLatest(callback);
    return useCallback((...args: A) => latest.current(...args), [latest]);
};
