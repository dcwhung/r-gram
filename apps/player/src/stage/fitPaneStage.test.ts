import {
    bleedSpan,
    DESIGN_HEIGHT,
    DESIGN_WIDTH,
    fitPaneStage,
    fitStage,
    NO_INSETS,
} from './fitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { DUO_OPEN_PORTRAIT_HEIGHT } from './layouts/duoOpenPortrait';

const IPHONE_15 = { top: 59, bottom: 34 };

/*
 * T-166a（CR-030 D220）：Duo 直度舞台嘅縮放：設計高度做參數（闔上・直 1552、打開・直 1546；設計稿 DUO_CLOSED、
 * DUO_OPEN_PORTRAIT）。比設計高 = 闊度填滿、多出嚟記 extraUnits；比設計闊 = 按高度縮放置中；上下延伸同 fitStage
 */
describe('fitPaneStage', () => {
    it('should keep the design heights of the mockup', () => {
        expect(DUO_PANE_HEIGHT).toBe(1552);
        expect(DUO_OPEN_PORTRAIT_HEIGHT).toBe(1546);
    });

    it.each([DUO_PANE_HEIGHT, DUO_OPEN_PORTRAIT_HEIGHT])(
        'should use the design size as is at 1080 × %i',
        (height) => {
            expect(fitPaneStage(DESIGN_WIDTH, height, height)).toEqual({
                unit: 1,
                heightUnits: height,
                extraUnits: 0,
                offsetX: 0,
                offsetY: 0,
                bleedTop: 0,
                bleedBottom: 0,
            });
        },
    );

    it('should fill the width of a closed Duo taller than the design (466 × 678) and keep the extra height', () => {
        const stage = fitPaneStage(466, 678, DUO_PANE_HEIGHT);
        const unit = 466 / DESIGN_WIDTH;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.offsetX).toBe(0);
        expect(stage.heightUnits).toBeCloseTo(678 / unit);
        expect(stage.extraUnits).toBeCloseTo(678 / unit - DUO_PANE_HEIGHT);
        expect(stage.extraUnits).toBeGreaterThan(0);
    });

    // 426 × 612 嘅比例（1.4366）同設計（1552 ÷ 1080 = 1.4370）差唔多：按高度縮放，兩邊只剩零點幾 px
    it('should fit the closed Duo emulator (426 × 612) almost edge to edge', () => {
        const stage = fitPaneStage(426, 612, DUO_PANE_HEIGHT);
        expect(stage.unit).toBeCloseTo(612 / DUO_PANE_HEIGHT);
        expect(stage.heightUnits).toBe(DUO_PANE_HEIGHT);
        expect(stage.offsetX).toBeGreaterThan(0);
        expect(stage.offsetX).toBeLessThan(1);
    });

    it('should scale an open Duo held upright (612 × 876) by its height and centre it', () => {
        const stage = fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT);
        const unit = 876 / DUO_OPEN_PORTRAIT_HEIGHT;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.heightUnits).toBe(DUO_OPEN_PORTRAIT_HEIGHT);
        expect(stage.extraUnits).toBe(0);
        expect(stage.offsetX).toBeCloseTo((612 - DESIGN_WIDTH * unit) / 2);
        expect(stage.offsetX).toBeGreaterThan(0);
    });

    it('should fit inside the safe area and bleed through the insets like fitStage', () => {
        const insets = { top: 20, bottom: 10 };
        const stage = fitPaneStage(420, 690, DUO_PANE_HEIGHT, insets);
        const unit = 420 / DESIGN_WIDTH;
        expect(stage.offsetY).toBe(20);
        expect(stage.heightUnits).toBeCloseTo((690 - 30) / unit);
        expect(stage.bleedTop).toBeCloseTo(20 / unit);
        expect(stage.bleedBottom).toBeCloseTo(10 / unit);
        expect(bleedSpan(stage).height * stage.unit).toBeCloseTo(690);
    });

    it.each([
        [393, 852, IPHONE_15],
        [1440, 960, NO_INSETS],
        [0, 0, NO_INSETS],
    ])('should be fitStage when the design height is 1920 (%i × %i)', (width, height, insets) => {
        expect(fitPaneStage(width, height, DESIGN_HEIGHT, insets)).toEqual(
            fitStage(width, height, insets),
        );
    });

    it.each([
        [0, 0],
        [-1, 100],
        [Number.NaN, 612],
    ])('should fall back to the design size for a viewport of %d × %d', (width, height) => {
        expect(fitPaneStage(width, height, DUO_PANE_HEIGHT)).toMatchObject({
            unit: 1,
            heightUnits: DUO_PANE_HEIGHT,
            extraUnits: 0,
            offsetX: 0,
            offsetY: 0,
        });
    });
});
