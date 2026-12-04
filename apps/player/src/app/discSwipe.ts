/*
 * 碟面上下撥嘅判斷（純函數；T-140；Functional Spec D162；設計稿第 24 版 SWIPE 同撥嘅 pointer 處理）。
 * dy = 手指由按落去郁咗幾多 CSS px（負 = 向上）。
 */
import type { SkipStep } from '../playback/skipTarget';
import type { SkipLayout } from '../stage/layouts';

/** 郁過 startPx 先當撥；之前放手 = 輕㩒（照舊開弧線歌單） */
export const swipeStarted = (dy: number, skip: SkipLayout): boolean => Math.abs(dy) >= skip.startPx;

/** 向上撥 = 下一首（1）；向下撥 = 上一首或者重頭播起（−1） */
export const swipeStep = (dy: number): SkipStep => (dy < 0 ? 1 : -1);

/** 撥嘅程度：0 = 啱啱開始，1 = 過咗門檻（行咗一行） */
export const swipeProgress = (dy: number, skip: SkipLayout): number =>
    Math.min(1, Math.abs(dy) / skip.distancePx);

/** 放手時換唔換：撥過 distancePx，或者夠快兼郁過 minVelocityPx（快撥） */
export const swipePassed = (dy: number, elapsedMs: number, skip: SkipLayout): boolean => {
    const distance = Math.abs(dy);
    const speed = distance / Math.max(1, elapsedMs);
    return (
        distance >= skip.distancePx ||
        (speed >= skip.velocityPxPerMs && distance >= skip.minVelocityPx)
    );
};
