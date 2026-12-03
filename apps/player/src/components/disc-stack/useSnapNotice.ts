/*
 * 擰緊旋鈕之後鬆手（W-081）：碟疊由跟手指（冇過場）變返沿弧線吸附（有過場）嗰一刻話一次畀壓碟層知（onSnap），
 * 等 T-119 嘅「碟停定」照等嗰次過場（transitionend）或者後備計時。冇擰過唔會話。
 */
import { useEffect, useRef } from 'react';

export const useSnapNotice = (live: number | null, onSnap: (() => void) | undefined): void => {
    const wasLive = useRef(false);
    useEffect(() => {
        if (wasLive.current && live === null) onSnap?.();
        wasLive.current = live !== null;
    }, [live, onSnap]);
};
