import { type RefObject, useEffect, useRef } from 'react';

/** 最新嘅值：計時器、document listener 嘅 callback 喺之前嗰次 render 砌，要讀最新嘅 props */
export const useLatest = <T>(value: T): RefObject<T> => {
    const latest = useRef(value);
    useEffect(() => {
        latest.current = value;
    });
    return latest;
};
