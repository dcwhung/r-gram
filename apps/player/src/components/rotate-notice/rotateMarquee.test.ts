import { MOTION } from '../../config/motion';
import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';
import { marqueeTiming } from './rotateMarquee';

const { rotateMarqueePxPerSec } = MOTION.loop;
const MS_PER_SECOND = 1000;

describe('marqueeTiming', () => {
    it('should move by one copy of the title plus the gap so the loop is seamless', () => {
        expect(marqueeTiming(500).shift).toBe(-(500 + L.titleMarqueeGap));
    });

    it('should take longer for a longer title at a constant speed', () => {
        const { ms } = marqueeTiming(500);
        expect(ms).toBeCloseTo(
            ((500 + L.titleMarqueeGap) / rotateMarqueePxPerSec) * MS_PER_SECOND,
            5,
        );
        expect(marqueeTiming(800).ms).toBeGreaterThan(ms);
    });
});
