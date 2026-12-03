import { type RefObject, useEffect, useEffectEvent } from 'react';
import { MOTION } from '../../config/motion';

/** 最多等進度線幾耐（兩步）：過場永遠唔完（例如瀏覽器暫停咗動畫）都唔會卡住 Preload */
const MAX_WAIT_STEPS = 2;
export const BAR_WAIT_MAX_MS = MOTION.scene.preloadStepMs * MAX_WAIT_STEPS;

/** 而家喺元素上面行緊嘅動畫（CSS 過場）；冇 Web Animations（舊瀏覽器、jsdom）= 冇 */
const runningOn = (element: Element | null): Animation[] =>
    element && typeof element.getAnimations === 'function' ? element.getAnimations() : [];

/** 等晒啲動畫完（完成或者被取代都算），最多等 BAR_WAIT_MAX_MS */
const settled = (animations: Animation[]): Promise<unknown> =>
    Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, BAR_WAIT_MAX_MS)),
    ]);

/**
 * 進度線嘅填色仲郁緊未（T-137）：每次進度變，睇下 `stroke-dashoffset` 嘅 CSS 過場行緊未，
 * 行緊 → `onMoving(true)`，行完 → `onMoving(false)`。Preload 用佢等進度線真係行到盡頭先淡出
 *（手機忙嗰陣過場可能慢過計時器）。減少動態效果冇過場，即刻係停咗。
 */
export const useBarMotion = (
    ref: RefObject<Element | null>,
    progress: number,
    onMoving: (moving: boolean) => void,
): void => {
    const report = useEffectEvent(onMoving);
    useEffect(() => {
        // getAnimations() 會先計好樣式：啱啱改咗嘅 offset 嘅過場呢度已經有
        const animations = runningOn(ref.current);
        report(animations.length > 0);
        if (animations.length === 0) return undefined;
        let live = true;
        void settled(animations).then(() => {
            if (live) report(false);
        });
        return () => {
            live = false;
        };
    }, [ref, progress]);
};
