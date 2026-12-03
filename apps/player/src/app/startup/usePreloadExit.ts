import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { MOTION } from '../../config/motion';
import { durationFor } from '../../utils/motion';

/** Preload 畫面：顯示中 → 淡出中（主頁已經喺下面）→ 拆走 */
export type PreloadExit = 'shown' | 'leaving' | 'gone';

const { preloadStepMs, preloadHoldMs, flagFadeMs } = MOTION.scene;

/** 由而家計幾耐之後開始淡出：等最後一步（由載入完嗰刻計）行完，再停一停 */
const exitDelay = (readyAt: number): number =>
    durationFor(Math.max(0, readyAt + preloadStepMs - Date.now()) + preloadHoldMs);

/**
 * 載入完之後點樣離開 Preload（Functional Spec US-001「成塊旗淡出，露出主頁」；設計稿 v16 時間線）：
 * 等進度線行完最後一步再停一停 → 叫 `onLeave()`（場景變主頁）同開始淡出 → 淡出完拆走 Preload。
 * T-137：進度線（CSS 過場）仲郁緊（`barMoving`，見 useBarMotion）就再等，佢停咗先停一停、淡出；
 * 冇落後就同 T-114 嘅時間線一樣。減少動態效果：全部 0 毫秒（即時，只係等計時器）。
 */
export const usePreloadExit = (
    ready: boolean,
    barMoving: boolean,
    onLeave: () => void,
): PreloadExit => {
    const [exit, setExit] = useState<PreloadExit>('shown');
    const leave = useEffectEvent(onLeave);
    const readyAt = useRef<number | null>(null);
    const fadeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(fadeTimer.current), []);
    useEffect(() => {
        if (ready) readyAt.current ??= Date.now();
        if (readyAt.current === null || barMoving || exit !== 'shown') return undefined;
        const holdTimer = setTimeout(() => {
            leave();
            setExit('leaving');
            fadeTimer.current = setTimeout(() => setExit('gone'), durationFor(flagFadeMs));
        }, exitDelay(readyAt.current));
        return () => clearTimeout(holdTimer);
    }, [ready, barMoving, exit]);
    return exit;
};
