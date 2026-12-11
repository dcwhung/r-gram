import { SPLIT_DESIGN_HEIGHT } from '../fitSplitStage';
import { DUO_PANE } from './duoPane';
import {
    HINGE_PX,
    PANE_SCALE,
    SPLIT,
    SPLIT_BOOK,
    SPLIT_CONTROLS,
    SPLIT_DECK,
    SPLIT_PRELOAD,
} from './duoSplit';
import { PHONE_LAYOUT } from './phone';

/*
 * Duo 打開・橫（CR-030 D220）：數值以設計稿 _mockups_/iphone-duo/src/template.html 嘅「打開・橫」常數
 *（SPLIT、SPLIT_PANEL、SPLIT_DECK、SPLIT_BOOK、SPLIT_CONTROLS、SPLIT_STAGE，約第 467–546 行）做準。
 * 兩屏都係一個闔上・直畫面（DUO_CLOSED，1080 × 1552）縮 PANE_SCALE
 */
describe('SPLIT', () => {
    // 第 371–373 行：DUO_PX.split = [876, 612]；HINGE_PX = 876 − 426 × 2 = 24
    it('should carry the hinge width of the mockup in CSS px', () => {
        expect(HINGE_PX).toBe(24);
    });

    // 第 470 行：PANE_SCALE = 426 ÷ 876
    it('should scale each pane from 426 to 876 px wide', () => {
        expect(PANE_SCALE).toBe(426 / 876);
    });

    // 第 471–477 行：1080 × 755；pane = 1080 × 1552 × PANE_SCALE；right.x = 1080 − 1080 × PANE_SCALE；hinge 闊 = 24 px
    it('should lay out the two panes and the hinge like the mockup', () => {
        expect(SPLIT.width).toBe(1080);
        expect(SPLIT.height).toBe(755);
        expect(SPLIT.pane.width).toBeCloseTo(525.2, 1);
        expect(SPLIT.pane.height).toBeCloseTo(754.7, 1);
        expect(SPLIT.left.x).toBe(0);
        expect(SPLIT.right.x).toBeCloseTo(554.8, 1);
        expect(SPLIT.hinge.x).toBeCloseTo(525.2, 1);
        expect(SPLIT.hinge.width).toBeCloseTo((24 * 1080) / 876);
        expect(SPLIT.right.x).toBeCloseTo(SPLIT.hinge.x + SPLIT.hinge.width);
    });

    // S-793：舞台縮放同裝置判斷讀同一個數
    it('should be the stage height the split fit uses', () => {
        expect(SPLIT_DESIGN_HEIGHT).toBe(SPLIT.height);
    });
});

