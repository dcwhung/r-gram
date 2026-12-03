import { polar } from '../stage/geometry';
import { PHONE_LAYOUT } from '../stage/layouts';
import { rollAlpha, rollPose } from './rollPose';

const layout = PHONE_LAYOUT;
const { roll, arc } = layout.booklet.lyrics;
const { r, stepDeg } = layout.arc;
const { disc } = layout;
const single = { rows: ['佔位'], size: arc.now };
const wrapped = { rows: ['佔位一', '佔位二'], size: layout.booklet.lyrics.long.size };

/* T-135：設計稿第 23 版 rollOpacity()、補一 rollApply()（TPL ~1960、~1990）；淡色一律用 fill-opacity（T-133） */
describe('rollAlpha', () => {
    /** 設計稿 rollOpacity() 照抄 */
    const mockup = (d: number) =>
        d <= 1 ? 1 + (0.7 - 1) * d : Math.max(0.18, 0.7 - (d - 1) * 0.2);

    it.each([0, 0.25, 0.5, 1, 1.5, 2, 3, 3.6, 5])('should match the mockup at %s lines away', (d) =>
        expect(rollAlpha(d, arc.fade)).toBeCloseTo(mockup(d), 10),
    );
});

describe('rollPose', () => {
    it('should sit left of the disc centre, full size and bold, in the frame', () => {
        const pose = rollPose(single, 0, 0, layout);
        expect(pose.x).toBeCloseTo(-r, 10);
        expect(pose.y).toBeCloseTo(0, 10);
        expect(pose).toMatchObject({ scale: 1, hidden: false });
        expect(pose.parts).toEqual({ strong: 1, plain: 0 });
    });

    // 同第 22 版逐句排法一樣（以前 timedLayout 嘅 arcPoint）：第 k 句喺 polar(碟心, arc.r, 180 − k × step)，字 32、普通字重
    it.each([-3, -1, 1, 2, 3])('should sit where the per-line booklet puts line %s', (k) => {
        const pose = rollPose(single, Math.abs(k), k * stepDeg, layout);
        const point = polar(disc, r, 180 - k * stepDeg);
        expect(pose.x + disc.x).toBeCloseTo(point.x, 8);
        expect(pose.y + disc.y).toBeCloseTo(point.y, 8);
        expect(pose.scale * single.size).toBeCloseTo(arc.other, 8);
        expect(pose.parts.strong).toBe(0);
    });

    it('should cross-fade bold and regular half way with the brightness in between', () => {
        const pose = rollPose(single, 0.5, stepDeg / 2, layout);
        const alpha = rollAlpha(0.5, arc.fade);
        expect(pose.parts.strong).toBeCloseTo(alpha * 0.5, 10);
        expect(pose.parts.plain).toBeCloseTo(alpha * 0.5, 10);
        expect(pose.scale).toBeCloseTo((arc.other + (arc.now - arc.other) * 0.5) / arc.now, 10);
    });

    it('should show the rows of a wrapped line in the frame and its single row outside', () => {
        const { from, to } = roll.crossfade;
        expect(rollPose(wrapped, 0, 0, layout).parts).toEqual({ strong: 1, plain: 0 });
        const outside = rollPose(wrapped, to, stepDeg, layout).parts;
        expect(outside.strong).toBe(0);
        expect(outside.plain).toBeCloseTo(rollAlpha(to, arc.fade), 10);
        const mid = rollPose(wrapped, (from + to) / 2, stepDeg / 2, layout).parts;
        expect(mid.strong).toBeCloseTo(rollAlpha((from + to) / 2, arc.fade) / 2, 10);
        expect(rollPose(wrapped, 0.3, 1, layout).scale).toBe(1);
    });

    it('should hide a line more than visibleSteps arc steps away', () => {
        const edge = roll.visibleSteps * stepDeg;
        expect(rollPose(single, 7, edge + 0.01, layout).hidden).toBe(true);
        expect(rollPose(single, 6, edge, layout).hidden).toBe(false);
        expect(rollPose(single, 6, -edge - 0.01, layout).hidden).toBe(true);
    });
});
