import {
    CLOSED_PORTRAIT_RANGE,
    DESK_POINTER_QUERY,
    isDesk,
    isPhoneLandscape,
    needsPortrait,
    OPEN_LANDSCAPE_RANGE,
    OPEN_LANDSCAPE_MIN_RATIO,
    OPEN_PORTRAIT_RANGE,
    PHONE_MAX_SHORT_SIDE_PX,
    SQUARE_RANGE,
    stageMode,
} from './deviceClass';
import { SPLIT_DESIGN_HEIGHT } from './fitSplitStage';
import { DESIGN_WIDTH } from './fitStage';

const touch = (width: number, height: number) => ({
    width,
    height,
    coarsePointer: true,
    finePointer: false,
});
const mouse = (width: number, height: number) => ({
    width,
    height,
    coarsePointer: false,
    finePointer: true,
});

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
        expect(isPhoneLandscape(mouse(852, 393))).toBe(false);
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
        ['a portrait tablet', touch(820, 1180)],
    ])('should keep the portrait stage for %s', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('portrait');
    });
});

/*
 * T-166a（CR-030 D20、D220）：直度先睇尺寸範圍（沿用 903-player `config/layout.ts`；未喺真機驗證，U-39）：
 * 闔上・直 420–470 × 590–690、打開・直 600–640 × 860–900；範圍外照舊 `portrait`（D219）
 */
describe('stageMode for an iPhone Duo held upright (T-166a)', () => {
    it('should keep the size ranges of 903-player', () => {
        expect(CLOSED_PORTRAIT_RANGE).toEqual({
            width: { min: 420, max: 470 },
            height: { min: 590, max: 690 },
        });
        expect(OPEN_PORTRAIT_RANGE).toEqual({
            width: { min: 600, max: 640 },
            height: { min: 860, max: 900 },
        });
    });

    it.each([
        ['the emulator', touch(426, 612)],
        ['the 903-player FAQ size', touch(466, 678)],
        ['the smallest size in range', touch(420, 590)],
        ['the largest size in range', touch(470, 690)],
    ])('should use the closed stage for a closed Duo (%s)', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('closed');
    });

    it.each([
        ['the emulator', touch(612, 876)],
        ['the smallest size in range', touch(600, 860)],
        ['the largest size in range', touch(640, 900)],
    ])(
        'should use the open-portrait stage for an open Duo held upright (%s)',
        (_name, viewport) => {
            expect(stageMode(viewport)).toBe('openPortrait');
        },
    );

    it.each([
        ['an iPhone 15', touch(393, 852)],
        ['an iPhone 15 Pro Max', touch(430, 932)],
        ['an iPhone SE', touch(375, 667)],
        ['an iPad mini', touch(768, 1024)],
        ['an iPad Air', touch(820, 1180)],
        ['an Android tablet', touch(800, 1280)],
        ['a window just narrower than a closed Duo', mouse(419, 612)],
        ['a window just taller than a closed Duo', mouse(426, 691)],
        ['a window just wider than an open Duo', mouse(641, 876)],
        ['a window just shorter than an open Duo', mouse(612, 859)],
    ])('should keep the portrait stage for %s', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('portrait');
    });
});

/*
 * 開放問題 v1.37 ②（用戶 2026-12-11）：Duo 打開・橫範圍例外：闊 860–900 × 高 600–640 一律用 Duo 打開・橫，
 * 就算闊 ÷ 高細過 1080 ÷ 755（B-144：876 × 613、903-player FAQ 890 × 626）。未喺真機驗證（U-39）
 */
describe('stageMode for an open iPhone Duo in landscape (v1.37 ② range exception)', () => {
    it('should keep the open-landscape size range', () => {
        expect(OPEN_LANDSCAPE_RANGE).toEqual({
            width: { min: 860, max: 900 },
            height: { min: 600, max: 640 },
        });
    });

    it.each([
        ['the 903-player FAQ size', touch(890, 626)],
        ['one pixel taller than the emulator (B-144)', touch(876, 613)],
        ['the narrowest, tallest size in range', touch(860, 640)],
        ['the widest, tallest size in range', touch(900, 640)],
    ])('should use the split stage for %s', (_name, viewport) => {
        expect(OPEN_LANDSCAPE_MIN_RATIO).toBeGreaterThan(viewport.width / viewport.height);
        expect(stageMode(viewport)).toBe('split');
        expect(needsPortrait(viewport)).toBe(false);
    });

    it.each([
        ['just taller than the range', touch(860, 641)],
        ['just narrower than the range', touch(859, 640)],
        ['a 5:4 desktop monitor', mouse(1280, 1024)],
        ['a 4:3 tablet', touch(1080, 810)],
    ])('should still ask a landscape screen %s to turn upright', (_name, viewport) => {
        expect(stageMode(viewport)).toBe('rotate');
        expect(needsPortrait(viewport)).toBe(true);
    });
});

