import { dimHoleRadius, hubKindFor } from '../components/spindle/hubKind';
import { PHONE_LAYOUT } from '../stage/layouts';
import { rollFrameHeight, rollLines, rollOffsets, rollTextWidth } from './rollLayout';

const layout = PHONE_LAYOUT;
const { roll, long, arc, rim } = layout.booklet.lyrics;
const FRAME = layout.booklet.frame.height;
/** 設計稿 textWidth()：中文字 = 字級，其他 = 0.56 × 字級 */
const measure = (text: string, size: number) =>
    [...text].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 0x2e7f ? size : size * 0.56), 0);
/** 佔位文字，唔係真歌詞 */
const PH = (count: number) => '佔位文字示範'.repeat(20).slice(0, count);
const TEXTS = ['佔位第一句', '佔位第二句', PH(30), '佔位第四句'];
const lines = rollLines(TEXTS, layout, measure);
/** 頭尾以外：一直 reserve 晒（等同設計稿第 23 版嘅 rollLayout：每句高度固定） */
const ALWAYS_OPEN = { from: 1e6, to: 1e6 + 1 };

/* T-135：設計稿第 23 版 rollRows()、rollLayout()、rollY()、rollFrameH()（TPL ~1903–1932） */
describe('rollLines', () => {
    it('should fit a line between the arc and the band before the record weight', () => {
        const left = layout.disc.x - arc.r;
        const bandRight = layout.disc.x - dimHoleRadius(layout, hubKindFor()) - rim;
        expect(rollTextWidth(layout)).toBe(bandRight - roll.fadeBand - left);
    });

    it('should keep a short line on one row at the full size', () => {
        expect(lines[0]).toMatchObject({ rows: ['佔位第一句'], size: arc.now });
        expect(lines[0]?.fullHeight).toBe(roll.pitch);
        expect(lines[0]?.frameHeight).toBe(FRAME);
    });

    it('should wrap a long line in the frame and give it the height of its rows', () => {
        const wrapped = lines[2]!;
        expect(wrapped.rows.length).toBeGreaterThan(1);
        expect(wrapped.size).toBe(long.size);
        const rowsHeight = wrapped.rows.length * long.pitch;
        expect(wrapped.frameHeight).toBe(rowsHeight + long.pad);
        expect(wrapped.fullHeight).toBe(Math.max(roll.pitch, rowsHeight + long.pad + long.gap * 2));
    });

    it('should use the arc length of one arc step as the pitch', () => {
        expect(roll.pitch).toBe(Math.round((arc.r * arc.stepDeg * Math.PI) / 180));
    });
});

describe('rollOffsets', () => {
    /** 設計稿第 23 版：每句 y 固定（相鄰兩句之間 = 兩句高度一半相加），rollY() 喺兩句之間插值 */
    const mockupOffsets = (p: number) => {
        const ys: number[] = [];
        lines.forEach((line, index) => {
            const previous = lines[index - 1];
            ys.push(previous ? ys[index - 1]! + (previous.fullHeight + line.fullHeight) / 2 : 0);
        });
        const last = lines.length - 1;
        let base: number;
        if (p <= 0) base = ys[0]! + p * roll.pitch;
        else if (p >= last) base = ys[last]! + (p - last) * roll.pitch;
        else base = ys[Math.floor(p)]! + (ys[Math.floor(p) + 1]! - ys[Math.floor(p)]!) * (p % 1);
        return ys.map((y) => y - base);
    };

    it.each([-1, -0.4, 0, 0.5, 1, 1.3, 2, 2.75, 3, 3.6, 4])(
        'should match the mockup positions at p = %s when every line keeps its height',
        (p) => {
            const offsets = rollOffsets(lines, p, ALWAYS_OPEN, roll.pitch);
            offsets.forEach((dy, index) => expect(dy).toBeCloseTo(mockupOffsets(p)[index]!, 8));
        },
    );

    it('should put line p at the frame centre at every whole position', () => {
        [0, 1, 2, 3].forEach((p) =>
            expect(rollOffsets(lines, p, roll.open, roll.pitch)[p]).toBe(0),
        );
    });

    // 第 23 版補一：框外每句都係一列嘅行距；多列句嘅額外高度只喺近框時先打開
    it('should space lines far from the frame by the single-row pitch', () => {
        const offsets = rollOffsets(lines, 0, roll.open, roll.pitch);
        expect(offsets[3]! - offsets[2]!).toBe(roll.pitch);
        expect(offsets[2]! - offsets[1]!).toBe(roll.pitch);
    });

    it('should open the full height of a wrapped line once it is in the frame', () => {
        const offsets = rollOffsets(lines, 2, roll.open, roll.pitch);
        const wrapped = lines[2]!.fullHeight;
        expect(offsets[3]).toBeCloseTo((wrapped + roll.pitch) / 2, 8);
        expect(offsets[1]).toBeCloseTo(-(wrapped + roll.pitch) / 2, 8);
    });

    it('should move continuously as p goes on', () => {
        const step = 0.001;
        for (let p = -1; p < 4; p += 0.05) {
            const now = rollOffsets(lines, p, roll.open, roll.pitch);
            const next = rollOffsets(lines, p + step, roll.open, roll.pitch);
            now.forEach((dy, index) => expect(Math.abs(next[index]! - dy)).toBeLessThan(2));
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
        expect(rollFrameHeight(lines, 4)).toBe(FRAME);
    });
});
