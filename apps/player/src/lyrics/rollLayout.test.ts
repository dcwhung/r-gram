import { dimHoleRadius, hubKindFor } from '../components/spindle/hubKind';
import { PHONE_LAYOUT } from '../stage/layouts';
import { rollAngles, rollFrameHeight, rollLines, rollTextWidth } from './rollLayout';

const layout = PHONE_LAYOUT;
const { roll, long, arc, rim } = layout.booklet.lyrics;
const { stepDeg, r } = layout.arc;
const FRAME = layout.booklet.frame.height;
/** 設計稿 textWidth()：中文字 = 字級，其他 = 0.56 × 字級 */
const measure = (text: string, size: number) =>
    [...text].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 0x2e7f ? size : size * 0.56), 0);
/** 佔位文字，唔係真歌詞 */
const PH = (count: number) => '佔位文字示範'.repeat(20).slice(0, count);
const TEXTS = ['佔位第一句', '佔位第二句', PH(30), '佔位第四句', '佔位第五句'];
const lines = rollLines(TEXTS, layout, measure);
const DEG_PER_UNIT = 180 / (Math.PI * r);

/* T-135：設計稿第 23 版補一 rollRows()、rollLayout()（TPL ~1909–1930）、rollFrameH()（~1954） */
describe('rollLines', () => {
    it('should fit a line between the arc and the band before the record weight', () => {
        const left = layout.disc.x - r;
        const bandRight = layout.disc.x - dimHoleRadius(layout, hubKindFor()) - rim;
        expect(rollTextWidth(layout)).toBe(bandRight - roll.fadeBand - left);
    });

    it('should keep a short line on one row at the full size with the one-row frame', () => {
        expect(lines[0]).toMatchObject({ rows: ['佔位第一句'], size: arc.now });
        expect(lines[0]?.frameHeight).toBe(FRAME);
        expect(lines[0]?.extraDeg).toBe(0);
    });

    it('should wrap a long line in a taller frame and turn the extra height into arc degrees', () => {
        const wrapped = lines[2]!;
        expect(wrapped.rows.length).toBeGreaterThan(1);
        expect(wrapped.size).toBe(long.size);
        expect(wrapped.frameHeight).toBe(wrapped.rows.length * long.pitch + long.pad);
        expect(wrapped.extraDeg).toBeCloseTo((wrapped.frameHeight - FRAME) * DEG_PER_UNIT, 10);
    });
});

/* 設計稿第 23 版補一 rollAngles()（TPL ~1936）：相鄰兩句相隔 ARC.step + 兩句「打開咗」嘅 extraDeg 各一半 */
describe('rollAngles', () => {
    /** 設計稿 rollAngles() 照抄（openRange [0.6, 1]），用嚟對答案 */
    const mockup = (p: number) => {
        const [c0, c1] = [0.6, 1];
        const open = (j: number) =>
            j >= 0 && j < lines.length
                ? lines[j]!.extraDeg * Math.min(1, Math.max(0, (c1 - Math.abs(j - p)) / (c1 - c0)))
                : 0;
        const space = (j: number) => stepDeg + (open(j) + open(j + 1)) / 2;
        const a = Math.floor(p);
        const us: number[] = new Array<number>(lines.length);
        let u = -(p - a) * space(a);
        for (let j = a; j < lines.length; j += 1) {
            if (j >= 0) us[j] = u;
            u += space(j);
        }
        u = -(p - a) * space(a);
        for (let j = a - 1; j >= 0; j -= 1) {
            u -= space(j);
            if (j < lines.length) us[j] = u;
        }
        return us;
    };

    it('should use the mockup open range', () => {
        expect(roll.open).toEqual({ from: 0.6, to: 1 });
        expect(roll.crossfade).toEqual({ from: 0.5, to: 0.7 });
    });

    it.each([-1, -0.4, 0, 0.5, 1, 1.3, 1.7, 2, 2.25, 2.75, 3, 3.6, 4, 4.5, 5])(
        'should match the mockup angles at p = %s',
        (p) => {
            const angles = rollAngles(lines, p, roll.open, stepDeg);
            angles.forEach((u, index) => expect(u).toBeCloseTo(mockup(p)[index]!, 10));
        },
    );

    // 用戶要求：停喺一句開始嘅位置時，每句嘅位置同第 22 版逐句排法（TimedLyrics 嘅弧線：180 − k × step）一模一樣
    it.each([0, 1, 3, 4])(
        'should put every line on the per-line arc at the start of line %s',
        (p) => {
            const angles = rollAngles(lines, p, roll.open, stepDeg);
            angles.forEach((u, index) => expect(u).toBeCloseTo((index - p) * stepDeg, 10));
        },
    );

    it('should push the neighbours of a wrapped line in the frame out by half its extra height', () => {
        const angles = rollAngles(lines, 2, roll.open, stepDeg);
        const half = lines[2]!.extraDeg / 2;
        expect(angles[2]).toBe(0);
        expect(angles[3]).toBeCloseTo(stepDeg + half, 10);
        expect(angles[1]).toBeCloseTo(-(stepDeg + half), 10);
        expect(angles[4]! - angles[3]!).toBeCloseTo(stepDeg, 10);
    });

    it('should move continuously as p goes on', () => {
        for (let p = -1; p < 5; p += 0.05) {
            const now = rollAngles(lines, p, roll.open, stepDeg);
            const next = rollAngles(lines, p + 0.001, roll.open, stepDeg);
            now.forEach((u, index) => expect(Math.abs(next[index]! - u)).toBeLessThan(0.1));
        }
    });
});

describe('rollFrameHeight', () => {
    it('should follow the line in the frame and change continuously in between', () => {
        const wrapped = lines[2]!.frameHeight;
        expect(rollFrameHeight(lines, 1)).toBe(FRAME);
        expect(rollFrameHeight(lines, 2)).toBe(wrapped);
        expect(rollFrameHeight(lines, 1.5)).toBeCloseTo((FRAME + wrapped) / 2, 8);
        expect(rollFrameHeight(lines, -0.5)).toBe(FRAME);
        expect(rollFrameHeight(lines, 5)).toBe(FRAME);
    });
});
