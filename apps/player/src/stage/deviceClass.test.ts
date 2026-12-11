import {
    isPhoneLandscape,
    needsPortrait,
    OPEN_LANDSCAPE_MIN_RATIO,
    PHONE_MAX_SHORT_SIDE_PX,
    stageMode,
} from './deviceClass';
import { SPLIT_DESIGN_HEIGHT } from './fitSplitStage';
import { DESIGN_WIDTH } from './fitStage';

const touch = (width: number, height: number) => ({ width, height, coarsePointer: true });
const mouse = (width: number, height: number) => ({ width, height, coarsePointer: false });

describe('isPhoneLandscape (Functional Spec US-015, FR-018)', () => {
    it.each([
        [852, 393],
        [844, 390],
        [800, 360],
        [932, 430],
    ])('should be true for a touch phone turned sideways (%i × %i)', (width, height) => {
        expect(isPhoneLandscape(touch(width, height))).toBe(true);
    });

    it.each([
        [393, 852],
        [390, 844],
        [360, 800],
    ])('should be false for the same phone held upright (%i × %i)', (width, height) => {
        expect(isPhoneLandscape(touch(width, height))).toBe(false);
    });

    it('should be false for a tablet or an open iPhone Duo in landscape (no phone layout there)', () => {
        expect(isPhoneLandscape(touch(1180, 820))).toBe(false);
        expect(isPhoneLandscape(touch(876, 612))).toBe(false);
        expect(
            isPhoneLandscape(touch(PHONE_MAX_SHORT_SIDE_PX * 2, PHONE_MAX_SHORT_SIDE_PX + 1)),
        ).toBe(false);
    });

    // S-204：短邊啱啱係上限都當手機
    it('should be true when the short side is exactly the phone limit', () => {
        expect(isPhoneLandscape(touch(PHONE_MAX_SHORT_SIDE_PX * 2, PHONE_MAX_SHORT_SIDE_PX))).toBe(
            true,
        );
    });

    it('should be false for a small desktop window with a mouse', () => {
        expect(isPhoneLandscape({ width: 852, height: 393, coarsePointer: false })).toBe(false);
    });

    it('should be false for a square screen such as HomeView', () => {
        expect(isPhoneLandscape(touch(544, 544))).toBe(false);
    });
});

describe('needsPortrait (CR-029 D219: landscape narrower than the Duo open-landscape stage)', () => {
    it('should keep the Duo open-landscape stage ratio (1080 × 755)', () => {
        expect(OPEN_LANDSCAPE_MIN_RATIO).toBeCloseTo(1080 / 755, 6);
        expect(OPEN_LANDSCAPE_MIN_RATIO).toBe(DESIGN_WIDTH / SPLIT_DESIGN_HEIGHT);
    });

    it('should still ask a phone turned sideways to turn upright', () => {
        expect(needsPortrait(touch(852, 393))).toBe(true);
    });

    it.each([
        ['a 5:4 desktop monitor', mouse(1280, 1024)],
        ['a half-width desktop window', mouse(960, 900)],
        ['a 4:3 tablet', touch(1080, 810)],
        ['a 12.9-inch tablet', touch(1366, 1024)],
    ])('should ask %s in landscape to turn upright', (_name, viewport) => {
        expect(needsPortrait(viewport)).toBe(true);
    });

    it.each([
        ['a full-HD desktop', mouse(1920, 1080)],
        ['a short wide desktop window', mouse(852, 393)],
        ['an 11-inch tablet', touch(1180, 820)],
        ['an open iPhone Duo in landscape', touch(876, 612)],
    ])('should not ask %s that is wide enough', (_name, viewport) => {
        expect(needsPortrait(viewport)).toBe(false);
    });

    it('should not ask when the ratio is exactly the Duo open-landscape stage', () => {
        expect(needsPortrait(mouse(1080, 755))).toBe(false);
    });

    it.each([
        ['a portrait desktop window', mouse(800, 1000)],
        ['a portrait tablet', touch(820, 1180)],
        ['a square screen such as HomeView', touch(544, 544)],
    ])('should not ask %s', (_name, viewport) => {
        expect(needsPortrait(viewport)).toBe(false);
    });
});

describe('stageMode (CR-030 T-091a: which stage a viewport gets)', () => {
    it.each([
        ['an open iPhone Duo in landscape', touch(876, 612)],
        ['an 11-inch tablet', touch(1180, 820)],
        ['a full-HD desktop', mouse(1920, 1080)],
        ['a short wide desktop window', mouse(852, 393)],
    ])('should use the split stage for %s', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('split');
    });

    it.each([
        ['a phone turned sideways', touch(844, 390)],
        ['a closed iPhone Duo turned sideways', touch(612, 426)],
        ['a 5:4 desktop monitor', mouse(1280, 1024)],
        ['a 4:3 tablet', touch(1080, 810)],
    ])('should ask %s to turn upright', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('rotate');
    });

    it.each([
        ['a phone held upright', touch(393, 852)],
        ['a closed iPhone Duo held upright', touch(426, 612)],
        ['a portrait tablet', touch(820, 1180)],
        ['a square screen such as HomeView', touch(544, 544)],
    ])('should keep the portrait stage for %s', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('portrait');
    });
});
