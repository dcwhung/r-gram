import { PHONE_LAYOUT } from '../stage/layouts';
import { swipePassed, swipeProgress, swipeStarted, swipeStep } from './discSwipe';

const { skip } = PHONE_LAYOUT;

/* T-140（CR-018 D162；設計稿第 24 版 SWIPE 同撥嘅 pointer 處理） */
describe('disc swipe thresholds', () => {
    // 郁唔夠 startPx = 輕㩒（照舊開弧線歌單）
    it('should count a move of startPx or more as a swipe', () => {
        expect(swipeStarted(9, skip)).toBe(false);
        expect(swipeStarted(-9, skip)).toBe(false);
        expect(swipeStarted(10, skip)).toBe(true);
        expect(swipeStarted(-11, skip)).toBe(true);
    });

    it('should go to the next track upwards and the previous one downwards', () => {
        expect(swipeStep(-20)).toBe(1);
        expect(swipeStep(20)).toBe(-1);
    });

    it('should reach the threshold row at distancePx', () => {
        expect(swipeProgress(-28, skip)).toBeCloseTo(0.5, 10);
        expect(swipeProgress(56, skip)).toBe(1);
        expect(swipeProgress(-120, skip)).toBe(1);
    });

    it.each([
        ['a long swipe', 56, 1000, true],
        ['a slow short swipe', 55, 1000, false],
        ['a fast flick of 30 px in 40 ms', -30, 40, true],
        ['a fast flick too short (< 24 px)', 20, 10, false],
        ['a flick just slower than 0.5 px/ms', 30, 61, false],
    ])('should decide %s', (_case, dy, ms, passed) => {
        expect(swipePassed(dy, ms, skip)).toBe(passed);
    });
});
