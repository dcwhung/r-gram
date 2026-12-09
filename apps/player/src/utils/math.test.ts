import {
    clamp01,
    DEG_TO_RAD,
    easeOutCubic,
    FULL_TURN_DEG,
    HALF_TURN_DEG,
    lerp,
    RAD_TO_DEG,
} from './math';

/* 共用嘅角度常數同細數學工具（A-015） */
describe('math', () => {
    it('should define a full turn as twice a half turn', () => {
        expect(FULL_TURN_DEG).toBe(360);
        expect(HALF_TURN_DEG).toBe(180);
    });

    it('should convert degrees and radians both ways', () => {
        expect(HALF_TURN_DEG * DEG_TO_RAD).toBeCloseTo(Math.PI);
        expect(Math.PI * RAD_TO_DEG).toBeCloseTo(HALF_TURN_DEG);
    });

    it.each([
        [-0.5, 0],
        [0, 0],
        [0.25, 0.25],
        [1, 1],
        [3, 1],
    ])('should clamp %d into 0..1 as %d', (value, clamped) => {
        expect(clamp01(value)).toBe(clamped);
    });

    it('should interpolate without clamping', () => {
        expect(lerp(10, 20, 0)).toBe(10);
        expect(lerp(10, 20, 0.5)).toBe(15);
        expect(lerp(10, 20, 2)).toBe(30);
    });

    it('should ease out with a cubic curve', () => {
        expect(easeOutCubic(0)).toBe(0);
        expect(easeOutCubic(1)).toBe(1);
        expect(easeOutCubic(0.5)).toBe(0.875);
    });
});
