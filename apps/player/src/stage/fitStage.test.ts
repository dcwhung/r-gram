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

describe('fitStage', () => {
    it('should use the design size as is at 1080 × 1920', () => {
        expect(fitStage(DESIGN_WIDTH, DESIGN_HEIGHT)).toEqual({
            unit: 1,
            heightUnits: 1920,
            extraUnits: 0,
            offsetX: 0,
            offsetY: 0,
            bleedTop: 0,
            bleedBottom: 0,
        });
    });

    it('should scale by width on a 9:16 phone', () => {
        const stage = fitStage(360, 640);
        expect(stage.unit).toBeCloseTo(1 / 3);
        expect(stage.heightUnits).toBeCloseTo(1920);
        expect(stage.extraUnits).toBeCloseTo(0);
    });

    it('should fill the width and report the extra height on a taller phone', () => {
        // iPhone 15：393 × 852pt（約 9 : 19.5）
        const stage = fitStage(393, 852);
        expect(stage.unit).toBeCloseTo(393 / 1080);
        expect(stage.heightUnits).toBeCloseTo(852 / (393 / 1080));
        expect(stage.extraUnits).toBeCloseTo(852 / (393 / 1080) - 1920);
        expect(stage.offsetX).toBe(0);
    });

    it('should fit the height and centre the stage on a wider viewport', () => {
        const stage = fitStage(1440, 960);
        expect(stage.unit).toBeCloseTo(0.5);
        expect(stage.heightUnits).toBe(1920);
        expect(stage.extraUnits).toBe(0);
        expect(stage.offsetX).toBeCloseTo((1440 - 540) / 2);
    });

    it.each([
        [0, 0],
        [0, 800],
        [-1, 100],
        [Number.NaN, 100],
    ])('should fall back to the design size for a viewport of %d × %d', (width, height) => {
        expect(fitStage(width, height)).toEqual({
            unit: 1,
            heightUnits: 1920,
            extraUnits: 0,
            offsetX: 0,
            offsetY: 0,
            bleedTop: 0,
            bleedBottom: 0,
        });
    });
});

// W-005：舞台只用安全區入面嘅位（狀態列 / 動態島同底部指示條以外）
describe('fitStage with safe-area insets', () => {
    const IPHONE_15 = { top: 59, bottom: 34 };

    it('should fit the stage inside the safe area and start it below the top inset', () => {
        const stage = fitStage(393, 852, IPHONE_15);
        const unit = 393 / 1080;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.heightUnits).toBeCloseTo((852 - 59 - 34) / unit);
        expect(stage.extraUnits).toBeCloseTo((852 - 59 - 34) / unit - 1920);
        expect(Math.round(stage.extraUnits)).toBe(166);
        expect(stage.offsetY).toBe(59);
    });

    it('should scale by the safe height on a wider viewport', () => {
        const stage = fitStage(1440, 1000, { top: 20, bottom: 20 });
        expect(stage.unit).toBeCloseTo(0.5);
        expect(stage.offsetX).toBeCloseTo((1440 - 540) / 2);
        expect(stage.offsetY).toBe(20);
    });

    it.each([
        [{ top: Number.NaN, bottom: 34 }, 34],
        [{ top: -10, bottom: 0 }, 0],
    ])('should ignore the unusable inset in %j', (insets, usedPx) => {
        const stage = fitStage(393, 852, insets);
        expect(stage.heightUnits).toBeCloseTo((852 - usedPx) / (393 / 1080));
        expect(stage.offsetY).toBe(0);
    });

    it('should ignore insets that leave no room for the stage', () => {
        expect(fitStage(393, 852, { top: 500, bottom: 500 })).toEqual(fitStage(393, 852));
    });
});

/** T-039：高身手機（Functional Spec US-011「畫面固定」；CR-003 決定 1）連典型安全區 */
describe('fitStage on tall phones', () => {
    const TALL_PHONES = [
        { width: 390, height: 844, insets: { top: 47, bottom: 34 } },
        { width: 393, height: 852, insets: { top: 59, bottom: 34 } },
        { width: 360, height: 800, insets: { top: 24, bottom: 0 } },
    ];

    it.each(TALL_PHONES)(
        'should fill the width and stay inside the safe area at $width × $height',
        ({ width, height, insets }) => {
            const stage = fitStage(width, height, insets);
            expect(stage.offsetX).toBe(0);
            expect(stage.unit * DESIGN_WIDTH).toBeCloseTo(width);
            expect(stage.offsetY).toBe(insets.top);
            expect(stage.offsetY + stage.heightUnits * stage.unit).toBeCloseTo(
                height - insets.bottom,
            );
        },
    );

    it.each(TALL_PHONES)(
        'should keep the whole design height and only add room in the middle at $width × $height',
        ({ width, height, insets }) => {
            const stage = fitStage(width, height, insets);
            expect(stage.extraUnits).toBeGreaterThan(0);
            expect(stage.heightUnits).toBeCloseTo(DESIGN_HEIGHT + stage.extraUnits);
        },
    );
});