describe('SPLIT_DECK', () => {
    // 第 504–505 行：MACHINE_K 0.857；DISC = { x: 305, y: 805, r: 600 }；PLATTER = { r: 612 }
    it('should carry the enlarged turntable of the mockup', () => {
        expect(SPLIT_DECK.id).toBe('splitDeck');
        expect(SPLIT_DECK.disc).toEqual({ x: 305, y: 805, r: 600 });
        expect(SPLIT_DECK.platter).toEqual({ r: 612 });
    });

    // 第 509–510 行：ARM = { x: 934, y: 362, base: 79, park: 139.2, play: 99.2, turnDeg: 39.2 }、ARM_SCALE 0.857；
    // bigArm()（第 2580 行）：有 turnDeg = 左右反轉（J 頭向左）
    it('should carry the mirrored tonearm of the mockup', () => {
        expect(SPLIT_DECK.arm).toEqual({
            x: 934,
            y: 362,
            base: 79,
            parkDeg: 139.2,
            playDeg: 99.2,
            side: 'left',
            turnDeg: 39.2,
            scale: 0.857,
        });
    });

    // 第 511 行：ORBIT = { r: 1572, a0: −90, step: 29.5 }
    it('should carry the disc orbit of the mockup', () => {
        expect(SPLIT_DECK.orbit).toEqual({
            ...PHONE_LAYOUT.orbit,
            r: 1572,
            startDeg: -90,
            stepDeg: 29.5,
        });
    });

    // 第 512、518 行：MINI_ARM = { pivot: (877, 219), turnDeg: 40, parkDeg: 154 }；MINI = { ...DUO_CLOSED.MINI, y: 190 }
    it('should raise the mini turntable and move its tonearm like the mockup', () => {
        expect(SPLIT_DECK.miniTurntable).toEqual({
            ...DUO_PANE.miniTurntable,
            y: 190,
            arm: { pivot: { x: 877, y: 219 }, turnDeg: 40, parkDeg: 154 },
        });
    });

    // 第 513 行：SCREWS = [[W − 62, 62], [W − 62, 1552 − 62]]
    it('should keep only the two right screws', () => {
        expect(SPLIT_DECK.screws.points).toEqual([
            { x: 1018, y: 62 },
            { x: 1018, y: 1490 },
        ]);
    });

    // 第 514–516 行：DIM_SPILL 400；DIM_HINGE = SPLIT.hinge.w ÷ PANE_SCALE；LIST = { r: 476, step: 15.4 }
    it('should carry the dim spill, the hinge in pane units and the list arc', () => {
        expect(SPLIT_DECK.dim.spill).toBe(400);
        expect(SPLIT_DECK.dim.hinge).toBeCloseTo(SPLIT.hinge.width / PANE_SCALE);
        expect(SPLIT_DECK.dim.hinge).toBeCloseTo((24 * 1080) / 426);
        expect(SPLIT_DECK.arc).toEqual({ r: 476, stepDeg: 15.4 });
    });

    it('should keep the closed pane for everything the mockup does not override', () => {
        expect(SPLIT_DECK.knob).toEqual(DUO_PANE.knob);
        expect(SPLIT_DECK.buttons).toEqual(DUO_PANE.buttons);
        expect(SPLIT_DECK.list).toEqual(DUO_PANE.list);
        expect(SPLIT_DECK.clearance).toEqual(DUO_PANE.clearance);
    });
});

describe('SPLIT_CONTROLS', () => {
    // 第 535–537 行：KNOB_X 300；SCREWS = [[62, 62], [62, 1552 − 62]]；TITLE_RIGHT W − 70、SONG_FIT.right 1000
    it('should carry the knob, screws and full-width info of the mockup', () => {
        expect(SPLIT_CONTROLS.id).toBe('splitControls');
        expect(SPLIT_CONTROLS.knob).toEqual({ ...DUO_PANE.knob, x: 300 });
        expect(SPLIT_CONTROLS.screws).toEqual({
            points: [
                { x: 62, y: 62 },
                { x: 62, y: 1490 },
            ],
            zoneIndex: 1,
        });
        expect(SPLIT_CONTROLS.info.title.maxRight).toBe(1080 - 70);
        expect(SPLIT_CONTROLS.info.song.maxRight).toBe(1000);
    });

    // 第 538–540 行：COLUMN_ALWAYS；TRACKLIST = { x: 74, right: 820, top: 300, topSong: 440, bottomIdle: 990,
    // bottomOpen: 990, size: 26, pitch: 50, numberW: 52, gridRows: 11, gridCols: 3, widthCols: 2, colGap: 16, solidHaloFrom: 1 }
    it('should carry the always-shown track grid of the mockup', () => {
        expect(SPLIT_CONTROLS.columnAlways).toBe(true);
        expect(SPLIT_CONTROLS.heldTracks).toEqual({
            ...DUO_PANE.heldTracks,
            x: 74,
            right: 820,
            top: 300,
            bottomIdle: 990,
            bottomOpen: 990,
            size: 26,
            pitch: 50,
            number: { ...DUO_PANE.heldTracks.number, width: 52 },
            grid: { rows: 11, cols: 3, widthCols: 2, colGap: 16, solidHaloFrom: 1, topSong: 440 },
        });
    });

    // B-150 ②（S-802）：播緊時 11 行由歌名下面（topSong）排落去，最底一行啱啱到欄底
    it('should fit eleven rows between the song name and the column bottom', () => {
        const { grid, pitch, bottomIdle, bottomOpen } = SPLIT_CONTROLS.heldTracks;
        expect((grid?.topSong ?? 0) + (grid?.rows ?? 0) * pitch).toBe(bottomIdle);
        expect(bottomOpen).toBe(bottomIdle);
    });

    it('should keep the closed pane buttons and machine', () => {
        expect(SPLIT_CONTROLS.buttons).toEqual(DUO_PANE.buttons);
        expect(SPLIT_CONTROLS.disc).toEqual(DUO_PANE.disc);
        expect(SPLIT_CONTROLS.arm).toEqual(DUO_PANE.arm);
    });
});

