/*
 * 㩒電視以外（周圍嘅模糊薄紗、機身以外嘅空畫布）= ■（U-34 用戶決定）：熄機、收埋，同 ■、Esc 同一條路。
 * 㩒落、放手同跟住嗰下 click 都要喺電視以外先算：扭旋鈕扭到出面放手、喺薄紗㩒落拖入電視放手都唔收。
 * 喺 click 先熄（W-091），同 ■ 一樣：click 由電視自己食咗。若果喺 pointerup 熄，減少動態效果時電視即刻
 * unmount，觸控嘅 click 喺放手之後先 hit test，會㩒中背後嘅唱片機。
 * 唔算㩒：熄機期間、郁過 `slopPx`（掃一下）、電視啱啱出咗未夠 `tvVeilArmMs`（連㩒兩下觀看 MV）。
 */
import { type PointerEvent, useEffect, useRef } from 'react';
import { MOTION } from '../../config/motion';
import { MAIN_BUTTON, movedBeyond, pointOf } from '../../utils/pointer';

/** 電視機身（Tv.tsx 嘅 `<g data-part="tv-set">`）：入面任何嘢都唔算外面 */
const TV_SET = '[data-part="tv-set"]';

const outsideSet = (target: EventTarget): boolean =>
    !(target instanceof Element) || target.closest(TV_SET) === null;

/** 喺外面㩒落嗰隻手指同位置（CSS px） */
interface Press {
    pointerId: number;
    x: number;
    y: number;
}

export interface VeilTapOptions {
    /** 熄機中：唔理 */
    locked: boolean;
    /** 郁過幾多 CSS px 就當掃，唔當㩒 */
    slopPx: number;
    onStop: () => void;
}

/** 電視出咗夠 `tvVeilArmMs` 未 */
const useArmed = () => {
    const armed = useRef(false);
    useEffect(() => {
        const timer = setTimeout(() => {
            armed.current = true;
        }, MOTION.input.tvVeilArmMs);
        return () => clearTimeout(timer);
    }, []);
    return armed;
};

/** 同一隻手指、冇郁過 `slopPx`、喺外面放手 */
const isTap = (press: Press | null, event: PointerEvent, slopPx: number): boolean =>
    press !== null &&
    press.pointerId === event.pointerId &&
    !movedBeyond(press, pointOf(event), slopPx) &&
    outsideSet(event.target);

export const useVeilTap = ({ locked, slopPx, onStop }: VeilTapOptions) => {
    const armed = useArmed();
    const pressed = useRef<Press | null>(null);
    // 喺外面㩒落兼放手：等跟住嗰下 click 先熄
    const tapped = useRef(false);
    return {
        onPointerDown: (event: PointerEvent) => {
            tapped.current = false;
            const outside =
                armed.current && event.button === MAIN_BUTTON && outsideSet(event.target);
            pressed.current = outside
                ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
                : null;
        },
        onPointerUp: (event: PointerEvent) => {
            tapped.current = isTap(pressed.current, event, slopPx);
            pressed.current = null;
        },
        onPointerCancel: () => {
            pressed.current = null;
            tapped.current = false;
        },
        onClick: (event: { target: EventTarget }) => {
            const fire = tapped.current && !locked && outsideSet(event.target);
            tapped.current = false;
            if (fire) onStop();
        },
    };
};
