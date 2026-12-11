import { SPLIT_CONTROLS } from '../../stage/layouts/duoSplit';
import type { HeldTracksGridLayout } from '../../stage/layouts';
import { gridEntranceDelays, trackGrid } from './trackGrid';

const column = SPLIT_CONTROLS.heldTracks;
const grid = column.grid as HeldTracksGridLayout;
const TOP = 300;

/*
 * Duo 打開・橫左屏分欄歌單欄（CR-030 T-091d；設計稿 trackGrid()，SPLIT_CONTROLS.TRACKLIST：
 * x 74、right 820、pitch 50、numberW 52、gridRows 11、gridCols 3、widthCols 2、colGap 16）：
 * 欄數 = 歌數 ÷ 11 向上取整；每欄行數平均；欄闊 = (820 − 74) ÷ max(欄數, 2)；最多 33 首
 */
describe('trackGrid', () => {
    it('should lay out a short album in one wide column', () => {
        const { cells, colWidth, titleRoom } = trackGrid(3, column, grid, TOP);
        expect(colWidth).toBe(746 / 2);
        expect(titleRoom).toBe(746 / 2 - 52 - 16);
        expect(cells).toEqual([
            { index: 0, col: 0, x: 74, y: 325 },
            { index: 1, col: 0, x: 74, y: 375 },
            { index: 2, col: 0, x: 74, y: 425 },
        ]);
    });

    it('should fill eleven rows before starting a second column', () => {
        const { cells } = trackGrid(11, column, grid, TOP);
        expect(cells.every((cell) => cell.col === 0)).toBe(true);
        expect(cells[10]).toEqual({ index: 10, col: 0, x: 74, y: 300 + 50 * 10.5 });
    });

    // 設計稿 perCol = ceil(歌數 ÷ 欄數)：12 首 = 兩欄各 6 行
    it('should share the rows evenly between the columns', () => {
        const { cells, colWidth } = trackGrid(12, column, grid, TOP);
        expect(colWidth).toBe(746 / 2);
        expect(cells[5]).toEqual({ index: 5, col: 0, x: 74, y: 300 + 50 * 5.5 });
        expect(cells[6]).toEqual({ index: 6, col: 1, x: 74 + 746 / 2, y: 325 });
    });

    it('should use three narrower columns for a long album', () => {
        const { cells, colWidth } = trackGrid(30, column, grid, TOP);
        expect(colWidth).toBe(746 / 3);
        // 30 首 = 三欄各 10 行
        expect(cells[9]?.col).toBe(0);
        expect(cells[10]).toEqual({ index: 10, col: 1, x: 74 + 746 / 3, y: 325 });
        expect(cells[20]).toEqual({ index: 20, col: 2, x: 74 + (746 / 3) * 2, y: 325 });
    });

    it('should show no more than 33 tracks', () => {
        const { cells } = trackGrid(40, column, grid, TOP);
        expect(cells).toHaveLength(33);
        expect(cells[32]).toEqual({ index: 32, col: 2, x: 74 + (746 / 3) * 2, y: 300 + 50 * 10.5 });
    });

    // 播緊時欄頂喺歌名下面（topSong 440）
    it('should start the rows at the top it is given', () => {
        expect(trackGrid(1, column, grid, 440).cells[0]?.y).toBe(465);
    });

    it('should lay out nothing for an album without tracks', () => {
        expect(trackGrid(0, column, grid, TOP).cells).toEqual([]);
    });
});

/* 設計稿 PANEL_FLOAT：逐行遲 min(60, 560 ÷ 行數) 毫秒（純睇，冇捲，所以全部行都飄） */
describe('gridEntranceDelays', () => {
    const timing = { staggerMs: 60, spreadMs: 560 };

    it('should start each row 60 ms after the one before for a short album', () => {
        expect(gridEntranceDelays(3, timing)).toEqual([0, 60, 120]);
    });

    it('should squeeze the stagger so a long album spreads over 560 ms at most', () => {
        const delays = gridEntranceDelays(28, timing);
        expect(delays[1]).toBe(20);
        expect(delays[27]).toBe(540);
    });

    it('should have no delays without rows', () => {
        expect(gridEntranceDelays(0, timing)).toEqual([]);
    });
});