describe('SPLIT_BOOK', () => {
    // 第 523–526 行：虛擬碟心 = (centreRowX + r, centreY) = (230 + 1000, 900)、碟半徑同闔上・直；ARC_BASE 180、ARC_DIR −1（同手機）
    it('should put the virtual disc centre right of the left pane like the mockup', () => {
        expect(SPLIT_BOOK.id).toBe('splitBook');
        expect(SPLIT_BOOK.disc).toEqual({ x: 1230, y: 900, r: 567 });
    });

    // 第 485、490–491 行：SPLIT_ARC = { r: 1000, step: 5.1 }（LIST、ARC）
    it('should carry the wide lyric arc of the mockup', () => {
        expect(SPLIT_BOOK.arc).toEqual({ r: 1000, stepDeg: 5.1 });
    });

    // 第 528–531 行：PANEL_INFO、DIM_NO_HOLE、BOOK_NO_BG；TITLE_RIGHT W − 70、SONG_FIT.right 1000；CREDITS = { x: 74, y: 430 }；
    // PLAIN_LAYOUT = { x: 230, right: 1000, top: 620, bottom: 1250 }
    it('should carry the booklet panel of the mockup', () => {
        expect(SPLIT_BOOK.panelInfo).toBe(true);
        expect(SPLIT_BOOK.dimHole).toBe(false);
        expect(SPLIT_BOOK.backdrop).toBe(false);
        expect(SPLIT_BOOK.info.title.maxRight).toBe(1080 - 70);
        expect(SPLIT_BOOK.info.song.maxRight).toBe(1000);
        expect(SPLIT_BOOK.booklet.credits).toEqual({
            ...PHONE_LAYOUT.booklet.credits,
            x: 74,
            y: 430,
        });
        expect(SPLIT_BOOK.booklet.lyrics.plain).toEqual({
            ...PHONE_LAYOUT.booklet.lyrics.plain,
            x: 230,
            right: 1000,
            top: 620,
            bottom: 1250,
        });
    });

    // 第 492 行（SPLIT_PANEL）：TRACKLIST = { x: 74, right: 1000, top: 140, bottomOpen: 1430, bottomIdle: 1430 }
    it('should carry the panel track column of the mockup', () => {
        expect(SPLIT_BOOK.heldTracks).toEqual({
            ...DUO_PANE.heldTracks,
            x: 74,
            right: 1000,
            top: 140,
            bottomOpen: 1430,
            bottomIdle: 1430,
        });
    });

    // 第 495 行（SPLIT_PANEL）：TV_FIT 置中（連天線 340）
    it('should centre the TV with its antenna like the mockup panel', () => {
        expect(SPLIT_BOOK.tvFit?.x).toBeCloseTo((1080 - 1080 * 0.92) / 2);
        expect(SPLIT_BOOK.tvFit?.y).toBeCloseTo((1552 - (992 + 340) * 0.92) / 2 + 340 * 0.92);
        expect(SPLIT_BOOK.tvFit?.scale).toBe(0.92);
    });
});

describe('SPLIT_PRELOAD', () => {
    // 第 543–546 行：SPLIT_STAGE.PRELOAD = { logoW: 380, logoY: 280, barW: 400, barUp: 150, nameUp: 86, noteUp: 48 }（H 755）
    it('should carry the single full-stage preload of the mockup', () => {
        expect(SPLIT_PRELOAD.logo).toEqual({ ...PHONE_LAYOUT.preload.logo, y: 280, width: 380 });
        expect(SPLIT_PRELOAD.bar).toEqual({ ...PHONE_LAYOUT.preload.bar, y: 755 - 150 });
        expect(SPLIT_PRELOAD.name.y).toBe(755 - 86);
        expect(SPLIT_PRELOAD.notice.y).toBe(755 - 48);
    });
});
