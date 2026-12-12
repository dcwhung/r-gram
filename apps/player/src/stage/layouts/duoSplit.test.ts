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
import { smallestLongestTitleSize } from './testing/mockupTitle';

/** 打開・橫闊（CSS px；設計稿 DUO_PX.split） */
const SPLIT_WIDTH_PX = 876;
/** logo-full.png 嘅大細（phone.ts 註解：640 × 525） */
const LOGO_PNG = { width: 640, height: 525 } as const;
/** 設計稿 FLAG_WAVE.amplitude：logo 同副題上下飄 ±11 */
const FLAG_WAVE_AMPLITUDE = 11;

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

/*
 * T-166b：闔上・直自己嘅補充（泊位唱臂前面嘅第二行歌名、最長碟名縮字下限、歌書上下各 3 行）唔帶入打開・橫：
 * 兩屏由共用嘅底展開，數值同之前一樣（設計稿 SPLIT_* 冇呢幾項，用手機預設）
 */
describe('split panes from the shared pane base', () => {
    const panes = [SPLIT_DECK, SPLIT_CONTROLS, SPLIT_BOOK] as const;

    it.each(panes.map((pane) => [pane.id, pane] as const))(
        'should keep the second song line of the phone on %s',
        (_id, pane) => {
            expect(pane.info.song.secondRight).toBe(PHONE_LAYOUT.info.song.secondRight);
        },
    );

    /*
     * S-905（用戶 2026-12-11）：設計稿 info() 碟名縮字冇下限；打開・橫拎住另一隻碟（右界 798）時最長碟名縮到 38.6
     * 仍然成個顯示，所以下限唔可以大過設計稿縮到嘅字級（手機照舊 48）
     */
    it.each([SPLIT_CONTROLS, SPLIT_BOOK].map((pane) => [pane.id, pane] as const))(
        'should let the longest album titles shrink as far as the mockup on %s',
        (_id, pane) => {
            const smallest = smallestLongestTitleSize(pane.info);
            expect(smallest).toBeCloseTo(38.6, 1);
            expect(pane.info.title.minSize).toBeLessThanOrEqual(smallest);
            expect(PHONE_LAYOUT.info.title.minSize).toBe(48);
        },
    );

    it.each(panes.map((pane) => [pane.id, pane] as const))(
        'should keep the lyric roll steps of the phone on %s',
        (_id, pane) => {
            expect(pane.booklet.lyrics.roll.visibleSteps).toBe(
                PHONE_LAYOUT.booklet.lyrics.roll.visibleSteps,
            );
        },
    );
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
            grid: {
                rows: 11,
                cols: 3,
                widthCols: 2,
                colGap: 16,
                solidHaloFrom: 1,
                numberHalo: true,
                topSong: 440,
                floatTop: true,
            },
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
    // 第 528–531 行：虛擬碟心 = (centreRowX + r, centreY) = (230 + 1000, 989)、碟半徑同闔上・直；ARC_BASE 180、ARC_DIR −1（同手機）
    // W-131（B-157，用戶 2026-12-11 揀 A）：歌詞成組落一格（行距 89）：中心 900 → 989
    it('should put the virtual disc centre right of the left pane like the mockup', () => {
        expect(SPLIT_BOOK.id).toBe('splitBook');
        expect(SPLIT_BOOK.disc).toEqual({ x: 1230, y: 989, r: 567 });
    });

    // 第 485、490–491 行：SPLIT_ARC = { r: 1000, step: 5.1 }（LIST、ARC）
    it('should carry the wide lyric arc of the mockup', () => {
        expect(SPLIT_BOOK.arc).toEqual({ r: 1000, stepDeg: 5.1 });
    });

    // 第 533–536 行：PANEL_INFO、DIM_NO_HOLE、BOOK_NO_BG；TITLE_RIGHT W − 70、SONG_FIT.right 1000；
    // W-131（B-157）：CREDITS = { x: 74, y: 446 }（同手機）；PLAIN_LAYOUT = { x: 230, right: 1000, top: 690, bottom: 1250 }
    it('should carry the booklet panel of the mockup', () => {
        expect(SPLIT_BOOK.panelInfo).toBe(true);
        expect(SPLIT_BOOK.dimHole).toBe(false);
        expect(SPLIT_BOOK.backdrop).toBe(false);
        expect(SPLIT_BOOK.info.title.maxRight).toBe(1080 - 70);
        expect(SPLIT_BOOK.info.song.maxRight).toBe(1000);
        expect(SPLIT_BOOK.booklet.credits).toEqual({
            ...PHONE_LAYOUT.booklet.credits,
            x: 74,
            y: 446,
        });
        expect(SPLIT_BOOK.booklet.lyrics.plain).toEqual({
            ...PHONE_LAYOUT.booklet.lyrics.plain,
            x: 230,
            right: 1000,
            top: 690,
            bottom: 1250,
        });
    });

    /*
     * W-130（B-156，用戶 2026-12-11 揀上 4 下 3）：第 537–538 行 LYRIC_ROWS = { above: 4, below: 3 }；D203（曲詞編監
     * 落咗一行）時上面只 3 行。第 2020 行 LYRIC_FADE = { first: 0.7, step: 0.2, floor: 0.18, farAbove: 0.1 }：上面第 4 行 0.1
     */
    it('should show four timed rows above and three below, three above under lowered credits', () => {
        const { roll, arc } = SPLIT_BOOK.booklet.lyrics;
        expect(roll).toEqual({
            ...PHONE_LAYOUT.booklet.lyrics.roll,
            rows: { above: 4, below: 3, aboveLowered: 3 },
        });
        expect(arc).toEqual({
            ...PHONE_LAYOUT.booklet.lyrics.arc,
            fade: { ...PHONE_LAYOUT.booklet.lyrics.arc.fade, farAbove: 0.1 },
        });
    });

    it('should keep the symmetric rows and the single fade floor of the phone', () => {
        expect(PHONE_LAYOUT.booklet.lyrics.roll.rows).toBeUndefined();
        expect(PHONE_LAYOUT.booklet.lyrics.arc.fade.farAbove).toBeUndefined();
        expect(DUO_PANE.booklet.lyrics.roll.rows).toBeUndefined();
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
    // 第 552–554 行：SPLIT_STAGE.PRELOAD = { logoW: 320, logoY: 255, barW: 400, barUp: 150, nameUp: 86, noteUp: 48 }（H 755）；
    // B-148（用戶 2026-12-11）：logo 組縮細 380 → 320，正常載入同載入失敗都用
    it('should carry the single full-stage preload of the mockup', () => {
        expect(SPLIT_PRELOAD.logo).toEqual({ ...PHONE_LAYOUT.preload.logo, y: 255, width: 320 });
        expect(SPLIT_PRELOAD.bar).toEqual({ ...PHONE_LAYOUT.preload.bar, y: 755 - 150 });
        expect(SPLIT_PRELOAD.name.y).toBe(755 - 86);
        expect(SPLIT_PRELOAD.notice.y).toBe(755 - 48);
    });

    // 第 560–563 行（B-148 方案 B）：failure.message { x: W / 2, y: 522, size: 22, spacing: 2 }；
    // retry { x: W / 2, y: 588, size: 22, spacing: 4, width: 176, height: 56, stroke: 2, hit: 64 }
    //（B-159 用戶 2026-12-11 揀 A：hit 56 → 64，感應範圍大過外框，focus 虛線圈喺外框外面）
    it('should carry the smaller failure message and retry button of the mockup', () => {
        expect(SPLIT_PRELOAD.failure).toEqual({
            message: { x: 540, y: 522, size: 22, spacing: 2 },
            retry: {
                x: 540,
                y: 588,
                size: 22,
                spacing: 4,
                width: 176,
                height: 56,
                stroke: 2,
                hit: 64,
            },
        });
    });

    // 同手機 Preload 一樣嘅淨空：重試掣感應範圍唔掂 App 名、訊息喺感應範圍上面、感應範圍夠 44pt（打開・橫 876 px 闊）
    it('should keep the retry button clear of the app name with a 44pt touch area', () => {
        const { failure, name } = SPLIT_PRELOAD;
        const { hitPt } = PHONE_LAYOUT.clearance;
        const minHit = (hitPt * SPLIT.width) / SPLIT_WIDTH_PX;
        expect(failure.retry.hit).toBeGreaterThanOrEqual(minHit);
        expect(failure.retry.y + failure.retry.hit / 2).toBeLessThan(name.y - name.size);
        expect(failure.message.y).toBeLessThan(failure.retry.y - failure.retry.hit / 2);
    });

    // B-159：感應範圍 556–620（< App 名頂 635）；大過外框，鍵盤 focus 圈（喺感應範圍畫）喺外框外面
    it('should draw the keyboard focus ring of retry outside its frame', () => {
        const { retry } = SPLIT_PRELOAD.failure;
        expect(retry.y - retry.hit / 2).toBe(556);
        expect(retry.y + retry.hit / 2).toBe(620);
        expect(retry.hit).toBeGreaterThan(retry.height);
    });

    // B-165 ②：設計稿第 557–559 行：logo 組縮細之後「來自香港的樂隊」底約 445（飄動 ±11）；訊息（字頂）喺佢下面
    it('should keep the failure message clear of the waving tagline', () => {
        const { logo, tagline, failure } = SPLIT_PRELOAD;
        const logoHeight = logo.width * (LOGO_PNG.height / LOGO_PNG.width);
        const taglineBaseline = logo.y + logoHeight / 2 + tagline.gap;
        expect(taglineBaseline).toBeCloseTo(445, -1);
        const messageTop = failure.message.y - failure.message.size;
        expect(messageTop).toBeGreaterThan(taglineBaseline + FLAG_WAVE_AMPLITUDE);
    });
});
