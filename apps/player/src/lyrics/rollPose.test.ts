import { PHONE_LAYOUT } from '../stage/layouts';
import { rollAlpha, rollPose } from './rollPose';

const layout = PHONE_LAYOUT;
const { roll, arc } = layout.booklet.lyrics;
const { disc } = layout;
const single = { rows: ['佔位'], size: arc.now };
const wrapped = { rows: ['佔位一', '佔位二'], size: layout.booklet.lyrics.long.size };

/* T-135：設計稿第 23 版 rollOpacity()、rollApply()（TPL ~1934、~1963）；淡色一律用 fill-opacity（T-133） */
describe('rollAlpha', () => {
    /** 設計稿 rollOpacity() 照抄 */
    const mockup = (d: number) =>
        d <= 1 ? 1 + (0.7 - 1) * d : Math.max(0.18, 0.7 - (d - 1) * 0.2);

    it.each([0, 0.25, 0.5, 1, 1.5, 2, 3, 3.6, 5])('should match the mockup at %s lines away', (d) =>
        expect(rollAlpha(d, arc.fade)).toBeCloseTo(mockup(d), 10),
    );
});

describe('rollPose', () => {
    it('should sit on the arc left of the disc centre, full size and bold, in the frame', () => {
        const pose = rollPose(single, 0, 0, layout);
        expect(pose).toMatchObject({ x: -arc.r, y: 0, scale: 1, hidden: false });
        expect(pose.parts).toEqual({ strong: 1, plain: 0 });
    });

    it('should follow the arc, shrink to the other size and turn regular a line away', () => {
        const dy = roll.pitch;
        const pose = rollPose(single, 1, dy, layout);
        expect(pose.x).toBeCloseTo(-Math.sqrt(arc.r ** 2 - dy ** 2), 8);
        expect(pose.y).toBe(dy);
        expect(pose.scale).toBeCloseTo(arc.other / arc.now, 8);
        expect(pose.parts.strong).toBe(0);
        expect(pose.parts.plain).toBeCloseTo(arc.fade.near, 10);
    });

    it('should cross-fade bold and regular half way with the brightness in between', () => {
        const pose = rollPose(single, 0.5, roll.pitch / 2, layout);
        const alpha = rollAlpha(0.5, arc.fade);
        expect(pose.parts.strong).toBeCloseTo(alpha * 0.5, 10);
        expect(pose.parts.plain).toBeCloseTo(alpha * 0.5, 10);
        expect(pose.scale).toBeCloseTo((arc.other + (arc.now - arc.other) * 0.5) / arc.now, 10);
    });

    it('should show the rows of a wrapped line in the frame and its single row outside', () => {
        const { from, to } = roll.crossfade;
        expect(rollPose(wrapped, 0, 0, layout).parts).toEqual({ strong: 1, plain: 0 });
        const outside = rollPose(wrapped, to, roll.pitch, layout).parts;
        expect(outside.strong).toBe(0);
        expect(outside.plain).toBeCloseTo(rollAlpha(to, arc.fade), 10);
        const mid = rollPose(wrapped, (from + to) / 2, roll.pitch / 2, layout).parts;
        expect(mid.strong).toBeCloseTo(rollAlpha((from + to) / 2, arc.fade) / 2, 10);
        expect(rollPose(wrapped, 0.3, 10, layout).scale).toBe(1);
    });

    it('should hide a line beyond the visible range', () => {
        expect(rollPose(single, 7, roll.visible + 1, layout).hidden).toBe(true);
        expect(rollPose(single, 6, roll.visible, layout).hidden).toBe(false);
    });

    it('should keep x on the arc inside the disc height and never go past the arc', () => {
        expect(rollPose(single, 9, -arc.r - 10, layout).x).toBeCloseTo(0, 10);
        expect(disc.x).toBeGreaterThan(0);
    });
});
