/*
 * viewport 大細改變嘅事件（A-015）：舞台縮放（useStageFit）同「請打直」（usePhoneLandscape）共用。
 */

/** 視窗大細或者轉機 */
export const VIEWPORT_EVENTS = ['resize', 'orientationchange'] as const;

/** 聽 viewport 改變；回傳拆走 listener 嘅函數 */
export const listenViewport = (onChange: () => void): (() => void) => {
    VIEWPORT_EVENTS.forEach((name) => window.addEventListener(name, onChange));
    return () => VIEWPORT_EVENTS.forEach((name) => window.removeEventListener(name, onChange));
};
