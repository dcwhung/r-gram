/*
 * 字母盤開住時㩒外面（Functional Spec D132；設計稿第 21 版補一；Technical Spec「CR-012 → 旋鈕」「按字母盤以外」）：
 * 只收字母盤，呢一下唔觸發其他嘢（碟面、細掣、壓碟、細唱片機、心形、版本掣……）。
 * 「以外」唔包旋鈕同字母盤圈（CR-013 D140：圈喺旋鈕入面，DIAL_PARTS_SELECTOR 認得）。
 * 喺 document 嘅 capture 階段截住：pointerdown（連 preventDefault：唔搶 focus、冇滑鼠相容事件）、
 * 同一隻手指嘅 pointerup，同跟住嚟嗰下 click（觸控同滑鼠 preventDefault 咗都照有 click）。
 * 下一次 pointerdown（或者按鍵）重新判斷，所以 click 冇嚟都唔會截錯之後嘅嘢。
 * 擰緊旋鈕時另一隻手指㩒外面：照截，但唔收（手勢照擰）。
 * listener 一直掛住（唔跟 open 變）：收咗字母盤之後嗰下 click 都要截到。
 */
import { useEffect } from 'react';
import { useLatest } from '../../hooks/useLatest';
import { DIAL_PARTS_SELECTOR } from './dialParts';

export interface OutsideTap {
    /** 字母盤開住未 */
    isOpen: () => boolean;
    /** 旋鈕擰緊（另一隻手指） */
    isTurning: () => boolean;
    /** 收字母盤（留喺指住嗰隻碟） */
    onOutside: () => void;
}

const insideDial = (target: EventTarget | null): boolean =>
    target instanceof Element && target.closest(DIAL_PARTS_SELECTOR) !== null;

const swallow = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
};

/** 截緊嘅手指同之後嗰下 click */
interface Swallowing {
    pointerId: number | null;
    click: boolean;
}

/** document 上面嘅 capture listener（`useOutsideTap` 掛、拎走） */
const listenersFor = (latest: { current: OutsideTap }, state: Swallowing) => ({
    pointerdown: (event: PointerEvent) => {
        Object.assign(state, { pointerId: null, click: false });
        const tap = latest.current;
        if (!tap.isOpen() || insideDial(event.target)) return;
        swallow(event);
        Object.assign(state, { pointerId: event.pointerId, click: true });
        if (!tap.isTurning()) tap.onOutside();
    },
    pointerup: (event: PointerEvent) => {
        if (event.pointerId !== state.pointerId) return;
        state.pointerId = null;
        swallow(event);
    },
    click: (event: MouseEvent) => {
        if (!state.click) return;
        state.click = false;
        swallow(event);
    },
    keydown: () => {
        state.click = false;
    },
});

export const useOutsideTap = (tap: OutsideTap) => {
    const latest = useLatest(tap);
    useEffect(() => {
        const listeners = Object.entries(listenersFor(latest, { pointerId: null, click: false }));
        listeners.forEach(([type, listener]) =>
            document.addEventListener(type, listener as EventListener, true),
        );
        return () =>
            listeners.forEach(([type, listener]) =>
                document.removeEventListener(type, listener as EventListener, true),
            );
    }, [latest]);
};
