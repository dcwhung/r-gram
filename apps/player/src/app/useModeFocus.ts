/*
 * 轉舞台（直度、Duo 闔上・直 ⇄ 打開・直 ⇄ 打開・橫 ⇄「請打直」；B-167、review S-869，T-095、T-166c、T-167g）：去／離開
 * Duo 打開・橫或者打開・直成個場景重建，有 focus 嘅掣被拆走（手機同闔上・直共用 HomeScene，只換版面表，唔重建）；「請打直」只係將舞台變 inert，瀏覽器將 focus 搬走（W-160）。兩樣都令 focus 跌去 body。
 * 電腦拉闊、拉窄視窗嘅鍵盤用戶會遇到（WCAG 2.4.3）。
 * 記住最後 focus 嗰粒掣同佢嘅名（aria-label）、icon（data-icon）、零件（data-part）；轉完舞台 focus 喺 body：
 * 舊掣仲喺度又用得返（「請打直」拎走咗）就 focus 返佢，否則 focus 新舞台入面對應嗰粒，搵唔到就第一粒 Tab 到嘅。
 * 「請打直」蓋住時唔郁，等返轉返嚟先交。用戶自己㩒空白位放走 focus 就唔記（S-893），轉舞台唔會搶返。
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { isButtonNow } from '../components/focusTrap';
import type { StageMode } from '../stage/deviceClass';
import { usePhoneLandscape } from '../stage/usePhoneLandscape';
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

/**
 * 掣放走 focus 之後（focusout 排嘅 microtask）：仲喺度、用得、focus 去咗 body = 用戶自己放走（S-893）。
 * 被拆走（唔喺度）或者「請打直」蓋住（inert）唔算
 */
const releasedByUser = (element: Element): boolean =>
    element.isConnected && isButtonNow(element) && focusDropped();

/** 記住最後 focus 嘅掣（document 嘅 focusin，連 SVG 掣）；用戶自己放走就清返 */
const useLastFocus = () => {
    const last = useRef<LastFocus | null>(null);
    useEffect(() => {
        const onFocusIn = ({ target }: FocusEvent) => {
            if (target instanceof Element)
                last.current = { element: target, identity: identityOf(target) };
        };
        const onFocusOut = ({ target }: FocusEvent) => {
            queueMicrotask(() => {
                const lost = last.current;
                if (lost?.element === target && releasedByUser(lost.element)) last.current = null;
            });
        };
        document.addEventListener('focusin', onFocusIn);
        document.addEventListener('focusout', onFocusOut);
        return () => {
            document.removeEventListener('focusin', onFocusIn);
            document.removeEventListener('focusout', onFocusOut);
        };
    }, []);
    return last;
};

/** 交 focus 去邊：舊掣仲喺度又用得返（W-160）就佢，否則新舞台對應嗰粒 */
const targetOf = (lost: LastFocus): Element | undefined =>
    lost.element.isConnected && isButtonNow(lost.element)
        ? lost.element
        : equivalentOf(lost.identity);

/** 舞台一轉（`mode` 變），跌咗去 body 嘅 focus 交返同一粒掣（或者新舞台入面對應嗰粒） */
export const useModeFocus = (mode: StageMode): void => {
    const last = useLastFocus();
    const shown = useRef(mode);
    useLayoutEffect(() => {
        if (shown.current === mode) return;
        shown.current = mode;
        const lost = last.current;
        if (!lost || !focusDropped()) return;
        (targetOf(lost) as SVGElement | HTMLElement | undefined)?.focus({ preventScroll: true });
    }, [mode, last]);
};

/**
 * App 畫得出嘅舞台：HomeView `square` 未接入 App（T-093g），照舊畫（T-093a）：出「請打直」（`covered`）= `rotate`，
 * 其他 = 直度；咁「請打直」拎走時 focus 照交返（W-174、W-160）。T-093g 接入時連呢個一齊拎走
 */
const shownStage = (mode: StageMode, covered: boolean): StageMode => {
    if (mode !== 'square') return mode;
    return covered ? 'rotate' : 'portrait';
};

/**
 * 用邊個舞台（useStageMode），轉舞台時 focus 跟住過去（App 用）。直度、闔上・直、打開・直、打開・橫、「請打直」
 * 各自係一個舞台（T-167g 拎走打開・直嘅摺疊，B-174 ②）
 */
export const useFocusedStageMode = (): StageMode => {
    const mode = shownStage(useStageMode(), usePhoneLandscape());
    useModeFocus(mode);
    return mode;
};