/*
 * T-093a（CR-031 D222–D224）：HomeView 正方形畫面 = `square`：闊 520–568 × 高 520–568（沿用 903-player
 * `SQUARE_QUERY`；未喺真機驗證，R-11、U-40）。範圍判斷排喺「請打直」之前；唔分觸控定滑鼠（D223）
 */
describe('stageMode for a square screen such as HomeView (T-093a)', () => {
    it('should keep the size range of 903-player', () => {
        expect(SQUARE_RANGE).toEqual({
            width: { min: 520, max: 568 },
            height: { min: 520, max: 568 },
        });
    });

    it.each([
        ['the HomeView screen', 544, 544],
        ['the smallest size in range', 520, 520],
        ['the largest size in range', 568, 568],
        ['a toolbar taking some height (wider than tall)', 544, 530],
        ['a slightly tall window', 530, 544],
    ])('should use the square stage for %s (%i × %i)', (_name, width, height) => {
        expect(stageMode(touch(width, height))).toBe('square');
        expect(stageMode(mouse(width, height))).toBe('square');
    });

    it.each([
        ['just narrower than the range', 519, 544, 'portrait'],
        ['just larger than the range', 569, 569, 'portrait'],
    ])('should keep the old stage for a screen %s (%i × %i)', (_name, width, height, expected) => {
        expect(stageMode(touch(width, height))).toBe(expected);
        expect(stageMode(mouse(width, height))).toBe(expected);
    });

    it.each([
        ['a closed Duo', touch(426, 612), 'closed'],
        ['an open Duo held upright', touch(612, 876), 'openPortrait'],
        ['an open Duo in landscape', touch(876, 612), 'split'],
        ['a phone turned sideways', touch(844, 390), 'rotate'],
        ['a phone held upright', touch(393, 852), 'portrait'],
        ['an iPad mini', touch(768, 1024), 'portrait'],
        ['a laptop', mouse(1280, 800), 'split'],
        ['a 5:4 desktop monitor', mouse(1280, 1024), 'rotate'],
    ])('should keep the stage for %s', (_name, viewport, expected) => {
        expect(stageMode(viewport)).toBe(expected);
    });

    /*
     * T-093g（D223）：HomeView 範圍入面唔出「請打直」：`needsPortrait` 本身排除範圍，同 `stageMode` 一致
     *（useNeedsPortrait 用佢決定出唔出 RotateNotice）；範圍外打橫唔夠闊照出
     */
    it.each([
        ['a toolbar taking some height (wider than tall)', 544, 530],
        ['the widest landscape in range', 568, 520],
        ['the HomeView screen', 544, 544],
        ['a slightly tall window', 530, 544],
    ])('should not ask to turn upright inside the square range: %s (%i × %i)', (_n, w, h) => {
        expect(needsPortrait(touch(w, h))).toBe(false);
        expect(needsPortrait(mouse(w, h))).toBe(false);
    });

    it.each([
        ['just wider than the range', 569, 530],
        ['just lower than the range', 560, 519],
    ])(
        'should still ask to turn upright just outside the square range: %s (%i × %i)',
        (_n, w, h) => {
            expect(needsPortrait(touch(w, h))).toBe(true);
            expect(needsPortrait(mouse(w, h))).toBe(true);
        },
    );
});

/*
 * CR-033 D243（T-172）：電腦 = 用 Duo 打開・橫舞台（split）嘅視窗之中，主要輸入係滑鼠或者觸控板；
 * Duo 打開・橫範圍入面一律當 Duo（唔加機身）；主要輸入係手指嘅平板唔加
 */
describe('isDesk (CR-033 D243: the desktop machine body)', () => {
    it('should name the hover and fine pointer query', () => {
        expect(DESK_POINTER_QUERY).toBe('(hover: hover) and (pointer: fine)');
    });

    it.each([
        [1440, 900],
        [1920, 1080],
        [1280, 800],
    ])('should be true for a desktop window with a mouse (%i × %i)', (width, height) => {
        expect(isDesk(mouse(width, height))).toBe(true);
    });

    it.each([
        [1440, 900],
        [1920, 1080],
        [1180, 820],
    ])('should be false for a touch screen of the same size (%i × %i)', (width, height) => {
        expect(isDesk(touch(width, height))).toBe(false);
    });

    it('should keep an open iPhone Duo in landscape as a Duo, even with a fine pointer', () => {
        expect(isDesk(mouse(876, 612))).toBe(false);
        expect(isDesk(mouse(890, 626))).toBe(false);
    });

    it.each([
        ['too narrow (rotate)', 1200, 1000],
        ['the HomeView square', 544, 544],
        ['an upright window', 900, 1440],
    ])('should be false when the stage is not the split stage: %s', (_name, width, height) => {
        expect(isDesk(mouse(width, height))).toBe(false);
    });
});