/*
 * T-117（B-094）：畫面延伸去安全區外。舞台仍然只喺安全區入面擺嘢，但底色同貼底嘅唱片機畫到螢幕最頂最底：
 * 舞台上下各有一段「延伸」（單位），即係頂部同底部安全區
 */
describe('fitStage bleed', () => {
    const IPHONE_15 = { top: 59, bottom: 34 };

    it('should bleed by the safe-area insets in design units on a tall phone', () => {
        const stage = fitStage(393, 852, IPHONE_15);
        expect(stage.bleedTop).toBeCloseTo(59 / stage.unit);
        expect(stage.bleedBottom).toBeCloseTo(34 / stage.unit);
    });

    it('should reach the screen edges: the bleed and the stage fill the viewport height', () => {
        const stage = fitStage(393, 852, IPHONE_15);
        const { bleedTop, heightUnits, bleedBottom, unit } = stage;
        expect(stage.offsetY - bleedTop * unit).toBeCloseTo(0);
        expect((bleedTop + heightUnits + bleedBottom) * unit).toBeCloseTo(852);
    });

    it('should bleed vertically only on a wider viewport, scaled by the safe height', () => {
        const stage = fitStage(1440, 1000, { top: 20, bottom: 20 });
        expect(stage.bleedTop).toBeCloseTo(20 / 0.5);
        expect(stage.bleedBottom).toBeCloseTo(20 / 0.5);
        expect(stage.offsetX).toBeCloseTo((1440 - 540) / 2);
    });

    it.each([
        ['no insets', {}],
        ['unusable insets', { top: Number.NaN, bottom: -3 }],
        ['insets that leave no room', { top: 500, bottom: 500 }],
    ])('should not bleed with %s', (_name, insets) => {
        const stage = fitStage(393, 852, { top: 0, bottom: 0, ...insets });
        expect(stage.bleedTop).toBe(0);
        expect(stage.bleedBottom).toBe(0);
    });
});

/*
 * T-117 驗收 A8（review W-073）：Safari 分頁（iPhone 15，網址列同工具列之間 393 × 735）。
 * 平時冇 inset：同以前一樣，冇延伸；萬一報 inset（47／34），安全區變到比 9:16 闊，就按高度縮放、左右置中，
 * 上下照樣延伸到 viewport 邊
 */
describe('fitStage in a Safari tab (393 × 735)', () => {
    it('should fill the width with no bleed and no offset when there are no insets', () => {
        const stage = fitStage(393, 735, { top: 0, bottom: 0 });
        const unit = 393 / 1080;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.heightUnits).toBeCloseTo(735 / unit);
        expect(stage.extraUnits).toBeCloseTo(735 / unit - DESIGN_HEIGHT);
        expect(stage).toMatchObject({ offsetX: 0, offsetY: 0, bleedTop: 0, bleedBottom: 0 });
    });

    it('should scale by the safe height, centre the stage and bleed to the edges with 47 / 34', () => {
        const stage = fitStage(393, 735, { top: 47, bottom: 34 });
        const unit = (735 - 47 - 34) / DESIGN_HEIGHT;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.heightUnits).toBe(DESIGN_HEIGHT);
        expect(stage.extraUnits).toBe(0);
        expect(stage.offsetX).toBeCloseTo((393 - DESIGN_WIDTH * unit) / 2);
        expect(stage.offsetY).toBe(47);
        expect(stage.bleedTop).toBeCloseTo(47 / unit);
        expect(stage.bleedBottom).toBeCloseTo(34 / unit);
        const { bleedTop, heightUnits, bleedBottom } = stage;
        expect((bleedTop + heightUnits + bleedBottom) * stage.unit).toBeCloseTo(735);
    });
});

/* T-117：要蓋住成個畫面（連延伸）嘅層用嘅範圍（設計單位，喺舞台座標或者向下移咗嘅貼底組座標） */
describe('bleedSpan', () => {
    const stage = fitStage(393, 852, { top: 59, bottom: 34 });

    it('should run from the top of the screen to the bottom in stage coordinates', () => {
        const span = bleedSpan(stage);
        expect(span.y).toBeCloseTo(-stage.bleedTop);
        expect(span.height).toBeCloseTo(stage.bleedTop + stage.heightUnits + stage.bleedBottom);
    });

    it('should move up by the group offset for the bottom-anchored group', () => {
        const span = bleedSpan(stage, stage.extraUnits);
        expect(span.y).toBeCloseTo(-stage.bleedTop - stage.extraUnits);
        expect(span.height).toBeCloseTo(bleedSpan(stage).height);
    });

    it('should be the stage itself when there is no bleed', () => {
        expect(bleedSpan(fitStage(1080, 1920))).toEqual({ y: 0, height: 1920 });
    });
});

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
