import { PHONE_LAYOUT } from '../../stage/layouts';
import { stackOffset, stackSlots } from './stackOrder';

const { orbit } = PHONE_LAYOUT;
/** 畫邊幾隻碟（由底到頂）：[第幾隻, 離而家隻碟幾遠]；position 可以係小數（擰緊跟手指，第 22 版補三） */
const slots = (count: number, position: number) =>
    stackSlots(count, position, orbit).map(({ index, offset }) => [index, offset]);

/*
 * CR-012 D131（設計稿第 21 版 stackOffset()）：碟疊唔再頭尾相接：前面係刻度上前面嘅碟，後面係後面嘅碟；
 * 指住 ♥ 時後面冇碟，指住第一隻碟時前面冇碟。按次序由底畫到頂（下一隻永遠疊喺而家隻碟上面）。
 * 見到 −1 至 2，再多畫入嚟同出去嗰隻（透明）
 */
describe('stackOffset', () => {
    it.each([
        [5, 5, 0],
        [6, 5, 1],
        [4, 5, -1],
        [3, 5, -2],
        [0, 21, -21],
        [21, 0, 21],
        [0, 0, 0],
    ])('should put disc %d at %d minus disc %d', (index, current, offset) => {
        expect(stackOffset(index, current)).toBe(offset);
    });
});

describe('stackSlots', () => {
    it('should draw the discs around the current one, the next one on top', () => {
        expect(slots(22, 10)).toEqual([
            [8, -2],
            [9, -1],
            [10, 0],
            [11, 1],
            [12, 2],
            [13, 3],
        ]);
    });

    it('should draw no disc after ♥', () => {
        expect(slots(22, 21)).toEqual([
            [19, -2],
            [20, -1],
            [21, 0],
        ]);
    });

    it('should draw no disc before the first disc', () => {
        expect(slots(22, 0)).toEqual([
            [0, 0],
            [1, 1],
            [2, 2],
            [3, 3],
        ]);
    });

    it('should draw every disc once when there are only a few', () => {
        expect(slots(1, 0)).toEqual([[0, 0]]);
        expect(slots(3, 0)).toEqual([
            [0, 0],
            [1, 1],
            [2, 2],
        ]);
        expect(slots(3, 2)).toEqual([
            [0, -2],
            [1, -1],
            [2, 0],
        ]);
        expect(slots(0, 0)).toEqual([]);
    });

    // W-037：一格一格轉時，留低嘅碟喺 DOM 入面嘅先後唔變（React 唔使搬佢哋，CSS 過場唔會冇咗）
    it.each([3, 5, 22])(
        'should keep the order of the discs that stay when turning one step (%d discs)',
        (count) => {
            const order = (current: number) => slots(count, current).map(([index]) => index);
            for (let current = 0; current < count - 1; current += 1) {
                const before = order(current);
                const after = order(current + 1);
                const staying = before.filter((index) => after.includes(index));
                expect(after.filter((index) => staying.includes(index))).toEqual(staying);
            }
        },
    );

    // 第 22 版補三：擰緊時碟疊位置係小數：兩邊各多畫一隻，離而家位置嘅距離都係小數
    it('should draw the discs round a fractional position, with fractional offsets', () => {
        const fractional = slots(22, 10.5).map(([index, offset]) => [
            index,
            Number(offset?.toFixed(2)),
        ]);
        expect(fractional).toEqual([
            [8, -2.5],
            [9, -1.5],
            [10, -0.5],
            [11, 0.5],
            [12, 1.5],
            [13, 2.5],
            [14, 3.5],
        ]);
    });
});
