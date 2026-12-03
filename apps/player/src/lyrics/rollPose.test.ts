import { polar } from '../stage/geometry';
import { PHONE_LAYOUT } from '../stage/layouts';
import { rollAlpha, rollLook, rollRowPoint } from './rollPose';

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
