import { dimHoleRadius, hubKindFor } from '../components/spindle/hubKind';
import { SPLIT_BOOK } from '../stage/layouts/duoSplit';
import { PHONE_LAYOUT } from '../stage/layouts';
import * as rollLayout from './rollLayout';
import { rollItemPos, rollItems, rollTextWidth } from './rollLayout';

const layout = PHONE_LAYOUT;
const { roll, arc, rim } = layout.booklet.lyrics;
const { r } = layout.arc;
/** 設計稿 textWidth()：中文字 = 字級，其他 = 0.56 × 字級 */
const measure = (text: string, size: number) =>
    [...text].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 0x2e7f ? size : size * 0.56), 0);
/** 佔位文字（設計稿 PH()），唔係真歌詞 */
const PH = (count: number) => '歌詞佔位文字'.repeat(8).slice(0, count);
const items = (texts: string[]) => rollItems(texts, layout, measure);
const rowsOf = (text: string) => items([text])[0]?.rows;

/* T-138（CR-017 D153）：設計稿第 23 版補三 rollRows()、rollLayout()（TPL ~1961–1977） */
describe('rollTextWidth', () => {
    it('should run from the arc to hubGap before the record weight, as in the mockup', () => {
        const left = layout.disc.x - r;
        const hubRight = layout.disc.x - dimHoleRadius(layout, hubKindFor()) - rim;
        expect(rollTextWidth(layout)).toBe(hubRight - roll.hubGap - left);
        expect(rollTextWidth(layout)).toBeCloseTo(425.6, 6);
    });
});

describe('rollItems wrapping (A1)', () => {
    it('should keep a line that fits at 44 on one row, without shrinking a longer one', () => {
        expect(rowsOf(PH(9))).toEqual([PH(9)]);
        // 以前 44 → 32 縮字放得落；而家照 44 分列
        expect(rowsOf(PH(10))).toHaveLength(2);
    });

    it('should fill each row as far as it goes (11 characters = 9 + 2)', () => {
        expect(rowsOf(PH(11))).toEqual([PH(9), PH(11).slice(9)]);
    });

    it('should break at full- and half-width spaces before breaking by characters', () => {
        expect(rowsOf(`${PH(4)}\u3000${PH(6)}`)).toEqual([PH(4), PH(6)]);
        expect(rowsOf(`${PH(3)} ${PH(3)} ${PH(7)}`)).toEqual([`${PH(3)} ${PH(3)}`, PH(7)]);
    });

    it('should break a word that does not fit a row by characters', () => {
        expect(rowsOf(PH(20))).toEqual([PH(9), PH(20).slice(9, 18), PH(20).slice(18)]);
    });

    it('should wrap a long English line at its spaces within the width', () => {
        const text = 'Placeholder lyric line in English that keeps on going';
        const rows = rowsOf(text) ?? [];
        expect(rows.length).toBeGreaterThan(1);
        expect(rows.join(' ')).toBe(text);
        rows.forEach((row) =>
            expect(measure(row, arc.now)).toBeLessThanOrEqual(rollTextWidth(layout)),
        );
    });

    it('should measure at the in-frame size (arc.now)', () => {
        const spy = vi.fn(measure);
        rollItems([PH(3)], layout, spy);
        spy.mock.calls.forEach(([, size]) => expect(size).toBe(arc.now));
    });
});

describe('rollItems slots (A2)', () => {
    const list = items(['佔位甲', PH(11), '', PH(20), '佔位乙']);

    it('should give every row its own slot and centre each line on its rows', () => {
        expect(list.map((item) => item.slot0)).toEqual([0, 1, 3, 4, 7]);
        expect(list.map((item) => item.centre)).toEqual([0, 1.5, 3, 5, 7]);
    });

    it('should give a blank line one empty slot', () => {
        expect(list[2]).toEqual({ text: '', rows: [''], slot0: 3, centre: 3 });
    });

    // 設計稿第 23 版補四（用戶 2026-12-03）：冇 highlight 框，唔再計框高（ROLL_ROW_SPAN、rollFrameH 拎走）
    it('should not work out a frame any more', () => {
        list.forEach((item) => expect(item).not.toHaveProperty('frameHeight'));
        expect(rollLayout).not.toHaveProperty('rollFrameHeight');
        expect(rollLayout).not.toHaveProperty('rollRowSpan');
    });
});

/* 設計稿 rollItemPos() 照抄，用嚟對答案 */
describe('rollItemPos', () => {
    const list = items(['佔位甲', PH(11), '', PH(20), '佔位乙']);
    const mockupPos = (p: number) => {
        const first = list[0]!;
        const last = list.at(-1)!;
        if (p <= first.centre) return p - first.centre;
        for (let k = 0; k + 1 < list.length; k += 1) {
            const [a, b] = [list[k]!.centre, list[k + 1]!.centre];
            if (p <= b) return k + (p - a) / (b - a);
        }
        return list.length - 1 + (p - last.centre);
    };

    it.each([-1, -0.4, 0, 0.6, 1.5, 2.2, 3, 4, 5, 6.5, 7, 8])(
        'should match the mockup at slot %s',
        (p) => {
            expect(rollItemPos(list, p)).toBeCloseTo(mockupPos(p), 10);
        },
    );

    it('should count whole lines at their centres', () => {
        list.forEach((item, index) =>
            expect(rollItemPos(list, item.centre)).toBeCloseTo(index, 10),
        );
    });
});

/* Duo 打開・橫歌書（CR-030 T-091e）：虛擬碟心喺屏外，行闊去到寫死嘅右邊界（SPLIT_BOOK.PLAIN_LAYOUT right 1000） */
describe('rollTextWidth with a fixed right edge', () => {
    it('should run from the arc to the layout right edge', () => {
        const { disc } = SPLIT_BOOK;
        expect(rollTextWidth(SPLIT_BOOK)).toBe(1000 - (disc.x - SPLIT_BOOK.arc.r));
    });
});
