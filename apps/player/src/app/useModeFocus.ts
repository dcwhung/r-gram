/*
 * 轉舞台（直度 ⇄ Duo 打開・橫 ⇄「請打直」；B-167、review S-869，T-095）：成個場景重建，有 focus 嘅掣被拆走，
 * focus 跌去 body。電腦拉闊、拉窄視窗嘅鍵盤用戶會遇到（WCAG 2.4.3）。
 * 記住最後 focus 嗰粒掣嘅名（aria-label）、icon（data-icon）同零件（data-part）；轉完舞台佢唔喺度、focus 喺 body，
 * 就 focus 新舞台入面對應嗰粒，搵唔到就第一粒 Tab 到嘅。「請打直」蓋住（inert）時唔郁，等返轉返嚟先交。
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { isButtonNow } from '../components/focusTrap';
import type { StageMode } from '../stage/deviceClass';
import { useStageMode } from '../stage/useStageMode';

/** Tab 停得到嘅位（同 focusTrap 一樣） */
const TAB_STOPS = '[tabindex="0"]';

/** 新舞台入面認返同一粒掣嘅屬性，前面嘅先 */
const IDENTITY_ATTRIBUTES = ['aria-label', 'data-icon', 'data-part'] as const;

interface LastFocus {
    element: Element;
    identity: (string | null)[];
}

const identityOf = (element: Element): (string | null)[] =>
    IDENTITY_ATTRIBUTES.map((name) => element.getAttribute(name));

/** 讀屏同鍵盤而家用得到嘅 Tab 位 */
const reachableStops = (): SVGElement[] =>
    [...document.querySelectorAll<SVGElement>(TAB_STOPS)].filter(isButtonNow);

/** 新舞台入面對應嘅掣：逐個屬性比；都唔中就第一個 Tab 位 */
const equivalentOf = (identity: (string | null)[]): SVGElement | undefined => {
    const stops = reachableStops();
    for (const [index, name] of IDENTITY_ATTRIBUTES.entries()) {
        const value = identity[index];
        const match = value ? stops.find((stop) => stop.getAttribute(name) === value) : undefined;
        if (match) return match;
    }
    return stops[0];
};

/** focus 冇人接（被拆走之後 body，或者乜都冇） */
const focusDropped = (): boolean =>
    document.activeElement === null || document.activeElement === document.body;

/** 記住最後 focus 嘅掣（document 嘅 focusin，連 SVG 掣） */
const useLastFocus = () => {
    const last = useRef<LastFocus | null>(null);
    useEffect(() => {
        const onFocusIn = ({ target }: FocusEvent) => {
            if (target instanceof Element)
                last.current = { element: target, identity: identityOf(target) };
        };
        document.addEventListener('focusin', onFocusIn);
        return () => document.removeEventListener('focusin', onFocusIn);
    }, []);
    return last;
};

/** 舞台一轉（`mode` 變），被拆走嘅 focus 交去新舞台入面同一粒掣 */
export const useModeFocus = (mode: StageMode): void => {
    const last = useLastFocus();
    const shown = useRef(mode);
    useLayoutEffect(() => {
        if (shown.current === mode) return;
        shown.current = mode;
        const lost = last.current;
        if (!lost || lost.element.isConnected || !focusDropped()) return;
        equivalentOf(lost.identity)?.focus({ preventScroll: true });
    }, [mode, last]);
};

/** 用邊個舞台（useStageMode），轉舞台時 focus 跟住過去（App 用） */
export const useFocusedStageMode = (): StageMode => {
    const mode = useStageMode();
    useModeFocus(mode);
    return mode;
};
