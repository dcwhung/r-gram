import { PHONE_LAYOUT } from './phone';
import { ROTATE_NOTICE_LAYOUT as L } from './rotateNotice';

const discRight = L.centre.x + PHONE_LAYOUT.disc.r * L.machineScale;

describe('ROTATE_NOTICE_LAYOUT', () => {
    // 用戶 2026-12-09：左右中間太闊，唱片機向右移 30pt（碟心 38 → 68）
    it('should put the disc centre 30 pt right of the first design', () => {
        expect(L.centre).toEqual({ x: 68, y: 306 });
    });

    it('should clip the sliding disc just outside the disc, never through it', () => {
        expect(L.machineRight).toBeGreaterThan(discRight);
    });

    it('should clip before the info column so a disc sliding in never shows over the cover', () => {
        expect(L.machineRight).toBeLessThan(L.info.left);
    });
});
