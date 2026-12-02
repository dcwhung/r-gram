/*
 * 收埋嘅掣交出 focus（S-317）：♥ 收埋（冇 ♥ 碟，D141）嗰陣 focus 喺佢入面，就交畀 `to`（旋鈕），
 * 唔好留喺一個讀屏睇唔到、Tab 唔到嘅元素。focus 唔喺佢度就唔郁。
 */
import { type RefObject, useEffect, useRef } from 'react';

export const useFocusHandoff = <T extends Element>(
    shown: boolean,
    to: RefObject<SVGElement | null> | undefined,
): RefObject<T | null> => {
    const from = useRef<T>(null);
    useEffect(() => {
        if (shown || !from.current?.contains(document.activeElement)) return;
        to?.current?.focus();
    }, [shown, to]);
    return from;
};
