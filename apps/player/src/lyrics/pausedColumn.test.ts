import { PHONE_LAYOUT } from '../stage/layouts';
import { pausedCentre, pausedCurrent, pausedOffset, pausedRows } from './pausedColumn';
import { rollRows } from './rollPosition';

const layout = PHONE_LAYOUT;
/** 每個字一個字級闊（測試用） */
const measure = (text: string, size: number) => [...text].length * size;
/** 佔位歌詞，唔係真歌詞 */
const PH = (count: number) => '歌詞佔位文字'.repeat(8).slice(0, count);
const at = (seconds: number, text: string) => ({ t: seconds * 1000, text });
const LINES = [
    at(5, PH(4)),
    at(8, ''),
    at(10, PH(30)),
    at(14, PH(5)),
    { t: 16000, text: '', gap: true },
    at(16, PH(6)),
];
const source = rollRows(LINES);
const PITCH = layout.booklet.lyrics.plain.size * layout.booklet.lyrics.plain.pitch;

/* T-141（設計稿第 24 版補一 B；用戶 2026-12-04：「暫停時歌書歌詞：直排」） */
describe('pausedRows', () => {
    it('should wrap each line like the plain column and give each blank run one empty row', () => {
        const rows = pausedRows(source.rows, layout, measure);
        expect(rows.map((row) => row.item)).toEqual([0, 1, 2, 2, 3, 4, 5]);
        expect(rows[1]).toMatchObject({ text: '', item: 1 });
        expect(rows[3]?.indent).toBe(
            layout.booklet.lyrics.plain.size * layout.booklet.lyrics.plain.indentEm,
        );
        expect(rows[4]).toMatchObject({ text: PH(5), indent: 0, item: 3 });
    });
});

describe('pausedCurrent', () => {
    it('should be the last sung line that has started, ignoring blank rows', () => {
        expect(pausedCurrent(2, source)).toBe(-1);
        expect(pausedCurrent(5, source)).toBe(0);
        expect(pausedCurrent(9, source)).toBe(0);
        expect(pausedCurrent(12, source)).toBe(2);
        expect(pausedCurrent(30, source)).toBe(5);
    });
});

// 用戶 2026-12-04（review T-141，A）：「對正 play button 高度」：唱緊嗰句對正碟心（弧線而家嗰句嘅高度）
describe('pausedCentre', () => {
    it('should be the disc centre, moved down with the bottom group on a tall phone', () => {
        expect(pausedCentre(layout, 0)).toBe(layout.disc.y);
        expect(pausedCentre(layout, 421)).toBe(layout.disc.y + 421);
    });
});

describe('pausedOffset', () => {
    const rows = Array.from({ length: 40 }, (_, row) => ({ text: '佔位', indent: 0, item: row }));
    const room = 960;
    /** 對正位喺欄頂下面幾多 */
    const centre = 700;
    const box = { pitch: PITCH, room, centre };

    it('should open at the top before the first line', () => {
        expect(pausedOffset(rows, -1, box)).toBe(0);
    });

    it('should put the middle of the current line at the centre height', () => {
        const twoRows = rows.map((row, at) => ({ ...row, item: at > 20 ? at - 1 : at }));
        expect(pausedOffset(twoRows, 20, box)).toBeCloseTo(PITCH * (20 + 1) - centre, 8);
    });

    it('should never scroll past the top or the bottom', () => {
        expect(pausedOffset(rows, 2, box)).toBe(0);
        expect(pausedOffset(rows, 39, box)).toBeCloseTo(40 * PITCH - room, 8);
        expect(pausedOffset(rows.slice(0, 5), 4, box)).toBe(0);
    });
});
