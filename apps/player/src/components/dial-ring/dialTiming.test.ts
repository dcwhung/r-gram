import { MOTION } from '../../config/motion';
import { dialKeyDelayMs } from './dialTiming';

const { discChangeMs, dialKeyMs, dialKeyOpenStepMs } = MOTION.scene;

/* 打開時字母順時針逐個彈出；收返唔逐個遲（T-132，設計稿第 22 版補四，見 dialRing.css） */
describe('dialKeyDelayMs', () => {
    it('should open the first letter at once and the later ones after it', () => {
        expect(dialKeyDelayMs(0, 22)).toBe(0);
        expect(dialKeyDelayMs(20, 22)).toBeGreaterThan(dialKeyDelayMs(1, 22));
    });

    // Technical Spec CR-003：打開嘅總時間固定 0.5 秒，每格最多遲 14ms
    it.each([4, 9, 18, 22, 30])(
        'should finish opening within the disc-change time for %d positions',
        (positions) => {
            const lastKey = positions - 2;
            expect(dialKeyDelayMs(lastKey, positions) + dialKeyMs).toBeLessThanOrEqual(
                discChangeMs,
            );
            expect(dialKeyDelayMs(1, positions)).toBeLessThanOrEqual(dialKeyOpenStepMs);
        },
    );

    // 設計稿第 18 版：22 格時頭尾字母打開相差約 238ms
    it('should spread 22 positions like mockup version 18', () => {
        expect(dialKeyDelayMs(20, 22)).toBeCloseTo(240, 0);
    });

    it('should not stagger when there is one album or none', () => {
        expect(dialKeyDelayMs(0, 2)).toBe(0);
        expect(dialKeyDelayMs(0, 1)).toBe(0);
    });
});
