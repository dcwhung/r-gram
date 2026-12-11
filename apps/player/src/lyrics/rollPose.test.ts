import { polar } from '../stage/geometry';
import { PHONE_LAYOUT } from '../stage/layouts';
import { SPLIT_BOOK } from '../stage/layouts/duoSplit';
import { rollAlpha, rollLayoutFor, rollLook, rollRowPoint } from './rollPose';

const layout = PHONE_LAYOUT;
const { roll, arc } = layout.booklet.lyrics;
const { r, stepDeg } = layout.arc;
const { disc } = layout;

/* T-135：設計稿第 23 版 rollOpacity()（TPL ~1981）；淡色一律用 fill-opacity（T-133） */
describe('rollAlpha', () => {
    /** 設計稿 rollOpacity() 照抄 */
    const mockup = (d: number) =>
        d <= 1 ? 1 + (0.7 - 1) * d : Math.max(0.18, 0.7 - (d - 1) * 0.2);

    it.each([0, 0.25, 0.5, 1, 1.5, 2, 3, 3.6, 5])('should match the mockup at %s lines away', (d) =>
        expect(rollAlpha(d, arc.fade)).toBeCloseTo(mockup(d), 10),
    );
});

/*
 * T-138（CR-017 D155）：設計稿第 23 版補三 rollApply()：一句嘅幾列一齊變（按離框幾多項）；
 * 冇一列 ↔ 幾列交替：粗（strong）同幼（plain）按 near = 1 − d 交替，大細 32 ↔ 44（scale，字用 44 畫）
 */
describe('rollLook', () => {
    it('should be full size, bold and bright in the frame', () => {
        expect(rollLook(0, layout)).toEqual({ scale: 1, strong: 1, plain: 0 });
    });

    it('should cross-fade bold and regular half way with the brightness in between', () => {
        const look = rollLook(0.5, layout);
        const alpha = rollAlpha(0.5, arc.fade);
        expect(look.strong).toBeCloseTo(alpha * 0.5, 10);
        expect(look.plain).toBeCloseTo(alpha * 0.5, 10);
        expect(look.scale).toBeCloseTo((arc.other + (arc.now - arc.other) * 0.5) / arc.now, 10);
    });

    it.each([1, 2, 3.5])('should be small, regular and faded %s items away', (d) => {
        const look = rollLook(d, layout);
        expect(look.scale).toBeCloseTo(arc.other / arc.now, 10);
        expect(look.strong).toBe(0);
        expect(look.plain).toBeCloseTo(rollAlpha(d, arc.fade), 10);
    });
});

/* T-138（A2）：第 k 格（離框 k 格，正 = 框下面）喺 polar(碟心, arc.r, 180 − k × stepDeg)：列跟弧線 */
describe('rollRowPoint', () => {
    it.each([-3, -1, -0.5, 0, 0.25, 1, 2, 6])('should put a row %s slots away on the arc', (k) => {
        const point = rollRowPoint(k, layout);
        const expected = polar(disc, r, 180 - k * stepDeg);
        expect(point.x + disc.x).toBeCloseTo(expected.x, 8);
        expect(point.y + disc.y).toBeCloseTo(expected.y, 8);
        expect(Math.hypot(point.x, point.y)).toBeCloseTo(r, 8);
        expect(point.hidden).toBe(false);
    });

    it('should hide a row more than visibleSteps slots away', () => {
        expect(rollRowPoint(roll.visibleSteps + 0.01, layout).hidden).toBe(true);
        expect(rollRowPoint(-roll.visibleSteps - 0.01, layout).hidden).toBe(true);
    });
});

/*
 * W-130（B-156；Duo 設計稿 SPLIT_BOOK.LYRIC_ROWS、LYRIC_FADE、lyricOpacity()）：打開・橫歌書框上面 4 行、下面 3 行；
 * 光暗 ±1 0.7、±2 0.5、±3 0.3，上面第 4 行 0.1（farAbove）；D203（曲詞編監落咗一行）上面只 3 行。
 * 手機（冇 rows、冇 farAbove）照舊：上下各 visibleSteps、最淡 0.18
 */
describe('split booklet rows (W-130)', () => {
    const split = SPLIT_BOOK.booklet.lyrics;
    /** 設計稿 lyricOpacity(k) 照抄（k < 0 = 框上面） */
    const mockup = (k: number) => (k < -3 ? 0.1 : Math.max(0.18, 0.7 - (Math.abs(k) - 1) * 0.2));

    it.each([-4, -3, -2, -1, 1, 2, 3])('should match the mockup %s rows away', (k) => {
        expect(rollAlpha(Math.abs(k), split.arc.fade, k < 0)).toBeCloseTo(mockup(k), 10);
    });

    it('should fade a far line above the frame on the phone like below it', () => {
        expect(rollAlpha(4, arc.fade, true)).toBeCloseTo(0.18, 10);
        expect(rollLook(4, layout, true)).toEqual(rollLook(4, layout));
    });

    it('should use the far-above floor for the look of a line above the frame', () => {
        expect(rollLook(4, SPLIT_BOOK, true).plain).toBeCloseTo(0.1, 10);
        expect(rollLook(4, SPLIT_BOOK).plain).toBeCloseTo(0.18, 10);
    });

    it('should show four rows above and three below the frame', () => {
        expect(rollRowPoint(-4, SPLIT_BOOK).hidden).toBe(false);
        expect(rollRowPoint(-4.01, SPLIT_BOOK).hidden).toBe(true);
        expect(rollRowPoint(3, SPLIT_BOOK).hidden).toBe(false);
        expect(rollRowPoint(3.01, SPLIT_BOOK).hidden).toBe(true);
    });

    it('should show three rows above under lowered credits (D203)', () => {
        const lowered = rollLayoutFor(SPLIT_BOOK, true);
        expect(rollRowPoint(-3, lowered).hidden).toBe(false);
        expect(rollRowPoint(-3.01, lowered).hidden).toBe(true);
        expect(rollRowPoint(3, lowered).hidden).toBe(false);
        expect(rollLayoutFor(SPLIT_BOOK, false)).toBe(SPLIT_BOOK);
    });

    it('should keep the phone layout as it is, lowered or not', () => {
        expect(rollLayoutFor(layout, true)).toBe(layout);
        expect(rollLayoutFor(layout, false)).toBe(layout);
    });
});
