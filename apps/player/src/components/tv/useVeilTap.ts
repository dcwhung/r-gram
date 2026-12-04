/*
 * 㩒電視以外（周圍嘅模糊薄紗、機身以外嘅空畫布）= ■（U-34 用戶決定）：熄機、收埋，同 ■、Esc 同一條路。
 * 㩒落同放手都要喺電視以外先算：扭旋鈕扭到出面放手、喺薄紗㩒落拖入電視放手都唔收。熄機期間唔理。
 */
import { type PointerEvent, useRef } from 'react';

/** 電視機身（Tv.tsx 嘅 `<g data-part="tv-set">`）：入面任何嘢都唔算外面 */
const TV_SET = '[data-part="tv-set"]';
const MAIN_BUTTON = 0;

const outsideSet = (target: EventTarget): boolean =>
    !(target instanceof Element) || target.closest(TV_SET) === null;

export const useVeilTap = (locked: boolean, onStop: () => void) => {
    // 喺外面㩒落嗰隻手指（冇 = 冇）
    const pressed = useRef<number | null>(null);
    return {
        onPointerDown: (event: PointerEvent) => {
            const outside = event.button === MAIN_BUTTON && outsideSet(event.target);
            pressed.current = outside ? event.pointerId : null;
        },
        onPointerUp: (event: PointerEvent) => {
            const fromOutside = pressed.current === event.pointerId;
            pressed.current = null;
            if (fromOutside && !locked && outsideSet(event.target)) onStop();
        },
        onPointerCancel: () => {
            pressed.current = null;
        },
    };
};
